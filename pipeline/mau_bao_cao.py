"""mau_bao_cao.py — dựng PDF báo cáo tuần / tháng ATL từ bài viết dạng chữ (markdown).
Dùng: python3 mau_bao_cao.py bai.md ra.pdf [dd/mm/yyyy]
Bài: dòng 1 "Báo cáo tuần …" hoặc "Báo cáo tháng …"; dòng 2 "Nhận định …" / "Dự phóng …"; dòng "# …" là tiêu đề kết luận; đoạn đầu là đoạn mở.
Khối riêng, đóng bằng dòng ~~~ :
~~~so            mỗi dòng: tên | số | ghi chú (4 dòng)
~~~tytrong a;b;c mức thận trọng; mức đề xuất; mức tối đa
~~~duong Tiêu đề | đơn vị     dòng "nhãn: số; số", dòng đầu "#: tên 1; tên 2" nếu nhiều đường
~~~cot Tiêu đề | đơn vị       cột đứng, một số mỗi nhãn
~~~ngang Tiêu đề | đơn vị     thanh ngang, có số âm
~~~kichban       mỗi dòng: tên kịch bản | điều kiện | việc làm (3 dòng)
Hai biểu đồ liền nhau thì đứng cạnh nhau."""
import base64, html, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
NAVY,ACC,INK,MUT,LINE,SOFT='#14284B','#B4512B','#232B36','#6A7380','#D9DDE3','#F5F3EF'
_b=lambda p:base64.b64encode(open(p,'rb').read()).decode()
ff=''
for sub,rg in (('latin','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212'),('vietnamese','U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB')):
    for fam,tep in (('SSF','source-serif-4'),('ATLI','inter')):
        for w in (400,600):
            ff+=f"@font-face{{font-family:{fam};font-weight:{w};src:url(data:font/woff2;base64,{_b(os.path.join(HERE,'mau',f'{tep}-{sub}-{w}-normal.woff2'))}) format('woff2');unicode-range:{rg}}}"
LOGO='data:image/png;base64,'+_b(os.path.join(HERE,'..','site','logo-atl-full.png'))
CSS=ff+f'''
@page{{size:A4;margin:15mm 17mm 17mm}}*{{box-sizing:border-box}}
body{{font:400 9.6pt/1.52 ATLI,Inter,sans-serif;color:{INK};margin:0;font-feature-settings:"tnum"}}
.top{{display:flex;justify-content:space-between;align-items:center;padding-bottom:9px;border-bottom:1px solid {NAVY}}}
.top img{{height:34px}}.top div{{font-size:8.2pt;color:{MUT};text-align:right;line-height:1.45}}.top b{{color:{NAVY};font-weight:600}}
h1{{font:400 25pt/1.16 SSF,serif;color:{NAVY};margin:20px 0 7px;max-width:158mm}}
.sub{{font-size:9.6pt;color:{ACC};font-weight:600;margin:0 0 14px}}
.lead{{font:400 12.2pt/1.5 SSF,serif;color:{INK};margin:0 0 14px}}
.kpi{{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid {LINE};border-bottom:1px solid {LINE};margin:0 0 16px}}
.kpi div{{padding:10px 10px 9px 12px;border-left:1px solid {LINE}}}.kpi div:first-child{{border:0;padding-left:0}}
.kpi span{{display:block;font-size:7.8pt;color:{MUT}}}.kpi b{{display:block;font:400 19pt/1.25 SSF,serif;color:{NAVY}}}.kpi i{{font-style:normal;font-size:8pt;color:{INK}}}
h2{{font:600 13.6pt/1.3 SSF,serif;color:{NAVY};margin:19px 0 6px;break-after:avoid}}
p{{margin:0 0 7px}}ul{{margin:0 0 8px;padding-left:14px}}li{{margin:0 0 4px;padding-left:2px}}li::marker{{color:{ACC}}}
b{{font-weight:600}}
table{{width:100%;border-collapse:collapse;margin:6px 0 9px;font-size:9pt;break-inside:avoid}}
th{{text-align:left;font-weight:600;color:{NAVY};border-bottom:1px solid {NAVY};padding:5px 8px 5px 0;font-size:8.4pt}}
td{{border-bottom:1px solid {LINE};padding:5px 8px 5px 0;vertical-align:top}}td.s{{width:22px;font-weight:600}}
.ok{{color:{NAVY}}}.no{{color:{ACC}}}
.concl{{font:600 10.8pt/1.45 SSF,serif;color:{NAVY};margin:8px 0 4px}}
.two{{display:grid;grid-template-columns:1fr 1fr;gap:24px;break-inside:avoid;margin:8px 0 10px}}
.fig b{{display:block;font-size:9.2pt;color:{NAVY}}}.fig span{{font-size:7.8pt;color:{MUT}}}svg{{display:block;width:100%;height:auto;margin-top:5px}}svg text{{font-family:ATLI,Inter}}
.alloc{{background:{SOFT};padding:12px 15px 11px;margin:8px 0 10px;break-inside:avoid}}.bar{{position:relative;height:13px;background:#E4E1DA;margin:0 0 9px}}.bar i{{position:absolute;top:0;bottom:0}}
.alloc .g{{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}}.alloc .ky{{margin:7px 0 0;font-size:8.4pt;color:{MUT}}}.alloc .g div{{font-size:9pt}}.alloc .g b{{font:400 15pt/1.25 SSF,serif;color:{NAVY};display:block}}
.sc{{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin:8px 0 9px;break-inside:avoid}}.sc div{{border-top:2px solid {NAVY};padding-top:7px;font-size:9pt}}.sc span{{font-size:7.9pt;color:{MUT}}}.sc b{{display:block;font:600 11.2pt/1.35 SSF,serif;color:{NAVY};margin:1px 0 4px}}
.end{{margin-top:12px}}.disc{{margin-top:12px;break-inside:avoid;padding-top:7px;border-top:1px solid {LINE};font-size:7.8pt;color:{MUT}}}
'''
vn=lambda v,d=1:(f'{v:,.{d}f}').replace(',','_').replace('.',',').replace('_','.').replace('-','−')
def line(series,labels,W=330,H=150,dec=0,ticks=5):
    a=[x for s in series for x in s[1]];lo,hi=min(a),max(a);st=next(x for x in (.1,.2,.5,1,2,5,10,20,50,100,200,500,1000,2000,5000,1e4,2e4,5e4,1e5,1e6) if (hi-lo)/x<=4.2);lo=st*(lo//st);hi=st*-(-hi//st);nk=round((hi-lo)/st);L,R,T,B=24,58,8,18
    X=lambda i,n:L+(W-L-R)*i/(n-1);Y=lambda v:T+(H-T-B)*(hi-v)/(hi-lo);o=''
    for k in range(nk+1):
        y=T+(H-T-B)*k/nk;o+=f'<line x1="{L}" x2="{W-R}" y1="{y:.1f}" y2="{y:.1f}" stroke="{LINE}" stroke-width=".7"/><text x="0" y="{y+2.6:.1f}" font-size="7.4" fill="{MUT}">{vn(hi-st*k,0 if st>=1 else 1)}</text>'
    n=len(labels)
    for i in sorted({round(j*(n-1)/(ticks-1)) for j in range(ticks)}):
        o+=f'<text x="{X(i,n):.1f}" y="{H-4}" font-size="8" fill="{MUT}" text-anchor="{"start" if i==0 else "end" if i==n-1 else "middle"}">{labels[i]}</text>'
    for name,s,c in series:
        o+=f'<polyline fill="none" stroke="{c}" stroke-width="1.8" stroke-linejoin="round" points="{" ".join(f"{X(i,n):.1f},{Y(v):.1f}" for i,v in enumerate(s))}"/><circle cx="{X(n-1,n):.1f}" cy="{Y(s[-1]):.1f}" r="2.6" fill="{c}"/><text x="{W-R+6}" y="{Y(s[-1])+3:.1f}" font-size="9" font-weight="600" fill="{INK}">{vn(s[-1],dec)}</text>'
        if name:o+=f'<text x="{W-R+6}" y="{Y(s[-1])+13:.1f}" font-size="7.4" fill="{MUT}">{name}</text>'
    return f'<svg viewBox="0 0 {W} {H}">{o}</svg>'
def hbar(rows,W=330,rh=17,dec=1,unit=''):
    m=max(abs(v) for _,v in rows);neg=any(v<0 for _,v in rows);L=80;x0=L+((W-L)*.5 if neg else 0);sc=(W-L)*(.33 if neg else .78)/m;H=len(rows)*rh+4;o=''
    for i,(n,v) in enumerate(rows):
        y=i*rh+2;w=abs(v)*sc;x=x0 if v>=0 else x0-w;c=NAVY if v>=0 else ACC
        o+=f'<text x="0" y="{y+rh*.62:.1f}" font-size="8.6" fill="{INK}">{n}</text><rect x="{x:.1f}" y="{y+2}" width="{w:.1f}" height="{rh-6}" fill="{c}"/>'
        tx=x0+w+4 if v>=0 else x-4;o+=f'<text x="{tx:.1f}" y="{y+rh*.62:.1f}" font-size="8.4" fill="{INK}" text-anchor="{"start" if v>=0 else "end"}">{("+" if v>0 and neg else "")+vn(v,dec)}{unit}</text>'
    if neg:o+=f'<line x1="{x0}" x2="{x0}" y1="0" y2="{H}" stroke="{MUT}" stroke-width=".7"/>'
    return f'<svg viewBox="0 0 {W} {H}">{o}</svg>'
def vbar(rows,W=330,H=150,dec=0,hl=(-1,)):
    vs=[abs(v) for _,v in rows];m=max(vs);n=len(rows);st=W/n;o='';hl=[h%n for h in hl]
    for i,(l,v) in enumerate(rows):
        h=(H-34)*abs(v)/m;c=ACC if i in hl else NAVY;y=H-16-h
        o+=f'<rect x="{i*st+st*.18:.1f}" y="{y:.1f}" width="{st*.64:.1f}" height="{h:.1f}" fill="{c}"/><text x="{i*st+st/2:.1f}" y="{H-4}" font-size="8" fill="{MUT}" text-anchor="middle">{l}</text><text x="{i*st+st/2:.1f}" y="{y-4:.1f}" font-size="7.6" fill="{INK}" text-anchor="middle">{vn(abs(v)/(1000 if m>=1000 else 1),1)}</text>'
    return f'<svg viewBox="0 0 {W} {H}">{o}</svg>'
fig=lambda t,s,g:f'<div class="fig"><b>{t}</b><span>{s}</span>{g}</div>'

def alloc(a=30,m=40,b=50):
    vach=''.join(f'<span style="position:absolute;left:{x}%;transform:translateX(-50%);font-size:7.6pt;color:{MUT}">{x}%</span>' for x in (a,m,b))
    return f'''<div class="alloc"><div style="position:relative;height:18px">{vach}</div><div class="bar"><i style="left:0;width:{a}%;background:{NAVY}"></i><i style="left:{a}%;width:{b-a}%;background:{ACC};opacity:.55"></i><i style="left:calc({m}% - 1px);width:2.5px;top:-4px;bottom:-4px;background:{NAVY}"></i></div>
<div class="g"><div><b>{a}%</b>Thận trọng: ưu tiên giữ vốn.</div><div><b>Khoảng {m}%</b>Mức chúng tôi đề xuất.</div><div><b>Tối đa {b}%</b>Chấp nhận rủi ro cao.</div></div><p class="ky">Không vay ký quỹ ở cả ba mức.</p></div>'''
I=lambda t:re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',html.escape(t.strip(),quote=False))
def khoi(k,dau,D):
    D=[x.strip() for x in D if x.strip()];t,_,sub=dau.partition('|');t,sub=I(t),I(sub)
    if k=='so':return '<div class="kpi">'+''.join('<div><span>%s</span><b>%s</b><i>%s</i></div>'%tuple((([I(y) for y in x.split('|')]+['',''])[:3])) for x in D[:4])+'</div>'
    if k=='tytrong':return alloc(*[int(float(x)) for x in dau.split(';')[:3]])
    if k=='kichban':return '<div class="sc">'+''.join('<div><span>%s</span><b>%s</b>%s</div>'%tuple((([I(y) for y in x.split('|')]+['',''])[:3])) for x in D[:3])+'</div>'
    ten,P=[],[]
    for x in D:
        n,_,v=x.rpartition(':');v=[y.strip() for y in v.split(';')]
        if n.strip()=='#':ten=v
        else:P.append((html.escape(n.strip()),[float(y.replace('−','-')) for y in v]))
    if len(P)<2:return ''
    if k=='duong':
        n=len(P[0][1]);C=[NAVY] if n==1 else [ACC,NAVY,MUT];mx=max(abs(y) for _,v in P for y in v)
        g=line([(html.escape(ten[i]) if i<len(ten) else '',[v[i] for _,v in P],C[i]) for i in range(min(n,3))],[a for a,_ in P],H=124 if n==1 else 150,dec=0 if mx>=100 else 2)
    elif k=='ngang':g=hbar([(a,v[0]) for a,v in P],rh=18)
    else:
        rows=[(a,v[0]) for a,v in P];g=vbar(rows)
        if max(abs(v) for _,v in rows)>=1000:sub=sub.replace('tỷ đồng','nghìn tỷ đồng',1) if 'nghìn tỷ' not in sub else sub
    return '\x01'+fig(t,sub,g)+'\x02'
def than(van):
    L=van.replace('\r','').split('\n');o=[];i=0;mo=False;tua=''
    while i<len(L):
        s=L[i].strip();m=re.match(r'^~~~\s*(\w+)\s*(.*)$',s)
        if not s or re.match(r'^-{3,}$',s):i+=1;continue
        if m:
            i+=1;D=[]
            while i<len(L) and L[i].strip()!='~~~':D.append(L[i]);i+=1
            i+=1
            try:o.append(khoi(m[1],m[2],D))
            except Exception as x:print('Bỏ khối',m[1],type(x).__name__)
            continue
        if s.startswith('# ') and not tua:tua=I(s[2:]);i+=1;continue
        m=re.match(r'^(#{2,4})\s+(.+)$',s)
        if m:h=I(re.sub(r'^\d+\.\s*','',m[2].replace('**','')));o.append(f'<h2>{h}</h2>' if len(m[1])==2 else f'<p style="margin-top:9px;break-after:avoid"><b>{h}</b></p>');i+=1;mo=True;continue
        if s.startswith('|'):
            R=[]
            while i<len(L) and L[i].strip().startswith('|'):R.append([c.strip() for c in L[i].strip().strip('|').split('|')]);i+=1
            co=len(R)>1 and all(re.match(r'^:?-+:?$',c) for c in R[1]);h='<table>'
            if co:h+='<tr>'+''.join(f'<th>{I(c)}</th>' for c in R[0])+'</tr>';R=R[2:]
            td=lambda c:f'<td><span class="{"ok" if c[0]=="✓" else "no"}" style="font-weight:600;margin-right:7px">{c[0]}</span>{I(c[1:])}</td>' if c[:1] in '✓✗' and c else f'<td>{I(c)}</td>'
            o.append(h+''.join('<tr>'+''.join(td(c) for c in r)+'</tr>' for r in R)+'</table>');continue
        if re.match(r'^[-*•]\s+',s):
            U=[]
            while i<len(L) and re.match(r'^[-*•]\s+',L[i].strip()):U.append(I(re.sub(r'^[-*•]\s+','',L[i].strip())));i+=1
            o.append('<ul>'+''.join(f'<li>{x}</li>' for x in U)+'</ul>');continue
        P=[]
        while i<len(L) and L[i].strip() and not re.match(r'^(#{1,4}\s|\||~~~|[-*•]\s)',L[i].strip()):P.append(L[i].strip());i+=1
        t=' '.join(P);tr=re.sub(r'[*\s,.]','',t).lower()
        if tr in('gửicácbạn','trântrọng','atlinvestment','trântrọngatlinvestment') or tr.startswith('thôngtinchỉmangtínhthamkhảo'):continue
        if tua and not mo:o.append(f'<p class="lead">{I(t)}</p>');mo=True
        elif re.match(r'^\*\*[^*]+\*\*$',t):o.append(f'<p class="concl">{I(t[2:-2])}</p>')
        else:o.append(f'<p>{I(t)}</p>')
    h='\n'.join(o);h=re.sub(r'\x01(.*?)\x02\s*\x01(.*?)\x02',r'<div class="two">\1\2</div>',h,flags=re.S);h=re.sub(r'\x01(.*?)\x02',r'<div class="two">\1</div>',h,flags=re.S)
    return tua,h
def lam_pdf(van,ra,ngay='',chrome=None):
    from playwright.sync_api import sync_playwright
    D=van.replace('\r','').split('\n');k=[]
    while D and len(k)<2:
        s=re.sub(r'[*#]','',D[0]).strip()
        if s and k and not re.match(r'^(Nhận định|Dự phóng)',s):break
        D.pop(0)
        if s:k.append(s)
    kieu='Báo cáo tháng' if 'tháng' in k[0].lower() else 'Báo cáo tuần';phu=' · '.join(k);tua,b=than('\n'.join(D))
    dau=f'<h1>{tua or html.escape(k[0])}</h1><p class="sub">{html.escape(phu if tua else " · ".join(k[1:]))}</p>'
    h=f'<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>ATL {html.escape(phu)}</title><style>{CSS}</style></head><body><div class="top"><img src="{LOGO}"><div><b>{kieu}</b><br>{ngay}</div></div>{dau}{b}<div class="disc"><b style="color:{NAVY}">ATL Investment</b> trân trọng gửi các bạn. Thông tin chỉ mang tính tham khảo, không phải khuyến nghị đầu tư chính thức. Tỷ trọng phù hợp tuỳ vào khả năng chịu lỗ, thời gian đầu tư và tình hình tài chính của mỗi người.</div></body></html>'
    ft=f'<div style="width:100%;font:7.5px Inter,Arial,sans-serif;color:{MUT};padding:0 17mm;display:flex;justify-content:space-between"><span>ATL Investment · {kieu}</span><span class="pageNumber"></span></div>'
    with sync_playwright() as p:
        a={'executable_path':chrome,'args':['--no-sandbox']} if chrome else {}
        w=p.chromium.launch(**a);g=w.new_page();g.set_content(h);g.evaluate('document.fonts.ready');g.wait_for_timeout(300)
        g.pdf(path=ra,format='A4',print_background=True,display_header_footer=True,header_template='<span></span>',footer_template=ft,margin={'top':'15mm','bottom':'17mm','left':'17mm','right':'17mm'});w.close()
def bo_khoi(t):
    """Đổi các khối ~~~ thành chữ thường (cho tin Telegram); biểu đồ thì bỏ."""
    def r(m):
        k,dau,D=m[1],m[2].strip(),[[y.strip() for y in x.split('|')] for x in m[3].split('\n') if x.strip()]
        if k=='so':return '\n'.join(f'- {x[0]}: **{x[1]}**'+(f' ({x[2]})' if len(x)>2 and x[2] else '') for x in D if len(x)>1)+'\n'
        if k=='kichban':return '\n\n'.join(f'**{x[0]}: {x[1]}**\n{x[2]}' for x in D if len(x)>2)+'\n'
        if k=='tytrong':
            a=[x.strip() for x in dau.split(';')];return f'Thận trọng {a[0]}%, đề xuất khoảng {a[1]}%, chấp nhận rủi ro cao tối đa {a[2]}%. Không vay ký quỹ.\n' if len(a)>2 else ''
        return ''
    return re.sub(r'^~~~[ \t]*(\w+)[ \t]*(.*?)$\n(.*?)^~~~[ \t]*$\n?',r,t,flags=re.S|re.M)
if __name__=='__main__':
    lam_pdf(open(sys.argv[1],encoding='utf-8').read(),sys.argv[2],sys.argv[3] if len(sys.argv)>3 else '');print('Đã tạo',sys.argv[2])
