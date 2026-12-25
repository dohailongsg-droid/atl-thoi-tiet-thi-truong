#!/bin/bash
# Gọi từ lượt trong phiên (chạy đều mỗi ~5 phút): đúng giờ thì gọi bot hoặc lượt cập nhật sau phiên, mỗi việc một lần, không phụ thuộc lịch hay trễ của GitHub.
HM=$(( 10#$(TZ=Asia/Ho_Chi_Minh date +%H%M) )); NAY=$(date -u +%F)
[ "$(TZ=Asia/Ho_Chi_Minh date +%u)" -le 5 ] || exit 0
goi() {   # goi <workflow> <giờ UTC từ lúc nào>
  n=$(gh run list -w "$1" -e workflow_dispatch --created ">=${NAY}T$2:00Z" -L 20 --json databaseId -q length 2>/dev/null) || { echo "Không xem được lịch chạy $1"; return; }
  if [ "$n" = 0 ]; then gh workflow run "$1" --ref main && echo "Đã gọi $1"; else echo "$1 đã được gọi"; fi
}
if   [ $HM -ge 900 ]  && [ $HM -lt 915 ];  then goi telegram.yml 02:00      # tin sáng nếu lịch 07:37 bị trễ
elif [ $HM -ge 915 ]  && [ $HM -lt 1010 ]; then goi telegram.yml 02:15      # bản tin nhanh 9:15
elif [ $HM -ge 1015 ] && [ $HM -lt 1110 ]; then goi telegram.yml 03:15      # 10:15
elif [ $HM -ge 1130 ] && [ $HM -lt 1300 ]; then goi telegram.yml 04:30      # 11:30
elif [ $HM -ge 1412 ] && [ $HM -lt 1415 ]; then goi telegram.yml 07:12      # mã chạm điểm bán
elif [ $HM -ge 1415 ] && [ $HM -lt 1427 ]; then goi telegram.yml 07:15      # 14:15 và mã chạm điểm bán
elif [ $HM -ge 1427 ] && [ $HM -lt 1441 ]; then goi telegram.yml 07:27      # quét điểm bán lần hai, trước phiên đóng cửa (kèm bản tin 14:15 nếu lượt trước bị trễ)
elif [ $HM -ge 1446 ] && [ $HM -lt 1516 ]; then goi telegram.yml 07:46      # tổng kết phiên, sau khi có giá đóng cửa
elif [ $HM -ge 1516 ] && [ $HM -lt 1800 ]; then goi daily.yml 08:15         # cập nhật sau phiên
fi
