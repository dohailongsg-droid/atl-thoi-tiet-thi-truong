import json,sys
sys.path.insert(0,'pipeline')
import co_ban_v2 as c
c.tom_tat()
tt=json.load(open('site/data/cb/_tom_tat.json')); ls=json.load(open('site/data/cb/_dinh_gia_ls.json'))
for m in tt:
    r=ls[m][-1]; t=tt[m]
    print('KHOP',m,'ho so',t['bt'],t['hl'],'| bo loc',t['b2'],t['h2'],t['r2'],'| do thi',r[7],r[8],r[9],'|',r[:2],'OK' if (t['bt'],t['hl'])==(t['b2'],t['h2'])==(r[7],r[8]) else 'LECH')
