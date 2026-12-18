"""td_tong_hop.py — số liệu cho tab "Khối ngoại & Tự doanh" -> dash_out/ngoai_td.json (run_all.sh chép sang site/data/)

Đầu vào : nn_lich_su.csv.gz (ngoại), td_lich_su.csv.gz (tự doanh), vn_prices_long.csv.gz (giá, GTGD, VN-Index),
          atl.json (nhiệt kế, bộ lọc, Dòng chủ đạo; có thì dùng), state/cw_ma.json (danh sách mã có chứng quyền; có thì dùng).
Đơn vị  : tỷ đồng. Cửa sổ 3 phiên và 20 phiên kết thúc ở phiên d* = phiên mới nhất mà CẢ HAI khối đều có dữ liệu
          (tự doanh trễ vài phiên), để hai bên luôn so cùng kỳ. Nhận xét tự động chạy ở trang (hàm nhanXet), không chạy ở đây.
Phần nào thiếu dữ liệu thì bỏ khoá đó khỏi JSON (trang tự ẩn). Lỗi không làm dừng pipeline."""
import csv, gzip, json, os, sys, datetime
import numpy as np
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
os.chdir(HERE)
NN = os.environ.get("ATL_NN_FILE", "nn_lich_su.csv.gz")
TD = os.environ.get("ATL_TD_FILE", "td_lich_su.csv.gz")
PX = os.environ.get("ATL_PX_FILE", "vn_prices_long.csv.gz")
OUT = os.environ.get("ATL_NGOAI_TD_OUT", "dash_out/ngoai_td.json")
LIQ = 10.0          # GTGD TB20 tối thiểu (tỷ) để vào bảng Theo mã
W = 3               # cửa sổ ngắn
R = lambda x, n=1: None if x is None or x != x else round(float(x), n)


def doc(f):
    """{mã: Series ròng theo ngày}"""
    d = {}
    if not os.path.exists(f):
        return d
    with gzip.open(f, "rt", encoding="utf8") as h:
        for r in csv.DictReader(h):
            d.setdefault(r["symbol"], {})[r["date"]] = float(r["net"])
    return {k: pd.Series(v) for k, v in d.items()}


def chuoi(x):
    """số phiên liên tiếp cùng dấu tính từ cuối; dương = mua, âm = bán"""
    n, sg = 0, 0
    for v in x[::-1]:
        s = 1 if v > 0 else (-1 if v < 0 else 0)
        if s == 0: break
        if sg == 0: sg = s
        if s != sg: break
        n += 1
    return sg * n


def nn_truoc(x):
    """số phiên bán ròng liên tiếp ngay TRƯỚC chuỗi mua hiện tại (0 nếu hiện không ở chuỗi mua)"""
    x = list(x); k = len(x)
    while k > 0 and x[k - 1] > 0: k -= 1
    if k == len(x): return 0
    n = 0
    while k > 0 and x[k - 1] < 0: n += 1; k -= 1
    return n


def phan_vi(x, k=W, win=250):
    """phân vị (0-100) của tổng k phiên gần nhất so với các tổng k phiên trong ~1 năm"""
    s = pd.Series(x).rolling(k).sum().dropna().tail(win)
    if len(s) < 60: return None
    return round(float((s <= s.iloc[-1]).mean() * 100))


def etf_tuan(d):
    """True nếu d nằm trong tuần có thứ Sáu thứ 3 của tháng 3/6/9/12 (cơ cấu ETF)"""
    for m in (3, 6, 9, 12):
        f = datetime.date(d.year, m, 1)
        f += datetime.timedelta(days=(4 - f.weekday()) % 7 + 14)
        if f.isocalendar()[:2] == d.isocalendar()[:2]:
            return True
    return False


def main():
    nn, td = doc(NN), doc(TD)
    if not td:
        print("td_tong_hop: chưa có td_lich_su.csv.gz, bỏ qua"); return
    import vn_prices as vp, groups
    P = vp.load(PX, start="2025-01-01"); C, V, VNI = P["C"], P["VAL"], P["VNI"]
    idx = [t.strftime("%Y-%m-%d") for t in C.index]
    last_nn = max(max(s.index) for s in nn.values() if len(s)) if nn else None
    last_td = max(max(s.index) for s in td.values() if len(s))
    cands = [x for x in (last_nn, last_td, idx[-1]) if x]
    dstar = min(cands)
    if dstar not in idx:
        dstar = max(t for t in idx if t <= dstar)
    i = idx.index(dstar); sl = slice(max(0, i - 259), i + 1)
    ds = idx[sl]; n = len(ds)

    def ser(d, s):
        x = d.get(s)
        return np.zeros(n) if x is None else x.reindex(ds).fillna(0).values
    m_nn = sum((ser(nn, s) for s in nn), np.zeros(n)) if nn else None
    m_td = sum((ser(td, s) for s in td), np.zeros(n))

    out = {"ngay": dstar, "ngay_ngoai": last_nn, "ngay_td": last_td, "ngay_gia": idx[-1], "cua_so": W,
           "don_vi": "tỷ đồng", "etf_tuan": etf_tuan(datetime.date.fromisoformat(dstar))}

    # toàn thị trường
    def kh(x):
        return None if x is None else {"p3": R(x[-W:].sum()), "p20": R(x[-20:].sum()), "chuoi": chuoi(x),
                                      "phan_vi": phan_vi(x)}
    out["ngoai"], out["td"] = kh(m_nn), kh(m_td)
    out["cum60"] = {"ngay": ds[-60:], "vni": [R(v, 2) for v in VNI.reindex(C.index).values[sl][-60:]],
                    "td": [R(v) for v in np.cumsum(m_td[-60:])]}
    if m_nn is not None:
        out["cum60"]["ngoai"] = [R(v) for v in np.cumsum(m_nn[-60:])]
    out["vni_3p"] = R((VNI.iloc[i] / VNI.iloc[i - W] - 1) * 100, 2) if i >= W else None

    # theo mã (chỉ mã đủ thanh khoản)
    try: sec = groups.get_groups(C.columns)
    except Exception: sec = {}
    A = {}
    try: A = json.load(open("atl.json", encoding="utf8"))
    except Exception: pass
    hang = {d["nganh"]: d.get("hang") for d in A.get("dong_chu_dao", [])}
    ld = set()
    for d in A.get("dong_chu_dao", []):
        for m in str(d.get("long_dau") or "").split(","):
            if m.strip(): ld.add(m.strip())
    bl = {}
    for r in A.get("bo_loc", []):
        t = str(r.get("tin_hieu", ""))
        if "BB" in t: bl[r["ma"]] = "MUA" if t.startswith("MUA") else "THEO DÕI"
    cw = None
    try: cw = set(json.load(open("state/cw_ma.json", encoding="utf8")))
    except Exception: pass
    gtb = V.rolling(20).mean().iloc[i]
    ma, tot = [], 0.0
    for s in C.columns:
        if s not in td and s not in nn: continue
        if not (gtb.get(s, 0) >= LIQ): continue
        a, b = ser(nn, s), ser(td, s)
        gt3 = float(V[s].iloc[i - W + 1:i + 1].sum())
        ng_ = sec.get(s) if hasattr(sec, "get") else None
        r = {"ma": s, "nganh": ng_ if isinstance(ng_, str) else None,
             "td3": R(b[-W:].sum()), "td20": R(b[-20:].sum()), "td_chuoi": chuoi(b),
             "gt3": R(gt3), "ngoai3": R(a[-W:].sum()) if nn else None, "ngoai20": R(a[-20:].sum()) if nn else None}
        if nn and r["ngoai3"] is not None and a[-1] > 0: r["nn_truoc"] = nn_truoc(a)
        if s in ld: r["long_dau"] = 1
        if s in bl: r["bo_loc"] = bl[s]
        if cw is not None and s in cw: r["cw"] = 1
        ma.append(r)
    out["ma"] = sorted(ma, key=lambda r: -abs((r["ngoai3"] or 0) + r["td3"]))

    # theo ngành (cộng các mã đủ thanh khoản)
    ng = {}
    for r in ma:
        k = r["nganh"]
        if not isinstance(k, str): continue
        g = ng.setdefault(k, {"nganh": k, "ngoai3": 0.0, "td3": 0.0, "gt3": 0.0, "so_ma": 0})
        g["ngoai3"] += r["ngoai3"] or 0; g["td3"] += r["td3"]; g["gt3"] += r["gt3"]; g["so_ma"] += 1
    out["nganh"] = []
    for k, g in sorted(ng.items(), key=lambda kv: -(kv[1]["ngoai3"] + kv[1]["td3"])):
        g = {**g, "ngoai3": R(g["ngoai3"]), "td3": R(g["td3"]), "gt3": R(g["gt3"])}
        g["pct_gt"] = R((g["ngoai3"] + g["td3"]) / g["gt3"] * 100) if g["gt3"] else None
        if hang.get(k) is not None: g["hang_dcd"] = hang[k]
        out["nganh"].append(g)

    nk = A.get("nhiet_ke")
    if nk: out["nhiet_ke"] = {"tb7": nk.get("tb7"), "vung": nk.get("vung")}

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    print("td_tong_hop: d*=%s (ngoại %s, tự doanh %s, giá %s), %d mã, %d ngành, %d KB" %
          (dstar, last_nn, last_td, idx[-1], len(ma), len(out["nganh"]), os.path.getsize(OUT) // 1024))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("td_tong_hop: lỗi", repr(e)); sys.exit(0)
