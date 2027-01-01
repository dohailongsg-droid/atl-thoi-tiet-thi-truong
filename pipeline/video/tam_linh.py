"""Loạt 'Năm ngoái tôi hỏi 3 thầy về chứng khoán' (chủ kênh giao 1/1/2027): cuối năm chấm điểm bằng số thật.
Số đã tính từ giá đến 31/12/2026, cách tính ghi trong tài liệu dự án ghi-chu-bat-tu-2026-cham-diem và series-tiktok-phong-thuy-2027. Nói rõ 2 thầy là AI, chỉ để giải trí, không nêu mã.
python3 tam_linh.py <ra.mp4> <tên đề tài | ds> [--thu] [--loi]"""
import json, os, sys
from hoc import c, doi, cot, s, e
from dai import bia
LICH={"2027-01-03":"tong","2027-01-06":"thang_mot","2027-01-09":"bat_tu","2027-01-13":"chon_nganh","2027-01-16":"canh_bao","2027-01-20":"hoa"}   # ngày đăng -> đề tài
VNI=-11.5; GIENG={"2017":4.9,"2018":12.8,"2019":2.0,"2020":-2.5,"2021":-4.3,"2022":-1.3,"2023":10.3,"2024":3.0,"2025":-.1,"2026":2.5}
ket=lambda td,y,*cau:dict(k="ket",td=td,y=y,cau=list(cau))
pt=lambda td,phu,A,*cau,**k:cot(td,phu,A,list(cau),**{"le":1,"dau":1,**k})
hai=lambda td,phu,a,b,*cau,**k:doi(td,phu,a,b,list(cau),**{"dv":"%","le":1,"kd":1,**k})
def het(canh,nho,a,b,hoi,luu=""): return dict(canh=canh+[dict(k="nho",td="Nhớ 1 điều",chu=nho[0],cau=[c(*nho)]),dict(k="chon",td="A hay B?",a=a,b=b,cau=[c(*hoi)])],luu=luu)
def tong():
    return het([
     bia("Năm ngoái tôi đi hỏi","3 thầy","Chứng khoán 2026 lên hay xuống?",c("Năm ngoái, tôi hỏi 3 thầy về chứng khoán.","Last year I asked 3 fortune tellers about stocks."),c("Hết năm rồi, giờ tôi chấm điểm từng thầy.","The year is over. Time to grade them.")),
     ket("Ba thầy là ai?",[[1,"Thầy 1: AI xem ngày giờ sinh"],[1,"Thầy 2: phong thuỷ, ngũ hành"],[1,"Thầy 3: AI gieo quẻ"]],c("Một thầy phong thuỷ, còn hai thầy kia là AI.","One was feng shui. The other two were AI.")),
     cot("VN-Index <b>từng tháng</b>","Năm 2026, %",[["T1",2],["T2",3],["T3",-11],["T4",11],["T5",1],["T6",0],["T7",-7],["T8",6],["T9",-3],["T10",-2],["T11",-5],["T12",-4]],[c("Cả ba cùng dặn một câu: giữa năm phải cẩn thận.","All three said the same: be careful mid-year."),c("Trúng. Đỉnh cả năm rơi vào ngày 18 tháng 5.","They were right. The peak came on May 18.")],dau=1),
     ket("Nhưng cũng <b>trật nhiều</b>",[[0,"“Cuối năm đỡ rủi ro”"],[0,"“Tháng 9 đến 11 thu hoạch”"],[0,"“VN-Index tăng 30 đến 40%”"]],c("Nhưng có thầy nói cuối năm an toàn, có thầy nói là mùa thu hoạch.","But one called year-end safe, another called it harvest time."),c("Ba tháng cuối năm, tháng nào cũng giảm.","The last three months all fell."),c("Còn cú rơi 11% hồi tháng 3, chẳng thầy nào báo trước.","And nobody warned me about March, down 11%.")),
     pt("Nghe thầy <b>lãi hay lỗ?</b>","Cả năm 2026, %, nếu mua theo VN-Index",[["Thầy 1",-4.6],["Thầy 2",-2.2],["Thầy 3",11.9],["Không nghe",VNI]],c("Không nghe ai, mua rồi giữ cả năm, lỗ 11,5%.","Ignore them all, buy and hold: down 11.5%."),c("Nghe thầy 1 lỗ 4,6%. Thầy 2 lỗ 2,2%.","Teacher 1 loses 4.6%. Teacher 2 loses 2.2%."),c("Riêng thầy 3, lãi 11,9%. Nghe ham chưa?","Teacher 3 makes 11.9%. Tempting, right?")),
     hai("Nhưng <b>thầy 3 có bẫy</b>","Cả năm 2026",["Mua đúng ngành thầy chọn",-8.1],["Mua theo VN-Index",11.9],c("Mà khoan. Mua đúng ngành thầy 3 chọn thì lại lỗ 8,1%.","Wait. Buy the sectors he picked and you lose 8.1%."))],
     ("Ba thầy thắng chủ yếu nhờ cầm nhiều tiền mặt trong năm giảm.","They won mostly by holding cash in a down year."),"Từng xem ngày để mua","Chưa bao giờ",("Bạn từng xem ngày tốt để mua cổ phiếu chưa?","Ever picked a lucky day to buy stocks?"),"Tỷ trọng do tôi quy đổi, chưa trừ phí.")
def thang_mot():
    n=len(GIENG); t=sum(x>0 for x in GIENG.values())
    return het([
     bia("Phong thuỷ tháng 1 chọn","Kim","Ngân hàng, thép, vàng, hàng không",c("Phong thuỷ chọn ngành nào tháng này? Hành Kim.","Which sector does feng shui pick this month? Metal."),c("Tức là ngân hàng, thép, vàng bạc và hàng không.","That means banks, steel, gold and airlines.")),
     ket("Ai nói vậy?",[[1,"CLSA, Hồng Kông"],[1,"Từ 5/1 đến 3/2: Kim mạnh"]],c("Đây là bản phong thuỷ vui của một công ty chứng khoán Hồng Kông.","It comes from a Hong Kong broker's tongue-in-cheek report."),c("Họ nói từ nay tới đầu tháng 2, hành Kim mạnh nhất.","They say Metal is strongest until early February.")),
     pt("Năm rồi, Kim được <b>gọi tên 4 lần</b>","Nhóm Kim trong những tháng đó, %",[["Tháng 2",-3.0],["Tháng 3",-4.6],["Tháng 9",-5.7],["Tháng 12",-4.7]],c("Năm rồi, hành Kim cũng được chọn mạnh 4 lần.","Last year Metal was a strong pick 4 times."),c("Nhưng cả 4 lần đó, giá cổ phiếu nhóm này lại đi xuống.","All 4 times, the group fell.")),
     pt("Công bằng mà nói","%, so với bình quân cả 5 hành",[["Kim, T3",-4.6],["5 hành, T3",-8.0],["Kim, T12",-4.7],["5 hành, T12",-5.8]],c("Công bằng mà nói, có 2 lần nhóm này giảm ít hơn mức chung.","To be fair, twice it fell less than average."),c("Còn hai lần kia, nhóm này giảm mạnh hơn.","The other two were worse.")),
     pt("VN-Index <b>mỗi tháng 1</b>","%, 10 năm gần nhất",[["'"+k[2:],x] for k,x in GIENG.items()],c(f"Còn tháng 1 thì sao? {t} trên {n} năm gần nhất, thị trường tăng.",f"And January? The index rose in {t} of the last {n} years."),c("Hơn tung đồng xu một chút thôi.","Only slightly better than a coin toss.")),
     ket("Vậy nhìn gì?",[[0,"Mua vì tháng này hợp hành"],[1,"Lợi nhuận quý 4 sắp công bố"],[1,"Giá đang đắt hay rẻ"]],c("Tháng này có thứ đáng xem hơn: lợi nhuận quý 4 sắp ra.","Something better to watch: fourth-quarter profits are coming."))],
     ("Phong thuỷ để vui. Tiền thì nên nghe lợi nhuận.","Feng shui is for fun. Let profits guide your money."),"Nhóm Kim sẽ tăng","Nhóm Kim giảm tiếp",("Tháng này nhóm Kim tăng hay giảm? Tháng sau tôi chấm điểm.","Up or down this month? I'll grade it next month."),"Theo CLSA Feng Shui Index 2026.")
def bat_tu():
    return het([
     bia("Thầy AI dặn né từ 16/5","18/5","VN-Index lên đỉnh cả năm",c("Thầy AI dặn tôi tránh mua lớn từ ngày 16 tháng 5.","An AI fortune teller said: avoid big buys from May 16."),c("Hai ngày sau, thị trường lên đỉnh cả năm.","Two days later, the index hit its yearly peak.")),
     hai("Khoảng thầy bảo <b>tránh</b>","VN-Index",["Tránh: 16/5 đến 12/7",-4.9],["Đỡ rủi ro: 6/11 đến cuối năm",-9.2],c("Trong khoảng thầy bảo tránh, chỉ số giảm 4,9%. Quá trúng.","In the avoid window, the index fell 4.9%. Spot on."),c("Còn khoảng thầy bảo đỡ rủi ro nhất, giảm tới 9,2%.","In his safest window, it fell 9.2%.")),
     cot("Thầy cho cầm <b>bao nhiêu cổ phiếu?</b>","% tài khoản, theo từng giai đoạn",[["Quý 1",100],["Đầu T4",65],["Cuối T4",55],["Đầu T5",45],["Từ 15/5",25]],[c("Thầy cho cầm 100% cổ phiếu suốt quý 1, rồi giảm dần còn 25%.","He said hold 100% stocks in Q1, then cut to 25%.")]),
     hai("Quý 1, <b>đau nhất</b>","Tài khoản rơi từ đỉnh xuống đáy",["Cầm hết cổ phiếu",-16.4],["Cầm một nửa",-8.2],c("Nhưng đúng quý 1, có lúc tài khoản rơi hơn 16%.","But in Q1 the account fell over 16% at one point."),c("Ai nghe lời dùng thêm tiền vay thì còn đau hơn.","Anyone who borrowed to buy hurt even more.")),
     pt("Cả năm, <b>ai hơn ai?</b>","Lãi lỗ năm 2026, %",[["Nghe thầy",-4.6],["Cầm một nửa",-5.7],["Không nghe",VNI]],c("Cả năm nghe thầy, lỗ 4,6%. Không nghe, lỗ 11,5%.","Follow him: down 4.6%. Ignore him: down 11.5%."),c("Nhưng cứ cầm một nửa tiền mặt cả năm, cũng chỉ lỗ 5,7%.","But simply holding half cash all year lost only 5.7%."))],
     ("Giữ tiền mặt cứu bạn nhiều hơn là xem ngày.","Cash saved you more than lucky dates did."),"Thầy giỏi thật","Thầy gặp may",("Theo bạn, thầy giỏi thật hay gặp may?","Skilled, or just lucky?"),"Tính theo VN-Index, vàng và trái phiếu tính bằng 0, chưa trừ phí.")
def chon_nganh():
    return het([
     bia("Thầy chọn công nghệ","−50%","sau đúng một năm",c("Thầy này đoán thời điểm đúng nhất, mà chọn ngành lại sai nhất.","Best at timing, worst at picking sectors."),c("Ngành công nghệ thầy chọn, mất một nửa sau một năm.","The tech sector he picked lost half in a year.")),
     pt("Năm ngành thầy chọn, <b>đều lỗ</b>","Cả năm 2026, %, bình quân các mã lớn",[["Dầu, điện",-3.2],["Ăn uống",-5.4],["Hàng không",-12.5],["Nhà đất",-44.3],["Công nghệ",-50.0]],c("Thầy chọn 5 ngành hợp mệnh. Cả 5 đều giảm.","He chose 5 matching sectors. All 5 fell."),c("Nặng nhất là nhà đất và công nghệ.","Property and tech fell hardest.")),
     pt("Nhưng lúc mua bán thì <b>trúng</b>","VN-Index 3 tháng cuối năm, %",[["Tháng 10",-1.5],["Tháng 11",-5.1],["Tháng 12",-4.4]],c("Vậy mà thầy dặn 3 tháng cuối năm chỉ giữ tiền mặt.","Yet he said hold only cash in the last 3 months."),c("Cả 3 tháng đó, thị trường đều giảm.","All 3 months fell.")),
     hai("Cùng một lịch, <b>hai kết quả</b>","Cả năm 2026",["Mua đúng ngành thầy chọn",-8.1],["Mua theo VN-Index",11.9],c("Theo lịch của thầy mà mua cả thị trường, lãi 11,9%.","His timing with the whole market: up 11.9%."),c("Cũng lịch đó, mua đúng ngành thầy chọn, lỗ 8,1%.","Same timing with his sectors: down 8.1%.")),
     hai("Thầy còn đoán <b>cả năm</b>","VN-Index năm 2026",["Thực tế",-11.5],["Thầy đoán",30],c("Thầy còn đoán thị trường tăng ít nhất 30%.","He also predicted the market would gain at least 30%."),c("Thực tế giảm 11,5%.","It actually fell 11.5%.")),
     ket("Tôi <b>soi lại</b> lý lẽ",[[0,"Tính sai quẻ"],[0,"Sai ngày sinh VN-Index"],[0,"Đoán VN-Index tăng 30%"]],c("Tôi soi lại, thầy còn tính sai cả quẻ, sai cả ngày sinh thị trường.","Checking his work, even the hexagram and birth date were wrong."))],
     ("Lý lẽ sai mà kết quả đúng, thì đó là may.","Wrong reasoning with a right result is just luck."),"Mua đúng lúc","Chọn đúng ngành",("Theo bạn, đúng lúc hay đúng ngành quan trọng hơn?","Which matters more: timing or sector?"),"Thầy là AI. Tỷ trọng do tôi quy đổi, chưa trừ phí.")
def canh_bao():
    return het([
     bia("Bị phong thuỷ CẢNH BÁO","Đỡ nhất","còn nhóm được khen thì lỗ nặng",c("Nhóm bị phong thuỷ cảnh báo, lại đỡ lỗ nhất năm.","The group feng shui warned about lost the least."),c("Còn nhóm được khen tốt nhất, mất 22%.","The one it praised most lost 22%.")),
     pt("Năm hành, <b>một năm sau</b>","%, từ 4/2 đến 31/12/2026",[["Thuỷ",-9.3],["Thổ",-10.3],["Mộc",-22.0],["Kim",-25.5],["Hoả",-34.5]],c("Hành Thuỷ bị cảnh báo: cảng biển, thuỷ sản, du lịch. Chỉ giảm 9,3%.","Water, the warned group: ports, seafood, travel. Down just 9.3%."),c("Hành Hoả được khen tốt: dầu khí, điện, chứng khoán. Giảm 34,5%.","Fire, rated good: oil, power, brokers. Down 34.5%.")),
     hai("Nghe theo <b>lời khen</b>","Cùng khoảng thời gian",["3 nhóm được khen",-27.3],["Cả thị trường",-12.9],c("Mua đều 3 nhóm được khen, lỗ hơn 27%.","Buy the 3 praised groups: down over 27%."),c("Cả thị trường chỉ giảm 12,9%.","The whole market fell 12.9%.")),
     hai("Xem <b>từng tháng</b> thì khá hơn","Số lần nhóm được chọn hơn mức chung",["Trật",5],["Trúng",12],c("Nhưng công bằng mà nói, xem từng tháng lại khá hơn.","To be fair, the monthly calls did better."),c("17 lần chọn, 12 lần hơn mức chung.","Of 17 picks, 12 beat the average."),dv=" lần",le=0),
     ket("Nên tin tới đâu?",[[0,"Một năm là quá ít để tin"],[0,"Hơn mức chung vẫn có thể lỗ"],[1,"Xem cho vui thì được"]],c("Một năm thì quá ít. Mà hơn mức chung vẫn có thể lỗ.","One year is too short. Beating average can still mean losses."))],
     ("Nhóm ai cũng khen, chưa chắc là nhóm nên mua.","The group everyone praises isn't always the one to buy."),"Xem cho vui thôi","Xem rồi làm theo",("Bạn xem phong thuỷ cho vui, hay làm theo thật?","Feng shui: for fun, or for real?"),"Theo CLSA Feng Shui Index 2026, nhóm mã Việt Nam.")
def hoa():
    return het([
     bia("Hỏi 2 thầy, nhận","2 đáp án","trái ngược hoàn toàn",c("Cùng một người, hai thầy phán ngược nhau.","Same person, two opposite readings."),c("Một thầy bảo tránh hành Hoả. Một thầy bảo phải thêm Hoả.","One says avoid Fire. The other says add Fire.")),
     ket("Cùng một ngày sinh",[[1,"Thầy 1: thừa Hoả, phải tránh"],[0,"Thầy 3: thiếu Hoả, phải thêm"]],c("Thầy 1 nói tôi thừa Hoả, mua thêm là nóng vội, dễ sai.","Teacher 1: too much Fire, adding more makes me rash."),c("Thầy 3 nói tôi thiếu Hoả, phải mua thêm mới khá.","Teacher 3: too little Fire, I need more to do well.")),
     pt("Vậy năm rồi, <b>Hoả ra sao?</b>","%, từ 4/2 đến 31/12/2026",[["Cả thị trường",-12.9],["Nhóm Hoả",-34.5]],c("Hành Hoả là dầu khí, điện, hoá chất, chứng khoán.","Fire means oil, power, chemicals and brokers."),c("Nhóm này giảm 34,5%, tệ nhất trong tất cả.","It fell 34.5%, the worst of the five.")),
     pt("Lên nhanh, <b>rơi nhanh</b>","Nhóm Hoả, %",[["Tháng 2",14.2],["Tháng 3",-19.9]],c("Tháng 2 nhóm này tăng 14%. Ai nghe thầy chắc mừng lắm.","In February it rose 14%. Believers were thrilled."),c("Qua tháng 3, mất gần 20%.","In March it lost nearly 20%.")),
     pt("Thầy bảo tránh Hoả thì <b>chọn gì?</b>","%, từ 4/2 đến 31/12/2026",[["Hành Thuỷ",-9.3],["Hành Mộc",-22.0]],c("Ông thầy dặn né Hoả, thì khuyên chọn Thuỷ và Mộc.","The one who said avoid Fire suggested Water and Wood."),c("Thuỷ đỡ thật, còn Mộc vẫn mất 22%.","Water held up. Wood still lost 22%.")),
     ket("Khi hai thầy <b>nói ngược</b>",[[0,"Chọn thầy nói đúng ý mình"],[1,"Tự đặt mức lỗ chịu được"]],c("Nguy hiểm nhất là chọn thầy nói đúng ý mình.","The real danger is picking the one you agree with."))],
     ("Ngày sinh không đổi, mà lời phán thì đổi theo thầy.","Your birthday never changes. The reading does."),"Đi hỏi thêm thầy nữa","Tự xem số liệu",("Hai thầy nói ngược nhau, bạn làm gì?","Two opposite answers: what do you do?"),"Cả hai thầy đều là AI.")
DS=dict(tong=tong,thang_mot=thang_mot,bat_tu=bat_tu,chon_nganh=chon_nganh,canh_bao=canh_bao,hoa=hoa)
if __name__=="__main__":
    if sys.argv[2]=="ds":
        for d,k in LICH.items():
            print("\n##",d,k)
            for a in DS[k]()["canh"]:
                for q in a["cau"]: print("  ",q["vi"])
        sys.exit()
    k=sys.argv[2]; b=DS[k](); x=b["canh"][-1]
    if os.environ.get("THE"): json.dump(dict(khoa=k,tua=b["canh"][0]["cau"][0]["vi"],hoi=f"A: {x['a']}\nB: {x['b']}\n{x['cau'][-1]['vi']} Bình luận A hoặc B.",the="#phongthuy #chungkhoan #vnindex #tuvi #dautu",nguon="Nội dung giải trí, không phải khuyến nghị đầu tư. "+b["luu"]),open(os.environ["THE"],"w"),ensure_ascii=False)
    if "--loi" in sys.argv: sys.exit()
    from dung import dung
    dung(dict(ngay="",cuoi="Giải trí, không phải khuyến nghị đầu tư. "+b["luu"],canh=b["canh"]),sys.argv[1],"--thu" in sys.argv)
