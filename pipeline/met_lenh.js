/* met_lenh.js — sổ lệnh nhóm "Trung và dài hạn" của trang Hôm nay mua gì (Macromoku Effective Trend) và cho bot Telegram.
   Luật như tab Backtest: có tín hiệu thì mua ATO phiên sau, cắt lỗ −8% (giá đóng cửa), bán theo chính chỉ báo đã báo mua, không giới hạn số phiên, GTGD TB20 theo luật chung ATLTH.luat (10 tỷ, 8% từ 27/12/2026), T+2.
   Sổ chỉ ghi thêm từ ngày bắt đầu chạy (state/met_lenh.json): lệnh đã ghi không bị sửa khi số liệu cũ thay đổi. Phiên chưa đóng cửa thì tính trên phiên trước.
   Đầu vào: site/data/chart/*.json, chart/x/*.json, cb/_dinh_gia_ls.json, bao_tg.json · Đầu ra: site/data/met.json · Chạy: node pipeline/met_lenh.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = process.env.ATL_SITE || path.join(__dirname, '..', 'site'), CH = path.join(SITE, 'data', 'chart');
const STATE = process.env.ATL_MET_STATE || path.join(__dirname, 'state', 'met_lenh.json');
const FEE = 0.3;
const rd = function (f) { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } };
const r2 = function (x) { return x == null || x !== x ? null : Math.round(x * 100) / 100; };
const noop = function () {}, el = function () { return { style: {}, classList: { add: noop, remove: noop }, appendChild: noop, addEventListener: noop, setAttribute: noop, getContext: function () { return null; } }; };
const sb = { console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, localStorage: { getItem: function () { return null; }, setItem: noop },
  document: { createElement: el, addEventListener: noop, getElementById: function () { return null; }, body: el() }, addEventListener: noop };
sb.window = sb; sb.self = sb; vm.createContext(sb);
vm.runInContext(fs.readFileSync(path.join(SITE, 'tin-hieu.js'), 'utf8'), sb);
try { vm.runInContext(fs.readFileSync(path.join(SITE, 'chi-bao.js'), 'utf8'), sb); } catch (e) { }   // Macdra System cần nhãn Dragon Code
const TH = sb.ATLTH, LQ = TH.luat('met').lq, SL = TH.luat('met').sl || 1e9, MH = TH.luat('met').mh || 1e9;

function main() {
  const ds = rd(path.join(CH, '_ds.json')), FA = rd(path.join(SITE, 'data', 'cb', '_dinh_gia_ls.json')), vni = rd(path.join(CH, 'VNINDEX.json'));
  if (!ds || !vni || !FA) { console.log('met_lenh: thiếu số liệu đầu vào, giữ nguyên sổ'); return; }
  try { const b = rd(path.join(SITE, 'data', 'bao_tg.json')); if (b && b.wv && TH.gsAdd) TH.gsAdd(b.wv); } catch (e) { }
  const now = process.env.ATL_FAKE_NOW ? new Date(process.env.ATL_FAKE_NOW + ':00Z') : new Date(Date.now() + 7 * 3600e3);
  const nay = now.toISOString().slice(0, 10), chua = now.getUTCHours() * 60 + now.getUTCMinutes() < 15 * 60 + 15;
  let N = vni.t.length; if (vni.t[N - 1] === nay && chua) N--;
  const den = vni.t[N - 1];                                             // phiên cuối đã chốt giá đóng cửa
  let S = rd(STATE);
  if (!S && fs.existsSync(STATE)) { console.log('met_lenh: sổ cũ không đọc được, dừng để không ghi đè'); return; }
  S = S || { bat_dau: den, den: null, lenh: [] };
  const tu = S.den, mo = {}; S.lenh.forEach(function (l) { if (!l.ngay_ban) mo[l.ma] = l; });
  const vm0 = {}; vni.t.forEach(function (t, i) { vm0[t] = vni.c[i]; });
  const gia = {}, sm = {}; let nghi = null, nghiTu = null, loi = 0, nMa = 0;

  ds.forEach(function (x) {
    const ma = x[0], ng = x[2] || ''; if (ma === 'VNINDEX' || / · (HNX|UPCoM)$/.test(ng) || /^(Thế giới|ETF)$/.test(ng)) return;
    if (!FA[ma] && !mo[ma] && nghi !== null && !/^[A-Z0-9]{3}$/.test(ma)) return;
    try {
      const j = rd(path.join(CH, ma + '.json')); if (!j || j.t.length < 120) return;
      try {                                                              // tín hiệu cho tab Bộ lọc: tính cả phiên đang chạy, tuổi 0 = phiên cuối
        const F = { t: j.t, o: j.o, h: j.h, l: j.l, c: j.c, v: j.v, fa: TH.faSeries(FA[ma], j.t, 0.001) }, m = TH.calc('met', F), z = j.t.length - 1; sm[ma] = [j.t[z], null, m.nghi && m.nghi[z] ? 1 : 0];
        for (let a = 0; a <= 2; a++) if (m.buy[z - a]) { sm[ma][1] = a; break; }
        F.idx = j.t.map(function (t, i) { return vm0[t] != null ? vm0[t] : (i ? vm0[j.t[i - 1]] : NaN); }); const md = TH.calc('mcd', F); sm[ma][3] = null;
        for (let a = 0; a <= 2; a++) if (md.buy[z - a]) { sm[ma][3] = a; break; }
      } catch (er) { }
      let n = j.t.length; while (n && j.t[n - 1] > den) n--; if (n < 120) return;
      const cut = function (a) { return a.slice(0, n); }, t = cut(j.t), c = cut(j.c), o = cut(j.o);
      const D = { t: t, o: o, h: cut(j.h), l: cut(j.l), c: c, v: cut(j.v), fa: TH.faSeries(FA[ma], t, 0.001) };
      const g = TH.calc('gs', D), r = TH.calc('rhq', D), e = n - 1; nMa++;
      const gt = c.map(function (z, i) { return z * D.v[i] / 1e6; });    // nghìn đồng × cp -> tỷ đồng
      const tb20 = function (i) { let s = 0; if (i < 19) return 0; for (let k = i - 19; k <= i; k++) s += gt[k]; return s / 20; };
      if (nghi === null && t[e] === den) { nghi = !!g.sell[e]; if (nghi) { let k = e; while (k > 0 && g.sell[k - 1]) k--; nghiTu = t[k]; } }
      const hl = function (i) { return D.fa && D.fa.h2[i] > 0 ? r2(D.fa.h2[i]) : null; };
      let l = mo[ma], tuI = 0;
      const xet = function () {                                          // cập nhật lệnh đang mở; trả về chỉ số phiên bán hoặc -1
        const i = t.indexOf(l.ngay_th); if (i < 0) return -1; const b = i + 1; if (b > e) return -1;
        const p = o[b] > 0 ? o[b] : c[b]; l.ngay_mua = t[b]; l.gia_mua = r2(p); l._p = p; l._b = b;
        for (let k = b + 2; k <= e; k++) {
          const lai = (c[k] / p - 1) * 100; let w = '';
          if (lai <= -SL) w = 'Cắt lỗ'; else if (l.nguon === 'r' ? r.sellAt && r.sellAt(k, b) : g.sell[k]) w = l.nguon === 'r' ? 'Đạt giá hợp lý rồi yếu đi' : 'Macromoku báo bán'; else if (k - b >= MH) w = 'Hết ' + MH + ' phiên';
          if (w) { l.ngay_ban = t[k]; l.gia_ban = r2(c[k]); l.lai = r2(lai - FEE); l.ly_do = w; return k; } }
        return -1; };
      if (l) { const k = xet(); if (k < 0) tuI = n; else { delete mo[ma]; tuI = k + 1; } }
      for (let i = Math.max(1, n - 40); i <= e; i++) {                   // tín hiệu mới từ lần ghi trước (lần đầu: chỉ phiên cuối)
        if (i < tuI || (tu ? t[i] <= tu : i !== e) || mo[ma]) continue;
        if (!(g.buy[i] || (r.buy[i] && !g.sell[i])) || !(tb20(i) >= LQ)) continue;
        l = { ma: ma, nganh: ng, ngay_th: t[i], nguon: g.buy[i] ? 'm' : 'r', gia_th: r2(c[i]), gt20: Math.round(tb20(i)), hl: hl(i) };
        S.lenh.push(l); mo[ma] = l; const k = xet(); if (k >= 0) { delete mo[ma]; tuI = k + 1; }
      }
      if (mo[ma]) gia[ma] = { gia: r2(c[e]), hl: hl(e), lai: mo[ma]._p ? r2((c[e] / mo[ma]._p - 1) * 100) : null, phien: mo[ma]._b != null ? e - mo[ma]._b : null, p1: r2((c[e] / c[e - 1] - 1) * 100) };
    } catch (er) { if (loi++ < 3) console.error('met_lenh:', ma, er && er.message); }
  });
  if (nMa < 50 && !process.env.ATL_SITE) { console.log('met_lenh: chỉ đọc được ' + nMa + ' mã, giữ nguyên sổ'); return; }
  S.lenh.forEach(function (l) { delete l._p; delete l._b; });
  const xuat = function (l) { return { ma: l.ma, nganh: l.nganh, kieu: l.nguon === 'r' ? 'Rẻ + Hiệu quả' : 'Macromoku', ngay_tin_hieu: l.ngay_th, gia_khuyen_nghi: l.gia_th, gtgd_tb20: l.gt20, ngay_mua: l.ngay_mua || null, gia_mua: l.gia_mua || null,
    cat_lo: r2((l.gia_mua || l.gia_th) * (1 - SL / 100)), gia_hien_tai: gia[l.ma] ? gia[l.ma].gia : null, lai_lo_pct: gia[l.ma] ? gia[l.ma].lai : null, so_phien: gia[l.ma] ? gia[l.ma].phien : null, gia_hop_ly: gia[l.ma] ? gia[l.ma].hl : l.hl }; };
  const mos = S.lenh.filter(function (l) { return !l.ngay_ban; }), xong = S.lenh.filter(function (l) { return l.ngay_ban; });
  const out = { ngay: den, bat_dau: S.bat_dau, nghi: !!nghi, nghi_tu: nghiTu, moi: mos.filter(function (l) { return !l.ngay_mua; }).map(xuat).sort(function (a, b) { return b.gtgd_tb20 - a.gtgd_tb20; }), giu: mos.filter(function (l) { return l.ngay_mua; }).map(xuat),
    xong: xong.map(function (l) { return { ma: l.ma, ngay: l.ngay_th, ngay_mua: l.ngay_mua, gia_khuyen_nghi: l.gia_th, gia_mua: l.gia_mua, ngay_ban: l.ngay_ban, gia_ban: l.gia_ban, lai: l.lai, ly_do: l.ly_do }; }) };
  fs.writeFileSync(path.join(SITE, 'data', 'met.json'), JSON.stringify(out));
  try {                                                                  // ghép vào bo_loc_ct.json (tạo trước bước này, lúc đó chưa có định giá theo quý)
    const fb = path.join(SITE, 'data', 'bo_loc_ct.json'), B = rd(fb); let k = 0;
    if (B && B.ma) { B.ma.forEach(function (r) { const q = sm[r.ma]; if (!q || q[0] !== r.ngay || !r.sg) return; if (q[1] != null) { r.sg.met = q[1]; k++; } else delete r.sg.met; if (q[3] != null) r.sg.mcd = q[3]; else delete r.sg.mcd; });
      B.met = { nghi: !!nghi, tu: nghiTu }; fs.writeFileSync(fb, JSON.stringify(B)); console.log('bo_loc_ct + MET: ' + k + ' mã báo mua trong 3 phiên'); }
  } catch (er) { console.error('ghép MET vào bộ lọc lỗi, bỏ qua:', er && er.message); }
  if (!tu || den > tu || xong.length) { S.den = !tu || den > tu ? den : tu; fs.writeFileSync(STATE, JSON.stringify(S)); }
  console.log('met_lenh: phiên ' + den + (nghi ? ', đang nghỉ từ ' + nghiTu : '') + ', mới ' + out.moi.length + ', giữ ' + out.giu.length + ', xong ' + xong.length + (loi ? ', lỗi ' + loi : ''));
}
try { main(); } catch (e) { console.error('met_lenh lỗi, bỏ qua:', e && e.stack || e); }
/* danh mục mẫu MET của tab Danh mục (có trần và không trần); lỗi thì bỏ qua */
if (!process.env.ATL_SITE) try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'mo_phong_cb.js'), 'met', 'mcd', 'rhq', 'dgr', 'atr'], { stdio: 'inherit', timeout: 300000 }); } catch (e) { console.error('mô phỏng MET lỗi, bỏ qua:', e && e.message); }
/* sổ forward-test: ghi Định giá rẻ và MET (hai danh mục nằm trong site/data/cb, lúc run_all.sh chạy thì chưa có); lỗi thì bỏ qua */
if (!process.env.ATL_SITE) try { require('child_process').execFileSync('python3', [path.join(__dirname, 'so_forward.py')], { stdio: 'inherit', timeout: 60000 }); } catch (e) { console.error('so_forward lỗi, bỏ qua:', e && e.message); }
