/* Thanh tab con ghim cho các tab lớn: bấm để nhảy nhanh đến từng mục; mục nào chưa có dữ liệu (ẩn) thì không hiện nút. */
(function () {
  var CFG = {
    'trong-phien': [
      ['Chỉ số', /^Bảng giá$/], ['Thế giới', '.lv-tgh'], ['Trong ngày', /^VN-Index trong ngày/],
      ['Bảng điện', /^Bảng điện theo ngành/], ['Tác động', /^Mã tác động/], ['Tăng · giảm mạnh', /^Tăng mạnh/],
      ['Giao dịch lớn', /^Giao dịch lớn/], ['Bản đồ nhiệt', '#card-ban-do'], ['Tin & AI', /^Tiêu điểm hôm nay/],
      ['Khẩu vị', /^Khẩu vị thị trường/]
    ],
    'dong-tien': [
      ['Tổng quan', '#card-tt-vm'], ['VN-Index', '#card-lich-su'], ['Vĩ mô', '#card-vimo'], ['Định giá', '#card-dgdb'],
      ['Định giá lịch sử', '#card-dg-ls'], ['Cấu trúc', '#card-cau-truc'], ['Lãi/lỗ 20 phiên', '#card-phan-bo'],
      ['Mùa này làm gì', '#card-mua-lam-gi'], ['Mùa nào thức nấy', '#card-mua-chi-bao'], ['Thế giới', '#card-tg'],
      ['Vốn ngoại', '#card-dvn'], ['Theo tháng', '#card-th']
    ],
    'nganh': [
      ['Long đầu', '#card-xep-hang'], ['Tốc độ giá', '#card-xh-chi-tiet'], ['RS ngành', '#card-rs'],
      ['Ngành vs VN-Index', '#card-nh'], ['RRG', '#card-rrg'], ['Chuyển pha', '#card-chuyen-pha'],
      ['Tiền & giá', '#card-tien-gia'], ['Thanh khoản ngành', '#card-nganh'], ['Top 20', '#card-top'], ['Khối ngoại', '#card-kn']
    ],
    'quy-mo': [
      ['Tổng quan', /^Quỹ mở đang làm gì/], ['Nhận xét', /^Nhận xét/], ['So VN-Index', /^% cổ phiếu của quỹ/],
      ['Ngành', /^Quỹ dồn tiền/], ['Tấn công · phòng thủ', /^Ai tấn công/], ['Top cổ phiếu', /^Top 5 giá trị/],
      ['Mua · bán mạnh', /^Mua mạnh/], ['Từng quỹ', /^Từng quỹ/], ['Dài hạn', /^Xu hướng dài hạn/],
      ['Gom · xả', /^Được gom/], ['Chi tiết mã', /^Chi tiết một mã/], ['Xoay ngành', /^Tiền quỹ xoay/]
    ],
    'hom-nay': [
      ['Mùa', '#card-mua'], ['Điểm phiên', '#card-thanh-phan'], ['Mua gì', '#card-mua-hom-nay'], ['Lá chắn', '#card-la-chan'],
      ['Đang giữ', '#card-dang-giu'], ['Theo dõi', '#card-theo-doi'], ['Lịch sử', '#card-lich-su-loc'],
      ['Kiểm chứng', '#card-forward'], ['Chưa mua', '#card-theo-doi-ls']
    ],
    'backtest': [
      ['Thiết lập', /^Backtest bộ lọc/], ['Tài sản', /^Tài sản theo thời gian/], ['Lãi theo năm', /^Lãi theo năm/],
      ['Theo vùng', /^Theo vùng nhiệt kế/], ['So sánh chỉ báo', /^So sánh các chỉ báo/]
    ],
    'danh-muc': [
      ['Bốn mô phỏng', '#sm-cmp-card'], ['Giá trị', /^Giá trị danh mục/], ['Sụt giảm', /^Sụt giảm từ đỉnh/],
      ['Đang giữ', /^Đang giữ$/], ['Đã đóng', /^Những mã đã đóng/], ['Long đầu', '#sm-ld-card'],
      ['Chờ vào lệnh', '#sm-cho-card'], ['Bỏ qua', '#sm-bq-card']
    ]
  };
  var MIN = 3;

  var css = document.createElement('style');
  css.textContent = [
    '.atl-jump{position:sticky;top:var(--atl-tabs-h,0px);z-index:7;background:var(--color-bg);display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:8px 0;border-bottom:1px solid var(--color-border-line);margin-bottom:var(--cds-gap-md)}',
    '.atl-jump[hidden],.atl-docked .atl-jump{display:none}',
    '.atl-jump button{font:inherit;font-size:14px;border:0;background:none;color:var(--color-fg-muted);padding:7px 13px;border-radius:8px;cursor:pointer;white-space:nowrap}',
    '.atl-jump button:hover{color:var(--color-fg);background:var(--color-panel)}',
    '.atl-jump button[aria-current="true"]{color:var(--color-fg);background:var(--color-panel);box-shadow:inset 0 -2px 0 var(--color-fg);font-weight:600}',
    '.atl-jump button:focus-visible{outline:2px solid var(--color-fg);outline-offset:1px}',
    '@media(max-width:700px){.atl-jump{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.atl-jump::-webkit-scrollbar{display:none}.atl-jump button{font-size:13px;padding:6px 10px}}',
    '#dong-tien>.atl-subnav,#nganh>.atl-subnav{display:none}'
  ].join('');
  document.head.appendChild(css);

  var HEAD = 'h1,h2,h3,h4,.atl-h,.atl-dvh,.qm-h,.qm-title';
  function seen(e) { return !!(e && e.offsetParent !== null && e.getClientRects().length && !e.closest('[hidden]')); }
  function own(e) { var s = ''; for (var n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 3) s += n.textContent; return s.replace(/\s+/g, ' ').trim(); }
  function byText(sec, re) {
    var hs = sec.querySelectorAll(HEAD), i, t;
    for (i = 0; i < hs.length; i++) { t = hs[i].textContent.replace(/\s+/g, ' ').trim(); if (re.test(t) && seen(hs[i])) return hs[i]; }
    hs = sec.querySelectorAll('span,div,p,a,b,strong');
    for (i = 0; i < hs.length; i++) { t = own(hs[i]); if (t && t.length < 90 && re.test(t) && seen(hs[i])) return hs[i]; }
    return null;
  }
  function target(sec, key) {
    var el = typeof key === 'string' ? sec.querySelector(key) : byText(sec, key);
    if (!el || !seen(el) || el.offsetHeight < 8) return null;
    if (typeof key === 'string') return el;
    var card = el.closest('.atl-card');
    if (card && !card.classList.contains('atl-wide') && card.querySelector(HEAD) === el) return card;
    return el.closest('.lv-box') || el;
  }

  var bars = {}, items = {}, sig = {}, lock = 0;
  function gap(bar) {
    var t = parseFloat(getComputedStyle(document.querySelector('.atl') || document.documentElement).getPropertyValue('--atl-tabs-h')) || 0;
    return t + (bar ? bar.offsetHeight : 0) + 10;
  }
  function build(id) {
    var sec = document.getElementById(id), cfg = CFG[id];
    if (!sec || !cfg || !sec.classList.contains('atl-sec') || sec.hidden) return;
    var list = [];
    cfg.forEach(function (c) { var el = target(sec, c[1]); if (el && list.every(function (x) { return x.el !== el; })) list.push({ t: c[0], el: el }); });
    list.sort(function (a, b) { return a.el.getBoundingClientRect().top - b.el.getBoundingClientRect().top; });
    var s = list.map(function (x) { return x.t; }).join('|');
    var bar = bars[id];
    if (!bar) {
      bar = bars[id] = document.createElement('nav');
      bar.className = 'atl-jump'; bar.setAttribute('aria-label', 'Mục trong tab'); bar.hidden = true;
      sec.insertBefore(bar, sec.firstChild);
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        var it = (items[id] || [])[+b.dataset.i]; if (!it || !document.contains(it.el)) { build(id); return; }
        mark(id, +b.dataset.i);
        lock = Date.now() + 900;
        var y = it.el.getBoundingClientRect().top + window.scrollY - gap(bar);
        window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      });
    }
    items[id] = list;
    if (s === sig[id]) return;
    sig[id] = s;
    bar.textContent = '';
    list.forEach(function (x, i) { var b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.textContent = x.t; bar.appendChild(b); });
    bar.hidden = list.length < MIN;
    spy();
  }
  function mark(id, k) {
    var bar = bars[id]; if (!bar) return;
    Array.prototype.forEach.call(bar.children, function (b, i) { b.setAttribute('aria-current', String(i === k)); });
    var b = bar.children[k];
    if (b && bar.scrollWidth > bar.clientWidth) {
      var l = b.offsetLeft - bar.offsetLeft;
      if (l < bar.scrollLeft || l + b.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = l - 24;
    }
  }
  function spy() {
    if (Date.now() < lock) return;
    var id = window.atlTab, bar = bars[id], list = items[id];
    if (!bar || bar.hidden || !list || !list.length) return;
    var g = gap(bar) + 24, k = 0;
    for (var i = 0; i < list.length; i++) if (list[i].el.getBoundingClientRect().top <= g) k = i;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) k = list.length - 1;
    mark(id, k);
  }

  var tm = null;
  function soon(ms) { clearTimeout(tm); tm = setTimeout(function () { build(window.atlTab); }, ms || 350); }
  var sp = null;
  window.addEventListener('scroll', function () { if (!sp) sp = requestAnimationFrame(function () { sp = null; spy(); }); }, { passive: true });
  window.addEventListener('resize', function () { soon(300); });

  function init() {
    Object.keys(CFG).forEach(function (id) {
      var sec = document.getElementById(id); if (!sec) return;
      if ((id === 'dong-tien' || id === 'nganh') && window.atlDV) { try { window.atlDV('all', false, id); } catch (e) {} }
      if (window.MutationObserver) new MutationObserver(function () { if (window.atlTab === id) soon(); }).observe(sec, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style'] });
    });
    var show = window.atlShow;
    if (typeof show === 'function' && !show.__jump) {
      window.atlShow = function (id) { var r = show.apply(this, arguments); soon(60); setTimeout(function () { build(window.atlTab); }, 1500); return r; };
      window.atlShow.__jump = 1;
    }
    soon(60); setTimeout(function () { build(window.atlTab); }, 2000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
