"""chi_so_the_gioi.py — Thêm vào ô tìm mã của tab "Đồ thị" và "Hồ sơ mã":
  (1) CHỈ SỐ / HÀNG HÓA / TIỀN SỐ THẾ GIỚI: S&P 500, Nasdaq, Dow Jones, Kospi, Nikkei, Hang Seng, Shanghai, vàng, dầu, DXY, Bitcoin…  (nhóm "Thế giới")
  (2) QUỸ ETF NIÊM YẾT TRÊN HOSE: E1VFVN30, FUEVFVND (VN Diamond), FUEMAV30, FUESSV30…                                              (nhóm "ETF")

Ghi: ../site/data/chart/<MÃ>.json (t,o,h,l,c,v như file nến ngày của cổ phiếu; chỉ số giữ nguyên điểm, ETF đổi sang nghìn đồng như cổ phiếu)
và nối vào ../site/data/chart/_ds.json (phải chạy SAU chart_data.main() và chi_so_them.main()).
Nguồn: thế giới = Yahoo Finance (10 năm, Stooq dự phòng cho vài mã); ETF = cùng bộ nguồn giá cổ phiếu (DNSE, VPS, VNDirect, Vietcap).
Các nhóm này chỉ để xem ở Hồ sơ mã và Đồ thị: bộ lọc, mô phỏng, backtest bỏ qua (xem bo_loc_ct.js, mo_phong_cb.js).
Lỗi một mã chỉ bỏ mã đó; lỗi cả nhóm thì giữ file của lượt trước. Không làm dừng pipeline."""
import csv, datetime as dt, io, json, os, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "site", "data", "chart")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36", "Accept": "application/json,text/csv,*/*"}
N = 2520
G_TG, G_ETF = "Thế giới", "ETF"

# (mã hiển thị, tên, mã Yahoo, mã Stooq hoặc None)
TG = [("SPX", "S&P 500 (Mỹ)", "^GSPC", "^spx"), ("IXIC", "Nasdaq Composite (Mỹ)", "^IXIC", "^ndq"), ("DJI", "Dow Jones (Mỹ)", "^DJI", "^dji"),
      ("SOX", "Bán dẫn Philadelphia SOX (Mỹ)", "^SOX", None), ("VIX", "Chỉ số biến động VIX (Mỹ)", "^VIX", None),
      ("DAX", "DAX (Đức)", "^GDAXI", None), ("FTSE", "FTSE 100 (Anh)", "^FTSE", None), ("SXXP", "STOXX Europe 600", "^STOXX", None),
      ("N225", "Nikkei 225 (Nhật)", "^N225", "^nkx"), ("KS11", "Kospi (Hàn Quốc)", "^KS11", "^kospi"), ("TWII", "Taiwan Weighted (Đài Loan)", "^TWII", None),
      ("HSI", "Hang Seng (Hồng Kông)", "^HSI", "^hsi"), ("SSEC", "Shanghai Composite (Trung Quốc)", "000001.SS", "^shc"), ("BSESN", "Sensex (Ấn Độ)", "^BSESN", None),
      ("SET", "SET (Thái Lan)", "^SET.BK", None), ("JKSE", "JCI (Indonesia)", "^JKSE", None), ("KLSE", "KLCI (Malaysia)", "^KLSE", None), ("PSEI", "PSEi (Philippines)", "PSEI.PS", None),
      ("GOLD", "Vàng (hợp đồng tương lai)", "GC=F", "xauusd"), ("WTI", "Dầu WTI", "CL=F", "cl.f"), ("DXY", "Chỉ số USD (DXY)", "DX-Y.NYB", "dx.f"),
      ("BTC", "Bitcoin (USD)", "BTC-USD", "btc.v")]

# ETF niêm yết HOSE. Danh sách tĩnh làm gốc, thêm mã tìm được từ bảng mã của Vietcap (loại ETF); mã nào không có giá thì bỏ.
ETF = {"E1VFVN30": "ETF DCVFM VN30", "FUEVFVND": "ETF DCVFM VN Diamond", "FUEMAV30": "ETF Mirae VN30", "FUESSV30": "ETF SSIAM VN30",
       "FUEKIV30": "ETF Kim VN30", "FUEMAVND": "ETF Mirae VN Diamond", "FUESSV50": "ETF SSIAM VNX50", "FUEIP100": "ETF IPAAM VN100",
       "FUEVN100": "ETF Mirae VN100", "FUEDCMID": "ETF DCVFM VN Midcap", "FUEKIVFS": "ETF Kim VN Fin Select", "FUEFCV50": "ETF Fubon FTSE Vietnam",
       "FUETCC50": "ETF Techcom VN50"}


def log(*a):
    print("chi_so_the_gioi:", *a, file=sys.stderr, flush=True)


def _get(url, t=25):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=t).read().decode("utf-8", "replace")


def _ket(rows):
    """rows {ngày: (o,h,l,c,v)} -> {"t","o","h","l","c","v"} (n phiên cuối); None nếu quá ít."""
    ds = sorted(rows)[-N:]
    if len(ds) < 60:
        return None
    return {"t": ds, **{k: [rows[d][i] for d in ds] for i, k in enumerate("ohlcv")}}


def yahoo(sym):
    for host in ("query1", "query2"):
        try:
            j = json.loads(_get("https://%s.finance.yahoo.com/v8/finance/chart/%s?range=10y&interval=1d" % (host, urllib.parse.quote(sym))))
            r = j["chart"]["result"][0]
            off = int((r.get("meta") or {}).get("gmtoffset") or 0)
            q = r["indicators"]["quote"][0]
            rows = {}
            for i, t in enumerate(r["timestamp"]):
                c = q["close"][i]
                if c is None:
                    continue
                d = dt.datetime.fromtimestamp(int(t) + off, dt.timezone.utc).date().isoformat()
                g = lambda k, dflt: float(dflt if (q.get(k) or [None] * (i + 1))[i] is None else q[k][i])
                o, h, l = g("open", c), g("high", c), g("low", c)
                rows[d] = (round(o, 2), round(max(h, o, c), 2), round(min(l, o, c), 2), round(float(c), 2), int(g("volume", 0) or 0))
            m = r.get("meta") or {}
            g, tg = m.get("regularMarketPrice"), m.get("regularMarketTime")   # v184: nến ngày cuối hay bị để trống dù đã đóng cửa, khi đó lấy giá chốt trong meta
            if rows and g and tg:
                d = dt.datetime.fromtimestamp(int(tg) + off, dt.timezone.utc).date().isoformat()
                if d > max(rows):
                    hi, lo = m.get("regularMarketDayHigh") or g, m.get("regularMarketDayLow") or g
                    rows[d] = (round(float(g), 2), round(max(float(hi), float(g)), 2), round(min(float(lo), float(g)), 2), round(float(g), 2), int(m.get("regularMarketVolume") or 0))
            res = _ket(rows)
            if res:
                return res
        except Exception:
            pass
    return None


def stooq(sym):
    try:
        rs = list(csv.DictReader(io.StringIO(_get("https://stooq.com/q/d/l/?s=" + urllib.parse.quote(sym) + "&i=d"))))
        rows = {}
        for r in rs:
            if r.get("Close") in (None, "", "null"):
                continue
            c = float(r["Close"]); o = float(r.get("Open") or c); h = float(r.get("High") or c); l = float(r.get("Low") or c)
            rows[r["Date"]] = (round(o, 2), round(max(h, o, c), 2), round(min(l, o, c), 2), round(c, 2), int(float(r.get("Volume") or 0)))
        return _ket(rows)
    except Exception:
        return None


def the_gioi():
    def lay(a):
        ma, ten, y, st = a
        d = yahoo(y) or (stooq(st) if st else None)
        return ma, ten, d
    out = []
    with ThreadPoolExecutor(4) as ex:
        for ma, ten, d in ex.map(lay, TG):
            if not d:
                log("%s không lấy được" % ma); continue
            out.append((ma, ten, G_TG, d))
    return out


def etf():
    import gia_nguon as gn
    ten = dict(ETF)
    try:   # thêm ETF mới niêm yết (Vietcap: type == "ETF")
        a = gn._get(gn.VC + "/price/symbols/getAll", h=gn.VH, to=40)
        a = a["data"] if isinstance(a, dict) and "data" in a else a
        for x in a:
            s = x.get("symbol") or ""
            if str(x.get("type")).upper() == "ETF" and x.get("board") in ("HOSE", None) and 5 <= len(s) <= 8 and s not in ten:
                ten[s] = "ETF " + (x.get("organShortName") or x.get("organName") or s)
    except Exception as e:
        log("không lấy được danh sách ETF của Vietcap, dùng danh sách có sẵn:", str(e)[:100])
    order = gn.chon_nguon()
    out = []

    def lay(s):
        it = gn.lay(s, N, order)
        if not it or len(it.get("t", [])) < 60:
            return s, None
        rows = {}
        for i, t in enumerate(it["t"]):
            d = dt.datetime.fromtimestamp(int(t), dt.timezone.utc).date().isoformat()
            if it["c"][i] is None:
                continue
            k = lambda x: round(float(x) / 1000.0, 2)
            rows[d] = (k(it["o"][i]), k(it["h"][i]), k(it["l"][i]), k(it["c"][i]), int(it["v"][i] or 0))
        return s, _ket(rows)
    with ThreadPoolExecutor(4) as ex:
        for s, d in ex.map(lay, sorted(ten)):
            if not d:
                log("ETF %s không có giá, bỏ" % s); continue
            out.append((s, ten[s], G_ETF, d))
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, "_ds.json")
    try:
        ds = json.load(open(p, encoding="utf-8"))
    except Exception:
        ds = []
    # mã của chính mình (để cập nhật) và mã của nhóm khác (cổ phiếu, chỉ số VN…) — không ghi đè nhóm khác
    cua_toi = {x[0] for x in ds if len(x) > 2 and x[2] in (G_TG, G_ETF)}
    cua_khac = {x[0] for x in ds} - cua_toi
    got = []
    for nhom, fn in ((G_TG, the_gioi), (G_ETF, etf)):
        moi = []
        try:
            for ma, ten, g, d in fn():
                if ma in cua_khac:
                    log("%s trùng mã nhóm khác, bỏ" % ma); continue
                json.dump(d, open(os.path.join(OUT, ma + ".json"), "w", encoding="utf-8"), separators=(",", ":"))
                moi.append([ma, ten, g])
                log("%s %d phiên, cuối %s" % (ma, len(d["t"]), d["t"][-1]))
        except Exception as e:
            log("nhóm %s lỗi: %s" % (nhom, str(e)[:150]))
        if not moi:   # cả nhóm lỗi: giữ mục cũ trong danh sách (file nến lượt trước vẫn còn)
            moi = [x for x in ds if len(x) > 2 and x[2] == nhom]
        got += moi
    if not got:
        log("không có mã nào, giữ nguyên danh sách"); return
    mine = {g[0] for g in got}
    ds = [x for x in ds if x[0] not in mine and not (len(x) > 2 and x[2] in (G_TG, G_ETF))]
    ds += got
    json.dump(ds, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    log("thêm %d mã (%d thế giới, %d ETF)" % (len(got), sum(1 for g in got if g[2] == G_TG), sum(1 for g in got if g[2] == G_ETF)))


if __name__ == "__main__":
    main()
