"""nn_lich_su.py — lịch sử khối ngoại theo mã (mua / bán / ròng, đơn vị tỷ đồng) -> pipeline/nn_lich_su.csv.gz

Nguồn: Vietcap IQ company/{mã}/price-history (foreignBuyValueTotal / foreignSellValueTotal / foreignNetValueTotal), 1.000 phiên mỗi trang.
Từ v122 lưu thêm phần KHỚP LỆNH (foreignBuyValueMatched / foreignSellValueMatched) ở 2 cột cuối buy_m, sell_m; thỏa thuận = tổng − khớp lệnh.
Phiên cũ (đã lưu trước v122) để trống 2 cột này; chỉ phiên tải sau đó mới có. Muốn điền cả lịch sử: xoá nn_lich_su.csv.gz rồi chạy lại (tải đủ từ 2019-10).
Ghi thêm dash_out/khoi_ngoai_phien.json: tổng và top 5 mua/bán ròng của phiên mới nhất, theo khớp lệnh và gồm thỏa thuận, cho thẻ Khối ngoại ở Bảng giá.
Lần đầu (file chưa có): tải toàn bộ từ 2019-10-23, có giới hạn tốc độ, ghi checkpoint sau mỗi 25 mã, chạy tiếp được khi đứt.
Các lần sau: chỉ nối phiên mới (mỗi mã 1 yêu cầu nhỏ). Danh sách mã lấy từ site/bt_px_*.json (hoặc biến ATL_SYMS).
Kết quả cũng ghi site/data/bt_nn.json cho tab Backtest: {"d0": ngày đầu của bt_px, "s": {MÃ: [chỉ số phiên đầu, ròng×10 (0,1 tỷ) ...]}}.
Lỗi nguồn: bỏ qua mã lỗi, giữ dữ liệu cũ, không làm dừng pipeline."""
import csv, gzip, json, os, sys, time, glob, datetime, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get("ATL_SITE", os.path.join(HERE, "..", "site"))
FILE = os.environ.get("ATL_NN_FILE", os.path.join(HERE, "nn_lich_su.csv.gz"))
IQ = "https://iq.vietcap.com.vn/api/iq-insight-service/v1/company/%s/price-history?lengthReport=&size=%d&page=%d"
HDR = {"User-Agent": "Mozilla/5.0", "Referer": "https://trading.vietcap.com.vn/",
       "Origin": "https://trading.vietcap.com.vn", "Accept-Encoding": "identity"}
START = "2019-10-23"
WORKERS = 6
DASH = os.environ.get("ATL_DASH_OUT") or os.path.join(HERE, "dash_out")
PX = {}        # {mã: (ngày mới nhất, giá đóng cửa đồng, % thay đổi)} từ lần tải này


def get(url, tries=4):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HDR), timeout=40) as r:
                j = json.loads(r.read().decode("utf-8"))
            return (j.get("data") or {}).get("content") or []
        except Exception:
            time.sleep(1.5 * (k + 1))
    return None


def symbols():
    if os.environ.get("ATL_SYMS"):
        return os.environ["ATL_SYMS"].split(",")
    s = set()
    for f in glob.glob(os.path.join(SITE, "bt_px_[1-3].json")):
        try:
            s |= set(json.load(open(f, encoding="utf8"))["s"].keys())
        except Exception:
            pass
    import gia_nguon as gn
    return sorted(s - gn.CS) + (sorted(gn.CS) if gn.da_chuyen() else [])      # mã chuyển từ HNX đứng cuối


def load():
    d = {}
    if os.path.exists(FILE):
        with gzip.open(FILE, "rt", encoding="utf8") as f:
            for r in csv.DictReader(f):
                bm, sm = r.get("buy_m"), r.get("sell_m")
                d.setdefault(r["symbol"], {})[r["date"]] = (float(r["buy"]), float(r["sell"]), float(r["net"]),
                                                            float(bm) if bm not in (None, "") else None,
                                                            float(sm) if sm not in (None, "") else None)
    return d


def save(d):
    tmp = FILE + ".tmp"
    with gzip.open(tmp, "wt", encoding="utf8", newline="") as f:
        w = csv.writer(f); w.writerow(["symbol", "date", "buy", "sell", "net", "buy_m", "sell_m"])
        for s in sorted(d):
            for t in sorted(d[s]):
                b, se, n, bm, sm = (tuple(d[s][t]) + (None, None))[:5]
                w.writerow([s, t, "%.3f" % b, "%.3f" % se, "%.3f" % n, "" if bm is None else "%.3f" % bm, "" if sm is None else "%.3f" % sm])
    os.replace(tmp, FILE)


def fetch(sym, since):
    """since = ngày mới nhất đã có (hoặc None): lấy trang nhỏ nếu đã có dữ liệu, ngược lại tải hết"""
    rows, page = [], 0
    size = 30 if since else 1000
    while page < 6:
        c = get(IQ % (sym, size, page))
        if c is None:
            return None if not rows else rows
        rows += c
        old = min(((x.get("tradingDate") or "")[:10] for x in c), default="")
        if len(c) < size or old <= (since or START) or not c:
            break
        page += 1
    best = max(rows, key=lambda x: x.get("tradingDate") or "", default=None)       # giá và % của phiên mới nhất, cho thẻ Khối ngoại
    if best and best.get("closePrice") is not None:
        PX[sym] = ((best.get("tradingDate") or "")[:10], float(best["closePrice"]), float(best.get("percentPriceChange") or 0) * 100)
    out = {}
    for x in rows:
        t = (x.get("tradingDate") or "")[:10]
        if not t or t < START or (since and t < since):      # t == since được tải lại để bổ sung phần khớp lệnh nếu phiên đó chưa có
            continue
        b, s_, n = x.get("foreignBuyValueTotal"), x.get("foreignSellValueTotal"), x.get("foreignNetValueTotal")
        if b is None and s_ is None and n is None:
            continue
        b, s_ = (b or 0) / 1e9, (s_ or 0) / 1e9
        n = (n / 1e9) if n is not None else b - s_
        bm, sm = x.get("foreignBuyValueMatched"), x.get("foreignSellValueMatched")
        if bm is None or sm is None:
            bm = sm = None
        else:
            bm, sm = bm / 1e9, sm / 1e9
        out[t] = (b, s_, n, bm, sm)
    return out


def ghi_phien(d):
    """dash_out/khoi_ngoai_phien.json: phiên mới nhất có đủ dữ liệu tách khớp lệnh / thỏa thuận.
    Mỗi dòng top: [mã, giá (đồng), % thay đổi, ròng (tỷ), trong đó thỏa thuận (tỷ)]. Chỉ ghi khi >= 300 mã cùng ngày; không thì giữ file cũ."""
    cand = {s: max(v) for s, v in d.items() if len(s) == 3 and v}
    if not cand:
        return
    import gia_nguon as gn
    gmax = max(cand.values())
    rows = []
    for s, t in cand.items():
        if t != gmax or s not in PX or PX[s][0] != gmax:
            continue
        r = tuple(d[s][gmax]) + (None, None)
        if r[3] is None or r[4] is None:
            continue
        rows.append((s, r))
    if len(rows) < 300:
        print("khoi_ngoai_phien: chỉ %d mã có dữ liệu tách khớp/thỏa thuận ngày %s, giữ file cũ" % (len(rows), gmax)); return

    def tong(a, b):
        mua, ban = sum(a(r) for _, r in rows), sum(b(r) for _, r in rows)
        return {"mua": round(mua, 1), "ban": round(ban, 1), "rong": round(mua - ban, 1)}

    def top(net):
        it = []
        for s, r in rows:
            it.append([s, round(PX[s][1]), round(PX[s][2], 2) + 0.0, round(net(r), 1) + 0.0, round(r[2] - (r[3] - r[4]), 1) + 0.0])
        return {"mua": sorted([x for x in it if x[3] > 0], key=lambda x: -x[3])[:5],
                "ban": sorted([x for x in it if x[3] < 0], key=lambda x: x[3])[:5]}

    out = {"ngay": gmax, "don_vi": "tỷ đồng; dòng top = [mã, giá (đồng), %, ròng, trong đó thỏa thuận]", "n_ma": len(rows),
           "tong": {"khop": tong(lambda r: r[3], lambda r: r[4]), "gop": tong(lambda r: r[0], lambda r: r[1])},
           "khop": top(lambda r: r[3] - r[4]), "gop": top(lambda r: r[2])}
    # v132: chuỗi ròng toàn HOSE 20 phiên gần nhất cho thẻ "Thanh khoản trong phiên" ở Bảng giá.
    # Mỗi dòng [ngày, ròng gộp, mua gộp, bán gộp, ròng khớp hoặc null]; chỉ lấy ngày có >= 250 mã có số.
    try:
        agg = {}
        for sy, m in d.items():
            if len(sy) != 3:
                continue
            t0_ = gn.NGAY_HOSE if sy in gn.CS else START      # trước 28/12 các mã này thuộc HNX
            for t, r in m.items():
                if t < t0_:
                    continue
                a_ = agg.setdefault(t, [0.0, 0.0, 0.0, 0.0, 0, 0])
                a_[0] += r[2]; a_[1] += r[0]; a_[2] += r[1]; a_[4] += 1
                if len(r) > 4 and r[3] is not None and r[4] is not None:
                    a_[3] += r[3] - r[4]; a_[5] += 1
        ds_ = [t for t in sorted(agg) if agg[t][4] >= 250 and t <= gmax][-20:]
        out["lich_su"] = [[t, round(agg[t][0], 1), round(agg[t][1], 1), round(agg[t][2], 1),
                           round(agg[t][3], 1) if agg[t][5] >= 250 else None] for t in ds_]
    except Exception as e:
        print("khoi_ngoai_phien: không dựng được chuỗi 20 phiên:", str(e)[:100])
    os.makedirs(DASH, exist_ok=True)
    with open(os.path.join(DASH, "khoi_ngoai_phien.json"), "w", encoding="utf8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("khoi_ngoai_phien: %d mã, ngày %s, ròng khớp %s · gồm TT %s tỷ, chuỗi %d phiên" % (len(rows), gmax, out["tong"]["khop"]["rong"], out["tong"]["gop"]["rong"], len(out.get("lich_su") or [])))


def main():
    syms = symbols()
    if not syms:
        print("nn_lich_su: không có danh sách mã"); return
    d = load(); t0 = time.time()
    last = {s: max(d[s]) for s in d if d[s]}
    todo = [s for s in syms]
    done = fail = 0
    def one(s):
        return s, fetch(s, last.get(s))
    CH = 25
    for i in range(0, len(todo), CH):
        with ThreadPoolExecutor(WORKERS) as ex:
            for s, r in ex.map(one, todo[i:i + CH]):
                if r is None:
                    fail += 1; continue
                if r:
                    d.setdefault(s, {}).update(r)
                done += 1
        if not os.environ.get("ATL_NO_CKPT"):
            save(d)
        print("nn_lich_su: %d/%d mã (%.0fs, lỗi %d)" % (min(i + CH, len(todo)), len(todo), time.time() - t0, fail), flush=True)
        time.sleep(0.3)
        # nguồn hỏng: 50 mã đầu đều lỗi, hoặc chạy quá 8 phút thì dừng sớm, giữ dữ liệu cũ (tránh kéo lượt chạy quá 40 phút)
        if (done == 0 and fail >= 50) or time.time() - t0 > 8 * 60:
            print("nn_lich_su: nguồn lỗi hoặc quá 8 phút, dừng sớm, giữ dữ liệu cũ", flush=True)
            break
    save(d)
    # ghi cho Backtest
    try:
        meta = json.load(open(os.path.join(SITE, "bt_px_0.json"), encoding="utf8")); ds = meta["d"]
        pos = {t: i for i, t in enumerate(ds)}; out = {}
        import gia_nguon as gn
        for s, m in d.items():
            if s in gn.CS: continue      # Backtest chưa có giá các mã này
            ts = [t for t in sorted(m) if t in pos]
            if not ts: continue
            a = pos[ts[0]]; z = {pos[t]: round(m[t][2] * 10) for t in ts}
            n = max(z) - a + 1
            out[s] = [a] + [z.get(a + k, 0) for k in range(n)]
        os.makedirs(os.path.join(SITE, "data"), exist_ok=True)
        with open(os.path.join(SITE, "data", "bt_nn.json"), "w", encoding="utf8") as f:
            json.dump({"d0": ds[0], "s": out}, f, separators=(",", ":"))
        print("nn_lich_su: bt_nn.json %d mã" % len(out))
    except Exception as e:
        print("nn_lich_su: không ghi được bt_nn.json:", e)
    try:
        ghi_phien(d)
    except Exception as e:
        print("nn_lich_su: không ghi được khoi_ngoai_phien.json:", e)
    print("nn_lich_su: xong %d mã, %d lỗi, %.0fs" % (done, fail, time.time() - t0))


if __name__ == "__main__":
    main()
