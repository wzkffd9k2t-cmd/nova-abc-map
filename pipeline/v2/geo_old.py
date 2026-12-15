import json,sys,urllib.request,urllib.parse,time
sys.path.insert(0,'.'); from curated import *
f=json.load(open('../final.json'))
q=[]
for m in MOVES:
    q.append((m[4],m[6])); q.append((m[5],m[7]))
for e in f['removed']:
    k=f"{e['store']}c"; a=e['years'][str(e['last'])]['addr']
    q.append((a.rstrip(','),CLOSED_CITY[k]))
out={}
try: out=json.load(open('geo_old.json'))
except: pass
for a,c in q:
    key=f"{a}, {c}, VA"
    if key in out: continue
    u="https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?"+urllib.parse.urlencode(dict(address=key,benchmark="Public_AR_Current",vintage="Current_Current",layers="Counties",format="json"))
    try:
        r=json.load(urllib.request.urlopen(u,timeout=30))['result']['addressMatches']
        out[key]=[dict(lat=m['coordinates']['y'],lng=m['coordinates']['x'],ref=m['matchedAddress'],county=m['geographies']['Counties'][0]['NAME']) for m in r[:2]]
    except Exception as ex: out[key]={'err':str(ex)}
    print(key,'->',out[key] if not isinstance(out[key],list) else [(x['ref'],x['county']) for x in out[key]],flush=True)
json.dump(out,open('geo_old.json','w'),indent=1)
