"""dinh_gia_thi_truong.py — dữ liệu cho thẻ "Định giá & đòn bẩy thị trường" (tab Thị trường) -> dash_out/dinh_gia_thi_truong.json

1. P/E, P/B của VN-Index theo ngày, từ 01/2018, kèm bản loại nhóm Vin (pe_loai_vin.py) (Vietcap IQ market-watch/index-valuation).
   Cách tính của Vietcap khác FireAnt/TradingView nên số có thể lệch vài phần trăm; thẻ ghi rõ nguồn.
2. "Cho vay của công ty chứng khoán" theo quý: cộng khoản "Các khoản cho vay" (mục BSS215, gồm margin và ứng trước tiền bán)
   trong BCTC của nhóm công ty chứng khoán niêm yết dưới đây. KHÔNG phải số tổng margin toàn thị trường (không có nguồn miễn phí),
   và trễ khoảng 4 tuần sau khi hết quý. Tỷ lệ = cho vay / vốn chủ của chính nhóm đó, để so các quý với nhau.
   v98: thêm TCX, VPX, VCK, PHS; giữ toàn bộ quý từ 2018; thêm "ty_le_vh" = cho vay / vốn hoá HOSE cuối quý (%).
   Vốn hoá HOSE theo quý = cộng marketCap (Vietcap statistics-financial) của các mã trong hose_sectors.csv,
   lưu ở state/von_hoa_quy.json (tải lại tối đa 1 lần/7 ngày). Quý thiếu dữ liệu (ít mã) thì ước bằng
   quý trước × biến động VN-Index. Kiểm định: claude/margin-kiem-dinh.md (không báo trước được các đợt giảm).

Lỗi nguồn: giữ nguyên file lượt trước, không làm dừng pipeline."""
import json, os, sys, time, datetime, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "dash_out", "dinh_gia_thi_truong.json")
IQ = "https://iq.vietcap.com.vn/api/iq-insight-service/v1/"
HDR = {"User-Agent": "Mozilla/5.0", "Referer": "https://trading.vietcap.com.vn/",
       "Origin": "https://trading.vietcap.com.vn", "Accept-Encoding": "identity"}
# công ty chứng khoán niêm yết (HOSE/HNX/UPCoM); thiếu mã nào thì số chỉ là của nhóm còn lại, đã ghi số công ty (n)
CTCK = ["SSI", "VND", "VCI", "HCM", "SHS", "MBS", "FTS", "BSI", "CTS", "AGR", "VIX", "ORS", "TVS", "BVS", "VDS", "SBS",
        "APS", "TCI", "DSC", "VFS", "BMS", "APG", "ART", "PSI", "HAC", "EVS", "IVS", "VUA", "TCX", "VPX", "VCK", "PHS"]
TU = "2018-01-01"
STATE_VH = os.path.join(HERE, "state", "von_hoa_quy.json")


def get(url, tries=3):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers=HDR)
            with urllib.request.urlopen(req, timeout=40) as r:
                j = json.loads(r.read().decode("utf-8"))
            if j.get("successful") or j.get("status") == 200:
                return j.get("data")
        except Exception:
            pass
        time.sleep(1.5 * (k + 1))
    return None


def _tho(kind, d0, d1, ma="VNINDEX"):
    d = get(IQ + "market-watch/index-valuation?type=%s&comGroupCode=%s&fromDate=%s&toDate=%s" % (kind, ma, d0, d1))
    v = (d or {}).get("values") or []
    return [(x["date"], float(x["value"])) for x in v if x.get("value") is not None]


def loc_nhay(X, R, R2=None, nguong=0.04, ve=0.025):
    """Chặn lỗi nguồn: P/E và P/B của VN-Index CÙNG nhảy từ 4% so với VN100 trong 1 phiên thì không phải do giá hay lợi nhuận
    (kiểm 6/2020–12/2026, 1.638 phiên: chỉ báo 18/3/2022 và 24/12/2026, đều là số hỏng). Từ phiên đó lấy số cũ nhân theo thay đổi của VN100
    cho tới khi số nguồn về lại sát mức cũ (lệch dưới 2,5%). 24/12/2026: nguồn cộng lợi nhuận và vốn chủ của các công ty HNX sắp sang HOSE
    vào mẫu số nhưng chưa cộng vốn hoá (suy từ P/E ra 5,5%, từ P/B ra 5,7% vốn hoá, khớp nhau).
    R2 (VN30) làm trọng tài: nếu VN100 lệch hẳn so với VN30 còn VN-Index thì không, tức số của VN100 hỏng (18/3/2022), bỏ qua phiên đó.
    X, R: {"PE": [(ngày, số)], "PB": [...]} của VN-Index và VN100. Trả về (X đã sửa, danh sách ngày bị sửa)."""
    K = ("PE", "PB")
    x = {k: {d[:10]: v for d, v in X[k]} for k in K}
    r = {k: {d[:10]: v for d, v in R[k]} for k in K}
    ng = sorted(d for d in set(x["PE"]) & set(x["PB"]) & set(r["PE"]) & set(r["PB"]) if d >= "2020-06-01")   # trước đó hai chuỗi tính khác cách, không so được
    ty = lambda k, d: x[k][d] / r[k][d]
    r2 = {k: {d[:10]: v for d, v in R2[k]} for k in K} if R2 and all(R2.values()) else None

    def vn100_hong(d, m):
        if not r2 or any(z not in r2[k] for k in K for z in (d, m)):
            return False
        g = lambda a, k: abs((a[k][d] / r2[k][d]) / (a[k][m] / r2[k][m]) - 1)
        return any(g(r, k) >= nguong and g(x, k) < nguong for k in K)
    sua, moc, tr = {}, None, None
    for d in ng:
        if tr:
            m = moc or tr
            if moc is None and vn100_hong(d, m):
                continue
            l = [ty(k, d) / ty(k, m) - 1 for k in K]
            if moc is None:
                if min(map(abs, l)) >= nguong and l[0] * l[1] > 0:
                    moc = tr
            elif max(map(abs, l)) < ve:
                moc = None
            if moc:
                sua[d] = {k: x[k][moc] * r[k][d] / r[k][moc] for k in K}
        tr = d
    return {k: [(d, sua[d[:10]][k] if d[:10] in sua else v) for d, v in X[k]] for k in K}, sorted(sua), moc


_NHO = {}


def series(kind, d0, d1):
    if (d0, d1) in _NHO:
        return _NHO[(d0, d1)][kind]
    X = {k: _tho(k, d0, d1) for k in ("PE", "PB")}
    R = {k: _tho(k, d0, d1, "VN100") or _tho(k, d0, d1, "VN30") for k in ("PE", "PB")}
    if all(X.values()) and all(R.values()):
        R2 = {k: _tho(k, d0, d1, "VN30") for k in ("PE", "PB")}
        X, sua, dang = loc_nhay(X, R, R2)
        if sua:
            print("dinh_gia_thi_truong: P/E, P/B nguồn hỏng, đã thay %d phiên (%s)%s" % (len(sua), ", ".join(sua[-5:]), "; CÒN HỎNG từ sau " + dang if dang else ""))
    else:
        print("dinh_gia_thi_truong: thiếu số VN100 để đối chiếu, dùng số nguồn")
    _NHO[(d0, d1)] = X
    return X[kind]


def stat(s):
    vals = [v for _, v in s]
    if len(vals) < 100:
        return None
    cur = vals[-1]
    srt = sorted(vals)
    below = sum(1 for v in vals if v < cur) / len(vals) * 100
    return {"hien_tai": round(cur, 2), "ngay": s[-1][0], "pct_thap_hon": round(below, 0),
            "min": round(srt[0], 2), "max": round(srt[-1], 2), "trung_vi": round(srt[len(srt) // 2], 2),
            "tu_ngay": s[0][0]}


def thin(s, step=2, giu=()):
    """giảm số điểm để file gọn: giữ mỗi `step` phiên và luôn giữ điểm cuối"""
    o = [x for i, x in enumerate(s) if i % step == 0 or i == len(s) - 1 or x[0][:10] in giu]
    return [[a, round(b, 2)] for a, b in o]


def day_cu(s, moc=11.0, cach=180):
    """các đáy P/E cũ: mỗi đợt P/E xuống dưới `moc` (các đợt cách nhau trên `cach` ngày) lấy phiên thấp nhất; bỏ đợt đang diễn ra"""
    dot = []
    for d, v in s:
        if v >= moc:
            continue
        t = datetime.date.fromisoformat(d[:10])
        if dot and (t - dot[-1][0]).days <= cach:
            dot[-1][0] = t; dot[-1][1].append((v, d[:10]))
        else:
            dot.append([t, [(v, d[:10])]])
    cuoi = datetime.date.fromisoformat(s[-1][0][:10])
    return [min(x[1])[1] for x in dot if (cuoi - x[0]).days > cach]


def ctck_quarters():
    def one(tk):
        d = get(IQ + "company/%s/financial-statement?section=BALANCE_SHEET" % tk)
        q = (d or {}).get("quarters") or []
        out = {}
        for r in q:
            ln, yr = r.get("lengthReport"), r.get("yearReport")
            if ln in (1, 2, 3, 4) and yr and r.get("bss215") is not None and r.get("bsa78"):
                out[(int(yr), int(ln))] = (float(r["bss215"]), float(r["bsa78"]), (r.get("publicDate") or "")[:10])
        return tk, out
    with ThreadPoolExecutor(6) as ex:
        res = list(ex.map(one, CTCK))
    qs = {}
    for tk, o in res:
        for k, (loan, eq, pub) in o.items():
            a = qs.setdefault(k, {"loan": 0.0, "eq": 0.0, "n": 0, "pub": ""})
            a["loan"] += loan; a["eq"] += eq; a["n"] += 1; a["pub"] = max(a["pub"], pub)
    keys = sorted(qs)
    if not keys:
        return None
    # chỉ giữ quý có đủ phần lớn công ty (tránh quý mới nhất mới có vài công ty công bố làm số tụt giả)
    nmax = max(a["n"] for a in qs.values())
    keys = [k for k in keys if qs[k]["n"] >= 0.8 * nmax]
    rows = []
    for k in keys:
        a = qs[k]
        rows.append({"quy": "%dQ%d" % k, "cho_vay_ty": round(a["loan"] / 1e9, 0), "von_chu_ty": round(a["eq"] / 1e9, 0),
                     "ty_le": round(a["loan"] / a["eq"] * 100, 1), "n": a["n"], "cong_bo_den": a["pub"]})
    try:
        vh = von_hoa_quy([r["quy"] for r in rows])
        for r in rows:
            c = vh.get(r["quy"])
            if c:
                r["von_hoa_ty"] = round(c, 0); r["ty_le_vh"] = round(r["cho_vay_ty"] / c * 100, 2)
    except Exception as e:
        print("dinh_gia_thi_truong: vốn hoá lỗi, bỏ tỷ lệ cho vay/vốn hoá:", str(e)[:150])
    phien = None
    try:      # v112: dư nợ cho vay / tổng GTGD HOSE 20 phiên cuối quý (%); lỗi thì bỏ, trang tự về ô một đường
        tk = gtgd20_quy({r["quy"] for r in rows})
        for r in rows:
            g = tk.get(r["quy"])
            if g and g > 0:
                r["gtgd20_ty"] = round(g, 0); r["ty_le_tk"] = round(r["cho_vay_ty"] / g * 100, 1)
                r["so_phien"] = round(r["cho_vay_ty"] / (g / 20), 1)
        # v127: mẫu số = KHỚP LỆNH HOSE (bỏ thoả thuận, cùng cách đo với ô VN-Index và các báo cáo quỹ); thiếu dữ liệu thì giữ cách cũ (gồm thoả thuận)
        kl = []
        try:
            kl = khop_ngay()
        except Exception as e:
            print("dinh_gia_thi_truong: khớp lệnh lỗi, dùng tổng GTGD:", str(e)[:100])
        if kl:
            kq = tb20_cuoi_quy(kl, {r["quy"] for r in rows})
            for r in rows:
                if kq.get(r["quy"]):
                    r["khop20_ty"] = round(kq[r["quy"]], 0)
                    r["so_phien"] = round(r["cho_vay_ty"] / kq[r["quy"]], 1)
                    r["do"] = "khop"
                    if r.get("gtgd20_ty"):
                        r["ty_le_khop"] = round(kq[r["quy"]] * 20 / r["gtgd20_ty"] * 100, 0)
            ql = [r for r in rows if r.get("ty_le_khop")][-4:]
            if ql:
                print("dinh_gia_thi_truong: khớp lệnh / tổng GTGD 4 quý gần nhất: " + ", ".join("%s %d%%" % (r["quy"], r["ty_le_khop"]) for r in ql))
            # v131: chuỗi khớp lệnh tự cộng từ giá đã điều chỉnh và chỉ gồm mã còn niêm yết, nên các năm xa thấp hơn thực rất nhiều (2019 có thể chỉ còn 1/3)
            # → chỉ dùng trực tiếp cho 4 quý gần nhất; quý cũ hơn = tổng GTGD × tỷ lệ khớp lệnh trung vị của 4 quý gần nhất (giới hạn 60–100%)
            if ql:
                sh = sorted(r["ty_le_khop"] for r in ql)[len(ql) // 2] / 100
                sh = min(1.0, max(0.6, sh))
                gan = {r["quy"] for r in ql}
                for r in rows:
                    if r["quy"] in gan or not r.get("gtgd20_ty"):
                        continue
                    kh = r["gtgd20_ty"] / 20 * sh
                    r["khop20_ty"] = round(kh, 0); r["so_phien"] = round(r["cho_vay_ty"] / kh, 1); r["do"] = "uoc"
                print("dinh_gia_thi_truong: quý trước %s ước khớp lệnh = %.0f%% tổng GTGD" % (min(gan), sh * 100))
            if (gtgd_days := _GTGD.get("days")) and (gtgd_days[-1][0] - kl[-1][0]).days > 4:
                print("dinh_gia_thi_truong: dữ liệu khớp lệnh cũ (%s), dùng tổng GTGD cho số hằng ngày" % kl[-1][0]); kl = []
        # v125: số phiên thanh khoản theo từng phiên = dư nợ quý gần nhất đã công bố / GTGD bình quân 20 phiên gần nhất
        dd = kl or _GTGD.get("days") or []
        if len(dd) >= 20 and rows:
            tb = sum(x for _, x in dd[-20:]) / 20
            phien = {"ngay": dd[-1][0].isoformat(), "tb20_ty": round(tb, 0), "so_phien": round(rows[-1]["cho_vay_ty"] / tb, 1), "quy": rows[-1]["quy"], "do": "khop" if kl else "tong"}
            # dư nợ toàn thị trường (FiinTrade, ~78 CTCK) chép tay/tác vụ định kỳ vào Sheet Vi_mo, chỉ tiêu MARGIN_TT (tỷ đồng, ky = tháng cuối quý)
            try:
                import den_lai_suat as dls
                mt = dls.vi_mo().get("MARGIN_TT") or []
                if mt:
                    d0, v0 = mt[-1]
                    qtt = "%dQ%d" % (d0.year, (d0.month - 1) // 3 + 1)
                    if qtt >= rows[-1]["quy"]:
                        phien.update({"tt_quy": qtt, "tt_ty": round(v0, 0), "so_phien_tt": round(v0 / tb, 1)})
                        print("dinh_gia_thi_truong: margin toàn thị trường %s = %.0f tỷ = %.1f phiên" % (qtt, v0, v0 / tb))
            except Exception as e:
                print("dinh_gia_thi_truong: không đọc được MARGIN_TT từ Sheet Vi_mo:", str(e)[:100])
            print("dinh_gia_thi_truong: margin = %.1f phiên (dư nợ %s / %s TB20 %.0f tỷ, %s)" % (phien["so_phien"], rows[-1]["quy"], "khớp lệnh" if kl else "GTGD gồm thoả thuận", tb, phien["ngay"]))
    except Exception as e:
        print("dinh_gia_thi_truong: GTGD HOSE lỗi, bỏ tỷ lệ thanh khoản:", str(e)[:150])
    out = {"n_ctck_tra_cuu": len(CTCK), "quy": rows}
    if phien:
        out["phien"] = phien
    return out


def vni_quy():
    """giá đóng cửa VN-Index cuối mỗi quý (Vietcap gap-chart)."""
    body = json.dumps({"timeFrame": "ONE_DAY", "symbols": ["VNINDEX"], "to": int(time.time()) + 86400, "countBack": 2600}).encode()
    h = dict(HDR, **{"Content-Type": "application/json"})
    req = urllib.request.Request("https://trading.vietcap.com.vn/api/chart/OHLCChart/gap-chart", data=body, headers=h, method="POST")
    with urllib.request.urlopen(req, timeout=40) as r:
        j = json.loads(r.read().decode("utf-8"))[0]
    out = {}
    for t, c in zip(j["t"], j["c"]):
        d = datetime.datetime.fromtimestamp(int(t) + 25200, datetime.timezone.utc).date()
        out["%dQ%d" % (d.year, (d.month - 1) // 3 + 1)] = float(c)   # ghi đè theo thứ tự → còn phiên cuối quý
    return out


_GTGD = {}


def khop_ngay():
    """v127: [(date, tỷ đồng)] giá trị KHỚP LỆNH HOSE theo ngày = Σ giá đóng cửa × khối lượng khớp các mã (như ô VN-Index ở Bảng giá).
    Ưu tiên vn_prices_chart.csv.gz (~10 năm, giá đã điều chỉnh nên các năm xa hơi thấp hơn thực), thiếu thì vn_prices_long.csv.gz."""
    import vn_prices as vp
    for f in ("vn_prices_chart.csv.gz", "vn_prices_long.csv.gz"):
        fp = os.path.join(HERE, f)
        if not os.path.exists(fp):
            continue
        try:
            P = vp.load(fp)
            import gia_nguon as gn
            VL = P["VAL"].copy(); cs = [c for c in VL.columns if c in gn.CS]
            VL.loc[VL.index < gn.NGAY_HOSE, cs] = float("nan")      # trước 28/12 các mã này thuộc HNX, không tính vào thanh khoản HOSE
            s = VL.sum(axis=1, min_count=50).dropna()
            out = [(d.date(), float(v)) for d, v in s.items() if v > 0]
            if len(out) >= 40:
                print("dinh_gia_thi_truong: khớp lệnh HOSE từ %s, %d phiên (%s → %s)" % (f, len(out), out[0][0], out[-1][0]))
                return out
        except Exception as e:
            print("dinh_gia_thi_truong: đọc %s lỗi: %s" % (f, str(e)[:100]))
    return []


def tb20_cuoi_quy(days, need):
    """{ 'YYYYQn': bình quân 20 phiên cuối quý (tỷ/phiên) } từ chuỗi [(date, tỷ)]."""
    out = {}
    for i, (d, _) in enumerate(days):
        k = "%dQ%d" % (d.year, (d.month - 1) // 3 + 1)
        nxt = days[i + 1][0] if i + 1 < len(days) else None
        if nxt is None or "%dQ%d" % (nxt.year, (nxt.month - 1) // 3 + 1) != k:
            w = days[max(0, i - 19):i + 1]
            if len(w) == 20 and k in need:
                out[k] = sum(x for _, x in w) / 20
    return out


def gtgd20_quy(need):
    """v112: { 'YYYYQn': tổng giá trị giao dịch HOSE 20 phiên cuối quý (tỷ đồng) } từ accumulatedValue của VN-Index (Vietcap gap-chart).
    Vietcap đổi đơn vị từ 12/08/2025 (đồng -> triệu đồng): giá trị nhỏ hơn 1e11 được nhân 1e6."""
    body = json.dumps({"timeFrame": "ONE_DAY", "symbols": ["VNINDEX"], "to": int(time.time()) + 86400, "countBack": 2600}).encode()
    h = dict(HDR, **{"Content-Type": "application/json"})
    req = urllib.request.Request("https://trading.vietcap.com.vn/api/chart/OHLCChart/gap-chart", data=body, headers=h, method="POST")
    with urllib.request.urlopen(req, timeout=40) as r:
        j = json.loads(r.read().decode("utf-8"))[0]
    days = []
    for t, v in zip(j["t"], j["accumulatedValue"]):
        if not v or float(v) <= 0:
            continue
        v = float(v)
        v = v * 1e6 if v < 1e11 else v
        days.append((datetime.datetime.fromtimestamp(int(t) + 25200, datetime.timezone.utc).date(), v / 1e9))
    _GTGD["days"] = days
    out = {}
    for i, (d, _) in enumerate(days):
        k = "%dQ%d" % (d.year, (d.month - 1) // 3 + 1)
        nxt = days[i + 1][0] if i + 1 < len(days) else None
        if nxt is None or "%dQ%d" % (nxt.year, (nxt.month - 1) // 3 + 1) != k:      # phiên cuối quý
            w = days[max(0, i - 19):i + 1]
            if len(w) == 20 and k in need:
                out[k] = sum(x for _, x in w)
    return out


def von_hoa_quy(need):
    """{ 'YYYYQn': vốn hoá HOSE (tỷ đồng) } cho các quý trong need."""
    try:
        st = json.load(open(STATE_VH, encoding="utf8"))
    except Exception:
        st = {"ngay": "", "quy": {}}
    q = st.get("quy", {})
    old = (datetime.date.today() - datetime.date.fromisoformat(st["ngay"])).days if st.get("ngay") else 999
    if old >= 7 or need[-1] not in q:
        import csv
        syms = [r["symbol"] for r in csv.DictReader(open(os.path.join(HERE, "hose_sectors.csv"), encoding="utf8"))]
        def one(s):
            d = get(IQ + "company/%s/statistics-financial" % s, tries=2)
            o = {}
            for r in d or []:
                if r.get("quarter") in (1, 2, 3, 4) and r.get("year") and r.get("marketCap"):
                    o.setdefault("%sQ%s" % (r["year"], r["quarter"]), float(r["marketCap"]) / 1e9)
            return o
        with ThreadPoolExecutor(8) as ex:
            res = list(ex.map(one, syms))
        agg = {}
        for o in res:
            for k, v in o.items():
                a = agg.setdefault(k, [0.0, 0]); a[0] += v; a[1] += 1
        ok = sum(1 for o in res if o)
        if ok >= 0.7 * len(syms):            # đủ mã mới ghi đè; quý nào mới có nhiều mã hơn thì thay
            for k, (c, n) in agg.items():
                if k not in q or n >= q[k]["n"]:
                    q[k] = {"cap": round(c, 0), "n": n}
            st = {"ngay": datetime.date.today().isoformat(), "quy": q}
            os.makedirs(os.path.dirname(STATE_VH), exist_ok=True)
            json.dump(st, open(STATE_VH, "w", encoding="utf8"), separators=(",", ":"))
        print("dinh_gia_thi_truong: vốn hoá tải %d/%d mã" % (ok, len(syms)))
    ns = sorted(v["n"] for v in q.values())
    nmed = ns[len(ns) // 2] if ns else 0
    out, vq = {}, None
    for k in need:
        v = q.get(k)
        if v and v["n"] >= 0.75 * nmed:
            out[k] = v["cap"]
        elif out:
            if vq is None:
                vq = vni_quy()
            pk = max(out)
            if pk in vq and k in vq:
                out[k] = out[pk] * vq[k] / vq[pk]
    return out


def main():
    today = datetime.date.today()
    d1 = today.isoformat()
    out = {"cap_nhat": d1}
    pe, pb = series("PE", TU, d1), series("PB", TU, d1)
    sp, sb = stat(pe) if pe else None, stat(pb) if pb else None
    if sp and sb:
        dc = day_cu(pe)
        out["pe"] = dict(sp, chuoi=thin(pe, giu=dc), day=dc, moc=11); out["pb"] = dict(sb, chuoi=thin(pb, giu=dc), day=dc)
        try:      # thêm đường loại nhóm Vin, cùng ngày với chuoi
            import pe_loai_vin
            xv = pe_loai_vin.tinh(pe, pb, lambda m: get(IQ + "company/%s/statistics-financial" % m))
            for i, k in enumerate(("pe", "pb")):
                v = [round(xv[a[0][:10]][i], 2) if a[0][:10] in xv else None for a in out[k]["chuoi"]]
                if sum(z is not None for z in v) > 200 and v[-1] is not None:
                    out[k]["xvin"] = v
            print("dinh_gia_thi_truong: loại Vin PE %s PB %s (%d phiên), đáy cũ %s" % (out["pe"].get("xvin", [None])[-1], out["pb"].get("xvin", [None])[-1], len(xv), dc))
        except Exception as e:
            print("dinh_gia_thi_truong: loại Vin lỗi, chỉ giữ đường VN-Index:", type(e).__name__, str(e)[:100])
    cv = ctck_quarters()
    if cv:
        out["cho_vay"] = cv
    # dòng tiền + tăng trưởng lợi nhuận toàn thị trường (cộng lại từ site/data/cb; lỗi thì giữ số lượt trước)
    try:
        import dong_tien_thi_truong
        out["dong_tien"] = dong_tien_thi_truong.build()
    except Exception as e:
        print("dong_tien_thi_truong lỗi, giữ số lượt trước:", e)
    if "pe" not in out and "cho_vay" not in out:
        print("dinh_gia_thi_truong: không lấy được dữ liệu, giữ file cũ")
        return
    # thiếu một phần thì giữ phần cũ của lượt trước cho phần thiếu
    try:
        old = json.load(open(OUT, encoding="utf8"))
        for k in ("pe", "pb", "cho_vay", "dong_tien"):
            if k not in out and k in old:
                out[k] = old[k]
    except Exception:
        pass
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("dinh_gia_thi_truong: PE %s PB %s, cho vay %s quý" % (
        out.get("pe", {}).get("hien_tai"), out.get("pb", {}).get("hien_tai"), len((out.get("cho_vay") or {}).get("quy", []))))


if __name__ == "__main__":
    main()
