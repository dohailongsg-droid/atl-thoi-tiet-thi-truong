/* Tab "Quỹ mở": đọc data/quy_mo.json (do pipeline/quy_mo.py tính sẵn) rồi vẽ. Phần nào chưa đủ dữ liệu thì không hiện, có dữ liệu thì tự hiện. */
(function () {
  'use strict';
  var SEC = document.getElementById('quy-mo'), ROOT = document.getElementById('qm-root');
  if (!SEC || !ROOT || window.atlQuyMo) return;
  var J = null, S = { view: 'main', filter: null, win: null, mode: 'nav', stock: null, detail: null, sort: 'hs' };
  var PARTS = {};

  /* ---------- tiện ích ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function h(tag, cls, kids, attrs) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (attrs) for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    add(e, kids);
    return e;
  }
  function add(e, kids) {
    if (kids == null) return e;
    (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c == null || c === false) return;
      e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return e;
  }
  function sv(tag, attrs, kids) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    add(e, kids);
    return e;
  }
  function f1(v) { return v == null ? '—' : v.toFixed(1).replace('.', ','); }
  function f2(v) { return v == null ? '—' : v.toFixed(2).replace('.', ','); }
  function n0(v) { return v == null ? '—' : Math.round(v).toLocaleString('vi-VN'); }
  function sg(v, d) { if (v == null) return '—'; var s = Math.abs(v).toFixed(d == null ? 1 : d).replace('.', ','); return (v < 0 ? '−' : v > 0 ? '+' : '') + s; }
  function lab(p) { return 'T' + (p % 100) + '/' + Math.floor(p / 100); }
  function lab2(p) { return 'T' + (p % 100); }
  function prevP(p) { return p % 100 === 1 ? p - 89 : p - 1; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pct(a, b) { return b ? a / b * 100 : 0; }
  var T = null; // J.tong
  function tv(k) { return T ? T[k] : null; }
  function isNum(v) { return typeof v === 'number' && isFinite(v); }
  function sec(title, sub, right) {
    return h('div', 'qm-sech', [h('div', null, [h('h3', 'qm-h', title), sub ? h('div', 'atl-note', sub) : null]), right || null]);
  }
  function card(cls, kids) { return h('div', 'atl-card ' + (cls || ''), kids); }
  function tierOf(q) { return q.nhom === 'Quỹ lớn' ? 'big' : q.nhom === 'Quỹ vừa' ? 'mid' : 'small'; }
  function mount(name, fn) { var d = h('div', 'qm-part'); d.setAttribute('data-p', name); PARTS[name] = { el: d, fn: fn }; redo(name); return d; }
  function redo(name) { var p = PARTS[name]; if (!p) return; p.el.textContent = ''; var x = p.fn(); p.el.hidden = !x; if (x) p.el.appendChild(x); }
  function seg(items, cur, on, aria) {
    var d = h('div', 'atl-seg', null, { role: 'group', 'aria-label': aria || '' });
    items.forEach(function (it) {
      var b = h('button', null, it.t, { type: 'button', 'aria-pressed': String(it.k === cur) });
      b.addEventListener('click', function () { on(it.k); });
      d.appendChild(b);
    });
    return d;
  }

  /* ---------- CSS ---------- */
  var css = '' +
    '#quy-mo,#ngoai-td{--qm-cp:#5B8DEF;--qm-cash:#F5A04A;--qm-oth:#7A8CAD;--qm-big:#A9C6FF;--qm-mid:#4F86F0;--qm-small:#5A6C94;--qm-top:#2fbf71;--qm-vn:#d8c35a;--qm-soft:rgba(255,255,255,.07);--qm-gray:#4A5A6E}' +
    '@media(prefers-color-scheme:light){:root:not([data-theme="dark"]) #quy-mo,:root:not([data-theme="dark"]) #ngoai-td{--qm-cp:#1F3359;--qm-cash:#E08A3C;--qm-oth:#AAB3C2;--qm-big:#1F3359;--qm-mid:#4F79C2;--qm-small:#9DB3DA;--qm-top:#1E9E5A;--qm-vn:#9a7b00;--qm-soft:rgba(0,0,0,.06);--qm-gray:#B8C1CC}}' +
    ':root[data-theme="light"] #quy-mo,:root[data-theme="light"] #ngoai-td{--qm-cp:#1F3359;--qm-cash:#E08A3C;--qm-oth:#AAB3C2;--qm-big:#1F3359;--qm-mid:#4F79C2;--qm-small:#9DB3DA;--qm-top:#1E9E5A;--qm-vn:#9a7b00;--qm-soft:rgba(0,0,0,.06);--qm-gray:#B8C1CC}' +
    '#qm-root{display:flex;flex-direction:column;gap:var(--cds-gap-lg);scroll-margin-top:calc(var(--atl-tabs-h,0px) + 8px)}' +
    '.qm-part{display:contents}.qm-part[hidden]{display:none!important}' +
    '.qm-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px}' +
    '.qm-title{font-family:var(--font-anthropic-serif);font-weight:400;font-size:var(--cds-font-size-title);margin:0}' +
    '.qm-h{margin:0;font-size:var(--cds-font-size-heading);font-weight:600}' +
    '.qm-sech{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:8px 16px}' +
    '.qm-row{display:flex;flex-wrap:wrap;gap:var(--cds-gap-md);align-items:stretch}' +
    '.qm-row>.atl-card{flex:1 1 20rem;min-width:0}.qm-row>.qm-wide{flex:2 1 30rem}' +
    '.qm-hero{flex:3 1 28rem!important;gap:12px}' +
    '.qm-hero{background:linear-gradient(135deg,#1F3A72,#14264A)!important;border-color:#2F4F90!important;color:#fff;--color-fg:#fff;--color-fg-muted:rgba(255,255,255,.72);--qm-cp:#8FB3F0;--qm-cash:#F6B26B;--qm-oth:#6F83AB;--qm-soft:rgba(255,255,255,.16)}' +
    '.qm-tile{border-top:3px solid var(--qm-cp)}' +
    '.qm-tiles{flex:2 1 18rem;min-width:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(10.5rem,1fr));gap:var(--cds-gap-md)}' +
    '.qm-big{font-size:2.6rem;line-height:1.05;font-weight:600;font-variant-numeric:tabular-nums}.qm-big small{font-size:.9rem;font-weight:400;color:var(--color-fg-muted);margin-left:6px}' +
    '.qm-nums{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 28px}' +
    '.qm-stack{display:flex;height:14px;border-radius:7px;overflow:hidden;background:var(--qm-soft)}.qm-stack i{display:block;height:100%}' +
    '.qm-tile{background:var(--color-panel);border:1px solid var(--color-border-line);border-radius:var(--cds-radius);padding:var(--cds-pad-md) var(--cds-pad-lg);display:flex;flex-direction:column;gap:2px;min-width:0}' +
    '.qm-tile .v{font-size:1.7rem;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.15}.qm-tile .v small{font-size:.95rem;font-weight:400;color:var(--color-fg-muted)}' +
    '.qm-lead{font-family:var(--font-anthropic-serif);font-size:1.2rem;line-height:1.35;margin:4px 0 8px}' +
    '.qm-notes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,21rem),1fr));gap:0 28px}' +
    '.qm-note{display:flex;gap:12px;padding:9px 0;border-top:1px solid var(--color-border-line);font-size:var(--cds-font-size-body);line-height:1.55}' +
    '.qm-note b{flex:0 0 5.2rem;font-size:11px;text-transform:uppercase;letter-spacing:.04em;color:var(--color-fg-muted);padding-top:3px;font-weight:600}' +
    '.qm-bar{display:grid;grid-template-columns:var(--c1,7.5rem) minmax(0,1fr) var(--c3,3.2rem);gap:8px;align-items:center;font-size:var(--cds-font-size-body);padding:4px 0}' +
    '.qm-bar .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qm-bar .t{height:9px;border-radius:5px;background:var(--qm-soft);overflow:hidden}.qm-bar .t i{display:block;height:100%;background:var(--qm-cp);border-radius:5px}.qm-bar .v{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}' +
    '.qm-bar .v em{font-style:normal;font-weight:400;font-size:11px;margin-left:4px}' +
    '.qm-tk{appearance:none;border:0;background:none;padding:0;font:inherit;font-weight:700;color:var(--color-fg);text-align:left}.qm-tk.on{cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px}' +
    '.qm-strip{position:relative;height:176px;margin:8px 8px 0}' +
    '.qm-strip .ax{position:absolute;left:0;right:0;top:80px;height:2px;background:var(--color-border-line)}' +
    '.qm-strip .avg{position:absolute;top:22px;height:112px;border-left:2px dashed var(--color-fg-muted)}.qm-strip .avgl{position:absolute;top:2px;transform:translateX(-50%);font-size:11px;font-weight:600;white-space:nowrap}' +
    '.qm-dot{position:absolute;padding:0;border-radius:50%;border:1.5px solid var(--color-bg);cursor:pointer;opacity:.85}.qm-dot:hover,.qm-dot:focus-visible,.qm-dot.on{opacity:1;outline:2px solid var(--qm-cash);outline-offset:1px;z-index:6!important}' +
    '.qm-dl{position:absolute;top:146px;transform:translateX(-50%);font-size:11px;font-weight:600;white-space:nowrap}' +
    '.qm-tip{position:absolute;z-index:8;pointer-events:none;transform:translate(-50%,-100%);background:var(--cds-surface-popover);border:1px solid var(--cds-border);border-radius:var(--cds-radius);box-shadow:var(--cds-shadow-popover);padding:6px 10px;font-size:12px;line-height:1.5;white-space:nowrap}' +
    '.qm-lg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:var(--color-fg-muted);margin-top:10px}.qm-lg i{display:inline-block;width:.65rem;height:.65rem;border-radius:50%;margin-right:5px;vertical-align:-1px}' +
    '.qm-cd3{display:grid;grid-template-columns:repeat(auto-fit,minmax(10rem,1fr));gap:var(--cds-gap-sm);margin:.7rem 0 .9rem}.qm-cd2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:.6rem 1.8rem}.qm-cdr{display:grid;grid-template-columns:5.2rem 1fr auto 2.8rem;gap:.6rem;align-items:center;padding:.38rem 0;border-top:1px solid var(--color-border-line);font-size:.92em}.qm-cdr .t i{display:block;height:7px;border-radius:4px}.qm-cdr b:last-child{text-align:right}' +
    '.qm-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,22rem),1fr));gap:var(--cds-gap-md)}' +
    '.qm-fc{cursor:pointer;gap:10px}.qm-fc:hover{border-color:var(--color-fg-muted)}.qm-fc:focus-visible{outline:2px solid var(--color-fg);outline-offset:2px}' +
    '.qm-fc .code{font-size:1.2rem;font-weight:700}.qm-chip{display:inline-block;font-size:11px;font-weight:600;padding:2px 9px;border-radius:999px;border:1px solid var(--color-border-line);color:var(--color-fg-muted);white-space:nowrap}' +
    '.qm-chip.bad{color:var(--color-bad);border-color:var(--color-bad)}.qm-sel{font:inherit;font-size:13px;padding:5px 8px;border-radius:var(--cds-radius);border:1px solid var(--color-border-line);background:var(--color-panel);color:var(--color-fg)}'+
    '.qm-chip.top{color:var(--qm-top);border-color:var(--qm-top)}.qm-chip.big,.qm-chip.mid{color:var(--color-fg-muted);border-color:var(--color-border-line)}' +
    '.qm-f4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;font-size:12px;color:var(--color-fg-muted)}.qm-f4 b{display:block;font-size:.98rem;color:var(--color-fg);font-variant-numeric:tabular-nums}' +
    '.qm-t10{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 16px;border-top:1px solid var(--color-border-line);padding-top:10px}' +
    '.qm-t10 .r{display:grid;grid-template-columns:var(--m,12px) 2.4rem minmax(0,1fr) 2.6rem;gap:6px;align-items:center;font-size:12px}.qm-t10.nom .r{--m:0px;grid-template-columns:2.4rem minmax(0,1fr) 2.6rem}.qm-t10.nom .mk{display:none}' +
    '.qm-t10 .r b{font-weight:700}.qm-t10 .t{height:6px;border-radius:3px;background:var(--qm-soft);overflow:hidden}.qm-t10 .t i{display:block;height:100%;background:var(--qm-gray)}.qm-t10 .p{text-align:right;font-variant-numeric:tabular-nums}' +
    '.mk{text-align:center;font-weight:700}.mk.u{color:var(--color-ok)}.mk.d{color:var(--color-bad)}.mk.n{color:var(--qm-mid)}.mk.k{color:var(--color-fg-muted)}' +
    '.qm-x svg{display:block;width:100%;height:auto;overflow:visible}.qm-x{position:relative}.qm-x text{fill:var(--color-fg-muted);font-size:11px;font-family:inherit}.qm-x svg{height:auto}' +
    '.qm-x .tipw{position:absolute;z-index:5;pointer-events:none;background:var(--cds-surface-popover);border:1px solid var(--cds-border);border-radius:var(--cds-radius);box-shadow:var(--cds-shadow-popover);padding:5px 9px;font-size:12px;line-height:1.5;white-space:nowrap;transform:translate(-50%,-110%)}' +
    '.qm-perf{display:grid;grid-template-columns:4.2rem minmax(0,1fr);gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--color-border-line);font-size:13px}' +
    '.qm-pb{display:grid;grid-template-columns:minmax(0,1fr) 3.4rem;gap:8px;align-items:center;font-size:12px;padding:2px 0}.qm-pb .tr{position:relative;height:9px;background:var(--qm-soft);border-radius:4px}.qm-pb .tr i{position:absolute;top:0;bottom:0;border-radius:3px}.qm-pb .vv{text-align:right;font-variant-numeric:tabular-nums}' +
    '.qm-tbl{width:100%;border-collapse:collapse;font-size:13px;min-width:34rem}.qm-tbl th,.qm-tbl td{padding:7px 8px;border-bottom:1px solid var(--color-border-line);text-align:right}.qm-tbl th{font-size:12px;color:var(--color-fg-muted);font-weight:600}.qm-tbl th:first-child,.qm-tbl td:first-child,.qm-tbl th:nth-child(2),.qm-tbl td:nth-child(2){text-align:left}' +
    '.qm-sw{display:flex;gap:3px;align-items:center;flex-wrap:wrap}.qm-sw i{width:15px;height:15px;border-radius:4px;display:inline-block}' +
    '.qm-gx{display:grid;grid-template-columns:3rem minmax(0,1fr) auto;gap:8px 12px;align-items:center;padding:9px 0;border-top:1px solid var(--color-border-line);font-size:14px}.qm-gx .r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.qm-heat{border-collapse:separate;border-spacing:3px;font-size:12px;width:100%;min-width:40rem}.qm-heat th{font-weight:600;color:var(--color-fg-muted);padding:3px 2px}.qm-heat td{text-align:center;padding:7px 2px;border-radius:5px;font-variant-numeric:tabular-nums}.qm-heat td.nm{text-align:left;white-space:nowrap;font-weight:600;padding:6px}' +
    '.qm-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr));gap:var(--cds-gap-md)}' +
    '.qm-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,24rem),1fr));gap:var(--cds-gap-md)}' +
    '.qm-back{appearance:none;border:0;background:none;color:var(--color-fg);font:inherit;font-weight:600;padding:0;cursor:pointer;align-self:flex-start}' +
    '.qm-up,b.qm-up{color:var(--color-ok)!important}.qm-dn,b.qm-dn{color:var(--color-bad)!important}.qm-wn{color:var(--qm-cash)}.qm-mu{color:var(--color-fg-muted)}' +
    '.qm-foot{font-size:12px;color:var(--color-fg-muted);line-height:1.5;border-top:1px solid var(--color-border-line);padding-top:14px}' +
    '@media(max-width:560px){.qm-big{font-size:2.1rem}.qm-f4{grid-template-columns:repeat(2,minmax(0,1fr))}.qm-t10{grid-template-columns:minmax(0,1fr)}.qm-gx{grid-template-columns:2.8rem minmax(0,1fr)}.qm-gx .r{grid-column:1/-1;text-align:left}.qm-note{flex-direction:column;gap:2px}.qm-note b{flex:none}}';
  var st = document.createElement('style'); st.id = 'qm-css'; st.textContent = css; document.head.appendChild(st);

  /* ---------- biểu đồ đường hai trục ---------- */
  function niceTicks(lo, hi, n) {
    var span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / n))), m = span / n / step;
    step *= m > 5 ? 10 : m > 2 ? 5 : m > 1 ? 2 : 1;
    var a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, o = [];
    for (var v = a; v <= b + step / 2; v += step) o.push(+v.toFixed(6));
    return o;
  }
  /* pts: [{x:label, v:{key:val}}]; left: [{k,color,name,fmt}], right: [{k,color,name,fmt,dash}]. Vẽ lại theo bề rộng thật. */
  function responsive(wrap, draw) {
    var w0 = 0;
    function go() { var w = Math.round(wrap.clientWidth); if (!w || Math.abs(w - w0) < 3) return; w0 = w; draw(Math.max(w, 260)); }
    if (window.ResizeObserver) new ResizeObserver(go).observe(wrap); else window.addEventListener('resize', go);
    setTimeout(go, 0);
  }
  function lineChart(pts, left, right, opt) {
    opt = opt || {};
    var H = opt.h || 240, hasR = right && right.length, m = { l: 44, r: hasR ? 50 : 12, t: 12, b: 26 };
    var wrap = h('div', 'qm-x'), svg = sv('svg', { role: 'img', 'aria-label': opt.aria || 'Biểu đồ đường' });
    var tip = h('div', 'tipw'); tip.hidden = true; wrap.appendChild(svg); wrap.appendChild(tip);
    function rng(ser) {
      var a = Infinity, b = -Infinity;
      pts.forEach(function (p) { ser.forEach(function (s) { var v = p.v[s.k]; if (isNum(v)) { a = Math.min(a, v); b = Math.max(b, v); } }); });
      if (!isFinite(a)) return null;
      var pad = (b - a) * 0.12 || 1; var t = niceTicks(a - pad, b + pad, 4);
      return { lo: t[0], hi: t[t.length - 1], t: t };
    }
    var RL = rng(left), RR = hasR ? rng(right) : null;
    if (!RL) return wrap;
    function draw(W) {
      svg.textContent = ''; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', W); svg.setAttribute('height', H); tip.hidden = true;
      var X = function (i) { return m.l + (W - m.l - m.r) * (pts.length > 1 ? i / (pts.length - 1) : 0.5); };
      var YL = function (v) { return m.t + (H - m.t - m.b) * (1 - (v - RL.lo) / (RL.hi - RL.lo)); };
      var YR = function (v) { return m.t + (H - m.t - m.b) * (1 - (v - RR.lo) / (RR.hi - RR.lo)); };
      RL.t.forEach(function (t) {
        svg.appendChild(sv('line', { x1: m.l, x2: W - m.r, y1: YL(t), y2: YL(t), stroke: 'var(--cds-chart-grid)' }));
        svg.appendChild(sv('text', { x: m.l - 6, y: YL(t) + 4, 'text-anchor': 'end' }, (opt.lfmt || n0)(t)));
      });
      if (RR) RR.t.forEach(function (t) { svg.appendChild(sv('text', { x: W - m.r + 6, y: YR(t) + 4 }, n0(t))); });
      var every = Math.max(1, Math.ceil(pts.length / Math.max(3, Math.floor((W - m.l - m.r) / 44))));
      pts.forEach(function (p, i) { if ((pts.length - 1 - i) % every === 0) svg.appendChild(sv('text', { x: X(i), y: H - 7, 'text-anchor': i === pts.length - 1 ? 'end' : 'middle' }, p.x)); });
      function line(s, Y) {
        var d = '';
        pts.forEach(function (p, i) { var v = p.v[s.k]; if (isNum(v)) d += (d && pts[i - 1] && isNum(pts[i - 1].v[s.k]) ? 'L' : 'M') + X(i).toFixed(1) + ',' + Y(v).toFixed(1); });
        svg.appendChild(sv('path', { d: d, fill: 'none', stroke: s.color, 'stroke-width': s.dash ? 2 : 2.4, 'stroke-dasharray': s.dash || null, 'stroke-linejoin': 'round' }));
        var li = pts.length - 1; while (li >= 0 && !isNum(pts[li].v[s.k])) li--;
        if (li >= 0) svg.appendChild(sv('circle', { cx: X(li), cy: Y(pts[li].v[s.k]), r: 4, fill: s.color, stroke: 'var(--color-panel)', 'stroke-width': 2 }));
      }
      if (RR) right.forEach(function (s) { line(s, YR); });
      left.forEach(function (s) { line(s, YL); });
      var vl = sv('line', { y1: m.t, y2: H - m.b, stroke: 'var(--cds-chart-axis)', visibility: 'hidden' }); svg.appendChild(vl);
      var hit = sv('rect', { x: m.l, y: m.t, width: W - m.l - m.r, height: H - m.t - m.b, fill: 'transparent' }); svg.appendChild(hit);
      function at(ev) {
        var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W;
        var i = clamp(Math.round((x - m.l) / (W - m.l - m.r) * (pts.length - 1)), 0, pts.length - 1), p = pts[i];
        vl.setAttribute('x1', X(i)); vl.setAttribute('x2', X(i)); vl.setAttribute('visibility', 'visible');
        tip.textContent = ''; tip.appendChild(h('div', 'qm-mu', p.t || p.x));
        left.concat(right || []).forEach(function (s) { if (isNum(p.v[s.k])) tip.appendChild(h('div', null, [h('span', null, '● ', { style: 'color:' + s.color }), s.name + ': ', h('b', null, (s.fmt || n0)(p.v[s.k]))])); });
        tip.hidden = false; tip.style.left = clamp(X(i), 70, W - 70) + 'px'; tip.style.top = m.t + 'px';
      }
      hit.addEventListener('mousemove', at); hit.addEventListener('click', at);
      hit.addEventListener('mouseleave', function () { tip.hidden = true; vl.setAttribute('visibility', 'hidden'); });
    }
    responsive(wrap, draw);
    return wrap;
  }
  function legend(items) {
    return h('div', 'qm-lg', items.map(function (i) { return h('span', null, [h('i', null, null, { style: 'background:' + i.c }), i.t]); }));
  }

  /* ---------- 1. đầu trang ---------- */
  function secHead() {
    var th = tv('tin_hieu');
    return h('div', 'qm-head', [
      h('div', null, [
        h('h2', 'qm-title', 'Quỹ mở đang làm gì?'),
        h('div', 'atl-note', 'Tổng hợp ' + tv('so_quy') + ' quỹ cổ phiếu, tổng NAV khoảng ' + n0(Math.round(tv('tong_nav_ty') / 100) * 100) + ' tỷ. Cập nhật ngày 12 hằng tháng.')]),
      h('div', 'qm-sech', [
        th ? h('span', 'atl-pill', 'Tín hiệu tháng: ' + String(th).toLowerCase().replace(/^./, function (c) { return c; })) : null,
        h('label', 'atl-lab', ['Kỳ dữ liệu', h('select', null, h('option', null, J.nhan_ky), { 'aria-label': 'Kỳ dữ liệu' })])])
    ]);
  }

  /* ---------- 2. tiền nằm đâu ---------- */
  function secMoney() {
    var cp = tv('pct_cp_nav'), tien = tv('pct_tien_nav'), oth = Math.max(0, 100 - cp - tien);
    var ss = tv('so_quy_so_sanh') || 0, hero = card('qm-hero', [
      h('div', 'atl-note', 'Tiền của quỹ đang nằm ở đâu (tính theo quy mô NAV)'),
      h('div', 'qm-nums', [
        h('div', 'qm-big', [f1(cp) + '%', h('small', null, 'cổ phiếu')]),
        h('div', 'qm-big', [h('span', null, f1(tien) + '%', { style: 'color:var(--qm-cash)' }), h('small', null, 'tiền mặt')])]),
      h('div', 'qm-stack', [h('i', null, null, { style: 'width:' + cp + '%;background:var(--qm-cp)' }), h('i', null, null, { style: 'width:' + oth + '%;background:var(--qm-oth)' }), h('i', null, null, { style: 'width:' + tien + '%;background:var(--qm-cash)' })]),
      h('div', 'atl-note', ['Bình quân giản đơn: ' + f1(tv('pct_cp_bq')) + '% cổ phiếu · ' + f1(tv('pct_tien_bq')) + '% tiền',
        isNum(tv('d_pct_cp_nav')) && ss >= 10 ? ' · So với ' + lab2(tv('ky_truoc')) + ': cổ phiếu ' + sg(tv('d_pct_cp_nav')) + ' điểm' : ''])]);
    var tiles = [];
    if (ss >= 5) tiles.push(tile('PM nâng / hạ cổ phiếu', h('span', 'v', [h('span', 'qm-up', String(tv('so_quy_nang_cp'))), h('span', 'qm-mu', ' / '), h('span', 'qm-dn', String(tv('so_quy_ha_cp')))]), 'trong ' + ss + ' quỹ so sánh được'));
    var lai = String(tv('so_quy_lai_12t') || '').split('/'), withHs = J.quy.filter(function (q) { return isNum(q.hs['12T']); }), pos = withHs.filter(function (q) { return q.hs['12T'] > 0; });
    if (lai.length === 2) tiles.push(tile('Quỹ có lãi 12 tháng', h('span', 'v', [lai[0], h('small', null, '/' + lai[1])]), pos.length === 1 ? 'chỉ ' + pos[0].ma_quy + ' dương' : pos.length ? pos.length + ' quỹ dương' : 'chưa quỹ nào dương'));
    if (isNum(tv('tien_mat_ty'))) tiles.push(tile('Tiền mặt của quỹ', h('span', 'v', [h('span', 'qm-wn', n0(tv('tien_mat_ty'))), h('small', null, ' tỷ')]), 'sức mua đang chờ giải ngân'));
    var cbs = Object.keys(T).filter(function (k) { return k.indexOf('cb_') === 0; }), run = cbs.filter(function (k) { return T[k] !== 'Chưa đủ dữ liệu'; }), on = cbs.filter(function (k) { return T[k] === 'CẢNH BÁO'; });
    if (run.length) tiles.push(tile('Cảnh báo', h('span', 'v', h('span', on.length ? 'qm-wn' : 'qm-mu', String(on.length))), on.length ? on.length + ' quy tắc đang bật' : run.length + '/' + cbs.length + ' quy tắc đang chạy, chưa bật'));
    return h('div', 'qm-row', [hero, tiles.length ? h('div', 'qm-tiles', tiles) : null]);
  }
  function tile(t, v, s) { return h('div', 'qm-tile', [h('div', 'atl-note', t), v, h('div', 'atl-note', s)]); }

  /* ---------- 2b. quỹ tăng/giảm tiền mặt ---------- */
  function secCash() {
    var C = J.tien_doi; if (!C || !(C.n >= 10)) return null;
    var mx = Math.max.apply(null, C.top_giam.concat(C.top_tang).map(function (x) { return Math.abs(x.d); }).concat([0.1]));
    function list(t, a, cls, col) {
      return a.length ? h('div', null, [h('b', null, t), h('div', null, a.map(function (x) {
        return h('div', 'qm-cdr', [h('b', null, x.q), h('div', 't', h('i', null, null, { style: 'width:' + Math.abs(x.d) / mx * 100 + '%;background:var(' + col + ')' })), h('span', 'qm-mu', f1(x.a) + ' → ' + f1(x.b) + '%'), h('b', cls, sg(x.d))]);
      }))]) : null;
    }
    return card('', [h('h3', 'qm-h', 'Quỹ tăng/giảm tiền mặt'), h('div', 'atl-note', lab2(C.ky) + ' so với ' + lab2(C.ky0) + ' · % tiền trên tài sản của quỹ'),
      h('div', 'qm-cd3', [tile('Quỹ giảm tiền', h('span', 'v qm-up', C.giam + '/' + C.n), 'do mua thêm hoặc bị rút vốn'),
        tile('Tài sản nhóm giảm tiền', h('span', 'v', n0(C.nav_giam) + ' tỷ'), Math.round(pct(C.nav_giam, C.nav)) + '% tổng tài sản'),
        tile('Quỹ tăng tiền', h('span', 'v qm-wn', C.tang + '/' + C.n), (C.n - C.giam - C.tang) + ' quỹ gần như giữ nguyên')]),
      h('div', 'qm-cd2', [list('Giảm tiền nhiều nhất', C.top_giam, 'qm-up', '--color-ok'), list('Tăng tiền nhiều nhất', C.top_tang, 'qm-wn', '--color-warn')])]);
  }

  /* ---------- 3. nhận xét ---------- */
  function secNotes() {
    var ss = tv('so_quy_so_sanh') || 0, cbOn = Object.keys(T).some(function (k) { return k.indexOf('cb_') === 0 && T[k] === 'CẢNH BÁO'; });
    var Q = J.quy || [], M = (J.ma || []).slice(), N = [];
    function put(lbl, txt) { if (txt) N.push([lbl, txt]); }
    if (cbOn) put('Cảnh báo', T.nhan_xet_canh_bao);
    put('Tỷ trọng', T.nhan_xet_ty_trong);
    if (ss >= 5) put('Thay đổi', T.nhan_xet_thay_doi);
    if (ss >= 1) put('PM', T.nhan_xet_pm);
    if (J.co_mua_ban) put('Mua bán', T.nhan_xet_ma);
    // đồng thuận: mã nằm trong top 10 của nhiều quỹ nhất
    var dt = M.filter(function (m) { return isNum(m.pct_quy_nam_giu) && m.pct_quy_nam_giu >= 0.5; }).sort(function (a, b) { return b.pct_quy_nam_giu - a.pct_quy_nam_giu; }).slice(0, 4);
    if (dt.length) put('Đồng thuận', dt.map(function (m) { return m.ma_cp + ' ' + Math.round(m.pct_quy_nam_giu * 100) + '%'; }).join(', ') + ' số quỹ có mã này trong top 10. ' +
      (dt.length >= 3 ? 'Ngành chung: ' + Array.from(new Set(dt.map(function (m) { return m.nganh; }))).slice(0, 2).join(', ') + '.' : ''));
    // nắm giá trị lớn nhất
    var gv = M.filter(function (m) { return isNum(m.gia_tri_nam_giu_ty); }).sort(function (a, b) { return b.gia_tri_nam_giu_ty - a.gia_tri_nam_giu_ty; }).slice(0, 3);
    if (gv.length) {
      var t = gv.map(function (m) { return m.ma_cp + ' ' + n0(m.gia_tri_nam_giu_ty) + ' tỷ (' + m.so_quy_nam_giu + ' quỹ)'; }).join(', ') + '.';
      var tap = gv.filter(function (m) { return isNum(m.pct_quy_nam_giu) && m.pct_quy_nam_giu < 0.35; })[0];
      if (tap) t += ' ' + tap.ma_cp + ' chỉ ' + tap.so_quy_nam_giu + ' quỹ nắm nhưng giá trị lớn: tập trung ở vài quỹ lớn.';
      put('Nắm nhiều nhất', t);
    }
    put('Ngành', T.nhan_xet_nganh);
    put('Hiệu suất', T.nhan_xet_hieu_suat);
    // so với VN-Index (khung dài nhất có số)
    var hv = tv('hs_vnindex') || {}, k = ['12T', '6T', '3T', '1T'].filter(function (x) { return isNum(hv[x]); })[0];
    if (k) {
      var hs = Q.map(function (q) { return q.hs && q.hs[k]; }).filter(isNum).sort(function (a, b) { return a - b; });
      if (hs.length >= 5) {
        var med = hs[Math.floor(hs.length / 2)], hon = hs.filter(function (v) { return v > hv[k]; }).length, kl = k === '1T' ? 'Tháng' : k.replace('T', ' tháng');
        put('So với VN-Index', kl + ' qua VN-Index ' + sg(hv[k]) + '%, trung vị quỹ ' + sg(med) + '%: ' + hon + '/' + hs.length + ' quỹ hơn chỉ số' + (hon / hs.length < 0.4 ? ', phần lớn quỹ thua thị trường.' : hon / hs.length <= 0.6 ? ', khoảng một nửa số quỹ thua thị trường.' : '.'));
      }
    }
    // tiền mặt: ai đang giữ sức mua
    var cash = Q.filter(function (q) { return isNum(q.nav_ty) && isNum(q.pct_tien); }).map(function (q) { return { m: q.ma_quy, t: q.nav_ty * q.pct_tien / 100, p: q.pct_tien }; }).sort(function (a, b) { return b.t - a.t; });
    if (cash.length >= 3) {
      var cao = Q.filter(function (q) { return isNum(q.pct_cp) && q.pct_cp >= 90; }).length, thap = Q.filter(function (q) { return isNum(q.pct_cp) && q.pct_cp < 60; }).length;
      put('Tiền mặt', (isNum(tv('tien_mat_ty')) ? n0(tv('tien_mat_ty')) + ' tỷ chờ giải ngân, ' : '') + 'nhiều nhất ở ' + cash.slice(0, 3).map(function (c) { return c.m + ' (' + n0(c.t) + ' tỷ)'; }).join(', ') + '. ' + cao + ' quỹ giữ ≥90% cổ phiếu, ' + thap + ' quỹ dưới 60%.');
    }
    if (!N.length) return null;
    var lead = 'Quỹ giữ ' + f1(tv('pct_cp_nav')) + '% NAV ở cổ phiếu, ' + f1(tv('pct_tien_nav')) + '% tiền' + (dt.length ? '; đồng thuận cao nhất ở ' + dt.slice(0, 3).map(function (m) { return m.ma_cp; }).join(', ') : '') + '.';
    if (ss >= 5 && isNum(tv('so_quy_nang_cp'))) lead = tv('so_quy_nang_cp') + '/' + ss + ' quỹ nâng, ' + tv('so_quy_ha_cp') + ' quỹ hạ tỷ trọng cổ phiếu; quỹ đang giữ ' + f1(tv('pct_cp_nav')) + '% NAV ở cổ phiếu.';
    var rows = N.slice(0, 8).map(function (x) { return h('div', 'qm-note', [h('b', null, x[0]), h('span', null, x[1])]); });
    return card('', [h('h3', 'qm-h', T.nhan_xet_tieu_de || ('Nhận xét ' + J.nhan_ky)), h('p', 'qm-lead', lead), h('div', 'qm-notes', rows)]);
  }


  /* ---------- 4. biểu đồ %CP vs VN-Index + ngành ---------- */
  function secChartSector() {
    var ls = (J.lich_su || []).filter(function (r) { return isNum(r.pct_cp_nav) || isNum(r.pct_cp_bq); }), kids = [];
    if (ls.length >= 3) {
      kids.push(mount('chart', function () {
        var key = S.mode === 'nav' ? 'pct_cp_nav' : 'pct_cp_bq';
        var pts = ls.map(function (r) { return { x: lab2(r.ky), t: lab(r.ky), v: { cp: r[key], vn: r.vn_index } }; });
        var hasVn = pts.some(function (p) { return isNum(p.v.vn); });
        var c = card('qm-wide', [
          h('div', 'qm-sech', [h('h3', 'qm-h', '% cổ phiếu của quỹ so với VN-Index'), seg([{ k: 'nav', t: 'Quyền số NAV' }, { k: 'bq', t: 'Bình quân' }], S.mode, function (k) { S.mode = k; redo('chart'); }, 'Cách tính')]),
          lineChart(pts, [{ k: 'cp', color: 'var(--qm-cp)', name: '% cổ phiếu', fmt: function (v) { return f1(v) + '%'; } }], hasVn ? [{ k: 'vn', color: 'var(--qm-vn)', name: 'VN-Index', dash: '5 4', fmt: n0 }] : [], { lfmt: function (v) { return Math.round(v) + '%'; }, aria: 'Đường % cổ phiếu của quỹ và VN-Index theo tháng' }),
          legend([{ c: 'var(--qm-cp)', t: '% cổ phiếu (trục trái)' }].concat(hasVn ? [{ c: 'var(--qm-vn)', t: 'VN-Index cuối tháng (trục phải)' }] : []))]);
        return c;
      }));
    }
    if ((J.nganh_hien_tai || []).length) {
      var rows = J.nganh_hien_tai.slice(0, 8), mx = Math.max.apply(null, rows.map(function (r) { return r.pct; })), hasD = rows.some(function (r) { return isNum(r.d); });
      kids.push(card('', [h('h3', 'qm-h', 'Quỹ dồn tiền vào ngành nào'), h('div', 'atl-note', '% tài sản bình quân của các quỹ'),
        h('div', null, rows.map(function (r, i) {
          return h('div', 'qm-bar', [h('span', 'n', r.nganh), h('div', 't', h('i', null, null, { style: 'width:' + r.pct / mx * 100 + '%;background:var(' + (i ? '--qm-gray' : '--qm-cp') + ')' })),
            h('span', 'v', [f1(r.pct) + '%', hasD && isNum(r.d) ? h('em', r.d >= 0 ? 'qm-up' : 'qm-dn', sg(r.d)) : null])], { style: '--c1:10.5rem' + (hasD ? ';--c3:6.4rem' : '') });
        }))]));
    }
    return kids.length ? h('div', 'qm-row', kids) : null;
  }

  /* ---------- 5. ai tấn công, ai phòng thủ ---------- */
  function secDots() {
    var Q = J.quy.filter(function (q) { return isNum(q.pct_cp) && isNum(q.nav_ty); });
    if (Q.length < 3) return null;
    var avg = tv('pct_cp_nav'), strip = h('div', 'qm-strip'), tip = h('div', 'qm-tip'); tip.hidden = true;
    strip.appendChild(h('div', 'ax'));
    var avgX = clamp((avg - 30) / 70, 0, 1);
    var al = h('div', 'avg'), all = h('div', 'avgl', f1(avg) + '% quyền số NAV'); strip.appendChild(al); strip.appendChild(all);
    var order = Q.slice().sort(function (a, b) { return b.nav_ty - a.nav_ty; });
    var dots = order.map(function (q) {
      var s = Math.round(clamp(8 + Math.sqrt(q.nav_ty) / 2.2, 9, 44)), col = q.top_hieu_suat ? 'var(--qm-top)' : 'var(--qm-' + tierOf(q) + ')';
      var b = h('button', 'qm-dot', null, { type: 'button', 'aria-label': q.ma_quy + ': cổ phiếu ' + f1(q.pct_cp) + '%, tiền ' + f1(q.pct_tien) + '%' });
      b.style.width = b.style.height = s + 'px'; b.style.background = col; b.style.zIndex = q.top_hieu_suat ? 5 : 2;
      var d = { q: q, s: s, el: b, x: clamp((q.pct_cp - 30) / 70, 0, 1) };
      function show() {
        tip.textContent = '';
        add(tip, [h('div', null, h('b', null, q.ma_quy + ' · ' + q.nhom + (q.top_hieu_suat ? ' · Top hiệu suất' : ''))), h('div', null, 'Cổ phiếu ' + f1(q.pct_cp) + '% · Tiền ' + f1(q.pct_tien) + '%'), h('div', null, 'NAV ' + n0(q.nav_ty) + ' tỷ · 12 tháng ' + (isNum(q.hs['12T']) ? sg(q.hs['12T']) + '%' : 'chưa đủ 12 tháng'))]);
        dots.forEach(function (x) { x.el.classList.toggle('on', x === d); });
        tip.hidden = false; var W = strip.clientWidth; tip.style.left = clamp(d.cx, 90, Math.max(90, W - 90)) + 'px'; tip.style.top = (d.cy - d.s / 2 - 6) + 'px';
      }
      b.addEventListener('mouseenter', show); b.addEventListener('focus', show); b.addEventListener('click', show);
      b.addEventListener('mouseleave', hide); b.addEventListener('blur', hide);
      return d;
    });
    function hide() { tip.hidden = true; dots.forEach(function (x) { x.el.classList.remove('on'); }); }
    dots.slice().reverse().forEach(function (d) { strip.appendChild(d.el); });
    var labs = [];
    function layout() {
      var W = strip.clientWidth; if (!W) return;
      al.style.left = avgX * W + 'px'; all.style.left = clamp(avgX * W, 70, W - 70) + 'px';
      var placed = [], step = 13, offs = [0]; for (var i = 1; i <= 5; i++) offs.push(-i * step, i * step);
      dots.slice().sort(function (a, b) { return a.x - b.x || b.s - a.s; }).forEach(function (d) {
        d.cx = d.x * W; var best = 0;
        for (var k = 0; k < offs.length; k++) {
          var cy = 80 + offs[k], ok = placed.every(function (p) { return Math.hypot(p.cx - d.cx, p.cy - cy) >= (p.s + d.s) / 2 * 0.78; });
          if (ok) { best = offs[k]; break; }
        }
        d.cy = 80 + best; placed.push(d);
        d.el.style.left = (d.cx - d.s / 2) + 'px'; d.el.style.top = (d.cy - d.s / 2) + 'px';
      });
      labs.forEach(function (l) { l.remove(); }); labs = [];
      var pick = {}, byX = dots.slice().sort(function (a, b) { return a.x - b.x; });
      [byX[0], byX[1], byX[byX.length - 2], byX[byX.length - 1], dots[0]].forEach(function (d) { if (d) pick[d.q.ma_quy] = d; });
      var arr = Object.keys(pick).map(function (k) { return pick[k]; }).sort(function (a, b) { return a.x - b.x; }), groups = [];
      arr.forEach(function (d) { var g = groups[groups.length - 1]; if (g && (d.cx - g.last) < Math.max(70, W * 0.1)) { g.items.push(d.q.ma_quy); g.sum += d.cx; g.last = d.cx; } else groups.push({ items: [d.q.ma_quy], sum: d.cx, last: d.cx }); });
      groups.forEach(function (g) { var l = h('div', 'qm-dl', g.items.join(' · ')); l.style.left = clamp(g.sum / g.items.length, 30, W - 30) + 'px'; strip.appendChild(l); labs.push(l); });
    }
    strip.appendChild(tip);
    if (window.ResizeObserver) new ResizeObserver(layout).observe(strip); else window.addEventListener('resize', layout);
    setTimeout(layout, 0);
    var top = Q.filter(function (q) { return q.top_hieu_suat; }), sent = '';
    if (top.length >= 3) {
      var cps = top.map(function (q) { return q.pct_cp; }), lo = Math.min.apply(null, cps), hi = Math.max.apply(null, cps), below = cps.filter(function (v) { return v < avg; }).length;
      sent = 'Top ' + top.length + ' hiệu suất 12 tháng rải từ ' + f1(lo) + '% đến ' + f1(hi) + '% cổ phiếu' + (hi - lo >= 30 ? ': chưa thấy một vùng chung' : ', khá gần nhau') + ', ' + below + '/' + top.length + ' quỹ nằm dưới mức bình quân.';
    }
    return card('', [
      h('div', 'qm-sech', [h('h3', 'qm-h', 'Ai tấn công, ai phòng thủ'), h('div', 'atl-note', 'Mỗi chấm là một quỹ, chấm càng to NAV càng lớn · rê chuột hoặc chạm vào chấm để xem chi tiết')]),
      strip,
      h('div', 'atl-note', null, { style: 'display:flex;justify-content:space-between;margin:4px 8px 0' }),
      h('div', 'qm-lg', [h('span', null, [h('i', null, null, { style: 'background:var(--qm-top)' }), 'Top 5 hiệu suất 12 tháng']), h('span', null, [h('i', null, null, { style: 'background:var(--qm-big)' }), 'Quỹ lớn']), h('span', null, [h('i', null, null, { style: 'background:var(--qm-mid)' }), 'Quỹ vừa']), h('span', null, [h('i', null, null, { style: 'background:var(--qm-small)' }), 'Quỹ nhỏ']), h('span', null, '30% cổ phiếu · phòng thủ  →  100% · tấn công')]),
      sent ? h('div', 'atl-note', sent, { style: 'color:var(--color-fg)' }) : null]);
  }

  /* ---------- 6. ba ô mã ---------- */
  function tk(ma) {
    var ok = !!(J.dai_han.khung['3T'] && J.dai_han.ma_thang[ma] && J.dai_han.ma_thang[ma].length >= 3);
    var b = h('button', 'qm-tk' + (ok ? ' on' : ''), ma, { type: 'button' });
    if (ok) b.addEventListener('click', function () { S.stock = ma; redo('stock'); var e = PARTS.stock && PARTS.stock.el.firstChild; if (e && e.scrollIntoView) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    return b;
  }
  function secThree() {
    var M = J.ma || [], kids = [];
    var byV = M.slice().sort(function (a, b) { return (b.gia_tri_nam_giu_ty || 0) - (a.gia_tri_nam_giu_ty || 0); }).slice(0, 5);
    if (byV.length) kids.push(card('', [h('h3', 'qm-h', 'Top 5 giá trị nắm giữ'), h('div', 'atl-note', 'Tỷ đồng, cộng trong top 10 của các quỹ'), h('div', null, byV.map(function (r, i) {
      return h('div', 'qm-bar', [tk(r.ma_cp), h('div', 't', h('i', null, null, { style: 'width:' + pct(r.gia_tri_nam_giu_ty, byV[0].gia_tri_nam_giu_ty) + '%;background:var(' + (i ? '--qm-gray' : '--qm-cp') + ')' })), h('span', 'v', n0(r.gia_tri_nam_giu_ty))], { style: '--c1:3rem;--c3:3.8rem' }); }))]));
    var byF = M.filter(function (r) { return isNum(r.pct_quy_nam_giu); }).sort(function (a, b) { return b.pct_quy_nam_giu - a.pct_quy_nam_giu || (b.gia_tri_nam_giu_ty || 0) - (a.gia_tri_nam_giu_ty || 0); }).slice(0, 5);
    if (byF.length) kids.push(card('', [h('h3', 'qm-h', 'Top 5 đồng thuận'), h('div', 'atl-note', 'Tỷ lệ quỹ có mã này trong top 10'), h('div', null, byF.map(function (r, i) {
      return h('div', 'qm-bar', [tk(r.ma_cp), h('div', 't', h('i', null, null, { style: 'width:' + r.pct_quy_nam_giu * 100 + '%;background:var(' + (i ? '--qm-gray' : '--qm-cp') + ')' })), h('span', 'v', Math.round(r.pct_quy_nam_giu * 100) + '%')], { style: '--c1:3rem;--c3:3rem' }); }))]));
    if (J.co_mua_ban && ((J.mua_manh || []).length || (J.ban_manh || []).length)) {
      function lst(arr, sign, cls, k1, k2) {
        return h('div', null, arr.map(function (r) { return h('div', 'qm-bar', [tk(r.ma_cp), h('span', 'qm-mu', r[k1] + ' quỹ'), h('span', 'v ' + cls, sg(sign * r[k2], 0) + ' tỷ')], { style: '--c1:3rem;--c3:5.2rem;grid-template-columns:3rem minmax(0,1fr) 5.2rem' }); }));
      }
      kids.push(card('', [h('h3', 'qm-h', 'Mua mạnh · bán mạnh'), h('div', 'atl-note', 'Theo giá trị mua hoặc bán ròng trong tháng, kể cả khi chỉ vài quỹ bán nhưng giá trị lớn'),
        (J.mua_manh || []).length ? h('div', 'atl-note qm-up', '▲ Mua mạnh') : null, (J.mua_manh || []).length ? lst(J.mua_manh, 1, 'qm-up', 'so_quy_mua', 'gia_tri_mua_ty') : null,
        (J.ban_manh || []).length ? h('div', 'atl-note qm-dn', '▼ Bán mạnh') : null, (J.ban_manh || []).length ? lst(J.ban_manh, -1, 'qm-dn', 'so_quy_ban', 'gia_tri_ban_ty') : null]));
    }
    return kids.length ? h('div', 'qm-row', kids) : null;
  }

  /* ---------- 7. từng quỹ ---------- */
  var MK = { 'Tăng': ['▲', 'u'], 'Giảm': ['▼', 'd'], 'Vào top 10': ['●', 'n'], 'Giữ': ['–', 'k'] };
  function hasMarks(q) { return (q.top10 || []).some(function (x) { return MK[x.thay_doi]; }); }
  function secFunds() {
    var Q = J.quy; if (!Q.length) return null;
    var lon = Q.filter(function (q) { return q.nhom === 'Quỹ lớn'; }), vua = Q.filter(function (q) { return q.nhom === 'Quỹ vừa'; }), top = Q.filter(function (q) { return q.top_hieu_suat; });
    var wrap = h('div', 'qm-part');
    var any = Q.some(hasMarks);
    wrap.appendChild(mount('fchips', function () {
      var cfg = J.cau_hinh || {}, items = [{ k: 'lon', t: 'Quỹ lớn ≥' + n0(cfg.nav_lon || 300) + ' tỷ · ' + lon.length }, { k: 'vua', t: 'Quỹ vừa ' + n0(cfg.nav_vua || 100) + '–' + n0(cfg.nav_lon || 300) + ' tỷ · ' + vua.length }, { k: 'top', t: 'Top ' + top.length + ' hiệu suất 12 tháng' }, { k: 'all', t: 'Tất cả · ' + Q.length }];
      var sel = h('select', 'qm-sel', [h('option', null, 'Hiệu suất 12 tháng', { value: 'hs' }), h('option', null, 'Quy mô NAV', { value: 'nav' }), h('option', null, '% cổ phiếu', { value: 'cp' })], { 'aria-label': 'Xếp theo' });
      sel.value = S.sort; sel.addEventListener('change', function () { S.sort = sel.value; redo('fcards'); });
      var d = h('div', 'qm-sech', [h('h3', 'qm-h', 'Từng quỹ'), h('div', null, [h('label', 'atl-note', 'Xếp theo ', { style: 'margin-right:6px' }), sel], { style: 'display:flex;align-items:center;gap:6px' }), (function () {
        var sgm = h('div', 'atl-seg', null, { role: 'group', 'aria-label': 'Lọc quỹ' });
        items.forEach(function (it) { var b = h('button', null, it.t, { type: 'button', 'aria-pressed': String(S.filter === it.k) }); b.addEventListener('click', function () { S.filter = S.filter === it.k ? null : it.k; redo('fchips'); redo('fcards'); }); sgm.appendChild(b); });
        return sgm; })()]);
      return d;
    }));
    if (any) wrap.appendChild(h('div', 'qm-lg', [h('span', null, [h('b', 'qm-up', '▲ '), 'tăng số cổ phiếu']), h('span', null, [h('b', 'qm-dn', '▼ '), 'giảm số cổ phiếu']), h('span', null, [h('b', null, '● ', { style: 'color:var(--qm-mid)' }), 'mới vào top 10']), h('span', null, [h('b', 'qm-mu', '– '), 'giữ nguyên']), h('span', null, 'bấm vào thẻ để xem chi tiết quỹ')]));
    else wrap.appendChild(h('div', 'qm-lg', h('span', null, 'Bấm vào thẻ để xem chi tiết quỹ')));
    wrap.appendChild(mount('fcards', function () {
      var f = S.filter, list = Q.filter(function (q) { return f === 'lon' ? q.nhom === 'Quỹ lớn' : f === 'vua' ? q.nhom === 'Quỹ vừa' : f === 'top' ? q.top_hieu_suat : f === 'all' ? true : q.hien_thi; });
      var key = { hs: function (q) { return q.hs && isNum(q.hs['12T']) ? q.hs['12T'] : -1e9; }, nav: function (q) { return q.nav_ty || 0; }, cp: function (q) { return q.pct_cp || 0; } }[S.sort] || function () { return 0; };
      list = list.slice().sort(function (a, b) { return key(b) - key(a); });
      return h('div', 'qm-cards', list.map(fundCard));
    }));
    return wrap;
  }
  function ky1() { return J.tong.ky_truoc ? lab2(J.tong.ky_truoc) : 'tháng trước'; }
  function t10grid(q, max) {
    var show = hasMarks(q), mx = Math.max.apply(null, (q.top10 || []).map(function (x) { return x.pct_gav || 0; }).concat([1])), g = h('div', 'qm-t10' + (show ? '' : ' nom'));
    (q.top10 || []).slice(0, max || 10).forEach(function (x) {
      var m = MK[x.thay_doi] || ['', 'k'];
      g.appendChild(h('div', 'r', [h('span', 'mk ' + m[1], show ? m[0] : ''), h('b', null, x.ma_cp), h('div', 't', h('i', null, null, { style: 'width:' + pct(x.pct_gav, mx) + '%' })), h('span', 'p', f1(x.pct_gav))]));
    });
    return g;
  }
  function stackBar(q) { var oth = Math.max(0, 100 - q.pct_cp - (q.pct_tien || 0)); return h('div', 'qm-stack', [h('i', null, null, { style: 'width:' + q.pct_cp + '%;background:var(--qm-cp)' }), h('i', null, null, { style: 'width:' + oth + '%;background:var(--qm-oth)' }), h('i', null, null, { style: 'width:' + (q.pct_tien || 0) + '%;background:var(--qm-cash)' })]); }
  /* hạng hiệu suất 12 tháng trong số quỹ có số liệu; chỉ gắn khi có từ 6 quỹ trở lên */
  function rankHS(q) {
    var L = J.quy.filter(function (x) { return x.hs && isNum(x.hs['12T']); });
    if (L.length < 6 || !q.hs || !isNum(q.hs['12T'])) return null;
    L.sort(function (a, b) { return b.hs['12T'] - a.hs['12T']; });
    return { r: L.indexOf(q) + 1, n: L.length };
  }
  function fundCard(q) {
    var c = h('div', 'atl-card qm-fc', null, { role: 'button', tabindex: '0', 'aria-label': 'Xem chi tiết quỹ ' + q.ma_quy });
    function open() { S.view = 'detail'; S.detail = q.ma_quy; render(); }
    c.addEventListener('click', open); c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    var tags = [h('span', 'qm-chip ' + tierOf(q), q.nhom)]; if (q.top_hieu_suat) tags.push(h('span', 'qm-chip top', 'Top hiệu suất #' + q.hang_hs_12t));
    var rk = rankHS(q); if (rk) tags.push(h('span', 'qm-chip ' + (rk.r <= 2 ? 'top' : rk.r > rk.n - 2 ? 'bad' : ''), '#' + rk.r + '/' + rk.n));
    var p12 = q.hs['12T'];
    add(c, h('div', null, [h('div', null, [h('div', 'code', q.ma_quy), h('div', 'atl-note', q.ctql)]), h('div', null, tags, { style: 'display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end;align-items:flex-start' })], { style: 'display:flex;justify-content:space-between;gap:8px' }));
    add(c, [h('div', 'qm-f4', [h('div', null, ['NAV', h('b', null, n0(q.nav_ty) + ' tỷ')]), h('div', null, ['12 tháng', h('b', p12 > 0 ? 'qm-up' : isNum(p12) ? 'qm-dn' : '', isNum(p12) ? sg(p12) + '%' : '—')]), h('div', null, ['Cổ phiếu', h('b', null, f1(q.pct_cp) + '%')]), h('div', null, ['Tiền', h('b', 'qm-wn', f1(q.pct_tien) + '%')])]),
      stackBar(q),
      isNum(q.d_pct_cp) ? h('div', 'atl-note', (q.d_pct_cp >= 0 ? 'Nâng' : 'Hạ') + ' cổ phiếu ' + f1(Math.abs(q.d_pct_cp)) + ' điểm so với ' + ky1()) : null,
      isNum(q.pct_tp) && q.pct_tp >= 1 ? h('div', 'atl-note', 'Có ' + f1(q.pct_tp) + '% trái phiếu' + ((q.top10 || []).length < 10 ? ' · báo cáo chỉ công bố ' + q.top10.length + ' mã' : '')) : ((q.top10 || []).length && q.top10.length < 10 ? h('div', 'atl-note', 'Báo cáo chỉ công bố ' + q.top10.length + ' mã') : null),
      (q.top10 || []).length ? h('div', null, [h('div', 'atl-note', 'Top 10 cổ phiếu (% NAV)', { style: 'font-weight:600;margin-bottom:6px' }), t10grid(q)]) : null]);
    return c;
  }

  /* ---------- 8. chi tiết quỹ ---------- */
  function renderDetail() {
    var q = J.quy.filter(function (x) { return x.ma_quy === S.detail; })[0]; if (!q) { S.view = 'main'; return renderMain(); }
    var back = h('button', 'qm-back', '← Quay lại Từng quỹ', { type: 'button' }); back.addEventListener('click', function () { S.view = 'main'; render(); var e = PARTS.fchips && PARTS.fchips.el; if (e && e.scrollIntoView) e.scrollIntoView({ block: 'start' }); });
    var tags = [h('span', 'qm-chip ' + tierOf(q), q.nhom)]; if (q.hang_hs_12t && J.tong.so_quy_hs12) tags.push(h('span', 'qm-chip', 'Hạng 12 tháng: ' + q.hang_hs_12t + '/' + J.tong.so_quy_hs12)); if (q.top_hieu_suat) tags.push(h('span', 'qm-chip top', 'Top hiệu suất'));
    function kv(t, v, s, cls) { return h('div', null, [h('div', 'atl-note', t), h('div', 'qm-big ' + (cls || ''), v, { style: 'font-size:1.5rem' }), s || null]); }
    var head = card('', [h('div', 'qm-sech', [h('div', null, [h('div', null, [h('h2', 'qm-title', q.ma_quy), ' ', tags[0]], { style: 'display:flex;align-items:center;gap:10px;flex-wrap:wrap' }), h('div', 'atl-note', q.ctql + ' · Báo cáo ' + J.nhan_ky), h('div', null, tags.slice(1), { style: 'display:flex;gap:6px;margin-top:6px;flex-wrap:wrap' })]),
      h('div', null, [kv('NAV', n0(q.nav_ty) + ' tỷ'), kv('Cổ phiếu', f1(q.pct_cp) + '%', isNum(q.d_pct_cp) ? h('div', 'atl-note ' + (q.d_pct_cp >= 0 ? 'qm-up' : 'qm-dn'), sg(q.d_pct_cp) + ' điểm') : null), kv('Tiền mặt', f1(q.pct_tien) + '%', null, 'qm-wn'), isNum(q.pct_tp) && q.pct_tp > 0 ? kv('Trái phiếu', f1(q.pct_tp) + '%') : null], { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(5.5rem,auto));gap:8px 28px' })])]);
    // hiệu suất
    var HS = ['1T', '3T', '6T', '12T'], vals = [], med = {};
    HS.forEach(function (k) { med[k] = J.tong['hs_trung_vi_' + k.toLowerCase()]; [q.hs[k], med[k], (J.tong.hs_vnindex || {})[k]].forEach(function (v) { if (isNum(v)) vals.push(v); }); });
    var lo = Math.min.apply(null, vals.concat([0])), hi = Math.max.apply(null, vals.concat([0])), z = (0 - lo) / ((hi - lo) || 1) * 100;
    function pbar(v, col, nm) { var p = (v - lo) / ((hi - lo) || 1) * 100; return h('div', 'qm-pb', [h('div', 'tr', h('i', null, null, { style: 'left:' + Math.min(z, p) + '%;width:' + Math.abs(p - z) + '%;background:' + col }), { title: nm }), h('span', 'vv', sg(v) + '%')]); }
    var perfRows = HS.filter(function (k) { return isNum(q.hs[k]); }).map(function (k) { var vi = (J.tong.hs_vnindex || {})[k]; return h('div', 'qm-perf', [h('b', null, k.replace('T', ' tháng')), h('div', null, [pbar(q.hs[k], 'var(--qm-cp)', q.ma_quy), isNum(med[k]) ? pbar(med[k], 'var(--qm-oth)', 'Trung vị') : null, isNum(vi) ? pbar(vi, 'var(--qm-vn)', 'VN-Index') : null])]); });
    var hasVni = HS.some(function (k) { return isNum((J.tong.hs_vnindex || {})[k]) && isNum(q.hs[k]); });
    var perf = perfRows.length ? card('', [h('h3', 'qm-h', 'Hiệu suất so với các quỹ khác'), h('div', 'atl-note', '% thay đổi NAV/đơn vị quỹ, đến cuối ' + lab(J.ky)), h('div', null, perfRows), legend([{ c: 'var(--qm-cp)', t: q.ma_quy }, { c: 'var(--qm-oth)', t: 'Trung vị các quỹ' }].concat(hasVni ? [{ c: 'var(--qm-vn)', t: 'VN-Index cùng kỳ' }] : [])), q.nhan_xet_hs ? h('div', 'qm-note', q.nhan_xet_hs, { style: 'border-top:0;padding-top:4px' }) : null]) : null;
    // lịch sử
    var ls = (q.lich_su || []).filter(function (r) { return isNum(r.pct_cp); }), hist = null;
    if (ls.length >= 3) {
      var pts = ls.map(function (r) { return { x: lab2(r.ky), t: lab(r.ky), v: { cp: r.pct_cp, tien: r.pct_tien, vn: r.vn_index } }; }), hv = pts.some(function (p) { return isNum(p.v.vn); });
      hist = card('qm-wide', [h('h3', 'qm-h', 'PM đã xoay tỷ trọng thế nào'), h('div', 'atl-note', '% cổ phiếu, % tiền' + (hv ? ' và VN-Index cuối tháng' : '')),
        lineChart(pts, [{ k: 'cp', color: 'var(--qm-cp)', name: '% cổ phiếu', fmt: function (v) { return f1(v) + '%'; } }, { k: 'tien', color: 'var(--qm-cash)', name: '% tiền', fmt: function (v) { return f1(v) + '%'; } }], hv ? [{ k: 'vn', color: 'var(--qm-vn)', name: 'VN-Index', dash: '5 4' }] : [], { lfmt: function (v) { return Math.round(v) + '%'; }, h: 230 }),
        legend([{ c: 'var(--qm-cp)', t: '% cổ phiếu' }, { c: 'var(--qm-cash)', t: '% tiền' }].concat(hv ? [{ c: 'var(--qm-vn)', t: 'VN-Index (trục phải)' }] : []))]);
    }
    // bảng top 10
    var show = hasMarks(q), tbl = h('table', 'qm-tbl', [h('thead', null, h('tr', null, [h('th', null, 'Mã'), h('th', null, 'Ngành'), h('th', null, '% NAV'), h('th', null, 'Giá trị (tỷ)'), h('th', null, 'Số cổ phiếu'), show ? h('th', null, 'So với ' + ky1()) : null])),
      h('tbody', null, (q.top10 || []).map(function (x) { var m = MK[x.thay_doi]; return h('tr', null, [h('td', null, h('b', null, x.ma_cp)), h('td', 'qm-mu', x.nganh), h('td', null, f2(x.pct_gav)), h('td', null, x.gia_tri_ty == null ? '—' : x.gia_tri_ty.toLocaleString('vi-VN', { maximumFractionDigits: 1 })), h('td', null, x.so_cp == null ? '—' : n0(x.so_cp)), show ? h('td', m ? 'mk ' + m[1] : '', m ? m[0] + ' ' + ({ 'Tăng': 'tăng', 'Giảm': 'giảm', 'Vào top 10': 'mới vào', 'Giữ': 'giữ' })[x.thay_doi] : '', { style: 'text-align:right;font-weight:600' }) : null]); }))]);
    var top10 = card('', [h('h3', 'qm-h', 'Top 10 cổ phiếu' + (show ? ' và thay đổi trong tháng' : '')), h('div', null, tbl, { style: 'overflow-x:auto' })]);
    var roi = (q.roi_top10 || []).length ? card('', [h('h3', 'qm-h', 'Rời top 10'), h('div', 'atl-note', 'Có trong top 10 tháng trước nhưng tháng này không còn: có thể đã bán hết hoặc chỉ rơi xuống dưới hạng 10.'), h('div', null, q.roi_top10.map(function (r) { return h('div', 'qm-bar', [h('b', null, r.ma_cp), h('span', 'qm-mu', f1(r.pct_gav_ky_truoc) + '% NAV'), h('span', 'v', n0(r.gia_tri_ky_truoc_ty) + ' tỷ')], { style: '--c1:3rem;grid-template-columns:3rem minmax(0,1fr) 5rem' }); }))]) : null;
    var note = q.nhan_xet ? card('', [h('h3', 'qm-h', 'Nhận xét về quỹ'), h('div', null, q.nhan_xet, { style: 'font-size:14px;line-height:1.55' })]) : null;
    var r2 = [perf, hist].filter(Boolean), r3 = [roi, note].filter(Boolean);
    return [back, head, r2.length ? h('div', 'qm-row', r2) : null, top10, r3.length ? h('div', 'qm-row', r3) : null, h('div', 'qm-foot', 'Tổng hợp từ báo cáo tháng công khai của quỹ. Thông tin tham khảo, không phải khuyến nghị đầu tư chính thức.')];
  }

  /* ---------- 9. xu hướng dài hạn ---------- */
  function secLong() {
    var D = J.dai_han, ks = ['1T', '3T', '6T', '12T'].filter(function (k) { return D.khung[k]; });
    if (!D.khung['3T']) return null;
    if (!S.win || ks.indexOf(S.win) < 0) S.win = ks[ks.length - 1];
    var wrap = h('div', 'qm-part');
    wrap.appendChild(mount('lhead', function () {
      return h('div', 'qm-sech', [h('div', null, [h('h2', 'qm-title', 'Xu hướng dài hạn', { style: 'font-size:1.4rem' }), h('div', 'atl-note', 'So sánh với 1, 3, 6 hoặc 12 tháng trước thay vì chỉ tháng liền trước.')]),
        seg(ks.map(function (k) { return { k: k, t: k }; }), S.win, function (k) { S.win = k; redo('lhead'); redo('lbody'); }, 'Khung so sánh')]);
    }));
    wrap.appendChild(mount('lbody', function () {
      var K = D.khung[S.win], N = parseInt(S.win, 10), nm = N + ' tháng', kids = [];
      function kp(t, v, d, dc, s) { return h('div', 'qm-tile', [h('div', 'atl-note', t), h('div', null, [h('span', 'v', v), d ? h('b', dc || '', ' ' + d, { style: 'margin-left:8px' }) : null], { style: 'display:flex;align-items:baseline;flex-wrap:wrap' }), h('div', 'atl-note', s)]); }
      var cpd = K.pct_cp_nav, td = K.tien_mat_ty, ha = K.so_quy_ha, ng = K.nganh_tang_manh_nhat;
      kids.push(h('div', 'qm-kpis', [
        kp('% cổ phiếu (quyền số NAV)', f1(cpd.nay) + '%', sg(cpd.d) + ' điểm', cpd.d < 0 ? 'qm-dn' : 'qm-up', 'so với ' + nm + ' trước'),
        kp('Tiền mặt của quỹ', n0(td.nay) + ' tỷ', sg(td.d, 0) + ' tỷ', 'qm-wn', td.d >= 0 ? 'tiền tăng = PM rút bớt khỏi cổ phiếu' : 'tiền giảm = PM giải ngân thêm'),
        kp('Số quỹ đã hạ cổ phiếu', ha.ha + '/' + ha.so_sanh, '', '', 'so với ' + nm + ' trước'),
        ng ? kp('Ngành tăng tỷ trọng mạnh nhất', ng.nganh, sg(ng.d) + ' điểm', ng.d >= 0 ? 'qm-up' : 'qm-dn', 'bình quân các quỹ') : null]));
      if (K.nhan_xet && K.nhan_xet.length) kids.push(card('', [h('div', null, K.nhan_xet.map(function (s) { return h('div', 'qm-note', s, { style: 'border-top:0;padding:3px 0' }); }))]));
      var mons = []; (function () { var p = K.tu_ky; for (var i = 0; i < N; i++) { p = p % 100 === 12 ? p + 89 : p + 1; mons.push(p); } })();
      function tbl(title, sub, arr, up) {
        if (!arr.length) return null;
        return card('', [h('h3', 'qm-h', title), h('div', 'atl-note', sub), h('div', null, arr.map(function (r) {
          var cnt = r.thang.split(up ? 'u' : 'd').length - 1, ch = r.chuoi_so_quy, mn = Math.min.apply(null, ch), mx = Math.max.apply(null, ch);
          var pts = ch.map(function (v, i) { return (i * 50 / Math.max(1, ch.length - 1) + 1).toFixed(1) + ',' + (18 - (v - mn) / ((mx - mn) || 1) * 16).toFixed(1); }).join(' ');
          return h('div', 'qm-gx', [tk(r.ma), h('div', 'qm-sw', r.thang.split('').map(function (c, i) { return h('i', null, null, { style: 'background:' + (c === 'u' ? 'var(--color-ok)' : c === 'd' ? 'var(--color-bad)' : 'var(--qm-soft)'), title: lab2(mons[i]) + ': ' + (c === 'u' ? 'mua ròng' : c === 'd' ? 'bán ròng' : 'không đổi') }); }).concat([h('span', 'atl-note', cnt + '/' + N + (up ? ' tháng mua' : ' tháng bán'), { style: 'margin-left:6px' })])),
            h('div', 'r', [h('b', up ? 'qm-up' : 'qm-dn', sg(r.cong_don_ty, 0) + ' tỷ'), ' · ', r.so_quy_dau + ' → ' + r.so_quy_cuoi + ' quỹ'])]);
        }))]);
      }
      var g = tbl('Được gom đều tay', 'Mua ròng cộng dồn ' + nm + ', ưu tiên mã mua ròng nhiều tháng liền', K.gom_deu || [], true), x = tbl('Bị xả đều tay', 'Bán ròng cộng dồn ' + nm + ', kể cả khi chỉ vài quỹ bán nhưng giá trị lớn', K.xa_deu || [], false);
      if (g || x) kids.push(h('div', 'qm-row', [g, x].filter(Boolean)));
      return h('div', null, kids, { style: 'display:flex;flex-direction:column;gap:var(--cds-gap-md)' });
    }));
    wrap.appendChild(mount('stock', stockBlock));
    wrap.appendChild(mount('heat', heatBlock));
    return wrap;
  }
  function stockBlock() {
    var D = J.dai_han, K = D.khung[S.win] || D.khung['3T'];
    var ma = S.stock && D.ma_thang[S.stock] ? S.stock : ((K && K.gom_deu && K.gom_deu[0] && K.gom_deu[0].ma) || (K && K.xa_deu && K.xa_deu[0] && K.xa_deu[0].ma));
    var ser = ma && D.ma_thang[ma]; if (!ser || ser.length < 3) return null;
    var lbl = ser.map(function (r) { return lab2(r.ky); });
    // số quỹ
    var a = lineChart(ser.map(function (r) { return { x: lab2(r.ky), t: lab(r.ky), v: { n: r.so_quy } }; }), [{ k: 'n', color: 'var(--qm-cp)', name: 'Số quỹ có ' + ma, fmt: function (v) { return n0(v) + ' quỹ'; } }], [], { lfmt: function (v) { return Math.round(v); }, h: 150, aria: 'Số quỹ nắm giữ ' + ma });
    // cột mua ròng
    var vs = ser.map(function (r) { return r.mua_rong_ty || 0; }), mx = Math.max.apply(null, vs.map(Math.abs).concat([1])), bwrap = h('div', 'qm-x'), b = sv('svg', { role: 'img', 'aria-label': 'Mua ròng ' + ma + ' mỗi tháng' });
    bwrap.appendChild(b);
    responsive(bwrap, function (W) {
      b.textContent = ''; b.setAttribute('viewBox', '0 0 ' + W + ' 150'); b.setAttribute('width', W); b.setAttribute('height', 150);
      var bw = (W - 54) / ser.length;
      b.appendChild(sv('line', { x1: 44, x2: W - 4, y1: 65, y2: 65, stroke: 'var(--cds-chart-axis)' }));
      b.appendChild(sv('text', { x: 38, y: 69, 'text-anchor': 'end' }, '0')); b.appendChild(sv('text', { x: 38, y: 18, 'text-anchor': 'end' }, '+' + n0(mx))); b.appendChild(sv('text', { x: 38, y: 122, 'text-anchor': 'end' }, '−' + n0(mx)));
      ser.forEach(function (r, i) {
        var v = r.mua_rong_ty, x0 = 48 + i * bw + bw * 0.15;
        if (v != null) { var hh = Math.abs(v) / mx * 52; var rc = sv('rect', { x: x0, y: v >= 0 ? 65 - hh : 65, width: bw * 0.7, height: Math.max(1, hh), rx: 3, fill: v >= 0 ? 'var(--color-ok)' : 'var(--color-bad)' }); rc.appendChild(sv('title', null, lab(r.ky) + ': ' + sg(v, 0) + ' tỷ')); b.appendChild(rc); }
        if (bw >= 22 || i % 2 === 0) b.appendChild(sv('text', { x: x0 + bw * 0.35, y: 144, 'text-anchor': 'middle' }, lbl[i]));
      });
    });
    var last = ser.slice(-6).map(function (r) { return r.mua_rong_ty; }).filter(function (v) { return v != null; }), sum = last.reduce(function (s, v) { return s + v; }, 0), up = last.filter(function (v) { return v > 0.05; }).length;
    var chips = D.ma_thang ? Object.keys(K ? ((K.gom_deu || []).concat(K.xa_deu || [])).reduce(function (o, r) { o[r.ma] = 1; return o; }, {}) : {}) : [];
    return card('', [h('div', 'qm-sech', [h('h3', 'qm-h', 'Chi tiết một mã: ' + ma + ' trong ' + ser.length + ' tháng'), h('div', 'atl-note', 'Hai biểu đồ chung trục thời gian · bấm vào mã khác ở các bảng trên để đổi')]),
      h('div', 'qm-row', [h('div', null, [h('div', null, 'Số quỹ có ' + ma + ' trong top 10', { style: 'font-size:13px;font-weight:600' }), a, h('div', null, 'Mua ròng của các quỹ mỗi tháng (tỷ đồng)', { style: 'font-size:13px;font-weight:600;margin-top:8px' }), bwrap], { style: 'flex:2 1 30rem;min-width:0' }),
        h('div', null, [h('div', 'qm-tile', [h('div', 'atl-note', last.length + ' tháng gần nhất'), h('div', 'v ' + (sum >= 0 ? 'qm-up' : 'qm-dn'), sg(sum, 0) + ' tỷ'), h('div', 'atl-note', 'mua ròng ' + up + '/' + last.length + ' tháng · ' + ser[Math.max(0, ser.length - last.length - 1)].so_quy + ' → ' + ser[ser.length - 1].so_quy + ' quỹ')]), D.ma_nhan_xet && D.ma_nhan_xet[ma] ? h('div', null, ma + ': ' + D.ma_nhan_xet[ma], { style: 'font-size:14px;line-height:1.55' }) : null], { style: 'flex:1 1 15rem;min-width:0;display:flex;flex-direction:column;gap:10px' })])]);
  }
  function heatBlock() {
    var rows = J.dai_han.nganh_thang || [], pers = []; rows.forEach(function (r) { if (pers.indexOf(r.ky) < 0) pers.push(r.ky); }); pers.sort();
    if (pers.length < 3) return null;
    var names = []; rows.forEach(function (r) { if (names.indexOf(r.nganh) < 0) names.push(r.nganh); });
    var idx = {}; rows.forEach(function (r) { idx[r.nganh + '|' + r.ky] = r.pct; }); var mx = Math.max.apply(null, rows.map(function (r) { return r.pct || 0; }).concat([1]));
    var thead = h('tr', null, [h('th', null, 'Ngành', { style: 'text-align:left' })].concat(pers.map(function (p) { return h('th', null, (p % 100) + '/' + String(Math.floor(p / 100)).slice(2)); })).concat([h('th', null, 'So ' + (pers.length - 1) + ' tháng', { style: 'text-align:right' })]));
    var body = names.map(function (n) {
      var f = idx[n + '|' + pers[0]], l = idx[n + '|' + pers[pers.length - 1]], d = isNum(f) && isNum(l) ? l - f : null;
      return h('tr', null, [h('td', 'nm', n)].concat(pers.map(function (p) { var v = idx[n + '|' + p]; return h('td', null, isNum(v) ? f1(v) : '—', { style: 'background:color-mix(in srgb,var(--qm-cp) ' + Math.round(clamp((v || 0) / mx, 0, 1) * 62 + 4) + '%,transparent)' }); })).concat([h('td', d == null ? '' : d >= 0 ? 'qm-up' : 'qm-dn', d == null ? '—' : sg(d) + ' điểm', { style: 'text-align:right;font-weight:700;background:none' })]));
    });
    return card('', [h('div', 'qm-sech', [h('h3', 'qm-h', 'Tiền quỹ xoay giữa các ngành'), h('div', 'atl-note', '% tài sản bình quân · màu càng đậm tỷ trọng càng cao')]), h('div', null, h('table', 'qm-heat', [h('thead', null, thead), h('tbody', null, body)]), { style: 'overflow-x:auto' })]);
  }

  /* ---------- ghép trang ---------- */
  function renderMain() {
    PARTS = {};
    var out = [secHead(), secMoney(), secCash(), secNotes(), secChartSector(), secDots(), secThree(), secFunds(), secLong(),
      h('div', 'qm-foot', 'Danh mục tổng hợp từ báo cáo tháng công khai của các quỹ, chỉ có top 10 cổ phiếu của mỗi quỹ. Mua bán được suy ra từ số cổ phiếu giữa hai kỳ; mã rời top 10 chưa chắc đã bán hết. Thông tin tham khảo, không phải khuyến nghị đầu tư chính thức.')];
    return out;
  }
  function render() {
    if (!J) return;
    T = J.tong; PARTS = {};
    var parts = S.view === 'detail' ? renderDetail() : renderMain();
    ROOT.textContent = '';
    add(ROOT, parts);
    if (S.view === 'detail' && ROOT.scrollIntoView) ROOT.scrollIntoView({ block: 'start' });
    if (window.atlRedraw) { /* không cần */ }
  }
  function fail(msg) { ROOT.textContent = ''; ROOT.appendChild(h('p', 'atl-note', msg)); }

  window.atlQuyMo = { render: render };
  fetch('data/quy_mo.json?v=' + Date.now(), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (j) { J = j; try { render(); } catch (e) { console.error(e); fail('Chưa dựng được tab Quỹ mở.'); } })
    .catch(function () { fail('Chưa có dữ liệu Quỹ mở.'); });
})();
