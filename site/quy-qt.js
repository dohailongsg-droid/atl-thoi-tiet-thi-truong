/* Mục "Quỹ quốc tế" trong tab Quỹ & Tổ chức: đọc data/quy_qt.json (pipeline/quy_qt.py, chỉ kỳ đã duyệt). Phần nào thiếu dữ liệu thì tự ẩn. */
(function () {
  'use strict';
  var ROOT = document.getElementById('qt-root'); if (!ROOT || window.atlQuyQT) return; window.atlQuyQT = 1;
  function h(t, c, k, a) {
    var e = document.createElement(t); if (c) e.className = c; if (a) for (var i in a) e.setAttribute(i, a[i]);
    (Array.isArray(k) ? k : [k]).forEach(function (x) { if (x != null && x !== false && x !== '') e.appendChild(typeof x === 'object' ? x : document.createTextNode(String(x))); }); return e;
  }
  var CSS = '#qt-root{display:flex;flex-direction:column;gap:var(--cds-gap-lg,16px)}' +
    '#qt-root .qt-h{margin:0 0 10px;font-size:var(--cds-font-size-heading,17px);font-weight:600;display:flex;justify-content:space-between;gap:12px;align-items:baseline;flex-wrap:wrap}.qt-h small{font-weight:400;font-size:12px;color:var(--color-fg-muted)}' +
    '.qt-so{display:grid;grid-template-columns:repeat(auto-fit,minmax(11rem,1fr));gap:14px}.qt-so small,.qt-mo{color:var(--color-fg-muted);font-size:13px}.qt-so b{display:block;font-size:1.65rem;line-height:1.3;font-variant-numeric:tabular-nums}' +
    '.qt-kl{font-family:var(--font-anthropic-serif);font-size:1.45rem;line-height:1.35;margin:0 0 14px}.qt-4{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:14px 28px}.qt-4 div{border-top:1px solid var(--color-border-line);padding-top:10px}.qt-4 b{font-size:13px}.qt-4 p{margin:4px 0 0;line-height:1.55}' +
    '.qt-cuon{overflow-x:auto}.qt-b{width:100%;border-collapse:collapse;font-size:14px}.qt-b th{font-size:12px;font-weight:600;color:var(--color-fg-muted);text-align:left;padding:8px;border-bottom:1px solid var(--color-border-line);white-space:nowrap}.qt-b td{padding:10px 8px;border-bottom:1px solid var(--color-border-line);vertical-align:middle;line-height:1.45}.qt-b tr:last-child>td{border-bottom:0}.qt-b .g{text-align:center;white-space:nowrap}' +
    '.qt-ma{font:inherit;font-weight:700;font-size:13px;border:1px solid transparent;border-radius:7px;padding:4px 9px;margin:2px 5px 2px 0;cursor:pointer}.qt-ma.l{color:var(--color-ok);background:color-mix(in srgb,var(--color-ok) 14%,transparent)}.qt-ma.t{color:var(--color-bad);background:color-mix(in srgb,var(--color-bad) 14%,transparent)}.qt-ma:hover,.qt-ma:focus-visible,.qt-ma[aria-expanded=true]{border-color:currentColor;outline:0}' +
    '.qt-vien{display:inline-block;border:1px solid;border-radius:99px;padding:2px 11px;font-weight:600;font-size:12px;white-space:nowrap}.qt-t{color:var(--color-ok)}.qt-x{color:var(--color-bad)}.qt-v{color:var(--color-warn,#c9962e)}.qt-m{color:var(--color-fg-muted)}' +
    '.qt-q{cursor:pointer}.qt-q:hover td{background:color-mix(in srgb,var(--color-fg) 4%,transparent)}.qt-q button{font:inherit;font-weight:700;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left}.qt-cu td{opacity:.5}.qt-ct{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:10px 20px;background:color-mix(in srgb,var(--color-fg) 5%,transparent);border-radius:9px;padding:11px 14px}.qt-ct p{margin:2px 0 0}' +
    '.qt-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr));gap:var(--cds-gap-md,14px)}.qt-dk{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--color-border-line)}.qt-dk p{margin:2px 0 0}.qt-h+.qt-dk{border-top:0}' +
    '#qt-root .qt-b td{font-size:14px;white-space:normal}#qt-root .qt-b td.g{white-space:nowrap}.qt-tip{font-family:Inter,system-ui,sans-serif;position:fixed;z-index:9000;width:min(300px,calc(100vw - 24px));background:var(--cds-surface-popover,var(--color-panel));color:var(--color-fg);border:1px solid var(--cds-border,var(--color-border-line));border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.35);padding:12px 14px;font-size:14px;line-height:1.5}.qt-tip p{margin:4px 0 8px}.qt-tip button{font:inherit;font-size:13px;font-weight:600;background:none;border:0;padding:0;color:inherit;text-decoration:underline;text-underline-offset:3px;cursor:pointer}' +
    '@media(max-width:700px){.qt-b.gap thead{display:none}.qt-b.gap,.qt-b.gap tbody,.qt-b.gap tr,.qt-b.gap td{display:block;width:auto}.qt-b.gap tr{padding:10px 0;border-bottom:1px solid var(--color-border-line)}.qt-b.gap tr:last-child{border-bottom:0}.qt-b.gap td{border:0;padding:3px 0;text-align:left}.qt-b.gap td[data-n]:before{content:attr(data-n)": ";color:var(--color-fg-muted);font-size:13px}.qt-b.gap td.rong{display:none}}';
  document.head.appendChild(h('style', '', CSS));
  var LOP = { 'Tăng': 'qt-t', 'Hạ': 'qt-x', 'Chọn lọc': 'qt-v', 'Trung lập': 'qt-m', 'Đã kiểm': 'qt-t', 'Có lịch': 'qt-t', 'Có lợi': 'qt-t', 'Bất lợi': 'qt-x', 'Chưa tới lượt': 'qt-v', 'Đã có': 'qt-t', 'Chưa': 'qt-x', 'Chưa thấy lợi': 'qt-v', 'Chưa kiểm': 'qt-m', 'Đúng': 'qt-t', 'Sai': 'qt-x', 'Một phần': 'qt-v' };
  function vien(s) { return h('span', 'qt-vien ' + (LOP[s] || 'qt-m'), s); }
  function ng(s) { var p = s.split('-').map(Number); return p.length > 2 ? p[2] + '/' + p[1] : p[1] + '/' + p[0]; }
  function the(k) { return h('div', 'atl-card', k); }

  /* ---------- ô lý do của từng mã: rê chuột, bấm hoặc dùng bàn phím ---------- */
  var tip = null, chu = null, ghim = false, hen = 0, luc = 0;
  function dong() { clearTimeout(hen); if (tip) tip.remove(); if (chu) chu.setAttribute('aria-expanded', 'false'); tip = chu = null; ghim = false; }
  function mo(b, ma, ly) {
    clearTimeout(hen); if (chu === b) return; dong(); chu = b; luc = window.scrollY; b.setAttribute('aria-expanded', 'true');
    var x = h('button', '', 'Xem hồ sơ ' + ma, { type: 'button' }); x.addEventListener('click', function () { dong(); if (window.atlOpenProfile) window.atlOpenProfile(ma); });
    tip = h('div', 'qt-tip', [h('b', '', ma), h('p', '', ly || 'Chưa có giải thích.'), x], { role: 'dialog', 'aria-label': 'Lý do ' + ma });
    tip.addEventListener('pointerenter', function () { clearTimeout(hen); }); tip.addEventListener('pointerleave', cho);
    document.body.appendChild(tip);
    var r = b.getBoundingClientRect(), w = tip.offsetWidth, c = tip.offsetHeight;
    tip.style.left = Math.max(12, Math.min(r.left, document.documentElement.clientWidth - w - 12)) + 'px';
    tip.style.top = (r.bottom + c + 14 > window.innerHeight && r.top > c + 14 ? r.top - c - 6 : r.bottom + 6) + 'px';
  }
  function cho(e) { if (ghim || (e && e.pointerType !== 'mouse')) return; clearTimeout(hen); hen = setTimeout(dong, 220); }
  function ma(m, loai, ly) {
    var b = h('button', 'qt-ma ' + loai, m, { type: 'button', 'aria-expanded': 'false', 'aria-haspopup': 'dialog' });
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse' && !(ghim && chu)) mo(b, m, ly); });
    b.addEventListener('pointerleave', cho);
    b.addEventListener('click', function () { if (chu === b && ghim) return dong(); mo(b, m, ly); ghim = true; });
    return b;
  }
  document.addEventListener('pointerdown', function (e) { if (tip && !tip.contains(e.target) && e.target !== chu) dong(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tip) { var b = chu; dong(); b.focus(); } });
  window.addEventListener('scroll', function () { if (tip && Math.abs(window.scrollY - luc) > 40) dong(); }, { passive: true });
  window.addEventListener('atl-tab', dong);

  function bang(cot, dong_, lop) { return h('div', 'qt-cuon', h('table', 'qt-b ' + (lop || ''), [h('thead', '', h('tr', '', cot.map(function (c) { return h('th', c[1] || '', c[0], { scope: 'col' }); }))), h('tbody', '', dong_)])); }
  function td(k, ten, c) { var r = k == null || k === '' || (Array.isArray(k) && !k.length); return h('td', (c || '') + (r ? ' rong' : ''), r ? h('span', 'qt-m', '–') : k, ten ? { 'data-n': ten } : null); }

  function ve(J) {
    var N = J.nhan_dinh, moc = Math.max(Date.parse(N.ngay_cap_nhat), Date.now() - 45 * 864e5);
    var cu = function (q) { return moc - Date.parse(q.ngay_quan_diem) > 92 * 864e5; };
    var dem = function (c, v) { return J.quy.filter(function (q) { return !cu(q) && q[c] === v; }); };
    var im = J.quy.filter(function (q) { return !q.viet_nam; }).length, mn = dem('cp_moi_noi', 'Tăng');
    function o(ten, so, duoi, lop) { return so && h('div', '', [h('small', '', ten), h('b', lop || '', so), h('small', '', duoi)]); }
    var br = N.ngoai_ban_rong_nam.match(/^(.*?USD), (.*)$/) || [0, N.ngoai_ban_rong_nam, ''], mk = N.moc_mua_ke_tiep.split(/, (.*)/);
    var P = [];
    P.push(the(h('div', 'qt-so', [
      o('Nhìn về Việt Nam', dem('viet_nam', 'Tăng').length + ' tăng · ' + dem('viet_nam', 'Hạ').length + ' hạ', im + ' nơi không nhắc'),
      o('Cổ phiếu mới nổi', mn.length + ' tăng', mn.map(function (q) { return q.to_chuc; }).join(', '), 'qt-t'),
      o('Khối ngoại bán ròng ' + N.ngay_cap_nhat.slice(0, 4), br[1], br[2], 'qt-x'), o('Mốc mua kế tiếp', mk[0], mk[1])])));
    P.push(the([h('h3', 'qt-h', ['Họ nghĩ gì về Việt Nam', h('small', '', 'Cập nhật ' + N.ngay_cap_nhat.split('-').reverse().map(Number).join('/'))]), h('p', 'qt-kl', N.ket_luan),
      h('div', 'qt-4', [['Họ thích', N.thich, 'qt-t'], ['Họ ngại', N.ngai, 'qt-x'], ['Mức chú ý', N.muc_chu_y, ''], ['Góc nhìn ATL', N.goc_nhin, '']].map(function (x) { return x[1] && h('div', '', [h('b', x[2], x[0]), h('p', '', x[1])]); }))]));
    if (J.chu_de.length) P.push(the([h('h3', 'qt-h', ['Ai được lợi, ai bị thiệt', h('small', '', 'Bấm vào mã để xem lý do')]),
      bang([['Nếu điều này xảy ra'], ['Được lợi'], ['Bị thiệt'], ['Nhìn lại quá khứ'], ['Cơ sở', 'g']], J.chu_de.map(function (c) {
        var ds = function (l, k) { return l.map(function (m) { return ma(m, k, c.ly_do[m]); }); };
        return h('tr', '', [h('td', '', [h('b', '', c.chu_de), h('div', 'qt-mo', c.ai_noi)]), td(ds(c.duoc_loi, 'l'), 'Được lợi'), td(ds(c.bi_thiet, 't'), 'Bị thiệt'), td(c.nhin_lai_qua_khu), td(vien(c.co_so), '', 'g')]);
      }), 'gap')]));
    if ((J.the_gioi || []).length) P.push(the([h('h3', 'qt-h', ['Tiền thế giới đang chọn gì cho ' + (N.ngay_cap_nhat.slice(5, 7) > '10' ? +N.ngay_cap_nhat.slice(0, 4) + 1 : N.ngay_cap_nhat.slice(0, 4)), h('small', '', 'Cột “Với Việt Nam” là nhận định của ATL')]),
      bang([['Họ làm gì'], ['Vì sao'], ['Với Việt Nam'], ['Tác động', 'g']], J.the_gioi.map(function (c) {
        return h('tr', '', [h('td', '', [h('b', '', c.ho_chon), h('div', 'qt-mo', c.noi)]), td(c.vi_sao, 'Vì sao'), td(c.voi_viet_nam, 'Với Việt Nam'), td(vien(c.tac_dong), '', 'g')]);
      }), 'gap')]));
    var hang = [];
    J.quy.forEach(function (q) {
      var b = h('button', '', q.to_chuc, { type: 'button', 'aria-expanded': 'false' }), y = function (v) { return v ? h('b', LOP[v] || '', v) : ''; };
      var r = h('tr', 'qt-q' + (cu(q) ? ' qt-cu' : ''), [h('td', '', [b, ' ', h('span', 'qt-mo', ng(q.ngay_quan_diem) + (cu(q) ? ' · đã cũ' : ''))]), td(y(q.viet_nam), 'Việt Nam', 'g'), td(y(q.asean), 'ASEAN', 'g'), td(y(q.cp_moi_noi), 'Mới nổi', 'g'), td(y(q.my), 'Mỹ', 'g'), td(q.ua_thich, 'Ưa thích'), td(q.than_trong, 'Thận trọng')]);
      var c = h('tr', '', h('td', '', h('div', 'qt-ct', [['Vì sao', q.vi_sao], ['Lo nhất', q.lo_nhat], ['Với Việt Nam', q.voi_viet_nam]].map(function (x) { return x[1] && h('div', '', [h('span', 'qt-mo', x[0]), h('p', '', x[1])]); })), { colspan: 7 })); c.hidden = true; c.style.display = 'none';
      r.addEventListener('click', function () { c.hidden = !c.hidden; c.style.display = c.hidden ? 'none' : ''; b.setAttribute('aria-expanded', String(!c.hidden)); });
      hang.push(r, c);
    });
    P.push(the([h('h3', 'qt-h', ['Các quỹ đang nghiêng về đâu', h('small', '', 'Bấm vào từng dòng để xem lý do')]), bang([['Tổ chức'], ['Việt Nam', 'g'], ['ASEAN', 'g'], ['Mới nổi', 'g'], ['Mỹ', 'g'], ['Ưa thích'], ['Thận trọng']], hang, 'gap')]));
    var hai = [];
    if (J.dieu_kien.length) hai.push(the([h('h3', 'qt-h', 'Khi nào vốn ngoại quay lại')].concat(J.dieu_kien.map(function (d) { return h('div', 'qt-dk', [h('div', '', [h('b', '', d.viec), h('p', 'qt-mo', d.giai_thich)]), vien(d.tinh_trang)]); }))));
    if (J.doi_chieu.length) hai.push(the([h('h3', 'qt-h', 'Lời nói và thực tế')].concat(J.doi_chieu.map(function (d) { return h('div', 'qt-dk', [h('div', '', [h('b', '', ng(d.ngay_noi.slice(0, 7)) + ' · ' + d.ai_noi), h('p', '', d.ho_noi), d.thuc_te && h('p', 'qt-mo', d.thuc_te)]), vien(d.ket_qua)]); }))));
    if (hai.length) P.push(h('div', 'qt-2', hai));
    ROOT.textContent = ''; P.forEach(function (p) { ROOT.appendChild(p); });
  }
  fetch('data/quy_qt.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(ve).catch(function (e) { if (e) console.error(e); ROOT.textContent = ''; ROOT.appendChild(h('p', 'atl-note', 'Chưa có dữ liệu Quỹ quốc tế.')); });
})();
