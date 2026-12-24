"""ATL Insights: lấy toàn văn báo cáo tuần và tháng từ Sheet công khai, ghi site/data/bao_cao.json cho tab ATL Insights.
Tab Tele_tuan: Tuần | Ngày gửi | Toàn văn. Tab Tele_thang: Tháng | Ngày gửi | Toàn văn. Lỗi mạng thì dùng bản lượt trước (state/bao_cao.json)."""
import csv, io, json, os, re, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
SH = "https://docs.google.com/spreadsheets/d/1S5oWd3ntaJzK8PpnFhe2uBz8Y2J_x0RdBdfIlymh-XI/gviz/tq?tqx=out:csv&sheet="
ST, RA = os.path.join(HERE, "state", "bao_cao.json"), os.path.join(HERE, "..", "site", "data", "bao_cao.json")
def doc(tab, loai):
    with urllib.request.urlopen(urllib.request.Request(SH + tab, headers={"User-Agent": "Mozilla/5.0"}), timeout=40) as r: R = list(csv.reader(io.StringIO(r.read().decode("utf-8"))))
    if not R or len(R[0]) < 3 or "toàn văn" not in R[0][2].lower(): return []      # thiếu tab thì Google trả tab đầu tiên
    ra = []
    for x in R[1:]:
        m = re.match(r"(\d{1,2})/(\d{1,2})/(\d{4})", x[1].strip()) if len(x) >= 3 else None
        if m and len(x[2]) > 400: ra.append({"loai": loai, "ngay": f"{m[3]}-{int(m[2]):02d}-{int(m[1]):02d}", "van": x[2]})
    return ra
try: cu = json.load(open(ST, encoding="utf-8"))
except Exception: cu = []
moi = {(b["loai"], b["ngay"]): b for b in cu}
for tab, loai in (("Tele_tuan", "tuan"), ("Tele_thang", "thang")):
    try:
        for b in doc(tab, loai): moi[(b["loai"], b["ngay"])] = b
    except Exception as e: print(tab, "không đọc được:", type(e).__name__)
D = sorted(moi.values(), key=lambda b: b["ngay"], reverse=True)
if D:
    for f in (ST, RA): os.makedirs(os.path.dirname(f), exist_ok=True); json.dump(D, open(f, "w", encoding="utf-8"), ensure_ascii=False)
print("bao_cao:", len(D), "bài")
