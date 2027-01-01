"""Mỗi ngày làm một video, không dùng AI. Chọn đề tài -> lấy số từ trang -> dựng -> cất vào kho (nhánh "video") -> ghi trang kho.
Môi trường: KHO (thư mục kho), LOAI (tu_dong|hoc|kiem_chung|doanh_nghiep|thi_truong), MA (mã cổ phiếu hoặc tên đề tài), SITE_URL, VIDEO_URL. Đã có video hôm nay thì thôi, trừ khi chọn LOAI."""
import datetime as dt, html, json, os, subprocess, sys, tempfile, time, urllib.request
H=os.path.dirname(os.path.abspath(__file__)); KHO=os.path.abspath(os.environ.get("KHO","kho_video")); WEB=os.environ.get("SITE_URL","https://atl-view-k7q2x.pages.dev").rstrip("/"); VID=os.environ.get("VIDEO_URL","https://atl-video-k7q2x.pages.dev").rstrip("/")
f=os.environ.get("ATL_FAKE_NOW"); NOW=dt.datetime.fromisoformat(f) if f else dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)+dt.timedelta(hours=7); NAY=NOW.date().isoformat()
LOAI=(os.environ.get("LOAI") or "tu_dong").strip(); MA=(os.environ.get("MA") or "").strip(); os.makedirs(KHO,exist_ok=True); SO=KHO+"/so.json"; S=json.load(open(SO,encoding="utf-8")) if os.path.exists(SO) else []
DANG=NOW.date()+dt.timedelta(days=1 if NOW.hour>=15 else 0); NGAY=DANG.isoformat()   # chạy buổi tối thì là video đăng ngày mai
if LOAI=="tu_dong" and any(x["ngay"]==NGAY and x.get("tu_dong") for x in S): print("Đã có video cho ngày",NGAY); sys.exit(0)
D=os.environ.get("VIDEO_DATA")
if not D:
    D=tempfile.mkdtemp()
    for t in "xep_hang co_ban bo_loc_ct nhiet_ke dinh_gia_thi_truong cau_truc_thi_truong ep_thi_truong vin_loai_tru lai_suat tien_cho".split():
        for k in range(3):
            try: b=urllib.request.urlopen(urllib.request.Request(f"{WEB}/data/{t}.json?t={int(time.time())}",headers={"User-Agent":"Mozilla/5.0","x-atl-may":os.environ.get("ATL_MAY","")}),timeout=60).read(); json.loads(b); open(f"{D}/{t}.json","wb").write(b); break
            except Exception as x: loi=type(x).__name__; time.sleep(3)
        else: print("Thiếu số liệu:",t,loi)
def moi():  # số liệu trang có phải của phiên gần đây không
    try: n=dt.date.fromisoformat(json.load(open(D+"/nhiet_ke.json"))[-1]["ngay"]); return (NOW.date()-n).days<=3
    except Exception: return False
def cu(loai,ngay): return {x["khoa"] for x in S if x["loai"]==loai and (NOW.date()-dt.date.fromisoformat(x["ngay"])).days<ngay}
MUA=dict(tet={1,2},thang_gieng={12,1},thang5={4,5},co_hon={8,9})  # câu theo mùa chỉ đăng đúng tháng
def ds_kc():
    A=["ve_bo","rsi","lo_song","cat_lo","dca","thu_hai"]; q=cu("kiem_chung",56)|({"thang_gieng"} if NOW.month==12 and NOW.day<20 or NOW.month==1 and NOW.day>12 else set()); return [k for k in [m for m,t in MUA.items() if NOW.month in t]+A if k not in q]
HOC="dong_roi_nghi nam_muoi dong_them cho_con lai_suat thue_mua vo_chong du_phong tang_giam the_tin_dung lai_kep ca_phe lua_dao mua_xe lam_phat da_dang luong_tang tha_noi quy_72 phi_quy".split()
def ds_hoc(): q=cu("hoc",49); return [k for k in (["thuong_tet"] if DANG.month in(1,2) else [])+HOC if k not in q]
def viec():
    if LOAI!="tu_dong":
        if LOAI=="doanh_nghiep": return [(LOAI,MA.upper())]
        return [(LOAI,MA)] if MA else [(LOAI,k) for k in (ds_kc() if LOAI=="kiem_chung" else ds_hoc() if LOAI=="hoc" else "vin cau_truc re no_vay tien_dat".split())]
    kc=[("kiem_chung",k) for k in ds_kc()]; dn=[("doanh_nghiep","")] if moi() else []; q=cu("thi_truong",28); tt=[("thi_truong",k) for k in "vin cau_truc re tien_dat no_vay".split() if k not in q] if moi() else []
    hoc=[("hoc",k) for k in ds_hoc()]   # thứ 2 kiểm chứng, thứ 4 thị trường, thứ 6 doanh nghiệp, cuối tuần học tài chính
    return {1:kc+hoc+dn,3:tt+dn+hoc,5:dn+tt+hoc}.get(DANG.isoweekday(),hoc+kc)
# thử nghiệm từ 30/12/2026: cứ 2 video thì 1 bản dài 45-60 giây (đề tài có kịch bản dài trong dai.py)
from dai import DAI
V=viec()
# chủ web thích kiểu bài "2 triệu một tháng" (30/12/2026): 5 bài mới chen vào trước mọi đề tài khác tới khi đăng hết, vẫn giữ xen kẽ bản dài
UT=[("hoc",k) for k in "dong_roi_nghi nam_muoi dong_them cho_con lai_suat".split() if k in ds_hoc()]
if LOAI=="tu_dong": V=UT+[x for x in V if x not in UT]
DAI_K=[("hoc",k) for k in DAI if k in ds_hoc()]
if LOAI=="tu_dong" and DAI_K and not (S and S[-1].get("dai")): V=[(l,k,1) for l,k in DAI_K]+V
elif LOAI=="hoc" and os.environ.get("DAI"): V=[("hoc",k,1) for l,k in V if k in DAI]
# loạt "3 thầy" (1/1/2027): đúng ngày trong tam_linh.LICH thì đi trước mọi đề tài; lỗi thì tự lùi về đề tài thường
from tam_linh import LICH as TL
if LOAI=="tu_dong" and NGAY in TL and not any(x["loai"]=="tam_linh" and x["khoa"]==TL[NGAY] for x in S): V=[("tam_linh",TL[NGAY])]+V
the=tempfile.mktemp(suffix=".json"); xong=None
for loai,k,*d in V:
    ra=tempfile.mktemp(suffix=".mp4"); env=dict(os.environ,THE=the,DAI="1" if d else "",BO=",".join(cu("doanh_nghiep",60)))
    lenh={"doanh_nghiep":["doanh_nghiep.py",D,os.path.join(H,"..","state"),ra]+([k] if k else []),"kiem_chung":["kiem_chung.py",H+"/kq.json",ra,k],"thi_truong":["thi_truong.py",D,ra,k],"hoc":["hoc.py",ra,k],"tam_linh":["tam_linh.py",ra,k]}[loai]
    print("::group::Thử",loai,k,"(dài)" if d else "",flush=True); r=subprocess.run([sys.executable,"-W","ignore",H+"/"+lenh[0]]+lenh[1:]+([ "--loi"] if os.environ.get("CHI_LOI") else []),env=env,stderr=subprocess.PIPE,text=True); print("\n".join(l for l in r.stderr.splitlines() if "csrc" not in l and "sample_rate" not in l and l.strip())[-1500:]); print("::endgroup::",flush=True)
    if r.returncode==0 and (os.path.exists(ra) and os.path.getsize(ra)>200000 or os.environ.get("CHI_LOI")): xong=(loai,ra); break
    print("Không làm được, chuyển đề tài khác.",flush=True)
if not xong: sys.exit("Hôm nay không đề tài nào đủ số liệu.")
T=json.load(open(the,encoding="utf-8")); loai,ra=xong; ten=f"{NGAY.replace('-','')}-{NOW:%H%M}-{loai.replace('_','')}-{T['khoa'].lower().replace('_','')}.mp4"
if os.environ.get("CHI_LOI"): print("Chọn:",loai,T["khoa"]); sys.exit(0)
import shutil; shutil.copy(ra,f"{KHO}/{ten}")
mt=f"{T['tua']}\n{T['hoi']}\n\n{T.get('nguon') or 'Thông tin tham khảo, không phải khuyến nghị đầu tư.'}\n{T['the']}"
S.append(dict(ngay=NGAY,tu_dong=LOAI=="tu_dong",loai=loai,khoa=T["khoa"],tua=T["tua"],mo_ta=mt,file=ten,url=f"{VID}/{ten}",dang={},dai=bool(d)))
giu=[x["file"] for x in S if x.get("file")][-20:]
for x in os.listdir(KHO):
    if x.endswith(".mp4") and x not in giu: os.remove(f"{KHO}/{x}")
json.dump(S,open(SO,"w",encoding="utf-8"),ensure_ascii=False,indent=1)
e=html.escape
the_=lambda x:f"<article><video src='{x['file']}' controls preload='metadata' playsinline></video><div><h2>{e(x['tua'])}</h2><p>{int(x['ngay'][8:])}/{int(x['ngay'][5:7])}/{x['ngay'][:4]}</p><textarea readonly rows=7>{e(x['mo_ta'])}</textarea><p class=n><a href='{x['file']}' download>Tải video</a><button onclick=\"navigator.clipboard.writeText(this.closest('div').querySelector('textarea').value);this.textContent='Đã chép'\">Chép mô tả</button></p></div></article>"
open(KHO+"/index.html","w",encoding="utf-8").write("""<!DOCTYPE html><html lang=vi><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><meta name=robots content=noindex><title>Kho video ATL</title><style>
body{margin:0;background:#f5efe3;color:#13263f;font:17px/1.5 system-ui,sans-serif}main{max-width:900px;margin:auto;padding:24px 18px}h1{font-size:28px;margin:0 0 20px}article{display:grid;grid-template-columns:240px 1fr;gap:22px;padding:22px 0;border-top:2px solid #dcd3c1}video{width:100%;border-radius:12px;background:#dcd3c1;aspect-ratio:9/16}h2{font-size:21px;margin:0;line-height:1.3}p{margin:6px 0;color:#5b6b80}textarea{width:100%;box-sizing:border-box;border:1px solid #cfc5b2;border-radius:8px;background:#fffaf0;color:inherit;font-family:inherit;font-size:15px;line-height:1.45;padding:10px}.n{display:flex;gap:10px;flex-wrap:wrap}.n a,.n button{border:0;border-radius:8px;padding:12px 18px;font-family:inherit;font-size:16px;font-weight:600;background:#13263f;color:#fff;text-decoration:none;cursor:pointer}.n button{background:#c2371f}@media(max-width:620px){article{grid-template-columns:1fr}video{max-width:280px}}</style><main><h1>Kho video ATL</h1>"""+"".join(the_(x) for x in S[::-1] if x["file"] in giu)+"</main></html>")
open(KHO+"/_headers","w").write("/*\n  X-Robots-Tag: noindex\n"); print("Đã cất:",ten)
