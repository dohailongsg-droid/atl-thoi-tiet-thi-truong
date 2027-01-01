/* Khung "Sức khỏe bất động sản" trong thẻ Vĩ mô. Số nhập tay ở bat-dong-san.json, màu tính theo ngưỡng bên dưới. */
(function () {
  var $ = function (i) { return document.getElementById(i); }, NS = 'http://www.w3.org/2000/svg';
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function se(t, a, p, x) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; if (p) p.appendChild(e); return e; }
  function vn(x, d) { return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pt(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + vn(Math.abs(x), Math.abs(x) < 10 && x % 1 ? 1 : 0) + '%'; }
  var cuoi = function (a) { return a[a.length - 1]; }, TX = { 'font-size': 12, fill: 'currentColor', 'text-anchor': 'middle' };
  function khung(W, H, nhan) { return se('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'img', 'aria-label': nhan, style: 'display:block' }); }
  function cot(h, a, nhan) {
    var W = Math.max(280, Math.min(h.clientWidth || 600, 720)), H = 170, s = khung(W, H, nhan + ': ' + a.map(function (q) { return q[0] + ' ' + vn(q[1]); }).join(', ')), m = Math.max.apply(0, a.map(function (q) { return q[1]; })), b = W / a.length, w = Math.min(54, b * .62);
    a.forEach(function (q, i) { var x = b * i + b / 2, c = q[1] / m * 118; se('rect', { x: x - w / 2, y: 146 - c, width: w, height: c, rx: 3, fill: i === a.length - 1 ? 'var(--dl-xv)' : 'var(--cds-chart-muted)' }, s);
      se('text', Object.assign({ x: x, y: 140 - c }, TX), s, W < 480 ? vn(q[1] / 1000, 0) + 'k' : vn(q[1])); se('text', Object.assign({ x: x, y: 163, opacity: .7 }, TX), s, q[0]); });
    h.style.maxWidth = '720px'; h.appendChild(s);
  }
  function duong(h, a) {
    var W = Math.max(280, Math.min(h.clientWidth || 600, 720)), H = 210, s = khung(W, H, 'Dư nợ vay mua nhà và vay kinh doanh bất động sản, triệu tỷ đồng'), L = 30, R = W - 34;
    var nam = a.map(function (r) { var k = r.ky.split('/'); return k.length > 1 ? +k[1] - 1 + k[0] / 12 : +r.ky; }), n0 = nam[0], n1 = cuoi(nam), v = [].concat.apply([], a.map(function (r) { return [r.mua, r.kd]; })), lo = Math.min.apply(0, v), hi = Math.max.apply(0, v);
    var X = function (i) { return L + (nam[i] - n0) / (n1 - n0) * (R - L); }, Y = function (z) { return 168 - (z - lo) / (hi - lo) * 138; };
    var lg = mk('div'); lg.style.cssText = 'display:flex;flex-wrap:wrap;gap:4px 16px;font-size:.8rem;color:var(--color-fg-muted);margin:0 0 4px';
    [['mua', 'Vay mua nhà để ở', 'var(--dl-tp)'], ['kd', 'Vay kinh doanh BĐS', 'var(--dl-xv)']].forEach(function (k) {
      var o = mk('span'), i = mk('i'); i.style.cssText = 'display:inline-block;width:16px;height:3px;vertical-align:3px;margin-right:6px;background:' + k[2]; o.append(i, k[1]); lg.appendChild(o);
      se('polyline', { points: a.map(function (r, j) { return X(j) + ',' + Y(r[k[0]]); }).join(' '), fill: 'none', stroke: k[2], 'stroke-width': 2.2 }, s);
      a.forEach(function (r, j) { se('circle', { cx: X(j), cy: Y(r[k[0]]), r: 3.5, fill: k[2] }, s); var tren = k[0] === 'mua'; se('text', Object.assign({ x: X(j), y: Y(r[k[0]]) + (tren ? -10 : 18) }, TX), s, vn(r[k[0]], 2)); });
    });
    lg.appendChild(mk('span', '', 'triệu tỷ đồng'));
    a.forEach(function (r, j) { se('text', Object.assign({ x: X(j), y: 203, opacity: .7 }, TX), s, r.ky); });
    var t = mk('table', 'ap-tb'), hd = mk('tr'); hd.appendChild(mk('th', '', 'Tăng so cuối năm trước'));
    var b = a.filter(function (r) { return r.mua_pt != null; }); b.forEach(function (r) { hd.appendChild(mk('th', '', r.ky)); }); var th = mk('thead'), tb = mk('tbody'); th.appendChild(hd);
    [['mua_pt', 'Vay mua nhà'], ['kd_pt', 'Vay kinh doanh']].forEach(function (k) { var d = mk('tr'); d.appendChild(mk('td', '', k[1])); b.forEach(function (r) { d.appendChild(mk('td', '', pt(r[k[0]]))); }); tb.appendChild(d); });
    t.append(th, tb); h.style.maxWidth = '720px'; h.append(lg, s, t);
  }
  function ve(D) {
    var host = $('bds-ds'); if (!host) return;
    var tn = cuoi(D.tha_noi), g = D.giao_dich, t = D.ton_kho, n = cuoi(D.no), tp = D.trai_phieu, gn = cuoi(g), cung = g.length > 4 ? (gn[1] / g[g.length - 5][1] - 1) * 100 : null, tq = (cuoi(t)[1] / t[t.length - 2][1] - 1) * 100;
    var mau = function (xau, vua) { return xau ? 'r' : vua ? 'y' : 'g'; };
    var H = [
      [mau(tn.b >= 13, tn.b >= 11), 'Lãi vay mua nhà thả nổi', 'Xấu khi từ 13%', vn(tn.a) + '–' + vn(tn.b) + '%', 'Tháng ' + tn.ky, D.tha_noi.length > 2 ? function (h) { cot(h, D.tha_noi.map(function (r) { return [r.ky, (r.a + r.b) / 2]; }), 'Lãi thả nổi'); } : null],
      [mau(cung <= -10, cung < 0), 'Giao dịch mỗi quý', 'Xấu khi giảm từ 10% so cùng kỳ', vn(gn[1]), gn[0] + ' · ' + pt(cung) + ' so cùng kỳ', function (h) { cot(h, g, 'Giao dịch mỗi quý'); }],
      [mau(tq >= 10, tq > 0), 'Tồn kho của chủ đầu tư', 'Xấu khi tăng từ 10% so quý trước', vn(cuoi(t)[1]) + ' căn, nền', cuoi(t)[0] + ' · ' + D.ton_kho_tinh + ' · ' + pt(tq) + ' so quý trước', function (h) { cot(h, t, 'Tồn kho'); }],
      [mau(n.kd_pt > D.tin_dung_chung, n.kd_pt > D.tin_dung_chung / 2), 'Nợ vay kinh doanh BĐS', 'Xấu khi tăng nhanh hơn tín dụng chung', vn(n.kd, 2) + ' triệu tỷ', 'Tháng ' + n.ky + ' · ' + pt(n.kd_pt) + ' từ đầu năm', function (h) { duong(h, D.no); }],
      [mau(n.mua_pt < 0 || n.mua_pt > 25, n.mua_pt < 5), 'Nợ vay mua nhà để ở', 'Vàng khi gần như ngừng tăng (dưới 5%)', vn(n.mua, 2) + ' triệu tỷ', 'Tháng ' + n.ky + ' · ' + pt(n.mua_pt) + ' từ đầu năm', function (h) { duong(h, D.no); }],
      [mau(tp[0][1] >= 1e5, tp[0][1] >= 6e4), 'Trái phiếu BĐS đáo hạn', 'Xấu khi từ 100.000 tỷ mỗi năm', vn(tp[0][1]) + ' tỷ', 'Năm ' + tp[0][0] + (tp[1] ? ' · năm ' + tp[1][0] + ': ' + vn(tp[1][1]) + ' tỷ' : ''), function (h) { cot(h, tp, 'Trái phiếu BĐS đáo hạn, tỷ đồng'); }]
    ];
    host.textContent = '';
    H.forEach(function (r) {
      var it = mk('div', 'dl-lt'), l = mk('div'), v = mk('div', 'vl', r[3]), nm = mk('div', 'nm', r[1]); it.appendChild(mk('div', 'dot ' + r[0])); l.append(nm, mk('div', 'ng', r[2])); v.appendChild(mk('small', '', r[4])); it.append(l, v); host.appendChild(it);
      if (!r[5]) return;
      var o = mk('div', 'bds-bd'); o.hidden = true; o.style.cssText = 'grid-column:1/-1;padding:8px 0 4px;min-width:0'; it.appendChild(o);
      var mt = mk('span', '', ' ▾'); mt.style.cssText = 'color:var(--color-fg-muted);font-weight:400'; nm.appendChild(mt); it.style.cursor = 'pointer'; it.tabIndex = 0; it.setAttribute('role', 'button'); it.setAttribute('aria-expanded', 'false');
      var bam = function () { var mo = o.hidden; host.querySelectorAll('.bds-bd').forEach(function (x) { x.hidden = true; x.parentNode.setAttribute('aria-expanded', 'false'); }); if (mo) { o.hidden = false; o.textContent = ''; r[5](o); it.setAttribute('aria-expanded', 'true'); } };
      it.addEventListener('click', bam); it.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bam(); } });
    });
    if (D.ho_tro) {
      var f = mk('div', 'dl-cap', 'Biện pháp hỗ trợ'), lam = D.ho_tro.filter(function (r) { return r[3] === 'g'; }).length; f.style.marginTop = '1rem'; host.appendChild(f);
      host.appendChild(mk('p', 'dl-sub', 'Đang làm ' + lam + '/' + D.ho_tro.length + '. ' + D.ho_tro.slice(0, 2).filter(function (r) { return r[3] !== 'g'; }).map(function (r) { return r[0] + ': ' + r[1].toLowerCase(); }).join('. ') + '.'));
      var g2 = mk('div'); g2.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,19rem),1fr));gap:0 1.6rem'; host.appendChild(g2);
      D.ho_tro.forEach(function (r) { var o = mk('div'), l = mk('div'), d = mk('div', 'ng', r[2]), b = mk('b', '', (r[3] === 'g' ? '✓ ' : r[3] === 'y' ? '● ' : '✕ ') + r[1]); o.style.cssText = 'display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:7px 0;border-bottom:1px solid var(--color-border-line);font-size:.9rem'; l.appendChild(mk('div', '', r[0])); d.style.cssText = 'font-size:.78rem;color:var(--color-fg-muted)'; l.appendChild(d); b.style.cssText = 'font-size:.82rem;font-weight:600;white-space:nowrap;color:' + { g: 'var(--dl-ok)', y: 'var(--dl-y)', r: 'var(--dl-bad)' }[r[3]]; o.append(l, b); g2.appendChild(o); });
    }
    if (D.sau_ho_tro) {
      var c = mk('div', 'dl-cap', 'VN-Index sau khi được hỗ trợ'); c.style.marginTop = '1rem'; host.appendChild(c);
      var w = mk('div'), t2 = mk('table', 'ap-tb'), h2 = mk('tr'), b2 = mk('tbody'), t3 = mk('thead'); w.style.overflowX = 'auto';
      ['', '6 tháng sau', '12 tháng sau', 'Số lần tăng sau 12 tháng', 'Sụt sâu nhất trong 6 tháng'].forEach(function (x) { h2.appendChild(mk('th', '', x)); }); t3.appendChild(h2);
      D.sau_ho_tro.forEach(function (r) { var d = mk('tr'), p1 = function (x) { return (x > 0 ? '+' : '−') + vn(Math.abs(x), 1) + '%'; }; d.append(mk('td', '', r[0] + (r[1] ? ' (' + r[1] + ')' : '')), mk('td', r[2] < 0 ? 'm' : 'p', p1(r[2])), mk('td', r[3] < 0 ? 'm' : 'p', p1(r[3])), mk('td', '', r[4]), mk('td', 'm', p1(r[5]))); b2.appendChild(d); });
      t2.append(t3, b2); w.appendChild(t2); host.append(w, mk('p', 'dl-sub', 'Trung bình từ 2008 đến nay, mẫu rất ít. Thị trường thường còn sụt thêm sau tin hỗ trợ đầu tiên.'));
    }
    $('bds-h').innerHTML = 'Bất động sản: <b>' + H.filter(function (r) { return r[0] === 'r'; }).length + '/' + H.length + ' mục đang xấu</b>';
    var i = $('bds-i'), b = $('bds-n');
    ['Mỗi dòng so với một ngưỡng riêng, ghi ngay dưới tên. Ngưỡng chọn theo kinh nghiệm, chưa kiểm định, nên không cộng thành điểm chung.', 'Lãi thả nổi là khoảng khảo sát phổ biến sau khi hết ưu đãi, mỗi ngân hàng mỗi khác. Dư nợ 2024 và 2025, giao dịch và tồn kho quý 1/2026 được tính ngược từ số và tỷ lệ tăng đã công bố. Số tỉnh báo cáo tồn kho thay đổi theo quý.'].forEach(function (x) { b.appendChild(mk('p', '', x)); });
    i.addEventListener('click', function () { b.hidden = !b.hidden; i.setAttribute('aria-expanded', String(!b.hidden)); });
    $('dl-bd').hidden = false;
  }
  fetch('bat-dong-san.json?v=' + new Date().toISOString().slice(0, 10)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d) ve(d); }).catch(function () {});
})();
