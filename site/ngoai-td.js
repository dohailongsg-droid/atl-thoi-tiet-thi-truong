/* Tab "Khối ngoại & Tự doanh": đọc data/ngoai_td.json (pipeline/td_tong_hop.py) và data/td_ctck.json (pipeline/td_ctck.py, có thể chưa có).
   Dùng lại class .qm-* và biến màu của tab Quỹ mở (quy-mo.js nạp CSS đó). Phần nào thiếu dữ liệu thì tự ẩn.
   Nhận xét tự động (nanXet) viết theo quy tắc trong claude/khoi-ngoai-tu-doanh-tab-spec.md; kiểm định: khối ngoại và tự doanh chưa có lợi thế, trang chỉ mô tả. */
(function () {
  'use strict';
  const SEC = document.getElementById('ngoai-td'), ROOT = document.getElementById('nt-root');
  if (!SEC || !ROOT || window.atlNgoaiTD) return;
  window.atlNgoaiTD = 1;

  /* ---------- tiện ích ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  function add(e, kids) {
    if (kids == null) return e;
    (Array.isArray(kids) ? kids : [kids]).forEach((c) => { if (c == null || c === false) return; e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c))); });
    return e;
  }
  function h(tag, cls, kids, attrs) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    return add(e, kids);
  }
  function sv(tag, attrs, kids) {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    return add(e, kids);
  }
  const num = (v) => typeof v === 'number' && isFinite(v);
  const n0 = (v) => Math.round(Math.abs(v)).toLocaleString('vi-VN');
  const fm = (v) => (v > 0.5 ? '+' : v < -0.5 ? '−' : '') + n0(v);
  const f1 = (v) => (num(v) ? Math.abs(v).toFixed(1).replace('.', ',') : '—');
  const pc = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + f1(v) + '%';
  const cls = (v) => (v > 0 ? 'qm-up' : v < 0 ? 'qm-dn' : 'qm-mu');
  const dmy = (s) => (s ? s.split('-').reverse().join('/') : '');
  const qlab = (q) => (q ? 'Q' + Math.ceil((q % 100) / 3) + '/' + Math.floor(q / 100) : '');

  let J = null, C = null;
  const S = { p: 'all', mf: 'all', csort: 'hs', cfil: 'all', all: false, cc: 'all' };
  const PARTS = {};
  function mount(key, fn) {
    const d = h('div', 'nt-part'); d.setAttribute('data-p', key); PARTS[key.split(' ')[0]] = { el: d, fn };
    return d;
  }
  function paint(key) {
    const p = PARTS[key]; if (!p) return;
    p.el.textContent = ''; const x = p.fn(); p.el.dataset.empty = x ? '' : '1'; if (x) p.el.appendChild(x);
    vis();
  }
  function vis() {
    for (const k in PARTS) {
      const p = PARTS[k], on = !p.el.dataset.empty && (S.p === 'all' ? p.el.getAttribute('data-p').split(' ').indexOf('all') >= 0 : p.el.getAttribute('data-p').split(' ').indexOf(S.p) >= 0);
      p.el.hidden = !on;
    }
  }
  function seg(items, cur, on, aria) {
    const d = h('div', 'atl-seg', null, { role: 'group', 'aria-label': aria || '' });
    items.forEach((it) => { const b = h('button', null, it.t, { type: 'button', 'aria-pressed': String(it.k === cur) }); b.addEventListener('click', () => on(it.k)); d.appendChild(b); });
    return d;
  }
  function tk(ma) {
    const b = h('button', 'qm-tk on', ma, { type: 'button' });
    b.addEventListener('click', () => { if (window.atlOpenProfile) window.atlOpenProfile(ma); });
    return b;
  }

  /* ---------- CSS bổ sung (phần còn lại dùng .qm-*) ---------- */
  const CSS = '' +
    '#nt-root{display:flex;flex-direction:column;gap:var(--cds-gap-lg);scroll-margin-top:calc(var(--atl-tabs-h,0px) + 8px)}' +
    '.nt-part{display:contents}.nt-part[hidden]{display:none!important}' +
    '.nt-duo{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:14px;align-items:center}' +
    '.nt-vs{font-size:11px;text-align:center;color:var(--color-fg-muted);border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:6px 10px;line-height:1.25}' +
    '.nt-who{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--color-fg-muted);margin-bottom:4px}' +
    '.nt-hero .qm-up{color:#6FE3A5!important}.nt-hero .qm-dn{color:#FF9AA8!important}' +
    '.nt-t4{grid-template-columns:repeat(2,minmax(0,1fr))!important}' +
    '.nt-t4 .qm-tile{min-width:0}.nt-t4 .v{display:flex;align-items:baseline;gap:6px;font-size:1.35rem;min-width:0}.nt-t4 .v .nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}.nt-t4 .v small{flex:none}' +
    '.nt-chips{display:flex;flex-wrap:wrap;gap:8px}.nt-chips .qm-chip{font-weight:500}.nt-chips b{font-weight:700;margin-left:6px}' +
    '.nt-sub{display:flex;flex-wrap:wrap;gap:8px}' +
    '.nt-scr{overflow-x:auto}.nt-scr table{min-width:36rem}' +
    '.nt-ng{display:grid;grid-template-columns:minmax(0,10rem) minmax(0,1fr) 3.6rem;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--color-border-line);font-size:13px}' +
    '.nt-ng .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nt-ng .vv{text-align:right;font-size:12px;font-weight:600;line-height:1.35}' +
    '.nt-hb{display:grid;grid-template-columns:1fr 1fr;height:8px;margin:2px 0}.nt-hb .l{display:flex;justify-content:flex-end;border-right:1px solid var(--color-fg-muted)}.nt-hb .r{display:flex}.nt-hb i{display:block;height:100%;border-radius:3px}' +
    '.nt-cols{columns:2 22rem;column-gap:28px}.nt-cols>*{break-inside:avoid}' +
    '.nt-cw{font-size:9.5px;font-weight:700;padding:0 4px;border-radius:3px;margin-left:5px;vertical-align:1px;background:var(--qm-soft);color:var(--color-fg-muted)}' +
    '.nt-mk{font-size:9.5px;font-weight:700;padding:0 4px;border-radius:3px;margin-left:4px;vertical-align:1px}.nt-mk.new{background:rgba(47,191,113,.18);color:var(--color-ok)}.nt-mk.out{background:rgba(242,102,122,.16);color:var(--color-bad)}' +
    '.nt-ar{font-size:10px;margin-left:3px}' +
    '.nt-k3{display:grid;grid-template-columns:repeat(auto-fit,minmax(7.5rem,1fr));gap:8px}.nt-k3 span{display:block;font-size:11.5px;color:var(--color-fg-muted)}.nt-k3 b{font-size:1.05rem;font-variant-numeric:tabular-nums}.nt-k3 em{display:block;font-style:normal;font-size:11px;color:var(--color-fg-muted)}' +
    '.nt-t10{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;font-size:12px;border-top:1px solid var(--color-border-line);padding-top:10px}.nt-t10 b{display:block}.nt-t10 span{font-size:11px;font-weight:600}' +
    '.nt-more summary{cursor:pointer;color:var(--color-fg-muted);font-size:13px;padding:8px 0;border-top:1px solid var(--color-border-line)}' +
    '.nt-cc2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:12px}.nt-ccw{display:flex;align-items:center;gap:18px;margin-top:10px;flex-wrap:wrap}' +
    '.nt-cclg{display:grid;gap:6px;flex:1;min-width:12rem}.nt-cclg div{display:grid;grid-template-columns:10px minmax(0,1fr) auto 5.5rem;gap:8px;align-items:center;font-size:13px}.nt-cclg i{width:10px;height:10px;border-radius:2px}.nt-cclg b{font-variant-numeric:tabular-nums}.nt-cclg em{font-style:normal;color:var(--color-fg-muted);text-align:right;font-variant-numeric:tabular-nums}' +
    '.nt-ccr{display:grid;grid-template-columns:5rem minmax(0,1fr) 3.2rem;gap:8px;align-items:center;padding:4px 0}.nt-ccr>span{text-align:right;font-size:12.5px;font-variant-numeric:tabular-nums}.nt-ccn{background:none;border:0;padding:0;text-align:left;font:inherit;font-weight:600;cursor:pointer;color:var(--color-fg)}.nt-ccr.on .nt-ccn{color:var(--qm-mid)}' +
    '.nt-ccb{display:flex;height:12px;border-radius:3px;overflow:hidden;gap:1px;background:var(--qm-soft)}.nt-ccb i{display:block;height:100%}.nt-cd{display:flex;gap:10px;align-items:center}' +
    '@media(max-width:760px){.nt-cc2{grid-template-columns:minmax(0,1fr)}}@media(max-width:560px){.nt-duo{grid-template-columns:minmax(0,1fr)}.nt-vs{justify-self:start}.nt-k3{grid-template-columns:minmax(0,1fr)}.nt-t10{grid-template-columns:repeat(2,minmax(0,1fr))}.nt-ng{grid-template-columns:minmax(0,7rem) minmax(0,1fr) 3.4rem}}';
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  /* ---------- nhận xét tự động ---------- */
  function nhanXet() {
    const nn = J.ngoai, td = J.td; if (!nn || !td) return null;
    const N = [], ma = J.ma || [];
    const nxn = (J.nganh || []).map((r) => ({ n: r.nganh, a: r.ngoai3 || 0, b: r.td3 || 0, t: (r.ngoai3 || 0) + (r.td3 || 0), h: r.hang_dcd }));
    let tieuDe;
    if (nn.p3 < 0 && td.p3 > 0) tieuDe = td.p3 >= -nn.p3 * 0.8 ? 'Ngoại rút, tự doanh đỡ gần hết: chưa phải rút tiền tổ chức trên diện rộng.' : 'Ngoại rút mạnh hơn phần tự doanh đỡ: áp lực tổ chức nghiêng về bán.';
    else if (nn.p3 > 0 && td.p3 > 0) tieuDe = 'Hai khối tổ chức cùng mua: dòng tiền lớn đang đồng thuận.';
    else if (nn.p3 < 0 && td.p3 < 0) tieuDe = 'Hai khối tổ chức cùng rút: giai đoạn phòng thủ, ưu tiên giữ tiền.';
    else tieuDe = 'Ngoại mua, tự doanh chốt: dòng tiền tổ chức chưa thống nhất.';
    const cu = J.ngay && (Date.now() - Date.parse(J.ngay + 'T08:00:00Z')) / 864e5 > 5;   /* số chưa cập nhật tới phiên mới: ghi rõ mốc */
    if (cu) tieuDe = 'Đến ' + dmy(J.ngay) + ', ' + tieuDe.charAt(0).toLowerCase() + tieuDe.slice(1);
    let s = 'Ngoại ' + (nn.p3 < 0 ? 'bán' : 'mua') + ' ròng ' + n0(nn.p3) + ' tỷ trong 3 phiên';
    if (num(nn.phan_vi)) { if (nn.phan_vi <= 10) s += ', thuộc nhóm 10% bán mạnh nhất trong 1 năm'; else if (nn.phan_vi >= 90) s += ', thuộc nhóm 10% mua mạnh nhất trong 1 năm'; }
    if (Math.abs(nn.chuoi) >= 5) s += ', phiên ' + (nn.chuoi < 0 ? 'bán' : 'mua') + ' thứ ' + Math.abs(nn.chuoi) + ' liên tiếp';
    s += '; tự doanh ' + (td.p3 > 0 ? 'mua' : 'bán') + ' ' + n0(td.p3) + ' tỷ';
    if (nn.p3 * td.p3 < 0) s += ', bù ' + Math.round(Math.min(1, Math.abs(td.p3 / nn.p3)) * 100) + '% phần ngoại ' + (nn.p3 < 0 ? 'bán' : 'mua');
    s += '. 20 phiên: ngoại ' + fm(nn.p20) + ' tỷ, tự doanh ' + fm(td.p20) + ' tỷ.';
    const Q = C && C.nhan_xet ? C.nhan_xet : null, qd = {};
    if (Q) (Q.dong || []).forEach((r) => { qd[r[0]] = r[1]; });
    if (qd['Mua bán ròng']) s += ' Danh mục ' + qlab(C.quy) + ': ' + qd['Mua bán ròng'];
    N.push(['Toàn cảnh', s]);
    const xn = nxn.filter((x) => x.a > 0 && x.b > 0).find((x) => x.h && x.h <= 3), lech = nxn.find((x) => x.h && x.h <= 3 && x.a < 0 && Math.abs(x.a) >= 200);
    const dcd = [];
    if (xn) dcd.push(xn.n + ' đứng #' + xn.h + ' Dòng chủ đạo và được cả hai khối mua.');
    if (lech) dcd.push(lech.n + ' đứng #' + lech.h + ' Dòng chủ đạo nhưng ngoại rút ' + n0(lech.a) + ' tỷ' + (lech.b > 0 ? ', tự doanh đỡ ' + n0(lech.b) + ' tỷ' : '') + ': sóng ngành dựa vào tiền trong nước.');
    if (dcd.length) N.push(['Dòng chủ đạo', dcd.join(' ')]);
    const M = ma.map((r) => ({ m: r.ma, a: r.ngoai3 || 0, b: r.td3 || 0, cw: r.cw, w: r.gt3 ? ((r.ngoai3 || 0) + (r.td3 || 0)) / r.gt3 * 100 : 0, ld: r.long_dau ? (r.nganh || '') : '', nt: r.nn_truoc || 0, bb: r.bo_loc, t: (r.ngoai3 || 0) + (r.td3 || 0), a20: r.ngoai20 || 0, b20: r.td20 || 0 }));
    const cm = M.filter((x) => x.a > 0 && x.b > 0 && x.w >= 5).sort((x, y) => y.t - x.t), cb = M.filter((x) => x.a < 0 && x.b < 0 && x.w <= -5).sort((x, y) => x.t - y.t);
    const wt = (w) => (Math.abs(w) > 100 ? 'gấp ' + f1(Math.abs(w) / 100) + ' lần thanh khoản khớp, có thể là thỏa thuận' : f1(w) + '% thanh khoản');
    const mm = [];
    if (cm.length) mm.push(cm.slice(0, 2).map((x) => x.m + ' được cả hai khối mua ' + fm(x.t) + ' tỷ (' + wt(x.w) + ')' + (x.ld ? ', long đầu ' + x.ld : '')).join('; '));
    if (cb.length) mm.push(cb.slice(0, 2).map((x) => x.m + ' bị cả hai khối bán ' + n0(x.t) + ' tỷ (' + wt(x.w) + ')').join('; '));
    if (mm.length) N.push(['Mã 3 phiên', mm.join('. ') + '.']);
    const vao = nxn.filter((x) => x.a > 0 && x.b > 0).sort((x, y) => y.t - x.t), ra = nxn.filter((x) => x.a < 0 && x.b < 0).sort((x, y) => x.t - y.t);
    let g = '';
    if (vao.length) g += 'Cả hai khối cùng mua ' + vao.slice(0, 2).map((x) => x.n + ' (' + fm(x.t) + ')').join(', ');
    if (ra.length) g += (g ? '; cùng bán ' : 'Cả hai khối cùng bán ') + ra.slice(0, 2).map((x) => x.n + ' (' + fm(x.t) + ')').join(', ');
    if (!g) { const sa = nxn.slice().sort((x, y) => y.t - x.t); if (sa.length && sa[0].t > 0) g = 'Hút tiền nhất ' + sa[0].n + ' (' + fm(sa[0].t) + ')' + (sa[sa.length - 1].t < 0 ? ', bị rút nhất ' + sa[sa.length - 1].n + ' (' + fm(sa[sa.length - 1].t) + ')' : ''); }
    if (g) N.push(['Ngành 3 phiên', g + ' tỷ.']);
    const top = (k, sign) => M.filter((x) => sign * x[k] >= 20).sort((x, y) => sign * (y[k] - x[k])).slice(0, 3).map((x) => x.m + ' (' + fm(x[k]) + ')').join(', ');
    const g20 = (k) => { const u = top(k, 1), d = top(k, -1); return (u ? 'gom ' + u : '') + (u && d ? '; ' : '') + (d ? 'xả ' + d : ''); };
    const tdg = g20('b20'), ngg = g20('a20');
    if (tdg) N.push(['Tự doanh 20 phiên', tdg.charAt(0).toUpperCase() + tdg.slice(1) + ' tỷ.']);
    if (ngg) N.push(['Ngoại 20 phiên', ngg.charAt(0).toUpperCase() + ngg.slice(1) + ' tỷ.']);
    if (qd['Ai mua, ai bán']) N.push(['CTCK ' + qlab(C.quy), qd['Ai mua, ai bán'].charAt(0).toUpperCase() + qd['Ai mua, ai bán'].slice(1)]);
    if (qd['Khẩu vị']) N.push(['Khẩu vị', qd['Khẩu vị']]);
    if (qd['Cơ cấu']) N.push(['Cơ cấu ' + qlab(C.quy), qd['Cơ cấu']]);
    const lu = [], haveCW = ma.some((r) => r.cw), tdBuy = ma.filter((r) => r.td3 > 0).reduce((a, r) => a + r.td3, 0);
    if (haveCW && tdBuy > 0) { const share = ma.filter((r) => r.td3 > 0 && r.cw).reduce((a, r) => a + r.td3, 0) / tdBuy; if (share >= 0.5) lu.push(Math.round(share * 100) + '% lượng tự doanh mua ròng rơi vào mã có chứng quyền, phần lớn có thể là phòng hộ.'); }
    if (J.etf_tuan) lu.push('Tuần cơ cấu ETF: một phần ngoại bán ở mã lớn có thể là giao dịch của quỹ ETF.');
    if (lu.length) N.push(['Lưu ý', lu.join(' ')]);
    const dc = M.filter((x) => x.nt >= 10 && x.a > 0).slice(0, 3);
    if (dc.length) N.push(['Đổi chiều', 'Ngoại quay lại mua ' + dc.map((x) => x.m + ' (sau ' + x.nt + ' phiên bán)').join(', ') + '; cần 2–3 phiên xác nhận.']);
    const loc = M.filter((x) => x.bb && x.b > 0).slice(0, 3);
    if (loc.length) N.push(['Bộ lọc', loc.map((x) => x.m + ' (' + x.bb + ') có tự doanh mua ' + n0(x.b) + ' tỷ').join('; ') + '.']);
    return { tieuDe, chinh: N.slice(0, 8) };
  }
  /* vùng nhiệt kế theo TB7 (khung v1.2 của dự án) */
  function zone(nk) {
    if (!nk || !num(nk.tb7)) return null;
    const v = nk.tb7;
    if (v < 45) return { t: 'vùng 1 · Nghỉ đông', w: '30–50%, đề xuất khoảng 40%' };
    if (v < 55) return { t: 'vùng 2 · Gieo hạt (45–55)', w: '30–50%, đề xuất khoảng 40%' };
    if (v < 65) return { t: 'vùng 3 · Ra hoa', w: '50–70%, đề xuất khoảng 60%' };
    if (v < 70) return { t: 'vùng 4 · Lúa chín', w: '80–100%, đề xuất khoảng 90%, không margin' };
    if (v < 75) return { t: 'vùng 5 · Thân cá', w: 'giữ, không mở rộng' };
    return { t: 'vùng 6 · Thu hoạch', w: 'hạ về ~40%' };
  }

  /* ---------- các khối ---------- */
  function headBlock() {
    const chips = [['Tín hiệu', 'Mô tả, không phải tín hiệu mua'], ['Dòng tiền', 'Phiên ' + dmy(J.ngay)]];
    if (C && C.quy) chips.push(['Danh mục CTCK', qlab(C.quy)]);
    return h('div', null, [h('div', 'qm-head', [h('div', null, [h('h2', 'qm-title', 'Khối ngoại & Tự doanh đang làm gì?'),
      h('div', 'atl-note', 'Dòng tiền của hai khối tổ chức trên HOSE, cập nhật sau mỗi phiên.' + (C ? ' Danh mục các CTCK lớn cập nhật theo quý.' : '') + (J.ngay_td && J.ngay_gia && J.ngay_td < J.ngay_gia ? ' Số tự doanh công bố trễ vài phiên nên cả hai khối tính đến ' + dmy(J.ngay) + '.' : ''))]),
      h('div', 'nt-chips', chips.map((c) => h('span', 'qm-chip', [c[0], h('b', null, c[1])])))])]);
  }
  function side(r, who, accent) {
    const k = [h('div', 'nt-who', who),
      h('div', 'qm-nums', [h('div', 'qm-big ' + cls(r.p3), [fm(r.p3), h('small', null, '3 phiên')]), h('div', 'qm-big ' + cls(r.p20), [fm(r.p20), h('small', null, '20 phiên')])])];
    if (Math.abs(r.chuoi) >= 2) k.push(h('div', 'atl-note', 'Chuỗi: ' + (r.chuoi < 0 ? 'bán' : 'mua') + ' ròng ' + Math.abs(r.chuoi) + ' phiên liên tiếp'));
    return h('div', null, k);
  }
  function heroBlock() {
    const nn = J.ngoai, td = J.td; if (!nn || !td) return null;
    const rel = nn.p3 * td.p3 < 0 ? 'Ngược chiều' : 'Cùng chiều';
    const tot = nn.p3 + td.p3;
    const hero = h('div', 'atl-card qm-hero nt-hero', [h('div', 'atl-note', 'Mua/bán ròng · tỷ đồng'),
      h('div', 'nt-duo', [side(nn, 'Khối ngoại'), h('div', 'nt-vs', rel), side(td, 'Tự doanh')]),
      h('div', 'atl-note', ['Cộng hai khối 3 phiên: ', h('b', null, fm(tot) + ' tỷ', { style: 'color:#fff' })], { style: 'border-top:1px solid rgba(255,255,255,.16);padding-top:10px' })]);
    const tiles = [];
    const ng = (J.nganh || []).map((r) => Object.assign({ t: (r.ngoai3 || 0) + (r.td3 || 0) }, r));
    function tile(t, name, val, sub, up) {
      return h('div', 'qm-tile', [h('div', 'atl-note', t), h('div', 'v ' + (up ? 'qm-up' : 'qm-dn'), [h('span', 'nm', name, { title: name }), h('small', null, val)]), h('div', 'atl-note', sub)], { style: 'border-top-color:var(' + (up ? '--qm-top' : '--color-bad') + ')' });
    }
    if (ng.length) {
      const a = ng.slice().sort((x, y) => y.t - x.t)[0], b = ng.slice().sort((x, y) => x.t - y.t)[0];
      if (a.t > 0) tiles.push(tile('Ngành hút tiền nhất · 3 phiên', a.nganh, fm(a.t) + ' tỷ', 'ngoại ' + fm(a.ngoai3) + ' · tự doanh ' + fm(a.td3), true));
      if (b.t < 0) tiles.push(tile('Ngành bị rút nhất · 3 phiên', b.nganh, fm(b.t) + ' tỷ', 'ngoại ' + fm(b.ngoai3) + ' · tự doanh ' + fm(b.td3), false));
    }
    const ma = (J.ma || []).map((r) => Object.assign({ t: (r.ngoai3 || 0) + r.td3 }, r));
    const cm = ma.filter((r) => r.ngoai3 > 0 && r.td3 > 0).sort((x, y) => y.t - x.t)[0], cb = ma.filter((r) => r.ngoai3 < 0 && r.td3 < 0).sort((x, y) => x.t - y.t)[0];
    if (cm) tiles.push(tile('Mã hai khối cùng mua nhất', cm.ma, fm(cm.t) + ' tỷ', cm.gt3 ? 'bằng ' + f1(cm.t / cm.gt3 * 100) + '% thanh khoản 3 phiên' : '', true));
    if (cb) tiles.push(tile('Mã hai khối cùng bán nhất', cb.ma, fm(cb.t) + ' tỷ', cb.gt3 ? 'bằng ' + f1(Math.abs(cb.t) / cb.gt3 * 100) + '% thanh khoản 3 phiên' : '', false));
    return h('div', 'qm-row', [hero, tiles.length ? h('div', 'qm-tiles nt-t4', tiles) : null]);
  }
  function nhanXetBlock() {
    const X = nhanXet(); if (!X) return null;
    const row = (r) => h('div', 'qm-note', [h('b', null, r[0]), h('span', null, r[1])]);
    return h('div', 'atl-card', [h('h3', 'qm-h', 'Nhận xét phiên ' + dmy(J.ngay) + (C && C.nhan_xet ? ' · danh mục CTCK ' + qlab(C.quy) : '')), h('p', 'qm-lead', X.tieuDe), h('div', 'qm-notes', X.chinh.map(row))]);
  }
  function chartBlock() {
    const c = J.cum60; if (!c || !c.ngay || c.ngay.length < 10) return null;
    const n = c.ngay.length, W = 640, L = 52, Rr = 10, x = (i) => L + i * (W - L - Rr) / (n - 1);
    const vni = (c.vni || []).filter(num), hasV = vni.length === n;
    const svg = sv('svg', { viewBox: '0 0 640 270', width: '100%', role: 'img', 'aria-label': 'Lũy kế khối ngoại và tự doanh 60 phiên so với VN-Index' });
    const T = (txt, X, Y, a) => sv('text', { x: X, y: Y, 'text-anchor': a || 'start', fill: 'var(--color-fg-muted)', 'font-size': 11 }, txt);
    if (hasV) {
      const mn = Math.min.apply(null, vni), mx = Math.max.apply(null, vni), y1 = (t) => 18 + (mx - t) / ((mx - mn) || 1) * 86;
      add(svg, [T('VN-Index', L, 10), sv('polyline', { fill: 'none', stroke: 'var(--qm-vn)', 'stroke-width': 2, points: vni.map((t, i) => x(i) + ',' + y1(t)).join(' ') }), T(Math.round(mx), 4, y1(mx) + 4), T(Math.round(mn), 4, y1(mn) + 4)]);
    }
    const A = c.ngoai || [], B = c.td || [], all = A.concat(B).concat([0]), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), y2 = (t) => 140 + (hi - t) / ((hi - lo) || 1) * 100;
    add(svg, [T('Lũy kế (tỷ)', L, 132), sv('line', { x1: L, x2: W - Rr, y1: y2(0), y2: y2(0), stroke: 'var(--color-border-line)' }), T('0', 4, y2(0) + 4), T(fm(hi), 4, y2(hi) + 4), T(fm(lo), 4, y2(lo) + 4)]);
    if (A.length === n) add(svg, [sv('polyline', { fill: 'none', stroke: 'var(--qm-mid)', 'stroke-width': 2, points: A.map((t, i) => x(i) + ',' + y2(t)).join(' ') }), T('Ngoại ' + fm(A[n - 1]), W - Rr, y2(A[n - 1]) - 6, 'end')]);
    if (B.length === n) add(svg, [sv('polyline', { fill: 'none', stroke: 'var(--qm-cash)', 'stroke-width': 2, points: B.map((t, i) => x(i) + ',' + y2(t)).join(' ') }), T('Tự doanh ' + fm(B[n - 1]), W - Rr, y2(B[n - 1]) - 6, 'end')]);
    add(svg, [T(dmy(c.ngay[0]).slice(0, 5), L, 264), T(dmy(c.ngay[n - 1]).slice(0, 5), W - Rr, 264, 'end')]);
    const lg = h('div', 'qm-lg', [hasV ? h('span', null, [h('i', null, null, { style: 'background:var(--qm-vn)' }), 'VN-Index']) : null, A.length ? h('span', null, [h('i', null, null, { style: 'background:var(--qm-mid)' }), 'Khối ngoại lũy kế']) : null, h('span', null, [h('i', null, null, { style: 'background:var(--qm-cash)' }), 'Tự doanh lũy kế'])]);
    const ma = (J.ma || []).map((r) => Object.assign({ t: (r.ngoai3 || 0) + r.td3 }, r));
    const mini = (arr, up) => { const mx = Math.max.apply(null, arr.map((r) => Math.abs(r.t)).concat([1])); return arr.map((r) => h('div', 'qm-bar', [tk(r.ma), h('div', 't', h('i', null, null, { style: 'width:' + Math.abs(r.t) / mx * 100 + '%;background:var(' + (up ? '--qm-top' : '--color-bad') + ')' })), h('span', 'v ' + cls(r.t), fm(r.t))], { style: '--c1:3.6rem' })); };
    const cm = ma.filter((r) => r.ngoai3 > 0 && r.td3 > 0).sort((a, b) => b.t - a.t).slice(0, 5), cb = ma.filter((r) => r.ngoai3 < 0 && r.td3 < 0).sort((a, b) => a.t - b.t).slice(0, 5);
    const right = (cm.length || cb.length) ? h('div', 'atl-card', [h('h3', 'qm-h', 'Cả hai khối cùng chiều · 3 phiên'), h('div', 'atl-note', 'Ngoại + tự doanh, tỷ đồng'),
      cm.length ? h('div', null, [h('div', 'qm-up', 'Cùng mua', { style: 'font-weight:600;margin:8px 0 2px' })].concat(mini(cm, true))) : null,
      cb.length ? h('div', null, [h('div', 'qm-dn', 'Cùng bán', { style: 'font-weight:600;margin:10px 0 2px' })].concat(mini(cb, false))) : null]) : null;
    return h('div', 'qm-row', [h('div', 'atl-card qm-wide', [h('h3', 'qm-h', 'Lũy kế 60 phiên so với VN-Index'), h('div', 'atl-note', 'Hai khung dùng chung trục thời gian'), svg, lg]), right]);
  }
  function maBlock() {
    const R = (J.ma || []).slice(); if (!R.length) return null;
    const keep = (r) => S.mf === 'all' || (S.mf === 'cm' && r.ngoai3 > 0 && r.td3 > 0) || (S.mf === 'cb' && r.ngoai3 < 0 && r.td3 < 0) || (S.mf === 'nc' && r.ngoai3 * r.td3 < 0) || (S.mf === 'lt' && r.td_chuoi >= 3);
    const rows = R.filter(keep).slice(0, 30);
    const head = ['Mã', 'Ngoại 3p', 'Tự doanh 3p', 'Ngoại 20p', 'Tự doanh 20p', 'Chuỗi tự doanh'];
    const cell = (v) => h('td', cls(v), fm(v || 0));
    const tb = h('table', 'qm-tbl', [h('thead', null, h('tr', null, head.map((t, i) => h('th', null, t, { style: i ? 'text-align:right' : '' })))),
      h('tbody', null, rows.map((r) => h('tr', null, [h('td', null, [tk(r.ma), r.cw ? h('span', 'nt-cw', 'CW') : null]), cell(r.ngoai3), cell(r.td3), cell(r.ngoai20), cell(r.td20),
        h('td', cls(r.td_chuoi), r.td_chuoi > 0 ? 'mua ' + r.td_chuoi + ' phiên' : r.td_chuoi < 0 ? 'bán ' + (-r.td_chuoi) + ' phiên' : '—')])))]);
    tb.querySelectorAll('td:not(:first-child),th:not(:first-child)').forEach((e) => { e.style.textAlign = 'right'; });
    const f = seg([{ k: 'all', t: 'Tất cả' }, { k: 'cm', t: 'Cả hai cùng mua' }, { k: 'cb', t: 'Cả hai cùng bán' }, { k: 'nc', t: 'Ngược chiều' }, { k: 'lt', t: 'Tự doanh mua ≥3 phiên liền' }], S.mf, (k) => { S.mf = k; paint('ma'); }, 'Lọc theo mã');
    const haveCW = R.some((r) => r.cw);
    return h('div', 'atl-card', [h('h3', 'qm-h', 'Theo mã'), h('div', 'atl-note', 'Các mã thanh khoản trung bình 20 phiên từ 10 tỷ · tỷ đồng'), h('div', null, f, { style: 'margin:8px 0' }),
      h('div', 'nt-scr', tb), rows.length ? null : h('div', 'atl-note', 'Chưa có mã nào thoả điều kiện.'),
      h('div', 'qm-lg', [haveCW ? h('span', null, [h('span', 'nt-cw', 'CW'), ' có chứng quyền, tự doanh có thể đang phòng hộ']) : null, h('span', null, 'Bấm mã để mở Hồ sơ mã')])]);
  }
  function nganhBlock() {
    const L = (J.nganh || []).slice(); if (!L.length) return null;
    const mx = Math.max.apply(null, L.reduce((a, r) => a.concat([Math.abs(r.ngoai3 || 0), Math.abs(r.td3 || 0)]), [1]));
    const half = (v, c) => h('div', 'nt-hb', [h('div', 'l', v < 0 ? h('i', null, null, { style: 'width:' + (-v / mx * 100) + '%;background:' + c }) : null), h('div', 'r', v > 0 ? h('i', null, null, { style: 'width:' + (v / mx * 100) + '%;background:' + c }) : null)]);
    return h('div', 'atl-card', [h('h3', 'qm-h', 'Theo ngành · 3 phiên'), h('div', 'atl-note', 'Cộng các mã đủ thanh khoản · tỷ đồng'),
      h('div', 'nt-cols', L.map((r) => h('div', 'nt-ng', [h('span', 'n', r.nganh), h('div', null, [half(r.ngoai3 || 0, 'var(--qm-mid)'), half(r.td3 || 0, 'var(--qm-cash)')]),
        h('span', 'vv', [h('span', cls(r.ngoai3), fm(r.ngoai3 || 0)), h('br'), h('span', cls(r.td3), fm(r.td3 || 0))])])), { style: 'margin-top:10px' }),
      h('div', 'qm-lg', [h('span', null, [h('i', null, null, { style: 'background:var(--qm-mid)' }), 'Khối ngoại']), h('span', null, [h('i', null, null, { style: 'background:var(--qm-cash)' }), 'Tự doanh'])])]);
  }
  function ctckBlock() {
    if (!C || !(C.ctck || []).length) return null;
    const all = C.ctck, hasHS = all.filter((c) => num(c.hs_quy)), ranked = hasHS.slice().sort((a, b) => b.hs_quy - a.hs_quy);
    const v = (x) => (num(x) ? x : -1e9), hasMR = all.some((c) => num(c.mua_rong));
    const OPT = [['hs', 'Hiệu suất quý cao nhất', hasHS.length], ['mr', 'Mua ròng nhiều nhất', hasMR], ['cp', 'Tỷ trọng cổ phiếu cao nhất', 1], ['lai', 'Lãi trên giá vốn cao nhất', 1], ['qm', 'Quy mô lớn nhất', 1]].filter((o) => o[2]);
    if (!OPT.some((o) => o[0] === S.csort)) S.csort = OPT[0][0];
    const key = { hs: (c) => v(c.hs_quy), mr: (c) => v(c.mua_rong), cp: (c) => v(c.pct_cp), lai: (c) => v(c.lai_gv), qm: (c) => c.tong_ty || 0 }[S.csort];
    const chieu = (c) => (num(c.mua_rong) ? c.mua_rong : c.d_pct_cp);
    let list = all.filter((c) => S.cfil === 'all' || (S.cfil === 'nang' ? chieu(c) > 0 : chieu(c) < 0)).sort((a, b) => key(b) - key(a));
    const sel = h('select', 'qm-sel', OPT.map((o) => h('option', null, o[1], { value: o[0] })), { 'aria-label': 'Xếp theo' });
    sel.value = S.csort; sel.addEventListener('change', () => { S.csort = sel.value; paint('co'); });
    const fil = seg([{ k: 'all', t: 'Tất cả · ' + all.length }, { k: 'nang', t: hasMR ? 'Mua ròng' : 'Nâng cổ phiếu' }, { k: 'ha', t: hasMR ? 'Bán ròng' : 'Hạ cổ phiếu' }], S.cfil, (k) => { S.cfil = k; paint('co'); }, 'Lọc công ty');
    const MK = { up: h('span', 'nt-ar qm-up', '▲'), down: h('span', 'nt-ar qm-dn', '▼') };
    const card = (c) => {
      const rk = ranked.indexOf(c) + 1, showRk = ranked.length >= 5 && rk;
      const k3 = [];
      if (num(c.hs_quy)) k3.push(h('div', null, [h('span', null, 'Hiệu suất ' + qlab(C.quy) + ' ước tính'), h('b', cls(c.hs_quy), pc(c.hs_quy)), num(C.vn_quy) ? h('em', null, (c.hs_quy >= C.vn_quy ? 'hơn' : 'kém') + ' VN-Index ' + pc(C.vn_quy)) : null]));
      const nho = num(c.cp_ty) && c.cp_ty < 50;   // gần như không giữ cổ phiếu: % lãi và mua ròng không có ý nghĩa
      if (!nho && num(c.mua_rong)) k3.push(h('div', null, [h('span', null, 'Mua/bán ròng ' + qlab(C.quy)), h('b', cls(c.mua_rong), fm(c.mua_rong) + ' tỷ'), h('em', null, 'theo giá vốn')]));
      if (!nho && num(c.lai_gv)) k3.push(h('div', null, [h('span', null, 'Lãi trên giá vốn'), h('b', cls(c.lai_gv), pc(c.lai_gv)), h('em', null, num(c.lai_gv_truoc) ? 'quý trước ' + pc(c.lai_gv_truoc) : 'chưa thực hiện')]));
      k3.push(h('div', null, [h('span', null, 'Danh mục tự doanh'), h('b', null, num(c.tong_ty) ? n0(c.tong_ty) + ' tỷ' : '—'), h('em', null, 'cổ phiếu, trái phiếu, CCTG…')]));
      const t10 = (c.top10 || []).map((m) => h('div', null, [h('b', null, [m.ma, m.mk === 'new' ? h('span', 'nt-mk new', 'MỚI') : MK[m.mk] ? MK[m.mk].cloneNode(true) : null]), n0(m.gt) + ' ', num(m.lai) ? h('span', cls(m.lai), pc(m.lai)) : null]));
      if (num(c.cp_ty)) k3.push(h('div', null, [h('span', null, 'Cổ phiếu niêm yết'), h('b', null, n0(c.cp_ty) + ' tỷ'), h('em', null, nho ? 'gần như không giữ cổ phiếu' : (num(c.pct_cp) ? f1(c.pct_cp) + '% danh mục' : '') + (num(c.d_pct_cp) ? ' · ' + (c.d_pct_cp >= 0 ? 'nâng' : 'hạ') + ' ' + f1(c.d_pct_cp) + ' điểm' : ''))]));
      const md = c.co_cau && ccSum(c.co_cau) > 0 ? donut(c.co_cau, 46) : null;
      return h('div', 'atl-card', [h('div', null, [h('span', 'nt-cd', [md, h('span', null, [h('span', null, c.ten, { style: 'font-weight:700;font-size:1.1rem;display:block' }), md ? h('span', 'atl-note', n0(ccSum(c.co_cau)) + ' tỷ đầu tư và tiền') : null])]), showRk ? h('span', 'qm-chip ' + (rk <= 2 ? 'top' : rk > ranked.length - 2 ? 'bad' : ''), 'Hiệu suất #' + rk + '/' + ranked.length) : null], { style: 'display:flex;justify-content:space-between;align-items:baseline;gap:8px' }),
        h('div', 'nt-k3', k3),
        t10.length ? h('div', null, [h('div', 'atl-note', ['Mã nêu tên trong BCTC · tỷ đồng · lãi/lỗ trên giá vốn ', (c.ban_het || []).length ? h('span', 'nt-mk out', 'Bán hết: ' + c.ban_het.join(', ')) : null], { style: 'font-weight:600;margin-bottom:6px' }), h('div', 'nt-t10', t10),
          num(c.khac_ty) ? h('div', 'atl-note', ['Mã khác (không nêu tên): ' + n0(c.khac_ty) + ' tỷ', num(c.khac_lai) ? ' · ' : null, num(c.khac_lai) ? h('span', cls(c.khac_lai), pc(c.khac_lai)) : null], { style: 'margin-top:6px' }) : null])
          : (!nho && num(c.cp_ty) ? h('div', 'atl-note', 'BCTC quý không nêu tên mã cổ phiếu đang nắm.') : null)]);
    };
    return h('div', null, [h('div', 'qm-sech', [h('div', null, [h('h3', 'qm-h', 'Từng CTCK · cổ phiếu niêm yết cuối ' + qlab(C.quy)), h('div', 'atl-note', 'Các công ty có danh mục tự doanh lớn · số liệu từ báo cáo quý, chậm 30–45 ngày')]),
      h('div', null, [h('label', 'atl-note', 'Xếp theo ', { style: 'margin-right:6px' }), sel], { style: 'display:flex;align-items:center;gap:6px' })]),
      all.some((c) => (c.top10 || []).length) ? h('div', 'qm-lg', [h('span', null, [h('b', 'qm-up', '▲ '), 'giá vốn tăng ≥10% so quý trước']), h('span', null, [h('b', 'qm-dn', '▼ '), 'giá vốn giảm ≥10%']), h('span', null, [h('span', 'nt-mk new', 'MỚI'), ' mới vào top 10'])]) : null,
      h('div', null, fil, { style: 'margin:8px 0' }), h('div', 'qm-cards', list.map(card)),
      h('div', 'atl-note', C.han_che || '', { style: 'margin-top:8px' })]);
  }

  /* ---------- cơ cấu danh mục: tròn + thanh 100% ---------- */
  const CC = [['cp', 'Cổ phiếu niêm yết', 'var(--qm-cp)'], ['tp', 'Trái phiếu', '#3BA889'], ['tg', 'Tiền gửi & CCTG', '#9B7FD1'], ['tien', 'Tiền mặt', 'var(--qm-cash)'], ['khac', 'Khác', 'var(--qm-gray)']];
  const ccSum = (cc) => CC.reduce((a, k) => a + (cc[k[0]] || 0), 0);
  function donut(cc, size, mid, sub) {
    const tot = ccSum(cc), R = 42, w = size >= 120 ? 14 : 16, Cf = 2 * Math.PI * R;
    const g = sv('svg', { viewBox: '0 0 100 100', width: size, height: size, role: 'img', 'aria-label': CC.map((k) => k[1] + ' ' + f1((cc[k[0]] || 0) / tot * 100) + '%').join(', ') });
    add(g, sv('circle', { cx: 50, cy: 50, r: R, fill: 'none', stroke: 'var(--qm-soft)', 'stroke-width': w }));
    let off = 0;
    CC.forEach((k) => { const v = (cc[k[0]] || 0) / (tot || 1) * Cf; if (v <= 0) return;
      add(g, sv('circle', { cx: 50, cy: 50, r: R, fill: 'none', stroke: k[2], 'stroke-width': w, 'stroke-dasharray': Math.max(v - 0.6, 0) + ' ' + Cf, 'stroke-dashoffset': -off, transform: 'rotate(-90 50 50)' })); off += v; });
    if (mid) add(g, [sv('text', { x: 50, y: sub ? 49 : 54, 'text-anchor': 'middle', 'font-size': sub ? 15 : 17, 'font-weight': 700, fill: 'var(--color-fg)' }, mid), sub ? sv('text', { x: 50, y: 63, 'text-anchor': 'middle', 'font-size': 8.5, fill: 'var(--color-fg-muted)' }, sub) : null]);
    return g;
  }
  function coCauBlock() {
    const L = ((C && C.ctck) || []).filter((c) => c.co_cau && ccSum(c.co_cau) > 0); if (L.length < 3) return null;
    const all = {}; CC.forEach((k) => { all[k[0]] = L.reduce((a, c) => a + (c.co_cau[k[0]] || 0), 0); });
    const cvAll = L.reduce((a, c) => a + (c.cho_vay_ty || 0), 0);
    const cur = S.cc === 'all' ? null : L.find((c) => c.ten === S.cc); const cc = cur ? cur.co_cau : all, tot = ccSum(cc), cv = cur ? cur.cho_vay_ty : cvAll;
    const legend = h('div', 'nt-cclg', CC.map((k) => h('div', null, [h('i', null, null, { style: 'background:' + k[2] }), h('span', null, k[1]), h('b', null, f1((cc[k[0]] || 0) / tot * 100) + '%'), h('em', null, n0(cc[k[0]] || 0) + ' tỷ')])));
    const pick = h('select', 'qm-sel', [h('option', null, 'Toàn bộ ' + L.length + ' công ty', { value: 'all' })].concat(L.slice().sort((a, b) => ccSum(b.co_cau) - ccSum(a.co_cau)).map((c) => h('option', null, c.ten, { value: c.ten }))), { 'aria-label': 'Chọn công ty' });
    pick.value = cur ? cur.ten : 'all'; pick.addEventListener('change', () => { S.cc = pick.value; paint('quy'); });
    const left = h('div', 'atl-card', [h('div', null, [h('h3', 'qm-h', 'Cơ cấu danh mục ' + qlab(C.quy)), pick], { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap' }),
      h('div', 'atl-note', 'Đầu tư tài chính và tiền, chưa gồm cho vay'),
      h('div', 'nt-ccw', [donut(cc, 170, n0(tot), 'tỷ đồng'), legend]),
      h('div', 'atl-note', 'Khác: cổ phiếu chưa niêm yết, ủy thác đầu tư, chứng chỉ quỹ, cổ phiếu phòng hộ chứng quyền.', { style: 'margin-top:8px' }),
      num(cv) && cv > 0 ? h('div', 'atl-note', ['Cho vay margin, ứng trước: ', h('b', null, n0(cv) + ' tỷ'), ' (' + f1(cv / tot * 100) + '% so với khối trên)'], { style: 'margin-top:8px' }) : null]);
    const rows = L.slice().sort((a, b) => b.co_cau.cp / ccSum(b.co_cau) - a.co_cau.cp / ccSum(a.co_cau)).map((c) => {
      const t = ccSum(c.co_cau);
      return h('div', 'nt-ccr' + (S.cc === c.ten ? ' on' : ''), [h('button', 'nt-ccn', c.ten, { type: 'button' }), h('div', 'nt-ccb', CC.map((k) => (c.co_cau[k[0]] || 0) > 0 ? h('i', null, null, { style: 'width:' + c.co_cau[k[0]] / t * 100 + '%;background:' + k[2], title: k[1] + ' ' + f1(c.co_cau[k[0]] / t * 100) + '%' }) : null)), h('span', null, f1(c.co_cau.cp / t * 100) + '%')]);
    });
    rows.forEach((r, i) => r.querySelector('button').addEventListener('click', () => { const n = r.querySelector('button').textContent; S.cc = S.cc === n ? 'all' : n; paint('quy'); }));
    const right = h('div', 'atl-card', [h('h3', 'qm-h', 'Từng công ty'), h('div', 'atl-note', 'Xếp theo tỷ trọng cổ phiếu niêm yết · bấm tên để xem tròn'), h('div', null, rows, { style: 'margin-top:8px' }),
      h('div', 'qm-lg', CC.map((k) => h('span', null, [h('i', null, null, { style: 'background:' + k[2] }), k[1]])))]);
    const mr = ((C && C.ctck) || []).filter((c) => num(c.mua_rong) && Math.abs(c.mua_rong) >= 1).sort((a, b) => b.mua_rong - a.mua_rong), mx = Math.max.apply(null, mr.map((c) => Math.abs(c.mua_rong)).concat([1]));
    const bars = mr.length >= 3 ? h('div', 'atl-card', [h('h3', 'qm-h', 'Mua/bán ròng cổ phiếu ' + qlab(C.quy)), h('div', 'atl-note', 'Tỷ đồng · ước tính theo thay đổi giá vốn cổ phiếu niêm yết'),
      h('div', null, mr.map((c) => h('div', 'qm-bar', [h('span', null, c.ten), h('div', 't', h('i', null, null, { style: 'width:' + Math.abs(c.mua_rong) / mx * 100 + '%;background:var(' + (c.mua_rong > 0 ? '--qm-top' : '--color-bad') + ')' })), h('span', 'v ' + cls(c.mua_rong), fm(c.mua_rong))], { style: '--c1:4.6rem' })), { style: 'margin-top:8px' })]) : null;
    return h('div', null, [h('div', 'nt-cc2', [left, right]), bars ? h('div', null, bars, { style: 'margin-top:12px' }) : null]);
  }

  function build() {
    ROOT.textContent = '';
    const sub = h('div', 'nt-sub');
    const names = [['all', 'Tổng quan'], ['nx', 'Nhận xét'], ['ng', 'Ngành'], ['ma', 'Theo mã']]; if (C && (C.ctck || []).length) names.push(['co', 'Từng CTCK']);
    const rs = () => { sub.textContent = ''; sub.appendChild(seg(names.map((n) => ({ k: n[0], t: n[1] })), S.p, (k) => { S.p = k; rs(); vis(); }, 'Chọn khối')); };
    rs();
    add(ROOT, [mount('head all nx ma ng co', headBlock), sub, mount('hero all', heroBlock), mount('nx all', nhanXetBlock), mount('quy co', coCauBlock), mount('chart all', chartBlock), mount('ng all', nganhBlock), mount('ma all', maBlock), mount('co all', ctckBlock),
      h('div', 'qm-foot', 'Thông tin chỉ mang tính tham khảo, không phải khuyến nghị đầu tư chính thức.')]);
    for (const k in PARTS) paint(k);
  }

  /* ---------- nạp dữ liệu ---------- */
  function getJ(u) { return fetch(u, { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).catch(() => null); }
  function ready(cb) {
    if (document.getElementById('qm-css')) return cb();
    if (!window.__qmLoading) { window.__qmLoading = 1; const sc = document.createElement('script'); sc.src = 'quy-mo.js?v=5'; document.head.appendChild(sc); }
    let t = 0; const iv = setInterval(() => { if (document.getElementById('qm-css') || ++t > 100) { clearInterval(iv); cb(); } }, 100);
  }
  Promise.all([getJ('data/ngoai_td.json'), getJ('data/td_ctck.json')]).then((a) => {
    J = a[0]; C = a[1];
    if (!J || !J.ngoai) { ROOT.textContent = ''; ROOT.appendChild(h('p', 'atl-note', 'Chưa có dữ liệu khối ngoại và tự doanh.')); return; }
    ready(build);
  });
})();
