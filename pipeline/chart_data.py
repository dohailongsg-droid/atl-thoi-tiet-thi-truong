"""chart_data.py — Dữ liệu cho tab "Đồ thị": nến ngày từng mã HOSE + VN-Index -> ../site/data/chart/<MÃ>.json và _ds.json.
Nguồn: vn_prices_chart.csv.gz (giá Vietcap đã điều chỉnh, ~10 năm, tải trong run_all.sh ngay trước bước này); nếu file đó thiếu hoặc lỗi thì dùng vn_prices_long.csv.gz (620 phiên). Giá mã đổi sang nghìn đồng; VNINDEX giữ điểm.
Mỗi file tối đa 2520 phiên gần nhất (~10 năm), định dạng mảng song song: {"t":[ngày],"o","h","l","c","v"}. Lỗi không làm dừng pipeline."""
import csv, json, os, sys
import pandas as pd

HERE = os.path.dirname(os.path.abspath(__file__))
PX_LONG = os.path.join(HERE, "vn_prices_long.csv.gz")
PX_CHART = os.path.join(HERE, "vn_prices_chart.csv.gz")   # ~10 năm, chỉ dùng cho Đồ thị (các bước khác vẫn dùng 620 phiên)
PX = PX_CHART if os.path.exists(PX_CHART) else PX_LONG
SEC = os.path.join(HERE, "hose_sectors.csv")
PX2 = os.path.join(HERE, "vn_prices_ngoai.csv.gz")   # mã HNX/UPCoM thanh khoản lớn (ma_ngoai.py)
SEC2 = os.path.join(HERE, "ngoai_sectors.csv")
OUT = os.path.join(HERE, "..", "site", "data", "chart")
N = 2520


def main():
    df = pd.read_csv(PX)
    try:
        if os.path.exists(PX2):
            d2 = pd.read_csv(PX2)
            d2 = d2[(d2["symbol"] != "VNINDEX") & ~d2["symbol"].isin(set(df["symbol"]))]
            df = pd.concat([df, d2], ignore_index=True)
    except Exception as e:
        print("chart_data: bỏ qua mã HNX/UPCoM:", e, file=sys.stderr)
    df = df.dropna(subset=["o", "h", "l", "c"]).sort_values(["symbol", "date"])
    try:      # nến đứng giá chèn cho hai phiên chuyển sàn 24-25/12: chỉ dùng để tính, không vẽ
        import gia_nguon as gn
        df = df[~(df["symbol"].isin(gn.CS) & df["date"].astype(str).str[:10].isin(gn.NGHI) & (df["v"].fillna(0) == 0))]
    except Exception as e:
        print("chart_data:", e, file=sys.stderr)
    os.makedirs(OUT, exist_ok=True)
    ten = {}
    try:
        import gia_nguon as gn
        for r in gn.doc_nganh():
            if r["symbol"] not in gn.CS or gn.da_chuyen():
                ten[r["symbol"]] = [r.get("organShortName") or "", r.get("nganh") or ""]
    except Exception as e:
        print("chart_data: không đọc được hose_sectors.csv:", e, file=sys.stderr)
    try:
        if os.path.exists(SEC2):
            with open(SEC2, encoding="utf-8") as f:
                for r in csv.DictReader(f):
                    ten.setdefault(r["symbol"], [r.get("organShortName") or "", ((r.get("nganh") or "") + " · " + (r.get("san") or "")).strip(" ·")])
    except Exception as e:
        print("chart_data: không đọc được ngoai_sectors.csv:", e, file=sys.stderr)
    ds, n = [], 0
    for sym, g in df.groupby("symbol"):
        g = g.tail(N)
        if len(g) < 20:
            continue
        k = 1.0 if sym == "VNINDEX" else 1000.0
        d = {"t": g["date"].tolist(),
             "o": [round(x / k, 2) for x in g["o"]], "h": [round(x / k, 2) for x in g["h"]],
             "l": [round(x / k, 2) for x in g["l"]], "c": [round(x / k, 2) for x in g["c"]],
             "v": [int(x) if x == x else 0 for x in g["v"]]}
        with open(os.path.join(OUT, sym + ".json"), "w", encoding="utf-8") as f:
            json.dump(d, f, separators=(",", ":"))
        nm = ["Chỉ số VN-Index", "Thị trường"] if sym == "VNINDEX" else ten.get(sym, ["", ""])
        ds.append([sym] + nm)
        n += 1
    ds.sort(key=lambda x: (x[0] != "VNINDEX", x[0]))
    with open(os.path.join(OUT, "_ds.json"), "w", encoding="utf-8") as f:
        json.dump(ds, f, ensure_ascii=False, separators=(",", ":"))
    print("chart_data: %d mã, phiên cuối %s" % (n, df["date"].max()))


if __name__ == "__main__":
    main()
    try:
        import chi_so_them
        chi_so_them.main()
    except Exception as e:
        print("chi_so_them lỗi, bỏ qua:", e, file=sys.stderr)
    try:
        import chi_so_the_gioi
        chi_so_the_gioi.main()
    except Exception as e:
        print("chi_so_the_gioi lỗi, bỏ qua:", e, file=sys.stderr)
    try:
        import macro_tg
        macro_tg.main()
    except Exception as e:
        print("macro_tg lỗi, bỏ qua:", e, file=sys.stderr)
    try:
        import gio_data
        gio_data.main()
    except Exception as e:
        print("gio_data lỗi, bỏ qua:", e, file=sys.stderr)
    try:
        import chi_bao_phu
        chi_bao_phu.main()
    except Exception as e:
        print("chi_bao_phu lỗi, bỏ qua:", e, file=sys.stderr)
