"""live_ref.py — Tham chiếu cho bảng "Trong phiên" (chạy trong run_all.sh sau khi đã có số liệu cuối ngày).

Ghi pipeline/state/live_ref.json gồm:
  - ngay: phiên chính thức gần nhất (lấy từ nhiet_ke.json)
  - nhiet_ke: điểm / TB7 / vùng chính thức của phiên đó
  - gtgd_tb20: giá trị giao dịch trung bình 20 phiên gần nhất (tỷ đồng, HOSE)
  - cp: số cổ phiếu đang lưu hành của từng mã HOSE (Vietcap IQ) -> tính điểm đóng góp của mã vào VN-Index trong phiên
  - top10_hom_qua: 10 mã tăng mạnh nhất phiên đó (GTGD >= 10 tỷ) -> dùng tính "hiệu ứng kiếm tiền" trong phiên hôm sau
"""
import json, os, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import pandas as pd
import gia_nguon as gn

HERE = os.path.dirname(os.path.abspath(__file__))
NK = os.path.join(HERE, "dash_out", "nhiet_ke.json")          # bản mới nhất vừa sinh trong run_all.sh
if not os.path.exists(NK):
    NK = os.path.join(HERE, "..", "site", "data", "nhiet_ke.json")
PX = os.path.join(HERE, "vn_prices_long.csv.gz")
OUT = os.path.join(HERE, "state", "live_ref.json")


IQ = "https://iq.vietcap.com.vn/api/iq-insight-service/v1/company/"
HDR = {"User-Agent": "Mozilla/5.0", "Referer": "https://trading.vietcap.com.vn/", "Accept-Encoding": "identity"}


def so_co_phieu(old):
    """issueShare (số cổ phiếu) mỗi mã HOSE và mã sắp chuyển sang HOSE. Lỗi mã nào giữ giá trị cũ của mã đó; lỗi toàn bộ thì giữ nguyên bản cũ."""
    try:
        syms = sorted(set(gn.danh_sach_ma("HOSE")) | set(gn.CS))
    except Exception as e:
        print("live_ref: không lấy được danh sách mã HOSE để lấy số cổ phiếu:", e)
        return old

    def one(t):
        for a in range(3):
            try:
                d = json.loads(urllib.request.urlopen(urllib.request.Request(IQ + t, headers=HDR), timeout=30).read())["data"]
                v = d.get("issueShare")
                return t, (int(v) if v else None)
            except Exception:
                time.sleep(1 + a)
        return t, None
    with ThreadPoolExecutor(8) as ex:
        res = dict(ex.map(one, syms))
    out = dict(old or {})
    out.update({t: v for t, v in res.items() if v})
    print("live_ref: số cổ phiếu %d/%d mã" % (sum(1 for v in res.values() if v), len(syms)))
    return out


def main():
    nk = json.load(open(NK, encoding="utf-8"))
    last = nk[-1]
    ngay = last["ngay"]
    tb20 = round(sum(float(r["gtgd"]) for r in nk[-20:] if r.get("gtgd")) / max(1, len([r for r in nk[-20:] if r.get("gtgd")])), 1)

    top10, tbm = [], {}
    try:
        df = pd.read_csv(PX, parse_dates=["date"])
        df = df[(df["symbol"] != "VNINDEX") & (df["date"] <= pd.Timestamp(ngay))]
        c = df.pivot(index="date", columns="symbol", values="c")
        v = df.pivot(index="date", columns="symbol", values="v")
        t20 = (c * v / 1e9).iloc[-20:].mean()          # TB20 từng mã: lọc Bảng điện theo ngành ngay từ đầu phiên
        tbm = {k: round(float(x), 1) for k, x in t20.items() if x == x and x >= 1}
        if len(c) >= 2 and c.index[-1] == pd.Timestamp(ngay):
            pct = (c.iloc[-1] / c.iloc[-2] - 1) * 100
            val = c.iloc[-1] * v.iloc[-1] / 1e9          # tỷ đồng
            ok = pct[(val >= 10) & pct.notna()]; ok = ok[[s for s in ok.index if s not in gn.CS]]      # nhiệt kế: chỉ rổ HOSE cũ
            top10 = list(ok.sort_values(ascending=False).head(10).index)
    except Exception as e:  # không có giá dài -> bỏ hiệu ứng kiếm tiền, phần còn lại vẫn chạy
        print("live_ref: không tính được top10:", e)

    try:      # trước 28/12: TB20 của mã sắp chuyển sàn nằm ở vn_prices_ngoai, ghi sẵn để phiên đầu trên HOSE có ngay
        if not gn.da_chuyen():
            tbm.update({s: v["tb20"] for s, v in json.load(open(os.path.join(HERE, "state", "ma_ngoai.json"), encoding="utf-8"))["ma"].items() if s in gn.CS and v["tb20"] >= 1})
    except Exception as e:
        print("live_ref: chưa có TB20 mã chuyển sàn:", str(e)[:80])
    old = {}
    try:
        old = json.load(open(OUT, encoding="utf-8")).get("cp") or {}
    except Exception:
        pass
    cp = so_co_phieu(old)

    ref = {"ngay": ngay,
           "nhiet_ke": {k: last.get(k) for k in ("ngay", "diem", "tb7", "vung", "do_rong", "tran_san", "thanh_khoan", "hukt")},
           "gtgd_tb20": tb20, "top10_hom_qua": top10, "cp": cp}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(ref, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    if len(tbm) >= 100:
        json.dump({"ngay": ngay, "tb20": tbm}, open(os.path.join(os.path.dirname(OUT), "tb20_ma.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("live_ref:", ngay, "TB20", tb20, "top10", top10)


if __name__ == "__main__":
    main()
