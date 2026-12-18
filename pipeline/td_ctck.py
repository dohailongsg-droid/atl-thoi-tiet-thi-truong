"""td_ctck.py — danh mục cổ phiếu tự doanh của 10 CTCK lớn theo quý -> dash_out/td_ctck.json

Nguồn: 2 tab công khai của Google Sheet "Góc nhìn Quỹ đầu tư (ATL)" (CSV, chỉ đọc), nhập từ thuyết minh BCTC quý:
  TD_CTCK_CT   (gid 22): quy, cong_ty, ma_cp, so_luong, gia_goc_ty, gia_tri_hop_ly_ty, nguon      — mỗi mã niêm yết một dòng
  TD_CTCK_Tong (gid 23): quy, cong_ty, tong_danh_muc_ty, cp_gia_goc_ty, cp_gia_tri_ty, nguon     — mỗi công ty một dòng
  quy = yyyymm của tháng cuối quý (202609 = quý 3/2026).
Tính: hiệu suất quý ước tính (danh mục cổ phiếu cuối quý trước × biến động giá từng mã trong quý, đối chiếu VN-Index),
lãi trên giá vốn, % cổ phiếu, mũi tên ▲▼ theo GIÁ GỐC từng mã (±10% so quý trước), MỚI vào top 10, bán hết, đồng thuận nâng/hạ.
Chỉ cần tab Tong: mua ròng ước tính (Δ giá vốn cổ phiếu), lãi chưa thực hiện quý này/quý trước, độ nhạy ±1% và nhận xét quý (nhan_xet).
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


TEN = {"VPBANKS": "VPBankS", "VPX": "VPBankS", "TCX": "TCBS", "VCK": "VPS"}
fq = lambda q: "Q%d/%d" % ((q % 100 + 2) // 3, q // 100)
f0 = lambda v: "{:,.0f}".format(abs(v)).replace(",", ".")
f1 = lambda v: ("−" if v < 0 else "") + ("%.1f" % abs(v)).replace(".", ",")


def co_cau(tong, cp, x):
    """Cơ cấu tài sản đầu tư + tiền: cổ phiếu niêm yết, trái phiếu, tiền gửi & CCTG, tiền mặt, khác (tỷ)."""
    if not x or tong is None or cp is None or any(x.get(k) is None for k in ("tien_mat", "trai_phieu", "tien_gui", "htm")): return None
    khac = tong + x["htm"] - cp - x["trai_phieu"] - x["tien_gui"]
    d = {"cp": cp, "tp": x["trai_phieu"], "tg": x["tien_gui"], "tien": x["tien_mat"], "khac": max(khac, 0.0)}
    return {k: R(v, 0) for k, v in d.items()}


def nhan_xet_quy(cs, q, vn_q):
    """Nhận xét danh mục quý: chỉ mô tả. Trả {tieu_de, dong:[[nhãn, câu]]} hoặc None."""
    co = [c for c in cs if c.get("cp_ty") is not None]
    if len(co) < 3: return None
    L = []
    mr = [c for c in co if c.get("mua_rong") is not None]
    tieu = None
    if len(mr) >= 3:
        tong = sum(c["mua_rong"] for c in mr)
        mua = sorted([c for c in mr if c["mua_rong"] > 0], key=lambda c: -c["mua_rong"])
        ban = sorted([c for c in mr if c["mua_rong"] < 0], key=lambda c: c["mua_rong"])
        top2 = mua[:2]; con = tong - sum(c["mua_rong"] for c in top2)
        ten2 = " và ".join(c["ten"] for c in top2)
        if tong > 0 and top2 and con < 0:
            tieu = "Tự doanh CTCK mua ròng cổ phiếu %s nhờ %s; %d công ty còn lại cộng lại bán ròng." % (fq(q), ten2, len(mr) - len(top2))
        elif tong > 0:
            tieu = "Tự doanh CTCK mua ròng cổ phiếu trên diện rộng ở %s." % fq(q)
        else:
            tieu = "Tự doanh CTCK bán ròng cổ phiếu ở %s: giảm khẩu vị rủi ro." % fq(q)
        s = "%d công ty %s ròng khoảng %s tỷ cổ phiếu niêm yết (theo giá vốn)" % (len(mr), "mua" if tong >= 0 else "bán", f0(tong))
        if tong > 0 and top2 and con < 0: s += "; bỏ %s ra thì phần còn lại cộng lại bán ròng %s tỷ" % (ten2, f0(con))
        L.append(["Mua bán ròng", s + "."])
        p = []
        if mua: p.append("mua nhiều nhất " + ", ".join("%s (+%s)" % (c["ten"], f0(c["mua_rong"])) for c in mua[:2]))
        if ban: p.append("bán nhiều nhất " + ", ".join("%s (−%s)" % (c["ten"], f0(c["mua_rong"])) for c in ban[:2]))
        if p: L.append(["Ai mua, ai bán", "; ".join(p) + " tỷ."])
    tg = [c for c in co if c.get("tong_ty")]
    gg_q = sum(c["cp_gv"] for c in co if c.get("cp_gv"))
    gt_q = sum(c["cp_ty"] for c in co if c.get("cp_gv"))
    if tg:
        a = sum(c["cp_ty"] for c in tg) / sum(c["tong_ty"] for c in tg) * 100
        d = [c for c in tg if c.get("d_pct_cp") is not None]
        s = "Cổ phiếu chiếm %s%% tổng danh mục tự doanh của nhóm" % f1(a)
        pv = [c for c in tg if c.get("tong_truoc") and c.get("cp_ty_truoc") is not None]
        if len(pv) >= 3: s = "Cổ phiếu chiếm %s%% tổng danh mục tự doanh của nhóm (quý trước %s%%)" % (f1(a), f1(sum(c["cp_ty_truoc"] for c in pv) / sum(c["tong_truoc"] for c in pv) * 100))
        if len(d) >= 3:
            nang = sum(1 for c in d if c["d_pct_cp"] > 0.5); ha = sum(1 for c in d if c["d_pct_cp"] < -0.5)
            s += "; %d công ty nâng, %d công ty hạ tỷ trọng so với quý trước" % (nang, ha)
        tap = sorted([c for c in tg if c.get("pct_cp") is not None], key=lambda c: -c["pct_cp"])
        dam = [c for c in tap if c["pct_cp"] >= 20]
        if dam: s += ". Ôm cổ phiếu đậm nhất: " + ", ".join("%s %s%%" % (c["ten"], f1(c["pct_cp"])) for c in dam[:3])
        L.append(["Khẩu vị", s + "."])
    lv = [c for c in co if c.get("lai_gv") is not None]
    if lv and gg_q:
        s = "Lãi chưa thực hiện của cả nhóm %s%% giá vốn" % f1((gt_q / gg_q - 1) * 100)
        pv = [c for c in co if c.get("cp_gv_truoc") and c.get("cp_ty_truoc") is not None]
        if len(pv) >= 3:
            s = "Lãi chưa thực hiện của cả nhóm từ %s%% xuống %s%% giá vốn" % (f1((sum(c["cp_ty_truoc"] for c in pv) / sum(c["cp_gv_truoc"] for c in pv) - 1) * 100), f1((gt_q / gg_q - 1) * 100))
            if (gt_q / gg_q) > sum(c["cp_ty_truoc"] for c in pv) / sum(c["cp_gv_truoc"] for c in pv): s = s.replace(" xuống ", " lên ")
        tr = [c for c in lv if c.get("lai_gv_truoc") is not None and c.get("d_lai_ty") is not None]
        if len(tr) >= 3:
            dl = sum(c["d_lai_ty"] for c in tr)
            s += ", %s %s tỷ (gồm cả phần đã chốt lời)" % ("tăng" if dl >= 0 else "giảm", f0(dl))
            if vn_q is not None: s += " (VN-Index %s%s%% trong quý)" % ("+" if vn_q >= 0 else "−", f1(abs(vn_q)))
        lo = sorted([c for c in lv if c["lai_gv"] < -0.5 and c["cp_ty"] >= 50], key=lambda c: c["lai_gv"])
        if lo: s += ". Đang lỗ trên danh mục: " + ", ".join("%s (%s%%)" % (c["ten"], f1(c["lai_gv"])) for c in lo[:3])
        L.append(["Đệm lãi", s + "."])
    nh = sorted([c for c in co if c.get("nhay_ty")], key=lambda c: -c["nhay_ty"])
    if nh and nh[0]["nhay_ty"] >= 20:
        L.append(["Độ nhạy", "Thị trường ±1%% thì danh mục %s. Lợi nhuận tự doanh của các công ty này biến động mạnh nhất theo thị trường; công ty gần như không giữ cổ phiếu thì ít bị ảnh hưởng." %
                  ", ".join("%s ±%s tỷ" % (c["ten"], f0(c["nhay_ty"])) for c in nh[:3])])
    cc = [c for c in co if c.get("co_cau")]
    if len(cc) >= 3:
        tot = {k: sum(c["co_cau"][k] for c in cc) for k in ("cp", "tp", "tg", "tien", "khac")}; ss = sum(tot.values())
        if ss:
            p = lambda k: f1(tot[k] / ss * 100)
            t = "Cổ phiếu %s%%, trái phiếu %s%%, tiền gửi & CCTG %s%%, tiền mặt %s%% trên %s tỷ đầu tư và tiền của %d công ty" % (p("cp"), p("tp"), p("tg"), p("tien"), f0(ss), len(cc))
            cv = sum(c.get("cho_vay_ty") or 0 for c in cc)
            if cv: t += "; dư nợ cho vay (margin, ứng trước) thêm %s tỷ" % f0(cv)
            L.append(["Cơ cấu", t + "."])
    L.append(["Cách dùng", "Mô tả hành vi tự doanh, chưa kiểm định là tín hiệu thị trường. Hữu ích nhất khi xét cổ phiếu chính các CTCK."])
    return {"tieu_de": tieu or "Danh mục tự doanh các CTCK lớn %s." % fq(q), "quy": q, "dong": L}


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
    X = defaultdict(dict)                                  # X[quý][công ty] = cơ cấu thêm (tiền, trái phiếu, tiền gửi, HTM, cho vay)
    for r in tong:
        try: q = int(r["quy"])
        except Exception: continue
        cty = (r.get("cong_ty") or "").strip().upper()
        if cty: T[q][cty] = (num(r.get("tong_danh_muc_ty")), num(r.get("cp_gia_goc_ty")), num(r.get("cp_gia_tri_ty")))
        if cty: X[q][cty] = {k: num(r.get(k + "_ty")) for k in ("tien_mat", "trai_phieu", "tien_gui", "htm", "cho_vay")}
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
        o = {"ten": TEN.get(c, c), "tong_ty": R(tong_dm, 0), "cp_ty": R(cp_gt, 0)}
        if tong_dm and cp_gt is not None: o["pct_cp"] = R(cp_gt / tong_dm * 100)
        if tong_dm and tp[0] and tp[2] is not None: o["d_pct_cp"] = R(cp_gt / tong_dm * 100 - tp[2] / tp[0] * 100)
        if cp_gg and cp_gt is not None: o["lai_gv"] = R((cp_gt / cp_gg - 1) * 100)
        if cp_gg: o["cp_gv"] = R(cp_gg, 0)
        if cp_gt is not None: o["nhay_ty"] = R(cp_gt / 100, 0)              # danh mục đổi bao nhiêu tỷ khi giá cổ phiếu ±1%
        if cp_gg is not None and tp[1] is not None:
            o["mua_rong"] = R(cp_gg - tp[1], 0)                              # ước tính: thay đổi giá vốn cổ phiếu niêm yết
            if cp_gt is not None and tp[2] is not None:
                o["d_lai_ty"] = R((cp_gt - cp_gg) - (tp[2] - tp[1]), 0)    # thay đổi lãi chưa thực hiện (gồm cả phần đã chốt)
        if tp[1] and tp[2] is not None: o["cp_gv_truoc"], o["cp_ty_truoc"] = R(tp[1], 0), R(tp[2], 0)
        if tp[0] and tp[2] is not None: o["tong_truoc"] = R(tp[0], 0)
        cc = co_cau(tong_dm, cp_gt, X[q].get(c))
        if cc: o["co_cau"] = cc
        if X[q].get(c, {}).get("cho_vay") is not None: o["cho_vay_ty"] = R(X[q][c]["cho_vay"], 0)
        if tp[1] and tp[2] is not None: o["lai_gv_truoc"] = R((tp[2] / tp[1] - 1) * 100)
        # BCTC quý thường chỉ nêu tên vài mã lớn: đo phần đã nêu tên, chỉ so "mới/bán hết" và tính hiệu suất khi nêu đủ ≥90%
        sc, sp = sum(v[1] for v in cur.values()), sum(v[1] for v in pre.values())
        cov_c = sc / cp_gt if cur and cp_gt else 0.0
        cov_p = sp / tp[2] if pre and tp[2] else 0.0
        du_p, du = cov_p >= 0.9, cov_p >= 0.9 and cov_c >= 0.9
        if cur and cp_gt:
            o["cong_bo_pct"] = R(min(cov_c, 1) * 100, 0)
            k_gt = cp_gt - sc
            k_gg = (cp_gg or 0) - sum(v[0] or 0 for v in cur.values())
            if k_gt > 0.5: o["khac_ty"] = R(k_gt, 0); o["khac_lai"] = R((k_gt / k_gg - 1) * 100) if k_gg > 0.5 else None
        # hiệu suất quý ước tính từ danh mục cuối quý trước
        if pre and du_p and px is not None:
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
                if du and m not in top_pre: x["mk"] = "new"
                p = pre.get(m)
                if p and p[0] and gg:
                    d = (gg / p[0] - 1) * 100
                    if d >= NGUONG: x["mk"] = "up"
                    elif d <= -NGUONG: x["mk"] = "down"
            t10.append(x)
        o["top10"] = t10
        if pre:
            o["ban_het"] = [m for m, _ in sorted(pre.items(), key=lambda kv: -kv[1][1])[:10] if m not in cur] if du else []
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
    nx = nhan_xet_quy(out_c, q, vn_q)
    if nx: out["nhan_xet"] = nx
    if not any("hs_quy" in c for c in out_c):
        out["han_che"] = ("Mua ròng ước tính bằng thay đổi giá vốn cổ phiếu niêm yết (không gồm cổ phiếu phòng hộ chứng quyền, trái phiếu, chứng chỉ tiền gửi). "
                          "Lãi chưa thực hiện giảm có thể do đã chốt lời, không hẳn do giá giảm. Số liệu báo cáo quý, chậm 30–45 ngày.")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    print("td_ctck: quý %d, %d công ty, so quý trước %d" % (q, len(out_c), qp))


if __name__ == "__main__":
    try: main()
    except Exception as e:
        print("td_ctck: lỗi", repr(e)); sys.exit(0)
