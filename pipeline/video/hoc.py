"""Mẫu 'Học tài chính': bài học đời thường theo 7 nhóm của lịch TikTok Text. Số do máy tính từ giả định ghi ngay trên hình.
python3 hoc.py <ra.mp4> <mã bài|ds> [--thu]"""
import sys, json, os, datetime as dt
from mo_dau import chon
def s(x,n=0):
    t=f"{abs(x):,.{n}f}".replace(",","_").replace(".",",").replace("_","."); return t[:-2] if n==1 and t.endswith(",0") else t
def e(x,n=0): return f"{abs(x):,.{n}f}".removesuffix(".0")
def tien(tr): return s(tr/1000,1)+" tỷ" if tr>=1000 else s(tr,1 if tr<100 and abs(tr-round(tr))>.05 else 0)+" triệu"
def money(tr): return e(tr/1000,1)+" billion" if tr>=1000 else e(tr,1 if tr<100 and abs(tr-round(tr))>.05 else 0)+" million"
c=lambda vi,en,**k:dict(vi=vi,en=en,**k)
gop=lambda no,lai,nam:no*(lai/12)/(1-(1+lai/12)**(-nam*12))            # tiền trả mỗi tháng khi vay trả góp
dan=lambda th,lai,nam:th*(((1+lai/12)**(nam*12)-1)/(lai/12))             # để dành đều mỗi tháng
def doi(td,phu,a,b,cau,**k): return dict(k="doi",td=td,phu=phu,cot=[a,b],cau=cau,**{"dv":"","le":0,**k})
def cot(td,phu,A,cau,**k): return dict(k="cot",td=td,phu=phu,cot=A,cau=cau,**k)
def bai(td,mo,canh,nho,a,b,hoi,nhom,luu="",phu=""):
    return dict(td=td,canh=[dict(k="cau",tran=1,phu=phu,td=td,cau=[None])]+canh+[dict(k="nho",td="Nhớ 1 điều",chu=nho[0],cau=[c(nho[0],nho[1])]),dict(k="chon",td="A hay B?",a=a,b=b,cau=[])],mo=mo,nhom=nhom,luu=luu)
def thue_mua():
    g=4000; v=g*.7; t=gop(v,.09,20); th=12
    return bai("Thuê hay mua nhà?",[("Trả góp mua nhà, hay thuê cả đời? Tính ra hơi sốc.","Buy with a mortgage or rent forever? The math surprises."),("Mỗi tháng trả {a}, chỉ để gọi là nhà mình. Đáng không?".format(a=tien(round(t))),f"Pay {money(round(t))} a month just to call it yours. Worth it?"),("Người thuê nhà có thật là nghèo mãi không?","Do renters really stay poor forever?")],
     [doi("Cùng một căn nhà <b>4 tỷ</b>","Triệu đồng mỗi tháng. Vay 70%, 20 năm, lãi 9%",["Trả góp",round(t)],["Tiền thuê",th],[c(f"Căn nhà 4 tỷ, vay 70%, mỗi tháng trả {tien(round(t))}.",f"A 4 billion home with a 70% loan costs {money(round(t))} a month."),c(f"Thuê đúng căn đó khoảng {th} triệu.",f"Renting the same place is about {th} million.")]),
      cot("Để dành phần chênh <b>mỗi tháng</b>","Triệu đồng, nếu sinh lãi 7% một năm",[[f"{n} năm",round(dan(t-th,.07,n))] for n in(5,10,20)],[c(f"Nếu để dành được phần chênh, sau 10 năm có {tien(dan(t-th,.07,10))}.",f"Save the difference and you'd have {money(dan(t-th,.07,10))} in 10 years."),c("Vấn đề là mấy ai để dành thật.","The catch: few people actually save it.")])],
     ("Mua nhà ép bạn để dành. Thuê nhà bắt bạn phải tự kỷ luật.","Buying forces you to save. Renting requires discipline."),"Thuê, để dành phần chênh","Mua, trả góp dần",None,1,"Chưa tính giá nhà tăng, tiền thuê tăng và 1,2 tỷ trả trước.")
def the_tin_dung():
    no=20.;th=0;lai=0
    while no>.1 and th<600: l=no*.30/12; lai+=l; no=no+l-max(no*.05,.2); th+=1
    return bai("Nợ thẻ 20 triệu, trả tối thiểu",[("Trả thẻ tín dụng mức tối thiểu, bạn mất bao nhiêu? Xem số cuối.","Paying only the card minimum? Wait for the final number."),("Nợ thẻ 20 triệu, trả tối thiểu. Mấy năm mới hết?","20 million on a card, minimum payments. How many years?"),("Có một khoản nợ, trả càng ít thì ngân hàng càng vui.","One debt makes the bank richer the less you pay.")],
     [doi("Nợ thẻ <b>20 triệu</b>, trả tối thiểu 5%","Triệu đồng. Ví dụ lãi 30% một năm",["Tiền đã tiêu",20],["Tiền lãi phải trả",round(lai)],[c(f"Tiêu 20 triệu, trả tối thiểu, bạn mất thêm {tien(round(lai))} tiền lãi.",f"Spend 20 million, pay the minimum, and interest adds {money(round(lai))}."),c(f"Và phải mất hơn {th//12} năm mới hết nợ.",f"And it takes over {th//12} years to clear.")])],
     ("Thẻ tín dụng chỉ tốt khi bạn trả hết mỗi tháng.","A credit card is only good if you pay it off monthly."),"Trả hết mỗi tháng","Trả tối thiểu cho nhẹ",None,1)
def tha_noi():
    a=gop(2000,.07,20); du=2000*(1+.07/12)**24-a*(((1+.07/12)**24-1)/(.07/12)); b=gop(du,.11,18)   # hết 2 năm ưu đãi, tính trên dư nợ còn lại
    return bai("Hết ưu đãi, trả thêm bao nhiêu?",[("Hai năm đầu lãi 7%. Năm thứ ba bạn trả thêm bao nhiêu?","7% for two years. How much more in year three?"),("Ai vay mua nhà nên xem con số này trước khi ký.","Taking a home loan? See this before signing."),("Khoản vay mua nhà của bạn đang lãi bao nhiêu phần trăm?","What rate is your home loan at?")],
     [doi("Vay <b>2 tỷ</b>, trả 20 năm","Triệu đồng mỗi tháng",["Sau ưu đãi, lãi 11%",round(b,1)],["Đang ưu đãi, lãi 7%",round(a,1)],[c(f"Vay 2 tỷ, lãi ưu đãi 7%, mỗi tháng trả {tien(a)}.",f"Borrow 2 billion at 7% and pay {money(a)} a month."),c(f"Hết ưu đãi lên 11%, thành {tien(b)}. Thêm {tien(b-a)} mỗi tháng.",f"At 11% it becomes {money(b)}: {money(b-a)} more every month.")],le=1)],
     ("Trước khi vay, hãy tính theo lãi sau ưu đãi, đừng tính theo lãi ưu đãi.","Plan with the later rate, not the teaser rate."),"Vẫn vay, lương sẽ tăng","Chờ thêm, vay ít lại",None,1)
def du_phong():
    return bai("Mất việc, sống được mấy tháng?",[("Mai mất việc, bạn sống được mấy tháng? Trả lời thật nhé.","Lose your job tomorrow. How many months could you last?"),("Mở tài khoản ngân hàng ra. Số đó đủ sống mấy tháng?","Open your bank app. How many months would that last?"),("Nhiều người đầu tư trước khi có khoản này. Sai thứ tự rồi.","Many invest before having this. Wrong order.")],
     [cot("Chi <b>12 triệu</b> một tháng","Triệu đồng cần có sẵn",[["1 tháng",12],["3 tháng",36],["6 tháng",72]],[c("Chi 12 triệu một tháng, thì 3 tháng là 36 triệu.","At 12 million a month, 3 months is 36 million."),c("Có con nhỏ hoặc lương bấp bênh thì nên đủ 6 tháng.","With kids or unstable pay, aim for 6 months.")])],
     ("Có quỹ dự phòng rồi mới đầu tư. Không thì gặp chuyện phải bán lỗ.","Build the safety fund first, or you'll sell at a loss in trouble."),"Dưới 3 tháng","Từ 3 tháng trở lên",None,2)
def thuong_tet():
    return bai("Thưởng Tết 20 triệu",[("Thưởng Tết 20 triệu, bạn làm gì đầu tiên?","A 20 million Tet bonus. What do you do first?"),("Thưởng Tết của bạn thường hết trong mấy ngày?","How many days does your Tet bonus last?"),("Đừng vội gửi tiết kiệm tiền thưởng Tết. Xem hai con số này đã.","Don't rush to save your Tet bonus. See these two numbers.")],
     [doi("Cùng 20 triệu, <b>khác nhau 5 lần</b>","Triệu đồng sau 1 năm. Ví dụ nợ thẻ 30%, tiết kiệm 6%",["Trả nợ thẻ, đỡ được",6],["Gửi tiết kiệm, được",1.2],[c("Gửi tiết kiệm lãi 6%, một năm được 1,2 triệu.","Saved at 6%, it earns 1.2 million a year."),c("Đem trả nợ thẻ, bạn đỡ mất 6 triệu tiền lãi.","Paying off card debt saves you 6 million in interest.")],le=1)],
     ("Còn nợ lãi cao thì trả nợ chính là khoản đầu tư tốt nhất.","With high-interest debt, repaying it is your best investment."),"Trả nợ hoặc để dành","Tết mà, tiêu cho đã",None,2)
def mua_xe():
    m=(250+60*5)/60
    return bai("Nuôi một chiếc xe hơi",[("Mua xe 600 triệu, mỗi tháng bạn thật sự mất bao nhiêu?","Buy a 600 million car. What does it really cost monthly?"),("Mua xe hơi rồi, có ai thấy tiếc không?","Bought a car. Any regrets?"),("Tiền mua xe chưa phải là khoản tốn nhất.","The price of the car isn't the whole cost.")],
     [cot("Giữ xe <b>5 năm</b>","Triệu đồng. Ví dụ xe 600, bán lại 350, nuôi 5 mỗi tháng",[["Mất giá",250],["Xăng, gửi, bảo hiểm",300]],[c("Sau 5 năm bán lại, ví dụ mất 250 triệu tiền giá xe.","Sell after 5 years and lose, say, 250 million in value."),c("Xăng, gửi xe, bảo hiểm thêm 300 triệu nữa.","Fuel, parking and insurance add 300 million.")]),
      doi("Tính ra <b>mỗi tháng</b>","Triệu đồng",["Có xe riêng",round(m,1)],["Đi xe công nghệ 20 chuyến",3],[c(f"Tính ra mỗi tháng {tien(round(m,1))}.",f"That's {money(round(m,1))} a month."),c("Đi xe công nghệ 20 chuyến chỉ khoảng 3 triệu.","Twenty ride-hailing trips cost about 3 million.")],le=1)],
     ("Đừng hỏi có mua nổi không. Hãy hỏi có nuôi nổi không.","Don't ask if you can buy it. Ask if you can keep it."),"Mua, vì gia đình cần","Chưa mua, đi xe công nghệ",None,2)
def ca_phe():
    x=1.2
    return bai("Bỏ cà phê để giàu?",[("Bỏ ly cà phê 40 nghìn mỗi ngày, 10 năm sau có bao nhiêu?","Skip a 40,000 dong coffee daily. What do you have in 10 years?"),("Nhịn cà phê có làm bạn giàu không? Tôi tính thử.","Does skipping coffee make you rich? I did the math."),("Người ta khuyên bỏ cà phê để giàu. Tôi thấy hơi sai.","They say skip coffee to get rich. I disagree a bit.")],
     [cot("40 nghìn một ngày, <b>để dành</b>","Triệu đồng, nếu sinh lãi 8% một năm",[[f"{n} năm",round(dan(x,.08,n))] for n in(1,5,10)],[c(f"Để dành 40 nghìn mỗi ngày, sau 10 năm có {tien(round(dan(x,.08,10)))}.",f"Save 40,000 a day and have {money(round(dan(x,.08,10)))} in 10 years.")]),
      doi("Nhưng tăng thu nhập <b>nhanh hơn</b>","Triệu đồng mỗi tháng",["Kiếm thêm việc phụ",3],["Nhịn cà phê",x],[c("Nhịn cà phê được 1,2 triệu một tháng.","Skipping coffee saves 1.2 million a month."),c("Kiếm thêm được 3 triệu thì khỏi phải nhịn.","Earn 3 million more and you needn't skip it.")],le=1)],
     ("Tiết kiệm có giới hạn. Thu nhập thì không.","Saving has a limit. Income doesn't."),"Bớt cà phê để dành","Uống tiếp, kiếm thêm",None,2)
def lai_kep():
    a,b=dan(2,.08,30),dan(2,.08,20)
    return bai("Muộn 10 năm mất bao nhiêu?",[("Bạn bắt đầu để dành tiền năm mấy tuổi?","At what age did you start saving?"),("Cùng để dành 2 triệu một tháng, người này gấp đôi người kia.","Same 2 million a month, yet one has over double the other."),("Chờ có nhiều tiền rồi mới đầu tư? Xem cái giá phải trả.","Waiting until you have more money? See the price.")],
     [doi("Để dành <b>2 triệu</b> một tháng đến 55 tuổi","Triệu đồng, nếu sinh lãi 8% một năm",["Bắt đầu lúc 25 tuổi",round(a)],["Bắt đầu lúc 35 tuổi",round(b)],[c(f"Bắt đầu lúc 25 tuổi, đến 55 tuổi có {tien(a)}.",f"Start at 25 and have {money(a)} at 55."),c(f"Bắt đầu lúc 35 tuổi, chỉ có {tien(b)}.",f"Start at 35 and have only {money(b)}.")])],
     ("Bắt đầu sớm với số tiền nhỏ, hơn bắt đầu trễ với số tiền lớn.","Starting small early beats starting big late."),"Bắt đầu trước 30","Bắt đầu sau 30, hoặc chưa",None,4)
def lam_phat():
    return bai("Tiền cất tủ",[("100 triệu cất trong tủ, 10 năm sau còn mua được bao nhiêu?","100 million in a drawer. What will it buy in 10 years?"),("Có một tên trộm lấy tiền của bạn mỗi ngày mà bạn không biết.","A thief takes your money every day, unseen."),("Tô phở 10 năm trước bao nhiêu tiền, bạn nhớ không?","Remember what a bowl of pho cost 10 years ago?")],
     [cot("100 triệu cất tủ, <b>còn mua được</b>","Triệu đồng, nếu giá tăng 4% một năm",[["Hôm nay",100]]+[[f"{n} năm",round(100/1.04**n)] for n in(5,10,20)],[c(f"Giá tăng 4% một năm, sau 10 năm 100 triệu chỉ mua được như {round(100/1.04**10)} triệu.",f"At 4% inflation, after 10 years 100 million buys what {round(100/1.04**10)} does today."),c("Tiền không mất, nhưng sức mua thì mất.","The money stays. Its buying power doesn't.")])],
     ("Tiền để không cũng là đang lỗ. Ít nhất hãy gửi ngân hàng.","Idle money is losing money. At least put it in the bank."),"Gửi ngân hàng","Mua vàng",None,4)
def vo_chong():
    return bai("Vợ chồng chia tiền sao cho công bằng?",[("Chồng lương 20, vợ lương 10. Chia đôi tiền nhà có công bằng không?","He earns 20, she earns 10. Is splitting bills in half fair?"),("Vợ chồng bạn chia đôi hay góp chung? Coi chừng cãi nhau.","Do you split or pool money as a couple?"),("Chia đôi mọi thứ nghe rất công bằng. Tính ra lại không.","Splitting everything in half sounds fair. It isn't.")],
     [doi("Chi chung <b>15 triệu</b>, chia đôi","Phần trăm lương phải bỏ ra",["Vợ, lương 10 triệu",75],["Chồng, lương 20 triệu",38],[c("Chi chung 15 triệu, chia đôi thì mỗi người góp 7,5 triệu.","Shared costs of 15 million, split in half: 7.5 each."),c("Vợ mất 75% lương, chồng chỉ mất 38%.","She gives up 75% of her pay, he gives 38%.")],dv="%"),
      doi("Góp <b>theo thu nhập</b>","Phần trăm lương phải bỏ ra",["Vợ góp 5 triệu",50],["Chồng góp 10 triệu",50],[c("Góp theo thu nhập, vợ 5 triệu, chồng 10 triệu, ai cũng mất một nửa lương.","Split by income: 5 and 10 million. Each gives half.")],dv="%")],
     ("Công bằng không phải là bằng nhau. Là cùng cố gắng như nhau.","Fair isn't equal amounts. It's equal effort."),"Chia đôi cho rõ ràng","Góp theo thu nhập",None,3)
def lua_dao():
    f=lambda n:100*1.1**(12*n)
    return bai("Hứa lãi 10% một tháng",[("Có ai từng rủ bạn góp vốn lãi 10% một tháng chưa?","Has anyone offered you 10% a month?"),("Lãi 10% một tháng. Tính tới năm thứ năm là biết ngay lừa.","10% a month. By year five the scam is obvious."),("Người ta hứa lãi cao, sao không tự vay ngân hàng mà làm?","If the profit is so high, why not just borrow from a bank?")],
     [cot("100 triệu, <b>lãi 10% mỗi tháng</b>","Tỷ đồng, nếu lời hứa là thật",[["1 năm",round(f(1)/1000,1)],["3 năm",round(f(3)/1000,1)],["5 năm",round(f(5)/1000,1)]],[c(f"100 triệu, lãi 10% một tháng, sau 5 năm thành {tien(round(f(5),-2))}.",f"100 million at 10% a month becomes {money(round(f(5),-2))} in 5 years."),c("Nếu có thật, người ta đã không cần tiền của bạn.","If it were real, they wouldn't need your money.")],le=1)],
     ("Lãi càng cao, càng chắc chắn, càng gấp, thì càng dễ là lừa.","The higher, surer and more urgent, the likelier it's a scam."),"Từng bị rủ rồi","Chưa ai rủ",None,7)
def da_dang():
    return bai("Dồn hết vào một mã",[("Có 100 triệu, bạn mua 1 mã hay 10 mã?","You have 100 million. One stock or ten?"),("Tất tay một mã có thể giàu nhanh. Và nghèo cũng nhanh.","All in on one stock can make you rich fast. Or poor."),("Mã bạn tin nhất rơi một nửa, tài khoản bạn còn bao nhiêu?","Your best stock halves. What's left?")],
     [doi("Một mã <b>rơi một nửa</b>","Tài khoản mất bao nhiêu phần trăm",["Dồn 1 mã",50],["Chia 10 mã",5],[c("Dồn hết vào một mã, nó rơi một nửa là bạn mất 50%.","All in one stock: it halves, you lose 50%."),c("Chia 10 mã, bạn chỉ mất 5%.","Across ten stocks, you lose just 5%.")],dv="%")],
     ("Chia trứng ra nhiều rổ không giúp giàu nhanh. Nó giúp khỏi trắng tay.","Spreading out won't make you rich fast. It keeps you from ruin."),"1 đến 3 mã, dồn sức","Từ 5 mã trở lên",None,5)
def tang_giam():
    return bai("Tăng 50% rồi giảm 50%",[("Tăng 50% rồi giảm 50%, bạn lời hay lỗ? Đoán nhanh đi.","Up 50%, then down 50%. Ahead or behind? Quick guess."),("9 người thì 8 người trả lời sai câu này. Thử xem bạn thế nào.","Most people get this one wrong. Try it.",),("Câu đố nhỏ: 100 đồng tăng 50% rồi giảm 50%, còn mấy đồng?","Quick quiz: 100 up 50%, then down 50%. What's left?")][::2],
     [cot("100 triệu <b>còn bao nhiêu?</b>","Triệu đồng",[["Ban đầu",100],["Tăng 50%",150],["Giảm 50%",75]],[c("100 triệu tăng 50% thành 150 triệu.","100 million up 50% is 150."),c("Giảm 50% thì còn 75 triệu. Bạn lỗ 25%.","Down 50% leaves 75. You've lost 25%.")])],
     ("Lỗ khó gỡ hơn lãi. Giữ tiền quan trọng hơn thắng lớn.","Losses are harder to undo than gains. Protect your money."),"Trả lời đúng ngay","Trả lời sai",None,6)
def phi_quy():
    a,b=1000*1.075**30,1000*1.06**30
    return bai("Phí 2% nghe rất nhỏ",[("Phí 2% một năm, nghe nhỏ xíu. 30 năm sau nó ăn mấy tỷ?","A 2% yearly fee sounds tiny. What does it eat in 30 years?"),("Bạn có biết quỹ bạn mua lấy phí bao nhiêu không?","Do you know what fee your fund charges?")],
     [doi("Đầu tư <b>1 tỷ</b> trong 30 năm","Triệu đồng, nếu trước phí lãi 8% một năm",["Phí 0,5% một năm",round(a)],["Phí 2% một năm",round(b)],[c(f"1 tỷ sau 30 năm, phí 0,5% thì còn {tien(a)}.",f"1 billion over 30 years at a 0.5% fee: {money(a)}."),c(f"Phí 2% thì chỉ còn {tien(b)}.",f"At a 2% fee: only {money(b)}.")])],
     ("Trước khi hỏi lãi bao nhiêu, hãy hỏi phí bao nhiêu.","Before asking the return, ask the fee."),"Có xem phí trước khi mua","Chưa từng để ý",None,5)
def luong_tang():
    return bai("Lương tăng mà vẫn hết tiền",[("Lương gấp đôi 5 năm trước, sao cuối tháng vẫn hết tiền?","Your pay doubled in 5 years. Why are you still broke?"),("Lương 15 triệu hay 30 triệu, cuối tháng vẫn bằng không. Vì sao?","15 or 30 million, still zero at month end. Why?")],
     [doi("Lương tăng <b>10 triệu</b>","Triệu đồng để dành sau 5 năm, chưa tính lãi",["Tiêu thêm 5, để dành 5",300],["Tiêu thêm hết",0],[c("Lương tăng 10 triệu, tiêu thêm hết thì 5 năm sau vẫn không có gì.","A 10 million raise, all spent: nothing after 5 years."),c("Giữ lại một nửa, 5 năm sau có 300 triệu.","Keep half and you have 300 million in 5 years.")])],
     ("Mỗi lần tăng lương, chuyển một nửa phần tăng sang tài khoản khác ngay.","At every raise, move half of it to another account at once."),"Tăng lương là để dành","Tăng lương là tiêu thêm",None,2)
def quy_72():
    return bai("Bao lâu tiền gấp đôi?",[("Gửi tiết kiệm lãi 6%, mấy năm tiền gấp đôi? Tính trong 3 giây.","At 6%, how long until money doubles? Three seconds."),("Một phép chia trường không dạy, mà ai có tiền cũng nên biết.","One division school skips, and every saver should know.")],
     [cot("Lấy <b>72 chia cho lãi suất</b>","Số năm để tiền gấp đôi",[["Lãi 6%",12],["Lãi 8%",9],["Lãi 12%",6]],[c("Lấy 72 chia cho lãi suất. Lãi 6% thì mất 12 năm.","Divide 72 by the rate. At 6%, it takes 12 years."),c("Lãi 12% thì chỉ 6 năm.","At 12%, just 6 years.")]),
      doi("Nợ cũng <b>gấp đôi</b> như vậy","Số năm để nợ gấp đôi",["Vay nhà, lãi 9%",8],["Nợ thẻ, lãi 30%",2.4],[c("Nợ thẻ lãi 30% mà không trả, chưa tới 3 năm là gấp đôi.","Unpaid card debt at 30% doubles in under 3 years.")],le=1)],
     ("72 chia cho lãi suất là ra số năm tiền gấp đôi.","72 divided by the rate gives the years to double."),"Biết từ trước rồi","Giờ mới biết",None,4)
# 5 bài cùng kiểu "2 triệu một tháng" (chủ web thích, 30/12/2026)
def dong_roi_nghi():
    a,b=dan(2,.08,10)*(1+.08/12)**240,dan(2,.08,20)
    return bai("Đóng 10 năm rồi nghỉ",[("Đóng 10 năm rồi nghỉ, có thắng được người đóng 20 năm không?","Save 10 years then stop. Can that beat 20 years?"),("Bỏ ra chỉ bằng một nửa mà lại nhiều tiền hơn. Vì sao?","Put in half as much, end up with more. Why?"),("Cùng 2 triệu một tháng, ai nghỉ sớm lại thắng?","Same 2 million a month, and the one who stops early wins?")],
     [doi("Tiền <b>tự bỏ vào</b>","Triệu đồng. Mỗi người 2 triệu một tháng",["An, 25 đến 35 tuổi",240],["Bình, 35 đến 55 tuổi",480],[c("An để dành 2 triệu một tháng từ 25 đến 35 tuổi, rồi nghỉ.","An saves 2 million a month from 25 to 35, then stops."),c("Bình để dành từ 35 đến 55 tuổi, bỏ ra gấp đôi.","Binh saves from 35 to 55 and puts in twice as much.")]),
      doi("Đến <b>55 tuổi</b>","Triệu đồng, nếu sinh lãi 8% một năm",["An, đóng 10 năm",round(a)],["Bình, đóng 20 năm",round(b)],[c(f"Đến 55 tuổi, An có {tien(round(a))}.",f"At 55, An has {money(round(a))}."),c(f"Bình chỉ có {tien(round(b))}. Vì tiền của An lớn lên lâu hơn.",f"Binh has only {money(round(b))}. An's money had longer to grow.")])],
     ("Thời gian để tiền lớn lên quan trọng hơn số năm bạn đóng.","Time to grow matters more than years of paying in."),"Đóng sớm rồi để yên","Đợi có nhiều tiền mới đóng",None,4)
def nam_muoi():
    a=dan(1.5,.08,30)
    return bai("Mỗi ngày 50 nghìn",[("Mỗi ngày bỏ ra 50 nghìn, 30 năm sau được bao nhiêu? Đoán đi.","50,000 dong a day. What is it in 30 years? Guess."),("50 nghìn một ngày có làm nên chuyện không? Tôi tính thử.","Can 50,000 a day matter? I did the math."),("Một tô phở mỗi ngày, để 30 năm, thành mấy tỷ?","One bowl of pho a day, for 30 years. How many billions?")],
     [doi("<b>50 nghìn</b> một ngày, trong 30 năm","Triệu đồng, góp 1,5 triệu mỗi tháng, nếu sinh lãi 8% một năm",["Tiền bạn bỏ vào",540],["Tổng có được",round(a)],[c("Mỗi ngày 50 nghìn là 1,5 triệu một tháng. 30 năm bạn bỏ vào 540 triệu.","50,000 a day is 1.5 million a month: 540 million in 30 years."),c(f"Nhưng tổng có được là {tien(round(a))}.",f"But you end up with {money(round(a))}.")]),
      cot("Càng lâu, <b>càng nhanh</b>","Triệu đồng, lãi 8% một năm",[[f"{n} năm",round(dan(1.5,.08,n))] for n in(10,20,30)],[c(f"10 năm đầu chỉ được {tien(round(dan(1.5,.08,10)))}. Đến 30 năm là {tien(round(a))}.",f"After 10 years, {money(round(dan(1.5,.08,10)))}. After 30, {money(round(a))}.")])],
     ("Số tiền nhỏ mà đều đặn, thời gian sẽ làm phần còn lại.","Small and steady: time does the rest."),"Để dành được mỗi ngày","Khó, tiêu hết rồi",None,4)
def dong_them():
    d=sum(2*1.05**(i//12)*(1+.08/12)**(359-i) for i in range(360)); g=sum(2*1.05**(i//12) for i in range(360)); f=dan(2,.08,30)
    return bai("Mỗi năm đóng thêm 5%",[("Mỗi năm để dành thêm một chút xíu, cuối cùng hơn bao nhiêu?","Save a little more each year. How much more at the end?"),("Lương tăng mà tiền để dành vẫn y nguyên? Xem con số này.","Pay went up but savings didn't? See this."),("Chỉ tăng 5% mỗi năm, chênh nhau 2 tỷ. Thật không?","Just 5% more a year, 2 billion apart. Really?")],
     [doi("Để dành trong <b>30 năm</b>","Triệu đồng có được, nếu sinh lãi 8% một năm",["Đều 2 triệu một tháng",round(f)],["Mỗi năm tăng 5%",round(d)],[c(f"Góp đều 2 triệu một tháng, 30 năm được {tien(round(f))}.",f"A flat 2 million a month gives {money(round(f))} in 30 years."),c(f"Bắt đầu 2 triệu, mỗi năm tăng 5%, được {tien(round(d))}.",f"Start at 2 million, raise it 5% a year: {money(round(d))}.")]),
      doi("Tất nhiên bạn <b>bỏ vào nhiều hơn</b>","Triệu đồng tự bỏ vào",["Đều 2 triệu",720],["Tăng 5% mỗi năm",round(g)],[c(f"Đổi lại, tiền tự bỏ vào là {tien(round(g))} thay vì 720 triệu.",f"The catch: you put in {money(round(g))} instead of 720 million.")])],
     ("Lương tăng thì tiền để dành cũng nên tăng.","When pay rises, savings should rise too."),"Có tăng theo lương","Vẫn để y như cũ",None,4)
def cho_con():
    a=dan(1,.08,18)
    return bai("Mỗi tháng 1 triệu cho con",[("Con vừa sinh ra, mỗi tháng để riêng 1 triệu. 18 tuổi có bao nhiêu?","Newborn baby, 1 million a month. What's there at 18?"),("Món quà 18 tuổi cho con, bắt đầu từ 1 triệu một tháng.","An 18th birthday gift that starts at 1 million a month."),("Tiền học đại học cho con, bạn chuẩn bị từ lúc nào?","When do you start saving for your child's college?")],
     [doi("<b>1 triệu</b> một tháng, trong 18 năm","Triệu đồng, nếu sinh lãi 8% một năm",["Tiền bạn bỏ vào",216],["Con có lúc 18 tuổi",round(a)],[c("Để riêng 1 triệu một tháng, 18 năm bạn bỏ vào 216 triệu.","1 million a month for 18 years: you put in 216 million."),c(f"Con 18 tuổi có {tien(round(a))}.",f"At 18, your child has {money(round(a))}.")]),
      cot("Bắt đầu <b>lúc con mấy tuổi?</b>","Triệu đồng có lúc con 18 tuổi",[["Mới sinh",round(a)],["6 tuổi",round(dan(1,.08,12))],["12 tuổi",round(dan(1,.08,6))]],[c(f"Đợi con 12 tuổi mới bắt đầu thì chỉ còn {tien(round(dan(1,.08,6)))}.",f"Start when the child is 12 and it's only {money(round(dan(1,.08,6)))}.")])],
     ("Để dành cho con càng sớm, mỗi tháng càng nhẹ.","The earlier you start for your child, the lighter it is."),"Đã để dành cho con","Chưa, tính sau",None,4)
def lai_suat():
    a,b=dan(2,.05,30),dan(2,.08,30)
    return bai("Lãi 5% và 8% khác gì?",[("Lãi hơn nhau 3%, sau 30 năm tiền hơn nhau bao nhiêu?","3% more a year. How much more after 30 years?"),("3% một năm nghe nhỏ. Đoán xem chênh mấy tỷ.","3% a year sounds small. Guess the gap in billions."),("Tiền của bạn đang lãi 5% hay 8% một năm?","Is your money earning 5% or 8% a year?")],
     [doi("<b>2 triệu</b> một tháng, trong 30 năm","Triệu đồng có được, chỉ là ví dụ",["Lãi 5% một năm",round(a)],["Lãi 8% một năm",round(b)],[c(f"Cùng 2 triệu một tháng, lãi 5% thì được {tien(round(a))}.",f"2 million a month at 5% gives {money(round(a))}."),c(f"Lãi 8% thì được {tien(round(b))}. Hơn {tien(round(b-a))}.",f"At 8% it's {money(round(b))}: {money(round(b-a))} more.")])],
     ("Lãi cao hơn thường đi kèm rủi ro cao hơn. Đừng ham mà bỏ qua rủi ro.","Higher returns usually mean higher risk. Don't ignore it."),"Chắc ăn, lãi thấp","Chấp nhận rủi ro, lãi cao hơn",None,4)
DS=dict(thue_mua=thue_mua,vo_chong=vo_chong,du_phong=du_phong,tang_giam=tang_giam,thuong_tet=thuong_tet,the_tin_dung=the_tin_dung,lai_kep=lai_kep,ca_phe=ca_phe,lua_dao=lua_dao,mua_xe=mua_xe,lam_phat=lam_phat,da_dang=da_dang,luong_tang=luong_tang,tha_noi=tha_noi,quy_72=quy_72,phi_quy=phi_quy,dong_roi_nghi=dong_roi_nghi,nam_muoi=nam_muoi,dong_them=dong_them,cho_con=cho_con,lai_suat=lai_suat)
# cảnh cuối: một câu cho mỗi bên, rồi câu hỏi (đọc bằng lời, chữ A/B chỉ hiện trên hình để người xem bình luận)
HAI=dict(
 thue_mua=[("Thuê thì nhẹ tiền, dễ đổi chỗ, khỏi lo nợ.","Renting is lighter, flexible and debt free."),("Mua thì có chỗ ở chắc chắn, và nhà có thể tăng giá.","Buying gives a stable home that may gain value."),("Còn bạn, thuê hay mua? Nói lý do nhé.","You: rent or buy? Tell us why.")],
 vo_chong=[("Chia đôi thì rõ ràng, khỏi so đo.","Half and half is clear and simple."),("Góp theo thu nhập thì người lương thấp dễ thở hơn.","By income, the lower earner can breathe."),("Vợ chồng bạn đang chia tiền thế nào?","How does your home split it?")],
 du_phong=[("Dưới 3 tháng thì khoan đầu tư, để dành trước đã.","Under 3 months? Save before you invest."),("Trên 3 tháng thì bạn đang an toàn hơn nhiều người.","Over 3 months? You're safer than many."),("Còn bạn, sống được mấy tháng?","How many months could you last?")],
 tang_giam=[("Nhiều người đoán là hòa vốn.","Many people guess you break even."),("Muốn gỡ khoản lỗ 25%, bạn phải lãi hơn 33%.","To recover a 25% loss, you need over 33%."),("Lúc đầu bạn đoán đúng hay sai?","Did you guess right?")],
 thuong_tet=[("Còn nợ thì trả nợ trước. Hết nợ thì để dành.","In debt? Pay it first. Debt free? Save."),("Nhưng cả năm vất vả, thưởng cho mình một phần cũng đáng.","But after a hard year, treat yourself a little."),("Thưởng Tết năm nay bạn làm gì?","What will you do with your bonus?")],
 the_tin_dung=[("Trả hết mỗi tháng thì gần như không mất lãi.","Pay in full and you pay almost no interest."),("Trả tối thiểu thì nhẹ tháng này, nặng mấy năm sau.","The minimum feels light now, heavy for years."),("Bạn đang trả kiểu nào?","Which way do you pay?")],
 lai_kep=[("Bắt đầu sớm thì tiền có thời gian tự lớn.","Start early and money has time to grow."),("Bắt đầu trễ thì vẫn hơn là không bao giờ.","Starting late still beats never."),("Bạn bắt đầu để dành năm mấy tuổi?","At what age did you start?")],
 ca_phe=[("Bớt chi thì dễ làm, làm được ngay hôm nay.","Cutting back is easy and starts today."),("Kiếm thêm thì khó hơn, nhưng được nhiều hơn.","Earning more is harder but pays more."),("Bạn chọn nhịn bớt hay kiếm thêm?","Spend less or earn more?")],
 lua_dao=[("Nếu từng bị rủ, hãy kể để người khác tránh.","If you were approached, share it to warn others."),("Nếu chưa, hãy gửi video này cho ba mẹ bạn.","If not, send this to your parents."),("Người ta từng hứa với bạn lãi bao nhiêu?","What return were you promised?")],
 mua_xe=[("Có con nhỏ, đi xa nhiều, thì xe riêng rất đáng.","With kids or long trips, a car is worth it."),("Đi làm gần, thì gọi xe rẻ hơn nhiều.","For a short commute, ride-hailing is far cheaper."),("Bạn thấy có nên mua xe không?","Would you buy a car?")],
 lam_phat=[("Gửi ngân hàng thì chắc, nhưng lãi có hạn.","The bank is steady, but returns are limited."),("Mua vàng thì có năm tăng mạnh, có năm nằm im.","Gold soars some years and sleeps in others."),("Bạn chọn ngân hàng hay chọn vàng?","Bank or gold?")],
 da_dang=[("Ít mã thì dễ theo dõi, đúng thì lãi lớn.","Few stocks are easy to follow and can win big."),("Nhiều mã thì chậm hơn, nhưng ngủ ngon hơn.","More stocks are slower, but you sleep better."),("Bạn đang giữ mấy mã?","How many stocks do you hold?")],
 luong_tang=[("Tiêu thêm một chút cũng không sai, bạn xứng đáng.","Spending a bit more is fine. You earned it."),("Nhưng tiêu hết thì lần tăng lương đó coi như không có.","But spend it all and the raise never happened."),("Lần tăng lương gần nhất, bạn để dành được bao nhiêu?","How much of your last raise did you save?")],
 tha_noi=[("Vay sớm thì có nhà sớm, nhưng phải chịu được lãi cao.","Borrow now and own sooner, if you can bear the rate."),("Chờ thêm thì an toàn, nhưng nhà có thể tăng giá.","Waiting is safer, but prices may rise."),("Bạn sẽ vay ngay hay chờ thêm?","Borrow now or wait?")],
 quy_72=[("Muốn biết nhanh, nhớ đúng một phép chia này.","Just remember this one division."),("Lãi 4% thì mất 18 năm tiền mới gấp đôi.","At 4%, doubling takes 18 years."),("Tiền của bạn đang lãi mấy phần trăm?","What rate is your money earning?")],
 phi_quy=[("Phí cao chưa chắc xấu, nếu quỹ thật sự làm tốt hơn.","A high fee can be fine if the fund truly does better."),("Nhưng phí thì chắc chắn mất, còn lãi thì chưa chắc có.","But the fee is certain. The return is not."),("Bạn có biết mình đang trả phí bao nhiêu không?","Do you know what fee you pay?")],
 dong_roi_nghi=[("Đã đóng sớm thì cố đừng rút ra giữa chừng.","If you start early, try not to withdraw."),("Bắt đầu trễ thì đóng lâu hơn, vẫn hơn không đóng.","Starting late means paying longer. Still beats nothing."),("Bạn đã để dành được mấy năm rồi?","How many years have you been saving?")],
 nam_muoi=[("Không cần số tiền lớn, cần đều đặn.","You don't need a lot. You need to be steady."),("Lãi 8% là giả sử, thực tế có năm lời năm lỗ.","8% is an assumption. Real years go up and down."),("Mỗi ngày bạn để dành được bao nhiêu?","How much can you save a day?")],
 dong_them=[("Tăng ít mỗi năm thì gần như không thấy nặng.","A small yearly raise barely hurts."),("Lương không tăng thì giữ đều cũng đã tốt.","If pay doesn't rise, staying steady is good."),("Tiền để dành của bạn năm nay có tăng không?","Did your savings go up this year?")],
 cho_con=[("Có quỹ sớm thì đến lúc cần đỡ phải vay.","A fund started early means less borrowing later."),("Nhưng nhớ lo quỹ dự phòng của gia đình trước.","But build the family safety fund first."),("Nhà bạn đang chuẩn bị cho con bằng cách nào?","How are you preparing for your child?")],
 lai_suat=[("Gửi ngân hàng thì chắc hơn, lãi thấp hơn.","The bank is steadier and pays less."),("Đầu tư có thể lãi cao hơn, nhưng có năm lỗ.","Investing may pay more, with losing years."),("Bạn chọn chắc ăn hay chấp nhận lên xuống?","Steady, or ride the ups and downs?")])
def lay(k):
    b=DS[k](); b["canh"][-1]["cau"]=[c(*q) for q in HAI[k]]; b["canh"][0]["cau"]=[c(*chon(b["mo"],k))]; return b
if __name__=="__main__":
    if sys.argv[2]=="ds":
        for k in DS:
            b=lay(k); print(k,"·",b["td"],"· nhóm",b["nhom"])
            for m in DS[k]()["mo"]: print("   MỞ:",m[0])
            for a in b["canh"][1:]:
                for q in a["cau"]: print("     ",q["vi"])
            print("      A:",b["canh"][-1]["a"],"| B:",b["canh"][-1]["b"])
        sys.exit()
    if os.environ.get("DAI"):
        from dai import lay_dai
        b=lay_dai(sys.argv[2])
    else: b=lay(sys.argv[2])
    x=b["canh"][-1]
    if os.environ.get("THE"): json.dump(dict(khoa=sys.argv[2],tua=b["canh"][0]["cau"][0]["vi"],hoi=f"A: {x['a']}\nB: {x['b']}\n{x['cau'][-1]['vi']} Bình luận A hoặc B.",the="#taichinhcanhan #hoctaichinh #quanlytien #tietkiem #dautu",nguon="Ví dụ minh họa, số tính theo giả định ghi trong video."),open(os.environ["THE"],"w"),ensure_ascii=False)
    if "--loi" in sys.argv: sys.exit()
    from dung import dung
    dung(dict(ngay="",cuoi=("Ví dụ minh họa. "+b["luu"]).strip(),canh=b["canh"]),sys.argv[1],"--thu" in sys.argv)
