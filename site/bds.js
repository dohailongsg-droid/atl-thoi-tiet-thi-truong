/* Khung "Sức khỏe bất động sản" trong thẻ Vĩ mô. Số nhập tay ở bat-dong-san.json, màu tính theo ngưỡng bên dưới. */
(function () {
  var $ = function (i) { return document.getElementById(i); }, NS = 'http://www.w3.org/2000/svg';
  function mk(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function se(t, a, p, x) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (x != null) e.textContent = x; if (p) p.appendChild(e); return e; }
  function vn(x, d) { return Number(x).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function pt(x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + vn(Math.abs(x), Math.abs(x) < 10 && x % 1 ? 1 : 0) + '%'; }
  var cuoi = function (a) { return a[a.length - 1]; }, TX = { 'font-size': 12, fill: 'currentColor', 'text-anchor': 'middle' };
  function khung(W, H, nhan) { return se('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', role: 'img', 'aria-label': nhan, style: 'display:block' }); }
  function ghi(h, x) { if (x) { var p = mk('p', 'dl-sub', x); p.style.cssText = 'font-size:.8rem;margin:4px 0 0'; h.appendChild(p); } }
  function cot(h, a, nhan, noi, gc) {
    var W = Math.max(280, Math.min(h.clientWidth || 600, 720)), H = 170, s = khung(W, H, nhan + ': ' + a.map(function (q) { return q[0] + ' ' + vn(q[1]); }).join(', ')), m = Math.max.apply(0, a.map(function (q) { return q[1]; })), b = W / a.length, w = Math.min(54, b * .66), T = Object.assign({}, TX, b < 46 ? { 'font-size': 10.5 } : {});
    a.forEach(function (q, i) { var x = b * i + b / 2, c = q[1] / m * 118; se('rect', { x: x - w / 2, y: 146 - c, width: w, height: c, rx: 3, fill: (noi ? q[0] === noi : i === a.length - 1) ? 'var(--dl-xv)' : 'var(--cds-chart-muted)' }, s);
      se('text', Object.assign({ x: x, y: 140 - c }, T), s, b < 62 ? vn(q[1] / 1000, 0) + 'k' : vn(q[1])); if (b >= 38 || (a.length - 1 - i) % 2 === 0) se('text', Object.assign({ x: x, y: 163, opacity: .7 }, T), s, q[0]); });
    h.style.maxWidth = '720px'; h.appendChild(s); ghi(h, gc);
  }
  function khoang(h, a) {
    var W = Math.max(280, Math.min(h.clientWidth || 600, 720)), H = 176, s = khung(W, H, 'Lãi vay mua nhà thả nổi: ' + a.map(function (r) { return r.ky + ' ' + r.a + ' đến ' + r.b + '%'; }).join(', ')), b = W / a.length, w = Math.min(44, b * .5), Y = function (z) { return 136 - (z - 9) / 8 * 120; };
    a.forEach(function (r, i) { var x = b * i + b / 2; se('rect', { x: x - w / 2, y: Y(r.b), width: w, height: Y(r.a) - Y(r.b), rx: 3, fill: i === a.length - 1 ? 'var(--dl-xv)' : 'var(--cds-chart-muted)' }, s);
      se('text', Object.assign({ x: x, y: Y(r.b) - 5 }, TX), s, vn(r.b) + '%'); se('text', Object.assign({ x: x, y: Y(r.a) + 14 }, TX), s, vn(r.a) + '%'); se('text', Object.assign({ x: x, y: 170, opacity: .7 }, TX), s, r.ky); });
    h.style.maxWidth = '720px'; h.appendChild(s); ghi(h, 'Khoảng phổ biến sau khi hết ưu đãi, gom từ nhiều khảo sát khác nhau nên chỉ để xem hướng.');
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
    a.forEach(function (r, j) { se('text', Object.assign({ x: X(j), y: 203, opacity: .7 }, TX), s, r.ky.replace(/^(\d+)\/20/, 'T$1/')); });
    var t = mk('table', 'ap-tb'), hd = mk('tr'); hd.appendChild(mk('th', '', 'Tăng so cuối năm trước'));
    var b = a.filter(function (r) { return r.mua_pt != null; }); b.forEach(function (r) { hd.appendChild(mk('th', '', r.ky.replace(/^(\d+)\/20/, 'T$1/'))); }); var th = mk('thead'), tb = mk('tbody'); th.appendChild(hd);
    [['mua_pt', 'Vay mua nhà'], ['kd_pt', 'Vay kinh doanh']].forEach(function (k) { var d = mk('tr'); d.appendChild(mk('td', '', k[1])); b.forEach(function (r) { d.appendChild(mk('td', '', pt(r[k[0]]))); }); tb.appendChild(d); });
    t.append(th, tb); t.style.whiteSpace = 'normal'; h.style.maxWidth = '720px'; h.append(lg, s, t);
  }
  function ve(D) {
    var host = $('bds-ds'); if (!host) return;
    var tn = cuoi(D.tha_noi), g = D.giao_dich, t = D.ton_kho, n = cuoi(D.no), tp = D.trai_phieu, gn = cuoi(g), cung = g.length > 4 ? (gn[1] / g[g.length - 5][1] - 1) * 100 : null, tq = (cuoi(t)[1] / t[t.length - 2][1] - 1) * 100;
    var mau = function (xau, vua) { return xau ? 'r' : vua ? 'y' : 'g'; };
    var t0 = D.trai_phieu_nam, it = tp.map(function (q) { return q[0]; }).indexOf(t0), b0 = tp[it], bt = tp[it - 1], bs = tp[it + 1];
    var H = [
      [mau(tn.b >= 13, tn.b >= 11), 'Lãi vay mua nhà thả nổi', 'Xấu khi từ 13%', vn(tn.a) + '–' + vn(tn.b) + '%', 'Tháng ' + tn.ky, function (h) { khoang(h, D.tha_noi); }],
      [mau(cung <= -10, cung < 0), 'Giao dịch mỗi quý', 'Xấu khi giảm từ 10% so cùng kỳ', vn(gn[1]), gn[0] + ' · ' + pt(cung) + ' so cùng kỳ', function (h) { cot(h, g, 'Giao dịch mỗi quý'); }],
      [mau(tq >= 10, tq > 0), 'Tồn kho của chủ đầu tư', 'Xấu khi tăng từ 10% so quý trước', vn(cuoi(t)[1]) + ' căn, nền', cuoi(t)[0] + ' · ' + D.ton_kho_tinh + ' · ' + pt(tq) + ' so quý trước', function (h) { cot(h, t, 'Tồn kho', null, D.ton_kho_ghi); }],
      [mau(n.kd_pt > D.tin_dung_chung, n.kd_pt > D.tin_dung_chung / 2), 'Nợ vay bất động sản', 'Xấu khi vay kinh doanh tăng nhanh hơn tín dụng chung', vn(n.kd + n.mua, 2) + ' triệu tỷ', 'T' + n.ky + ' · kinh doanh ' + pt(n.kd_pt) + ', mua nhà ' + pt(n.mua_pt) + ' từ đầu năm', function (h) { duong(h, D.no); }],
      [mau(b0[1] >= 1e5 && bt && b0[1] > bt[1], b0[1] >= 6e4), 'Trái phiếu BĐS đáo hạn', 'Xấu khi trên 100.000 tỷ và còn tăng', vn(b0[1]) + ' tỷ', 'Năm ' + t0 + (bt ? ' · năm ' + bt[0] + ': ' + vn(bt[1]) : '') + (bs ? ' · năm ' + bs[0] + ': ' + vn(bs[1]) : ''), function (h) { cot(h, tp, 'Trái phiếu BĐS đáo hạn, tỷ đồng', t0, D.trai_phieu_ghi); }]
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
      var f = mk('div', 'dl-cap', 'Biện pháp hỗ trợ'); f.style.marginTop = '1rem'; host.appendChild(f); host.appendChild(mk('p', 'dl-sub', D.ho_tro_tom));
      var g2 = mk('div'); g2.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr));gap:0 1.8rem'; host.appendChild(g2);
      D.ho_tro.forEach(function (r) {
        var o = mk('div'), d = mk('div'), c = { g: 'var(--dl-ok)', y: 'var(--dl-y)', r: 'var(--dl-bad)' }[r[2]], b = mk('b', '', r[1]), x = mk('div', '', r[3]), y = mk('div', '', r[4]);
        o.style.cssText = 'padding:10px 0;border-bottom:1px solid var(--color-border-line)'; d.style.cssText = 'display:flex;justify-content:space-between;flex-wrap:wrap;gap:0 12px;align-items:baseline;font-size:.92rem'; b.style.cssText = 'font-size:.82rem;font-weight:600;color:' + c;
        var nn = mk('span', '', r[0]); nn.style.fontWeight = '600'; d.append(nn, b); o.appendChild(d); x.style.cssText = 'font-size:.84rem;margin-top:3px'; y.style.cssText = 'font-size:.84rem;color:var(--color-fg-muted);margin-top:2px'; o.appendChild(x);
        if (r[5] != null) { var q = mk('div'), k = mk('div'); q.style.cssText = 'height:5px;border-radius:3px;background:var(--color-border-line);margin:6px 0 4px;overflow:hidden'; q.setAttribute('role', 'img'); q.setAttribute('aria-label', 'Tiến độ khoảng ' + r[5] + '%'); k.style.cssText = 'height:100%;width:' + r[5] + '%;background:' + c; q.appendChild(k); o.appendChild(q); }
        o.appendChild(y); g2.appendChild(o);
      });
    }
    if (D.sau_ho_tro) {
      var c = mk('div', 'dl-cap', 'VN-Index sau khi được hỗ trợ'); c.style.marginTop = '1rem'; host.appendChild(c);
      var w = mk('div'), t2 = mk('table', 'ap-tb'), h2 = mk('tr'), b2 = mk('tbody'), t3 = mk('thead'); w.style.overflowX = 'auto'; t2.style.cssText = 'white-space:normal;table-layout:fixed';
      ['', 'Sau 6 tháng', 'Sau 12 tháng', 'Số lần tăng', 'Sụt sâu nhất'].forEach(function (x) { var z = mk('th', '', x); z.style.whiteSpace = 'normal'; if (!x) z.style.width = '34%'; h2.appendChild(z); }); t3.appendChild(h2);
      D.sau_ho_tro.forEach(function (r) { var d = mk('tr'), p1 = function (x) { return (x > 0 ? '+' : '−') + vn(Math.abs(x), 1) + '%'; }; var z0 = mk('td', '', r[0] + (r[1] ? ' (' + r[1] + ')' : '')); z0.style.whiteSpace = 'normal'; d.append(z0, mk('td', r[2] < 0 ? 'm' : 'p', p1(r[2])), mk('td', r[3] < 0 ? 'm' : 'p', p1(r[3])), mk('td', '', r[4]), mk('td', 'm', p1(r[5]))); b2.appendChild(d); });
      t2.append(t3, b2); w.appendChild(t2); host.append(w, mk('p', 'dl-sub', 'Trung bình từ 2008 đến nay, mẫu rất ít. Số lần tăng tính sau 12 tháng, sụt sâu nhất tính trong 6 tháng đầu. Thị trường thường còn sụt thêm sau tin hỗ trợ đầu tiên.'));
    }
    $('bds-h').innerHTML = 'Bất động sản: <b>' + H.filter(function (r) { return r[0] === 'r'; }).length + '/' + H.length + ' mục đang xấu</b>';
    var i = $('bds-i'), b = $('bds-n');
    ['Mỗi dòng so với một ngưỡng riêng, ghi ngay dưới tên. Ngưỡng chọn theo kinh nghiệm, chưa kiểm định, nên không cộng thành điểm chung.', 'Lãi thả nổi là khoảng khảo sát phổ biến sau khi hết ưu đãi, mỗi ngân hàng mỗi khác. Dư nợ 2021, 2022, 2024, 2025, giao dịch và tồn kho quý 1/2026 được tính ngược từ số và tỷ lệ tăng đã công bố. Số tỉnh báo cáo tồn kho thay đổi theo quý.'].forEach(function (x) { b.appendChild(mk('p', '', x)); });
    i.addEventListener('click', function () { b.hidden = !b.hidden; i.setAttribute('aria-expanded', String(!b.hidden)); });
    $('dl-bd').hidden = false;
  }
  fetch('bat-dong-san.json?v=' + new Date().toISOString().slice(0, 10)).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d) ve(d); }).catch(function () {});
})();
