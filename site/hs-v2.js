/* hs-v2.js — Hồ sơ mã: nút "Bản cũ / Bản mới" (trình duyệt nhớ lần chọn gần nhất).
   Bản cũ: giữ nguyên trang, thêm thanh tab con ghim để nhảy nhanh tới từng khối.
   Bản mới: chia các khối đang có vào 6 tab (Tổng quan · Tài chính · Định giá · Kỹ thuật · Ngành · Kiểm định) và thêm
   thanh tóm tắt, vị trí trong ngành, điểm cộng/trừ, bảng BCTC đầy đủ (data/cb/bctc/<MÃ>.json), xếp hạng trong ngành, Upside.
   Các khối cũ chỉ được DI CHUYỂN (giữ id), mọi code vẽ hiện có chạy như trước. */
(function () {
  'use strict';
  if (window.__hsv2) return; window.__hsv2 = 1;
  const $ = (id) => document.getElementById(id);
  const sec = $('ho-so'); if (!sec) return;
  const grid = sec.querySelector('.atl-grid'), ctr = sec.querySelector('.atl-controls');
  if (!grid || !ctr) return;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const n1 = (v, d) => v == null || !isFinite(v) ? '—' : (+v).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 1 : d, minimumFractionDigits: d == null ? 0 : d });
  const sg = (v, d) => v == null || !isFinite(v) ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + n1(Math.abs(v), d == null ? 1 : d);
  const STAR = () => { const s = el('span', 'hs2-star', '★'); s.title = 'Quan trọng hoặc đã kiểm định có hiệu quả'; return s; };
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* ---------- CSS ---------- */
  const css = el('style'); css.id = 'hs2-css';
  css.textContent = [
    '.hs2-ver{display:inline-flex;gap:2px;padding:3px;border:1px solid var(--color-border-line);border-radius:10px;background:var(--color-panel);margin-left:auto}',
    '.hs2-ver button{font:inherit;font-size:13px;border:0;background:none;color:var(--color-fg-muted);padding:5px 12px;border-radius:7px;cursor:pointer}',
    '.hs2-ver button[aria-pressed="true"]{background:var(--hs2-acc);color:var(--color-bg);font-weight:600}',
    '#ho-so{--hs2-acc:#5B9BFF;--hs2-star:#F3B04A}',
    '.hs2-nav{position:sticky;top:var(--atl-tabs-h,0px);z-index:7;background:var(--color-bg);display:flex;flex-wrap:wrap;align-items:center;gap:4px;padding:8px 0;border-bottom:1px solid var(--color-border-line);margin-bottom:var(--cds-gap-md)}',
    '.hs2-nav button{font:inherit;font-size:14px;border:0;background:none;color:var(--color-fg-muted);padding:7px 13px;border-radius:8px;cursor:pointer;white-space:nowrap}',
    '.hs2-nav button:hover{color:var(--color-fg);background:var(--color-panel)}',
    '.hs2-nav button[aria-current="true"]{background:var(--hs2-acc);color:var(--color-bg);font-weight:600}',
    '.hs2-nav .hs2-tk{font-weight:700;font-size:16px;margin-right:8px;white-space:nowrap}.hs2-nav .hs2-tk small{font-size:13px;font-weight:600;margin-left:6px}',
    '@media(max-width:700px){.hs2-nav{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}.hs2-nav::-webkit-scrollbar{display:none}}',
    '#hs2-wrap .atl-card{overflow-x:auto}.hs2-panel>*{min-width:0}.hs2-panel{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,28rem),1fr));gap:var(--cds-gap-lg)}.hs2-panel>*{grid-column:1/-1}.hs2-panel[hidden]{display:none}',
    '.hs2-star{color:var(--hs2-star);margin-right:5px;font-weight:700}',
    '.hs2-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(11.5rem,1fr));gap:10px}',
    '.hs2-s{background:var(--color-panel);border:1px solid var(--color-border-line);border-top:3px solid var(--c,var(--color-border-line));border-radius:var(--cds-radius);padding:10px 12px;display:flex;flex-direction:column;gap:2px;cursor:pointer;text-align:left;font:inherit;color:inherit}',
    '.hs2-s:hover{border-color:var(--color-fg-muted)}',
    '.hs2-s .k{font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:var(--color-fg-muted)}.hs2-s .v{font-size:17px;font-weight:600}.hs2-s .d{font-size:12.5px;color:var(--color-fg-muted)}',
    '.hs2-row{display:flex;flex-wrap:wrap;gap:var(--cds-gap-lg)}.hs2-row>.atl-card{flex:1 1 26rem;min-width:0}',
    '.hs2-pm{display:grid;grid-template-columns:16px 1fr auto;gap:10px;align-items:center;padding:5px 0;font-size:var(--cds-font-size-body)}.hs2-pm b{font-weight:700}',
    '.hs2-up{color:var(--color-ok)}.hs2-dn{color:var(--color-bad)}.hs2-mu{color:var(--color-fg-muted)}',
    '.hs2-hero{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 22px}.hs2-hero .big{font-size:2.4rem;font-weight:700;line-height:1.1;font-variant-numeric:tabular-nums}',
    '.hs2-tb{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.hs2-tb th,.hs2-tb td{padding:7px 9px;border-bottom:1px solid var(--color-border-line);text-align:right;white-space:nowrap}',
    '.hs2-tb th{font-size:12px;font-weight:500;color:var(--color-fg-muted);cursor:default}.hs2-tb th.s{cursor:pointer}.hs2-tb td:first-child,.hs2-tb th:first-child{text-align:left;white-space:normal;min-width:13rem}',
    '.hs2-tb tr.l2 td:first-child{padding-left:24px;color:var(--color-fg-muted)}.hs2-tb tr.sec td{background:var(--color-panel);color:var(--hs2-star);font-weight:600;cursor:pointer}',
    '.hs2-tb tr.me td{background:color-mix(in srgb,var(--hs2-acc) 12%,transparent)}.hs2-tb .lk{cursor:pointer;font-weight:700}.hs2-tb .lk:hover{text-decoration:underline}',
    '.hs2-scroll{overflow-x:auto}',
    '.hs2-seg{display:inline-flex;gap:2px;padding:3px;border:1px solid var(--color-border-line);border-radius:9px}.hs2-seg button{font:inherit;font-size:13px;border:0;background:none;color:var(--color-fg-muted);padding:5px 12px;border-radius:6px;cursor:pointer}.hs2-seg button[aria-pressed="true"]{background:var(--hs2-acc);color:var(--color-bg);font-weight:600}',
    '#hs2-wrap #hs-tt-kd,#hs2-wrap #hs-wy-kd,#hs2-wrap #hs-tl-kd,#hs2-wrap #hs-cb-kd,#hs2-wrap .dg-note{display:none}',
    '.hs2-foot{font-size:12px;color:var(--color-fg-muted);margin-top:var(--cds-gap-lg)}',
    '#hs3-head{display:flex;flex-direction:row;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px 24px}.hs3-top{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px}.hs3-ma{font-family:var(--font-anthropic-serif);font-size:2.3rem;line-height:1}.hs3-gia{font-size:1.7rem;font-weight:700;font-variant-numeric:tabular-nums}',
    '.hs3-nh{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.hs3-nh span,.hs3-kl{border:1px solid var(--color-border-line);border-radius:99px;padding:3px 12px;font-size:13px}.hs3-nh .u,.hs3-kl.u{border-color:var(--color-ok);color:var(--color-ok)}.hs3-nh .d,.hs3-kl.d{border-color:var(--color-bad);color:var(--color-bad)}.hs3-kl.w{border-color:var(--color-warn);color:var(--color-warn)}',
    '#ho-so .hs2-s .d,#ho-so .hs2-tb .d{color:var(--color-fg-muted)}.hs3-head>div:first-child{flex:1 1 24rem;min-width:0}.hs3-hr{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:10px}.hs3-kl{font-size:17px;font-weight:700;padding:6px 20px}.hs3-kl[hidden]{display:none}.hs3-bt{display:flex;gap:10px;align-items:center}',
    '#hs2-strip .v{font-size:23px;font-weight:700;line-height:1.25;font-variant-numeric:tabular-nums}#hs2-strip .k{text-transform:none;letter-spacing:0;font-size:12.5px}',
    '#hs2-chart .hs-val{justify-content:end;margin:-1.7rem 0 12px}@media (max-width:640px){#hs2-chart .hs-val{justify-content:start;text-align:left;margin:4px 0 12px}}.hs3-hl{font-size:19px;font-weight:700;margin:2px 0 12px;line-height:1.35}.hs3-3{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:14px 28px}.hs3-3 p{margin:3px 0 0;line-height:1.6}.hs3-c{color:var(--color-warn)}',
    '.hs3-r3{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,23rem),1fr));gap:var(--cds-gap-lg)}.hs3-r3>.atl-card,.hs2-row>.atl-card{grid-column:auto;margin:0}.hs3-r3[hidden],.hs3-r3>[hidden],.hs2-row>[hidden],#hs3-head[hidden],#hs3-nd[hidden]{display:none}.hs3-sum{float:right;font-weight:700}#ho-so .hs3-r3 .hs2-tb td,#ho-so .hs3-r3 .hs2-tb th{padding:9px 6px}#ho-so .hs3-r3 .hs2-tb td:first-child,#ho-so .hs3-r3 .hs2-tb th:first-child{min-width:0;white-space:nowrap}.hs2-tb .sp{border-left:1px solid var(--color-border-line)}',
    '.hs3-cs{display:grid;grid-template-columns:1fr 1fr;gap:0 22px}.hs3-ci{font:inherit;font-size:13px;color:inherit;background:none;border:0;border-bottom:1px solid var(--color-border-line);padding:9px 0;display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px;align-items:center;text-align:left;cursor:pointer}.hs3-ci:hover{background:color-mix(in srgb,var(--color-fg) 5%,transparent)}.hs3-ci span{white-space:nowrap}.hs3-ng{font-size:11.5px}.hs3-seg{padding:2px}.hs3-seg button{padding:3px 11px;font-size:12.5px}.hs3-ci b{font-variant-numeric:tabular-nums;min-width:3.4rem;text-align:right}',
    '@media(max-width:560px){#hs2-strip{grid-template-columns:1fr 1fr}}.hs3-ln{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 14px;padding:8px 0;border-bottom:1px solid var(--color-border-line);font-size:var(--cds-font-size-body)}.hs3-w{color:var(--color-warn)}.hs3-dgk{margin:12px 0 0;line-height:1.55;font-size:var(--cds-font-size-body)}#hs2-wrap #hs-kt .atl-note{display:none}',
    '.hs3-ic{margin-left:6px;opacity:.5;vertical-align:-1px}.hs2-s:hover .hs3-ic{opacity:1}.hs3-qb{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px;--hs2-acc:#5B9BFF}.hs3-qb[hidden]{display:none}.hs3-q{width:min(820px,100%);max-height:92vh;overflow:auto;box-sizing:border-box;background:var(--color-panel);color:var(--color-fg);border:1px solid var(--color-border-line);border-radius:12px;padding:18px 20px;font-family:var(--font-anthropic-sans)}.hs3-q h2{font-size:16px;font-weight:700;color:var(--color-fg);text-transform:none;letter-spacing:0}',
    '.hs3-qx{border:0;background:none;color:var(--color-fg-muted);font-size:26px;line-height:1;cursor:pointer;padding:0 6px}.hs3-qs{display:grid;grid-template-columns:repeat(auto-fit,minmax(8.5rem,1fr));gap:8px 18px;margin:4px 0 10px}.hs3-qs small{display:block;color:var(--color-fg-muted);font-size:12px}.hs3-qs b{font-size:17px;font-variant-numeric:tabular-nums}.hs3-ql{display:flex;flex-wrap:wrap;gap:16px;font-size:12.5px}.hs3-ql i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px}.hs3-qf{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 16px;font-size:12.5px;margin-top:8px}.hs3-qf button{font:inherit;color:var(--color-fg);background:none;border:0;padding:0;cursor:pointer;text-decoration:underline dotted}',
    '.hs2-hd{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- ghi nhớ vị trí gốc để trả về bản cũ ---------- */
  const marks = new Map();
  const mark = (node) => { if (!node || marks.has(node)) return node; const c = document.createComment('hs2'); node.parentNode.insertBefore(c, node); marks.set(node, c); return node; };
  const restore = () => { marks.forEach((c, node) => { if (c.parentNode) c.parentNode.insertBefore(node, c.nextSibling); }); };

  const card = (title, star) => { const c = el('div', 'atl-card atl-wide'); const h = el('h2', 'atl-h'); if (star) h.appendChild(STAR()); h.appendChild(document.createTextNode(title)); c.appendChild(h); return c; };

  /* ---------- nút phiên bản ---------- */
  const ver = el('div', 'hs2-ver'); ver.setAttribute('role', 'group'); ver.setAttribute('aria-label', 'Phiên bản Hồ sơ mã');
  const bOld = el('button', null, 'Bản cũ'), bNew = el('button', null, 'Bản mới'); bOld.type = bNew.type = 'button';
  ver.append(bOld, bNew); ctr.appendChild(ver);

  /* ---------- thanh tab con ---------- */
  const nav = el('div', 'hs2-nav'); nav.setAttribute('role', 'tablist');
  const tk = el('span', 'hs2-tk'); nav.appendChild(tk);
  grid.parentNode.insertBefore(nav, grid);

  const OLD = [['Đầu trang', 'card-hs-dau'], ['Ngành', 'card-hs-nganh'], ['Cơ bản', 'dg-sec'], ['Kỹ thuật', 'kt-sec'], ['Tín hiệu', 'card-hs-th'], ['Kết luận & kế hoạch', 'card-hs-kt'], ['Định giá', 'card-hs-dg'], ['Quant', 'card-hs-non']];
  const TABS = [['tq', 'Tổng quan'], ['tc', 'Tài chính'], ['dg', 'Định giá'], ['kt', 'Kỹ thuật'], ['ng', 'Ngành'], ['kd', 'Kiểm định']];
  const P = {}, oWs = () => window.atlTab === 'workspace' && !!(window.atlWsHas && window.atlWsHas('ho-so')), inSS = () => window.atlTab === 'so-sanh' || (oWs() && $('ho-so').classList.contains('ss-on'));
  /* trong Workspace: mở / đóng So sánh ngay trong bảng Hồ sơ mã, không nhảy sang tab khác */
  const ssMo = (on) => { if (!oWs()) { window.atlShow(on ? 'so-sanh' : 'ho-so'); return; } $('ho-so').classList.toggle('ss-on', on); $('so-sanh').hidden = !on; if (on) window.atlNap('so-sanh'); const b = nav.closest('.wb-b'); if (b) b.scrollTop = 0; navCur(); setTimeout(() => window.dispatchEvent(new Event('resize')), 30); };
  const wrap = el('div'); wrap.id = 'hs2-wrap'; grid.parentNode.insertBefore(wrap, grid.nextSibling);
  const foot = el('p', 'hs2-foot', '★ quan trọng hoặc đã kiểm định có hiệu quả · Tham khảo, không phải khuyến nghị đầu tư.');
  TABS.forEach(([k]) => { P[k] = el('div', 'hs2-panel'); P[k].id = 'hs2-p-' + k; P[k].hidden = true; wrap.appendChild(P[k]); });
  wrap.appendChild(foot);
  const oldNote = sec.querySelector(':scope > p.atl-note');

  /* khối mới */
  const nStrip = el('div', 'hs2-strip'); nStrip.id = 'hs2-strip';
  const nRadar = card('Vị trí trong ngành'); nRadar.id = 'hs2-radar';
  const nPM = card('Điểm cộng · điểm trừ'); nPM.id = 'hs2-pm';
  const rowTQ = el('div', 'hs2-row atl-wide'); rowTQ.append(nRadar);
  const nUp = el('div', 'atl-card atl-wide'); nUp.id = 'hs2-up';
  const nChart = card('Biểu đồ giá 6 tháng'); nChart.id = 'hs2-chart';
  const nBC = el('div', 'atl-card atl-wide'); nBC.id = 'hs2-bctc';
  const nRank = card('Xếp hạng trong ngành'); nRank.id = 'hs2-rank';
  const nKD = card('Kiểm định trên HOSE 2020–2026'); nKD.id = 'hs2-kd';
  nKD.appendChild(kdTable());

  function kdTable() {
    const R = [[0, 'Trend Template 8/8', 'từ 2020 ≈ 0', 'mô tả xu hướng'], [0, 'Pha Wyckoff', 'chênh < 1 điểm giữa các pha', 'đọc cấu trúc'],
      [1, 'Triền Luận Mua 3 sát trung tâm', '+1,67%/lệnh · PF 1,44 (425 lệnh)', 'điểm vào'], [1, 'Lấy lại MA50 rồi test lại', '+1,1%/20 phiên, cả hai giai đoạn', 'kế hoạch theo mùa'],
      [0, 'Điểm sức khoẻ', 'không vượt VN-Index', 'đọc doanh nghiệp'], [0, 'Rẻ so với ngành / chính mã', 'thua thị trường (t −3,2 / −5,8)', '—'],
      [1, 'Bollinger + RS > 80 theo vùng nhiệt kế', 'xem tab Backtest', 'điểm mua chính']];
    const t = el('table', 'hs2-tb'); const h = t.createTHead().insertRow(); ['Khối', 'Kết quả', 'Dùng để'].forEach((x) => h.appendChild(el('th', null, x)));
    const b = t.createTBody();
    R.forEach(([s, a, k, d]) => { const r = b.insertRow(); const c = r.insertCell(); if (s) c.appendChild(STAR()); c.appendChild(document.createTextNode(a)); const c2 = r.insertCell(); c2.textContent = k; c2.className = s ? 'hs2-up' : 'hs2-mu'; c2.style.textAlign = 'left'; const c3 = r.insertCell(); c3.textContent = d; c3.style.textAlign = 'left'; });
    const w = el('div', 'hs2-scroll'); w.appendChild(t); return w;
  }

  /* ---------- sắp xếp bản mới ---------- */
  const STARRED = ['card-hs-dg', 'card-hs-th', 'card-hs-tl'];
  function layoutNew() {
    const g = (id) => $(id);
    const dau = g('card-hs-dau'), chartBox = g('ch-hs'), lg = g('hs-lg'), more = dau && dau.querySelector('details.atl-more');
    [dau, chartBox, lg, more, g('card-hs-kt'), g('card-hs-ai'), g('dg-sec'), g('card-hs-xh'), g('card-hs-nx'), g('card-hs-cl'), g('card-hs-cb'),
      g('card-hs-dg'), g('card-hs-tt') && g('card-hs-tt').parentNode, g('card-hs-th'), g('card-hs-non'), g('card-hs-nganh'), g('card-hs-ind')].forEach(mark);
    ['hs-do-thi', 'dg-pdf', 'hs-sk', 'hs-val'].forEach((id) => mark(g(id)));
    hdB.append(g('hs-do-thi'), g('dg-pdf')); hdSk.append(g('hs-sk')); rowTQ.append(nRadar, nDG);
    P.tq.append(nHead, dau, nStrip, nChart, row3, rowTQ, nND, g('card-hs-ai'));   /* v2.1: biểu đồ giá nằm ngay dưới thanh tóm tắt ở Tổng quan */
    P.tc.append(g('dg-sec'), nBC, g('card-hs-xh'), g('card-hs-cl'), g('card-hs-cb'), g('card-hs-nx'));
    P.dg.append(nUp, g('card-hs-dg'));
    nChart.append(g('hs-val'), chartBox, lg);   /* Giá bất tử · Giá hợp lý · Vùng mua: góc phải biểu đồ như Bản cũ */
    P.kt.append(g('card-hs-kt'), g('card-hs-tt').parentNode, g('card-hs-th'), g('card-hs-non'));
    P.ng.append(g('card-hs-nganh'), nPM, nRank, g('card-hs-ind'));
    if (more) { more.open = true; nKD.appendChild(more); }
    P.kd.append(nKD);
    STARRED.forEach((id) => { const h = g(id) && g(id).querySelector('h2,.atl-h'); if (h && !h.querySelector('.hs2-star')) h.insertBefore(STAR(), h.firstChild); });
  }
  function layoutOld() {
    restore(); if ($('card-hs-dau')) $('card-hs-dau').style.display = '';
    const more = sec.querySelector('details.atl-more'); if (more) more.open = false;
    sec.querySelectorAll('.atl-grid .hs2-star').forEach((s) => s.remove());
  }

  /* ---------- chế độ ---------- */
  let mode = null, tab = store.get('atl-hs-tab') || 'tq';
  function setMode(m) {
    if (m === mode) return; mode = m; store.set('atl-hs-ver', m);
    bOld.setAttribute('aria-pressed', String(m === 'cu')); bNew.setAttribute('aria-pressed', String(m === 'moi'));
    if (m === 'moi') { layoutNew(); grid.style.display = 'none'; wrap.hidden = false; } else { layoutOld(); grid.style.display = ''; wrap.hidden = true; }
    if (oldNote) oldNote.hidden = m === 'moi';
    buildNav(); if (m === 'moi') showTab(tab, false); refresh(true);
    if (window.atlRedraw) window.atlRedraw();
  }
  function buildNav() {
    nav.querySelectorAll('button').forEach((b) => b.remove());
    const list = mode === 'moi' ? TABS : OLD.map(([t, id]) => [id, t]);
    list.forEach(([k, t]) => {
      const b = el('button', null, t); b.type = 'button'; b.dataset.k = k;
      if (mode === 'moi') b.setAttribute('role', 'tab');
      b.addEventListener('click', () => { if (inSS()) ssMo(false); mode === 'moi' ? showTab(k, true) : jump(k); });
      nav.appendChild(b);
    });
    /* v149: So sánh là tab con, đứng sau Ngành (Bản cũ: cuối thanh) */
    const s = el('button', null, 'So sánh'); s.type = 'button'; s.dataset.k = 'ss'; if (mode === 'moi') s.setAttribute('role', 'tab');
    s.addEventListener('click', () => { if (inSS()) return; const m = window.__hsIdx ? '' : curMa(); window.__ssFor = m; ssMo(true); if (window.atlSSFor) window.atlSSFor(m); });
    const kd = nav.querySelector('button[data-k="kd"]'); nav.insertBefore(s, kd); navCur();
    hideIdxTabs();
  }
  function navCur() { nav.querySelectorAll('button').forEach((b) => { const c = inSS() ? b.dataset.k === 'ss' : mode === 'moi' && b.dataset.k === tab; if (mode === 'moi' || b.dataset.k === 'ss') b.setAttribute('aria-current', String(c)); }); }
  window.addEventListener('atl-tab', navCur);
  function jump(id) {
    const t = $(id); if (!t || t.hidden) return;
    const wb = nav.closest('.wb-b'); if (wb) { wb.scrollTo({ top: t.getBoundingClientRect().top - wb.getBoundingClientRect().top + wb.scrollTop - nav.offsetHeight - 8, behavior: 'smooth' }); return; }
    const off = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--atl-tabs-h')) || 0) + nav.offsetHeight + 8;
    window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - off, behavior: 'smooth' });
  }
  function showTab(k, user) {
    if (!P[k]) k = 'tq'; tab = k; store.set('atl-hs-tab', k);
    TABS.forEach(([x]) => { P[x].hidden = x !== k; });
    /* v2.1: một biểu đồ dùng chung cho Tổng quan (dưới thanh tóm tắt) và Kỹ thuật (đầu tab) */
    if (mode === 'moi') { if (k === 'kt') P.kt.insertBefore(nChart, P.kt.firstChild); else if (nChart.parentNode !== P.tq) nStrip.after(nChart); }
    navCur();
    if (user) {
      const top = nav.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--atl-tabs-h')) || 0);
      const wb = nav.closest('.wb-b');
      if (wb) { const y = wrap.getBoundingClientRect().top - wb.getBoundingClientRect().top + wb.scrollTop - nav.offsetHeight - 12; if (wb.scrollTop > y) wb.scrollTop = Math.max(0, y); } else if (window.scrollY > top) window.scrollTo({ top });
      if (window.atlRedraw) window.atlRedraw();
      setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
    }
    if (k === 'tc') drawBCTC();
  }
  function hideIdxTabs() {
    const ix = !!window.__hsIdx;
    nav.querySelectorAll('button').forEach((b) => { if (mode === 'moi' && ['tc', 'dg', 'ng'].includes(b.dataset.k)) b.hidden = ix; });
    if (ix && mode === 'moi' && ['tc', 'dg', 'ng'].includes(tab)) showTab('tq', false);
  }
  bOld.addEventListener('click', () => { if (inSS()) ssMo(false); setMode('cu'); });
  bNew.addEventListener('click', () => { if (inSS()) ssMo(false); setMode('moi'); });

  /* ---------- dữ liệu ---------- */
  let TT = null, CUR = '', CB = null, BC = null, bcMode = store.get('atl-hs-bc') || 'q';
  const day = new Date().toISOString().slice(0, 10);
  fetch('data/cb/_tom_tat.json?v=' + day, { cache: 'no-cache' }).then((r) => r.ok ? r.json() : {}).catch(() => ({})).then((j) => { TT = j || {}; refresh(true); });
  const dd = (k) => { try { const D = dash.data(k); return D && D.status === 'ok' ? D.data : null; } catch (e) { return null; } };
  const curMa = () => { const t = ($('hs-ma') || {}).textContent || ''; return t.trim().toUpperCase(); };

  function refresh(force) {
    const m = curMa(); if (!m || m === '—') return;
    const coGia = mode === 'moi' && tk.dataset.m === m; if (!coGia) { tk.replaceChildren(document.createTextNode(m)); delete tk.dataset.m; }
    const r = (dd('ho_so') || []).find((x) => x.ma === m);
    if (!coGia && r && r.gia != null) { const s = el('small', r.p1 >= 0 ? 'hs2-up' : 'hs2-dn', n1(+r.gia * (r.loai === 'chi_so' ? 1 : 1000), 0) + ' ' + sg(r.p1, 1) + '%'); tk.appendChild(s); }
    hideIdxTabs();
    if (mode !== 'moi') return;
    if (m !== CUR || force) {
      if (m !== CUR) { CB = null; BC = null; EX = null; }
      CUR = m;
      if (window.__hsIdx) { drawAll(); return; }
      fetch('data/cb/' + encodeURIComponent(m) + '.json?v=' + day).then((x) => x.ok ? x.json() : null).catch(() => null).then((j) => { if (CUR !== m) return; CB = j; drawAll(); });
      loadBC(m); fetch('data/chart/x/' + encodeURIComponent(m) + '.json?v=' + day).then((x) => x.ok ? x.json() : null).catch(() => null).then((j) => { if (CUR !== m || !j || !j.t) return; EX = { ma: m, t: j.t, nn: j.nn }; drawTQ(); });
      drawAll();
    }
  }
  ['hs-gia', 'hs-p1'].forEach((id) => { if ($(id)) new MutationObserver(() => { if (mode === 'moi' && FX && FX.m === curMa()) { try { drawTQ(); } catch (e) {} } }).observe($(id), { childList: true, characterData: true, subtree: true }); });
  new MutationObserver(() => refresh(false)).observe($('hs-ma'), { childList: true, characterData: true, subtree: true });

  /* ---------- vẽ ---------- */
  function drawAll() { try { drawTQ(); } catch (e) { console.error('hs3', e); } try { drawRadar(); } catch (e) {} try { drawUp(); } catch (e) {} try { drawRank(); } catch (e) {} if (tab === 'tc') drawBCTC(); }

    function season() { const c = document.querySelector('.atl-tabchip'); return c ? c.textContent.trim() : ''; }
  function peers(m) {
    const X = dd('xep_hang') || []; const me = X.find((x) => x.ma === m);
    if (!me || !me.nhom) return { me, list: [] };
    return { me, list: X.filter((x) => x.nhom === me.nhom) };
  }
  function upside(t) { return t && t.hl && t.gia ? (t.hl / t.gia - 1) * 100 : null; }

  function sItem(k, v, d, c, star, go) {
    const b = el('button', 'hs2-s'); b.type = 'button'; b.style.setProperty('--c', c || 'var(--color-border-line)');
    const kk = el('span', 'k'); if (star) kk.appendChild(STAR()); kk.appendChild(document.createTextNode(k));
    b.append(kk, el('span', 'v', v), el('span', 'd', d)); if (go) b.addEventListener('click', () => showTab(go, true)); return b;
  }
  /* ===== v3: Tổng quan đọc nhanh ===== */
  const G_ = 'var(--color-ok)', R_C = 'var(--color-bad)', W_ = 'var(--color-warn)', N_ = 'var(--color-border-line)';
  const px2 = (v) => n1(v, 2), last = (a) => a && a.length ? a[a.length - 1] : null;
  const TEN_DN = { ngan_hang: 'thu nhập hoạt động', chung_khoan: 'doanh thu hoạt động', bao_hiem: 'phí bảo hiểm thuần' };
  const gRow = (a, b) => a == null || b == null || !(b > 0) ? null : (a / b - 1) * 100;
  const tyV = (v) => (v < 0 ? '−' : '') + n1(Math.abs(v), Math.abs(v) < 10 ? 1 : 0) + ' tỷ';
  const vsv = (...p) => { const s = document.createElementNS('http://www.w3.org/2000/svg', p[0]); Object.entries(p[1] || {}).forEach(([k, v]) => s.setAttribute(k, v)); if (p[2] != null) s.textContent = p[2]; if (p[0] === 'svg' && p[1] && p[1].width === '100%') s.style.cssText = 'display:block;margin:0 auto;max-width:' + Math.round(+p[1].viewBox.split(' ')[2] * 1.2) + 'px'; return s; };   /* màn hình rộng: không phóng to chữ quá 1,2 lần */

  /* gom mọi số liệu của mã vào một chỗ */
  function facts() {
    const m = CUR, r = (dd('ho_so') || []).find((x) => x.ma === m), x = CB && CB.ma === m ? CB : null, dg = (x && x.dinh_gia) || {}, xr = (dd('xep_hang') || []).find((q) => q.ma === m) || null;
    if (!r) return null;
    const live = window.__livePx && window.__livePx.ma === m ? window.__livePx.gia : null, P = live || +r.gia * 1000;
    const S = {}; ((x && x.xu_huong && x.xu_huong.chuoi) || []).forEach((c) => { S[c.id] = c; });
    const v = (id, k) => { const a = S[id] && S[id].v; return a && a.length > (k || 0) ? a[a.length - 1 - (k || 0)] : null; };
    const bc = BC && BC.ma === m && !BC.none ? BC : null, B0 = bc ? bc.bang[0].dong : [];
    const fr = (f) => B0.find((d) => d.f === f) || null, loai = (x && x.loai) || 'doanh_nghiep', bank = loai === 'ngan_hang';
    const dtR = fr(bank ? 'isb38' : loai === 'bao_hiem' ? 'isi105' : 'isa3') || B0.find((d) => d.sao && d.f !== 'isa22') || null, lnR = fr('isa22'), gR = fr('isa5');
    const bien = (k) => { if (!gR || !dtR || loai !== 'doanh_nghiep') return null; const a = gR.q[gR.q.length - 1 - k], b = dtR.q[dtR.q.length - 1 - k]; return a != null && b > 0 ? a / b * 100 : null; };
    const ln = v('ln'), ln0 = v('ln', 4), dt = loai === 'bao_hiem' ? (dtR ? last(dtR.q) : null) : v('dt') != null ? v('dt') : v('toi'), dt0 = loai === 'bao_hiem' ? (dtR ? dtR.q[dtR.q.length - 5] : null) : v('dt') != null ? v('dt', 4) : v('toi', 4), ln4 = v('ln4'), ln40 = v('ln4', 4);
    const eps = dg.eps_ttm, bv = dg.bvps, pb = bv > 0 ? P / bv : null, pe = eps > 0 ? P / eps : null;
        const nnA = EX && EX.ma === m && EX.nn ? EX.t.map((t, i) => [t, EX.nn[i]]).filter((q) => q[1] != null).slice(-10) : [];
    const K = window.atlKtSum ? window.atlKtSum(r) : null, rows = (dd('gia_ngay') || []).filter((q) => q.ma === m), N = dd('nhiet_ke'), nk = last(N);
    const H = window.atlKeHoach && !window.__hsIdx ? window.atlKeHoach(r, rows, x, nk, { rs: xr ? xr.rs60 : null, P }) : null;
    let giam = 0; if (S.ln) { const a = S.ln.v; for (let i = a.length - 1; i > 0 && a[i] != null && a[i - 1] != null && a[i] < a[i - 1]; i--) giam++; }
    const tkv = dg.tiet_kiem || (dg.v2 && dg.v2.tiet_kiem) || null;
    const low20 = rows.length ? Math.min(...rows.slice(-20).map((q) => +q.l)) : null;
    return { m, r, x, dg, xr, P, S, v, bc, dtR, lnR, loai, bank, dn: loai === 'doanh_nghiep', bg: bien(0), bg0: bien(4), ln, ln0, dt, dt0, gln: gRow(ln, ln0), gdt: gRow(dt, dt0), ln4, ln40, gln4: gRow(ln4, ln40),
      eps, bv, pb, pe, nnA, nn: nnA.reduce((s, q) => s + q[1], 0), ban: nnA.filter((q) => q[1] < 0).length, mua: nnA.filter((q) => q[1] > 0).length, K, H, nk, giam, tk: tkv ? tkv * 100 : null, low20,
      roe: v('roe'), roe0: v('roe', 4), nhom: (xr && xr.nhom) || '', bds: /BĐS|Bất động sản/i.test((xr && xr.nhom) || ''), ky: (x && x.ky_bao_cao) || '', p1n: xr ? xr.p1n : null, pv: dg.pb_phan_vi };
  }
  const quy = (F) => { const q = (F.bc && last(F.bc.quy)) || F.ky || ''; const t = /^Q(\d)/.exec(q); return t ? 'quý ' + t[1] : 'quý gần nhất'; };

  /* --- đầu trang --- */
  const nHead = el('div', 'atl-card atl-wide hs3-head'); nHead.id = 'hs3-head';
  const hdL = el('div'), hdR = el('div', 'hs3-hr'), hdTop = el('div', 'hs3-top'), hdMa = el('span', 'hs3-ma'), hdG = el('span', 'hs3-gia'), hdP = el('b'), hdT = el('span', 'hs2-mu'), hdN = el('div', 'hs3-nh'), hdV = el('div', 'hs3-kl'), hdB = el('div', 'hs3-bt'), hdSk = el('div');
  const hdNH = el('div', 'hs3-kl u'); hdNH.hidden = true;
  hdTop.append(hdMa, hdG, hdP, hdT); hdL.append(hdTop, hdN, hdSk); hdR.append(hdNH, hdV, hdB); nHead.append(hdL, hdR);
  function drawHead(F) {
    hdMa.textContent = F.m; const g = ($('hs-gia') || {}).textContent, p = (($('hs-p1') || {}).textContent || '').split('%')[0].trim();
    hdG.textContent = (g || px2(F.P / 1000)).replace('.', ','); hdP.textContent = p ? p.replace('.', ',') + '%' : ''; hdP.className = /^[−-]/.test(p) ? 'hs2-dn' : 'hs2-up';
    tk.replaceChildren(document.createTextNode(F.m), el('small', hdP.className, hdG.textContent + ' ' + hdP.textContent));   tk.dataset.m = F.m;   /* thanh trên dùng đúng giá của thẻ */
    hdT.textContent = [F.r.ten, F.xr ? 'hạng ' + F.xr.hang + '/' + F.xr.so_ma_nhom + ' ngành ' + F.xr.nhom : ''].filter(Boolean).join(' · ');
    const L = [], T = (v) => v === true || v === 'true', c = F.P / 1000, a50 = +F.r.ma50 ? c > +F.r.ma50 : null, a200 = +F.r.ma200 ? c > +F.r.ma200 : null;
    if (a50 != null && a200 != null) L.push(a50 === a200 ? [(a50 ? 'Trên' : 'Dưới') + ' MA50 và MA200', a50 ? 1 : -1] : a50 ? ['Trên MA50, dưới MA200', 0] : ['Dưới MA50, trên MA200', 0]);
    else if (a50 != null) L.push([(a50 ? 'Trên' : 'Dưới') + ' MA50', a50 ? 1 : -1]);
    if (F.xr && F.xr.rs60 != null) L.push(['Sức mạnh giá ' + n1(F.xr.rs60, 0) + '/100', F.xr.rs60 >= 70 ? 1 : F.xr.rs60 < 40 ? -1 : 0]);
    if (F.ln != null) L.push(F.ln < 0 ? ['Lỗ ' + quy(F), -1] : F.ln0 != null && F.ln0 <= 0 ? ['Có lãi trở lại', 1] : F.gln != null ? ['Lãi quý ' + (Math.abs(F.gln) < 1 ? 'đi ngang' : sg(F.gln, 0) + '%'), F.gln >= 10 ? 1 : F.gln <= -10 ? -1 : 0] : null);
    const n = F.nnA.length; if (n >= 8 && Math.max(F.ban, F.mua) >= n * 0.6 && Math.abs(F.nn) >= 1) L.push(F.ban > F.mua ? ['Khối ngoại bán ' + F.ban + '/' + n + ' phiên', F.nn < 0 ? -1 : 0] : ['Khối ngoại mua ' + F.mua + '/' + n + ' phiên', F.nn > 0 ? 1 : 0]);
    hdN.replaceChildren(...L.filter(Boolean).map(([t, s]) => el('span', s > 0 ? 'u' : s < 0 ? 'd' : '', t)));
    const k = ketLuan(F); hdV.textContent = k[0]; hdV.className = 'hs3-kl ' + (k[1] > 0 ? 'u' : k[1] < 0 ? 'd' : 'w'); hdV.title = (F.H && F.H.why) || ''; hdV.hidden = !k[0];
    /* lệnh ngắn hạn đang có thì ghi riêng, để không hiểu nhầm với kết luận trung, dài hạn */
    const lenh = (dd('hom_nay') || []).filter((x) => x.ma === F.m), nh = lenh.some((x) => x.loai === 'ĐANG GIỮ') ? 'đang giữ' : lenh.some((x) => x.loai === 'MUA') ? 'có tín hiệu mua' + (String(((dd('che_do_bao') || [])[0] || {}).giua_phien) === 'true' ? ' tạm thời' : '') : '';
    const xh = !nh && (dd('lenh_dai') || []).some((x) => x.ma === F.m && x.trang_thai === 'Đang giữ');
    hdNH.hidden = !nh && !xh; hdNH.textContent = xh ? 'Theo xu hướng: đang giữ' : 'Ngắn hạn: ' + nh; if (nh && k[0]) hdV.textContent = 'Trung, dài hạn: ' + k[0].charAt(0).toLowerCase() + k[0].slice(1);
  }
  /* cùng một nguồn với Kế hoạch theo mùa và báo cáo PDF */
  function ketLuan(F) {
    const H = F.H; if (!H) return ['', 0];
    const M = { 'MUA CÓ ĐIỀU KIỆN': ['Mua có điều kiện', 1], 'THĂM DÒ': ['Mua phần nhỏ', 1], 'GIAO DỊCH THEO XU HƯỚNG': ['Giao dịch theo xu hướng', 0], 'NẮM GIỮ': ['Nắm giữ', 0], 'CHỐT LỜI DẦN': ['Chốt lời dần', 0] };
    if ((H.rec === 'MUA CÓ ĐIỀU KIỆN' || H.rec === 'GIAO DỊCH THEO XU HƯỚNG') && +F.r.ma50 && F.P / 1000 < +F.r.ma50) return ['Chờ giá vượt MA50', 0];   /* giá trong phiên đã xuống dưới MA50 */
    if (M[H.rec]) return M[H.rec];
    return (H.val || H.gro) && !H.trap && !H.red ? [F.r.ma50 && F.P / 1000 < +F.r.ma50 ? 'Chờ giá vượt MA50' : 'Chờ giá xác nhận', 0] : ['Đứng ngoài', -1];
  }

  /* --- hộp biểu đồ 12 quý: mở khi bấm ô ở dải trên hoặc Chỉ số cơ bản --- */
  const qBg = el('div', 'hs3-qb'), qBox = el('div', 'hs3-q'); qBg.hidden = true; qBox.setAttribute('role', 'dialog'); qBox.setAttribute('aria-modal', 'true'); qBg.appendChild(qBox); document.body.appendChild(qBg); let qBack = null;
  const qClose = () => { if (qBg.hidden) return; qBg.hidden = true; if (qBack && qBack.isConnected) qBack.focus(); };
  qBg.addEventListener('click', (e) => { if (e.target === qBg) qClose(); }); document.addEventListener('keydown', (e) => { if (e.key === 'Escape') qClose(); });
  const coBd = (o) => !!o && Array.isArray(o.v) && o.v.filter((v) => v != null).length >= 4;
  /* o = {ten, q: nhãn quý, v, v2, n1, n2, dv, dec, line: mảng đường so sánh, nl: tên đường, tip} */
  function openQ(o, from) {
    qBack = from; const F = FX, m = Math.min(12, o.v.length), v = o.v.slice(-m), v2 = o.v2 ? o.v2.slice(-m) : null, ln = o.line ? o.line.slice(-m) : null, qs = (o.q || (F.bc && F.bc.quy) || (F.x.xu_huong || {}).quy || []).slice(-m), dec = o.dec == null ? 1 : o.dec, f = (x) => x == null ? '—' : (x < 0 ? '−' : '') + n1(Math.abs(x), dec);
    const ok = v.filter((x) => x != null), c = v[m - 1], p = m > 4 ? v[m - 5] : null, tb = ok.reduce((t, x) => t + x, 0) / ok.length;
    const hd = el('div', 'hs2-hd'), h = el('h2', 'atl-h', F.m + ' · ' + o.ten), x = el('button', 'hs3-qx', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Đóng'); x.addEventListener('click', qClose); h.style.margin = '0'; hd.append(h, x);
    const st = el('div', 'hs3-qs'); (v2 ? [[o.n1, c], ['cùng kỳ', p], [o.n2, v2[m - 1]], ['cùng kỳ', m > 4 ? v2[m - 5] : null]] : [['Hiện tại', c], ['Cùng kỳ', p], ['Bình quân ' + ok.length + ' quý', tb], ['Thấp – cao', null]]).forEach(([k, q], i) => { const d = el('div'); d.append(el('small', null, k), el('b', null, i === 3 && !v2 ? f(Math.min(...ok)) + ' – ' + f(Math.max(...ok)) + o.dv : q == null ? '—' : f(q) + o.dv)); st.appendChild(d); });
    const all = v.concat(v2 || [], ln || []).filter((q) => q != null), mx0 = Math.max(0, ...all), mn0 = Math.min(0, ...all), W = 760, T = 34, Hh = 210, r = (mx0 - mn0) || 1, Y = (q) => T + (mx0 - q) / r * Hh, w = W / m, S = vsv('svg', { viewBox: '0 0 ' + W + ' 290', width: '100%', role: 'img', 'aria-label': o.ten + ' ' + m + ' quý' });
    const BL = 'var(--hs2-acc)', GR = 'var(--color-fg-muted)';
    const bar = (q, bx, bw, col, t) => { if (q == null) return; const e = vsv('rect', { x: bx, y: Math.min(Y(q), Y(0)), width: bw, height: Math.max(1, Math.abs(Y(q) - Y(0))), rx: 2, fill: col }); e.appendChild(vsv('title', {}, t)); S.appendChild(e); };
    v.forEach((q, i) => { const bx = i * w, t = (qs[i] || '') + ' · ';
      if (v2) { bar(q, bx + w * 0.12, w * 0.37, BL, t + o.n1 + ' ' + f(q) + o.dv); bar(v2[i], bx + w * 0.51, w * 0.37, GR, t + o.n2 + ' ' + f(v2[i]) + o.dv); }
      else { bar(q, bx + w * 0.17, w * 0.66, q < 0 ? R_C : i === m - 1 ? BL : GR, t + f(q) + o.dv); if (q != null) S.appendChild(vsv('text', { x: bx + w / 2, y: q < 0 ? Y(q) + 14 : Y(q) - 6, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': i === m - 1 ? 700 : 400, fill: 'var(--color-fg)' }, f(q))); }
      S.appendChild(vsv('text', { x: bx + w / 2, y: 284, 'text-anchor': 'middle', 'font-size': 11.5, fill: GR }, qs[i] || '')); });
    S.appendChild(vsv('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), stroke: 'var(--color-border-line)' }));
    if (ln) { const pt = ln.map((q, i) => q == null ? null : [i * w + w / 2, Y(q)]).filter(Boolean); S.appendChild(vsv('polyline', { points: pt.map((q) => q.map((z) => z.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: W_, 'stroke-width': 2.2, 'stroke-dasharray': '6 4' })); }
    const lg = el('div', 'hs3-ql'), li = (col, t) => { const q = el('span'), i = el('i'); i.style.background = col; q.append(i, document.createTextNode(t)); lg.appendChild(q); }; if (v2) { li(BL, o.n1); li(GR, o.n2); } if (ln) { li(BL, F.m); li(W_, o.nl); }
    const ft = el('div', 'hs3-qf'); ft.appendChild(el('span', 'hs2-mu', o.tip || '')); const go = el('button', null, 'Mở tab Tài chính →'); go.type = 'button'; go.addEventListener('click', () => { qClose(); showTab('tc', true); }); ft.appendChild(go);
    qBox.setAttribute('aria-label', o.ten); qBox.replaceChildren(hd, st, ...(lg.children.length ? [lg] : []), S, ft); qBg.hidden = false; x.focus();
  }
  const icBd = () => { const q = vsv('svg', { viewBox: '0 0 12 12', width: 11, height: 11, class: 'hs3-ic', 'aria-hidden': 'true' }); [[0, 7, 5], [4.5, 4, 8], [9, 1, 11]].forEach(([a, b, c]) => q.appendChild(vsv('rect', { x: a, y: b, width: 3, height: c, fill: 'currentColor' }))); return q; };

  /* --- 6 ô --- */
  /* Mỗi ô trả lời một câu chưa có ở chỗ khác trong trang: hướng giá · còn cách đỉnh bao xa · vào ra được không | rồi 3 ô riêng theo loại hình */
  const sumL = (a, n) => { const q = (a || []).slice(-n); return q.length === n && q.every((v) => v != null) ? q.reduce((t, v) => t + v, 0) : null; };
  function rowOf(F, k, f) { const d = F.bc && F.bc.bang[k] && F.bc.bang[k].dong.find((q) => q.f === f); return d ? d.q : null; }
  function drawStrip() {
    const F = FX; if (!F) { nStrip.hidden = true; return; } nStrip.hidden = false;
    const I = [], add = (k, v, d, t, go, tip, bd) => { const co = coBd(bd), b = sItem(k, v, d, t > 0 ? G_ : t < 0 ? R_C : W_, false, co ? null : go); if (co) { b.addEventListener('click', () => openQ(Object.assign({ ten: k, tip: tip || '' }, bd), b)); b.querySelector('.k').appendChild(icBd()); } b.querySelector('.v').className = 'v ' + (t > 0 ? 'hs2-up' : t < 0 ? 'hs2-dn' : ''); if (tip) b.title = tip; I.push(b); };
    if (F.K) { const t = /^(\d+)\/(\d+)/.exec(F.K.dong) || [0, 0, 3]; add('Xu hướng', t[1] + '/' + t[2], 'góc nhìn nghiêng tăng', +t[1] >= 2 ? 1 : +t[1] === 0 ? -1 : 0, 'kt', 'Minervini, Wyckoff, Triền Luận'); }
    const hi = F.x && F.x.cao_1n, lo = F.x && F.x.thap_1n;
    if (hi > 0) { const d = Math.min(0, (F.P / hi - 1) * 100), u = lo > 0 ? (F.P / lo - 1) * 100 : null; add('So với đỉnh 1 năm', d > -0.5 ? 'Tại đỉnh' : sg(d, 0) + '%', u == null ? 'đỉnh ' + n1(hi, 0) + 'đ' : u <= 1 ? 'đang ở đáy 1 năm' : 'cao hơn đáy 1 năm ' + n1(u, 0) + '%', d >= -10 ? 1 : d <= -30 ? -1 : 0, 'kt'); }
    { const g = (dd('gia_ngay') || []).filter((q) => q.ma === F.m && q.gt != null).map((q) => +q.gt), g2 = F.xr && F.xr.gtgd20 != null ? +F.xr.gtgd20 : g.length >= 20 ? sumL(g, 20) / 20 : null, a = sumL(g, 10), b = sumL(g, 60), r = a && b ? a / 10 / (b / 60) * 100 : null; if (g2 != null) add('Thanh khoản mỗi phiên', n1(g2, g2 < 10 ? 1 : 0) + ' tỷ', r == null ? 'bình quân 20 phiên' : '10 phiên bằng ' + n1(r, 0) + '% TB 60 phiên', g2 < 10 ? -1 : g2 >= 50 ? 1 : 0, 'kt'); }
    const chuKy = () => { const a = F.S.ln4 && F.S.ln4.v.filter((v) => v != null); if (!a || a.length < 8) return; const bd = { ten: 'Lãi 4 quý cộng dồn', v: F.S.ln4.v, dv: ' tỷ', dec: 0 }, mx = Math.max(...a), v = last(a); if (!(mx > 0)) { add('Lãi 4 quý so đỉnh 3 năm', 'Đang lỗ', 'lỗ ' + n1(-v, 0) + ' tỷ', -1, 'tc', '', bd); return; } const q = v / mx * 100, ck = F.dg.v2 && F.dg.v2.loai_ln === 'chu_ky'; add('Lãi 4 quý so đỉnh 3 năm', v < 0 ? 'Đang lỗ' : n1(q, 0) + '%', q >= 99.5 ? (ck ? 'đỉnh, ngành theo chu kỳ' : 'cao nhất 3 năm') : 'đỉnh ' + n1(mx, 0) + ' tỷ', q >= 90 ? (ck ? 0 : 1) : q < 60 ? -1 : 0, 'tc', 'Lợi nhuận 4 quý cộng dồn', bd); };
    if (F.dn) {
      chuKy();
      const E = rowOf(F, 0, '_ebit'), L = rowOf(F, 0, 'isa8'), e4 = sumL(E, 4), l4 = sumL(L, 4);
      if (e4 != null && l4 != null) { const l = -l4; if (l < Math.max(1, Math.abs(e4) * 0.005)) add('Khả năng trả lãi vay', 'Không lo', 'gần như không có lãi vay', 1, 'tc'); else { const q = e4 / l, l1 = -last(L), q1 = l1 > 0 ? last(E) / l1 : null; add('Khả năng trả lãi vay', n1(q, 1) + ' lần', q1 == null ? 'lợi nhuận hoạt động / lãi vay' : 'riêng ' + quy(F) + ': ' + n1(q1, 1) + ' lần', q < 1.5 || (q1 != null && q1 < 1) ? -1 : q >= 4 ? 1 : 0, 'tc', 'Lợi nhuận hoạt động / chi phí lãi vay, từng quý', { ten: 'Khả năng trả lãi vay theo quý', v: E.map((z, i) => z == null || !(L[i] < 0) ? null : z / -L[i]), dv: ' lần', dec: 1 }); } }
      const tv = F.S.tien_vay; if (tv && last(tv.v) != null) { const a = last(tv.v), b = last(tv.v2 || []); if (!(b > 0)) add('Tiền / nợ vay', 'Không vay', 'tiền ' + n1(a, 0) + ' tỷ', 1, 'tc'); else { const q = a / b; add('Tiền / nợ vay', n1(q, 2) + ' lần', q >= 1 ? 'tiền nhiều hơn nợ vay' : 'nợ vay ' + n1(b, 0) + ' tỷ', q >= 1 ? 1 : q < 0.3 ? -1 : 0, 'tc', '', { ten: 'Tiền và nợ vay', v: tv.v, v2: tv.v2, n1: 'Tiền và đầu tư ngắn hạn', n2: 'Nợ vay', dv: ' tỷ', dec: 0 }); } }
    } else if (F.bank) {
      /* chuỗi nợ: sắp xấu (nhóm 2) -> vừa xấu (hình thành mới) -> đã có đệm bao nhiêu; hạng và mức giữa ngành từ ho_so_nganh.json */
      const N = NGJ && NGJ.ngan_hang, nb = N && N[F.m], L = nb && last(nb.clts), tb = (N && N._tb) || {}, NQ = {}; ((((NGJ || {}).nhom || {})['Ngân hàng'] || {}).quy || []).forEach((q) => { NQ[q.k] = q; });
      const cl = (k, ten, dec, tip) => { const v = L ? L[k] : null; if (v == null) return; const h = nb.hang && nb.hang[k]; add(ten, n1(v, dec) + '%', (h ? 'hạng ' + h[0] + '/' + h[1] : '') + (tb[k] != null ? (h ? ' · ' : '') + 'giữa ngành ' + n1(tb[k], dec) + '%' : ''), h ? (h[0] <= h[1] * 0.33 ? 1 : h[0] > h[1] * 0.67 ? -1 : 0) : 0, 'tc', tip, { q: nb.clts.map((c) => 'Q' + c.k.charAt(5) + '/' + c.k.slice(2, 4)), v: nb.clts.map((c) => c[k]), dv: '%', dec, line: nb.clts.map((c) => (NQ[c.k] || {})[k] == null ? null : NQ[c.k][k]), nl: 'Toàn ngành ngân hàng' }); };
      cl('g2p', 'Nợ nhóm 2', 2, 'Nợ quá hạn 10–90 ngày / dư nợ: nguồn nợ xấu sắp tới'); cl('form', 'Nợ xấu mới trong quý', 2, 'Ước tính: (thay đổi nợ xấu + nợ đã xóa) / dư nợ đầu quý'); cl('cov', 'Bộ đệm dự phòng', 0, 'Quỹ dự phòng / nợ xấu. Dưới 100% là còn phải trích thêm');
      if (!L) { if (F.v('npl') != null) add('Nợ xấu', n1(F.v('npl'), 2) + '%', 'cùng kỳ ' + n1(F.v('npl', 4), 2) + '%', 0, 'tc'); if (F.v('baophu') != null) add('Bộ đệm dự phòng', n1(F.v('baophu'), 0) + '%', 'dự phòng / nợ xấu', F.v('baophu') >= 100 ? 1 : -1, 'tc'); }
    } else {
      const cv = rowOf(F, 1, 'bss215'), vc = rowOf(F, 1, 'bsa78'), lai = rowOf(F, 0, 'iss115'), lo_ = rowOf(F, 0, 'iss124');
      if (F.loai === 'chung_khoan' && cv && vc) {
        const q = last(cv) / last(vc) * 100, g = gRow(last(cv), cv[cv.length - 5]); add('Cho vay ký quỹ / vốn', n1(q, 0) + '%', 'dư nợ ' + (g == null ? n1(last(cv), 0) + ' tỷ' : sg(g, 0) + '% cùng kỳ') + ' · trần 200%', q > 160 ? -1 : g != null && g > 0 && q >= 60 ? 1 : 0, 'tc', 'Dư nợ gồm cả ứng trước tiền bán. Nguồn lãi đều nhất; gần trần 200% vốn thì muốn tăng phải gọi thêm vốn', { v: tiSo(cv, vc, 100), dv: '%', dec: 0 });
        if (lai && lo_) { const r = (k) => { const a = lai[lai.length - 1 - k], b = lo_[lo_.length - 1 - k]; return a == null || b == null ? null : a + b; }, a = r(0), b = r(4); if (a != null) add('Tự doanh lãi ròng quý', tyV(a), 'cùng kỳ ' + (b == null ? '—' : tyV(b)), a < 0 ? -1 : b != null && a > b ? 1 : 0, 'tc', 'Lãi trừ lỗ tài sản FVTPL, gồm cả đánh giá lại chưa bán', { v: lai.map((z, i) => z == null || lo_[i] == null ? null : z + lo_[i]), dv: ' tỷ', dec: 0 }); }
        chuKy();
      } else if (F.loai === 'bao_hiem' && rowOf(F, 0, 'isi97') && rowOf(F, 0, 'isi100')) {
        const a = rowOf(F, 0, 'isi97'), b = rowOf(F, 0, 'isi100'), o = (k, q, tip) => { const x = last(q), y = q[q.length - 5]; if (x != null) add(k, tyV(x), 'cùng kỳ ' + (y == null ? '—' : tyV(y)), x < 0 ? -1 : y != null && x > y ? 1 : 0, 'tc', tip, { v: q, dv: ' tỷ', dec: 0 }); };
        o('Lãi từ bảo hiểm quý', a, 'Phí thu trừ bồi thường, dự phòng và chi phí quản lý. Âm là đang bù bằng lãi đầu tư'); o('Lãi từ đầu tư quý', b, 'Lãi tiền gửi, trái phiếu, cổ phiếu. Nhạy với lãi suất'); chuKy();
      } else { chuKy(); if (F.v('de') != null) add('Nợ / vốn chủ', n1(F.v('de'), 2) + ' lần', 'cùng kỳ ' + n1(F.v('de', 4), 2), 0, 'tc', '', { v: F.S.de.v, dv: ' lần', dec: 2 }); if (F.v('br') != null) add('Biên lợi nhuận ròng', n1(F.v('br'), 1) + '%', 'cùng kỳ ' + n1(F.v('br', 4), 1) + '%', 0, 'tc', '', { v: F.S.br.v, dv: '%', dec: 1 }); }
    }
    nStrip.replaceChildren(...I);
  }

  /* --- nhận định: tiêu đề mỗi ý là câu trả lời, câu sau là bằng chứng --- */
  function nhanDinh(F) {
    const roe = F.roe, kem = roe != null && (roe < 8 || (F.tk && roe < F.tk)), tot = roe >= 15, pv = F.pv, re = pv != null && pv <= 25, dat = pv != null && pv >= 75;
    const tang = F.ln > 0 && (F.gln >= 10 || (F.ln0 != null && F.ln0 <= 0)), giam = F.ln != null && (F.ln < 0 || F.gln <= -10), len = F.H && F.H.act === 'mua', lo4 = F.ln4 != null && F.ln4 < 0;
    const med = F.dg.pb_trung_vi, ck_ = F.dg.v2 && F.dg.v2.loai_ln === 'chu_ky', q = quy(F), Q = q.replace(/^q/, 'Q');
    const cao = !!(F.dg.v2 && F.dg.v2.gia_tb && F.P > F.dg.v2.gia_tb);   /* rẻ so với lịch sử nhưng vẫn trên giá hợp lý */
    const tg = (v) => Math.abs(v) < 1 ? 'đi ngang' : (v > 0 ? 'tăng ' : 'giảm ') + n1(Math.abs(v), 0) + '%';
    const lai = F.ln < 0 ? 'lỗ ' + n1(-F.ln, 0) + ' tỷ' : F.gln != null ? 'lãi ' + tg(F.gln) : 'có lãi trở lại';
    const hl_ = F.dg.v2 && F.dg.v2.gia_tb, lech = hl_ > 0 ? F.P / hl_ - 1 : null;   /* lệch xa giá hợp lý thì câu chính phải nói theo giá hợp lý */
    let head;
    if (lo4) head = '4 quý gần nhất đang lỗ: ' + (len ? 'giá tăng là đặt cược vào hồi phục.' : 'chưa có lý do để mua.');
    else if (lech != null && lech > 0.3 && !(re && kem) && !giam) head = (tang || tot ? 'Kinh doanh tốt nhưng giá cao hơn nhiều so với giá hợp lý: ' : 'Giá cao hơn nhiều so với giá hợp lý: ') + (len ? 'chỉ giữ theo xu hướng, không mua đuổi.' : F.H && F.H.rec === 'THĂM DÒ' ? 'chỉ nên mua phần nhỏ.' : 'chưa phải lúc mua.');
    else if (lech != null && lech < -0.3 && !re && !kem && !giam) head = (tang || tot ? 'Kinh doanh tốt, giá thấp hơn nhiều so với giá hợp lý: ' : 'Giá thấp hơn nhiều so với giá hợp lý: ') + (len ? 'xu hướng giá đang thuận.' : 'đáng theo dõi, chờ giá xác nhận.');
    else if (re && lech > 0) head = 'Rẻ hơn thường lệ nhưng vẫn cao hơn giá hợp lý: ' + (len ? 'chỉ giao dịch theo xu hướng.' : 'chưa phải lúc mua.');
    else if (dat && !kem && !giam && lech != null && lech <= -0.2) head = 'Đắt hơn thường lệ nhưng giá đang trong vùng mua: ' + (len ? 'xu hướng giá đang thuận.' : 'chờ xu hướng giá.');
    else if (re && kem) head = 'Giá rẻ nhưng vốn sinh lời thấp: ' + (len ? 'giá đang đi trước lợi nhuận.' : 'chưa cần mua sớm.');
    else if (re && giam) head = 'Rẻ hơn thường lệ nhưng lãi đang giảm: ' + (len ? 'giá hồi trước, lợi nhuận chưa theo.' : 'chờ lãi quý ngừng giảm.');
    else if (re && (tot || tang)) head = (tang ? 'Lãi tăng mà giá vẫn rẻ' : 'Sinh lời tốt mà giá vẫn rẻ') + (len ? ', xu hướng giá đã xác nhận: đáng ưu tiên.' : ': đáng theo dõi, chờ giá xác nhận.');
    else if (dat && giam) head = 'Giá cao trong khi lãi giảm: rủi ro nghiêng về phía giảm giá.';
    else if (dat && kem) head = 'Giá cao so với khả năng sinh lời: thị trường đang trả cho kỳ vọng.';
    else if (dat) head = 'Doanh nghiệp tốt nhưng giá không còn rẻ: ' + (len ? 'chỉ mua ở nhịp chỉnh.' : 'không cần vội.');
    else if (giam) head = 'Lãi giảm, giá chưa đủ rẻ để bù rủi ro.';
    else if (tang || tot) head = 'Kinh doanh tốt, giá ở mức trung bình: ' + (len ? 'xu hướng giá đang thuận.' : 'chờ xu hướng giá.');
    else head = 'Chưa có điểm nổi trội: ' + (len ? 'chỉ giao dịch theo xu hướng giá.' : 'ưu tiên mã có lợi thế rõ hơn.');

    /* 1. giá đang rẻ hay đắt, và vì sao */
    const A = [], tA = re ? (kem ? 'Rẻ vì vốn sinh lời thấp' : cao ? 'Rẻ hơn trước, nhưng vẫn cao hơn giá hợp lý' : giam ? 'Rẻ hơn thường lệ, nhưng lãi quý đang giảm' : 'Rẻ hơn thường lệ dù vẫn sinh lời tốt') : dat ? (kem ? 'Đắt so với mức sinh lời' : 'Đắt hơn thường lệ') : 'Giá quanh mức thường lệ';
    if (F.pb) A.push('Mỗi đồng vốn của công ty đang được mua với giá ' + n1(F.pb, 2) + ' đồng' + (med ? '; 5 năm qua thường là ' + n1(med, 2) + ' đồng' : '') + ' (P/B).');
    if (roe != null) A.push(roe < 0 ? 'Vốn đang lỗ, nên giá khó lên bền khi công ty chưa có lãi.' : 'Một năm, 100 đồng vốn làm ra ' + n1(roe, 1) + ' đồng lãi (ROE)' + (kem ? (F.tk && roe < F.tk ? ', thấp hơn gửi tiết kiệm (' + n1(F.tk, 1) + ' đồng)' : '') + (dat ? '. Giá đang đi trước khả năng sinh lời rất xa.' : '. ROE phải tăng thì giá mới có cơ sở lên bền.') : '.'));
    if (F.p1n != null && F.gln4 != null && F.ln40 > 0 && F.ln4 > 0 && Math.abs(F.p1n) >= 8) {
      const p = F.p1n, e = F.gln4, k = ((1 + p / 100) / (1 + e / 100) - 1) * 100, t = 'Một năm qua giá ' + tg(p) + ', lãi ' + tg(e);
      A.push(t + (Math.abs(k) <= 12 ? ': giá đi sát kết quả kinh doanh.' : p < 0 && e >= 0 ? (giam ? '. Có vẻ thị trường đang nhìn về phía trước: riêng ' + q + ' ' + lai + '.' : ck_ ? '. Có vẻ thị trường chưa tin mức lãi này giữ được, vì ngành lên xuống theo chu kỳ.' : ': giá giảm vì nhà đầu tư trả thấp hơn trước cho cùng một đồng lãi.') : p < 0 && k < 0 ? ': giá giảm mạnh hơn lãi, thị trường đang lo tin xấu hơn.' : p < 0 ? ': giá giảm ít hơn lãi, nên tính theo lãi thì cổ phiếu đắt lên.' : e < 0 ? ': giá tăng dù lãi giảm, tức là đang trả trước cho kỳ vọng hồi phục.' : k > 0 ? ': giá chạy trước, lãi phải tăng tiếp mới giữ được giá này.' : ': lãi tăng nhanh hơn giá, nên cổ phiếu rẻ đi dù giá tăng.'));
    }

    /* 2. lãi đến từ đâu, mất ở đâu */
    const B = []; let tB = 'Kết quả ' + q;
    const db = F.bg != null && F.bg0 != null ? F.bg - F.bg0 : null, gd = F.gdt, W = F.loai === 'chung_khoan' ? 'doanh thu' : TEN_DN[F.loai] || 'doanh thu';
    const bgT = db == null ? '' : 'Bán 100 đồng còn ' + n1(F.bg, 0) + ' đồng lãi gộp, cùng kỳ ' + n1(F.bg0, 0) + ' đồng.', dtT = Q + ' doanh thu ' + (gd != null ? tg(gd) : '') + ', ' + lai + '.';
    if (F.dn && gd != null && F.ln != null) {
      B.push(dtT); if (bgT) B.push(bgT);
      if (giam) {
        const x = F.ln < 0 ? 'Lỗ' : 'Lãi giảm', m = db != null && db <= -3;
        if (gd <= -10 && m) tB = x + ' vì bán ít hơn và lãi gộp mỏng đi';
        else if (gd <= -10) tB = x + (F.bds ? ' vì bàn giao ít hơn' : ' vì bán được ít hơn');
        else if (m) { tB = x + ' vì lãi gộp mỏng đi'; B.push('Giá vốn tăng hoặc phải giảm giá bán.'); }
        else { tB = x + ' không phải do bán hàng'; B.push('Cần xem lãi vay, chi phí bán hàng và thu nhập khác.'); }
      } else if (tang) {
        if (gd <= -10) { tB = 'Lãi tăng dù doanh thu giảm'; B.push('Cần xem có thay đổi công ty con hoặc khoản thu bất thường không, trước khi coi là tăng trưởng bền.'); }
        else if (gd >= 10 && F.gln != null && gd >= F.gln * 0.5) tB = 'Lãi tăng nhờ bán được nhiều hơn';
        else if (db != null && db >= 1.5) { tB = 'Lãi tăng nhờ lãi gộp dày hơn'; B.push('Cần thêm một quý nữa để biết có bền không.'); }
        else { tB = 'Lãi tăng, phần lớn không từ doanh thu'; B.push('Phần còn lại đến từ chi phí hoặc thu nhập khác.'); }
        if (ck_) B.push('Ngành lên xuống theo chu kỳ, nên P/E thấp lúc lãi cao chưa chắc là rẻ.');
      }
    } else if (F.bank) {
      const nm = F.v('nim'), nm0 = F.v('nim', 4), np = F.v('npl'), np0 = F.v('npl', 4), bp = F.v('baophu'), gap = gd != null && F.gln != null && gd - F.gln >= 15, dp = rowOf(F, 0, 'isb41'), a = dp ? -last(dp) : null, b = dp ? -dp[dp.length - 5] : null, doDp = gap && a > 0 && a > b * 1.3;
      if (gd != null && F.gln != null) { tB = doDp ? 'Thu nhập tăng, nhưng dự phòng cũng tăng mạnh' : gap ? 'Thu nhập tăng, chi phí giữ lại phần lãi' : giam ? 'Lãi giảm cùng thu nhập' : tang ? 'Lãi tăng cùng thu nhập' : tB; if (!gap && ((giam && gd > 0) || (tang && gd < 0))) tB = giam ? 'Lãi giảm dù thu nhập tăng' : 'Lãi tăng dù thu nhập giảm';
        B.push(Q + ' thu nhập ' + tg(gd) + ', ' + lai + (doDp ? ', vì dự phòng nợ xấu từ ' + n1(b, 0) + ' lên ' + n1(a, 0) + ' tỷ' : '') + '.'); }
      if (np != null && np0 != null) B.push('Nợ xấu ' + n1(np, 2) + '%, cùng kỳ ' + n1(np0, 2) + '%.');
      if (bp != null) B.push('100 đồng nợ xấu đã có ' + n1(bp, 0) + ' đồng dự phòng' + (bp >= 150 ? ': đệm dày, sau này có thể hoàn lại thành lãi.' : bp < 80 ? ': đệm mỏng, còn phải trích thêm.' : '.'));
      if (nm != null && nm0 != null && Math.abs(nm - nm0) >= 0.15) B.push('Lãi cho vay trừ lãi huy động (NIM) ' + (nm > nm0 ? 'tăng' : 'giảm') + ' từ ' + n1(nm0, 2) + '% ' + (nm > nm0 ? 'lên ' : 'xuống ') + n1(nm, 2) + '%.');
    } else if (F.loai === 'bao_hiem' && rowOf(F, 0, 'isi97') && rowOf(F, 0, 'isi100')) {
      const a = last(rowOf(F, 0, 'isi97')), b = last(rowOf(F, 0, 'isi100'));
      if (gd != null) B.push(Q + ' phí bảo hiểm ' + tg(gd) + '.');
      if (a < 0) { tB = 'Sống nhờ lãi đầu tư, không phải bán bảo hiểm'; B.push('Mảng bảo hiểm lỗ ' + n1(-a, 0) + ' tỷ, đầu tư lãi ' + n1(b, 0) + ' tỷ bù lại.', 'Vì vậy lợi nhuận phụ thuộc nhiều vào lãi suất.'); }
      else { tB = 'Có lãi ở cả bảo hiểm và đầu tư'; if (b < 0) tB = 'Bảo hiểm có lãi, đầu tư lỗ'; B.push('Bảo hiểm lãi ' + n1(a, 0) + ' tỷ, đầu tư ' + (b < 0 ? 'lỗ ' : 'lãi ') + n1(Math.abs(b), 0) + ' tỷ.'); }
    } else if (F.gln != null) {
      B.push(Q + (gd != null ? ' ' + W + ' ' + tg(gd) + ',' : '') + ' ' + lai + '.');
      if (F.loai === 'chung_khoan') { tB = giam ? 'Lãi giảm theo nhịp thị trường' : tang ? 'Lãi tăng theo nhịp thị trường' : tB; B.push('Nhóm này lãi nhờ giao dịch, cho vay ký quỹ và tự doanh, nên thị trường trầm thì lãi giảm theo.'); }
      if (roe != null && F.roe0 != null) B.push('ROE ' + n1(roe, 1) + '%, cùng kỳ ' + n1(F.roe0, 1) + '%.');
    }
    if (F.dn) {
      const cf = F.v('cfo_ln'), tv = F.S.tien_vay, a = tv ? last(tv.v) : null, b = tv && tv.v2 ? last(tv.v2) : null;
      if (cf != null && F.ln4 > 0 && cf < 0) B.push('4 quý lãi ' + n1(F.ln4, 0) + ' tỷ nhưng tiền từ kinh doanh âm ' + n1(-cf, 0) + ' tỷ' + (a != null && b > 0 ? a >= b ? '; bù lại, tiền đang có vẫn nhiều hơn nợ vay.' : ', nợ vay gấp ' + n1(b / a, 1) + ' lần tiền đang có.' : '.'));
      else if (cf != null && F.ln4 > 0 && cf >= F.ln4) B.push('Lãi có tiền thật: 4 quý lãi ' + n1(F.ln4, 0) + ' tỷ, tiền thu về ' + n1(cf, 0) + ' tỷ.');
      else if (cf != null && F.ln4 > 0 && cf < 0.6 * F.ln4) B.push('100 đồng lãi mới thu về ' + n1(cf / F.ln4 * 100, 0) + ' đồng tiền mặt: cần xem khách nợ và hàng tồn.');
    }

    /* 3. cần thấy gì */
    const C = [], c = F.P / 1000, lv = [['cận dưới vùng cân bằng', +F.r.tl_zd], ['MA50', +F.r.ma50], ['cận trên vùng cân bằng', +F.r.tl_zg], ['MA200', +F.r.ma200]].filter((z) => z[1] > c * 1.003).sort((x, y) => x[1] - y[1]);
    const cb = lo4 ? 'có lãi trở lại' : giam ? (F.gdt <= -10 ? 'doanh thu quý tăng lại so với cùng kỳ' : 'lãi quý ngừng giảm so với cùng kỳ') : kem ? 'ROE vượt ' + n1(Math.max(8, Math.ceil(F.tk || 8)), 0) + '%' : null;
    if (len) C.push(+F.r.ma50 && c < +F.r.ma50 ? 'Giá đã xuống dưới MA50 (' + px2(F.r.ma50) + '): đóng cửa dưới mốc này thì xu hướng tăng không còn, nên bán.' : 'Giữ khi giá còn trên MA50 (' + px2(F.r.ma50) + '). Đóng cửa dưới mốc này thì bán.');
    else {
      const up = lv.slice(0, 2).map((z) => px2(z[1]) + ' (' + z[0] + ')').join(', rồi ');
      if (cb || up) C.push('Tốt lên: ' + [cb, up ? 'giá đóng cửa trên ' + up : ''].filter(Boolean).join('; ') + '.');
      if (F.low20 && F.low20 <= c) C.push('Xấu đi: giá thủng ' + px2(F.low20) + ' (đáy 20 phiên).');
    }
    const z = F.nk ? Math.round(+F.nk.vung) : null, vz = z === 7 ? 2 : z, MU = { 1: 'Nghỉ đông', 2: 'Giáp hạt', 7: 'Đầu xuân', 3: 'Ra hoa', 4: 'Đầu hạ', 5: 'Đầu thu', 6: 'Cuối thu' }, rs = F.xr && F.xr.rs60;
    if (z && vz <= 4 && rs != null) C.push('Mùa ' + MU[z] + ' chỉ mua mã có sức mạnh giá trên 80 khi giá chỉnh sâu; ' + F.m + ' đang ' + n1(rs, 0) + (rs <= 80 ? ', chưa đạt.' : !+F.r.bb_duoi ? ', sức mạnh giá đạt.' : c > +F.r.bb_duoi ? ': sức mạnh giá đạt, nhưng giá chưa chỉnh đủ sâu.' : ': đạt cả hai.'));
    else if (vz >= 5) C.push('Mùa ' + MU[z] + ' không mở lệnh mới.');
    return { head, cols: [[tA, A], [tB, B.slice(0, 5)], [len ? 'Khi nào phải bán' : 'Cần thấy gì để đổi quan điểm', C]].filter((x) => x[1].length) };
  }
  /* cho báo cáo PDF: cùng câu chữ với trang */
  window.atlNhanDinh = (ma) => {
    if (ma !== CUR || window.__hsIdx) return null; const F = facts(); if (!F || !F.x) return null; const D = nhanDinh(F), ts = [];
    if (F.dn) {
      if (F.x.ev_ebit != null) ts.push(['EV/EBIT', n1(F.x.ev_ebit, 1) + ' lần']);
      const e4 = sumL(rowOf(F, 0, '_ebit'), 4), l4 = sumL(rowOf(F, 0, 'isa8'), 4); if (e4 != null && l4 != null) ts.push(['Khả năng trả lãi vay', -l4 < Math.max(1, Math.abs(e4) * 0.005) ? 'gần như không vay' : n1(e4 / -l4, 1) + ' lần']);
    }
    const a = F.S.ln4 && F.S.ln4.v.filter((v) => v != null); if (a && a.length >= 8 && Math.max(...a) > 0) ts.push(['Lãi 4 quý so đỉnh 3 năm', last(a) < 0 ? 'đang lỗ' : n1(last(a) / Math.max(...a) * 100, 0) + '%']);
    return { head: D.head, cols: D.cols, kl: ketLuan(F)[0], ts };
  };
  const nND = card('Nhận định'); nND.id = 'hs3-nd'; const ndB = nND.appendChild(el('div'));
  function drawND(F) {
    const D = F.x ? nhanDinh(F) : null; nND.hidden = !D; if (!D) return;
    const g = el('div', 'hs3-3'); D.cols.forEach(([t, a]) => { const d = el('div'); d.append(el('b', 'hs3-c', t), ...a.map((q) => el('p', null, q))); g.appendChild(d); });
    ndB.replaceChildren(el('p', 'hs3-hl', D.head), g);
  }

  /* --- tăng trưởng · khối ngoại · 8 chỉ số cơ bản --- */
  const nTT = card('Tăng trưởng so cùng kỳ'), nNN = card('Lãi và tiền thu về'), nCS = card('Chỉ số cơ bản'), row3 = el('div', 'atl-wide hs3-r3'); row3.append(nTT, nNN, nCS);
  let ttMode = store.get('atl-hs-tt') === 'y' ? 'y' : 'q'; const ttSeg = el('div', 'hs2-seg hs3-seg');
  [['q', 'Quý'], ['y', 'Năm']].forEach(([k, t]) => { const b = el('button', null, t); b.type = 'button'; b.dataset.k = k; b.addEventListener('click', () => { ttMode = k; store.set('atl-hs-tt', k); if (FX) drawTT(FX); }); ttSeg.appendChild(b); });
  { const h = nTT.querySelector('h2'), d = el('div', 'hs2-hd'); nTT.insertBefore(d, h); h.style.margin = '0'; d.append(h, ttSeg); }
  const ttB = nTT.appendChild(el('div', 'hs2-scroll')), nnB = nNN.appendChild(el('div')), csB = nCS.appendChild(el('div', 'hs3-cs'));
  function drawTT(F) {
    const ok = F.bc && F.lnR && F.dtR; nTT.hidden = !ok; if (!ok) return;
    const qy = ttMode === 'q', K = qy ? 'q' : 'y', H = qy ? F.bc.quy : F.bc.nam, st = qy ? 4 : 1, n = H.length, ix = [5, 4, 3, 2, 1].map((k) => n - k).filter((i) => i >= st);
    ttSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === ttMode)));
    const t = el('table', 'hs2-tb'), h = t.createTHead().insertRow(); h.appendChild(el('th', null, '')); ix.forEach((i) => h.appendChild(el('th', null, H[i])));
    const b = t.createTBody(), cell = (r, a, p) => { const c = r.insertCell(); let q = '—', k = ''; if (a != null && p != null) { if (p > 0 && a < 0) { q = 'lỗ'; k = 'hs2-dn'; } else if (p <= 0 && a > 0) { q = 'có lãi'; k = 'hs2-up'; } else if (p > 0) { const g = (a / p - 1) * 100; q = g > 999 ? '>10 lần' : Math.abs(g) < 0.5 ? '0%' : sg(g, 0) + '%'; k = Math.abs(g) < 0.5 ? '' : g > 0 ? 'hs2-up' : 'hs2-dn'; } else { q = 'lỗ'; k = 'hs2-dn'; } } c.textContent = q; c.className = k; };
    const dtN = F.bank ? 'Thu nhập' : F.loai === 'bao_hiem' ? 'Phí bảo hiểm' : 'Doanh thu';
    [['Lợi nhuận', F.lnR], [dtN, F.dtR]].forEach(([m, d]) => { const r = b.insertRow(); r.insertCell().textContent = m; ix.forEach((i) => cell(r, d[K][i], d[K][i - st])); });
    [['Lãi (tỷ)', F.lnR], [dtN + ' (tỷ)', F.dtR]].forEach(([m, d]) => { const r = b.insertRow(); r.insertCell().textContent = m; ix.forEach((i) => { r.insertCell().textContent = n1(d[K][i], 0); }); });
    ttB.replaceChildren(t);
  }
  /* 12 quý: doanh nghiệp = lãi 4 quý so với tiền kinh doanh 4 quý; ngân hàng = nợ xấu; còn lại = ROE */
  function drawNN(F) {
    const C = F.dn ? F.S.cfo_ln : F.bank ? F.S.npl : F.S.roe, h2 = nNN.querySelector('h2'); nNN.hidden = !C || C.v.filter((q) => q != null).length < 4; if (nNN.hidden) return;
    const two = F.dn && C.v2, a = C.v.slice(-12), b = two ? C.v2.slice(-12) : null, qs = ((F.x.xu_huong || {}).quy || []).slice(-a.length), dv = F.dn ? ' tỷ' : '%', dec = F.dn ? 0 : F.bank ? 2 : 1;
    h2.textContent = F.dn ? 'Lãi và tiền kinh doanh · 4 quý cộng dồn, tỷ' : F.bank ? 'Nợ xấu 12 quý · %' : 'ROE 12 quý · %';
    const all = a.concat(b || []).filter((q) => q != null), mx = Math.max(0, ...all), mn = Math.min(0, ...all), T = 112, Y = (q) => 26 + (mx - q) / ((mx - mn) || 1) * T, W = 430, w = W / a.length, S = vsv('svg', { viewBox: '0 0 ' + W + ' 166', width: '100%', role: 'img', 'aria-label': h2.textContent });
    const bar = (v, x, bw, col, t) => { if (v == null) return; const r = vsv('rect', { x, y: Math.min(Y(v), Y(0)), width: bw, height: Math.max(1, Math.abs(Y(v) - Y(0))), rx: 1.5, fill: col }); r.appendChild(vsv('title', {}, t + n1(v, dec) + dv)); S.appendChild(r); };
    const BL = 'var(--hs2-acc)', GR = 'var(--color-fg-muted)';
    a.forEach((v, i) => { const x = i * w; if (two) { bar(b[i], x + w * 0.12, w * 0.36, GR, (qs[i] || '') + ' · Lãi ' ); bar(v, x + w * 0.5, w * 0.36, v < 0 ? R_C : BL, (qs[i] || '') + ' · Tiền kinh doanh '); } else bar(v, x + w * 0.18, w * 0.64, i === a.length - 1 ? BL : GR, (qs[i] || '') + ' · '); });
    S.appendChild(vsv('line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), stroke: 'var(--color-border-line)' }));
    [0, a.length - 1].forEach((i) => S.appendChild(vsv('text', { x: i ? W : 0, y: 162, 'font-size': 11, 'text-anchor': i ? 'end' : 'start', fill: 'var(--color-fg-muted)' }, qs[i] || '')));
    if (two) { [[0, GR, 'Lãi ' + n1(last(b), 0)], [130, BL, 'Tiền kinh doanh ' + n1(last(a), 0).replace('-', '−')]].forEach(([x, c, t]) => S.append(vsv('rect', { x, y: 3, width: 10, height: 10, rx: 2, fill: c }), vsv('text', { x: x + 15, y: 12.5, 'font-size': 12, fill: 'var(--color-fg)' }, t))); }
    else S.appendChild(vsv('text', { x: W, y: 13, 'font-size': 13, 'font-weight': 700, 'text-anchor': 'end', fill: 'var(--color-fg)' }, n1(last(a), dec) + '%'));
    nnB.replaceChildren(S);
  }
  /* 8 ô chọn từ Xu hướng 12 quý, bỏ các ô đã nằm ở dải trên; [id, tên, đơn vị, chiều tốt: 1 cao · -1 thấp · 0 không chấm] */
  const CS = {
    doanh_nghiep: [['ev', 'EV/EBIT', '', 0], ['eps', 'EPS 4 quý', 'đ', 1], ['roe', 'ROE', '%', 1], ['roic', 'ROIC', '%', 1], ['bg', 'Biên gộp', '%', 1], ['br', 'Biên ròng', '%', 1], ['fcf', 'Tiền tự do', ' tỷ', 1], ['ngay', 'Ngày tồn, thu', '', -1]],
    ngan_hang: [['roe', 'ROE', '%', 1], ['nim', 'NIM', '%', 1], ['casa', 'CASA', '%', 1], ['cir', 'CIR', '%', -1], ['td', 'Tín dụng 1 năm', '%', 1], ['ldr', 'LDR', '%', 0], ['von', 'Vốn/tài sản', '%', 1], ['eps', 'EPS 4 quý', 'đ', 1]],
    chung_khoan: [['eps', 'EPS 4 quý', 'đ', 1], ['roa', 'ROA', '%', 1], ['lcv', 'LS cho vay', '%', 1], ['bmg', 'Biên môi giới', '%', 1], ['br', 'Biên ròng', '%', 1], ['tdv', 'Tự doanh/vốn', '%', 0], ['de', 'Nợ/vốn chủ', '', 0], ['cpql', 'CP quản lý/DT', '%', -1]],
    bao_hiem: [['eps', 'EPS 4 quý', 'đ', 1], ['bvps', 'Sổ sách', 'đ', 1], ['roa', 'ROA', '%', 1], ['br', 'Biên ròng', '%', 1], ['pbh', 'Phí BH cùng kỳ', '%', 1], ['lsdt', 'Lợi suất đầu tư', '%', 1], ['dtv', 'Đầu tư/vốn', ' lần', 0], ['cpbh', 'CP quản lý/phí', '%', -1]],
    khac: [['eps', 'EPS 4 quý', 'đ', 1], ['bvps', 'Sổ sách', 'đ', 1], ['roa', 'ROA', '%', 1], ['br', 'Biên ròng', '%', 1]]
  };
  const tiSo = (a, b, k) => a && b ? a.map((v, i) => v == null || !(b[i] > 0) ? null : v / b[i] * k) : null;
  function drawCS(F) {
    const out = [];
    (CS[F.loai] || CS.khac).forEach(([id, ten, dv, h]) => {
      if (out.length >= 8) return; let a = F.S[id] && F.S[id].v, v = last(a), ph = '';
      const bs = (f) => rowOf(F, 1, f); if (id === 'von') a = tiSo(bs('bsa78'), bs('bsa53'), 100); if (id === 'td') { const q = bs('bsb104'); a = q ? q.map((v, i) => i < 4 ? null : gRow(v, q[i - 4])) : null; }
      if (id === 'lcv') { const q = rowOf(F, 0, 'iss120'), d = bs('bss215'); a = q && d ? q.map((v, i) => i && v != null && d[i] > 0 && d[i - 1] > 0 ? v * 4 / ((d[i] + d[i - 1]) / 2) * 100 : null) : null; }
      if (F.loai === 'bao_hiem') { const ph = rowOf(F, 0, 'isi105'), i1 = bs('bsa5'), i2 = bs('bsa43'), dt_ = i1 && i2 ? i1.map((v, i) => v == null || i2[i] == null ? null : v + i2[i]) : null, tc = rowOf(F, 0, 'isi100');
        if (id === 'pbh') a = ph ? ph.map((v, i) => i < 4 ? null : gRow(v, ph[i - 4])) : null; if (id === 'cpbh') a = tiSo(rowOf(F, 0, 'isa10'), ph, -100); if (id === 'dtv') a = tiSo(dt_, bs('bsa78'), 1);
        if (id === 'lsdt') a = tc && dt_ ? tc.map((v, i) => i && v != null && dt_[i] > 0 && dt_[i - 1] > 0 ? v * 4 / ((dt_[i] + dt_[i - 1]) / 2) * 100 : null) : null; }
      if (id === 'bmg') { const q = rowOf(F, 0, 'iss42'), d = rowOf(F, 0, 'iss133'); a = q && d ? q.map((v, i) => v > 0 && d[i] != null ? (v + d[i]) / v * 100 : null) : null; } if (id === 'tdv') a = tiSo(bs('bsa6'), bs('bsa78'), 100); if (id === 'cpql') a = tiSo(rowOf(F, 0, 'isa10'), rowOf(F, 0, 'isa1'), -100); v = last(a);
      if (id === 'ev') { v = F.x && F.x.ev_ebit; const zz = TT ? peers(F.m).list.filter((q) => q.ma !== F.m).map((q) => TT[q.ma] && TT[q.ma].ss && TT[q.ma].ss.ev_ebit).filter((q) => q > 0) : [], z = zz.length >= 3 ? med(zz) : null; ph = z ? 'ngành ' + n1(z, 1) : ''; }
      if (id === 'ngay' && a) { const b = F.S.ngay.v2 || []; a = a.map((q, i) => q == null || b[i] == null ? null : q + b[i]); v = last(a); }
      if (id === 'eps') { v = F.eps; if (!a) a = F.S.ln4 && F.S.ln4.v; }
      if (v == null && id !== 'ev') return;
      const p = a && a.length > 4 ? a[a.length - 5] : null, cu = a ? last(a) : null, k = p != null && cu != null && h ? Math.sign(cu - p) * h * (Math.abs(cu - p) < Math.abs(p) * 0.02 ? 0 : 1) : 0;
      const b = el('button', 'hs3-ci'); b.type = 'button'; if (p != null && id !== 'eps') b.title = ({ ngay: 'Số ngày tồn kho cộng số ngày thu tiền. ', cir: 'Chi phí / thu nhập. ', ldr: 'Cho vay / huy động. ', lcv: 'Lãi cho vay quý nhân 4 / dư nợ bình quân. ', bmg: '(Doanh thu − chi phí môi giới) / doanh thu môi giới. ', tdv: 'Tài sản tự doanh / vốn chủ. ' }[id] || '') + 'Cùng kỳ: ' + n1(p, id === 'ngay' ? 0 : dv === '%' || !dv ? 1 : 0) + dv;
      const t = v == null ? '—' : n1(v, id === 'nim' || id === 'de' ? 2 : id === 'ev' || id === 'dtv' || (dv === '%' && Math.abs(v) < 100) ? 1 : 0) + dv, sp = a ? spark(a) : null; if (id === 'ev') b.title = v == null ? 'Lợi nhuận hoạt động âm hoặc tiền nhiều hơn vốn hóa' : 'Giá trị doanh nghiệp (vốn hóa + nợ vay − tiền) / lợi nhuận hoạt động 4 quý. Ngành: trung vị các mã cùng nhóm';
      if (sp) { sp.setAttribute('width', 48); sp.firstChild.setAttribute('stroke', k > 0 ? G_ : k < 0 ? R_C : 'var(--color-fg-muted)'); }
      b.append(el('span', 'hs2-mu', ten), sp || el('span', 'hs2-mu hs3-ng', ph), el('b', null, t)); const TEN = { ngay: 'Ngày tồn kho và ngày thu tiền', eps: F.S.eps ? 'EPS 4 quý' : 'Lãi 4 quý cộng dồn', td: 'Tăng trưởng tín dụng so cùng kỳ', lcv: 'Lãi suất cho vay', cpql: 'Chi phí quản lý / doanh thu', fcf: 'Tiền tự do 4 quý' };
      const bd = id === 'ngay' ? { v: F.S.ngay.v2, v2: F.S.ngay.v, n1: 'Tồn kho', n2: 'Thu tiền', dv: ' ngày', dec: 0 } : { v: a, dv: id === 'eps' && !F.S.eps ? ' tỷ' : dv, dec: id === 'nim' || id === 'de' ? 2 : dv === '%' ? 1 : 0 };
      const co = id !== 'ev' && coBd(bd); b.addEventListener('click', () => co ? openQ(Object.assign({ ten: TEN[id] || ten, tip: (b.title || '').replace(/ ?Cùng kỳ:.*$/, '') }, bd), b) : showTab(id === 'ev' ? 'dg' : 'tc', true)); out.push(b);
    });
    nCS.hidden = !out.length; csB.replaceChildren(...out);
  }

  /* --- định giá --- */
  const nDG = card('Định giá'), dgB = nDG.appendChild(el('div')); nDG.id = 'hs3-dg';
  function drawDG(F) {
    const D = (F.dg.dai || []), bands = [['P/B', F.pb, D.find((d) => /P\/B/.test(d.ten)), F.bv, F.dg.pb_trung_vi, 2], ['P/E', F.pe, D.find((d) => /P\/E/.test(d.ten)), F.dg.eps_dung || F.eps, F.dg.pe_trung_vi, 1]].filter((b) => b[1] > 0 && b[2] && b[3] > 0);
    const T = [], ln = (a, b, c) => { const r = el('div', 'hs3-ln'); r.append(el('span', 'hs2-mu', a), b); if (c) r.lastChild.className = c; T.push(r); };
    const ct = (F.dg.vci ? [F.dg.vci.gia] : []).concat((F.dg.ctck || []).map((q) => q.gia)).filter((g) => g > 0), tb = ct.length ? ct.reduce((s, g) => s + g, 0) / ct.length : null, uc = tb ? (tb / F.P - 1) * 100 : null;
    const val = (t, u) => { const s = el('span'); s.appendChild(el('b', null, t)); if (u != null) s.appendChild(el('b', u >= 0 ? 'hs2-up' : 'hs2-dn', ' ' + sg(u, 0) + '%')); return s; };
    if (tb) { ln('Giá mục tiêu bình quân của ' + ct.length + ' công ty chứng khoán', val(n1(tb, 0) + 'đ', uc)); if (ct.length > 1) ln('Thấp nhất – cao nhất', el('span', null, n1(Math.min(...ct), 0) + ' – ' + n1(Math.max(...ct), 0) + 'đ')); }
    nDG.hidden = !bands.length && !T.length; if (nDG.hidden) return;
    const giam = F.ln < 0 || F.gln <= -10, len = F.H && F.H.act === 'mua'; let h = '', s = '';
    if (uc != null && uc >= 30 && giam) { h = 'Thị trường chưa tin kịch bản hồi phục của các công ty chứng khoán.'; s = 'Khoảng cách ' + n1(uc, 0) + '% chỉ đáng giá khi lợi nhuận quý bắt đầu tăng trở lại.'; }
    else if (uc != null && uc >= 20) { h = 'Công ty chứng khoán cho rằng giá đang thấp hơn giá trị.'; s = len ? 'Xu hướng giá đã thuận.' : 'Giá chưa đồng ý: chờ lấy lại MA50 ' + px2(F.r.ma50) + '.'; }
    else if (uc != null && uc < 5) { h = 'Giá đã chạm vùng mục tiêu của các công ty chứng khoán.'; s = 'Muốn đi tiếp cần dự báo lợi nhuận được nâng lên.'; }
    const S = vsv('svg', { viewBox: '0 0 620 ' + bands.length * 74, width: '100%', role: 'img', 'aria-label': 'Định giá hiện tại so với 5 năm' });
    bands.forEach(([t, v, d, base, md, dec], i) => {
      const y = i * 74 + 40, lo = Math.min(d.min / base, v), hi = Math.max(d.max / base, v), hc = Math.max(v, Math.min(hi, 3 * (md || d.gia_tri / base))), X = (q) => 60 + (Math.min(q, hc) - lo) / ((hc - lo) || 1) * 520, q1 = d.thap / base, q3 = d.cao / base; md = md || d.gia_tri / base;
      const bad = md ? v > q3 : false, col = bad ? R_C : v < q1 ? G_ : 'var(--hs2-acc)';
      const f = (q) => n1(q, dec), xn = X(v), xm = X(md), near = Math.abs(Math.max(92, xn) - xm) < 118;
      S.append(vsv('text', { x: 8, y: y + 5, 'font-size': 14, 'font-weight': 700, fill: 'var(--color-fg)' }, t), vsv('rect', { x: 60, y: y - 4, width: 520, height: 9, rx: 4.5, fill: 'var(--color-border-line)' }), vsv('rect', { x: X(q1), y: y - 4, width: Math.max(2, X(q3) - X(q1)), height: 9, fill: 'var(--hs2-acc)', opacity: 0.38 }), vsv('line', { x1: xm, x2: xm, y1: y - 9, y2: y + 10, stroke: 'var(--color-fg)', 'stroke-width': 2 }), vsv('circle', { cx: xn, cy: y, r: 7.5, fill: col }),
        vsv('text', { x: Math.max(92, Math.min(550, xn)), y: y - 16, 'font-size': 13.5, 'font-weight': 700, 'text-anchor': 'middle', fill: col }, 'Nay ' + f(v)), vsv('text', { x: xm, y: near ? y + 25 : y - 16, 'font-size': 12.5, 'text-anchor': 'middle', fill: 'var(--color-fg)' }, 'Trung vị ' + f(md)));
      if (hc - v > (hc - lo) * 0.2) S.appendChild(vsv('text', { x: 580, y: y + 25, 'font-size': 12.5, 'text-anchor': 'end', fill: 'var(--color-fg-muted)' }, 'Đỉnh 5 năm ' + f(hi)));
    });
    const n = []; if (h) { const p = el('p', 'hs3-dgk'); p.append(el('b', null, h + ' '), document.createTextNode(s)); n.push(p); }
    dgB.replaceChildren(...(bands.length ? [S] : []), ...T, ...n);
  }

  let FX = null, EX = null, NGJ = null;
  fetch('data/ho_so_nganh.json?v=' + day, { cache: 'no-cache' }).then((r) => r.ok ? r.json() : null).catch(() => null).then((j) => { NGJ = (j && j.data) || j; if (FX && FX.bank) drawStrip(); });
  function drawTQ() {
    const ix = !!window.__hsIdx, dau = $('card-hs-dau'); if (mode === 'moi' && dau) dau.style.display = ix ? '' : 'none';
    FX = ix ? null : facts(); [nHead, nStrip, nND, row3].forEach((e) => { e.hidden = !FX; }); if (!FX) { rowTQ.hidden = true; return; }
    [drawHead, drawStrip, drawND, drawTT, drawNN, drawCS, drawDG].forEach((f) => { try { f(FX); } catch (e) { console.error('hs3', e); } });
  }

  /* radar: phân vị (0–10) trong toàn HOSE cùng loại hình; ngành = trung vị của các mã trong ngành */
  const isFin = (q) => !!(TT[q] && TT[q].loai && TT[q].loai !== 'doanh_nghiep');
  function defs(fin, X) {
    const PV_ = Object.keys(TT).filter((q) => TT[q].pv != null).length > 50;
    return [
      ['Tăng trưởng', (q) => TT[q].ln_yoy, (v) => 'LN cùng kỳ ' + sg(v, 0) + '%'],
      ['Hiệu quả', (q) => TT[q].ss && TT[q].ss.roe, (v) => 'ROE ' + n1(v, 1) + '%'],
      ['Sức khoẻ TC', (q) => { const s = TT[q].ss; if (!s) return null; if (fin && s.npl != null) return -s.npl; return s.de != null ? -s.de : null; },
        (v, q) => fin && TT[q].ss && TT[q].ss.npl != null ? 'Nợ xấu ' + n1(-v, 2) + '%' : 'Nợ/VCSH ' + n1(-v, 2)],
      fin ? null : ['Dòng tiền', (q) => TT[q].ss && TT[q].ss.cfo_ln, (v) => 'Dòng tiền KD = ' + n1(v, 0) + '% lợi nhuận'],
      PV_ ? ['Rẻ so lịch sử', (q) => TT[q].pv == null ? null : 100 - TT[q].pv, (v) => 'P/B rẻ hơn ' + n1(v, 0) + '% thời gian 5 năm', 1] : ['Định giá', (q) => upside(TT[q]), (v) => 'Upside ' + sg(v, 0) + '%'],
      ['Xu hướng giá', (q) => X[q] && X[q].rs60, (v) => 'RS 60 phiên ' + n1(v, 0)]
    ].filter(Boolean);
  }
  const med = (a) => { const v = a.slice().sort((x, y) => x - y), n = v.length; return n ? (n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2) : null; };
  /* trả về { A: [{ten, lab}], pool, me, nganh, cmp } — me/nganh/cmp là mảng điểm 0–10 (null nếu thiếu) */
  function radarData(m, cm) {
    if (!TT || !TT[m]) return null;
    const fin = isFin(m), X = {}; (dd('xep_hang') || []).forEach((x) => { X[x.ma] = x; });
    let pool = Object.keys(TT).filter((q) => fin ? TT[q].loai === TT[m].loai : TT[q].loai === 'doanh_nghiep' || !TT[q].loai);
    if (pool.length < 20) pool = Object.keys(TT).filter((q) => isFin(q) === fin);
    const D = defs(fin, X), pr = peers(m);
    const mem = pr.list.map((x) => x.ma).filter((q) => TT[q] && isFin(q) === fin);
    const cmpOk = cm && TT[cm] && cm !== m && isFin(cm) === fin;
    const out = { A: [], me: [], nganh: [], cmp: [], pool: pool.length, nm: mem.length, nhom: pr.me && pr.me.nhom, cmpOk, fin };
    D.forEach(([ten, f, lab, tt]) => {
      const vals = pool.map((q) => { const v = f(q); return v == null || !isFinite(v) ? null : +v; }).filter((v) => v != null);
      const sc = (v) => { if (tt) return v == null ? null : Math.round(v) / 10; if (v == null || !isFinite(v) || vals.length < 5) return null; const below = vals.filter((x) => x < v).length, eq = vals.filter((x) => x === v).length; return Math.round(((below + eq / 2) / vals.length) * 100) / 10; };
      const one = (q) => { const v = f(q); return v == null || !isFinite(v) ? null : +v; };
      const mv = one(m), mm = med(mem.map(one).filter((v) => v != null));
      const cv = cmpOk ? one(cm) : null;
      out.A.push({ ten, lab: mv == null ? '' : lab(mv, m), labN: mm == null ? '' : lab(mm, m), labC: cv == null ? '' : lab(cv, cm) });
      out.me.push(sc(mv)); out.nganh.push(mem.length >= 3 ? sc(mm) : null); out.cmp.push(sc(cv));
    });
    return out;
  }
  let cmpMa = '', showNg = true, showCm = true;
  const rdCtl = el('div', 'hs2-rdctl'), rdBox = el('div');
  (function () {
    const mk = (t, cls) => { const l = el('label', 'hs2-chk'); const c = document.createElement('input'); c.type = 'checkbox'; c.checked = true; l.append(c, el('i', null), document.createTextNode(t)); l.className += ' ' + cls; return [l, c]; };
    const [l1, c1] = mk('Ngành', 'ng'), [l2, c2] = mk('Mã khác', 'cm');
    const inp = document.createElement('input'); inp.type = 'search'; inp.setAttribute('list', 'hs-ds'); inp.placeholder = 'VD: DPM'; inp.maxLength = 8; inp.size = 7; inp.autocomplete = 'off'; inp.setAttribute('aria-label', 'Mã so sánh');
    const msg = el('span', 'hs2-mu'); msg.id = 'hs2-rdmsg'; msg.style.fontSize = '12.5px';
    rdCtl.append(l1, l2, inp, msg);
    c1.addEventListener('change', () => { showNg = c1.checked; drawRadar(); });
    c2.addEventListener('change', () => { showCm = c2.checked; drawRadar(); });
    const go = () => {
      const v = inp.value.trim().toUpperCase(); msg.textContent = '';
      if (!v) { cmpMa = ''; drawRadar(); return; }
      if (!TT || !TT[v]) { msg.textContent = 'Không có mã ' + v; return; }
      if (v === CUR) { msg.textContent = 'Đang xem mã này rồi'; return; }
      if (isFin(v) !== isFin(CUR)) { msg.textContent = 'Khác loại hình (ngân hàng/tài chính với doanh nghiệp), không so được'; return; }
      cmpMa = v; showCm = true; c2.checked = true; drawRadar();
    };
    inp.addEventListener('change', go); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    rdCtl._inp = inp; rdCtl._msg = msg;
    const st = document.createElement('style'); st.textContent = '.hs2-rdctl{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:2px 0 8px}.hs2-chk{display:inline-flex;align-items:center;gap:6px;font-size:13px;cursor:pointer}.hs2-chk i{width:10px;height:10px;border-radius:50%;display:inline-block}.hs2-chk.ng i{background:#9AA4B2}.hs2-chk.cm i{background:#F0883E}.hs2-nx{margin-top:14px;padding-top:12px;border-top:1px solid var(--color-border-line);font-size:var(--cds-font-size-body);line-height:1.55}.hs2-nxh{font-weight:700;margin:0 0 6px}.hs2-nx ul{margin:0;padding-left:18px}.hs2-nx li{margin:3px 0}.hs2-rdctl input[type=search]{font:inherit;font-size:13px;width:92px;padding:4px 8px;border-radius:7px;border:1px solid var(--color-border-line);background:var(--color-bg);color:var(--color-fg);text-transform:uppercase}'; document.head.appendChild(st);
  })();
  function drawRadar() {
    const body = nRadar.querySelector('.hs2-body') || nRadar.appendChild(el('div', 'hs2-body'));
    const pm = nPM.querySelector('.hs2-body') || nPM.appendChild(el('div', 'hs2-body'));
    const R_ = radarData(CUR, cmpMa);
    if (!R_ || R_.me.filter((s) => s != null).length < 3 || window.__hsIdx) { rowTQ.hidden = true; return; }
    rowTQ.hidden = false;
    const A = R_.A, n = A.length, R = 105, cx = 160, cy = 140;
    const useN = showNg && R_.nganh.some((s) => s != null), useC = showCm && R_.cmpOk;
    rdCtl._inp.disabled = false; if (cmpMa && !R_.cmpOk) { cmpMa = ''; rdCtl._inp.value = ''; }
    const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + R * v / 10 * Math.cos(a), cy + R * v / 10 * Math.sin(a)]; };
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '-95 0 510 285'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Vị trí của ' + CUR + (useN ? ' so với ngành' : '') + (useC ? ' và ' + cmpMa : ''));
    svg.style.cssText = 'width:100%;max-width:520px;display:block;margin:0 auto';
    const poly = (vs, at) => { const p = document.createElementNS(ns, 'polygon'); p.setAttribute('points', vs.map((v, i) => pt(i, v == null ? 0 : v).map((x) => x.toFixed(1)).join(',')).join(' ')); Object.entries(at).forEach(([k, v]) => p.setAttribute(k, v)); svg.appendChild(p); };
    [10, 6.67, 3.33].forEach((v) => poly(A.map(() => v), { fill: 'none', stroke: 'var(--color-border-line)' }));
    A.forEach((a, i) => { const l = document.createElementNS(ns, 'line'); const [x, y] = pt(i, 10); l.setAttribute('x1', cx); l.setAttribute('y1', cy); l.setAttribute('x2', x); l.setAttribute('y2', y); l.setAttribute('stroke', 'var(--color-border-line)'); svg.appendChild(l); });
    const GN = '#9AA4B2', OR = '#F0883E', BL = 'var(--hs2-acc)';
    const dots = (vs, col, labs, who) => vs.forEach((v, i) => { if (v == null) return; const [x, y] = pt(i, v); const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', x.toFixed(1)); c.setAttribute('cy', y.toFixed(1)); c.setAttribute('r', '3.2'); c.setAttribute('fill', col); const t = document.createElementNS(ns, 'title'); t.textContent = who + ' · ' + A[i].ten + ' ' + n1(v, 1) + (labs[i] ? ' (' + labs[i] + ')' : ''); c.appendChild(t); svg.appendChild(c); });
    if (useN) { poly(R_.nganh, { fill: GN, 'fill-opacity': '0.16', stroke: GN, 'stroke-width': '1.8', 'stroke-dasharray': '5 3' }); dots(R_.nganh, GN, A.map((a) => a.labN), 'Ngành'); }
    if (useC) { poly(R_.cmp, { fill: OR, 'fill-opacity': '0.14', stroke: OR, 'stroke-width': '2' }); dots(R_.cmp, OR, A.map((a) => a.labC), cmpMa); }
    poly(R_.me, { fill: BL, 'fill-opacity': '0.22', stroke: BL, 'stroke-width': '2.2' }); dots(R_.me, BL, A.map((a) => a.lab), CUR);
    const colOf = (s) => s == null ? 'var(--color-fg-muted)' : s >= 6 ? 'var(--color-ok)' : s <= 4 ? 'var(--color-bad)' : 'var(--color-fg)';
    A.forEach((a, i) => {
      const [x, y] = pt(i, 12.2); const t = document.createElementNS(ns, 'text'); t.setAttribute('x', x.toFixed(1)); t.setAttribute('y', (y + 4).toFixed(1));
      t.setAttribute('text-anchor', Math.abs(x - cx) < 8 ? 'middle' : x > cx ? 'start' : 'end'); t.setAttribute('font-size', '12.5'); t.setAttribute('fill', 'var(--color-fg-muted)');
      t.appendChild(document.createTextNode(a.ten + ' '));
      const add = (s, col, w) => { const v = document.createElementNS(ns, 'tspan'); v.setAttribute('font-weight', w || '700'); v.setAttribute('fill', col); v.textContent = s == null ? '—' : n1(s, 1); t.appendChild(v); };
      add(R_.me[i], useN || useC ? BL : colOf(R_.me[i]));
      if (useN) { t.appendChild(document.createTextNode(' ')); add(R_.nganh[i], GN); }
      if (useC) { t.appendChild(document.createTextNode(' ')); add(R_.cmp[i], OR); }
      svg.appendChild(t);
    });
    const sub = el('p', 'atl-note', '0–10 · phân vị trong ' + R_.pool + ' mã ' + (R_.fin ? 'cùng loại hình' : 'doanh nghiệp') + ' trên sàn' + (useN ? ' · ngành = trung vị ' + R_.nm + ' mã ' + (R_.nhom || '') : ''));
    { const tt = document.createElementNS(ns, 'title'); tt.textContent = sub.textContent; svg.insertBefore(tt, svg.firstChild); } body.replaceChildren(rdCtl, svg);
    const ok = A.map((a, i) => ({ ten: a.ten, lab: a.lab, s: R_.me[i] })).filter((a) => a.s != null).sort((a, b) => b.s - a.s);
    const rows = ok.filter((a) => a.s >= 6).slice(0, 3).map((a) => [1, a]).concat(ok.filter((a) => a.s <= 4).slice(-3).reverse().map((a) => [0, a]));
    pm.replaceChildren(...(rows.length ? rows.map(([g, a]) => { const d = el('div', 'hs2-pm'); d.append(el('b', g ? 'hs2-up' : 'hs2-dn', g ? '+' : '−'), el('span', null, a.ten + ': ' + a.lab), el('b', g ? 'hs2-up' : 'hs2-dn', n1(a.s, 1))); return d; }) : [el('p', 'atl-note', 'Các trục đều quanh mức trung vị.')]));
    try { const nx = nhanXet(R_, useN, useC); if (nx) (useC ? body : pm).appendChild(nx); } catch (e) {}
  }


  /* nhận xét tự sinh: mã · ngành · mã khác */
  function nhanXet(R_, useN, useC) {
    const A = R_.A, K = { 'Tăng trưởng': 'tt', 'Hiệu quả': 'hq', 'Sức khoẻ TC': 'sk', 'Dòng tiền': 'dt', 'Định giá': 'dg', 'Rẻ so lịch sử': 'dg', 'Xu hướng giá': 'xh' };
    const pick = (arr) => { const o = {}; A.forEach((a, i) => { o[K[a.ten]] = arr[i]; }); return o; };
    const me = pick(R_.me), ng = pick(R_.nganh), cm = useC ? pick(R_.cmp) : null;
    const v = (x) => x == null ? null : x, f = (x) => n1(x, 1);
    const lo = (x, t) => x != null && x <= t, hi = (x, t) => x != null && x >= t;
    const bds = /BĐS|Bất động sản/i.test(R_.nhom || '');
    /* trục chung của ngành: ngành thấp và (các) mã cũng thấp */
    const chung = [];
    if (useN) A.forEach((a, i) => { const k = K[a.ten]; if (lo(ng[k], 3) && lo(me[k], 3.5) && (!cm || lo(cm[k], 3.5))) chung.push(k); });
    const isChung = (k) => chung.indexOf(k) >= 0;
    function pats(s) {
      const P = [];
      if (hi(s.dg, 6) && (lo(s.sk, 3) || (lo(s.dt, 3) && !isChung('dt'))) && lo(s.xh, 4)) P.push(['re', 'rẻ nhưng rủi ro', 'rẻ (định giá ' + f(s.dg) + ') nhưng giá yếu và ' + (lo(s.sk, 3) ? 'nợ cao' : 'dòng tiền kém') + ': thị trường đang trừ rủi ro, upside chưa đáng tin']);
      if (hi(s.hq, 5.5) && lo(s.sk, 3)) P.push(['no', 'ROE nhờ nợ', 'hiệu quả ' + f(s.hq) + ' nhưng sức khoẻ TC ' + f(s.sk) + ': ROE đến từ đòn bẩy, lãi suất tăng thì giảm nhanh']);
      if (hi(s.tt, 6) && lo(s.dt, 3) && !isChung('dt')) P.push(['tien', 'lãi chưa thành tiền', 'lợi nhuận tăng (' + f(s.tt) + ') nhưng dòng tiền ' + f(s.dt) + ': lãi chưa thành tiền, cần soi phải thu và tồn kho']);
      if (hi(s.dg, 6) && hi(s.hq, 5) && hi(s.sk, 5) && (s.dt == null || hi(s.dt, 5) || isChung('dt')) && lo(s.xh, 4)) P.push(['quen', 'chất lượng chưa được giá', 'cơ bản ổn và rẻ nhưng giá chưa xác nhận: chờ lấy lại MA50, không bắt đáy']);
      if ((hi(s.hq, 6) || hi(s.tt, 7)) && hi(s.xh, 7) && lo(s.dg, 3)) P.push(['gia', 'tăng trưởng đã vào giá', (hi(s.tt, 7) ? 'lợi nhuận tăng mạnh (' + f(s.tt) + ')' : 'hiệu quả cao (' + f(s.hq) + ')') + (hi(s.sk, 6) ? ', bảng cân đối khoẻ' : '') + ', giá dẫn (' + f(s.xh) + ') nhưng định giá đắt (' + f(s.dg) + '): đã vào giá']);
      if (useN && s.xh != null && ng.xh != null && s.xh >= ng.xh + 2 && ng.xh <= 4) P.push(['manh', 'mạnh hơn ngành', 'giá khoẻ hơn hẳn một ngành đang yếu: dấu hiệu long đầu']);
      return P;
    }
    const pM = pats(me), pC = cm ? pats(cm) : [];
    const bul = [];
    let head = '';
    const diff = (a, b) => A.map((x) => K[x.ten]).filter((k) => a[k] != null && b[k] != null).map((k) => [k, a[k] - b[k]]);
    const TEN = {}; A.forEach((a) => { TEN[K[a.ten]] = a.ten.toLowerCase(); });
    const top = (d, sg_) => d.filter(([, x]) => sg_ * x >= 1.5).sort((a, b) => sg_ * (b[1] - a[1])).slice(0, 2).map(([k]) => TEN[k]);
    if (cm) {
      const s1 = pM[0], s2 = pC[0], d = diff(me, cm), w1 = top(d, 1), w2 = top(d, -1);
      if (s1 && s2 && s1[0] === s2[0]) head = 'Cùng kiểu ' + s1[1] + (w1.length ? '; ' + CUR + ' hơn ở ' + w1.join(', ') : '') + (w2.length ? ', ' + cmpMa + ' hơn ở ' + w2.join(', ') : '') + '.';
      else if (s1 && s2) head = 'Hai mã khác kiểu: ' + CUR + ' ' + s1[1] + ', ' + cmpMa + ' ' + s2[1] + '.';
      else head = (w1.length ? CUR + ' hơn ở ' + w1.join(', ') : CUR + ' không hơn trục nào rõ rệt') + (w2.length ? '; ' + cmpMa + ' hơn ở ' + w2.join(', ') : '') + '.';
    } else if (useN) {
      const d = diff(me, ng), w1 = top(d, 1), w2 = top(d, -1);
      if (d.length >= 3 && !w1.length && !w2.length) head = 'Đi cùng ngành: kết quả của mã phụ thuộc chủ yếu vào ngành ' + (R_.nhom || '') + '. Chỉ nên giữ nếu ngành đang dẫn sóng; khi đó ưu tiên long đầu #1–3.';
      else if (pM[0]) head = 'Lệch ngành: ' + pM[0][1] + '.';
      else head = 'Lệch ngành: ' + (w1.length ? 'mạnh hơn ở ' + w1.join(', ') : '') + (w1.length && w2.length ? '; ' : '') + (w2.length ? 'yếu hơn ở ' + w2.join(', ') : '') + '.';
    } else if (pM[0]) head = CUR + ': ' + pM[0][1] + '.';
    if (chung.length) bul.push(chung.map((k) => TEN[k]).join(', ').replace(/^./, (c) => c.toUpperCase()) + ' yếu cả ngành (ngành ' + chung.map((k) => f(ng[k])).join(', ') + '; ' + CUR + ' ' + chung.map((k) => f(me[k])).join(', ') + '): cần ngành hồi trước, chọn mã khác trong ngành không giải quyết được' + (bds && isChung('dt') ? '. BĐS chi tiền làm dự án trước, ghi nhận doanh thu sau' : '') + '.');
    const line = (ma, P) => { if (P.length) bul.push(ma + ': ' + P.slice(0, 2).map((p) => p[2]).join('; ') + '.'); };
    line(CUR, pM); if (cm) line(cmpMa, pC);
    /* theo mùa */
    const N = dd('nhiet_ke'), nk = N && N[N.length - 1], sn = season(); let vz = nk ? Math.round(+nk.vung) : null; if (vz === 7) vz = 2;
    if (!vz) { const MV = [['Nghỉ đông', 1], ['Giáp hạt', 2], ['Đầu xuân', 2], ['Ra hoa', 3], ['Đầu hạ', 4], ['Đầu thu', 5], ['Cuối thu', 6]]; const h = MV.find(([t]) => sn.indexOf(t) >= 0); vz = h ? h[1] : null; }
    const X = {}; (dd('xep_hang') || []).forEach((x) => { X[x.ma] = x; });
    const st = (q) => { const r = X[q] && X[q].rs60; if (r == null) return null; return q + ' RS ' + n1(r, 0) + (r >= 80 ? ' đạt' : r >= 70 ? ' gần đạt' : ' chưa đạt'); };
    const RULE = { 1: 'chỉ mua mã RS > 80 đóng cửa dưới dải dưới', 2: 'chỉ mua mã RS > 80 đóng cửa dưới dải dưới, không mua đuổi', 3: 'mua mã RS > 80 khi chạm dải dưới hoặc đáy 20 phiên', 4: 'mua nhịp chỉnh sâu của mã RS > 80, không mua khi giá vừa phá lên', 5: 'giữ vị thế, không mở rộng', 6: 'không mua mới, chốt lời từng phần' };
    if (vz && RULE[vz]) { const ss = [st(CUR), cm ? st(cmpMa) : null].filter(Boolean); bul.push((sn ? sn.split(' · ').slice(0, 2).join(' · ') : 'Vùng ' + vz) + ': ' + RULE[vz] + (vz <= 4 && ss.length ? '. ' + ss.join(', ') : '') + '.'); }
    if (!head && !bul.length) return null;
    const box = el('div', 'hs2-nx');
    if (head) box.appendChild(el('p', 'hs2-nxh', head));
    if (bul.length) { const ul = el('ul'); bul.forEach((b) => ul.appendChild(el('li', null, b))); box.appendChild(ul); }
    return box;
  }

  function drawUp() {
    const v = CB && CB.dinh_gia && CB.dinh_gia.v2, t = TT && TT[CUR];
    if (!v || !v.gia_tb || window.__hsIdx) { nUp.hidden = true; return; }
    nUp.hidden = false;
    const gia = CB.gia || (t && t.gia), u = (v.gia_tb / gia - 1) * 100, kb = v.kich_ban || [];
    const h = el('h2', 'atl-h'); h.append(STAR(), document.createTextNode('Upside đến giá hợp lý'));
    const hero = el('div', 'hs2-hero');
    hero.append(el('span', 'big ' + (u >= 0 ? 'hs2-up' : 'hs2-dn'), sg(u, 1) + '%'));
    [['hợp lý', v.gia_tb], ['bất tử', kb[0] && kb[0].gia], ['lạc quan', kb[2] && kb[2].gia], ['giá', gia]].forEach(([a, b]) => { if (b) { const s = el('span', 'hs2-mu', a + ' '); s.appendChild(el('b', null, n1(b, 0))); s.querySelector('b').style.color = 'var(--color-fg)'; hero.appendChild(s); } });
    const d = el('p', 'atl-note', gia <= v.vung_an_toan ? 'Đang trong vùng mua (≤ ' + n1(v.vung_an_toan, 0) + ')' : 'Vùng mua ≤ ' + n1(v.vung_an_toan, 0));
    nUp.replaceChildren(h, hero, d);
  }

  /* xếp hạng trong nhóm ngành */
  let rkSort = ['diem', -1];
  function drawRank() {
    const pr = peers(CUR);
    let body = nRank.querySelector('.hs2-body'); if (!body) body = nRank.appendChild(el('div', 'hs2-body'));
    if (!pr.list.length || window.__hsIdx) { nRank.hidden = true; return; }
    nRank.hidden = false;
    const COLS = [['#', null], ['Mã', null], ['RS 60', 'rs60'], ['Trên MA50', 'tren_ma50'], ['LN cùng kỳ', 'ln'], ['ROE', 'roe'], ['P/E', 'pe'], ['Upside', 'up']];
    const base = pr.list.slice().sort((a, b) => (a.hang || 99) - (b.hang || 99));
    const rows = base.map((x, i) => { const t = (TT && TT[x.ma]) || {}; return { k: i + 1, ma: x.ma, diem: x.diem, rs60: x.rs60, tren_ma50: x.tren_ma50 ? 1 : 0, ln: t.ln_yoy, roe: t.ss && t.ss.roe, pe: t.ss && t.ss.pe, up: upside(t) }; });
    if (rkSort[0] !== 'diem') rows.sort((a, b) => ((a[rkSort[0]] == null ? -1e9 : a[rkSort[0]]) - (b[rkSort[0]] == null ? -1e9 : b[rkSort[0]])) * rkSort[1]);
    const t = el('table', 'hs2-tb'), hr = t.createTHead().insertRow();
    COLS.forEach(([lab, k]) => { const th = el('th', k ? 's' : null, lab + (rkSort[0] === k ? (rkSort[1] < 0 ? ' ▾' : ' ▴') : '')); if (k) th.addEventListener('click', () => { rkSort = rkSort[0] === k ? [k, -rkSort[1]] : [k, -1]; drawRank(); }); hr.appendChild(th); });
    const tb = t.createTBody();
    rows.forEach((x) => {
      const r = tb.insertRow(); if (x.ma === CUR) r.className = 'me';
      r.insertCell().textContent = x.k;
      const c = r.insertCell(); c.textContent = x.ma; c.className = 'lk'; c.style.textAlign = 'left'; c.addEventListener('click', () => window.atlOpenProfile && window.atlOpenProfile(x.ma));
      r.insertCell().textContent = n1(x.rs60, 0);
      const m5 = r.insertCell(); m5.textContent = x.tren_ma50 ? '✓' : '✗'; m5.className = x.tren_ma50 ? 'hs2-up' : 'hs2-dn';
      const ln = r.insertCell(); ln.textContent = x.ln == null ? '—' : sg(x.ln, 0) + '%'; ln.className = x.ln == null ? '' : x.ln >= 0 ? 'hs2-up' : 'hs2-dn';
      r.insertCell().textContent = x.roe == null ? '—' : n1(x.roe, 1) + '%';
      r.insertCell().textContent = x.pe == null ? '—' : n1(x.pe, 1) + '×';
      const u = r.insertCell(); u.textContent = x.up == null ? '—' : sg(x.up, 0) + '%'; u.className = x.up == null ? '' : x.up >= 0 ? 'hs2-up' : 'hs2-dn';
    });
    const w = el('div', 'hs2-scroll'); w.appendChild(t);
    body.replaceChildren(el('p', 'atl-note', 'Nhóm ' + pr.me.nhom + ' · bấm cột để sắp xếp, bấm mã để mở hồ sơ'), w);
  }

  /* bảng BCTC đầy đủ */
  const open2 = {};
  function spark(v) {
    const ok = v.map((x, i) => [i, x]).filter((p) => p[1] != null); if (ok.length < 3) return null;
    const lo = Math.min(...ok.map((p) => p[1])), hi = Math.max(...ok.map((p) => p[1])), W = 80, H = 20, n = v.length - 1 || 1;
    const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('width', W); s.setAttribute('height', H); s.setAttribute('aria-hidden', 'true');
    const pl = document.createElementNS(ns, 'polyline'); pl.setAttribute('points', ok.map(([i, x]) => (i / n * W).toFixed(1) + ',' + (hi === lo ? H / 2 : (H - 2 - (x - lo) / (hi - lo) * (H - 4))).toFixed(1)).join(' '));
    pl.setAttribute('fill', 'none'); pl.setAttribute('stroke', 'var(--hs2-acc)'); pl.setAttribute('stroke-width', '1.6'); s.appendChild(pl); return s;
  }
  function loadBC(m) {
    if (BC && (BC.ma === m || BC.loading === m)) return; BC = { loading: m };
    fetch('data/cb/bctc/' + encodeURIComponent(m) + '.json?v=' + day).then((x) => x.ok ? x.json() : null).catch(() => null).then((j) => { if (CUR !== m) return; BC = j ? Object.assign(j, { ma: m }) : { ma: m, none: 1 }; drawTQ(); if (tab === 'tc') drawBCTC(); });
  }
  function drawBCTC() {
    if (mode !== 'moi' || window.__hsIdx) { nBC.hidden = true; return; }
    const m = CUR; if (!m) return;
    if (!BC || BC.ma !== m) { loadBC(m); return; }
    if (BC.none) { nBC.hidden = true; return; }
    nBC.hidden = false;
    const hd = el('div', 'hs2-hd'), h = el('h2', 'atl-h', 'Báo cáo tài chính'); h.style.margin = '0';
    const seg = el('div', 'hs2-seg');
    [['q', 'Theo quý'], ['y', 'Theo năm']].forEach(([k, t]) => { const b = el('button', null, t); b.type = 'button'; b.setAttribute('aria-pressed', String(bcMode === k)); b.addEventListener('click', () => { bcMode = k; store.set('atl-hs-bc', k); drawBCTC(); }); seg.appendChild(b); });
    hd.append(h, seg);
    const cols = bcMode === 'q' ? BC.quy : BC.nam, key = bcMode;
    const t = el('table', 'hs2-tb'), hr = t.createTHead().insertRow();
    hr.appendChild(el('th', null, 'Tỷ đồng · ' + (BC.ky || ''))); cols.forEach((c) => hr.appendChild(el('th', null, c))); hr.appendChild(el('th', null, 'Xu hướng')); hr.appendChild(el('th', null, bcMode === 'q' ? 'Cùng kỳ' : 'Năm trước'));
    const tb = t.createTBody();
    BC.bang.forEach((b, bi) => {
      const sr = tb.insertRow(); sr.className = 'sec'; const sc = sr.insertCell(); sc.colSpan = cols.length + 3;
      const KEY = bi === 0 ? null : bi === 1 ? /^(TÀI SẢN NGẮN HẠN|TÀI SẢN DÀI HẠN|Tiền và tương đương|Đầu tư ngắn hạn|Các khoản phải thu|Hàng tồn kho|NỢ PHẢI TRẢ|Nợ ngắn hạn|Nợ dài hạn)/i : /(Lưu chuyển tiền|cổ tức|mua sắm)/i;
      const show = (d) => d.sao || (KEY ? (d.lv === 1 && KEY.test(d.ten)) : d.lv === 1);
      const op = !!open2[bi], has2 = b.dong.some((d) => !show(d));
      sc.textContent = b.ten + (has2 ? (op ? '  ▾ thu gọn' : '  ▸ xem đủ ' + b.dong.length + ' dòng') : '');
      if (has2) sr.addEventListener('click', () => { open2[bi] = !op; drawBCTC(); });
      b.dong.forEach((d) => {
        if (!op && !show(d)) return;
        const v = d[key] || [], r = tb.insertRow(); if (d.lv > 1) r.className = 'l2';
        const c0 = r.insertCell(); if (d.sao) c0.appendChild(STAR()); c0.appendChild(document.createTextNode(d.ten)); if (d.sao || d.lv === 1) c0.style.fontWeight = d.sao ? '600' : '500';
        v.forEach((x) => { const c = r.insertCell(); c.textContent = x == null ? '—' : n1(x, Math.abs(x) >= 100 ? 0 : 1); if (x < 0) c.className = 'hs2-mu'; });
        const sp = r.insertCell(), s = spark(v); if (s) sp.appendChild(s);
        const L = v.length, a = v[L - 1], p = bcMode === 'q' ? v[L - 5] : v[L - 2], yo = r.insertCell();
        if (a != null && p != null && p !== 0 && Math.sign(a) === Math.sign(p)) { const g = (a / p - 1) * 100; yo.textContent = sg(g, 0) + '%'; yo.className = g >= 0 ? 'hs2-up' : 'hs2-dn'; } else yo.textContent = '—';
      });
    });
    const w = el('div', 'hs2-scroll'); w.appendChild(t);
    nBC.replaceChildren(hd, w, el('p', 'atl-note', '★ chỉ tiêu quan trọng · số âm là chi phí hoặc tiền chi ra · nguồn Vietcap IQ'));
  }

  /* ---------- khởi động ---------- */
  setMode(store.get('atl-hs-ver') === 'cu' ? 'cu' : 'moi');
  const prevRedraw = window.atlRedraw;
  if (typeof prevRedraw === 'function' && !window.__hs2wrap) {
    window.__hs2wrap = 1;
    window.atlRedraw = function () { prevRedraw.apply(this, arguments); if (window.atlO('ho-so')) { hideIdxTabs(); if (mode === 'moi') { try { drawTQ(); } catch (e) {} } } };
  }
})();
