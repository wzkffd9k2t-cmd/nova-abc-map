import json, re, collections
rows=json.load(open('/tmp/abc/rows.json'))
SRC={}  # fy -> (rd url, page hint)
for r in rows:
    m=re.match(r'(\d{4})_(RD\d+)\.txt',r['src']); SRC[r['fy']]=f"https://rga.lis.virginia.gov/Published/{m.group(1)}/{m.group(2)}/PDF"
sel=[r for r in rows if r['district']=='Northern Virginia' or ('Stafford' in r['text'] and r['district']=='Fredericksburg')]
LOCPAT=r'\s*((City of )?(Alexandria|Falls Church|Fairfax|Manassas Park|Manassas|Herndon|Arlington|Loudoun|Prince William|Stafford|Falls Chruch)( City| Co\.| County)?)\s*$'
def split(text):
    t=re.sub(r'\s+',' ',text).strip()
    note=None
    m=re.search(r'\((closed|new|opened|relocat)[^)]*\)',t,re.I)
    if m: note=m.group(0); t=(t[:m.start()]+t[m.end():]).strip()
    m=re.search(LOCPAT,t)
    loc=m.group(1) if m else None
    addr=t[:m.start()].strip() if m else t
    return addr,loc,note
# fix merged store numbers ("1115 722 Union Mill Rd." = store 111, 5722 Union Mill Rd.)
for r in sel:
    if r['store'] is None:
        m=re.match(r'^(\d+)\s+(\d+)\s+(.*)$',r['text'])
        digits=m.group(1)+m.group(2)
        for k in (3,2,1):
            st=int(digits[:k]); rest=digits[k:]+' '+m.group(3)
            if any(x['store']==st and x['fy']!=r['fy'] and rest.split(' ')[0] in x['text'] for x in sel):
                r['store']=st; r['text']=rest; r['fixed']=True; break
        assert r['store'] is not None, r
for r in sel:
    r['addr'],r['loc'],r['note']=split(r['text'])
by=collections.defaultdict(list)
for r in sel: by[r['store']].append(r)
COLS=['gal','gross','tax','net','cogs','gp','exp','nsp','ga','anp','ror']
ents=[]
for st,rs in by.items():
    rs.sort(key=lambda r:r['fy'])
    # split on gaps (store number reused after a closure)
    runs=[[rs[0]]]
    for r in rs[1:]:
        if r['fy']-runs[-1][-1]['fy']>1: runs.append([r])
        else: runs[-1].append(r)
    for run in runs:
        years={}
        for r in run:
            v=r['vals']; d={c:(v[i] if i<len(v) else None) for i,c in enumerate(COLS)}
            d['addr']=r['addr']; d['loc']=r['loc']; d['note']=r['note']; d['flag']=r['closed_prefix'] or None
            d['src']=SRC[r['fy']]; d['line']=r['line']
            years[r['fy']]=d
        ents.append(dict(store=st,first=run[0]['fy'],last=run[-1]['fy'],years=years,district=run[-1]['district']))
for e in ents:
    print(e['store'],e['first'],e['last'],e['years'][e['last']]['addr'],'|',e['years'][e['last']]['loc'],'|',e['years'][e['last']]['note'] or '', '| addrs:',len({re.sub(r'[^0-9]','',y['addr'].split(' ')[0]) for y in e['years'].values()}))
json.dump(ents,open('/tmp/abc/ents.json','w'))
