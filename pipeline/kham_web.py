"""kham_web.py — gom hồ sơ "khám web" cho lượt soát hằng tuần (Claude đọc nhánh `kham`, vì web thật đã khoá đăng nhập).
Chạy sau chup_web.py, mở trang bằng trình duyệt rồi ghi vào kham_out/:
  suc_khoe.json : ngày mới nhất và số ô trống của từng file số liệu, lỗi trang, file tải hỏng, chữ lỗi (NaN, undefined...), tràn ngang
  noi_dung.txt  : bản chụp chữ của mọi tab; ho_so.txt : chữ Hồ sơ mã của vài mã để đối chiếu chéo
  anh/*.jpg     : ảnh từng tab, máy tính và điện thoại
Chỉ đọc, không sửa số liệu. Lỗi thì bỏ qua, không làm đỏ cả lượt."""
import collections, datetime, functools, glob, http.server, json, os, re, shutil, socketserver, sys, threading

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get("KHAM_SITE") or os.path.join(HERE, "..", "site")
RA = os.environ.get("KHAM_RA") or os.path.join(HERE, "..", "kham_out")
VN = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)
HOM_NAY = VN.strftime("%Y-%m-%d")
MA = ["HPG", "FPT", "VCB", "SSI", "DIG", "VIC", "MWG", "GAS"]
NGAY = re.compile(r"(?<!\d)(20\d\d-[01]\d-[0-3]\d)(?!\d)")
XAU = re.compile(r"\bNaN\b|\bundefined\b|\bInfinity\b|\[object |\bnull\b|#REF|#N/A")


def soi_file(p):
    s = open(p, encoding="utf8").read()
    try:
        json.loads(s)
        hong = False
    except Exception:
        hong = True
    n = [x for x in set(NGAY.findall(s)) if x <= HOM_NAY]
    return {"kb": round(len(s) / 1024, 1), "ngay_moi_nhat": max(n) if n else None, "o_trong": s.count("null"), "hong": hong or "NaN" in s}


def so_lieu():
    D = os.path.join(SITE, "data")
    ra = {"file": {}, "thu_muc": {}}
    for p in sorted(glob.glob(os.path.join(D, "*.json"))):
        ra["file"][os.path.basename(p)] = soi_file(p)
    for g, _, fs in os.walk(D):
        js = [f for f in fs if f.endswith(".json")]
        if g == D or not js:
            continue
        c, hong = collections.Counter(), []
        for f in js:
            x = soi_file(os.path.join(g, f))
            c[x["ngay_moi_nhat"] or "không có ngày"] += 1
            if x["hong"]:
                hong.append(f)
        ra["thu_muc"][os.path.relpath(g, D)] = {"so_file": len(js), "theo_ngay_moi_nhat": dict(c.most_common(8)), "hong": hong[:20]}
    return ra


def trang(ra):
    from playwright.sync_api import sync_playwright

    class Q(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    socketserver.ThreadingTCPServer.daemon_threads = True
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), functools.partial(Q, directory=SITE))
    goc = "http://127.0.0.1:%d/" % srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    os.makedirs(os.path.join(RA, "anh"), exist_ok=True)
    ra["trang"] = {}
    with sync_playwright() as p:
        b = p.chromium.launch()
        for may, w, h in (("may_tinh", 1500, 950), ("dien_thoai", 390, 844)):
            pg = b.new_page(viewport={"width": w, "height": h}, is_mobile=may == "dien_thoai", has_touch=may == "dien_thoai")
            pg.add_init_script("try{localStorage.setItem('atl-tham-khao',String(Date.now()))}catch(e){}")
            nk = {"loi": [], "hong": []}
            pg.on("pageerror", lambda e, nk=nk: nk["loi"].append(str(e)[:300]))
            pg.on("console", lambda m, nk=nk: m.type == "error" and "Failed to load" not in m.text and nk["loi"].append(m.text[:300]))
            pg.on("response", lambda r, nk=nk: r.status >= 400 and r.url.startswith(goc) and nk["hong"].append("%d %s" % (r.status, r.url[len(goc):].split("?")[0])))
            pg.goto(goc + "index.html")
            pg.wait_for_timeout(7000)
            tabs = pg.evaluate("()=>[...document.querySelectorAll('[id^=\"tab-\"]')].map(x=>[x.id.slice(4),x.textContent.trim()]).filter(x=>document.getElementById(x[0]))")
            kq = {"mo_trang": {k: list(dict.fromkeys(v))[:15] for k, v in nk.items()}}
            for sid, ten in tabs:
                nk["loi"].clear(); nk["hong"].clear()
                try:
                    pg.evaluate("(id)=>window.atlShow(id)", sid)
                    pg.wait_for_timeout(4500)
                    r = pg.evaluate("(id)=>({t:document.getElementById(id).innerText,rong:document.documentElement.scrollWidth-innerWidth})", sid)
                    pg.evaluate("()=>scrollTo(0,0)")
                    pg.screenshot(path=os.path.join(RA, "anh", "%s_%s.jpg" % (may, sid)), type="jpeg", quality=60, full_page=False)
                    t = r["t"]
                    kq[sid] = {"ten": ten, "so_chu": len(t), "tran_ngang_px": max(0, r["rong"]), "loi": list(dict.fromkeys(nk["loi"]))[:10], "tai_hong": list(dict.fromkeys(nk["hong"]))[:20],
                               "chu_loi": [t[max(0, m.start() - 50):m.end() + 30].replace("\n", " ") for m in list(XAU.finditer(t))[:10]]}
                except Exception as e:
                    kq[sid] = {"ten": ten, "khong_mo_duoc": "%s %s" % (type(e).__name__, str(e)[:200])}
            ra["trang"][may] = kq
            if may == "may_tinh":
                with open(os.path.join(RA, "ho_so.txt"), "w", encoding="utf8") as f:
                    for m in MA:
                        try:
                            pg.evaluate("()=>window.atlShow('ho-so')")
                            pg.evaluate("(m)=>window.atlOpenProfile(m)", m)
                            pg.wait_for_timeout(5000)
                            f.write("===== %s =====\n%s\n\n" % (m, pg.evaluate("()=>document.getElementById('ho-so').innerText")))
                        except Exception as e:
                            f.write("===== %s ===== không mở được: %s\n\n" % (m, str(e)[:150]))
            pg.close()
        b.close()
    srv.shutdown()


def main():
    shutil.rmtree(RA, ignore_errors=True)
    os.makedirs(RA)
    ra = {"chup_luc": VN.strftime("%Y-%m-%d %H:%M giờ VN"), "ban_code": os.environ.get("GITHUB_SHA", "")[:7], "so_lieu": so_lieu()}
    try:
        trang(ra)
    except Exception as e:
        ra["loi_mo_trang"] = "%s %s" % (type(e).__name__, str(e)[:300])
    nd = os.path.join(SITE, "toan_bo", "index.txt")
    if os.path.exists(nd):
        shutil.copy(nd, os.path.join(RA, "noi_dung.txt"))
    with open(os.path.join(RA, "suc_khoe.json"), "w", encoding="utf8") as f:
        json.dump(ra, f, ensure_ascii=False, indent=1)
    print("Khám web:", len(ra["so_lieu"]["file"]), "file,", {k: len(v) for k, v in ra.get("trang", {}).items()}, ra.get("loi_mo_trang", ""))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("Khám web lỗi (bỏ qua):", type(e).__name__, str(e)[:200])
        sys.exit(0)
