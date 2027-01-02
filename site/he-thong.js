/* he-thong.js — Momentum System và Trend System (Ngày, Tuần): gom nhiều chỉ báo thành các ô nhỏ xếp dưới đồ thị.
   Công thức lấy nguyên từ chi-bao.js / tin-hieu.js; MACD, RSI, MA, Bollinger, khối lượng dùng đúng cách tính của đồ thị.
   Đồ thị (index.html) gọi: ATLSYS.init(api) một lần, ATLSYS.refresh() sau mỗi lần dựng, ATLSYS.live() khi có nến mới. */
(function () {
  'use strict';
  var W = window, A = null, chart = null, st = null, tmp = {}, hov = null, host = null, seq = 0, lock = 0, MEM = {}, MEMo = [], FN = {};
  var MOB = function () { return W.innerWidth < 700; };
  var EMA = 'function E(a,n){var k=2/(n+1),o=[],e=null;for(var i=0;i<a.length;i++){e=e==null?a[i]:a[i]*k+e*(1-k);o.push(e);}return o;}function MA(a,n){var o=[],s=0;for(var i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];o.push(i>=n-1?s/n:NaN);}return o;}';
  var BI = [
    { id: 'macd', name: 'MACD', code: '//@pane sub\n//@name MACD\n' + EMA + 'var f=c.input("Nhanh",12,{min:2,max:100,step:1}),s=c.input("Chậm",26,{min:3,max:200,step:1}),g=c.input("Tín hiệu",9,{min:1,max:100,step:1}),a=E(c.close,f),b=E(c.close,s),m=a.map(function(x,i){return x-b[i];}),q=E(m,g),h=m.map(function(x,i){return x-q[i];}),k=s+g-2;c.plot("Cột",h,{style:"hist",from:k,color:"#3f9a62",colors:h.map(function(x){return x>=0?"#3f9a62aa":"#c9483baa";})});c.plot("MACD",m,{color:"#5b8db8",width:1.4,from:k});c.plot("Signal",q,{color:"#e07b39",width:1.4,from:k});' },
    { id: 'rsi', name: 'RSI', code: '//@pane sub\n//@name RSI\nvar n=c.input("Chu kỳ",14,{min:2,max:100,step:1}),a=c.close,o=[NaN],g=0,l=0;for(var i=1;i<a.length;i++){var d=a[i]-a[i-1],u=d>0?d:0,w=d<0?-d:0;if(i<=n){g+=u;l+=w;if(i===n){g/=n;l/=n;o.push(l===0?100:100-100/(1+g/l));}else o.push(NaN);}else{g=(g*(n-1)+u)/n;l=(l*(n-1)+w)/n;o.push(l===0?100:100-100/(1+g/l));}}c.plot("RSI",o,{color:"#b57bee",width:1.5});c.hline(70,{color:"#9aa0a6",dash:true});c.hline(30,{color:"#9aa0a6",dash:true});ATLTH.veDau(c,"rsi",{len:n});' },
    { id: 'vol', name: 'Khối lượng', code: '//@pane sub\n//@name Khối lượng\n' + EMA + 'var n=c.input("Chu kỳ MA khối lượng",20,{min:2,max:200,step:1});c.plot("KL",c.volume,{style:"hist",color:"#3f9a62",colors:c.volume.map(function(_,i){return c.close[i]>=c.open[i]?"#3f9a6299":"#c9483b99";})});c.plot("MA KL",MA(c.volume,n),{color:"#f5a623",width:1.3});' },
    { id: 'ma3', name: 'MA 20 · 50 · 200', code: '//@pane main\n//@name MA 20 · 50 · 200\n' + EMA + 'var a=c.input("MA ngắn",20,{min:2,max:600,step:1}),b=c.input("MA vừa",50,{min:2,max:600,step:1}),e=c.input("MA dài",200,{min:2,max:600,step:1});c.plot("MA"+a,MA(c.close,a),{color:"#d4a62a",width:1.4});c.plot("MA"+b,MA(c.close,b),{color:"#5b8db8",width:1.4});c.plot("MA"+e,MA(c.close,e),{color:"#b57bee",width:1.4});' },
    { id: 'bb', name: 'Bollinger Bands', code: '//@pane main\n//@name Bollinger Bands\nvar n=c.input("Chu kỳ",20,{min:2,max:200,step:1}),k=c.input("Độ lệch chuẩn",2,{min:0.5,max:5,step:0.1}),m=c.ta.sma(c.close,n),s=c.ta.stdev(c.close,n);c.plot("Dải trên",m.map(function(x,i){return x+k*s[i];}),{color:"#7fb77e"});c.plot("Đường giữa",m,{color:"#7fb77e",style:"dotted"});c.plot("Dải dưới",m.map(function(x,i){return x-k*s[i];}),{color:"#7fb77e"});ATLTH.veDau(c,"bbr",{len:n,m:k});' }
  ];
  /* thứ tự ô: hết hàng trên (trái sang phải) rồi tới hàng dưới */
  var ALL = ['dragon', 'ichimoku', 'gmma', 'bbfib', 'macd', 'rsi', 'mcdx', 'stoch'];
  var SYS = {
    'all-D': { ten: 'ALL TECHNICALS (Daily)', loai: 'all', tf: 'D', max: 8, md: ALL },
    'all-W': { ten: 'ALL TECHNICALS (Weekly)', loai: 'all', tf: 'W', max: 8, md: ALL },
    'mom-D': { ten: 'MOMENTUM SYSTEM (Daily)', loai: 'mom', tf: 'D', max: 8, md: ['rsd', 'pe', 'dmi', 'stoch', 'nnc', 'pb', 'mcdx', 'macd'] },
    'mom-W': { ten: 'MOMENTUM SYSTEM (Weekly)', loai: 'mom', tf: 'W', max: 8, md: ['th_ao', 'rsi', 'stoch', 'macd'] },
    'tr-D': { ten: 'TREND SYSTEM (Daily)', loai: 'tr', tf: 'D', max: 6, md: ['gmma', 'ichimoku', 'dragon', 'keltner', 'bbfib', 'th_emax'] },
    'tr-W': { ten: 'TREND SYSTEM (Weekly)', loai: 'tr', tf: 'W', max: 6, md: ['gmma', 'ichimoku', 'dragon', 'keltner', 'bbfib', 'th_emax'] }
  };
  /* khung '…-D' đi theo đồ thị: đồ thị Tuần trở lên hiện bản Tuần, còn lại hiện bản Ngày. Khung '…-W' luôn là Tuần */
  function hien(s) { return /-D$/.test(s) && A && /^[WMQY]$/.test(A.tf()) ? s.slice(0, -1) + 'W' : s; }
  function dsHien() { var co = {}; return st.on.map(function (s, i) { return { s: s, e: hien(s), i: i }; }).filter(function (o) { var tu = o.e !== o.s; if (!tu && /-W$/.test(o.s)) { var d = o.s.slice(0, -1) + 'D'; if (st.on.indexOf(d) >= 0 && hien(d) === o.s) return false; } return !co[o.e] && (co[o.e] = 1); }); }
  /* ô đang sổ ra đồ thị lớn cũng đổi theo khung */
  function chuanTmp() { ['all', 'mom', 'tr'].forEach(function (k) { var t = tmp[k]; if (!t) return; var L = dsHien(); if (L.some(function (o) { return o.e === t.s; })) return; var goc = t.s.slice(0, -1), m = L.filter(function (o) { return o.e.slice(0, -1) === goc; })[0]; tmp[k] = m && cells(m.e).indexOf(t.id) >= 0 ? { s: m.e, id: t.id } : null; }); }
  var DV = { W: 'tuần', M: 'tháng', Q: 'quý', Y: 'năm' };
  var IDS = Object.keys(SYS), NOW = { vnt: 1, bls: 1, wmr: 1, vmr: 1 };   /* không có bản tuần */
  var TENO = { bbfib: 'BB 200 VWMA', nnc: 'Khối ngoại lũy kế', nn: 'Khối ngoại', rsd: 'RS điểm', dragon: 'Dragon Code', met: 'Macromoku Effective Trend', gtgd: 'Giá trị giao dịch', keltner: 'Keltner', gmma: 'GMMA', vnt: 'VN Timing', mcd: 'Macdra System', iglo: 'Macromoku', pact: 'Price Action', rhq: 'Rẻ + Hiệu quả' };
  var NHAN = { pe: 'Định giá', pb: 'Định giá', nnc: 'Dòng tiền', nn: 'Dòng tiền', gtgd: 'Dòng tiền' };
  var HIEN = { mcdx: ['Banker'], pe: ['P/E'], pb: ['P/B'], rsd: ['RS điểm'], macd: ['MACD', 'Signal'] };

  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function fin(v) { return v != null && isFinite(v); }
  function cat() { return BI.concat(A.inds().filter(function (x) { return !x.clone; })); }
  function find(id) { return cat().filter(function (x) { return x.id === id; })[0] || null; }
  function meta(x) { return ATLCB.meta(x.code); }
  function laTr(s, id) { var L = SYS[s].loai; if (L !== 'all') return L === 'tr'; var x = find(id); return !!x && meta(x).pane === 'main'; }   /* ô vẽ trên nến hay ô thang riêng */
  function tenOf(id) { if (TENO[id]) return TENO[id]; var x = find(id); return x ? x.name || meta(x).name : id; }
  function key(s, id) { return 'y:' + s + ':' + id; }
  function save() { try { localStorage.setItem(A.ks, JSON.stringify(st)); } catch (e) { } }
  function load() {
    var o = null; try { o = JSON.parse(localStorage.getItem(A.ks) || 'null'); } catch (e) { }
    o = o && typeof o === 'object' ? o : {}; var ok = function (a) { return (Array.isArray(a) ? a : []).filter(function (x, i, z) { return SYS[x] && z.indexOf(x) === i; }); };
    st = { on: ok(o.on), mo: ok(o.mo), pin: o.pin || {}, n: o.n || {}, cao: o.cao && typeof o.cao === 'object' ? o.cao : {}, o: {} };
    st.mo = st.mo.filter(function (x) { return st.on.indexOf(x) >= 0; });
    IDS.forEach(function (k) { var a = o.o && o.o[k]; if (Array.isArray(a)) { a = a.filter(function (x) { return typeof x === 'string'; }).slice(0, SYS[k].max); if (a.length) st.o[k] = a; } });
  }
  function cells(s) { return (st.o[s] || SYS[s].md).filter(find); }
  function soN(s) { var n = +st.n[s] || +st.n[s.slice(0, -1) + 'D'] || 60; if ([30, 60, 120].indexOf(n) < 0) n = 60; return MOB() && n > 60 ? 60 : n; }
  function moTo(s) {   /* tối đa 2 khung mở to: khung mở lâu nhất (không ghim) tự thu */
    st.mo = st.mo.filter(function (x) { return x !== s; }); st.mo.push(s);
    while (st.mo.length > 2) { var i = 0; while (i < st.mo.length - 1 && st.pin[st.mo[i]]) i++; if (i >= st.mo.length - 1) break; st.mo.splice(i, 1); }
  }

  /* ---------- tính một ô ---------- */
  function tinh(s, id) {
    var d = A.src(SYS[s].tf), x = find(id); if (!d || !d.t.length || !x) return null;
    var e = d.t.length - 1, set = A.set(key(s, id)), k = [d.sym, d.tf, e, d.t[e], d.o[e], d.h[e], d.l[e], d.c[e], d.v[e], d.x ? 1 : 0, d.x && d.x.fa ? 1 : 0, d.hr ? 1 : 0, id, x.code.length, JSON.stringify(set), W.ATLCB.hasWorld() ? 1 : 0].join('|');
    if (MEM[k]) return MEM[k];
    var r = { d: d, id: id, x: x, meta: meta(x) };
    if (r.meta.world && !ATLCB.hasWorld()) { A.world(); r.loi = 'Đang tải dữ liệu thế giới…'; return r; }
    try { var fk = id + '|' + x.code.length; if (!FN[fk]) FN[fk] = ATLCB.compile(x.code); r.out = ATLCB.exec(FN[fk], d, A.idx(d), set); A.spec(key(s, id), r.out.inputs); }
    catch (er) { r.loi = 'Không có dữ liệu'; }
    if (r.out && !r.out.plots.some(function (p) { return p.a.slice(-20).some(fin); }) && !r.out.marks.length) r.loi = 'Không có dữ liệu';
    MEM[k] = r; MEMo.push(k); while (MEMo.length > 120) delete MEM[MEMo.shift()];
    return r;
  }
  /* vị trí của một ngày trên trục của ô. Tuần: ngày thuộc tuần nào thì lấy tuần đó */
  function viTri(d, ngay) {
    var t = d.t, lo = 0, hi = t.length - 1, k = -1;
    if (/^[WMQY]$/.test(d.tf)) { k = t.length; while (lo <= hi) { var m = (lo + hi) >> 1; if (t[m] >= ngay) { k = m; hi = m - 1; } else lo = m + 1; } return k >= t.length ? -1 : k; }
    while (lo <= hi) { var q = (lo + hi) >> 1; if (t[q] <= ngay) { k = q; lo = q + 1; } else hi = q - 1; } return k;
  }
  function so(v) { if (!fin(v)) return '–'; var a = Math.abs(v), f = function (x, n) { return x.toLocaleString('vi-VN', { minimumFractionDigits: n, maximumFractionDigits: n }); }; if (a >= 1e9) return f(v / 1e9, 1) + ' tỷ'; if (a >= 1e6) return f(v / 1e6, 1) + ' tr'; if (a >= 1e4) return f(v / 1e3, 0) + 'k'; return f(v, a >= 100 ? 0 : a >= 10 ? 1 : 2).replace(/^-(0,0+)$/, '$1'); }
  var MUA = /^(MUA|MÚC|THÊM|B|SB|BR|SPr)(\s|$)/, BAN = /^(BÁN|SÚT|SELL|TP|CẮT LỖ)(\s|$)/;
  function trangThai(r, i) {   /* chữ ở góc phải ô Trend */
    var d = r.d, c = d.c[i], G = '#2e9e63', R = '#d0503f', o = r.out, v = function (n) { var p = o.plots[n]; return p ? p.a[i] : NaN; };
    if (/ichi/.test(r.id) && o.fills[0]) { var a = o.fills[0].a[i], b = o.fills[0].b[i]; if (fin(a) && fin(b)) return c > Math.max(a, b) ? ['Giá trên mây', G] : c < Math.min(a, b) ? ['Giá dưới mây', R] : ['Giá trong mây', '#c08a1e']; }
    if (r.id === 'bbfib') {
      var L = o.plots.map(function (p) { return [p.name, p.a[i]]; }).filter(function (p) { return fin(p[1]); }).sort(function (p, q) { return p[1] - q[1]; }), t = null, u = null;
      L.forEach(function (p) { if (p[1] <= c) u = p; else if (!t) t = p; }); var g = function (p) { return p[0].replace('Trên ', '+').replace('Dưới ', '−').replace('.', ',').replace('Đường giữa', 'đường giữa'); }, md = L.filter(function (p) { return p[0] === 'Đường giữa'; })[0];
      if (L.length) return [t && u ? 'Giữa ' + g(u) + ' và ' + g(t) : t ? 'Dưới ' + g(t) : 'Trên ' + g(u), md && c >= md[1] ? G : R];
    }
    var m = null; o.marks.forEach(function (q) { var x = String(q.o.text || ''); if (q.i <= i && (MUA.test(x) || BAN.test(x)) && (!m || q.i >= m.i)) m = q; });
    if (m) { var n = i - m.i, w = DV[d.tf], x = String(m.o.text); x = (x.match(/^(CẮT LỖ|[^\s\d]+)/) || [x])[0]; return [x + ' · ' + (n === 0 ? (w ? w + ' này' : 'phiên này') : n === 1 ? (w ? w + ' trước' : 'phiên trước') : n + (w ? ' ' + w + ' trước' : ' phiên trước')), MUA.test(x) ? G : R]; }
    var p0 = o.plots.filter(function (p) { return fin(p.a[i]); })[0]; if (p0) return [(c >= p0.a[i] ? 'Giá trên ' : 'Giá dưới ') + p0.name, c >= p0.a[i] ? G : R];
    return ['', ''];
  }
  function gon(t) { return t.replace(/^(\S+|CẮT LỖ) · /, function (m, w) { return MUA.test(w) ? '✓ ' : BAN.test(w) ? '✕ ' : m; }); }   /* trên màn hình dùng ✓ ✕ thay chữ; phần đưa cho AI đọc vẫn là chữ */
  function mau(p, i) { var c = p.o.colors && p.o.colors[i] || p.o.color || '#8a93a3'; return p.o.style === 'hist' || p.o.style === 'area' ? c : ATLCB.dam(c); }
  function giaTri(r, i) {
    var h = HIEN[r.id], P = r.out.plots.filter(function (p) { return p.o.pane !== 'main' && (!h || h.indexOf(p.name) >= 0); }).slice(0, 3);
    return P.map(function (p) { return [so(p.a[i]), p.o.colors && p.o.style !== 'hist' ? mau(p, i) : p.o.style === 'hist' && p.o.colors ? String(mau(p, i)).slice(0, 7) : p.o.color || '#8a93a3', p.name]; });
  }

  /* ---------- vẽ một ô ---------- */
  function ve(o) {
    var r = o.r, cv = o.cv, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || !r || !r.out) return;
    var dp = Math.min(3, W.devicePixelRatio || 1); if (cv.width !== Math.round(w * dp) || cv.height !== Math.round(h * dp)) { cv.width = Math.round(w * dp); cv.height = Math.round(h * dp); }
    var g = cv.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h);
    var d = r.d, n = d.t.length, N = Math.min(soN(o.s), n), a = n - N, tr = laTr(o.s, o.id), hi = -Infinity, lo = Infinity, i, P = r.out.plots.filter(function (p) { return tr || p.o.pane !== 'main'; });
    if (tr) { for (i = a; i < n; i++) { hi = Math.max(hi, d.h[i]); lo = Math.min(lo, d.l[i]); } var pd = (hi - lo || 1) * 0.14; hi += pd; lo -= pd; }
    else {
      P.forEach(function (p) { for (var j = Math.max(a, p.o.from || 0); j < n; j++) if (fin(p.a[j])) { hi = Math.max(hi, p.a[j]); lo = Math.min(lo, p.a[j]); } if (p.o.style === 'hist' || p.o.style === 'area') { hi = Math.max(hi, 0); lo = Math.min(lo, 0); } });
      if (!isFinite(hi)) return; r.out.hl.forEach(function (q) { hi = Math.max(hi, q.v); lo = Math.min(lo, q.v); }); var p2 = (hi - lo || 1) * 0.05; hi += p2; if (lo !== 0) lo -= p2;
    }
    var bx = (w - 6) / N, X = function (k) { return 3 + bx * (k - a + 0.5); }, Y = function (v) { return (h - 1) * (1 - (v - lo) / (hi - lo)) + 0.5; }, bw = Math.max(1, bx * 0.72);
    g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    r.out.fills.forEach(function (f) { for (var j = Math.max(a + 1, f.o.from || 1); j < n; j++) { if (!fin(f.a[j]) || !fin(f.b[j]) || !fin(f.a[j - 1]) || !fin(f.b[j - 1])) continue; g.fillStyle = (f.a[j] >= f.b[j] ? f.o.up : f.o.down) || 'transparent'; g.beginPath(); g.moveTo(X(j - 1), Y(f.a[j - 1])); g.lineTo(X(j), Y(f.a[j])); g.lineTo(X(j), Y(f.b[j])); g.lineTo(X(j - 1), Y(f.b[j - 1])); g.fill(); } });
    if (!tr) r.out.hl.forEach(function (q) { g.strokeStyle = q.o.color || '#9aa0a6'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(0, Y(q.v)); g.lineTo(w, Y(q.v)); g.stroke(); g.setLineDash([]); });
    if (tr) {
      var bc = {}; r.out.bar.forEach(function (b) { bc[b[0]] = b[1]; });
      for (i = a; i < n; i++) { var c = bc[i] || (d.c[i] >= d.o[i] ? '#3f9a62' : '#c9483b'), x = X(i), y1 = Y(Math.max(d.o[i], d.c[i])), y2 = Y(Math.min(d.o[i], d.c[i])); g.strokeStyle = g.fillStyle = c; g.lineWidth = 1; g.beginPath(); g.moveTo(x, Y(d.h[i])); g.lineTo(x, Y(d.l[i])); g.stroke(); g.fillRect(x - bw / 2, y1, bw, Math.max(1.2, y2 - y1)); }
    }
    P.forEach(function (p) {
      var S = p.o.style, f0 = Math.max(a, p.o.from || 0), j, z;
      if (S === 'hist') { z = Y(Math.max(lo, Math.min(hi, 0))); for (j = f0; j < n; j++) if (fin(p.a[j])) { g.fillStyle = mau(p, j); var y = Y(p.a[j]); g.fillRect(X(j) - bw / 2, Math.min(y, z), bw, Math.max(0.6, Math.abs(y - z))); } return; }
      if (S === 'dots') { for (j = f0; j < n; j++) if (fin(p.a[j])) { g.fillStyle = mau(p, j); g.beginPath(); g.arc(X(j), Y(p.a[j]), 1.4, 0, 7); g.fill(); } return; }
      if (S === 'area') { g.fillStyle = p.o.color; g.globalAlpha = 0.38; g.beginPath(); var s0 = null, e0 = null; for (j = f0; j < n; j++) if (fin(p.a[j])) { if (s0 == null) { s0 = j; g.moveTo(X(j), Y(Math.max(lo, 0))); } g.lineTo(X(j), Y(p.a[j])); e0 = j; } if (e0 != null) { g.lineTo(X(e0), Y(Math.max(lo, 0))); g.fill(); } g.globalAlpha = 1; }
      g.lineWidth = Math.min(2, Math.max(1, p.o.width || 1)); g.lineJoin = 'round'; if (S === 'dotted') g.setLineDash([2, 2]); else if (S === 'dashed') g.setLineDash([5, 3]);
      var cu = null, op = false; for (j = Math.max(1, f0 - 1); j < n; j++) { if (!fin(p.a[j]) || !fin(p.a[j - 1]) || j - 1 < (p.o.from || 0)) { if (op) g.stroke(); op = false; cu = null; continue; } var co = mau(p, j); if (co !== cu) { if (op) g.stroke(); g.strokeStyle = co; g.beginPath(); g.moveTo(X(j - 1), Y(p.a[j - 1])); cu = co; op = true; } g.lineTo(X(j), Y(p.a[j])); } if (op) g.stroke(); g.setLineDash([]);
    });
    /* nhãn mua bán, dấu */
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 9.5px system-ui,sans-serif';
    r.out.marks.forEach(function (m) {
      if (m.i < a) return; var t = String(m.o.text || ''), up = m.o.pos === 'above' || m.o.loc === 'top', x = X(m.i), co = m.o.bg || m.o.color || (up ? '#d9483b' : '#1f8f4e');
      if (m.o.dau) { ATLCB.kyHieu(g, Math.min(Math.max(x, 7), w - 7), tr ? (up ? Math.max(7, Y(d.h[m.i]) - 9) : Math.min(h - 7, Y(d.l[m.i]) + 9)) : up ? 7 : h - 7, tr ? 4.4 : 3.8, m.o.dau); return; }
      if (tr) { if (!(MUA.test(t) || BAN.test(t) || /CHoCH|BOS/.test(t))) return; t = (t.match(/^(CẮT LỖ|[^\s\d]+)/) || [t])[0]; var tw = g.measureText(t).width + 8, ty = up ? Math.max(1, Y(d.h[m.i]) - 18) : Math.min(h - 15, Y(d.l[m.i]) + 4), tx = Math.min(Math.max(x - tw / 2, 1), w - tw - 1); g.fillStyle = BAN.test(t) ? '#d9483b' : MUA.test(t) ? '#1f8f4e' : co; g.beginPath(); if (g.roundRect) g.roundRect(tx, ty, tw, 14, 3); else g.rect(tx, ty, tw, 14); g.fill(); g.fillStyle = '#fff'; g.fillText(t, tx + tw / 2, ty + 7.5); return; }
      g.fillStyle = m.o.color || co; g.beginPath(); var yy = up ? 4 : h - 4, q = up ? 1 : -1; g.moveTo(x - 3.5, yy - 3 * q); g.lineTo(x + 3.5, yy - 3 * q); g.lineTo(x, yy + 3.5 * q); g.fill();
    });
    if (o.k != null && o.k >= a) { g.strokeStyle = A.css('--color-fg-muted') || '#888'; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(X(o.k), 0); g.lineTo(X(o.k), h); g.stroke(); }
    g.restore(); o.geo = { a: a, bx: bx, n: n };
  }
  function chu(o) {
    var r = o.r, v = o.val; v.textContent = ''; if (!r || !r.out || r.loi) return; var i = o.k != null ? o.k : r.d.t.length - 1;
    if (laTr(o.s, o.id)) { var t = trangThai(r, i), e = el('span', '', gon(t[0])); e.style.color = t[1]; v.appendChild(e); }
    else giaTri(r, i).forEach(function (q) { var e = el('span', '', q[0]); e.style.color = ATLCB.dam(q[1], 1); e.title = q[2]; v.appendChild(e); });
  }
  var CE = [];   /* các ô đang hiện */
  function reHov(ngay) { hov = ngay; CE.forEach(function (o) { if (!o.r || !o.r.d) return; var k = ngay ? viTri(o.r.d, ngay) : null; if (k != null && k < 0) k = null; if (k === o.k) return; o.k = k; ve(o); chu(o); }); [].forEach.call(host.querySelectorAll('.sys-d'), function (e) { e.textContent = ngay ? ngay.split('-').reverse().join('/') : ''; }); }

  /* ---------- khung ---------- */
  function nut(t, tip, fn, on) { var b = el('button', '', t); b.type = 'button'; b.title = tip; b.setAttribute('aria-label', tip); if (on != null) b.setAttribute('aria-pressed', String(!!on)); b.addEventListener('click', function (e) { e.stopPropagation(); fn(); }); return b; }
  function render() {
    if (!host) return; var my = ++seq; CE = []; host.textContent = ''; host.hidden = !st.on.length || A.an(); if (host.hidden) { A.refit(); return; }
    if (A.cao()) host.appendChild(thanhGia());
    var viec = [], tuan = MOB();
    var DSH = dsHien(); DSH.forEach(function (h, vt) {
      var s = h.s, e = h.e, ix = h.i, S = SYS[e], mo = st.mo.indexOf(s) >= 0, N = soN(e), bx = el('section', 'sys' + (mo ? '' : ' thu')); bx.dataset.s = s; bx.setAttribute('aria-label', S.ten);
      var hd = el('div', 'sys-h'), tt = el('b', '', S.ten); hd.appendChild(tt); hd.appendChild(el('span', 'sys-d'));
      var tom = el('div', 'sys-tom'); if (!mo) { hd.appendChild(tom); tom.title = 'Bấm để mở lại'; hd.style.cursor = 'pointer'; hd.addEventListener('click', function () { moTo(s); save(); render(); }); }
      var ct = el('span', 'sys-c');
      if (mo) { var sg = el('span', 'sys-n'); (tuan ? [30, 60] : [30, 60, 120]).forEach(function (n) { sg.appendChild(nut(String(n), n + (S.tf === 'W' ? ' tuần' : ' phiên') + ' gần nhất', function () { st.n[e] = n; save(); render(); }, n === N)); }); ct.appendChild(sg); ct.appendChild(el('span', 'sys-u', S.tf === 'W' ? 'tuần' : 'phiên')); }
      ct.appendChild(nut('📌', st.pin[s] ? 'Đang ghim: không tự thu lại. Bấm để bỏ ghim' : 'Ghim: không tự thu lại khi mở khung khác', function () { st.pin[s] = st.pin[s] ? 0 : 1; save(); render(); }, st.pin[s]));
      ct.appendChild(nut('⚙', 'Chọn chỉ báo trong khung', function () { hop(e); }));
      if (DSH.length > 1) { var u = nut('↑', 'Đưa khung lên trên', function () { doi(ix, DSH[vt - 1].i); }), w = nut('↓', 'Đưa khung xuống dưới', function () { doi(ix, DSH[vt + 1].i); }); u.disabled = !vt; w.disabled = vt === DSH.length - 1; ct.appendChild(u); ct.appendChild(w); }
      ct.appendChild(nut(mo ? '–' : '＋', mo ? 'Thu gọn còn một dòng' : 'Mở lại', function () { if (mo) st.mo = st.mo.filter(function (x) { return x !== s; }); else moTo(s); save(); render(); }));
      ct.appendChild(nut('✕', 'Gỡ khung này khỏi đồ thị', function () { bat(s, false); }));
      hd.appendChild(ct); bx.appendChild(hd); host.appendChild(bx);
      var ids = cells(e);
      if (mo) { var gr = el('div', 'sys-g ' + S.loai); bx.appendChild(gr); bx.appendChild(thanhKhung(e, gr)); viec.push(function () { oLuoi(e, ids, gr); }); }
      else viec.push(function () { var t = []; ids.forEach(function (id) { var r = tinh(e, id); if (!r || !r.out || r.loi) return; var i = r.d.t.length - 1; t.push(tenOf(id) + ' ' + (laTr(e, id) ? gon(trangThai(r, i)[0]) : giaTri(r, i).map(function (q) { return q[0]; }).join('/'))); }); tom.textContent = t.join('  ·  '); });
    });
    A.refit(); (function chay() { if (my !== seq) return; var f = viec.shift(); if (!f) { A.refit(); return; } try { f(); } catch (e) { if (W.console) console.warn('he-thong', e); } setTimeout(chay, 0); })();
  }
  function doi(i, k) { var a = st.on, t = a[i]; if (a[k] == null) return; a[i] = a[k]; a[k] = t; save(); render(); }
  /* ---------- kéo to nhỏ ---------- */
  function caoO(s) { var c = +st.cao[s] || +st.cao[s.slice(0, -1) + 'D']; if (c >= 40 && c <= 500) return c; return SYS[s].loai === 'mom' ? Math.max(62, Math.min(96, Math.round(W.innerHeight * 0.08))) : Math.max(96, Math.min(150, Math.round(W.innerHeight * 0.125))); }
  function thanh(tip, dau, di, xong, ve0) {   /* dau(): giá trị lúc bắt đầu · di(giá trị đầu, số px đã kéo) · ve0(): về mặc định */
    var b = el('div', 'sys-kz'); b.title = tip + '. Bấm đúp để về mặc định'; b.setAttribute('role', 'separator'); b.setAttribute('aria-orientation', 'horizontal'); b.setAttribute('aria-label', tip); b.tabIndex = 0; b.appendChild(el('i'));
    b.addEventListener('pointerdown', function (e) {
      if (e.button) return; e.preventDefault(); var y0 = e.clientY, v0 = null, f = 0, dy = 0; try { b.setPointerCapture(e.pointerId); } catch (x) { }
      function mv(ev) { dy = ev.clientY - y0; if (v0 == null) { if (Math.abs(dy) < 3) return; v0 = dau(); b.classList.add('on'); } if (!f) f = requestAnimationFrame(function () { f = 0; di(v0, dy); }); }
      function up() { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); b.classList.remove('on'); if (v0 == null) return; if (f) { cancelAnimationFrame(f); f = 0; } di(v0, dy); xong(); }
      b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
    b.addEventListener('dblclick', ve0); b.addEventListener('keydown', function (e) { var k = e.key === 'ArrowDown' ? 16 : e.key === 'ArrowUp' ? -16 : 0; if (!k) return; e.preventDefault(); e.stopPropagation(); di(dau(), k); xong(); });
    return b;
  }
  function thanhKhung(s, gr) {   /* đáy mỗi khung: đổi chiều cao các ô, đồ thị giá giữ nguyên */
    var hg = 1, dat = function (v) { st.cao[s] = v; gr.style.setProperty('--cao', v + 'px'); CE.forEach(function (o) { if (o.s === s) ve(o); }); };
    return thanh('Kéo để chỉnh cao thấp khung này', function () { A.cao(A.cao()); var y = {}; [].forEach.call(gr.children, function (e) { y[e.offsetTop] = 1; }); hg = Object.keys(y).length || 1; return caoO(s); }, function (v, d) { dat(Math.round(Math.max(40, Math.min(500, v + d / hg)))); }, function () { save(); }, function () { delete st.cao[s]; gr.style.setProperty('--cao', caoO(s) + 'px'); CE.forEach(function (o) { if (o.s === s) ve(o); }); save(); A.refit(); });
  }
  function thanhGia() { return thanh('Kéo để chỉnh cao thấp đồ thị giá', function () { return A.cao(); }, function (v, d) { A.cao(v + d); }, function () { A.cao(null, 1); }, function () { A.cao(0, 1); }); }
  function oLuoi(s, ids, gr) {
    var S = SYS[s], hang = ids.length <= (S.loai === 'tr' ? 3 : 4) ? 1 : 2, cot = Math.ceil(ids.length / hang), L = ids.map(function (id) { return { s: s, id: id, r: tinh(s, id) }; }), giu = [];
    var co = function (o) { return o && o.r && !(o.r.loi === 'Không có dữ liệu'); };
    /* thiếu dữ liệu: cả cột thiếu thì bỏ cột, thiếu một ô thì để trống cho các ô khác khỏi xô lệch */
    for (var c = 0; c < cot; c++) { var ok = false; for (var h = 0; h < hang; h++) if (co(L[h * cot + c])) ok = true; if (ok) giu.push(c); }
    if (!giu.length) { gr.appendChild(el('p', 'sys-0', 'Mã này chưa có dữ liệu cho các chỉ báo trong khung.')); return; }
    gr.style.setProperty('--cot', giu.length); gr.style.setProperty('--cao', caoO(s) + 'px');
    for (var y = 0; y < hang; y++) giu.forEach(function (c) { var o = L[y * cot + c]; if (o) gr.appendChild(oMot(o, co(o))); });
  }
  function oMot(o, co) {
    var s = o.s, chon = tmp[SYS[s].loai], on = chon && chon.s === s && chon.id === o.id, b = el('div', 'sys-o' + (on ? ' on' : '') + (co ? '' : ' tr0')), t = el('div', 'sys-t'), nm = el('b', '', tenOf(o.id)); t.appendChild(nm); if (NHAN[o.id]) t.appendChild(el('i', '', NHAN[o.id])); o.val = el('span', 'sys-v'); t.appendChild(o.val); b.appendChild(t);
    if (!co) { b.appendChild(el('p', 'sys-0', 'Chưa có dữ liệu')); return b; }
    o.cv = el('canvas'); b.appendChild(o.cv); if (o.r.loi) { b.appendChild(el('p', 'sys-0', o.r.loi)); return b; }
    b.setAttribute('role', 'button'); b.tabIndex = 0; b.setAttribute('aria-pressed', String(!!on));
    b.title = laTr(s, o.id) ? (on ? 'Bấm để gỡ khỏi đồ thị lớn' : 'Bấm để vẽ lên đồ thị lớn') : (on ? 'Bấm để thu lại' : 'Bấm để xem hết chiều ngang, thẳng hàng với nến');
    var bam = function () { var L = SYS[s].loai; tmp[L] = on ? null : { s: s, id: o.id }; hov = null; A.rebuild(); };
    b.addEventListener('click', bam); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); bam(); } });
    b.addEventListener('pointermove', function (e) { if (e.pointerType === 'touch' || !o.geo) return; var r = o.cv.getBoundingClientRect(), k = Math.floor((e.clientX - r.left - 3) / o.geo.bx) + o.geo.a; if (k < 0 || k >= o.geo.n) return; var ng = o.r.d.t[k]; if (ng === hov) return; reHov(ng); conTro(ng); });
    b.addEventListener('pointerleave', function () { reHov(null); conTro(null); });
    CE.push(o); requestAnimationFrame(function () { ve(o); chu(o); }); return b;
  }
  function conTro(ng) { if (!chart) return; lock = 1; try { var v = ng && A.view(), i = v ? v.t.indexOf(ng) : -1; if (i < 0 && v && typeof v.t[0] === 'string') { var j = /^[WMQY]$/.test(v.tf) ? viTri(v, ng) : -1; i = j; } if (i >= 0) chart.setCrosshairPosition(v.c[i], v.t[i], A.cd()); else chart.clearCrosshairPosition(); } catch (e) { } lock = 0; }

  /* ---------- hộp bánh răng ---------- */
  function hop(s) {
    dong(); var S = SYS[s], ds = cells(s).slice(), nen = el('div', 'sys-nen'), h = el('div', 'sys-hop'); nen.id = 'sys-hop'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Chọn chỉ báo · ' + S.ten);
    var opt = cat().filter(function (x) { var m = meta(x); return (S.loai === 'all' || (S.loai === 'tr') === (m.pane === 'main')) && !(S.tf === 'W' && (NOW[x.id] || m.world)); });
    var hh = el('div', 'sys-hh'); hh.appendChild(el('b', '', S.ten)); hh.appendChild(nut('✕', 'Đóng', dong)); h.appendChild(hh);
    var ls = el('div', 'sys-ls'); h.appendChild(ls); var f = el('div', 'sys-hf'); h.appendChild(f); nen.appendChild(h);
    function luu() { if (JSON.stringify(ds) === JSON.stringify(S.md)) delete st.o[s]; else st.o[s] = ds.slice(); var t = tmp[S.loai], bo = t && t.s === s && ds.indexOf(t.id) < 0; if (bo) tmp[S.loai] = null; save(); if (bo) A.rebuild(); else render(); ves(); }
    var keo = -1;
    function ves() {
      ls.textContent = '';
      ds.forEach(function (id, i) {
        var r = el('div', 'sys-r'); r.draggable = true; r.addEventListener('dragstart', function (e) { keo = i; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text', String(i)); } catch (x) { } }); r.addEventListener('dragover', function (e) { e.preventDefault(); r.classList.add('ov'); }); r.addEventListener('dragleave', function () { r.classList.remove('ov'); });
        r.addEventListener('drop', function (e) { e.preventDefault(); if (keo < 0 || keo === i) return ves(); var x = ds.splice(keo, 1)[0]; ds.splice(i, 0, x); keo = -1; luu(); });
        var g = el('span', 'sys-k', '⠿'); g.title = 'Kéo để đổi chỗ'; r.appendChild(g); r.appendChild(el('span', 'sys-i', String(i + 1)));
        var q = el('select'); q.setAttribute('aria-label', 'Chỉ báo ô ' + (i + 1)); opt.forEach(function (x) { if (x.id !== id && ds.indexOf(x.id) >= 0) return; var op = el('option', '', TENO[x.id] || x.name || meta(x).name); op.value = x.id; q.appendChild(op); }); q.value = id; q.addEventListener('change', function () { ds[i] = q.value; luu(); }); r.appendChild(q);
        var up = nut('↑', 'Lên', function () { ds.splice(i - 1, 0, ds.splice(i, 1)[0]); luu(); }), dn = nut('↓', 'Xuống', function () { ds.splice(i + 1, 0, ds.splice(i, 1)[0]); luu(); }); up.disabled = !i; dn.disabled = i === ds.length - 1; r.appendChild(up); r.appendChild(dn);
        var cg = nut('⚙', 'Chỉnh thông số', function () { tinh(s, id); A.dlg(key(s, id)); }); r.appendChild(cg);
        var x = nut('✕', 'Bỏ ô này', function () { ds.splice(i, 1); luu(); }); x.disabled = ds.length < 2; r.appendChild(x); ls.appendChild(r);
      });
      f.textContent = ''; var con = opt.filter(function (x) { return ds.indexOf(x.id) < 0; });
      var th = nut('+ Thêm ô', 'Thêm một chỉ báo', function () { ds.push(con[0].id); luu(); }); th.disabled = ds.length >= S.max || !con.length; f.appendChild(th); f.appendChild(el('span', 'sys-u', ds.length + '/' + S.max + ' ô')); f.appendChild(nut('Về mặc định', 'Trả lại bộ chỉ báo và thông số ban đầu', function () { cells(s).concat(ds).forEach(function (id) { A.xoaSet(key(s, id)); }); ds = S.md.filter(find); luu(); })); f.appendChild(nut('Xong', 'Đóng', dong));
    }
    ves(); nen.addEventListener('mousedown', function (e) { if (e.target === nen) dong(); }); (document.fullscreenElement || document.body).appendChild(nen);
  }
  function dong() { var e = document.getElementById('sys-hop'); if (e) e.remove(); }
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !document.getElementById('sys-hop')) return; var d = document.getElementById('cb-dlg'); if (d && !d.hidden) return; e.stopPropagation(); dong(); }, true);

  /* ---------- sổ một ô ra đồ thị lớn ---------- */
  function ma(t) {
    var S = SYS[t.s], x = find(t.id); if (!x) return null; var id = key(t.s, t.id), tf = A.tf(), ten = tenOf(t.id) + (S.tf === 'W' ? ' (Tuần)' : tf === 'D' ? '' : ' (Ngày)');
    if (tf === S.tf) return { id: id, sys: 1, ten: ten, code: x.code.replace(/^\s*\/\/@name\s+.+$/m, '//@name ' + ten) };
    return { id: id, sys: 1, ten: ten, code: '//@pane ' + meta(x).pane + '\n//@name ' + ten + '\nATLSYS.buoc(c,"' + t.s + '","' + t.id + '");' };
  }
  function buoc(c, s, id) {   /* khung thời gian của ô khác khung đồ thị: mỗi nến lấy giá trị của kỳ chứa nó */
    var r = tinh(s, id); if (!r || !r.out) throw new Error('chưa có dữ liệu'); var o = r.out, d = r.d, n = c.n, map = new Array(n), cuoi = {}, i;
    for (i = 0; i < n; i++) { var t = c.time[i]; map[i] = viTri(d, typeof t === 'number' ? new Date(t * 1000).toISOString().slice(0, 10) : t); if (map[i] >= 0) cuoi[map[i]] = i; }
    var lay = function (a) { return map.map(function (k) { return k >= 0 ? a[k] : NaN; }); };
    o.plots.forEach(function (p) { var q = Object.assign({}, p.o); if (q.colors) q.colors = lay(q.colors); if (q.from) { var f = q.from; q.from = 0; for (i = 0; i < n; i++) if (map[i] >= f) { q.from = i; break; } } c.plot(p.name, lay(p.a), q); });
    o.fills.forEach(function (f) { c.fill(lay(f.a), lay(f.b), Object.assign({}, f.o, { from: 1 })); }); o.hl.forEach(function (h) { c.hline(h.v, h.o); });
    o.marks.forEach(function (m) { if (cuoi[m.i] != null) c.mark(cuoi[m.i], m.o); }); c._out.inputs = o.inputs.slice();
  }

  var CSS = '.sys-kz{height:11px;display:flex;align-items:center;justify-content:center;cursor:ns-resize;touch-action:none;outline-offset:-2px}.sys-kz i{width:44px;height:4px;border-radius:2px;background:var(--color-fg-muted,#888);opacity:.35}.sys-kz:hover i,.sys-kz.on i{background:#2f7fcf;opacity:1;width:70px}#dthi-sys>.sys-kz{margin-bottom:-4px}#dthi-sys{grid-area:3/1;min-width:0;display:flex;flex-direction:column;gap:6px;position:relative;z-index:1}#dthi-sys[hidden]{display:none}#dthi-wrap.lay2 #dthi-main.fr-off #dthi-sys{display:none}'
    + '.sys{border:1px solid var(--color-border-line,#ccc);border-radius:8px;padding:0 5px;background:color-mix(in srgb,var(--color-fg,#333) 3%,var(--color-panel,#fff));min-width:0}.sys.thu{padding-bottom:0}.sys-h{display:flex;align-items:center;gap:8px;min-height:27px;padding:0 3px;font-size:12px;color:var(--color-fg)}.sys-h>b{white-space:nowrap;font-size:12px}.sys-d{color:var(--color-fg-muted);font-size:11px}.sys-tom{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--color-fg-muted);font-size:11.5px;font-variant-numeric:tabular-nums}'
    + '.sys-c{margin-left:auto;display:flex;align-items:center;gap:2px;flex:none}.sys button{appearance:none;border:0;background:none;color:var(--color-fg-muted);font:inherit;font-size:12px;min-width:24px;height:23px;padding:0 5px;border-radius:5px;cursor:pointer}.sys button:hover:not(:disabled){background:rgba(128,128,128,.2);color:var(--color-fg)}.sys button:disabled{opacity:.3;cursor:default}.sys button[aria-pressed="true"]{background:var(--color-fg);color:var(--color-panel)}.sys-u{color:var(--color-fg-muted);font-size:11.5px;margin:0 6px 0 2px}'
    + '.sys-g{display:grid;grid-template-columns:repeat(var(--cot,4),minmax(0,1fr));gap:5px}.sys-o{border:1px solid var(--color-border-line,#ddd);border-radius:5px;background:var(--color-panel,#fff);cursor:pointer;min-width:0;overflow:hidden;outline-offset:-2px}.sys-o:hover{border-color:var(--color-fg-muted)}.sys-o.on{border-color:#2f7fcf;box-shadow:inset 0 0 0 1px #2f7fcf}.sys-o.tr0{cursor:default}.sys-o canvas{display:block;width:100%;height:var(--cao,90px)}'
    + '.sys-t{display:flex;align-items:center;gap:6px;padding:3px 6px 1px;font-size:11.5px;line-height:16px;white-space:nowrap;color:var(--color-fg)}.sys-t b{overflow:hidden;text-overflow:ellipsis;min-width:0}.sys-t i{font-style:normal;font-size:10px;color:var(--color-fg-muted);border:1px solid var(--color-border-line,#ccc);border-radius:4px;padding:0 4px;line-height:13px}.sys-v{margin-left:auto;display:flex;gap:6px;font-weight:700;font-variant-numeric:tabular-nums;flex:none}.sys-0{margin:0;padding:14px 8px;font-size:12px;color:var(--color-fg-muted)}'
    + '.sys-nen{position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;font-family:var(--font-anthropic-sans,system-ui)}.sys-hop{width:min(500px,94vw);max-height:86vh;display:flex;flex-direction:column;background:var(--color-panel,#fff);color:var(--color-fg,#222);border:1px solid var(--color-border-line,#ccc);border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.4);overflow:hidden;font-size:13px}.sys-hh,.sys-hf{display:flex;align-items:center;gap:8px;padding:11px 14px}.sys-hh button{margin-left:auto}.sys-hf{border-top:1px solid var(--color-border-line,#ddd)}.sys-hf button:last-child{margin-left:auto;background:var(--color-fg);color:var(--color-panel)}.sys-ls{overflow:auto;padding:0 10px 8px}.sys-r{display:flex;align-items:center;gap:5px;padding:4px;border-radius:7px;border:1px dashed transparent}.sys-r.ov{border-color:#2f7fcf}.sys-k{cursor:grab;color:var(--color-fg-muted)}.sys-i{width:1.2em;color:var(--color-fg-muted);text-align:center}.sys-r select{flex:1;min-width:0;font:inherit;padding:6px 8px;border-radius:6px;border:1px solid var(--color-border-line,#ccc);background:var(--color-panel,#fff);color:var(--color-fg)}.sys-hop button{appearance:none;font:inherit;border:1px solid var(--color-border-line,#ccc);background:none;color:var(--color-fg);border-radius:6px;padding:5px 9px;cursor:pointer}.sys-hop button:disabled{opacity:.35;cursor:default}'
    + '#cb-dlg{z-index:2147483200!important}.sys-c button[title^="Ghim"]{filter:grayscale(1);opacity:.5}'
    + '@media(max-width:700px){.sys-kz{height:18px}.sys-g{grid-template-columns:repeat(2,minmax(0,1fr))}.sys-h{flex-wrap:wrap;padding:3px}.sys.thu .sys-tom{flex-basis:100%;order:5}.sys-t{font-size:10.5px;gap:4px}.sys-t i{display:none}.sys-v{gap:4px;font-size:10px}.sys button{min-width:27px;height:28px}}';

  function bat(s, on) {
    if (on) { if (st.on.indexOf(s) < 0) st.on.push(s); moTo(s); } else { st.on = st.on.filter(function (x) { return x !== s; }); st.mo = st.mo.filter(function (x) { return x !== s; }); var L = SYS[s].loai; if (tmp[L] && (tmp[L].s === s || tmp[L].s === hien(s))) tmp[L] = null; }
    save(); A.rebuild();
  }
  W.ATLSYS = {
    init: function (api) { A = api; load(); var e = el('style'); e.textContent = CSS; document.head.appendChild(e); host = document.getElementById('dthi-sys'); if (!host) { host = el('div'); host.id = 'dthi-sys'; host.hidden = true; document.getElementById('dthi-main').appendChild(host); } var t = 0, w0 = 0; try { new ResizeObserver(function () { var w = host.clientWidth; if (Math.abs(w - w0) < 2) return; w0 = w; clearTimeout(t); t = setTimeout(function () { CE.forEach(ve); }, 60); }).observe(host); } catch (x) { } },
    ds: function () { return IDS.map(function (s) { return [s, /-D$/.test(s) ? SYS[s].ten.replace(' (Daily)', '') + ' (theo khung đồ thị)' : SYS[s].ten, st.on.indexOf(s) >= 0]; }); },
    bat: function (s) { bat(s, st.on.indexOf(s) < 0); },
    on: function () { return !!st && st.on.length > 0; },
    uses: function (re) { return !!st && st.on.some(function (s) { return cells(hien(s)).some(function (id) { return re.test(id); }); }); },
    tmp: function () { if (st) chuanTmp(); return st ? ['all', 'mom', 'tr'].map(function (k) { return tmp[k] && ma(tmp[k]); }).filter(Boolean) : []; },
    boTmp: function (id) { ['all', 'mom', 'tr'].forEach(function (k) { if (tmp[k] && key(tmp[k].s, tmp[k].id) === id) tmp[k] = null; }); A.rebuild(); },
    ten: function (id) { var p = String(id).split(':'); return p[0] === 'y' ? tenOf(p[2]) + (SYS[p[1]] && SYS[p[1]].tf === 'W' ? ' (Tuần)' : '') : null; },
    buoc: buoc,
    refresh: function (ch) { chart = ch; hov = null; if (!st) return; render(); if (ch) ch.subscribeCrosshairMove(function (p) { if (lock || ch !== chart || !st.on.length) return; var t = p && p.time && p.point ? p.time : null; if (typeof t === 'number') t = new Date(t * 1000).toISOString().slice(0, 10); if (t !== hov) reHov(t || null); }); },
    live: function () { if (!st || !st.on.length || document.hidden) return; var g = hov; CE.forEach(function (o) { o.r = tinh(o.s, o.id); if (o.r && o.r.out) { o.k = null; ve(o); chu(o); } }); if (g) reHov(g); },
    /* cho khung Hỏi AI: các ô đang bật và giá trị mới nhất */
    doc: function () { var o = []; if (!st) return o; dsHien().forEach(function (h) { var s = h.e; cells(s).forEach(function (id) { var r = tinh(s, id); if (!r || !r.out || r.loi) return; var i = r.d.t.length - 1, tr = laTr(s, id), v = r.out.plots.filter(function (p) { return fin(p.a[i]); }).slice(0, 13).map(function (p) { return [p.name, p.a[i]]; }), t = tr ? trangThai(r, i)[0] : ''; o.push({ id: id, ten: tenOf(id) + (SYS[s].tf === 'W' ? ' (khung Tuần)' : ' (khung Ngày)'), main: tr, v: v, nhan: null, cach: null, tt: t || null, tf: SYS[s].tf, r: r }); }); }); return o; },
    _: { tinh: tinh, viTri: viTri }
  };
})();
