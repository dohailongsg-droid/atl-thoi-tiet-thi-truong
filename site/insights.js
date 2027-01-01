/* ATL Insights: danh sách bài → trang đọc có mục lục, tải PDF, mỗi bài một đường link.
   Bài tĩnh: bai/ds.json + bai/<file>.md (hình trong bai/hinh). Báo cáo tuần, tháng: data/bao_cao.json (ghi mỗi ngày) và đọc thẳng bản mới nhất khi mở tab. */
(function () {
  if (window.atlIns) return;
  var root = document.getElementById('insights'), B = [], cur = '', loc = '', sanSang = false;
  var TEN = { tuan: 'Báo cáo tuần', thang: 'Báo cáo tháng', hdsd: 'Hướng dẫn' };
  var SH = 'https://docs.google.com/spreadsheets/d/1S5oWd3ntaJzK8PpnFhe2uBz8Y2J_x0RdBdfIlymh-XI/gviz/tq?tqx=out:csv&sheet=';
  var css = document.createElement('style');
  css.textContent = [
    '.in-top{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:18px 0 14px}.in-top h2{font-size:24px;margin:0 14px 0 0;font-weight:600}',
    '.in-p,.in-b{font:inherit;font-size:14px;border:1px solid var(--color-border-line);background:var(--color-panel);color:var(--color-fg);border-radius:8px;padding:7px 13px;cursor:pointer}.in-p[aria-pressed=true],.in-b.d{background:var(--color-fg);color:var(--color-bg);border-color:var(--color-fg)}.in-p:focus-visible,.in-b:focus-visible,.in-k:focus-visible{outline:2px solid var(--color-fg);outline-offset:2px}',
    '.in-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px}.in-k{font:inherit;text-align:left;color:inherit;cursor:pointer;border:1px solid var(--color-border-line);background:var(--color-panel);border-radius:12px;padding:0;overflow:hidden;display:flex;flex-direction:column}.in-k:hover{border-color:var(--color-fg-muted)}',
    '.in-a{aspect-ratio:16/8;overflow:hidden;border-bottom:1px solid var(--color-border-line);background:var(--color-bg)}.in-a img{width:100%;height:100%;object-fit:cover;object-position:top left;display:block}.in-a.n{position:relative;container-type:inline-size;background:#f3ede2;color:#2b2826}.in-a.n svg{position:absolute;inset:0;width:100%;height:100%}.in-a.n .bt{position:absolute;left:4.6cqw;top:4.4cqw}.in-a.n .bt small{display:block;font-size:max(12px,3.6cqw);color:#6d655c}.in-a.n .bt b{display:block;font-size:9cqw;line-height:1.12;font-weight:700;letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums}.in-a.n .bv{font-size:max(11px,3.4cqw);margin-top:1cqw;color:#6d655c;font-variant-numeric:lining-nums tabular-nums}.in-a.n .bv b{display:inline;font-size:inherit;letter-spacing:0;font-weight:600;color:#2b2826}',
    '.in-t{padding:14px 18px 18px;display:grid;gap:6px}.in-t small{color:var(--color-fg-muted);font-size:13px}.in-t b{font-size:17px;line-height:1.35}.in-t span{color:var(--color-fg-muted);font-size:14px;line-height:1.5}',
    '.in-bar{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0}.in-bar i{flex:1}',
    '.in-r{display:grid;grid-template-columns:minmax(0,820px) 230px;gap:36px;align-items:start}.in-c{min-width:0;max-width:820px;font-size:17px;line-height:1.68;background:var(--color-panel);border:1px solid var(--color-border-line);border-radius:12px;padding:30px 38px 40px;box-sizing:border-box}',
    '.in-c h1{font-family:var(--font-anthropic-serif);font-weight:600;font-size:32px;line-height:1.25;margin:4px 0 4px;text-wrap:balance}.in-c .m{color:var(--color-fg-muted);font-size:14px;margin:0 0 22px}.in-c h2{font-size:23px;line-height:1.3;margin:38px 0 10px;scroll-margin-top:calc(var(--atl-tabs-h,0px) + 14px)}.in-c h3{font-size:18.5px;line-height:1.35;margin:26px 0 6px}.in-c p{margin:0 0 13px}.in-c ul,.in-c ol{margin:0 0 15px;padding-left:24px}.in-c li{margin:0 0 6px}.in-c a{color:inherit;text-underline-offset:3px}',
    '.in-c .q{border:1px solid var(--color-border-line);background:var(--color-bg);border-radius:10px;padding:12px 16px;margin:0 0 16px}.in-c .q p:last-child{margin:0}.in-w{overflow-x:auto;margin:0 0 18px}article.in-c table{border-collapse:collapse;width:100%;font-size:15px;line-height:1.5}article.in-c th,article.in-c td{font-size:inherit;white-space:normal;text-align:left;color:inherit;height:auto}article.in-c th{font-weight:600;border-bottom:1.5px solid var(--color-fg-muted);padding:7px 14px 7px 0;vertical-align:bottom}article.in-c td{border-bottom:1px solid var(--color-border-line);padding:8px 14px 8px 0;vertical-align:top}article.in-c .n5 table{min-width:640px}article.in-c .n5 td:first-child{white-space:nowrap}',
    '.in-c figure{margin:14px 0 22px}.in-c figure img{display:block;max-width:100%;height:auto;border:1px solid var(--color-border-line);border-radius:10px;cursor:zoom-in;background:#f4f6f8}.in-c figure.nho img{max-width:min(100%,330px)}.in-c figcaption{font-size:14px;line-height:1.5;color:var(--color-fg-muted);margin-top:8px}.in-c figcaption ol{margin:4px 0 0;padding:0;list-style:none}.in-c figcaption li{display:flex;gap:8px;margin:0 0 4px}.in-c figcaption u{flex:none;width:19px;height:19px;border-radius:50%;background:#d6336c;color:#fff;font:700 12px/19px Arial,sans-serif;text-align:center;text-decoration:none;margin-top:1px}',
    '.in-m{position:sticky;top:calc(var(--atl-tabs-h,0px) + 14px);font-size:14px;line-height:1.4;max-height:calc(100vh - var(--atl-tabs-h,0px) - 40px);overflow:auto;scrollbar-width:thin}.in-m b{display:block;margin-bottom:8px}.in-m a{display:block;color:var(--color-fg-muted);text-decoration:none;padding:5px 0}.in-m a:hover{color:var(--color-fg)}.in-m summary{display:none}',
    '.in-z{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.86);overflow:auto;display:flex;cursor:zoom-out;padding:14px;box-sizing:border-box}.in-z img{margin:auto;max-width:100%;height:auto;border-radius:6px}@media(max-width:900px){.in-z img{max-width:none;width:1100px;margin:auto 0}.in-z.nho img{width:min(100%,420px);margin:auto}}',
    '@media(max-width:900px){.in-r{grid-template-columns:minmax(0,1fr);gap:12px}.in-m{position:static;order:-1;max-height:none;border:1px solid var(--color-border-line);border-radius:10px;padding:10px 14px}.in-m b{display:none}.in-m summary{display:block;cursor:pointer;font-weight:600}.in-c{padding:18px 16px 28px;font-size:16.5px}.in-c h1{font-size:26px}.in-c h2{font-size:21px}}',
    'article.in-c{--in-1:#6f8fb8;--in-2:#c2571f}.in-2c{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:22px;margin:16px 0 22px}.in-c .in-g{margin:0;min-width:0}.in-g>b{display:block;font-size:15px;line-height:1.35;font-weight:600}.in-g small{display:block;font-size:12.5px;color:var(--color-fg-muted);margin:2px 0 4px}.in-g small i{display:inline-block;width:10px;height:10px;border-radius:3px;margin:0 5px 0 10px}.in-g svg{display:block;width:100%;height:auto;font-size:11.5px;font-variant-numeric:tabular-nums}',
    '.in-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:0 18px;border-top:1px solid var(--color-border-line);border-bottom:1px solid var(--color-border-line);margin:16px 0 20px;padding:10px 0}.in-kpi span{display:block;font-size:12.5px;color:var(--color-fg-muted)}.in-kpi b{display:block;font-size:23px;line-height:1.3;font-weight:600;font-variant-numeric:tabular-nums}.in-kpi i{font-style:normal;font-size:12.5px}.in-tt{border:1px solid var(--color-border-line);border-radius:8px;padding:14px 16px;margin:14px 0 18px}.in-tt u{display:block;position:relative;height:12px;background:var(--color-border-line);margin-bottom:12px;text-decoration:none}.in-tt u i{position:absolute;top:0;bottom:0}.in-tt div{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;font-size:14px}.in-tt b{display:block;font-size:18px}.in-tt small{display:block;color:var(--color-fg-muted);margin-top:8px}.in-kb{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:18px;margin:14px 0 18px}.in-kb>div{border-top:2px solid var(--in-1);padding-top:8px;font-size:15px}.in-kb span{display:block;font-size:12.5px;color:var(--color-fg-muted)}.in-kb b{display:block;font-size:16.5px;line-height:1.35;margin:2px 0 4px}article.in-c h2.in-ket{font-size:24px;line-height:1.25;margin-top:4px}',
    '@media print{html.in-print body>*:not(#in-in){display:none!important}html.in-print,html.in-print body{background:#fff!important;margin:0!important;padding:0!important}html.in-print #in-in{font-family:Inter,"Liberation Sans",Arial,Helvetica,sans-serif}html.in-print #in-in figcaption u{background:none;color:#d6336c;border:1px solid #d6336c}html.in-print #in-in .in-w{overflow:visible}html.in-print #in-in .in-w table{min-width:0}html.in-print #in-in .in-c{border:0;padding:0;max-width:none;background:#fff;color:#1d2733;font-size:10.8pt;line-height:1.5}html.in-print #in-in h1{font-size:19pt}html.in-print #in-in h2{font-size:14pt;color:#12305a;margin:16pt 0 5pt;break-after:avoid}html.in-print #in-in h3{font-size:11.5pt;break-after:avoid;margin:10pt 0 3pt}html.in-print #in-in table{font-size:9.6pt}html.in-print #in-in{-webkit-print-color-adjust:exact;print-color-adjust:exact}html.in-print #in-in .in-2c{grid-template-columns:1fr 1fr;gap:14pt;margin:8pt 0 12pt;break-inside:avoid}html.in-print #in-in .in-g>b{font-size:10pt}html.in-print #in-in .in-g small{font-size:8.5pt}html.in-print #in-in figure{break-inside:avoid;margin:6pt 0 10pt}html.in-print #in-in figure img{max-height:98mm;width:auto}html.in-print #in-in figure.nho img{max-height:80mm}html.in-print #in-in figcaption{font-size:9pt}html.in-print #in-in tr,html.in-print #in-in .q{break-inside:avoid}@page{size:A4;margin:14mm 15mm}}',
    '#in-in{display:none}@media print{html.in-print #in-in{display:block!important}}#in-in .hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #12305a;padding-bottom:6px;margin-bottom:12px;color:#12305a;font-size:9.5pt}#in-in .hd img{height:42px}'
  ].join('');
  document.head.appendChild(css);
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function nut(c, x, fn) { var b = el('button', c, x); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function dmy(s) { return s ? +s.slice(8, 10) + '/' + +s.slice(5, 7) + '/' + s.slice(0, 4) : ''; }

  /* ---- chữ có định dạng → HTML; luôn chặn mã HTML trong nguồn trước ---- */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function dong(t) {
    return esc(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[\s(])[*_]([^*_\s][^*_]*?)[*_](?=[\s.,;:)!?]|$)/g, '$1<em>$2</em>')
      .replace(/\[([^\]]+)\]\((\/[a-z0-9-]*|https:\/\/[^\s)]+)\)/g, function (m, a, u) { return u[0] === '/' ? '<a href="' + u.slice(1) + '" data-tab="' + u.slice(1) + '">' + a + '</a>' : '<a href="' + u + '" target="_blank" rel="noopener noreferrer">' + a + '</a>'; });
  }
  /* biểu đồ khai báo bằng chữ:  ~~~cot|duong Tiêu đề | đơn vị  rồi các dòng "nhãn: số; số"; dòng đầu "#: tên 1; tên 2" là tên các đường */
  function bieuDo(kieu, dau, D) {
    var W = 420, H = 210, T = 26, B = 24, Lf = 4, Rt = kieu === 'cot' ? 4 : 66, ten = [], P = [], M = ['var(--in-1)', 'var(--in-2)', 'var(--color-fg-muted)'], tt = dau.split('|').map(function (x) { return x.trim(); });
    D.forEach(function (d) { var i = d.lastIndexOf(':'); if (i < 0) return; var n = d.slice(0, i).trim(), v = d.slice(i + 1).split(';').map(function (x) { return x.trim(); }); if (n === '#') ten = v; else P.push([n, v.map(function (x) { return x === '' ? null : parseFloat(x); })]); });
    if (P.length < 2) return ''; var A = []; P.forEach(function (q) { q[1].forEach(function (x) { if (x != null && isFinite(x)) A.push(x); }); });
    var mx = Math.max.apply(null, A), mn = Math.min.apply(null, A), le = mx - mn; if (kieu === 'cot') { mx = Math.max(mx, 0); mn = Math.min(mn, 0); } else { mx += le * .08; mn -= le * .12; }
    var am = kieu === 'cot' && mn < 0, bt = am ? B + 14 : B, Y = function (v) { return T + (mx - v) / ((mx - mn) || 1) * (H - T - bt); }, X = function (i) { return kieu === 'cot' ? Lf + (i + .5) * (W - Lf - Rt) / P.length : Lf + 4 + i * (W - Lf - Rt - 8) / (P.length - 1); };
    var so = function (v) { var a = Math.abs(v), t = a >= 1000 ? Math.round(a).toString().replace(/\B(?=(\d{3})+$)/g, '.') : String(Math.round(a * 100) / 100).replace('.', ','); return (v < 0 ? '−' : '') + t; };
    var g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(tt[0]) + '">', tx = function (x, y, t, a, c, w) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (a || 'middle') + '" fill="' + (c || 'var(--color-fg-muted)') + '"' + (w ? ' font-weight="600"' : '') + '>' + esc(t) + '</text>'; };
    var buoc = kieu === 'cot' && P.length <= 12 ? 1 : Math.ceil(P.length / 7), hien = function (i) { return (P.length - 1 - i) % buoc === 0; };
    if (kieu === 'cot') {
      var bw = Math.min(34, (W - Lf - Rt) / P.length - 3); g += '<line x1="0" x2="' + W + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="var(--color-border-line)"/>';
      P.forEach(function (q, i) { var v = q[1][0]; if (v == null) return; var y0 = Math.min(Y(0), Y(v)), h = Math.max(1, Math.abs(Y(v) - Y(0))), cu = i === P.length - 1; g += '<rect x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + y0.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2" fill="' + (cu ? 'var(--in-2)' : 'var(--in-1)') + '"><title>' + esc(q[0] + ': ' + so(v) + ' ' + (tt[1] || '')) + '</title></rect>'; if (P.length <= 9 || cu || Math.abs(v) === Math.max(Math.abs(mx), Math.abs(mn))) g += tx(X(i), v < 0 ? y0 + h + 12 : y0 - 5, so(v), 'middle', cu ? 'var(--color-fg)' : null, cu); });
    } else (P[0][1]).forEach(function (_, k) {
      var d = '', cuoi = null; P.forEach(function (q, i) { var v = q[1][k]; if (v == null || !isFinite(v)) return; d += (d ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); cuoi = [X(i), Y(v), v]; });
      g += '<path d="' + d + '" fill="none" stroke="' + M[k] + '" stroke-width="2" stroke-linejoin="round"/>'; if (cuoi) g += '<circle cx="' + cuoi[0].toFixed(1) + '" cy="' + cuoi[1].toFixed(1) + '" r="3.5" fill="' + M[k] + '"/>' + tx(cuoi[0] + 8, cuoi[1] + 4, so(cuoi[2]), 'start', 'var(--color-fg)', 1);
    });
    P.forEach(function (q, i) { if (hien(i)) g += tx(Math.max(16, X(i)), H - 6, q[0]); });
    return '<figure class="in-g"><b>' + dong(tt[0]) + '</b><small>' + esc(tt[1] || '') + (ten.length ? ten.map(function (n, k) { return '<i style="background:' + M[k] + '"></i>' + esc(n); }).join('') : '') + '</small>' + g + '</svg></figure>';
  }
  function ngang(dau, D) {
    var tt = dau.split('|').map(function (x) { return x.trim(); }), P = D.map(function (d) { var i = d.lastIndexOf(':'); return i < 0 ? null : [d.slice(0, i).trim(), parseFloat(d.slice(i + 1).replace('−', '-'))]; }).filter(function (q) { return q && isFinite(q[1]); });
    if (P.length < 2) return ''; var W = 420, rh = 24, H = P.length * rh + 4, mx = Math.max.apply(null, P.map(function (q) { return Math.abs(q[1]); })), am = P.some(function (q) { return q[1] < 0; }), x0 = am ? 262 : 110, k = (am ? 105 : 250) / mx, g = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(tt[0]) + '">';
    P.forEach(function (q, i) { var y = i * rh + 2, w = Math.max(1, Math.abs(q[1]) * k), x = q[1] < 0 ? x0 - w : x0; g += '<text x="0" y="' + (y + 15) + '" fill="var(--color-fg)">' + esc(q[0]) + '</text><rect x="' + x.toFixed(1) + '" y="' + (y + 3) + '" width="' + w.toFixed(1) + '" height="' + (rh - 9) + '" fill="var(--in-' + (q[1] < 0 ? 2 : 1) + ')"/><text x="' + (q[1] < 0 ? x - 5 : x + w + 5).toFixed(1) + '" y="' + (y + 15) + '" text-anchor="' + (q[1] < 0 ? 'end' : 'start') + '" fill="var(--color-fg)">' + (q[1] < 0 ? '−' : am ? '+' : '') + String(Math.abs(q[1])).replace('.', ',') + '</text>'; });
    return '<figure class="in-g"><b>' + dong(tt[0]) + '</b><small>' + esc(tt[1] || '') + '</small>' + g + '</svg></figure>';
  }
  function khoi(k, dau, D) {
    var R = D.filter(function (x) { return x.trim(); }).map(function (x) { return x.split('|').map(function (y) { return y.trim(); }); }), o = function (c, q) { return '<div><span>' + dong(q[0]) + '</span><b>' + dong(q[1] || '') + '</b>' + (c ? '<i>' + dong(q[2] || '') + '</i>' : dong(q[2] || '')) + '</div>'; };
    if (k === 'so') return '<div class="in-kpi">' + R.map(function (q) { return o(1, q); }).join('') + '</div>';
    if (k === 'kichban') return '<div class="in-kb">' + R.map(function (q) { return o(0, q); }).join('') + '</div>';
    if (k === 'tytrong') { var v = dau.split(';').map(parseFloat); if (v.length < 3 || v.some(isNaN)) return ''; return '<div class="in-tt"><u><i style="left:0;width:' + v[0] + '%;background:var(--in-1)"></i><i style="left:' + v[0] + '%;width:' + (v[2] - v[0]) + '%;background:var(--in-2);opacity:.6"></i><i style="left:calc(' + v[1] + '% - 1px);width:3px;top:-4px;bottom:-4px;background:var(--color-fg)"></i></u><div><span><b>' + v[0] + '%</b>Thận trọng: ưu tiên giữ vốn.</span><span><b>Khoảng ' + v[1] + '%</b>Mức chúng tôi đề xuất.</span><span><b>Tối đa ' + v[2] + '%</b>Chấp nhận rủi ro cao, mua từng phần.</span></div><small>Không vay ký quỹ ở cả ba mức.</small></div>'; }
    return '';
  }
  function html(van) {
    var L = String(van).replace(/\r/g, '').split('\n'), r = [], i = 0, h = 0, M = [];
    function kt(j) { while (++j < L.length) if (L[j].trim()) return L[j].trim(); return ''; }
    function tua(c, t) { t = t.replace(/\*\*/g, '').trim(); if (c === 2) { h++; M.push(['in-h' + h, t]); return '<h2 id="in-h' + h + '">' + dong(t) + '</h2>'; } return '<h3>' + dong(t) + '</h3>'; }
    while (i < L.length) {
      var s = L[i].trim(), m;
      if (!s || /^-{3,}$/.test(s)) { i++; continue; }
      if (m = s.match(/^~~~\s*(\w+)\s*(.*)$/)) {   /* khối riêng của báo cáo, cùng cú pháp với pipeline/mau_bao_cao.py */
        var bd = []; i++; while (i < L.length && !/^~~~\s*$/.test(L[i].trim())) { bd.push(L[i]); i++; } i++;
        if (!/^(cot|duong|ngang)$/.test(m[1])) { r.push(khoi(m[1], m[2], bd)); continue; }
        var hv = m[1] === 'ngang' ? ngang(m[2], bd) : bieuDo(m[1], m[2], bd), tr = r.length - 1; if (r[tr] && /^<div class="in-2c">/.test(r[tr]) && (r[tr].match(/<figure/g) || []).length < 2) r[tr] = r[tr].replace(/<\/div>$/, hv + '</div>'); else r.push('<div class="in-2c">' + hv + '</div>'); continue;
      }
      if (!r.length && (m = s.match(/^#\s+(.+)/))) { r.push('<h2 class="in-ket">' + dong(m[1]) + '</h2>'); i++; continue; }
      if (m = s.match(/^(#{1,4})\s+(.+)/)) { r.push(tua(m[1].length <= 2 ? 2 : (/^\**\d+\.\s/.test(m[2]) ? 2 : 3), m[2])); i++; continue; }
      if (m = s.match(/^\*\*(\d+\.\s[^*]+)\*\*:?$/)) { r.push(tua(2, m[1])); i++; continue; }
      if (/^\d+\.\s/.test(s) && s.length < 90 && !/^\d+\.\s/.test(kt(i)) && !/^\d+\.\s/.test((L[i - 1] || '').trim())) { r.push(tua(2, s)); i++; continue; }
      if (m = s.match(/^!\[([^\]]*)\]\(([\w.-]+?)(\|nho)?\)$/)) {   /* hình: dòng chú thích, các dòng "(1) …" ngay dưới là giải thích số trên hình */
        var so = []; i++; while (i < L.length && (/^\(\d\)\s/.test(L[i].trim()))) { so.push(L[i].trim()); i++; }
        r.push('<figure' + (m[3] ? ' class="nho"' : '') + '><img src="bai/hinh/' + m[2] + '" alt="' + esc(m[1]) + '" loading="lazy"><figcaption>' + dong(m[1]) + (so.length ? '<ol>' + so.map(function (x) { return '<li><u>' + x[1] + '</u><span>' + dong(x.slice(3).trim()) + '</span></li>'; }).join('') + '</ol>' : '') + '</figcaption></figure>'); continue;
      }
      if (/^\|.*\|$/.test(s)) {
        var R = []; while (i < L.length && /^\|.*\|$/.test(L[i].trim())) { R.push(L[i].trim().slice(1, -1).split('|').map(function (x) { return x.trim(); })); i++; }
        var co = R[1] && R[1].every(function (x) { return /^:?-+:?$/.test(x); }), dau = co ? R[0] : null, th = co ? R.slice(2) : R;
        r.push('<div class="in-w' + (R[0].length > 3 ? ' n5' : '') + '"><table>' + (dau ? '<thead><tr>' + dau.map(function (x) { return '<th>' + dong(x) + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' + th.map(function (d) { return '<tr>' + d.map(function (x) { return '<td>' + dong(x) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'); continue;
      }
      if (/^>\s?/.test(s)) { var q = []; while (i < L.length && /^>\s?/.test(L[i].trim())) { q.push(L[i].trim().replace(/^>\s?/, '')); i++; } r.push('<div class="q">' + q.filter(Boolean).map(function (x) { return '<p>' + dong(x) + '</p>'; }).join('') + '</div>'); continue; }
      var kieu = /^[-*•]\s+/.test(s) ? /^[-*•]\s+/ : /^\d+\.\s+/.test(s) ? /^\d+\.\s+/ : null;
      if (kieu) { var ds = [], o = kieu.source[1] === '\\' ? 'ol' : 'ul', dau1 = o === 'ol' ? parseInt(s, 10) : 1; while (i < L.length && kieu.test(L[i].trim())) { ds.push(L[i].trim().replace(kieu, '')); i++; } r.push('<' + o + (dau1 > 1 ? ' start="' + dau1 + '"' : '') + '>' + ds.map(function (x) { return '<li>' + dong(x) + '</li>'; }).join('') + '</' + o + '>'); continue; }
      r.push('<p>' + dong(s) + '</p>'); i++;
    }
    return { h: r.join('\n'), m: M };
  }

  /* ---- nguồn bài ---- */
  function baoCao(b) {   /* dòng đầu là tên bài, dòng "Nhận định …" / "Dự phóng …" là dòng phụ */
    var L = String(b.van).normalize('NFC').replace(/\r/g, '').split('\n'), k = [], j = 0, sach = function (x) { return x.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim(); };
    while (j < L.length && k.length < 2) { if (L[j].trim()) { if (k.length && !/^(Nhận định|Dự phóng)/.test(sach(L[j]))) break; k.push(sach(L[j])); } j++; }
    var tv = L.slice(j).join('\n').replace(/^~~~\s*\w[\s\S]*?^~~~\s*$/gm, ''), kl = tv.match(/^\s*#\s+(.+)$/m), tom = kl ? kl[1] : (tv.match(/^\s*[-*•]\s+(.+)$/m) || [])[1] || '';
    return { slug: 'baocao' + b.loai + b.ngay.replace(/-/g, ''), loai: b.loai, ngay: b.ngay, tua: k[0] || TEN[b.loai], phu: k[1] || '', tom: ngan(sach(tom)), van: L.slice(j).join('\n'), vni: b.vni };
  }
  function ngan(t) { return t.length <= 170 ? t : t.slice(0, 165).replace(/\s+\S*$/, '') + '…'; }
  function them(ds) { ds.forEach(function (b) { var i = B.findIndex(function (x) { return x.slug === b.slug; }); if (i >= 0) { b.vni = b.vni || B[i].vni; B[i] = b; } else B.push(b); }); B.sort(function (a, b) { return (b.loai === 'hdsd') - (a.loai === 'hdsd') || (a.loai === 'hdsd' ? 0 : b.ngay.localeCompare(a.ngay)); }); }
  function csv(t) { var R = [], d = [], o = '', q = false; for (var i = 0; i < t.length; i++) { var c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { o += '"'; i++; } else q = false; } else o += c; } else if (c === '"') q = true; else if (c === ',') { d.push(o); o = ''; } else if (c === '\n') { d.push(o); R.push(d); d = []; o = ''; } else if (c !== '\r') o += c; } if (o || d.length) { d.push(o); R.push(d); } return R; }
  function j(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  function song(tab, loai) {
    return fetch(SH + tab).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var R = csv(t); if (!R.length || !/toàn văn/i.test(R[0][2] || '')) return;
      them(R.slice(1).map(function (x) { var m = (x[1] || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); return m && (x[2] || '').length > 400 ? baoCao({ loai: loai, ngay: m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2), van: x[2] }) : null; }).filter(Boolean));
    }).catch(function () {});
  }

  /* ---- hiển thị ---- */
  function bia(b) {   /* bìa báo cáo: hình trang trí theo logo ATL (vòng tròn mực, dòng sông vọt lên, mặt trời đỏ), giống nhau ở mọi kỳ, KHÔNG phải đồ thị. Số VN-Index lấy từ khối so trong bài, bài cũ lấy từ bao_cao.py */
    var a = el('div', 'in-a n'), h = b.tua.replace(/^Báo cáo\s*/i, ''), m = h.match(/^(tuần|tháng)\s*(.+)$/i), t = el('div', 'bt'), g = el('div');
    g.innerHTML = '<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M326 36.5A74 74 0 1 0 366.6 76.6" fill="none" stroke="#2b2826" stroke-width="12" stroke-linecap="round"/><path d="M-8 146C8 138 20 138 34 145S62 152 76 145 104 138 118 145 146 152 160 145 188 138 202 145 230 152 244 145 266 140 280 144C318 150 336 98 364 40" fill="none" stroke="#6f7f62" stroke-width="9" stroke-linecap="round"/><circle cx="371" cy="24" r="12.5" fill="#a8432f"/></svg>'; a.appendChild(g.firstChild);
    t.appendChild(el('small', null, m ? 'Báo cáo ' + m[1].toLowerCase() : 'Báo cáo')); t.appendChild(el('b', null, m ? m[2] : h));
    var so = b.van.match(/^VN-Index\s*\|\s*([^|\n]+)\|\s*([+\-−]?[\d.,]+%)/m), V = so ? [so[1].trim(), so[2]] : b.vni;
    if (V) { var e = el('div', 'bv', 'VN-Index '); e.appendChild(el('b', null, V[0] + ' (' + V[1] + ')')); t.appendChild(e); }
    a.appendChild(t); return a;
  }
  function danhSach() {
    root.textContent = ''; var t = el('div', 'in-top'); t.appendChild(el('h2', null, 'ATL Insights'));
    var co = ['tuan', 'thang', 'hdsd'].filter(function (k) { return B.some(function (b) { return b.loai === k; }); }); if (loc && co.indexOf(loc) < 0) loc = '';
    if (co.length > 1) [''].concat(co).forEach(function (k) { var p = nut('in-p', k ? TEN[k] : 'Tất cả', function () { loc = k; danhSach(); }); p.setAttribute('aria-pressed', String(loc === k)); t.appendChild(p); });
    root.appendChild(t); var l = el('div', 'in-l');
    B.filter(function (b) { return !loc || b.loai === loc; }).forEach(function (b) {
      var k = nut('in-k', null, function () { mo(b.slug); }), a = b.anh ? el('div', 'in-a') : bia(b); if (b.anh) { var im = el('img'); im.src = 'bai/hinh/' + b.anh; im.alt = ''; im.loading = 'lazy'; a.appendChild(im); }
      var d = el('div', 'in-t'); d.appendChild(el('small', null, TEN[b.loai] + ' · ' + dmy(b.ngay))); d.appendChild(el('b', null, b.anh ? b.tua : b.phu || b.tua)); if (b.tom) d.appendChild(el('span', null, b.tom)); k.appendChild(a); k.appendChild(d); l.appendChild(k);
    });
    root.appendChild(l);
  }
  function than(b, k) { var c = el('article', 'in-c'); c.innerHTML = '<h1>' + esc(b.tua) + '</h1><p class="m">' + esc([b.phu, dmy(b.ngay), 'ATL Investment'].filter(Boolean).join(' · ')) + '</p>' + k.h; return c; }
  function doc(b) {
    root.textContent = ''; var k = html(b.van), bar = el('div', 'in-bar'), r = el('div', 'in-r'), c = than(b, k);
    bar.appendChild(nut('in-b', '‹ Tất cả bài', function () { mo(''); })); bar.appendChild(el('i'));
    var cp = nut('in-b', 'Chép link', function () { var u = location.origin + location.pathname, xong = function () { cp.textContent = 'Đã chép'; setTimeout(function () { cp.textContent = 'Chép link'; }, 1800); }; if (navigator.clipboard) navigator.clipboard.writeText(u).then(xong, function () { window.prompt('Link bài viết', u); }); else window.prompt('Link bài viết', u); }); bar.appendChild(cp);
    bar.appendChild(nut('in-b d', 'Tải PDF', function () { pdf(b, k, this); }));
    root.appendChild(bar); r.appendChild(c);
    if (k.m.length > 2) { var rong = innerWidth > 900, n = el(rong ? 'nav' : 'details', 'in-m'); n.setAttribute('aria-label', 'Mục lục'); n.appendChild(el(rong ? 'b' : 'summary', null, 'Mục lục')); k.m.forEach(function (x) { var a = el('a', null, x[1]); a.href = '#' + x[0]; a.addEventListener('click', function (e) { e.preventDefault(); document.getElementById(x[0]).scrollIntoView({ behavior: 'smooth' }); }); n.appendChild(a); }); r.appendChild(n); }
    root.appendChild(r);
    c.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-tab]'), g = e.target.closest('figure img');
      if (a) { e.preventDefault(); history.pushState(null, '', a.dataset.tab); window.dispatchEvent(new PopStateEvent('popstate')); window.scrollTo(0, 0); return; }
      if (g) { var z = el('div', 'in-z' + (g.closest('.nho') ? ' nho' : '')), i = el('img'); i.src = g.src; i.alt = g.alt; z.appendChild(i); var dong1 = function () { z.remove(); document.removeEventListener('keydown', p); }, p = function (ev) { if (ev.key === 'Escape') dong1(); }; z.addEventListener('click', dong1); document.addEventListener('keydown', p); document.body.appendChild(z); }
    });
  }
  function pdf(b, k, n) {   /* in bản giấy A4 bằng hộp in của trình duyệt: chọn "Lưu dưới dạng PDF" */
    n.disabled = true; n.textContent = 'Đang dựng…'; var cu = document.getElementById('in-in'); if (cu) cu.remove();
    var w = el('div'), hd = el('div', 'hd'), lg = el('img'); w.id = 'in-in'; lg.src = 'logo-atl-full.png'; lg.alt = 'ATL Investment'; hd.appendChild(lg); hd.appendChild(el('span', null, TEN[b.loai] + ' · ' + dmy(b.ngay))); w.appendChild(hd); w.appendChild(than(b, k)); document.body.appendChild(w);
    var R = document.documentElement, chu = R.getAttribute('data-theme'), ten = document.title, A = [].slice.call(w.querySelectorAll('img'));
    Promise.all(A.map(function (i) { i.loading = 'eager'; return i.decode ? i.decode().catch(function () {}) : null; })).then(function () {
      R.classList.add('in-print'); R.setAttribute('data-theme', 'light'); document.title = 'ATL ' + b.tua.replace(/[\/\\:]/g, '.');
      var xong = function () { window.removeEventListener('afterprint', xong); R.classList.remove('in-print'); if (chu) R.setAttribute('data-theme', chu); else R.removeAttribute('data-theme'); document.title = ten; w.remove(); };
      window.addEventListener('afterprint', xong); n.disabled = false; n.textContent = 'Tải PDF'; window.print();
    });
  }
  function ve() {
    var b = cur && B.filter(function (x) { return x.slug === cur; })[0]; if (!b) { if (cur && !sanSang) { root.textContent = ''; return; } cur = ''; danhSach(); return; }
    if (b.van) { doc(b); return; } var s = cur; root.textContent = '';
    fetch('bai/' + b.file + '?v=' + (b.v || 1)).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) { b.van = t; if (cur === s) doc(b); }).catch(function () { if (cur !== s) return; root.textContent = ''; root.appendChild(el('p', null, 'Chưa tải được bài này. Kiểm tra mạng rồi thử lại.')); root.appendChild(nut('in-b', 'Thử lại', ve)); });
  }
  function mo(s) { cur = s; ve(); if (window.atlTab !== 'insights') { var k = root.parentNode; if (k) k.scrollTop = 0; return; } if (window.atlLink) window.atlLink(); window.scrollTo(0, 0); }
  window.atlIns = { ten: function () { return cur; }, chon: function (s) { s = s || ''; if (s === cur && root.childElementCount) return; cur = s; ve(); } };
  document.getElementById('tab-insights').addEventListener('click', function () { if (cur) mo(''); });
  cur = window.atlInsMuon || '';
  Promise.all([j('bai/ds.json'), j('data/bao_cao.json')]).then(function (k) { them(k[0] || []); them((k[1] || []).map(baoCao)); if (B.some(function (b) { return b.slug === cur; }) || !cur) ve(); });
  Promise.all([song('Tele_tuan', 'tuan'), song('Tele_thang', 'thang')]).then(function () { sanSang = true; if (!cur || !root.childElementCount) ve(); if (window.atlLink && window.atlTab === 'insights') window.atlLink(true); });
})();
