#!/bin/bash
# Gọi từ lượt trong phiên (chạy đều mỗi ~5 phút): đúng giờ thì gọi bot hoặc lượt cập nhật sau phiên, mỗi việc một lần, không phụ thuộc lịch hay trễ của GitHub.
HM=$(( 10#$(TZ=Asia/Ho_Chi_Minh date +%H%M) )); NAY=$(date -u +%F)
[ "$(TZ=Asia/Ho_Chi_Minh date +%u)" -le 5 ] || exit 0
goi() {   # goi <workflow> <giờ UTC từ lúc nào>
  n=$(gh run list -w "$1" -e workflow_dispatch --created ">=${NAY}T$2:00Z" -L 20 --json databaseId -q length 2>/dev/null) || { echo "Không xem được lịch chạy $1"; return; }
  if [ "$n" = 0 ]; then gh workflow run "$1" --ref main && echo "Đã gọi $1"; else echo "$1 đã được gọi"; fi
}
if   [ $HM -ge 900 ]  && [ $HM -lt 1000 ]; then goi telegram.yml 02:00      # tin sáng nếu lịch 07:37 bị trễ
elif [ $HM -ge 1412 ] && [ $HM -lt 1440 ]; then goi telegram.yml 07:10      # mã chạm điểm bán
elif [ $HM -ge 1516 ] && [ $HM -lt 1800 ]; then goi daily.yml 08:15         # cập nhật sau phiên
fi
