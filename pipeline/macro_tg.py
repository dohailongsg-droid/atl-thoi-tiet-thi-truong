"""macro_tg.py — Giá ngày của các chuỗi thế giới cho chỉ báo WORLD MACRO RISK / VIETNAM MACRO RISK -> ../site/data/chart/_macro.json
Nguồn: Yahoo Finance (6 năm). Định dạng: {"SPX":{"t":[ngày],"c":[đóng cửa]},...}. Chuỗi hợp đồng tương lai (HG, UKOIL, NG) là hợp đồng
liên tục của Yahoo nên có thể lệch nhẹ so với HG1!, UKOIL, NG1! trên TradingView. Lỗi một mã chỉ bỏ mã đó; lỗi hết thì giữ file cũ. Không làm dừng pipeline."""
import json, os, sys, datetime as dt, urllib.request, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "site", "data", "chart", "_macro.json")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36", "Accept": "application/json,*/*"}
DS = [("SPX", "^GSPC"), ("SOXX", "SOXX"), ("DXY", "DX-Y.NYB"), ("US10Y", "^TNX"), ("HG", "HG=F"), ("UKOIL", "BZ=F"),
      ("SSE", "000001.SS"), ("KOSPI", "^KS11"), ("NG", "NG=F"), ("VIX", "^VIX")]


def yahoo(sym):
    for host in ("query1", "query2"):
        try:
            u = "https://%s.finance.yahoo.com/v8/finance/chart/%s?range=6y&interval=1d" % (host, urllib.parse.quote(sym))
            j = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=25).read().decode("utf-8", "replace"))
            r = j["chart"]["result"][0]; ts = r["timestamp"]; c = r["indicators"]["quote"][0]["close"]
            s = [(dt.datetime.fromtimestamp(t, dt.timezone.utc).date().isoformat(), round(float(v), 4)) for t, v in zip(ts, c) if v is not None]
            if len(s) > 200:
                return s
        except Exception:
            pass
    return None


def main():
    out, loi = {}, []
    for k, y in DS:
        s = yahoo(y)
        if not s:
            loi.append(k); continue
        d = {}
        for t, v in s: d[t] = v
        ks = sorted(d)
        out[k] = {"t": ks, "c": [d[t] for t in ks]}
    if not out:
        print("macro_tg: không lấy được chuỗi nào, giữ bản cũ", file=sys.stderr); return
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, separators=(",", ":"))
    try:
        bao_tg(out, os.path.join(HERE, "..", "site", "data", "bao_tg.json"))
    except Exception as e:
        print("bao_tg lỗi, bỏ qua:", e, file=sys.stderr)
    print("macro_tg: %d chuỗi%s" % (len(out), (", lỗi: " + ",".join(loi)) if loi else ""))


def bao_tg(out, path):
    """TÂM LÝ THẾ GIỚI / GLOBAL SENTIMENT (v127): gộp WORLD + VN MACRO theo nến tuần ĐÃ ĐÓNG -> site/data/bao_tg.json cho ô Vĩ mô.
    Tiêu cực: cả hai < 40 từ 2 tuần, tắt khi cả hai > 45. Tích cực: cả hai > 60 từ 2 tuần, tắt khi cả hai < 55. Kiểm định 2017–12/2026: claude/macro-risk-tuan-kiem-dinh.md (chưa ★)."""
    import math
    def mon(t):
        d = dt.date.fromisoformat(t); return (d - dt.timedelta(days=d.weekday())).isoformat()
    W = {}
    for k, s in out.items():
        m = {}
        for t, c in zip(s["t"], s["c"]): m[mon(t)] = c
        W[k] = m
    keys = sorted(set().union(*[set(m) for m in W.values()]))
    today = dt.date.today()
    if keys and dt.date.fromisoformat(keys[-1]) + dt.timedelta(days=5) > today: keys = keys[:-1]   # bỏ tuần đang chạy
    A = {}
    for k, m in W.items():
        last, a = None, []
        for w in keys:
            if w in m: last = m[w]
            a.append(last)
        A[k] = a
    need = ["SPX", "SOXX", "DXY", "US10Y", "HG", "UKOIL", "SSE", "KOSPI", "NG", "VIX"]
    if any(k not in A for k in need): return
    A["RATIO"] = [h / o if h is not None and o else None for h, o in zip(A["HG"], A["UKOIL"])]
    def z(a, LB=120, R=20):
        roc = [None if i < R or a[i] is None or not a[i - R] else (a[i] / a[i - R] - 1) * 100 for i in range(len(a))]
        res = []
        for i in range(len(roc)):
            w = roc[i - LB + 1:i + 1] if i >= LB - 1 else []
            if len(w) < LB or any(x is None for x in w): res.append(None); continue
            mu = sum(w) / LB; sd = math.sqrt(max(sum(x * x for x in w) / LB - mu * mu, 0))
            res.append(None if not sd else max(-3, min(3, (roc[i] - mu) / sd)))
        return res
    Z = {k: z(A[k]) for k in need + ["RATIO"]}
    def ema(a, n=5):
        k, p, o = 2 / (n + 1), None, []
        for v in a:
            if v is not None: p = v if p is None else v * k + p * (1 - k)
            o.append(p)
        return o
    N = len(keys); wr, vr = [], []
    for i in range(N):
        g = {k: Z[k][i] for k in Z}
        if any(v is None for v in g.values()): wr.append(None); vr.append(None); continue
        a = (g["SPX"] - g["VIX"] - g["DXY"] - g["US10Y"] - g["UKOIL"]) / 5
        b = (g["SPX"] + g["SOXX"] - g["DXY"] - g["US10Y"] + g["HG"] - g["UKOIL"] + g["SSE"] + g["KOSPI"] + g["RATIO"] - g["NG"]) / 10
        wr.append((a + 2) / 4 * 100); vr.append((b + 2) / 4 * 100)
    Wm, Vm = ema(wr), ema(vr)
    rc, gc, red, grn, cnt, st, lich = 0, 0, False, False, 0, "", []
    for i in range(N):
        if Wm[i] is None or Vm[i] is None: continue
        both = Wm[i] < 40 and Vm[i] < 40; rc = rc + 1 if both else 0
        good = Wm[i] > 60 and Vm[i] > 60; gc = gc + 1 if good else 0
        if not red and rc >= 2: red, cnt = True, 2
        elif red and Wm[i] > 45 and Vm[i] > 45: red = False
        elif red: cnt += 1
        if not grn and gc >= 2: grn = True
        elif grn and Wm[i] < 55 and Vm[i] < 55: grn = False
        st = "tieu_cuc" if red else ("tich_cuc" if grn else ("bat_loi" if both else ("thuan_loi" if good else "trung_tinh")))
        lich.append([keys[i], round((Wm[i] + Vm[i]) / 2, 1), st])
    if not lich: return
    d2 = lich[-1][1] - lich[-3][1] if len(lich) >= 3 else 0
    res = {"tuan": lich[-1][0], "diem": lich[-1][1], "world": round(Wm[-1], 1), "vn": round(Vm[-1], 1), "trang_thai": st,
           "so_tuan": cnt if st == "tieu_cuc" else 0, "xu": "manh_len" if d2 < 0 else "yeu_dan", "lich_su": lich[-26:],
           "wv": [[keys[i], round(Wm[i], 1), round(Vm[i], 1)] for i in range(max(0, N - 150), N) if Wm[i] is not None and Vm[i] is not None]}
    with open(path, "w", encoding="utf-8") as f: json.dump(res, f, ensure_ascii=False, separators=(",", ":"))
    print("bao_tg: %s · %s · điểm %.1f%s" % (res["tuan"], st, res["diem"], (" · tuần %d" % cnt) if st == "tieu_cuc" else ""))


if __name__ == "__main__":
    main()
