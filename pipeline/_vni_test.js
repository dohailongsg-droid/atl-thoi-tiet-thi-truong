'use strict';
const fs=require('fs'),vm=require('vm');
const sb={console,setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem(){}},addEventListener(){},document:{createElement:()=>({style:{},classList:{add(){}},appendChild(){},setAttribute(){},getContext:()=>null}),addEventListener(){},getElementById:()=>null}};
sb.window=sb;sb.self=sb;vm.createContext(sb);
vm.runInContext(fs.readFileSync('site/tin-hieu.js','utf8'),sb);vm.runInContext(fs.readFileSync('site/chi-bao.js','utf8'),sb);
const TH=sb.ATLTH;
(async()=>{
 const lay=async(u,o)=>{for(let k=0;;k++){try{return await fetch(u,o);}catch(e){if(k>=8)throw e;await new Promise(r=>setTimeout(r,8000));}}};
 const j=await (await lay('https://histdatafeed.vps.com.vn/tradingview/history?symbol=VNINDEX&resolution=1D&from=1136073600&to='+Math.floor(Date.now()/1000),{headers:{'User-Agent':'Mozilla/5.0'}})).json();
 const D={t:j.t.map(t=>new Date((+t+25200)*1000).toISOString().slice(0,10)),o:j.o.map(Number),h:j.h.map(Number),l:j.l.map(Number),c:j.c.map(Number),v:j.v.map(Number)};
 D.idx=D.c;const n=D.c.length;
 {const A=sb.ATLCB,vb=new Uint8Array(n),vs=new Uint8Array(n),db=new Uint8Array(n),ds=new Uint8Array(n),dem={};
  for(const [pid,fn] of [['vnt',(i,t)=>{if(t==='B'||t==='SB'||t==='BR'||t==='SPr')vb[i]=1;if(t==='SELL'||t==='TP')vs[i]=1;}],['dragon',(i,t)=>{if(t==='MÚC'||t==='THÊM')db[i]=1;if(t==='SÚT')ds[i]=1;}]]){
   const code=A.compile(A.presets.filter(q=>q.id===pid)[0].code);
   A.exec(code,{t:D.t,o:D.o,h:D.h,l:D.l,c:D.c,v:D.v,tf:'D',k:D.t,sym:'VNINDEX',x:null},{c:D.c},{}).marks.forEach(m=>{dem[pid+':'+m.o.text]=(dem[pid+':'+m.o.text]||0)+1;fn(m.i,m.o.text);});}
  console.log('NHAN',JSON.stringify(dem));D.pre={vb,vs,db,ds};}
console.log('VNINDEX',D.t[0],D.t[n-1],n);
 const KY=[['2007-nay','2007-01-01','9999'],['2007-16','2007-01-01','2016-12-31'],['2017-6/23','2017-01-01','2023-06-30'],['7/23-nay','2023-07-01','9999']];
 function run(r,sl,a,b){let eq=1,pk=1,mdd=0,e=-1,p=0,tr=0,win=0,inD=0,tot=0,first=null,last=null;
  for(let i=1;i<n;i++){const d=D.t[i];const act=d>=a&&d<=b;
   const holding=e>=0&&i>e;
   if(act){if(first===null)first=i;last=i;tot++;if(holding){inD++;eq*=D.c[i]/D.c[i-1];}pk=Math.max(pk,eq);mdd=Math.min(mdd,eq/pk-1);}
   if(e<0){if(r.buy[i-1]){e=i;p=D.c[i];if(act){eq*=1-0.0015;}}continue;}
   if(i<e+2)continue;
   const cat=sl&&D.c[i]<=p*(1-sl/100),ban=r.sellAt?r.sellAt(i,e):r.sell&&r.sell[i];
   if(cat||ban){if(act){eq*=1-0.0015;tr++;if(D.c[i]/p>1.003)win++;}e=-1;}}
  const yrs=(Date.parse(D.t[last])-Date.parse(D.t[first]))/31557600000;
  return {cagr:(Math.pow(eq,1/yrs)-1)*100,mdd:mdd*100,tr,win:tr?100*win/tr:0,expo:100*inD/tot};}
 const f=x=>x.toFixed(1);
 for(const [k,a,b] of KY){let i0=D.t.findIndex(d=>d>=a),i1=D.t.filter(d=>d<=b).length-1,pk=0,m=0;for(let i=i0;i<=i1;i++){pk=Math.max(pk,D.c[i]);m=Math.min(m,D.c[i]/pk-1);}
  console.log('MUAGIU',k,'|',f((Math.pow(D.c[i1]/D.c[i0],1/((Date.parse(D.t[i1])-Date.parse(D.t[i0]))/31557600000))-1)*100),'|',f(m*100));}
 const ids=['drg','vnt','mcd','met','psar','chand','obv'];
 for(const id of ids){let r;try{r=TH.calc(id,D);}catch(err){console.log('BO',id,err.message.slice(0,60));continue;}
  if(!r.sell&&!r.sellAt){console.log('BO',id,'khong co diem ban');continue;}
  const nb=Array.from(r.buy).filter(Boolean).length;if(!nb){console.log('BO',id,'khong co diem mua');continue;}
  for(const sl of [0,8]){const out=KY.map(([k,a,b])=>{const z=run(r,sl,a,b);return k+': '+f(z.cagr)+' / '+f(z.mdd)+' ('+z.tr+' lenh, thang '+z.win.toFixed(0)+'%, nam '+z.expo.toFixed(0)+'%)';});console.log('KQ',id.padEnd(6),'sl'+sl,'|',out.join(' | '));}}
})();
