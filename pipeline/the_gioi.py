"""Thị trường thế giới: giá gần nhất, % tuần / tháng / từ đầu năm của các chỉ số lớn, hàng hóa, bitcoin, kèm VN-Index -> ../site/data/the_gioi.json.
Nguồn: Yahoo Finance (chính), Stooq (dự phòng cho vài mã), VN-Index lấy từ Vietcap như phần còn lại của pipeline.
Lỗi một mã chỉ bỏ mã đó. Tất cả lỗi thì giữ bản cũ trên trang. Không làm dừng pipeline."""
import json, os, sys, io, csv, datetime as dt, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "site", "data", "the_gioi.json")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36", "Accept": "application/json,text/csv,*/*"}
# (mã hiển thị, tên, nhóm, mã Yahoo, mã Stooq hoặc None)
DS = [
 ("SPX", "S&P 500", "Mỹ", "^GSPC", "^spx"), ("IXIC", "Nasdaq Composite", "Mỹ", "^IXIC", "^ndq"), ("DJI", "Dow Jones", "Mỹ", "^DJI", "^dji"),
 ("SXXP", "STOXX Europe 600", "Châu Âu", "^STOXX", None),
 ("N225", "Nikkei 225", "Châu Á", "^N225", "^nkx"), ("SSEC", "Shanghai Composite", "Châu Á", "000001.SS", "^shc"), ("KS11", "Kospi", "Châu Á", "^KS11", "^kospi"),
 ("HSI", "Hang Seng", "Châu Á", "^HSI", "^hsi"), ("KLSE", "Malaysia KLCI", "Đông Nam Á", "^KLSE", None), ("SET", "SET Thái Lan", "Đông Nam Á", "^SET.BK", None),
 ("JKSE", "Indonesia JCI", "Đông Nam Á", "^JKSE", None), ("PSEI", "Philippines PSEi", "Đông Nam Á", "PSEI.PS", None), ("BSESN", "Ấn Độ Sensex", "Châu Á", "^BSESN", None),
 ("WTI", "Dầu WTI", "Hàng hóa", "CL=F", "cl.f"), ("GOLD", "Vàng", "Hàng hóa", "GC=F", "xauusd"), ("DXY", "Chỉ số USD (DXY)", "Tiền tệ", "DX-Y.NYB", "dx.f"), ("BTC", "Bitcoin", "Tiền số", "BTC-USD", "btc.v"),
]
def get(url, t=20):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t).read().decode("utf-8", "replace")
def yahoo(sym):
    for host in ("query1", "query2"):
        try:
            j = json.loads(get(f"https://{host}.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?range=1y&interval=1d"))
            r = j["chart"]["result"][0]; ts = r["timestamp"]; c = r["indicators"]["quote"][0]["close"]
            s = [(dt.datetime.fromtimestamp(t, dt.timezone.utc).date(), float(v)) for t, v in zip(ts, c) if v is not None]
            m = r.get("meta") or {}; g, tg = m.get("regularMarketPrice"), m.get("regularMarketTime")   # v184: nến ngày cuối hay bị để trống dù đã đóng cửa, khi đó lấy giá chốt trong meta
            if s and g and tg:
                d = dt.datetime.fromtimestamp(tg, dt.timezone.utc).date()
                if d > s[-1][0]: s.append((d, float(g)))
            if len(s) > 20: return s
        except Exception: pass
    return None
def stooq(sym):
    try:
        rows = list(csv.DictReader(io.StringIO(get("https://stooq.com/q/d/l/?s=" + urllib.parse.quote(sym) + "&i=d"))))
        s = [(dt.date.fromisoformat(r["Date"]), float(r["Close"])) for r in rows[-400:] if r.get("Close") not in (None, "", "null")]
        return s if len(s) > 20 else None
    except Exception: return None
def vnindex(sym="VNINDEX"):
    try:
        import vn_prices as vp
        df = vp._one(sym, 300)
        if df is None or len(df) < 20: return None
        c = df.set_index("date")["c"].sort_index()
        return [(pd_date(d), float(v)) for d, v in c.items()]
    except Exception: return None
def pd_date(d):
    return d.date() if hasattr(d, "date") else d
def tinh(s):
    s = sorted(s); d1, p1 = s[-1]
    def goc(ngay):  # đóng cửa gần nhất tính đến hết ngày 'ngay'
        x = [p for d, p in s if d <= ngay]; return x[-1] if x else None
    def pct(b): return None if not b else round((p1 / b - 1) * 100, 2)
    hi = max(p for d, p in s if d > d1 - dt.timedelta(days=365))   # v128: so với đỉnh 1 năm (giá đóng cửa)
    p0 = s[-2][1] if len(s) > 1 else None          # v120: % phiên gần nhất cho ô Thế giới ở tab Bảng giá
    return {"gia": round(p1, 2), "ngay_gia": d1.isoformat(), "ngay_pct": None if not p0 else round((p1 / p0 - 1) * 100, 2), "tuan": pct(goc(d1 - dt.timedelta(days=7))),
            "thang": pct(goc(d1 - dt.timedelta(days=30))), "ytd": pct(goc(dt.date(d1.year - 1, 12, 31))), "dinh_1n": pct(hi)}
def main():
    out, loi = [], []
    for ma, ten, nhom, y, st in DS:
        s, nguon = yahoo(y), "Yahoo"
        if not s and st: s, nguon = stooq(st), "Stooq"
        if not s: loi.append(ma); continue
        out.append({"ma": ma, "ten": ten, "nhom": nhom, "nguon": nguon, **tinh(s)})
    v = vnindex()
    if v: out.append({"ma": "VNINDEX", "ten": "VN-Index", "nhom": "Việt Nam", "nguon": "Vietcap", **tinh(v)})
    else: loi.append("VNINDEX")
    # v128: rổ VN theo vốn hoá (thử vài cách viết mã của nguồn; không có thì bỏ, không báo lỗi trên trang)
    for ma, ten, cac in (("VN30", "VN30", ("VN30",)), ("VNMID", "VN Midcap", ("VNMID", "VNMIDCAP")), ("VNSML", "VN Smallcap", ("VNSML", "VNSMALLCAP", "VNSI"))):
        for sym in cac:
            v = vnindex(sym)
            if v: out.append({"ma": ma, "ten": ten, "nhom": "Việt Nam", "nguon": "Vietcap", **tinh(v)}); print("the_gioi: %s lấy theo mã %s" % (ma, sym)); break
        else: print("the_gioi: không lấy được %s (%s)" % (ma, "/".join(cac)), file=sys.stderr)
    if len(out) < 5:
        print("the_gioi: lấy được quá ít mã (%d), giữ bản cũ. Lỗi: %s" % (len(out), ",".join(loi)), file=sys.stderr); return
    res = {"cap_nhat": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "chi_so": out, "loi": loi}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(res, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, allow_nan=False)
    print("the_gioi: %d mã, lỗi %d (%s)" % (len(out), len(loi), ",".join(loi)))
if __name__ == "__main__":
    main()
