"""Tab "Quỹ mở": tải các tab công khai của Google Sheet "Góc nhìn Quỹ đầu tư (ATL)" (CSV, chỉ đọc),
tính phần dài hạn từ dữ liệu gốc và ghi site/data/quy_mo.json. Trang chỉ đọc file này.

Chạy: python3 quy_mo.py            (lỗi mạng/dữ liệu thì thoát mã 1 và KHÔNG ghi đè file cũ)
Thử cục bộ: QM_CSV_DIR=<thư mục có g14.csv, g15.csv...> QM_OUT=<file ra> python3 quy_mo.py
"""
import csv, io, json, os, sys, urllib.request, datetime, math
from collections import defaultdict

SHEET = "1FaOIVRiwlZQBiN72VbKNxxkflMiVvcAYoycNkaTV8WU"
GID = {"tong": 14, "quy": 15, "ma": 16, "lichsu": 17, "quy_ma": 18, "quy_ky": 19, "roi": 20,
       "quy_ky_goc": 5, "nganh_ky": 6, "ma_ky": 7, "ds": 8, "cfg": 9}
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("QM_OUT") or os.path.join(HERE, "..", "site", "data", "quy_mo.json")
CSV_DIR = os.environ.get("QM_CSV_DIR")


# ---------------------------------------------------------------- tải và parse
def fetch(gid):
    if CSV_DIR:
        with open(os.path.join(CSV_DIR, f"g{gid}.csv"), encoding="utf-8-sig") as f:
            return f.read()
    url = f"https://docs.google.com/spreadsheets/d/{SHEET}/export?format=csv&gid={gid}"
    last = None
    for _ in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (atl-quy-mo)"})
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read().decode("utf-8-sig")
        except Exception as e:  # noqa
            last = e
    raise RuntimeError(f"không tải được gid={gid}: {last}")


def grid(gid):
    return [r for r in csv.reader(io.StringIO(fetch(gid)))]


def num(s):
    """'1,688.0' -> 1688.0; '85.65' -> 85.65; '' -> None; chuỗi khác -> None."""
    if s is None:
        return None
    t = str(s).strip().replace("%", "").replace(" ", "").replace(" ", "")
    if t == "" or t.upper().startswith("#"):
        return None
    if "," in t and "." in t:
        t = t.replace(".", "").replace(",", ".") if t.rfind(",") > t.rfind(".") else t.replace(",", "")
    elif "," in t:
        parts = t.split(",")
        t = t.replace(",", "") if len(parts[-1]) == 3 and len(parts) > 1 else t.replace(",", ".")
    try:
        v = float(t)
    except ValueError:
        return None
    return None if (math.isnan(v) or math.isinf(v)) else v


def numstr(s):
    """Giá trị ô Web_tong: số thì ra số, còn lại giữ chuỗi."""
    v = num(s)
    if v is not None and str(s).strip().lstrip("-+").replace(",", "").replace(".", "").isdigit():
        return int(v) if float(v).is_integer() and "." not in str(s) else v
    return str(s).strip() if s is not None and str(s).strip() != "" else None


def rows_by_header(g):
    if not g:
        return []
    h = [c.strip() for c in g[0]]
    out = []
    for r in g[1:]:
        if not any(c.strip() for c in r):
            continue
        r = list(r) + [""] * (len(h) - len(r))
        out.append(dict(zip(h, r)))
    return out


def rnd(v, d=2):
    return None if v is None else round(v, d)


def prev(p):
    return p - 89 if p % 100 == 1 else p - 1


def back(p, n):
    for _ in range(n):
        p = prev(p)
    return p


def nhan(p):
    return f"T{p % 100}/{p // 100}"


def vn(v, d=1, sign=False):
    s = f"{abs(v):,.{d}f}".replace(",", "_").replace(".", ",").replace("_", ".")
    if v < 0:
        return "−" + s if sign else "-" + s
    return ("+" + s) if sign and v > 0 else s


# ---------------------------------------------------------------- đọc dữ liệu
def load():
    D = {}
    # Web_tong
    tong, ct = {}, {}
    for r in rows_by_header(grid(GID["tong"])):
        k = r.get("khoa", "").strip()
        if not k:
            continue
        tong[k] = numstr(r.get("gia_tri"))
        c = (r.get("chi_tiet") or "").strip()
        if c:
            ct[k] = c
    D["tong"], D["tong_ct"] = tong, ct
    D["quy"] = rows_by_header(grid(GID["quy"]))
    D["ma"] = rows_by_header(grid(GID["ma"]))
    D["quy_ma"] = rows_by_header(grid(GID["quy_ma"]))
    D["lichsu"] = rows_by_header(grid(GID["lichsu"]))
    D["quy_ky"] = rows_by_header(grid(GID["quy_ky"]))
    D["roi"] = rows_by_header(grid(GID["roi"]))
    # cấu hình: B5 ngưỡng nâng/hạ, B14 số quỹ tối thiểu
    cfg = grid(GID["cfg"])
    def cell(r, c, default):
        try:
            v = num(cfg[r - 1][c - 1])
            return default if v is None else v
        except Exception:
            return default
    D["cfg"] = {"nguong_cp": cell(5, 2, 2.0), "min_quy": int(cell(14, 2, 10)), "nav_lon": cell(7, 2, 300.0), "nav_vua": cell(15, 2, 100.0)}
    # dữ liệu gốc (theo vị trí cột)
    def raw(gid):
        g = grid(gid)
        return [r for r in g if r and num(r[0]) is not None and 190000 < num(r[0]) < 300000]
    D["qk"], D["nk"], D["mk"] = raw(GID["quy_ky_goc"]), raw(GID["nganh_ky"]), raw(GID["ma_ky"])
    D["ds"] = grid(GID["ds"])
    return D


# ---------------------------------------------------------------- tính toán
def build(D):
    tong = D["tong"]
    ky = int(tong.get("ky") or 0)
    if not ky:
        raise RuntimeError("Web_tong không có kỳ")
    minq, ngp = D["cfg"]["min_quy"], D["cfg"]["nguong_cp"]

    counted = {r[0].strip() for r in D["ds"][1:] if len(r) > 2 and r[0].strip() and r[2].strip() == "Có"}
    use_flag = bool(counted)

    # --- Quỹ_Kỳ theo kỳ
    P = defaultdict(dict)  # P[ky][quy] = dict(nav, cp, tien)
    for r in D["qk"]:
        p, q = int(num(r[0])), r[1].strip()
        if use_flag and q not in counted:
            continue
        nav, cp = num(r[3]) if len(r) > 3 else None, num(r[4]) if len(r) > 4 else None
        if nav is None or cp is None:
            continue
        P[p][q] = {"nav": nav, "cp": cp, "tien": num(r[6]) if len(r) > 6 else None}
    valid = sorted(p for p, d in P.items() if len(d) >= minq)
    vset = set(valid)

    # --- Mã_Kỳ: M[ky][quy] = {ma: (so_cp, gia, gia_tri, nganh, pct)}
    M = defaultdict(lambda: defaultdict(dict))
    for r in D["mk"]:
        p, q, m = int(num(r[0])), r[1].strip(), r[2].strip()
        if q not in P.get(p, {}) or not m:
            continue
        sc = num(r[6]) if len(r) > 6 else None
        gia = num(r[5]) if len(r) > 5 else None
        gt = num(r[7]) if len(r) > 7 else None
        if gia is None and sc and gt:
            gia = gt * 1e6 / sc
        M[p][q][m] = (sc, gia, gt, r[3].strip() if len(r) > 3 else "", num(r[4]) if len(r) > 4 else None)

    # --- Ngành_Kỳ: S[ky][nganh] = tổng %GAV; chia cho số quỹ của kỳ
    S = defaultdict(lambda: defaultdict(float))
    SF = defaultdict(lambda: defaultdict(set))
    for r in D["nk"]:
        p, q, ng, v = int(num(r[0])), r[1].strip(), r[2].strip(), num(r[3])
        if q not in P.get(p, {}) or v is None or not ng:
            continue
        S[p][ng] += v
        SF[p][ng].add(q)

    def nganh_avg(p):
        n = len(P[p])
        return {ng: s / n for ng, s in S[p].items()} if n else {}

    def agg(p):
        d = P[p]
        nav = sum(x["nav"] for x in d.values())
        cp = sum(x["nav"] * x["cp"] for x in d.values()) / nav if nav else None
        tien = sum(x["nav"] * (x["tien"] or 0) for x in d.values()) / 100
        return {"nav": nav, "pct_cp_nav": cp, "tien_mat_ty": tien}

    # --- mua ròng một mã trong tháng p (so với p-1), theo từng quỹ có dữ liệu cả hai kỳ
    def net_month(p):
        q0 = prev(p)
        res = defaultdict(float)
        if p not in P or q0 not in P:
            return None
        for q in P[p]:
            if q not in P[q0] or q not in M[p] or q not in M[q0]:
                continue
            a, b = M[p][q], M[q0][q]
            for m, (sc, gia, gt, _, _) in a.items():
                sc0 = b[m][0] if m in b else 0.0
                if sc is None or sc0 is None or gia is None:
                    continue
                res[m] += (sc - sc0) * gia / 1e6
        return res

    NET = {p: net_month(p) for p in valid}
    held = {p: defaultdict(lambda: [0, 0.0, 0.0]) for p in P}  # [so_quy, tong_cp, gia_tri]
    for p in P:
        for q, d in M[p].items():
            for m, (sc, gia, gt, _, _) in d.items():
                h = held[p][m]
                h[0] += 1
                h[1] += sc or 0
                h[2] += gt or 0

    dai = {"ky_hop_le": valid, "khung": {"1T": None, "3T": None, "6T": None, "12T": None}}
    cur_ok = ky in vset
    SEQ = lambda p, N: [back(p, N - i) for i in range(N + 1)]

    for N, key in ((1, "1T"), (3, "3T"), (6, "6T"), (12, "12T")):
        if not cur_ok:
            break
        seq = SEQ(ky, N)
        if not all(x in vset for x in seq):
            continue
        a, b = agg(ky), agg(seq[0])
        both = [q for q in P[ky] if q in P[seq[0]]]
        ha = sum(1 for q in both if P[ky][q]["cp"] - P[seq[0]][q]["cp"] <= -ngp)
        # ngành tăng mạnh nhất
        na, nb = nganh_avg(ky), nganh_avg(seq[0])
        dn = sorted(((na.get(g, 0) - nb.get(g, 0), g) for g in set(na) | set(nb)), reverse=True)
        # gom / xả
        mon = seq[1:]
        tot = defaultdict(float)
        flags = defaultdict(list)
        names = set()
        for p in mon:
            names |= set((NET.get(p) or {}).keys())
        for m in names:
            s, fl = 0.0, []
            for p in mon:
                v = (NET.get(p) or {}).get(m)
                if v is None or abs(v) < 0.05:
                    fl.append("k")
                else:
                    fl.append("u" if v > 0 else "d")
                    s += v
            tot[m] = s
            flags[m] = fl

        def pick(sign):
            lst = []
            for m, s in tot.items():
                if (s > 0) == (sign == 1) and abs(s) >= 0.05:
                    fl = "".join(flags[m])
                    lst.append((fl.count("u" if sign == 1 else "d"), abs(s), m, fl, s))
            lst.sort(reverse=True)
            out = []
            for cnt, _, m, fl, s in lst[:5]:
                chuoi = [held[p][m][0] if m in held[p] else 0 for p in seq]
                out.append({"ma": m, "thang": fl, "cong_don_ty": rnd(s, 1), "so_quy_dau": chuoi[0], "so_quy_cuoi": chuoi[-1], "chuoi_so_quy": chuoi})
            return out

        gom, xa = pick(1), pick(-1)
        nx = []
        kh = {
            "tu_ky": seq[0], "den_ky": ky,
            "pct_cp_nav": {"nay": rnd(a["pct_cp_nav"]), "truoc": rnd(b["pct_cp_nav"]), "d": rnd(a["pct_cp_nav"] - b["pct_cp_nav"])},
            "tien_mat_ty": {"nay": rnd(a["tien_mat_ty"], 0), "truoc": rnd(b["tien_mat_ty"], 0), "d": rnd(a["tien_mat_ty"] - b["tien_mat_ty"], 0)},
            "so_quy_ha": {"ha": ha, "so_sanh": len(both)},
            "nganh_tang_manh_nhat": {"nganh": dn[0][1], "d": rnd(dn[0][0])} if dn else None,
            "gom_deu": gom, "xa_deu": xa,
        }
        kt = f"{N} tháng"
        nx.append(f"Tỷ trọng cổ phiếu quyền số NAV {'nâng' if kh['pct_cp_nav']['d'] > 0 else 'hạ'} {vn(abs(kh['pct_cp_nav']['d']))} điểm so với {kt} trước, tiền mặt của quỹ {'tăng' if kh['tien_mat_ty']['d'] > 0 else 'giảm'} {vn(abs(kh['tien_mat_ty']['d']), 0)} tỷ.")
        if gom:
            g = gom[0]
            nx.append(f"Các quỹ gom {g['ma']} {'đều tay ' if g['thang'].count('u') >= max(2, N // 2) else ''}{g['thang'].count('u')}/{N} tháng, số quỹ nắm giữ từ {g['so_quy_dau']} lên {g['so_quy_cuoi']}." if g["so_quy_cuoi"] >= g["so_quy_dau"] else f"{g['ma']} được mua ròng {g['thang'].count('u')}/{N} tháng, cộng dồn {vn(g['cong_don_ty'], 0)} tỷ.")
        if xa:
            x = xa[0]
            nx.append(f"{x['ma']} bị bán ròng {x['thang'].count('d')}/{N} tháng, cộng dồn {vn(abs(x['cong_don_ty']), 0)} tỷ, số quỹ nắm giữ từ {x['so_quy_dau']} xuống {x['so_quy_cuoi']}.")
        if kh["nganh_tang_manh_nhat"] and kh["nganh_tang_manh_nhat"]["d"] > 0:
            nx.append(f"{kh['nganh_tang_manh_nhat']['nganh']} là ngành tăng tỷ trọng mạnh nhất (+{vn(kh['nganh_tang_manh_nhat']['d'])} điểm).")
        kh["nhan_xet"] = nx
        dai["khung"][key] = kh

    # ngành theo tháng (tối đa 12 kỳ hợp lệ gần nhất, 10 ngành lớn nhất hiện tại)
    nganh_thang = []
    nh = []
    if cur_ok:
        win = [p for p in valid if p <= ky][-12:]
        top = sorted(nganh_avg(ky).items(), key=lambda x: -x[1])[:10]
        for ng, _ in top:
            for p in win:
                nganh_thang.append({"ky": p, "nganh": ng, "pct": rnd(nganh_avg(p).get(ng, 0))})
        prv = prev(ky) if prev(ky) in vset else None
        na = nganh_avg(ky)
        for ng, v in sorted(na.items(), key=lambda x: -x[1])[:12]:
            o = {"nganh": ng, "pct": rnd(v), "so_quy": len(SF[ky][ng])}
            if prv:
                o["d"] = rnd(v - nganh_avg(prv).get(ng, 0))
            nh.append(o)
    dai["nganh_thang"] = nganh_thang

    # chi tiết từng mã (12 kỳ hợp lệ gần nhất)
    ma_thang, ma_nx = {}, {}
    if cur_ok:
        win = [p for p in valid if p <= ky][-12:]
        names = set()
        for p in win:
            names |= set(held[p].keys())
        for m in sorted(names):
            ser = []
            for p in win:
                h = held[p].get(m) if m in held[p] else None
                nm = NET.get(p)
                ser.append({"ky": p, "so_quy": h[0] if h else 0, "tong_cp": int(h[1]) if h else 0,
                            "gia_tri_ty": rnd(h[2], 1) if h else 0, "mua_rong_ty": rnd(nm.get(m, 0), 1) if nm is not None else None})
            ma_thang[m] = ser
            if len(ser) >= 3:
                last = ser[-6:]
                mr = [x["mua_rong_ty"] for x in last if x["mua_rong_ty"] is not None]
                if len(mr) >= 2:
                    up = sum(1 for v in mr if v > 0.05)
                    dn_ = sum(1 for v in mr if v < -0.05)
                    s = sum(mr)
                    a0, a1 = last[0]["so_quy"], last[-1]["so_quy"]
                    if s >= 0:
                        t = f"Mua ròng {up}/{len(mr)} tháng gần nhất, cộng dồn {vn(s, 0, True)} tỷ"
                    else:
                        t = f"Bán ròng {dn_}/{len(mr)} tháng gần nhất, cộng dồn {vn(s, 0, True)} tỷ"
                    ma_nx[m] = t + f"; số quỹ nắm giữ {'từ ' + str(a0) + ' lên ' + str(a1) if a1 > a0 else 'từ ' + str(a0) + ' xuống ' + str(a1) if a1 < a0 else 'không đổi ở ' + str(a1)}."
    dai["ma_thang"], dai["ma_nhan_xet"] = ma_thang, ma_nx

    # --- Web_quy (kỳ mới nhất)
    qrows = []
    n12 = 0
    for r in D["quy"]:
        if (r.get("tinh_thong_ke") or "").strip() != "Có":
            continue
        q = r["ma_quy"].strip()
        kd = int(num(r.get("ky_du_lieu")) or 0)
        o = {"ma_quy": q, "ctql": r.get("ctql", "").strip(), "ky_du_lieu": kd, "cham_ky": kd != ky,
             "nav_ty": num(r.get("nav_ty")), "pct_cp": num(r.get("pct_cp")), "pct_tp": num(r.get("pct_tp")), "pct_tien": num(r.get("pct_tien")),
             "d_pct_cp": num(r.get("d_pct_cp")), "hanh_dong": (r.get("hanh_dong") or "").strip(), "mua_ban_rong_ty": num(r.get("mua_ban_rong_ty")),
             "hs": {"1T": num(r.get("hs_1t")), "3T": num(r.get("hs_3t")), "6T": num(r.get("hs_6t")), "12T": num(r.get("hs_12t"))},
             "nhom": (r.get("nhom") or "").strip(), "hang_hs_12t": int(num(r.get("hang_hs_12t"))) if num(r.get("hang_hs_12t")) else None,
             "top_hieu_suat": bool((r.get("top_hieu_suat") or "").strip()), "hien_thi": (r.get("hien_thi") or "").strip() == "1"}
        if o["hang_hs_12t"]:
            n12 = max(n12, o["hang_hs_12t"])
        qrows.append(o)
    qrows = [o for o in qrows if not o["cham_ky"]]  # quỹ báo cáo chậm kỳ: chưa so được, không đưa lên trang
    qrows.sort(key=lambda o: -(o["nav_ty"] or 0))

    # top 10 từng quỹ
    t10 = defaultdict(list)
    for r in D["quy_ma"]:
        if int(num(r.get("ky")) or 0) != ky:
            continue
        t10[r["ma_quy"].strip()].append({
            "ma_cp": r["ma_cp"].strip(), "nganh": r.get("nganh", "").strip(), "pct_gav": num(r.get("pct_gav")),
            "gia_tri_ty": num(r.get("gia_tri_ty")), "so_cp": num(r.get("so_cp")),
            "thay_doi": (r.get("thay_doi") or "").strip(), "mua_ban_rong_ty": num(r.get("mua_ban_rong_ty"))})
    for q in t10:
        t10[q].sort(key=lambda x: -(x["pct_gav"] or 0))
    # lịch sử từng quỹ
    ls = defaultdict(list)
    for r in D["quy_ky"]:
        p = int(num(r.get("ky")) or 0)
        ls[r["ma_quy"].strip()].append({"ky": p, "pct_cp": num(r.get("pct_cp")), "pct_tien": num(r.get("pct_tien")), "nav_ty": num(r.get("nav_ty")), "vn_index": num(r.get("vn_index"))})
    roi = defaultdict(list)
    for r in D["roi"]:
        roi[r["ma_quy"].strip()].append({"ma_cp": r["ma_cp"].strip(), "pct_gav_ky_truoc": num(r.get("pct_gav_ky_truoc")), "gia_tri_ky_truoc_ty": num(r.get("gia_tri_ky_truoc_ty")), "ky_truoc": int(num(r.get("ky_truoc")) or 0)})

    cp_nav = tong.get("pct_cp_nav")
    hs_med = {k: tong.get(f"hs_trung_vi_{k.lower()}") for k in ("1T", "3T", "6T", "12T")}
    for o in qrows:
        q = o["ma_quy"]
        o["top10"] = t10.get(q, [])
        o["lich_su"] = sorted(ls.get(q, []), key=lambda x: x["ky"])
        o["roi_top10"] = roi.get(q, [])
        o["nhan_xet"], o["nhan_xet_hs"] = fund_note(o, cp_nav, hs_med)
    # nhóm nhỏ không hiển thị mặc định vẫn nằm trong danh sách (hien_thi = false)

    # --- Web_ma + mua mạnh bán mạnh
    mrows = []
    for r in D["ma"]:
        mrows.append({"ma_cp": r["ma_cp"].strip(), "nganh": r.get("nganh", "").strip(), "so_quy_nam_giu": int(num(r.get("so_quy_nam_giu")) or 0),
                      "gia_tri_nam_giu_ty": num(r.get("gia_tri_nam_giu_ty")), "so_quy_mua": int(num(r.get("so_quy_mua")) or 0), "gia_tri_mua_ty": num(r.get("gia_tri_mua_ty")),
                      "so_quy_ban": int(num(r.get("so_quy_ban")) or 0), "gia_tri_ban_ty": num(r.get("gia_tri_ban_ty")), "mua_rong_ty": num(r.get("mua_rong_ty")),
                      "pct_quy_nam_giu": num(r.get("pct_quy_nam_giu"))})
    co_mua_ban = any(x["thay_doi"] in ("Tăng", "Giảm", "Vào top 10") for q in t10 for x in t10[q])
    mua = sorted([m for m in mrows if m["so_quy_mua"] > 0 and (m["gia_tri_mua_ty"] or 0) > 0], key=lambda m: -m["gia_tri_mua_ty"])[:5]
    ban = sorted([m for m in mrows if m["so_quy_ban"] > 0 and (m["gia_tri_ban_ty"] or 0) > 0], key=lambda m: -m["gia_tri_ban_ty"])[:5]

    # --- lịch sử (chỉ kỳ có >= minq quỹ)
    lich_su = []
    for r in D["lichsu"]:
        p = int(num(r.get("ky")) or 0)
        if (num(r.get("so_quy")) or 0) < minq:
            continue
        a = agg(p) if p in P else None
        lich_su.append({"ky": p, "nhan": r.get("nhan", "").strip() or nhan(p), "so_quy": int(num(r.get("so_quy"))),
                        "pct_cp_bq": num(r.get("pct_cp_bq")), "pct_tien_bq": num(r.get("pct_tien_bq")), "pct_cp_nav": num(r.get("pct_cp_nav")),
                        "pct_tien_nav": rnd(a["tien_mat_ty"] / a["nav"] * 100, 2) if a and a["nav"] else None, "vn_index": num(r.get("vn_index"))})
    lich_su.sort(key=lambda x: x["ky"])
    vni = {int(num(r.get("ky")) or 0): num(r.get("vn_index")) for r in D["lichsu"]}
    hs_vni = {}
    for N, k in ((1, "1T"), (3, "3T"), (6, "6T"), (12, "12T")):
        a, b = vni.get(ky), vni.get(back(ky, N))
        hs_vni[k] = rnd((a / b - 1) * 100, 2) if a and b else None

    tong_out = dict(tong)
    tong_out["hs_vnindex"] = hs_vni
    tong_out["so_quy_hs12"] = n12
    tong_out["ct"] = D["tong_ct"]
    tong_out["so_ky_hop_le"] = len([p for p in valid if p <= ky])

    # --- quỹ tăng/giảm tiền mặt so với tháng trước (trang chỉ hiện khi so được từ min_quy quỹ)
    tien_doi, k0 = None, prev(ky)
    cap = [(q, P[ky][q]["nav"], P[k0][q]["tien"], P[ky][q]["tien"]) for q in P.get(ky, {}) if q in P.get(k0, {}) and P[ky][q]["tien"] is not None and P[k0][q]["tien"] is not None]
    if len(cap) >= minq:
        ds_ = sorted([{"q": q, "nav": n, "a": rnd(a_, 1), "b": rnd(b_, 1), "d": rnd(b_ - a_, 1)} for q, n, a_, b_ in cap], key=lambda x: x["d"])
        gi, ta = [x for x in ds_ if x["d"] <= -0.5], [x for x in ds_ if x["d"] >= 0.5]
        tien_doi = {"ky": ky, "ky0": k0, "n": len(cap), "giam": len(gi), "tang": len(ta), "nav": rnd(sum(x["nav"] for x in ds_), 0), "nav_giam": rnd(sum(x["nav"] for x in gi), 0),
                    "top_giam": gi[:5], "top_tang": ta[::-1][:5]}

    return {
        "cap_nhat": (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)).strftime("%Y-%m-%d"),
        "ky": ky, "nhan_ky": tong.get("nhan_ky") or nhan(ky),
        "cau_hinh": {"nguong_cp": ngp, "min_quy": minq, "nav_lon": D["cfg"]["nav_lon"], "nav_vua": D["cfg"]["nav_vua"]},
        "tong": tong_out, "quy": qrows, "ma": mrows,
        "co_mua_ban": co_mua_ban, "mua_manh": mua, "ban_manh": ban,
        "nganh_hien_tai": nh, "lich_su": lich_su, "dai_han": dai, "tien_doi": tien_doi,
    }


def fund_note(o, cp_nav, med):
    q = o["ma_quy"]
    out = []
    cp = o["pct_cp"]
    if cp is not None and cp_nav is not None:
        so = "thấp hơn" if cp < cp_nav - 0.05 else "cao hơn" if cp > cp_nav + 0.05 else "bằng"
        s = f"{q} giữ {vn(cp)}% cổ phiếu, {so} mức {vn(cp_nav)}% của toàn bộ quỹ"
        if o["d_pct_cp"] is not None:
            s += f"; so với tháng trước {'nâng' if o['d_pct_cp'] > 0 else 'hạ'} {vn(abs(o['d_pct_cp']))} điểm"
        out.append(s + ".")
    t = o["top10"]
    if t:
        a = t[0]
        s = f"Danh mục tập trung vào {a['ma_cp']} ({vn(a['pct_gav'])}% NAV)"
        g = defaultdict(list)
        for x in t:
            g[x["nganh"]].append(x)
        ng, lst = max(g.items(), key=lambda kv: sum(y["pct_gav"] or 0 for y in kv[1]))
        if len(lst) >= 2:
            s += f" và nhóm {ng} ({', '.join(y['ma_cp'] for y in lst[:5])} cộng lại {vn(sum(y['pct_gav'] or 0 for y in lst))}%)"
        out.append(s + ".")
    hs_out = []
    below = [k for k in ("1T", "3T", "6T", "12T") if o["hs"].get(k) is not None and med.get(k) is not None and o["hs"][k] < med[k]]
    have = [k for k in ("1T", "3T", "6T", "12T") if o["hs"].get(k) is not None and med.get(k) is not None]
    if have:
        if len(below) == len(have):
            gap = max(have, key=lambda k: med[k] - o["hs"][k])
            hs_out.append("")  # chỗ cho câu hiệu suất, điền bên dưới
            hs_out[-1] = f"{q} kém trung vị ở {'cả ' if len(have) > 1 else ''}{len(have)} khung, khoảng cách lớn nhất ở {gap.replace('T', ' tháng')} ({vn(o['hs'][gap], 1, True)}% so với {vn(med[gap], 1, True)}%)."
        elif not below:
            hs_out.append(f"{q} hơn trung vị ở {'cả ' if len(have) > 1 else ''}{len(have)} khung hiệu suất.")
        else:
            hs_out.append(f"{q} hơn trung vị ở {len(have) - len(below)}/{len(have)} khung hiệu suất, kém ở {', '.join(k.replace('T', ' tháng') for k in below)}.")
    return " ".join(out), " ".join(hs_out)


def main():
    try:
        D = load()
        J = build(D)
        if not J["quy"] or not J["ma"]:
            raise RuntimeError("thiếu dữ liệu quỹ/mã")
    except Exception as e:  # noqa
        print("quy_mo.py lỗi:", type(e).__name__, str(e)[:300], file=sys.stderr)
        sys.exit(1)
    os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(J, f, ensure_ascii=False, separators=(",", ":"))
    kh = [k for k, v in J["dai_han"]["khung"].items() if v]
    print(f"quy_mo.json: kỳ {J['ky']}, {len(J['quy'])} quỹ, {len(J['ma'])} mã, kỳ hợp lệ {len(J['dai_han']['ky_hop_le'])}, khung {kh or '—'}, {os.path.getsize(OUT)//1024} KB")


if __name__ == "__main__":
    main()
