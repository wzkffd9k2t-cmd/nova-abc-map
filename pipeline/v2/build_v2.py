import json,re,sys,math,collections,datetime
PAGE_SF=113
sys.path.insert(0,'.'); from curated import *
fin=json.load(open('../final.json')); co=json.load(open('../coords.json')); gold=json.load(open('geo_old.json'))
rows=json.load(open('../rows.json')); old=json.load(open('/home/user/abc-nova/data.json'))
CNTY={'Alexandria city':'City of Alexandria','Fairfax city':'City of Fairfax','Falls Church city':'City of Falls Church','Manassas city':'City of Manassas','Manassas Park city':'City of Manassas Park'}
def jur(n): return CNTY.get(n,n)
YEARS=list(range(2004,2026))
RD={y:old['meta']['src'][str(y)].split('/')[-2] for y in YEARS}
def rep(y): return f"{y}/{RD[y]}"
def fy_of(d):
    m,dd,yy=[int(x) for x in re.split(r'[-/]',d)]; yy=yy+2000 if yy<100 else yy
    return yy+1 if m>=7 else yy, f"{yy:04d}-{m:02d}-{dd:02d}"
OPEN={ # key: (date, report) from ABC store-activity tables
 '76':'12-02-03','73':'12-10-03','82':'02-16-04','81c':'02-23-04','84':'04-08-04','55':'11-01-04','64':'01-19-05','90':'03-02-05',
 '111':'09-06-05','367':'10-26-05','319':'12-09-05','215':'03-09-06','99':'04-10-06','45c':'06-01-06','49':'06-12-06',
 '54':'07-10-06','93':'07-24-06','210':'07-27-06','42':'10-02-06','78':'02-12-07','131':'04-17-07',
 '33':'09-24-07','39':'10-22-07','41':'02-25-08','40':'07-01-08','35':'08-28-08','36':'07-08-09','378':'6-1-12',
 '94':'02-05-13','375':'04-17-13','388c':'8-15-14','397':'2-10-16','393':'12-18-15','416c':'10-28-16','421':'11-14-17','380':'12-19-17',
 '418':'8-10-17','424':'7-9-18','412':'7-12-18','425':'1-21-19','119':'7-22-19','419':'9-23-19','438':'11-3-19','45':'11-25-19',
 '443':'7-7-20','439':'1-7-21','81':'4-5-21','406':'7-21-21','523':'02-26-23','530':'2-26-24','529':'4-18-24','531':'9-12-24'}
POPUP={'445c','449c','952c','953c'}
# entity keys
ents=[]
for grp in ('keep','removed'):
    for e in fin[grp]:
        k=str(e['store'])+('c' if grp=='removed' else ''); ents.append((k,grp,e))
rowidx={(r['fy'],r['line']):r for r in rows}
import glob
PAGES={}
for p in glob.glob('../raw/20*.txt'):
    t=open(p,encoding='utf-8',errors='replace').read().split('\n'); acc=0; pl=[]
    for l in t: acc+=l.count('\f'); pl.append(acc+1)
    PAGES[int(p.split('/')[-1][:4])]=pl
locs=[]; 
def addloc(a,c,lat,lng,g,ref,j,k):
    locs.append(dict(a=a,c=c,lat=None if lat is None else round(lat,6),lng=None if lng is None else round(lng,6),g=g,r=ref,j=j,k=k)); return len(locs)-1
def gget(a,c):
    r=gold.get(f"{a}, {c}, VA")
    return r[0] if isinstance(r,list) and r else None
MANUAL={ # geocodes not matched by Census; method noted
 ('12631 Galveston Ct','Woodbridge'):None,
 ('12950 Highland Crossing Dr','Herndon'):None,
 ('560 Celebrate Virginia Pkwy','Fredericksburg'):(38.3588578,-77.5178383,'approx','Celebrate Virginia Pkwy street (OSM); building not geocodable','Stafford County'),
 ('13586 Jefferson Davis Hwy','Woodbridge'):None,
 ('Barcroft Plaza Shopping Center','Falls Church'):None,
 ('8966 Burke Lake Rd.','Fairfax Station'):(38.8083281,-77.2543651,'osm_addr','8966 Burke Lake Road (OSM address)','Fairfax County'),
 ('44110 Ashburn Village Blvd.','Ashburn'):(39.0254169,-77.4773275,'approx','Ashburn Village Blvd street (OSM); building not geocodable','Loudoun County'),
}
stores=[]; byk={}
ROWS_SUM=collections.defaultdict(float)
for k,grp,e in ents:
    num=e['store']; ys=e['years']; last=max(int(y) for y in ys); first=min(int(y) for y in ys)
    oldrec=next((s for s in old['stores'] if s['id']==num),None) if grp=='keep' else None
    s=dict(id=num,key=k,status='popup' if k in POPUP else ('open' if grp=='keep' else 'closed'),first=first,last=last,y={},L={},F={},dist={},moves=[],events=[])
    for y in YEARS:
        r=ys.get(str(y))
        if not r: continue
        rr=rowidx.get((y,r['line'])); s['dist'][y]='N' if (rr and rr['district']=='Northern Virginia') else 'F'
        pg=PAGES[y][r['line']-1]
        if oldrec and str(y) in oldrec['y']: assert oldrec['y'][str(y)][8]==pg
        s['y'][y]=[r['gross'],r['gal'],r['tax'],r['net'],r['nsp'],r['anp'],r['exp'],r['ror'],pg,r['line']]
        ROWS_SUM[y]+=r['gross'] or 0
    # locations
    mv=[m for m in MOVES if m[0]==k]
    if oldrec:
        cur=dict(lat=oldrec['lat'],lng=oldrec['lng'],g=oldrec['geo'],r=oldrec['geoRef'],j=oldrec['juris'])
        curaddr=oldrec['addr']
    else:
        la=ys[str(last)]['addr'].rstrip(','); city=CLOSED_CITY[k]
        gg=gget(la,city); man=MANUAL.get((la,city))
        if gg: cur=dict(lat=gg['lat'],lng=gg['lng'],g='census',r=gg['ref'],j=jur(gg['county']))
        elif man: cur=dict(lat=man[0],lng=man[1],g=man[2],r=man[3],j=man[4])
        else: cur=dict(lat=None,lng=None,g='none',r='not geocodable ('+la+')',j=None)
        curaddr=la
    segs=[]  # (fromFY, locidx)
    if not mv:
        segs=[(first,addloc(curaddr,None,cur['lat'],cur['lng'],cur['g'],cur['r'],cur['j'],k))]
    else:
        mv=sorted(mv,key=lambda m:m[1])
        # first location = old addr of first move
        m0=mv[0]; g0=gget(m0[4],m0[6]) ; man=MANUAL.get((m0[4],m0[6]),'x')
        def mk(a,c):
            g=gget(a,c); man=MANUAL.get((a,c),'x')
            if g: return addloc(a,c,g['lat'],g['lng'],'census',g['ref'],jur(g['county']),k)
            if man not in ('x',None): return addloc(a,c,man[0],man[1],man[2],man[3],man[4],k)
            return addloc(a,c,None,None,'none','not geocodable',None,k)
        segs.append((first,mk(m0[4],m0[6])))
        for i,m in enumerate(mv):
            last_move=(i==len(mv)-1)
            if last_move and grp=='keep':
                li=addloc(curaddr,m[7],cur['lat'],cur['lng'],cur['g'],cur['r'],cur['j'],k)
            else: li=mk(m[5],m[7])
            segs.append((m[1],li))
            s['moves'].append(dict(fy=m[1],closed=m[2],opened=m[3],frm=m[4],to=m[5],basis=m[8],report=m[9]))
    split={m[1] for m in mv}
    for y in s['y']:
        li=[l for f,l in segs if f<=y][-1]
        if y in split:
            prev=[l for f,l in segs if f<y][-1] if [l for f,l in segs if f<y] else li
            s['L'][y]=-1; s['F'][y]=s['F'].get(y,'')+('r' if any(m[1]==y and m[8]=='abc' for m in mv) else 'u')
            s.setdefault('S',{})[y]=[prev,li]
        else: s['L'][y]=li
    # opening
    od=OPEN.get(k)
    if od:
        fy,iso=fy_of(od); s['opened']=dict(date=iso,fy=fy)
        if fy in s['y']: s['F'][fy]=s['F'].get(fy,'')+'o'
        s['events'].append(dict(kind='opened',date=iso,fy=fy))
    elif first>2004 and k not in POPUP:
        s['F'][first]=s['F'].get(first,'')+'i'; s['opened']=dict(date=None,fy=first,inferred=True)
    if k in POPUP:
        for y in s['y']: s['F'][y]=s['F'].get(y,'')+'p'
    for c in CLOSURES:
        if c[0]!=k: continue
        fy,iso=fy_of(c[3]); s['events'].append(dict(kind=c[2],date=iso,fy=fy,report=c[4]))
        if fy in s['y']: s['F'][fy]=s['F'].get(fy,'')+('c' if c[2]=='closed' else 't')
        if c[2]=='closed': s['closed']=dict(date=iso,fy=fy,report=c[4])
    if grp=='removed' and 'closed' not in s and k not in POPUP:
        s['F'][last]=s['F'].get(last,'')+'c'; s['closed']=dict(date=None,fy=last,inferred=True)
    for m in s['moves']:
        for kind,d in (('closed for relocation',m['closed']),('reopened at new location',m['opened'])):
            if d: fy,iso=fy_of(d); s['events'].append(dict(kind=kind,date=iso,fy=fy,report=m['report']))
    for y,v in s['y'].items():
        if not v[0]: s['F'][y]=s['F'].get(y,'')+'z'
    # 273: FY2006 missing (temporarily closed); FY2007 reopened
    if k=='273': s['F'][2007]=s['F'].get(2007,'')+'o'
    s['events'].sort(key=lambda x:(x['date'] or '9'))
    # legacy fields
    L=locs[segs[-1][1]]
    s.update(addr=L['a'],abcLoc=ys[str(last)]['loc'],juris=L['j'],lat=L['lat'],lng=L['lng'],geo=L['g'],geoRef=L['r'],relocated=bool(s['moves']))
    s['F']={y:''.join(sorted(set(f))) for y,f in s['F'].items() if f}
    stores.append(s); byk[k]=s
# CHECK resolutions
for k,(g,r) in {'378':('census+osm','2940 Columbia Pike: Census and OSM house-number match agree'),'61':('census','22360 Sterling Blvd: Census exact match (re-run Dec 15 2026)')}.items():
    s=byk[k]; s['geo']=g; s['geoRef']=r; locs[s['L'][2025]]['g']=g; locs[s['L'][2025]]['r']=r
byk['183']['geo']='approx'; byk['183']['geoRef']='OSM "Virginia ABC" POI on Warrenton Rd; 9 Village Center Dr not geocodable, may be stale'
locs[byk['183']['L'][2025]].update(g='approx',r=byk['183']['geoRef'])
meta=old['meta']; meta['v']=2; meta['entity_rows_total']={y:ROWS_SUM[y] for y in YEARS}
meta['flags']={'o':'Opened during FY (partial year)','c':'Closed during FY (partial year)','r':'Relocated during FY (split year, ABC record)','u':'Address changed with no ABC relocation record','t':'Temporarily closed during FY','z':'No sales reported','i':'Opening date not published (first FY in data)','p':'Pop-up store'}
meta['rd']=RD
out=dict(stores=stores,locs=locs,meta=meta)
json.dump(out,open('data_v2.json','w'),separators=(',',':'))
print(len(stores),len(locs),collections.Counter(s['status'] for s in stores))
for y in YEARS: print(y, round(ROWS_SUM[y]), round(meta['all_rows_total'][str(y)]), round(ROWS_SUM[y]-meta['all_rows_total'][str(y)]))
print('nogeo',[ (l['k'],l['a']) for l in locs if l['lat'] is None])
# ---- Lease records (ABC Board materials). Values read from the documents' text; never estimated.
FEB='https://www.abc.virginia.gov/library/about/pdfs/board-meetings-2025-2026/20250219-board-meeting-materials.pdf?rev=875f87a52c94417b9b9db07b65f2f9d4&hash=A0C71C92F76F199380BB5F3D28548DA5'
APR='https://www.abc.virginia.gov/library/about/pdfs/board-meetings-2025-2026/20250430-chief-reports-to-board.pdf?rev=ab4b6d698c474e5fb2a53e3ff40e7e9b&hash=7C8521F5AB39CF0744C77922D7F99B04'
MAR='https://www.abc.virginia.gov/library/about/pdfs/board-meetings-2025-2026/20250326-board-meeting-materials.pdf?rev=1d245a6046174523ac91b08187769366&hash=EAD6C860E994A04C155F03CE91CFBC9E'
FEBDOC=dict(doc='Virginia ABC Board of Directors, Feb 19, 2025 Board Meeting materials: Real Estate Committee Recommendations, January 2025',url=FEB)
APRDOC=dict(doc='Virginia ABC, Reports from Chiefs to the Board, Apr 30, 2025 (CEO Report)',url=APR)
APPR=dict(approval='2025-02-19',approvalSrc='Board approved REC recommendations 4-0 on Feb 19, 2025 (minutes in Mar 26, 2025 Board materials, p.6)',approvalUrl=MAR)
def L(**k):
    base=dict(store=None,center=None,address=None,sf=None,rate=None,baseRent=None,esc=None,term=None,commence=None,expire=None,options=None,ti=None,
              type=None,space='retail',status=None,recVote=None,approval=None,doc=None,url=None,page=None,conf=None,note=None,prior=None)
    base.update(k)
    if base['sf'] and base['rate']: base['baseRent']=round(base['sf']*base['rate'])
    base['pageLabel']=('slide ' if base['url']==FEB else 'p.')+str(base['page'])
    return base
LEASES=[
 L(store=248,center=None,address='4709-B Langston Blvd, Arlington',sf=5386,rate=42.51,esc='CONFLICT: see note',term='5 years',type='Renewal',status='Executed (signed by CEO)',
   recVote='2024-09-10',approval='2024-10-03; 2025-02-19',page=65,conf='medium',**APRDOC,
   note='Apr 30, 2025 "Leases Signed by CEO" lists 2.5% annual escalations. The Feb 19, 2025 REC slide (slide 10) says rate is flat from previous term and that the REC agreed to the landlord request to omit the 2.5% escalations. Sources conflict; escalation not resolved.'),
 L(store=248,address='4709-B Langston Blvd, Arlington',sf=5386,rate=42.51,esc='Disputed (2.5% listed, note says omitted)',term='5 years',type='Renewal',status='Board approved',
   page=10,conf='medium',note='Coordinate with expiration of #319 (Lee Harrison Shopping Center). Previous Board recommendation Sept 2024.',**FEBDOC,**APPR),
 L(store=523,center='Great Falls Center',address=None,sf=2089,rate=39.26,esc='2% annual',term='5 years',type='Option exercised',status='Executed (option)',recVote='2025-02-26',page=64,conf='medium',**APRDOC),
 L(store=397,center=None,address='Alexandria (warehouse)',sf=8731,rate=20.00,esc='3.5% annual',term='5 years',type='Warehouse lease',space='warehouse',status='Executed (signed by CEO)',recVote='2025-03-14',approval='2025-03-19',page=65,conf='medium',
   note='Warehouse space listed under #397. Not retail selling space; excluded from sales/SF and rent/sales.',**APRDOC),
 L(store=94,center='Brambleton Town Center',sf=4916,rate=40.00,esc='3% annual',term='7 years',options='Two 5-year options at 3% annual escalations',type='Relocation (alternate location in center)',status='Board approved',page=8,conf='medium',
   prior='Nov 2023 renewal proposal: 2,724 SF at $31.70/SF, 2% escalations, 5 years; REC voted to relocate to larger space instead.',note='New premises; not the space that produced historical sales. Not used for sales/SF.',**FEBDOC,**APPR),
 L(store=40,center='Dulles 28 Centre',sf=3158,rate=44.17,esc='None',term='3 years',options='Three 3-year options at $46.82, $49.63, $52.61/SF',type='Renewal',status='Board approved',page=9,conf='medium',note='Rate is a 2% increase from previous term.',**FEBDOC,**APPR),
 L(store=170,center='Elden Street Marketplace',sf=2850,rate=46.00,esc='3% annual',term='5 years',type='Renewal',status='Board approved',page=9,conf='medium',note='Rate is a 3% increase from previous term.',**FEBDOC,**APPR),
 L(store=212,center='Tower Square Shopping Center',sf=3750,rate=36.00,esc='2% annual',term='5 years',type='Renewal',status='Board approved',page=10,conf='medium',note='Rate is an 11% increase from previous term.',**FEBDOC,**APPR),
 L(store=228,center='Belle View Shopping Center',sf=3250,rate=34.74,esc='3% annual',term='5 years',options='One 5-year option at 3% annual escalations',type='Renewal',status='Board approved',page=10,conf='medium',note='Rate is a 3% increase from previous term.',**FEBDOC,**APPR),
 L(store=301,center='The Glen Shopping Center',sf=3013,rate=31.00,esc='2% annual',term='5 years',type='Renewal',status='Board approved',page=10,conf='medium',note='Rate is a 2% increase from previous term.',**FEBDOC,**APPR),
]
out['leases']=LEASES
meta['lease_docs']=[dict(doc=FEBDOC['doc'],url=FEB,read='NoVA items extracted'),dict(doc=APRDOC['doc'],url=APR,read='NoVA items extracted'),dict(doc='Virginia ABC Board of Directors, Mar 26, 2025 Board Meeting materials',url=MAR,read='No NoVA lease items; used for Feb 19 approval record')]
meta['state_sf']=dict(fy=2025,sf=1250379,salesPerSf=1154.64,src='https://rga.lis.virginia.gov/Published/2025/RD985/PDF',page=PAGE_SF,label='Statewide store square footage and average sales per SF (all ABC stores)')
json.dump(out,open('data_v2.json','w'),separators=(',',':'))
import os; print('size',os.path.getsize('data_v2.json'))
