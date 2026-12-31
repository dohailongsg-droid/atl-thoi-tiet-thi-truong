/* khung-ai.js — khung Trợ lý ATL: kéo thanh tiêu đề để dời chỗ, kéo mép hoặc góc để đổi cỡ, thu gọn, nhớ trên máy.
   Ở Đồ thị, khung mở ra không che cột giá; các nút nổi dời lên cạnh hàng thẻ đồ thị để không đè lên khung chỉ báo. */
(function () {
  'use strict';
  var K = 'atl-ai-g', c, hd, G = null, W = window, R = document.documentElement;
  function $(i) { return document.getElementById(i); }
  function mob() { return W.innerWidth < 700; }
  function luu() { try { if (G) localStorage.setItem(K, JSON.stringify(G)); else localStorage.removeItem(K); } catch (e) { } }
  function doc() { try { var o = JSON.parse(localStorage.getItem(K) || 'null'); if (o && [o.l, o.t, o.w, o.h].every(function (x) { return typeof x === 'number' && isFinite(x); })) G = o; } catch (e) { } }
  function macDinh() {   /* chỗ đặt sẵn: nằm trong bảng Thông tin nếu đang mở, không thì sát bên trái cột giá */
    var w = 400, h = Math.min(600, Math.round(W.innerHeight * 0.66)), r = 16;
    if (W.atlTab === 'do-thi') {
      var tt = $('dthi-tt'), a = W.atlWsAct && W.atlWsAct(), D = document, off = 0;
      if (a && a.w) { try { D = a.w.document; tt = D.getElementById('dthi-tt'); off = a.w.frameElement.getBoundingClientRect().left; } catch (e) { D = document; } }
      var q = tt && !tt.hidden && tt.offsetWidth ? tt.getBoundingClientRect() : null;
      if (q && q.width > 240) { w = Math.max(330, Math.min(420, W.innerWidth - (q.left + off) - 12)); r = 8; }
      else { var b = D.getElementById('dthi-box'), z = b && b.offsetWidth ? b.getBoundingClientRect() : null; if (z) r = Math.max(16, W.innerWidth - (z.right + off) + 74); }
    }
    return { l: W.innerWidth - w - r, t: W.innerHeight - h - (R.classList.contains('ai-tren') ? 12 : 72), w: w, h: h };
  }
  function dat() {
    if (!c) return; var s = c.style, big = c.classList.contains('ai-bigm');
    if (mob() || big) { s.left = s.top = s.right = s.bottom = s.width = s.height = ''; return; }
    var g = Object.assign({}, G || macDinh()), thu = c.classList.contains('ai-thu'), H = thu ? hd.offsetHeight + 20 : 0;
    g.w = Math.max(320, Math.min(g.w, W.innerWidth - 16)); g.h = Math.max(300, Math.min(g.h, W.innerHeight - 16));
    g.l = Math.max(8, Math.min(g.l, W.innerWidth - g.w - 8)); g.t = Math.max(8, Math.min(g.t, W.innerHeight - (thu ? H : g.h) - 8));
    s.right = s.bottom = 'auto'; s.left = g.l + 'px'; s.top = (thu && !G ? W.innerHeight - H - (R.classList.contains('ai-tren') ? 12 : 72) : g.t) + 'px'; s.width = g.w + 'px'; s.height = thu ? 'auto' : g.h + 'px';
  }
  function hien() { var r = c.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: c.classList.contains('ai-thu') ? (G ? G.h : macDinh().h) : r.height }; }
  function keo(e, kieu) {
    if (e.button || mob() || c.classList.contains('ai-bigm')) return; e.preventDefault(); var g0 = hien(), x0 = e.clientX, y0 = e.clientY, t = e.currentTarget, di = false; try { t.setPointerCapture(e.pointerId); } catch (x) { }
    function mv(v) {
      var dx = v.clientX - x0, dy = v.clientY - y0; if (!di && Math.abs(dx) + Math.abs(dy) < 4) return; di = true; var g = Object.assign({}, g0);
      if (kieu === 'move') { g.l += dx; g.t += dy; }
      else {
        if (kieu.indexOf('e') >= 0) g.w = Math.max(320, g0.w + dx); if (kieu.indexOf('s') >= 0) g.h = Math.max(300, g0.h + dy);
        if (kieu.indexOf('w') >= 0) { g.w = Math.max(320, g0.w - dx); g.l = g0.l + g0.w - g.w; } if (kieu.indexOf('n') >= 0) { g.h = Math.max(300, g0.h - dy); g.t = g0.t + g0.h - g.h; }
      }
      G = g; dat();
    }
    function up() { t.removeEventListener('pointermove', mv); t.removeEventListener('pointerup', up); t.removeEventListener('pointercancel', up); if (di) { G = hien(); luu(); } }
    t.addEventListener('pointermove', mv); t.addEventListener('pointerup', up); t.addEventListener('pointercancel', up);
  }
  function nutNoi() {   /* ở Đồ thị trên máy tính: các nút nổi nằm cùng hàng với thẻ đồ thị */
    var b = $('ws-bar'), on = R.classList.contains('dthi-nav') && W.innerWidth > 900 && b && b.offsetHeight > 0; R.classList.toggle('ai-tren', !!on);
    if (on) { var r = b.getBoundingClientRect(); R.style.setProperty('--ny', Math.round(r.top + W.scrollY + (r.height - 30) / 2) + 'px'); }
    W.dispatchEvent(new Event('atl-nut'));
  }
  function boot() {
    c = $('card-hs-ai'); if (!c || !c.classList.contains('ai-dock')) return setTimeout(boot, 200); hd = c.querySelector('.ai-head'); doc();
    var s = document.createElement('style'); s.textContent = '.ai-dock{box-sizing:border-box;padding:10px 12px;border:1px solid var(--color-border-line);border-radius:12px}.ai-dock .ai-head{cursor:move;user-select:none;touch-action:none;margin:0}.ai-dock .ai-head>span{flex:none;display:flex}.ai-dock .ai-head h2{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.ai-dock .ai-mini{margin-left:4px;padding:4px 8px}.ai-dock .ai-m{padding:8px 11px;font-size:14px;line-height:1.55}.ai-dock .ai-m.bot{font-size:14px}.ai-dock .ai-log{min-height:80px}.ai-dock.ai-thu>*:not(.ai-head):not(.ai-kx){display:none!important}'
      + '.ai-kx{position:absolute;z-index:3;touch-action:none}.ai-kx.n,.ai-kx.s{left:12px;right:12px;height:7px;cursor:ns-resize}.ai-kx.n{top:0}.ai-kx.s{bottom:0}.ai-kx.w,.ai-kx.e{top:12px;bottom:12px;width:7px;cursor:ew-resize}.ai-kx.w{left:0}.ai-kx.e{right:0}.ai-kx.nw,.ai-kx.ne,.ai-kx.sw,.ai-kx.se{width:16px;height:16px}.ai-kx.nw{left:0;top:0;cursor:nwse-resize}.ai-kx.se{right:0;bottom:0;cursor:nwse-resize}.ai-kx.ne{right:0;top:0;cursor:nesw-resize;width:8px;height:8px}.ai-kx.sw{left:0;bottom:0;cursor:nesw-resize}.ai-kx.nw::after{content:"";position:absolute;left:4px;top:4px;width:7px;height:7px;border-left:2px solid var(--color-fg-muted);border-top:2px solid var(--color-fg-muted);opacity:.6;border-radius:2px 0 0 0}.ai-dock.ai-bigm .ai-kx,.ai-dock.ai-thu .ai-kx{display:none}'
      + '@media(max-width:699px){.ai-kx{display:none}.ai-dock{left:8px!important;right:8px!important;width:auto!important;height:min(70vh,620px)}.ai-dock.ai-thu{height:auto!important}.ai-dock .ai-head{cursor:default;touch-action:auto}}'
      + 'html.ai-tren .ai-fab,html.ai-tren .tv-fab,html.ai-tren #atl-theme-btn{position:absolute;top:var(--ny,60px);bottom:auto;height:30px;padding:0 13px;font-size:12.5px;box-shadow:none;z-index:9}html.ai-tren .ai-fab{right:42px}html.ai-tren #atl-theme-btn{left:auto;right:calc(50px + var(--nw,220px))}html.ai-tren .tv-dock{bottom:12px}html.ai-tren #ws-bar{padding-right:340px}';
    document.head.appendChild(s);
    ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se'].forEach(function (k) { var d = document.createElement('div'); d.className = 'ai-kx ' + k; d.addEventListener('pointerdown', function (e) { keo(e, k); }); c.appendChild(d); });
    hd.title = 'Kéo để dời chỗ, bấm đúp để về chỗ cũ'; hd.addEventListener('pointerdown', function (e) { if (!e.target.closest('button')) keo(e, 'move'); });
    hd.addEventListener('dblclick', function (e) { if (e.target.closest('button')) return; G = null; luu(); dat(); });
    var t = document.createElement('button'); t.type = 'button'; t.className = 'ai-mini'; t.id = 'ai-thu'; function nhan() { var x = c.classList.contains('ai-thu'); t.textContent = x ? '＋' : '–'; t.title = x ? 'Mở lại' : 'Thu gọn còn thanh tiêu đề'; t.setAttribute('aria-label', t.title); } nhan();
    t.addEventListener('click', function () { c.classList.toggle('ai-thu'); nhan(); dat(); }); $('ai-close').parentNode.insertBefore(t, $('ai-close'));
    $('ai-big').addEventListener('click', function () { c.classList.remove('ai-thu'); nhan(); dat(); });
    new MutationObserver(function () { if (!c.hidden) dat(); }).observe(c, { attributes: true, attributeFilter: ['hidden'] });
    W.addEventListener('resize', function () { nutNoi(); dat(); }); W.addEventListener('atl-tab', function () { setTimeout(function () { nutNoi(); if (!c.hidden) dat(); }, 60); });
    new MutationObserver(function () { nutNoi(); }).observe(R, { attributes: true, attributeFilter: ['class'] });
    nutNoi(); setTimeout(nutNoi, 1500); dat();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
