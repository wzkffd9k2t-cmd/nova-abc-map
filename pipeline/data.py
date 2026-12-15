import json,re,collections
fin=json.load(open('final.json')); co=json.load(open('coords.json')); rows=json.load(open('rows.json'))
YEARS=list(range(2004,2026))
def key(a):
    a=a.lower(); hn=re.match(r'\s*(\d+)',a); hn=hn.group(1) if hn else ''
    w=[x for x in re.findall(r'[a-z]+',a) if x not in ('n','s','e','w','north','south','east','west','the','st','rd','dr','ave','blvd','plz','plaza','ctr','center')]
    return hn,(w[0][:5] if w else '')
SRC={}
import glob as _g
PAGES={}
for p in _g.glob('raw/20*.txt'):
    t=open(p,encoding='utf-8',errors='replace').read().split('\n'); acc=0; pl=[]
    for l in t: acc+=l.count('\f'); pl.append(acc+1)
    PAGES[p.split('/')[-1]]=pl
for r in rows: SRC[r['fy']]=r['src']
def url(src):
    if src.startswith("http"): return src
    m=re.match(r'(\d{4})_(RD\d+)',src); return f"https://rga.lis.virginia.gov/Published/{m.group(1)}/{m.group(2)}/PDF"
stores=[]
for e in fin['keep']:
    k=str(e['store']); ys=e['years']; c=co[k]
    spans=[]
    for y in sorted(ys,key=int):
        a=ys[y]['addr']
        if spans and key(spans[-1]['addr'])==key(a): spans[-1]['to']=int(y); spans[-1]['addr']=a
        elif spans and key(spans[-1]['addr'])[0]==key(a)[0] and key(a)[0]!='' and False: pass
        else: spans.append(dict(addr=a,frm=int(y),to=int(y)))
    evs=[dict(kind=x['kind'],date=x['date'],fy=x['fy'],report=x['report']) for x in e['events']]
    relo=[x for x in evs if 'relocation' in x['kind']]
    tempclosed=[x for x in evs if 'temporarily' in x['kind']]
    d=dict(id=e['store'],addr=ys['2025']['addr'],abcLoc=ys['2025']['loc'],juris=c['county_geo'],lat=round(c['lat'],6),lng=round(c['lng'],6),
           geo=c['method'],geoRef=c['ref'],spans=spans,events=evs,first=e['first'],
           relocated=len(spans)>1 or bool(relo),
           y={})
    for y in YEARS:
        r=ys.get(str(y))
        if not r: continue
        fn=[f for f in PAGES if f.startswith(str(y)+'_')][0]
        d['y'][y]=[r['gross'],r['gal'],r['tax'],r['net'],r['nsp'],r['anp'],r['exp'],r['ror'],PAGES[fn][r['line']-1]]
    stores.append(d)
# totals by jurisdiction from ALL rows incl. closed stores (NoVA district + Stafford)
sel=[r for r in rows if r['district']=='Northern Virginia' or ('Stafford' in r['text'] and r['district']=='Fredericksburg')]
tot=collections.defaultdict(float); cnt=collections.Counter(); stotal=collections.defaultdict(float)
for r in sel:
    tot[r['fy']]+=r['gross']; cnt[r['fy']]+=1
    if r['district']!='Northern Virginia': stotal[r['fy']]+=r['gross']
subt={}
import sys; sys.path.insert(0,'scripts'); import parse2,glob
for p in sorted(glob.glob('raw/20*.txt')):
    fy,_,gl=parse2.parse(p)
    g=[g for g in gl if g['name']=='Northern Virginia'][0]; subt[fy]=dict(gross=g['gross'],gal=g['gal'],src=url(p.split('/')[-1]),line=g['line'])
meta=dict(years=YEARS,src={y:url([f for f in PAGES if f.startswith(str(y)+'_')][0]) for y in YEARS},nova_subtotal=subt,all_rows_total={y:tot[y] for y in YEARS},stafford_total={y:stotal[y] for y in YEARS},rows_count={y:cnt[y] for y in YEARS},
          removed=[dict(id=e['store'],addr=e['years'][str(e['last'])]['addr'],first=e['first'],last=e['last'],note=e['years'][str(e['last'])]['note']) for e in fin['removed']])
json.dump(dict(stores=stores,meta=meta),open('abc_nova.json','w'),separators=(',',':'))
print(len(stores),sum(s['relocated'] for s in stores),'relocated')
for s in stores:
    if s['relocated']: print(s['id'],[ (x['addr'],x['frm'],x['to']) for x in s['spans']],[ (x['kind'],x['date']) for x in s['events'] if 'reloc' in x['kind'] or 'closed' in x['kind']])
import os; print(os.path.getsize('abc_nova.json'))
