"""Mẫu 'Thị trường': 5 đề tài lấy từ số liệu trang. Đề tài nào số liệu không còn khớp câu chuyện thì tự bỏ qua (thoát mã 3).
python3 thi_truong.py <data> <ra.mp4> <vin|cau_truc|re|no_vay|tien_dat> [--thu|--loi]"""
import sys, json, os, bisect, statistics as st, datetime as dt
from collections import defaultdict
DD,RA,DT=sys.argv[1:4]; j=lambda f:json.load(open(os.path.join(DD,f),encoding="utf-8"))
v=lambda x,n=0:(lambda s:s[:-2] if n==1 and s.endswith(",0") else s)(f"{abs(x):,.{n}f}".replace(",","_").replace(".",",").replace("_",".")); e=lambda x,n=0:f"{abs(x):,.{n}f}".removesuffix(".0")
c=lambda vi,en,**k:dict(vi=vi,en=en,**k)
NK=j("nhiet_ke.json"); DG=j("dinh_gia_thi_truong.json"); ngay=NK[-1]["ngay"]; NN=lambda d:f"{int(d[8:10])}/{int(d[5:7])}/{d[:4]}"; TH=lambda d:f"T{int(d[5:7])}/{d[2:4]}"
def bo(ly): print("Bỏ đề tài",DT,":",ly); sys.exit(3)
def moc_thang(D,ks):  # điểm đầu mỗi tháng + điểm cuối, để vẽ đường
    o={}
    for k in ks: o.setdefault(k[:7],k)
    L=[o[k] for k in sorted(o)][-14:]; return L if L[-1]==ks[-1] else L+[ks[-1]]
def vin():
    Z=j("vin_loai_tru.json"); X={d:(x,) for d,x in zip(Z["ngay"],Z["ex"]) if x}; ks=sorted(X); n=ks[-1]; V={x["ngay"]:x["vni"] for x in NK}; a=X[n][0]; b=V.get(n) or bo("thiếu VN-Index cùng ngày"); y=str(int(n[:4])-1)+n[4:]; m=ks[bisect.bisect_left(ks,y)]
    if m not in V or b-a<150 or n[:7]!=ngay[:7]: bo("khoảng cách nhỏ hoặc số cũ")
    r1=(b/V[m]-1)*100; r2=(a/X[m][0]-1)*100; h=lambda x:"tăng" if x>=0 else "giảm"; he=lambda x:"up" if x>=0 else "down"
    return "VN-Index trừ nhóm Vin còn bao nhiêu?",[dict(k="doi",td=f"VN-Index {v(b)}, bỏ nhóm Vin còn <b>{v(a)}</b>",phu="Điểm số, bỏ VIC, VHM, VRE, VPL",cot=[["VN-Index",b],["VN-Index bỏ nhóm Vin",a]],dv="",cau=[c(f"VN-Index {v(b)} điểm. Bỏ 4 cổ phiếu nhóm Vin, chỉ còn {v(a)}.",f"The VN-Index is at {e(b)}. Take out 4 Vin stocks and it's {e(a)}.",doc=f"Chỉ số đang ở {v(b)} điểm. Bỏ 4 cổ phiếu nhóm Vin, chỉ còn {v(a)}.")]),
     dict(k="doi",td="Một năm, <b>hai câu chuyện</b>",phu="Thay đổi sau 1 năm",le=1,cot=[["VN-Index",round(r1,1)],["Phần còn lại",round(r2,1)]],cau=[c(f"Sau một năm, chỉ số {h(r1)} {v(r1,1)}%.",f"Over a year, the index is {he(r1)} {e(r1,1)}%."),c(f"Phần còn lại của thị trường {h(r2)} {v(r2,1)}%.",f"The rest of the market is {he(r2)} {e(r2,1)}%.")]),
     dict(k="ket",td="Vì sao tài khoản khác chỉ số?",y=[[0,f"4 mã kéo cả chỉ số"],[0,"Phần còn lại yếu hơn nhiều" if r2<r1-3 else "Phần còn lại đi gần chỉ số"],[1,"Nhìn mã mình giữ, đừng chỉ nhìn chỉ số"]],cau=[c("Chỉ số tính theo quy mô, nên vài mã lớn kéo được cả thị trường.","The index is weighted by size, so a few giants move it all."),c("Tài khoản của bạn đang giống con số nào hơn?","Which number does your account look like?")])],"Ước tính theo vốn hoá từng quý."
def cau_truc():
    d=j("cau_truc_thi_truong.json"); g=d["giam_deu"]; t=d["tang_deu"]; m2=d["tren_ma200"]
    if g<50 or d["ngay"][:7]!=ngay[:7]: bo("số mã giảm chưa quá nửa hoặc số cũ")
    return f"{v(g)}% cổ phiếu đang trong xu hướng giảm",[dict(k="doi",td=f"<b>{v(g)}% cổ phiếu</b> đang trong xu hướng giảm",phu=f"{d['so_ma']} cổ phiếu thanh khoản tốt",kd=1,cot=[["Xu hướng giảm",g],["Xu hướng tăng",t]],cau=[c(f"Cứ 100 cổ phiếu, {v(g)} mã đang trong xu hướng giảm.",f"Of every 100 stocks, {e(g)} are in a downtrend."),c(f"Chỉ {v(t)} mã còn đi lên.",f"Only {e(t)} are still rising.")]),
     dict(k="thang",td="Ít mã còn <b>cao hơn giá trung bình</b>",phu="Tỷ lệ cổ phiếu, %",le=0,dv="%",cot=[["1 tháng",d["tren_ma20"]],["2,5 tháng",d["tren_ma50"]],["10 tháng",m2,1]],cau=[c(f"Nhìn xa 10 tháng, chỉ {v(m2)}% số mã cao hơn giá trung bình của chính nó.",f"Over 10 months, just {e(m2)}% trade above their own average price.")]),
     dict(k="ket",td="Vậy nên nhìn gì?",y=[[0,"Phần lớn cổ phiếu còn yếu"],[1,f"Vẫn có {v(t)}% đi ngược dòng"],[1,"Chờ số mã tăng nhiều lên"]],cau=[c("Khi đa số còn giảm, mua đúng mã khó hơn bình thường nhiều.","When most stocks are falling, picking a winner gets much harder."),c("Danh mục của bạn có mấy mã đang tăng?","How many of your stocks are rising?")])],"Xu hướng tính theo giá trung bình 20, 50 và 200 phiên."
def re_():
    p=DG["pe"]; h=round(100-p["pct_thap_hon"]); x=p["hien_tai"]; g=p["trung_vi"]; q=j("ep_thi_truong.json"); ep=100/x; y=q["chenh_tpcp"]["y10"]
    if h<80: bo("định giá không còn rẻ rõ rệt")
    L=moc_thang(None,[a for a,_ in p["chuoi"]]); M=dict(p["chuoi"])
    return f"Cổ phiếu rẻ hơn {h}% thời gian từ 2021. Sao ít người mua?",[dict(k="so",td="Cổ phiếu Việt Nam đang rẻ",phu="số phiên từ 2021 đắt hơn hôm nay",so=h,kd=1,cau=[c(f"Từ năm 2021 đến nay, {h}% số phiên có giá đắt hơn hôm nay.",f"Since 2021, stocks were pricier than today on {h}% of days.")]),
     dict(k="duong",td=f"Mỗi đồng lãi giờ chỉ có giá <b>{v(x,1)} đồng</b>",phu="P/E toàn thị trường",diem=[[TH(a),round(M[a],1)] for a in L],giua=round(g,1),moc=len(L)//2,cau=[c(f"Người mua trả {v(x,1)} đồng cho mỗi đồng lãi. Bình thường là {v(g,1)}.",f"Buyers pay {e(x,1)} dong per dong of profit. Normally it's {e(g,1)}.")]),
     dict(k="doi",td="Cổ phiếu sinh lãi <b>cao hơn trái phiếu</b>",phu="Lãi mỗi năm trên 100 đồng bỏ ra",le=1,kd=1,cot=[["Lợi nhuận doanh nghiệp",round(ep,1)],["Trái phiếu chính phủ 10 năm",round(y,1)]],cau=[c(f"Bỏ 100 đồng, doanh nghiệp làm ra {v(ep,1)} đồng lãi mỗi năm. Trái phiếu là {v(y,1)}.",f"Per 100 dong, companies earn {e(ep,1)} a year. Government bonds pay {e(y,1)}.")]),
     dict(k="ket",td="Rẻ chưa phải là đáy",y=[[1,"Giá rẻ so với chính nó"],[1,"Sinh lãi hơn trái phiếu"],[0,"Người mua vẫn ít"]],cau=[c("Rẻ là điều kiện cần. Có người mua lại mới là điều kiện đủ.","Cheap is necessary. Buyers coming back is what completes it."),c("Bạn đang mua thêm, hay đang chờ?","Are you buying more, or waiting?")])],"P/E toàn thị trường từ 2021."
def no_vay():
    p=DG["cho_vay"]["phien"]; Q=DG["cho_vay"]["quy"]; s=round(p.get("so_phien_tt") or 0); q0=next((x for x in Q if x["quy"]=="%dQ%s"%(int(p["quy"][:4])-1,p["quy"][-1])),None)
    if s<35 or not q0 or p["so_phien"]/q0["so_phien"]<1.5: bo("nợ vay so với thanh khoản không còn cao")
    k=p["so_phien"]/q0["so_phien"]; T=defaultdict(list)
    for x in NK:
        if x.get("gtgd"): T[x["ngay"][:7]].append(x["gtgd"])
    K=sorted(T); z=K[-1]; mm=lambda a:int(a[:4])*12+int(a[5:]); K=[a for a in K if mm(z)-mm(a) in(0,3,6,9,12,15)]; A=[[f"T{int(a[5:])}/{a[2:4]}",round(sum(T[a])/len(T[a]))] for a in K]
    lui=A[-1][1]<A[0][1]*.7
    return f"Muốn trả hết nợ vay mua cổ phiếu, cả sàn phải giao dịch {s} phiên",[dict(k="so",td="Trả hết nợ vay mua cổ phiếu mất bao lâu?",phu="phiên giao dịch của cả sàn HOSE",so=s,tr="",kd=1,cau=[c(f"Muốn trả hết nợ vay mua cổ phiếu, cả sàn phải giao dịch {s} phiên liền.",f"Paying off all margin debt would take {s} full trading days."),c(f"Một năm trước, con số này thấp hơn khoảng {v(k,1)} lần.",f"A year ago it was about {e(k,1)} times lower.")]),
     dict(k="doi",td=f"Nợ vay <b>{v(p['tt_ty'])} tỷ</b>",phu="Tỷ đồng",dv="",cot=[["Tổng nợ vay",p["tt_ty"]],["Giao dịch một phiên",round(p["tb20_ty"])]],cau=[c(f"Tổng nợ vay là {v(p['tt_ty'])} tỷ đồng.",f"Margin debt totals {e(p['tt_ty'])} billion dong."),c(f"Mỗi phiên cả sàn chỉ khớp khoảng {v(round(p['tb20_ty'],-2))} tỷ.",f"The exchange trades only about {e(round(p['tb20_ty'],-2))} billion a day.")])]+([dict(k="cot",td="Trong khi đó, <b>người mua vắng dần</b>",phu="Tỷ đồng khớp lệnh mỗi phiên, bình quân tháng",cot=A,cau=[c("Khi giá giảm sâu, cổ phiếu mua bằng nợ buộc phải bán.","When prices drop hard, stocks bought with debt must be sold."),c("Người bán nhiều mà người mua ít thì giá rơi nhanh.","Many sellers and few buyers make prices fall fast.")])] if lui else [])+[
     dict(k="ket",td="Điều cần nhớ",y=[[0,"Nợ vay đang cao"],[0,"Người mua đang ít"] if lui else [1,"Người mua vẫn còn"],[1,"Không vay thì không ai ép bán"]],cau=[c("Không vay thì giá giảm chỉ khó chịu. Có vay thì bị ép bán.","Without debt, a drop is unpleasant. With debt, you're forced out."),c("Bạn có đang vay để mua cổ phiếu không?","Are you borrowing to buy stocks?")])],f"Nợ vay cuối quý {p['tt_quy'][-1]}/{p['tt_quy'][:4]}."
def tien_dat():
    W=[(x["d"],x["m3"]) for x in j("lai_suat.json")["tuan"] if x.get("m3")][-27:]; a,b=W[0][1],W[-1][1]
    if b<6 or b-a<.3 and b-W[-14][1]<.5: bo("lãi suất không còn cao và tăng")
    w0=W[0] if b-a>=.3 else W[-14]; W=W if b-a>=.3 else W[-14:]; tc=j("tien_cho.json") if os.path.exists(DD+"/tien_cho.json") else None; T=[[f"Q{q[-1]}/{q[2:4]}",x] for q,x in zip(tc["quy"],tc["tien"]) if x][-5:] if tc else None; gi=T and T[-1][1]<T[0][1]*.8; ct=[]
    if gi: ct=[dict(k="cot",td="Tiền chờ mua <b>vơi dần</b>",phu="Tỷ đồng, 32 công ty chứng khoán",cot=T,cau=[c(f"Tiền chờ mua cổ phiếu còn {v(T[-1][1])} tỷ đồng.",f"Cash waiting to buy stocks is down to {e(T[-1][1])} billion dong."),c(f"Một năm trước là {v(T[0][1])} tỷ.",f"A year earlier it was {e(T[0][1])} billion.")])]
    s=max(1,len(W)//13); D=W[::-1][::s][::-1]
    return "Vì sao gửi tiết kiệm đang hút tiền khỏi chứng khoán?",[dict(k="duong",td=f"Ngân hàng vay nhau <b>{v(b,1)}% một năm</b>",phu="Lãi suất ngân hàng vay nhau, 3 tháng, %",diem=[[f"{int(x[8:])}/{int(x[5:7])}",round(y,1)] for x,y in D],giua=round(st.median(y for _,y in D),1),moc=0,cau=[c(f"Ngân hàng đang vay nhau với lãi {v(b,1)}% một năm.",f"Banks are lending to each other at {e(b,1)}% a year."),c(f"{'Nửa năm' if len(W)>20 else 'Ba tháng'} trước chỉ {v(w0[1],1)}%.",f"{'Half a year' if len(W)>20 else 'Three months'} ago it was {e(w0[1],1)}%.")])]+ct+[
     dict(k="ket",td="Tiền đắt thì cổ phiếu khó tăng",y=[[0,"Lãi suất đang lên"],[0,"Tiền chờ mua vơi dần"] if gi else [1,"Tiền chờ mua vẫn còn"],[1,"Lãi suất hạ sẽ là tín hiệu tốt"]],cau=[c("Khi gửi tiết kiệm đã lãi cao, ít người chịu rủi ro với cổ phiếu.","When savings pay well, fewer people take risks on stocks."),c("Tiền của bạn đang gửi ngân hàng hay nằm trong chứng khoán?","Is your money in the bank or in stocks?")])],"Lãi suất bình quân tuần."
B=dict(vin=vin,cau_truc=cau_truc,re=re_,no_vay=no_vay,tien_dat=tien_dat)
if __name__=="__main__":
    tua,ch,ng=B[DT](); import mo_dau; f={}
    if DT=="vin": a,b=(z[1] for z in ch[0]["cot"]); f=dict(mat=v(round(a)-round(b)),mate=e(round(a)-round(b)))
    m=mo_dau.tt(DT,**f); tua=m["vi"]; ch[0]["cau"].insert(0,m)
    for a in ch:
        for b in a["cau"]: print("-",b["vi"],"|",b["en"])
    if os.environ.get("THE"): json.dump(dict(khoa=DT,tua=tua,hoi=ch[-1]["cau"][-1]["vi"],the="#chungkhoan #vnindex #dautu #taichinh #ATLInvestment"),open(os.environ["THE"],"w"),ensure_ascii=False)
    sys.stdout.flush()
    if "--loi" not in sys.argv:
        from dung import dung
        dung(dict(ngay=NN(ngay),cuoi=ng+" Thông tin tham khảo.",canh=ch),RA,"--thu" in sys.argv)
