"""td_ctck.py — danh mục cổ phiếu tự doanh của 10 CTCK lớn theo quý -> dash_out/td_ctck.json

Nguồn: 2 tab công khai của Google Sheet "Góc nhìn Quỹ đầu tư (ATL)" (CSV, chỉ đọc), nhập từ thuyết minh BCTC quý:
  TD_CTCK_CT   (gid 22): quy, cong_ty, ma_cp, so_luong, gia_goc_ty, gia_tri_hop_ly_ty, nguon      — mỗi mã niêm yết một dòng
  TD_CTCK_Tong (gid 23): quy, cong_ty, tong_danh_muc_ty, cp_gia_goc_ty, cp_gia_tri_ty, nguon     — mỗi công ty một dòng
  quy = yyyymm của tháng cuối quý (202609 = quý 3/2026).
Tính: hiệu suất quý ước tính (danh mục cổ phiếu cuối quý trước × biến động giá từng mã trong quý, đối chiếu VN-Index),
lãi trên giá vốn, % cổ phiếu, mũi tên ▲▼ theo GIÁ GỐC từng mã (±10% so quý trước), MỚI vào top 10, bán hết, đồng thuận nâng/hạ.
Chưa có quý hiện tại cho công ty nào thì không ghi file (trang tự ẩn). Lỗi mạng thì giữ file cũ, thoát mã 0."""
import csv, io, json, os, sys, urllib.request
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
SHEET = "1FaOIVRiwlZQBiN72VbKNxxkflMiVvcAYoycNkaTV8WU"
GID = {"ct": 22, "tong": 23}
OUT = os.environ.get("ATL_CTCK_OUT", "dash_out/td_ctck.json")
PX = os.environ.get("ATL_PX_FILE", "vn_prices_long.csv.gz")
CSV_DIR = os.environ.get("ATL_CTCK_CSV_DIR")      # thử cục bộ: thư mục có g22.csv, g23.csv
NGUONG = 10.0                                      # % thay đổi giá gốc để gắn ▲▼
R = lambda x, n=1: None if x is None else round(float(x), n)


def num(s):
    s = (s or "").strip().replace("\u00a0", "")
    if not s: return None
    if "," in s and "." in s: s = s.replace(",", "")          # 1,688.0
    elif "," in s: s = s.replace(",", ".")                      # 12,5
    try: return float(s)
    except ValueError: return None


def grid(key):
    g = GID[key]
    if CSV_DIR:
        txt = open(os.path.join(CSV_DIR, "g%d.csv" % g), encoding="utf8").read()
    else:
        url = "https://docs.google.com/spreadsheets/d/%s/export?format=csv&gid=%d" % (SHEET, g)
        txt = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=40).read().decode("utf-8")
    return list(csv.DictReader(io.StringIO(txt)))


def prev_q(q):
    y, m = divmod(q, 100)
    return q - 3 if m > 3 else (y - 1) * 100 + 12


def cuoi_quy(q):
    y, m = divmod(q, 100)
    return "%04d-%02d-%02d" % (y, m, {3: 31, 6: 30, 9: 30, 12: 31}.get(m, 30))


def gia_cuoi_quy():
    """{mã: {ngày: giá}} và VN-Index; None nếu chưa có file giá"""
    try:
        import pandas as pd
        df = pd.read_csv(PX, parse_dates=["date"])
    except Exception:
        return None, None
    px = df[df.symbol != "VNINDEX"].pivot(index="date", columns="symbol", values="c").sort_index()
    vn = df[df.symbol == "VNINDEX"].set_index("date")["c"].sort_index()
    return px, vn


def lat(s, d):
    """giá tại phiên cuối cùng ≤ d"""
    import pandas as pd
    x = s[s.index <= pd.Timestamp(d)].dropna()
    return float(x.iloc[-1]) if len(x) else None


def main():
    try:
        ct, tong = grid("ct"), grid("tong")
    except Exception as e:
        print("td_ctck: không tải được Sheet, giữ file cũ:", repr(e)); return
    H = defaultdict(lambda: defaultdict(dict))            # H[quý][công ty][mã] = (gốc, hợp lý)
    for r in ct:
        try: q = int(r["quy"])
        except Exception: continue
        ma, cty = (r.get("ma_cp") or "").strip().upper(), (r.get("cong_ty") or "").strip().upper()
        gg, gt = num(r.get("gia_goc_ty")), num(r.get("gia_tri_hop_ly_ty"))
        if ma and cty and gt is not None:
            H[q][cty][ma] = (gg, gt)
    T = defaultdict(dict)                                  # T[quý][công ty] = (tổng danh mục, cp gốc, cp hợp lý)
    for r in tong:
        try: q = int(r["quy"])
        except Exception: continue
        cty = (r.get("cong_ty") or "").strip().upper()
        if cty: T[q][cty] = (num(r.get("tong_danh_muc_ty")), num(r.get("cp_gia_goc_ty")), num(r.get("cp_gia_tri_ty")))
    qs = sorted(set(H) | set(T))
    if not qs:
        print("td_ctck: Sheet chưa có dữ liệu, bỏ qua"); return
    q = qs[-1]; qp = prev_q(q)
    px, vn = gia_cuoi_quy()
    vn_q = None
    if vn is not None:
        a, b = lat(vn, cuoi_quy(qp)), lat(vn, cuoi_quy(q))
        if a and b: vn_q = (b / a - 1) * 100
    ctys = sorted(set(H[q]) | set(T[q]))
    out_c = []; nang, ha = defaultdict(int), defaultdict(int)
    for c in ctys:
        cur, pre = H[q].get(c, {}), H[qp].get(c, {})
        tg = T[q].get(c, (None, None, None)); tp = T[qp].get(c, (None, None, None))
        cp_gt = tg[2] if tg[2] is not None else (sum(v[1] for v in cur.values()) if cur else None)
        cp_gg = tg[1] if tg[1] is not None else (sum(v[0] for v in cur.values() if v[0] is not None) if cur else None)
        tong_dm = tg[0]
        o = {"ten": c, "tong_ty": R(tong_dm, 0), "cp_ty": R(cp_gt, 0)}
        if tong_dm and cp_gt is not None: o["pct_cp"] = R(cp_gt / tong_dm * 100)
        if tong_dm and tp[0] and tp[2] is not None: o["d_pct_cp"] = R(cp_gt / tong_dm * 100 - tp[2] / tp[0] * 100)
        if cp_gg and cp_gt is not None: o["lai_gv"] = R((cp_gt / cp_gg - 1) * 100)
        # hiệu suất quý ước tính từ danh mục cuối quý trước
        if pre and px is not None:
            s = w = 0.0
            for m, (gg, gt) in pre.items():
                if m not in px.columns: continue
                a, b = lat(px[m], cuoi_quy(qp)), lat(px[m], cuoi_quy(q))
                if a and b: s += gt * (b / a - 1); w += gt
            if w >= 0.6 * sum(v[1] for v in pre.values()):         # đủ ≥60% giá trị danh mục trước có giá
                o["hs_quy"] = R(s / w * 100)
        top = sorted(cur.items(), key=lambda kv: -kv[1][1])[:10]
        top_pre = {m for m, _ in sorted(pre.items(), key=lambda kv: -kv[1][1])[:10]}
        t10 = []
        for m, (gg, gt) in top:
            x = {"ma": m, "gt": R(gt, 0)}
            if gg: x["lai"] = R((gt / gg - 1) * 100)
            if pre:
                if m not in top_pre: x["mk"] = "new"
                p = pre.get(m)
                if p and p[0] and gg:
                    d = (gg / p[0] - 1) * 100
                    if d >= NGUONG: x["mk"] = "up"
                    elif d <= -NGUONG: x["mk"] = "down"
            t10.append(x)
        o["top10"] = t10
        if pre:
            o["ban_het"] = [m for m, _ in sorted(pre.items(), key=lambda kv: -kv[1][1])[:10] if m not in cur]
            for m, (gg, gt) in cur.items():                      # đồng thuận trên mọi mã đang giữ, không chỉ top 10
                p = pre.get(m)
                if p and p[0] and gg:
                    d = (gg / p[0] - 1) * 100
                    if d >= NGUONG: nang[m] += 1
                    elif d <= -NGUONG: ha[m] += 1
            for m in o["ban_het"]: ha[m] += 1
        out_c.append(o)
    out = {"quy": q, "quy_truoc": qp, "vn_quy": R(vn_q, 2), "ctck": out_c,
           "han_che": "Hiệu suất chỉ ước tính từ danh mục cuối quý trước, chưa tính mua bán trong quý, trái phiếu và phòng hộ; lãi trên giá vốn phụ thuộc thời điểm mua."}
    if nang or ha:
        out["dong_thuan"] = {}
        if nang: m = max(nang, key=nang.get); out["dong_thuan"]["nang"] = {"ma": m, "so": nang[m]}
        if ha: m = max(ha, key=ha.get); out["dong_thuan"]["ha"] = {"ma": m, "so": ha[m]}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    print("td_ctck: quý %d, %d công ty, so quý trước %d" % (q, len(out_c), qp))


if __name__ == "__main__":
    try: main()
    except Exception as e:
        print("td_ctck: lỗi", repr(e)); sys.exit(0)
