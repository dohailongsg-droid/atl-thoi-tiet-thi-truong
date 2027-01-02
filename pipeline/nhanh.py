"""Bản tin nhanh trong phiên: ghép số của trong_phien.json thành câu theo quy tắc cố định, không dùng AI.
  viet(d, moc) -> chữ HTML cho Telegram, hoặc None nếu thiếu số. moc: 915, 1015, 1130, 1415, 1445."""
import html, re

NGAY_DOI_SAN = "2026-12-28"          # 299 mã HNX sang HOSE: hôm đó không so thanh khoản với phiên trước (khác phạm vi)
TRUOC = {1015: "09:20", 1130: "09:20", 1415: "11:30", 1445: "11:30"}
e = lambda s: html.escape(str(s), quote=False)
def so(x, k=1):
    s = f"{abs(x):,.{k}f}".replace(",", "_").replace(".", ",").replace("_", "."); return ("−" if x < 0 and float(f"{abs(x):.{k}f}") else "") + s
pt = lambda x, k=1: ("+" if float(f"{x:.{k}f}") > 0 else "") + so(x, k) + "%"
def phut(t):                          # số phút giao dịch tính từ 9:00, bỏ giờ nghỉ trưa
    m = int(t[:2]) * 60 + int(t[3:5]); return m - 540 - (90 if m >= 780 else max(0, m - 690))
def tai(L, p, khoa):                  # giá trị gần nhất không muộn hơn phút p
    r = [x for x in L if phut(x["gio"]) <= p and x.get(khoa) is not None]; return r[-1] if r else None

GON = {"Du lịch và Giải trí": "Du lịch", "Điện, nước & xăng dầu khí đốt": "Điện nước", "Công nghệ Thông tin": "Công nghệ", "Thực phẩm và đồ uống": "Thực phẩm", "Tài nguyên Cơ bản": "Thép, tài nguyên",
       "Dịch vụ tài chính": "Chứng khoán", "Hàng & Dịch vụ Công nghiệp": "Công nghiệp", "Ô tô và phụ tùng": "Ô tô", "Xây dựng và Vật liệu": "Xây dựng", "Hàng cá nhân & Gia dụng": "Hàng tiêu dùng"}

# ---------- tin ----------
CHON = [(4, r"giải chấp|call margin|bán tháo|ký quỹ|margin"), (3, r"VN-?Index|chứng khoán|khối ngoại|tự doanh|cổ phiếu|HOSE|nâng hạng|FTSE|MSCI"),
        (3, r"lãi suất|tỷ giá|Ngân hàng Nhà nước|NHNN|lạm phát|\bCPI\b|\bGDP\b|tín dụng|\bFed\b|giá dầu"), (3, r"lợi nhuận.*(ngân hàng|ngành|quý|năm)|trái phiếu|chào bán|cổ tức")]
BO = r"shophouse|căn hộ|biệt thự|giá vàng|vàng bạc|laptop|điện thoại|sổ đỏ|bóng đá|xổ số|thời tiết|khởi tố|tuyên án|lừa đảo"
def tin(d, da_gui=(), n=3):
    o = []
    for x in d.get("tin_vn") or d.get("tin_moi") or []:
        t = x["tieu_de"].strip()
        if x.get("ngay") != d["ngay"] or "Straits" in x["nguon"] or x["link"] in da_gui or re.search(BO, t, re.I): continue
        c = sum(w for w, p in CHON if re.search(p, t, re.I)) 
        if c >= 3 and (c >= 7 or not t.endswith("?")): o.append((c, x["luc"], x))
    o.sort(key=lambda z: (z[0], z[1]), reverse=True); return [x for _, _, x in o[:n]]

# ---------- nhận xét ghép hai số ----------
def y_tien(tk, dr, dx, pct):          # tk: thanh khoản so phiên trước cùng giờ; dr: % mã tăng; dx: thay đổi của dr từ bản trước
    if tk is None:                    # không có số để so thanh khoản: chỉ nói độ rộng
        return "Mã tăng nhiều lên, lực mua đang khá dần." if (dx or 0) >= 5 else "Mã giảm lan rộng thêm, lực mua đang yếu dần." if (dx or 0) <= -5 else "Chỉ số xanh nhờ vài mã lớn, đa số cổ phiếu không theo." if pct > 0.1 and dr < 45 else "Chỉ số đỏ vì vài mã lớn, đa số cổ phiếu vẫn tăng." if pct < -0.1 and dr > 55 else "Bên bán nhỉnh hơn." if dr < 45 else "Bên mua nhỉnh hơn." if dr > 55 else "Hai bên khá cân bằng."
    cao, thap = tk is not None and tk >= 1.1, tk is not None and tk <= .9
    if dx is not None and dx >= 5:
        return "Tiền vào và lan ra nhiều mã hơn, lực mua thật." if cao else "Mã tăng nhiều lên nhưng tiền còn ít: mới là bớt bán, chưa phải mua mạnh." if thap else "Mã tăng nhiều lên, tiền ở mức bình thường: lực mua đang khá dần."
    if dx is not None and dx <= -5:
        return "Tiền nhiều mà mã giảm lan rộng: bên bán đang chủ động." if cao else "Mã giảm lan rộng nhưng tiền ít: thiếu người mua hơn là bán tháo." if thap else "Mã giảm lan rộng thêm, tiền ở mức bình thường: lực mua đang yếu dần."
    if pct > 0.1 and dr < 45: return "Chỉ số xanh nhờ vài mã lớn, đa số cổ phiếu không theo."
    if pct < -0.1 and dr > 55: return "Chỉ số đỏ vì vài mã lớn, đa số cổ phiếu vẫn tăng."
    if cao: return "Tiền nhiều, đa số mã giảm: hàng bán ra vẫn lớn." if dr < 45 else "Tiền nhiều, đa số mã tăng: lực mua tốt." if dr > 55 else "Tiền nhiều mà số mã tăng giảm ngang nhau: hai bên giằng co."
    if thap: return "Tiền ít, đa số mã giảm: người mua còn đứng ngoài." if dr < 45 else "Tiền ít dù đa số mã tăng: đà tăng chưa chắc." if dr > 55 else "Tiền ít, hai bên cùng chờ."
    return "Tiền bình thường, bên bán nhỉnh hơn." if dr < 45 else "Tiền bình thường, bên mua nhỉnh hơn." if dr > 55 else "Hai bên khá cân bằng."

def y_ngoai(rong, gt, dn, dv):        # dn, dv: thay đổi khối ngoại ròng và điểm số từ bản trước
    if abs(rong) < .01 * gt and abs(dn) < .01 * gt: return "Quá nhỏ, chưa ảnh hưởng thị trường."
    if abs(dn) < .004 * gt or abs(dv) < 1: return "Gần như không đổi so với trước đó." if abs(dn) < .004 * gt else ("Mua" if dn > 0 else "Bán") + " trong lúc chỉ số đi ngang."
    lon = abs(dn) >= .03 * gt
    if dn < 0: return ("Bán đúng lúc chỉ số đi xuống, " + ("làm đà giảm nặng thêm." if lon else "nhưng lượng nhỏ.")) if dv < 0 else "Bán ra lúc chỉ số đi lên, " + ("trong nước đang mua đỡ." if lon else "lượng nhỏ.")
    return ("Mua vào lúc chỉ số đi xuống, " + ("đang đỡ giá." if lon else "nhưng lượng nhỏ.")) if dv < 0 else "Mua theo lúc chỉ số đi lên, " + ("góp sức kéo tăng." if lon else "lượng nhỏ.")

def viet(d, moc, da_gui=()):
    c = next((x for x in d.get("chi_so") or [] if x["ma"] == "VNINDEX"), None); b = d.get("do_rong") or {}; v = d.get("vni_phut") or []
    if not c or not v or not (b.get("tang", 0) + b.get("giam", 0)): return None
    gia, pct = c["gia"], c["pct"]; gio = d["gio"]; p = phut(gio); ch = d.get("chuoi") or []; dau, cuoi = moc == 915, moc == 1445
    nay = {"gio": gio, "vni": gia}; tv = [x for x in v if phut(x[0]) <= p] or v
    lo, hi = min(tv, key=lambda x: x[1]), max(tv, key=lambda x: x[1])
    if gia < lo[1]: lo = [gio, gia]
    if gia > hi[1]: hi = [gio, gia]
    dr = b["tang"] / (b["tang"] + b["giam"]) * 100; tong = b["tang"] + b["giam"] + b.get("dung", 0)
    cu = tai(ch, phut(TRUOC[moc]), "do_rong") if moc in TRUOC else None
    drc = cu and (cu["tang"] / max(1, cu["tang"] + cu["giam"]) * 100 if cu.get("tang") is not None else cu["do_rong"]); dx = dr - drc if cu else None
    # thanh khoản khớp lệnh so cùng giờ phiên trước
    gt = (d.get("thanh_khoan") or {}).get("gtgd_ty") or 0; ct = d.get("chuoi_truoc") or []; tk, gop = None, ""
    if d["ngay"] != NGAY_DOI_SAN:
        a = tai(ct, p, "gtgd")
        if a and a["gtgd"] and p - phut(a["gio"]) <= 7: tk = gt / a["gtgd"]
        elif not ct and d.get("gt_phut"):                                     # chưa có chuỗi khớp lệnh hôm trước: so tổng giao dịch
            T = [x for x in d["gt_phut"]["truoc"] if phut(x[0]) <= p]; H = [x for x in d["gt_phut"]["hom_nay"] if T and phut(x[0]) <= phut(T[-1][0])]
            if H and T[-1][1] and p - phut(H[-1][0]) <= 7: tk, gop = H[-1][1] / T[-1][1], " (tính cả thỏa thuận)"
    # 15 phút qua
    c15 = tai(ch, p - 15, "gtgd"); c15 = c15 if c15 and p - phut(c15["gio"]) <= 18 else None; g15 = gt - c15["gtgd"] if c15 else None      # lượt chạy bị lỡ nhịp thì không so tiền
    v15 = [x for x in tv if phut(x[0]) <= p - 15]; d15 = gia - v15[-1][1] if v15 else 0
    t0, t1 = tai(ct, p, "gtgd"), tai(ct, p - 15, "gtgd"); h15 = t0["gtgd"] - t1["gtgd"] if t0 and t1 else None
    vot = bool(g15 and h15 and h15 > 0 and g15 >= 1.8 * h15)
    # mức căng: tỷ lệ mã sàn, tỷ lệ mã giảm, rơi nhanh kèm tiền vọt
    xau, ts = 1 - dr / 100, b.get("san", 0) / tong
    h = (2 if ts >= .09 else 1 if ts >= .035 else 0) + (2 if xau >= .85 else 1 if xau >= .7 else 0) + (2 if d15 <= -8 and vot else 1 if d15 <= -5 else 0)
    giu = p - phut(lo[0]); D = sum([giu >= 45, dr > 50, pct > 0 and (tk or 1) >= 1]); bien = max(hi[1] - lo[1], .01); vt = (gia - lo[1]) / bien
    # kết luận
    if dau: kl = ("Bán dồn ngay lúc mở cửa" if pct <= -.8 and xau >= .8 else "Mở cửa giảm, chưa thấy bán tháo" if pct <= -.1 else "Mở cửa tăng" if pct >= .1 else "Mở cửa đi ngang")
    else:
        m = "Đang bán tháo" if h >= 4 else "Lực bán bắt đầu căng" if h >= 2 else "Bên bán nhỉnh hơn, chưa hoảng loạn" if xau >= .55 else "Bên mua đang nhỉnh hơn" if xau <= .45 else "Hai bên giằng co"
        kl = m if xau <= .45 and pct >= 0 else m + (", có dấu hiệu tạo đáy trong phiên" if D == 3 else ", đang thử tạo đáy" if D == 2 else ", chưa thấy đáy")
        if cuoi: kl = m.replace("Đang bán tháo", "Bán tháo").replace("bắt đầu căng", "căng")
    T = [f"{'🌤' if dau else '🍚' if moc == 1130 else '🔔' if cuoi else '⏱'} <b>{'Tổng kết sáng' if moc == 1130 else 'Tổng kết phiên' if cuoi else gio} · {kl}</b>", ""]
    s = f"• VN-Index {so(gia)} ({pt(pct, 2)})"
    if not dau: s += (f", đang ở đáy phiên" if gia - lo[1] < .05 else f", tăng {so(gia - lo[1])} điểm từ đáy {so(lo[1])} ({lo[0]})") + (", đang ở đỉnh phiên" if hi[1] - gia < .05 else f", giảm {so(hi[1] - gia)} điểm từ đỉnh {so(hi[1])} ({hi[0]})")
    T.append(s)
    if cu and cu.get("tang") is not None: s = f"• Từ {cu['gio']}: mã tăng {cu['tang']} → {b['tang']}, mã giảm {cu['giam']} → {b['giam']}"
    else: s = f"• {b['tang']} mã tăng, {b['giam']} mã giảm"
    T.append(s + f", {b.get('san', 0)} sàn" + (f", {b['tran']} trần" if b.get("tran") else ""))
    s = f"• Khớp {so(gt, 0)} tỷ" + ("" if tk is None else ", ngang hôm trước" if abs(tk - 1) < .03 else f", {'hơn' if tk > 1 else 'kém'} hôm trước {so(abs(tk - 1) * 100, 0)}%" + gop)
    tb = (d.get("thanh_khoan") or {}).get("tb20_ty")
    if cuoi and tb: s += f", bằng {so(gt / tb * 100, 0)}% bình quân 20 phiên"
    T.append(s + ". " + y_tien(tk, dr, dx, pct))
    k = d.get("khoi_ngoai") or {}
    if not dau and k.get("rong_ty") is not None:
        r = k["rong_ty"]; q = tai(ch, phut(TRUOC[moc]), "ngoai"); M = [x["ma"] for x in k.get("top_mua") or [] if x["rong_ty"] > 0][:2]; B = [x["ma"] for x in k.get("top_ban") or [] if x["rong_ty"] < 0][:2]
        lm = next((x for x in (k.get("top_mua") if r >= 0 else k.get("top_ban")) or [] if abs(r) >= .02 * gt and x["rong_ty"] * r > 0 and abs(x["rong_ty"]) >= .8 * abs(r)), None)   # một mã chiếm gần hết
        T.append(f"• Khối ngoại {'mua' if r >= 0 else 'bán'} ròng {so(abs(r), 0)} tỷ" + (f" (mua {', '.join(M)}" + (f"; bán {', '.join(B)}" if B else "") + ")" if M else "") + ". " + (f"Riêng {lm['ma']} đã {so(abs(lm['rong_ty']), 0)} tỷ, các mã khác gần như cân bằng." if lm else y_ngoai(r, gt, r, gia - gia / (1 + pct / 100)) if cuoi else y_ngoai(r, gt, r - q["ngoai"], gia - q["vni"]) if q else ""))
    ng = sorted([x for x in d.get("nganh") or [] if x["so_ma"] >= 5 and x["gtgd_ty"] >= .008 * gt], key=lambda x: -x["pct"])
    if len(ng) >= 5 and not dau:
        g = lambda L: ", ".join(f"{e(GON.get(x['nganh'], x['nganh']))} {pt(x['pct'])}" for x in L[:2]); a, z = [x for x in ng if x["pct"] >= .05], [x for x in ng[::-1] if x["pct"] <= -.05]
        T.append("• " + ". ".join(x for x in ("Ngành tăng: " + g(a) if a else "Không ngành nào tăng đáng kể", z and "Ngành giảm mạnh: " + g(z)) if x))
    if moc in (1130, 1445) and (d.get("tac_dong") or {}).get("ds"):
        ds = d["tac_dong"]["ds"]; a = [x for x in ds if x[1] > 0][:2]; z = sorted([x for x in ds if x[1] < 0], key=lambda x: x[1])[:2]
        T.append("• " + ". ".join(x for x in (a and "Kéo chỉ số: " + ", ".join(f"{x[0]} +{so(x[1])} điểm" for x in a), z and "Đè chỉ số: " + ", ".join(f"{x[0]} {so(x[1])} điểm" for x in z)) if x))
    f = lambda L: ", ".join(f"{x['ma']} {pt(x['pct'])}" for x in L[:3]); a, z = [x for x in d.get("top_tang") or [] if 0 < x["pct"] <= 7.5], [x for x in d.get("top_giam") or [] if -7.5 <= x["pct"] < 0]      # quá 7,5% là mã phiên đầu lên sàn, biên độ khác
    if a or z: T.append("• " + ". ".join(x for x in (a and "Mạnh nhất: " + f(a), z and "Yếu nhất: " + f(z)) if x))
    # nhận xét: ai mạnh hơn, rồi chỉ số đang ở đâu
    it, nhe = ts < .035, not vot
    N = [f"Người bán áp đảo, {b['san']} mã sàn: đây là bán bằng mọi giá, đứng ngoài chờ lực bán cạn." if h >= 4 else
         "Lực bán đang căng, " + ("số mã sàn tăng." if not it else "mã giảm chiếm phần lớn nhưng mã sàn còn ít.") if h >= 2 else
         ("Người bán vẫn nhiều hơn người mua nhưng chưa ai bán tháo" + (": mã sàn ít" + (", tiền khớp không tăng vọt." if nhe and g15 and h15 else ".") if it else ".")) if xau >= .55 else
         "Người mua đang nhiều hơn người bán" + (" và tiền vào khá." if tk and tk >= 1.1 else ", nhưng tiền chưa vào mạnh." if tk and tk <= .9 else ".") if xau <= .45 else "Bên mua và bên bán ngang sức, chưa bên nào thắng."]
    if dau: N.append("Vài phút đầu thường nhiễu, chờ thêm rồi hãy quyết định.")
    elif cuoi: N.append("Đóng cửa sát mức thấp nhất phiên, lực bán kéo tới cuối." if vt <= .2 else "Đóng cửa gần mức cao nhất phiên, lực mua giữ được tới cuối." if vt >= .8 else f"Đóng cửa cách đáy {so(gia - lo[1])} điểm, đã có người mua đỡ." if pct < 0 else f"Đóng cửa tăng nhưng đã lùi {so(hi[1] - gia)} điểm từ đỉnh.")
    elif h >= 4: pass
    elif vt <= .2: N.append("Chỉ số đang sát mức thấp nhất phiên nên chưa thể gọi là đáy, chưa cần vội mua.")
    elif vt >= .8 and pct > 0: N.append("Chỉ số đang gần mức cao nhất phiên, mua lúc này dễ thành mua đuổi.")
    elif D == 3: N.append(f"Đáy {so(lo[1])} đã giữ được {giu} phút và số mã tăng nhiều hơn: dấu hiệu tốt, chờ giá đóng cửa xác nhận.")
    elif pct < 0: N.append(f"Chỉ số đã nhích lên {so(gia - lo[1])} điểm từ đáy nhưng " + ("đa số cổ phiếu vẫn giảm, chưa phải hồi thật." if dr < 45 else "vẫn dưới mức hôm trước, cần tăng tiếp mới chắc."))
    else: N.append(f"Chỉ số còn trên mức hôm trước nhưng đã lùi {so(hi[1] - gia)} điểm từ đỉnh, không nên mua đuổi.")
    if moc == 1130: N.append(f"Buổi chiều để ý mốc {so(lo[1])}: thủng mốc này là lực bán quay lại.")
    if moc == 1415 and v15: N.append(f"15 phút qua chỉ số {'tăng' if d15 > 0 else 'giảm'} {so(abs(d15))} điểm" + ("" if not (g15 and h15 and h15 > 0) else ", tiền khớp " + ("tăng vọt" if vot else "nhiều hơn hôm trước" if g15 > 1.1 * h15 else "ít hơn hôm trước" if g15 < .9 * h15 else "như hôm trước")) + (": lực bán cuối phiên đang mạnh lên." if d15 <= -3 else "."))
    T += ["", "<b>Nhận xét:</b> " + " ".join(N)]
    L = [] if dau else tin(d, da_gui)
    V = ["<b>Tin tức</b>"] + [f"• <a href=\"{html.escape(x['link'])}\">{e(x['tieu_de'].strip())}</a> ({e(x['nguon'].split(' · ')[0])})" for x in L] if L else []
    if V and not cuoi: T += [""] + V
    return "\n".join(T), [x["link"] for x in L], "\n".join(V) if cuoi else ""      # tin cuối phiên: bot đặt phần tin xuống dưới danh mục
