"""Mẫu 'Kiểm chứng câu nói quen': số lấy từ kq.json (tinh.py tính lại từ giá), lời viết sẵn, kết luận tự đổi theo số.
python3 kiem_chung.py <kq.json> <ra.mp4> <mã câu | ds> [--thu]"""
import sys, json
K=json.load(open(sys.argv[1])); v=lambda x,n=0:f"{abs(x):,.{n}f}".replace(",","_").replace(".",",").replace("_","."); e=lambda x,n=0:f"{abs(x):,.{n}f}"
c=lambda vi,en,doc=None:dict(vi=vi,en=en,**({"doc":doc} if doc else {}))
def bai(cau,mo,canh,kl,mau,ket,hoi,nguon):
    return [dict(k="cau",phu="Nhiều người nói",td=cau,cau=mo)]+canh+[dict(k="phan",phu="Kết quả kiểm chứng",td=kl,mau=mau,cau=[ket,hoi])],nguon
def doi(td,phu,a,b,cau,**k): return dict(k="doi",td=td,phu=phu,cot=[a,b],cau=cau,**k)
def cot(td,phu,A,cau,**k): return dict(k="cot",td=td,phu=phu,cot=A,cau=cau,**k)
def ve_bo():
    q=K["ve_dinh_2n_moi_ma_1_lan"]; p=round(q["pct"])
    return bai("Gồng lỗ rồi cũng về bờ",[c("Gồng lỗ rồi cũng về bờ. Câu này đúng không?","Hold a losing stock and it always comes back. True?"),c(f"Tôi thử với {q['n']} cổ phiếu từng rơi một nửa từ đỉnh.",f"We tested {q['n']} stocks that had fallen by half from their peak.")],
     [doi("Trong 2 năm, <b>mấy mã về bờ?</b>",f"{q['n']} cổ phiếu sàn HOSE, từ 2020",["Không về",100-p],["Về lại đỉnh cũ",p],[c(f"Trong 2 năm sau đó, chỉ {p}% về lại đỉnh cũ.",f"Within two years, only {p}% got back to their old peak."),c("Cứ 10 mã thì gần 9 mã không về kịp.","Nearly 9 out of 10 did not make it.")],kd=1),
      cot("Càng lỗ sâu, <b>càng khó gỡ</b>","Phải tăng bao nhiêu % mới hoà vốn",[["Lỗ 10%",11],["Lỗ 20%",25],["Lỗ 30%",43],["Lỗ 50%",100],["Lỗ 70%",233]],[c("Lỗ 10%, chỉ cần tăng 11% là hoà.","Down 10%, you need an 11% gain to break even."),c("Lỗ 50%, phải tăng gấp đôi.","Down 50%, the price must double.")])],
     "SAI",0,c("Thời gian không tự cứu cổ phiếu. Lợi nhuận của công ty mới cứu được.","Time doesn't rescue a stock. The company's profit does."),c("Bạn đang gồng mã nào lâu nhất?","Which stock have you held at a loss the longest?"),"Chỉ tính mã còn niêm yết, nên thực tế còn khó hơn.")
def cat_lo():
    a,b,d=K["stop0"],K["stop7"],K["stop10"]
    return bai("Lỗ 7% là phải cắt",[c("Lỗ 7% là phải cắt. Có đúng không?","Always cut at a 7% loss. Is that right?"),c("Tôi thử gần 40.000 lần mua trong 7 năm.","We tested nearly 40,000 trades over 7 years.")],
     [doi("Cắt lỗ <b>không làm lãi nhiều hơn</b>","Lãi trung bình mỗi lần mua, giữ 60 phiên",["Không cắt lỗ",a["tb"]],["Cắt ở 7%",b["tb"]],[c(f"Không cắt, lãi trung bình {v(a['tb'],1)}%. Có cắt, chỉ {v(b['tb'],1)}%.",f"Without a stop, the average gain was {e(a['tb'],1)}%. With one, {e(b['tb'],1)}%.")],le=1),
      doi("Nhưng tránh được <b>cú lỗ nặng</b>","Tỷ lệ lần mua lỗ trên 20%",["Không cắt lỗ",a["lo20"]],["Cắt ở 7%",b["lo20"]],[c(f"Không cắt, {v(a['lo20'])}% số lần lỗ hơn 20%.",f"Without a stop, {e(a['lo20'])}% of trades lost more than 20%."),c("Có cắt lỗ, gần như không còn lần nào.","With a stop, almost none did.")],le=1,kd=1)],
     "ĐÚNG MỘT NỬA",1,c("Cắt lỗ không giúp bạn giàu nhanh hơn. Nó giúp bạn còn tiền để chơi tiếp.","A stop-loss won't make you rich faster. It keeps you in the game."),c("Bạn cắt lỗ ở mức mấy phần trăm?","At what loss do you cut?"),"404 mã HOSE, 2020 đến 10/2026, đã trừ phí 0,3%.")
def rsi():
    a,b=K["rsi30"],K["nen20"]
    return bai("RSI dưới 30 là mua",[c("RSI dưới 30 là mua. Nghe quen không?","Buy when RSI drops below 30. Sound familiar?",doc="Chỉ báo sức mạnh giá dưới 30 là mua. Nghe quen không?"),c(f"Tôi thử {v(a['n'])} lần như vậy trên sàn HOSE.",f"We tested {e(a['n'])} such signals on HOSE.",doc=f"Tôi thử {v(a['n'])} lần như vậy.")],
     [doi("Lãi <b>ngang mua bừa</b>","Lãi trung bình sau 20 phiên",["Mua khi RSI dưới 30",a["tb"]],["Mua bất kỳ lúc nào",b["tb"]],[c(f"Sau 20 phiên, lãi trung bình {v(a['tb'],1)}%.",f"After 20 sessions, the average gain was {e(a['tb'],1)}%."),c(f"Mua bất kỳ lúc nào cũng lãi {v(b['tb'],1)}%.",f"Buying at any random time also made {e(b['tb'],1)}%.")],le=1)],
     "SAI",0,c("Giá rơi nhiều chưa chắc đã rẻ. Có khi nó còn rơi tiếp.","A big drop doesn't mean cheap. It may keep falling."),c("Bạn từng bắt đáy hụt mã nào?","Which bottom did you catch too early?"),"404 mã HOSE, 2020 đến 10/2026, chưa trừ phí.")
def co_hon():
    A=K["co_hon"]; n=len(A); t=sum(x>=.05 for x in A.values()); tb=sum(A.values())/n
    return bai("Tháng cô hồn, đừng mua cổ phiếu",[c("Tháng cô hồn thì đừng mua cổ phiếu. Có thật không?","Don't buy stocks in the ghost month. Really?"),c(f"Tôi xem lại {n} tháng 7 âm lịch gần nhất.",f"We checked the last {n} seventh lunar months.")],
     [cot(f"<b>{t} trên {n} năm</b> chỉ số tăng","VN-Index trong tháng 7 âm lịch, %",[["'"+k[2:],x] for k,x in A.items()],[c(f"{t} trên {n} năm, chỉ số tăng trong tháng này.",f"In {t} of {n} years, the index rose that month."),c(f"Bình quân tăng {v(tb,1)}%.",f"The average gain was {e(tb,1)}%.")],le=1,dau=1)],
     "SAI",0,c("Kiêng cữ là chuyện văn hoá. Thị trường không xem lịch âm.","Taboos are cultural. The market doesn't read the lunar calendar."),c("Bạn có kiêng mua tháng cô hồn không?","Do you avoid buying that month?"),"VN-Index 2017 đến 2026.")
def thang_gieng():
    A=K["thang_gieng"]; n=len(A); t=sum(x>0 for x in A.values()); tb=sum(A.values())/n
    return bai("Tháng 1 chứng khoán hay tăng",[c("Tháng 1 chứng khoán hay tăng. Đúng không?","Stocks usually rise in January. True?"),c(f"Tôi xem lại {n} năm gần nhất.",f"We checked the last {n} years.")],
     [cot(f"<b>{t} trên {n} năm</b> tăng","VN-Index trong tháng 1, %",[["'"+k[2:],x] for k,x in A.items()],[c(f"{t} trên {n} năm, tháng 1 tăng điểm.",f"January was up in {t} of {n} years."),c(f"Bình quân tăng {v(tb,1)}%, nhưng phần lớn nhờ 2 năm tăng mạnh.",f"The average was {e(tb,1)}%, mostly thanks to two strong years.")],le=1,dau=1)],
     "ĐÚNG MỘT NỬA",1,c("Có nghiêng về phía tăng, nhưng chỉ hơn tung đồng xu một chút.","It leans up, but only slightly better than a coin toss."),c("Theo bạn, tháng 1 này tăng hay giảm?","Will this January be up or down?"),"VN-Index 2017 đến 2026.")
def thang5():
    A=K["ban_thang5"]; n=len(A); h=[x[0] for x in A.values()]; d=[x[1] for x in A.values()]; t=sum(x>0 for x in h)
    return bai("Tháng 5 bán rồi đi chơi",[c("Tháng 5 bán hết rồi đi chơi. Có nên không?","Sell in May and go away. Should you?"),c(f"Tôi so hai nửa năm, trong {n} năm.",f"We compared the two halves of the year over {n} years.")],
     [doi("Mùa hè <b>tăng ít hơn</b>, không phải giảm",f"VN-Index, bình quân {n} năm",["Từ tháng 11 đến tháng 4",sum(d)/n],["Từ tháng 5 đến tháng 10",sum(h)/n],[c(f"Từ tháng 5 đến tháng 10, bình quân vẫn tăng {v(sum(h)/n,1)}%.",f"From May to October, the average was still up {e(sum(h)/n,1)}%."),c(f"Nửa năm còn lại tăng {v(sum(d)/n,1)}%.",f"The other half gained {e(sum(d)/n,1)}%.")],le=1),
      cot(f"<b>{t} trên {n} năm</b>, bán là lỡ sóng","VN-Index từ tháng 5 đến tháng 10, %",[["'"+k[2:],x[0]] for k,x in A.items()],[c(f"{t} trên {n} năm, bán tháng 5 là bỏ lỡ lãi.",f"In {t} of {n} years, selling in May meant missing gains.")],dau=1)],
     "ĐÚNG MỘT NỬA",0,c("Mùa hè yếu hơn thật, nhưng bán sạch thì thường lỡ sóng.","Summer is weaker, but selling everything often misses a rally."),c("Bạn có nghỉ chơi mùa hè không?","Do you take the summer off?"),"VN-Index 2017 đến 2026.")
def lo_song():
    b=K["bo_lo"]
    return bai("Chờ đáy rồi hãy mua",[c("Đợi đáy rồi hãy mua. Chờ có mất gì không?","Wait for the bottom to buy. What does waiting cost?"),c("Tôi thử bỏ đi những ngày tăng mạnh nhất trong 10 năm.","We removed the best days from the last 10 years.")],
     [cot("Lỡ vài ngày, <b>mất gần hết lãi</b>","Lãi VN-Index từ 2017 đến nay, %",[["Đủ ngày",b["0"]],["Lỡ 5 ngày",b["5"]],["Lỡ 10 ngày",b["10"]],["Lỡ 20 ngày",b["20"]]],[c(f"Giữ đủ mọi ngày, lãi {v(b['0'])}%.",f"Staying in every day returned {e(b['0'])}%."),c(f"Lỡ đúng 10 ngày tốt nhất, còn {v(b['10'])}%. Lỡ 20 ngày, còn {v(b['20'])}%.",f"Miss the 10 best days and it's {e(b['10'])}%. Miss 20, just {e(b['20'])}%.")],dau=1),
      doi("Ngày tốt nằm <b>sát ngày xấu</b>","10 ngày tăng mạnh nhất",["Gần một ngày rơi mạnh",K["ngay_tot_gan_ngay_xau"]*10],["Nằm riêng",100-K["ngay_tot_gan_ngay_xau"]*10],[c(f"{K['ngay_tot_gan_ngay_xau']} trên 10 ngày tốt nhất cách một ngày rơi mạnh không quá 2 tuần.",f"{K['ngay_tot_gan_ngay_xau']} of the 10 best days came within two weeks of a crash day.")],kd=1)],
     "KHÔNG ĐÁNG CHỜ",0,c("Không ai biết trước đáy. Chia tiền ra mua dần thì đỡ phải đoán.","Nobody knows the bottom. Buying in parts removes the guessing."),c("Bạn đang chờ mức nào mới mua?","What level are you waiting for?"),"VN-Index 2017 đến 12/2026, chưa tính cổ tức.")
def dca():
    d=K["dca3n"]
    return bai("Mua đều mỗi tháng lãi hơn",[c("Mua đều mỗi tháng lãi hơn mua một lần. Đúng không?","Monthly buying beats a lump sum. True?"),c(f"Tôi thử {d['n']} lần bắt đầu khác nhau, mỗi lần giữ 3 năm.",f"We tested {d['n']} starting points, each held 3 years.")],
     [doi("Mua một lần <b>lãi hơn</b>","Lãi trung bình sau 3 năm, theo VN-Index",["Mua một lần",d["motlan_tb"]],["Mua đều mỗi tháng",d["dca_tb"]],[c(f"Mua một lần lãi trung bình {v(d['motlan_tb'])}%, mua đều chỉ {v(d['dca_tb'])}%.",f"A lump sum averaged {e(d['motlan_tb'])}%, monthly buying {e(d['dca_tb'])}%."),c("Lý do là tiền vào sớm thì có nhiều thời gian sinh lời hơn.","Money invested earlier simply has more time to grow.")])],
     "SAI",0,c("Nhưng mấy ai có sẵn một cục tiền. Mua đều là cách để bắt đầu.","But few people have a lump sum. Monthly buying is how you start."),c("Mỗi tháng bạn để dành được bao nhiêu phần trăm lương?","What share of your salary do you save each month?"),"VN-Index 2016 đến 2026, chưa tính cổ tức.")
def thu_hai():
    A=K["thu"]; T=["Thứ 2","Thứ 3","Thứ 4","Thứ 5","Thứ 6"]
    return bai("Thứ hai đen tối",[c("Thứ hai thường là ngày đen tối. Thật không?","Mondays are usually bad for stocks. Really?"),c(f"Tôi cộng lại gần 500 ngày thứ hai trong 10 năm.","We added up nearly 500 Mondays over 10 years.")],
     [cot("Thứ hai <b>yếu nhất tuần</b>","VN-Index bình quân theo ngày, %",[[T[int(k)],x[1]] for k,x in A.items()],[c("Tính bình quân, thứ hai đúng là ngày yếu nhất.","On average, Monday is indeed the weakest day."),c("Thứ tư lại là ngày mạnh nhất.","Wednesday is the strongest.")],le=2,dau=1),
      doi("Nhưng <b>vẫn tăng nhiều hơn giảm</b>","Tỷ lệ ngày thứ hai",["Tăng",A["0"][2]],["Giảm",100-A["0"][2]],[c(f"Dù vậy, {v(A['0'][2])}% số ngày thứ hai vẫn tăng.",f"Still, {e(A['0'][2])}% of Mondays closed higher.")],kd=1)],
     "ĐÚNG MỘT NỬA",1,c("Vài cú rơi mạnh kéo cả nhóm xuống. Phần chênh quá nhỏ để kiếm lời.","A few big drops pull the average down. The gap is too small to trade."),c("Bạn hay mua vào thứ mấy?","Which day do you usually buy?"),"VN-Index 2017 đến 12/2026.")
def tet():
    A=K["tet"]; n=len(A); t=sum(x[1]>0 for x in A.values()); tb=sum(x[1] for x in A.values())/n
    return bai("Ra Tết chứng khoán sẽ tăng",[c("Ra Tết chứng khoán sẽ tăng. Có đúng không?","Stocks rise after Tet. True?"),c(f"Tôi xem 10 phiên đầu sau Tết của {n} năm.",f"We checked the first 10 sessions after Tet for {n} years.")],
     [cot(f"<b>{t} trên {n} năm</b> tăng","VN-Index 10 phiên đầu sau Tết, %",[["'"+k[2:],x[1]] for k,x in A.items()],[c(f"{t} trên {n} năm, chỉ số tăng.",f"The index rose in {t} of {n} years."),c(f"Bình quân tăng {v(tb,1)}%.",f"The average gain was {e(tb,1)}%.")],le=1,dau=1)],
     "ĐÚNG NHIỀU HƠN SAI",1,c("Phần lớn là tăng, nhưng những năm giảm thì giảm khá đau.","Mostly up, but the down years hurt."),c("Tết này bạn giữ cổ phiếu hay giữ tiền mặt?","Stocks or cash over Tet?"),"VN-Index 2017 đến 2026.")
DS=dict(ve_bo=ve_bo,cat_lo=cat_lo,rsi=rsi,co_hon=co_hon,thang_gieng=thang_gieng,thang5=thang5,lo_song=lo_song,dca=dca,thu_hai=thu_hai,tet=tet)
if sys.argv[3]=="ds":
    for k,f in DS.items():
        ch,_=f(); print(k,"·",ch[0]["td"],"→",ch[-1]["td"])
        for a in ch:
            for b in a["cau"]: print("   ",b["vi"])
else:
    from dung import dung
    ch,ng=DS[sys.argv[3]](); import mo_dau; ch[0]["cau"][0],ch[-1]["cau"][-1]=mo_dau.kc(sys.argv[3],n=v(K["rsi30"]["n"]),ne=e(K["rsi30"]["n"])); import datetime as dt, os; n=dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=7); d=f"{n.day}/{n.month}/{n.year}"
    if os.environ.get("THE"): json.dump(dict(khoa=sys.argv[3],tua=ch[0]["cau"][0]["vi"],hoi=ch[-1]["cau"][-1]["vi"],the="#chungkhoan #dautu #kiemchung #taichinhcanhan #ATLInvestment"),open(os.environ["THE"],"w"),ensure_ascii=False)
    dung(dict(ngay=d,cuoi=ng+" Thông tin tham khảo.",canh=ch),sys.argv[2],"--thu" in sys.argv)
