"""Mẫu 'Mổ xẻ 1 doanh nghiệp': tự chọn mã RS cao nhất có đủ số liệu, câu chữ chọn theo luật.  python3 doanh_nghiep.py <data> <state> <ra.mp4> [MÃ] [--thu]"""
import sys, json, gzip, os, statistics as st
import hashlib
from loi_doanh_nghiep import MO,SO_SANH,KET,HOI,TD,TD_KET,RS,QUY,PE,PE_GIUA,NO_XAU,NO_VAY
A=[a for a in sys.argv[1:] if not a.startswith("--")]; DD,ST,RA=A[:3]; MA=A[3] if len(A)>3 else None; j=lambda f:json.load(open(os.path.join(DD,f),encoding="utf-8"))
X=sorted(j("xep_hang.json"),key=lambda x:-(x["rs60"] or 0)); C={c["ma"]:c for c in j("co_ban.json")}; ngay=j("bo_loc_ct.json")["ngay"]
def s(v,n=0):
    a,_,b=f"{abs(v):,.{n}f}".replace(",",".").partition(".") if n==0 else (f"{abs(v):.{n}f}".split(".")[0],"",f"{abs(v):.{n}f}".split(".")[1])
    if n==0: return f"{abs(v):,.0f}".replace(",",".")
    return a+("" if set(b)=={"0"} else ","+b)
e=lambda v,n=0:f"{abs(v):,.{n}f}".removesuffix(".0")
TT=[a for a in sys.argv[1:] if a in("--thu","--loi")]
def lay(x):
    m=x["ma"]; f=f"{ST}/bctc_quy/{m}.json.gz"; c=C.get(m)
    if not c or not os.path.exists(f): return "chưa có lợi nhuận theo quý"
    d=json.load(gzip.open(f)); I=d["is"]; K=sorted(I); cap=d["cap"]; n=len(K)-1
    if n<8 or c["quy"].replace("/","") != "Q"+K[-1][-1]+K[-1][:4]: return "báo cáo quý chưa mới nhất"
    if K[n-3] not in cap or x["p1n"] is None: return "thiếu giá một năm trước"
    if abs(x["p1n"])>150 or x["p1n"]<-60: return "giá đổi quá mạnh trong một năm, cần xem tay trước"
    t=lambda i:sum(I[k]["isa22"] for k in K[i-3:i+1]); a,b=t(n),t(n-4)
    pe=[(K[i],cap[K[i]]/t(i)) for i in range(3,n) if K[i]>="2021Q1" and K[i] in cap and t(i)>0 and cap[K[i]]/t(i)<100]
    q,q4=I[K[n]]["isa22"],I[K[n-4]]["isa22"]
    return dict(x=x,c=c,I=I,K=K,ln=a,ln0=b,g=(a/b-1)*100 if a>0 and b>0 else None,pe=pe if a>0 and b>0 and len(pe)>=8 else None,pe0=cap[K[n-3]]/b if b>0 else None,pe1=x["gia"]*c["cp_trieu"]/a if a>0 else None,q=q,gq=(q/q4-1)*100 if q>0 and q4>0 else None,B=d["bs"][K[n]])
def loai(g1,r):
    g=r["g"]
    if r["ln"]<=0: return "van_lo"
    if r["ln0"]<=0: return "lo_sang_lai"
    if g1>=10: return "tang_du_lai_giam" if g<=-10 else "gia_truoc" if g1>1.5*max(g,1) else "lai_truoc" if g>1.5*g1 else "cung_len"
    if g1<=-10: return "cung_giam" if g<=-10 else "gia_giam_lai_tang" if g>=10 else "gia_giam_lai_dung"
    return "lai_tang_gia_dung" if g>=10 else "lai_giam_gia_dung" if g<=-10 else "dung_yen"
r=None
BO=set(os.environ.get("BO","").split(","))
for x in X:
    if MA and x["ma"]!=MA or not MA and x["ma"] in BO: continue
    r=lay(x)
    if isinstance(r,dict): break
    print("bỏ qua",x["ma"],"RS",x["rs60"],":",r); r=None
if not r: sys.exit("Không có mã đủ số liệu")
x,c=r["x"],r["c"]; m=x["ma"]; g1=x["p1n"]; q=r["K"][-1]; Q=q[-1]; bank=c["loai"]=="Ngân hàng"; L=loai(g1,r); g=r["g"]; dem=[0]
def chon(A):  # mỗi mã, mỗi quý, mỗi vị trí ra một cách nói khác nhau; chạy lại vẫn ra đúng câu đó
    dem[0]+=1; return A[int(hashlib.md5(f"{m}{q}{ngay[:7]}{dem[0]}".encode()).hexdigest(),16)%len(A)]
def huong(v): return ("tăng","rose") if v>=0 else ("giảm","fell")
def muc(v,ngon):  # % quá lớn thì nói "gấp mấy lần"
    if v>=150: return ("gấp %s lần"%s(v/100+1,1)) if ngon=="vi" else "to %s times"%e(v/100+1,1)
    return (huong(v)[0]+" %s%%"%s(v)) if ngon=="vi" else e(v)+"%"
def cau(A,**k):
    vi,en=chon(A); F=dict(ma=m,rs=min(99,round(x["rs60"] or 0)),Q=Q,g1=s(g1),g1e=e(g1),h1=huong(g1)[0],h1e=huong(g1)[1],ln=s(r["ln"]),lne=e(r["ln"]),ln0=s(r["ln0"]),ln0e=e(r["ln0"]),q=s(r["q"]),qe=e(r["q"]))
    if g is not None: F.update(g=s(g),ge=e(g),mg=muc(g,"vi"),h=huong(g)[0],he=huong(g)[1])
    if r["pe1"]: F.update(p1=s(r["pe1"],1),p1e=e(r["pe1"],1))
    if r["pe0"]: F.update(p0=s(r["pe0"],1),p0e=e(r["pe0"],1))
    F.update(k); return dict(vi=vi.format(**F),en=en.format(**F))
ch=[dict(k="so",td=m,phu="giá cổ phiếu sau 1 năm",so=round(g1),cau=[cau(MO[L])]+([cau(RS["manh" if x["rs60"]>=85 else "vua" if x["rs60"]>=50 else "yeu"])] if x["rs60"] is not None else []))]
if g is not None: ch.append(dict(k="doi",td=TD[L],phu="Thay đổi sau 1 năm",cot=[["Giá cổ phiếu",round(g1)],["Lợi nhuận 4 quý",round(g)]],cau=[cau(SO_SANH["so"] if abs(g)>=3 else SO_SANH["ngang"]),cau(SO_SANH[L])]))
else: ch.append(dict(k="cot",td=TD[L],phu="Lợi nhuận 4 quý cộng lại, tỷ đồng",cot=[["Năm trước",r["ln0"]],["Bây giờ",r["ln"]]],cau=[cau(SO_SANH[L])]))
pn=r["gq"]; k4="cung_len" if pn is not None and pn>=5 else "cung_xuong" if pn is not None and pn<=-5 else "ngang" if pn is not None else "lo" if r["q"]<=0 else "het_lo"
ch.append(dict(k="cot",td=f"Quý {Q}: {'lãi' if r['q']>0 else 'lỗ'} <b>{s(r['q'])} tỷ</b>",phu="Lợi nhuận từng quý, tỷ đồng",cot=[[f"Q{k[-1]}/{k[2:4]}",int(s(r["I"][k]["isa22"]).replace(".",""))*(1 if r["I"][k]["isa22"]>=0 else -1)] for k in r["K"][-8:]],cau=[cau(QUY[k4],mq=muc(pn,"vi") if pn is not None else "",pq=e(pn) if pn is not None else "")]))
if r["pe"] and r["pe1"]<=60:
    D=r["pe"]+[("nay",r["pe1"])]; gi=st.median(v for _,v in r["pe"]); P=[a for a,_ in D]; mo=P.index(r["K"][-4]) if r["K"][-4] in P else None
    if mo is not None:
        D[mo]=(P[mo],r["pe0"]); w="cao" if r["pe1"]>r["pe0"]*1.1 else "thap" if r["pe1"]<r["pe0"]*.9 else "bang"; z="cao" if r["pe1"]>gi*1.1 else "thap" if r["pe1"]<gi*.9 else "bang"
        ch.append(dict(k="duong",td={"cao":"Mỗi đồng lãi đang được <b>trả giá cao hơn</b>","thap":"Mỗi đồng lãi đang được trả giá <b>thấp hơn</b>","bang":"Giá trả cho mỗi đồng lãi <b>gần như cũ</b>"}[w],phu="P/E: số đồng phải trả cho 1 đồng lãi mỗi năm",diem=[[f"Q{a[-1]}/{a[2:4]}",round(v+1e-9,1)] for a,v in D],giua=round(gi,1),moc=mo,cau=[cau(PE[w]),cau(PE_GIUA[z],gi=s(gi,1),gie=e(gi,1))]))
if bank and c.get("npl") is not None:
    P=sorted((k["npl"],k["ma"]) for k in C.values() if k["loai"]=="Ngân hàng" and k.get("npl") is not None and k["quy"]==c["quy"]); md=st.median(v for v,_ in P); v=c["npl"]; xau=v>md
    ch.append(dict(k="thang",td=f"Nợ xấu <b>{'cao hơn' if xau else 'thấp hơn'}</b> mức chung",phu=f"Tỷ lệ nợ xấu, {len(P)} ngân hàng, quý {Q}/{q[:4]}",le=1,dv="%",cot=[["Thấp nhất",P[0][0]],["Mức giữa",md],[m,v,1],["Cao nhất",P[-1][0]]],cau=[cau(NO_XAU["so"],v=s(v,1),ve=e(v,1),md=s(md,1),mde=e(md,1),n=len(P)),cau(NO_XAU["cao" if xau else "thap"])])); moc=[not xau,"Nợ xấu "+("cao hơn" if xau else "thấp hơn")+" mức chung"]
elif not bank:
    B=r["B"]; no=B.get("bsa56",0)+B.get("bsa71",0); tien=B.get("bsa2",0); von=B["bsa78"]; ty=no/von; w="nang" if ty>1 else "vua" if ty>.3 else "nhe"; tn=dict(nang="nặng",vua="vừa phải",nhe="thấp")[w]
    ch.append(dict(k="thang",td=f"Nợ vay <b>{tn}</b>",phu=f"Tỷ đồng, cuối quý {Q}/{q[:4]}",le=0,dv="",cot=[["Vốn tự có",von],["Nợ vay",no,1],["Tiền mặt",tien]],cau=[cau(NO_VAY["so"],no=s(no),noe=e(no),pt=s(ty*100),pte=e(ty*100)) if ty<1 else cau(NO_VAY["so_lon"],no=s(no),noe=e(no),pt=s(ty,1),pte=e(ty,1)),cau(NO_VAY[w])])); moc=[w!="nang",f"Nợ vay {tn}"]
else: moc=None
tot=r["ln"]>0 and (g is None or g>=-10)
y=[[tot,"Đang lỗ" if r["ln"]<=0 else "Đã có lãi trở lại" if g is None else "Lợi nhuận đang tăng" if g>=10 else "Lợi nhuận gần như cũ" if g>=-10 else "Lợi nhuận đang giảm"],TD_KET[L]]+([moc] if moc else [])
ch.append(dict(k="ket",td="Tóm lại",y=y,cau=[cau(KET[L]),cau(HOI if r["pe1"] and r["pe1"]<=60 else HOI[:-1])]))
print("Kiểu:",L,"|",m)
for a in ch:
    for b in a["cau"]: print("-",b["vi"],"|",b["en"])
print(end="",flush=True)
if os.environ.get("THE"): json.dump(dict(khoa=m,tua=ch[0]["cau"][0]["vi"],hoi=ch[-1]["cau"][-1]["vi"],the=f"#{m} #chungkhoan #dautu #cophieu #ATLInvestment"),open(os.environ["THE"],"w"),ensure_ascii=False)
if "--loi" not in TT:
    from dung import dung
    dung(dict(ngay=f"{int(ngay[8:])}/{int(ngay[5:7])}/{ngay[:4]}",cuoi="Thông tin tham khảo, không phải khuyến nghị đầu tư.",canh=ch),RA,"--thu" in TT)
