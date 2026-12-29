import json,time,urllib.request
u="https://histdatafeed.vps.com.vn/tradingview/history?symbol=FPT&resolution=1D&from=%d&to=%d"%(time.time()-420*86400,time.time())
for k in range(6):
    try:
        j=json.loads(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=30).read()); break
    except Exception as e: print("thu lai",e); time.sleep(8)
print("GIA",json.dumps({k:j[k][-260:] for k in "tohlcv"},separators=(",",":")))
