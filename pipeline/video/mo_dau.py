"""Câu mở đầu và câu hỏi cuối để kéo bình luận. Mỗi đề tài nhiều câu, mỗi tháng tự đổi câu. Thêm câu mới: thêm một dòng (tiếng Việt, tiếng Anh).
Công thức: một con số hoặc điều trái ngược + chuyện của chính người xem + trả lời được trong 5 giây."""
import hashlib, os, datetime as dt
def chon(A,khoa):
    n=os.environ.get("ATL_FAKE_NOW") or (dt.datetime.now(dt.timezone.utc)+dt.timedelta(hours=7)).isoformat(); return A[(int(hashlib.md5(khoa.encode()).hexdigest(),16)+int(n[:4])*12+int(n[5:7]))%len(A)]
KC=dict(  # kiểm chứng câu nói quen: (câu mở đầu), (câu hỏi cuối)
 ve_bo=([("Ai đang gồng lỗ, coi hết video này rồi hẵng gồng tiếp.","If you're holding a losing stock, watch this first."),("Bạn đang có mã nào lỗ mà cứ tự nhủ rồi sẽ về bờ không?","Got a losing stock you keep telling yourself will come back?"),("Cổ phiếu rơi một nửa. Bao nhiêu mã quay lại được? Đoán thử đi.","A stock halves. How many recover? Take a guess.")],
        [("Mã bạn gồng lâu nhất là mã nào? Kể tôi nghe.","Which stock have you held at a loss the longest?"),("Lỗ 30%, bạn cắt hay gồng?","Down 30%: do you sell or hold?")]),
 cat_lo=([("Cứ lỗ 7% là cắt, có làm bạn giàu hơn không?","Does cutting every 7% loss make you richer?"),("Bạn cắt lỗ xong thì giá bật lên. Có ai giống vậy không?","You sell at a loss, then it bounces. Sound familiar?"),("Người không bao giờ cắt lỗ lại lãi nhiều hơn. Nhưng khoan đã.","People who never cut losses earned more. But wait.")],
         [("Bạn cắt lỗ ở mức mấy phần trăm?","At what loss do you cut?"),("Bạn thuộc phe cắt lỗ hay phe gồng?","Are you a cutter or a holder?")]),
 rsi=([("Giá rơi mạnh là mua. Tôi thử {n} lần rồi, kết quả hơi buồn.","Buy the big drop. I tested it {ne} times. It's a bit sad."),("Bắt đáy theo chỉ báo có hơn mua bừa không?","Does buying the dip by indicator beat random buying?")],
      [("Lần bắt đáy đau nhất của bạn là mã nào?","What was your most painful dip buy?"),("Bạn hay mua lúc giá đỏ hay giá xanh?","Do you buy on red days or green days?")]),
 co_hon=([("Tháng cô hồn có nên mua cổ phiếu không? Đoán trước đi.","Should you buy stocks in the ghost month? Guess first."),("Ai kiêng tháng 7 âm lịch chắc hơi tiếc khi xem số này.","If you skip the ghost month, these numbers may sting.")],
         [("Bạn có kiêng tháng cô hồn không? Có hay không thôi.","Do you avoid the ghost month? Yes or no."),("Tháng cô hồn, nhà bạn thường kiêng điều gì?","What does your family avoid most that month?")]),
 thang_gieng=([("Tháng 1 này chứng khoán tăng hay giảm? Đoán trước rồi xem.","Will stocks rise this January? Guess, then watch."),("Người ta nói tháng 1 cứ mua là thắng. Tôi đi kiểm tra.","They say buying in January always wins. I checked.")],
              [("Tháng 1 này bạn đoán tăng hay giảm?","Up or down this January?")]),
 thang5=([("Tháng 5 bán hết đi chơi, tháng 11 quay lại. Khôn hay dại?","Sell in May, return in November. Smart or silly?"),("Nghỉ chơi nửa năm mà vẫn lãi. Có chuyện đó không?","Take half the year off and still profit?")],
         [("Mùa hè này bạn giữ cổ phiếu hay giữ tiền?","Stocks or cash this summer?")]),
 lo_song=([("Bạn đang cầm tiền chờ đáy phải không?","Holding cash, waiting for the bottom?"),("Lỡ đúng 10 ngày trong 10 năm, bạn mất bao nhiêu lãi?","Miss just 10 days in 10 years. How much do you lose?")],
          [("Bạn chờ mức nào mới mua?","What level are you waiting for?"),("Bạn mua dần hay chờ đáy rồi mua một lần?","Buy in parts, or wait for one big buy?")]),
 dca=([("Có 100 triệu, mua một lần hay chia ra từng tháng?","You have 100 million. All at once, or monthly?"),("Ai cũng khuyên mua đều hằng tháng. Số liệu lại nói khác.","Everyone says buy monthly. The data disagrees.")],
      [("Bạn chọn mua một lần hay mua đều?","Lump sum or monthly?"),("Mỗi tháng bạn để dành được mấy phần trăm lương?","What share of your salary do you save?")]),
 thu_hai=([("Thứ hai bảng điện hay đỏ, hay là do mình nhớ vậy?","Are Mondays really red, or do we just remember it so?"),("Thứ mấy mua cổ phiếu là đen nhất? Đoán đi.","Which weekday is the unluckiest to buy? Guess.")],
          [("Bạn hay mua vào thứ mấy?","Which day do you usually buy?")]),
 tet=([("Nên ôm cổ phiếu ăn Tết hay bán hết cho nhẹ đầu?","Hold stocks over Tet, or sell and relax?"),("Tết này để tiền trong cổ phiếu có phải là liều không?","Is keeping stocks over Tet a gamble?")],
      [("Tết này bạn giữ cổ phiếu hay giữ tiền mặt?","Stocks or cash over Tet?")]))
TT=dict(  # thị trường
 vin=[("Chỉ số xanh mà tài khoản bạn vẫn đỏ? Lý do nằm ở đây.","Index up, your account down? Here's why."),("Bỏ 4 cổ phiếu ra, thị trường mất luôn {mat} điểm.","Take out 4 stocks and the market loses {mate} points.")],
 cau_truc=[("Danh mục bạn đang đỏ? Bạn không một mình đâu.","Your portfolio is red? You're not alone."),("Cứ 10 cổ phiếu thì mấy mã đang giảm? Đoán thử đi.","Of every 10 stocks, how many are falling? Guess.")],
 re=[("Cổ phiếu rẻ thế này mà sao ít người dám mua?","Stocks are this cheap. Why are so few buying?"),("Cổ phiếu Việt Nam đang rẻ hay đắt? Đoán trước rồi xem.","Are Vietnamese stocks cheap or expensive? Guess, then watch.")],
 no_vay=[("Bạn có đang vay tiền để mua cổ phiếu không?","Are you borrowing money to buy stocks?"),("Cả thị trường đang nợ bao nhiêu để mua cổ phiếu? Nhiều hơn bạn nghĩ.","How much does the market owe on stocks? More than you think.")],
 tien_dat=[("Tiền của bạn đang nằm trong ngân hàng hay trong chứng khoán?","Is your money in the bank or in stocks?"),("Tiền đang bỏ chứng khoán đi đâu? Xem lãi suất là hiểu.","Where is the stock money going? Look at interest rates.")])
def kc(k,**f): a,b=KC[k]; g=lambda x:dict(vi=x[0].format(**f),en=x[1].format(**f)); return g(chon(a,k+"m")),g(chon(b,k+"h"))
def tt(k,**f): x=chon(TT[k],k); return dict(vi=x[0].format(**f),en=x[1].format(**f))
