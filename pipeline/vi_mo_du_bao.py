"""vi_mo_du_bao.py — "Rủi ro vĩ mô và VN-Index" -> dash_out/vi_mo_du_bao.json   (v121)

Ba tín hiệu tháng, mỗi cái XẤU hoặc TỐT (CPI và PMI trễ 1 tháng vì công bố sau, Brent và VN-Index dùng ngay tháng t):
  x_cpi : CPI Mỹ tăng tốc          = CPI yoy(t-1) - CPI yoy(t-7) > 0          (FRED CPIAUCNS)
  x_dau : Brent tăng mạnh          = Brent bình quân tháng so cùng kỳ > +20%  (FRED DCOILBRENTEU; dự phòng Yahoo/Stooq)
  x_pmi : PMI vùng xấu             = PMI(t-1) >= 50 và không cao hơn 6 tháng trước (Sheet Vi_mo PMI_ISM; pmi_seed.csv cho lịch sử còn thiếu)
Số tín hiệu xấu n_xau 0..3 -> ỔN ĐỊNH · THẬN TRỌNG · RỦI RO TĂNG · RỦI RO CAO. Vùng đáy = VN-Index cách đỉnh 12 tháng >= 10% VÀ n_xau <= 1.
Ma trận (n_xau × VN-Index chỉnh/không) = lợi nhuận VN-Index 12 tháng sau, tính lại mỗi lần chạy từ tháng 1/2017.
Lỗi một nguồn: dùng bản lưu lượt trước (state/vi_mo_cache.json) và gắn cờ cu; không làm dừng pipeline.
Biến môi trường thử offline: ATL_FRED_DIR (thư mục <mã>.csv), ATL_VIMO_FILE (CSV tab Vi_mo), ATL_VNI_FILE (CSV date,c)."""
import csv, datetime as dt, io, json, os
import numpy as np
import pandas as pd
import den_lai_suat as dls

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "dash_out", "vi_mo_du_bao.json")
CACHE = os.path.join(HERE, "state", "vi_mo_cache.json")
SEED = os.path.join(HERE, "pmi_seed.csv")
CPI_SEED = os.path.join(HERE, "cpi_seed.csv")      # số BLS nhập tay khi cả hai nguồn đều treo
BLS_CPI = "https://api.bls.gov/publicAPI/v1/timeseries/data/CUUR0000SA0"
TEN = ["ỔN ĐỊNH", "THẬN TRỌNG", "RỦI RO TĂNG", "RỦI RO CAO"]
BAT_DAU = "2017-01"


def _cache():
    try:
        return json.load(open(CACHE, encoding="utf8"))
    except Exception:
        return {}


def _luu_cache(c):
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    json.dump(c, open(CACHE, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))


def lay(ten, fn, cache, cu):
    """fn() -> {'YYYY-MM': giá trị}. Lỗi thì lấy bản lưu."""
    try:
        d = fn()
        cu[ten] = False
        if ten != "vni":
            # nguồn dự phòng (Yahoo) có thể chỉ trả ~2 năm: giữ lịch sử đã lưu, chỉ ghi đè/bổ sung các tháng mới tải được
            d = {**cache.get(ten, {}), **d}
        cache[ten] = d
        return d
    except Exception as e:
        print("vi_mo_du_bao: nguồn %s lỗi (%s), dùng bản lưu" % (ten, str(e)[:80]))
        cu[ten] = True
        return cache.get(ten, {})


def _ser(d):
    s = pd.Series({pd.Period(k, "M"): v for k, v in d.items()}, dtype=float).sort_index()
    return s


def bls_cpi():
    """CPI-U chưa điều chỉnh mùa vụ từ BLS (API v1, không cần khoá, ~3 năm gần nhất): dự phòng khi FRED treo."""
    j = json.loads(dls.http(BLS_CPI, tries=2, timeout=25))
    d = {}
    for x in j["Results"]["series"][0]["data"]:
        if x["period"][:1] == "M" and x["period"] != "M13":
            try:
                d["%s-%s" % (x["year"], x["period"][1:])] = float(x["value"])
            except ValueError:
                pass                          # tháng BLS không thu thập (10/2025) ghi "-"
    if len(d) < 12:
        raise RuntimeError("BLS quá ít dòng")
    return d


def n_cpi():
    d = {}
    try:
        d = {x.strftime("%Y-%m"): v for x, v in dls.fred("CPIAUCNS")}
    except Exception as e:
        print("vi_mo_du_bao: FRED CPI lỗi (%s), thử BLS" % str(e)[:60])
    t = dt.date.today()
    k = t.year * 12 + t.month - 1 - (1 if t.day >= 16 else 2)          # tháng mới nhất phải có số (BLS công bố khoảng 10–15 tháng sau)
    if not d or max(d) < "%d-%02d" % (k // 12, k % 12 + 1):
        try:
            d = {**d, **bls_cpi()}
        except Exception as e:
            if not d:
                raise
            print("vi_mo_du_bao: BLS lỗi (%s), dùng FRED" % str(e)[:60])
    return d


def cu_nhat(s, toi_da=3):
    """Số kỳ phải lùi để có giá trị ở cuối chuỗi (0 = có ngay); None nếu lùi quá toi_da."""
    for k in range(toi_da + 1):
        if len(s) > k and pd.notna(s.iloc[-1 - k]):
            return k
    return None


def n_brent():
    s, _ = dls.chuoi("DCOILBRENTEU", "BZ=F", "cb.f")
    return {"%d-%02d" % k: round(v, 3) for k, v in dls.thang(s).items()}


def n_pmi(vm):
    d = {}
    if os.path.exists(SEED):
        for r in csv.DictReader(open(SEED, encoding="utf8")):
            d[r["ky"][:7]] = float(r["gia_tri"])
    for k, v in vm.get("PMI_ISM", []):
        d[k.strftime("%Y-%m")] = v           # Sheet ưu tiên hơn seed
    if len(d) < 20:
        raise RuntimeError("PMI quá ít dòng")
    return d


def n_vni():
    p = os.environ.get("ATL_VNI_FILE")
    c = None
    if p:
        df = pd.read_csv(p, parse_dates=["date"])
        c = df.set_index("date")["c"].sort_index()
    else:
        try:
            import hieu_suat_thang as hs
            c = hs.fetch_long()
            if c is None:
                c = hs.from_local()
        except Exception:
            c = None
        if c is None:
            f = os.path.join(HERE, "vn_prices_chart.csv.gz")
            df = pd.read_csv(f, parse_dates=["date"])
            c = df[df["symbol"] == "VNINDEX"].set_index("date")["c"].sort_index()
    if c is None or len(c) < 500:
        raise RuntimeError("chuỗi VNINDEX ngắn")
    c = c[~c.index.duplicated(keep="last")].dropna().sort_index()
    return c


def bottoms(s, dn=0.15, up=0.10):
    """zigzag: (ngày đỉnh, ngày đáy, giá đỉnh, giá đáy) khi giảm >= dn rồi hồi >= up."""
    out = []
    peak, pk_d = s.iloc[0], s.index[0]
    trough, tr_d, state = None, None, "up"
    for d, v in s.items():
        if state == "up":
            if v > peak:
                peak, pk_d = v, d
            elif v <= peak * (1 - dn):
                state, trough, tr_d = "down", v, d
        else:
            if v < trough:
                trough, tr_d = v, d
            elif v >= trough * (1 + up):
                out.append((pk_d, tr_d, peak, trough))
                state, peak, pk_d = "up", v, d
    return out



# ---------------- v124: Áp lực tỷ giá (lớp phụ, KHÔNG cộng vào n_xau) ----------------
# Cờ bật khi USD/VND (giá thị trường) cao hơn đáy 13 tuần >= 1,5%. Kiểm định 2017–12/2026 (claude/ty-gia-usdvnd-kiem-dinh.md):
# thêm làm tín hiệu thứ 4 làm ma trận kém đi (độ chính xác 12 tháng 80% -> 77%) nên chỉ hiển thị như lớp phụ;
# RỦI RO TĂNG/CAO + cờ bật: VN-Index 3 tháng sau TB -6,3% (18% có lãi), mẫu nhỏ (~11 tháng, chủ yếu 2018 và 2022).
TG_SEED = os.path.join(HERE, "usdvnd_seed.csv")
TG_NGUONG = 1.5


def ty_gia(cache):
    """Chuỗi tuần USD/VND từ 2017: seed tuần trong repo + Yahoo VND=X (2 năm, ngày) gộp vào cache. Lỗi nguồn -> dùng seed + cache."""
    d = {}
    if os.path.exists(TG_SEED):
        for r_ in csv.DictReader(open(TG_SEED, encoding="utf8")):
            try:
                d[r_["ngay"]] = float(r_["usdvnd"])
            except Exception:
                pass
    d.update(cache.get("tg", {}))
    moi = dls._yahoo("VND=X") or []
    for t, v in moi:
        if 15000 < v < 40000:                      # Yahoo có giai đoạn số lỗi (ví dụ "2") -> bỏ
            d[t.isoformat()] = round(v, 1)
    if moi:
        cache["tg"] = {k: v for k, v in d.items() if k >= (dt.date.today() - dt.timedelta(days=800)).isoformat()}
    s = pd.Series(d, dtype=float)
    s.index = pd.to_datetime(s.index)
    s = s.sort_index()
    med = s.rolling(5, center=True, min_periods=3).median()
    s = s.where((s / med - 1).abs() <= 0.005, med)   # gai 1 phiên của Yahoo -> trung vị 5 phiên
    w = s.resample("W-FRI").last().dropna()
    w = w[w.index >= pd.Timestamp(BAT_DAU + "-01")]
    up = (w / w.rolling(13, min_periods=8).min() - 1) * 100
    day13 = w.rolling(13, min_periods=8).min()
    chuoi = [[t.strftime("%Y-%m-%d"), int(round(v)), None if pd.isna(u) else round(float(u), 2), int(u >= TG_NGUONG)] for t, v, u in zip(w.index, w.values, up.values)]
    ht = {"tg_ngay": s.dropna().index[-1].strftime("%Y-%m-%d"), "tg_gia": int(round(w.iloc[-1])), "tg_up": round(float(up.iloc[-1]), 2),
          "tg_day13": int(round(day13.iloc[-1])), "tg_moc": int(round(day13.iloc[-1] * (1 + TG_NGUONG / 100))), "tg_bat": bool(up.iloc[-1] >= TG_NGUONG),
          "tg_nguong": TG_NGUONG, "tg_cu": not bool(moi)}
    return chuoi, ht


def main():
    today = dt.date.today()
    cache, cu = _cache(), {}
    try:
        vm = dls.vi_mo()
    except Exception as e:
        print("vi_mo_du_bao: Sheet Vi_mo lỗi (%s)" % str(e)[:60])
        vm = {}
    cpi = lay("cpi", n_cpi, cache, cu)
    if cpi and os.path.exists(CPI_SEED):
        for x in csv.DictReader(open(CPI_SEED, encoding="utf8")):
            cpi.setdefault(x["ky"], float(x["gia_tri"]))
    brent = lay("brent", n_brent, cache, cu)
    pmi = lay("pmi", lambda: n_pmi(vm), cache, cu)
    try:
        vdaily = n_vni()
        cache["vni"] = {d.strftime("%Y-%m-%d"): float(v) for d, v in vdaily.iloc[-3200:].items()}
        cu["vni"] = False
    except Exception as e:
        print("vi_mo_du_bao: nguồn vni lỗi (%s), dùng bản lưu" % str(e)[:80])
        cu["vni"] = True
        vdaily = pd.Series({pd.Timestamp(k): v for k, v in cache.get("vni", {}).items()}).sort_index()
    if not cpi or not brent or not pmi or len(vdaily) < 500:
        print("vi_mo_du_bao: thiếu dữ liệu, giữ file cũ")
        return
    _luu_cache(cache)

    cur = pd.Period(today, "M")
    months = pd.period_range("2014-01", cur, freq="M")
    c = _ser(cpi).reindex(months).interpolate(limit_area="inside")     # tháng thiếu (vd 10/2025) nội suy tuyến tính
    cpi_yoy = (c / c.shift(12) - 1) * 100
    b = _ser(brent).reindex(months)
    brent_yoy = (b / b.shift(12) - 1) * 100
    p = _ser(pmi).reindex(months)
    vm_ = vdaily.groupby(vdaily.index.to_period("M")).last().reindex(months)
    # độ trễ công bố: CPI, PMI của tháng t-1
    cpiL, pmiL = cpi_yoy.shift(1), p.shift(1)
    cpi6 = cpiL - cpiL.shift(6)
    # đầu tháng CPI tháng t-1 chưa công bố (thường ~10–15 hằng tháng): tạm dùng tín hiệu CPI của kỳ trước thay vì để cả ô "chưa có số"
    # lùi nhiều kỳ nếu nguồn chậm: không bao giờ để ô cuối trống rồi bị hiểu thành "tốt"
    cpi_lui = cu_nhat(cpiL)
    cpi_cho = bool(cpi_lui)
    if cpi_cho:
        cpiL.iloc[-1], cpi6.iloc[-1] = cpiL.iloc[-1 - cpi_lui], cpi6.iloc[-1 - cpi_lui]
    pmi6 = pmiL - pmiL.shift(6)
    pmi_lui, dau_lui = cu_nhat(pmiL), cu_nhat(brent_yoy)
    pmi_cho, dau_cho = bool(pmi_lui), bool(dau_lui)
    if pmi_cho:
        pmiL.iloc[-1], pmi6.iloc[-1] = pmiL.iloc[-1 - pmi_lui], pmi6.iloc[-1 - pmi_lui]
    if dau_cho:
        brent_yoy.iloc[-1] = brent_yoy.iloc[-1 - dau_lui]
    if pd.isna(vm_.iloc[-1]):                     # đầu tháng chưa có phiên nào: dùng giá đóng cửa gần nhất
        vm_.iloc[-1] = float(vdaily.iloc[-1])
    if today.day >= 16 and cpi_lui:
        print("vi_mo_du_bao: CẢNH BÁO CPI Mỹ trễ %d kỳ, kiểm tra nguồn" % cpi_lui)
    ok_c, ok_d, ok_p = cpi6.notna(), brent_yoy.notna(), pmi6.notna()
    x_cpi, x_dau = cpi6 > 0, brent_yoy > 20
    x_pmi = (pmiL >= 50) & (pmi6 <= 0)
    n_xau = (x_cpi.astype(float) + x_dau + x_pmi).where(ok_c & ok_d & ok_p)
    dd = (vm_ / vm_.rolling(12, min_periods=6).max() - 1) * 100
    f12 = (vm_.shift(-12) / vm_ - 1) * 100
    vung = (dd <= -10) & (n_xau <= 1)
    D = pd.DataFrame({"vni": vm_, "cpi_yoy": cpiL, "cpi6": cpi6, "brent_yoy": brent_yoy, "pmi": pmiL, "pmi6": pmi6, "n": n_xau, "dd": dd, "f12": f12, "vung": vung})
    D = D[D.index >= pd.Period(BAT_DAU, "M")]

    def r(x, k=2):
        return None if pd.isna(x) else round(float(x), k)

    chuoi = []
    for t, w in D.iterrows():
        chuoi.append({"t": str(t), "vni": r(w.vni, 1), "cpi": r(w.cpi_yoy), "cpi6": r(w.cpi6), "dau": r(w.brent_yoy, 1), "pmi": r(w.pmi, 1), "pmi6": r(w.pmi6, 1),
                      "xd": int(w.brent_yoy > 20), "xp": 0 if pd.isna(w.pmi6) or not w.pmi >= 50 else 1 if w.pmi6 <= 0 else 2,   # màu cột: 1 xấu, 2 tốt
                      "n": None if pd.isna(w.n) else int(w.n), "dd": r(w.dd, 1), "vung": bool(w.vung) if not pd.isna(w.n) else False})
    # ma trận: hàng n 0..3, cột (bình thường, chỉnh >= 10%)
    E = D[D.f12.notna() & D.n.notna()]
    mt = []
    for k in range(4):
        row = []
        for ch in (False, True):
            x = E[(E.n == k) & ((E.dd <= -10) == ch)].f12
            row.append({"f12": r(x.mean(), 1) if len(x) else None, "lai": int(round((x > 0).mean() * 100)) if len(x) else None, "n": int(len(x))})
        mt.append(row)
    theo_n = {}
    for k in range(4):
        x = E[E.n == k].f12
        theo_n[str(k)] = {"f12": r(x.mean(), 1) if len(x) else None, "lai": int(round((x > 0).mean() * 100)) if len(x) else None, "n": int(len(x))}
    # tháng hiện tại: dòng cuối có đủ tín hiệu
    L = D.iloc[-1]
    ct = D.index[-1]
    ht = {"thang": str(ct), "cpi_yoy": r(L.cpi_yoy), "cpi_6t": r(cpiL.shift(6).loc[ct - (cpi_lui or 0)]), "cpi_tang_toc": r(L.cpi6), "ky_cpi": str(ct - 1 - (cpi_lui or 0)), "cpi_cho": cpi_cho, "pmi_cho": pmi_cho, "dau_cho": dau_cho,
          "brent": r(b.loc[ct - (dau_lui or 0)], 1), "brent_yoy": r(L.brent_yoy, 1), "pmi": r(L.pmi, 1), "pmi_6t": r(pmiL.shift(6).loc[ct - (pmi_lui or 0)], 1), "pmi6": r(L.pmi6, 1), "ky_pmi": str(ct - 1 - (pmi_lui or 0)),
          "x_cpi": bool(x_cpi.loc[ct]), "x_dau": bool(x_dau.loc[ct]), "x_pmi": bool(x_pmi.loc[ct]),
          "n_xau": None if pd.isna(L.n) else int(L.n), "dd": r(L.dd, 1), "vung_day": bool(L.vung), "sau": bool(L.dd <= -10), "vni": r(L.vni, 1)}
    ht["trang_thai"] = None if ht["n_xau"] is None else TEN[ht["n_xau"]]
    # đáy / đỉnh zigzag (giảm >= 15% rồi hồi >= 10%); đáy bị thủng = đáy kế tiếp thấp hơn trong 12 tháng
    B = [x for x in bottoms(vdaily[vdaily.index >= "2015-06-01"]) if x[1] >= pd.Timestamp(BAT_DAU + "-01")]
    day, dinh = [], []
    for i, (pk, tr, pv, tv) in enumerate(B):
        giu = not (i + 1 < len(B) and B[i + 1][3] < tv and (B[i + 1][1] - tr).days <= 366)    # thủng = đáy kế tiếp thấp hơn trong 12 tháng
        day.append({"t": tr.strftime("%Y-%m"), "vni": round(float(tv), 1), "giu": giu})
        dinh.append({"t": pk.strftime("%Y-%m"), "vni": round(float(pv), 1)})
    tg = []
    try:
        tg, tg_ht = ty_gia(cache)
        ht.update(tg_ht)
        _luu_cache(cache)
        print("vi_mo_du_bao: tỷ giá %s = %s, %+.2f%% so đáy 13 tuần %s (mốc bật %s)%s" % (tg_ht["tg_ngay"], tg_ht["tg_gia"], tg_ht["tg_up"], tg_ht["tg_day13"], tg_ht["tg_moc"], " · Yahoo lỗi, dùng bản lưu" if tg_ht["tg_cu"] else ""))
    except Exception as e:
        print("vi_mo_du_bao: tỷ giá lỗi (%s), bỏ qua" % str(e)[:100])
    for k in ("tg_moc", "tg_nguong", "tg_day13"):      # mốc tính nội bộ, không đưa ra file của web
        ht.pop(k, None)
    out = {"cap_nhat": today.isoformat(), "tre": "CPI, PMI trễ 1 tháng", "hien_tai": ht, "chuoi": chuoi, "ma_tran": mt, "theo_n": theo_n, "day": day, "dinh": dinh,
           "cu": cu, "tg": tg}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print("vi_mo_du_bao: %s · %s · CPI %s%% (tăng tốc %s) · Brent %s%% · PMI %s · dd %s%% · vùng đáy %s" % (
        ht["thang"], ht["trang_thai"], ht["cpi_yoy"], ht["cpi_tang_toc"], ht["brent_yoy"], ht["pmi"], ht["dd"], ht["vung_day"]))


if __name__ == "__main__":
    main()
