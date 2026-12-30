"""Bộ dựng chung: nhận kịch bản (danh sách cảnh + câu đọc Việt/Anh) -> video dọc có giọng đọc, phụ đề. Không dùng AI viết lời."""
import os, json, subprocess, shutil, wave, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from playwright.sync_api import sync_playwright
import giong
H=os.path.dirname(os.path.abspath(__file__)); FPS=30
NHANH=1.1   # đọc xong mới tăng tốc, giữ nguyên cao độ: nhanh hơn mà không rớt chữ
def nhanh(a,sr):
    r=subprocess.run(["ffmpeg","-loglevel","error","-f","f32le","-ar",str(sr),"-ac","1","-i","-","-af",f"atempo={NHANH}","-f","f32le","-"],input=a.astype(np.float32).tobytes(),stdout=subprocess.PIPE,check=True)
    return np.frombuffer(r.stdout,dtype=np.float32).copy()
def dung(R, ra, thu=False, ai=6):
    d0=R["canh"][0]   # ảnh bìa nền đậm, đổi xen kẽ xanh đen và đỏ để lướt kênh không giống nhau
    if d0["k"] in ("bia","cau","so","phan"): d0.setdefault("toi",1+sum(map(ord,str(d0.get("td",""))))%2)
    T=H+"/tam"; shutil.rmtree(T,ignore_errors=True); os.makedirs(T); SR=44100; A=[]; z=0.
    for c in R["canh"]:
        t=.35 if c is not R["canh"][0] else .15
        for q in c["cau"]:
            a,SR,d,lan=giong.doc(q.get("doc",q["vi"]),c.get("ai",ai)); print("  %.2f lần %d  %s"%(d,lan,q["vi"]),flush=True); a=a/max(.01,np.abs(a).max())*.85
            a=nhanh(a,SR); k=np.flatnonzero(np.abs(a)>.012); a=a[max(0,k[0]-300):k[-1]+1500]
            q["t"]=round(t,3); A.append((z+t,a)); t+=len(a)/SR+.2
        c["dai"]=round((t+(.25 if c is not R["canh"][-1] else 1.6))*FPS)/FPS; z+=c["dai"]
    print("tong %.1f giay"%z); g=np.zeros(int(z*SR)+SR)
    for s,a in A: i=int(s*SR); g[i:i+len(a)]+=a
    g=g[:int(z*SR)]; n=len(g); t=np.arange(n)/SR; m=np.zeros(n); HA=[(110,164.8,220,261.6),(87.3,174.6,220,261.6),(130.8,196,246.9,329.6),(98,146.8,196,246.9)]; L=60/84*4
    for k in range(int(z/L)+1):
        s=int(k*L*SR); d=min(n-s,int(L*1.1*SR))
        if d<=0: break
        u=np.arange(d)/SR; e=np.minimum(1,u/.5)*np.minimum(1,(d/SR-u)/.5)
        for f in HA[k%4]: m[s:s+d]+=e*np.sin(2*np.pi*f*u)
    m*=np.minimum(1,t/.6)*np.minimum(1,(t[-1]-t)/1.5)/np.abs(m).max()*.075; g=np.clip(g+m,-1,1)
    with wave.open(T+"/n.wav","w") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((g*32000).astype("<i2").tobytes())
    open(T+"/v.html","w",encoding="utf-8").write(open(H+"/khung.html",encoding="utf-8").read().replace("/*DATA*/null",json.dumps(R,ensure_ascii=False))); shutil.copy(H+"/logo.png",T); shutil.copytree(H+"/phong",T+"/phong"); json.dump(R,open(T+"/kb.json","w"),ensure_ascii=False,indent=1)
    N=len(R["canh"])
    def quay(C):
        with sync_playwright() as p:
            k={"executable_path":os.environ["CHROME"]} if os.environ.get("CHROME") else {}
            b=p.chromium.launch(args=["--no-sandbox"],**k); g=b.new_page(viewport={"width":1080,"height":1920}); g.goto("file://"+T+"/v.html"); g.evaluate("Promise.all([...document.fonts].map(f=>f.load()))"); g.wait_for_timeout(200)
            for c in C:
                D=R["canh"][c]["dai"]
                if thu: g.evaluate("([c,t])=>toi(c,t)",[c,D-.5]); g.screenshot(path=f"{T}/thu_{c}.jpg",type="jpeg",quality=80); continue
                o=f"{T}/c{c}.tam.mp4"; f=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","image2pipe","-c:v","mjpeg","-framerate",str(FPS),"-i","-","-vf","scale=out_color_matrix=bt709:out_range=tv,format=yuv420p","-c:v","libx264","-crf","18","-preset","veryfast","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709",o],stdin=subprocess.PIPE)
                for i in range(round(D*FPS)): g.evaluate("([c,t])=>toi(c,t)",[c,i/FPS]); f.stdin.write(g.screenshot(type="jpeg",quality=92))
                f.stdin.close(); assert f.wait()==0; os.rename(o,f"{T}/c{c}.mp4")
            b.close()
    with ThreadPoolExecutor(2) as x: list(x.map(quay,(range(0,N,2),range(1,N,2))))
    if thu: return
    open(T+"/ds.txt","w").write("".join(f"file c{c}.mp4\n" for c in range(N)))
    subprocess.check_call(["ffmpeg","-y","-loglevel","error","-f","concat","-i",T+"/ds.txt","-i",T+"/n.wav","-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","128k","-af","loudnorm=I=-15:TP=-1.5","-movflags","+faststart",ra])
