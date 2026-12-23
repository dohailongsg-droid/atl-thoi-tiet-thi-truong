"""khoi_ngoai_top.py — top mã khối ngoại mua/bán ròng 5, 10, 20 phiên -> dash_out/khoi_ngoai_top.json
Và dash_out/khoi_ngoai_map.json: khối ngoại ròng 1/10/20 phiên của MỌI mã (tỷ đồng) cho nút "Khối ngoại ròng" của bản đồ nhiệt,
lấy từ pipeline/nn_lich_su.csv.gz (nn_lich_su.py); nếu chưa có file thì dùng mảng nn của chart/x.
Nguồn: mảng nn (mua bán ròng khối ngoại, tỷ đồng, gồm cả thỏa thuận) và gt (GTGD) trong site/data/chart/x/<MÃ>.json (chi_bao_phu.py).
Chỉ xét mã có GTGD TB20 >= 10 tỷ và đủ dữ liệu khối ngoại. Chạy SAU chart_data.py. Lỗi không làm dừng pipeline."""
import json, os, glob, csv, gzip, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CH = os.path.join(os.environ.get("ATL_SITE") or os.path.join(HERE, "..", "site"), "data", "chart")
OUT = os.path.join(HERE, "dash_out", "khoi_ngoai_top.json")
TOP = 10


def lich_su():
    """{mã: [(ngày, ròng tỷ), ...]} từ nn_lich_su.csv.gz; rỗng nếu chưa có file"""
    f = os.environ.get("ATL_NN_FILE") or os.path.join(HERE, "nn_lich_su.csv.gz")
    d = {}
    if not os.path.exists(f):
        return d
    with gzip.open(f, "rt", encoding="utf8") as h:
        for r in csv.DictReader(h):   # v131: ưu tiên KHỚP LỆNH (buy_m − sell_m); thiếu thì dùng tổng gồm thỏa thuận. Phần tử thứ 3 = ròng gộp
            g = float(r["net"]); bm, sm = r.get("buy_m"), r.get("sell_m")
            k = float(bm) - float(sm) if bm not in (None, "") and sm not in (None, "") else g
            # phần tử 4: giá trị một chiều lớn nhất nếu phiên đó CHƯA tách khớp lệnh / thỏa thuận (None = đã tách)
            d.setdefault(r["symbol"], []).append((r["date"], k, g, None if bm not in (None, "") and sm not in (None, "") else max(float(r["buy"]), float(r["sell"]))))
    for k in d:
        d[k].sort()
    return d


LIVE = "https://raw.githubusercontent.com/%s/live/trong_phien.json" % (os.environ.get("GITHUB_REPOSITORY") or "dohailongsg-droid/atl-thoi-tiet-thi-truong")
SNAP = os.path.join(HERE, "state", "nn_live.json")


def chup_cuoi_phien():
    """v142: nguồn lịch sử khối ngoại thường có số phiên mới chậm (sáng hôm sau mới có). Giữ lại bản chụp cuối phiên của bảng giá
    (khớp lệnh) vào state/nn_live.json để tối và sáng hôm sau vẫn có số của phiên gần nhất. Trả về {"ngay","nn"} hoặc None."""
    old = None
    try:
        old = json.load(open(SNAP, encoding="utf8"))
    except Exception:
        pass
    try:
        j = json.loads(urllib.request.urlopen(LIVE, timeout=20).read())
        nn = j.get("nn_ma") or {}
        if len(nn) >= 200 and str(j.get("gio") or "") >= "14:46" and (not old or j["ngay"] >= old["ngay"]):
            old = {"ngay": j["ngay"], "gio": j["gio"], "nn": nn}
            os.makedirs(os.path.dirname(SNAP), exist_ok=True)
            json.dump(old, open(SNAP, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    except Exception as e:
        print("khoi_ngoai_map: không lấy được bản chụp cuối phiên:", str(e)[:80])
    return old


def gia_cung_phien(ngay, src):
    """{mã: [% giá 1, 10, 20 phiên, GTGD 1, TB10, TB20]} tính tới đúng phiên `ngay`, và bảng GTGD từng phiên để lọc thỏa thuận"""
    import pandas as pd, vn_prices as vp
    P = vp.load(os.path.join(HERE, "vn_prices_long.csv.gz"), start="2025-06-01"); C, V = P["C"], P["VAL"]
    t = pd.Timestamp(ngay)
    if t not in C.index:
        return {}, V
    C, V = C.loc[:t], V.loc[:t]; out = {}
    for m in src:
        if m not in C.columns or len(C) < 21:
            continue
        c, v = C[m], V[m]; z = [(c.iloc[-1] / c.iloc[-1 - n] - 1) * 100 for n in (1, 10, 20)] + [v.iloc[-n:].mean() for n in (1, 10, 20)]
        if all(x == x for x in z):
            out[m] = [round(float(x), 2) for x in z]
    return out, V


def ghi_map(rows_x):
    src = lich_su()
    if not src:
        src = {}
        for tk, nn, gt, g20, t in rows_x:
            src[tk] = list(zip(t[-len(nn):], [v or 0 for v in nn]))
    if not src:
        return
    gmax = max(v[-1][0] for v in src.values() if v)
    snap = chup_cuoi_phien()
    if snap and snap["ngay"] > gmax:
        for tk, v in src.items():
            if v and v[-1][0] == gmax:
                x = float(snap["nn"].get(tk) or 0); v.append((snap["ngay"], x, x, None))
        print("khoi_ngoai_map: thêm phiên %s từ bản chụp %s" % (snap["ngay"], snap.get("gio"))); gmax = snap["ngay"]
    pg = {}
    try:
        pg, VAL = gia_cung_phien(gmax, src); bo = 0; gv = {str(i)[:10]: r for i, r in VAL.iloc[-25:].iterrows()}
        for tk, v in src.items():      # phiên chưa tách mà mua hoặc bán vượt cả GTGD khớp lệnh thì chắc chắn là thỏa thuận: bỏ khỏi tổng khớp lệnh
            for i in range(max(0, len(v) - 20), len(v)):
                x = v[i]
                if len(x) > 3 and x[3] is not None and x[0] in gv and tk in gv[x[0]].index and x[3] > gv[x[0]][tk]:
                    v[i] = (x[0], 0.0, x[2], None); bo += 1
        print("khoi_ngoai_map: giá cùng phiên %d mã, bỏ %d phiên thỏa thuận" % (len(pg), bo))
    except Exception as e:
        print("khoi_ngoai_map: không có giá cùng phiên:", str(e)[:100])
    m = {}
    for tk, v in src.items():
        if not v or v[-1][0] != gmax or len(v) < 20:
            continue                       # mã ngừng giao dịch hoặc thiếu dữ liệu
        n = [x[1] for x in v]; gp = [x[2] if len(x) > 2 else x[1] for x in v]
        m[tk] = [round(n[-1], 1), round(sum(n[-10:]), 1), round(sum(n[-20:]), 1), round(gp[-1], 1)]
    out = {"ngay": gmax, "don_vi": "tỷ đồng, khớp lệnh; cột: 1, 10, 20 phiên, 1 phiên gồm thỏa thuận", "map": m, "pg": {k: pg[k] for k in m if k in pg}}
    p = os.path.join(HERE, "dash_out", "khoi_ngoai_map.json")
    os.makedirs(os.path.dirname(p), exist_ok=True)
    json.dump(out, open(p, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print("khoi_ngoai_map: %d mã, đến %s" % (len(m), gmax))


def main():
    ds = {}
    try:
        for r in json.load(open(os.path.join(CH, "_ds.json"), encoding="utf8")):
            ds[r[0]] = (r[1], r[2])
    except Exception:
        pass
    rows, ngay = [], ""
    for f in glob.glob(os.path.join(CH, "x", "*.json")):
        tk = os.path.basename(f)[:-5]
        try:
            j = json.load(open(f, encoding="utf8"))
        except Exception:
            continue
        nn, gt, t = j.get("nn") or [], j.get("gt") or [], j.get("t") or []
        if len(nn) < 25 or len(gt) < 25 or not any(nn[-60:]):
            continue
        g20 = sum(v or 0 for v in gt[-20:]) / 20
        if g20 < 10:
            continue
        ngay = max(ngay, t[-1]) if t else ngay
        rows.append((tk, nn, gt, g20, t))
    out = {"ngay": ngay, "n_ma": len(rows), "don_vi": "tỷ đồng", "cua_so": {}}
    for N in (5, 10, 20):
        items = []
        for tk, nn, gt, g20, _t in rows:
            seg = [v or 0 for v in nn[-N:]]
            s = sum(seg)
            gts = sum(v or 0 for v in gt[-N:])
            items.append({"ma": tk, "ten": ds.get(tk, ("", ""))[0], "nganh": ds.get(tk, ("", ""))[1], "rong": round(s, 1),
                          "pct_gtgd": round(s / gts * 100, 1) if gts else 0, "so_phien_mua": sum(1 for v in seg if v > 0)})
        mua = sorted([x for x in items if x["rong"] > 0], key=lambda x: -x["rong"])[:TOP]
        ban = sorted([x for x in items if x["rong"] < 0], key=lambda x: x["rong"])[:TOP]
        out["cua_so"][str(N)] = {"tong_rong": round(sum(x["rong"] for x in items), 1), "mua": mua, "ban": ban}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
    print("khoi_ngoai_top: %d mã, đến %s" % (len(rows), ngay))
    try:
        ghi_map(rows)
    except Exception as e:
        print("khoi_ngoai_map: lỗi", e)


if __name__ == "__main__":
    main()
