import json,re,datetime
ents=json.load(open('ents.json')); ev=json.load(open('events.json'))
# merge 273 temp-closure runs
r273=[e for e in ents if e['store']==273]
if len(r273)==2:
    a,b=sorted(r273,key=lambda e:e['first']); a['years'].update(b['years']); a['last']=b['last']; ents.remove(b)
def fy_of(d):
    m=re.match(r'^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$',d or '')
    if not m: return None
    mo,y=int(m.group(1)),int(m.group(3)); y=y+2000 if y<100 else y
    return y+1 if mo>=7 else y
keep=[];removed=[]
for e in ents:
    ys={int(k):v for k,v in e['years'].items()}; e['years']=ys
    e['events']=[]
    for x in ev:
        if x['store']!=e['store']: continue
        f=fy_of(x['d2']) or fy_of(x['d1'])
        if f is None or not (e['first']-1<=f<=e['last']+1): continue
        x=dict(x); x['fy']=f; x['date']=x['d2'] if fy_of(x['d2']) else x['d1']; e['events'].append(x)
    last=ys[e['last']]
    closed = e['last']<2025 or (last['note'] and 'closed' in last['note'].lower())
    (removed if closed else keep).append(e)
print('keep',len(keep),'removed',len(removed))
for e in removed: print('  removed',e['store'],e['first'],e['last'],e['years'][e['last']]['addr'],e['years'][e['last']]['note'])
json.dump(dict(keep=keep,removed=removed),open('final.json','w'),default=str)
