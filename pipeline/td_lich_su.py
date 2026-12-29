"""td_lich_su.py — lịch sử tự doanh CTCK (HOSE) theo mã, mua / bán / ròng, đơn vị tỷ đồng -> pipeline/td_lich_su.csv.gz

Nguồn: Vietcap IQ company/{mã}/proprietary-history (GET JSON, không cần đăng nhập), tổng khớp lệnh + thỏa thuận, theo mã.
Đổi từ 29/12/2026: nguồn cũ (cafef) ngừng ở 11/12 mà không báo lỗi; hai nguồn đã đối chiếu khớp nhau ở các phiên chung.
Lần đầu (file chưa có): lấy tối đa 400 phiên mỗi mã. Các lần sau: chỉ lấy 50 phiên gần nhất rồi ghi đè/nối thêm
(ghi đè để lấy số đã điều chỉnh). Nguồn có thể trễ một phiên so với giá. Danh sách mã lấy từ site/bt_px_*.json (hoặc biến ATL_SYMS).
File này cộng dồn mỗi ngày để kiểm định lại tự doanh khi đủ 2 năm (12/2027): KHÔNG xoá, không cắt ngắn.
Lỗi nguồn: bỏ qua mã lỗi, giữ dữ liệu cũ, không làm dừng pipeline (thoát mã 0 trừ khi cả file không ghi được)."""
import csv, gzip, json, os, sys, time, glob, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get("ATL_SITE", os.path.join(HERE, "..", "site"))
FILE = os.environ.get("ATL_TD_FILE", os.path.join(HERE, "td_lich_su.csv.gz"))
URL = "https://iq.vietcap.com.vn/api/iq-insight-service/v1/company/%s/proprietary-history?size=50&page=%d"
HDR = {"User-Agent": "Mozilla/5.0", "Referer": "https://trading.vietcap.com.vn/",
       "Origin": "https://trading.vietcap.com.vn", "Accept-Encoding": "identity"}
WORKERS = 6
MAX_SEC = 8 * 60


def get(sym, size, tries=3):
    """Trả về list dòng của nguồn (mới nhất trước); [] nếu mã không có dữ liệu tự doanh; None nếu lỗi nguồn."""
    rows = []
    for page in range(max(1, -(-size // 50))):
        c = None
        for k in range(tries):
            try:
                with urllib.request.urlopen(urllib.request.Request(URL % (sym, page), headers=HDR), timeout=40) as r:
                    j = json.loads(r.read().decode("utf-8"))
                c = (j.get("data") or {}).get("content") or []
                break
            except Exception:
                time.sleep(1.5 * (k + 1))
        if c is None:
            return rows or None
        rows += c
        if len(c) < 50:
            break
    return rows


def parse(rows):
    out = {}
    for x in rows:
        try:
            t = x["tradingDate"][:10]
            b = float(x.get("totalBuyTradeValue") or 0) / 1e9
            se = float(x.get("totalSellTradeValue") or 0) / 1e9
        except Exception:
            continue
        out[t] = (b, se, b - se)
    return out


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
    return sorted(s - gn.CS) + (gn.cs_thanh_khoan(1.0) if gn.da_chuyen() else [])


def load():
    d = {}
    if os.path.exists(FILE):
        with gzip.open(FILE, "rt", encoding="utf8") as f:
            for r in csv.DictReader(f):
                d.setdefault(r["symbol"], {})[r["date"]] = (float(r["buy"]), float(r["sell"]), float(r["net"]))
    return d


def save(d):
    tmp = FILE + ".tmp"
    with gzip.open(tmp, "wt", encoding="utf8", newline="") as f:
        w = csv.writer(f); w.writerow(["symbol", "date", "buy", "sell", "net"])
        for s in sorted(d):
            for t in sorted(d[s]):
                b, se, n = d[s][t]; w.writerow([s, t, "%.4f" % b, "%.4f" % se, "%.4f" % n])
    os.replace(tmp, FILE)


def main():
    syms = symbols()
    if not syms:
        print("td_lich_su: không có danh sách mã"); return
    d = load(); t0 = time.time()
    done = fail = 0
    CH = 25

    def one(s):
        r = get(s, 50 if s in d else 400)   # mã chưa có lịch sử thì lấy đủ ~1 năm (chạy dở lần đầu vẫn bù được ở lần sau)
        return s, (None if r is None else parse(r))

    for i in range(0, len(syms), CH):
        with ThreadPoolExecutor(WORKERS) as ex:
            for s, r in ex.map(one, syms[i:i + CH]):
                if r is None:
                    fail += 1; continue
                if r:
                    d.setdefault(s, {}).update(r)
                done += 1
        if not os.environ.get("ATL_NO_CKPT"):
            save(d)
        print("td_lich_su: %d/%d mã (%.0fs, lỗi %d)" % (min(i + CH, len(syms)), len(syms), time.time() - t0, fail), flush=True)
        time.sleep(0.3)
        if (done == 0 and fail >= 50) or time.time() - t0 > MAX_SEC:
            print("td_lich_su: nguồn lỗi hoặc quá %d phút, dừng sớm, giữ dữ liệu cũ" % (MAX_SEC // 60), flush=True)
            break
    save(d)
    last = max((max(v) for v in d.values() if v), default="-")
    print("td_lich_su: xong %d mã, %d mã có dữ liệu, %d lỗi, phiên mới nhất %s, %.0fs" % (done, len(d), fail, last, time.time() - t0))


if __name__ == "__main__":
    main()
