"""tai_san_nhe.py — chip "Tài sản nhẹ" trên Hồ sơ mã -> dash_out/tai_san_nhe.json

Tài sản/doanh thu = tổng tài sản quý gần nhất / doanh thu 4 quý gần nhất (Vietcap IQ, BCTC hợp nhất). Chip chỉ là thông tin (ngưỡng ≤ 1,3).
Bỏ ngân hàng, chứng khoán, bảo hiểm. Lưu cache từng mã trong state/ts_cache (làm mới sau 6 ngày vì BCTC đổi theo quý).
Backtest 3/12/2026: Định giá rẻ & tài sản/DT ≤ 1,3 tốt hơn Định giá rẻ riêng, nhưng mẫu chủ yếu 2022-2023 -> chưa dùng làm tín hiệu.
Lỗi nguồn: giữ file lượt trước, không làm dừng pipeline.
Log: tai_san_nhe: n mã, k mã nhẹ"""
import datetime as dt, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import dinh_gia_thi_truong as dg
import intraday as I

OUT = os.path.join(HERE, "dash_out", "tai_san_nhe.json")
CACHE = os.path.join(HERE, "state", "ts_cache")
TUOI = 6 * 86400
NGUONG = 1.3


def one(ma):
    p = os.path.join(CACHE, ma + ".json")
    try:
        c = json.load(open(p, encoding="utf-8"))
        if time.time() - c.get("t", 0) < TUOI:
            return ma, c.get("r")
    except Exception:
        pass
    cp = dg.get(dg.IQ + "company/%s" % ma, tries=3)
    if not cp:
        return ma, "loi"
    if cp.get("comTypeCode") != "CT" or cp.get("isBank"):
        r = None
    else:
        inc = dg.get(dg.IQ + "company/%s/financial-statement?section=INCOME_STATEMENT" % ma, tries=3)
        bs = dg.get(dg.IQ + "company/%s/financial-statement?section=BALANCE_SHEET" % ma, tries=3)
        if not inc or not bs:
            return ma, "loi"
        q = sorted([x for x in inc["quarters"] if x.get("lengthReport") in (1, 2, 3, 4)], key=lambda x: (x["yearReport"], x["lengthReport"]))[-4:]
        b = sorted([x for x in bs["quarters"] if x.get("lengthReport") in (1, 2, 3, 4)], key=lambda x: (x["yearReport"], x["lengthReport"]))
        r = None
        if len(q) == 4 and b:
            k = [(x["yearReport"], x["lengthReport"]) for x in q]
            ok = all((k[i + 1][0] * 4 + k[i + 1][1]) - (k[i][0] * 4 + k[i][1]) == 1 for i in range(3))
            rev = sum(float(x.get("isa3") or 0) for x in q)
            at = float(b[-1].get("bsa53") or 0)
            if ok and rev > 0 and at > 0 and (b[-1]["yearReport"], b[-1]["lengthReport"]) == k[-1]:
                r = [round(at / rev, 2), "%dQ%d" % (k[-1][1], k[-1][0] % 100)]
    os.makedirs(CACHE, exist_ok=True)
    json.dump({"t": time.time(), "r": r}, open(p, "w", encoding="utf-8"))
    return ma, r


def main():
    try:
        syms = [d["symbol"] for d in I.call(f"{I.BASE}/price/symbols/getByGroup?group=HOSE") if len(d["symbol"]) == 3 and d["symbol"] not in I.chuyen_san()]
        out, bad = {}, 0
        with ThreadPoolExecutor(8) as ex:
            for ma, r in ex.map(one, syms):
                if r == "loi":
                    bad += 1
                elif r:
                    out[ma] = r
        if len(out) < 150:
            raise RuntimeError("chỉ lấy được %d mã (lỗi %d)" % (len(out), bad))
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        json.dump({"ngay": dt.date.today().isoformat(), "nguong": NGUONG, "ma": out}, open(OUT, "w", encoding="utf-8"), separators=(",", ":"))
        print("tai_san_nhe: %d mã, %d mã nhẹ (lỗi nguồn %d)" % (len(out), sum(1 for v in out.values() if v[0] <= NGUONG), bad))
    except Exception as e:
        print("tai_san_nhe: lỗi, giữ file cũ:", str(e)[:120])


if __name__ == "__main__":
    main()
