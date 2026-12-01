"""midf_tuan.py — tải báo cáo "Weekly Fund Flow" của MIDF/MBSB Research (8 thị trường châu Á, USD triệu) bằng máy chạy GitHub Actions.

Thay cho tác vụ định kỳ trên cloud (bị chặn midf.com.my nên chưa từng ghi được số châu Á).
GIAI ĐOẠN 1 (hiện tại, an toàn): chỉ tải PDF, rút chữ + bảng ra pipeline/state/midf/<ngày thứ Sáu>.txt và in log.
  Các dòng có tên thị trường kèm số được lưu ở .json để đối chiếu với PDF. KHÔNG ghi gì vào số liệu của web.
GIAI ĐOẠN 2: sau khi đối chiếu bố cục thật, đặt MIDF_GHI=1 (hoặc chuyển hàm doc_so() cho chạy mặc định) để ghi
  pipeline/state/midf_tuan.csv (cùng định dạng von_ngoai_tay.csv) — dong_von_ngoai.py sẽ đọc file này.
Mỗi bước lỗi riêng, không làm dừng pipeline. Không có PDF mới thì thoát ngay (idempotent, chạy nhiều lần/ngày không sao)."""
import datetime, io, json, os, re, sys, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, "state", "midf")
CSV = os.path.join(HERE, "state", "midf_tuan.csv")
BASE = "https://www.midf.com.my/sites/corporate/files/%s/weekly_fund_flow-week_ended_%d_%s-mbsbr-%s%s.pdf"
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36", "Accept": "application/pdf,*/*"}
THI_TRUONG = [("IN", "India"), ("ID", "Indonesia"), ("KR", "Korea"), ("MY", "Malaysia"),
              ("PH", "Philippines"), ("TW", "Taiwan"), ("TH", "Thailand"), ("VN", "Vietnam")]
SO = re.compile(r"\(?-?\d[\d,]*\.?\d*\)?")


def vai_thu_sau(n=4, today=None):
    d = today or datetime.date.today()
    while d.weekday() != 4:
        d -= datetime.timedelta(days=1)
    return [d - datetime.timedelta(days=7 * k) for k in range(n)]


def duong_dan(f):
    """Các URL có thể có cho tuần kết thúc thứ Sáu f (phát hành thứ Hai/Ba/Tư sau đó)."""
    out = []
    thang = f.strftime("%B").lower()
    for off in (3, 4, 5):
        m = f + datetime.timedelta(days=off)
        for folder in dict.fromkeys([m.strftime("%Y-%m"), f.strftime("%Y-%m")]):
            for suf in ("", "_0"):
                out.append(BASE % (folder, f.day, thang, m.strftime("%d%m%y"), suf))
    return out


def tai(url):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=25) as r:
            b = r.read()
        return (200, b)
    except urllib.error.HTTPError as e:
        return (e.code, None)
    except Exception as e:
        return (str(e)[:60], None)


def doc_pdf(b):
    import pdfplumber
    txt, bang = [], []
    with pdfplumber.open(io.BytesIO(b)) as pdf:
        for i, p in enumerate(pdf.pages[:4]):
            txt.append("=== trang %d ===\n%s" % (i + 1, p.extract_text() or ""))
            for t in p.extract_tables() or []:
                bang.append("--- bảng (trang %d) ---\n%s" % (i + 1, "\n".join(" | ".join((c or "").replace("\n", " ") for c in row) for row in t)))
    return "\n".join(txt) + "\n\n" + "\n".join(bang)


def doc_so(van_ban):
    """Gom các dòng bắt đầu bằng tên thị trường + các số trong dòng (chưa gán cột — chờ đối chiếu bố cục thật)."""
    kq = {ma: [] for ma, _ in THI_TRUONG}
    for ln in van_ban.splitlines():
        s = ln.strip().strip("|").strip()
        for ma, ten in THI_TRUONG:
            if re.match(r"^(South\s+)?%s\b" % ten, s, re.I):
                nums = []
                for x in SO.findall(s[len(ten):]):
                    neg = x.startswith("(") or x.startswith("-")
                    v = x.strip("()-").replace(",", "")
                    if v and v.replace(".", "", 1).isdigit():
                        nums.append(-float(v) if neg else float(v))
                if nums:
                    kq[ma].append(dict(dong=s[:160], so=nums))
    return kq


def main():
    os.makedirs(DIR, exist_ok=True)
    moi = 0
    for f in vai_thu_sau():
        if os.path.exists(os.path.join(DIR, f.isoformat() + ".txt")):
            continue
        ma_loi = {}; b = None; dung = None
        for u in duong_dan(f):
            code, b = tai(u)
            ma_loi[code] = ma_loi.get(code, 0) + 1
            if b and b[:4] == b"%PDF":
                dung = u; break
            b = None
        print("[midf] tuần %s: %s" % (f, ("TÌM THẤY " + dung) if dung else "chưa có (mã trả về: %s)" % ma_loi))
        if not dung:
            continue
        try:
            vb = doc_pdf(b)
        except Exception as e:
            print("[midf] đọc PDF lỗi:", str(e)[:150]); continue
        so = doc_so(vb)
        with open(os.path.join(DIR, f.isoformat() + ".txt"), "w", encoding="utf8") as fh:
            fh.write("URL: %s\n\n%s" % (dung, vb))
        with open(os.path.join(DIR, f.isoformat() + ".json"), "w", encoding="utf8") as fh:
            json.dump(dict(url=dung, tuan=f.isoformat(), dong=so), fh, ensure_ascii=False, indent=1)
        moi += 1
        for ma, ds in so.items():
            print("[midf]   %s: %s" % (ma, "; ".join("%s -> %s" % (d["dong"][:50], d["so"][:8]) for d in ds[:3]) or "không thấy dòng"))
    print("[midf] xong, %d báo cáo mới (giai đoạn 1: chưa ghi vào số liệu web)" % moi)


if __name__ == "__main__":
    main()
