"""Ghép site/index.html = khung tối giản + page_fragment.html (nội dung trang). Chạy lại mỗi khi sửa page_fragment.html."""
import pathlib
S = pathlib.Path(__file__).parent / "site"
frag = (S / "page_fragment.html").read_text(encoding="utf8")
head = """<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Thời tiết thị trường · ATL Investment</title>
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="favicon-192.png">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="ATL">
<meta name="theme-color" content="#0F141A">
<meta name="description" content="Nhiệt kế cảm xúc, dòng tiền và hồ sơ mã của thị trường chứng khoán Việt Nam. Chỉ để tham khảo, không phải khuyến nghị đầu tư.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;
  --color-bg:#0F141A;--color-panel:#161D26;--color-fg:#E6ECF2;--color-fg-muted:#9AA8B8;--color-border-line:#273342;--color-ok:#34C77B;--color-bad:#F2667A;--color-warn:#F3B04A;
  --cds-radius:8px;--cds-pad-xs:4px;--cds-pad-sm:8px;--cds-pad-md:12px;--cds-pad-lg:16px;--cds-gap-xs:4px;--cds-gap-sm:8px;--cds-gap-md:12px;--cds-gap-lg:16px;
  --cds-font-size-caption:12px;--cds-font-size-body:14px;--cds-font-size-heading:15px;--cds-font-size-title:26px;--cds-font-weight-medium:600;
  --cds-surface-popover:#1C2531;--cds-border:#33435A;--cds-chart-grid:#1F2834;--cds-chart-axis:#4A5A6E;--cds-chart-muted:#6F7F94;--cds-chart-reference:#d8c35a;
  --cds-text-secondary:#B5C1CE;--cds-shadow-popover:0 4px 16px rgba(0,0,0,.45);--cds-dur-slow:300ms;
  --font-anthropic-sans:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;--font-anthropic-serif:"Noto Serif",Georgia,"Times New Roman",serif}
@media (prefers-color-scheme:light){:root:not([data-theme="dark"]){color-scheme:light;
  --color-bg:#F5F6F8;--color-panel:#ffffff;--color-fg:#14181F;--color-fg-muted:#5A6575;--color-border-line:#DDE2E8;--color-ok:#13874F;--color-bad:#C93545;--color-warn:#9a6b00;
  --cds-surface-popover:#ffffff;--cds-border:#CDD4DC;--cds-chart-grid:#E8ECF0;--cds-chart-axis:#AEB7C2;--cds-chart-muted:#7F8A97;--cds-chart-reference:#9a7b00;--cds-text-secondary:#4A5563;
  --cds-shadow-popover:0 4px 16px rgba(0,0,0,.15)}}
:root[data-theme="dark"]{color-scheme:dark;--color-bg:#0F141A;--color-panel:#161D26;--color-fg:#E6ECF2;--color-fg-muted:#9AA8B8;--color-border-line:#273342;--color-ok:#34C77B;--color-bad:#F2667A;--color-warn:#F3B04A;--cds-surface-popover:#1C2531;--cds-border:#33435A;--cds-chart-grid:#1F2834;--cds-chart-axis:#4A5A6E;--cds-chart-muted:#6F7F94;--cds-chart-reference:#d8c35a;
  --cds-text-secondary:#B5C1CE;--cds-shadow-popover:0 4px 16px rgba(0,0,0,.45);--cds-dur-slow:300ms;}
:root[data-theme="light"]{color-scheme:light;--color-bg:#F5F6F8;--color-panel:#ffffff;--color-fg:#14181F;--color-fg-muted:#5A6575;--color-border-line:#DDE2E8;--color-ok:#13874F;--color-bad:#C93545;--color-warn:#9a6b00;
  --cds-surface-popover:#ffffff;--cds-border:#CDD4DC;--cds-chart-grid:#E8ECF0;--cds-chart-axis:#AEB7C2;--cds-chart-muted:#7F8A97;--cds-chart-reference:#9a7b00;--cds-text-secondary:#4A5563;
  --cds-shadow-popover:0 4px 16px rgba(0,0,0,.15)}
html,body{margin:0;background:var(--color-bg);color:var(--color-fg)}
#dash-root{max-width:1600px;margin:0 auto;padding:16px}
.dash-skeleton{opacity:.55}
</style>
<script>try{var __t=localStorage.getItem("atl-theme");if(__t==="dark"||__t==="light")document.documentElement.setAttribute("data-theme",__t)}catch(e){}</script>
<link rel="canonical" href="https://atlinvest.link/">
<script>/* đếm lượt xem: chỉ tên miền thật; bỏ máy quản trị và khung đồ thị nhúng; tải sau cùng để không làm chậm trang. Đổi tab = đổi link nên GA tự tính một lượt xem */
(function(){if(location.hostname!=="atlinvest.link"||/[?&]ws=/.test(location.search))return;
addEventListener("load",function(){try{if(localStorage.getItem("atl_admin")==="1"||localStorage.getItem("atl-adm")==="1"||localStorage.getItem("atl-gh"))return}catch(e){}
var d=window.dataLayer=window.dataLayer||[];function g(){d.push(arguments)}g("js",new Date());g("config","G-X989L77TQM",{allow_google_signals:false,allow_ad_personalization_signals:false});
var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id=G-X989L77TQM";document.head.appendChild(s)})})()</script>
<script src="d3.min.js"></script>
<script src="shim.js"></script>
</head>
<body>
<div id="dash-root">
"""
tail = """
</div>
</body>
</html>
"""
(S / "index.html").write_text(head + frag + tail, encoding="utf8")
print("site/index.html", (S / "index.html").stat().st_size // 1024, "KB")
