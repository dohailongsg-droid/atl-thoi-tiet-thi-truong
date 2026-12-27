/* mua_pf.js — bảng "Mùa nào thức nấy" và số kiểm định trong mẫu Bộ lọc, tính lại mỗi lượt chạy theo đúng luật chung ATLTH.luat (tin-hieu.js).
   Lấy nguyên hàm của tab Backtest trong page_fragment.html (dOf, faOf, sig, simulate, navSim, agg) nên ba nơi luôn cùng một số.
   Đầu vào: site/page_fragment.html, tin-hieu.js, bt_px_0..3.json, data/bt_nn.json, data/cb/_dinh_gia_ls.json (thiếu thì bỏ các bộ cần định giá)
   Đầu ra : site/data/mua_pf.json { den, lq, all: {id: [PF, số lệnh × 4 mùa]}, y23: {…}, tom: {id: {n, w, a, cagr, mdd}} } · Chạy: node pipeline/mua_pf.js */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = process.env.ATL_SITE || path.join(__dirname, '..', 'site');
const IDS = ['met', 'mcd', 'pa', 'rhq', 'dgr', 'drg', 'vnt', 'atr', 'st', 'ichi', 'ma200', 'mcdx', 'kc', 'rsi', 'bb', 'gtgd', 'vp', 'gmma', 'chand'], CAN_FA = { met: 1, mcd: 1, rhq: 1, dgr: 1 };
const rd = function (f) { try { return JSON.parse(fs.readFileSync(path.join(SITE, f), 'utf8')); } catch (e) { return null; } };
function main() {
  const src = fs.readFileSync(path.join(__dirname, '..', 'site', 'page_fragment.html'), 'utf8'), goc = src.indexOf("localStorage.getItem('atl-bt3')");
  const ham = function (ten) {                                            // cắt trọn một hàm: nới tới dấu } đầu tiên mà mã chạy được
    const i = src.indexOf('function ' + ten + '(', goc); if (i < 0) throw new Error('không thấy hàm ' + ten);
    for (let j = src.indexOf('}', i); j > 0 && j - i < 20000; j = src.indexOf('}', j + 1)) { const s = src.slice(i, j + 1); try { new vm.Script('(' + s + ')'); return s; } catch (e) { } }
    throw new Error('không cắt được hàm ' + ten);
  };
  const noop = function () {}, el = function () { return { style: {}, classList: { add: noop, remove: noop }, appendChild: noop, addEventListener: noop, setAttribute: noop, getContext: function () { return null; } }; };
  const sb = { console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, localStorage: { getItem: function () { return null; }, setItem: noop }, document: { createElement: el, addEventListener: noop, getElementById: function () { return null; }, body: el() }, addEventListener: noop };
  sb.window = sb; sb.self = sb; vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(SITE, 'tin-hieu.js'), 'utf8'), sb);
  vm.runInContext(fs.readFileSync(path.join(SITE, 'chi-bao.js'), 'utf8'), sb);
  const M = rd('bt_px_0.json'), SY = {}; [1, 2, 3].forEach(function (k) { const p = rd('bt_px_' + k + '.json'); for (const s in p.s) SY[s] = p.s[s]; });
  const w = rd('data/bao_tg.json'); if (w && w.wv && sb.ATLTH.gsAdd) sb.ATLTH.gsAdd(w.wv);
  const FA = rd('data/cb/_dinh_gia_ls.json'); sb.__D = { M: M, SY: SY, FA: FA, NNJ: rd('data/bt_nn.json') };
  vm.runInContext('var B=(function(){var M=__D.M,SY=__D.SY,FA=__D.FA,NNJ=__D.NNJ,TH=ATLTH,CACHE={},DS={},ST={P:{gs:{}},k:1,w:0,rs:0,lq:0,z:[1,2,3,4],d0:"2020-01-01",d1:"",sym:"",cap:1000,pp:5,lev:100,mr:12,sv:6,fee:0.3,ma:0,atr:0,n:0};' +
    ['faAvail', 'faOf', 'nnOf', 'dOf', 'sig', 'aux', 'agg', 'simulate', 'rng', 'navSim'].map(ham).join('\n') + ';return {ST:ST,simulate:simulate,navSim:navSim,agg:agg};})()', sb);
  const B = sb.B, r2 = function (x) { return Math.round(x * 100) / 100; }, mua = function (z) { return z === 1 ? 0 : z === 2 || z === 7 ? 1 : z === 3 ? 2 : z >= 4 ? 3 : -1; };
  const bang = function (T, tu) { const o = []; for (let k = 0; k < 4; k++) { let g = 0, l = 0, n = 0; T.forEach(function (t) { if (M.d[t.e - 1] < tu || mua(M.z[t.e - 1]) !== k) return; n++; if (t.r > 0) g += t.r; else l -= t.r; }); o.push(n ? (l ? Math.min(99, r2(g / l)) : 99) : 0, n); } return o; };
  const K = { den: M.d[M.d.length - 1], lq: sb.ATLTH.luat('').lq, all: {}, y23: {}, all8: {}, tom: {} };
  IDS.forEach(function (id) {
    if (CAN_FA[id] && !FA) return; const L = sb.ATLTH.luat(id); for (const k in L) B.ST[k] = L[k];
    /* all, y23: thuần tác giả (Mùa nào thức nấy). all8, tom: có cắt lỗ theo luật chung (ghi chú Bộ lọc, Mô phỏng). gtgd không có tín hiệu bán nên không xếp ở Mùa */
    B.ST.sl = 0; const T0 = id === 'gtgd' ? [] : B.simulate([id], { au: 1, xs: [] }); B.ST.sl = L.sl;
    const T = B.simulate([id], { au: 1, xs: [] }); if (!T.length) return; const S = B.navSim(T, false), a = B.agg(T);
    if (T0.length) { K.all[id] = bang(T0, '2020-01-01'); K.y23[id] = bang(T0, '2023-01-01'); } K.all8[id] = bang(T, '2020-01-01'); K.tom[id] = { n: a.n, w: r2(a.w), a: r2(a.a), cagr: r2(S.cagr), mdd: r2(S.mdd) }; const T2 = T.filter(function (t) { return M.d[t.e] >= '2023-07-01'; }); K.tom[id].a23 = T2.length ? r2(B.agg(T2).a) : null;
    console.log('mua_pf ' + id.padEnd(6) + JSON.stringify(K.tom[id]) + ' ' + (K.all[id] || []).join(' ') + ' | ' + (K.y23[id] || []).join(' '));
  });
  /* chỉ in ra log để so mức cắt lỗ 0 / 7 / 8%, không ghi vào web */
  IDS.forEach(function (id) { if (!K.tom[id]) return; const L = sb.ATLTH.luat(id); for (const k in L) B.ST[k] = L[k];
    console.log('cat_lo ' + id.padEnd(6) + [0, 7, 8].map(function (x) { B.ST.sl = x; const T = B.simulate([id], { au: 1, xs: [] }), S = B.navSim(T, false); return x + '%: ' + r2(S.cagr) + '/' + r2(S.mdd) + ' (' + T.length + ')'; }).join('  ')); });
  /* THỬ (27/12/2026, chỉ in log): Macdra giữ đến khi vĩ mô xấu, không bán theo SÚT. Thiếu file định giá thì chỉ còn nhánh kỹ thuật */
  try {
    const TH = sb.ATLTH, goc = TH.calc, A = sb.ATLCB; let DR = null;
    const muc = function (D) { const b = new Uint8Array(D.c.length); if (!DR) DR = A.compile(A.presets.filter(function (q) { return q.id === 'dragon'; })[0].code);
      A.exec(DR, { t: D.t, o: D.o, h: D.h, l: D.l, c: D.c, v: D.v, tf: 'D', k: D.t, sym: '', x: null }, { c: D.idx }, {}).marks.forEach(function (m) { if (m.o.text === 'MÚC') b[m.i] = 1; }); return b; };
    TH.calc = function (id, D, P) {
      if (id !== 'thu_giu' && id !== 'thu_muc') return goc(id, D, P);
      const n = D.c.length, b = new Uint8Array(n), k = new Uint8Array(n), g = goc('gs', D), r = goc('rhq', D), d = id === 'thu_muc' ? muc(D) : D.pre.db;
      for (let i = 0; i < n; i++) { if (d[i] && g.ok[i]) b[i] = k[i] = 1; else if (r.buy[i] && !g.sell[i]) b[i] = 1; }
      return { buy: b, sell: null, sellAt: function (x, e) { const j = e > 0 && b[e - 1] ? e - 1 : e; return !k[j] && r.buy[j] ? !!(r.sellAt && r.sellAt(x, e)) : !!g.sell[x]; } };
    };
    for (const k in TH.luat('')) B.ST[k] = TH.luat('')[k];
    ['mcd', 'thu_giu', 'thu_muc', 'met', 'gs'].forEach(function (id) { [0, 8].forEach(function (sl) { B.ST.sl = sl; const T = B.simulate([id], { au: 1, xs: [] }); if (!T.length) return; const S = B.navSim(T, false), a = B.agg(T);
      const tu = function (d) { const t = T.filter(function (x) { return M.d[x.e] >= d; }); return t.length ? r2(B.agg(t).a) : null; };
      console.log('thu ' + id.padEnd(8) + 'cl' + sl + ' lai_nam ' + r2(S.cagr) + ' sut ' + r2(S.mdd) + ' lenh ' + T.length + ' thang ' + r2(a.w) + ' moi_lenh ' + r2(a.a) + ' tu2023_7 ' + tu('2023-07-01')); }); });
    TH.calc = goc;
  } catch (e) { console.log('thu lỗi:', e && e.message); }
  fs.mkdirSync(path.join(SITE, 'data'), { recursive: true }); fs.writeFileSync(path.join(SITE, 'data', 'mua_pf.json'), JSON.stringify(K));
  console.log('mua_pf: ' + Object.keys(K.tom).length + '/' + IDS.length + ' chỉ báo, GTGD từ ' + K.lq + ' tỷ, đến ' + K.den);
}
try { main(); } catch (e) { console.log('mua_pf lỗi, bỏ qua:', e && e.stack || e); }
