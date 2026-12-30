"""Nhạc nền "ra trận" tự tạo (không bản quyền): trống trận, đàn dây dồn nhịp, kèn đồng, cồng cuối."""
import numpy as np, wave
SR=44100
def tao(D=12.0, ra="nhac.wav", seed=1):
    n=int(SR*D); rng=np.random.default_rng(seed); L=np.zeros(n); B=60/100
    def them(s,x,v=1.0):
        i=int(s*SR)
        if 0<=i<n: x=x[:n-i]; L[i:i+len(x)]+=v*x
    def loc(x,fc):   # lọc thấp bằng FFT
        X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); return np.fft.irfft(X/(1+(f/fc)**4),len(x))
    def cua(f,d,h=14,lech=0.0):
        u=np.arange(int(d*SR))/SR; return sum(np.sin(2*np.pi*f*(1+lech)*k*u+rng.random()*6)/k for k in range(1,h) if f*k<8000)
    def trong(f=55,d=1.1,giam=5.5):
        u=np.arange(int(d*SR))/SR; than=np.sin(2*np.pi*(f*u+f*.9*(1-np.exp(-u*28))/28))*np.exp(-u*giam)
        da=loc(rng.standard_normal(len(u)),1400)*np.exp(-u*30); return than+da*1.6+.5*np.sin(2*np.pi*f*2.3*u)*np.exp(-u*12)
    def day(f,d):    # đàn dây kéo ngắn, mạnh
        x=cua(f,d,lech=-.004)+cua(f,d,lech=.004); u=np.arange(len(x))/SR; return loc(x,2600)*np.minimum(1,u/.012)*np.exp(-u*5)*np.minimum(1,(d-u)/.03)
    def ken(fs,d):   # kèn đồng phồng dần
        x=sum(cua(f,d,lech=l) for f in fs for l in (-.003,.003)); u=np.arange(len(x))/SR; e=np.minimum(1,u/.18)*(.65+.35*u/d)*np.minimum(1,(d-u)/.25); return loc(x,1500)*e
    Re,Sib,Do,La=(73.42,[146.8,220,293.7,349.2]),(58.27,[116.5,174.6,233.1,293.7]),(65.41,[130.8,196,261.6,329.6]),(55.0,[110,164.8,220,277.2])
    HA=[Re,Re,Sib,Do,La]; o=B*4
    for k in range(int(D/o)+1):
        t=k*o; goc,hop=HA[k%len(HA)]; manh=.55+.45*min(1,k/3)
        them(t,ken(hop,o+.1),.035*manh); them(t,cua(goc,o,6)*np.minimum(1,np.arange(int(o*SR))/SR/.05),.09)
        for j in range(16):   # nhịp dồn như vó ngựa
            f=hop[0] if j%4 else hop[1]; them(t+j*B/4,day(f,B/4+.05),(.13 if j%4==0 else .07)*manh)
        for p,v in ((0,1),(.75,.55),(1,.8),(2,1),(2.5,.5),(2.75,.6),(3,.9),(3.5,.7)): them(t+p*B,trong(),.55*v*manh)
        if k>=1:
            for p in (1,3): them(t+p*B,trong(110,.5,11),.3)
    cuoi=D-2.0
    for j in range(12): them(cuoi-1.2+j*.1,trong(80,.4,14),.12+.035*j)     # trống giục trước hồi kết
    i=int(cuoi*SR); L[i:]*=np.exp(-np.arange(n-i)/SR*3)
    u=np.arange(n-i)/SR
    them(cuoi,trong(45,2.0,2.2),1.0); them(cuoi,ken(Re[1],2.0),.07)
    them(cuoi,loc(rng.standard_normal(len(u)),5000)*np.exp(-u*1.8),.35)   # cồng
    u=np.arange(int(1.4*SR))/SR; ir=loc(rng.standard_normal(len(u)),3500)*np.exp(-u*4.2); ir/=np.sqrt((ir**2).sum())
    m=2**int(np.ceil(np.log2(n+len(ir)))); vang=np.fft.irfft(np.fft.rfft(L,m)*np.fft.rfft(ir,m),m)[:n]
    g=L+.33*vang; g/=np.abs(g).max(); g=np.tanh(1.8*g); t=np.arange(n)/SR; g*=np.minimum(1,t/.02)*np.minimum(1,(D-t)/.4)*.82
    with wave.open(ra,"w") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((g*32000).astype("<i2").tobytes())
