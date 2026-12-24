"""Giọng đọc Supertonic 3 (miễn phí, chạy trong máy) + máy nghe lại từng câu; sai chữ thì đọc lại, vẫn sai thì dừng, không xuất video sai số."""
import unicodedata, sherpa_onnx as s, numpy as np, glob, re, difflib, os
from so_chu import doc_chu
G=os.environ.get("KHO_GIONG","/home/claude/tts"); S=glob.glob(G+"/sherpa-onnx-supertonic-3*/")[0]; A=glob.glob(G+"/sherpa-onnx-zipformer-vi*/")[0]; f=lambda p:glob.glob(A+p)[0]
m=s.OfflineTtsModelConfig(num_threads=2); m.supertonic=s.OfflineTtsSupertonicModelConfig(duration_predictor=S+"duration_predictor.int8.onnx",text_encoder=S+"text_encoder.int8.onnx",vector_estimator=S+"vector_estimator.int8.onnx",vocoder=S+"vocoder.int8.onnx",tts_json=S+"tts.json",unicode_indexer=S+"unicode_indexer.bin",voice_style=S+"voice.bin")
MAY=s.OfflineTts(s.OfflineTtsConfig(model=m)); TAI=s.OfflineRecognizer.from_transducer(encoder=f("encoder*.onnx"),decoder=f("decoder*.onnx"),joiner=f("joiner*.onnx"),tokens=A+"tokens.txt",num_threads=2)
SO=set(unicodedata.normalize("NFC",w) for w in "không một hai ba bốn năm sáu bảy tám chín mười mươi mốt lăm trăm nghìn triệu tỷ phẩy".split())
def dau(w):  # đưa dấu thanh về cuối để "hoà" = "hòa"
    n=unicodedata.normalize("NFD",w); return "".join(c for c in n if c not in THANH)+"".join(c for c in n if c in THANH)
THANH="\u0300\u0301\u0303\u0309\u0323"
def tach(x): return [dau(w) for w in _tach(x)]
def _tach(x): return re.sub(r"[.,?!:;“”\"-]"," ",x.lower()).replace("ngàn","nghìn").replace("tỉ","tỷ").split()
SOD={dau(w) for w in SO}
KH=dau("không"); PH=dau("phẩy")
def chi_so(W): return [w for i,w in enumerate(W) if w in SOD and (w!=KH or PH in W[max(0,i-1):i+2])]   # "không" chỉ là số khi đứng cạnh "phẩy"
def doc(cau,giong,toc=1.85,san=.85):
    c=doc_chu(cau); goc=tach(c); ten=[(tach(doc_chu(t)),t.lower()) for t in re.findall(r'\b[A-Z][A-Z0-9]{2}\b',cau)]; hay=(0,None)
    for k in range(20):
        g=s.GenerationConfig(); g.sid=giong; g.speed=toc+(0,-.1,.1,-.2,-.3)[k%5]; g.num_steps=12+2*(k//5); g.extra={"lang":"vi"}
        r=MAY.generate(c,g); a=np.array(r.samples,dtype=np.float32); x=TAI.create_stream(); x.accept_waveform(r.sample_rate,np.concatenate([np.zeros(r.sample_rate//4,np.float32),a,np.zeros(r.sample_rate*7//10,np.float32)])); TAI.decode_stream(x); n=tach(x.result.text); dich=' '.join(goc)
        for d_,t_ in ten:
            if t_ in n: dich=dich.replace(' '.join(d_),t_)
        dich=dich.split()
        d=difflib.SequenceMatcher(None,dich,n).ratio(); so=chi_so(dich)==chi_so(n)
        if d>hay[0]: hay=(d,x.result.text)
        if so and d>=san: return a,r.sample_rate,d,k+1
    raise SystemExit("Giọng đọc không đạt câu: %s\n  nghe thành: %s"%(c,hay[1]))
