"""vin_loai_tru.py — VN-Index loại trừ nhóm Vin (VIC, VHM, VRE, VPL) và tỷ trọng vốn hoá nhóm Vin trên HOSE.

Ghi dash_out/vin_loai_tru.json: {"ngay":[...], "ex":[điểm VN-Index trừ Vin], "w":[% vốn hoá nhóm Vin trên HOSE], "cap_nhat": ngày}.

Cách tính (ước lượng, sai số vài %): VN-Index là chỉ số theo vốn hoá nên
    VN-Index trừ Vin (ngày t) = VN-Index(t) × (1 − w(t)) / (1 − w(gốc))
w(t) = vốn hoá nhóm Vin / vốn hoá HOSE, lấy tại cuối mỗi quý (Vietcap statistics-financial, tổng HOSE từ
state/von_hoa_quy.json) rồi nội suy tuyến tính theo ngày; sau quý cuối giữ nguyên. Gốc 16/11/2022 (= VN-Index, như bài so sánh VIC+VHM
của nguồn bên ngoài). Đối chiếu với chỉ số trừ VIC+VHM của nguồn đó: lệch dưới ~4%.
Lý do không cộng dồn lợi suất ngày: Vietcap chỉ có vốn hoá theo quý và giá điều chỉnh chia tách, cộng dồn làm sai số tích luỹ lớn.
v2 (3/12/2026): giữa hai mốc quý, w(t) không còn nội suy thẳng mà đi theo giá thật của 4 mã Vin hằng ngày:
    w_tiến(t) = w(mốc trước) × [vốn hoá nhóm Vin tại mốc × giá(t)/giá(mốc)] / [VN-Index(t)/VN-Index(mốc)]
rồi hiệu chỉnh tuyến tính để đúng bằng w thật tại mốc quý kế (không tích luỹ sai số quá một quý). Sau mốc cuối chỉ dùng w_tiến.
Nhờ vậy ngày Vin giảm mạnh hơn thị trường thì đường "trừ Vin" giảm ít hơn VN-Index, khớp ô "VN-Index loại Vin" ở Bảng giá.
Đầu vào: site/data/chart/VNINDEX.json và VIC/VHM/VRE/VPL.json (giá điều chỉnh; thiếu thì quay về nội suy cũ) (chart_data.py ghi, 2520 phiên; nếu chỉ có 620 phiên thì chuỗi ngắn hơn).
"""
import datetime, json, os, sys, time, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
IQ = "https://iq.vietcap.com.vn/api/iq-insight-service/v1/"
VIN = ["VIC", "VHM", "VRE", "VPL"]
GOC = "2022-11-16"
CHART = os.path.join(HERE, "..", "site", "data", "chart", "VNINDEX.json")
CHART_DIR = os.path.dirname(CHART)
STATE_VH = os.path.join(HERE, "state", "von_hoa_quy.json")
OUT = os.path.join(HERE, "dash_out", "vin_loai_tru.json")
HDR = {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}


def get(url, tries=3):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HDR), timeout=40) as r:
                j = json.loads(r.read().decode("utf-8"))
            if j.get("successful") or j.get("status") == 200:
                return j.get("data")
        except Exception:
            pass
        time.sleep(1.5 * (k + 1))
    return None


def von_hoa_ma(ma):
    d = get(IQ + "company/%s/statistics-financial" % ma, tries=3) or []
    o = {}
    for r in d:
        if r.get("quarter") in (1, 2, 3, 4) and r.get("year") and r.get("marketCap"):
            o.setdefault("%sQ%s" % (r["year"], r["quarter"]), float(r["marketCap"]) / 1e9)
    return o


def ngay_cuoi_quy(q):
    y, n = int(q[:4]), int(q[5])
    return datetime.date(y + (n == 4), (n * 3) % 12 + 1, 1) - datetime.timedelta(days=1)


def main():
    ch = json.load(open(CHART, encoding="utf-8"))
    V = dict(zip(ch["t"], ch["c"]))
    days = sorted(V)
    # vốn hoá HOSE theo quý
    try:
        T = json.load(open(STATE_VH, encoding="utf-8"))["quy"]
    except Exception:
        T = {}
    if not T:
        sys.path.insert(0, HERE)
        import dinh_gia_thi_truong as dg
        qs = ["%dQ%d" % (y, n) for y in range(2018, datetime.date.today().year + 1) for n in range(1, 5)]
        dg.von_hoa_quy(qs)
        T = json.load(open(STATE_VH, encoding="utf-8"))["quy"]
    C = {m: von_hoa_ma(m) for m in VIN}
    if not C["VIC"] or not C["VHM"]:
        print("vin_loai_tru: thiếu vốn hoá VIC/VHM, bỏ qua"); return
    A = []
    for q in sorted(T):
        if T[q]["n"] < 300 or not C["VIC"].get(q):
            continue
        s = sum(C[m].get(q, 0.0) for m in VIN)
        A.append((ngay_cuoi_quy(q).toordinal(), s / T[q]["cap"], {m: C[m].get(q, 0.0) for m in VIN}))
    if len(A) < 4:
        print("vin_loai_tru: ít mốc quý, bỏ qua"); return

    def w(d):                     # cách cũ: nội suy tuyến tính giữa hai mốc quý (dùng khi thiếu giá Vin)
        o = datetime.date.fromisoformat(d).toordinal()
        if o <= A[0][0]: return A[0][1]
        if o >= A[-1][0]: return A[-1][1]
        for (a, wa, _c1), (b, wb, _c2) in zip(A, A[1:]):
            if a <= o <= b:
                return wa + (wb - wa) * (o - a) / (b - a)

    # ---- v2: w theo giá thật hằng ngày ----
    PX = {}
    for m in VIN:
        try:
            cm = json.load(open(os.path.join(CHART_DIR, m + ".json"), encoding="utf-8"))
            PX[m] = dict(zip(cm["t"], cm["c"]))
        except Exception:
            PX[m] = {}
    S = {}
    for m in VIN:
        o, last = [], None
        for d in days:
            v = PX[m].get(d)
            if v: last = v
            o.append(last)
        S[m] = o
    ordn = [datetime.date.fromisoformat(d).toordinal() for d in days]
    pos = {o: i for i, o in enumerate(ordn)}

    def idx_le(o):                # chỉ số phiên cuối cùng có ngày <= o
        lo, hi, r = 0, len(ordn) - 1, -1
        while lo <= hi:
            mid = (lo + hi) // 2
            if ordn[mid] <= o: r, lo = mid, mid + 1
            else: hi = mid - 1
        return r

    AI = [(idx_le(a[0]), a) for a in A]

    def w_tien(i, k):             # w tại phiên i, đi tiến từ mốc quý thứ k
        ia, (oa, wa, ca) = AI[k]
        num = den = 0.0
        for m in VIN:
            cap, p0, p1 = ca.get(m, 0.0), S[m][ia], S[m][i]
            if cap and p0 and p1:
                num += cap * p1 / p0; den += cap
        if den <= 0 or ia < 0 or not V[days[ia]]:
            return None
        b = num / den                       # tỷ lệ vốn hoá nhóm Vin so với mốc (theo cấu phần có giá)
        # phần vốn hoá nhóm Vin có giá chiếm bao nhiêu tổng nhóm tại mốc: nếu thiếu mã thì giữ phần còn lại không đổi
        tot = sum(ca.get(m, 0.0) for m in VIN)
        have = den / tot if tot else 1.0
        ratio = have * b + (1 - have)
        return min(0.6, max(0.0, wa * ratio * V[days[ia]] / V[days[i]]))

    wd = []
    for i, d in enumerate(days):
        o = ordn[i]
        ks = [k for k, (ia, a) in enumerate(AI) if a[0] <= o]
        if not ks or not (PX["VIC"] and PX["VHM"]):
            wd.append(w(d)); continue
        k = ks[-1]
        wf = w_tien(i, k)
        if wf is None:
            wd.append(w(d)); continue
        if k + 1 < len(AI):                 # hiệu chỉnh để đúng w thật tại mốc quý kế
            ib, bq = AI[k + 1]
            wfb = w_tien(ib, k) if ib >= 0 else None
            if wfb is not None and bq[0] > AI[k][1][0]:
                wf += (bq[1] - wfb) * (o - AI[k][1][0]) / (bq[0] - AI[k][1][0])
        wd.append(wf)
    wg = w(GOC)                   # giữ thang cũ (gốc nội suy) để mức điểm không đổi so với trước
    ex, ww = [], []
    for i, d in enumerate(days):
        x = wd[i]; ww.append(round(x * 100, 1)); ex.append(round(V[d] * (1 - x) / (1 - wg), 1))
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump({"ngay": days, "ex": ex, "w": ww, "cap_nhat": datetime.date.today().isoformat()}, open(OUT, "w", encoding="utf-8"), separators=(",", ":"))
    print("vin_loai_tru: %d phiên, cuối %s: VN-Index %.1f, trừ Vin %.1f, Vin chiếm %.1f%%" % (len(days), days[-1], V[days[-1]], ex[-1], ww[-1]))


if __name__ == "__main__":
    main()
