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
  const P = {};
  const wrap = el('div'); wrap.id = 'hs2-wrap'; grid.parentNode.insertBefore(wrap, grid.nextSibling);
  const foot = el('p', 'hs2-foot', '★ quan trọng hoặc đã kiểm định có hiệu quả · Tham khảo, không phải khuyến nghị đầu tư.');
  TABS.forEach(([k]) => { P[k] = el('div', 'hs2-panel'); P[k].id = 'hs2-p-' + k; P[k].hidden = true; wrap.appendChild(P[k]); });
  wrap.appendChild(foot);
  const oldNote = sec.querySelector(':scope > p.atl-note');

  /* khối mới */
  const nStrip = el('div', 'hs2-strip'); nStrip.id = 'hs2-strip';
  const nRadar = card('Vị trí trong ngành'); nRadar.id = 'hs2-radar';
  const nPM = card('Điểm cộng · điểm trừ'); nPM.id = 'hs2-pm';
  const rowTQ = el('div', 'hs2-row atl-wide'); rowTQ.append(nRadar, nPM);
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
      [1, 'Định giá rẻ (dưới Bất tử + Vùng mua)', '+5,0 điểm/lệnh cả kỳ · từ 7/2023 −3,6', 'tín hiệu theo mùa'], [1, 'Bollinger + RS > 80 theo vùng nhiệt kế', 'xem tab Backtest', 'điểm mua chính']];
    const t = el('table', 'hs2-tb'); const h = t.createTHead().insertRow(); ['Khối', 'Kết quả', 'Dùng để'].forEach((x) => h.appendChild(el('th', null, x)));
    const b = t.createTBody();
    R.forEach(([s, a, k, d]) => { const r = b.insertRow(); const c = r.insertCell(); if (s) c.appendChild(STAR()); c.appendChild(document.createTextNode(a)); const c2 = r.insertCell(); c2.textContent = k; c2.className = s ? 'hs2-up' : 'hs2-mu'; c2.style.textAlign = 'left'; const c3 = r.insertCell(); c3.textContent = d; c3.style.textAlign = 'left'; });
    const w = el('div', 'hs2-scroll'); w.appendChild(t); return w;
  }

  /* ---------- sắp xếp bản mới ---------- */
  const STARRED = ['card-hs-kt', 'card-hs-dg', 'card-hs-th', 'card-hs-tl'];
  function layoutNew() {
    const g = (id) => $(id);
    const dau = g('card-hs-dau'), chartBox = g('ch-hs'), lg = g('hs-lg'), more = dau && dau.querySelector('details.atl-more');
    [dau, chartBox, lg, more, g('card-hs-kt'), g('card-hs-ai'), g('dg-sec'), g('card-hs-xh'), g('card-hs-nx'), g('card-hs-cl'), g('card-hs-cb'),
      g('card-hs-dg'), g('card-hs-tt') && g('card-hs-tt').parentNode, g('card-hs-th'), g('card-hs-non'), g('card-hs-nganh'), g('card-hs-ind')].forEach(mark);
    P.tq.append(dau, nStrip, nChart, g('card-hs-kt'), rowTQ, g('card-hs-ai'));   /* v2.1: biểu đồ giá nằm ngay dưới thanh tóm tắt ở Tổng quan */
    P.tc.append(g('dg-sec'), nBC, g('card-hs-xh'), g('card-hs-cl'), g('card-hs-cb'), g('card-hs-nx'));
    P.dg.append(nUp, g('card-hs-dg'));
    nChart.append(chartBox, lg);
    P.kt.append(g('card-hs-tt').parentNode, g('card-hs-th'), g('card-hs-non'));
    P.ng.append(g('card-hs-nganh'), nRank, g('card-hs-ind'));
    if (more) { more.open = true; nKD.appendChild(more); }
    P.kd.append(nKD);
    STARRED.forEach((id) => { const h = g(id) && g(id).querySelector('h2,.atl-h'); if (h && !h.querySelector('.hs2-star')) h.insertBefore(STAR(), h.firstChild); });
  }
  function layoutOld() {
    restore();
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
      b.addEventListener('click', () => mode === 'moi' ? showTab(k, true) : jump(k));
      nav.appendChild(b);
    });
    hideIdxTabs();
  }
  function jump(id) {
    const t = $(id); if (!t || t.hidden) return;
    const off = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--atl-tabs-h')) || 0) + nav.offsetHeight + 8;
    window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - off, behavior: 'smooth' });
  }
  function showTab(k, user) {
    if (!P[k]) k = 'tq'; tab = k; store.set('atl-hs-tab', k);
    TABS.forEach(([x]) => { P[x].hidden = x !== k; });
    /* v2.1: một biểu đồ dùng chung cho Tổng quan (dưới thanh tóm tắt) và Kỹ thuật (đầu tab) */
    if (mode === 'moi') { if (k === 'kt') P.kt.insertBefore(nChart, P.kt.firstChild); else if (nChart.parentNode !== P.tq) nStrip.after(nChart); }
    nav.querySelectorAll('button').forEach((b) => b.setAttribute('aria-current', String(b.dataset.k === k)));
    if (user) {
      const top = nav.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--atl-tabs-h')) || 0);
      if (window.scrollY > top) window.scrollTo({ top });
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
  bOld.addEventListener('click', () => setMode('cu'));
  bNew.addEventListener('click', () => setMode('moi'));

  /* ---------- dữ liệu ---------- */
  let TT = null, CUR = '', CB = null, BC = null, bcMode = store.get('atl-hs-bc') || 'q';
  const day = new Date().toISOString().slice(0, 10);
  fetch('data/cb/_tom_tat.json?v=' + day, { cache: 'no-cache' }).then((r) => r.ok ? r.json() : {}).catch(() => ({})).then((j) => { TT = j || {}; refresh(true); });
  const dd = (k) => { try { const D = dash.data(k); return D && D.status === 'ok' ? D.data : null; } catch (e) { return null; } };
  const curMa = () => { const t = ($('hs-ma') || {}).textContent || ''; return t.trim().toUpperCase(); };

  function refresh(force) {
    const m = curMa(); if (!m || m === '—') return;
    tk.replaceChildren(document.createTextNode(m));
    const r = (dd('ho_so') || []).find((x) => x.ma === m);
    if (r && r.gia != null) { const s = el('small', r.p1 >= 0 ? 'hs2-up' : 'hs2-dn', n1(+r.gia * (r.loai === 'chi_so' ? 1 : 1000), 0) + ' ' + sg(r.p1, 1) + '%'); tk.appendChild(s); }
    hideIdxTabs();
    if (mode !== 'moi') return;
    if (m !== CUR || force) {
      if (m !== CUR) { CB = null; BC = null; }
      CUR = m;
      if (window.__hsIdx) { drawAll(); return; }
      fetch('data/cb/' + encodeURIComponent(m) + '.json?v=' + day).then((x) => x.ok ? x.json() : null).catch(() => null).then((j) => { if (CUR !== m) return; CB = j; drawAll(); });
      drawAll();
    }
  }
  new MutationObserver(() => refresh(false)).observe($('hs-ma'), { childList: true, characterData: true, subtree: true });

  /* ---------- vẽ ---------- */
  function drawAll() { try { drawStrip(); } catch (e) {} try { drawRadar(); } catch (e) {} try { drawUp(); } catch (e) {} try { drawRank(); } catch (e) {} if (tab === 'tc') drawBCTC(); }

  const VUNG_TT = { 1: '10–30%', 2: '30%', 3: '50%', 4: '80–100%', 5: 'giữ, không mở rộng', 6: '~40%' };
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
  function drawStrip() {
    const m = CUR, items = [];
    const N = dd('nhiet_ke'), nk = N && N[N.length - 1], vz = nk ? Math.round(+nk.vung) : null;
    items.push(sItem('Pha thị trường', season() || (nk ? 'Vùng ' + vz : '—'), 'Tỷ trọng tối đa ' + (VUNG_TT[vz] || '—'), vz >= 3 ? 'var(--color-ok)' : 'var(--color-warn)'));
    const pr = peers(m);
    if (pr.me && pr.list.length) {
      const srt = pr.list.slice().sort((a, b) => (b.diem || 0) - (a.diem || 0)), k = srt.findIndex((x) => x.ma === m) + 1;
      items.push(sItem('Ngành & long đầu', k && k <= 3 ? 'Long đầu #' + k : 'Hạng ' + k + '/' + srt.length, pr.me.nhom + ' · RS ' + n1(pr.me.rs60, 0), k && k <= 3 ? 'var(--color-ok)' : 'var(--color-border-line)', false, 'ng'));
    }
    const r = (dd('ho_so') || []).find((x) => x.ma === m);
    if (r && r.tl_zd != null && r.tl_zg != null) {
      const g = +r.gia, zd = +r.tl_zd, zg = +r.tl_zg;
      const v = g > zg ? 'Trên trung tâm' : g < zd ? 'Dưới trung tâm' : 'Trong trung tâm';
      items.push(sItem('Điểm vào · Triền Luận', v, 'ZD ' + n1(zd, 2) + ' – ZG ' + n1(zg, 2), g > zg ? 'var(--color-ok)' : g < zd ? 'var(--color-bad)' : 'var(--color-warn)', true, 'kt'));
    }
    const t = TT && TT[m];
    if (t && t.hl) {
      const u = upside(t);
      items.push(sItem('Định giá', 'Upside ' + sg(u, 1) + '%', (t.gia <= t.vm ? 'Trong vùng mua ≤ ' : 'Vùng mua ≤ ') + n1(t.vm / 1000, 1), u > 0 ? 'var(--color-ok)' : 'var(--color-bad)', true, 'dg'));
    }
    const cl = CB && CB.chat_luong, sk = CB && CB.sk;
    if (cl && cl.tong) items.push(sItem('Sức khoẻ', cl.dat + '/' + cl.tong + ' tiêu chí', cl.nhan || '', cl.dat / cl.tong >= 0.6 ? 'var(--color-ok)' : cl.dat / cl.tong >= 0.4 ? 'var(--color-warn)' : 'var(--color-bad)', false, 'tc'));
    else if (sk && sk.n) items.push(sItem('Sức khoẻ', sk.diem + '/' + sk.n + ' tiêu chí', sk.quy || '', sk.diem / sk.n >= 0.6 ? 'var(--color-ok)' : 'var(--color-warn)', false, 'tc'));
    const co = cl && cl.co ? cl.co : [];
    items.push(sItem('Cờ cảnh báo', co.length ? co.length + ' cờ' : 'Không có', co.length ? String(co[0].nd || '').slice(0, 70) : 'từ BCTC gần nhất', co.length ? 'var(--color-bad)' : 'var(--color-ok)', false, 'tc'));
    nStrip.replaceChildren(...items);
    nStrip.hidden = !!window.__hsIdx;
  }

  /* radar: phân vị (0–10) trong toàn HOSE cùng loại hình; ngành = trung vị của các mã trong ngành */
  const isFin = (q) => !!(TT[q] && TT[q].loai && TT[q].loai !== 'doanh_nghiep');
  function defs(fin, X) {
    return [
      ['Tăng trưởng', (q) => TT[q].ln_yoy, (v) => 'LN cùng kỳ ' + sg(v, 0) + '%'],
      ['Hiệu quả', (q) => TT[q].ss && TT[q].ss.roe, (v) => 'ROE ' + n1(v, 1) + '%'],
      ['Sức khoẻ TC', (q) => { const s = TT[q].ss; if (!s) return null; if (fin && s.npl != null) return -s.npl; return s.de != null ? -s.de : null; },
        (v, q) => fin && TT[q].ss && TT[q].ss.npl != null ? 'Nợ xấu ' + n1(-v, 2) + '%' : 'Nợ/VCSH ' + n1(-v, 2)],
      fin ? null : ['Dòng tiền', (q) => TT[q].ss && TT[q].ss.cfo_ln, (v) => 'Dòng tiền KD = ' + n1(v, 0) + '% lợi nhuận'],
      ['Định giá', (q) => upside(TT[q]), (v) => 'Upside ' + sg(v, 0) + '%'],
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
    D.forEach(([ten, f, lab]) => {
      const vals = pool.map((q) => { const v = f(q); return v == null || !isFinite(v) ? null : +v; }).filter((v) => v != null);
      const sc = (v) => { if (v == null || !isFinite(v) || vals.length < 5) return null; const below = vals.filter((x) => x < v).length, eq = vals.filter((x) => x === v).length; return Math.round(((below + eq / 2) / vals.length) * 100) / 10; };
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
    body.replaceChildren(rdCtl, sub, svg);
    const ok = A.map((a, i) => ({ ten: a.ten, lab: a.lab, s: R_.me[i] })).filter((a) => a.s != null).sort((a, b) => b.s - a.s);
    const rows = ok.filter((a) => a.s >= 6).slice(0, 3).map((a) => [1, a]).concat(ok.filter((a) => a.s <= 4).slice(-3).reverse().map((a) => [0, a]));
    pm.replaceChildren(...(rows.length ? rows.map(([g, a]) => { const d = el('div', 'hs2-pm'); d.append(el('b', g ? 'hs2-up' : 'hs2-dn', g ? '+' : '−'), el('span', null, a.ten + ': ' + a.lab), el('b', g ? 'hs2-up' : 'hs2-dn', n1(a.s, 1))); return d; }) : [el('p', 'atl-note', 'Các trục đều quanh mức trung vị.')]));
    try { const nx = nhanXet(R_, useN, useC); if (nx) pm.appendChild(nx); } catch (e) {}
  }


  /* nhận xét tự sinh: mã · ngành · mã khác */
  function nhanXet(R_, useN, useC) {
    const A = R_.A, K = { 'Tăng trưởng': 'tt', 'Hiệu quả': 'hq', 'Sức khoẻ TC': 'sk', 'Dòng tiền': 'dt', 'Định giá': 'dg', 'Xu hướng giá': 'xh' };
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
    if (chung.length) bul.push(chung.map((k) => TEN[k]).join(', ').replace(/^./, (c) => c.toUpperCase()) + ' thấp là chuyện chung của ngành (ngành ' + chung.map((k) => f(ng[k])).join(', ') + '), không phải điểm yếu riêng' + (bds && isChung('dt') ? '. BĐS chi tiền làm dự án trước, ghi nhận doanh thu sau' : '') + '.');
    const line = (ma, P) => { if (P.length) bul.push(ma + ': ' + P.slice(0, 2).map((p) => p[2]).join('; ') + '.'); };
    line(CUR, pM); if (cm) line(cmpMa, pC);
    /* theo mùa */
    const N = dd('nhiet_ke'), nk = N && N[N.length - 1], sn = season(); let vz = nk ? Math.round(+nk.vung) : null;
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
    const base = pr.list.slice().sort((a, b) => (b.diem || 0) - (a.diem || 0));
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
    body.replaceChildren(el('p', 'atl-note', 'Nhóm ' + pr.me.nhom + ' · thứ tự mặc định theo long đầu · bấm cột để sắp xếp, bấm mã để mở hồ sơ'), w);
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
  function drawBCTC() {
    if (mode !== 'moi' || window.__hsIdx) { nBC.hidden = true; return; }
    const m = CUR; if (!m) return;
    if (!BC || BC.ma !== m) {
      if (BC && BC.loading === m) return;
      BC = { loading: m };
      fetch('data/cb/bctc/' + encodeURIComponent(m) + '.json?v=' + day).then((x) => x.ok ? x.json() : null).catch(() => null).then((j) => { if (CUR !== m) return; BC = j || { ma: m, none: 1 }; drawBCTC(); });
      return;
    }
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
    window.atlRedraw = function () { prevRedraw.apply(this, arguments); if (window.atlTab === 'ho-so') { hideIdxTabs(); if (mode === 'moi') { try { drawStrip(); } catch (e) {} } } };
  }
})();
