"""phut_data.py — Nến 5 PHÚT của mã HOSE + VN-Index cho tab "Đồ thị" (chỉ để xem lại cuối ngày) -> ../site/data/chart/m5/<MÃ>.json
Gộp từ nến 1 phút Vietcap, giữ khoảng 1 tháng gần nhất. Cùng định dạng với gio_data.py (thời gian đã cộng 7 giờ, giá mã là nghìn đồng).
Chỉ tải ở lượt sau đóng cửa (biến PHUT=1) hoặc khi chưa có file nào; các lượt khác dùng lại file đã lưu. Lỗi không làm dừng pipeline."""
import json, os, sys, time, glob
from concurrent.futures import ThreadPoolExecutor
import vn_prices as vp

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "site", "data", "chart", "m5")
DS = os.path.join(HERE, "..", "site", "data", "chart", "_ds.json")
COUNT = 5500                    # nến 1 phút ~ 22 phiên
T0 = time.time()
LIMIT = 12 * 60
OK = [0]
BAD = [0]


def gop5(t, o, h, l, c, v):
    d = {"t": [], "o": [], "h": [], "l": [], "c": [], "v": []}
    for i in range(len(t)):
        k = t[i] - t[i] % 300
        if not d["t"] or d["t"][-1] != k:
            for key, val in zip("tohlcv", (k, o[i], h[i], l[i], c[i], v[i])):
                d[key].append(val)
        else:
            d["h"][-1] = max(d["h"][-1], h[i])
            d["l"][-1] = min(d["l"][-1], l[i])
            d["c"][-1] = c[i]
            d["v"][-1] += v[i]
    return d


def one(sym):
    if time.time() - T0 > LIMIT or (OK[0] == 0 and BAD[0] >= 40):
        return sym, None
    for a in range(3):
        try:
            j = vp._req(f"{vp.BASE}/chart/OHLCChart/gap-chart",
                        {"timeFrame": "ONE_MINUTE", "symbols": [sym], "to": int(time.time()) + 3600, "countBack": COUNT})
            if not j:
                return sym, None
            it = j[0]
            t = [int(x) + 25200 for x in it["t"]]
            if len(t) < 50:
                return sym, None
            k = 1.0 if sym == "VNINDEX" else 1000.0
            gia = [[round(float(x) / k, 2) for x in it[key]] for key in "ohlc"]
            OK[0] += 1
            return sym, gop5(t, *gia, [int(float(x)) for x in it["v"]])
        except Exception:
            time.sleep(1 + a)
    BAD[0] += 1
    return sym, None


def main():
    if os.environ.get("PHUT") != "1" and glob.glob(os.path.join(OUT, "*.json")):
        print("phut_data: dùng lại file đã lưu")
        return
    try:
        syms = [x[0] for x in json.load(open(DS, encoding="utf-8")) if not (len(x) > 2 and x[2] == "Thế giới")]
    except Exception as e:
        print("phut_data: chưa có _ds.json:", e, file=sys.stderr)
        return
    os.makedirs(OUT, exist_ok=True)
    ok = 0
    with ThreadPoolExecutor(4) as ex:
        for sym, d in ex.map(one, syms):
            if d:
                with open(os.path.join(OUT, sym + ".json"), "w", encoding="utf-8") as f:
                    json.dump(d, f, separators=(",", ":"))
                ok += 1
    print("phut_data: %d/%d mã, mất %.0f giây" % (ok, len(syms), time.time() - T0))


if __name__ == "__main__":
    main()
