'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');const SITE=path.join(__dirname,'..','site');
const rd=f=>{try{return JSON.parse(fs.readFileSync(path.join(SITE,f),'utf8'));}catch(e){return null;}};
const src=fs.readFileSync(path.join(SITE,'page_fragment.html'),'utf8'),goc=src.indexOf("localStorage.getItem('atl-bt3')");
const ham=t=>{const i=src.indexOf('function '+t+'(',goc);for(let j=src.indexOf('}',i);j>0;j=src.indexOf('}',j+1)){const s=src.slice(i,j+1);try{new vm.Script('('+s+')');return s;}catch(e){}}};
const noop=()=>{},el=()=>({style:{},classList:{add:noop,remove:noop},appendChild:noop,addEventListener:noop,setAttribute:noop,getContext:()=>null});
const sb={console,setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem:noop},document:{createElement:el,addEventListener:noop,getElementById:()=>null,body:el()},addEventListener:noop};
sb.window=sb;sb.self=sb;vm.createContext(sb);vm.runInContext(fs.readFileSync(path.join(SITE,'tin-hieu.js'),'utf8'),sb);
const M=rd('bt_px_0.json'),SY={};[1,2,3].forEach(k=>Object.assign(SY,rd('bt_px_'+k+'.json').s));
const w0=rd('data/bao_tg.json');if(w0&&w0.wv)sb.ATLTH.gsAdd(w0.wv);const FA=rd('data/cb/_dinh_gia_ls.json');sb.__D={M,SY,FA};
vm.runInContext('var B=(function(){var M=__D.M,SY=__D.SY,FA=__D.FA,NNJ=null,DS={};'+['faAvail','faOf','nnOf','dOf'].map(ham).join('\n')+';return {dOf:dOf};})()',sb);
const TH=sb.ATLTH,N=M.d.length,T0=M.d.findIndex(d=>d>='2020-01-01'),T1=M.d.findIndex(d=>d>='2023-07-01');
console.log('FA',FA?Object.keys(FA).length:0,'ma',Object.keys(SY).length,'den',M.d[N-1]);
const thu2=t=>{const d=new Date(t+'T00:00:00Z'),w=(d.getUTCDay()+6)%7;return new Date(d-w*864e5).toISOString().slice(0,10);};
const PX={},TR={};const KH=['Ngày','Tuần (như đồ thị)','Tuần, mua phiên kế','Tuần, mua phiên kế, cắt lỗ theo ngày'];KH.forEach(k=>TR[k]=[]);
for(const sym in SY){const D=sb.B.dOf(sym);if(!D)continue;const n=D.c.length,c=D.c,a=D.a;const p=new Float64Array(N).fill(NaN);for(let i=0;i<n;i++)p[a+i]=c[i];let z=NaN;for(let i=0;i<N;i++){if(p[i]===p[i])z=p[i];else p[i]=z;}PX[sym]=p;
  const lq=i=>D.g20[i]>=10&&a+i>=T0;
  const nguon=(g,r,i)=>g.buy[i]?'m':r.buy[i]&&!g.sell[i]?'r':'';
  const day=(ng,s,e,x)=>({sym,ng,s:a+s,e:a+e,x:x<0?N-1:a+x,mo:x<0,r:((x<0?c[n-1]:c[x])/c[e]-1)*100-0.3,sl:0});
  let g=TH.calc('gs',D),r=TH.calc('rhq',D);
  for(let i=0;i<n-1;i++){const q=nguon(g,r,i);if(!q||!lq(i))continue;const e=i+1;let x=-1;for(let k=e+2;k<n;k++)if(c[k]<=c[e]*0.92||(q==='m'?g.sell[k]:r.sellAt&&r.sellAt(k,e))){x=k;break;}TR['Ngày'].push(day(q,i,e,x));i=x<0?n:x-1;}
  /* tuần */
  const W={t:[],o:[],h:[],l:[],c:[],v:[],L:[]};let key='';for(let i=0;i<n;i++){const m=thu2(D.t[i]);if(m!==key){key=m;W.t.push(D.t[i]);W.o.push(D.o[i]);W.h.push(D.h[i]);W.l.push(D.l[i]);W.c.push(c[i]);W.v.push(D.v[i]);W.L.push(i);}else{const j=W.t.length-1;W.t[j]=D.t[i];W.h[j]=Math.max(W.h[j],D.h[i]);W.l[j]=Math.min(W.l[j],D.l[i]);W.c[j]=c[i];W.v[j]+=D.v[i];W.L[j]=i;}}
  const m=W.c.length;if(m<60)continue;if(D.fa){W.fa={};for(const k in D.fa)W.fa[k]=W.L.map(i=>D.fa[k][i]);}
  g=TH.calc('gs',W);r=TH.calc('rhq',W);const L=W.L;
  const ban=(q,k,e)=>q==='m'?g.sell[k]:r.sellAt&&r.sellAt(k,e);
  for(let i=0;i<m-1;i++){const q=nguon(g,r,i);if(!q||!lq(L[i]))continue;const e=i+1;let x=-1;for(let k=e+2;k<m;k++)if(W.c[k]<=W.c[e]*0.92||ban(q,k,e)){x=k;break;}TR[KH[1]].push(day(q,L[i],L[e],x<0?-1:L[x]));i=x<0?m:x-1;}
  [0,1].forEach(ngay=>{let het=-1;for(let i=0;i<m-1;i++){const q=nguon(g,r,i);if(!q||!lq(L[i])||L[i]<=het)continue;const e=L[i]+1;let x=-1,wk=i+1;for(let k=e+2;k<n;k++){while(L[wk]<k)wk++;const cuoi=L[wk]===k;if(((ngay||cuoi)&&c[k]<=c[e]*0.92)||(cuoi&&ban(q,wk,i+1))){x=k;break;}}TR[KH[2+ngay]].push(day(q,L[i],e,x));het=x<0?n:x;}});
}
function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function pf(T,t0,sd){const R=rng(sd),by={};T.forEach(t=>{if(t.e>=t0)(by[t.e]=by[t.e]||[]).push([R(),t]);});let cash=1,H=[],nav=1,pk=1,dd=0,rs=[],use=0,cnt=0;
  for(let d=t0;d<N;d++){H=H.filter(h=>{if(h.t.x===d&&!h.t.mo){cash+=h.q*PX[h.t.sym][d]*0.9985;return false;}return true;});
    let v=0;H.forEach(h=>v+=h.q*PX[h.t.sym][d]);let nv=cash+v;(by[d]||[]).sort((a,b)=>a[0]-b[0]).forEach(z=>{const s=nv*0.05;if(cash<s*0.999)return;cash-=s;H.push({t:z[1],q:s*0.9985/PX[z[1].sym][d]});cnt++;});
    v=0;H.forEach(h=>v+=h.q*PX[h.t.sym][d]);nv=cash+v;rs.push(nv/nav-1);nav=nv;use+=v/nv;pk=Math.max(pk,nav);dd=Math.min(dd,nav/pk-1);}
  const y=rs.length/250,mu=rs.reduce((a,b)=>a+b,0)/rs.length,sg=Math.sqrt(rs.reduce((a,b)=>a+(b-mu)**2,0)/rs.length);return[(Math.pow(nav,1/y)-1)*100,mu/sg*Math.sqrt(250),dd*100,use/rs.length*100,cnt];}
const tb=a=>a.reduce((x,y)=>x+y,0)/a.length,md=a=>a.slice().sort((x,y)=>x-y)[a.length>>1],f=(x,d=1)=>x==null||x!==x?'—':x.toFixed(d);
const KQ={};[[T0,'2020-nay'],[M.d.findIndex(d=>d>='2021-07-01'),'7/2021-nay'],[T1,'7/2023-nay']].forEach(([t0,ten])=>{console.log('\n## '+ten);KH.forEach(k=>{const T=TR[k].filter(t=>t.e>=t0),X=[];for(let s=1;s<=60;s++)X.push(pf(TR[k],t0,s*7919));const g=j=>tb(X.map(x=>x[j])),sd=Math.sqrt(tb(X.map(x=>(x[0]-g(0))**2)));
  const tk=q=>{const A=T.filter(t=>!q||t.ng===q);return A.length?`${A.length} lenh, thang ${f(A.filter(t=>t.r>0).length/A.length*100,0)}%, tb ${f(tb(A.map(t=>t.r)))}%, giua ${f(md(A.map(t=>t.r)))}%, giu ${f(tb(A.map(t=>t.x-t.e)),0)}p`:'0';};
  console.log(`${k} | ${f(g(0))}%/nam (±${f(sd)}) Sharpe ${f(g(1),2)} sut ${f(g(2))} von ${f(g(3),0)}% vao ${f(g(4),0)} | ${tk()} | M: ${tk('m')} | R: ${tk('r')}`);});
  const v=M.x.slice(t0),q=v.length/250;let pk=0,dd=0;v.forEach(x=>{pk=Math.max(pk,x);dd=Math.min(dd,x/pk-1);});console.log('VN-Index',f((Math.pow(v[v.length-1]/v[0],1/q)-1)*100),'sut',f(dd*100));});
console.log('\n## tung nam, lai tb moi lenh');for(let y=2020;y<=2026;y++)console.log(y,KH.map(k=>{const A=TR[k].filter(t=>M.d[t.e].startsWith(y));return A.length+': '+(A.length?f(tb(A.map(t=>t.r))):'—');}).join(' | '));
