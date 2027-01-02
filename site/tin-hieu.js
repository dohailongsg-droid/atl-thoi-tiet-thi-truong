/* tin-hieu.js — Thư viện tín hiệu MUA/BÁN dùng chung cho tab Đồ thị (vẽ chỉ báo + dấu mua bán),
   tab Backtest (chạy trên trình duyệt) và tab Bộ lọc (pipeline/bo_loc_ct.js chạy bằng Node).
   Một chỉ báo = một định nghĩa: tham số mặc định, cách tính, điểm MUA theo tác giả, điểm BÁN theo tác giả.
   D (dữ liệu vào): { t:[ngày], o,h,l,c,v:[số], idx:[VN-Index cùng ngày]|null, r60:[RS 60 phiên 1–99]|null,
                      rsd:[RS điểm 1–99]|null, nn:[khối ngoại tỷ]|null, pre:{vb,vs,db,ds}|null }
   Kết quả calc(): { buy:Uint8Array, sell:Uint8Array|null, sellAt:function(k,e)|null, plots:[[tên,mảng,tuỳ chọn]], fills:[], hl:[] } */
(function (root) {
  'use strict';
  var NA = NaN;
  function isna(x) { return x == null || x !== x; }
  function U(n) { return new Uint8Array(n); }
  function A(n, v) { var a = new Array(n); for (var i = 0; i < n; i++) a[i] = v === undefined ? NA : v; return a; }

  /* ---------------- hàm tính cơ bản ---------------- */
  var ta = {};
  ta.sma = function (a, len) {
    var n = a.length, o = A(n), s = 0, cnt = 0;
    for (var i = 0; i < n; i++) {
      var x = a[i]; if (!isna(x)) { s += x; cnt++; }
      if (i >= len) { var p = a[i - len]; if (!isna(p)) { s -= p; cnt--; } }
      o[i] = cnt === len ? s / len : NA;
    }
    return o;
  };
  function ewma(a, len, al) {
    var n = a.length, o = A(n), e = NA, seed = ta.sma(a, len);
    for (var i = 0; i < n; i++) { var x = a[i]; if (isna(x)) { e = NA; continue; } if (isna(e)) e = seed[i]; else e = al * x + (1 - al) * e; o[i] = e; }
    return o;
  }
  ta.ema = function (a, len) { return ewma(a, len, 2 / (len + 1)); };
  ta.rma = function (a, len) { return ewma(a, len, 1 / len); };
  ta.sum = function (a, len) { return ta.sma(a, len).map(function (x) { return x * len; }); };
  ta.tr = function (h, l, c) { var n = h.length, o = A(n); for (var i = 0; i < n; i++) o[i] = i === 0 ? h[i] - l[i] : Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1])); return o; };
  ta.atr = function (h, l, c, len) { return ta.rma(ta.tr(h, l, c), len); };
  function win(a, len, f) { var n = a.length, o = A(n); for (var i = len - 1; i < n; i++) o[i] = f(a, i - len + 1, i); return o; }
  ta.highest = function (a, len) { return win(a, len, function (a, s, e) { var m = -Infinity; for (var j = s; j <= e; j++) { if (isna(a[j])) return NA; if (a[j] > m) m = a[j]; } return m; }); };
  ta.lowest = function (a, len) { return win(a, len, function (a, s, e) { var m = Infinity; for (var j = s; j <= e; j++) { if (isna(a[j])) return NA; if (a[j] < m) m = a[j]; } return m; }); };
  ta.stdev = function (a, len) { return win(a, len, function (a, s, e) { var m = 0, j; for (j = s; j <= e; j++) { if (isna(a[j])) return NA; m += a[j]; } m /= len; var v = 0; for (j = s; j <= e; j++) v += (a[j] - m) * (a[j] - m); return Math.sqrt(v / len); }); };
  ta.shift = function (a, k) { var n = a.length, o = A(n); for (var i = 0; i < n; i++) { var j = i - k; o[i] = j >= 0 && j < n ? a[j] : NA; } return o; };
  ta.rsi = function (a, len) {
    var n = a.length, up = A(n), dn = A(n);
    for (var i = 1; i < n; i++) { if (isna(a[i]) || isna(a[i - 1])) continue; var ch = a[i] - a[i - 1]; up[i] = Math.max(ch, 0); dn[i] = -Math.min(ch, 0); }
    var u = ta.rma(up, len), d = ta.rma(dn, len), o = A(n);
    for (i = 0; i < n; i++) o[i] = isna(u[i]) || isna(d[i]) ? NA : (d[i] === 0 ? 100 : (u[i] === 0 ? 0 : 100 - 100 / (1 + u[i] / d[i])));
    return o;
  };
  ta.stoch = function (c, h, l, len) { var hh = ta.highest(h, len), ll = ta.lowest(l, len); return c.map(function (x, i) { var r = hh[i] - ll[i]; return isna(r) ? NA : (r === 0 ? 50 : 100 * (x - ll[i]) / r); }); };
  ta.macd = function (a, f, s, g) { var ef = ta.ema(a, f), es = ta.ema(a, s), m = ef.map(function (x, i) { return x - es[i]; }), sg = ta.ema(m, g); return { line: m, signal: sg, hist: m.map(function (x, i) { return x - sg[i]; }) }; };
  ta.dmi = function (h, l, c, len, alen) {
    var n = h.length, pd = A(n, 0), md = A(n, 0);
    for (var i = 1; i < n; i++) { var u = h[i] - h[i - 1], d = l[i - 1] - l[i]; pd[i] = u > d && u > 0 ? u : 0; md[i] = d > u && d > 0 ? d : 0; }
    var tr = ta.rma(ta.tr(h, l, c), len), p = ta.rma(pd, len).map(function (x, i) { return 100 * x / tr[i]; }), m = ta.rma(md, len).map(function (x, i) { return 100 * x / tr[i]; });
    var dx = p.map(function (x, i) { var s = x + m[i]; return s === 0 ? 0 : Math.abs(x - m[i]) / s; });
    return { plus: p, minus: m, adx: ta.rma(dx, alen).map(function (x) { return x * 100; }) };
  };
  ta.supertrend = function (h, l, c, factor, len) {
    var n = h.length, atr = ta.atr(h, l, c, len), st = A(n), dir = A(n), ub = A(n), lb = A(n);
    for (var i = 0; i < n; i++) {
      var src = (h[i] + l[i]) / 2, u = src + factor * atr[i], d = src - factor * atr[i];
      var pl = i > 0 && !isna(lb[i - 1]) ? lb[i - 1] : 0, pu = i > 0 && !isna(ub[i - 1]) ? ub[i - 1] : 0, pc = i > 0 ? c[i - 1] : NA;
      lb[i] = d > pl || pc < pl ? d : pl; ub[i] = u < pu || pc > pu ? u : pu;
      var dr; if (i === 0 || isna(atr[i - 1])) dr = 1; else if (st[i - 1] === pu) dr = c[i] > ub[i] ? -1 : 1; else dr = c[i] < lb[i] ? 1 : -1;
      dir[i] = dr; st[i] = dr === -1 ? lb[i] : ub[i]; if (isna(atr[i])) st[i] = NA;
    }
    return { st: st, dir: dir };
  };
  ta.cci = function (a, len) { var m = ta.sma(a, len); return win(a, len, function (a, s, e) { if (isna(m[e])) return NA; var d = 0; for (var j = s; j <= e; j++) d += Math.abs(a[j] - m[e]); d /= len; return d === 0 ? 0 : (a[e] - m[e]) / (0.015 * d); }); };
  ta.psar = function (h, l, st, inc, mx) {
    var n = h.length, sar = A(n), tr = A(n, 0); if (n < 3) return { sar: sar, tr: tr };
    var up = h[1] >= h[0], af = st, ep = up ? Math.max(h[0], h[1]) : Math.min(l[0], l[1]), s = up ? Math.min(l[0], l[1]) : Math.max(h[0], h[1]);
    sar[1] = s; tr[1] = up ? 1 : -1;
    for (var i = 2; i < n; i++) {
      s = s + af * (ep - s);
      if (up) {
        s = Math.min(s, l[i - 1], l[i - 2]);
        if (l[i] < s) { up = false; s = ep; ep = l[i]; af = st; }
        else if (h[i] > ep) { ep = h[i]; af = Math.min(af + inc, mx); }
      } else {
        s = Math.max(s, h[i - 1], h[i - 2]);
        if (h[i] > s) { up = true; s = ep; ep = h[i]; af = st; }
        else if (l[i] < ep) { ep = l[i]; af = Math.min(af + inc, mx); }
      }
      sar[i] = s; tr[i] = up ? 1 : -1;
    }
    return { sar: sar, tr: tr };
  };
  /* tín hiệu cắt lên / cắt xuống */
  function lv(b, i) { return typeof b === 'number' ? b : b[i]; }
  function xUp(a, b) { var n = a.length, o = U(n); for (var i = 1; i < n; i++) { var y = lv(b, i), py = lv(b, i - 1); if (!isna(a[i]) && !isna(a[i - 1]) && !isna(y) && !isna(py) && a[i] > y && a[i - 1] <= py) o[i] = 1; } return o; }
  function xDn(a, b) { var n = a.length, o = U(n); for (var i = 1; i < n; i++) { var y = lv(b, i), py = lv(b, i - 1); if (!isna(a[i]) && !isna(a[i - 1]) && !isna(y) && !isna(py) && a[i] < y && a[i - 1] >= py) o[i] = 1; } return o; }
  function edge(cond) { var n = cond.length, o = U(n); for (var i = 1; i < n; i++) if (cond[i] && !cond[i - 1]) o[i] = 1; return o; }
  function mk(n, f) { var o = U(n); for (var i = 1; i < n; i++) if (f(i)) o[i] = 1; return o; }
  /* đỉnh/đáy xác nhận sau P nến (dùng cho phân kỳ) */
  function pivots(a, P, hi) {
    var o = [], n = a.length;
    for (var i = P; i < n - P; i++) { var v = a[i]; if (isna(v)) continue; var ok = true;
      for (var k = 1; k <= P; k++) { var l = a[i - k], r = a[i + k]; if (isna(l) || isna(r) || (hi ? (l >= v || r > v) : (l <= v || r < v))) { ok = false; break; } }
      if (ok) o.push(i); }
    return o;
  }
  /* Đáy sau cao hơn của một chỉ báo dao động (failure swing / phân kỳ), dùng chung cho RSI, MFI, Ultimate Oscillator:
     1) xuống dưới ngưỡng th, ghi đáy 1; 2) hồi lên trên th tạo đỉnh F (cao hơn 2 nến mỗi bên, chỉ biết sau 2 nến); 3) lùi lại, đáy 2 cao hơn đáy 1;
     pk = true: bắt buộc giá tạo đáy thấp hơn (phân kỳ); false: phân kỳ HOẶC đáy 2 giữ được trên th; 4) vượt F thì báo. Quá 40 nến từ đáy 1 thì bỏ. Không nhìn trước. */
  function dayCao(o, px, th, pk) {
    var n = o.length, K = 2, b = U(n), on = false, m1 = 0, p1 = 0, i1 = 0, F = null, m2 = 0, p2 = 0, i, q, x, j, ok;
    for (i = K; i < n; i++) { x = o[i]; if (isna(x)) continue;
      if (!on) { if (x < th) { on = true; m1 = x; p1 = px[i]; i1 = i; F = null; } continue; }
      if (F == null) {
        if (x <= m1) { m1 = x; i1 = i; }
        if (i - i1 <= K && px[i] < p1) p1 = px[i];
        j = i - K;
        if (j > i1 && o[j] > th) { ok = true; for (q = 1; q <= K; q++) if (!(o[j] > o[j + q] && o[j] >= o[j - q])) ok = false;
          if (ok) { F = o[j]; m2 = p2 = Infinity; for (q = j + 1; q <= i; q++) { m2 = Math.min(m2, o[q]); p2 = Math.min(p2, px[q]); } } }
      } else {
        if (x > F) { if (m2 > m1 && (p2 < p1 || (!pk && m2 >= th))) b[i] = 1; on = false; continue; }
        m2 = Math.min(m2, x); p2 = Math.min(p2, px[i]);
        if (m2 <= m1) { if (x < th) { m1 = m2; p1 = px[i]; i1 = i; F = null; } else on = false; continue; }
      }
      if (i - i1 > 40) on = false; }
    return b;
  }
  function am(a) { return a.map(function (x) { return -x; }); }
  function dinhThap(o, px, th, pk) { return dayCao(am(o), am(px), -th, pk); }   /* hình đối xứng ở đỉnh: điểm bán */
  function hoac() { var a = arguments, n = a[0].length, o = U(n); for (var i = 0; i < n; i++) for (var k = 0; k < a.length; k++) if (a[k][i]) { o[i] = 1; break; } return o; }
  function mfiOf(D, len) { var c = D.c, n = c.length, tp = c.map(function (x, i) { return (x + D.h[i] + D.l[i]) / 3; }), pos = A(n, 0), neg = A(n, 0);
    for (var i = 1; i < n; i++) { var f = tp[i] * D.v[i]; if (tp[i] > tp[i - 1]) pos[i] = f; else if (tp[i] < tp[i - 1]) neg[i] = f; }
    var sp = ta.sum(pos, len), sn = ta.sum(neg, len); return sp.map(function (x, i) { return isna(x) ? NA : (sn[i] === 0 ? 100 : 100 - 100 / (1 + x / sn[i])); }); }
  function keyOf(t, per) {
    var s; if (typeof t === 'number') { var d = new Date(t * 1000); s = d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); } else s = String(t).slice(0, 10);
    if (per === 'Năm') return s.slice(0, 4);
    if (per === 'Quý') return s.slice(0, 4) + 'Q' + Math.ceil((+s.slice(5, 7)) / 3);
    if (per === 'Tuần') { var dt = new Date(s + 'T00:00:00Z'), day = (dt.getUTCDay() + 6) % 7; dt.setUTCDate(dt.getUTCDate() - day); return dt.toISOString().slice(0, 10); }
    return s.slice(0, 7);
  }

  /* ================= TRIỀN LUẬN (缠论): gộp nến bao hàm → phân hình → bút → trung tâm → phân kỳ MACD → 3 loại điểm mua/bán =================
     Tính tuần tự từng phiên, chỉ dùng dữ liệu đến phiên đó (không nhìn trước). Tín hiệu phát ở phiên phân hình được xác nhận (nến thứ 3 đóng cửa). */
  ta.chan = function (D, P) {
    P = P || {};
    var n = D.c.length, h = D.h, l = D.l, c = D.c, hist = ta.macd(c, 12, 26, 9).hist, i;
    var pp = new Float64Array(n + 1), pn = new Float64Array(n + 1);
    for (i = 0; i < n; i++) { var x = hist[i]; pp[i + 1] = pp[i] + (x > 0 ? x : 0); pn[i + 1] = pn[i] + (x < 0 ? -x : 0); }
    function area(a, b, up) { return b <= a ? 0 : (up ? pp[b + 1] - pp[a + 1] : pn[b + 1] - pn[a + 1]); }
    var K = [], E = [], kdiv = P.k || 1, minK = P.mk || 4;
    var o = { b1: U(n), b2: U(n), b3: U(n), s1: U(n), s2: U(n), s3: U(n), st: U(n), zg: A(n), zd: A(n), lv: A(n), pens: null, Z: null };
    var lastB1 = null, lastS1 = null, zc = null, stop = NA;
    function analyze(i) {
      var m0 = E.length - 1; if (m0 < 4) return;
      var pens = [], j;
      for (j = 0; j < m0; j++) { var a = E[j], b = E[j + 1], up = a.t < 0; pens.push({ d: up ? 1 : -1, hi: up ? b.p : a.p, lo: up ? a.p : b.p, ra: a.ri, rb: b.ri, ar: area(a.ri, b.ri, up) }); }
      var m = pens.length, L = pens[m - 1], Z = [], cur = null, lim = m - 2, need = 0, q;
      j = 0;
      while (j <= lim) {
        if (!cur) {
          if (j + 2 <= lim && (!need || pens[j].d === need)) { var A1 = pens[j], B1 = pens[j + 1], C1 = pens[j + 2], zg = Math.min(A1.hi, B1.hi, C1.hi), zd = Math.max(A1.lo, B1.lo, C1.lo);
            if (zg > zd) { cur = { zg: zg, zd: zd, gg: Math.max(A1.hi, B1.hi, C1.hi), dd: Math.min(A1.lo, B1.lo, C1.lo), s: j, e: j + 2 }; j += 3; continue; } }
          j++;
        } else { q = pens[j];
          if (q.hi >= cur.zd && q.lo <= cur.zg) { cur.e = j; if (q.hi > cur.gg) cur.gg = q.hi; if (q.lo < cur.dd) cur.dd = q.lo; j++; }
          else { Z.push(cur); need = q.d; cur = null; } }
      }
      if (cur) Z.push(cur);
      o.pens = pens; o.Z = Z;
      if (!Z.length) return;
      zc = Z[Z.length - 1];
      var dn = 1, un = 1, k;
      for (k = Z.length - 1; k > 0 && Z[k].zg < Z[k - 1].zd; k--) dn++;
      for (k = Z.length - 1; k > 0 && Z[k].zd > Z[k - 1].zg; k--) un++;
      var conn = zc.e === m - 2, pv = pens[m - 2], ref;
      if (L.d < 0) {
        if (conn && pv.d > 0 && L.lo > zc.zg) { o.b3[i] = 1; stop = zc.zg; }
        if (conn && L.lo < zc.dd) {
          ref = null;
          if (dn >= 2) { q = Z[Z.length - 2].e; if (pens[q].d > 0) q--; if (q >= 0 && pens[q].d < 0) ref = pens[q]; }
          else if (P.pz && zc.s - 1 >= 0 && pens[zc.s - 1].d < 0) ref = pens[zc.s - 1];
          if (ref && L.ar < ref.ar * kdiv) { o.b1[i] = 1; lastB1 = { ri: L.rb, p: L.lo }; stop = L.lo; }
        }
        if (lastB1 && E[m - 2].ri === lastB1.ri && L.lo > lastB1.p) { o.b2[i] = 1; stop = lastB1.p; }
      } else {
        if (conn && pv.d < 0 && L.hi < zc.zd) o.s3[i] = 1;
        if (conn && L.hi > zc.gg) {
          ref = null;
          if (un >= 2) { q = Z[Z.length - 2].e; if (pens[q].d < 0) q--; if (q >= 0 && pens[q].d > 0) ref = pens[q]; }
          else if (P.pz && zc.s - 1 >= 0 && pens[zc.s - 1].d > 0) ref = pens[zc.s - 1];
          if (ref && L.ar < ref.ar * kdiv) { o.s1[i] = 1; lastS1 = { ri: L.rb, p: L.hi }; }
        }
        if (lastS1 && E[m - 2].ri === lastS1.ri && L.hi < lastS1.p) o.s2[i] = 1;
      }
      if (o.b1[i] || o.b2[i] || o.b3[i]) o.lv[i] = stop;
    }
    for (i = 0; i < n; i++) {
      var hh = h[i], ll = l[i];
      if (!isna(hh) && !isna(ll)) {
        var m = K.length, added = false;
        if (!m) K.push({ h: hh, l: ll, hi: i, li: i });
        else { var a = K[m - 1];
          if ((hh <= a.h && ll >= a.l) || (hh >= a.h && ll <= a.l)) {
            if (m < 2 || a.h > K[m - 2].h) { if (hh > a.h) { a.h = hh; a.hi = i; } if (ll > a.l) { a.l = ll; a.li = i; } }
            else { if (hh < a.h) { a.h = hh; a.hi = i; } if (ll < a.l) { a.l = ll; a.li = i; } }
          } else { K.push({ h: hh, l: ll, hi: i, li: i }); added = true; } }
        if (added && K.length >= 3) {
          m = K.length; var md = K[m - 2], lf = K[m - 3], rt = K[m - 1], f = null;
          if (md.h > lf.h && md.h > rt.h) f = { t: 1, k: m - 2, p: md.h, ri: md.hi };
          else if (md.l < lf.l && md.l < rt.l) f = { t: -1, k: m - 2, p: md.l, ri: md.li };
          if (f) { var e = E[E.length - 1], ch = false;
            if (!e) { E.push(f); }
            else if (f.t === e.t) { if ((f.t > 0 && f.p > e.p) || (f.t < 0 && f.p < e.p)) { E[E.length - 1] = f; ch = true; } }
            else if (f.k - e.k >= minK && ((f.t > 0 && f.p > e.p) || (f.t < 0 && f.p < e.p))) { E.push(f); ch = true; }
            if (ch) analyze(i); }
        }
      }
      if (zc) { o.zg[i] = zc.zg; o.zd[i] = zc.zd; }
      if (!isna(stop) && c[i] < stop && !o.b1[i] && !o.b2[i] && !o.b3[i]) { o.st[i] = 1; stop = NA; }
    }
    o.E = E;
    return o;
  };

  var G = '#00c853', R = '#ff5252', B = '#2962ff', O = '#ff9800', Y = '#ffd600', P_ = '#ab47bc', GR = '#9e9e9e';
  var DEF = [];
  function def(o) { DEF.push(o); return o; }

  /* ========== CHỈ BÁO CƠ BẢN ========== */
  [20, 50, 200].forEach(function (len) {
    def({ id: 'ma' + len, name: 'MA ' + len, grp: 'Cơ bản', chart: false, p: [{ k: 'len', n: 'Chu kỳ', d: len, min: 2, max: 400 }],
      buy_t: 'Giá đóng cửa cắt lên MA' + len, sell_t: 'Giá đóng cửa cắt xuống MA' + len, src: 'Quy ước phổ biến',
      calc: function (D, P) { var m = ta.sma(D.c, P.len); return { buy: xUp(D.c, m), sell: xDn(D.c, m), plots: [['MA ' + P.len, m, { color: O, width: 1.4 }]] }; } });
  });
  def({ id: 'bbr', name: 'Bollinger Bands', grp: 'Cơ bản', chart: false, p: [{ k: 'len', n: 'Chu kỳ', d: 20, min: 5, max: 100 }, { k: 'm', n: 'Độ lệch chuẩn', d: 2, min: 1, max: 4, step: 0.1 }],
    buy_t: 'Giá mạnh kèm dòng tiền mạnh: %b trên 0,8 và MFI(10) trên 80', sell_t: '%b dưới 0,2 và MFI(10) dưới 20', src: 'John Bollinger, cách đánh theo xu hướng (Method II). Chạm dải chưa phải tín hiệu',
    calc: function (D, P) { var c = D.c, n = c.length, m = ta.sma(c, P.len), sd = ta.stdev(c, P.len), lo = m.map(function (x, i) { return x - P.m * sd[i]; }), up = m.map(function (x, i) { return x + P.m * sd[i]; }), f = mfiOf(D, Math.max(2, Math.round(P.len / 2)));
      function b(i) { var w = up[i] - lo[i]; return w > 0 ? (c[i] - lo[i]) / w : NA; }
      return { buy: edge(c.map(function (x, i) { return b(i) > 0.8 && f[i] > 80; })), sell: mk(n, function (i) { return b(i) < 0.2 && f[i] < 20; }), plots: [['BB trên', up, { color: '#7fb77e' }], ['BB giữa', m, { color: '#7fb77e', style: 'dashed' }], ['BB dưới', lo, { color: '#7fb77e' }]] }; } });
  def({ id: 'vol', name: 'Khối lượng đột biến', grp: 'Cơ bản', chart: false, p: [{ k: 'k', n: 'Gấp mấy lần TB20', d: 2, min: 1, max: 10, step: 0.1 }],
    buy_t: 'Khối lượng ≥ 2 lần trung bình 20 phiên và nến tăng', sell_t: 'Không có (chọn cách bán ở phần Điều kiện bán)', src: 'Quy ước phổ biến',
    calc: function (D, P) { var v = D.v, c = D.c, a = ta.sma(v, 20); return { buy: mk(c.length, function (i) { return v[i] >= P.k * a[i - 1] && c[i] > c[i - 1] && c[i] > D.o[i]; }), sell: null, plots: [] }; } });
  def({ id: 'macd', name: 'MACD cắt Signal', grp: 'Cơ bản', chart: false, p: [{ k: 'f', n: 'Nhanh', d: 12 }, { k: 's', n: 'Chậm', d: 26 }, { k: 'g', n: 'Tín hiệu', d: 9 }],
    buy_t: 'Đường MACD cắt lên đường Signal', sell_t: 'Đường MACD cắt xuống đường Signal', src: 'Gerald Appel',
    calc: function (D, P) { var M = ta.macd(D.c, P.f, P.s, P.g); return { buy: xUp(M.line, M.signal), sell: xDn(M.line, M.signal), plots: [] }; } });
  function macdDivCalc(D, typ) {
    var c = D.c, h = D.h, l = D.l, n = c.length, M = ta.macd(c, 12, 26, 9), m = M.line, b = U(n), Pp = 5;
    function ext(i, hi) { var a = Math.max(0, i - 2), z = Math.min(n - 1, i + 2), bi = a; for (var k = a; k <= z; k++) if (hi ? h[k] > h[bi] : l[k] < l[bi]) bi = k; return bi; }
    var hi = typ === 'RS' || typ === 'HS', pv = pivots(m, Pp, hi).filter(function (i) { return i >= 33; });
    for (var q = 1; q < pv.length; q++) { var i1 = pv[q - 1], i2 = pv[q]; if (i2 - i1 < 5 || i2 - i1 > 60) continue;
      var p1 = ext(i1, hi), p2 = ext(i2, hi), y1 = hi ? h[p1] : l[p1], y2 = hi ? h[p2] : l[p2], o1 = m[i1], o2 = m[i2], t = null;
      if (!hi) { if (y2 < y1 && o2 > o1) t = 'RB'; else if (y2 > y1 && o2 < o1) t = 'HB'; } else { if (y2 > y1 && o2 < o1) t = 'RS'; else if (y2 < y1 && o2 > o1) t = 'HS'; }
      if (t === typ && i2 + Pp < n) b[i2 + Pp] = 1; }
    return { b: b, M: M };
  }
  def({ id: 'mdiv', name: 'MACD phân kỳ thường dương (PK+)', grp: 'Cơ bản', chart: false, p: [],
    buy_t: 'Giá tạo đáy thấp hơn nhưng MACD tạo đáy cao hơn (xác nhận sau 5 nến)', sell_t: 'MACD cắt xuống Signal', src: 'Định nghĩa phân kỳ chuẩn; độ nhạy 5 nến như trên đồ thị',
    calc: function (D) { var r = macdDivCalc(D, 'RB'); return { buy: r.b, sell: xDn(r.M.line, r.M.signal), plots: [] }; } });
  def({ id: 'hdiv', name: 'MACD phân kỳ ẩn dương', grp: 'Cơ bản', chart: false, p: [],
    buy_t: 'Giá tạo đáy cao hơn nhưng MACD tạo đáy thấp hơn (tiếp diễn xu hướng tăng)', sell_t: 'MACD cắt xuống Signal', src: 'Định nghĩa phân kỳ ẩn chuẩn',
    calc: function (D) { var r = macdDivCalc(D, 'HB'); return { buy: r.b, sell: xDn(r.M.line, r.M.signal), plots: [] }; } });
  def({ id: 'rsi', name: 'RSI 30/70', grp: 'Cơ bản', chart: false, p: [{ k: 'len', n: 'Chu kỳ', d: 14 }, { k: 'os', n: 'Quá bán', d: 30 }, { k: 'ob', n: 'Quá mua', d: 70 }],
    buy_t: 'RSI xuống dưới 30, hồi lên, lùi lại tạo đáy cao hơn (giữ trên 30 hoặc phân kỳ với giá), rồi vượt đỉnh giữa hai đáy', sell_t: 'Hình ngược lại ở vùng trên 70: đỉnh sau thấp hơn rồi thủng đáy giữa hai đỉnh', src: 'J. Welles Wilder (1978), failure swing và phân kỳ',
    calc: function (D, P) { var r = ta.rsi(D.c, P.len); return { buy: dayCao(r, D.l, P.os, false), sell: dinhThap(r, D.h, P.ob, false), plots: [] }; } });

  /* ========== CHỈ BÁO ATL ========== */
  def({ id: 'vnt', name: 'VN TIMING', grp: 'ATL', chart: false, pre: true, p: [],
    buy_t: 'Nhãn B / SB / BR / SPr của VN Timing', sell_t: 'Nhãn SELL hoặc TP của VN Timing', src: 'Đúng mã chỉ báo VN Timing trên đồ thị',
    calc: function (D) { var n = D.c.length, p = D.pre || {}; return { buy: p.vb || U(n), sell: p.vs || U(n), plots: [] }; } });
  def({ id: 'drg', name: 'DRAGON CODE', grp: 'ATL', chart: false, pre: true, p: [],
    buy_t: 'Nhãn MÚC hoặc THÊM của Dragon Code', sell_t: 'Nhãn SÚT của Dragon Code', src: 'Đúng mã chỉ báo Dragon Code trên đồ thị',
    calc: function (D) { var n = D.c.length, p = D.pre || {}; return { buy: p.db || U(n), sell: p.ds || U(n), plots: [] }; } });
  /* Đúng luật nhóm Ngắn hạn của trang Hôm nay mua gì (atl_daily.py): mua ATO phiên sau; bán theo mùa lúc có tín hiệu; giữ tối đa 15 phiên. D.z = mùa nhiệt kế từng phiên (1, 2, 3, 4 = Đầu hạ trở lên); thiếu D.z thì dùng luật chung, bán khi về MA20 */
  def({ id: 'bb', name: 'ATL: HÔM NAY MUA GÌ (ngắn hạn)', grp: 'ATL', chart: false, need: 'r60', ato: 1, p: [{ k: 'rs', n: 'RS60 tối thiểu', d: 80, min: 0, max: 99 }],
    buy_t: 'RS 60 phiên từ 80 và đóng cửa dưới dải Bollinger dưới; mùa Ra hoa thêm điểm mua chạm đáy 20 phiên. Mua giá mở cửa phiên sau', sell_t: 'Mùa Giáp hạt, Đầu xuân: về MA20; mùa khác: chạm dải trên; lệnh chạm đáy 20 phiên: vượt đỉnh 20 phiên; tối đa 15 phiên', src: 'Đúng luật đang chạy ở trang Hôm nay mua gì, nhóm Ngắn hạn',
    calc: function (D, P) { var c = D.c, n = c.length, r = D.r60 || [], Z = D.z, k1 = Math.sqrt(20 / 19), m = ta.sma(c, 20), sd = ta.stdev(c, 20), hh = ta.highest(D.h, 20), ll = ta.lowest(D.l, 20), b = U(n), K = U(n), i;
      for (i = 20; i < n; i++) { if (!(r[i] >= P.rs)) continue; var z = Z ? Z[i] : 2; if (!(z >= 1)) continue;
        if (c[i] < m[i] - 2 * k1 * sd[i]) { b[i] = 1; K[i] = z === 2 ? 1 : 2; } else if (z === 3 && D.l[i] <= ll[i - 1]) { b[i] = 1; K[i] = 3; } }
      return { buy: b, sell: Z ? null : mk(n, function (i) { return c[i] >= m[i]; }), plots: [], sellAt: Z ? function (k, e) { var q = K[e - 1] || 1; return k >= e + 14 || (q === 1 ? c[k] >= m[k] : q === 2 ? c[k] >= m[k] + 2 * k1 * sd[k] : c[k] >= hh[k - 1]); } : null }; } });
  def({ id: 'dbot', name: 'ATL: chạm đáy 20 phiên + RS60 > 80', grp: 'ATL', chart: false, need: 'r60', p: [{ k: 'rs', n: 'RS60 tối thiểu', d: 80, min: 0, max: 99 }],
    buy_t: 'Giá thấp nhất chạm đáy 20 phiên, RS 60 phiên > 80', sell_t: 'Giá về lại MA20', src: 'Bộ lọc vùng 3 của ATL',
    calc: function (D, P) { var c = D.c, l = D.l, r = D.r60 || [], m = ta.sma(c, 20), ll = ta.lowest(l, 20);
      return { buy: mk(c.length, function (i) { return l[i] <= ll[i - 1] && r[i] > P.rs; }), sell: mk(c.length, function (i) { return c[i] >= m[i]; }), plots: [] }; } });
  def({ id: 'stoch', name: 'Stochastic 20-5-3', grp: 'ATL', chart: false, p: [{ k: 'os', n: 'Quá bán', d: 20 }, { k: 'ob', n: 'Quá mua', d: 80 }],
    buy_t: 'Phân kỳ dương: giá tạo đáy thấp hơn nhưng %D tạo đáy cao hơn, đáy trước dưới 20; mua khi %K cắt lên %D', sell_t: 'Phân kỳ âm ở vùng trên 80, rồi %K cắt xuống %D', src: 'George Lane: phân kỳ của %D là tín hiệu duy nhất để vào lệnh',
    calc: function (D, P) { var k = ta.sma(ta.stoch(D.c, D.h, D.l, P.kl || 20), P.ks || 5), d = ta.sma(k, P.dl || 3), n = k.length, buy = U(n), sell = U(n), L = null, H = null, mn = Infinity, pl = Infinity, mx = -Infinity, ph = -Infinity;
      for (var i = 1; i < n; i++) { if (isna(d[i]) || isna(d[i - 1]) || isna(k[i - 1])) continue;
        mn = Math.min(mn, d[i]); pl = Math.min(pl, D.l[i]); mx = Math.max(mx, d[i]); ph = Math.max(ph, D.h[i]);
        if (k[i] > d[i] && k[i - 1] <= d[i - 1]) { if (L && i - L.i <= 60 && L.m < P.os && mn > L.m && pl < L.p) buy[i] = 1; L = { m: mn, p: pl, i: i }; mx = d[i]; ph = D.h[i]; }
        if (k[i] < d[i] && k[i - 1] >= d[i - 1]) { if (H && i - H.i <= 60 && H.m > P.ob && mx < H.m && ph > H.p) sell[i] = 1; H = { m: mx, p: ph, i: i }; mn = d[i]; pl = D.l[i]; } }
      return { buy: buy, sell: sell, plots: [] }; } });
  def({ id: 'dmi', name: 'DMI', grp: 'ATL', chart: false, p: [{ k: 'adx', n: 'ADX tối thiểu (0 = không lọc)', d: 0, min: 0, max: 60 }],
    buy_t: '+DI cắt lên −DI, rồi giá đóng cửa vượt giá cao nhất của ngày cắt (khi +DI còn trên −DI)', sell_t: '−DI cắt lên +DI, rồi giá đóng cửa thủng giá thấp nhất của ngày cắt', src: 'J. Welles Wilder (1978), kèm luật điểm cực trị',
    calc: function (D, P) { var d = ta.dmi(D.h, D.l, D.c, P.l1 || 14, P.l2 || 14), u = d.plus, w = d.minus, n = D.c.length, buy = U(n), sell = U(n), E = null, X = null;
      for (var i = 1; i < n; i++) { if (isna(u[i]) || isna(u[i - 1])) continue;
        if (E != null) { if (u[i] < w[i]) E = null; else if (D.c[i] > E) { if (!P.adx || d.adx[i] >= P.adx) buy[i] = 1; E = null; } }
        if (X != null) { if (w[i] < u[i]) X = null; else if (D.c[i] < X) { sell[i] = 1; X = null; } }
        if (u[i] > w[i] && u[i - 1] <= w[i - 1]) E = D.h[i]; if (w[i] > u[i] && w[i - 1] <= u[i - 1]) X = D.l[i]; }
      return { buy: buy, sell: sell, plots: [] }; } });
  def({ id: 'mcdx', name: 'MCDX', grp: 'ATL', chart: false, p: [{ k: 'th', n: 'Banker cắt lên (mua)', d: 5, min: 1, max: 19 }, { k: 'hi', n: 'Đã từng lên trên', d: 15, min: 2, max: 20 }, { k: 'lo', n: 'Rồi rơi xuống dưới (bán)', d: 5, min: 0, max: 19 }],
    buy_t: 'Cột đỏ Banker (dòng tiền lớn) cắt lên 5', sell_t: 'Banker đã lên trên 15 rồi rơi xuống dưới 5 (nếu chưa lên 15 thì để cắt lỗ xử lý)', src: 'Cách dùng MCDX phổ biến; ngưỡng chỉnh được',
    calc: function (D, P) {
      var r = ta.rsi(D.c, 50), bk = r.map(function (x) { if (isna(x)) return NA; var v = 1.5 * (x - 50); return v > 20 ? 20 : v < 0 ? 0 : v; });
      return { buy: xUp(bk, P.th), sell: xDn(bk, P.lo), sellAt: function (k, e) { if (!(bk[k] < P.lo)) return false; for (var j = e; j <= k; j++) if (bk[j] >= P.hi) return true; return false; }, plots: [] }; } });
  def({ id: 'rsvn', name: 'Relative Strength VN', grp: 'ATL', chart: false, need: 'idx', p: [{ k: 'len', n: 'EMA tín hiệu', d: 20 }],
    buy_t: 'Đường RS (mã / VN-Index) cắt lên EMA20 của nó', sell_t: 'Đường RS cắt xuống EMA20', src: 'Quy ước phổ biến cho đường sức mạnh tương đối',
    calc: function (D, P) { var ix = D.idx || []; var rs = D.c.map(function (v, i) { return isna(ix[i]) || !ix[i] ? NA : v / ix[i]; }), e = ta.ema(rs, P.len); return { buy: xUp(rs, e), sell: xDn(rs, e), plots: [] }; } });
  def({ id: 'rsd', name: 'RS ĐIỂM (1–99)', grp: 'ATL', chart: false, need: 'rsd', p: [{ k: 'b', n: 'Mua khi cắt lên', d: 80, min: 1, max: 99 }, { k: 's', n: 'Bán khi cắt xuống', d: 70, min: 1, max: 99 }],
    buy_t: 'Điểm RS cắt lên 80', sell_t: 'Điểm RS cắt xuống 70', src: 'Cách dùng RS kiểu IBD/FireAnt',
    calc: function (D, P) { var r = D.rsd || A(D.c.length); return { buy: xUp(r, P.b), sell: xDn(r, P.s), plots: [] }; } });
  def({ id: 'rsu', name: 'RS ≥ 70 tăng tốc, giá > MA20', grp: 'ATL', chart: false, need: 'r60', p: [],
    buy_t: 'RS60 ≥ 70, tăng ≥ 10 điểm trong 5 phiên, giá trên MA20', sell_t: 'Đóng cửa dưới MA20', src: 'Quy ước ATL',
    calc: function (D) { var c = D.c, r = D.r60 || [], m = ta.sma(c, 20), cond = c.map(function (x, i) { return r[i] >= 70 && i >= 5 && r[i] - r[i - 5] >= 10 && x > m[i]; }); return { buy: edge(cond), sell: xDn(c, m), plots: [] }; } });
  def({ id: 'gtgd', name: 'GIÁ TRỊ GIAO DỊCH đột biến', grp: 'ATL', chart: false, p: [{ k: 'k', n: 'Gấp mấy lần TB20', d: 2, min: 1, max: 10, step: 0.1 }, { k: 'up', n: 'Giá tăng tối thiểu (%)', d: 2, min: 0, max: 7, step: 0.5 }],
    buy_t: 'GTGD ≥ 2 lần trung bình 20 phiên và giá tăng ≥ 2%', sell_t: 'Không có (chọn cách bán)', src: 'Quy ước ATL',
    calc: function (D, P) { var c = D.c, g = c.map(function (x, i) { return x * D.v[i]; }), a = ta.sma(g, 20); return { buy: mk(c.length, function (i) { return g[i] >= P.k * a[i - 1] && (c[i] / c[i - 1] - 1) * 100 >= P.up; }), sell: null, plots: [] }; } });
  def({ id: 'dgr', name: 'ĐỊNH GIÁ RẺ: dưới Giá bất tử + Vùng mua', grp: 'ATL', chart: false, need: 'fa', p: [],
    buy_t: 'Giá đóng cửa thấp hơn Giá bất tử VÀ thấp hơn Vùng mua (giá hợp lý trừ 20%) của mô hình định giá 3 kịch bản, theo báo cáo quý đã công bố tại ngày đó', sell_t: 'Sau khi giá đã về tới giá hợp lý, bán khi đóng cửa dưới MA50', src: 'Quy ước ATL; mô hình định giá ở tab Hồ sơ mã',
    calc: function (D, P) { var n = D.c.length, b = new Uint8Array(n), fa = D.fa; if (!fa) return { buy: b, sell: null, plots: [] };
      var m50 = ta.sma(D.c, 50), hit = new Int32Array(n), last = -1;
      for (var i = 0; i < n; i++) { if (D.c[i] < fa.bt[i] && D.c[i] < fa.hl[i] * 0.8) b[i] = 1; if (D.c[i] >= fa.hl[i]) last = i; hit[i] = last; }
      return { buy: b, sell: null, sellAt: function (k, e) { return hit[k] > e && D.c[k] < m50[k]; }, plots: [] }; } });
  def({ id: 'rhq', name: 'RẺ + HIỆU QUẢ: giá rẻ, ROE cao', grp: 'ATL', chart: false, need: 'fa', p: [{ k: 'r', n: 'ROE 4 quý tối thiểu (%)', d: 10, min: 0, max: 40, step: 1 }],
    buy_t: 'Giá đóng cửa thấp hơn giá bất tử VÀ thấp hơn giá hợp lý trừ 20% (tính theo vốn chủ và ROE bình quân nhiều năm), ROE 4 quý ≥ 10%, theo báo cáo quý đã công bố tại ngày đó', sell_t: 'Sau khi giá đã về tới giá hợp lý, bán khi đóng cửa dưới MA50', src: 'Quy ước ATL',
    calc: function (D, P) { var n = D.c.length, b = new Uint8Array(n), fa = D.fa; if (!fa || !fa.b2) return { buy: b, sell: null, plots: [] };
      var m50 = ta.sma(D.c, 50), hit = new Int32Array(n), last = -1;
      for (var i = 0; i < n; i++) { if (D.c[i] < fa.b2[i] && D.c[i] < fa.h2[i] * 0.8 && fa.ro[i] >= P.r) b[i] = 1; if (D.c[i] >= fa.h2[i]) last = i; hit[i] = last; }
      return { buy: b, sell: null, sellAt: function (k, e) { return hit[k] > e && D.c[k] < m50[k]; }, plots: [] }; } });
  def({ id: 'nn', name: 'KHỐI NGOẠI mua ròng 2 phiên', grp: 'ATL', chart: false, need: 'nn', p: [{ k: 'm', n: 'Mỗi phiên ≥ (tỷ)', d: 3, min: 0, max: 500 }],
    buy_t: 'Khối ngoại mua ròng 2 phiên liên tiếp, mỗi phiên ≥ 3 tỷ', sell_t: 'Khối ngoại bán ròng 2 phiên liên tiếp', src: 'Quy ước ATL',
    calc: function (D, P) { var x = D.nn || A(D.c.length); return { buy: edge(x.map(function (v, i) { return i > 0 && v >= P.m && x[i - 1] >= P.m; })), sell: edge(x.map(function (v, i) { return i > 0 && v < 0 && x[i - 1] < 0; })), plots: [] }; } });

  def({ id: 'nnk', name: 'KHỐI NGOẠI mua ròng lũy kế N phiên', grp: 'ATL', chart: false, need: 'nn', p: [{ k: 'n', n: 'Số phiên N', d: 10, min: 3, max: 60 }, { k: 'm', n: 'Tổng mua ròng ≥ (tỷ)', d: 20, min: 1, max: 2000 }],
    buy_t: 'Tổng mua ròng của khối ngoại trong N phiên gần nhất vừa vượt ngưỡng (tỷ đồng, gồm thỏa thuận)', sell_t: 'Tổng mua ròng N phiên quay về dưới 0', src: 'Quy ước ATL. Chưa có lịch sử dài: chỉ dùng được ở Bộ lọc và Đồ thị (khoảng 620 phiên), chưa chạy được ở Backtest',
    calc: function (D, P) { var x = D.nn || A(D.c.length), n = x.length, N = Math.max(3, Math.round(P.n)), s = new Array(n), q = 0, i; for (i = 0; i < n; i++) { q += (x[i] || 0); if (i >= N) q -= (x[i - N] || 0); s[i] = i >= N - 1 ? q : null; }
      return { buy: edge(s.map(function (v) { return v != null && v >= P.m; })), sell: edge(s.map(function (v) { return v != null && v < 0; })), plots: [] }; } });
  def({ id: 'nnl', name: 'KHỐI NGOẠI mua ròng K phiên liên tiếp', grp: 'ATL', chart: false, need: 'nn', p: [{ k: 'k', n: 'Số phiên liên tiếp K', d: 5, min: 2, max: 20 }, { k: 'm', n: 'Mỗi phiên ≥ (tỷ)', d: 1, min: 0, max: 500 }],
    buy_t: 'Khối ngoại mua ròng K phiên liên tiếp, mỗi phiên từ ngưỡng tối thiểu', sell_t: 'Khối ngoại bán ròng 3 phiên liên tiếp', src: 'Quy ước ATL. Chưa có lịch sử dài: chỉ dùng được ở Bộ lọc và Đồ thị (khoảng 620 phiên), chưa chạy được ở Backtest',
    calc: function (D, P) { var x = D.nn || A(D.c.length), n = x.length, K = Math.max(2, Math.round(P.k)), b = new Array(n), r = new Array(n), up = 0, dn = 0, i; for (i = 0; i < n; i++) { var v = x[i]; up = v != null && v >= P.m && v > 0 ? up + 1 : 0; dn = v != null && v < 0 ? dn + 1 : 0; b[i] = up >= K; r[i] = dn >= 3; }
      return { buy: edge(b), sell: edge(r), plots: [] }; } });

  /* ========== CHỈ BÁO PHỔ BIẾN (vẽ được trên Đồ thị) ========== */
  def({ id: 'st', name: 'Supertrend', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'len', n: 'Chu kỳ ATR', d: 10, min: 1, max: 100 }, { k: 'f', n: 'Hệ số', d: 3, min: 0.5, max: 10, step: 0.1 }],
    buy_t: 'Supertrend đổi sang xanh (giá đóng cửa vượt dải trên)', sell_t: 'Supertrend đổi sang đỏ', src: 'Olivier Seban, mặc định TradingView 10/3',
    calc: function (D, P) { var s = ta.supertrend(D.h, D.l, D.c, P.f, P.len), n = D.c.length, cols = s.dir.map(function (d) { return d === -1 ? G : R; });
      return { buy: mk(n, function (i) { return s.dir[i] === -1 && s.dir[i - 1] === 1; }), sell: mk(n, function (i) { return s.dir[i] === 1 && s.dir[i - 1] === -1; }), plots: [['Supertrend', s.st, { color: G, width: 2, colors: cols }]] }; } });
  def({ id: 'chand', name: 'Chandelier Exit', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'n', n: 'Chandelier · số nến đỉnh/đáy', d: 22, min: 2, max: 200 }, { k: 'len', n: 'Chandelier · chu kỳ ATR', d: 22, min: 1, max: 200 }, { k: 'f', n: 'Chandelier · hệ số ATR', d: 3, min: 0.5, max: 10, step: 0.1 }],
    buy_t: 'Giá đóng cửa vượt dải dừng lỗ phía trên (Chandelier chuyển sang MUA)', sell_t: 'Giá đóng cửa thủng dải dừng lỗ phía dưới (Chandelier chuyển sang BÁN)', src: 'Chuck LeBeau; dải dừng lỗ = đỉnh N nến − hệ số × ATR (mua), đáy N nến + hệ số × ATR (bán); mặc định TradingView 22/22/3',
    calc: function (D, P) { var h = D.h, l = D.l, c = D.c, n = c.length, atr = ta.atr(h, l, c, P.len), hh = ta.highest(h, P.n), ll = ta.lowest(l, P.n), ls = A(n), ss = A(n), dir = A(n);
      for (var i = 0; i < n; i++) {
        var a = P.f * atr[i], l0 = hh[i] - a, s0 = ll[i] + a;
        if (isna(l0) || isna(s0)) { dir[i] = i > 0 && !isna(dir[i - 1]) ? dir[i - 1] : 1; continue; }
        var pl = i > 0 && !isna(ls[i - 1]) ? ls[i - 1] : l0, ps = i > 0 && !isna(ss[i - 1]) ? ss[i - 1] : s0, pc = i > 0 ? c[i - 1] : c[i];
        ls[i] = pc > pl ? Math.max(l0, pl) : l0; ss[i] = pc < ps ? Math.min(s0, ps) : s0;
        var pd = i > 0 && !isna(dir[i - 1]) ? dir[i - 1] : 1; dir[i] = c[i] > ps ? 1 : (c[i] < pl ? -1 : pd);
      }
      var line = dir.map(function (d, i) { return d === 1 ? ls[i] : ss[i]; }), cols = dir.map(function (d) { return d === 1 ? G : R; });
      return { buy: mk(n, function (i) { return dir[i] === 1 && dir[i - 1] === -1; }), sell: mk(n, function (i) { return dir[i] === -1 && dir[i - 1] === 1; }), plots: [['Chandelier', line, { color: G, width: 2, colors: cols }]] }; } });
  def({ id: 'uo', name: 'Ultimate Oscillator', grp: 'Phổ biến', chart: true, pane: 'sub', p: [{ k: 'a', n: 'Ngắn', d: 7 }, { k: 'b', n: 'Vừa', d: 14 }, { k: 'c', n: 'Dài', d: 28 }],
    buy_t: 'Phân kỳ dương với đáy đầu dưới 30, rồi UO vượt đỉnh giữa hai đáy', sell_t: 'UO vượt 70; hoặc đã lên trên 50 rồi xuống dưới 45; hoặc phân kỳ âm rồi thủng đáy giữa hai đỉnh', src: 'Larry Williams',
    calc: function (D, P) {
      var c = D.c, h = D.h, l = D.l, n = c.length, bp = A(n), tr = A(n);
      for (var i = 1; i < n; i++) { var lo = Math.min(l[i], c[i - 1]), hi = Math.max(h[i], c[i - 1]); bp[i] = c[i] - lo; tr[i] = hi - lo; }
      function av(len) { var s1 = ta.sum(bp, len), s2 = ta.sum(tr, len); return s1.map(function (x, i) { return s2[i] ? x / s2[i] : NA; }); }
      var a1 = av(P.a), a2 = av(P.b), a3 = av(P.c), uo = a1.map(function (x, i) { return 100 * (4 * x + 2 * a2[i] + a3[i]) / 7; }), yeu = U(n), tren = false;
      for (i = 0; i < n; i++) { if (uo[i] > 50) tren = true; if (tren && uo[i] < 45) { yeu[i] = 1; tren = false; } }
      return { buy: dayCao(uo, l, 30, true), sell: hoac(xUp(uo, 70), yeu, dinhThap(uo, h, 50, true)), plots: [['UO', uo, { color: B, width: 1.4 }]], hl: [30, 50, 70] }; } });
  def({ id: 'dc', name: 'Donchian Channels', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'n', n: 'Kênh mua (phiên)', d: 20 }, { k: 'x', n: 'Kênh bán (phiên)', d: 20 }],
    buy_t: 'Đóng cửa vượt đỉnh 20 phiên trước đó', sell_t: 'Đóng cửa thủng đáy 20 phiên trước đó', src: 'Richard Donchian, luật 4 tuần. Đổi kênh bán về 10 phiên là luật Turtle',
    calc: function (D, P) { var c = D.c, up = ta.highest(D.h, P.n), lo = ta.lowest(D.l, P.n), ex = ta.lowest(D.l, P.x), n = c.length, mid = up.map(function (x, i) { return (x + lo[i]) / 2; });
      return { buy: mk(n, function (i) { return c[i] > up[i - 1] && !(c[i - 1] > (i > 1 ? up[i - 2] : NA)); }), sell: mk(n, function (i) { return c[i] < ex[i - 1]; }), plots: [['Kênh trên', up, { color: B }], ['Giữa', mid, { color: GR, style: 'dashed' }], ['Kênh dưới', lo, { color: B }]] }; } });
  def({ id: 'ichi', name: 'Ichimoku', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 't', n: 'Tenkan', d: 9 }, { k: 'k', n: 'Kijun', d: 26 }, { k: 'b', n: 'Senkou B', d: 52 }],
    buy_t: 'Vừa đủ cả 3: Tenkan trên Kijun, Chikou trên giá 26 nến trước, giá trên mây', sell_t: 'Cả 3 cùng ngược lại: Tenkan dưới Kijun, Chikou dưới giá 26 nến trước, giá dưới mây', src: 'Goichi Hosoda, bộ ba điều kiện',
    calc: function (D, P) { var c = D.c, h = D.h, l = D.l, n = c.length;
      function mid(len) { var hh = ta.highest(h, len), ll = ta.lowest(l, len); return hh.map(function (x, i) { return (x + ll[i]) / 2; }); }
      var tk = mid(P.t), kj = mid(P.k), sa0 = tk.map(function (x, i) { return (x + kj[i]) / 2; }), sb0 = mid(P.b), sa = ta.shift(sa0, P.k - 1), sb = ta.shift(sb0, P.k - 1), ch = A(n);
      for (var i = 0; i + P.k - 1 < n; i++) ch[i] = c[i + P.k - 1];
      /* luật cũ (Tenkan cắt Kijun trên mây): Macromoku, MET và các lệnh mô phỏng mở trước 1/2027 vẫn dùng */
      if (P.cu) { var x = xUp(tk, kj); for (i = 0; i < n; i++) if (x[i] && !(c[i] > Math.max(sa[i], sb[i]))) x[i] = 0; return { buy: x, sell: xDn(tk, kj), plots: [], may: [sa, sb] }; }
      var q = P.k - 1, len = U(n), xuong = U(n);
      for (i = q; i < n; i++) { if (isna(sa[i]) || isna(sb[i])) continue; len[i] = tk[i] > kj[i] && c[i] > c[i - q] && c[i] > Math.max(sa[i], sb[i]) ? 1 : 0; xuong[i] = tk[i] < kj[i] && c[i] < c[i - q] && c[i] < Math.min(sa[i], sb[i]) ? 1 : 0; }
      return { buy: edge(len), sell: xuong, plots: [['Tenkan', tk, { color: '#2196f3' }], ['Kijun', kj, { color: '#b71c1c' }], ['Chikou', ch, { color: '#43a047', style: 'dotted' }], ['Senkou A', sa, { color: '#81c784' }], ['Senkou B', sb, { color: '#e57373' }]], fills: [[sa, sb, { up: 'rgba(67,160,71,.15)', down: 'rgba(244,67,54,.15)' }]] }; } });
  def({ id: 'gmma', name: 'GMMA (Guppy)', grp: 'Phổ biến', chart: true, pane: 'main', p: [],
    buy_t: 'Toàn bộ 6 EMA ngắn (3–15) vượt lên trên toàn bộ 6 EMA dài (30–60)', sell_t: 'Trung bình nhóm ngắn cắt xuống trung bình nhóm dài', src: 'Daryl Guppy',
    calc: function (D) { var c = D.c, n = c.length, S = [3, 5, 8, 10, 12, 15].map(function (k) { return ta.ema(c, k); }), L = [30, 35, 40, 45, 50, 60].map(function (k) { return ta.ema(c, k); });
      var smin = A(n), lmax = A(n), sav = A(n), lav = A(n);
      for (var i = 0; i < n; i++) { var a = S.map(function (s) { return s[i]; }), b = L.map(function (s) { return s[i]; }); if (a.concat(b).some(isna)) continue; smin[i] = Math.min.apply(null, a); lmax[i] = Math.max.apply(null, b); sav[i] = a.reduce(function (x, y) { return x + y; }) / 6; lav[i] = b.reduce(function (x, y) { return x + y; }) / 6; }
      var plots = S.map(function (s, k) { return ['EMA ngắn ' + [3, 5, 8, 10, 12, 15][k], s, { color: '#29b6f6', width: 1 }]; }).concat(L.map(function (s, k) { return ['EMA dài ' + [30, 35, 40, 45, 50, 60][k], s, { color: '#ef5350', width: 1 }]; }));
      return { buy: edge(smin.map(function (x, i) { return x > lmax[i]; })), sell: xDn(sav, lav), plots: plots }; } });
  def({ id: 'psar', name: 'Parabolic SAR', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'st', n: 'Bắt đầu', d: 0.02, step: 0.01 }, { k: 'inc', n: 'Bước tăng', d: 0.02, step: 0.01 }, { k: 'mx', n: 'Tối đa', d: 0.2, step: 0.01 }, { k: 'cf', n: 'Số chấm xác nhận', d: 1, min: 1, max: 10 }],
    buy_t: 'SAR chuyển xuống dưới giá (đủ số chấm xác nhận)', sell_t: 'SAR chuyển lên trên giá (đủ số chấm xác nhận)', src: 'J. Welles Wilder (stop and reverse); số chấm = 1 là đúng nguyên bản',
    calc: function (D, P) { var s = ta.psar(D.h, D.l, P.st, P.inc, P.mx), n = D.c.length, up = A(n), dn = A(n), run = 0, buy = U(n), sell = U(n);
      for (var i = 0; i < n; i++) { if (s.tr[i] === 1) up[i] = s.sar[i]; else if (s.tr[i] === -1) dn[i] = s.sar[i]; run = i > 0 && s.tr[i] === s.tr[i - 1] ? run + 1 : 1; if (run === P.cf && i >= P.cf) { if (s.tr[i] === 1) buy[i] = 1; else if (s.tr[i] === -1) sell[i] = 1; } }
      return { buy: buy, sell: sell, plots: [['SAR dưới', up, { color: G, style: 'dots' }], ['SAR trên', dn, { color: R, style: 'dots' }]] }; } });
  def({ id: 'atr', name: 'ATR', grp: 'Phổ biến', chart: true, pane: 'sub', p: [{ k: 'len', n: 'Chu kỳ', d: 14 }, { k: 'k', n: 'Bội số ATR (bứt phá)', d: 1, min: 0.2, max: 5, step: 0.1 }],
    buy_t: 'Giá tăng hơn 1×ATR so với phiên trước (bứt phá biến động)', sell_t: 'Giá giảm hơn 1×ATR so với phiên trước', src: 'ATR của Wilder; điểm mua theo Larry Williams (volatility breakout). Nên dùng thêm "Dừng lỗ theo ATR" ở phần bán',
    calc: function (D, P) { var c = D.c, a = ta.atr(D.h, D.l, c, P.len), n = c.length; return { buy: mk(n, function (i) { return c[i] - c[i - 1] > P.k * a[i - 1]; }), sell: mk(n, function (i) { return c[i - 1] - c[i] > P.k * a[i - 1]; }), plots: [['ATR', a, { color: '#ef5350', width: 1.4 }]] }; } });
  def({ id: 'ao', name: 'Awesome Oscillator', grp: 'Phổ biến', chart: true, pane: 'sub', p: [{ k: 'mode', n: 'Kiểu mua', d: 'Cả 3 kiểu', opt: ['Cả 3 kiểu', 'Cắt 0', 'Saucer', 'Hai đáy'] }],
    buy_t: 'Một trong 3 kiểu: AO cắt lên 0; Saucer (trên 0, 2 cột đỏ rồi 1 cột xanh); hai đáy dưới 0, đáy sau cao hơn', sell_t: 'AO cắt xuống 0', src: 'Bill Williams',
    calc: function (D, P) { var md = D.h.map(function (x, i) { return (x + D.l[i]) / 2; }), f = ta.sma(md, 5), s = ta.sma(md, 34), ao = f.map(function (x, i) { return x - s[i]; }), n = ao.length;
      var cols = ao.map(function (x, i) { return i > 0 && x >= ao[i - 1] ? '#26a69a' : '#ef5350'; });
      var sau = mk(n, function (i) { return i > 2 && ao[i] > 0 && ao[i - 1] > 0 && ao[i - 2] > 0 && ao[i - 2] < ao[i - 3] && ao[i - 1] < ao[i - 2] && ao[i] > ao[i - 1]; }), hai = U(n), Lz = null;
      for (var i = 2; i < n; i++) { if (!(ao[i] < 0)) { Lz = null; continue; } if (ao[i] > ao[i - 1] && ao[i - 1] <= ao[i - 2]) { if (Lz != null && ao[i - 1] > Lz) hai[i] = 1; Lz = ao[i - 1]; } }
      var buy = P.mode === 'Saucer' ? sau : P.mode === 'Hai đáy' ? hai : P.mode === 'Cắt 0' ? xUp(ao, 0) : hoac(xUp(ao, 0), sau, hai);
      return { buy: buy, sell: xDn(ao, 0), plots: [['AO', ao, { style: 'hist', color: '#26a69a', colors: cols }]] }; } });
  def({ id: 'chop', name: 'Choppiness Index', grp: 'Phổ biến', chart: true, pane: 'sub', p: [{ k: 'len', n: 'Chu kỳ', d: 14 }],
    buy_t: 'CHOP cắt xuống 61,8 (hết đi ngang) khi giá trên MA20', sell_t: 'CHOP cắt lên 61,8 (vào lại vùng đi ngang)', src: 'E.W. Dreiss chỉ dùng để đo đi ngang/xu hướng; điểm mua là quy ước ATL',
    calc: function (D, P) { var c = D.c, len = P.len, s = ta.sum(ta.tr(D.h, D.l, c), len), hh = ta.highest(D.h, len), ll = ta.lowest(D.l, len), ch = s.map(function (x, i) { var r = hh[i] - ll[i]; return r > 0 ? 100 * Math.log10(x / r) / Math.log10(len) : NA; }), m = ta.sma(c, 20);
      var x = xDn(ch, 61.8); for (var i = 0; i < x.length; i++) if (x[i] && !(c[i] > m[i])) x[i] = 0;
      return { buy: x, sell: xUp(ch, 61.8), plots: [['CHOP', ch, { color: '#26a69a', width: 1.4 }]], hl: [38.2, 61.8] }; } });
  def({ id: 'emax', name: 'EMA Cross', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'f', n: 'EMA nhanh', d: 9 }, { k: 's', n: 'EMA chậm', d: 26 }],
    buy_t: 'EMA nhanh cắt lên EMA chậm', sell_t: 'EMA nhanh cắt xuống EMA chậm', src: 'Mặc định EMA Cross của TradingView (9/26)',
    calc: function (D, P) { var f = ta.ema(D.c, P.f), s = ta.ema(D.c, P.s); return { buy: xUp(f, s), sell: xDn(f, s), plots: [['EMA nhanh', f, { color: '#00bcd4', width: 1.4 }], ['EMA chậm', s, { color: '#ff9800', width: 1.4 }]] }; } });
  def({ id: 'cci', name: 'CCI', grp: 'Phổ biến', chart: true, pane: 'sub', p: [{ k: 'len', n: 'Chu kỳ', d: 20 }],
    buy_t: 'CCI cắt lên +100', sell_t: 'CCI cắt xuống +100', src: 'Donald Lambert (1980)',
    calc: function (D, P) { var tp = D.c.map(function (x, i) { return (x + D.h[i] + D.l[i]) / 3; }), v = ta.cci(tp, P.len); return { buy: xUp(v, 100), sell: xDn(v, 100), plots: [['CCI', v, { color: '#7e57c2', width: 1.4 }]], hl: [-100, 0, 100] }; } });
  def({ id: 'vwap', name: 'VWAP (neo theo kỳ)', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'per', n: 'Neo theo', d: 'Tháng', opt: ['Tuần', 'Tháng', 'Quý', 'Năm'] }],
    buy_t: 'Giá đóng cửa cắt lên VWAP', sell_t: 'Giá đóng cửa cắt xuống VWAP', src: 'Quy ước phổ biến; trên nến ngày VWAP được neo từ đầu tuần/tháng/quý/năm',
    calc: function (D, P) { var c = D.c, n = c.length, w = A(n), pk = null, sv = 0, s = 0;
      for (var i = 0; i < n; i++) { var k = keyOf(D.t[i], P.per); if (k !== pk) { pk = k; sv = 0; s = 0; } var tp = (D.h[i] + D.l[i] + c[i]) / 3; s += tp * D.v[i]; sv += D.v[i]; w[i] = sv > 0 ? s / sv : tp; }
      return { buy: xUp(c, w), sell: xDn(c, w), plots: [['VWAP', w, { color: '#e91e63', width: 1.6 }]] }; } });
  def({ id: 'farrg', name: 'FA RRG (RS-Ratio / RS-Momentum)', grp: 'Phổ biến', chart: true, pane: 'sub', need: 'idx', p: [{ k: 'n', n: 'Chu kỳ RS-Ratio', d: 14 }, { k: 'm', n: 'Chu kỳ RS-Momentum', d: 14 }],
    buy_t: 'RS-Ratio cắt lên 100 khi RS-Momentum > 100 (từ Cải thiện sang Dẫn dắt)', sell_t: 'RS-Ratio cắt xuống 100 (sang Tụt hậu)', src: 'RRG của Julius de Kempenaer, công thức xấp xỉ kiểu FireAnt (so với VN-Index)',
    calc: function (D, P) { var ix = D.idx || [], rs = D.c.map(function (v, i) { return isna(ix[i]) || !ix[i] ? NA : 100 * v / ix[i]; });
      var m1 = ta.sma(rs, P.n), s1 = ta.stdev(rs, P.n), ra = rs.map(function (x, i) { return s1[i] > 0 ? 100 + (x - m1[i]) / s1[i] : NA; });
      var m2 = ta.sma(ra, P.m), s2 = ta.stdev(ra, P.m), mo = ra.map(function (x, i) { return s2[i] > 0 ? 100 + (x - m2[i]) / s2[i] : NA; });
      var x = xUp(ra, 100); for (var i = 0; i < x.length; i++) if (x[i] && !(mo[i] > 100)) x[i] = 0;
      return { buy: x, sell: xDn(ra, 100), plots: [['RS-Ratio', ra, { color: '#2962ff', width: 1.6 }], ['RS-Momentum', mo, { color: '#ff9800', width: 1.4 }]], hl: [100] }; } });
  def({ id: 'piv', name: 'Pivot Points', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'per', n: 'Kỳ', d: 'Tháng', opt: ['Tuần', 'Tháng', 'Năm'] }, { k: 'lvl', n: 'Mua khi vượt', d: 'P', opt: ['P', 'R1'] }],
    buy_t: 'Giá đóng cửa vượt lên điểm P (hoặc R1) của kỳ trước', sell_t: 'Giá đóng cửa thủng điểm P', src: 'Pivot cổ điển (floor trader)',
    calc: function (D, P) { var c = D.c, n = c.length, L = { P: A(n), R1: A(n), R2: A(n), S1: A(n), S2: A(n) }, pk = null, ph = NA, pl = NA, pc = NA, H = -Infinity, Lw = Infinity;
      for (var i = 0; i < n; i++) { var k = keyOf(D.t[i], P.per); if (k !== pk) { if (pk !== null) { ph = H; pl = Lw; pc = c[i - 1]; } pk = k; H = -Infinity; Lw = Infinity; }
        H = Math.max(H, D.h[i]); Lw = Math.min(Lw, D.l[i]);
        if (!isna(pc)) { var p = (ph + pl + pc) / 3; L.P[i] = p; L.R1[i] = 2 * p - pl; L.S1[i] = 2 * p - ph; L.R2[i] = p + (ph - pl); L.S2[i] = p - (ph - pl); } }
      var lvl = L[P.lvl] || L.P;
      return { buy: xUp(c, lvl), sell: xDn(c, L.P), plots: [['R2', L.R2, { color: R, style: 'dotted' }], ['R1', L.R1, { color: R }], ['P', L.P, { color: Y, width: 1.4 }], ['S1', L.S1, { color: G }], ['S2', L.S2, { color: G, style: 'dotted' }]] }; } });
  def({ id: 'roc', name: 'ROC', grp: 'Phổ biến', chart: true, pane: 'sub', p: [{ k: 'len', n: 'Chu kỳ', d: 9 }],
    buy_t: 'ROC cắt lên 0', sell_t: 'ROC cắt xuống 0', src: 'Quy ước phổ biến (mặc định TradingView 9)',
    calc: function (D, P) { var c = D.c, r = c.map(function (x, i) { return i >= P.len && c[i - P.len] ? 100 * (x / c[i - P.len] - 1) : NA; }); return { buy: xUp(r, 0), sell: xDn(r, 0), plots: [['ROC', r, { color: '#2196f3', width: 1.4 }]], hl: [0] }; } });
  def({ id: 'obv', name: 'OBV', grp: 'Phổ biến', chart: true, pane: 'sub', p: [{ k: 'len', n: 'Đỉnh/đáy bao nhiêu phiên', d: 20 }],
    buy_t: 'OBV vượt đỉnh 20 phiên (dòng tiền đi trước giá)', sell_t: 'OBV thủng đáy 20 phiên', src: 'Joe Granville',
    calc: function (D, P) { var c = D.c, n = c.length, o = A(n), s = 0; o[0] = 0; for (var i = 1; i < n; i++) { s += c[i] > c[i - 1] ? D.v[i] : c[i] < c[i - 1] ? -D.v[i] : 0; o[i] = s; }
      var hh = ta.highest(o, P.len), ll = ta.lowest(o, P.len);
      return { buy: mk(n, function (i) { return o[i] > hh[i - 1] && !(o[i - 1] > (i > 1 ? hh[i - 2] : NA)); }), sell: mk(n, function (i) { return o[i] < ll[i - 1] && !(o[i - 1] < (i > 1 ? ll[i - 2] : NA)); }), plots: [['OBV', o, { color: '#2196f3', width: 1.4 }], ['MA20 OBV', ta.sma(o, 20), { color: '#ff9800', width: 1 }]] }; } });
  def({ id: 'mfi', name: 'MFI', grp: 'Phổ biến', chart: true, pane: 'sub', p: [{ k: 'len', n: 'Chu kỳ', d: 14 }, { k: 'os', n: 'Quá bán', d: 20 }, { k: 'ob', n: 'Quá mua', d: 80 }],
    buy_t: 'MFI xuống dưới 20, hồi lên, lùi lại tạo đáy cao hơn (giữ trên 20 hoặc phân kỳ với giá), rồi vượt đỉnh giữa hai đáy', sell_t: 'Hình ngược lại ở vùng trên 80', src: 'Gene Quong & Avrum Soudack: phân kỳ và failure swing ở 20/80',
    calc: function (D, P) { var m = mfiOf(D, P.len); return { buy: dayCao(m, D.l, P.os, false), sell: dinhThap(m, D.h, P.ob, false), plots: [['MFI', m, { color: '#7e57c2', width: 1.4 }]], hl: [20, 50, 80] }; } });
  def({ id: 'kc', name: 'Keltner Channels', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'len', n: 'EMA', d: 20 }, { k: 'al', n: 'ATR', d: 10 }, { k: 'm', n: 'Hệ số', d: 2, step: 0.1 }],
    buy_t: 'Giá đóng cửa vượt lên kênh trên', sell_t: 'Giá đóng cửa thủng kênh dưới', src: 'Chester Keltner (phiên bản ATR của Linda Raschke, mặc định TradingView)',
    calc: function (D, P) { var c = D.c, m = ta.ema(c, P.len), a = ta.atr(D.h, D.l, c, P.al), up = m.map(function (x, i) { return x + P.m * a[i]; }), lo = m.map(function (x, i) { return x - P.m * a[i]; });
      return { buy: xUp(c, up), sell: xDn(c, lo), plots: [['Kênh trên', up, { color: '#2196f3' }], ['Giữa', m, { color: '#2196f3', style: 'dashed' }], ['Kênh dưới', lo, { color: '#2196f3' }]] }; } });
  def({ id: 'vp', name: 'Volume Profile 60 phiên (POC / vùng giá trị)', grp: 'Phổ biến', chart: true, pane: 'main', p: [{ k: 'len', n: 'Số phiên', d: 60, min: 20, max: 250 }],
    buy_t: 'Giá đóng cửa vượt lên trên vùng giá trị (VAH, 70% khối lượng) của 60 phiên', sell_t: 'Giá đóng cửa thủng POC (mức giá khớp nhiều nhất)', src: 'Market Profile (Steidlmayer); điểm mua bán là quy ước ATL. Volume Profile cố định/vùng đang xem nằm ở thanh công cụ vẽ',
    calc: function (D, P) { var c = D.c, h = D.h, l = D.l, v = D.v, n = c.length, len = P.len, NB = 24, poc = A(n), vah = A(n), val = A(n);
      for (var i = len - 1; i < n; i++) { var hi = -Infinity, lo = Infinity, j; for (j = i - len + 1; j <= i; j++) { if (h[j] > hi) hi = h[j]; if (l[j] < lo) lo = l[j]; }
        if (!(hi > lo)) continue; var bins = new Array(NB).fill(0), st = (hi - lo) / NB, tot = 0;
        for (j = i - len + 1; j <= i; j++) { var b = Math.min(NB - 1, Math.max(0, Math.floor(((h[j] + l[j] + c[j]) / 3 - lo) / st))); bins[b] += v[j]; tot += v[j]; }
        var pb = 0; for (j = 1; j < NB; j++) if (bins[j] > bins[pb]) pb = j;
        var a = pb, z = pb, acc = bins[pb]; while (acc < 0.7 * tot && (a > 0 || z < NB - 1)) { var na = a > 0 ? bins[a - 1] : -1, nz = z < NB - 1 ? bins[z + 1] : -1; if (nz >= na) { z++; acc += bins[z]; } else { a--; acc += bins[a]; } }
        poc[i] = lo + (pb + 0.5) * st; vah[i] = lo + (z + 1) * st; val[i] = lo + a * st; }
      return { buy: xUp(c, vah), sell: xDn(c, poc), plots: [['VAH', vah, { color: '#26a69a', style: 'dashed' }], ['POC', poc, { color: '#ffb300', width: 1.6 }], ['VAL', val, { color: '#ef5350', style: 'dashed' }]] }; } });

  /* ========== CẤU TRÚC: Triền Luận và sóng MACD ========== */
  def({ id: 'chan', name: 'Triền Luận: Mua 3 sát trung tâm', grp: 'ATL', chart: false,
    p: [{ k: 'ext', n: 'Mua 3: giá cách ZG tối đa (%)', d: 6, min: 1, max: 30, step: 0.5 }, { k: 'm2', n: 'Mua thêm ở điểm Mua 2', d: false }, { k: 'm1', n: 'Mua thêm ở điểm Mua 1', d: false }],
    buy_t: 'Điểm Mua 3: bút đi lên thoát khỏi trung tâm (vùng chồng lấn của ít nhất 3 bút), nhịp chỉnh đầu tiên giữ đáy trên ZG và giá đóng cửa còn cách ZG không quá 6%. Tuỳ chọn bật thêm Mua 1 (xu hướng giảm từ 2 trung tâm, bút cuối tạo đáy mới với diện tích MACD nhỏ hơn bút giảm trước) và Mua 2 (nhịp chỉnh đầu tiên sau Mua 1 giữ đáy cao hơn)',
    sell_t: 'Điểm Bán 1 (xu hướng tăng từ 2 trung tâm, đỉnh mới nhưng diện tích MACD nhỏ hơn), Bán 2, Bán 3 (hồi lên không vào lại được trung tâm), hoặc giá đóng cửa quay xuống dưới mức cắt lỗ cấu trúc (ZG với Mua 3, đáy Mua 1 với Mua 1 và Mua 2)',
    src: 'Triền Trung Thuyết Thiền (缠中说禅), 108 bài "Dạy bạn chơi chứng khoán": gộp nến bao hàm, phân hình, bút, trung tâm, phân kỳ MACD theo diện tích, ba loại điểm mua bán. Dựng ở cấp bút trên nến ngày; ngưỡng cách ZG 6% là phần ATL thêm sau kiểm định',
    calc: function (D, P) { var o = ta.chan(D, {}), n = D.c.length, buy = U(n), sell = U(n), marks = [], i;
      for (i = 0; i < n; i++) {
        var near = o.b3[i] && D.c[i] <= o.zg[i] * (1 + P.ext / 100);
        if (near || (P.m2 && o.b2[i]) || (P.m1 && o.b1[i])) buy[i] = 1;
        if (o.s1[i] || o.s2[i] || o.s3[i] || o.st[i]) sell[i] = 1;
        if (o.b1[i]) marks.push([i, 'M1', 1]); if (o.b2[i]) marks.push([i, 'M2', 1]); if (o.b3[i]) marks.push([i, near ? 'M3' : 'M3 xa', 1]);
        if (o.s1[i]) marks.push([i, 'B1', -1]); if (o.s2[i]) marks.push([i, 'B2', -1]); if (o.s3[i]) marks.push([i, 'B3', -1]); if (o.st[i]) marks.push([i, 'CẮT', -1]);
      }
      return { buy: buy, sell: sell, marks: marks, plots: [['ZG (cận trên trung tâm)', o.zg, { color: O, style: 'dashed' }], ['ZD (cận dưới trung tâm)', o.zd, { color: B, style: 'dashed' }]] }; } });
  var CHAN_SELL = 'Điểm Bán 1, Bán 2, Bán 3 của Triền Luận, hoặc giá đóng cửa thủng mức cắt lỗ cấu trúc (đáy Mua 1)';
  var CHAN_SRC = 'Triền Trung Thuyết Thiền (缠中说禅): cùng bộ máy với "Triền Luận: Mua 3 sát trung tâm". Kiểm định HOSE 2020 đến 10/2026 cho kết quả kém hơn Mua 3 sát trung tâm';
  [['chan1', 'Triền Luận: Mua 1 (phân kỳ đáy)', 'b1', 'M1', 'Điểm Mua 1: xu hướng giảm từ 2 trung tâm, bút giảm cuối tạo đáy mới dưới trung tâm nhưng diện tích histogram MACD nhỏ hơn bút giảm trước (phân kỳ); phát tín hiệu khi phân hình đáy được xác nhận'],
   ['chan2', 'Triền Luận: Mua 2 (đáy cao hơn Mua 1)', 'b2', 'M2', 'Điểm Mua 2: sau Mua 1 giá hồi lên một bút, nhịp chỉnh đầu tiên giữ đáy cao hơn đáy Mua 1; phát tín hiệu khi phân hình đáy được xác nhận']].forEach(function (z) {
    def({ id: z[0], name: z[1], grp: 'ATL', chart: false, p: [], buy_t: z[4], sell_t: CHAN_SELL, src: CHAN_SRC,
      calc: function (D) { var o = ta.chan(D, {}), n = D.c.length, sell = U(n), marks = [], i;
        for (i = 0; i < n; i++) { if (o.s1[i] || o.s2[i] || o.s3[i] || o.st[i]) sell[i] = 1;
          if (o[z[2]][i]) marks.push([i, z[3], 1]);
          if (o.s1[i]) marks.push([i, 'B1', -1]); if (o.s2[i]) marks.push([i, 'B2', -1]); if (o.s3[i]) marks.push([i, 'B3', -1]); if (o.st[i]) marks.push([i, 'CẮT', -1]); }
        return { buy: o[z[2]], sell: sell, marks: marks, plots: [['ZG (cận trên trung tâm)', o.zg, { color: O, style: 'dashed' }], ['ZD (cận dưới trung tâm)', o.zd, { color: B, style: 'dashed' }]] }; } });
  });
  def({ id: 'hw', name: 'Sóng MACD histogram', grp: 'ATL', chart: false, p: [{ k: 'f', n: 'Nhanh', d: 12, min: 2, max: 50 }, { k: 's', n: 'Chậm', d: 26, min: 5, max: 100 }, { k: 'g', n: 'Tín hiệu', d: 9, min: 2, max: 50 }],
    buy_t: 'Sóng histogram MACD dương hiện tại có diện tích vượt sóng dương liền trước (cách nhau một sóng âm): lực tăng mạnh hơn nhịp tăng trước', sell_t: 'Sóng histogram âm hiện tại có diện tích vượt sóng âm liền trước: lực giảm mạnh hơn nhịp giảm trước',
    src: 'Cách đọc lực theo diện tích histogram MACD (cùng phép đo với phân kỳ của Triền Luận, nhưng dùng khi lực mạnh lên thay vì yếu đi)',
    calc: function (D, P) { var h = ta.macd(D.c, P.f, P.s, P.g).hist, n = h.length, buy = U(n), sell = U(n), pu = 0, cu = 0, pd = 0, cd = 0;
      for (var i = 1; i < n; i++) { var x = h[i]; if (isna(x)) continue;
        if (x > 0) { if (cd > 0) { pd = cd; cd = 0; } var b0 = cu; cu += x; if (pu > 0 && cu > pu && b0 <= pu) buy[i] = 1; }
        else if (x < 0) { if (cu > 0) { pu = cu; cu = 0; } var s0 = cd; cd += -x; if (pd > 0 && cd > pd && s0 <= pd) sell[i] = 1; } }
      return { buy: buy, sell: sell, plots: [] }; } });


  /* ========== MACROMOKU (id gs) · bảng điểm tuần, tuần mới nối qua ATLTH.gsAdd(). Quy tắc: xem tài liệu nội bộ ========== */
  var GS_D0 = Date.UTC(2017, 0, 2), WK = 6048e5, GS_VER = 0, GS_C = {},
    GS_W = [297,332,338,379,401,400,410,442,478,491,519,539,541,544,529,554,577,609,621,638,647,659,663,661,666,659,650,655,671,671,665,642,627,645,672,673,655,633,618,612,596,565,542,525,494,490,504,493,480,489,487,508,540,540,522,532,471,419,406,401,379,403,418,381,382,370,361,358,348,333,346,341,326,318,328,323,346,378,389,405,428,420,431,477,499,523,532,530,544,563,550,533,484,454,391,378,405,442,430,442,419,407,387,392,405,419,435,463,481,486,502,537,575,589,629,635,631,628,628,607,612,623,633,614,604,591,610,617,621,626,636,636,633,647,625,629,625,611,600,612,613,604,606,625,627,641,622,621,598,590,580,576,569,570,575,567,560,566,574,576,585,610,630,620,576,580,553,490,497,480,501,530,552,560,573,563,567,581,592,588,590,584,592,618,661,656,701,718,702,706,692,654,612,587,578,587,587,570,574,551,569,563,560,550,531,508,481,462,470,449,432,434,415,414,419,404,377,354,346,356,338,341,354,367,381,385,397,397,396,412,429,433,432,434,437,449,470,495,507,518,530,530,520,514,494,480,458,438,421,413,412,413,439,441,435,418,416,422,418,419,420,409,400,367,350,357,352,362,365,337,307,308,290,303,299,285,260,223,196,176,168,198,214,223,230,244,264,273,289,328,375,392,422,416,407,413,441,464,462,456,444,414,411,454,489,528,555,591,624,624,607,592,569,582,627,657,673,707,736,762,772,790,775,759,766,748,736,713,690,690,695,696,696,676,665,668,670,664,679,679,711,718,731,701,672,631,607,600,581,552,513,481,475,470,428,391,412,433,463,504,518,535,566,607,639,659,675,668,672,685,712,728,739,757,781,792,763,736,681,619,560,537,527,529,530,547,543,555,565,558,554,569,576,550,538,514,496,523,570,615,629,651,642,627,573,532,533,496,466,497,501,492,505,542,541,516,504,452,373,350,364,336,323,329,353,373,364,384,411,377,358,361,340,340,390,442,491,520,584,608,583,568,598,606,613,620,635,629,647,674,704,703,714,703,674,651,640,626,614,607,618,627,583,541,554,562,557,578,577,563,546,527,501,466,440,441,411,406,343,272,231,194,203,245,273,276,287,297,273,277,312,313,334,366,392,412,427,412,438,494,563,618,622,596,549,515,487,449,440,426,379,380,361,333,324,257,255,282,314,329],
    GS_V = [428,457,467,493,505,509,518,544,570,583,602,603,584,576,556,574,585,601,616,634,647,655,666,660,669,661,651,647,661,663,653,640,639,656,681,680,667,653,643,640,638,623,603,596,574,569,575,557,529,526,521,527,539,532,530,538,533,499,505,500,476,473,471,431,416,400,381,377,373,357,356,346,330,322,324,307,289,289,261,251,256,247,242,272,276,296,305,311,327,351,347,335,303,280,241,245,258,289,308,327,321,326,340,366,388,400,409,436,466,474,491,531,580,606,651,659,674,685,697,694,700,698,687,648,622,602,603,594,591,587,582,562,558,566,545,532,523,506,494,491,497,494,509,541,570,588,584,580,557,546,536,543,536,550,579,602,615,632,655,657,641,653,669,664,646,666,634,564,553,533,554,579,588,581,576,553,545,548,557,569,595,609,620,653,695,689,738,759,753,765,753,721,691,684,663,659,653,637,618,581,587,577,581,569,570,565,551,548,555,561,555,561,543,527,543,550,533,514,506,517,495,490,485,480,470,461,462,454,445,442,441,426,418,417,403,394,401,415,419,423,429,421,409,404,395,384,367,343,325,318,318,319,342,358,371,374,391,404,411,416,419,415,403,379,340,337,339,355,361,344,319,318,298,292,275,251,216,178,140,119,109,124,144,150,176,193,199,202,200,215,248,268,301,304,310,322,348,371,386,391,384,381,387,407,435,485,520,550,594,615,610,588,567,583,617,655,673,705,732,763,780,796,789,800,803,772,751,732,705,680,682,685,691,675,655,645,636,612,611,601,626,626,639,622,587,553,533,523,510,502,478,466,459,448,420,394,393,410,439,471,480,497,518,540,580,593,597,597,608,625,650,676,703,728,767,792,786,772,743,711,680,672,660,660,661,673,676,675,677,664,646,644,632,610,579,560,531,533,541,547,539,531,521,533,527,522,536,531,519,528,513,477,457,467,469,445,449,418,375,368,382,380,390,379,382,380,378,398,424,420,425,445,454,471,497,526,554,589,621,639,634,629,650,656,682,709,728,684,667,676,710,716,720,710,700,692,705,702,712,711,718,715,672,626,597,583,568,616,643,655,677,691,677,653,643,649,614,604,533,466,417,383,370,408,444,457,464,492,484,487,493,480,492,516,519,510,500,454,463,498,566,616,619,582,527,486,465,422,407,384,341,325,297,272,254,220,208,223,238,241];
  GS_W = GS_W.map(function (x) { return x / 10; }); GS_V = GS_V.map(function (x) { return x / 10; });
  function gsAdd(L) { (L || []).forEach(function (r) { var k = Math.round((Date.parse(r[0]) - GS_D0) / WK); if (k >= GS_W.length && k <= GS_W.length + 1 && r[1] != null && r[2] != null) { if (k === GS_W.length + 1) { GS_W.push(GS_W[k - 2]); GS_V.push(GS_V[k - 2]); } GS_W[k] = +r[1]; GS_V[k] = +r[2]; GS_VER++; } }); }
  /* trạng thái theo tuần: 1 = được mua, 0 = không mua thêm, -1 = bán hết */
  function gsState(mode, hi, lo) { var key = mode + hi + '|' + lo + '|' + GS_VER; if (GS_C[key]) return GS_C[key]; var o = [], rc = 0, red = false;
    for (var j = 0; j < GS_W.length; j++) { var w = GS_W[j], v = GS_V[j], m = (w + v) / 2;
      if (mode === 'Theo ngưỡng') { o.push(m < lo ? -1 : m > hi ? 1 : 0); continue; }
      rc = w < 40 && v < 40 ? rc + 1 : 0; if (!red && rc >= 2) red = true; else if (red && w > 45 && v > 45) red = false; o.push(red ? -1 : 1); }
    return (GS_C[key] = o); }
  var GS_IN = { 'Ichimoku': 'ichi', 'GMMA': 'gmma', 'Supertrend 10/3': 'st', 'Donchian 20/10': 'dc', 'Parabolic SAR': 'psar', 'Stochastic 20-5-3': 'stoch' };
  /* điểm vào của Macromoku giữ đúng luật trước 1/2027, không đổi theo chỉ báo gốc */
  function vaoCu(id, D) { if (id === 'ichi') return BY.ichi.calc(D, { t: 9, k: 26, b: 52, cu: 1 }); if (id === 'dc') return calc('dc', D, { n: 20, x: 10 });
    if (id === 'stoch') { var k = ta.sma(ta.stoch(D.c, D.h, D.l, 20), 5); return { buy: xUp(k, 20), sell: xDn(k, 80) }; } return calc(id, D); }
  /* tham số chỉ hiện ở chế độ quản trị */
  var GS_ADM = false; try { GS_ADM = document.documentElement.classList.contains('atl-adm'); } catch (e) { }
  var GS_P = [{ k: 'vao', n: 'Điểm vào', d: 'Ichimoku', opt: Object.keys(GS_IN) }, { k: 'kieu', n: 'Công tắc', d: 'Tiêu cực thì nghỉ', opt: ['Tiêu cực thì nghỉ', 'Theo ngưỡng'] },
      { k: 'hi', n: 'Theo ngưỡng: chỉ mua khi điểm trên', d: 60, min: 0, max: 100 }, { k: 'lo', n: 'Theo ngưỡng: bán hết khi điểm dưới', d: 40, min: 0, max: 100 }, { k: 'ban', n: 'Bán thêm theo chỉ báo điểm vào', d: 'Không', opt: ['Không', 'Có'] }];
  def({ id: 'gs', name: 'MACROMOKU', grp: 'ATL', chart: false, mh: 9999, p: GS_ADM ? GS_P : [],
    buy_t: 'Nhãn MUA của Macromoku trên đồ thị', sell_t: 'Nhãn BÁN của Macromoku trên đồ thị', src: 'Chỉ báo riêng của ATL',
    calc: function (D, P) { GS_P.forEach(function (q) { if (P[q.k] == null) P[q.k] = q.d; }); var n = D.c.length, b = U(n), s = U(n), ok = U(n), g = gsState(P.kieu, +P.hi, +P.lo), id = GS_IN[P.vao] || 'ichi', r = vaoCu(id, D);
      for (var i = 0; i < n; i++) { var k = Math.floor((Date.parse(D.t[i]) - GS_D0) / WK) - 1, z = k < 0 ? 0 : k < g.length ? g[k] : k - g.length < 3 ? g[g.length - 1] : 0;
        if (z < 0) s[i] = 1; else if (z > 0) { ok[i] = 1; if (r.buy[i]) b[i] = 1; } if (P.ban === 'Có' && r.sell && r.sell[i]) s[i] = 1; }
      return { buy: b, sell: s, ok: ok, plots: [] }; } });

  /* ========== MACROMOKU EFFECTIVE TREND (id met): Macromoku HOẶC Rẻ + Hiệu quả; mua theo bên nào thì bán theo bên đó ========== */
  def({ id: 'met', name: 'MACROMOKU EFFECTIVE TREND', grp: 'ATL', chart: false, mh: 9999, need: 'fa', p: [],
    buy_t: 'Macromoku báo MUA hoặc Rẻ + Hiệu quả báo MUA (một trong hai là đủ); không mua khi Macromoku báo Đứng ngoài', sell_t: 'Bán theo chính chỉ báo đã báo mua', src: 'Chỉ báo riêng của ATL',
    calc: function (D) { var n = D.c.length, b = U(n), g = calc('gs', D), r = calc('rhq', D), i;
      for (i = 0; i < n; i++) if (g.buy[i] || (r.buy[i] && !g.sell[i])) b[i] = 1;
      return { buy: b, sell: null, nghi: g.sell, plots: [], sellAt: function (k, e) { var j = e > 0 && b[e - 1] ? e - 1 : e; return !g.buy[j] && r.buy[j] ? !!(r.sellAt && r.sellAt(k, e)) : !!g.sell[k]; } }; } });

  /* ========== MACDRA SYSTEM (id mcd) · quy tắc: xem tài liệu nội bộ. Nhãn Dragon Code lấy sẵn ở D.pre, thiếu thì chạy đúng mã trong chi-bao.js ========== */
  var DRF = null;
  function dragonOf(D) { if (D.pre && D.pre.db) return { b: D.pre.db, s: D.pre.ds }; if (D._dr) return D._dr; var A = root.ATLCB, n = D.c.length, b = U(n), s = U(n);
    if (A) { if (!DRF) DRF = A.compile(A.presets.filter(function (q) { return q.id === 'dragon'; })[0].code);
      A.exec(DRF, { t: D.t, o: D.o, h: D.h, l: D.l, c: D.c, v: D.v, tf: D.tf || 'D', k: D.k || D.t, sym: '', x: null }, D.idx ? { c: D.idx } : null, {}).marks.forEach(function (m) { var x = m.o.text; if (x === 'MÚC' || x === 'THÊM') b[m.i] = 1; else if (x === 'SÚT') s[m.i] = 1; }); }
    return (D._dr = { b: b, s: s }); }
  def({ id: 'mcd', name: 'MACDRA SYSTEM', grp: 'ATL', chart: false, mh: 9999, need: 'fa', p: [],
    buy_t: 'Nhãn MUA của Macdra System trên đồ thị', sell_t: 'Nhãn BÁN của Macdra System trên đồ thị', src: 'Chỉ báo riêng của ATL',
    calc: function (D) { var n = D.c.length, b = U(n), k = U(n), g = calc('gs', D), r = calc('rhq', D), d = dragonOf(D), i;
      for (i = 0; i < n; i++) { if (d.b[i] && g.ok[i]) b[i] = k[i] = 1; else if (r.buy[i] && !g.sell[i]) b[i] = 1; }
      return { buy: b, sell: null, nghi: g.sell, plots: [], sellAt: function (x, e) { var j = e > 0 && b[e - 1] ? e - 1 : e; return !k[j] && r.buy[j] ? !!(r.sellAt && r.sellAt(x, e)) : !!(g.sell[x] || d.s[x]); } }; } });

  /* ========== PRICE ACTION (id pa): cấu trúc đỉnh đáy, order block, vùng thủng thành kháng cự, khoảng trống giá, quét đáy. Mọi thứ chỉ dùng số liệu đến nến i ========== */
  function paCore(D, P, LIFE) {
    var O = D.o, H = D.h, L = D.l, C = D.c, n = C.length, buy = U(n), sell = U(n), ev = [], sweep = [], boxD = [], boxS = [], fvg = [], dem = [], sup = [], tr = [], atr = 0, s = 0, sh = null, sl = null, shU = 0, slU = 0, T = 0, last = -99, touch = [], i, q;
    function add(ds, kho, z) { ds.push(z); kho.push(z); }
    for (i = 0; i < n; i++) {
      tr[i] = i ? Math.max(H[i] - L[i], Math.abs(H[i] - C[i - 1]), Math.abs(L[i] - C[i - 1])) : H[0] - L[0]; s += tr[i]; if (i >= 14) s -= tr[i - 14]; atr = s / Math.min(i + 1, 14);
      var p = i - P, a = 1, b = 1, ob, lo, hi;
      if (p >= P) { for (q = p - P; q <= i; q++) if (q !== p) { if (H[q] > H[p]) a = 0; if (L[q] < L[p]) b = 0; } if (a) { sh = { i: p, v: H[p] }; shU = 0; } if (b) { sl = { i: p, v: L[p] }; slU = 0; } }
      if (sl && L[i] < sl.v && C[i] > sl.v) { if (i - last > 5) sweep.push(i); last = i; }
      if (sh && !shU && C[i] > sh.v) { ev.push([i, 1, T === 1 ? 'BOS' : 'CHoCH']); T = 1; shU = 1; lo = sh.i; for (q = sh.i; q <= i; q++) if (L[q] <= L[lo]) lo = q;
        ob = -1; for (q = Math.min(i - 1, lo + 2); q >= Math.max(sh.i, lo - 5); q--) if (C[q] < O[q]) { ob = q; break; } if (ob >= 0) add(dem, boxD, { s: i, lo: L[ob], hi: H[ob], e: -1, t: -1 }); }
      if (sl && !slU && C[i] < sl.v) { if (T !== -1) sell[i] = 1; ev.push([i, -1, T === -1 ? 'BOS' : 'CHoCH']); T = -1; slU = 1; hi = sl.i; for (q = sl.i; q <= i; q++) if (H[q] >= H[hi]) hi = q;
        ob = -1; for (q = Math.min(i - 1, hi + 2); q >= Math.max(sl.i, hi - 5); q--) if (C[q] > O[q]) { ob = q; break; } if (ob >= 0) add(sup, boxS, { s: i, lo: L[ob], hi: H[ob], e: -1 }); }
      if (i > 1 && L[i] > H[i - 2] && L[i] - H[i - 2] > 0.25 * atr) fvg.push({ s: i, lo: H[i - 2], hi: L[i], e: -1 });
      fvg = fvg.filter(function (z) { return C[i] >= z.lo && i - z.s <= 60; });
      dem = dem.filter(function (z) { if (C[i] < z.lo * 0.97) { z.e = i; add(sup, boxS, { s: i, lo: z.lo, hi: z.hi, e: -1 }); return false; } if (i - z.s > LIFE) { z.e = i; return false; } return true; });
      sup = sup.filter(function (z) { if (C[i] > z.hi * 1.01 || i - z.s > LIFE) { z.e = i; return false; } return true; });
      /* MUA: cấu trúc tăng, giá vừa về order block lần đầu (trong 5 nến), nến xanh đóng cửa trên đỉnh nến trước. BÁN: CHoCH giảm */
      touch[i] = null; dem.forEach(function (z) { if (i > z.s && L[i] <= z.hi * 1.01 && (z.t < 0 || i - z.t <= 3)) { if (z.t < 0) z.t = i; touch[i] = z; } });
      if (T === 1 && i && C[i] > H[i - 1] && C[i] > O[i]) for (q = Math.max(0, i - 4); q <= i; q++) if (touch[q] && C[i] >= touch[q].lo) { buy[i] = 1; break; }
    }
    return { buy: buy, sell: sell, ev: ev, sweep: sweep, boxD: boxD, boxS: boxS, fvg: fvg, dem: dem, sup: sup, trend: T };
  }
  def({ id: 'pa', name: 'PRICE ACTION', grp: 'ATL', chart: false, p: [{ k: 'p', n: 'Đỉnh/đáy: số nến hai bên', d: 5, min: 2, max: 20, step: 1 }, { k: 'life', n: 'Vùng sống tối đa (nến)', d: 120, min: 20, max: 250, step: 5 }],
    buy_t: 'Cấu trúc tăng, giá về order block lần đầu rồi có nến xanh đóng cửa trên đỉnh nến trước', sell_t: 'CHoCH giảm: đóng cửa thủng đáy gần nhất', src: 'Order block, BOS, CHoCH theo Smart Money Concepts; phần còn lại do ATL đặt',
    calc: function (D, P) { var r = paCore(D, +P.p, +P.life); return { buy: r.buy, sell: r.sell, plots: [] }; } });

  var BY = {}; DEF.forEach(function (d) { BY[d.id] = d; });
  /* LUẬT CHUNG cho Backtest, Hôm nay mua gì, Bộ lọc, Hồ sơ mã, Khẩu vị, cùng luật với danh mục mô phỏng (mo_phong_cb.js). Đổi luật thì đổi ở đây.
     lq = GTGD TB20 tối thiểu (tỷ) · mh = giữ tối đa (phiên, 0 = không giới hạn) · sl = cắt lỗ % (0 = không) · rs = RS 60 phiên tối thiểu · cho = cắt lỗ xong chờ bao nhiêu phiên và giá trên MA5 mới mua lại */
  // 27/12: chạy lại để in log phép thử Macdra (pipeline/mua_pf.js)
  var LUAT0 = { lq: 10, mh: 0, sl: 8, rs: 0, cho: 0 }, LUAT = {};   // 27/12/2026: thuần tác giả + cắt lỗ 8%, mọi chỉ báo như nhau
  function luat(id) { var o = {}, k; for (k in LUAT0) o[k] = LUAT0[k]; for (k in (LUAT[id] || {})) o[k] = LUAT[id][k]; return o; }
  /* thuần tác giả: như luật chung nhưng không cắt lỗ. Dùng cho Mùa nào thức nấy (mua_pf.js) và Market Sense */
  function goc(id) { var o = luat(id); o.sl = 0; return o; }
  function params(id, over) { var d = BY[id], P = {}; if (!d) return P; d.p.forEach(function (q) { P[q.k] = over && over[q.k] != null && over[q.k] !== '' ? (typeof q.d === 'number' ? +over[q.k] : (typeof q.d === 'boolean' ? !!over[q.k] : over[q.k])) : q.d; }); return P; }
  function calc(id, D, over) { var d = BY[id]; if (!d) throw new Error('Không có chỉ báo ' + id); var r = d.calc(D, params(id, over)); r.plots = r.plots || []; r.fills = r.fills || []; r.hl = r.hl || []; return r; }
  /* chuyển ngữ cảnh chỉ báo trên đồ thị (c của chi-bao.js) sang D */
  function ctxD(c) { return { t: c.time, o: c.open, h: c.high, l: c.low, c: c.close, v: c.volume, idx: c.index ? c.index.close : null, r60: c.x && c.x.r60 ? c.x.r60 : null, rsd: c.x && c.x.rs ? c.x.rs : null, nn: c.x && c.x.nn ? c.x.nn : null, fa: c.x && c.x.fa ? c.x.fa : null, tf: c.tf, k: c.tk }; }
  /* lịch sử định giá theo quý -> theo từng nến (không nhìn trước; quý coi là công bố 1 tháng sau khi hết quý, quá 7 tháng thì hết hiệu lực). he = 0,001 khi giá tính bằng nghìn đồng */
  function faSeries(rows, t, he) {
    if (!rows || !rows.length) return null; var n = t.length, b2 = A(n), h2 = A(n), bt = A(n), hl = A(n), ro = A(n), j = -1;
    var av = rows.map(function (r) { return r[1] === 1 ? r[0] + '-05-01' : r[1] === 2 ? r[0] + '-08-01' : r[1] === 3 ? r[0] + '-11-01' : (r[0] + 1) + '-02-01'; });
    for (var i = 0; i < n; i++) { var d = t[i]; while (j + 1 < rows.length && av[j + 1] <= d) j++; if (j < 0) continue;
      if ((+d.slice(0, 4) * 12 + +d.slice(5, 7)) - (+av[j].slice(0, 4) * 12 + +av[j].slice(5, 7)) > 7) continue; var r = rows[j];
      if (r[2] > 0 && r[3] > 0) { bt[i] = r[2] * he; hl[i] = r[3] * he; } if (r[7] > 0 && r[8] > 0) { b2[i] = r[7] * he; h2[i] = r[8] * he; } if (r[9] != null) ro[i] = r[9]; }
    return { bt: bt, hl: hl, b2: b2, h2: h2, ro: ro }; }
  /* vẽ lệnh trên Đồ thị: mua ATO phiên sau tín hiệu, bán từ T+2, kèm % và trạng thái hiện tại */
  function lenh(c, id, sl0, mh) {
    var SL = c.input('Cắt lỗ (%), 0 = tắt', sl0, { min: 0, max: 50, step: 0.5 }), MH = c.input('Giữ tối đa (phiên), 0 = không giới hạn', mh || 0, { min: 0, max: 2000, step: 10 }), D = ctxD(c), n = c.n, C = c.close, i;
    if (!D.fa && id === 'rhq') throw new Error('Chỉ báo này cần dữ liệu định giá: chỉ có ở khung Ngày và Tuần của mã HOSE đã có báo cáo tài chính.');
    D.t = c.tk.map(function (t) { return typeof t === 'number' ? new Date(t * 1000).toISOString().slice(0, 10) : String(t).slice(0, 10); });
    var r = calc(id, D), st = A(n), e = -1, p = 0, cho = false, gv = function (v) { return v.toFixed(v < 100 ? 1 : 0).replace('.', ','); }, pt = function (x) { return (x >= p ? '+' : '−') + Math.abs((x / p - 1) * 100).toFixed(0) + '%'; };
    for (i = 0; i < n; i++) {
      if (e < 0) { if (r.nghi && r.nghi[i]) c.bg(i, 'rgba(229,83,75,.13)'); if (r.buy[i]) { if (i + 1 < n) { e = i + 1; p = c.open[e] > 0 ? c.open[e] : C[e]; c.mark(e, { pos: 'below', text: 'MUA ' + gv(p), box: true, bg: '#2e9e4f', fg: '#fff', dau: 1 }); } else cho = true; } continue; }
      if (i < e) continue; c.bg(i, 'rgba(46,158,79,.10)'); if (SL) st[i] = p * (1 - SL / 100); if (i < e + 2) continue;
      var cat = SL && C[i] <= p * (1 - SL / 100), ban = r.sellAt ? r.sellAt(i, e) : r.sell && r.sell[i], het = MH && i - e >= MH;
      if (cat || ban || het) { c.mark(i, { pos: 'above', text: (cat && !ban ? 'CẮT LỖ ' : ban ? 'BÁN ' : 'HẾT HẠN ') + gv(C[i]) + ' · ' + pt(C[i]), box: true, bg: cat && !ban ? '#d9822b' : '#f23645', fg: '#fff', dau: cat && !ban ? -2 : -1, kq: pt(C[i]) }); e = -1; }
    }
    if (SL) c.plot('Mức cắt lỗ', st, { color: '#d9822b', width: 2, now: true, colors: st.map(function (v, j) { return isna(v) || (j > 0 && isna(st[j - 1])) || (j < n - 1 && isna(st[j + 1])) ? 'rgba(0,0,0,0)' : '#d9822b'; }) });
    var k = n - 1, giu = e >= 0 && e <= k, nghi = !giu && r.nghi && r.nghi[k], ten = giu ? 'ĐANG GIỮ ' + (C[k] >= p ? '+' : '−') + Math.abs((C[k] / p - 1) * 100).toFixed(1).replace('.', ',') + '%' : nghi ? 'ĐỨNG NGOÀI' : cho || e > k ? 'MUA PHIÊN TỚI' : 'SẴN SÀNG MUA';
    /* bảng định giá góc trên bên phải: đúng ba điều kiện của điểm mua Rẻ + Hiệu quả tại nến cuối */
    var bang = null, F = D.fa, z = n - 1; if (F && F.h2[z] > 0 && F.b2[z] > 0) {
      var g0 = C[z], up = (F.h2[z] / g0 - 1) * 100, ro = F.ro[z], re = g0 < F.b2[z] && g0 < F.h2[z] * 0.8, tot = ro >= 10, XA = 'rgba(46,139,87,.9)', DO = 'rgba(229,83,75,.85)', XM = 'rgba(120,123,134,.75)';
      var vm = Math.min(F.b2[z], F.h2[z] * 0.8); // đúng ngưỡng giá của điều kiện "rẻ" ở trên
      bang = [['Định giá', re && tot ? ['RẺ', XA] : re ? ['Rẻ, ROE thấp', XM] : up < -20 ? ['ĐẮT', DO] : ['Chưa rẻ', XM]], ['Vùng mua', ['< ' + vm.toFixed(vm < 100 ? 1 : 0).replace('.', ','), g0 < vm ? XA : XM]], ['Upside', [(up >= 0 ? '+' : '−') + Math.abs(up).toFixed(0) + '%', up >= 25 ? XA : up < 0 ? DO : XM]], ['ROE', [isna(ro) ? '—' : ro.toFixed(1).replace('.', ',') + '%', tot ? XA : XM]]];
    }
    c.status([[ten, nghi ? 'rgba(229,83,75,.95)' : ten === 'SẴN SÀNG MUA' ? 'rgba(120,123,134,.9)' : 'rgba(46,139,87,.95)']].concat(giu && SL ? [['Cắt lỗ ' + (p * (1 - SL / 100)).toFixed(2).replace('.', ','), null]] : []), bang);
  }
  /* dấu mua bán cho RSI, Stochastic, DMI, Bollinger, cùng luật với Backtest. Chỉ báo ô phụ: hiện MỌI điểm mua và bán (không xen kẽ); trên khung giá: một mua rồi một bán. P: thông số đang đặt trên đồ thị. Trả về [[nến, 1 mua | -1 bán]] */
  function moi(a, k) { return !!(a && a[k] && !(k && a[k - 1])); }   /* phiên đầu tiên của tín hiệu, không lặp lại khi tín hiệu kéo dài nhiều phiên */
  function dau(D, id, P) { var q = params(id), o = [], g = false, k; for (k in P) q[k] = P[k]; var r = BY[id].calc(D, q);
    if (id !== 'bbr') { for (k = 0; k < D.c.length; k++) { if (moi(r.buy, k)) o.push([k, 1]); if (moi(r.sell, k)) o.push([k, -1]); } return o; }
    for (k = 0; k < D.c.length; k++) { if (!g && r.buy[k]) { o.push([k, 1]); g = true; } else if (g && r.sell[k]) { o.push([k, -1]); g = false; } } return o; }
  function veDau(c, id, P) { if (!c.input('Hiện dấu MUA/BÁN', true, { group: 'Hiển thị' })) return; var nen = id === 'bbr';
    dau(ctxD(c), id, P).forEach(function (m) { var x = m[1] > 0; c.mark(m[0], nen ? { pos: x ? 'below' : 'above', text: x ? 'MUA' : 'BÁN', box: true, bg: x ? '#2e9e4f' : '#f23645', fg: '#fff', dau: m[1] } : x ? { loc: 'bottom', kind: 'triUp', color: '#00e676', text: 'MUA', dau: 1 } : { loc: 'top', kind: 'triDown', color: '#ff5252', text: 'BÁN', dau: -1 }); }); }
  /* vẽ một chỉ báo bằng ngữ cảnh c: đọc tham số qua c.input, vẽ đường, mây, mức ngang và dấu MUA/BÁN */
  function preset(c, id) {
    var d = BY[id], over = {};
    d.p.forEach(function (q) { over[q.k] = c.input(q.n, q.d, { min: q.min, max: q.max, step: q.step, options: q.opt }); });
    var showM = c.input('Hiện dấu MUA/BÁN', true, { group: 'Hiển thị' });
    var D = ctxD(c), r = calc(id, D, over);
    r.plots.forEach(function (p) { c.plot(p[0], p[1], p[2]); });
    r.fills.forEach(function (f) { c.fill(f[0], f[1], f[2]); });
    r.hl.forEach(function (v) { c.hline(v, { color: 'rgba(150,150,150,.6)', dash: true }); });
    if (!showM) return;
    if (r.marks) { r.marks.forEach(function (m) { c.mark(m[0], m[2] > 0 ? { pos: 'below', shape: 'arrowUp', color: m[1] === 'M3 xa' ? '#7cb98a' : '#00c853', text: m[1] } : { pos: 'above', shape: 'arrowDown', color: '#ff5252', text: m[1] }); }); return; }
    var sub = d.pane === 'sub', inPos = false, e = -1, n = D.c.length;
    for (var i = 0; i < n; i++) {
      if (sub && !r.sellAt) { if (moi(r.buy, i)) c.mark(i, { loc: 'bottom', kind: 'triUp', color: '#00e676', text: 'MUA', dau: 1 }); if (moi(r.sell, i)) c.mark(i, { loc: 'top', kind: 'triDown', color: '#ff5252', text: 'BÁN', dau: -1 }); continue; }   /* ô phụ: hiện mọi điểm mua và bán */
      if (r.buy[i] && !inPos) { if (sub) c.mark(i, { loc: 'bottom', kind: 'triUp', color: '#00e676', text: 'MUA', dau: 1 }); else c.mark(i, { pos: 'below', shape: 'arrowUp', color: '#00c853', text: 'MUA', dau: 1 }); inPos = true; e = i; continue; }
      if (!inPos) continue;
      var s = r.sellAt ? r.sellAt(i, e) : (r.sell && r.sell[i]);
      if (s) { if (sub) c.mark(i, { loc: 'top', kind: 'triDown', color: '#ff5252', text: 'BÁN', dau: -1 }); else c.mark(i, { pos: 'above', shape: 'arrowDown', color: '#ff5252', text: 'BÁN', dau: -1 }); inPos = false; }
    }
  }
  /* dgr (định giá theo lợi nhuận) đã gộp vào rhq: ẩn khỏi mọi danh sách chọn, chỉ còn gọi được theo id cho pipeline */
  var api = { ta: ta, list: DEF.filter(function (d) { return d.id !== 'dgr'; }), get: function (id) { return BY[id]; }, params: params, calc: calc, ctxD: ctxD, dau: dau, veDau: veDau, preset: preset, faSeries: faSeries, lenh: lenh, paCore: paCore, vaoCu: vaoCu, luat: luat, goc: goc, keyOf: keyOf, isna: isna, gsAdd: gsAdd, gsInfo: function () { var k = GS_W.length - 1; return { w: GS_W[k], v: GS_V[k], m: (GS_W[k] + GS_V[k]) / 2, tuan: new Date(GS_D0 + k * WK).toISOString().slice(0, 10) }; }, gsNow: function () { var g = gsState('Tiêu cực thì nghỉ', 60, 40); return g[g.length - 1]; } };
  root.ATLTH = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
