import csv,json,time,subprocess,urllib.parse,sys
rows={r[0]:r for r in csv.reader(open('batch.csv'))}
geo={}
for r in csv.reader(open('geo_out.csv')):
    geo[r[0]]=r
todo=[k for k,r in geo.items() if r[2]!='Match' or r[3]!='Exact']
FIX={'224':'13944 Lee Jackson Memorial Hwy, Chantilly, VA','248':'4709 Langston Blvd, Arlington, VA','131':'6920 Braddock Rd, Annandale, VA'}
out={}
for k in todo:
    q=FIX.get(k) or f"{rows[k][1]}, {rows[k][2]}, VA"
    u="https://nominatim.openstreetmap.org/search?"+urllib.parse.urlencode(dict(q=q,format='json',limit=3,addressdetails=1,countrycodes='us'))
    res=json.loads(subprocess.run(['curl','-sS','-m','30','-A','kg-abc-map/1.0',u],capture_output=True,text=True).stdout or '[]')
    out[k]=dict(q=q,res=[dict(lat=x['lat'],lon=x['lon'],dn=x['display_name'],t=x['addresstype']) for x in res])
    print(k,q,'->',(out[k]['res'][0]['dn'][:110]+' ['+out[k]['res'][0]['t']+']') if res else 'NONE',flush=True)
    time.sleep(1.1)
json.dump(out,open('nom.json','w'),indent=1)
