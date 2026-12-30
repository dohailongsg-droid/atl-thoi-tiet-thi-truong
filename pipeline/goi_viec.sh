#!/bin/bash
# Gọi từ lượt trong phiên (chạy đều mỗi ~5 phút): đúng giờ thì gọi bot hoặc lượt cập nhật sau phiên, mỗi việc một lần, không phụ thuộc lịch hay trễ của GitHub.
HM=$(( 10#$(TZ=Asia/Ho_Chi_Minh date +%H%M) )); NAY=$(date -u +%F)
[ "$(TZ=Asia/Ho_Chi_Minh date +%u)" -le 5 ] || exit 0
goi() {   # goi <workflow> <giờ UTC từ lúc nào> [việc]
  n=$(gh run list -w "$1" -e workflow_dispatch --created ">=${NAY}T$2:00Z" -L 20 --json databaseId -q length 2>/dev/null) || { echo "Không xem được lịch chạy $1"; return; }
  if [ "$n" = 0 ]; then gh workflow run "$1" --ref main ${3:+-f viec="$3"} && echo "Đã gọi $1"; else echo "$1 đã được gọi"; fi
}
if   [ $HM -ge 845 ]  && [ $HM -lt 915 ];  then goi telegram.yml 01:45              # trước phiên (khoảng 9:00, lượt gọi đầu tiên trong ngày)
elif [ $HM -ge 1135 ] && [ $HM -lt 1300 ]; then goi telegram.yml 04:35              # 11:35 hết phiên sáng
elif [ $HM -ge 1420 ] && [ $HM -lt 1441 ]; then goi telegram.yml 07:20              # 14:20 mã chạm điểm bán
elif [ $HM -ge 1448 ] && [ $HM -lt 1516 ]; then goi telegram.yml 07:48 cho:1500     # 15:00 hết phiên (lượt bot tự chờ đến 15:00)
elif [ $HM -ge 1516 ] && [ $HM -lt 1800 ] && [ -f live_out/trong_phien.json ]; then goi daily.yml 08:15   # cập nhật sau phiên
fi
