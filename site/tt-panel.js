/* Bảng "Thông tin" cạnh đồ thị: giao dịch, khối ngoại, biến động, định giá theo loại doanh nghiệp.
   Nhận dữ liệu nến từ trang đồ thị qua window.__ttData + sự kiện 'atl-tt'. Thiếu số nào thì ẩn dòng/khối đó. */
(function () {
  const stage = document.getElementById('dthi-stage'), btn = document.getElementById('dthi-tt-btn');
  if (!stage || !btn) return;   /* chạy cả ở các tab đồ thị mở thêm */
  const box = document.createElement('aside'); box.id = 'dthi-tt'; box.hidden = true; box.setAttribute('aria-label', 'Thông tin mã'); stage.appendChild(box);
  /* kéo mép trái để chỉnh bề ngang; bấm đúp về mặc định */
  const rz = el0('div'); rz.id = 'dthi-ttrz'; rz.hidden = true; rz.title = 'Kéo để chỉnh độ rộng (bấm đúp để về mặc định)'; stage.appendChild(rz);
  function el0(t) { return document.createElement(t); }
  const veLai = () => window.dispatchEvent(new Event('resize'));
  function datRong(w) { const root = document.documentElement; if (w >= 280) root.style.setProperty('--ttw', Math.min(560, Math.round(w)) + 'px'); else root.style.removeProperty('--ttw'); }
  try { datRong(+localStorage.getItem('atl-ttw')); } catch (e) {}
  const nhoRong = () => { try { localStorage.setItem('atl-ttw', String(parseInt(document.documentElement.style.getPropertyValue('--ttw'), 10) || '')); } catch (e) {} };
  rz.addEventListener('pointerdown', (e) => {
    e.preventDefault(); rz.setPointerCapture(e.pointerId); let ban = 0;
    const phai = box.getBoundingClientRect().right;
    const keo = (ev) => { datRong(Math.max(280, Math.min(phai - ev.clientX, stage.clientWidth - 360))); if (!ban) { ban = 1; requestAnimationFrame(() => { ban = 0; veLai(); }); } };
    const tha = () => { rz.removeEventListener('pointermove', keo); rz.removeEventListener('pointerup', tha); rz.removeEventListener('pointercancel', tha); nhoRong(); veLai(); };
    rz.addEventListener('pointermove', keo); rz.addEventListener('pointerup', tha); rz.addEventListener('pointercancel', tha);
  });
  rz.addEventListener('dblclick', () => { datRong(0); nhoRong(); veLai(); });
  window.addEventListener('storage', (e) => { if (e.key === 'atl-ttw') { datRong(+e.newValue); veLai(); } });
  const day = new Date().toISOString().slice(0, 13), CBC = {}, XC = {}, TD = {};
  const getJ = (C, u, k) => C[k] || (C[k] = fetch(u + '?v=' + day).then((r) => r.ok ? r.json() : null).catch(() => null).then((j) => { if (!j) delete C[k]; return j; }));
  /* mặc định bật trên máy tính; khoá mới để ai từng tắt bản cũ cũng thấy lại một lần */
  let on = null; try { on = localStorage.getItem('atl-tt2'); } catch (e) {}
  on = on == null ? window.innerWidth >= 1100 : on === '1';
  const dk = document.getElementById('dk-tt');

  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const ok = (v) => v != null && v !== '' && isFinite(v);
  const nf = (v, d) => Number(v).toLocaleString('vi-VN', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  const sg = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + nf(Math.abs(v), d);
  const cl = (v) => v > 0 ? 'up' : v < 0 ? 'dn' : '';
  const dm = (t) => t.slice(8, 10) + '/' + t.slice(5, 7);
  function sec(title, right) { const s = el('section'), h = el('div', 'tt-h'); h.append(el('b', null, title)); if (right) h.append(el('span', null, right)); s.append(h); return s; }
  /* dòng: tên · giá trị · cột mốc 5 năm (nếu có) */
  function row(s, k, v, c, ref) { const r = el('div', 'tt-r'); r.append(el('span', 'k', k), el('span', 'v' + (c ? ' ' + c : ''), v)); if (ref !== undefined) r.append(el('span', 'm', ref)); s.append(r); return r; }
  const NS = 'http://www.w3.org/2000/svg';
  const sv = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e; };

  /* ---------- khối từ nến ngày (giá nghìn đồng) ---------- */
  function head(D, cb) {
    const d = D.d, n = d.c.length, c = d.c[n - 1], p = n > 1 ? d.c[n - 2] : null, h = el('div', 'tt-top');
    const a = el('div'); a.append(el('b', 'ten', (cb && cb.ten) || D.ten || D.ma), el('span', 'sub', D.ma + (D.nganh ? ' · ' + D.nganh : '')));
    const b = el('div', 'gia ' + (p ? cl(c - p) : '')); b.append(el('b', null, nf(c, 2)));
    if (p) b.append(el('span', null, sg(c - p, 2) + ' / ' + sg((c / p - 1) * 100, 2) + '%'));
    h.append(a, b); return h;
  }
  function spark(d) {
    const a = d.c.slice(-20); if (a.length < 5) return null;
    const mn = Math.min(...a), mx = Math.max(...a), W = 300, H = 46, s = sec('20 PHIÊN');
    const g = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', class: 'tt-sp' });
    g.append(sv('polyline', { points: a.map((v, i) => (i * W / (a.length - 1)).toFixed(1) + ',' + (H - 3 - (v - mn) / ((mx - mn) || 1) * (H - 6)).toFixed(1)).join(' '), fill: 'none', stroke: a[a.length - 1] >= a[0] ? 'var(--sem-up)' : 'var(--sem-down)', 'stroke-width': 1.8, 'vector-effect': 'non-scaling-stroke' }));
    s.append(g); return s;
  }
  function giaoDich(D, cb) {
    const d = D.d, n = d.c.length, i = n - 1, s = sec('GIAO DỊCH', 'phiên ' + dm(d.t[i]));
    if (cb && n > 1) { /* trần/sàn HOSE ±7%, làm tròn theo bước giá */
      const ref = Math.round(d.c[i - 1] * 1000), tick = (x) => x < 10000 ? 10 : x < 50000 ? 50 : 100;
      const tr = Math.floor(ref * 1.07 / tick(ref * 1.07) + 1e-6) * tick(ref * 1.07), sa = Math.ceil(ref * 0.93 / tick(ref * 0.93) - 1e-6) * tick(ref * 0.93);
      row(s, 'Tham chiếu', nf(ref / 1000, 2));
      const r = row(s, 'Trần / Sàn', ''); const v = r.lastChild; v.append(el('span', 'tran', nf(tr / 1000, 2)), document.createTextNode(' / '), el('span', 'san', nf(sa / 1000, 2)));
    }
    row(s, 'Mở cửa', nf(d.o[i], 2));
    row(s, 'Cao / Thấp', nf(d.h[i], 2) + ' / ' + nf(d.l[i], 2));
    const prev = d.v.slice(Math.max(0, i - 10), i), tb = prev.length >= 5 ? prev.reduce((a, b) => a + b, 0) / prev.length : null;
    if (d.v[i] >= 10000) {
      row(s, 'Khối lượng', nf(d.v[i] / 1e6, 2) + ' tr');
      if (tb > 0) row(s, D.d.live ? 'So TB 10 phiên (đang chạy)' : 'So TB 10 phiên', sg((d.v[i] / tb - 1) * 100, 0) + '%', cl(d.v[i] - tb));
    }
    return s;
  }
  function ngoai(x) {
    if (!x || !x.nn || !x.t) return null;
    const t = x.t.slice(-10), a = x.nn.slice(-10); if (!a.some((v) => ok(v) && v !== 0)) return null;
    const last = a[a.length - 1], tong = a.reduce((s, v) => s + (ok(v) ? v : 0), 0), s = sec('KHỐI NGOẠI', 'tỷ đồng · đến ' + dm(t[t.length - 1]));
    if (ok(last)) row(s, 'Ròng phiên cuối', sg(last, 1), cl(last));
    row(s, 'Ròng ' + a.length + ' phiên', sg(tong, 1), cl(tong));
    const mx = Math.max(...a.map((v) => Math.abs(v || 0))) || 1, W = 300, H = 54, w = W / a.length;
    const g = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tt-nn' });
    a.forEach((v, i) => { const h = Math.abs(v || 0) / mx * (H / 2 - 2), r = sv('rect', { x: i * w + 4, width: w - 8, y: v > 0 ? H / 2 - h : H / 2, height: h, fill: v > 0 ? 'var(--sem-up)' : 'var(--sem-down)' }), tt = sv('title', {}); tt.textContent = dm(t[i]) + ': ' + sg(v || 0, 1) + ' tỷ'; r.append(tt); g.append(r); });
    g.append(sv('line', { x1: 0, x2: W, y1: H / 2, y2: H / 2, stroke: 'var(--color-border-line)' }));
    s.append(g); return s;
  }
  function tuDoanh(T, ma) {
    const r = T && (T.ma || []).find((q) => q.ma === ma); if (!r || !(ok(r.td3) && ok(r.td20))) return null;
    if (!r.td3 && !r.td20) return null;
    const s = sec('TỰ DOANH', 'tỷ đồng' + (T.ngay_td ? ' · đến ' + dm(T.ngay_td) : ''));
    row(s, 'Ròng ' + (T.cua_so || 3) + ' phiên', sg(r.td3, 1), cl(r.td3)); row(s, 'Ròng 20 phiên', sg(r.td20, 1), cl(r.td20));
    return s;
  }
  function bienDong(D, x) {
    const d = D.d, n = d.c.length, c = d.c[n - 1], s = sec('BIẾN ĐỘNG'), g = el('div', 'tt-bd');
    [['1 tuần', 5], ['1 th', 21], ['3 th', 63], ['6 th', 126], ['1 năm', 250]].forEach(([k, b]) => {
      if (n <= b) return; const v = (c / d.c[n - 1 - b] - 1) * 100, o = el('div', cl(v)); o.append(el('small', null, k), el('b', null, sg(v, 1) + '%')); g.append(o);
    });
    s.append(g);
    if (n >= 120) {
      const lo = Math.min(...d.l.slice(-250)), hi = Math.max(...d.h.slice(-250)), bar = el('div', 'tt-52'), i = el('i');
      i.style.left = Math.max(0, Math.min(100, (c - lo) / ((hi - lo) || 1) * 100)) + '%'; bar.append(i);
      const lb = el('div', 'tt-52l'); lb.append(el('span', null, '52 tuần ' + nf(lo, 2)), el('span', null, nf(hi, 2))); s.append(bar, lb);
    }
    const rs = x && x.rs ? x.rs[x.rs.length - 1] : null;
    if (ok(rs)) row(s, 'Sức mạnh giá (RS, 1–99)', nf(rs), rs >= 80 ? 'up' : '');
    return s;
  }

  /* ---------- định giá (giá trong cb: đồng) ---------- */
  function thanh(v2, P) {
    const bt = v2.kich_ban && v2.kich_ban[0] && v2.kich_ban[0].gia, hl = v2.gia_tb, vm = v2.vung_an_toan;
    if (!(bt > 0 && hl > 0 && vm > 0)) return null;
    const all = [bt, hl, vm, P], lo = Math.min(...all) * 0.88, hi = Math.max(...all) * 1.12, x = (v) => (v - lo) / (hi - lo) * 100;
    const w = el('div'), bar = el('div', 'tt-dg');
    [[bt, 'bt'], [vm, 'vm'], [hl, 'hl']].forEach(([v, c]) => { const m = el('i', c); m.style.left = x(v) + '%'; bar.append(m); });
    const dot = el('b'); dot.style.left = x(P) + '%'; bar.append(dot); w.append(bar);
    const s = el('div');
    row(s, 'Vùng mua (từ đây trở xuống)', nf(vm / 1000, 2), 'vm');
    row(s, 'Giá bất tử', nf(bt / 1000, 2), 'bt');
    row(s, 'Giá hợp lý · so giá', nf(hl / 1000, 2) + ' · ' + sg((hl / P - 1) * 100, 0) + '%', 'hl');
    w.append(s); return w;
  }
  function dinhGia(D, cb) {
    const out = []; if (!cb || !cb.dinh_gia) return out;
    const g = cb.dinh_gia, P = D.d.c[D.d.c.length - 1] * 1000, k = cb.gia > 0 ? P / cb.gia : 1, sk = cb.sk || {};
    const M = {}; (cb.chi_tieu || []).forEach((n) => (n.muc || []).forEach((m) => { M[m.ten] = m; }));
    const s1 = sec('ĐỊNH GIÁ', 'nghìn đồng');
    const t = g.v2 ? thanh(g.v2, P) : null; if (t) s1.append(t); else s1.append(el('p', 'tt-note', 'Chưa đủ điều kiện định giá.'));
    out.push(s1);
    const dvs = (v, dv) => nf(v, dv === 'lần' ? 2 : dv === 'ngày' ? 0 : 1) + (dv === '%' ? '%' : dv === 'lần' ? ' lần' : '');
    const mau = (m) => { if (!ok(m.gt) || !ok(m.tb5) || Math.abs(m.gt - m.tb5) <= Math.abs(m.tb5) * 0.03) return ''; return (m.gt > m.tb5) === (m.tot !== 'thap') ? 'up' : 'dn'; };
    const s2 = sec('CƠ BẢN', 'mức 5 năm');
    if (ok(g.pe_hien) && g.pe_hien > 0) row(s2, 'P/E', nf(g.pe_hien * k, 1), '', ok(g.pe_trung_vi) ? nf(g.pe_trung_vi, 1) : '');
    if (ok(g.pb_hien) && g.pb_hien > 0) row(s2, 'P/B', nf(g.pb_hien * k, 2), '', ok(g.pb_trung_vi) ? nf(g.pb_trung_vi, 2) : '');
    if (ok(g.eps_ttm)) row(s2, 'EPS 4 quý', nf(g.eps_ttm) + ' đ', '', '');
    if (ok(g.bvps)) row(s2, 'Giá sổ sách', nf(g.bvps) + ' đ', '', '');
    if (M.ROE) row(s2, 'ROE', dvs(M.ROE.gt, '%'), mau(M.ROE), dvs(M.ROE.tb5, ''));
    if (!M.ROE && g.rn && ok(g.rn.roe)) row(s2, 'ROE', nf(g.rn.roe, 1) + '%', '', '');
    if (ok(sk.cp_trieu)) row(s2, 'Vốn hóa', nf(Math.round(sk.cp_trieu * P / 1e5) * 100) + ' tỷ', '', '');
    out.push(s2);
    const TEN = { 'Biên lợi nhuận gộp': 'Biên gộp', 'Biên lợi nhuận ròng': 'Biên ròng', 'Nợ xấu NPL': 'Nợ xấu', 'CIR': 'Chi phí / thu nhập', 'LDR': 'Cho vay / huy động', 'Tăng trưởng tín dụng': 'Tăng tín dụng (quý)',
      'Số ngày thu tiền (DSO)': 'Ngày thu tiền', 'Số ngày tồn kho': 'Ngày tồn kho', 'Thanh toán hiện hành': 'Thanh toán ngắn hạn' };
    const LOAI = { ngan_hang: 'NGÂN HÀNG', chung_khoan: 'CHỨNG KHOÁN', bao_hiem: 'BẢO HIỂM', doanh_nghiep: 'DOANH NGHIỆP' };
    const s3 = sec('RIÊNG ' + (LOAI[cb.loai] || 'DOANH NGHIỆP'), 'mức 5 năm'); let n3 = 0;
    Object.keys(M).forEach((ten) => { const m = M[ten]; if (ten === 'ROE' || !ok(m.gt)) return; row(s3, TEN[ten] || ten, dvs(m.gt, m.dv), mau(m), ok(m.tb5) ? dvs(m.tb5, '') : ''); n3++; });
    const cf = ((cb.chat_luong && cb.chat_luong.tieu_chi) || []).find((c) => /Dòng tiền kinh doanh/.test(c.ten));
    const pc = cf && /^(-?\d+(?:\.\d+)?)% lợi nhuận/.exec(cf.gt || '');
    if (pc) { row(s3, 'Dòng tiền / lợi nhuận', nf(+pc[1]) + '%', cf.dat ? 'up' : 'dn', ''); n3++; }
    if (ok(cb.ev_ebit)) { row(s3, 'EV/EBIT', nf(cb.ev_ebit, 1), '', ''); n3++; }
    if (n3) out.push(s3);
    const tg = (g.ctck || []).map((c) => c.gia).filter((v) => v > 0);
    const tb = tg.length ? { gia: tg.reduce((a, b) => a + b, 0) / tg.length, n: tg.length } : g.mt_tb;
    if (tb && tb.gia > 0) { const s = sec('CTCK'), u = (tb.gia / P - 1) * 100; row(s, 'Giá mục tiêu (bình quân ' + tb.n + ' báo cáo)', nf(tb.gia / 1000, 1) + ' · ' + sg(u, 0) + '%', cl(u)); out.push(s); }
    if (cb.ky_bao_cao) out.push(el('p', 'tt-note', 'Số cơ bản theo báo cáo ' + cb.ky_bao_cao + '.'));
    return out;
  }

  /* ---------- vẽ ---------- */
  let seq = 0;
  function draw() {
    const D = window.__ttData; if (!on || !D || !D.d || !D.d.c || !D.d.c.length) return;
    const my = ++seq, ma = D.ma;
    Promise.all([getJ(CBC, 'data/cb/' + encodeURIComponent(ma) + '.json', ma), getJ(XC, 'data/chart/x/' + encodeURIComponent(ma) + '.json', ma), getJ(TD, 'data/ngoai_td.json', 'td')]).then(([cb, x, td]) => {
      if (my !== seq) return;
      const keep = box.dataset.ma === ma ? box.scrollTop : 0;
      const top = el('div', 'tt-hd'), close = el('button', null, '✕'); close.type = 'button'; close.setAttribute('aria-label', 'Đóng bảng thông tin'); close.onclick = () => set(false); top.append(el('b', null, 'Thông tin · ' + ma), close);
      box.replaceChildren(top, ...[head(D, cb), spark(D.d), giaoDich(D, cb), ngoai(x), tuDoanh(td, ma), bienDong(D, x), ...dinhGia(D, cb)].filter(Boolean));
      box.dataset.ma = ma; box.scrollTop = keep;
    });
  }
  /* đang mở bảng phụ (Thị trường, Bộ lọc…) thì tạm ẩn, đóng bảng phụ là hiện lại */
  function apply() {
    const v = on && !window.atlDocked;
    box.hidden = !v; rz.hidden = !v || window.innerWidth <= 900; stage.classList.toggle('tt-on', v); btn.setAttribute('aria-pressed', String(v)); if (dk) dk.setAttribute('aria-pressed', String(v));
    if (v) draw();
    setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
  }
  function set(v) { on = v; try { localStorage.setItem('atl-tt2', v ? '1' : '0'); } catch (e) {} apply(); }
  window.atlTT = (v) => set(v === undefined ? !on : v);
  btn.addEventListener('click', () => set(!on));
  window.addEventListener('atl-tt', draw);
  window.addEventListener('atl-dock', apply);
  window.addEventListener('storage', (e) => { if (e.key === 'atl-tt2') { on = e.newValue === '1'; apply(); } });   /* các tab đồ thị mở thêm bật/tắt cùng nhau */
  apply();
})();
