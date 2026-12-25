import warnings, json, sys, os; warnings.filterwarnings("ignore"); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tl_chan, wyckoff
import pandas as pd, numpy as np, vn_prices as vp, bt_engine as bt
P=vp.load("vn_prices_long.csv.gz",start="2024-06-01"); C,H,L,O,V=P["C"],P["H"],P["L"],P["O"],P["VAL"]; vni=P["VNI"]
X=json.load(open("dash_out/xep_hang.json")); codes=[x["ma"] for x in X]
import gia_nguon as gn; names=pd.DataFrame(gn.doc_nganh()).set_index("symbol").organShortName
# v137: mã HOSE thanh khoản đủ (TB20 >= 3 tỷ) nhưng nhóm ngành ít hơn 3 mã nên không vào bảng xếp hạng (VD: BVH) vẫn phải có Hồ sơ mã
# v152: mọi mã HOSE đều có Hồ sơ mã. Mã TB20 < 3 tỷ: nến 130 phiên ghi riêng site/data/gia/<MÃ>.json, trang tải khi mở (khỏi làm nặng gia_ngay.json)
_co=set(codes); _them=[m for m in C.columns if m not in _co and C[m].notna().sum()>=60]
C=C.copy(); H=H.copy(); L=L.copy(); O=O.copy(); V=V.copy()
_n1=C[_them].ffill()
for _d in (H,L,O): _d[_them]=_d[_them].fillna(_n1)
C[_them]=_n1; V[_them]=V[_them].fillna(0)
_them=[m for m in _them if C[m].iloc[-1]==C[m].iloc[-1]]
_tb=V.rolling(20).mean().iloc[-1]; NHE={m for m in _them if not _tb.get(m,0)>=3}; CHINH=set(codes)
codes=codes+_them; print("ho_so: thêm %d mã HOSE ngoài bảng xếp hạng (%d mã giao dịch ít)"%(len(_them),len(NHE)),file=sys.stderr)
# mã HNX/UPCoM thanh khoản lớn (ma_ngoai.py): chỉ thêm vào Hồ sơ mã, không tham gia xếp hạng hay nhiệt kế. Lỗi thì bỏ qua phần này.
SAN={}
try:
    if os.path.exists("vn_prices_ngoai.csv.gz") and os.path.exists("ngoai_sectors.csv"):
        _ng=pd.read_csv("ngoai_sectors.csv").set_index("symbol"); _P=vp.load("vn_prices_ngoai.csv.gz",start="2024-06-01")
        _ex=[m for m in _ng.index if m in _P["C"].columns and m not in C.columns]
        _c=_P["C"][_ex].reindex(C.index).ffill()
        _ex=[m for m in _ex if _c[m].notna().sum()>=60 and _c[m].iloc[-1]==_c[m].iloc[-1]]; _c=_c[_ex]
        _f=lambda k: _P[k][_ex].reindex(C.index).fillna(_c)
        C=pd.concat([C,_c],axis=1); H=pd.concat([H,_f("H")],axis=1); L=pd.concat([L,_f("L")],axis=1); O=pd.concat([O,_f("O")],axis=1)
        V=pd.concat([V,_P["VAL"][_ex].reindex(C.index).fillna(0)],axis=1)
        codes=codes+_ex; names=pd.concat([names,_ng.organShortName]); names=names[~names.index.duplicated()]; SAN={m:str(_ng.san[m]) for m in _ex}
        _t2=V[_ex].rolling(20).mean().iloc[-1]; NHE|={m for m in _ex if not _t2.get(m,0)>=3}
        print("ho_so: thêm %d mã HNX/UPCoM"%len(_ex),file=sys.stderr)
except Exception as _e:
    print("ho_so: bỏ qua mã HNX/UPCoM:",str(_e)[:200],file=sys.stderr); SAN={}
ma20=C.rolling(20).mean(); sd=C.rolling(20).std(); lo=ma20-2*sd; upb=ma20+2*sd
m50,m150,m200=C.rolling(50).mean(),C.rolling(150).mean(),C.rolling(200).mean()
lo52,hi52=C.rolling(250,min_periods=200).min(),C.rolling(250,min_periods=200).max()
rsv=(C/C.shift(126)).div(vni/vni.shift(126),axis=0)
stl,std_=bt._st(H,L,C)
wk=C.index.to_period("W-FRI"); lw,dw=bt._st(H.groupby(wk).max(),L.groupby(wk).min(),C.groupby(wk).last())
stw=lw.shift(1).reindex(wk).set_axis(C.index)
lo60=C.rolling(60).min()
e12,e26=C.ewm(span=12,adjust=False).mean(),C.ewm(span=26,adjust=False).mean(); dif=e12-e26; dea=dif.ewm(span=9,adjust=False).mean(); hist=dif-dea
k=lambda df,m: df[m].iloc[-1]
f=lambda v,n=2: None if v!=v or v is None else round(float(v),n)
def chan(m):
    try:
        o=tl_chan.chan_final(H[m].values,L[m].values,C[m].values,dif[m].values,hist[m].values,C.index)
    except Exception: return {}
    out={}
    for key,v in o.items():
        if isinstance(v,float) and key in ("tl_zd","tl_zg","tl_gg","tl_dd","tl_but_gia","tl_d1_gia","tl_d2_gia","tl_m1_cat","tl_m1x_cat","tl_m2_cat","tl_m3_zg"): out[key]=f(v/1000)
        elif isinstance(v,float) and key in ("tl_d1_macd","tl_d2_macd"): out[key]=f(v/1000,3)
        elif isinstance(v,float): out[key]=f(v,2)
        else: out[key]=v
    return out
def wy(m):
    try: return wyckoff.wyckoff(O[m].values,H[m].values,L[m].values,C[m].values,V[m].values,C.index)
    except Exception: return {}
# Triền Luận bản 2: dùng đúng bộ máy của chỉ báo trên trang (site/tin-hieu.js) qua tl_v2.js. Lỗi thì giữ kết quả của tl_chan.py.
TL2={}
try:
    import subprocess
    _nn=lambda s:[None if x!=x else float(x) for x in s]
    json.dump({"t":[str(d.date()) for d in C.index],"s":{m:{"o":_nn(O[m]),"h":_nn(H[m]),"l":_nn(L[m]),"c":_nn(C[m])} for m in codes}},open("dash_out/_tl_in.tmp","w"))
    subprocess.run(["node","tl_v2.js","dash_out/_tl_in.tmp","dash_out/_tl_out.tmp"],check=True,timeout=600)
    TL2=json.load(open("dash_out/_tl_out.tmp",encoding="utf-8"))
except Exception as _e:
    print("ho_so: tl_v2 lỗi, dùng tl_chan cũ:",str(_e)[:200],file=sys.stderr); TL2={}
finally:
    for _f in ("dash_out/_tl_in.tmp","dash_out/_tl_out.tmp"):
        try: os.remove(_f)
        except Exception: pass
rows=[]; pr=[]; rieng={}
_v20=V.rolling(20,min_periods=5).mean()   # giá trị giao dịch trung bình 20 phiên (tỷ đồng), vẽ trên biểu đồ Hồ sơ mã
def _row(m):
    c=k(C,m)
    tt=[("Giá > MA150 và > MA200",bool(c>k(m150,m) and c>k(m200,m)),f"{c/1000:.2f} / {k(m150,m)/1000:.2f} / {k(m200,m)/1000:.2f}"),
        ("MA150 > MA200",bool(k(m150,m)>k(m200,m)),f"{k(m150,m)/1000:.2f} > {k(m200,m)/1000:.2f}"),
        ("MA200 dốc lên ≥ 1 tháng",bool(k(m200,m)>m200[m].iloc[-22]),f"{k(m200,m)/1000:.2f} so với {m200[m].iloc[-22]/1000:.2f}"),
        ("MA50 > MA150 > MA200",bool(k(m50,m)>k(m150,m)>k(m200,m)),f"MA50 {k(m50,m)/1000:.2f}"),
        ("Giá > MA50",bool(c>k(m50,m)),f"{c/1000:.2f} / {k(m50,m)/1000:.2f}"),
        ("Giá ≥ 30% trên đáy 52 tuần",bool(c>=k(lo52,m)*1.3),f"{(c/k(lo52,m)-1)*100:+.0f}%"),
        ("Giá trong 25% dưới đỉnh 52 tuần",bool(c>=k(hi52,m)*0.75),f"{(c/k(hi52,m)-1)*100:+.0f}%"),
        ("Mạnh hơn VN-Index 6 tháng",bool(k(rsv,m)>1),f"{k(rsv,m):.2f}×")]
    r={"ma":m,"ten":str(names.get(m,"")),"gia":f(c/1000),"p1":f((c/C[m].iloc[-2]-1)*100),"bb_duoi":f(k(lo,m)/1000),"ma20":f(k(ma20,m)/1000),"bb_tren":f(k(upb,m)/1000),
       "pctB":f((c-k(lo,m))/(k(upb,m)-k(lo,m))),"ma50":f(k(m50,m)/1000),"ma200":f(k(m200,m)/1000),"st_ngay":f(k(stl,m)/1000),"st_ngay_len":bool(k(std_,m)==1),
       "st_tuan":f(k(stw,m)/1000),"tren_st_tuan":bool(c>k(stw,m)) if k(stw,m)==k(stw,m) else None,"bat_tu_day60":f((c/k(lo60,m)-1)*100,1),
       "tt_diem":sum(int(t[1]) for t in tt),**({"san":SAN[m]} if m in SAN else {}),**chan(m),**wy(m)}
    for i,(lab,ok,val) in enumerate(tt): r[f"tt{i+1}"]=ok; r[f"tt{i+1}_gt"]=val
    if m in TL2:
        for _k in [k for k in r if k.startswith("tl_")]: del r[_k]
        r.update(TL2[m])
    p_=[]
    for d in C.index[-130:]:
        p_.append({"ma":m,"ngay":str(d.date()),"o":f(O[m][d]/1000),"h":f(H[m][d]/1000),"l":f(L[m][d]/1000),"c":f(C[m][d]/1000),
                   "ma20":f(ma20[m][d]/1000),"bb_duoi":f(lo[m][d]/1000),"bb_tren":f(upb[m][d]/1000),"ma50":f(m50[m][d]/1000),"ma200":f(m200[m][d]/1000),
                   "macd":f(dif[m][d]/1000,3),"macd_tb":f(dea[m][d]/1000,3),"macd_cot":f(hist[m][d]/1000,3),
                   "gt":f(V[m][d],2),"gt20":f(_v20[m][d],2)})
    rows.append(r)
    if m in NHE: rieng[m]=p_
    else: pr.extend(p_)
for m in codes:
    try: _row(m)
    except Exception as _e:
        if m in CHINH: raise
        print("ho_so: bỏ mã",m,str(_e)[:120],file=sys.stderr)
json.dump(rows,open("dash_out/ho_so.json","w"),ensure_ascii=False,allow_nan=False)
json.dump(pr,open("dash_out/gia_ngay.json","w"),ensure_ascii=False,allow_nan=False)
_dg=os.path.join("..","site","data","gia"); os.makedirs(_dg,exist_ok=True)
for _m,_p in rieng.items(): json.dump(_p,open(os.path.join(_dg,_m+".json"),"w"),ensure_ascii=False,allow_nan=False,separators=(",",":"))
print("ho_so: %d mã, nến riêng %d mã"%(len(rows),len(rieng)),file=sys.stderr)
# kiem_dinh.json: tep tinh, khong ghi lai o day

import os; print(len(rows),len(pr),os.path.getsize("dash_out/gia_ngay.json")//1024,"KB"); print(rows[0])
