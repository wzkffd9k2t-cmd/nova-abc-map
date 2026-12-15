import re,glob,json,os
pat=re.compile(r'(?<![\d,$.])(\d{2,3})\s{1,12}([A-Z][A-Za-z .()/]{2,30}?)\s{2,}(relocation\*?|new store|new|closed|temporarily closed|new/relocation|reduction|expansion|modernization|flooring|remodel)\s+([0-9/-]+|N/A|n/a|—)?\s*([0-9/-]+|N/A|n/a|—)?',re.I)
ev=[]
for p in sorted(glob.glob('raw/20*.txt')):
    m=re.match(r'.*/(\d{4})_(RD\d+)',p); 
    for i,l in enumerate(open(p,encoding='utf-8',errors='replace')):
        l=l.replace('\t','  ')
        for mm in pat.finditer(l):
            st=int(mm.group(1)); kind=mm.group(3).lower()
            if kind in ('flooring','modernization','expansion','reduction','remodel'): continue
            ev.append(dict(store=st,name=mm.group(2).strip(),kind=kind,d1=mm.group(4),d2=mm.group(5),report=f"{m.group(1)}/{m.group(2)}",line=i+1))
# dedupe
seen=set();out=[]
for e in ev:
    k=(e['store'],e['kind'],e['d1'],e['d2'])
    if k in seen: continue
    seen.add(k); out.append(e)
json.dump(out,open('events.json','w'),indent=0)
ents=json.load(open('ents.json'))
nums={e['store'] for e in ents}
for e in out:
    if e['store'] in nums: print(e['store'],e['name'],e['kind'],e['d1'],e['d2'],e['report'])
