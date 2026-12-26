"""giu_ban_tot.py — máy chạy của GitHub bắt đầu trống, nên khi nguồn lỗi các bước "giữ file cũ" không có file cũ để giữ
và trang mất cả mục (26/12/2026: Vietcap trả lỗi 400, mất phần Định giá). Kho pipeline/ban_tot (actions/cache) giữ bản tốt gần nhất.
  truoc: chép bản tốt vào dash_out trước khi chạy pipeline (các bước đang có sẵn luật giữ file cũ)
  sau  : file thiếu hoặc hụt thì lấy lại bản tốt, file đủ thì lưu làm bản tốt mới
Mỗi file tự ghi ngày số liệu bên trong nên trang vẫn hiện đúng ngày cũ. Bản tốt quá 7 ngày thì không dùng nữa."""
import json, os, shutil, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
KHO, RA, SITE = (os.path.join(HERE, *p) for p in (("ban_tot",), ("dash_out",), ("..", "site", "data")))
HAN = 7 * 86400
# file -> khoá bắt buộc phải có số
CAN = {"dinh_gia_thi_truong": ("pe", "pb", "don_bay", "dong_tien"), "ep_thi_truong": ("ep_all", "chenh_tpcp", "nganh"), "ap_luc_tien_te": ("bang",),
       "khoi_ngoai_phien": ("tong",), "khoi_ngoai_top": ("n_ma",), "su_kien": ("ma",), "tai_san_nhe": (), "tien_cho": ("tien",), "vin_loai_tru": ()}


def doc(p):
    try:
        with open(p, encoding="utf8") as f:
            return json.load(f)
    except Exception:
        return None


def du(p, khoa):
    d = doc(p)
    return bool(d) and (not khoa or isinstance(d, dict) and all(d.get(k) for k in khoa))


def moc():
    return doc(os.path.join(KHO, "moc.json")) or {}


def con_han(f, m):
    return os.path.exists(os.path.join(KHO, f)) and time.time() - m.get(f, 0) < HAN


def truoc():
    os.makedirs(RA, exist_ok=True)
    m = moc()
    for k in CAN:
        f = k + ".json"
        if con_han(f, m) and not os.path.exists(os.path.join(RA, f)):
            shutil.copy(os.path.join(KHO, f), os.path.join(RA, f))
            print("giu_ban_tot: đặt sẵn", f)


def sau():
    os.makedirs(KHO, exist_ok=True)
    m = moc()
    for k, khoa in CAN.items():
        f = k + ".json"
        s, t = os.path.join(SITE, f), os.path.join(KHO, f)
        if du(s, khoa):
            moi = open(s, "rb").read()
            if not os.path.exists(t) or open(t, "rb").read() != moi:   # y hệt bản cũ thì giữ nguyên mốc giờ, để hết hạn đúng lúc
                shutil.copy(s, t)
                m[f] = time.time()
        elif con_han(f, m):
            shutil.copy(t, s)
            print("giu_ban_tot: %s thiếu số, dùng bản %.0f giờ trước" % (f, (time.time() - m[f]) / 3600))
        else:
            print("giu_ban_tot: %s THIẾU SỐ, không có bản tốt để thay" % f)
    with open(os.path.join(KHO, "moc.json"), "w") as g:
        json.dump(m, g)


if __name__ == "__main__":
    {"truoc": truoc, "sau": sau}[sys.argv[1]]()
