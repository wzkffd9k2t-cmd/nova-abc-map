import json,re
P=json.load(open('place.json')); nom=json.load(open('nom.json')); osm=json.load(open('nom_abc.json'))
def osmfind(s):
    for x in osm:
        if s in x['display_name']: return float(x['lat']),float(x['lon']),x['display_name']
    raise Exception(s)
MAN={ # store: (substring in OSM ABC POI)
 '131':'Virginia ABC, 6920, Braddock Road','406':'Virginia ABC, Publix Way','183':'Virginia ABC, Warrenton Road','264':'Virginia ABC, Chinkapin Oak Lane',
 '301':'Virginia ABC, 4292, Merchant Plaza','224':'Virginia ABC, Route 50, Sully Plaza','412':'Virginia ABC, 50, High Street','295':'Virginia ABC, Ashton Avenue'}
NOMOK=['35','40','54','397']
out={}
for k,v in P.items():
    c=v['census']
    if k in MAN:
        la,lo,dn=osmfind(MAN[k]); m='osm_poi'
        if k=='295': m='approx'
        out[k]=dict(lat=la,lng=lo,method=m,ref=dn)
    elif v['osm_addr']:
        o=v['osm_addr'][0]; out[k]=dict(lat=o[3],lng=o[4],method='osm_poi',ref=o[5])
    elif c and c[2]=='Exact':
        out[k]=dict(lat=c[0],lng=c[1],method='census',ref=c[3])
    elif k in NOMOK:
        r=nom[k]['res'][0]; out[k]=dict(lat=float(r['lat']),lng=float(r['lon']),method='osm_address',ref=r['dn'])
    elif k=='530':
        out[k]=dict(lat=39.0832839,lng=-77.5626302,method='approx',ref='Compass Point Plaza, Leesburg (street location; building not geocodable)')
    elif c:  # census non-exact: 42, 61, 378
        out[k]=dict(lat=c[0],lng=c[1],method='census_nonexact',ref=c[3])
    else: print('MISSING',k,v['addr'])
print(len(out)); import collections; print(collections.Counter(x['method'] for x in out.values()))
for k in ('42','61','378','295','530'): print(k,out[k])
json.dump(out,open('coords.json','w'),indent=0)
