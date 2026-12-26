"""fed_du_bao.py — "Bảng dự Fed" -> dash_out/fed_du_bao.json   (v121)

Dữ liệu: lãi suất mục tiêu Fed cận trên/dưới (FRED DFEDTARU, DFEDTARL), thất nghiệp Mỹ (FRED UNRATE), PMI ISM (Sheet Vi_mo + pmi_seed.csv),
dot plot và FedWatch (Sheet Vi_mo: DOT_<năm>_<mức giữa>, FW_<ngày họp>_<TANG50|TANG25|GIU|CAT25|CAT50>, tuỳ chọn FW_LS_<YYYY-MM>).
Ma trận: hàng = PMI (>=50 / <50) × thất nghiệp (ổn / tăng: u(t-1) - u(t-13) > 0,3); cột = xu hướng Fed (thay đổi cận trên 182 ngày qua > 0 / = 0 / < 0);
ô = % tháng mà 3 (6) tháng sau lãi suất cao hơn / bằng / thấp hơn. PMI và thất nghiệp trễ 1 tháng. Dữ liệu từ 2017-01 (như bản kiểm định).
Biến môi trường thử offline: ATL_FRED_DIR, ATL_VIMO_FILE.   Lỗi nguồn: dùng bản lưu (state/fed_cache.json), gắn cờ cu."""
import datetime as dt, json, os, re
import pandas as pd
import den_lai_suat as dls
import vi_mo_du_bao as vm

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "dash_out", "fed_du_bao.json")
CACHE = os.path.join(HERE, "state", "fed_cache.json")
FED_DA_CONG_BO = [["2026-12-10", 4.25, 4.0]]     # họp 9/12/2026, federalreserve.gov
COT = ["tang", "giu", "cat"]
KQ_BUOC = {"TANG50": 0.50, "TANG25": 0.25, "GIU": 0.0, "CAT25": -0.25, "CAT50": -0.50}
KQ_TXT = {"TANG50": "tăng 50 điểm", "TANG25": "tăng 25 điểm", "GIU": "giữ nguyên", "CAT25": "cắt 25 điểm", "CAT50": "cắt 50 điểm"}


def fmt(x):
    return ("%.2f" % x).replace(".", ",")


def khoang(hi):
    return "%s–%s%%" % (fmt(hi - 0.25), fmt(hi))


def doc_sheet(vm_raw):
    """vm_raw: dict chi_tieu -> [(tháng, giá trị)] đã mất ngày; đọc lại từ CSV để giữ ngày công bố đủ."""
    import csv, io
    p = os.environ.get("ATL_VIMO_FILE")
    txt = open(p, encoding="utf8").read() if p else dls.http(dls.VIMO_URL, tries=2)
    dot, fw = [], []
    for r in csv.DictReader(io.StringIO(txt)):
        ct = (r.get("chi_tieu") or "").strip()
        ky = dls.parse_ky(r.get("ky"))
        try:
            v = float(str(r.get("gia_tri", "")).replace(",", "."))
        except Exception:
            continue
        if ct.startswith("DOT_") and ky:
            m = re.match(r"DOT_(\d{4}|DAIHAN)_([\d.]+)$", ct)
            if m:
                dot.append((ky, m.group(1), float(m.group(2)), v))
        elif ct.startswith("FW_") and ky:
            m = re.match(r"FW_(\d{4}-\d{2}-\d{2})_(TANG50|TANG25|GIU|CAT25|CAT50)$", ct)
            if m:
                fw.append((ky, m.group(1), m.group(2), v))
            m = re.match(r"FW_LS_(\d{4}-\d{2})$", ct)
            if m:
                fw.append((ky, m.group(1), "LS", v))
    return dot, fw


def main():
    today = dt.date.today()
    try:
        cache = json.load(open(CACHE, encoding="utf8"))
    except Exception:
        cache = {}
    cu = {}

    def lay(ten, fn):
        try:
            d = fn()
            cache[ten] = d
            cu[ten] = False
            return d
        except Exception as e:
            print("fed_du_bao: nguồn %s lỗi (%s), dùng bản lưu" % (ten, str(e)[:80]))
            cu[ten] = True
            return cache.get(ten)

    def f_fed():
        u = dls.fred("DFEDTARU")
        try:
            l = dict((d.isoformat(), v) for d, v in dls.fred("DFEDTARL"))
        except Exception:
            l = {}
        return [[d.isoformat(), v, l.get(d.isoformat())] for d, v in u]

    fedraw = lay("fed", f_fed)
    # FRED lỗi thì bản lưu dừng trước ngày Fed đổi lãi suất: bù các quyết định Fed đã công bố (ngày hiệu lực, cận trên, cận dưới)
    if fedraw:
        cuoi = fedraw[-1][0]
        fedraw = fedraw + [x for x in FED_DA_CONG_BO if x[0] > cuoi]
    ur = lay("u", lambda: {d.strftime("%Y-%m"): v for d, v in dls.fred("UNRATE")})
    try:
        vmraw = dls.vi_mo()
    except Exception as e:
        print("fed_du_bao: Sheet Vi_mo lỗi (%s)" % str(e)[:60])
        vmraw = {}
    pm = lay("pmi", lambda: vm.n_pmi(vmraw))
    try:
        dot, fw = doc_sheet(vmraw)
        cache["dot"] = [[a.isoformat(), b, c, d] for a, b, c, d in dot]
        cache["fw"] = [[a.isoformat(), b, c, d] for a, b, c, d in fw]
    except Exception as e:
        print("fed_du_bao: dot/fw lỗi (%s), dùng bản lưu" % str(e)[:60])
        dot = [(dt.date.fromisoformat(a), b, c, d) for a, b, c, d in cache.get("dot", [])]
        fw = [(dt.date.fromisoformat(a), b, c, d) for a, b, c, d in cache.get("fw", [])]
    if not fedraw or not ur or not pm:
        print("fed_du_bao: thiếu dữ liệu, giữ file cũ")
        return
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    json.dump(cache, open(CACHE, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))

    # ---- chuỗi lãi suất ----
    fd = pd.Series({pd.Timestamp(d): v for d, v, _ in fedraw}).sort_index()
    fd = fd[~fd.index.duplicated(keep="last")]
    ngay = pd.date_range(fd.index.min(), pd.Timestamp(today))
    fdd = fd.reindex(ngay).ffill()
    thay = [[d.strftime("%Y-%m-%d"), float(v)] for d, v in fd.items() if d >= pd.Timestamp("2015-01-01") and (d == fd.index[0] or True)]
    # chỉ giữ điểm đổi
    buoc, prev = [], None
    for d, v in fdd[fdd.index >= "2015-06-01"].items():
        if v != prev:
            buoc.append([d.strftime("%Y-%m-%d"), float(v)])
            prev = v
    hien = float(fdd.iloc[-1])
    moi = None
    for i in range(len(buoc) - 1, 0, -1):
        moi = buoc[i]
        break
    # ---- tháng ----
    months = pd.period_range("2015-01", pd.Period(today, "M"), freq="M")
    me = fdd.groupby(fdd.index.to_period("M")).last().reindex(months).ffill()
    pace = (fdd - fdd.shift(182)).groupby(fdd.index.to_period("M")).last().reindex(months)
    u = pd.Series({pd.Period(k, "M"): v for k, v in ur.items()}).sort_index().reindex(months)
    p = pd.Series({pd.Period(k, "M"): v for k, v in pm.items()}).sort_index().reindex(months)
    uL, pL = u.shift(1), p.shift(1)
    du12 = uL - uL.shift(12)
    D = pd.DataFrame({"fed": me, "pace": pace, "pmi": pL, "u": uL, "du12": du12})
    D = D[D.index >= pd.Period("2017-01", "M")]       # bản kiểm định tính từ 2017-01
    D["pz"] = (D.pmi >= 50).map({True: 0, False: 1})                     # 0: PMI>=50, 1: PMI<50
    D["uz"] = (D.du12 > 0.3).map({True: 1, False: 0})                    # 0: ổn, 1: tăng
    D["reg"] = D.pace.apply(lambda x: None if pd.isna(x) else (0 if x > 0 else (2 if x < 0 else 1)))   # 0 tăng, 1 giữ, 2 cắt
    HANG = [(0, 0), (0, 1), (1, 0), (1, 1)]     # (pz, uz)
    ten_hang = ["PMI ≥ 50 · thất nghiệp ổn", "PMI ≥ 50 · thất nghiệp tăng", "PMI < 50 · thất nghiệp ổn", "PMI < 50 · thất nghiệp tăng"]
    mats = {}
    for h in (3, 6):
        ch = D.fed.shift(-h) - D.fed
        ch = ch.where(D.fed.shift(-h).notna())
        y = pd.Series([None if pd.isna(c) else (0 if c > 1e-9 else (2 if c < -1e-9 else 1)) for c in ch], index=D.index)     # 0 cao hơn, 1 bằng, 2 thấp hơn
        ok = D.dropna(subset=["pmi", "du12", "reg"]).index
        M = []
        for (pz, uz) in HANG:
            row = []
            for reg in (0, 1, 2):
                idx = [t for t in ok if D.pz[t] == pz and D.uz[t] == uz and D.reg[t] == reg and not pd.isna(y[t])]
                n = len(idx)
                c = [sum(1 for t in idx if y[t] == k) for k in (0, 1, 2)]
                row.append({"n": n, "tang": round(c[0] / n * 100) if n else None, "giu": round(c[1] / n * 100) if n else None, "cat": round(c[2] / n * 100) if n else None})
            M.append(row)
        mats[h] = M
    L = D.iloc[-1]
    t = D.index[-1]
    cur = {"thang": str(t), "fed": hien, "fed_duoi": round(hien - 0.25, 2), "pmi": None if pd.isna(L.pmi) else round(float(L.pmi), 1), "ky_pmi": str(t - 1),
           "u": None if pd.isna(L.u) else round(float(L.u), 1), "du12": None if pd.isna(L.du12) else round(float(L.du12), 2),
           "pace": None if pd.isna(L.pace) else round(float(L.pace), 2), "hang": None if pd.isna(L.pmi) or pd.isna(L.du12) else int(L.pz) * 2 + int(L.uz),
           "cot": None if L.reg is None else int(L.reg)}
    buoc_doi = [b for b in buoc if b[0] >= "2015-12-01"]
    cur["lan_doi_cuoi"] = buoc_doi[-1] if buoc_doi else None
    cur["lan_doi_cuoi_buoc"] = round(buoc_doi[-1][1] - buoc_doi[-2][1], 2) if len(buoc_doi) > 1 else None
    # ---- dải trạng thái ----
    dai = [{"t": str(i), "pmi": 0 if w.pz == 0 else 1, "u": int(w.uz)} for i, w in D.iterrows() if not pd.isna(w.pmi) and not pd.isna(w.du12)]
    # ---- dot plot ----
    dotj = None
    if dot:
        ky = max(d[0] for d in dot)
        grp = {}
        for k, nam, lvl, n in dot:
            if k == ky:
                grp.setdefault(nam, []).append({"muc": lvl + 0.125, "n": int(n)})
        for k in grp:
            grp[k].sort(key=lambda z: -z["muc"])
        tong = sum(z["n"] for z in grp.get(sorted(grp)[0], [])) if grp else 0
        dotj = {"ky": ky.isoformat(), "thang": "%d/%d" % (ky.month, ky.year), "tong": tong, "nam": grp}
    # ---- FedWatch ----
    hop = {}
    ls = {}
    for k, ngay_hop, kq, v in sorted(fw, key=lambda z: z[0]):
        if kq == "LS":
            ls[ngay_hop] = {"muc": v, "ky": k.isoformat()}
        else:
            hop.setdefault(ngay_hop, {"ky": k.isoformat(), "kq": {}})
            if k.isoformat() >= hop[ngay_hop]["ky"]:
                if k.isoformat() > hop[ngay_hop]["ky"]:
                    hop[ngay_hop] = {"ky": k.isoformat(), "kq": {}}
                hop[ngay_hop]["kq"][kq] = v
    sap = sorted(d for d in hop if d >= today.isoformat())
    fwj = {"hop": [{"ngay": d, "ky": hop[d]["ky"], "kq": hop[d]["kq"]} for d in sap], "ls": ls}
    for h in fwj["hop"]:
        top = max(h["kq"].items(), key=lambda z: z[1])
        h["top"], h["top_pct"] = top[0], round(top[1])
        h["muc_sau"] = round(hien + KQ_BUOC[top[0]], 2)
    # ---- chữ kết luận (tự sinh) ----
    kl = {}
    dong = []
    u_txt = "thất nghiệp %s%%" % (str(cur["u"]).replace(".", ",")) if cur["u"] is not None else ""
    if cur["du12"] is not None:
        u_txt += (", cao hơn 12 tháng trước %s điểm" % fmt(cur["du12"]) if cur["du12"] > 0.3 else ", thấp hơn 12 tháng trước" if cur["du12"] < 0 else ", tương đương 12 tháng trước")
    ld = cur["lan_doi_cuoi"]
    gan = ""
    if ld and cur["lan_doi_cuoi_buoc"]:
        d = dt.date.fromisoformat(ld[0])
        gan = " · Fed vừa %s %d/%d" % ("tăng" if cur["lan_doi_cuoi_buoc"] > 0 else "cắt", d.month, d.year)
    dong.append("Hiện tại: lãi suất %s · PMI %s (%s) · %s%s" % (khoang(hien), str(cur["pmi"]).replace(".", ","), "≥50" if (cur["pmi"] or 0) >= 50 else "<50", u_txt, gan))
    ncl = 0
    if dotj:
        nam_nay = str(today.year)
        for nam in sorted(dotj["nam"]):
            if nam == "DAIHAN" or int(nam) > today.year + 1 or int(nam) < today.year:
                continue
            ds = dotj["nam"][nam]
            part = []
            for z in ds:
                k = round((z["muc"] - hien) / 0.25)
                if k == 0:
                    ys = "giữ nguyên"
                elif k > 0:
                    ys = "tăng %d lần" % k
                else:
                    ys = "cắt %d lần" % -k
                part.append("%d người %s %s (%s)" % (z["n"], khoang(z["muc"]) if False else "ở " + khoang(z["muc"]), "", ys))
            part = ["%d người ở %s (%s)" % (z["n"], khoang(z["muc"]), ("giữ nguyên" if round((z["muc"] - hien) / .25) == 0 else ("tăng %d lần" % round((z["muc"] - hien) / .25) if z["muc"] > hien else "cắt %d lần" % round((hien - z["muc"]) / .25)))) for z in ds]
            nam_dau = "cuối %s" % nam
            dong.append("Dot plot %s, %s: %s" % (dotj["thang"], nam_dau, " · ".join(part)))
            if nam == nam_nay:
                con = [d for d in hop if d.startswith(nam_nay) and d >= today.isoformat()]
                n_hop = len(con) if con else (1 if today.month >= 11 else 0)
                mx = max((round((z["muc"] - hien) / 0.25) for z in ds), default=0)
                nmax = sum(z["n"] for z in ds if round((z["muc"] - hien) / 0.25) == mx)
                if mx > 0 and n_hop and mx > n_hop:
                    dong[-1] += " → %d người muốn tăng %d điểm trong %d cuộc họp còn lại" % (nmax, mx * 25, n_hop)
    kl["dong"] = dong
    # kết luận dự báo
    du = []
    if fwj["hop"]:
        h = fwj["hop"][0]
        d = dt.date.fromisoformat(h["ngay"])
        du.append("Thị trường kỳ vọng %d%% %s ở họp %d/%d (CME FedWatch)" % (h["top_pct"], KQ_TXT[h["top"]], d.day, d.month))
    if cur["hang"] is not None and cur["cot"] is not None:
        c3, c6 = mats[3][cur["hang"]][cur["cot"]], mats[6][cur["hang"]][cur["cot"]]
        if c3["n"]:
            pm = "PMI ≥ 50" if cur["hang"] < 2 else "PMI < 50"
            tn = "thất nghiệp ổn" if cur["hang"] % 2 == 0 else "thất nghiệp tăng"
            fd = ["Fed đang tăng", "Fed đang giữ", "Fed đang cắt"][cur["cot"]] if cur["cot"] in (0, 1, 2) else "Fed"
            t = "Lịch sử tương tự (%s, %s, %s): sau 3 tháng %d%% lãi suất cao hơn, %d%% giữ nguyên, %d%% thấp hơn" % (pm, tn, fd, c3["tang"], c3["giu"], c3["cat"])
            if c6["n"]:
                t += "; sau 6 tháng %d%% cao hơn" % c6["tang"]
            du.append(t)
    du.append("Đổi hướng khi: PMI xuống dưới 50 hoặc thất nghiệp tăng trên 0,3 điểm so với 12 tháng trước")
    kl["du_bao"] = du
    out = {"cap_nhat": today.isoformat(), "tre": "PMI, thất nghiệp trễ 1 tháng", "hien_tai": cur, "ten_hang": ten_hang, "ma_tran3": mats[3], "ma_tran6": mats[6],
           "buoc": buoc_doi if False else [b for b in buoc if b[0] >= "2016-01-01" or b is buoc[0]], "dai": dai, "dot": dotj, "fw": fwj, "ket_luan": kl, "cu": cu}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print("fed_du_bao: lãi suất %s · PMI %s · du12 %s · ô hàng %s cột %s · họp kế tiếp %s" % (
        khoang(hien), cur["pmi"], cur["du12"], cur["hang"], cur["cot"], (fwj["hop"][0]["top"] + " %d%%" % fwj["hop"][0]["top_pct"]) if fwj["hop"] else "chưa có"))


if __name__ == "__main__":
    main()
