import json,csv,re,math
osm=json.load(open('nom_abc.json'))
geo={r[0]:r for r in csv.reader(open('geo_out.csv'))}
batch={r[0]:r for r in csv.reader(open('batch.csv'))}
nom=json.load(open('nom.json'))
def hav(a,b,c,d):
    R=3958.8;p=math.radians
    x=math.sin(p(c-a)/2)**2+math.cos(p(a))*math.cos(p(c))*math.sin(p(d-b)/2)**2
    return 2*R*math.asin(math.sqrt(x))
STOP={'st','rd','dr','ave','blvd','plz','plaza','ctr','center','hwy','pike','pk','ln','way','sq','square','squ','north','south','east','west','n','s','e','w','ne','se','the','shopping','turnpike','crl','circle','pkwy','parkway','court','ct'}
def words(a): return {w for w in re.findall(r'[a-z]+',a.lower()) if w not in STOP and len(w)>2}
res={}
for k,b in batch.items():
    addr=b[1]; hn=re.match(r'(\d+)',addr).group(1); ws=words(addr)
    g=geo[k]; cen=None
    if g[2]=='Match':
        lon,lat=map(float,g[5].split(',')); cen=(lat,lon,g[3],g[4])
    cands=[]
    for o in osm:
        dn=o['display_name']; la,lo=float(o['lat']),float(o['lon'])
        hnm=re.search(r'Virginia ABC, '+hn+r',',dn) is not None
        wm=len(ws & words(dn))
        d=hav(cen[0],cen[1],la,lo) if cen else None
        cands.append((hnm,wm,d,la,lo,dn))
    byaddr=[c for c in cands if c[0] and c[1]>0]
    near=sorted([c for c in cands if c[2] is not None and c[2]<0.35],key=lambda c:c[2])
    res[k]=dict(addr=addr,city=b[2],census=cen,osm_addr=byaddr[:2],osm_near=near[:2])
for k,v in sorted(res.items(),key=lambda x:int(x[0])):
    c=v['census']; tag='C-exact' if c and c[2]=='Exact' else ('C-non' if c else 'C-none')
    oa=v['osm_addr'][0] if v['osm_addr'] else None; on=v['osm_near'][0] if v['osm_near'] else None
    print(k,tag,v['addr'],'| OSMaddr:',(oa[5][:70] if oa else '-'),'| OSMnear:',(f"{on[2]:.2f}mi "+on[5][:60]) if on else '-')
json.dump(res,open('place.json','w'))
