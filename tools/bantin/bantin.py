# -*- coding: utf-8 -*-
"""Bản tin "5 điều cần biết hôm nay" dạng 1 trang báo (A4 ngang) — ATL Investment.

Dùng:  python3 bantin.py data.json "<thư mục ra>/<tên file không đuôi>"
Ra:    <tên>.pdf (in/lưu tệp) và <tên>.png (ảnh 2x để lưu vào Ảnh trên điện thoại, gửi Zalo).
In ra 1 dòng JSON: {"pdf":..., "png":..., "co_chu":k, "tran":false}. "tran": true = vẫn tràn sau khi thu nhỏ chữ tối đa
(khi đó phải rút gọn nội dung rồi chạy lại).

data.json:
{
 "ngay": "2026-12-16",                       # ngày bản tin
 "phien": "15/12",                           # phiên giao dịch mà số liệu phản ánh
 "tin": [ 5 phần tử {"cat","icon","chieu"?,"nhan","tieu_de","dien_giai","bullets":[2-3]} ],
 "vni": {"diem":1659.18,"pct":-0.17,"gtgd":16302,"ngoai":123,"tieu_de":"...","dan_dat":"...","kim_ham":"...","do_rong":"..."?},
 "goc_nhin": "3-4 câu",
 "nguon": "Tên nguồn (dd/mm) · ..."
}
Số trong vni là số thường (chấm thập phân); script tự định dạng kiểu Việt Nam. Thiếu gtgd/ngoai/do_rong thì bỏ trống (null).
"""
import sys, json, html, os, datetime as dt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import icons

E = html.escape
THU = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"]


def vn(x, d=0):
    s = f"{abs(x):,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return ("−" if x < 0 else "") + s


def sg(x, d=2, suf=""):
    return ("+" if x > 0 else "−" if x < 0 else "") + vn(abs(x), d) + suf


def K(n):  # cỡ chữ co giãn theo biến --k
    return f"calc(var(--k) * {n}pt)"


CSS = """
:root{--k:1}
@page{size:297mm 210mm;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:297mm;height:210mm;background:#f8f4ea}
body{font-family:'Inter','Liberation Sans','DejaVu Sans',sans-serif;color:#16161d;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:297mm;height:210mm;padding:8mm 12mm 6mm;display:flex;flex-direction:column;position:relative;overflow:hidden}
header{position:relative;padding-right:60mm}
.eyebrow{font-size:8.4pt;letter-spacing:.07em;color:#34343d;font-weight:500}
h1{font-family:'Gelasio','DejaVu Serif',serif;font-weight:700;font-size:30pt;line-height:1.06;margin:1.2mm 0 1.4mm;color:#111118;letter-spacing:-.01em;white-space:nowrap}
.sub{font-size:10.2pt;color:#2b2b33}
.pill{display:inline-block;margin-top:2.2mm;background:#ece4cf;border-radius:3mm;padding:1.6mm 3.6mm;font-size:9pt;color:#2b2b33}
.brand{position:absolute;right:0;top:0;display:flex;align-items:center;gap:2.6mm}
.brand .mk{width:13mm;height:13mm;border-radius:3mm;background:#1f3a66;display:flex;align-items:center;justify-content:center}
.brand .t1{font-weight:800;font-size:14pt;color:#1f3a66;letter-spacing:.02em;line-height:1}
.brand .t2{font-size:7.4pt;font-style:italic;color:#4a4a55;margin-top:1.3mm}
.cols{display:grid;grid-template-columns:1fr 0.3mm 1fr;column-gap:6mm;margin-top:4mm;flex:1;min-height:0}
.vl{background:#d6cfbd}
.col{display:flex;flex-direction:column;min-height:0}
h2{font-size:11.6pt;font-weight:800;letter-spacing:.01em;color:#15151c;padding-bottom:1.3mm;border-bottom:.8mm solid #2a3a66;align-self:flex-start;margin-bottom:2.8mm;text-transform:uppercase}
.cards{display:flex;flex-direction:column;gap:2.4mm;flex:1;min-height:0}
.card{display:grid;grid-template-columns:41mm 1fr;column-gap:4.6mm;flex:1;min-height:0;align-items:start;overflow:hidden}
.ill{width:41mm;height:29mm;border-radius:3.2mm;overflow:hidden;position:relative}
.ill svg{width:100%;height:100%;display:block}
.num{background:#223a63;color:#fff;display:flex;flex-direction:column;justify-content:center;padding:0 4mm}
.num .l{font-size:8pt;letter-spacing:.06em;opacity:.8}
.num .b{font-size:23pt;font-weight:800;line-height:1.05;letter-spacing:-.01em}
.num .p{font-size:11pt;font-weight:700;margin-top:.6mm}
.up{color:#8fe3a8}.dn{color:#ffa391}
.cat{font-size:KCAT;font-weight:500;color:#2b2b33}
h3{font-size:KH3;line-height:1.16;font-weight:800;color:#111118;margin:.5mm 0 1.2mm;letter-spacing:-.005em}
.dg{font-size:KDG;line-height:1.32;color:#2b2b33}
.dg b,li b{font-weight:700;color:#15151c}
ul{list-style:none;margin-top:1.1mm}
li{font-size:KLI;line-height:1.28;color:#3a3a44;padding-left:3mm;position:relative;margin-top:.5mm}
li:before{content:'';position:absolute;left:.3mm;top:.55em;width:1.2mm;height:1.2mm;border-radius:50%;background:#2a3a66}
.band{margin-top:2.6mm;background:#ece4cf;border-radius:3mm;padding:2.6mm 4.4mm;display:grid;grid-template-columns:23mm 1fr;column-gap:4mm;align-items:center}
.band .k{font-size:11pt;font-weight:800;color:#2a3a66;text-transform:uppercase;line-height:1.1}
.band .v{font-size:KBV;line-height:1.34;color:#20202a}
footer{margin-top:2mm;font-size:6.6pt;line-height:1.3;color:#6a6a72;display:grid;grid-template-columns:1.25fr 1fr;gap:8mm}
footer i{color:#76767e}
.no{position:absolute;left:2mm;top:2mm;width:8.4mm;height:8.4mm;border-radius:50%;background:#f8f4ea;color:#1f3a66;display:flex;align-items:center;justify-content:center;font-family:'Gelasio','DejaVu Serif',serif;font-weight:700;font-size:13pt;box-shadow:0 .3mm .8mm rgba(0,0,0,.25)}
.datap{flex:1;min-height:0;background:#1f3a66;border-radius:3.2mm;color:#fff;padding:3mm 4.4mm;display:grid;grid-template-columns:40mm 1fr;column-gap:5mm;overflow:hidden}
.datap .hd{grid-column:1/3;display:flex;justify-content:space-between;align-items:baseline;border-bottom:.3mm solid rgba(255,255,255,.25);padding-bottom:1.4mm;margin-bottom:2mm}
.datap .hd b{font-size:9.4pt;letter-spacing:.06em}
.datap .hd span{font-size:KHDS;opacity:.85;font-style:italic}
.datap .l{font-size:7.6pt;letter-spacing:.06em;opacity:.75}
.datap .b{font-size:22pt;font-weight:800;line-height:1.05}
.datap .p{font-size:11pt;font-weight:700;margin-top:.4mm}
.datap .g{display:grid;grid-template-columns:1fr 1fr;gap:1.6mm 4mm;align-content:start}
.datap .g div{font-size:KGD;line-height:1.3}
.datap .g i{display:block;font-style:normal;font-size:6.9pt;letter-spacing:.05em;opacity:.7;text-transform:uppercase}
.datap .g .w{grid-column:1/3}
""".replace("KCAT", K(8.6)).replace("KH3", K(12.4)).replace("KDG", K(8.5)).replace("KLI", K(7.9)).replace("KBV", K(8.7)).replace("KHDS", K(8.2)).replace("KGD", K(8.3))

LOGO = ('<svg viewBox="0 0 40 40" width="26" height="26"><path d="M5 25 q5 -8 10 0 t10 0 t10 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'
        '<path d="M5 17 q5 -8 10 0 t10 0 t10 0" fill="none" stroke="#a9d0ee" stroke-width="3" stroke-linecap="round"/>'
        '<path d="M5 33 q5 -8 10 0 t10 0 t10 0" fill="none" stroke="#a9d0ee" stroke-width="3" stroke-linecap="round" opacity=".7"/></svg>')


def card_tin(t, key, no):
    bg, svg = icons.svg(key)
    bl = "".join(f"<li>{E(b)}</li>" for b in (t.get("bullets") or [])[:3])
    nhan = f"<b>{E(t['nhan'])}:</b> " if t.get("nhan") else ""
    return (f'<div class="card"><div class="ill" style="background:{bg}">{svg}<div class="no">{no}</div></div><div>'
            f'<div class="cat">{E(t.get("cat",""))}</div><h3>{E(t["tieu_de"])}</h3>'
            f'<div class="dg">{nhan}{E(t.get("dien_giai",""))}</div><ul>{bl}</ul></div></div>')


def card_vni(v, phien):
    pct = v.get("pct")
    cls = "up" if (pct or 0) > 0 else "dn" if (pct or 0) < 0 else ""
    g = ""
    if v.get("gtgd") not in (None, ""):
        g += f'<div><i>Thanh khoản</i>{vn(float(v["gtgd"]))} tỷ</div>'
    if v.get("ngoai") not in (None, ""):
        n = float(v["ngoai"])
        g += f'<div><i>Khối ngoại</i>{"Mua" if n >= 0 else "Bán"} ròng {vn(abs(n))} tỷ</div>'
    for k, lab in (("do_rong", "Độ rộng HOSE"), ("dan_dat", "Dẫn dắt"), ("kim_ham", "Kìm hãm")):
        if v.get(k):
            g += f'<div class="w"><i>{lab}</i>{E(v[k])}</div>'
    pct_html = f'<div class="p {cls}">{sg(float(pct),2,"%")}</div>' if pct not in (None, "") else ""
    tt = f"<span>{E(v['tieu_de'])}</span>" if v.get("tieu_de") else ""
    return (f'<div class="datap"><div class="hd"><b>SỐ LIỆU PHIÊN {E(phien)}</b>{tt}</div>'
            f'<div><div class="l">VN-INDEX</div><div class="b">{vn(float(v["diem"]),2)}</div>{pct_html}</div>'
            f'<div class="g">{g}</div></div>')


def build(d):
    ngay = dt.date.fromisoformat(d["ngay"])
    used, keys = {}, []
    for t in d["tin"][:5]:
        keys.append(icons.pick(t.get("icon", icons.DEFAULT), ngay.toordinal(), used, t.get("chieu")))
    tin = d["tin"][:5]
    left = "".join(card_tin(t, k, i + 1) for i, (t, k) in enumerate(zip(tin[:3], keys[:3])))
    right = "".join(card_tin(t, k, i + 4) for i, (t, k) in enumerate(zip(tin[3:], keys[3:])))
    if d.get("vni") and d["vni"].get("diem") not in (None, ""):
        right += card_vni(d["vni"], d.get("phien", ""))
    ngan = f"{ngay.day:02d}/{ngay.month:02d}/{ngay.year}"
    pill = f"{THU[ngay.weekday()]}, {ngay.day} tháng {ngay.month} năm {ngay.year}"
    return f"""<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>5 điều cần biết hôm nay – {ngan}</title><style>{CSS}</style></head><body>
<div class="page">
<header>
 <div class="eyebrow">BẢN TIN SÁNG • THỊ TRƯỜNG CHỨNG KHOÁN VIỆT NAM</div>
 <h1>5 điều cần biết hôm nay – {ngan}</h1>
 <div class="sub">Tóm tắt 5 tin đáng chú ý của thị trường Mỹ và Việt Nam trước giờ mở cửa</div>
 <span class="pill">{pill}</span>
 <div class="brand"><div class="mk">{LOGO}</div><div><div class="t1">ATL INVESTMENT</div><div class="t2">Tĩnh như sông · Mạnh như sóng</div></div></div>
</header>
<div class="cols">
 <section class="col"><h2>Tâm điểm thị trường</h2><div class="cards">{left}</div></section>
 <div class="vl"></div>
 <section class="col"><h2>Đáng chú ý &amp; số liệu phiên</h2><div class="cards">{right}</div></section>
</div>
<div class="band"><div class="k">Góc<br>nhìn</div><div class="v">{E(d.get('goc_nhin',''))}</div></div>
<footer><div><b>Nguồn:</b> {E(d.get('nguon',''))}</div><div><i>Bản tin do AI tóm tắt từ thông tin công khai; chỉ mang tính tham khảo, không phải khuyến nghị đầu tư.</i></div></footer>
</div></body></html>"""


CHECK = """()=>{const p=document.querySelector('.page');
 const bad=[...document.querySelectorAll('.card,.datap')].some(c=>[...c.children].some(x=>x.scrollHeight>c.clientHeight+1));
 return bad || p.scrollHeight>p.clientHeight+1}"""


def render(html_path, base):
    from playwright.sync_api import sync_playwright
    url = "file://" + os.path.abspath(html_path)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1123, "height": 794}, device_scale_factor=2)
        pg.goto(url); pg.wait_for_timeout(500)
        k, tran = 1.0, pg.evaluate(CHECK)
        while tran and k > 0.79:            # tự thu nhỏ chữ phần thẻ/góc nhìn tối đa 20% cho vừa 1 trang
            k = round(k - 0.04, 2)
            pg.evaluate(f"document.documentElement.style.setProperty('--k','{k}')")
            tran = pg.evaluate(CHECK)
        pg.screenshot(path=base + ".png")
        pg.pdf(path=base + ".pdf", width="297mm", height="210mm", print_background=True, prefer_css_page_size=True)
        b.close()
    return k, tran


if __name__ == "__main__":
    data = json.load(open(sys.argv[1], encoding="utf8"))
    base = sys.argv[2]
    os.makedirs(os.path.dirname(os.path.abspath(base)), exist_ok=True)
    hp = base + ".html"
    h = build(data)
    k = 1.0
    open(hp, "w", encoding="utf8").write(h)
    k, tran = render(hp, base)
    if k != 1.0:   # ghi lại cỡ chữ đã dùng vào HTML để PDF và ảnh giống nhau
        open(hp, "w", encoding="utf8").write(h.replace(":root{--k:1}", ":root{--k:%s}" % k))
    print(json.dumps({"pdf": base + ".pdf", "png": base + ".png", "co_chu": k, "tran": tran}, ensure_ascii=False))
