"""Mục Quỹ quốc tế (tab Quỹ & Tổ chức): đọc 6 tab QQT_* của Sheet công khai, chỉ lấy kỳ mới nhất đã duyệt đủ, ghi site/data/quy_qt.json.
Sheet lỗi, thiếu cột hoặc sai giá trị thì giữ bản đã duyệt lượt trước (state/quy_qt.json). Không ghi cột nguồn ra trang."""
import csv, io, json, os, re, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
SH = "https://docs.google.com/spreadsheets/d/1S5oWd3ntaJzK8PpnFhe2uBz8Y2J_x0RdBdfIlymh-XI/gviz/tq?tqx=out:csv&headers=1&sheet="
ST, RA = os.path.join(HERE, "state", "quy_qt.json"), os.path.join(HERE, "..", "site", "data", "quy_qt.json")
COT = {
    "QQT_quan_diem": "ky to_chuc ngay_quan_diem loai viet_nam asean cp_moi_noi my ua_thich than_trong vi_sao lo_nhat voi_viet_nam nguon muc_nguon trang_thai",
    "QQT_chu_de": "ky chu_de ai_noi duoc_loi bi_thiet nhin_lai_qua_khu co_so nguon trang_thai ly_do",
    "QQT_nhan_dinh": "ky ngay_cap_nhat ket_luan thich ngai muc_chu_y goc_nhin ngoai_ban_rong_nam moc_mua_ke_tiep trang_thai",
    "QQT_doi_chieu": "ngay_noi ai_noi ho_noi han_kiem thuc_te ket_qua trang_thai",
    "QQT_the_gioi": "ky ho_chon noi vi_sao voi_viet_nam tac_dong nguon trang_thai",
    "QQT_dieu_kien": "ky viec giai_thich tinh_trang trang_thai",
}
BO = ("nguon", "muc_nguon", "trang_thai", "ky")
GT = {"", "Tăng", "Trung lập", "Chọn lọc", "Hạ"}

def doc(tab):
    thu = os.environ.get("ATL_QQT_DIR")   # để thử khi không có mạng
    if thu: van = open(os.path.join(thu, tab + ".csv"), encoding="utf-8").read()
    else:
        with urllib.request.urlopen(urllib.request.Request(SH + tab, headers={"User-Agent": "Mozilla/5.0"}), timeout=40) as r: van = r.read().decode("utf-8")
    R = list(csv.reader(io.StringIO(van))); cot = COT[tab].split()
    if not R or [x.strip() for x in R[0][:len(cot)]] != cot: raise ValueError(tab + ": sai tiêu đề cột")   # thiếu tab thì Google trả tab đầu tiên
    return [dict(zip(cot, [x.strip() for x in d] + [""] * len(cot))) for d in R[1:] if any(d)]

def ngay(s): return bool(re.fullmatch(r"20\d\d-\d\d-\d\d", s))

def lay():
    T = {t: doc(t) for t in COT}; ok = lambda d: d["trang_thai"] == "Đã duyệt"
    for ky in sorted({d["ky"] for d in T["QQT_nhan_dinh"] if ok(d)}, reverse=True):
        G = {t: [d for d in T[t] if d["ky"] == ky] for t in COT if t != "QQT_doi_chieu"}
        loi = [t for t, v in G.items() if not v or not all(ok(d) for d in v)]
        Q, N = G["QQT_quan_diem"], G["QQT_nhan_dinh"]
        if len(Q) < 5 or any(d[c] not in GT for d in Q for c in ("viet_nam", "asean", "cp_moi_noi", "my")) or not all(ngay(d["ngay_quan_diem"]) for d in Q): loi.append("quan điểm sai định dạng")
        if N and not (ngay(N[-1]["ngay_cap_nhat"]) and N[-1]["ket_luan"]): loi.append("nhận định thiếu")
        if loi: print("quy_qt: bỏ kỳ", ky, loi); continue
        s = lambda d: {k: v for k, v in d.items() if k not in BO}
        CD = []
        for d in G["QQT_chu_de"]:
            x = s(d); x["ly_do"] = {m[1]: m[2].strip() for m in (re.match(r"\s*([A-Z0-9]{3}):\s*(.+)", p, re.S) for p in d["ly_do"].split("|")) if m}
            for c in ("duoc_loi", "bi_thiet"): x[c] = re.findall(r"\b[A-Z0-9]{3}\b", d[c])
            CD.append(x)
        return {"ky": ky, "nhan_dinh": s(N[-1]), "chu_de": CD, "quy": [s(d) for d in Q], "the_gioi": [s(d) for d in G["QQT_the_gioi"]], "dieu_kien": [s(d) for d in G["QQT_dieu_kien"]],
                "doi_chieu": [s(d) for d in T["QQT_doi_chieu"] if ok(d)][-6:]}

if __name__ == "__main__":
    J = None
    try: J = lay()
    except Exception as e: print("quy_qt: không đọc được Sheet:", type(e).__name__, str(e)[:120])
    if not J:
        try: J = json.load(open(ST, encoding="utf-8")); print("quy_qt: dùng bản đã duyệt lượt trước")
        except Exception: sys.exit("quy_qt: chưa có bản nào")
    for f in (ST, RA):
        os.makedirs(os.path.dirname(f), exist_ok=True)
        with open(f, "w", encoding="utf-8") as h: json.dump(J, h, ensure_ascii=False)
    print("quy_qt: kỳ", J["ky"], len(J["quy"]), "tổ chức")
