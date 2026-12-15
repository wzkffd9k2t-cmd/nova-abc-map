import re, sys, json, glob, os
LOC = {
 'Arlington':'Arlington County','Fairfax':'Fairfax County','Loudoun':'Loudoun County',
 'Prince William':'Prince William County','Stafford':'Stafford County',
}
CITY = {'Alexandria':'City of Alexandria','Falls Church':'City of Falls Church','Fairfax':'City of Fairfax',
        'Manassas Park':'City of Manassas Park','Manassas':'City of Manassas'}
loc_re = (r'(?P<loc>(?:Arlington|Fairfax|Loudoun|Prince William|Stafford)\s+(?:Co\.|County|Co)'
          r'|(?:Alexandria|Falls Church|Fairfax|Manassas Park|Manassas)\s+City'
          r'|City\s+of\s+(?:Alexandria|Falls Church|Fairfax|Manassas Park|Manassas))')
row_re = re.compile(r'^\s*(?P<pre>.*?)\s+' + loc_re + r'\s+(?P<gal>[\d,]+)\s+\$?(?P<gross>[\d,]+)\s+\$?(?P<tax>[\d,]+)\s+\$?(?P<net>[\d,]+)')
def norm_loc(s):
    s=re.sub(r'\s+',' ',s)
    m=re.match(r'City of (.+)',s)
    if m: return CITY[m.group(1)]
    m=re.match(r'(.+) City$',s)
    if m: return CITY[m.group(1)]
    return LOC[re.sub(r' (Co\.|County|Co)$','',s)]
def num(x): return int(x.replace(',',''))
def parse(path):
    fy=None
    txt=open(path,encoding='utf-8',errors='replace').read()
    m=re.search(r'analysis of store performance\W+fiscal year\s+(\d{4})',txt,re.I)
    fy=int(m.group(1))
    lines=txt.split('\n'); rows=[]; nova_total=None
    for i,l in enumerate(lines):
        l2=l.replace('\t',' ')
        mt=re.match(r'^\s*Northern Virginia\s+([\d,]+)\s+\$?([\d,]+)',l2)
        if mt and nova_total is None: nova_total=(num(mt.group(1)),num(mt.group(2)))
        m=row_re.match(l2)
        if not m: continue
        pre=m.group('pre').strip(); prev=''
        mm=re.match(r'^(\d{1,3})\s+(.*)$',pre)
        if mm: store=int(mm.group(1)); addr=mm.group(2).strip()
        else:
            store=None; addr=pre
            # store number may be on a previous line with the address (two-line rows)
            for k in (1,2):
                p=lines[i-k].replace('\t',' ').strip()
                m2=re.match(r'^(\d{1,3})\s+(.+)$',p)
                if m2 and not re.search(r'[\d,]{5,}\s*$',p):
                    store=int(m2.group(1)); prev=m2.group(2).strip(); break
            addr=(prev+' '+addr).strip()
        note=None
        mc=re.search(r'\((?:closed|opened|relocated|new)[^)]*\)',addr,re.I)
        if mc: note=mc.group(0); addr=addr.replace(note,'').strip()
        rows.append(dict(fy=fy,store=store,addr=re.sub(r'\s+',' ',addr),loc=norm_loc(m.group('loc')),
            gal=num(m.group('gal')),gross=num(m.group('gross')),tax=num(m.group('tax')),net=num(m.group('net')),
            note=note,line=i+1,src=os.path.basename(path)))
    return fy,rows,nova_total
if __name__=='__main__':
    out=[]
    for p in sorted(glob.glob('/tmp/abc/raw/*.txt')):
        if 'abc_' in p: continue
        fy,rows,tot=parse(p)
        nv=[r for r in rows if r['loc']!='Stafford County']
        s=sum(r['gross'] for r in nv); g=sum(r['gal'] for r in nv)
        print(fy, os.path.basename(p), 'nova rows',len(nv),'stafford',len(rows)-len(nv),'sum',s,'tot',tot, 'OK' if tot and tot[1]==s and tot[0]==g else 'MISMATCH', 'nostore',sum(1 for r in rows if r['store'] is None))
        out+=rows
    json.dump(out,open('/tmp/abc/rows.json','w'),indent=0)
