"""Bot nhóm Telegram ATL. Mỗi lần chạy: đọc số liệu của trang, so với sổ đã gửi, chỉ gửi phần chưa gửi (chạy lại bao nhiêu lần cũng không trùng).
  python3 pipeline/bot.py          gửi những gì đến hạn: sáng, điểm bán cuối phiên, tổng kết phiên, mua/bán từng mã, đổi tỷ trọng, vĩ mô, tuần
  python3 pipeline/bot.py nhom     nhắn mã số các nhóm vừa thêm bot (24 giờ gần nhất) vào khung chat đang dùng
  python3 pipeline/bot.py loi      báo lượt cập nhật số liệu bị hỏng (mỗi ngày tối đa 1 tin)
Sổ đã gửi: $BOT_STATE (mặc định bot_state/tele.json, workflow lưu ở nhánh "bot"), ghi ngay sau từng tin.
Môi trường: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID; thử: DRY=1 (in, không gửi), BOT_DATA=<thư mục data>, BOT_LIVE=<file>, ATL_FAKE_NOW=2026-12-23T16:10."""
import csv, datetime as dt, hashlib, html, io, json, os, re, subprocess, sys, time, urllib.parse, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.environ.get("SITE_URL", "https://atl-view-k7q2x.pages.dev").rstrip("/")
LIVE = "https://raw.githubusercontent.com/dohailongsg-droid/atl-thoi-tiet-thi-truong/live/trong_phien.json"
TUAN = os.environ.get("BOT_TUAN_URL", "https://docs.google.com/spreadsheets/d/1S5oWd3ntaJzK8PpnFhe2uBz8Y2J_x0RdBdfIlymh-XI/gviz/tq?tqx=out:csv&sheet=Tele_tuan")
ST = os.environ.get("BOT_STATE", os.path.join(HERE, "..", "bot_state", "tele.json"))
DRY = os.environ.get("DRY") == "1"
TOK = re.sub(r"\s", "", os.environ.get("TELEGRAM_BOT_TOKEN", "")); CID = re.sub(r"\s", "", os.environ.get("TELEGRAM_CHAT_ID", ""))
_f = os.environ.get("ATL_FAKE_NOW")
NOW = dt.datetime.fromisoformat(_f) if _f else dt.datetime.now(dt.timezone.utc).replace(tzinfo=None) + dt.timedelta(hours=7)
NAY, HM, THU = NOW.date().isoformat(), NOW.hour * 100 + NOW.minute, NOW.isoweekday()
NGHI_LE = {"01-01", "04-30", "05-01", "09-02"}; NGHI_NGAY = {"2027-04-16", "2028-04-04"}      # Giỗ Tổ; ngày nghỉ bù và ngày kề 2/9 thêm khi HOSE công bố
TET = [("2027-01-28", "2027-02-19"), ("2028-01-17", "2028-02-08")]   # quanh Tết: chờ có phiên thật mới gửi tin sáng
MUA = {1: ("Nghỉ đông", "30–50%, đề xuất khoảng 40%", 40), 2: ("Giáp hạt", "30–50%, đề xuất khoảng 40%", 40), 7: ("Đầu xuân", "30–50%, đề xuất khoảng 40%", 40), 3: ("Ra hoa", "50–70%, đề xuất khoảng 60%", 60), 4: ("Đầu hạ", "80–100%, đề xuất khoảng 90%, không vay ký quỹ", 90), 5: ("Đầu thu", "giữ nguyên, không mua thêm", 90), 6: ("Cuối thu", "hạ về khoảng 40%", 40)}
Y_MUA = {1: "Thị trường lạnh, chỉ mua phần nhỏ.", 2: "Thị trường lưỡng lự, dễ mua sai.", 7: "Thị trường mới ấm lên, đáy chưa được xác nhận.", 3: "Dòng tiền lan ra nhiều nhóm.", 4: "Thị trường khoẻ, giữ cổ phiếu là chính.", 5: "Thị trường nóng, giữ chứ không mua thêm.", 6: "Thị trường quá nóng, chốt lời từng phần."}
KC = "<i>Tham khảo, không phải khuyến nghị đầu tư chính thức.</i>"

# ---------- công cụ ----------
e = lambda s: html.escape(str(s), quote=False)
def so(x, k=1):
    s = f"{abs(x):,.{k}f}".replace(",", "_").replace(".", ",").replace("_", "."); return ("−" if x < 0 and float(f"{abs(x):.{k}f}") else "") + s
gia = lambda x: so(float(x), 1 if float(x) >= 20 else 2)
pt = lambda x, k=1: ("+" if x > 0 else "") + so(x, k) + "%"
dm = lambda d: f"{int(d[8:10])}/{int(d[5:7])}"
def flt(x):
    try: return float(x)
    except Exception: return None
def tai(u):
    for i in range(3):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0", "Cache-Control": "no-cache", **({"x-atl-may": os.environ["ATL_MAY"]} if os.environ.get("ATL_MAY") and u.startswith(WEB + "/") else {})}), timeout=40).read().decode("utf-8")
        except Exception as x: loi = x; time.sleep(0 if DRY else 3)
    print("Không tải được", u.split("?")[0].rsplit("/", 1)[-1], type(loi).__name__); return None
def du(ten):
    p = os.environ.get("BOT_DATA")
    try: return json.load(open(os.path.join(p, ten + ".json"), encoding="utf-8")) if p else json.loads(tai(f"{WEB}/data/{ten}.json?t={int(time.time())}"))
    except Exception: return None
def live():
    p = os.environ.get("BOT_LIVE")
    try: return json.load(open(p, encoding="utf-8")) if p else json.loads(tai(LIVE + f"?t={int(time.time())}"))
    except Exception: return {}

# ---------- sổ và gửi ----------
MOI = not os.path.exists(ST)
S = {} if MOI else json.load(open(ST, encoding="utf-8"))     # sổ hỏng thì dừng ở đây, không gửi lại từ đầu
_ph = hashlib.sha256(CID.encode()).hexdigest()[:10] if CID else None
if _ph and S.get("phong") not in (None, _ph): S, MOI = {}, True        # đổi sang nhóm khác: mở sổ mới, gửi lại từ phiên gần nhất
if _ph: S["phong"] = _ph
S.setdefault("gui", {}); S.setdefault("lenh", {}); S.setdefault("moc", {})
def luu():
    if len(S["gui"]) > 900: S["gui"] = dict(sorted(S["gui"].items(), key=lambda z: z[1].get("luc", ""))[-600:])
    os.makedirs(os.path.dirname(os.path.abspath(ST)), exist_ok=True); json.dump(S, open(ST + ".tmp", "w", encoding="utf-8"), ensure_ascii=False, indent=0); os.replace(ST + ".tmp", ST)
def api(ham, **kw):
    global CID
    if DRY: print(f"--- {ham}" + (f" (trả lời tin {kw.get('reply_to_message_id')})" if kw.get("reply_to_message_id") else "") + (f" (sửa tin {kw.get('message_id')})" if ham == "editMessageText" else "") + "\n" + re.sub(r"</?[bi]>", "", kw.get("text", "")) + "\n"); S["thu"] = S.get("thu", 100) + 1; return {"message_id": S["thu"]}
    if not (TOK and CID): return None
    for i in range(3):
        kw["chat_id"] = CID; d = urllib.parse.urlencode({k: v for k, v in kw.items() if v is not None}).encode()
        try: return json.loads(urllib.request.urlopen(f"https://api.telegram.org/bot{TOK}/{ham}", data=d, timeout=30).read())["result"]
        except urllib.error.HTTPError as x:
            t = x.read().decode("utf-8", "replace")
            if x.code == 429: time.sleep(min(60, int((re.search(r'"retry_after":(\d+)', t) or [0, 5])[1]) + 1)); continue
            m = re.search(r'"migrate_to_chat_id":(-?\d+)', t)
            if m: CID = m[1]; print("Nhóm đã được Telegram nâng cấp, dùng mã mới."); continue
            if "not modified" in t: return {"message_id": kw.get("message_id")}
            print("Telegram", ham, x.code, (re.search(r'"description":"([^"]+)"', t) or [0, ""])[1]); return None
        except Exception as x: print("Telegram", ham, type(x).__name__); return None      # hết giờ chờ: không gửi lại ngay để tránh trùng
def gui(khoa, txt, tra_loi=None):
    if khoa in S["gui"]: return S["gui"][khoa].get("id")
    if not DRY and not (TOK and CID): print("Chưa cấu hình Telegram"); return None
    r = api("sendMessage", text=txt[:4090], parse_mode="HTML", disable_web_page_preview="true", reply_to_message_id=tra_loi, allow_sending_without_reply="true" if tra_loi else None, disable_notification="true" if (HM >= 2200 or HM < 700) else None)
    if not r: return None
    S["gui"][khoa] = {"id": r["message_id"], "luc": NOW.isoformat()[:16]}; luu(); print("Đã gửi:", khoa)
    if not DRY: time.sleep(1.2)
    return r["message_id"]
def danh_dau(khoa): S["gui"].setdefault(khoa, {"luc": NOW.isoformat()[:16]})
def sua(mid, txt): return api("editMessageText", message_id=mid, text=txt[:4090], parse_mode="HTML", disable_web_page_preview="true")

# ---------- tìm mã nhóm ----------
if len(sys.argv) > 1 and sys.argv[1] == "nhom":
    N = {}
    for u in api("getUpdates", timeout=0, limit=100) or []:
        for v in u.values():
            c = v.get("chat") if isinstance(v, dict) else None
            if c and c.get("type") in ("group", "supergroup", "channel"):
                if v.get("migrate_to_chat_id"): N.pop(c["id"], None); N[v["migrate_to_chat_id"]] = c.get("title"); continue
                if (v.get("new_chat_member") or {}).get("status") in ("left", "kicked"): N.pop(c["id"], None); continue
                N[c["id"]] = c.get("title")
    api("sendMessage", parse_mode="HTML", text="<b>Mã nhóm</b>\n" + "\n".join(f"{e(t)}: <code>{i}</code>" for i, t in N.items()) + "\n\nBấm vào mã để chép, dán vào TELEGRAM_CHAT_ID trên GitHub." if N else "Chưa thấy nhóm nào. Hãy nhắn /start trong nhóm có bot rồi chạy lại.")
    print("Đã nhắn mã của", len(N), "nhóm vào khung chat đang dùng."); sys.exit(0)

# ---------- lượt hỏng ----------
if len(sys.argv) > 1 and sys.argv[1] == "loi":
    if f"phien|{NAY}" not in S["gui"]: gui(f"loi|{NAY}", "⚠️ Số liệu hôm nay chưa cập nhật được. Bot sẽ thử lại ở lượt sau.")
    sys.exit(0)

# ---------- số liệu ----------
nk, hn, ls = du("nhiet_ke"), du("hom_nay"), du("lich_su_loc")
if not nk or hn is None or ls is None: print("Chưa có số liệu trang, dừng."); sys.exit(0)
ld = du("lenh_dai") or []; met = du("met") or {"moi": [], "giu": [], "xong": [], "nghi": None}; che = (du("che_do_bao") or [{}])[0]; LV = live() or {}
cu, tr = nk[-1], nk[-2]; NG = cu["ngay"]; vung = int(cu["vung"]); tt = MUA.get(vung, MUA[2])
if vung == 7 and (cu.get("tb7") or 50) < 45: Y_MUA[7] = "Thị trường đang lạnh lại, chưa vội mua thêm."      # điểm đã rời vùng Đầu xuân nhưng chưa đủ 7 phiên để đổi mùa
giua = bool(che.get("giua_phien")) or (NG == NAY and HM < 1515)
PHIEN_TRUOC = tr["ngay"] if NG == NAY else max(NG, LV["ngay"] if (LV.get("ngay") or "") < NAY and LV.get("ngay") else "")      # phiên liền trước hôm nay
def lenh_nay():
    """mọi lệnh hiện có, khoá = nhóm|mã|ngày tín hiệu"""
    o = {}
    for r in hn:
        if r["loai"] not in ("MUA", "ĐANG GIỮ"): continue
        m = r["loai"] == "MUA"; z = vung if m else (1 if "Nghỉ đông" in str(r.get("nhan_thoat")) else 3 if "Mục tiêu 2" in str(r.get("nhan_thoat")) else 2)
        o[f"n|{r['ma']}|{r['ngay_tin_hieu'][:10]}"] = dict(ma=r["ma"], nganh=r.get("nganh"), nhom="n", cho=m, th=r["ngay_tin_hieu"][:10], vao=flt(r.get("gia_mua")) or flt(r.get("gia_khuyen_nghi")), gia=flt(r.get("gia_hien_tai")), lai=flt(r.get("lai_lo_pct")), cl=flt(r.get("cat_lo")),
            mt=flt(r.get("muc_tieu_1") if z in (2, 7) else r.get("muc_tieu_2")), rs=r.get("rs"))
    for r in met["moi"] + met["giu"]:
        o[f"d|{r['ma']}|{r['ngay_tin_hieu']}"] = dict(ma=r["ma"], nganh=r.get("nganh"), nhom="d", cho=not r.get("ngay_mua"), th=r["ngay_tin_hieu"], vao=flt(r.get("gia_mua")) or flt(r.get("gia_khuyen_nghi")), gia=flt(r.get("gia_hien_tai")), lai=flt(r.get("lai_lo_pct")), cl=flt(r.get("cat_lo")), mt=None, hl=flt(r.get("gia_hop_ly")), kieu=r.get("kieu"))
    for r in ld:                                                # chỉ nhóm "Trứng rồng" mới báo mua; "Vé số" chỉ theo dõi
        if r["trang_thai"].startswith("Mới") and str(r.get("loai")).startswith("Trứng") and flt(r.get("gia_tin_hieu")):
            g = flt(r["gia_tin_hieu"]); o[f"l|{r['ma']}|{r['ngay']}"] = dict(ma=r["ma"], nganh=r.get("nganh"), nhom="l", cho=True, th=r["ngay"], vao=g, gia=g, lai=None, cl=max(round(.9 * g, 2), min(flt(r.get("nguong_thoat")) or 0, g)), mt=None); continue
        k_ = f"l|{r['ma']}|{r['ngay']}"; con = r["trang_thai"] == "Đang giữ" or (giua and r["trang_thai"].startswith("Đã bán") and k_ in S["lenh"] and "xong|" + k_ not in S["gui"])      # giữa phiên trang ghi "Đã bán" chỉ là tạm, đóng cửa mới chốt
        if not con or not flt(r.get("gia_mua")): continue
        muc = [x for x in (round(.9 * flt(r["gia_mua"]), 2), flt(r.get("nguong_thoat"))) if x]; g = flt(r.get("gia_hien_tai"))      # cắt lỗ 10% tính theo giá mua, không theo giá tín hiệu
        o[f"l|{r['ma']}|{r['ngay']}"] = dict(ma=r["ma"], nganh=r.get("nganh"), nhom="l", cho=False, th=r["ngay"], vao=flt(r["gia_mua"]), gia=g, lai=flt(r.get("lai_lo")), cl=max(muc) if muc else None, mt=None)
    dem = {}
    for v in o.values(): dem[v["ma"]] = dem.get(v["ma"], 0) + 1
    for v in o.values(): v["ten"] = v["ma"] + (f" (tín hiệu {dm(v['th'])})" if dem[v["ma"]] > 1 else "")      # một mã có hai lệnh thì ghi rõ lệnh nào
    return o
def da_dong():
    o = {}
    for r in ls:
        if str(r["tin_hieu"]).startswith("MUA") and flt(r.get("lai_quy_tac")) is not None: o[f"n|{r['ma']}|{r['ngay'][:10]}"] = (float(r["lai_quy_tac"]), str(r.get("ly_do_thoat") or ""), r.get("ngay_thoat"), flt(r.get("gia_thoat")))
    for r in met["xong"]: o[f"d|{r['ma']}|{r['ngay']}"] = (float(r["lai"]), r["ly_do"], r["ngay_ban"], flt(r.get("gia_ban")))
    for r in ld:                                                # sổ lệnh xu hướng không ghi ngày bán: lấy phiên bot thấy lệnh đóng lần đầu
        k = f"l|{r['ma']}|{r['ngay']}"
        if not str(r["trang_thai"]).startswith("Đã bán") or flt(r.get("lai_lo")) is None: continue
        if giua and k not in S["moc"].get("ban_l", {}): continue      # chưa đóng cửa thì chưa tính là đã bán
        if k in S["lenh"] and k not in S["moc"].setdefault("ban_l", {}): S["moc"]["ban_l"][k] = NG
        o[k] = (float(r["lai_lo"]), r["trang_thai"].split(":", 1)[-1].strip(), S["moc"].get("ban_l", {}).get(k), flt(r.get("gia_hien_tai")))
    return o
L, X = lenh_nay(), da_dong()
TEN = {"n": "ngắn hạn", "d": "trung và dài hạn", "l": "theo xu hướng"}
giu = {k: v for k, v in L.items() if not v["cho"]}; cho = {k: v for k, v in L.items() if v["cho"]}
if not MOI:
    for k in giu:
        if k[0] == "l" and k not in S["lenh"]: S["lenh"][k] = {}; luu()      # vào sổ ngay để không sót khi lệnh đóng trong ngày
SO_LENH = [x.split("|")[1] for x in set(S["lenh"]) | set(L)]      # chụp trước, để lệnh thứ hai của cùng mã vẫn ghi đủ tên khi lệnh đầu đã bán
def ten_lenh(k):
    m = k.split("|"); hai = SO_LENH.count(m[1]) > 1
    return m[1] + (f" (tín hiệu {dm(m[2])})" if hai else "")
def dong_giu(v): return f"{v['ten']} mua {gia(v['vao'])} → {gia(v['gia'])} <b>{pt(v['lai'] or 0)}</b>"

if MOI:                                                         # lần đầu: coi lệnh cũ là đã báo, chỉ báo từ nay về sau
    for k in X: danh_dau("xong|" + k)
    for k in giu: S["lenh"][k] = {}
    S["moc"].update(vung=vung, nghi=met.get("nghi")); luu()

def vi_mo_nay():
    a, l, v = du("ap_luc_tien_te") or {}, (du("lai_suat") or {}).get("hien_tai") or {}, (du("vi_mo_du_bao") or {}).get("hien_tai") or {}
    return dict(m3=l.get("m3"), d_m3=l.get("d_m3"), ap=a.get("vung"), ap_d=a.get("diem"), ky_cpi=v.get("ky_cpi"), cpi=v.get("cpi_yoy"), cpi6=v.get("cpi_6t"), n=v.get("n_xau"), xau=[t for t, c in (("lạm phát", v.get("x_cpi")), ("giá dầu", v.get("x_dau")), ("sản xuất Mỹ", v.get("x_pmi"))) if c], tg=v.get("tg_bat"), tg_up=v.get("tg_up"), tg_gia=v.get("tg_gia"))

def quan_diem(p, dr, tk):
    a = "Giảm điểm nhưng thanh khoản thấp, chưa phải bán tháo." if p <= -.5 and tk < .9 else "Giảm kèm thanh khoản lớn, bên bán đang chủ động." if p <= -.5 and tk >= 1.15 else "Chỉ số giảm, đa số cổ phiếu cũng yếu." if p <= -.5 else \
        "Tăng nhưng thanh khoản thấp, chưa đủ xác nhận hồi phục." if p >= .5 and tk < .9 else "Tăng kèm thanh khoản lớn, tín hiệu tốt." if p >= .5 and tk >= 1.15 and dr >= 55 else "Chỉ số tăng nhờ vài mã lớn, đa số cổ phiếu không theo." if p >= .3 and dr < 45 else "Chỉ số tăng, nhiều cổ phiếu cùng tăng." if p >= .3 else "Thị trường đi ngang, chưa có hướng rõ."
    b = "Thực hiện các lệnh mua mới, không mua đuổi." if cho else "Chưa mua thêm." if vung in (1, 2, 7) else "Không mua đuổi."
    return a + " Tỷ trọng cổ phiếu " + tt[1] + ". " + b

# ---------- 1. sau phiên ----------
def sau_phien():
    tuoi = (NOW.date() - dt.date.fromisoformat(NG)).days
    if giua or not (tuoi == 0 or (tuoi == 1 and HM < 730)): return
    # a) đổi tỷ trọng
    cv = S["moc"].get("vung")
    if cv is not None and cv != vung:
        a, b = MUA.get(cv, MUA[2]), tt; dau = "🔻 <b>HẠ TỶ TRỌNG" if b[2] < a[2] else "🔺 <b>NÂNG TỶ TRỌNG" if b[2] > a[2] else "🌡 <b>ĐỔI MÙA"
        lam = "Bán bớt mã yếu trước để về đúng mức, giữ tiền mặt. Mua mới chỉ nên mua phần nhỏ." if b[2] < a[2] else "Tăng dần theo tín hiệu mua, không mua đuổi." if b[2] > a[2] else "Tỷ trọng chưa đổi."
        if gui(f"vung|{NG}", f"{dau}: " + (f"{e(a[1])} → {e(b[1])}" if a[1] != b[1] else f"{a[0]} → {b[0]}. Tỷ trọng vẫn {e(b[1])}") + f"</b>\n\nVì sao: nhiệt kế thị trường chuyển từ {a[0]} sang {b[0]} (điểm bình quân 7 phiên {so(cu['tb7'])}/100). {Y_MUA[vung]}\nNên làm: {lam}"): S["moc"]["vung"] = vung; luu()
    elif cv is None: S["moc"]["vung"] = vung
    if met.get("nghi") is not None:
        if S["moc"].get("nghi") not in (None, met["nghi"]): gui(f"met|{NG}", "⏸ <b>Nhóm trung và dài hạn: ĐỨNG NGOÀI</b>\nBối cảnh thế giới chuyển xấu. Lệnh đang giữ bán theo điểm bán của từng mã." if met["nghi"] else "▶️ <b>Nhóm trung và dài hạn: SẴN SÀNG MUA</b>\nBối cảnh thế giới đã bớt xấu. Mã mới sẽ báo riêng.")
        S["moc"]["nghi"] = met["nghi"]
    # b) bán: trả lời đúng tin mua, hoặc sửa tin cảnh báo cuối phiên
    for k, (lai, lydo, nb, gb) in X.items():
        if k not in S["lenh"] or "xong|" + k in S["gui"]: continue
        ma = ten_lenh(k); cat = lydo.startswith("Cắt lỗ")
        vs = "Giá thủng mức cắt lỗ, bán theo kỷ luật, không mua bình quân giá xuống." if cat else "Giữ đủ thời gian mà giá chưa tới mục tiêu." if lydo.startswith("Hết") else "Xu hướng không còn thuận lợi." if lydo.startswith(("Macromoku", "Thủng", "Đóng cửa dưới")) else "Giá đã về mục tiêu."
        t = (f"🔴 <b>CẮT LỖ {ma} · {pt(lai)}</b>" if cat else f"{'✅' if lai > 0 else '🔴'} <b>BÁN {ma} · {'lãi' if lai > 0 else 'lỗ'} {pt(lai)}</b>") + (f"\nBán {gia(gb)} ngày {dm(nb)}. " if gb and nb else "\n") + vs
        q = S["lenh"][k]; tam = q.get("tam")
        if tam and tam["ngay"] == nb and sua(tam["id"], t): danh_dau("xong|" + k); luu(); ok = True
        else: ok = gui("xong|" + k, t, q.get("id"))
        if ok: S["lenh"].pop(k, None); luu()
    for k, q in S["lenh"].items():                             # cảnh báo cuối phiên nhưng đóng cửa không chạm: sửa lại tin
        if q.get("tam") and not q["tam"].get("xong") and q["tam"]["ngay"] <= NG:
            sua(q["tam"]["id"], f"↩️ <b>{ten_lenh(k)}: vẫn giữ</b>\n" + (f"Trong phiên {dm(q['tam']['ngay'])} giá chạm điểm bán nhưng đóng cửa không chạm." if q["tam"].get("g") else "Cảnh báo trước đó sai do lỗi số liệu giá.")); q["tam"]["xong"] = 1; luu()
    # c) mua mới
    for nh in ("n", "d", "l"):
        m = [(k, v) for k, v in cho.items() if v["nhom"] == nh and "mua|" + k not in S["gui"] and v["th"] == NG]
        luc = "cuối phiên tới (14:30–14:45)" if nh == "l" else "giá mở cửa phiên tới"
        def dong(v): return f"Mua {luc}, quanh {gia(v['vao'])}" + (f" · bán khi về {gia(v['mt'])}" if v.get("mt") else f" · giá hợp lý {gia(v['hl'])}" if v.get("hl") else "") + f" · cắt lỗ {gia(v['cl'])}"
        if len(m) > 4:
            i = gui(f"muanhom|{nh}|{NG}", f"🟢 <b>MUA {len(m)} MÃ · {TEN[nh]}</b>\n" + "\n".join(f"<b>{v['ma']}</b> {gia(v['vao'])}" + (f" → {gia(v['mt'] or v.get('hl'))}" if v.get("mt") or v.get("hl") else "") + f", cắt lỗ {gia(v['cl'])}" for _, v in m[:25]) + f"\n\nMua {luc}, mỗi mã tối đa 5% tài khoản, không dồn vào một ngành. Tổng cổ phiếu vẫn theo mức " + tt[1] + ".")
            if i:
                for k, _ in m: danh_dau("mua|" + k); S["lenh"][k] = {"id": i}
                luu()
        else:
            for k, v in m:
                ly = (f"Khoẻ hơn {v['rs']}% cổ phiếu trên sàn, vừa chỉnh về vùng giá thấp." if nh == "n" and v.get("rs") else "Giá rẻ so với hiệu quả kinh doanh." if v.get("kieu") == "Rẻ + Hiệu quả" else "Thị trường vừa giảm sâu, cổ phiếu này hồi mạnh hơn số đông." if nh == "l" else "Xu hướng tăng mới hình thành.")
                i = gui("mua|" + k, f"🟢 <b>MUA {v['ma']} · {TEN[nh]}</b>" + (f" ({e(v['nganh'])})" if v.get("nganh") else "") + f"\n{ly}\n{dong(v)}\nTối đa 5% tài khoản.")
                if i: S["lenh"][k] = {"id": i}; luu()
    for k in giu: S["lenh"].setdefault(k, {})
    S["moc"]["cho"] = [[v["ma"], v["vao"], v["cl"], v["nhom"]] for v in cho.values()]; S["moc"]["cho_ngay"] = NG
    # d) vĩ mô
    v, c = vi_mo_nay(), S["moc"].get("vm")
    if c is None: S["moc"]["vm"] = v; luu()
    else:
        D = []
        if v["m3"] and c.get("m3") and abs(v["m3"] - c["m3"]) >= .5: D.append(f"• Lãi suất liên ngân hàng 3 tháng: {so(c['m3'], 2)}% → {so(v['m3'], 2)}%. " + ("Tiền đắt hơn, bất lợi cho chứng khoán và bất động sản." if v["m3"] > c["m3"] else "Tiền rẻ hơn, có lợi cho chứng khoán."))
        if v["ky_cpi"] and c.get("ky_cpi") and v["ky_cpi"] > c["ky_cpi"] and v["cpi"] is not None: D.append(f"• Lạm phát Mỹ tháng {int(v['ky_cpi'][5:7])}: {so(v['cpi'], 2)}%" + (f", bình quân 6 tháng {so(v['cpi6'], 2)}%. " if v.get("cpi6") else ". ") + ("Cao hơn 6 tháng qua, Mỹ khó hạ lãi suất." if v.get("cpi6") and v["cpi"] > v["cpi6"] else "Đang hạ nhiệt."))
        if v["n"] is not None and c.get("n") is not None and v["n"] != c["n"]: D.append(f"• Yếu tố thế giới đang xấu: {c['n']}/3 → {v['n']}/3" + (f" ({', '.join(v['xau'])})." if v["xau"] else "."))
        if v["ap"] and c.get("ap") and v["ap"] != c["ap"]: D.append(f"• Áp lực tiền tệ trong nước: {e(c['ap']).lower()} → {e(v['ap']).lower()}.")
        if v["tg"] is not None and c.get("tg") is not None and v["tg"] != c["tg"]: D.append(f"• Tỷ giá USD/VND: tăng nhanh ({pt(v['tg_up'], 2)} trong 13 tuần), khối ngoại dễ bán ròng." if v["tg"] and v.get("tg_up") else "• Tỷ giá USD/VND đã bớt căng.")
        if D and gui(f"vimo|{NG}", "🌐 <b>VĨ MÔ CÓ THAY ĐỔI</b>\n\n" + "\n".join(D) + f"\n\nTỷ trọng cổ phiếu: {tt[1]}."):
            S["moc"]["vm"] = {**v, "m3": v["m3"] if any("liên ngân hàng" in d for d in D) else c.get("m3")}; luu()
    # e) tổng kết phiên (một tin, có đủ mua bán trong ngày)
    p = (cu["vni"] / tr["vni"] - 1) * 100; g20 = [r["gtgd"] for r in nk[-21:-1] if r.get("gtgd")]; tk = cu["gtgd"] / (sum(g20) / len(g20)) if cu.get("gtgd") and g20 else 1; dr = cu["do_rong"]
    ds_ = LV.get("do_rong") if LV.get("ngay") == NG and NG >= "2026-12-28" else None; D_ = {x: (ds_ or cu).get(x) or 0 for x in ("tang", "giam", "tran", "san")}      # 28/12: 299 mã HNX sang HOSE, đếm toàn sàn cho khớp trang
    gt_ = (LV.get("thanh_khoan") or {}).get("gtgd_ty") if ds_ else None
    T = [f"🌙 <b>TỔNG KẾT PHIÊN · {dm(NG)}</b>", "", f"<b>VN-Index {so(cu['vni'])} ({pt(p, 2)})</b>", f"• {int(D_['tang'])} mã tăng, {int(D_['giam'])} mã giảm" + (f", {int(D_['tran'])} trần" if D_["tran"] else "") + (f", {int(D_['san'])} sàn" if D_["san"] else ""), f"• Thanh khoản {so(gt_ or cu['gtgd'], 0)} tỷ" + (f", bằng {so(tk * 100, 0)}% bình quân 20 phiên" if not ds_ else "")]
    if LV.get("ngay") == NG:
        k = LV.get("khoi_ngoai") or {}
        if k.get("rong_ty") is not None:
            b = k["rong_ty"] < 0; top = (k.get("top_ban") if b else k.get("top_mua")) or []
            T.append(f"• Khối ngoại {'bán' if b else 'mua'} ròng {so(abs(k['rong_ty']), 0)} tỷ" + (f", nhiều nhất {', '.join(x['ma'] for x in top[:3])}" if top else ""))
        ds = (LV.get("tac_dong") or {}).get("ds") or []; ke = sorted([x for x in ds if (x[1] < 0) == (p < 0)], key=lambda x: -abs(x[1]))[:3]
        if ke: T.append(f"• {'Kéo giảm' if p < 0 else 'Kéo tăng'}: " + ", ".join(f"{x[0]} {('+' if x[1] > 0 else '') + so(x[1])} điểm" for x in ke))
    if giu:
        T += ["", "<b>Đang giữ</b>"] + [dong_giu(v) for v in sorted(giu.values(), key=lambda v: -(v["lai"] or 0))[:12]] + ([f"và {len(giu) - 12} mã khác"] if len(giu) > 12 else [])
        gan = [f"{v['ten']} còn {so((v['gia'] / v['cl'] - 1) * 100)}%" for v in giu.values() if v["cl"] and v["gia"] and 0 < v["gia"] / v["cl"] - 1 < .035]
        if gan: T.append("Sát điểm bán: " + ", ".join(gan) + ".")
    if cho: T += ["", "<b>Mua phiên tới:</b> " + ", ".join(v["ma"] for v in list(cho.values())[:15]) + ("…" if len(cho) > 15 else "")]
    T += ["", f"<b>Quan điểm:</b> {quan_diem(p, dr, tk)}", "", KC]; gui(f"phien|{NG}", "\n".join(T))

# ---------- 2. sáng ----------
def sang():
    if THU > 5 or not (730 <= HM < 1030) or NAY[5:] in NGHI_LE or NAY in NGHI_NGAY or f"sang|{NAY}" in S["gui"]: return
    if LV.get("ngay") != NAY and (HM >= 915 or any(a <= NAY <= b for a, b in TET)): return
    tin = du("tin")
    if (not tin or tin.get("ngay") != NAY or tin.get("trang_thai") != "ok") and not DRY:
        try: subprocess.run([sys.executable, os.path.join(HERE, "tin.py")], timeout=240); tin = json.load(open(os.path.join(HERE, "..", "site", "data", "tin.json"), encoding="utf-8"))
        except Exception as x: print("tin.py:", type(x).__name__)
    if tin and (tin.get("ngay") != NAY or tin.get("trang_thai") != "ok"): tin = None
    if not tin and HM < 900: print("Chưa có tin sáng, chờ lượt sau."); return
    T = [f"☀️ <b>TRƯỚC GIỜ GIAO DỊCH · {dm(NAY)}</b>", "", f"<b>Tỷ trọng cổ phiếu: {tt[1]}.</b> {Y_MUA[vung]}"]
    if not giua and NG == PHIEN_TRUOC: C = [[v["ma"], v["vao"], v["cl"], v["nhom"]] for v in cho.values()]
    elif S["moc"].get("cho_ngay") == PHIEN_TRUOC: C = S["moc"].get("cho") or []      # số liệu đã sang phiên mới thì lấy danh sách chốt chiều hôm trước
    else: C = None                                                             # lượt chốt phiên trước bị hỏng: không nhắc lại danh sách cũ
    Cs, Cc = [x for x in C or [] if x[3] != "l"], [x for x in C or [] if x[3] == "l"]
    T += ((["", "<b>Mua ở giá mở cửa</b>"] + [f"{m} quanh {gia(a)}, cắt lỗ {gia(b)} ({TEN[n]})" for m, a, b, n in Cs[:12]] if Cs else []) + (["", "<b>Mua cuối phiên (14:30–14:45)</b>"] + [f"{m} quanh {gia(a)}, cắt lỗ {gia(b)} ({TEN[n]})" for m, a, b, n in Cc[:12]] if Cc else [])) if C else ["Hôm nay không có mã mới, không mua đuổi."] if C is not None else ["Số chốt phiên trước chưa đủ nên chưa có danh sách mua mới. Không mua theo danh sách cũ."]
    gan = [f"{v['ten']} ({'điểm bán' if v['nhom'] == 'l' else 'cắt lỗ'} {gia(v['cl'])})" for v in giu.values() if v["cl"] and v["gia"] and v["gia"] / v["cl"] - 1 < .035]
    if gan: T += ["", "<b>Để ý:</b> " + ", ".join(gan)]
    if tin:
        T += ["", "<b>Tin đáng chú ý</b>"] + [f"{i}. <b>{e(t.get('tieu_de', '').strip())}</b>" + (f"\n{e(t['cau'].strip())}" if t.get("cau") else "") for i, t in enumerate(tin["tieu_diem"][:5], 1)]
        if tin.get("gocnhin"): T += ["", f"<b>Góc nhìn:</b> {e(tin['gocnhin'].strip())}"]
    gui(f"sang|{NAY}", "\n".join(T + ["", KC]))

# ---------- 3. cuối phiên: mã chạm điểm bán (một lần, sau 14:10) ----------
def cuoi_phien():
    if THU > 5 or not (1410 <= HM < 1444) or LV.get("ngay") != NAY: return
    g_ = int(LV["gio"][:2]) * 60 + int(LV["gio"][3:5]); tre = NOW.hour * 60 + NOW.minute - g_
    if tre > 25: print("Số trong phiên cũ", tre, "phút, không báo điểm bán."); return
    try: gd = json.load(open(os.path.join(HERE, "state", "gia_dong.json"), encoding="utf-8")); i0 = gd["d"].index(PHIEN_TRUOC)
    except Exception: gd, i0 = None, None
    G = {x[0]: x[3] for n in LV.get("bang_dien") or [] for x in n.get("ma") or [] if len(x) > 3 and x[3]}      # giá đã là nghìn đồng, không chia thêm
    G.update({m: x[2] for m, x in (LV.get("pct_ma") or {}).items() if len(x) > 2 and x[2]})                    # đủ mọi mã có khớp lệnh, kể cả mã ít giao dịch
    for k, v in giu.items():
        g = G.get(v["ma"]); q = S["lenh"].setdefault(k, {}); n = sum(1 for r in nk if r["ngay"] > v["th"]) + (NAY > NG)      # số phiên thật, đã trừ ngày nghỉ lễ
        if not g or n < 3 or not v["cl"] or "xong|" + k in S["gui"]: continue
        if v["gia"] and not .8 < g / v["gia"] < 1.25: print("Giá bất thường, không gửi:", v["ma"], g, "so với", v["gia"]); continue   # lệch quá xa giá đóng cửa trước: số lỗi hoặc ngày chia tách
        try: dc = gd["c"][v["ma"]][i0]; tc = g / (1 + LV["pct_ma"][v["ma"]][0] / 100)
        except Exception: dc = tc = None
        if dc and tc and abs(tc / dc - 1) > .02: print("Ngày chia quyền, giá tham chiếu đã điều chỉnh, không báo điểm bán:", v["ma"]); continue
        cat, dat = g <= v["cl"], bool(v["mt"]) and g >= v["mt"]
        if not (cat or dat): continue
        i = gui(f"tam|{k}|{NAY}", f"⚠️ <b>{v['ten']} chạm {('điểm bán ' if v['nhom'] == 'l' else 'mức cắt lỗ ') + gia(v['cl']) if cat else 'mục tiêu ' + gia(v['mt'])}</b>\nĐang {gia(g)}, {'lãi' if g >= v['vao'] else 'lỗ'} {pt((g / v['vao'] - 1) * 100)}. Nếu cuối phiên vẫn vậy thì bán trong phiên đóng cửa (14:30–14:45).", q.get("id"))
        if i: q["tam"] = {"id": i, "ngay": NAY, "g": g}; luu()      # có "g" = cảnh báo đúng giá; tin trước 26/12/2026 không có "g" là tin sai giá

# ---------- 4. tuần ----------
def md_tele(t):
    t = e(t); t = re.sub(r"^#+\s*(.+)$", r"<b>\1</b>", t, flags=re.M); t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t); t = re.sub(r"<b><b>(.+?)</b></b>", r"<b>\1</b>", t); return re.sub(r"^\s*[-*]\s+", "• ", t, flags=re.M)
def pdf_tuan(tua, txt, ra):
    try:      # mẫu mới (pipeline/mau_bao_cao.py); lỗi thì dùng mẫu đơn giản bên dưới
        import mau_bao_cao; return mau_bao_cao.lam_pdf(txt, ra, f"{dm(NAY)}/{NAY[:4]}", os.environ.get("CHROME"))
    except Exception as x: print("Mẫu báo cáo mới lỗi:", type(x).__name__, str(x)[:120])
    import base64, markdown
    from playwright.sync_api import sync_playwright
    try: logo = "<img src='data:image/png;base64," + base64.b64encode(open(os.path.join(HERE, "..", "site", "logo-atl-full.png"), "rb").read()).decode() + "' style='height:46px'>"
    except Exception: logo = "<b style='color:#1d4e89;font-size:14pt'>ATL INVESTMENT</b>"
    css = "@page{size:A4;margin:14mm 15mm}body{font:10.3pt/1.5 'Liberation Sans','DejaVu Sans',sans-serif;color:#1d2733}h1,h2,h3,h4{color:#1d4e89;font-size:11.5pt;border-bottom:1px solid #d5dde6;padding-bottom:3px;margin:14px 0 6px;break-after:avoid}table{border-collapse:collapse;width:100%}td,th{border:1px solid #d5dde6;padding:4px 7px;text-align:left}tr,li{break-inside:avoid}ul{padding-left:18px;margin:5px 0}p{margin:5px 0}.dau{display:flex;justify-content:space-between;align-items:center;border-bottom:2.5px solid #1d4e89;padding-bottom:8px;margin-bottom:10px}"
    h = f"<html><head><meta charset='utf-8'><title>{e(tua)}</title><style>{css}</style></head><body><div class='dau'>{logo}<span>Báo cáo tuần · {dm(NAY)}/{NAY[:4]}</span></div>{markdown.markdown(txt, extensions=['tables', 'sane_lists', 'nl2br'])}</body></html>"
    with sync_playwright() as pw:
        a = {"executable_path": os.environ["CHROME"], "args": ["--no-sandbox"]} if os.environ.get("CHROME") else {}
        b = pw.chromium.launch(**a); g = b.new_page(); g.set_content(h); g.pdf(path=ra, format="A4", print_background=True, prefer_css_page_size=True); b.close()
def gui_file(p, tra_loi):
    if DRY: print("--- sendDocument", os.path.basename(p), os.path.getsize(p), "byte"); return True
    bd = "atl" + str(int(time.time())); f = {"chat_id": CID, **({"reply_to_message_id": str(tra_loi)} if tra_loi else {})}
    b = b"".join(f'--{bd}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode() for k, v in f.items()) + f'--{bd}\r\nContent-Disposition: form-data; name="document"; filename="{os.path.basename(p)}"\r\nContent-Type: application/pdf\r\n\r\n'.encode() + open(p, "rb").read() + f"\r\n--{bd}--\r\n".encode()
    try: urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{TOK}/sendDocument", data=b, headers={"Content-Type": "multipart/form-data; boundary=" + bd}), timeout=60).read(); return True
    except Exception as x: print("Gửi PDF lỗi:", type(x).__name__); return False
def tuan():
    cn = NOW.date() if THU == 7 else NOW.date() - dt.timedelta(days=1) if THU == 1 else None
    if not cn or (THU == 7 and HM < 1950) or (THU == 1 and HM >= 830) or f"tuan|{cn}" in S["gui"]: return
    txt = None; raw = tai(TUAN) if "://" in TUAN else open(TUAN, encoding="utf-8").read()
    try:
        R = list(csv.reader(io.StringIO(raw or "")))
        if R and len(R[0]) >= 3 and "toàn văn" in R[0][2].lower():          # Sheet thiếu tab thì Google trả tab đầu tiên: phải kiểm tiêu đề
            for r in R[1:]:
                m = re.match(r"(\d{1,2})/(\d{1,2})/(\d{4})", r[1].strip())
                if m and dt.date(int(m[3]), int(m[2]), int(m[1])) == cn and len(r[2]) > 400: txt = r[2]
    except Exception as x: print("Tele_tuan:", type(x).__name__)
    if txt:
        day = txt
        try: import mau_bao_cao; txt = mau_bao_cao.bo_khoi(txt)      # tin nhắn: đổi khối riêng thành chữ thường
        except Exception as x: print("bo_khoi:", type(x).__name__)
        dg = [re.sub(r"[*#]", "", x).strip() for x in txt.splitlines() if x.strip()]; tua = dg[0] + (" · " + dg[1] if len(dg) > 1 and dg[1].startswith("Nhận định") else "")
        tom = re.search(r"((?:^\s*[-*•]\s+.+\n?){2,5})", txt, re.M); kb = re.search(r"^[#*\s]*\d*\.?\s*Nhận định tuần.*?\n(.+?)(?=^[#*\s]*\d+\.\s|\Z)", txt[len(dg[0]) + 40:], re.S | re.M)
        i = gui(f"tuan|{cn}", f"📄 <b>{e(tua)}</b>\n\n" + (md_tele(tom[1]).strip() + "\n\n" if tom else "") + ("<b>Kịch bản tuần tới</b>\n" + md_tele(kb[1].strip())[:2200].rsplit("\n" if len(kb[1]) > 2200 else "\0", 1)[0] + "\n\n" if kb else "") + KC)
        if i:
            try: p = os.path.join("/tmp", "ATL Bao cao tuan " + cn.strftime("%d.%m.%Y") + ".pdf"); pdf_tuan(tua, day, p); gui_file(p, i)
            except Exception as x: print("PDF tuần lỗi:", type(x).__name__, str(x)[:120])
        return
    if THU == 7 and HM < 2130: print("Chưa có báo cáo tuần, chờ lượt sau."); return
    W = [r for r in nk if (cn - dt.date.fromisoformat(r["ngay"])).days <= 6]; T0 = [r for r in nk if r["ngay"] < W[0]["ngay"]] if W else []
    if not W or not T0: return
    p = (W[-1]["vni"] / T0[-1]["vni"] - 1) * 100; dc = sorted(du("dong_chu_dao") or [], key=lambda r: r["hang"]); tu = W[0]["ngay"]
    b = [(k.split("|")[1], x[0]) for k, x in X.items() if x[2] and tu <= x[2] <= W[-1]["ngay"]]
    T = [f"📄 <b>NHÌN LẠI TUẦN {dm(tu)}–{dm(W[-1]['ngay'])}</b>", "", f"• VN-Index {so(W[-1]['vni'])} ({pt(p, 2)} cả tuần)", f"• Thanh khoản bình quân {so(sum(r['gtgd'] for r in W) / len(W), 0)} tỷ/phiên", f"• Điểm thị trường bình quân 7 phiên {so(W[-1]['tb7'])}/100, tỷ trọng cổ phiếu {tt[1]}"]
    if len(dc) > 6: T.append("• Ngành khoẻ: " + ", ".join(e(r["nganh"]) for r in dc[:3]) + ". Ngành yếu: " + ", ".join(e(r["nganh"]) for r in dc[-3:]))
    if b: T.append("• Đã bán: " + ", ".join(f"{m} {pt(v)}" for m, v in b))
    if giu: T.append("• Đang giữ: " + ", ".join(f"{v['ten']} {pt(v['lai'] or 0)}" for v in giu.values()))
    gui(f"tuan|{cn}", "\n".join(T + ["", KC]))

# ---------- bản tin nhanh trong phiên: 9:15, 10:15, 11:30, 14:15, 14:45 ----------
def tin_nhanh():
    import nhanh
    if THU > 5 or LV.get("ngay") != NAY: return
    for moc, het in ((915, 1010), (1015, 1110), (1130, 1300), (1415, 1440), (1445, 1530)):
        if not (moc <= HM < het) or f"nhanh|{NAY}|{moc}" in S["gui"]: continue
        if int(LV["gio"].replace(":", "")) < moc: print("Số trong phiên chưa tới mốc", moc); return
        r = nhanh.viet(LV, moc, S["moc"].get("tin_nhanh") or [])
        if r and gui(f"nhanh|{NAY}|{moc}", r[0] + "\n\n" + KC): S["moc"]["tin_nhanh"] = ((S["moc"].get("tin_nhanh") or []) + r[1])[-40:]; luu()

# ---------- 5. tin ghim ----------
def ghim():
    if giua: return
    T = [f"📌 <b>QUAN ĐIỂM HIỆN TẠI</b> · cập nhật {dm(NG)}", "", f"<b>Tỷ trọng cổ phiếu: {tt[1]}</b>", Y_MUA[vung]]
    if met.get("nghi") is not None: T.append("Trung và dài hạn: " + ("đứng ngoài, chưa mua mới." if met["nghi"] else "sẵn sàng mua khi có tín hiệu."))
    for nh in ("d", "n", "l"):
        g = [v for v in giu.values() if v["nhom"] == nh]; c = [v["ma"] for v in cho.values() if v["nhom"] == nh]
        if g or c: T += ["", f"<b>Đang giữ {TEN[nh]}: {len(g)} mã</b>"] + [dong_giu(v) for v in g[:20]] + (["Mua phiên tới: " + ", ".join(c)] if c else [])
    for nh in ("n", "d", "l"):
        r = [(x[0], k.split("|")[2]) for k, x in X.items() if k[0] == nh]
        if r: w = sum(1 for a in r if a[0] > 0); T += ["" if nh == "n" else None, f"<b>Kết quả {TEN[nh]}</b> từ {dm(min(a[1] for a in r))}: {len(r)} lệnh đã đóng, {w} lãi, {len(r) - w} lỗ, bình quân {pt(sum(a[0] for a in r) / len(r))}/lệnh"]
    T += ["", "<b>Nhóm này gửi gì?</b>", "• Sáng: tin chính và việc cần làm", "• Trong phiên: 9:15, 10:15, 11:30, 14:15, 14:45", "• Chiều: tổng kết phiên, mã mua, mã bán", "• Cuối phiên: chỉ khi có mã chạm điểm bán", "• Tối Chủ nhật: nhận định tuần", "", KC]
    t = "\n".join(x for x in T if x is not None)[:4090]; g = S.get("ghim")
    if g and g.get("txt") == t: return
    if g and sua(g["id"], t): g["txt"] = t; luu(); return
    r = api("sendMessage", text=t, parse_mode="HTML", disable_web_page_preview="true", disable_notification="true")
    if r: S["ghim"] = {"id": r["message_id"], "txt": t}; luu(); api("pinChatMessage", message_id=r["message_id"], disable_notification="true")

for f in (sang, tin_nhanh, cuoi_phien, sau_phien, tuan, ghim):
    try: f()
    except Exception as x:
        import traceback; print("Lỗi ở", f.__name__, "·", type(x).__name__); traceback.print_exc()
luu()
