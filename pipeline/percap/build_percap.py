# Builds public/abc-nova/test/percap.json from:
#  abc_by_jur.json  (ABC gross sales, gallons, operating stores by jurisdiction and FY, extracted from the live explorer's own logic)
#  co-est00int-tot.csv, cc-est2020int-alldata-51.csv, co-est2025-alldata.csv (US Census Bureau Population Estimates Program)
import csv,json,sys
src=sys.argv[1] if len(sys.argv)>1 else '.'
J={'013':('Arlington County','Arlington'),'059':('Fairfax County','Fairfax County'),'107':('Loudoun County','Loudoun'),'153':('Prince William County','Prince William'),'179':('Stafford County','Stafford'),
   '510':('City of Alexandria','Alexandria'),'600':('City of Fairfax','Fairfax City'),'610':('City of Falls Church','Falls Church'),'683':('City of Manassas','Manassas'),'685':('City of Manassas Park','Manassas Park')}
pop={v[0]:{} for v in J.values()}
def rows(f):
    for r in csv.DictReader(open(f'{src}/{f}',encoding='latin-1')):
        if r['STATE'].zfill(2)=='51' and r['COUNTY'].zfill(3) in J and r['SUMLEV'].zfill(3)=='050':
            yield J[r['COUNTY'].zfill(3)][0],r
for j,r in rows('co00.csv'):
    for y in range(2003,2010): pop[j][y]=int(r[f'POPESTIMATE{y}'])
for j,r in rows('cc10.csv'):
    if r['AGEGRP']=='0' and 2<=int(r['YEAR'])<=11: pop[j][2008+int(r['YEAR'])]=int(r['TOT_POP'])  # YEAR 2..11 = July 1 2010..2019
for j,r in rows('co25.csv'):
    for y in range(2020,2026): pop[j][y]=int(r[f'POPESTIMATE{y}'])
abc=json.load(open(f'{src}/abc_by_jur.json'))
years=list(range(2004,2026))
out={'years':years,'jur':{},'unassigned':{},'built':'2026-12-17'}
for fips,(j,short) in J.items():
    d={'short':short,'fips':'51'+fips,'popJul':{str(y):pop[j][y] for y in sorted(pop[j])},'g':{},'gal':{},'n':{}}
    for y in years:
        m=abc[str(y)].get(j)
        d['g'][str(y)]=round(m['g']) if m else 0;d['gal'][str(y)]=round(m['gal']) if m else 0;d['n'][str(y)]=m['n'] if m else 0
    out['jur'][j]=d
for y in years:
    m=abc[str(y)].get('null')
    if m: out['unassigned'][str(y)]={'g':round(m['g']),'gal':round(m['gal']),'n':m['n']}
json.dump(out,open(sys.argv[2] if len(sys.argv)>2 else 'percap.json','w'),separators=(',',':'))
print('ok',sum(d['g']['2025'] for d in out['jur'].values()))
