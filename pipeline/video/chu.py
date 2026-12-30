"""Bài chữ TikTok: đọc tab TikTok_text (Sheet công khai), dựng 1 ảnh rồi ghép nhạc nền thành video 12 giây, hẹn đăng qua Buffer. Mỗi khung giờ một bài.
Cột: Ngày viết | Loại | Câu trên ảnh | Caption | Duyệt | Bình luận đầu tiên. Loại "ca_nhan" tự đăng; "doanh_nghiep" tự đăng khi dòng Nguồn có báo chính thống (BAO); "cho_duyet" hoặc doanh_nghiep thiếu nguồn thì chờ Duyệt = ok; Duyệt = bỏ thì không đăng.
Khung giờ: 20:00 mỗi ngày; thứ 3 và thứ 5 thêm 12:00 (các trưa khác đã có video).
Chạy: chu.py chon (chọn bài, dựng ảnh, ghi sổ "đang gửi") rồi đẩy nhánh "chu", sau đó chu.py dang (gọi Buffer). Ghi sổ trước khi gọi nên lỗi giữa chừng không đăng trùng.
Môi trường: KHO_CHU, BUFFER_API_KEY, GH_RAW, CHU_URL, EP_GIO=1 (chạy tay: lấy khung giờ kế tiếp), CHU_CSV (thử), NOW_VN (thử), DRY=1."""
import csv, datetime as dt, hashlib, html, io, json, os, re, sys, time, urllib.request, urllib.error
H = os.path.dirname(os.path.abspath(__file__)); KHO = os.path.abspath(os.environ.get("KHO_CHU", "kho_chu")); SO = KHO + "/so.json"; os.makedirs(KHO, exist_ok=True)
VN = dt.datetime.fromisoformat(os.environ["NOW_VN"]) if os.environ.get("NOW_VN") else dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
S = json.load(open(SO, encoding="utf-8")) if os.path.exists(SO) else []; EP = os.environ.get("EP_GIO") == "1"; DRY = os.environ.get("DRY") == "1"
def cat(): json.dump(S, open(SO, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
def khung():
    K = [dt.datetime.combine(VN.date() + dt.timedelta(days=d), dt.time(h)) for d in (0, 1) for h in ((12, 20) if (VN.date() + dt.timedelta(days=d)).isoweekday() in (2, 4) else (20,))]
    for k in K:
        tre = (VN - k).total_seconds() / 60
        if EP and tre < 0 or -100 <= tre <= 90: return k
BAO = "vnexpress|tuổi trẻ|thanh niên|tiền phong|người lao động|vietnamnet|dân trí|cafef|vneconomy|vietstock|tin nhanh chứng khoán|đầu tư chứng khoán|báo đầu tư|thời báo tài chính|thời báo ngân hàng|vietnamplus|ttxvn|bnews|vtv|vov|nhân dân|báo chính phủ|chinhphu|pháp luật|công thương|người quan sát|znews|zing|lao động|reuters|bloomberg|cnbc|hose|hnx|ủy ban chứng khoán|ubcknn|ngân hàng nhà nước|cục thống kê"
def co_bao(cap): return any(re.search(BAO, l.lower()) for l in cap.splitlines() if l.strip().lower().startswith("nguồn"))
def bai():
    u = "https://docs.google.com/spreadsheets/d/1S5oWd3ntaJzK8PpnFhe2uBz8Y2J_x0RdBdfIlymh-XI/gviz/tq?tqx=out:csv&headers=1&sheet=TikTok_text"
    t = open(os.environ["CHU_CSV"], encoding="utf-8").read() if os.environ.get("CHU_CSV") else urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=40).read().decode("utf-8")
    R = list(csv.reader(io.StringIO(t)))
    if not R or len(R[0]) < 5 or "câu trên ảnh" not in R[0][2].lower(): sys.exit("Không đọc được tab TikTok_text.")      # thiếu tab thì Google trả tab đầu tiên
    ra = []
    for i, x in enumerate(R[1:]):
        x += [""] * (6 - len(x)); cau, cap, d = x[2].strip(), x[3].strip(), x[4].strip().lower(); k = hashlib.sha1(cau.encode()).hexdigest()[:12]
        try: tuoi = (VN.date() - dt.date.fromisoformat(x[0].strip()[:10])).days
        except ValueError: continue
        if not cau or len(cau) > 220 or len(cap) < 80 or not 0 <= tuoi <= 4 or d in ("bỏ", "bo", "không", "khong") or any(z["khoa"] == k for z in S): continue
        duyet = d in ("ok", "oke", "x", "duyệt", "duyet")
        lo = x[1].strip()
        if not (duyet or lo == "ca_nhan" or lo == "doanh_nghiep" and co_bao(cap)): continue
        ra.append(((0 if duyet else 1, tuoi, i), dict(khoa=k, cau=cau, caption=cap[:2150])))      # bài đã bấm ok đi trước, rồi bài mới nhất
    return [b for _, b in sorted(ra, key=lambda z: z[0])]
NEN = dict(kem=("#f5eee2", "#13263f", "<i style='left:90px;top:330px;width:150px;height:14px;border-radius:7px;background:#c23820'></i>", "left:90px;right:120px;top:400px;height:1050px"),
    toi=("radial-gradient(circle at 25% 15%,#26364e,#0d141f 65%)", "#f6f1e6", "", "left:90px;right:120px;top:260px;height:1200px;align-items:center"),
    do=("#a32420", "#4a2314", "<i style='left:80px;right:80px;top:300px;bottom:420px;background:#fbf4e1;border-radius:26px;box-shadow:0 20px 50px #0005'></i><i style='left:50%;top:265px;width:70px;height:70px;margin-left:-35px;border-radius:50%;background:#e9b949;box-shadow:0 6px 12px #0004'></i>", "left:140px;right:140px;top:370px;height:1060px;align-items:center;text-align:center"))
def anh(b, ra):
    from playwright.sync_api import sync_playwright
    ds = ["toi", "kem"] + (["do"] if VN.month in (12, 1, 2) else []); cu = [z.get("nen") for z in S]; b["nen"] = min(ds, key=lambda n: max([i for i, c in enumerate(cu) if c == n], default=-1)); nen, mau, them, khoi = NEN[b["nen"]]
    t = f"""<meta charset=utf-8><style>@font-face{{font-family:M;src:url('file://{H}/phong/m.woff2')}}body{{margin:0;width:1080px;height:1920px;position:relative;overflow:hidden;background:{nen};color:{mau};font:800 96px/1.24 M}}i{{position:absolute;display:block}}#k{{position:absolute;display:flex;{khoi}}}#c{{width:100%;text-wrap:balance}}</style>{them}<div id=k><div id=c>{html.escape(b['cau'])}</div></div>"""
    f = KHO + "/_t.html"; open(f, "w", encoding="utf-8").write(t)
    with sync_playwright() as p:
        w = p.chromium.launch(); g = w.new_page(viewport={"width": 1080, "height": 1920}); g.goto("file://" + f); g.evaluate("document.fonts.ready")
        g.evaluate("()=>{const k=document.getElementById('k'),c=document.getElementById('c');let s=96;while(s>48&&(c.scrollHeight>k.clientHeight||c.scrollWidth>k.clientWidth+1))document.body.style.fontSize=(s-=3)+'px'}"); g.wait_for_timeout(200)
        g.screenshot(path=ra, type="jpeg", quality=92); w.close()
    os.remove(f)
DAI_GIAY = 12
def ghep(jpg, mp4, hat):
    """Ảnh đứng yên + nhạc 'ra trận' -> video. Lỗi thì trả False, bài vẫn đăng dạng ảnh."""
    import subprocess
    wav = KHO + "/_n.wav"
    try:
        from nhac import tao
        tao(DAI_GIAY, wav, int(hat, 16) % 10**6)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-framerate", "30", "-i", jpg, "-i", wav, "-t", str(DAI_GIAY), "-vf", "format=yuv420p",
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", mp4], check=True, timeout=300)
        return True
    except Exception as x:
        print("Không ghép được nhạc, đăng ảnh:", type(x).__name__, str(x)[:200]); return False
    finally:
        if os.path.exists(wav): os.remove(wav)
def chon():
    k = khung()
    if not k: print("Chưa tới khung giờ."); return
    ks = k.strftime("%Y-%m-%d %H:%M")
    if any(z["gio"] == ks for z in S): print("Khung", ks, "đã có bài."); return
    B = bai()
    if not B: print("Không có bài nào đủ điều kiện cho", ks); return
    b = B[0]; b.update(gio=ks, file=k.strftime("%Y%m%d-%H%M") + "-" + b["khoa"] + ".jpg", tt="dang_gui"); anh(b, KHO + "/" + b["file"])
    v = b["file"][:-4] + ".mp4"
    if ghep(KHO + "/" + b["file"], KHO + "/" + v, b["khoa"]): b["video"] = v
    S.append(b); cat()
    giu = {z.get(t) for z in S[-20:] for t in ("file", "video")}
    for f in os.listdir(KHO):
        if f.endswith((".jpg", ".mp4")) and f not in giu: os.remove(KHO + "/" + f)
    print("Chọn cho", ks, "|", b["nen"], "|", b["cau"])
def goi(q, **v):
    K = re.sub(r"\s", "", os.environ.get("BUFFER_API_KEY", ""))
    try: d = json.loads(urllib.request.urlopen(urllib.request.Request("https://api.buffer.com", data=json.dumps({"query": q, "variables": v}).encode(), headers={"Content-Type": "application/json", "Authorization": "Bearer " + K, "User-Agent": "atl-chu"}), timeout=60).read())
    except urllib.error.HTTPError as x: raise RuntimeError(f"Buffer trả lỗi {x.code}: " + x.read().decode("utf-8", "replace")[:300])
    if d.get("errors"): raise RuntimeError("; ".join(str(z.get("message")) for z in d["errors"])[:400])
    return d["data"]
def dang():
    b = S[-1] if S else None
    if not b or b["tt"] != "dang_gui" or b.get("lan"): print("Không có bài chờ gửi."); return 0
    anh_u = os.environ.get("GH_RAW", "https://raw.githubusercontent.com/dohailongsg-droid/atl-thoi-tiet-thi-truong/chu").rstrip("/") + "/" + b["file"]
    gio = max(dt.datetime.fromisoformat(b["gio"]), VN + dt.timedelta(minutes=10)); due = (gio - dt.timedelta(hours=7)).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    I = dict(text=b["caption"], channelId="thu", schedulingType="automatic", mode="customScheduled", dueAt=due, assets=[{"image": {"url": anh_u}}], metadata={"tiktok": {"title": b["cau"] if len(b["cau"]) <= 90 else b["cau"][:87].rsplit(" ", 1)[0] + "…"}})
    video_u = os.environ.get("CHU_URL", "https://chu.atl-video-k7q2x.pages.dev").rstrip("/") + "/" + b["video"] if b.get("video") else ""
    if DRY:
        if video_u: I["assets"] = [{"video": {"url": video_u}}]
        print(json.dumps(I, ensure_ascii=False, indent=1)); return 0
    def co_file(u, loai, lan):
        for _ in range(lan):
            try:
                if loai in urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).headers.get("Content-Type", ""): return True
            except Exception: pass
            time.sleep(10)
        return False
    if video_u and co_file(video_u, "video", 18): I["assets"] = [{"video": {"url": video_u}}]
    elif not co_file(anh_u, "image", 18): b["tt"] = "loi: ảnh chưa lên"; cat(); return 1
    elif video_u: print("Video chưa lên trang, đăng dạng ảnh.")
    M = "mutation Dang($input: CreatePostInput!) { createPost(input: $input) { ... on PostActionSuccess { post { id dueAt } } ... on MutationError { message } } }"
    try:
        co = [c for o in goi("query { account { organizations { id } } }")["account"]["organizations"] for c in goi("query Kenh($o: OrganizationId!) { channels(input: { organizationId: $o }) { id service } }", o=o["id"])["channels"] if c["service"].lower() == "tiktok"]
        if not co: raise RuntimeError("Buffer chưa nối TikTok")
        I["channelId"] = co[0]["id"]
        try: r = goi(M, input=I)["createPost"]
        except RuntimeError as x:
            if "video" not in I["assets"][0]: raise
            r = dict(message=str(x))
        if not r.get("post") and "video" in I["assets"][0]:      # Buffer không nhận video: vẫn đăng bài bằng ảnh
            print("Buffer không nhận video (" + str(r.get("message"))[:200] + "), đăng dạng ảnh.")
            I["assets"] = [{"image": {"url": anh_u}}]; r = goi(M, input=I)["createPost"]
        if not r.get("post"): raise RuntimeError(str(r.get("message")))
        b["tt"], b["id"] = "da_hen", r["post"]["id"]; b["kieu"] = "video" if "video" in I["assets"][0] else "anh"; print(f"Đã hẹn TikTok ({'video có nhạc' if b['kieu'] == 'video' else 'ảnh'}) lúc {gio:%H:%M %d/%m}:", b["cau"]); cat(); return 0
    except Exception as x: b["tt"] = "loi: " + str(x)[:200]; print("Lỗi:", x); cat(); return 1
if __name__ == "__main__": sys.exit(dang() if sys.argv[1:] == ["dang"] else chon())
