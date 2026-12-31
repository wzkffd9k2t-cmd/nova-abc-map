"""Build the yellow/navy test copy of the ABC store sales page from the same source parts as the live page.
Run: python3 web-src/themes/yellow.py  ->  public/abc-nova/test/yellow/index.html
The live page (web-src/build.sh -> public/abc-nova/index.html) is not touched. Data, fonts and libraries are shared with it.
Every swap below must match, so a source change that breaks one stops the build instead of leaving a stray color."""
import re, pathlib
R = pathlib.Path(__file__).resolve().parents[2]
SRC = R / 'web-src'; OUT = R / 'public/abc-nova/test/yellow'; OUT.mkdir(parents=True, exist_ok=True)
PARTS = ['head.html', 'body.html', 'js1.js', 'js2.js', 'js3.js', 'js3p.js', 'js4.js', 'js5.js', 'js6.js', 'js7.js']
F = {p: (SRC / p).read_text() for p in PARTS}

# palette, taken from the link preview image
YEL, CREAM, CARD, NAVY, INDIGO, LILAC = '#FFD21F', '#FFF7DA', '#FFFDF4', '#17133B', '#3A34A8', '#8E88F0'
RED, GREEN, OCHRE, PURPLE, MUTE, GRID, GOLD = '#C81E1E', '#00795C', '#8F6200', '#8E3FB8', '#55507A', '#EADBA6', '#D9A514'

def sub(p, *pairs):
    for old, new in pairs:
        n = F[p].count(old)
        assert n, f'{p}: not found: {old[:90]}'
        F[p] = F[p].replace(old, new)

# ---------- head: tags, paths, styles ----------
h = F['head.html']
h = re.sub(r'<title>.*?</title>', '<title>NoVA ABC Store Sales Explorer (color test)</title>\n<meta name="robots" content="noindex,nofollow,noarchive">', h, count=1)
h = re.sub(r'<link rel="canonical"[^>]*>\n', '', h); h = re.sub(r'<meta name="claude:search"[^>]*>\n', '', h)
h = h.replace('content="Northern Virginia ABC Store Sales Explorer | FY2018–2025"', 'content="Northern Virginia ABC Store Sales Explorer (color test)"')
h = h.replace('<meta property="og:url" content="https://kgretail.com/abc-nova/">', '<meta property="og:url" content="https://kgretail.com/abc-nova/test/yellow/">')
h = h.replace('https://kgretail.com/abc-nova/og-1200x630.png', 'https://kgretail.com/abc-nova/test/yellow/og-map3d-1200x630.png')
h = h.replace('Map of Virginia ABC store sales in Northern Virginia and Stafford, FY2025, with headline figures', 'Tilted map of Northern Virginia and Stafford with a column for each of 102 Virginia ABC stores, height showing FY2025 sales. Total: $405M. Top store: $14.7M.')
h = h.replace('href="fonts/', 'href="../../fonts/').replace('url(fonts/', 'url(../../fonts/').replace('href="data.json', 'href="../../data.json')
F['head.html'] = h
sub('head.html',
    ('<meta name="theme-color" content="#0E0F11">', f'<meta name="theme-color" content="{YEL}">'),
    ('color-scheme:dark;--bg:#0E0F11;--s1:#17191D;--s2:#1B1E22;--s3:#24282E;--rule:#2A2D33;--ink:#F2F3F5;--mut:#9CA3AF;--dim:#7D828B;--acc:#F7931A;--up:#3DDC97;--down:#F0616D;--blue:#8FC1FF',
     f'color-scheme:light;--bg:{YEL};--s1:{CREAM};--s2:{CARD};--s3:#FFEDAE;--rule:#E3CB80;--ink:{NAVY};--mut:{MUTE};--dim:#6A6588;--acc:{INDIGO};--up:{GREEN};--down:#B51414;--blue:{INDIGO}'),
    ('color-scheme:dark}', 'color-scheme:light}'),
    ('header{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:0 10px;border-bottom:1px solid var(--rule);background:var(--s1)}',
     f'header{{grid-column:1/-1;display:flex;align-items:center;gap:10px;padding:0 10px;border-bottom:2px solid {NAVY};background:{YEL}}}'),
    ('header .k{font:600 12px var(--mono);color:var(--acc)', 'header .k{font:600 12px var(--mono);color:var(--ink)'),
    ('#dispseg button[aria-pressed=true]{background:var(--acc);border-color:var(--acc);color:#111}', f'#dispseg button[aria-pressed=true]{{background:{NAVY};border-color:{NAVY};color:{YEL}}}'),
    ('#mtools #dispseg button[aria-pressed=true]{background:var(--acc);color:#111}', f'#mtools #dispseg button[aria-pressed=true]{{background:{NAVY};color:{YEL}}}'),
    ('.tb .pl{background:var(--acc);color:#111', f'.tb .pl{{background:{NAVY};color:{YEL}'),
    ('.btn{background:var(--acc);color:#111', f'.btn{{background:{NAVY};color:{YEL}'),
    ('background:rgba(247,147,26,.10);border-color:rgba(247,147,26,.75);color:var(--acc)', f'background:#FFE07A;border-color:{NAVY};color:var(--ink)'), ('rgba(247,147,26,.12)', '#FFE07A'), ('color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)', f'color:{NAVY};box-shadow:inset 0 0 0 1px {NAVY}'),
    ('tr.on td{background:#2a1d0c}', 'tr.on td{background:#FFE68A}'),
    ('background:#191C20e0', 'background:#FFFDF4e6'),
    ('.tag.r{background:#1d3550;color:#BFDBFF}.tag.a{background:#4a2f0c;color:#FFD199}.tag.c{background:#4a1d22;color:#FFB3BA}.tag.n{background:#123b2b;color:#9FF0CB}',
     '.tag.r{background:#DEDCFB;color:#2A2480}.tag.a{background:#FFE07A;color:#5C4300}.tag.c{background:#F9D3CC;color:#8F1010}.tag.n{background:#C9EADB;color:#00523E}'),
    ('rgba(14,15,17,.9)', 'rgba(255,247,218,.95)'), ('rgba(14,15,17,.88)', 'rgba(255,247,218,.95)'), ('rgba(14,15,17,.94)', 'rgba(255,253,244,.97)'),
    ('outline:2px solid #fff', f'outline:2px solid {RED}'),
    ('border-top:1px solid #1F2227', f'border-top:1px solid {GRID}'),
    ('color:#FFC57A', f'color:{INDIGO}'), ('color:#A7ACB4;font-size:16px', f'color:{MUTE};font-size:16px'),
    ('accent-color:#F7931A', f'accent-color:{INDIGO}'),
    ('.maplibregl-ctrl-group button span{filter:invert(1)}\n', ''),
    ('.ovl{position:fixed;inset:0;z-index:50;background:var(--bg)', '.ovl{position:fixed;inset:0;z-index:50;background:var(--s1)'),
    ('background:#131518f2', 'background:#FFD21Ff2'), ('box-shadow:0 -8px 24px #0008', 'box-shadow:0 -6px 20px #17133b33'),
    ('background:#9CA3AF;opacity:.6', f'background:{NAVY};opacity:.55'),
    ('border-bottom:2px solid #F7931A', f'border-bottom:3px solid {YEL}'),
    ('</style>', f'''input[type=checkbox],input[type=radio]{{accent-color:{INDIGO}}}
.tst{{font:600 10px/1 var(--mono);letter-spacing:.04em;background:{NAVY};color:{YEL};border-radius:3px;padding:4px 6px;white-space:nowrap}}
.kpis:not(.hero) .kpi:last-child:nth-child(odd){{grid-column:1/-1}}
header .hb,header input{{border-color:#C79A10!important}}header .hb.on{{border-color:{NAVY}!important}}
#mhd{{--down:#9E0F0F;--up:#00553F;--mut:#3D3762}}
@media (max-width:860px){{#mhd{{border-bottom:1px solid #C79A10}}}}
</style>'''))
sub('body.html',
    ('<h1>NoVA ABC Store Sales Explorer</h1>', '<h1>NoVA ABC Store Sales Explorer</h1><span class="tst deskonly">Color test</span>'),
    ('<button data-v="dark">Dark</button>', '<button data-v="dark">Yellow</button>'))

# ---------- js1: categories ----------
sub('js1.js',
    ("const JCOL={'Arlington County':'#8FC1FF','City of Alexandria':'#C39BFF','Fairfax County':'#F7931A','City of Fairfax':'#FFD166','City of Falls Church':'#FF8FB1','Loudoun County':'#3DDC97','Prince William County':'#5ED3E8','City of Manassas':'#B5E06A','City of Manassas Park':'#E0E06A','Stafford County':'#F0616D'}",
     f"const JCOL={{'Arlington County':'#0077B6','City of Alexandria':'{PURPLE}','Fairfax County':'{INDIGO}','City of Fairfax':'#B07A00','City of Falls Church':'#D6457A','Loudoun County':'{GREEN}','Prince William County':'#E06A00','City of Manassas':'#6B8E00','City of Manassas Park':'#7D7A8C','Stafford County':'{RED}'}}"),
    ("open:'#3DDC97',close:'#F0616D',relo:'#8FC1FF'", f"open:'{GREEN}',close:'{RED}',relo:'{INDIGO}'"))

# ---------- js2: map ----------
sub('js2.js',
    ("const SEQ_D=['#46639A','#5E7BA3','#8F959C','#C7A666','#EDB949','#FFF099'],SEQ_S=['#344E82','#4D6B96','#7B838D','#B69148','#D99E26','#F2C94C'];",
     f"const SEQ_D=['#A39DF2','{LILAC}','#6C65DA','#4C45C0','#2F298F','{NAVY}'],SEQ_S=SEQ_D,SEQ_X=['#6C65DA','{LILAC}','#C5C2FA','{CREAM}','#FFE778','{YEL}'];const TOPC='#E5281F';"),
    ("const seqC=()=>st.bm==='street'?SEQ_S:SEQ_D;", "const seqC=()=>st.bm==='sat'?SEQ_X:SEQ_D; // light to dark on the drawn maps, dark to light over satellite\nconst isTop=(e,y,m)=>m.k==='g'&&oper(e,y)&&rankOf(e,y).r===1;"),
    ("const DIV=['#F0616D','#A8444D','#8A8F98','#2F8A66','#3DDC97'];", f"const DIV=['{RED}','#E58F7B','#D3C79C','#62AE94','{GREEN}'];"),
    ("const NODATA='#2a2d33',EXCL='#2a2d33';", "const NODATA='#D8CDA6',EXCL='#FFFDF4';"),
    # the live page checks "is it a number" first, so opened/closed/relocated stores never get their color; check the category first
    ("if(!ok(v))return NODATA;if(m.cat)return EVTC[v]||'#4a4e56';", "if(m.cat)return EVTC[v]||'#D8CDA6';if(!ok(v))return NODATA;"),
    ("c:ex?EXCL:colorOf(m,v,d)", "c:ex?EXCL:isTop(e,y,m)?TOPC:colorOf(m,v,d)"),
    ("dark:{bg:'#0E0F11',water:'#13202c',park:'#12171a',road1:'#4d525c',road2:'#30343b',label:'#B9BEC6',place:'#D7DBE0',halo:'#0E0F11',cty:'#F7931A',sat:0}",
     f"dark:{{bg:'{YEL}',water:'#BFC6F2',park:'rgba(143,152,40,.16)',road1:'{GOLD}',road2:'#E9C455',label:'#5C4A12',place:'{NAVY}',halo:'#FFF3C4',cty:'{NAVY}',sat:0}}"),
    ("park:'#D7E6CF',road1:'#FFFFFF',road2:'#FFFFFF',label:'#2a2d31',place:'#111316',halo:'#ffffff',cty:'#B35F00'", f"park:'#D7E6CF',road1:'#FFFFFF',road2:'#FFFFFF',label:'#2a2d31',place:'{NAVY}',halo:'#ffffff',cty:'{NAVY}'"),
    ("sat:{bg:'#0E0F11'", f"sat:{{bg:'{NAVY}'"),
    ("halo:'#000000',cty:'#FFC57A',sat:1", f"halo:'#000000',cty:'{YEL}',sat:1"),
    ("hx?'#0E0F11':b.bg", 'b.bg'), ("hx?'#101B27':b.water", 'b.water'), ("hx?'#0E0F11':b.park", 'b.park'),
    ("'#3B4049','primary','#2C3037','#262A30'", f"'{GOLD}','primary','#E3B63A','#E9C455'"),
    ("(hx?'#C9CDD3':b.place||b.label)", '(b.place||b.label)'),
    ("st.bm==='street'?'#8A8F98':st.bm==='sat'?'rgba(255,255,255,.55)':'#5B616B'", f"st.bm==='sat'?'rgba(255,255,255,.55)':'{NAVY}'"),
    ("hxa?(st.bm==='street'?'#5B616B':'#8A9099'):'rgba(255,197,122,.75)'", f"st.bm==='sat'?'{YEL}':'#5C4A12'"),
    ("const dk=st.bm==='street'?'rgba(31,41,55,0.45)':'rgba(14,15,17,0.9)';", f"const dk=st.bm==='sat'?'rgba(23,19,59,0.9)':'{CREAM}';"),
    ("st.bm==='street'?'#1F2937':'#F2F3F5'", f"st.bm==='sat'?'#FFFFFF':'{NAVY}'"),
    ("hxa?'#0E0F11':['case',['==',['get','ex'],1],'#C39BFF',['==',['get','op'],1],dk,'#A7ACB4']);\n",
     f"hxa?'{NAVY}':['case',['==',['get','ex'],1],'{PURPLE}',['==',['get','op'],1],dk,'#6A6588']);\n  sp('cty-lbl','text-halo-color',b.halo);sp('land','fill-opacity',st.bm==='dark'?1:0);sp('st-sel','circle-stroke-color',st.bm==='sat'?'#FFFFFF':'{NAVY}');sp('st-sel-o','circle-stroke-color',st.bm==='sat'?'{NAVY}':'{CREAM}');sp('st-ap','circle-stroke-color',st.bm==='sat'?'#FFE778':'{OCHRE}');sp('st-lbl-pri','text-color',st.bm==='sat'?'#FFFFFF':'{NAVY}');sp('st-lbl-pri','text-halo-color',st.bm==='sat'?'#000000':'{CREAM}');\n"),
    ("sp('st-lbl','text-color',st.bm==='street'?'#111':'#F2F2F0');sp('st-lbl','text-halo-color',st.bm==='street'?'#fff':'#0E0F11')", f"sp('st-lbl','text-color',st.bm==='sat'?'#FFFFFF':'{NAVY}');sp('st-lbl','text-halo-color',st.bm==='sat'?'#000000':'{CREAM}')"),
    ("st.bm==='street'?'rgba(71,85,105,0.40)':'rgba(156,163,175,0.34)'", "st.bm==='sat'?'rgba(255,255,255,.55)':'rgba(23,19,59,0.55)'"),
    ("{id:'bg',type:'background',paint:{'background-color':'#0E0F11'}}", f"{{id:'bg',type:'background',paint:{{'background-color':'{YEL}'}}}}"),
    ("paint:{'fill-color':'#12171a'}", "paint:{'fill-color':'rgba(143,152,40,.16)'}"), ("paint:{'fill-color':'#13202c'}", "paint:{'fill-color':'#BFC6F2'}"),
    ("'#454a53','#2b2f36'", f"'{GOLD}','#E9C455'"), ("paint:{'line-color':'#30343b'", "paint:{'line-color':'#E9C455'"),
    ("paint:{'text-color':'#B9BEC6','text-halo-color':'#0E0F11'", "paint:{'text-color':'#5C4A12','text-halo-color':'#FFF3C4'"), ("paint:{'text-color':'#D7DBE0','text-halo-color':'#0E0F11'", f"paint:{{'text-color':'{NAVY}','text-halo-color':'#FFF3C4'"),
    # cream land under the roads, yellow outside it, like the preview image
    ("map.addLayer({id:'cty-f',type:'fill',source:'cty',paint:{'fill-color':'#F7931A','fill-opacity':0.02}});",
     f"map.addLayer({{id:'land',type:'fill',source:'bord',filter:['==',['get','kind'],'unit'],paint:{{'fill-color':'{CREAM}','fill-opacity':1}}}});\n    map.addLayer({{id:'cty-f',type:'fill',source:'cty',paint:{{'fill-color':'{NAVY}','fill-opacity':0}}}});"),
    ("paint:{'line-color':'#F7931A','line-width':1.3", f"paint:{{'line-color':'{NAVY}','line-width':1.3"), ("paint:{'line-color':'#F7931A','line-width':2,", f"paint:{{'line-color':'{NAVY}','line-width':1.8,"),
    ("paint:{'text-color':'rgba(255,197,122,.75)','text-halo-color':'#0E0F11'", "paint:{'text-color':'#5C4A12','text-halo-color':'#FFF3C4'"),
    ("'circle-stroke-color':'#000'", f"'circle-stroke-color':'{CREAM}'"),
    ("paint:{'text-color':['get','col'],'text-halo-color':'#0E0F11'", f"paint:{{'text-color':['get','col'],'text-halo-color':'{CREAM}'"),
    ("paint:{'line-color':'#0E0F11','line-width':0.8}", f"paint:{{'line-color':'{CREAM}','line-width':0.9}}"), ("paint:{'line-color':'#0E0F11','line-width':1}", f"paint:{{'line-color':'{CREAM}','line-width':1.2}}"),
    ("paint:{'line-color':'#FFFFFF','line-width':2}", f"paint:{{'line-color':'{RED}','line-width':2.6}}"), ("paint:{'line-color':'#FFFFFF','line-width':2.5}", f"paint:{{'line-color':'{RED}','line-width':3}}"),
    ("paint:{'line-color':'#5B616B'", f"paint:{{'line-color':'{NAVY}'"),
    ("['case',['==',['get','ex'],1],'#C39BFF',['==',['get','op'],1],'#0E0F11','#A7ACB4']", f"['case',['==',['get','ex'],1],'{PURPLE}',['==',['get','op'],1],'{CREAM}','#6A6588']"),
    ("'circle-stroke-color':'#FFD199'", f"'circle-stroke-color':'{OCHRE}'"), ("'circle-stroke-color':'#FFFFFF','circle-stroke-width':2.2", f"'circle-stroke-color':'{NAVY}','circle-stroke-width':2.4"),
    ("'circle-stroke-color':'#0E0F11','circle-stroke-width':4", f"'circle-stroke-color':'{CREAM}','circle-stroke-width':4"),
    ("paint:{'text-color':'#F2F2F0','text-halo-color':'#0E0F11'", f"paint:{{'text-color':'{NAVY}','text-halo-color':'{CREAM}'"), ("paint:{'text-color':'#FFFFFF','text-halo-color':'#0E0F11'", f"paint:{{'text-color':'{NAVY}','text-halo-color':'{CREAM}'"),
    ("paint:{'text-color':'#F2F3F5','text-halo-color':'#0E0F11','text-halo-width':1.8}", f"paint:{{'text-color':'{NAVY}','text-halo-color':'{CREAM}','text-halo-width':2}}"),
    ("cx.fillStyle='rgba(14,15,17,0.94)';cx.strokeStyle='#4A4F57'", f"cx.fillStyle='{CARD}';cx.strokeStyle='{NAVY}'"), ("paint:{'text-color':'#F2F3F5'}", f"paint:{{'text-color':'{NAVY}'}}"),
    ("pp('pc-l','line-color',st.bm==='street'?'#FFFFFF':'#0E0F11')", f"pp('pc-l','line-color','{CREAM}')"),
    ("'circle-color',heat?['case',['==',['get','op'],1],'#FFFFFF'", f"'circle-color',heat?['case',['==',['get','op'],1],'{YEL}'"),
    ("const HEXC=['#303E66','#48597C','#69738A','#908A87','#BD9F6B','#E9B64F','#FFE78B'];", f"const HEXC=['#D9D6FA','#B9B4F5','#958FEF','#6F68DC','#4C45C0','#2F298F','{NAVY}'];"),
    ("border-color:#4a4e56\"></i>No ABC", "border-color:#6A6588\"></i>No ABC"), ('background:none;border-color:#F2F3F5', f'background:none;border-color:{NAVY}'),
    ('Brighter = fewer residents per store.', 'Darker = fewer residents per store.'), ('Brighter = higher.', 'Darker = higher.'),
    ('background:#4a4e56"></i>None', 'background:#D8CDA6"></i>None'), ('border-color:#C39BFF', f'border-color:{PURPLE}'), ('border-color:#4a4e56"></i>${na2', 'border-color:#6A6588"></i>${na2'),
    ('border-color:#A7ACB4"></i>Not operating', 'border-color:#6A6588"></i>Not operating'), ('border-color:#FFD199"></i>Approx. pin', f'border-color:{OCHRE}"></i>Approx. pin'),
    ('<div class="keys">${gm2?', '<div class="keys">${m.k===\'g\'?`<span><i class="k" style="background:${TOPC};border-color:${TOPC}"></i>Top store</span>`:\'\'}${gm2?'),
)

# ---------- charts, panels ----------
def common(p):
    s = F[p]
    for a, b in {'#F7931A': INDIGO, '#3DDC97': GREEN, '#F0616D': RED, '#A7ACB4': MUTE, '#2C3036': GRID, '#C39BFF': PURPLE, '#F2F2F0': NAVY, '#F2F3F5': NAVY}.items(): s = s.replace(a, b)
    F[p] = s
sub('js3.js', ('rgba(247,147,26,.12)', 'rgba(255,210,31,.45)'), ("'#5ED3E8'", f"'{OCHRE}'"), ("'#FFD166'", f"'{PURPLE}'"), ('fill="#fff"', f'fill="{NAVY}"'), ('#8FC1FF', OCHRE)); common('js3.js')
sub('js3p.js', ("const PCLC=['#8FC1FF','#C39BFF','#3DDC97','#FFD199','#F0616D','#7FD4E8','#E9B64F','#B7BCC4','#FF9BC2','#9BE15D'];", f"const PCLC=['#B07A00','#0077B6','{RED}','{GREEN}','#E06A00','{PURPLE}','#6B8E00','#D6457A','#1598A8','#7D7A8C'];"),
    ("st.bm==='street'?'#D5D3CE':'#1B1E22'", "'#EADFB8'"), ("stroke:'#F7931A'", f"stroke:'{NAVY}'")); common('js3p.js')
sub('js4.js', ("const CCOL=['#F7931A','#8FC1FF','#3DDC97','#C39BFF','#FF8FB1'];", f"const CCOL=['{INDIGO}','#E06A00','{GREEN}','#D6457A','#0077B6'];"),
    ("m.basis==='abc'?'#8FC1FF':'#FFD199'", f"m.basis==='abc'?'{INDIGO}':'{OCHRE}'"), ("stroke:'#8FC1FF',dash:[2,3]", f"stroke:'{OCHRE}',dash:[2,3]"), ('Dashed blue lines', 'Dashed indigo lines')); common('js4.js')
sub('js5.js', ("const TACOL=['#8FC1FF','#3DDC97','#FF8FB1'];", f"const TACOL=['{RED}','{GREEN}','#0077B6'];"), ("col:'#FFD199'", f"col:'{RED}'"), ("'#7D828B'", f"'{NAVY}'"), ("ctx.strokeStyle='#fff'", f"ctx.strokeStyle='{NAVY}'")); common('js5.js')

# ---------- js6: exports ----------
sub('js6.js', ('rgba(61,220,151,', 'rgba(0,121,92,'), ('rgba(240,97,109,', 'rgba(200,30,30,'),
    ("x.fillStyle='#0E0F11';x.fillRect(0,0,W,H)", f"x.fillStyle='{YEL}';x.fillRect(0,0,W,H)"), ("x.strokeStyle='rgba(14,15,17,.9)'", f"x.strokeStyle='{CREAM}'"), ("x.strokeStyle='rgba(14,15,17,.85)'", f"x.strokeStyle='{CREAM}'"), ("x.fillStyle='rgba(255,197,122,.85)'", "x.fillStyle='#5C4A12'"),
    ("x.fillStyle='#131518';x.fillRect(0,0,P,H);x.fillStyle='#F7931A'", f"x.fillStyle='{CREAM}';x.fillRect(0,0,P,H);x.fillStyle='{NAVY}'"),
    ("text('kgretail.com',13,'#F7931A'", f"text('kgretail.com',13,'{INDIGO}'"), ("TACOL[st.ta.act]||'#8FC1FF'", f"TACOL[st.ta.act]||'{RED}'"),
    ("text('Ringed pins: approximate location.',11,'#A7ACB4');", f"text('Ringed pins: approximate location.'+(m.k==='g'?' Red: top store.':''),11,'{MUTE}');"),
    ("x.fillStyle='#0E0F11';x.fillRect(0,MH,W,FT);x.fillStyle='#2C3036'", f"x.fillStyle='{YEL}';x.fillRect(0,MH,W,FT);x.fillStyle='{NAVY}'"),
    ("x.font=font(400,11);x.fillStyle='#A7ACB4';x.fillText(st.disp", f"x.font=font(400,11);x.fillStyle='{NAVY}';x.fillText(st.disp"), ("x.font=font(600,12,'m');x.fillStyle='#F7931A'", f"x.font=font(600,12,'m');x.fillStyle='{NAVY}'"),
    ("x.fillStyle='#191C20'", f"x.fillStyle='{CARD}'"), ('color:#B35F00', f'color:{INDIGO}')); common('js6.js')

# ---------- js7: shell, paths, storage ----------
sub('js7.js', ("'abcnova2'", "'abcnova2_yellow'"), ('background:#22262B;border:1px solid #F7931A', f'background:{NAVY};color:{YEL};border:1px solid {NAVY}'), ('background:#131518;border:1px solid #2C3036', f'background:{CREAM};border:1px solid {NAVY}'),
    ("'lib/", "'../../lib/"), ("css:'../../lib/", "css:'../../lib/"), ("fetch('data.json", "fetch('../../data.json"), ("fetch('borders.json", "fetch('../../borders.json"), ("fetch('percap.json", "fetch('../../percap.json"), ("fetch('counties.json", "fetch('../../counties.json")); common('js7.js')

html = ''.join(F[p] for p in PARTS)
OLD = '#0E0F11 #17191D #1B1E22 #24282E #2A2D33 #F7931A #3DDC97 #F0616D #8FC1FF #C39BFF #FFD199 #FFC57A #A7ACB4 #2C3036 #13202C #131518 #191C20 #22262B #4A4E56 #5B616B #9CA3AF #7D828B #F2F2F0 #F2F3F5 #FFD166 #5ED3E8 #FF8FB1 #B35F00'.split()
left = [c for c in OLD if c.lower() in html.lower()] + re.findall(r'rgba\((?:14,15,17|247,147,26|61,220,151|240,97,109)[^)]*\)', html)
if left: print([ (m.start(), html[m.start()-120:m.end()+40]) for c in left for m in re.finditer(re.escape(c), html, re.I)]); raise SystemExit(left)
assert not re.search(r'''["'(](?:lib|fonts)/|fetch\('(?!\.\./|https)''', html), 'unshifted path'
(OUT / 'index.html').write_text(html)
js = re.findall(r'<script>(.*?)</script>', html, re.S)[0]; pathlib.Path('/tmp/abc-yellow.js').write_text(js)
print('wrote', OUT / 'index.html', len(html))
