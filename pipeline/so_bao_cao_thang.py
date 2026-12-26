"""so_bao_cao_thang.py — gom số cho 3 phần: nguyên nhân–hệ quả, dòng tiền, lợi nhuận–định giá của báo cáo tháng.
Dùng: python3 pipeline/so_bao_cao_thang.py <thư mục site/data của lượt chạy mới nhất>
In số liệu ra màn hình, không ghi tệp. P/E tách lớp tính theo ngày của ep_thi_truong.json, đối chiếu P/E trên web trước khi dùng."""
import csv, glob, gzip, json, os, statistics as st, sys, collections
H = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, "..", "site", "data")
j = lambda f: json.load(open(os.path.join(D, f), encoding="utf8"))
def in_(t, x): print(f"{t}: {x}")
def no_ngan_hang():
    for x in j("ho_so_nganh.json")["data"]["nhom"]["Ngân hàng"]["quy"][-8:]: in_("NH " + x["k"], dict(cham_tra=x.get("g2p"), no_xau=x.get("nplp"), du_phong=x.get("cov")))
    n = j("bao_cao_nganh.json")["ngan_hang"]["nhom"]; in_("Chi phí vốn", list(zip(n["k"][-6:], n["cof"][-6:])))
def tien():
    d = j("dinh_gia_thi_truong.json"); b = d["don_bay"]; in_("Nợ vay, tiền chờ, tỷ lệ", list(zip(b["quy"], b["cv"], b["tien"], b["v"]))[-8:]); in_("Ký quỹ toàn TT", d["cho_vay"]["phien"])
    y, m = collections.Counter(), collections.Counter()
    for r in csv.DictReader(gzip.open(os.path.join(H, "nn_lich_su.csv.gz"), "rt")):
        y[r["date"][:4]] += float(r["net"] or 0); m[(r["date"][:4], r["symbol"])] += float(r["net"] or 0)
    n = max(y); in_("Khối ngoại theo năm", {k: round(v) for k, v in sorted(y.items())}); in_("Bán nhiều nhất " + n, [(k[1], round(v)) for k, v in sorted(m.items(), key=lambda a: a[1]) if k[0] == n][:6])
def loi_nhuan():
    L = {os.path.basename(f)[:-5]: {(a[0], a[1]): a[2] for a in json.load(open(f)) if a[2] is not None} for f in glob.glob(os.path.join(H, "state", "ln_quy", "*.json"))}
    c = collections.Counter(k for x in L.values() for k in x); q = max(k for k, v in c.items() if v >= .85 * len(L)); p = (q[0] - 1, q[1]); K = [m for m in L if q in L[m] and p in L[m]]
    g = lambda S: round((sum(L[m][q] for m in S) / sum(L[m][p] for m in S) - 1) * 100, 1); d = {m: L[m][q] - L[m][p] for m in K}; T = sum(d.values())
    in_(f"LN Q{q[1]}/{q[0]}", dict(chung=g(K), bo_vic_vhm=g([m for m in K if m not in ("VIC", "VHM")]), giua=round(st.median(d[m] / abs(L[m][p]) for m in K if L[m][p] > 0) * 100, 1), gop=[(m, round(d[m] / T * 100)) for m in sorted(d, key=d.get, reverse=True)[:5]]))
def pe_lop():
    e = j("ep_thi_truong.json"); G = json.load(open(os.path.join(H, "state", "gia_dong.json"))); ng = e["ep_xvin"]["ngay_ht"]; i = G["d"].index(ng); C = {x["ma"]: x for x in j("co_ban.json")}
    R = sorted(((x["cp_trieu"] * G["c"][m][i], m) for m, x in C.items() if x.get("cp_trieu") and G["c"].get(m) and G["c"][m][i] and m in e["ma_ep"]), reverse=True)[:5]
    t = sum(n["vh_ty"] for n in e["nganh"]); E = sum(n["vh_ty"] * n["ep"] / 100 for n in e["nganh"]); c5 = sum(a for a, _ in R); e5 = sum(a * e["ma_ep"][m][0] / 100 for a, m in R)
    in_("P/E " + ng, dict(chung=round(t / E, 2), nam_ma=[m for _, m in R], pe_nam_ma=round(c5 / e5, 1), bo_nam_ma=round((t - c5) / (E - e5), 2), o_giua=round(st.median(100 / x[0] for x in e["ma_ep"].values() if x[0] and x[0] > 0), 1)))
for f in (no_ngan_hang, tien, loi_nhuan, pe_lop):
    try: f()
    except Exception as x: print("THIẾU", f.__name__, type(x).__name__, x)
