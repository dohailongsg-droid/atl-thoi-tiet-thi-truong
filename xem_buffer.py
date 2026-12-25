# Chỉ đọc: tình trạng kênh và bài trên Buffer, không đăng gì
import sys,json; sys.path.insert(0,'pipeline/video')
from chu import goi
def t(f,*a,**k):
    try: return f(*a,**k)
    except Exception as x: print('LOI',str(x)[:300]); return None
f=t(goi,'{ __type(name:"Channel"){ fields { name type{name kind ofType{name kind}} } } p:__type(name:"Post"){ fields { name type{name kind ofType{name kind}} } } }')
def ok(z): return [x['name'] for x in z['fields'] if (x['type']['ofType'] or x['type'])['kind'] in('SCALAR','ENUM')] if z else []
C=ok(f['__type']) if f else ['id','name','service']; P=ok(f['p']) if f else ['id','dueAt','status']
C=[x for x in C if x in('id','name','service','type','isDisconnected','isLocked','isQueuePaused')]; P=[x for x in P if x in('id','status','dueAt','sentAt','channelService','externalLink')]
for o in goi('query { account { organizations { id } } }')['account']['organizations']:
    for c in goi('query K($o: OrganizationId!){ channels(input:{organizationId:$o}){ '+' '.join(C)+' } }',o=o['id'])['channels']: print('KENH',{k:v for k,v in c.items() if k!='id'})
    r=t(goi,'query B($o: OrganizationId!){ posts(first:15,input:{organizationId:$o}){ edges{ node{ '+' '.join(P)+' error{ message } } } } }',o=o['id'])
    for e in (r or {'posts':{'edges':[]}})['posts']['edges']: print('BAI',e['node'])
