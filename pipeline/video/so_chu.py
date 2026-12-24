"""Đọc số và viết tắt thành chữ tiếng Việt cho giọng máy."""
import re
D="không một hai ba bốn năm sáu bảy tám chín".split()
def ba(n,du):
    t,c,d=n//100,n//10%10,n%10;o=[]
    if t or du:o+=[D[t],"trăm"]
    if c==0:
        if d and o:o+=["lẻ"]
        if d:o+=[D[d]]
    else:
        o+=["mười"] if c==1 else [D[c],"mươi"]
        if d:o+=["mốt" if d==1 and c>1 else "lăm" if d==5 else D[d]]
    return o
def nguyen(n):
    if n==0:return "không"
    o=[];k=[(10**9,"tỷ"),(10**6,"triệu"),(1000,"nghìn"),(1,"")];co=False
    for m,t in k:
        x=n//m;n%=m
        if x:o+=ba(x,co)+([t] if t else []);co=True
    return " ".join(o)
def so(s):
    a,_,b=s.replace(".","").partition(",");b=b.rstrip("0");return nguyen(int(a))+(" phẩy "+(" ".join(D[int(x)] for x in b)) if b else "")
CAI=dict(A="a",B="bê",C="xê",D="đê",E="e",F="ép",G="giê",H="hát",I="i",J="gi",K="ca",L="lờ",M="em",N="en",O="o",P="pê",Q="quy",R="rờ",S="ét",T="tê",U="u",V="vê",W="vê kép",X="ích",Y="y",Z="dét")
def doc_chu(s):
    s=s.replace("VN-Index","vi en in đếch").replace("P/E","pê e").replace("P/B","pê bê")
    s=re.sub(r"\b[A-Z][A-Z0-9]{2}\b",lambda m:" ".join(CAI.get(c) or D[int(c)] for c in m[0]),s)
    s=re.sub(r"\d[\d.]*(?:,\d+)?(?<!\.)",lambda m:so(m[0]),s)
    return s.replace("%"," phần trăm").replace("  "," ")
