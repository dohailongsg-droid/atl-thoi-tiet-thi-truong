"""gia_dong.py — Giá đóng cửa 90 phiên gần nhất của mọi mã (và chỉ số) -> state/gia_dong.json, để lịch "Chấm điểm nhật ký tư vấn" đọc từ GitHub.
Chạy sau chart_data.py và chi_so_them.py. Định dạng: {"ngay": phiên mới nhất, "d": [ngày…], "c": {"MÃ": [giá theo d, null nếu không có]}}. Cổ phiếu: nghìn đồng (giá điều chỉnh); chỉ số: điểm."""
import glob, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
P = {}
for f in glob.glob(os.path.join(HERE, "..", "site", "data", "chart", "*.json")):
    ma = os.path.basename(f)[:-5]
    if ma.startswith("_"):
        continue
    try:
        x = json.load(open(f, encoding="utf-8"))
        P[ma] = dict(zip(x["t"][-90:], x["c"][-90:]))
    except Exception as e:
        print("gia_dong:", ma, type(e).__name__)
if len(P) < 100 or "VNINDEX" not in P:
    raise SystemExit("gia_dong: thiếu dữ liệu (%d mã), giữ file cũ" % len(P))
d = sorted(P["VNINDEX"])
out = {"ngay": d[-1], "d": d, "c": {m: [P[m].get(t) for t in d] for m in sorted(P)}}
f = os.path.join(HERE, "state", "gia_dong.json")
json.dump(out, open(f + ".tam", "w", encoding="utf-8"), separators=(",", ":")); os.replace(f + ".tam", f)
print("gia_dong: %d mã, đến %s, %d KB" % (len(P), d[-1], os.path.getsize(f) // 1024))
