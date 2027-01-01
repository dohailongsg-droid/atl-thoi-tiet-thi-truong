"""Hẹn giờ đăng video mới nhất qua Buffer (gói miễn phí có API). Thiếu BUFFER_API_KEY thì bỏ qua: video vẫn nằm ở trang kho.
Môi trường: BUFFER_API_KEY, KHO, GIO (giờ đăng riêng; để trống thì theo ngày trong tuần), KENH (mặc định tiktok,youtube). DRY=1: chỉ in."""
import datetime as dt, json, os, re, sys, time, urllib.request, urllib.error
K=re.sub(r"\s","",os.environ.get("BUFFER_API_KEY","")); DRY=os.environ.get("DRY")=="1"; SO=os.path.abspath(os.environ.get("KHO","kho_video"))+"/so.json"
if not K and not DRY: print("Chưa nối Buffer: video chỉ nằm ở trang kho, bạn tải về đăng tay."); sys.exit(0)
S=json.load(open(SO,encoding="utf-8")); NOW=dt.datetime.now(dt.timezone.utc); VN=NOW+dt.timedelta(hours=7)
GIO={1:"12:00",2:"12:00",3:"12:00",4:"12:00",5:"12:00",6:"17:00",7:"09:00"}   # giờ Việt Nam: ngày thường giờ nghỉ trưa, thứ 7 chiều, Chủ nhật sáng
X=S[-1] if S else dict(ngay="")
if X["ngay"]<VN.date().isoformat() and not DRY: print("Không có video mới để hẹn."); sys.exit(0)
def goi(q,**v):
    b=json.dumps({"query":q,"variables":v}).encode()
    try: d=json.loads(urllib.request.urlopen(urllib.request.Request("https://api.buffer.com",data=b,headers={"Content-Type":"application/json","Authorization":"Bearer "+K,"User-Agent":"atl-video"}),timeout=60).read())
    except urllib.error.HTTPError as x: raise SystemExit(f"Buffer trả lỗi {x.code}"+(" (khoá sai hoặc hết hạn)" if x.code in(401,403) else "")+": "+x.read().decode("utf-8","replace")[:300])
    if d.get("errors"): raise RuntimeError("; ".join(str(z.get("message")) for z in d["errors"])[:400])
    return d["data"]
# Buffer tải video từ địa chỉ này nên phải chờ trang kho có file
for k in range(20):
    if DRY: break
    try:
        r=urllib.request.urlopen(urllib.request.Request(X["url"],method="HEAD",headers={"User-Agent":"Mozilla/5.0"}),timeout=30)
        if "video" in r.headers.get("Content-Type",""): break
    except Exception: pass
    time.sleep(10)
else: sys.exit("Trang kho chưa có video, chưa đăng.")
ng=dt.date.fromisoformat(X["ngay"]); h,p=map(int,(os.environ.get("GIO") or GIO[ng.isoweekday()]).split(":")); gio=VN.replace(year=ng.year,month=ng.month,day=ng.day,hour=h,minute=p,second=0,microsecond=0)
if gio<VN+dt.timedelta(minutes=20): gio=VN+dt.timedelta(minutes=20)
due=(gio-dt.timedelta(hours=7)).strftime("%Y-%m-%dT%H:%M:%S.000Z"); kenh=[z.strip() for z in (os.environ.get("KENH") or "tiktok,youtube").split(",")]
M="mutation Dang($input: CreatePostInput!) { createPost(input: $input) { ... on PostActionSuccess { post { id dueAt } } ... on MutationError { message } } }"
C=[dict(id="thu-"+z,service=z,name=z) for z in kenh] if DRY else [c for o in goi("query { account { organizations { id } } }")["account"]["organizations"] for c in goi("query Kenh($o: OrganizationId!) { channels(input: { organizationId: $o }) { id name service } }",o=o["id"])["channels"]]
def goi_bai(I,s):
    try: return goi(M,input=I)["createPost"]
    except RuntimeError:
        if s!="tiktok": raise
        I["assets"]=[{"video":{"url":X["url"]}}]; return goi(M,input=I)["createPost"]
co=[c for c in C if c["service"].lower() in kenh]; hong=0
if not co: sys.exit("Buffer chưa nối kênh nào trong: "+", ".join(kenh))
for c in co:
    s=c["service"].lower()
    if X["dang"].get(s): print(s,"đã hẹn rồi, bỏ qua."); continue
    I=dict(text=X["mo_ta"],channelId=c["id"],schedulingType="notification" if s=="youtube" else "automatic",mode="customScheduled",dueAt=due,assets=[{"video":{"url":X["url"]}}])
    if s=="youtube": I["metadata"]={"youtube":{"title":re.sub(r"[<>]","",X["tua"])[:100],"categoryId":"27","madeForKids":False}}
    if s=="instagram": I["metadata"]={"instagram":{"type":"reel","shouldShareToFeed":True}}
    if s=="tiktok": I["assets"]=[{"video":{"url":X["url"],"metadata":{"thumbnailOffset":2200}}}]   # khung bìa: giây thứ 2, chữ đã hiện đủ
    if DRY: print(json.dumps(I,ensure_ascii=False,indent=1)); continue
    try:
        for lan in range(5):   # Buffer hay báo chưa đọc được video khi trang kho vừa lên: chờ rồi gọi lại
            r0=goi_bai(I,s)
            if r0.get("post") or "could not be read" not in str(r0.get("message")): break
            print("Buffer chưa đọc được video, thử lại",lan+1); time.sleep(30)
        r=r0
        if r.get("post"): X["dang"][s]=r["post"]["id"]; print(f"Đã hẹn {s} lúc {gio:%H:%M %d/%m}"+(" (điện thoại sẽ nhắc, bạn bấm đăng)" if s=="youtube" else ""))
        else: hong=1; print("Lỗi",s,":",r.get("message"))
    except RuntimeError as x: hong=1; print("Lỗi",s,":",x)
if not DRY: json.dump(S,open(SO,"w",encoding="utf-8"),ensure_ascii=False,indent=1)
sys.exit(hong)
