"""so_bao_cao_tuan.py — gom số cho báo cáo tuần, chỉ dùng tệp có sẵn trong repo (không cần mạng).
Dùng: python3 pipeline/so_bao_cao_tuan.py [P/E chung lấy từ bản chụp web, ví dụ 10.16]
In ra: mã ở giữa so với chỉ số, mã kéo chỉ số, khối ngoại theo mã, lãi liên ngân hàng, P/E bỏ 5 mã lớn, lợi nhuận và P/E từng ngành (không tính nhóm Vin).
Thiếu số nào thì in THIẾU, khi viết bài phải bỏ ý đó, không đoán."""
import collections, csv, datetime as dt, glob, gzip, json, os, statistics as st, sys
H = os.path.dirname(os.path.abspath(__file__)); S = lambda f: json.load(open(os.path.join(H, "state", f), encoding="utf8"))
G = S("gia_dong.json"); D, C = G["d"], G["c"]; RO = {r["symbol"] if "symbol" in r else list(r.values())[0] for r in csv.DictReader(open(os.path.join(H, "hose_sectors.csv"), encoding="utf-8-sig"))}
W = lambda x: dt.date.fromisoformat(x).isocalendar()[:2]
cuoi = D[-1]; truoc = [x for x in D if W(x) < W(cuoi)][-1]; k0 = [x for x in D if W(x) < W(truoc)][-1]
SL = {os.path.basename(f)[:-5]: json.load(open(f))["sh"] / 1e6 for f in glob.glob(os.path.join(H, "state", "ep_cp", "*.json")) if json.load(open(f)).get("sh")}   # triệu cp, số mới nhất; KHÔNG dùng cp_trieu của co_ban.json (VHM còn số trước chia thưởng)
def tuan(a, b):
    i, j = D.index(a), D.index(b); r = {m: (v[j] / v[i] - 1) * 100 for m, v in C.items() if m in RO and v[i] and v[j]}; q = sorted(r.values()); n = len(q)
    print(f"Tuần {a} → {b}, {n} mã HOSE:", dict(o_giua=round(st.median(q), 1), giam=round(sum(x < 0 for x in q) / n * 100), giam_tu_5=round(sum(x <= -5 for x in q) / n * 100), tang_tu_5=round(sum(x >= 5 for x in q) / n * 100)))
    k = sorted((SL[m] * (C[m][j] - C[m][i]) / 1000, m, round(r[m], 1)) for m in r if SL.get(m)); f = lambda L: [(m, p, round(x, 1)) for x, m, p in L]
    print("  Kéo xuống (mã, %, nghìn tỷ vốn hoá):", f(k[:5]), "| Kéo lên:", f(k[-3:][::-1]))
def ngoai():
    w = {t: collections.Counter() for t in (W(truoc), W(cuoi))}; co = set()
    for r in csv.DictReader(gzip.open(os.path.join(H, "nn_lich_su.csv.gz"), "rt")):
        if r["date"] > k0 and W(r["date"]) in w: w[W(r["date"])][r["symbol"]] += float(r["net"] or 0); co.add(r["date"])
    n = S("nn_live.json")
    if n["ngay"] not in co and W(n["ngay"]) in w: w[W(n["ngay"])].update(n["nn"]); co.add(n["ngay"])
    thieu = [x for x in D if x > k0 and x not in co]
    for t, x in w.items(): s = x.most_common(); print(f"Khối ngoại tuần {t[1]}: ròng {sum(x.values()):.0f} tỷ | mua", [(a, round(b)) for a, b in s[:4]], "| bán", [(a, round(b)) for a, b in s[-4:][::-1]])
    if thieu: print("  THIẾU ngày:", thieu)
def lai():
    L = [r for r in csv.reader(open(os.path.join(H, "state", "lai_suat.csv"), encoding="utf8")) if r and r[0][:2] == "20"]
    a = [r for r in L if r[0] <= truoc][-1]; print("Lãi liên NH (ngày, qua đêm, 1 tuần, 1 tháng, 3 tháng):", a, "→", L[-1])
def pe(chung=None):
    j = D.index(cuoi); P = {}
    for f in glob.glob(os.path.join(H, "state", "ln_quy", "*.json")):
        m = os.path.basename(f)[:-5]; x = [a for a in json.load(open(f)) if a[2] is not None][-4:]
        if len(x) == 4 and m in RO and SL.get(m) and C.get(m) and C[m][j]: P[m] = (SL[m] * C[m][j], sum(a[2] for a in x))
    top = sorted(P, key=lambda m: -P[m][0])[:5]; F = lambda K: round(sum(P[m][0] for m in K) / sum(P[m][1] for m in K), 1)
    print(f"P/E {cuoi}, {len(P)} mã:", dict(tu_tinh=F(P), tren_web=chung, nam_ma=top, pe_nam_ma=F(top), bo_nam_ma=F([m for m in P if m not in top]), o_giua_co_lai=round(st.median(a / b for a, b in P.values() if b > 0), 1)))
    if chung and abs(F(P) - chung) > .4: print("  CẢNH BÁO: tự tính lệch web trên 0,4 lần, kiểm lại trước khi dùng số tách lớp")
def nganh():
    NG = collections.defaultdict(list); L = {}
    for r in csv.DictReader(open(os.path.join(H, "hose_sectors.csv"), encoding="utf-8-sig")): NG[r["nganh"]].append(r["symbol"])
    for f in glob.glob(os.path.join(H, "state", "ln_quy", "*.json")): L[os.path.basename(f)[:-5]] = {(a[0], a[1]): a[2] for a in json.load(open(f)) if a[2] is not None}
    c = collections.Counter(k for x in L.values() for k in x); q = max(k for k, v in c.items() if v >= .85 * len(L)); p = (q[0] - 1, q[1]); j = D.index(cuoi); a4 = [(q[0] - (q[1] - 1 - i < 0), (q[1] - 1 - i) % 4 + 1) for i in range(4)]; i0 = max(0, j - 20)
    print(f"Ngành: lợi nhuận quý {q[1]}/{q[0]} so cùng kỳ %, số công ty tăng, P/E, mã ở giữa 20 phiên % (chỉ ghi lý do ngành dựa trên số này)")
    for n, K in sorted(NG.items()):
        k = [m for m in K if m in L and q in L[m] and p in L[m] and m not in ("VIC", "VHM", "VRE", "VPL")]; b = sum(L[m][p] for m in k)
        g = [C[m][j] / C[m][i0] * 100 - 100 for m in K if C.get(m) and C[m][j] and C[m][i0]]; e = [m for m in k if SL.get(m) and C.get(m) and C[m][j] and all(x in L[m] for x in a4)]; t = sum(L[m][x] for m in e for x in a4)
        if len(k) >= 4 and g: print(f"  {n}: {'từ lỗ hoặc nền thấp' if b <= 0 else format((sum(L[m][q] for m in k) / b - 1) * 100, '+.0f')} | {sum(L[m][q] > L[m][p] for m in k)}/{len(k)} | {format(sum(SL[m] * C[m][j] for m in e) / t, '.1f') if t > 0 else '-'} | {st.median(g):+.1f}")
print("Cập nhật giá:", cuoi)
for f in (lambda: tuan(k0, truoc), lambda: tuan(truoc, cuoi), ngoai, lai, nganh, lambda: pe(float(sys.argv[1]) if len(sys.argv) > 1 else None)):
    try: f()
    except Exception as x: print("THIẾU", type(x).__name__, x)
