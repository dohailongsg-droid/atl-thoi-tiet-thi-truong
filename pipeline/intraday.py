"""intraday.py — Số liệu TRONG PHIÊN HOSE từ bảng giá Vietcap (không cần thư viện ngoài).

Chạy mỗi ~5 phút trong giờ giao dịch (workflow live.yml). Ghi live_out/trong_phien.json.
Chỉ 3 lệnh gọi mạng chính: danh sách mã, bảng giá toàn bộ mã (1 request), chỉ số. Thêm tiêu đề tin từ RSS (không dùng AI).

Không ghi file khi không có phiên giao dịch hôm nay (cuối tuần, ngày lễ) để workflow không đẩy dữ liệu cũ.
Điểm "tạm tính" CHỈ là chỉ báo tham khảo trong phiên (chưa kiểm định như nhiệt kế v1.2, thiếu thanh khoản/làm mượt TB7);
vùng và tỷ trọng chính thức vẫn lấy từ nhiệt kế sau phiên.
"""
import csv, gzip, json, os, re, sys, time, datetime as dt, urllib.request
from concurrent.futures import ThreadPoolExecutor
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
OUTDIR = os.environ.get("LIVE_OUT", os.path.join(ROOT, "live_out"))
BASE = "https://trading.vietcap.com.vn/api"
HDR = {"User-Agent": "Mozilla/5.0", "Referer": "https://trading.vietcap.com.vn/",
       "Origin": "https://trading.vietcap.com.vn", "Content-Type": "application/json",
       "Accept-Encoding": "identity"}
ICT = dt.timezone(dt.timedelta(hours=7))
NGUONG = 6.5          # ngưỡng trần/sàn như nhiệt kế v1.2 (±6,5%)
BD_MIN_GT = 3.0       # tỷ đồng, ngưỡng thanh khoản để hiện mã trong Bảng điện theo ngành
MIN_GT = 10.0         # tỷ đồng, lọc mã đủ thanh khoản cho danh sách top
TRONG_SO = {"hukt": 25, "do_rong": 25, "tran_san": 20}   # thanh khoản không đưa vào bản tạm tính


def call(url, body=None, tries=3):
    last = None
    for a in range(tries):
        try:
            req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(),
                                         headers=HDR, method="GET" if body is None else "POST")
            raw = urllib.request.urlopen(req, timeout=40).read()
            try:
                return json.loads(raw)
            except Exception:
                return json.loads(gzip.decompress(raw))
        except Exception as e:
            last = e
            if a < tries - 1:
                time.sleep(3 * (a + 1))      # nguồn hay từ chối nhất thời: nghỉ rồi thử lại
    raise RuntimeError(f"{url.split('/api/')[-1]}: {last}")


def clamp(x, lo=0.0, hi=100.0):
    return max(lo, min(hi, x))


def phien(now):
    m = now.hour * 60 + now.minute
    if now.weekday() >= 5: return "Cuối tuần", False
    if m < 9 * 60: return "Chưa mở cửa", False
    if m < 9 * 60 + 15: return "Khớp lệnh định kỳ mở cửa (ATO)", True
    if m < 11 * 60 + 30: return "Khớp lệnh liên tục (sáng)", True
    if m < 13 * 60: return "Nghỉ trưa", True
    if m < 14 * 60 + 30: return "Khớp lệnh liên tục (chiều)", True
    if m < 14 * 60 + 45: return "Khớp lệnh định kỳ đóng cửa (ATC)", True
    if m < 15 * 60 + 5: return "Đóng cửa", True
    return "Đã đóng cửa", False


def chuyen_san():
    """299 mã từ HNX sang HOSE (28/12/2026): có ở mọi bảng, chỉ không tính vào điểm nhiệt kế tạm tính."""
    try:
        with open(os.path.join(HERE, "hnx_chuyen_san.txt"), encoding="utf-8") as f:
            return {x.strip() for x in f if x.strip() and not x.startswith("#")}
    except Exception:
        return set()


def sectors():
    p = os.path.join(HERE, "hose_sectors.csv")
    out = {}
    try:      # 299 mã chuyển từ HNX: ngành do pipeline lưu
        out.update({s: v[0] for s, v in json.load(open(os.path.join(HERE, "state", "hnx_cu.json"), encoding="utf-8")).items()})
    except Exception:
        pass
    try:
        with open(p, encoding="utf-8") as f:
            for r in csv.DictReader(f):
                out[r["symbol"]] = r["nganh"]
    except Exception:
        pass
    return out


def headlines(now_utc):
    """Tiêu đề tin mới nhất từ các RSS đã khai báo trong tin.py (không dùng AI)."""
    items, warn = [], []
    try:
        sys.path.insert(0, HERE)
        import tin
    except Exception as e:
        return [], [], [f"không nạp được tin.py: {e}"]
    for name, url in tin.FEEDS:
        try:
            raw = tin.fetch(url, timeout=15).decode("utf-8", "replace")
            raw = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", raw)
            root = ET.fromstring(raw.encode("utf-8"))
        except Exception as e:
            warn.append(f"{name}: {str(e)[:80]}")
            continue
        for it in root.iter("item"):
            title = (it.findtext("title") or "").strip()
            link = (it.findtext("link") or "").strip()
            when = tin.parse_when(it.findtext("pubDate") or it.findtext("{http://purl.org/dc/elements/1.1/}date"))
            if not title or not link or when is None:
                continue
            if now_utc - when > dt.timedelta(hours=8) or when > now_utc + dt.timedelta(minutes=5):
                continue
            items.append((when, name, title, link))
    items.sort(key=lambda x: x[0], reverse=True)
    seen, out = set(), []
    for when, name, title, link in items:
        if link in seen:
            continue
        seen.add(link)
        w = when.astimezone(ICT)
        out.append({"tieu_de": title, "link": link, "nguon": name, "luc": w.strftime("%H:%M"), "ngay": w.date().isoformat()})
    return out[:15], [x for x in out if "Straits" not in x["nguon"]][:40], warn


IQ = "https://iq.vietcap.com.vn/api/iq-insight-service/v1/company/"


def lay_free_float(syms):
    """Số cổ phiếu đang lưu hành (Vietcap IQ) của từng mã; mã lỗi thì bỏ qua."""
    def one(t):
        for a in range(3):
            try:
                req = urllib.request.Request(IQ + t, headers={"User-Agent": "Mozilla/5.0", "Referer": "https://trading.vietcap.com.vn/", "Accept-Encoding": "identity"})
                v = json.loads(urllib.request.urlopen(req, timeout=30).read())["data"].get("issueShare")
                return t, (int(v) if v else None)
            except Exception:
                time.sleep(1 + a)
        return t, None
    with ThreadPoolExecutor(12) as ex:
        return {t: v for t, v in ex.map(one, syms) if v}


def free_float_cache(ref, syms, today, canh_bao):
    """Ưu tiên bản của lượt cập nhật hằng ngày (live_ref.json). Nếu chưa có thì dùng bản lưu trên nhánh live (live_out/ff.json),
    quá 5 ngày hoặc chưa có thì tự lấy lại một lần rồi lưu."""
    if len(ref.get("cp") or {}) >= 200:
        return ref["cp"]
    path = os.path.join(OUTDIR, "ff.json")
    try:
        c = json.load(open(path, encoding="utf-8"))
        age = (dt.date.fromisoformat(today) - dt.date.fromisoformat(c["ngay"])).days
        if len(c.get("cp") or {}) >= 200 and age <= 5:
            return c["cp"]
    except Exception:
        pass
    try:
        ff = lay_free_float(syms)
        if len(ff) >= 200:
            os.makedirs(OUTDIR, exist_ok=True)
            json.dump({"ngay": today, "cp": ff}, open(path, "w", encoding="utf-8"), separators=(",", ":"))
            return ff
        canh_bao.append(f"lấy số cổ phiếu chỉ được {len(ff)} mã")
    except Exception as e:
        canh_bao.append(f"free-float: {str(e)[:80]}")
    return {}


def main():
    now_utc = dt.datetime.now(dt.timezone.utc)
    now = now_utc.astimezone(ICT)
    today = now.date().isoformat()
    canh_bao = []
    CS = chuyen_san()

    syms = [d["symbol"] for d in call(f"{BASE}/price/symbols/getByGroup?group=HOSE") if len(d["symbol"]) == 3 and d["symbol"] not in CS]
    if today >= "2026-12-28":
        syms += sorted(CS)
    board = call(f"{BASE}/price/symbols/getList", {"symbols": syms})
    idx = call(f"{BASE}/price/marketIndex/getList", {"symbols": ["VNINDEX", "VN30", "HNXIndex"]})

    vni = next((x for x in idx if x["symbol"] == "VNINDEX"), None)
    vdate = None
    if vni and vni.get("time"):
        vdate = dt.datetime.fromisoformat(vni["time"].replace("Z", "+00:00")).astimezone(ICT).date().isoformat()
    if vdate != today:
        print(f"intraday: hôm nay ({today}) không có phiên hoặc chưa có dữ liệu mới (chỉ số cập nhật {vdate}); không ghi file")
        return

    ref = {}
    try:
        ref = json.load(open(os.path.join(HERE, "state", "live_ref.json"), encoding="utf-8"))
    except Exception:
        canh_bao.append("thiếu state/live_ref.json: chưa có TB20 và hiệu ứng kiếm tiền")
    ref_ok = ref.get("ngay") and ref["ngay"] < today

    sec_map = sectors()
    rows = []
    for it in board:
        li, mp = it.get("listingInfo") or {}, it.get("matchPrice") or {}
        s = li.get("symbol")
        r = li.get("refPrice") or mp.get("referencePrice") or 0
        p = mp.get("matchPrice") or 0
        if not s or not r:
            continue
        val = float(mp.get("accumulatedValue") or 0) / 1000.0           # triệu đồng -> tỷ đồng
        pct = (p / r - 1) * 100 if p else 0.0
        rows.append({"ma": s, "gia": p, "ref": r, "pct": pct, "gt": val,
                     "o": mp.get("openPrice") or 0, "hi": mp.get("highest") or 0, "lo": mp.get("lowest") or 0,
                     "kl": float(mp.get("accumulatedVolume") or 0),
                     "nn_mua": float(mp.get("foreignBuyValue") or 0) / 1e9,
                     "nn_ban": float(mp.get("foreignSellValue") or 0) / 1e9})
    if len(rows) < 300:
        raise RuntimeError(f"bảng giá thiếu dữ liệu ({len(rows)} mã)")

    traded = [x for x in rows if x["gia"]]
    tang = sum(1 for x in traded if x["pct"] > 0.0001)
    giam = sum(1 for x in traded if x["pct"] < -0.0001)
    dung = len(traded) - tang - giam
    tran = sum(1 for x in traded if x["pct"] >= NGUONG)
    san = sum(1 for x in traded if x["pct"] <= -NGUONG)
    gtgd = sum(x["gt"] for x in rows)
    # điểm nhiệt kế tạm tính: chỉ rổ HOSE cũ (đã kiểm định); số hiển thị ở trên là toàn sàn
    tc = [x for x in traded if x["ma"] not in CS]
    tang_c = sum(1 for x in tc if x["pct"] > 0.0001)
    giam_c = sum(1 for x in tc if x["pct"] < -0.0001)
    tran_c = sum(1 for x in tc if x["pct"] >= NGUONG)
    san_c = sum(1 for x in tc if x["pct"] <= -NGUONG)

    # --- điểm tạm tính (3/4 thành phần của nhiệt kế v1.2) ---
    tp = {}
    if tang_c + giam_c > 0:
        tp["do_rong"] = round(tang_c / (tang_c + giam_c) * 100, 1)
    tp["tran_san"] = round(clamp(50 + 2.5 * (tran_c - san_c)), 1)
    hukt_n = None
    if ref_ok and ref.get("top10_hom_qua"):
        by = {x["ma"]: x for x in rows}
        ch = [by[m]["pct"] for m in ref["top10_hom_qua"] if m in by and by[m]["gia"]]
        if len(ch) >= 5:
            hukt_n = sum(ch) / len(ch)
            tp["hukt"] = round(clamp(50 + 10 * hukt_n), 1)
    w = sum(TRONG_SO[k] for k in tp)
    diem = round(sum(tp[k] * TRONG_SO[k] for k in tp) / w, 1) if w >= 40 else None

    try:
        tb20_ma = json.load(open(os.path.join(HERE, "state", "tb20_ma.json"), encoding="utf-8"))["tb20"]
    except Exception:
        tb20_ma = {}
    tb20 = ref.get("gtgd_tb20") if ref_ok else None
    if tb20:      # TB20 lưu của rổ cũ, cộng thêm mã chuyển sàn để so cùng phạm vi
        tb20 = round(tb20 + sum(v for m, v in tb20_ma.items() if m in CS and any(x["ma"] == m for x in rows)), 1)
    tk = {"gtgd_ty": round(gtgd, 1), "tb20_ty": tb20, "ty_le": round(gtgd / tb20, 2) if tb20 else None}

    nn_mua, nn_ban = sum(x["nn_mua"] for x in rows), sum(x["nn_ban"] for x in rows)
    for x in rows:
        x["nn_rong"] = x["nn_mua"] - x["nn_ban"]

    def lite(x, extra=None):
        d = {"ma": x["ma"], "gia": x["gia"], "pct": round(x["pct"], 2), "gtgd_ty": round(x["gt"], 1)}
        if extra:
            d.update(extra)
        return d

    liquid = [x for x in traded if x["gt"] >= MIN_GT]
    top_tang = [lite(x) for x in sorted(liquid, key=lambda x: -x["pct"])[:10]]
    top_giam = [lite(x) for x in sorted(liquid, key=lambda x: x["pct"])[:10]]
    top_gt = [lite(x) for x in sorted(rows, key=lambda x: -x["gt"])[:10]]
    nn_mua_top = [lite(x, {"rong_ty": round(x["nn_rong"], 1)}) for x in sorted(rows, key=lambda x: -x["nn_rong"])[:5]]
    nn_ban_top = [lite(x, {"rong_ty": round(x["nn_rong"], 1)}) for x in sorted(rows, key=lambda x: x["nn_rong"])[:5]]

    # mã tác động đến VN-Index (điểm) = VN-Index tham chiếu × thay đổi vốn hóa của mã / tổng vốn hóa (cổ phiếu lưu hành: cộng lại khớp mức tăng giảm thật của VN-Index)
    tac_dong = None
    ff = free_float_cache(ref, syms, today, canh_bao)
    vref = vni.get("refPrice")
    if len(ff) >= 200 and vref:
        tot_ff = sum(ff[x["ma"]] * x["ref"] for x in rows if x["ma"] in ff)
        if tot_ff > 0:
            pts = sorted(((x["ma"], vref * ff[x["ma"]] * (x["gia"] - x["ref"]) / tot_ff, x["pct"], x["gia"])
                          for x in traded if x["ma"] in ff), key=lambda t: -t[1])
            ups, dns = [t for t in pts if t[1] > 0], [t for t in pts if t[1] < 0]
            lech, tong = abs(sum(t[1] for t in pts) - (vni["price"] - vref)), sum(abs(t[1]) for t in pts)
            if lech > max(1.5, .15 * tong):      # cộng các mã không khớp chỉ số thật thì ẩn, không hiện số sai
                canh_bao.append(f"mã tác động lệch {lech:.1f} điểm so với VN-Index, tạm ẩn")
            else:
                tac_dong = {"tang_diem": round(sum(t[1] for t in ups), 2), "giam_diem": round(sum(t[1] for t in dns), 2),
                            "ds": [[t[0], round(t[1], 2), round(t[2], 2), t[3]] for t in ups[:9] + dns[-9:]]}

    # --- ô chỉ số: GTGD VN30, VN-Index loại Vin (ước tính), phái sinh VN30F1M. Lỗi phần nào thì bỏ phần đó, không làm hỏng file ---
    gt_hose = sum(x["gt"] for x in rows)
    vn30_info = vin = phai_sinh = None
    try:
        v30 = {d["symbol"] for d in call(f"{BASE}/price/symbols/getByGroup?group=VN30")}
        if len(v30) >= 25:
            vn30_info = {"gtgd_ty": round(sum(x["gt"] for x in rows if x["ma"] in v30), 0), "ty_le_hose": None}
            if gt_hose > 0:
                vn30_info["ty_le_hose"] = round(vn30_info["gtgd_ty"] / gt_hose, 3)
    except Exception as e:
        canh_bao.append(f"VN30: {str(e)[:60]}")
    try:
        VIN = ("VIC", "VHM", "VRE", "VPL")
        if tac_dong is not None and all(m in ff for m in VIN):
            c_vin = sum(vref * ff[x["ma"]] * (x["gia"] - x["ref"]) / tot_ff for x in traded if x["ma"] in VIN)
            base = vref * (1 - sum(ff[x["ma"]] * x["ref"] for x in rows if x["ma"] in VIN) / tot_ff)
            d_pts = (vni["price"] - vref) - c_vin
            vin = {"pct": round(d_pts / base * 100, 2), "diem_vin": round(c_vin, 1),
                   "gtgd_ty": round(sum(x["gt"] for x in rows if x["ma"] in VIN), 0), "uoc_tinh": True}
            vin["gtgd_loai_ty"] = round(gt_hose - vin["gtgd_ty"], 0)
            # mức điểm: cùng thang với đường "VN-Index trừ VIC, VHM, VRE, VPL" ở tab Thị trường (vin_loai_tru.json, đóng cửa phiên trước) x % ước tính hôm nay
            try:
                vj = json.load(open(os.path.join(HERE, "..", "site", "data", "vin_loai_tru.json"), encoding="utf-8"))
                dv = dt.date.fromisoformat(vj["ngay"][-1])
                if dv < dt.date.fromisoformat(today) and (dt.date.fromisoformat(today) - dv).days <= 5 and vj["ex"][-1]:
                    vin["diem"] = round(vj["ex"][-1] * (1 + vin["pct"] / 100), 1)
            except Exception:
                pass
    except Exception as e:
        canh_bao.append(f"loại Vin: {str(e)[:60]}")
    try:
        fl = [d["symbol"] for d in call(f"{BASE}/price/symbols/getByGroup?group=FUTURES")]
        fb = call(f"{BASE}/price/symbols/getList", {"symbols": fl})
        f1 = next((it for it in fb if (it.get("listingInfo") or {}).get("mappingSymbol") == "VN30F1M"), None)
        v30i = next((x for x in idx if x["symbol"] == "VN30"), None)
        if f1 and v30i and v30i.get("price"):
            mp1 = f1.get("matchPrice") or {}
            fp, fr = mp1.get("matchPrice") or 0, (f1.get("listingInfo") or {}).get("refPrice") or mp1.get("referencePrice") or 0
            if fp:
                phai_sinh = {"gia": fp, "pct": round((fp / fr - 1) * 100, 2) if fr else None,
                             "basis": round(fp - v30i["price"], 2), "kl": int(mp1.get("accumulatedVolume") or 0),
                             "hd": (f1.get("listingInfo") or {}).get("symbol")}
    except Exception as e:
        canh_bao.append(f"phái sinh: {str(e)[:60]}")

    grp = {}
    for x in traded:
        n = sec_map.get(x["ma"])
        if n:
            grp.setdefault(n, []).append(x)
    nganh = []
    for n, g in grp.items():
        if len(g) < 3:
            continue
        gt = sum(x["gt"] for x in g)
        pc = sum(x["pct"] * x["gt"] for x in g) / gt if gt > 0 else sum(x["pct"] for x in g) / len(g)
        nganh.append({"nganh": n, "pct": round(pc, 2), "so_ma": len(g),
                      "tang": sum(1 for x in g if x["pct"] > 0.0001), "giam": sum(1 for x in g if x["pct"] < -0.0001),
                      "gtgd_ty": round(gt, 1)})
    nganh.sort(key=lambda d: -d["pct"])

    # bảng điện theo ngành: mỗi ngành kèm danh sách mã thanh khoản đủ lớn [mã, %, GTGD tỷ]
    # v142: lọc theo GTGD TB20 (state/tb20_ma.json) để có mã ngay từ đầu phiên; mã chưa khớp lệnh hiện giá tham chiếu, 0%
    grp_all = {}
    for x in rows:
        n = sec_map.get(x["ma"])
        if n:
            grp_all.setdefault(n, []).append(x if x["gia"] else dict(x, gia=x["ref"]))
    bang_dien = []
    for n, g in grp_all.items():
        if len(g) < 3:
            continue
        big = sorted([x for x in g if x["gt"] >= BD_MIN_GT or tb20_ma.get(x["ma"], 0) >= BD_MIN_GT], key=lambda x: -x["gt"])
        info = next((d for d in nganh if d["nganh"] == n), None)
        bang_dien.append({"nganh": n, "pct": info["pct"] if info else 0.0, "so_ma": len(g),
                          "tang": info["tang"] if info else 0, "giam": info["giam"] if info else 0,
                          "gtgd_ty": info["gtgd_ty"] if info else 0,
                          "ma": [[x["ma"], round(x["pct"], 2), round(x["gt"]), round(x["gia"] / 1000.0, 2)] for x in big]})
    bang_dien.sort(key=lambda d: -d["pct"])

    chi_so = []
    for x in idx:
        if x["symbol"] == "HNXIndex" and today >= "2026-12-28":      # HNX ngừng tính HNX-Index
            continue
        if x["symbol"] in ("VNINDEX", "VN30", "HNXIndex") and x.get("price"):
            chi_so.append({"ma": x["symbol"], "gia": x["price"], "pct": round(x.get("changePercent") or 0, 2),
                           "tang": x.get("totalStockIncrease"), "giam": x.get("totalStockDecline"), "dung": x.get("totalStockNoChange")})

    # đường VN-Index theo từng phút + GTGD lũy kế HOSE của hôm nay và phiên liền trước (không phụ thuộc lịch chạy)
    vni_phut, gt_phut = [], None
    nen = {}
    for x in traded:                     # nến ngày đang chạy (nghìn đồng) cho tab Đồ thị: [mở, cao, thấp, đóng, khối lượng]
        p_ = x["gia"]
        o_ = x["o"] or p_
        nen[x["ma"]] = [round(o_ / 1000.0, 2), round(max(x["hi"] or p_, p_, o_) / 1000.0, 2),
                        round(min(x["lo"] or p_, p_, o_) / 1000.0, 2), round(p_ / 1000.0, 2), int(x["kl"])]
    try:      # mã HNX/UPCoM đang theo dõi: chỉ thêm nến trong phiên cho Đồ thị và Hồ sơ mã
        ng = [m for m in json.load(open(os.path.join(HERE, "state", "ma_ngoai.json"), encoding="utf-8"))["ma"] if m not in nen]
        ng = sorted(set(ng) | (CS - set(nen) if today < "2026-12-28" else set()))
        for it in (call(f"{BASE}/price/symbols/getList", {"symbols": ng}) if ng else []):
            li, mp = it.get("listingInfo") or {}, it.get("matchPrice") or {}
            p_ = mp.get("matchPrice") or 0
            if li.get("symbol") and p_ and float(mp.get("accumulatedVolume") or 0) > 0:
                o_ = mp.get("openPrice") or p_
                nen[li["symbol"]] = [round(o_ / 1000.0, 2), round(max(mp.get("highest") or p_, p_, o_) / 1000.0, 2),
                                     round(min(mp.get("lowest") or p_, p_, o_) / 1000.0, 2), round(p_ / 1000.0, 2), int(float(mp.get("accumulatedVolume") or 0))]
    except Exception as e:
        canh_bao.append(f"nến mã ngoài HOSE: {str(e)[:60]}")
    try:
        j = call(f"{BASE}/chart/OHLCChart/gap-chart",
                 {"timeFrame": "ONE_MINUTE", "symbols": ["VNINDEX"], "to": int(now_utc.timestamp()) + 300, "countBack": 800})
        it = j[0] if j else None
        if it:
            byday = {}
            td = [(float(o_), float(h_), float(l_), float(c_), float(av)) for t, o_, h_, l_, c_, av, vv in
                  zip(it["t"], it["o"], it["h"], it["l"], it["c"], it["accumulatedVolume"], it["v"])
                  if dt.datetime.fromtimestamp(int(t), ICT).date().isoformat() == today]
            if td:
                nen["VNINDEX"] = [round(td[0][0], 2), round(max(x[1] for x in td), 2), round(min(x[2] for x in td), 2),
                                  round(td[-1][3], 2), int(td[-1][4])]
            for t, c, av in zip(it["t"], it["c"], it["accumulatedValue"]):
                bar = dt.datetime.fromtimestamp(int(t), ICT)
                d0 = bar.date().isoformat()
                hm = bar.strftime("%H:%M")
                if d0 == today:
                    vni_phut.append([hm, round(float(c), 2)])
                byday.setdefault(d0, []).append((bar, hm, float(av) / 1000.0))      # triệu đồng -> tỷ đồng

            def thin(L):   # giữ mỗi 5 phút + điểm cuối
                out = [[hm, round(v)] for b, hm, v in L if b.minute % 5 == 0]
                if L and (not out or out[-1][0] != L[-1][1]):
                    out.append([L[-1][1], round(L[-1][2])])
                return out
            days = sorted(byday)
            if today in byday:
                prevs = [d0 for d0 in days if d0 < today and len(byday[d0]) >= 150]    # bỏ ngày chỉ có vài nến đầu cửa sổ
                gt_phut = {"hom_nay": thin(byday[today]), "ngay_truoc": prevs[-1] if prevs else None,
                           "truoc": thin(byday[prevs[-1]]) if prevs else []}
    except Exception as e:
        canh_bao.append(f"đường VN-Index/GTGD theo phút: {str(e)[:80]}")

    tin_moi, tin_vn, tin_warn = headlines(now_utc)
    canh_bao += tin_warn

    # --- chuỗi điểm trong ngày (đọc bản trước đó nếu cùng ngày) ---
    chuoi, chuoi_truoc = [], []
    try:
        prev = json.load(open(os.path.join(OUTDIR, "prev.json"), encoding="utf-8"))
        if prev.get("ngay") == today:
            chuoi, chuoi_truoc = prev.get("chuoi", []), prev.get("chuoi_truoc", [])
        else:      # sang phiên mới: giữ chuỗi phiên trước để so khớp lệnh cùng giờ
            chuoi_truoc = [{"gio": x["gio"], "gtgd": x["gtgd"]} for x in prev.get("chuoi", [])]
    except Exception:
        pass
    gio = now.strftime("%H:%M")
    if not chuoi or chuoi[-1].get("gio") != gio:
        chuoi.append({"gio": gio, "vni": vni["price"], "diem": diem, "do_rong": tp.get("do_rong"),
                      "gtgd": round(gtgd, 0), "ngoai": round(nn_mua - nn_ban, 1), "tang": tang, "giam": giam, "san": san})
    chuoi = chuoi[-80:]

    label, live = phien(now)
    out = {"ngay": today, "cap_nhat": now_utc.isoformat(timespec="seconds"), "gio": gio,
           "phien": label, "dang_giao_dich": live,
           "chi_so": chi_so, "vni_ref": vni.get("refPrice"), "vni_phut": vni_phut, "gt_phut": gt_phut, "tac_dong": tac_dong,
           "vn30_info": vn30_info, "vin": vin, "phai_sinh": phai_sinh,
           "do_rong": {"tang": tang, "giam": giam, "dung": dung, "tran": tran, "san": san},
           "nhiet_ke": {"diem_tam": diem, "thanh_phan": tp, "trong_so_dung": w,
                        "hukt_tb_pct": None if hukt_n is None else round(hukt_n, 2),
                        "hom_qua": ref.get("nhiet_ke") if ref_ok else None},
           "thanh_khoan": tk,
           "khoi_ngoai": {"mua_ty": round(nn_mua, 1), "ban_ty": round(nn_ban, 1), "rong_ty": round(nn_mua - nn_ban, 1),
                          "top_mua": nn_mua_top, "top_ban": nn_ban_top},
           "top_tang": top_tang, "top_giam": top_giam, "top_gtgd": top_gt,
           "nganh": nganh, "bang_dien": bang_dien,
           "pct_ma": {x["ma"]: [round(x["pct"], 2), round(x["gt"], 1), round(x["gia"] / 1000.0, 2)] for x in traded}, "nn_ma": {x["ma"]: round(x["nn_rong"], 2) for x in rows if x["nn_mua"] or x["nn_ban"]}, "tin_moi": tin_moi, "tin_vn": tin_vn, "chuoi": chuoi, "chuoi_truoc": chuoi_truoc, "canh_bao": canh_bao}
    os.makedirs(OUTDIR, exist_ok=True)
    with open(os.path.join(OUTDIR, "trong_phien.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(OUTDIR, "nen_nay.json"), "w", encoding="utf-8") as f:     # nến hôm nay mọi mã, tách file để tab Bảng giá không phải tải thêm
        json.dump({"ngay": today, "cap_nhat": now_utc.isoformat(timespec="seconds"), "gio": gio, "phien": label, "nen": nen},
                  f, ensure_ascii=False, separators=(",", ":"))
    print(f"intraday {gio}: VNI {vni['price']} | tăng/giảm {tang}/{giam} | trần/sàn {tran}/{san} | "
          f"GTGD {gtgd:,.0f} tỷ | điểm tạm {diem} | tin {len(tin_moi)} | cảnh báo {len(canh_bao)}")


if __name__ == "__main__":
    main()
