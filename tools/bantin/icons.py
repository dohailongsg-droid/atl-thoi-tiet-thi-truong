# -*- coding: utf-8 -*-
"""Thư viện minh hoạ phẳng (SVG 240x170) cho bản tin 1 trang. Mỗi khoá -> (màu nền, svg bên trong)."""

NAVY, BLUE, SKY, CREAM = "#1f3a66", "#3f6fb0", "#a9d0ee", "#f6efe0"
ORANGE, MUSTARD, GREEN, LGREEN = "#e8903a", "#f0c24b", "#3e8e5e", "#8ccf9b"
RED, PINK, GREY, WHITE, DARK = "#c8503a", "#eeaa98", "#cfd4dc", "#ffffff", "#2a2a33"


def coin(cx, cy, r, txt="$"):
    return (f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#f2c14e" stroke="#c8922a" stroke-width="2"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r*0.7:.1f}" fill="none" stroke="#c8922a" stroke-width="1.2"/>'
            f'<text x="{cx}" y="{cy+r*0.32:.1f}" font-size="{r*0.95:.1f}" font-weight="700" text-anchor="middle" fill="#a9751a" font-family="Inter,Arial">{txt}</text>')


def stack(x, y, n, w=34):
    s = ""
    for i in range(n):
        yy = y - i * 7
        s += (f'<ellipse cx="{x}" cy="{yy+4}" rx="{w/2}" ry="6" fill="#c8922a"/>'
              f'<rect x="{x-w/2}" y="{yy-3}" width="{w}" height="7" fill="#f2c14e"/>'
              f'<ellipse cx="{x}" cy="{yy-3}" rx="{w/2}" ry="6" fill="#f7d675" stroke="#c8922a" stroke-width="1"/>')
    return s


def bill(x, y, w=64, h=34, rot=0, col="#7fc08f"):
    return (f'<g transform="rotate({rot} {x+w/2} {y+h/2})"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="{col}" stroke="#3e8e5e" stroke-width="2"/>'
            f'<circle cx="{x+w/2}" cy="{y+h/2}" r="{h*0.28:.1f}" fill="none" stroke="#3e8e5e" stroke-width="2"/>'
            f'<text x="{x+w/2}" y="{y+h/2+5}" font-size="14" font-weight="700" text-anchor="middle" fill="#2c6d46" font-family="Inter,Arial">$</text>'
            f'<rect x="{x+6}" y="{y+6}" width="10" height="4" rx="2" fill="#3e8e5e"/><rect x="{x+w-16}" y="{y+h-10}" width="10" height="4" rx="2" fill="#3e8e5e"/></g>')


def temple(x, y, w, col=CREAM, shade="#e4dac0"):
    cols = ""
    n = 5
    gap = (w - 10) / n
    for i in range(n):
        cx = x + 8 + i * gap
        cols += f'<rect x="{cx:.1f}" y="{y+22}" width="{gap*0.56:.1f}" height="48" rx="2" fill="{shade}"/>'
    return (f'<polygon points="{x},{y+22} {x+w/2},{y} {x+w},{y+22}" fill="{col}"/>'
            f'<rect x="{x}" y="{y+20}" width="{w}" height="6" fill="{col}"/>{cols}'
            f'<rect x="{x-4}" y="{y+70}" width="{w+8}" height="8" fill="{col}"/>'
            f'<rect x="{x-9}" y="{y+78}" width="{w+18}" height="7" fill="{shade}"/>')


def bars(x, y, vals, w=16, gap=7, cols=None):
    s = ""
    for i, v in enumerate(vals):
        c = cols[i % len(cols)] if cols else BLUE
        s += f'<rect x="{x+i*(w+gap)}" y="{y-v}" width="{w}" height="{v}" rx="3" fill="{c}"/>'
    return s


def arrow(x1, y1, x2, y2, col, sw=7):
    import math
    a = math.atan2(y2 - y1, x2 - x1)
    h = 15
    p1 = (x2 - h * math.cos(a - 0.5), y2 - h * math.sin(a - 0.5))
    p2 = (x2 - h * math.cos(a + 0.5), y2 - h * math.sin(a + 0.5))
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2-6*math.cos(a):.1f}" y2="{y2-6*math.sin(a):.1f}" stroke="{col}" stroke-width="{sw}" stroke-linecap="round"/>'
            f'<polygon points="{x2},{y2} {p1[0]:.1f},{p1[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}" fill="{col}"/>')


def candles(x, base, items, w=10):
    s = ""
    for i, (lo, hi, a, b, up) in enumerate(items):
        c = "#4cae6f" if up else RED
        cx = x + i * (w + 9)
        s += (f'<line x1="{cx+w/2}" y1="{base-hi}" x2="{cx+w/2}" y2="{base-lo}" stroke="{c}" stroke-width="2"/>'
              f'<rect x="{cx}" y="{base-max(a,b)}" width="{w}" height="{abs(a-b)}" rx="1.5" fill="{c}"/>')
    return s


def _sheet(inner, bg=None):
    return inner


ICONS = {}

# 1. Phố Wall / chứng khoán Mỹ
ICONS["wallst"] = ("#3a5a8c", (
    '<rect x="0" y="130" width="240" height="40" fill="#2c4770"/>'
    + temple(40, 38, 110)
    + candles(168, 128, [(10, 58, 24, 46, False), (14, 70, 30, 56, False), (6, 52, 12, 36, False)])
    + arrow(172, 30, 222, 74, RED, 7)
    + '<rect x="94" y="22" width="2" height="22" fill="#e9e1cd"/><polygon points="96,22 114,28 96,34" fill="#e8903a"/>'))

# 2. Thương mại / xuất nhập khẩu
ICONS["trade"] = ("#3e8f86", (
    '<circle cx="190" cy="40" r="20" fill="#f6dc8a"/>'
    '<rect x="0" y="128" width="240" height="42" fill="#2f6f8f"/>'
    '<path d="M0 134 q15 -8 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0" fill="none" stroke="#a9d0ee" stroke-width="3"/>'
    '<polygon points="28,104 212,104 196,134 46,134" fill="#1f3a66"/>'
    '<rect x="48" y="80" width="30" height="24" fill="#e8903a"/><rect x="80" y="80" width="30" height="24" fill="#f0c24b"/>'
    '<rect x="112" y="80" width="30" height="24" fill="#c8503a"/><rect x="64" y="56" width="30" height="24" fill="#4cae6f"/>'
    '<rect x="96" y="56" width="30" height="24" fill="#3f6fb0"/><rect x="148" y="62" width="34" height="42" fill="#f6efe0"/>'
    '<rect x="154" y="70" width="8" height="8" fill="#3f6fb0"/><rect x="168" y="70" width="8" height="8" fill="#3f6fb0"/>'
    '<rect x="162" y="48" width="6" height="14" fill="#f6efe0"/>'
    '<g stroke="#fff" stroke-width="2" opacity=".7"><line x1="52" y1="92" x2="74" y2="92"/><line x1="116" y1="92" x2="138" y2="92"/></g>'))

# 3. Ngân hàng / tiền tệ / lãi suất
ICONS["bank"] = ("#3f8a63", (
    '<rect x="0" y="136" width="240" height="34" fill="#2d6e4c"/>'
    + temple(60, 34, 100) + stack(184, 128, 4, 36) + stack(26, 128, 2, 30)
    + bill(150, 86, 60, 32, -12) ))

# 4. Định giá / chỉ số P/E (đồng hồ đo)
ICONS["gauge"] = ("#e39b45", (
    '<path d="M42 118 A78 78 0 0 1 198 118" fill="none" stroke="#e6e3d8" stroke-width="26" stroke-linecap="butt"/>'
    '<path d="M42 118 A78 78 0 0 1 66 62" fill="none" stroke="#4cae6f" stroke-width="26"/>'
    '<path d="M66 62 A78 78 0 0 1 120 40" fill="none" stroke="#8ccf9b" stroke-width="26"/>'
    '<path d="M120 40 A78 78 0 0 1 174 62" fill="none" stroke="#f0c24b" stroke-width="26"/>'
    '<path d="M174 62 A78 78 0 0 1 198 118" fill="none" stroke="#c8503a" stroke-width="26"/>'
    '<line x1="120" y1="118" x2="78" y2="78" stroke="#1f3a66" stroke-width="6" stroke-linecap="round"/>'
    '<circle cx="120" cy="118" r="10" fill="#1f3a66"/>'
    '<text x="120" y="152" font-size="19" font-weight="800" text-anchor="middle" fill="#1f3a66" font-family="Inter,Arial">P/E</text>'))

# 5. Thanh khoản / khối lượng
ICONS["volume"] = ("#d9843a", (
    '<rect x="0" y="136" width="240" height="34" fill="#b96a28"/>'
    + bars(34, 136, [34, 52, 44, 70, 62, 92], 20, 9, ["#f6efe0", "#f0c24b"])
    + arrow(40, 70, 196, 26, "#1f3a66", 7) + coin(206, 112, 17) + coin(188, 126, 12)))

# 6. Biểu đồ giá / thị trường
ICONS["chart"] = ("#4a78b0", (
    '<rect x="22" y="20" width="196" height="124" rx="10" fill="#f6efe0"/>'
    '<g stroke="#d9d0b8" stroke-width="1.5"><line x1="36" y1="50" x2="204" y2="50"/><line x1="36" y1="82" x2="204" y2="82"/><line x1="36" y1="114" x2="204" y2="114"/></g>'
    '<polyline points="36,118 70,92 100,104 138,66 172,76 204,38" fill="none" stroke="#1f3a66" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>'
    + candles(46, 130, [(6, 26, 8, 20, True), (8, 34, 14, 28, True), (4, 26, 6, 18, False), (10, 40, 16, 34, True)], 10)))

# 7. Dòng vốn / tiền mặt
ICONS["cash"] = ("#3c8bb0", (
    '<rect x="0" y="136" width="240" height="34" fill="#2c6f90"/>'
    + bill(30, 70, 84, 46, -8) + bill(60, 84, 84, 46, 6, "#9ad3a8") + stack(176, 128, 5, 38) + coin(204, 70, 18)
    + arrow(120, 34, 176, 56, "#fff", 6)))

# 8. La bàn / xu hướng / nhận định
ICONS["compass"] = ("#e6a65a", (
    '<rect x="0" y="120" width="240" height="50" fill="#4f86a8"/>'
    '<path d="M0 126 q30 -10 60 0 t60 0 t60 0 t60 0" fill="none" stroke="#a9d0ee" stroke-width="3"/>'
    '<circle cx="120" cy="86" r="52" fill="#f6efe0" stroke="#8a6a3a" stroke-width="7"/>'
    '<circle cx="120" cy="86" r="42" fill="#fff" stroke="#d9d0b8" stroke-width="2"/>'
    '<polygon points="120,48 130,86 120,124 110,86" fill="#cfd4dc"/>'
    '<polygon points="120,48 130,86 110,86" fill="#c8503a"/><polygon points="120,124 130,86 110,86" fill="#1f3a66"/>'
    '<circle cx="120" cy="86" r="5" fill="#8a6a3a"/><rect x="114" y="22" width="12" height="12" rx="3" fill="#8a6a3a"/>'
    '<g font-size="11" font-weight="700" fill="#1f3a66" font-family="Inter,Arial" text-anchor="middle"><text x="120" y="60">N</text><text x="120" y="118">S</text><text x="86" y="90">W</text><text x="154" y="90">E</text></g>'))

# 9. Doanh nghiệp / tăng vốn / xây dựng / bất động sản
ICONS["crane"] = ("#c9553d", (
    '<rect x="0" y="136" width="240" height="34" fill="#a9402d"/>'
    '<rect x="150" y="60" width="44" height="76" fill="#f6efe0"/><rect x="198" y="84" width="24" height="52" fill="#e4dac0"/>'
    '<g fill="#8fb4d6"><rect x="158" y="70" width="10" height="10"/><rect x="176" y="70" width="10" height="10"/><rect x="158" y="90" width="10" height="10"/><rect x="176" y="90" width="10" height="10"/><rect x="158" y="110" width="10" height="10"/><rect x="176" y="110" width="10" height="10"/></g>'
    '<rect x="58" y="30" width="6" height="106" fill="#f0c24b"/><rect x="26" y="30" width="110" height="6" fill="#f0c24b"/>'
    '<line x1="64" y1="30" x2="128" y2="36" stroke="#f0c24b" stroke-width="2"/><line x1="112" y1="36" x2="112" y2="70" stroke="#f6efe0" stroke-width="2"/>'
    '<rect x="100" y="70" width="24" height="12" fill="#3f6fb0"/>'
    + arrow(40, 104, 112, 56, "#4cae6f", 7)))

# 10. Cổ tức / chứng nhận
ICONS["cert"] = ("#e5a647", (
    '<rect x="30" y="34" width="150" height="104" rx="8" fill="#f6efe0" stroke="#b98d3a" stroke-width="3"/>'
    '<rect x="42" y="46" width="126" height="80" rx="4" fill="none" stroke="#c9b27a" stroke-width="2"/>'
    '<rect x="62" y="60" width="86" height="6" rx="3" fill="#9aa4b5"/><rect x="74" y="74" width="62" height="6" rx="3" fill="#cfd4dc"/>'
    '<path d="M64 108 q14 -16 28 0 t28 0" fill="none" stroke="#3f6fb0" stroke-width="3"/>'
    '<circle cx="146" cy="108" r="14" fill="#c8503a"/><circle cx="146" cy="108" r="8" fill="none" stroke="#f6efe0" stroke-width="2"/>'
    + bill(128, 96, 80, 42, 10) + coin(196, 52, 17) + coin(210, 72, 12)))

# 11. Trái phiếu / nợ
ICONS["bond"] = ("#cf5b41", (
    '<rect x="26" y="34" width="92" height="110" rx="6" fill="#f6efe0" transform="rotate(-6 72 90)"/>'
    '<g transform="rotate(-6 72 90)"><rect x="38" y="48" width="64" height="6" rx="3" fill="#9aa4b5"/><rect x="38" y="62" width="50" height="6" rx="3" fill="#cfd4dc"/><rect x="38" y="76" width="58" height="6" rx="3" fill="#cfd4dc"/><circle cx="70" cy="116" r="13" fill="#c8503a"/><circle cx="70" cy="116" r="7" fill="none" stroke="#f6efe0" stroke-width="2"/></g>'
    '<rect x="112" y="26" width="104" height="118" rx="8" fill="#2f4a73"/><rect x="132" y="18" width="64" height="18" rx="6" fill="#cfd4dc"/>'
    '<rect x="122" y="44" width="84" height="92" rx="4" fill="#f6efe0"/>'
    + bars(134, 124, [24, 40, 32, 58], 12, 8, ["#3f6fb0", "#f0c24b"])))

# 12. Vàng
ICONS["gold"] = ("#3b4d75", (
    '<rect x="0" y="136" width="240" height="34" fill="#2c3b5e"/>'
    '<polygon points="52,132 120,132 108,106 64,106" fill="#e0a92f"/><polygon points="64,106 108,106 100,90 72,90" fill="#f0c24b"/>'
    '<polygon points="116,132 184,132 172,106 128,106" fill="#e0a92f"/><polygon points="92,106 140,106 132,90 100,90" fill="#f7d675"/>'
    '<polygon points="76,90 124,90 116,74 84,74" fill="#f0c24b"/>'
    '<g fill="#fff"><polygon points="190,40 194,52 206,56 194,60 190,72 186,60 174,56 186,52"/><polygon points="52,52 54,58 60,60 54,62 52,68 50,62 44,60 50,58" opacity=".8"/></g>'
    '<g fill="none" stroke="#f6efe0" stroke-width="1.6" opacity=".7"><line x1="76" y1="116" x2="100" y2="116"/><line x1="140" y1="116" x2="164" y2="116"/></g>'))

# 13. Ngoại tệ (USD, yên)
ICONS["fx"] = ("#33708f", (
    coin(88, 84, 46) + coin(168, 100, 32, "¥")
    + '<path d="M60 36 q40 -24 80 -2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'
    '<polygon points="146,28 130,30 142,44" fill="#fff"/>'
    '<path d="M196 140 q-40 20 -86 6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>'
    '<polygon points="102,150 118,138 120,154" fill="#fff" opacity=".8"/>'))

# 14. Năng lượng / dầu
ICONS["energy"] = ("#2f4560", (
    '<rect x="0" y="136" width="240" height="34" fill="#233449"/>'
    '<path d="M70 28 q-34 44 -34 70 a34 34 0 0 0 68 0 q0 -26 -34 -70z" fill="#1a1d24" stroke="#f0c24b" stroke-width="3"/>'
    '<path d="M58 96 q0 14 14 18" fill="none" stroke="#7a8498" stroke-width="4" stroke-linecap="round"/>'
    '<rect x="132" y="70" width="64" height="66" rx="8" fill="#c8503a"/><rect x="132" y="86" width="64" height="6" fill="#8e3626"/><rect x="132" y="114" width="64" height="6" fill="#8e3626"/>'
    '<rect x="126" y="64" width="76" height="10" rx="4" fill="#e0705a"/>'
    + arrow(150, 20, 206, 52, "#f0c24b", 6)))

# 15. Toàn cầu / vĩ mô
ICONS["globe"] = ("#3a6ea5", (
    '<circle cx="104" cy="84" r="56" fill="#9cc7e8" stroke="#f6efe0" stroke-width="5"/>'
    '<path d="M70 62 q18 -10 28 4 q6 16 -6 22 q-16 -2 -24 -12z M110 84 q20 -8 34 6 q-2 22 -22 26 q-12 -14 -12 -32z" fill="#4cae6f"/>'
    '<ellipse cx="104" cy="84" rx="26" ry="56" fill="none" stroke="#f6efe0" stroke-width="2" opacity=".8"/>'
    '<line x1="48" y1="84" x2="160" y2="84" stroke="#f6efe0" stroke-width="2" opacity=".8"/>'
    + bars(172, 132, [26, 46, 66], 14, 6, ["#f0c24b", "#e8903a", "#f6efe0"])
    + arrow(168, 66, 214, 28, "#fff", 5)))

# 16. Công nghệ / bán dẫn
ICONS["tech"] = ("#5a4fa0", (
    '<rect x="70" y="40" width="100" height="100" rx="12" fill="#2a2455"/><rect x="88" y="58" width="64" height="64" rx="8" fill="#6c63c4"/>'
    '<text x="120" y="98" font-size="22" font-weight="800" text-anchor="middle" fill="#fff" font-family="Inter,Arial">AI</text>'
    '<g stroke="#cfd4dc" stroke-width="5" stroke-linecap="round">'
    + "".join(f'<line x1="{x}" y1="40" x2="{x}" y2="24"/><line x1="{x}" y1="140" x2="{x}" y2="156"/>' for x in (88, 104, 120, 136, 152))
    + "".join(f'<line x1="70" y1="{y}" x2="54" y2="{y}"/><line x1="170" y1="{y}" x2="186" y2="{y}"/>' for y in (60, 80, 100, 120))
    + '</g>' + arrow(190, 70, 226, 30, "#4cae6f", 5)))

# 17. Bất động sản (phố / nhà)
ICONS["realestate"] = ("#dc7f3c", (
    '<rect x="0" y="140" width="240" height="30" fill="#b9652a"/>'
    '<rect x="26" y="70" width="46" height="70" fill="#f6efe0"/><rect x="78" y="40" width="50" height="100" fill="#e4dac0"/><rect x="134" y="84" width="44" height="56" fill="#f6efe0"/>'
    '<g fill="#8fb4d6">' + "".join(f'<rect x="{x}" y="{y}" width="9" height="9"/>' for x in (86, 104) for y in (52, 70, 88, 106)) + "".join(f'<rect x="{x}" y="{y}" width="9" height="9"/>' for x in (34, 52) for y in (80, 100)) + '</g>'
    '<polygon points="184,86 210,64 236,86" fill="#c8503a"/><rect x="190" y="86" width="40" height="54" fill="#f6efe0"/><rect x="204" y="108" width="12" height="32" fill="#8a6a3a"/>'
    '<circle cx="40" cy="38" r="16" fill="#f0c24b"/>'))

# 18. Tăng trưởng chung
ICONS["growth"] = ("#3f8f6a", (
    '<rect x="0" y="138" width="240" height="32" fill="#2c7050"/>'
    + bars(44, 138, [30, 52, 74, 98], 24, 12, ["#f6efe0", "#8ccf9b", "#f0c24b", "#fff"])
    + arrow(36, 96, 208, 28, "#1f3a66", 7)))

DEFAULT = "chart"
NAMES = list(ICONS.keys())


def svg(key):
    bg, inner = ICONS.get(key, ICONS[DEFAULT])
    return bg, f'<svg viewBox="0 0 240 170" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">{inner}</svg>'


# ================= BIẾN THỂ THỨ 2 (để 2 ngày liền nhau không lặp hình) + chủ đề "policy" =================

def doc(x, y, w, h, rot=0, lines=3):
    s = f'<g transform="rotate({rot} {x+w/2} {y+h/2})"><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="5" fill="#f6efe0"/>'
    for i in range(lines):
        s += f'<rect x="{x+10}" y="{y+12+i*12}" width="{w-20-(i%2)*14}" height="5" rx="2.5" fill="{"#9aa4b5" if i==0 else "#cfd4dc"}"/>'
    return s + '</g>'

# Phố Wall 2: bảng điện tử chỉ số
ICONS["wallst2"] = ("#24324f", (
    '<rect x="20" y="22" width="200" height="112" rx="10" fill="#141c2e" stroke="#3f6fb0" stroke-width="3"/>'
    + "".join(f'<rect x="34" y="{40+i*28}" width="34" height="10" rx="5" fill="#cfd4dc"/><rect x="{150}" y="{40+i*28}" width="48" height="10" rx="5" fill="{c}"/>'
              f'<polyline points="{"80,%d 96,%d 112,%d 128,%d 140,%d" % ((50+i*28, 42+i*28, 52+i*28, 44+i*28, 48+i*28) if c=="#4cdb8a" else (40+i*28, 46+i*28, 42+i*28, 52+i*28, 50+i*28))}" fill="none" stroke="{c}" stroke-width="3"/>' for i, c in enumerate(["#ff7a66", "#ff7a66", "#4cdb8a"]))
    + '<rect x="100" y="134" width="40" height="18" fill="#3f6fb0"/><rect x="76" y="150" width="88" height="8" rx="3" fill="#3f6fb0"/>'))

# Thương mại 2: cảng container + máy bay
ICONS["trade2"] = ("#5b9bc9", (
    '<rect x="0" y="132" width="240" height="38" fill="#3c6f96"/>'
    '<rect x="150" y="28" width="8" height="104" fill="#f0c24b"/><rect x="104" y="28" width="104" height="8" fill="#f0c24b"/>'
    '<line x1="128" y1="36" x2="128" y2="74" stroke="#2a2a33" stroke-width="2"/><rect x="114" y="74" width="30" height="16" fill="#c8503a"/>'
    + "".join(f'<rect x="{18+i*30}" y="{112-j*20}" width="28" height="18" fill="{c}"/>' for i, j, c in
              [(0, 0, "#e8903a"), (1, 0, "#3e8e5e"), (2, 0, "#1f3a66"), (0, 1, "#f0c24b"), (1, 1, "#c8503a"), (0, 2, "#3f6fb0")])
    + '<g transform="translate(56 38) rotate(-18)"><rect x="-26" y="-4" width="52" height="9" rx="4.5" fill="#fff"/>'
    '<polygon points="-6,-3 8,-3 -2,-22 -10,-22" fill="#fff"/><polygon points="-6,4 8,4 -2,20 -10,20" fill="#e6e3d8"/>'
    '<polygon points="-26,-4 -20,-4 -24,-14 -28,-14" fill="#fff"/></g>'))

# Ngân hàng 2: két sắt + tiền
ICONS["bank2"] = ("#4e9a6b", (
    '<rect x="0" y="138" width="240" height="32" fill="#3b7b54"/>'
    '<rect x="44" y="34" width="104" height="104" rx="10" fill="#9aa4b5" stroke="#5e6878" stroke-width="4"/>'
    '<rect x="56" y="46" width="80" height="80" rx="6" fill="#b9c2d0"/>'
    '<circle cx="96" cy="86" r="22" fill="#d9dee6" stroke="#5e6878" stroke-width="4"/>'
    + "".join(f'<line x1="96" y1="86" x2="{96+20*c:.1f}" y2="{86+20*s:.1f}" stroke="#5e6878" stroke-width="3"/>' for c, s in [(1, 0), (-.5, .87), (-.5, -.87)])
    + '<circle cx="96" cy="86" r="6" fill="#5e6878"/><rect x="138" y="70" width="8" height="32" rx="3" fill="#5e6878"/>'
    + stack(186, 130, 4, 38) + bill(150, 40, 64, 32, 12)))

# Định giá 2: kính lúp trên biểu đồ
ICONS["gauge2"] = ("#d9a441", (
    '<rect x="22" y="30" width="150" height="110" rx="8" fill="#f6efe0"/>'
    + bars(40, 126, [30, 46, 24, 60, 40], 16, 10, ["#3f6fb0", "#9aa4b5"])
    + '<circle cx="150" cy="70" r="34" fill="#ffffff" fill-opacity=".55" stroke="#1f3a66" stroke-width="8"/>'
    '<line x1="174" y1="96" x2="212" y2="136" stroke="#1f3a66" stroke-width="13" stroke-linecap="round"/>'
    '<text x="150" y="78" font-size="20" font-weight="800" text-anchor="middle" fill="#c8503a" font-family="Inter,Arial">P/B</text>'))

# Thanh khoản 2: vòi nước nhỏ ra tiền xu
ICONS["volume2"] = ("#e0904a", (
    '<rect x="0" y="140" width="240" height="30" fill="#bd7030"/>'
    '<rect x="30" y="36" width="96" height="22" rx="8" fill="#9aa4b5"/><rect x="104" y="36" width="22" height="46" rx="6" fill="#9aa4b5"/>'
    '<rect x="62" y="22" width="16" height="16" fill="#5e6878"/><rect x="50" y="16" width="40" height="8" rx="4" fill="#c8503a"/>'
    + coin(115, 98, 11) + coin(115, 122, 9)
    + stack(170, 134, 5, 40) + stack(116, 134, 1, 34) + coin(206, 52, 15)))

# Biểu đồ 2: màn hình nến
ICONS["chart2"] = ("#2f5f95", (
    '<rect x="18" y="20" width="204" height="116" rx="10" fill="#141c2e"/>'
    '<g stroke="#2c3a55" stroke-width="1.5"><line x1="30" y1="52" x2="210" y2="52"/><line x1="30" y1="84" x2="210" y2="84"/><line x1="30" y1="116" x2="210" y2="116"/></g>'
    + candles(34, 128, [(20, 54, 26, 46, True), (30, 66, 40, 60, True), (26, 60, 30, 52, False), (36, 76, 46, 70, True), (40, 84, 52, 78, True), (30, 76, 40, 70, False), (44, 96, 54, 90, True), (52, 100, 66, 92, True)], 12)
    + '<rect x="100" y="136" width="40" height="14" fill="#3f6fb0"/><rect x="74" y="148" width="92" height="8" rx="3" fill="#3f6fb0"/>'))

# Dòng vốn 2: ví tiền
ICONS["cash2"] = ("#4aa3a0", (
    bill(60, 30, 84, 44, -10) + bill(84, 38, 84, 44, 8, "#9ad3a8")
    + '<rect x="38" y="66" width="150" height="82" rx="12" fill="#8a5a34"/><rect x="38" y="66" width="150" height="20" rx="8" fill="#a06b40"/>'
    '<rect x="150" y="94" width="50" height="30" rx="8" fill="#6e4426"/><circle cx="168" cy="109" r="6" fill="#f0c24b"/>'
    + coin(206, 54, 16)))

# Nhận định 2: biển chỉ đường
ICONS["compass2"] = ("#7fb0d6", (
    '<rect x="0" y="130" width="240" height="40" fill="#5c9e6c"/>'
    '<circle cx="196" cy="36" r="18" fill="#f6dc8a"/>'
    '<rect x="112" y="30" width="10" height="112" fill="#8a6a3a"/>'
    '<polygon points="122,38 196,38 212,52 196,66 122,66" fill="#3e8e5e"/><polygon points="112,74 40,74 24,88 40,102 112,102" fill="#c8503a"/>'
    '<g fill="#fff"><rect x="134" y="49" width="44" height="6" rx="3"/><rect x="50" y="85" width="44" height="6" rx="3"/></g>'))

# Doanh nghiệp 2: nhà máy + bánh răng
ICONS["crane2"] = ("#b9573f", (
    '<rect x="0" y="136" width="240" height="34" fill="#94412f"/>'
    '<polygon points="20,136 20,84 60,104 60,84 100,104 100,84 140,104 140,136" fill="#f6efe0"/>'
    '<rect x="150" y="44" width="18" height="92" fill="#e4dac0"/><rect x="176" y="64" width="16" height="72" fill="#e4dac0"/>'
    '<circle cx="160" cy="32" r="9" fill="#cfd4dc" opacity=".8"/><circle cx="174" cy="20" r="11" fill="#cfd4dc" opacity=".6"/>'
    '<g fill="#8fb4d6"><rect x="34" y="112" width="14" height="12"/><rect x="72" y="112" width="14" height="12"/><rect x="110" y="112" width="14" height="12"/></g>'
    '<g transform="translate(212 104)"><circle r="16" fill="#f0c24b"/>'
    + "".join(f'<rect x="-4" y="-22" width="8" height="10" fill="#f0c24b" transform="rotate({a})"/>' for a in range(0, 360, 45))
    + '<circle r="6" fill="#b9573f"/></g>'))

# Cổ tức 2: lịch ngày chốt quyền
ICONS["cert2"] = ("#f0b54a", (
    '<rect x="40" y="30" width="116" height="112" rx="10" fill="#f6efe0"/><rect x="40" y="30" width="116" height="28" rx="10" fill="#c8503a"/>'
    '<rect x="40" y="48" width="116" height="10" fill="#c8503a"/><rect x="62" y="20" width="8" height="20" rx="3" fill="#5e6878"/><rect x="126" y="20" width="8" height="20" rx="3" fill="#5e6878"/>'
    + "".join(f'<rect x="{52+i*20}" y="{68+j*18}" width="12" height="10" rx="2" fill="#cfd4dc"/>' for i in range(5) for j in range(4))
    + '<circle cx="118" cy="109" r="12" fill="none" stroke="#c8503a" stroke-width="3"/>'
    + coin(184, 96, 26) + coin(204, 132, 14)))

# Trái phiếu 2: chứng từ có dấu % và đồng hồ cát
ICONS["bond2"] = ("#b44a3a", (
    doc(30, 28, 100, 120, -5, 4)
    + '<circle cx="80" cy="118" r="17" fill="#c8503a"/><text x="80" y="125" font-size="20" font-weight="800" text-anchor="middle" fill="#fff" font-family="Inter,Arial">%</text>'
    '<g transform="translate(176 86)"><rect x="-30" y="-56" width="60" height="9" rx="4" fill="#f0c24b"/><rect x="-30" y="47" width="60" height="9" rx="4" fill="#f0c24b"/>'
    '<path d="M-22 -47 L22 -47 L4 0 L22 47 L-22 47 L-4 0 Z" fill="#f6efe0" fill-opacity=".9"/>'
    '<path d="M-14 -38 L14 -38 L2 -8 L-2 -8 Z" fill="#e8c06a"/><path d="M-16 44 L16 44 L4 24 L-4 24 Z" fill="#e8c06a"/></g>'))

# Vàng 2: cân vàng
ICONS["gold2"] = ("#4a3f6b", (
    '<rect x="116" y="40" width="8" height="96" fill="#cfd4dc"/><rect x="84" y="134" width="72" height="10" rx="4" fill="#cfd4dc"/>'
    '<line x1="44" y1="52" x2="196" y2="40" stroke="#cfd4dc" stroke-width="6" stroke-linecap="round"/><circle cx="120" cy="46" r="7" fill="#f0c24b"/>'
    '<line x1="48" y1="52" x2="30" y2="96" stroke="#cfd4dc" stroke-width="2"/><line x1="48" y1="52" x2="68" y2="96" stroke="#cfd4dc" stroke-width="2"/>'
    '<line x1="192" y1="40" x2="172" y2="84" stroke="#cfd4dc" stroke-width="2"/><line x1="192" y1="40" x2="212" y2="84" stroke="#cfd4dc" stroke-width="2"/>'
    '<path d="M24 96 h50 a25 12 0 0 1 -50 0z" fill="#9aa4b5"/><path d="M166 84 h52 a26 12 0 0 1 -52 0z" fill="#9aa4b5"/>'
    '<polygon points="32,96 66,96 60,82 38,82" fill="#f0c24b"/>' + coin(192, 72, 12, "$")))

# Ngoại tệ 2: bảng tỷ giá
ICONS["fx2"] = ("#2d5f7a", (
    '<rect x="26" y="26" width="188" height="118" rx="10" fill="#f6efe0"/>'
    '<g font-family="Inter,Arial" font-weight="800">'
    '<rect x="40" y="40" width="58" height="34" rx="6" fill="#1f3a66"/><text x="69" y="63" font-size="16" fill="#fff" text-anchor="middle">USD</text>'
    '<rect x="40" y="96" width="58" height="34" rx="6" fill="#c8503a"/><text x="69" y="119" font-size="16" fill="#fff" text-anchor="middle">VND</text>'
    '</g>'
    '<path d="M112 58 h70" stroke="#1f3a66" stroke-width="6" stroke-linecap="round"/><polygon points="196,58 180,48 180,68" fill="#1f3a66"/>'
    '<path d="M196 112 h-70" stroke="#c8503a" stroke-width="6" stroke-linecap="round"/><polygon points="112,112 128,102 128,122" fill="#c8503a"/>'))

# Năng lượng 2: giàn bơm dầu
ICONS["energy2"] = ("#e39a52", (
    '<rect x="0" y="134" width="240" height="36" fill="#7a4a2a"/><circle cx="196" cy="40" r="20" fill="#f6dc8a"/>'
    '<polygon points="84,134 104,70 124,134" fill="none" stroke="#2a2a33" stroke-width="6"/>'
    '<line x1="40" y1="76" x2="170" y2="58" stroke="#2a2a33" stroke-width="10" stroke-linecap="round"/>'
    '<path d="M166 46 q18 0 18 18 v20 h-10 v-20 q0 -8 -8 -8z" fill="#2a2a33"/><line x1="179" y1="84" x2="179" y2="134" stroke="#2a2a33" stroke-width="3"/>'
    '<circle cx="104" cy="68" r="7" fill="#c8503a"/><rect x="28" y="70" width="26" height="30" rx="4" fill="#c8503a"/>'
    '<rect x="196" y="110" width="30" height="24" rx="4" fill="#1f3a66"/>'))

# Vĩ mô 2: nhiệt kế lạm phát + nhãn giá
ICONS["globe2"] = ("#5a83b8", (
    '<rect x="56" y="22" width="26" height="100" rx="13" fill="#f6efe0"/><circle cx="69" cy="128" r="22" fill="#f6efe0"/>'
    '<rect x="63" y="56" width="12" height="70" rx="6" fill="#c8503a"/><circle cx="69" cy="128" r="15" fill="#c8503a"/>'
    + "".join(f'<rect x="84" y="{34+i*16}" width="10" height="3" fill="#f6efe0"/>' for i in range(5))
    + '<g transform="rotate(-14 170 88)"><path d="M124 64 h80 a8 8 0 0 1 8 8 v44 a8 8 0 0 1 -8 8 h-80 l-20 -30z" fill="#f0c24b"/>'
    '<circle cx="122" cy="94" r="6" fill="#5a83b8"/>'
    '<text x="170" y="104" font-size="34" font-weight="800" text-anchor="middle" fill="#1f3a66" font-family="Inter,Arial">%</text></g>'))

# Công nghệ 2: laptop + đám mây
ICONS["tech2"] = ("#3f3d8f", (
    '<path d="M150 50 a22 22 0 0 1 42 -6 a18 18 0 0 1 14 34 h-58 a16 16 0 0 1 2 -28z" fill="#f6efe0"/>'
    '<rect x="40" y="62" width="120" height="74" rx="6" fill="#141c2e" stroke="#cfd4dc" stroke-width="4"/>'
    '<rect x="22" y="136" width="156" height="10" rx="4" fill="#cfd4dc"/>'
    '<polyline points="54,118 78,98 98,108 120,82 144,90" fill="none" stroke="#4cdb8a" stroke-width="4" stroke-linejoin="round"/>'
    '<g stroke="#f6efe0" stroke-width="2" stroke-dasharray="4 4"><line x1="172" y1="80" x2="152" y2="96"/></g>'))

# BĐS 2: ngôi nhà + chìa khoá
ICONS["realestate2"] = ("#e2a04e", (
    '<rect x="0" y="140" width="240" height="30" fill="#c27e30"/>'
    '<polygon points="34,86 100,32 166,86" fill="#c8503a"/><rect x="48" y="84" width="104" height="56" fill="#f6efe0"/>'
    '<rect x="88" y="104" width="24" height="36" fill="#8a6a3a"/><rect x="60" y="96" width="18" height="16" fill="#8fb4d6"/><rect x="122" y="96" width="18" height="16" fill="#8fb4d6"/>'
    '<g transform="translate(194 76) rotate(30)"><circle r="14" fill="none" stroke="#1f3a66" stroke-width="7"/>'
    '<rect x="12" y="-3.5" width="40" height="7" fill="#1f3a66"/><rect x="40" y="3" width="6" height="10" fill="#1f3a66"/><rect x="30" y="3" width="6" height="8" fill="#1f3a66"/></g>'))

# Tăng trưởng 2: cây mọc từ tiền xu
ICONS["growth2"] = ("#5aa877", (
    '<rect x="0" y="140" width="240" height="30" fill="#3e8e5e"/>' + stack(120, 134, 5, 60)
    + '<path d="M120 100 q0 -40 0 -62" stroke="#2c6d46" stroke-width="6" fill="none"/>'
    '<path d="M120 70 q-40 -6 -46 -34 q34 -2 46 34z" fill="#8ccf9b"/><path d="M120 54 q36 -10 46 -36 q-36 0 -46 36z" fill="#b8e6c1"/>'
    + coin(48, 118, 14) + coin(196, 116, 16)))

# Chính sách / pháp lý (mới): búa phán quyết + văn bản
ICONS["policy"] = ("#6f5b9a", (
    '<rect x="0" y="140" width="240" height="30" fill="#55457a"/>'
    + doc(30, 30, 96, 118, -6, 5)
    + '<circle cx="84" cy="124" r="14" fill="#c8503a"/>'
    '<g transform="translate(176 76) rotate(-35)"><rect x="-30" y="-14" width="60" height="28" rx="6" fill="#8a5a34"/><rect x="-36" y="-17" width="10" height="34" rx="3" fill="#a06b40"/><rect x="26" y="-17" width="10" height="34" rx="3" fill="#a06b40"/>'
    '<rect x="-5" y="14" width="10" height="64" rx="4" fill="#a06b40"/></g>'
    '<rect x="160" y="128" width="64" height="12" rx="4" fill="#8a5a34"/>'))

# Chính sách 2: trụ sở cơ quan nhà nước + con dấu
ICONS["policy2"] = ("#8a6db5", (
    '<rect x="0" y="138" width="240" height="32" fill="#6c529a"/>'
    + temple(40, 40, 110, "#f6efe0", "#e4dac0")
    + '<g transform="translate(192 98)"><rect x="-8" y="-40" width="16" height="30" rx="6" fill="#8a5a34"/><rect x="-24" y="-12" width="48" height="16" rx="5" fill="#c8503a"/>'
    '<rect x="-28" y="8" width="56" height="10" rx="3" fill="#c8503a" opacity=".6"/></g>'))

# Nhóm chủ đề -> 2 biến thể
FAM = {k: [k, k + "2"] for k in ["wallst", "trade", "bank", "gauge", "volume", "chart", "cash", "compass", "crane", "cert",
                                  "bond", "gold", "fx", "energy", "globe", "tech", "realestate", "growth", "policy"]}


# Hình có mũi tên chỉ hướng: tránh dùng ngược chiều với tin (tin "tăng" không dùng hình mũi tên giảm và ngược lại)
DIR = {"wallst": "giam", "energy": "giam", "volume": "tang", "growth": "tang", "globe": "tang", "tech": "tang", "crane": "tang"}


def pick(topic, day_index, used, chieu=None):
    """Chọn biến thể: luân phiên theo ngày; 2 tin cùng chủ đề trong ngày dùng 2 hình khác nhau; tôn trọng chiều tăng/giảm."""
    fam = FAM.get(topic) or FAM.get(str(topic).rstrip("2")) or FAM[DEFAULT]
    cand = [v for v in fam if DIR.get(v) in (None, chieu)] if chieu in ("tang", "giam") else fam
    cand = cand or [v for v in fam if v not in DIR] or fam
    n = used.get(fam[0], 0)
    used[fam[0]] = n + 1
    return cand[(day_index + n) % len(cand)]
