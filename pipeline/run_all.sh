#!/bin/bash
# Chạy toàn bộ: tính tín hiệu, cập nhật trạng thái (state/), sinh dữ liệu trang vào dash_out/ rồi chép sang ../site/data/.
set -e
cd "$(dirname "$0")"
mkdir -p dash_out ../site/data
python3 state_apply.py prepare
python3 atl_daily.py > atl.json
python3 state_apply.py apply
# tải một lần ~10 năm rồi cắt ra 620 phiên (vn_prices_chart cho Đồ thị, vn_prices_long cho các bước khác)
python3 -c "import vn_prices as vp; vp.fetch_ca_hai()"
# mã HNX/UPCoM thanh khoản lớn, chỉ cho Hồ sơ mã và Đồ thị (lỗi không làm dừng pipeline, giữ dữ liệu lượt trước)
python3 ma_ngoai.py || echo "ma_ngoai.py lỗi, bỏ qua"
python3 dash_data.py > /dev/null && python3 dash_split.py
python3 rrg_build.py
python3 dash_today.py > /dev/null
python3 xep_hang.py > /dev/null
# RS ngày của ngành và cổ phiếu cho ô "RS ngành & cổ phiếu" (cần xep_hang.json vừa ghi; lỗi không làm dừng pipeline)
python3 rs_nganh.py || echo "rs_nganh.py lỗi, bỏ qua"
python3 ho_so.py > /dev/null
python3 dash_tm.py > /dev/null
python3 add_flow.py > /dev/null
python3 dash_lsl.py
python3 dash_watch.py
python3 dash_dcd.py > /dev/null
python3 dash_final.py
python3 dash_lenhdai.py
python3 forward_test.py || echo "forward_test.py lỗi, bỏ qua"
# lá chắn chống sập: 3 lần cắt lỗ liên tiếp ở vùng 1–2 thì nên nghỉ 10 phiên (chỉ hiển thị, lỗi không làm dừng pipeline)
python3 la_chan.py || echo "la_chan.py lỗi, bỏ qua"
# tiêu điểm tin (lỗi không làm dừng pipeline)
python3 tin.py || echo "tin.py lỗi, bỏ qua"
# tham chiếu cho bảng "Trong phiên" (TB20, top10 hôm qua)
python3 live_ref.py || echo "live_ref.py lỗi, bỏ qua"
# giá đóng cửa mọi mã HOSE + VN-Index cho tab Danh mục (lỗi không làm dừng pipeline)
python3 gia_hose.py || echo "gia_hose.py lỗi, bỏ qua"
# hiệu suất VN-Index theo tháng (bảng năm × tháng, lỗi không làm dừng pipeline)
python3 hieu_suat_thang.py || echo "hieu_suat_thang.py lỗi, bỏ qua"
# hiệu suất ngành so với VN-Index (lỗi không làm dừng pipeline)
python3 nganh_hieu_suat.py || echo "nganh_hieu_suat.py lỗi, bỏ qua"
# lịch sử ~10 năm (2520 phiên) chỉ cho tab Đồ thị, ~3-4 phút; lỗi thì Đồ thị dùng 620 phiên của bước trên (không làm dừng pipeline)
[ -s vn_prices_chart.csv.gz ] || python3 -c "import vn_prices as vp; vp.fetch(count_back=2520, path='vn_prices_chart.csv.gz')" || echo "tải lịch sử 10 năm lỗi, Đồ thị dùng 620 phiên"
# dữ liệu nến cho tab Đồ thị (lỗi không làm dừng pipeline)
python3 chart_data.py || echo "chart_data.py lỗi, bỏ qua"
# VN-Index loại trừ nhóm Vin (VIC, VHM, VRE, VPL) cho biểu đồ VN-Index ở tab Mùa (cần chart/VNINDEX.json vừa ghi; lỗi không làm dừng pipeline)
python3 vin_loai_tru.py || echo "vin_loai_tru.py lỗi, bỏ qua"
# Hồ sơ mã cho chỉ số (VN-Index, VN30, ngành, nhóm ATL): cần file nến chỉ số vừa ghi ở bước trên (lỗi không làm dừng pipeline)
python3 ho_so_chi_so.py || echo "ho_so_chi_so.py lỗi, bỏ qua"
# phân tích ngành + chất lượng tài sản ngân hàng cho Hồ sơ mã (cần file nến chỉ số ngành vừa ghi; lần đầu ~2 phút, sau đó dùng bản lưu state/bctc_quy; lỗi không làm dừng pipeline)
python3 ho_so_nganh.py || echo "ho_so_nganh.py lỗi, bỏ qua"
# số liệu riêng cho báo cáo PDF theo ngành: ngân hàng (cho vay, huy động, lợi suất, chi phí vốn) và công ty chứng khoán (margin, tự doanh) (lỗi không làm dừng pipeline)
python3 bao_cao_nganh.py || echo "bao_cao_nganh.py lỗi, bỏ qua"
# lịch sử khối ngoại từ 2019-10 (nối thêm phiên mới) -> pipeline/nn_lich_su.csv.gz và site/data/bt_nn.json cho Backtest (lỗi không làm dừng pipeline)
python3 nn_lich_su.py || echo "nn_lich_su.py lỗi, bỏ qua"
# top khối ngoại mua/bán ròng 5-10-20 phiên (cần chart/x của bước trên; lỗi không làm dừng pipeline)
python3 khoi_ngoai_top.py || echo "khoi_ngoai_top.py lỗi, bỏ qua"
# tự doanh theo mã (cộng dồn td_lich_su.csv.gz), số liệu cho tab Khối ngoại & Tự doanh, danh mục CTCK theo quý (đọc Google Sheet công khai); lỗi không làm dừng pipeline
python3 td_lich_su.py || echo "td_lich_su.py lỗi, bỏ qua"
python3 td_tong_hop.py || echo "td_tong_hop.py lỗi, bỏ qua"
python3 td_ctck.py || echo "td_ctck.py lỗi, bỏ qua"
# thị trường thế giới: chỉ số, hàng hóa, bitcoin (lỗi không làm dừng pipeline)
python3 the_gioi.py || echo "the_gioi.py lỗi, bỏ qua"
python3 tpcp10.py || echo "tpcp10.py lỗi, bỏ qua"
python3 lai_suat.py || echo "lai_suat.py lỗi, bỏ qua"
python3 ln_toan_tt.py || echo "ln_toan_tt.py lỗi, bỏ qua"
# dòng vốn khối ngoại châu Á quy USD (VN, Đài Loan; Nhật/Ấn Độ đang thử nghiệm; lỗi không làm dừng pipeline)
# MIDF Weekly Fund Flow (8 thị trường châu Á): tải PDF mới, lưu bản chữ vào state/midf để đối chiếu (giai đoạn 1; lỗi không làm dừng pipeline)
python3 midf_tuan.py || echo "midf_tuan.py lỗi, bỏ qua"
python3 dong_von_ngoai.py || echo "dong_von_ngoai.py lỗi, bỏ qua"
# danh mục mô phỏng ATL (vốn 1 tỷ, theo tín hiệu trong nhật ký; lỗi không làm dừng pipeline)
python3 mo_phong.py || echo "mo_phong.py lỗi, bỏ qua"
python3 long_dau_mo_phong.py || echo "long_dau_mo_phong.py lỗi, bỏ qua"
# cấu trúc thị trường (% mã trên MA) và ngành chuyển pha (lỗi không làm dừng pipeline)
python3 cau_truc.py || echo "cau_truc.py lỗi, bỏ qua"
# định giá thị trường (P/E, P/B VN-Index) + cho vay của công ty chứng khoán theo quý (lỗi không làm dừng pipeline)
python3 dinh_gia_thi_truong.py || echo "dinh_gia_thi_truong.py lỗi, bỏ qua"
# v120: E/P so với lãi suất (toàn thị trường, trừ Vin, từng ngành) và đèn đảo chiều lãi suất theo % (cần lai_suat.json và vn_prices_chart; lỗi không làm dừng pipeline)
python3 ep_thi_truong.py || echo "ep_thi_truong.py lỗi, bỏ qua"
python3 tai_san_nhe.py || echo "tai_san_nhe.py lỗi, bỏ qua"
python3 den_lai_suat.py || echo "den_lai_suat.py lỗi, bỏ qua"
# v121: thời tiết vĩ mô dự VN-Index và bảng dự Fed (cần Sheet Vi_mo cho PMI, FedWatch, dot plot; lỗi không làm dừng pipeline)
python3 vi_mo_du_bao.py || echo "vi_mo_du_bao.py lỗi, bỏ qua"
python3 fed_du_bao.py || echo "fed_du_bao.py lỗi, bỏ qua"
# tiền chờ mua (tiền gửi nhà đầu tư tại công ty chứng khoán) + vòng quay tiền theo quý, cho biểu đồ VN-Index (lỗi không làm dừng pipeline)
python3 tien_cho_mua.py || echo "tien_cho_mua.py lỗi, bỏ qua"
# v123: áp lực tiền tệ trong nước (lãi suất, TPCP 10 năm, vòng quay tiền, tiền nhà đầu tư tại CTCK; cần tien_cho.json ở trên; lỗi không làm dừng pipeline)
python3 ap_luc_tien_te.py || echo "ap_luc_tien_te.py lỗi, bỏ qua"
# lịch sự kiện 45 ngày: đáo hạn phái sinh, cổ tức, phát hành, họp cổ đông (lỗi không làm dừng pipeline)
python3 su_kien.py || echo "su_kien.py lỗi, bỏ qua"
# lá chắn giữ lại: ẩn tín hiệu MUA trong cửa sổ nghỉ khỏi "Đang giữ" ở trang (chạy SAU mô phỏng để mô phỏng vẫn tính luật gốc; lỗi không làm dừng pipeline)
python3 dash_la_chan.py || echo "dash_la_chan.py lỗi, bỏ qua"
# tab Quỹ mở: đọc Google Sheet công khai, tính phần dài hạn, ghi site/data/quy_mo.json (lỗi thì giữ file lượt trước, không làm dừng pipeline)
python3 quy_mo.py || echo "quy_mo.py lỗi, bỏ qua"
# mục Quỹ quốc tế: chỉ lấy kỳ đã duyệt trong Google Sheet (lỗi thì giữ bản đã duyệt trước, không làm dừng pipeline)
python3 quy_qt.py || echo "quy_qt.py lỗi, bỏ qua"
# sang thư mục trang (co_ban.json cập nhật riêng theo quý nên không bị ghi đè)
cp dash_out/*.json ../site/data/
# ATL Insights: toàn văn báo cáo tuần, tháng (lỗi không làm dừng pipeline)
python3 bao_cao.py || echo "bao_cao.py lỗi, bỏ qua"
# bộ lọc chỉ báo cho tab Bộ lọc (chạy đúng mã chỉ báo của trang; lỗi không làm dừng pipeline)
node bo_loc_ct.js || echo "bo_loc_ct.js lỗi, bỏ qua"
# danh mục mô phỏng theo Dragon Code và VN Timing (GTGD TB20 theo luật chung, 5% NAV/lệnh; lỗi không làm dừng pipeline)
node mo_phong_cb.js || echo "mo_phong_cb.js lỗi, bỏ qua"
# sổ forward-test đóng băng cho các danh mục mô phỏng (chỉ ghi thêm vào state/so_forward.jsonl; lỗi không làm dừng pipeline)
python3 so_forward.py || echo "so_forward.py lỗi, bỏ qua"
# giá đóng cửa 90 phiên -> state/gia_dong.json cho lịch chấm điểm tư vấn (lỗi không làm dừng pipeline)
python3 gia_dong.py || echo "gia_dong.py lỗi, bỏ qua"
node bt_px_update.js || echo "bt_px_update.js lỗi, bỏ qua (Backtest dùng dữ liệu gốc)"
python3 -c "
import json,os
for f in sorted(x for x in os.listdir('../site/data') if x.endswith('.json')):
    d=json.load(open('../site/data/'+f)); print(f, len(d) if isinstance(d,list) else '-', os.path.getsize('../site/data/'+f)//1024,'KB')"
