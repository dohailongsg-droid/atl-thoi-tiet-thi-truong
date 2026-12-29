import json,glob
for f in sorted(glob.glob('site/data/cb/*.json')):
    n=f.split('/')[-1][:-5]
    if n.startswith('_'): continue
    d=json.load(open(f)); g=d['dinh_gia']; m=g.get('v2') or {}
    print('MA',n,d.get('gia'),'rn',m.get('rn'),'hl',m.get('gia_tb'),'mos',m.get('mos'),'vm',m.get('vung_an_toan'),'kb',[k['gia'] for k in m.get('kich_ban',[])],'rnblk',g.get('rn'),'moc',m.get('moc_quy_toi'),'co',[k for k in ('nhay','luoi','ke_px','info','ep','rr','len_pct') if m.get(k) is not None])
    for t in d.get('nhan_xet',[]) :
        if 'kịch bản' in t: print('NX',n,t[:300])
import base64,gzip,os
o={}
for n in 'FPT VCB HPG'.split():
    o[n]=json.load(open(f'site/data/cb/{n}.json'))
b=base64.b64encode(gzip.compress(json.dumps(o,ensure_ascii=False,separators=(',',':')).encode())).decode()
for i in range(0,len(b),4000): print('B64',i//4000,b[i:i+4000])
