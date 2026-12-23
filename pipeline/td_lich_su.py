"""td_lich_su.py — lịch sử tự doanh CTCK (HOSE) theo mã, mua / bán / ròng, đơn vị tỷ đồng -> pipeline/td_lich_su.csv.gz

Nguồn: API lịch sử giao dịch tự doanh (GET JSON, không cần đăng nhập), tổng các CTCK gộp lại, theo mã.
Lần đầu (file chưa có): lấy tối đa 400 phiên mỗi mã (nguồn chỉ giữ ~1 năm). Các lần sau: chỉ lấy 15 phiên gần nhất rồi ghi đè/nối thêm
(ghi đè để lấy số đã điều chỉnh). Nguồn trễ vài phiên so với giá. Danh sách mã lấy từ site/bt_px_*.json (hoặc biến ATL_SYMS).
File này cộng dồn mỗi ngày để kiểm định lại tự doanh khi đủ 2 năm (12/2027): KHÔNG xoá, không cắt ngắn.
Lỗi nguồn: bỏ qua mã lỗi, giữ dữ liệu cũ, không làm dừng pipeline (thoát mã 0 trừ khi cả file không ghi được)."""
import csv, gzip, json, os, sys, time, glob, urllib.request
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.environ.get("ATL_SITE", os.path.join(HERE, "..", "site"))
FILE = os.environ.get("ATL_TD_FILE", os.path.join(HERE, "td_lich_su.csv.gz"))
URL = ("https://cafef.vn/du-lieu/Ajax/PageNew/DataHistory/GDTuDoanh.ashx"
       "?Symbol=%s&StartDate=&EndDate=&PageIndex=1&PageSize=%d")
HDR = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36",
       "Referer": "https://cafef.vn/du-lieu/lich-su-giao-dich-fpt-1.chn", "Accept": "application/json, text/plain, */*"}
WORKERS = 6
MAX_SEC = 8 * 60


def get(sym, size, tries=3):
    """Trả về list dòng {Date, GtMua, GtBan, ...}; [] nếu mã không có dữ liệu tự doanh; None nếu lỗi nguồn."""
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(URL % (sym, size), headers=HDR), timeout=40) as r:
                j = json.loads(r.read().decode("utf-8"))
            d = (j.get("Data") or {}).get("Data") or {}
            return d.get("ListDataTudoanh") or []
        except Exception:
            time.sleep(1.5 * (k + 1))
    return None


def dmy(s):
    d, m, y = s.strip()[:10].split("/")
    return "%s-%s-%s" % (y, m.zfill(2), d.zfill(2))


def parse(rows):
    out = {}
    for x in rows:
        try:
            t = dmy(x["Date"])
            b, s = float(x.get("GtMua") or 0) / 1e9, float(x.get("GtBan") or 0) / 1e9
        except Exception:
            continue
        out[t] = (b, s, b - s)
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
        r = get(s, 15 if s in d else 400)   # mã chưa có lịch sử thì lấy đủ ~1 năm (chạy dở lần đầu vẫn bù được ở lần sau)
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
