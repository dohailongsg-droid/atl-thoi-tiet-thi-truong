'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SITE = path.join(process.cwd(), 'site');
const rd = f => { try { return JSON.parse(fs.readFileSync(path.join(SITE, f), 'utf8')); } catch (e) { return null; } };
const src = fs.readFileSync(path.join(SITE, 'page_fragment.html'), 'utf8'), goc = src.indexOf("localStorage.getItem('atl-bt3')");
const ham = ten => { const i = src.indexOf('function ' + ten + '(', goc); for (let j = src.indexOf('}', i); j > 0; j = src.indexOf('}', j + 1)) { const s = src.slice(i, j + 1); try { new vm.Script('(' + s + ')'); return s; } catch (e) { } } throw new Error(ten); };
const noop = () => {}, el = () => ({ style: {}, classList: { add: noop, remove: noop }, appendChild: noop, addEventListener: noop, setAttribute: noop, getContext: () => null });
const sb = { console, setTimeout, clearTimeout, localStorage: { getItem: () => null, setItem: noop }, document: { createElement: el, addEventListener: noop, getElementById: () => null, body: el() }, addEventListener: noop };
sb.window = sb; sb.self = sb; vm.createContext(sb);
// cac luat thu: mua x ban
const BUY = {
  ln: 'D.c[i] < fa.bt[i] && D.c[i] < fa.hl[i]*0.8',
  lnroe: 'D.c[i] < fa.bt[i] && D.c[i] < fa.hl[i]*0.8 && fa.ro[i] >= 10',
  von: 'D.c[i] < fa.b2[i] && D.c[i] < fa.h2[i]*0.8 && fa.ro[i] >= 10',
  ca2: 'D.c[i] < fa.bt[i] && D.c[i] < fa.hl[i]*0.8 && D.c[i] < fa.b2[i] && D.c[i] < fa.h2[i]*0.8 && fa.ro[i] >= 10'
};
let defs = '';
for (const b in BUY) for (const [s, f] of [['L', 'hl'], ['V', 'h2']]) defs += "def({ id: 'x_" + b + s + "', name: 'x', grp: 'ATL', chart: false, need: 'fa', p: [], buy_t: '', sell_t: '', src: '', calc: function (D) { var n = D.c.length, b = new Uint8Array(n), fa = D.fa; if (!fa || !fa.b2) return { buy: b, sell: null, plots: [] }; var m50 = ta.sma(D.c, 50), hit = new Int32Array(n), last = -1; for (var i = 0; i < n; i++) { if (" + BUY[b] + ") b[i] = 1; if (D.c[i] >= fa." + f + "[i]) last = i; hit[i] = last; } return { buy: b, sell: null, sellAt: function (k, e) { return hit[k] > e && D.c[k] < m50[k]; }, plots: [] }; } });\n  ";
let th = fs.readFileSync(path.join(SITE, 'tin-hieu.js'), 'utf8');
if (th.indexOf("def({ id: 'nn', name") < 0) throw new Error('khong thay cho chen');
th = th.replace("def({ id: 'nn', name", () => defs + "def({ id: 'nn', name");
vm.runInContext(th, sb);
vm.runInContext(fs.readFileSync(path.join(SITE, 'chi-bao.js'), 'utf8'), sb);
const M = rd('bt_px_0.json'), SY = {}; [1, 2, 3].forEach(k => { const p = rd('bt_px_' + k + '.json'); for (const s in p.s) SY[s] = p.s[s]; });
const FA = rd('data/cb/_dinh_gia_ls.json'); if (!FA) throw new Error('thieu _dinh_gia_ls');
sb.__D = { M, SY, FA, NNJ: rd('data/bt_nn.json') };
vm.runInContext('var B=(function(){var M=__D.M,SY=__D.SY,FA=__D.FA,NNJ=__D.NNJ,TH=ATLTH,CACHE={},DS={},ST={P:{gs:{}},k:1,w:0,rs:0,lq:0,z:[1,2,3,4],d0:"2020-01-01",d1:"",sym:"",cap:1000,pp:5,lev:100,mr:12,sv:6,fee:0.3,ma:0,atr:0,n:0};' +
  ['faAvail', 'faOf', 'nnOf', 'dOf', 'sig', 'aux', 'agg', 'simulate', 'rng', 'navSim'].map(ham).join('\n') + ';return {ST:ST,simulate:simulate,navSim:navSim,agg:agg};})()', sb);
const B = sb.B, f1 = x => x.toFixed(1);
const KY = [['2020-nay', '2020-01-01', ''], ['2020-6/23', '2020-01-01', '2023-06-30'], ['7/23-nay', '2023-07-01', '']];
const rows = f => fs.readFileSync('pipeline/' + f, 'utf8').trim().split('\n').slice(1).map(l => l.split(','));
const NV = {}; rows('nhom_vn.csv').forEach(r => NV[r[0]] = r[1].trim()); const NG = {}; rows('hose_sectors.csv').forEach(r => NG[r[0]] = r[1]);
const CKN = ['Tài nguyên Cơ bản', 'Hóa chất', 'Dầu khí', 'Bất động sản', 'Xây dựng và Vật liệu', 'Dịch vụ tài chính'], CKV = ['Cảng biển & Logistics', 'Thép', 'Dầu khí', 'Phân bón & Hóa chất', 'Hàng không'], CC = ['Y tế', 'Công nghệ Thông tin', 'Bán lẻ', 'Hàng cá nhân & Gia dụng', 'Thực phẩm và đồ uống'];
const nhom = s => NV[s] === 'Ngân hàng' || NG[s] === 'Ngân hàng' ? 'nganhang' : CKV.includes(NV[s]) || CKN.includes(NG[s]) ? 'chuky' : CC.includes(NG[s]) ? 'ondinh' : 'khac';
const set = (id, sl, k) => { const L = sb.ATLTH.luat(id); for (const q in L) B.ST[q] = L[q]; if (sl !== null) B.ST.sl = sl; B.ST.mh = 0; B.ST.d0 = k[1]; B.ST.d1 = k[2]; };
const line = (T) => { if (!T.length) return 'khong co lenh'; const S = B.navSim(T, false), a = B.agg(T); return 'lenh ' + a.n + ' thang ' + f1(a.w) + '% tb/lenh ' + f1(a.a) + '% | ' + f1(S.cagr) + '%/nam sut ' + f1(S.mdd) + '% von dung ' + f1(S.expo) + '%'; };
console.log('Du lieu gia', M.d[0], '->', M.d[M.d.length - 1], '| ma co dinh gia', Object.keys(FA).length);
KY.forEach(k => { let i0 = M.d.findIndex(d => d >= k[1]), i1 = k[2] ? M.d.filter(d => d <= k[2]).length - 1 : M.d.length - 1, pk = 0, mdd = 0; for (let i = i0; i <= i1; i++) { pk = Math.max(pk, M.x[i]); mdd = Math.min(mdd, M.x[i] / pk - 1); }
  console.log('VNINDEX', k[0], f1((Math.pow(M.x[i1] / M.x[i0], 1 / ((Date.parse(M.d[i1]) - Date.parse(M.d[i0])) / 31557600000)) - 1) * 100) + '%/nam sut ' + f1(mdd * 100) + '%'); });
console.log('\n=== 1. HAI CACH TINH RE (ln = theo loi nhuan/Ho so ma; von = theo von chu/do thi; ca2 = ca hai; duoi L/V = ban theo gia hop ly ln/von) ===');
for (const sl of [0, 8]) for (const b in BUY) for (const s of ['L', 'V']) for (const k of KY) { set('dgr', sl, k); const T = B.simulate(['x_' + b + s], { au: 1, xs: [] }); console.log('SL' + sl, (b + s).padEnd(7), k[0].padEnd(10), line(T)); }
console.log('\n--- theo nhom nganh (ban theo gia hop ly cua chinh cach do, ca2 ban theo ln) ---');
for (const sl of [0, 8]) for (const [b, s] of [['ln', 'L'], ['lnroe', 'L'], ['von', 'V'], ['ca2', 'L']]) for (const k of KY) { set('dgr', sl, k); const T = B.simulate(['x_' + b + s], { au: 1, xs: [] }); for (const g of ['nganhang', 'chuky', 'ondinh', 'khac']) console.log('SL' + sl, (b + s).padEnd(7), k[0].padEnd(10), g.padEnd(9), line(T.filter(t => nhom(t.s) === g))); }
console.log('\n=== 2. DANH MUC MO PHONG TUNG CHI BAO (luat chung cua web, co cat lo theo luat) ===');
for (const id of ['met', 'mcd', 'pa', 'rhq', 'dgr', 'drg', 'vnt', 'atr', 'st', 'ichi', 'ma200', 'mcdx', 'kc', 'rsi', 'bb', 'gtgd', 'vp', 'gmma', 'chand']) for (const k of KY) { try { set(id, null, k); console.log(id.padEnd(6), k[0].padEnd(10), 'sl' + B.ST.sl, line(B.simulate([id], { au: 1, xs: [] }))); } catch (e) { console.log(id, 'loi', e.message); } }
