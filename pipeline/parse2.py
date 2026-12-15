import re, json, glob, os, sys
NUM = re.compile(r'^\$?\(?\$?[\d,]+\)?%?$')
def num(x):
    x=x.replace('$','').replace(',','')
    neg=x.startswith('(')
    x=x.strip('()%')
    try: v=float(x)
    except: return None
    return -v if neg else v

def parse(path):
    txt=open(path,encoding='utf-8',errors='replace').read()
    fy=int(re.search(r'analysis of store performance\W+fiscal year\s+(\d{4})',txt,re.I).group(1))
    lines=txt.replace('\t','  ').split('\n')
    # only keep region between first and last "store performance" header +200 lines
    idx=[i for i,l in enumerate(lines) if re.search(r'analysis of store performance\W+fiscal year',l,re.I)]
    # skip table-of-contents hits (they have dotted leaders)
    idx=[i for i in idx if '. . .' not in lines[i] and '....' not in lines[i]]
    a,b=idx[0],min(len(lines),idx[-1]+260)
    rows=[]; pending=[]; groups=[]
    for i in range(a,b):
        l=lines[i]
        f=[x for x in re.split(r'\s{2,}',l.strip()) if x]
        if not f: continue
        # split fields where a number field contains spaces "1,234 5,678"
        g=[]
        for x in f:
            parts=x.split(' ')
            if len(parts)>1 and all(NUM.match(p) for p in parts): g+=parts
            elif len(parts)>1 and NUM.match(parts[-1]) and re.search(r'[A-Za-z.]',x):
                t=[];
                while parts and NUM.match(parts[-1]) and ',' in parts[-1]: t.insert(0,parts.pop())
                g.append(' '.join(parts)); g+=t
            else: g.append(x)
        f=g
        lt=[j for j,x in enumerate(f) if re.search(r'[A-Za-z]',x)]
        k=(lt[-1]+1) if lt and lt[-1]+1<len(f) else None
        nums=f[k:] if k is not None else []
        if k is None or len(nums)<4 or not all(NUM.match(x) for x in nums[:4]):
            # possibly first half of a 2-line row: "208 44110 Ashburn Village Blvd."
            m=re.match(r'^(?:[A-Za-z]{1,6}\s+)?(\d{1,3})\s+(\S.*)$',l.strip())
            if m and not re.search(r'page|fiscal|annual',l,re.I): pending=[(i,m.group(1),m.group(2))]
            continue
        text=' '.join(f[:k]).strip()
        if NUM.match(text) or not re.search(r'[A-Za-z]',text): continue
        vals=[num(x) for x in nums]
        closed_prefix=False
        m=re.match(r'^([A-Za-z]{1,6}\s+)?(\d{1,3})\s+(.*)$',text)
        if m:
            closed_prefix=(m.group(1) or '').strip(); store=int(m.group(2)); rest=m.group(3)
        elif re.match(r'^\d{4,}',text):
            store=None; rest=text  # merged number, flag
        else:
            # subtotal row or continuation of a 2-line row
            if pending and i-pending[0][0]<=8 and (text.startswith('(') or re.search(r'(Co\.|County|City|^City of)',text)) and not re.search(r'totals?$',text,re.I):
                store=int(pending[0][1]); rest=pending[0][2]+' '+text
            else:
                groups.append(dict(name=text,line=i+1,gal=vals[0],gross=vals[1]))
                pending=[]; continue
        pending=[]
        rows.append(dict(fy=fy,store=store,text=rest,closed_prefix=closed_prefix,gal=vals[0],gross=vals[1],tax=vals[2],net=vals[3],vals=vals,line=i+1,src=os.path.basename(path)))
    # assign rows to the next subtotal group
    gi=0; out=[]
    gl=[g for g in groups if not re.search(r'statewide|total',g['name'],re.I)]
    for r in rows:
        while gi<len(gl) and gl[gi]['line']<r['line']: gi+=1
        r['district']=gl[gi]['name'] if gi<len(gl) else None
    return fy,rows,gl

if __name__=='__main__':
    allrows=[]; report=[]
    for p in sorted(glob.glob('/tmp/abc/raw/20*.txt')):
        fy,rows,gl=parse(p)
        bad=[]
        for g in gl:
            rs=[r for r in rows if r['district']==g['name']]
            s=sum(r['gross'] for r in rs); ga=sum(r['gal'] for r in rs)
            if abs(s-g["gross"])>12 or abs(ga-g["gal"])>12: bad.append((g['name'],len(rs),s,g['gross']))
        nv=[g for g in gl if g['name']=='Northern Virginia']
        nvr=[r for r in rows if r['district'] and r['district']=='Northern Virginia']
        print(fy,os.path.basename(p),'groups',len(gl),'rows',len(rows),'NoVA',len(nvr),round(sum(r['gross'] for r in nvr)),[ (g['name'],g['gross']) for g in nv],'BAD:',bad[:6])
        allrows+=rows
    json.dump(allrows,open('/tmp/abc/rows.json','w'))
