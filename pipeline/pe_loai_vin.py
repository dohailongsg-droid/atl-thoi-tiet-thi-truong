"""pe_loai_vin.py — P/E, P/B của VN-Index loại nhóm Vin (VIC, VHM, VRE, VPL) theo ngày, dùng trong dinh_gia_thi_truong.py.

Cách tính: P/E toàn sàn là vốn hoá / lợi nhuận, nên bỏ phần của nhóm Vin ra khỏi cả tử và mẫu:
    P/E loại Vin = (1 − w) / (1/P/E − w / P/E nhóm Vin);  P/B tương tự.
w = tỷ trọng vốn hoá nhóm Vin mỗi ngày (vin_loai_tru.json). P/E nhóm Vin = Σ giá × số cổ phiếu / Σ lợi nhuận cổ đông mẹ 4 quý đã công bố
(state/ln_quy). Quý mới tính từ ngày công bố, muộn nhất 30 ngày sau khi hết quý (45 ngày với quý 4), vì ngày ghi trong nguồn hay là ngày
của bản soát xét. Bắt đầu từ 2/2019 (cần đủ 4 quý lợi nhuận).
Kiểm 31/12/2026: P/E loại Vin 7,97; cộng riêng từng công ty (ep_thi_truong.py) ra 8,18. Lỗi thì trả None, thẻ chỉ còn đường VN-Index."""
import bisect, datetime as dt, json, os

HERE = os.path.dirname(os.path.abspath(__file__))
VIN = ("VIC", "VHM", "VRE", "VPL")
CHART = os.path.join(HERE, "..", "site", "data", "chart")


def _cong_bo(nam, q, ngay):
    het = dt.date(nam + (q == 4), (3 * q) % 12 + 1, 1)
    han = (het + dt.timedelta(days=45 if q == 4 else 30)).isoformat()
    return min(ngay, han) if ngay else han


def tinh(pe, pb, lay):
    """pe, pb: [(ngày, số)]; lay(mã) -> danh sách statistics-financial. Trả về {ngày: (P/E loại Vin, P/B loại Vin)}."""
    W = json.load(open(os.path.join(HERE, "dash_out", "vin_loai_tru.json"), encoding="utf8"))
    w = {d: x / 100 for d, x in zip(W["ngay"], W["w"])}
    gia, cp, ln, vc = {}, {}, {}, {}
    for m in VIN:
        c = json.load(open(os.path.join(CHART, m + ".json"), encoding="utf8"))
        a = [(t, x) for t, x in zip(c["t"], c["c"]) if x]
        dv = 1000.0 if a and a[-1][1] < 1000 else 1.0            # giá trong tệp biểu đồ có thể tính bằng nghìn đồng
        gia[m] = ([t for t, _ in a], [x * dv for _, x in a])
        ln[m] = sorted((r[0] * 4 + r[1] - 1, r[2], _cong_bo(r[0], r[1], r[3])) for r in json.load(open(os.path.join(HERE, "state", "ln_quy", m + ".json"), encoding="utf8")))
        S = [r for r in lay(m) or [] if r.get("year") and int(r.get("quarter") or 0) in (1, 2, 3, 4)]
        S.sort(key=lambda r: (int(r["year"]), int(r["quarter"])))
        cp[m] = [float(r["numberOfSharesMktCap"]) for r in S if r.get("numberOfSharesMktCap")][-1]
        vc[m] = [(int(r["year"]) * 4 + int(r["quarter"]) - 1, float(r["marketCap"]) / 1e9 / float(r["pb"])) for r in S if r.get("marketCap") and r.get("pb") and float(r["pb"]) > 0]
    B, o = {d[:10]: v for d, v in pb}, {}
    for d, p in pe:
        d = d[:10]
        if d not in w or d not in B or p <= 0:
            continue
        von = loi = chu = 0.0
        for m in VIN:
            i = bisect.bisect_right(gia[m][0], d) - 1
            r = [x for x in ln[m] if x[2] <= d]
            if i < 0:
                continue
            if len(r) < 4:
                if m in ("VIC", "VHM"):
                    von = 0.0
                    break
                continue
            v = [x[1] for x in vc[m] if x[0] <= r[-1][0]]
            if not v:
                continue
            von += gia[m][1][i] * cp[m] / 1e9
            loi += sum(x[1] for x in r[-4:])
            chu += v[-1]
        if von <= 0 or chu <= 0:
            continue
        a, b = 1 / p - w[d] * loi / von, 1 / B[d] - w[d] * chu / von
        if a > 0 and b > 0:
            e, f = (1 - w[d]) / a, (1 - w[d]) / b
            if .4 < e / p < 1.6 and .4 < f / B[d] < 1.6:
                o[d] = (e, f)
    return o
