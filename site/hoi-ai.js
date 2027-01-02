/* hoi-ai.js — phần "Trả lời sẵn" của khung Hỏi AI và phần đọc đồ thị cho AI.
   Không gọi mô hình AI nào: nhận ý câu hỏi, lấy số đang có trên trang rồi điền vào câu trả lời.
   window.ATLHOI = { tl(q, o): Promise<{t, ma, y}|null>, ma(q), doThi(), sau(q) }.  Thử bằng node: module.exports. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : {}, DAY = function () { return new Date().toISOString().slice(0, 10); };
  function dd(k) { try { var d = W.dash && W.dash.data(k); return d && d.status === 'ok' ? d.data || [] : []; } catch (e) { return []; } }
  function so(x, d) { return x == null || !isFinite(+x) ? '—' : (+x).toLocaleString('vi-VN', { minimumFractionDigits: d == null ? 0 : d, maximumFractionDigits: d == null ? 1 : d }); }
  function dau(x, d) { return x == null || !isFinite(+x) ? '—' : (+x > 0 ? '+' : +x < 0 ? '−' : '') + so(Math.abs(+x), d == null ? 1 : d); }
  function dong(x) { return so(Math.round(x), 0) + 'đ'; }
  function ngan(x) { return so(x, x < 100 ? 2 : 1); }
  function ngay(s) { s = String(s || ''); return s.length >= 10 ? s.slice(8, 10) + '/' + s.slice(5, 7) : s; }
  function cuoi(a) { return a && a.length ? a[a.length - 1] : null; }
  function T(v) { return v === true || v === 'true'; }
  /* bỏ dấu để nhận câu gõ không dấu */
  function bo(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9%/&+.\- ]+/g, ' ').replace(/\s+/g, ' ').trim(); }

  /* ---------- nhận mã cổ phiếu ---------- */
  var CHU = 'tin can ban hai nam ben sao tra cho gia vay lai tay dat hay cao may the con mai mua nen vao mot nhu nay kia hon tot xau ngay tab web vua vay dau giu ong anh chi toi cac cua khi neu voi tren duoi sau truoc bao hom qua roi luc tien lam gi thi nua lon nho tang giam het dang chua thu nhat sap tuc quy quat san vni ceo cap'.split(' ');
  var MAS = null;
  function dsMa() { if (MAS && MAS.n) return MAS; var o = { n: 0 }; ['ho_so', 'xep_hang', 'co_ban'].forEach(function (k) { dd(k).forEach(function (r) { if (r.ma && r.loai !== 'chi_so' && !o[r.ma]) { o[r.ma] = 1; o.n++; } }); }); return (MAS = o); }
  var TENG = { vingroup: 'VIC', vinhomes: 'VHM', vincom: 'VRE', vinpearl: 'VPL', 'hoa phat': 'HPG', 'hoa sen': 'HSG', vietcombank: 'VCB', vietinbank: 'CTG', bidv: 'BID', techcombank: 'TCB', vpbank: 'VPB', hdbank: 'HDB', sacombank: 'STB', tpbank: 'TPB', vinamilk: 'VNM', masan: 'MSN', 'the gioi di dong': 'MWG', vietjet: 'VJC', 'vietnam airlines': 'HVN', petrolimex: 'PLX', novaland: 'NVL', 'dat xanh': 'DXG', 'khang dien': 'KDH', gelex: 'GEX', 'bao viet': 'BVH' };
  function ma(q) {
    var M = dsMa(), out = [], qb = ' ' + bo(q) + ' ';
    Object.keys(TENG).forEach(function (k) { if (qb.indexOf(' ' + k + ' ') >= 0 && M[TENG[k]]) out.push(TENG[k]); });
    (String(q || '').match(/[A-Za-zÀ-ỹĐđ0-9]+/g) || []).forEach(function (w) {
      if (!/^[A-Za-z][A-Za-z0-9]{2}$/.test(w)) return; var U = w.toUpperCase();
      if (!M[U] || out.indexOf(U) >= 0) return;
      if (w !== U && CHU.indexOf(w.toLowerCase()) >= 0) return;
      out.push(U);
    });
    return out;
  }

  /* ---------- mùa thị trường ---------- */
  function mua() {
    var N = dd('nhiet_ke'), k = cuoi(N); if (!k) return null;
    var Z = (W.atlZ || {})[Math.round(+k.vung)] || {}, lanh = Math.round(+k.vung) === 7 && +k.tb7 < 45;
    return { k: k, ten: Z.ten || '', tt: Z.tt || '', ct: lanh ? 'Thị trường đang lạnh lại, chưa vội mua thêm.' : Z.ct || '', tb7: +k.tb7, z: Math.round(+k.vung), truoc: N.length > 5 ? +N[N.length - 6].tb7 : null };
  }
  function dongMua(m) { return m ? 'Thị trường đang ở mùa ' + m.ten + ', Nhiệt kế ' + so(m.tb7, 1) + '. Tỷ trọng cổ phiếu: ' + m.tt + '.' : ''; }

  var J = {};
  function lay(u) { if (J[u] && J[u].luc > Date.now() - 6e5) return J[u].p; var p = fetch(u + '?v=' + DAY(), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); J[u] = { p: p, luc: Date.now() }; p.then(function (x) { if (!x) delete J[u]; }); return p; }
  function song() { return W.atlTai ? W.atlTai('trong_phien.json').catch(function () { return null; }) : Promise.resolve(null); }
  function han(p, ms, thay) { return Promise.race([p, new Promise(function (r) { setTimeout(function () { r(thay); }, ms); })]); }
  function doi(x) { return x && W.__gmoi ? W.__gmoi(x) : x; }

  /* ---------- hồ sơ một mã: dùng đúng bộ luật của tab Hồ sơ mã ---------- */
  function hoSo(m, kt) {
    return Promise.all([lay('data/cb/' + m + '.json'), han(song(), 2500, null), kt ? lay('data/bo_loc_ct.json') : null]).then(function (v) {
      var x = doi(v[0]), L = v[1], r = dd('ho_so').filter(function (q) { return q.ma === m; })[0] || null, xr = dd('xep_hang').filter(function (q) { return q.ma === m; })[0] || null;
      var P = r ? +r.gia * 1000 : x ? x.gia : null, pct = r ? r.p1 : null, tr = false, nk = cuoi(dd('nhiet_ke')), lp = L && L.pct_ma && L.pct_ma[m];
      if (lp && lp[2] > 0 && P && Math.abs(lp[2] * 1000 / P - 1) < 0.16) { P = Math.round(lp[2] * 1000); pct = lp[0]; tr = !!L.dang_giao_dich; }
      var rows = dd('gia_ngay').filter(function (q) { return q.ma === m; });
      var H = null; try { H = r && W.atlKeHoach ? W.atlKeHoach(r, rows, x, nk, { rs: xr ? xr.rs60 : null, P: P }) : null; } catch (e) { }
      var B = v[2] && ((v[2].rows || v[2].ma || (Array.isArray(v[2]) ? v[2] : [])).filter ? (v[2].rows || v[2].ma || v[2]).filter(function (q) { return q.ma === m; })[0] : null) || null;
      return { m: m, x: x, r: r, xr: xr, P: P, pct: pct, tr: tr, H: H, B: B, v2: x && x.dinh_gia && x.dinh_gia.v2 || null, dg: x && x.dinh_gia || {} };
    });
  }
  function kl(F) {
    var H = F.H, d50 = F.r && +F.r.ma50 && F.P / 1000 < +F.r.ma50; if (!H) return '';
    var M = { 'MUA CÓ ĐIỀU KIỆN': 'Mua có điều kiện', 'THĂM DÒ': 'Mua phần nhỏ', 'GIAO DỊCH THEO XU HƯỚNG': 'Giao dịch theo xu hướng', 'NẮM GIỮ': 'Nắm giữ', 'CHỐT LỜI DẦN': 'Chốt lời dần' };
    if ((H.rec === 'MUA CÓ ĐIỀU KIỆN' || H.rec === 'GIAO DỊCH THEO XU HƯỚNG') && d50) return 'Chờ giá vượt MA50';
    if (M[H.rec]) return M[H.rec];
    return (H.val || H.gro) && !H.trap && !H.red ? (d50 ? 'Chờ giá vượt MA50' : 'Chờ giá xác nhận') : 'Đứng ngoài';
  }
  function dau1(F) { return F.m + (F.r && F.r.ten || F.x && F.x.ten ? ' (' + (F.r && F.r.ten || F.x.ten) + ')' : '') + ': ' + dong(F.P) + (F.pct != null ? ' (' + dau(F.pct, 2) + '%)' : '') + (F.tr ? ', giá trong phiên' : ''); }
  function lenh(m) { return dd('hom_nay').filter(function (x) { return x.ma === m; }); }
  function dongLenh(m) {
    var a = lenh(m), g = a.filter(function (x) { return x.loai === 'ĐANG GIỮ'; })[0], b = a.filter(function (x) { return x.loai === 'MUA'; })[0], t = a.filter(function (x) { return x.loai === 'THEO DÕI'; })[0], d = dd('lenh_dai').filter(function (x) { return x.ma === m && x.trang_thai === 'Đang giữ'; })[0];
    if (g) return 'Tín hiệu ngắn hạn: đang giữ từ ' + ngay(g.ngay_tin_hieu) + (g.gia_mua ? ', mua ' + ngan(g.gia_mua) : '') + (g.lai_lo_pct != null ? ', ' + (g.lai_lo_pct >= 0 ? 'lãi ' : 'lỗ ') + so(Math.abs(g.lai_lo_pct), 1) + '%' : '') + (g.cat_lo ? ', cắt lỗ ' + ngan(g.cat_lo) : '') + '.';
    if (b) return 'Tín hiệu ngắn hạn: MUA ngày ' + ngay(b.ngay_tin_hieu) + (b.cat_lo ? ', cắt lỗ ' + ngan(b.cat_lo) : '') + (b.muc_tieu_1 ? ', mục tiêu ' + ngan(b.muc_tieu_1) : '') + '.';
    if (d) return 'Lệnh theo xu hướng: đang giữ.';
    if (t) return 'Tín hiệu ngắn hạn: đang theo dõi, chưa đủ điều kiện mua.';
    return 'Hôm nay chưa có tín hiệu mua ngắn hạn.';
  }
  function dongGia(F) {
    var v = F.v2; if (!v || !(v.gia_tb > 0) || !(F.P > 0)) return '';
    var up = (v.gia_tb / F.P - 1) * 100, lo = v.kich_ban ? Math.min.apply(null, v.kich_ban.map(function (a) { return a.gia; })) : null;
    return 'Giá hợp lý khoảng ' + dong(v.gia_tb) + ' (' + (up >= 0 ? 'cao hơn' : 'thấp hơn') + ' thị giá ' + so(Math.abs(up), 0) + '%)' + (lo ? ', giá bất tử ' + dong(lo) : '') + (v.vung_an_toan ? ', vùng mua từ ' + dong(v.vung_an_toan) + ' trở xuống' : '') + '.';
  }
  function reDat(F) { var v = F.v2; if (!v || !(v.gia_tb > 0)) return null; if (v.vung_an_toan && F.P <= v.vung_an_toan) return 'RẺ so với giá hợp lý'; if (F.P <= v.gia_tb) return 'thấp hơn giá hợp lý nhưng chưa vào vùng mua'; return F.P > v.gia_tb * 1.2 ? 'ĐẮT so với giá hợp lý' : 'cao hơn giá hợp lý một chút'; }
  function vi(s) { return String(s || '').replace(/(\d)\.(\d{1,2})(?=%|x| lần)/g, '$1,$2').replace(/trung vị/g, 'mức giữa'); }
  function sach(s) { return String(s || '').replace(/thăm dò/gi, 'mua phần nhỏ'); }
  function khongCo(m) { return 'Web chưa có dữ liệu mã ' + m + '.'; }

  function aMua(m) {
    return hoSo(m).then(function (F) {
      if (!F.P) return khongCo(m); var M = mua(), H = F.H, k = kl(F), o = [dau1(F)];
      if (k) o.push('Kết luận trung, dài hạn: ' + k.toUpperCase() + '. ' + sach(H.why));
      o.push(dongLenh(m));
      if (H && H.steps && H.steps.length) o.push(/^(Đứng ngoài|Chờ)/.test(k) ? 'Chưa mua ngay. Khi nào mới xét mua:' : 'Kế hoạch:');
      if (H && H.steps) H.steps.filter(function (s) { return ['td', 'tang', 'giu', 'thoat'].indexOf(s.k) >= 0; }).slice(0, 3).forEach(function (s) { o.push('- ' + s.n + ': ' + sach(s.c) + (s.x && s.k !== 'thoat' ? '. ' + s.x : '') + '.'); });
      var g = dongGia(F); if (g) o.push(g);
      o = o.concat(dangBat(m));
      if (M) o.push(dongMua(M));
      o.push('Mua rồi phải chờ T+2 mới bán được, nên không mua đuổi khi giá đang tăng mạnh.');
      return o.join('\n');
    });
  }
  function aGia(m) {
    return hoSo(m).then(function (F) {
      if (!F.P) return khongCo(m); var o = [dau1(F)], r = reDat(F), d = F.dg;
      if (!r && d.pe_hien == null && d.pb_hien == null) { o.push('Mã này chưa có định giá trên web' + (d.bvps != null && d.bvps <= 0 ? ' vì vốn chủ âm' : '') + '.'); return o.join('\n'); }
      if (r) o.push('Giá đang ' + r + '.');
      var g = dongGia(F); if (g) o.push('- ' + g);
      if (d.pe_hien != null) o.push('- P/E ' + so(d.pe_hien, 1) + ' lần' + (d.pe_trung_vi ? ', mức giữa 5 năm ' + so(d.pe_trung_vi, 1) : '') + '.');
      if (d.pb_hien != null) o.push('- P/B ' + so(d.pb_hien, 2) + ' lần' + (d.pb_trung_vi ? ', mức giữa 5 năm ' + so(d.pb_trung_vi, 2) : '') + '.');
      if (d.mt_tb && d.mt_tb.gia) o.push('- Giá mục tiêu của công ty chứng khoán: ' + dong(d.mt_tb.gia) + (d.mt_tb.n > 1 ? ' (bình quân ' + d.mt_tb.n + ' báo cáo)' : '') + '.');
      if (F.H && F.H.trap) o.push('Cẩn thận: giá rẻ nhưng lợi nhuận đang giảm cả quý lẫn 4 quý.');
      o.push('Rẻ chưa phải tín hiệu mua. Kết luận hiện tại: ' + (kl(F) || 'chưa có') + '.');
      return o.join('\n');
    });
  }
  function aCoBan(m) {
    return hoSo(m).then(function (F) {
      if (!F.x) return khongCo(m) + (F.P ? ' (phần tài chính)' : ''); var o = [dau1(F) + (F.x.ky_bao_cao ? '. Báo cáo ' + F.x.ky_bao_cao : '')], c = F.x.chat_luong;
      (F.x.nhan_xet || []).slice(0, 4).forEach(function (s) { o.push('- ' + vi(s)); });
      if (c && c.tong) { o.push('Chất lượng: đạt ' + c.dat + '/' + c.tong + ' tiêu chí.'); var k = (c.tieu_chi || []).filter(function (t) { return t.dat === false; }).slice(0, 3); if (k.length) o.push('Chưa đạt: ' + k.map(function (t) { return t.ten.charAt(0).toLowerCase() + t.ten.slice(1) + ' (' + vi(t.gt) + ')'; }).join('; ') + '.'); }
      return o.join('\n');
    });
  }
  function tenCB(id) { var L = W.ATLTH && W.ATLTH.list || [], d = L.filter(function (x) { return x.id === id; })[0]; return d ? d.name.replace(/^ATL: /, '') : id; }
  function aKyThuat(m) {
    return Promise.all([hoSo(m, 1), kd()]).then(function (V) {
      var F = V[0], K = V[1];
      if (!F.r) return khongCo(m); var r = F.r, c = F.P / 1000, o = [dau1(F)], t = [];
      [['MA20', r.ma20], ['MA50', r.ma50], ['MA200', r.ma200]].forEach(function (q) { if (+q[1]) t.push((c > +q[1] ? 'trên ' : 'dưới ') + q[0] + ' (' + ngan(+q[1]) + ')'); });
      if (t.length) o.push('- Giá đang ' + t.join(', ') + '.');
      if (+r.bb_duoi) o.push('- Dải Bollinger: dưới ' + ngan(+r.bb_duoi) + ', trên ' + ngan(+r.bb_tren) + '.');
      if (F.xr && F.xr.rs60 != null) o.push('- Sức mạnh giá 60 phiên: ' + so(F.xr.rs60, 0) + '/100' + (F.xr.rs60 > 80 ? ' (mạnh)' : F.xr.rs60 < 40 ? ' (yếu)' : '') + '; hạng ' + F.xr.hang + '/' + F.xr.so_ma_nhom + ' trong nhóm ' + F.xr.nhom + '.');
      if (F.H && F.H.K) o.push('- ' + F.H.K.ten + (F.H.K.dong ? ' (' + F.H.K.dong + ')' : '') + '.');
      if (F.B && W.ATLTH) {   /* chỉ báo thử ra tốt hơn đứng trước, kèm kết quả thử */
        var tk = K && K.tom || {}, xep = function (h) { return Object.keys(h || {}).filter(function (k) { return h[k] === 0; }).sort(function (a, b) { var x = tk[a], y = tk[b]; return (y ? y.a23 != null ? y.a23 : 0 : -99) - (x ? x.a23 != null ? x.a23 : 0 : -99); }); }, ghi = function (k) { var t = tk[k]; return tenCB(k) + (t ? ' (thử toàn sàn: thắng ' + so(t.w, 0) + '%, từ 7/2023 ' + dau(t.a23, 1) + '%/lệnh)' : ''); }, u = xep(F.B.sg), b = xep(F.B.ss);
        if (u.length) o.push('- Vừa báo MUA phiên ' + ngay(F.B.ngay) + ': ' + u.slice(0, 5).map(ghi).join(', ') + (u.length > 5 ? ' và ' + (u.length - 5) + ' chỉ báo khác' : '') + '.'); if (b.length) o.push('- Vừa báo BÁN phiên ' + ngay(F.B.ngay) + ': ' + b.slice(0, 5).map(ghi).join(', ') + (b.length > 5 ? ' và ' + (b.length - 5) + ' chỉ báo khác' : '') + '.');
      }
      o = o.concat(dangBat(m));
      o.push('Kết luận: ' + (kl(F) || 'chưa có') + '.');
      return o.join('\n');
    });
  }
  function aSo(a, b) {
    return Promise.all([hoSo(a), hoSo(b)]).then(function (v) {
      var A = v[0], B = v[1]; if (!A.P || !B.P) return khongCo(!A.P ? a : b);
      var roe = function (F) { var g = null; ((F.x && F.x.chi_tieu) || []).forEach(function (n) { n.muc.forEach(function (k) { if (k.ten === 'ROE') g = k.gt; }); }); return g; }, up = function (F) { return F.v2 && F.v2.gia_tb ? (F.v2.gia_tb / F.P - 1) * 100 : null; };
      var R = [['Giá', dong(A.P), dong(B.P)], ['1 tháng', A.xr && dau(A.xr.p1t) + '%', B.xr && dau(B.xr.p1t) + '%'], ['3 tháng', A.xr && dau(A.xr.p3t) + '%', B.xr && dau(B.xr.p3t) + '%'], ['Sức mạnh giá', A.xr && so(A.xr.rs60, 0), B.xr && so(B.xr.rs60, 0)],
        ['P/E', so(A.dg.pe_hien, 1), so(B.dg.pe_hien, 1)], ['P/B', so(A.dg.pb_hien, 2), so(B.dg.pb_hien, 2)], ['ROE', roe(A) != null ? so(roe(A), 1) + '%' : null, roe(B) != null ? so(roe(B), 1) + '%' : null], ['So với giá hợp lý', up(A) != null ? dau(up(A), 0) + '%' : null, up(B) != null ? dau(up(B), 0) + '%' : null], ['Kết luận', kl(A), kl(B)]];
      var o = ['| Chỉ tiêu | ' + a + ' | ' + b + ' |'].concat(R.map(function (q) { return '| ' + q[0] + ' | ' + (q[1] || '—') + ' | ' + (q[2] || '—') + ' |'; })), D = [];
      if (A.xr && B.xr && A.xr.rs60 != null && B.xr.rs60 != null && A.xr.rs60 !== B.xr.rs60) D.push((A.xr.rs60 > B.xr.rs60 ? a : b) + ' mạnh hơn về giá');
      if (up(A) != null && up(B) != null && Math.abs(up(A) - up(B)) >= 1) D.push((up(A) > up(B) ? a : b) + ' rẻ hơn so với giá hợp lý');
      if (roe(A) != null && roe(B) != null && roe(A) !== roe(B)) D.push((roe(A) > roe(B) ? a : b) + ' sinh lời trên vốn cao hơn');
      o.push(''); if (D.length) o.push(D.join('; ') + '.'); o.push('"So với giá hợp lý" dương là giá còn thấp hơn mức hợp lý.');
      return o.join('\n');
    });
  }

  /* ---------- thị trường ---------- */
  function aPha(q) {
    var m = mua(); if (!m) return null; var o = [dongMua(m), m.ct], vay = /margin|\bvay\b|full|tat tay|all in|don bay/.test(q);
    if (vay) o.unshift('Không nên dùng margin hay dồn hết tiền lúc này. Khi thử trên dữ liệu 2020–2026, vay thêm chỉ làm lỗ sâu hơn chứ không tăng lãi.');
    if (m.truoc != null) o.push('- Nhiệt kế 5 phiên trước: ' + so(m.truoc, 1) + (m.tb7 < m.truoc - 0.5 ? ', đang giảm.' : m.tb7 > m.truoc + 0.5 ? ', đang tăng.' : ', gần như đi ngang.'));
    if (m.k.tang != null) o.push('- Phiên ' + ngay(m.k.ngay) + ': ' + so(m.k.tang, 0) + ' mã tăng, ' + so(m.k.giam, 0) + ' mã giảm; ' + so(m.k.tran, 0) + ' trần, ' + so(m.k.san, 0) + ' sàn.');
    return Promise.resolve(o.join('\n'));
  }
  function aDay() {
    var m = mua(); return Promise.all([lay('data/dinh_gia_thi_truong.json'), lay('data/cau_truc_thi_truong.json')]).then(function (v) {
      var pe = v[0] && v[0].pe, c = v[1], o = ['Chưa thể nói chắc thị trường đã tạo đáy. Đang có:'];
      if (m) o.push('- Nhiệt kế ' + so(m.tb7, 1) + (m.truoc != null ? ' (5 phiên trước ' + so(m.truoc, 1) + ')' : '') + ', mùa ' + m.ten + '.');
      if (c && c.tren_ma50 != null) o.push('- ' + so(c.tren_ma50, 0) + '% số mã trên MA50, ' + so(c.tren_ma200, 0) + '% trên MA200 (' + ngay(c.ngay) + ').');
      if (pe && pe.hien_tai) o.push('- P/E thị trường ' + so(pe.hien_tai, 2) + ' lần, rẻ hơn ' + so(100 - pe.pct_thap_hon, 0) + '% số phiên từ ' + String(pe.tu_ngay).slice(0, 4) + '.');
      o.push('Giá rẻ không có nghĩa là đã hết giảm. Đáng tin hơn khi Nhiệt kế quay lên và số mã trên MA50 tăng dần.');
      if (m) o.push('Tỷ trọng cổ phiếu hiện tại: ' + m.tt + '. ' + m.ct);
      return o.join('\n');
    });
  }
  function aPE() {
    return lay('data/dinh_gia_thi_truong.json').then(function (j) {
      if (!j || !j.pe) return null; var p = j.pe, b = j.pb, xp = p.xvin && cuoi(p.xvin), xb = b && b.xvin && cuoi(b.xvin);
      var o = ['| Ngày ' + ngay(p.ngay) + ' | VN-Index | Loại nhóm Vin |', '| P/E | ' + so(p.hien_tai, 2) + ' | ' + so(xp, 2) + ' |']; if (b) o.push('| P/B | ' + so(b.hien_tai, 2) + ' | ' + so(xb, 2) + ' |'); o.push('');
      o.push('P/E đang rẻ hơn ' + so(100 - p.pct_thap_hon, 0) + '% số phiên từ ' + String(p.tu_ngay).slice(0, 4) + ' (mức giữa ' + so(p.trung_vi, 1) + ' lần).');
      if (p.day && p.day.length) o.push('Các đáy trước: ' + p.day.map(function (t) { var v = (p.chuoi.filter(function (c) { return c[0] <= t; }).pop() || [])[1]; return +t.slice(5, 7) + '/' + t.slice(0, 4) + ' ' + so(v, 1) + ' lần'; }).join(', ') + '.');
      var m = mua(); o.push('Rẻ chưa có nghĩa là đáy. ' + (m ? 'Tỷ trọng vẫn theo Nhiệt kế: ' + m.tt + '.' : '')); return o.join('\n');
    });
  }
  function aNganh() {
    var X = dd('xep_hang'), D = dd('dong_tien_nganh'), g = {}; if (!X.length) return null;
    X.forEach(function (r) { if (r.nhom) (g[r.nhom] = g[r.nhom] || []).push(r); });
    var A = Object.keys(g).map(function (k) { var a = g[k], n = a.length, tb = function (f) { return a.reduce(function (s, r) { return s + (+r[f] || 0); }, 0) / n; }; return { k: k, n: n, rs: tb('rs60'), p1: tb('p1t'), ma: a.filter(function (r) { return T(r.tren_ma50); }).length / n * 100, ld: a.slice().sort(function (p, q) { return p.hang - q.hang; }).slice(0, 3).map(function (r) { return r.ma; }) }; }).filter(function (r) { return r.n >= 3; }).sort(function (p, q) { return q.rs - p.rs; });
    var o = ['5 nhóm mạnh nhất theo sức mạnh giá 60 phiên:', '| Nhóm | Sức mạnh | 1 tháng | Trên MA50 | Đứng đầu |'];
    A.slice(0, 5).forEach(function (r) { o.push('| ' + r.k + ' | ' + so(r.rs, 0) + ' | ' + dau(r.p1) + '% | ' + so(r.ma, 0) + '% số mã | ' + r.ld.join(', ') + ' |'); });
    o.push(''); o.push('Yếu nhất: ' + A.slice(-3).reverse().map(function (r) { return r.k; }).join(', ') + '.');
    var m = mua(); o.push('Đây là thứ tự để ưu tiên theo dõi, không phải tín hiệu mua.' + (m ? ' Tỷ trọng chung vẫn là ' + m.tt + '.' : '')); return Promise.resolve(o.join('\n'));
  }
  function nhomCua(q) { var X = dd('xep_hang'), t = {}, best = null; X.forEach(function (r) { if (r.nhom) t[r.nhom] = 1; }); Object.keys(t).forEach(function (k) { bo(k).split(/ & |,| va /).concat([bo(k)]).forEach(function (p) { p = p.trim(); if (p.length >= 4 && (' ' + q + ' ').indexOf(' ' + p + ' ') >= 0 && (!best || p.length > best[1])) best = [k, p.length]; }); }); return best && best[0]; }
  function aNhom(k) {
    var a = dd('xep_hang').filter(function (r) { return r.nhom === k; }).sort(function (p, q) { return p.hang - q.hang; }), n = a.length; if (!n) return null;
    var o = ['Nhóm ' + k + ', ' + n + ' mã, ' + a.filter(function (r) { return T(r.tren_ma50); }).length + ' mã trên MA50.', '| Hạng | Mã | Giá | 1 tháng | Sức mạnh |'];
    a.slice(0, 6).forEach(function (r) { o.push('| ' + r.hang + ' | ' + r.ma + ' | ' + ngan(r.gia) + ' | ' + dau(r.p1t) + '% | ' + so(r.rs60, 0) + ' |'); });
    o.push(''); o.push('Hỏi thêm từng mã, VD: "' + a[0].ma + ' có nên mua?"'); return Promise.resolve(o.join('\n'));
  }
  function aTinHieu(q) {
    var H = dd('hom_nay'), D = dd('lenh_dai').filter(function (x) { return x.trang_thai === 'Đang giữ'; }), m = mua(), B = H.filter(function (x) { return x.loai === 'MUA'; }), G = H.filter(function (x) { return x.loai === 'ĐANG GIỮ'; }), K = H.filter(function (x) { return x.loai === 'THEO DÕI'; }), o = [];
    if (!H.length && !D.length && !m) return null;
    o.push(B.length ? 'Tín hiệu MUA: ' + B.map(function (x) { return x.ma + (x.gia_khuyen_nghi ? ' ' + ngan(x.gia_khuyen_nghi) : '') + (x.cat_lo ? ' (cắt lỗ ' + ngan(x.cat_lo) + ')' : ''); }).join(', ') + '.' : 'Hôm nay chưa có mã nào đạt điều kiện MUA.');
    if (G.length) { o.push('Đang giữ ngắn hạn:'); G.slice(0, 8).forEach(function (x) { o.push('- ' + x.ma + (x.gia_mua ? ' mua ' + ngan(x.gia_mua) : '') + (x.gia_hien_tai ? ', nay ' + ngan(x.gia_hien_tai) : '') + (x.lai_lo_pct != null ? ' (' + dau(x.lai_lo_pct) + '%)' : '') + (x.cat_lo ? ', cắt lỗ ' + ngan(x.cat_lo) : '')); }); }
    if (D.length) o.push('Đang giữ theo xu hướng: ' + D.map(function (x) { return x.ma; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 10).join(', ') + '.');
    if (K.length) o.push('Đang theo dõi, chưa mua: ' + K.map(function (x) { return x.ma; }).slice(0, 10).join(', ') + '.');
    if (m) o.push(dongMua(m)); return Promise.resolve(o.join('\n'));
  }
  function aPhien(q) {
    return han(song(), 4000, null).then(function (L) {
      if (!L || !L.chi_so) return null; var v = L.chi_so.filter(function (x) { return x.ma === 'VNINDEX'; })[0], d = L.do_rong || {}, t = L.thanh_khoan || {}, n = L.khoi_ngoai || {}, o = [];
      var ds = function (a, f) { return (a || []).slice(0, 5).map(f).join(', '); };
      if (v) o.push('VN-Index ' + so(v.gia, 2) + ' (' + dau(v.pct, 2) + '%), ' + (L.dang_giao_dich ? 'đang giao dịch, lúc ' + L.gio : 'ngày ' + ngay(L.ngay)) + '.');
      if (d.tang != null) o.push('- ' + d.tang + ' mã tăng, ' + d.giam + ' mã giảm; ' + d.tran + ' trần, ' + d.san + ' sàn.');
      if (L.vin && L.vin.pct != null) o.push('- Nếu bỏ nhóm Vin, chỉ số ' + dau(L.vin.pct, 2) + '%.');
      if (t.gtgd_ty) o.push('- Giá trị giao dịch ' + so(t.gtgd_ty, 0) + ' tỷ' + (t.ty_le ? ', bằng ' + so(t.ty_le * (t.ty_le < 5 ? 100 : 1), 0) + '% bình quân 20 phiên' : '') + '.');
      if (n.rong_ty != null) { o.push('- Khối ngoại ' + (n.rong_ty >= 0 ? 'mua' : 'bán') + ' ròng ' + so(Math.abs(n.rong_ty), 0) + ' tỷ.'); if (/ngoai/.test(q)) { o.push('- Mua nhiều: ' + ds(n.top_mua, function (x) { return x.ma + ' ' + so(Math.abs(x.rong_ty), 0) + ' tỷ'; }) + '.'); if (n.top_ban) o.push('- Bán nhiều: ' + ds(n.top_ban, function (x) { return x.ma + ' ' + so(Math.abs(x.rong_ty), 0) + ' tỷ'; }) + '.'); } }
      o.push('- Tăng mạnh: ' + ds(L.top_tang, function (x) { return x.ma + ' ' + dau(x.pct, 1) + '%'; }) + '.'); o.push('- Giảm mạnh: ' + ds(L.top_giam, function (x) { return x.ma + ' ' + dau(x.pct, 1) + '%'; }) + '.');
      return o.join('\n');
    });
  }
  function aQuy() {
    return lay('data/quy_mo.json').then(function (j) {
      if (!j || !j.tong) return null; var t = j.tong, o = [j.nhan_ky + ', ' + t.so_quy + ' quỹ cổ phiếu đang để ' + so(t.pct_cp_nav, 1) + '% tài sản vào cổ phiếu và ' + so(t.pct_tien_nav, 1) + '% tiền mặt.'];
      var M = (j.ma || []).slice(), n = M.filter(function (m) { return m.pct_quy_nam_giu; }).sort(function (a, b) { return b.pct_quy_nam_giu - a.pct_quy_nam_giu; }).slice(0, 5), g = M.sort(function (a, b) { return (b.gia_tri_nam_giu_ty || 0) - (a.gia_tri_nam_giu_ty || 0); }).slice(0, 5);
      if (n.length) o.push('- Nhiều quỹ cùng nắm: ' + n.map(function (m) { return m.ma_cp + ' ' + so(m.pct_quy_nam_giu * 100, 0) + '% số quỹ'; }).join(', ') + '.');
      if (g.length) o.push('- Nắm giá trị lớn nhất: ' + g.map(function (m) { return m.ma_cp + ' ' + so(m.gia_tri_nam_giu_ty, 0) + ' tỷ'; }).join(', ') + '.');
      if ((j.mua_manh || []).length) o.push('- Mua thêm nhiều: ' + j.mua_manh.map(function (m) { return m.ma_cp; }).join(', ') + '.'); if ((j.ban_manh || []).length) o.push('- Bán bớt nhiều: ' + j.ban_manh.map(function (m) { return m.ma_cp; }).join(', ') + '.');
      if (!(j.mua_manh || []).length) o.push('Chưa đủ số liệu 2 tháng liền nhau để biết quỹ mua thêm hay bán bớt mã nào.');
      o.push('Số này lấy từ báo cáo tháng nên chậm vài tuần so với giao dịch thật.'); return o.join('\n');
    });
  }
  function aLai() {
    return lay('data/lai_suat.json').then(function (j) {
      var h = j && j.hien_tai; if (!h) return null; var tt = function (d) { return d > 0.05 ? 'tăng ' + so(d, 2) + ' điểm' : d < -0.05 ? 'giảm ' + so(-d, 2) + ' điểm' : 'gần như đi ngang'; }, w = h.tuan_doi || {};
      return ['Lãi suất trong nước (số đến ' + ngay(j.ngay_cuoi) + '):', '- Liên ngân hàng 3 tháng: ' + so(h.m3, 2) + '%, ' + tt(h.d_m3) + ' sau ' + (w.m3 || 4) + ' tuần.', '- Liên ngân hàng qua đêm: ' + so(h.on4, 2) + '%, ' + tt(h.d_on) + ' sau ' + (w.on || 4) + ' tuần.', '- Trái phiếu chính phủ 10 năm: ' + so(h.y10, 2) + '%, ' + tt(h.d_y10) + ' sau ' + (w.y10 || 6) + ' tuần.', 'Lãi suất tăng thường gây áp lực lên giá cổ phiếu, nhất là bất động sản và chứng khoán.'].join('\n');
    });
  }
  function aRong() {
    var r = dd('che_do_bao')[0]; if (!r) return null; var b = T(r.bat) || /^bat/.test(bo(r.trang_thai || '')); return Promise.resolve('Chế độ Trứng rồng đang ' + (b ? 'BẬT' : 'TẮT') + '.' + (r.ly_do ? ' ' + r.ly_do : '') + '\nChế độ này chỉ bật khi VN-Index đã giảm từ 15% so với đỉnh 1 năm và Nhiệt kế ở vùng cho phép.');
  }

  /* ---------- giải thích từ ---------- */
  var TU = [
    [/\bpe\b|p\/e/, 'P/E là giá cổ phiếu chia cho lợi nhuận trên mỗi cổ phiếu. P/E 10 nghĩa là trả 10 đồng để có 1 đồng lợi nhuận mỗi năm. Nên so với quá khứ của chính mã đó và với mã cùng ngành.'],
    [/\bpb\b|p\/b/, 'P/B là giá chia cho giá trị sổ sách mỗi cổ phiếu. Hay dùng cho ngân hàng, chứng khoán. P/B thấp chỉ đáng giá khi ROE không quá thấp.'],
    [/\broe\b/, 'ROE là lợi nhuận 4 quý chia cho vốn chủ sở hữu: 100 đồng vốn của cổ đông làm ra bao nhiêu đồng lãi một năm. Từ 15% là tốt, nhưng xem thêm nợ vay có cao không.'],
    [/\broic\b/, 'ROIC là lợi nhuận trên toàn bộ vốn đầu tư, gồm cả vốn vay. Công ty tạo ra giá trị khi ROIC cao hơn chi phí vốn.'],
    [/\bke (la|nghia)|chi phi von/, 'Ke là mức lãi tối thiểu mà người mua cổ phiếu đòi hỏi. Web tính bằng lợi suất trái phiếu 10 năm cộng phần bù rủi ro. Ke càng cao thì giá hợp lý càng thấp.'],
    [/gia bat tu/, 'Giá bất tử là giá trị của cổ phiếu ở kịch bản xấu nhất trong 3 kịch bản. Giá thấp hơn mức này là rất rẻ, nhưng cần kiểm tra lợi nhuận có đang giảm không.'],
    [/gia hop ly|vung mua/, 'Giá hợp lý là bình quân của 3 kịch bản định giá. Vùng mua là giá hợp lý trừ 20%, để có khoảng an toàn nếu ước tính sai.'],
    [/bien an toan/, 'Biên an toàn là khoảng cách từ giá hiện tại lên giá hợp lý. Web lấy mốc 20%.'],
    [/\brs\b|suc manh gia/, 'Sức mạnh giá (RS) xếp hạng mức tăng giá 60 phiên của một mã so với các mã khác, từ 0 đến 100. Trên 80 là nhóm mạnh nhất.'],
    [/nhiet ke/, 'Nhiệt kế đo thị trường nóng hay lạnh từ 0 đến 100, dựa trên số mã tăng giảm, số mã trần sàn, thanh khoản và nhóm mạnh nhất có còn tăng tiếp không. Web lấy bình quân 7 phiên để chọn mùa và tỷ trọng.'],
    [/t\+2|t2\b/, 'T+2: mua hôm nay thì 2 phiên sau cổ phiếu mới về để bán. Vì vậy mua sai không thoát ngay được, nên tránh mua đuổi.'],
    [/trien luan|trung tam/, 'Triền Luận chia đường giá thành các nhịp. Vùng chồng lấn của 3 nhịp là trung tâm. Giá vượt lên trên trung tâm rồi chỉnh về mà không rơi lại vào trong là điểm mua loại 3.'],
    [/long dau/, 'Long đầu là mã mạnh nhất, dẫn dắt cả nhóm: tăng sớm nhất, tăng nhiều nhất và chịu giảm tốt nhất.'],
    [/\brrg\b/, 'RRG so sức mạnh của ngành hoặc mã với VN-Index. Có 4 góc: Dẫn dắt, Suy yếu, Tụt hậu và Cải thiện; điểm thường đi vòng theo chiều kim đồng hồ.'],
    [/bollinger|\bbb\b/, 'Dải Bollinger gồm đường bình quân 20 phiên và 2 dải cách 2 độ lệch chuẩn. Giá xuống dưới dải dưới là giảm mạnh bất thường, chỉ đáng chú ý ở mã vốn đang mạnh.'],
    [/fibo/, 'BB Fibonacci lấy đường bình quân 200 phiên theo khối lượng làm giữa, rồi vẽ 6 dải mỗi bên theo tỷ lệ 0,236; 0,382; 0,5; 0,618; 0,764 và 1. Dải đỏ ở trên, dải xanh ở dưới. Giá gần dải ngoài cùng là đã đi xa mức bình quân.'],
    [/\bmacd\b/, 'MACD đo khoảng cách giữa 2 đường bình quân ngắn và dài. MACD cắt lên đường Signal là đà tăng mạnh lên, cắt xuống là yếu đi.'],
    [/\brsi\b/, 'RSI đo tốc độ tăng giảm giá từ 0 đến 100. Dưới 30 là giảm quá nhiều, trên 70 là tăng quá nhiều. Trong xu hướng mạnh RSI có thể ở vùng này khá lâu.'],
    [/\bma ?(20|50|200)\b|duong ma/, 'MA là giá bình quân của 20, 50 hoặc 200 phiên gần nhất. Giá trên MA50 và MA200 cho thấy xu hướng trung và dài hạn đang tăng.'],
    [/margin/, 'Margin là vay tiền công ty chứng khoán để mua cổ phiếu. Lãi lỗ đều tăng lên, và có thể bị bán giải chấp khi giá giảm.'],
    [/cat lo/, 'Cắt lỗ là bán khi giá giảm tới mức đã định trước, để một lệnh sai không làm mất quá nhiều. Nên đặt mức này trước khi mua.'],
    [/thanh khoan|gtgd/, 'Thanh khoản là giá trị mua bán mỗi phiên. Mã thanh khoản thấp khó bán ra nhanh khi cần.']
  ];
  var RIENG = { gs: 'Macromoku', met: 'Macromoku Effective Trend', mcd: 'Macdra System' };
  function aTu(q) {
    if (/macdra|macromoku/.test(q)) return 'Đây là chỉ báo riêng của ATL. Trên đồ thị nó ghi nhãn MUA hoặc BÁN và trạng thái đang giữ hay đứng ngoài. Cách tính là nội bộ nên không hiển thị.';
    for (var i = 0; i < TU.length; i++) if (TU[i][0].test(q)) return TU[i][1];
    var d = chiBaoTrong(q); return d ? d.name.replace(/^ATL: /, '') + '\n- Mua: ' + d.buy_t + '.\n- Bán: ' + d.sell_t + '.' : null;
  }
  function chiBaoTrong(q) { var L = W.ATLTH && W.ATLTH.list || [], b = null; L.forEach(function (d) { if (RIENG[d.id]) return; var n = bo(d.name.split('(')[0].replace(/^ATL:/, '')).trim(); if (n.length >= 3 && (' ' + q + ' ').indexOf(' ' + n + ' ') >= 0 && (!b || n.length > b[1])) b = [d, n.length]; }); return b && b[0]; }

  /* ---------- đồ thị đang mở ---------- */
  function doThi() { try { if (W.atlTab !== 'do-thi') return null; var A = W.atlWsAct && W.atlWsAct(), w = A ? A.w : W; /* tab đồ thị thêm là khung riêng */ return w && w.atlDthiDoc ? w.atlDthiDoc() : null; } catch (e) { return null; } }
  function khung(D) { return { W: 'tuần', H: 'giờ', M: 'tháng', Q: 'quý', Y: 'năm' }[D.tf] || 'ngày'; }
  function aDoThi(D) {
    var f = function (x) { return so(x, D.c >= 1000 ? 0 : 2); }, o = [D.ma + ' khung ' + khung(D) + ': ' + so(D.c, 2) + (D.pct != null ? ' (' + dau(D.pct, 2) + '% so với ' + khung(D) + ' trước)' : '') + (D.live ? ', giá trong phiên' : '') + '.'];
    if (!D.ind.length) { o.push('Đồ thị đang không bật chỉ báo nào.'); return o.join('\n'); }
    D.ind.forEach(function (I) {
      var L = I.main ? I.v.filter(function (p) { return p[1] > 0; }) : [], up = L.filter(function (p) { return p[1] >= D.c; }).sort(function (a, b) { return a[1] - b[1]; })[0], dn = L.filter(function (p) { return p[1] < D.c; }).sort(function (a, b) { return b[1] - a[1]; })[0], s = '- ' + I.ten + ': ';
      if (I.main) s += [up ? 'đường gần nhất phía trên ' + f(up[1]) + ' (' + up[0] + ')' : L.length ? 'giá trên mọi đường' : '', dn ? 'phía dưới ' + f(dn[1]) + ' (' + dn[0] + ')' : L.length ? 'giá dưới mọi đường' : ''].filter(Boolean).join(', ');
      else s += I.v.slice(0, 4).map(function (p) { return p[0] + ' ' + so(p[1], 2); }).join(', ');
      if (I.nhan) s += (/: $/.test(s) ? '' : '; ') + 'nhãn gần nhất ' + I.nhan + (I.cach === 0 ? ' ở nến hiện tại' : ' cách ' + I.cach + ' nến');
      if (I.tt) s += (/: $/.test(s) ? '' : '; ') + I.tt;
      o.push(s.replace(/: $/, '') + '.');
      var g = I.v.filter(function (p) { return p[0] === 'Giữa' || /vwma|giua/.test(bo(p[0])); })[0]; if (I.main && g && L.length > 8) o.push('  Giá đang ' + (D.c >= g[1] ? 'trên' : 'dưới') + ' đường giữa ' + f(g[1]) + '.');
    });
    return o.join('\n');
  }

  /* ---------- kết quả thử trên dữ liệu cũ (data/mua_pf.json, tính lại mỗi ngày) ---------- */
  var TENP = { met: 'MET', mcd: 'Macdra System', pa: 'Price Action', rhq: 'Rẻ + Hiệu quả', drg: 'Dragon Code', vnt: 'VN Timing', atr: 'ATR', st: 'Supertrend', ichi: 'Ichimoku', ma200: 'MA 200', mcdx: 'MCDX', kc: 'Keltner', rsi: 'RSI 30/70', bb: 'Bollinger + RS trên 80', gtgd: 'GTGD đột biến', vp: 'Volume Profile', gmma: 'GMMA', chand: 'Chandelier Exit' };
  var IDP = { dragon: 'drg', vnt: 'vnt', met: 'met', mcd: 'mcd', pact: 'pa', rhq: 'rhq', th_st: 'st', ichimoku: 'ichi', th_ichi: 'ichi', mcdx: 'mcdx', keltner: 'kc', th_kc: 'kc', gmma: 'gmma', th_gmma: 'gmma', th_chand: 'chand', th_atr: 'atr', th_vp: 'vp', gtgd: 'gtgd' };
  var NM = ['Nghỉ đông', 'Giáp hạt, Đầu xuân', 'Ra hoa', 'Đầu hạ trở lên'];
  function kd() { return lay('data/mua_pf.json'); }
  function cotMua() { var m = mua(), z = m && m.z; return z === 1 ? 0 : z === 2 || z === 7 ? 1 : z === 3 ? 2 : z >= 4 ? 3 : null; }
  function xepMua(K, k) { return Object.keys(K).map(function (id) { return [id, K[id][2 * k], K[id][2 * k + 1]]; }).filter(function (x) { return x[2] >= 30; }).sort(function (a, b) { return b[1] - a[1]; }); }
  function cauKD(id, K) {
    var t = K && K.tom && K.tom[id]; if (!t) return '';
    return TENP[id] + ': thử toàn sàn từ 2020 được ' + so(t.n, 0) + ' lệnh, thắng ' + so(t.w, 0) + '%, bình quân ' + dau(t.a, 1) + '%/lệnh' + (t.a23 != null ? '; từ 7/2023 còn ' + dau(t.a23, 1) + '%/lệnh' : '') + '. Lúc xấu nhất vốn giảm ' + so(Math.abs(t.mdd), 0) + '%.';
  }
  function tuKD(q) { var r = null; q = ' ' + q + ' '; [['drg', /dragon/], ['vnt', /vn ?timing/], ['mcd', /macdra/], ['met', /macromoku effective|\bmet\b/], ['pa', /price action/], ['st', /supertrend/], ['ichi', /ichimoku/], ['ma200', /\bma ?200\b/], ['mcdx', /mcdx/], ['kc', /ke(l|ll)tner/], ['rsi', /\brsi\b/], ['bb', /bollinger/], ['gtgd', /gtgd dot bien/], ['vp', /volume profile/], ['gmma', /gmma|guppy/], ['chand', /chandelier/], ['atr', /\batr\b/], ['rhq', /re ?\+? ?hieu qua/]].forEach(function (x) { if (!r && x[1].test(q)) r = x[0]; }); return r; }
  function aKiemDinh(id) {
    return kd().then(function (K) {
      if (!K || !K.tom || !K.tom[id]) return null; var o = [cauKD(id, K)], a = K.all && K.all[id], b = K.y23 && K.y23[id], k = cotMua();
      if (a) o.push('Theo mùa, tổng lãi gấp mấy lần tổng lỗ (từ 2020 · từ 2023):'), NM.forEach(function (n, i) { if (a[2 * i + 1]) o.push('- ' + n + (i === k ? ' (đang ở đây)' : '') + ': ' + so(a[2 * i], 2) + ' · ' + (b && b[2 * i + 1] >= 30 ? so(b[2 * i], 2) : 'ít lệnh') + '.'); });
      var t = K.tom[id]; o.push(t.a23 != null && t.a23 < 0.6 ? 'Giai đoạn gần đây gần như hoà, nên không dùng một mình để mua.' : t.w < 45 ? 'Thua nhiều lần hơn thắng, lãi nhờ vài lệnh lớn, nên bắt buộc phải cắt lỗ đều tay.' : 'Vẫn cần cắt lỗ và xem mùa thị trường trước.');
      o.push('Đây là kết quả quá khứ, thiếu các mã đã hủy niêm yết nên có thể đẹp hơn thật.'); return o.join('\n');
    });
  }
  function aMuaCB() {
    return kd().then(function (K) {
      var k = cotMua(), M = mua(); if (!K || !K.all || k == null) return null; var a = xepMua(K.all, k), b = xepMua(K.y23 || {}, k), f = function (x) { return TENP[x[0]] + ' ' + so(x[1], 2) + ' (' + so(x[2], 0) + ' lệnh)'; };
      var ca = a.slice(0, 5).filter(function (x) { return b.slice(0, 5).some(function (y) { return y[0] === x[0]; }); }), o = ['Thị trường đang ở mùa ' + M.ten + '. ' + (ca.length ? 'Chỉ báo tốt ở cả hai giai đoạn thử: ' + ca.map(function (x) { return TENP[x[0]]; }).join(', ') + '.' : 'Chưa có chỉ báo nào tốt ở cả hai giai đoạn thử.')];
      o.push('Tổng lãi gấp mấy lần tổng lỗ trong mùa này:', '- Từ 2020: ' + a.slice(0, 3).map(f).join('; ') + '.', '- Từ 2023: ' + b.slice(0, 3).map(f).join('; ') + '.', '- Kém nhất: ' + a.slice(-2).reverse().map(f).join('; ') + '.');
      if (M.tt) o.push('Chỉ báo tốt vẫn phải theo tỷ trọng của mùa: ' + M.tt + '.'); return o.join('\n');
    });
  }
  var MP = [['met', 'cb/_mo_phong_met'], ['mcd', 'cb/_mo_phong_mcd'], ['drg', 'mo_phong_dragon'], ['vnt', 'mo_phong_vnt'], ['gmma', 'mo_phong_gmma'], ['ichi', 'mo_phong_ichimoku'], ['kc', 'mo_phong_keltner'], ['rhq', 'cb/_mo_phong_rhq'], ['atr', 'mo_phong_atr'], ['atl', 'mo_phong'], ['ld', 'mo_phong_long_dau']];
  function aMoPhong(id) {
    var L = MP.filter(function (x) { return !id || x[0] === id; }); if (!L.length) return Promise.resolve(null);
    return Promise.all(L.map(function (x) { return lay('data/' + x[1] + '.json'); })).then(function (v) {
      var R = []; v.forEach(function (d, i) { var t = d && d.trang_thai === 'ok' && d.tong; if (t) R.push({ n: L[i][0] === 'atl' ? 'ATL (Hôm nay mua gì)' : L[i][0] === 'ld' ? 'Long đầu' : TENP[L[i][0]], t: t, d0: d.ngay_bat_dau, d1: d.ngay_cuoi }); });
      if (!R.length) return null; R.sort(function (a, b) { return b.t.lai_pct - a.t.lai_pct; }); var z = R[0], o = ['Danh mục mô phỏng từ ' + ngay(z.d0) + ' đến ' + ngay(z.d1) + ' (tiền giả định, không phải lãi thật). VN-Index cùng thời gian ' + dau(z.t.vni_pct, 1) + '%.'];
      R.forEach(function (r) { o.push('- ' + r.n + ': ' + dau(r.t.lai_pct, 1) + '%, sụt sâu nhất ' + so(Math.abs(r.t.mdd || 0), 1) + '%, ' + r.t.da_dong + ' lệnh đã bán' + (r.t.da_dong ? ' (thắng ' + r.t.thang + ')' : '') + ', đang giữ ' + r.t.dang_giu + ' mã.'); });
      if (z.t.so_phien < 120) o.push('Mới ' + z.t.so_phien + ' phiên, chưa đủ để kết luận cách nào hơn.'); return o.join('\n');
    });
  }

  /* ---------- chỉ báo đang bật: ủng hộ, trung tính hay ngược ---------- */
  var RMUA = /^(MUA|MÚC|THÊM|B|SB|BR|SPr)(\s|$)/, RBAN = /^(BÁN|SÚT|SELL|TP|CẮT LỖ)(\s|$)/;
  function co(v) { return v != null && isFinite(v); }
  function gtri(I, n) { var p = I.v.filter(function (q) { return q[0] === n; })[0]; return p ? p[1] : NaN; }
  function thaiDo(I, D) {   /* trả [1 | 0 | -1, lý do] hoặc null khi không nói được */
    var g = function (n) { return gtri(I, n); }, id = I.id || '', c = I.r ? I.r.d.c[I.r.d.c.length - 1] : D.c, a, b, t = bo(I.ten);
    if (id === 'macd' || /^macd( |$)/.test(t)) { a = g('MACD'); b = g('Signal'); return a > b ? [a > 0 ? 1 : 0, 'MACD trên Signal' + (a > 0 ? '' : ' nhưng còn dưới 0')] : [-1, 'MACD dưới Signal']; }
    if (id === 'rsi' || /^rsi( |$)/.test(t)) { a = g('RSI'); if (!co(a)) return null; return [a >= 50 && a <= 70 ? 1 : a < 40 && a >= 30 ? -1 : 0, 'RSI ' + so(a, 0) + (a > 70 ? ', đã tăng nhiều' : a < 30 ? ', đã giảm nhiều' : '')]; }
    if (id === 'stoch') { a = g('%K'); b = g('%D'); return a > b ? [a < 80 ? 1 : 0, '%K ' + so(a, 0) + ' trên %D' + (a >= 80 ? ', vùng cao' : '')] : [a > 20 ? -1 : 0, '%K ' + so(a, 0) + ' dưới %D' + (a <= 20 ? ', vùng thấp' : '')]; }
    if (id === 'dmi') { a = g('+DI'); b = g('-DI'); var x = g('ADX'); return x < 20 ? [0, 'ADX ' + so(x, 0) + ', xu hướng chưa rõ'] : a > b ? [1, 'bên mua mạnh hơn, ADX ' + so(x, 0)] : [-1, 'bên bán mạnh hơn, ADX ' + so(x, 0)]; }
    if (id === 'mcdx') { a = g('Banker'); return [a >= 10 ? 1 : a >= 5 ? 0 : -1, 'cột đỏ ' + so(a, 1) + '/20']; }
    if (id === 'rsd') { a = g('RS điểm'); return co(a) ? [a >= 70 ? 1 : a < 40 ? -1 : 0, so(a, 0) + ' điểm'] : null; }
    if (id === 'nnc' || id === 'nn') { a = I.v[0] && I.v[0][1]; return co(a) ? [a > 0 ? 1 : a < 0 ? -1 : 0, (a >= 0 ? 'mua ròng ' : 'bán ròng ') + so(Math.abs(a), 1) + ' tỷ'] : null; }
    if (id === 'pe' || id === 'pb') { var n = id === 'pe' ? 'P/E' : 'P/B'; a = g(n); b = g(n + ' trung bình'); if (!co(a) || !co(b)) return null; return [a <= b ? 1 : a >= g(n + ' +σ') ? -1 : 0, so(a, 2) + ', bình quân ' + so(b, 2)]; }
    if (id === 'th_ao') { a = I.v[0] && I.v[0][1]; return [a > 0 ? 1 : -1, a > 0 ? 'trên 0' : 'dưới 0']; }
    if (id === 'ichimoku' || id === 'th_ichi') { a = g('Senkou A'); b = g('Senkou B'); if (co(a) && co(b)) return c > Math.max(a, b) ? [1, 'giá trên mây'] : c < Math.min(a, b) ? [-1, 'giá dưới mây'] : [0, 'giá trong mây']; }
    if (id === 'bbfib') { a = g('Đường giữa'); return co(a) ? [c >= a ? 1 : -1, 'giá ' + (c >= a ? 'trên' : 'dưới') + ' đường giữa ' + ngan(a)] : null; }
    var m = null; if (I.r && I.r.out) I.r.out.marks.forEach(function (q) { var s = String(q.o.text || ''); if ((RMUA.test(s) || RBAN.test(s)) && (!m || q.i >= m.i)) m = q; });
    if (m) { var s = (String(m.o.text).match(/^(CẮT LỖ|[^\s\d]+)/) || [''])[0], k = I.r.d.t.length - 1 - m.i, w = { W: 'tuần', H: 'nến', M: 'tháng', Q: 'quý', Y: 'năm' }[I.r.d.tf] || 'phiên'; return [RMUA.test(s) ? 1 : -1, 'nhãn gần nhất ' + s + (k ? ', cách ' + k + ' ' + w : ' ở ' + w + ' này')]; }
    if (I.main) { var p = I.v.filter(function (q) { return q[1] > 0; }), l = p.length === 1 ? p[0] : p.filter(function (q) { return /giua/.test(bo(q[0])); })[0]; if (l) return [c >= l[1] ? 1 : -1, 'giá ' + (c >= l[1] ? 'trên' : 'dưới') + ' ' + l[0] + ' ' + ngan(l[1])]; }
    return null;
  }
  var TD = { '1': 'ủng hộ', '0': 'trung tính', '-1': 'ngược' };
  function dangBat(m) {   /* đoạn thêm dưới câu trả lời về một mã; không làm đổi kết luận */
    var D = doThi(); if (!D || D.ma !== m || !D.ind.length) return []; var o = [], n = { '1': 0, '0': 0, '-1': 0 }, da = {};
    D.ind.forEach(function (I) { if (da[I.ten]) return; var t = null; try { t = thaiDo(I, D); } catch (e) { } if (!t) return; da[I.ten] = 1; n[t[0]]++; o.push([t[0], '- ' + I.ten + ': ' + TD[t[0]] + ' (' + t[1] + ').']); }); if (!o.length) return [];
    var L = o.map(function (x) { return x[1]; }); if (L.length > 6) L = L.slice(0, 6).concat('- Và ' + (o.length - 6) + ' chỉ báo khác.');
    return ['Chỉ báo bạn đang bật trên đồ thị:'].concat(L, 'Tóm lại: ' + n['1'] + ' ủng hộ, ' + n['0'] + ' trung tính, ' + n['-1'] + ' ngược. Kết luận ở trên lấy theo luật chung của web, không đổi theo chỉ báo đang bật.');
  }

  /* ---------- lịch sử giá phản ứng với chỉ báo, đếm trên đúng mã và khung đang mở ---------- */
  function chamDuong(d, a, H) {   /* mỗi lần chạm mới (3 nến trước không chạm): sau H nến giá còn ở phía cũ là bật lại, sang phía kia là xuyên qua */
    var n = d.c.length, r = { n: 0, bat: 0, xuyen: 0 }, truoc = -9; for (var i = 1; i < n; i++) {
      if (!co(a[i]) || !co(a[i - 1])) continue; var ch = d.l[i] <= a[i] && d.h[i] >= a[i] || (d.c[i - 1] - a[i - 1]) * (d.c[i] - a[i]) < 0; if (!ch) continue; var moi = i - truoc > 3; truoc = i; if (!moi || i + H >= n || !co(a[i + H])) continue;
      var phia = d.c[i - 1] >= a[i - 1]; r.n++; if ((d.c[i + H] >= a[i + H]) === phia) r.bat++; else r.xuyen++;
    } return r;
  }
  function theoNhan(d, mk) {   /* mua giá đóng cửa nến sau nhãn mua, bán giá đóng cửa nến sau nhãn bán kế tiếp */
    var L = mk.filter(function (m) { var s = String(m.o.text || ''); return RMUA.test(s) || RBAN.test(s); }).sort(function (a, b) { return a.i - b.i; }), v = null, r = []; L.forEach(function (m) { var s = String(m.o.text), e = m.i + 1; if (e >= d.c.length) return; if (RMUA.test(s)) { if (v == null) v = e; } else if (v != null && e > v) { r.push((d.c[e] / (d.o && d.o[v] > 0 ? d.o[v] : d.c[v]) - 1) * 100 - 0.3); v = null; } });
    return r.length ? { n: r.length, w: r.filter(function (x) { return x > 0; }).length, a: r.reduce(function (s, x) { return s + x; }, 0) / r.length } : null;
  }
  function phanUng(I) {
    if (!I.r || !I.r.out) return null; var d = I.r.d, H = d.tf === 'W' ? 4 : 10, u = { W: 'tuần', H: 'nến giờ', M: 'tháng', Q: 'quý', Y: 'năm' }[d.tf] || 'phiên', N = theoNhan(d, I.r.out.marks), o = { H: H, u: u, tu: d.t[0], nhan: N, d: [] };
    if (I.main) I.r.out.plots.slice(0, 13).forEach(function (p) { if (p.o.style === 'hist') return; var x = chamDuong(d, p.a, H); if (x.n) { x.ten = p.name; x.gt = p.a[d.c.length - 1]; o.d.push(x); } });
    o.d.sort(function (a, b) { return b.n - a.n; }); return N || o.d.length ? o : null;
  }
  function cauPU(I, P, max) {
    var o = [], it = function (n) { return n < 10 ? ' (ít lần, chưa kết luận được)' : ''; }; P.d.slice(0, max).forEach(function (x) { o.push('- ' + x.ten + (co(x.gt) ? ' (hiện ' + ngan(x.gt) + ')' : '') + ': chạm ' + x.n + ' lần, sau ' + P.H + ' ' + P.u + ' có ' + x.bat + ' lần bật lại, ' + x.xuyen + ' lần xuyên qua' + it(x.n) + '.'); });
    if (P.nhan) o.push('- Mua bán theo nhãn: ' + P.nhan.n + ' lệnh đã xong, thắng ' + P.nhan.w + ', bình quân ' + dau(P.nhan.a, 1) + '%/lệnh' + it(P.nhan.n) + '.'); return o;
  }
  function namTu(t) { return typeof t === 'number' ? new Date(t * 1000).getUTCFullYear() : String(t).slice(0, 4); }
  function aPhanUng(D, q) {
    var L = D.ind.map(function (I) { return [I, phanUng(I)]; }).filter(function (x) { return x[1]; }), chon = L.filter(function (x) { var t = bo(x[0].ten).split(' ')[0]; return t.length > 1 && (' ' + q + ' ').indexOf(' ' + t + ' ') >= 0 || (/fibo|\bbb\b|bollinger/.test(q) && /bb|bollinger/.test(bo(x[0].ten))); });
    if (chon.length) L = chon; if (!L.length) return Promise.resolve('Các chỉ báo đang bật không có đường trên giá hay nhãn mua bán để đếm. Bạn bật thêm chỉ báo vẽ trên giá, như Bollinger, Ichimoku, Dragon Code, rồi hỏi lại.');
    return kd().then(function (K) {
      var o = [D.ma + ' khung ' + khung(D) + ', đếm trên dữ liệu từ năm ' + namTu(L[0][1].tu) + ':']; L.slice(0, 3).forEach(function (x) { o.push(x[0].ten + ':'); o = o.concat(cauPU(x[0], x[1], L.length === 1 ? 6 : 3)); var id = x[0].r.d.tf === 'D' && IDP[x[0].id]; if (id) { var c = cauKD(id, K); if (c) o.push('- ' + c.replace(/^[^:]+: thử/, 'Thử')); } });
      o.push('Đây là số lần đã xảy ra, không phải xác suất chắc chắn cho lần này.'); return o.join('\n');
    });
  }
  /* bản đưa cho AI thật: đủ mọi đường */
  function chuDoThi() {
    var D = doThi(); if (!D) return '';
    var o = ['Mã ' + D.ma + (D.ten ? ' (' + D.ten + ')' : '') + ', khung ' + khung(D) + ', nến cuối ' + D.ngay + (D.live ? ' (đang trong phiên)' : ''), 'Mở ' + so(D.o, 2) + ', cao ' + so(D.h, 2) + ', thấp ' + so(D.l, 2) + ', đóng ' + so(D.c, 2) + (D.pct != null ? ' (' + dau(D.pct, 2) + '%)' : '')];
    if (D.gan && D.gan.length) o.push('Giá đóng cửa ' + D.gan.length + ' nến gần nhất: ' + D.gan.map(function (x) { return so(x, 2); }).join(' | '));
    if (D.dinh) o.push('Cao nhất / thấp nhất 52 nến: ' + so(D.dinh, 2) + ' / ' + so(D.day, 2));
    if (!D.ind.length) o.push('Không bật chỉ báo nào.');
    D.ind.forEach(function (I) { o.push('Chỉ báo ' + I.ten + ' (giá trị ở nến cuối): ' + I.v.map(function (p) { return p[0] + ' = ' + so(p[1], 2) + (I.main && p[1] > 0 ? (D.c >= p[1] ? ' [giá ở trên]' : ' [giá ở dưới]') : ''); }).join('; ') + (I.nhan ? '; nhãn gần nhất ' + I.nhan + ', cách ' + I.cach + ' nến' : '') + (I.tt ? '; ' + I.tt : '')); });
    try {
      var T = D.ind.map(function (I) { var t = thaiDo(I, D); return t ? I.ten + ' ' + TD[t[0]] + ' (' + t[1] + ')' : ''; }).filter(Boolean); if (T.length) o.push('Trang đọc từng chỉ báo (ủng hộ = nghiêng về mua, ngược = nghiêng về bán): ' + T.join('; '));
      var P = 0; D.ind.forEach(function (I) { if (P >= 5) return; var p = phanUng(I); if (!p) return; P++; o.push('LỊCH SỬ PHẢN ỨNG của giá với ' + I.ten + ' trên đúng mã và khung này, từ năm ' + namTu(p.tu) + ' (trang đã đếm, dùng số này, ít lần thì nói là mẫu nhỏ): ' + cauPU(I, p, 8).join(' ')); });
    } catch (e) { }
    return o.join('\n');
  }

  /* ---------- câu cần AI thật: phân tích sâu, tin tức, câu dài nhiều ý ---------- */
  function sau(q) { q = bo(q); return /tai sao|vi sao|phan tich (sau|ky|chi tiet)|chi tiet|tin tuc|su kien|du bao|kich ban|chien luoc|lap ke hoach|viet (bai|bao cao)|nhan dinh ve|theo ban|y kien|danh gia tong|tong hop/.test(q) || q.split(' ').length > 28; }

  function tl(q0, o) {
    o = o || {}; var q = bo(q0), M = ma(q0), D = doThi(), nay = /ma nay|co phieu nay|\bcp nay\b|ma dang xem/.test(q), p = null, y = '';
    if (!M.length && nay) { var z = D ? (/^[A-Z0-9]{3}$/.test(D.ma) ? D.ma : '') : o.cur; if (z && /^[A-Z][A-Z0-9]{2}$/.test(z)) M = [z]; }
    var la = M.length ? '' : (String(q0).match(/(^|[^A-Za-zÀ-ỹĐđ0-9])([A-Z]{3})(?![A-Za-zÀ-ỹĐđ0-9])/) || [])[2] || ''; if (/^(VNI|ROE|ROA|EPS|GDP|CPI|FED|USD|ETF|IPO|ATL|ATO|ATC|RRG|RSI|HNX|DCA|SMC|TTM|FTD|DXY|KQK|PMI|MUA|BAN)$/.test(la) || !dsMa().n) la = '';
    var laGi = /la gi|nghia la|giai thich|the nao la|y nghia/.test(q), a = M[0];
    var cbQ = /chi bao|do thi|bieu do|\bchart\b|khung (tuan|ngay|gio)|\bbb\b|fibo|bollinger|ichimoku|supertrend|gmma|macdra|macromoku|dragon|timing|\bmacd\b|\brsi\b|duong giua|dai (tren|duoi|do|xanh)/.test(q);
    if (/macdra|macromoku/.test(q) && /(tinh|cong thuc|cach|hoat dong|nguyen ly|la gi)/.test(q) && !/mo phong|ty le thang|backtest/.test(q)) { y = 'tu'; p = Promise.resolve(aTu(q)); }
    else if (M.length >= 2) { y = 'so'; p = aSo(a, M[1]); }
    else if (D && D.ind.length && (!a || a === D.ma) && /phan ung|va dap|\bcham\b|bat lai|xuyen qua|lich su (gia|chi bao)|(hay|co) dung (khong|ko|k)\b/.test(q)) { y = 'pu'; p = aPhanUng(D, q); }
    else if (/mo phong/.test(q)) { y = 'mp'; p = aMoPhong(tuKD(q)); }
    else if (!a && /(mua|thoi diem|giai doan) (nay|hien tai).*(chi bao|dung gi|xai gi)|chi bao (nao|gi)|thuc nay/.test(q)) { y = 'mcb'; p = aMuaCB(); }
    else if (!a && tuKD(q) && /tin duoc|dang tin|ty le thang|hieu qua|backtest|kiem dinh|thang bao nhieu|co tot|(hay|co) dung|loi lo|ket qua/.test(q) && !(tuKD(q) === 'rhq' && !/chi bao|ty le|backtest/.test(q))) { y = 'kd'; p = aKiemDinh(tuKD(q)); }
    else if (laGi && !a) { var t = aTu(q); if (t) { y = 'tu'; p = Promise.resolve(t); } }
    else if (D && cbQ && (!a || a === D.ma)) { y = 'dt'; p = Promise.resolve(aDoThi(D)); }
    else if (a) {
      if (/ky thuat|xu huong|ho tro|khang cu|\bma ?\d+|chi bao|suc manh|bollinger|macd|rsi/.test(q)) { y = 'kt'; p = aKyThuat(a); }
      else if (/(^| )(dat|re)( |$)|dinh gia|gia tri|hop ly|p\/?e\b|p\/?b\b|muc tieu|upside|bat tu/.test(q) && !/mua/.test(q)) { y = 'gia'; p = aGia(a); }
      else if (/loi nhuan|doanh thu|co ban|\broe\b|tai chinh|kinh doanh|bao cao|chat luong|tang truong|\bno\b/.test(q)) { y = 'cb'; p = aCoBan(a); }
      else if (/mua|ban|cat lo|vao|nen|giu|chot|the nao|sao roi|ra sao|co tot|on khong/.test(q) || q.split(' ').length <= 3) { y = 'mua'; p = aMua(a); }
    }
    else if (la) { y = 'la'; p = Promise.resolve('Web chưa có dữ liệu mã ' + la + '. Bạn kiểm tra lại mã giúp mình; web có các mã HOSE và một số mã HNX, UPCoM giao dịch nhiều.'); }
    else if (/trung rong/.test(q)) { y = 'rong'; p = aRong(); }
    else if (/tao day|day chua|da day|\bbat day|het giam|cham day/.test(q)) { y = 'day'; p = aDay(); }
    else if (/p\/?e\b|p\/?b\b|dinh gia|loai vin|tru vin|(thi truong|vn-?index|vni).*( re| dat)\b/.test(q)) { y = 'pe'; p = aPE(); }
    else if (/quỹ/i.test(q0) && /mua (gi|nhieu|ma|them)|dang mua|ban (gi|ra|bot|ma|nhieu)|nam|giu|cam|tien mat|dang lam|the nao/.test(q)) { y = 'quy'; p = aQuy(); }
    else if (/lai suat|lien ngan hang/.test(q)) { y = 'lai'; p = aLai(); }
    else if (/khoi ngoai|nuoc ngoai|thanh khoan|gtgd|hom nay (thi truong|vn-?index)|(vn-?index|thi truong) hom nay( the nao| ra sao|$| tang| giam)|tang manh|giam manh|bao nhieu diem|dang giao dich/.test(q) && !/ty trong|mua toi da|pha/.test(q)) { y = 'phien'; p = aPhien(q); }
    else if (/tin hieu|ma nao|mua gi|mua ma|(co phieu|mua con|ma) (gi|nao)( |$)|dang giu|danh sach mua|bo loc|theo doi ma|co ma/.test(q) && !/nganh|nhom|long dau/.test(q)) { y = 'th'; p = aTinHieu(q); }
    else if (nhomCua(q) && !/ty trong/.test(q)) { y = 'nhom'; p = aNhom(nhomCua(q)); }
    else if (/nganh|nhom nao|long dau|dan song|dan dat|dong tien/.test(q)) { y = 'nganh'; p = aNganh(); }
    else if (/mua (nao|gi thi truong)|\bpha\b|nhiet ke|ty trong|cam bao nhieu|bao nhieu (%|phan tram|tien)|margin|full|all in|don bay|co nen (mua|ban|vao|giai ngan)|nen mua|giai ngan|(mua|ban|vao|rut)( het| luon| ra)?( di)? (duoc )?(chua|khong|ko|k)( |$)|mua duoc|ban het|thi truong (dang|the nao|ra sao|sao)|toi da/.test(q)) { y = 'pha'; p = aPha(q); }
    else { var t2 = q.split(' ').length <= 6 ? aTu(q) : null; if (t2) { y = 'tu'; p = Promise.resolve(t2); } else if (D && q.split(' ').length <= 6 && /nay|gia|dang/.test(q)) { y = 'dt'; p = Promise.resolve(aDoThi(D)); } }
    if (!p && /^(vni|vn-?index|thi truong)( |$)/.test(q) && q.split(' ').length <= 5) { y = 'phien'; p = aPhien(q); }
    if (!p && /^(cam on|thanks|thank you|ok|hay qua|tot lam)/.test(q) && q.split(' ').length <= 5) { y = 'chao'; p = Promise.resolve('Bạn cần hỏi gì thêm thì cứ nhắn nhé.'); }
    if (!p && /^(chao|hello|hi|xin chao|alo)( |$)/.test(q) && q.split(' ').length <= 5) { y = 'chao'; p = Promise.resolve('Chào bạn. Bạn muốn xem thị trường, một ngành hay một mã cổ phiếu? VD: "FPT có nên mua?"'); }
    if (!p) return Promise.resolve(null);
    return Promise.resolve(p).then(function (s) { return s ? { t: s, ma: a || null, y: y } : null; }).catch(function (e) { if (W.console) console.warn('hoi-ai', e); return null; });
  }

  /* câu bấm hỏi tiếp, tuỳ ý câu vừa trả lời */
  function tiep(r) { var m = r && r.ma; return m ? { mua: [m + ' đang rẻ hay đắt?', m + ' kỹ thuật ra sao?', 'Lợi nhuận ' + m + ' thế nào?'], gia: [m + ' có nên mua?', 'Lợi nhuận ' + m + ' thế nào?'], cb: [m + ' có nên mua?', m + ' đang rẻ hay đắt?'], kt: [m + ' có nên mua?', m + ' đang rẻ hay đắt?'] }[r.y] || [] : { pha: ['Hôm nay có mã nào mua?', 'Ngành nào đang mạnh?', 'Thị trường tạo đáy chưa?'], day: ['Định giá thị trường loại Vin?', 'Nên cầm bao nhiêu cổ phiếu?'], pe: ['Thị trường tạo đáy chưa?', 'Nên cầm bao nhiêu cổ phiếu?'], nganh: ['Hôm nay có mã nào mua?'], phien: ['Khối ngoại hôm nay mua bán gì?', 'Nên cầm bao nhiêu cổ phiếu?'], th: ['Nên cầm bao nhiêu cổ phiếu?', 'Ngành nào đang mạnh?'], mcb: ['Danh mục mô phỏng đang lời lỗ ra sao?', 'Nên cầm bao nhiêu cổ phiếu?'], kd: ['Mùa này nên dùng chỉ báo nào?', 'Danh mục mô phỏng đang lời lỗ ra sao?'], mp: ['Mùa này nên dùng chỉ báo nào?'], dt: ['Giá phản ứng với các đường ra sao trong quá khứ?'], pu: ['Chỉ báo trên đồ thị đang nói gì?'] }[r && r.y] || []; }

  var api = { tl: tl, ma: ma, doThi: doThi, chuDoThi: chuDoThi, sau: sau, bo: bo, tiep: tiep };
  W.ATLHOI = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
