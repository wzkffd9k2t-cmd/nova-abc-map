/* ================= colour / scales ================= */
// sequential bubble ramp (Gemini "Tuned Cividis"): low end lifted so small bubbles read on the dark basemap; deeper gold on light street tiles
const SEQ_D=['#46639A','#5E7BA3','#8F959C','#C7A666','#EDB949','#FFF099'],SEQ_S=['#344E82','#4D6B96','#7B838D','#B69148','#D99E26','#F2C94C'];
const seqC=()=>st.bm==='street'?SEQ_S:SEQ_D;
const DIV=['#F0616D','#A8444D','#8A8F98','#2F8A66','#3DDC97'];
const NODATA='#2a2d33',EXCL='#2a2d33';
const lerp=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const x=p(a),z=p(b);return'#'+x.map((c,i)=>Math.round(c+(z[i]-c)*t).toString(16).padStart(2,'0')).join('')};
function ramp(cols,t){t=Math.max(0,Math.min(1,t));const n=cols.length-1,i=Math.min(n-1,Math.floor(t*n));return lerp(cols[i],cols[i+1],t*n-i)}
const _dom={};
function domainFor(m){
  const key=[m.k,st.lock,st.y,st.c,st.view,st.geo,[...st.j].join(),st.stat].join('|');
  if(_dom[key])return _dom[key];
  const vals=[];for(const y of (st.lock&&!['comp','chg','dchg','cagr'].includes(m.k)?Y:[st.y]))for(const e of ENT())if(inScope(e,y,{stat:1})){const v=m.get(e,y);if(ok(v))vals.push(v)}
  vals.sort((p,q)=>p-q);let d=[0,1];
  if(vals.length){const q=p=>vals[Math.min(vals.length-1,Math.max(0,Math.round(p*(vals.length-1))))];
    if(m.div){const e=Math.max(Math.abs(q(.05)),Math.abs(q(.95)))||1;d=[-e,e]}else d=[q(.02),q(.98)];if(d[0]===d[1])d[1]=d[0]+1}
  return _dom[key]=d}
let GMAX=1;
function gmaxNow(){if(st.lock)return GMAX;return Math.max(1,...ENT().filter(e=>inScope(e,st.y,{stat:1})).map(e=>gross(e,st.y)||0))}
function colorOf(m,v,d){if(!ok(v))return NODATA;if(m.cat)return EVTC[v]||'#4a4e56';let t=(v-d[0])/((d[1]-d[0])||1);if(m.div)t=(v/(Math.max(Math.abs(d[0]),Math.abs(d[1]))||1)+1)/2;if(m.rev)t=1-t;return m.div?ramp(DIV,t):ramp(seqC(),t)}
/* ================= features ================= */
function features(){
  const m=M(),y=st.y,d=domainFor(m),gm=gmaxNow();st.dom=d;
  const es=scope(y);const gk=growthKey(),gm2=METRICS.find(x=>x.k===gk);const growthM=['comp','chg','dchg','cagr'].includes(m.k);
  const hk=['g','gal','nsp'].includes(m.k)?m.k:'g';let hmax=1;for(const e of es){const v=hk==='g'?gross(e,y):val(e,y,hk);if(oper(e,y)&&v>hmax)hmax=v}
  const fs=[];
  for(const e of es){const L=locAt(e,y);if(!L||L.lat==null)continue;
    const g=gross(e,y)||0,v=m.get(e,y),op=oper(e,y),f=flags(e,y);
    const ex=op&&!ok(v)&&m.k==='comp'?1:0; // purple outline means excluded by the strict same-store rule, nothing else
    const part=op&&['chg','dchg','cagr'].includes(m.k)&&ok(v)&&!compOK(e,y,st.c)?1:0; // growth window includes a partial year (opening, relocation, closure)
    const gv=gm2.get(e,y),why=gk==='comp'&&!ok(gv)&&op?exShort(e,y,st.c):'';
    let lb='';if(st.lbl==='id')lb=String(e.s.id);else if(st.lbl==='sales')lb=op?money(g):'';
    else if(st.lbl==='growth')lb=op?(ok(gv)?pct(gv,gk==='cagr'?1:0)+(gk!=='comp'&&!compOK(e,y,st.c)?'*':''):(why||'N/A')):'';
    else if(st.lbl==='metric')lb=op?(m.cat?(v?({open:'NEW',close:'CLOSED',relo:'RELO'})[v]:''):ok(v)?m.f(v)+(part?'*':''):(m.k==='comp'?exShort(e,y,st.c):'N/A')):'';
    const ci=st.cmp.indexOf(e.key);const pri=e.key===st.sel?3:ci>=0?2:0;
    const hv=op?(hk==='g'?g:val(e,y,hk)):0;
    fs.push({type:'Feature',id:fs.length,geometry:{type:'Point',coordinates:[L.lng,L.lat]},properties:{key:e.key,part,c:ex?EXCL:colorOf(m,v,d),r:op?3+18*Math.sqrt(g/gm):5,g,hw:ok(hv)&&hv>0?hv/hmax:0,op:op?1:0,ex,ap:/approx|nonexact|none/.test(L.g)?1:0,sp:/[ocrutzi]/.test(f)?1:0,lb,pri,lp:pri?-pri:1-g/gm,cc:ci>=0?CCOL[ci]:'',id:String(e.s.id)}})}
  return{type:'FeatureCollection',features:fs}}
/* ================= basemap ================= */
const BM={
 dark:{bg:'#0E0F11',water:'#13202c',park:'#12171a',road1:'#4d525c',road2:'#30343b',label:'#B9BEC6',place:'#D7DBE0',halo:'#0E0F11',cty:'#F7931A',sat:0},
 street:{bg:'#ECEAE5',water:'#A9CBE0',park:'#D7E6CF',road1:'#FFFFFF',road2:'#FFFFFF',label:'#2a2d31',place:'#111316',halo:'#ffffff',cty:'#B35F00',sat:0,case:'#C9C4BA'},
 sat:{bg:'#0E0F11',water:'rgba(0,0,0,0)',park:'rgba(0,0,0,0)',road1:'rgba(255,255,255,.35)',road2:'rgba(255,255,255,.18)',label:'#ffffff',place:'#ffffff',halo:'#000000',cty:'#FFC57A',sat:1}};
const HEX_PLACES=['Alexandria','Arlington','Fairfax','Reston','Ashburn','Leesburg','Manassas','Woodbridge','Tysons','McLean','Vienna','Herndon','Sterling','Centreville','Chantilly','Springfield','Annandale','Burke','Falls Church','Gainesville','Dale City','Stafford','Lorton','Haymarket','South Riding','Dumfries','Purcellville','Merrifield','Lake Ridge','Bristow','Kingstowne','Fair Oaks'];
function applyBasemap(){if(!mapOK)return;const b=BM[st.bm],hx=st.disp==='heat'&&st.bm==='dark',hxa=st.disp==='heat';
  const sp=(id,p,v)=>{try{map.getLayer(id)&&map.setPaintProperty(id,p,v)}catch(e){}},sl=(id,p,v)=>{try{map.getLayer(id)&&map.setLayoutProperty(id,p,v)}catch(e){}};
  const cls=['get','class'],PL=['in',['get','name'],['literal',HEX_PLACES]];
  sp('bg','background-color',hx?'#0E0F11':b.bg);map.setLayoutProperty('sat','visibility',b.sat?'visible':'none');
  sp('water','fill-color',hx?'#101B27':b.water);sp('park','fill-color',hx?'#0E0F11':b.park);sp('roads-case','line-color',hx?'rgba(0,0,0,0)':b.case||'rgba(0,0,0,0)');
  sp('roads','line-color',hx?['match',cls,['motorway','trunk'],'#3B4049','primary','#2C3037','#262A30']:['match',cls,['motorway','trunk','primary'],b.road1,b.road2]);
  sp('roads','line-opacity',hx?['match',cls,['motorway','trunk'],0.9,'primary',0.55,0.4]:1);sp('streets','line-opacity',hx?0.4:1);
  for(const id of['road-lbl','street-lbl','place-lbl']){sp(id,'text-color',id==='place-lbl'?(hx?'#C9CDD3':b.place||b.label):b.label);sp(id,'text-halo-color',b.halo)}
  sp('road-lbl','text-opacity',hx?0.6:1);sp('street-lbl','text-opacity',hx?0.6:1);sp('place-lbl','text-halo-width',hx?2:1.8);
  sl('place-lbl','symbol-sort-key',['case',PL,0,['match',cls,'city',1,'town',2,3]]);
  try{map.getLayer('place-lbl')&&map.setFilter('place-lbl',hxa?['any',PL,['match',cls,['city','town','suburb'],true,false]]:['match',cls,['city','town','suburb','village'],true,false])}catch(e){}
  sl('place-lbl','text-size',hxa?['interpolate',['linear'],['zoom'],8,['case',PL,11.5,10],13,['case',PL,14,12.5]]:['interpolate',['linear'],['zoom'],8,11,13,14]);
  sp('streets','line-color',b.road2);
  sp('cty-l','line-color',b.cty);sp('cty-i','line-color',b.cty);{const g2=st.bm==='street'?'#8A8F98':st.bm==='sat'?'rgba(255,255,255,.55)':'#5B616B';sp('cty-l2','line-color',g2);sp('cty-i2','line-color',g2)}
  sp('cty-lbl','text-color',hxa?(st.bm==='street'?'#5B616B':'#8A9099'):'rgba(255,197,122,.75)');
  const dk=st.bm==='street'?'rgba(31,41,55,0.45)':'rgba(14,15,17,0.9)';
  if(st.disp==='pc')sp('st-c','circle-stroke-color',st.bm==='street'?'#1F2937':'#F2F3F5');
  else sp('st-c','circle-stroke-color',hxa?'#0E0F11':['case',['==',['get','ex'],1],'#C39BFF',['==',['get','op'],1],dk,'#A7ACB4']);
  bordStyle();
  sp('st-lbl','text-color',st.bm==='street'?'#111':'#F2F2F0');sp('st-lbl','text-halo-color',st.bm==='street'?'#fff':'#0E0F11')}
// territory outline stays solid orange (KG); dotted lines between counties in muted slate so they don't compete with gold bubbles
function bordStyle(){if(!mapOK)return;const sp=(id,p,v)=>{try{map.getLayer(id)&&map.setPaintProperty(id,p,v)}catch(e){}};
  sp('cty-i','line-color',st.bm==='street'?'rgba(71,85,105,0.40)':'rgba(156,163,175,0.34)');sp('cty-i','line-opacity',1)}
function initMap(counties){
  mapErr=null;
  if(!window.maplibregl)throw new Error('the map library did not load');
  if(!(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}})())throw new Error('this browser has WebGL turned off');
  if(map){try{map.remove()}catch(e){}map=null}
  map=new maplibregl.Map({container:'map',preserveDrawingBuffer:true,attributionControl:{compact:true,customAttribution:'Data: Virginia ABC · Pins: US Census, OSM'},
    style:{version:8,glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources:{esri:{type:'raster',tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,maxzoom:19,attribution:'Esri, Maxar, Earthstar Geographics'}},
      layers:[
      {id:'bg',type:'background',paint:{'background-color':'#0E0F11'}},
      {id:'sat',type:'raster',source:'esri',layout:{visibility:'none'},paint:{'raster-opacity':0.9}},
      ]},
    bounds:[[-77.78,38.27],[-77.02,39.33]],fitBoundsOptions:{padding:24}});
  map.addControl(new maplibregl.NavigationControl({showCompass:false}),'top-right');
  map.on('error',e=>{const msg=(e&&e.error&&e.error.message)||'';if(e.sourceId==='ofm'||e.sourceId==='esri'||/openfreemap|arcgis|Failed to fetch|NetworkError|AJAXError|fonts/i.test(msg)){if(!basemapErr){basemapErr=true;note('Basemap tiles did not load. Pins, boundaries and all analysis still work.')}}else console.warn(e&&e.error||e)});
  new ResizeObserver(()=>map&&map.resize()).observe($('#map'));
  const t0=setTimeout(()=>{if(!mapOK)showMapFallback('the map did not finish loading within 15 seconds')},15000);
  map.on('load',()=>{clearTimeout(t0);
    map.addSource('cty',{type:'geojson',data:counties});map.addSource('bord',{type:'geojson',data:window._BORD||{type:'FeatureCollection',features:[]}});
    window._baseLayers=[{id:'park',type:'fill',source:'ofm','source-layer':'park',paint:{'fill-color':'#12171a'}},
      {id:'water',type:'fill',source:'ofm','source-layer':'water',paint:{'fill-color':'#13202c'}},
      {id:'roads-case',type:'line',source:'ofm','source-layer':'transportation',filter:['match',['get','class'],['motorway','trunk','primary','secondary'],true,false],paint:{'line-color':'rgba(0,0,0,0)','line-width':['interpolate',['linear'],['zoom'],9,1.5,15,8]}},
      {id:'roads',type:'line',source:'ofm','source-layer':'transportation',filter:['match',['get','class'],['motorway','trunk','primary','secondary','tertiary','minor'],true,false],
        paint:{'line-color':['match',['get','class'],['motorway','trunk','primary'],'#454a53','#2b2f36'],'line-width':['interpolate',['linear'],['zoom'],9,['match',['get','class'],['motorway','trunk'],1.4,0.5],15,['match',['get','class'],['motorway','trunk','primary','secondary'],6,2.5]]}},
      {id:'streets',type:'line',source:'ofm','source-layer':'transportation',minzoom:13,filter:['match',['get','class'],['service','track'],true,false],paint:{'line-color':'#30343b','line-width':['interpolate',['linear'],['zoom'],13,0.4,17,3]}},
      // route numbers at region scale, street names once zoomed in (14+)
      {id:'road-lbl',type:'symbol',source:'ofm','source-layer':'transportation_name',minzoom:11,filter:['match',['get','class'],['motorway','trunk','primary','secondary','tertiary'],true,false],
        layout:{'symbol-placement':'line','text-field':['step',['zoom'],['coalesce',['get','ref'],['get','name']],14,['coalesce',['get','name'],['get','ref']]],'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],11,10.5,16,13],'symbol-spacing':280},paint:{'text-color':'#B9BEC6','text-halo-color':'#0E0F11','text-halo-width':1.6}},
      {id:'street-lbl',type:'symbol',source:'ofm','source-layer':'transportation_name',minzoom:14,filter:['match',['get','class'],['minor','service','residential','living_street','unclassified'],true,false],
        layout:{'symbol-placement':'line','text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],14,10,17,12.5],'symbol-spacing':220},paint:{'text-color':'#B9BEC6','text-halo-color':'#0E0F11','text-halo-width':1.6}},
      {id:'place-lbl',type:'symbol',source:'ofm','source-layer':'place',filter:['match',['get','class'],['city','town','suburb','village'],true,false],
        layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],8,11,13,14]},paint:{'text-color':'#D7DBE0','text-halo-color':'#0E0F11','text-halo-width':1.8}}];
    map.addLayer({id:'cty-f',type:'fill',source:'cty',paint:{'fill-color':'#F7931A','fill-opacity':0.02}});
    // territory: solid orange outline; dotted lines between counties (small cities drawn inside their county)
    map.addLayer({id:'cty-i',type:'line',source:'bord',filter:['==',['get','kind'],'inner'],layout:{'line-cap':'round'},paint:{'line-color':'#F7931A','line-width':1.3,'line-opacity':0.7,'line-dasharray':[0.1,2.2]}});
    map.addLayer({id:'cty-l',type:'line',source:'bord',filter:['==',['get','kind'],'outer'],paint:{'line-color':'#F7931A','line-width':2,'line-opacity':0.9}});
    // labels on their own sources: if the label font fails to load, boundaries and bubbles still draw
    map.addSource('ctyp',{type:'geojson',data:{type:'FeatureCollection',features:(counties.features||[]).map(f=>{const g=f.geometry;const ring=(g.type==='Polygon'?g.coordinates:g.coordinates.slice().sort((a,b)=>b[0].length-a[0].length)[0])[0];const c=ring.reduce((t,q)=>[t[0]+q[0]/ring.length,t[1]+q[1]/ring.length],[0,0]);return{type:'Feature',properties:{name:f.properties.name},geometry:{type:'Point',coordinates:c}}})}});
    map.addLayer({id:'cty-lbl',type:'symbol',source:'ctyp',maxzoom:11,layout:{'text-field':['upcase',['get','name']],'text-font':['Noto Sans Regular'],'text-size':11,'text-letter-spacing':0.08,'symbol-placement':'point'},paint:{'text-color':'rgba(255,197,122,.75)','text-halo-color':'#0E0F11','text-halo-width':1.5}});
    map.addSource('ta',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'ta-f',type:'fill',source:'ta',paint:{'fill-color':['get','col'],'fill-opacity':0.06}});
    map.addLayer({id:'ta-l',type:'line',source:'ta',paint:{'line-color':['get','col'],'line-width':1.5}});
    map.addLayer({id:'ta-p',type:'circle',source:'ta',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':5,'circle-color':['get','col'],'circle-stroke-color':'#000','circle-stroke-width':1}});
    map.addLayer({id:'ta-lbl',type:'symbol',source:'ta',filter:['all',['==',['geometry-type'],'Polygon'],['has','r']],layout:{'symbol-placement':'line','text-field':['concat',['to-string',['get','r']],' mi'],'text-font':['Noto Sans Regular'],'text-size':10.5,'symbol-spacing':400},paint:{'text-color':['get','col'],'text-halo-color':'#0E0F11','text-halo-width':1.5}});
    map.addSource('st',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    // hex heat map: sums of the heat measure per hexagon, 7 quantile classes, drawn under the rings and pins
    map.addSource('hex',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'hex-f',type:'fill',source:'hex',layout:{visibility:'none'},paint:{'fill-color':['get','col'],'fill-opacity':0.94,'fill-antialias':true}},'ta-f');
    map.addLayer({id:'hex-l',type:'line',source:'hex',layout:{visibility:'none'},paint:{'line-color':'#0E0F11','line-width':0.8}},'ta-f');
    map.addLayer({id:'hex-sel',type:'line',source:'hex',layout:{visibility:'none','line-join':'miter'},filter:['==',['get','hk'],''],paint:{'line-color':'#FFFFFF','line-width':2}},'ta-f');
    // per capita choropleth (jurisdiction level)
    map.addSource('pc',{type:'geojson',data:{type:'FeatureCollection',features:[]}});map.addSource('pcp',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'pc-f',type:'fill',source:'pc',layout:{visibility:'none'},paint:{'fill-color':['get','col'],'fill-opacity':0.82}},'ta-f');
    map.addLayer({id:'pc-l',type:'line',source:'pc',layout:{visibility:'none'},paint:{'line-color':'#0E0F11','line-width':1}},'ta-f');
    map.addLayer({id:'pc-sel',type:'line',source:'pc',layout:{visibility:'none'},filter:['==',['get','id'],''],paint:{'line-color':'#FFFFFF','line-width':2.5}},'ta-f');
    // thin muted boundary used in hex mode, drawn above the hexagons
    map.addLayer({id:'cty-l2',type:'line',source:'bord',filter:['==',['get','kind'],'outer'],layout:{visibility:'none'},paint:{'line-color':'#5B616B','line-width':1.2,'line-opacity':0.9}},'ta-f');
    map.addLayer({id:'cty-i2',type:'line',source:'bord',filter:['==',['get','kind'],'inner'],layout:{visibility:'none','line-cap':'round'},paint:{'line-color':'#5B616B','line-width':1,'line-opacity':0.9,'line-dasharray':[0.1,2.2]}},'ta-f');
    map.addLayer({id:'st-c',type:'circle',source:'st',layout:{'circle-sort-key':['-',['*',['get','pri'],1000],['get','r']]},paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['*',['get','r'],0.6],11,['get','r'],15,['*',['get','r'],1.6]],
      'circle-color':['case',['==',['get','op'],1],['get','c'],'rgba(0,0,0,0)'],'circle-opacity':['case',['>',['get','pri'],0],1,0.88],
      'circle-stroke-color':['case',['==',['get','ex'],1],'#C39BFF',['==',['get','op'],1],'#0E0F11','#A7ACB4'],'circle-stroke-width':['case',['==',['get','ex'],1],1.5,['==',['get','op'],1],1.15,1.5]}});
    map.addLayer({id:'st-cmp',type:'circle',source:'st',filter:['!=',['get','cc'],''],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['+',['*',['get','r'],0.6],4],11,['+',['get','r'],4],15,['+',['*',['get','r'],1.6],4]],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':['get','cc'],'circle-stroke-width':2.5}});
    map.addLayer({id:'st-ap',type:'circle',source:'st',filter:['==',['get','ap'],1],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['+',['*',['get','r'],0.6],3],11,['+',['get','r'],3],15,['+',['*',['get','r'],1.6],3]],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':'#FFD199','circle-stroke-width':1.2,'circle-stroke-opacity':0.9}});
    map.addLayer({id:'st-sel',type:'circle',source:'st',filter:['==',['get','key'],''],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['+',['*',['get','r'],0.6],5],11,['+',['get','r'],5],15,['+',['*',['get','r'],1.6],5]],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':'#FFFFFF','circle-stroke-width':2.2}});
    map.addLayer({id:'st-sel-o',type:'circle',source:'st',layout:{visibility:'none'},filter:['==',['get','key'],''],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,5,16,6.5],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':'#0E0F11','circle-stroke-width':4}},'st-sel');
    window._ST0={r:map.getPaintProperty('st-c','circle-radius'),sw:map.getPaintProperty('st-c','circle-stroke-width'),sel:map.getPaintProperty('st-sel','circle-radius'),selw:map.getPaintProperty('st-sel','circle-stroke-width'),cmp:map.getPaintProperty('st-cmp','circle-radius')};
    map.addSource('stl',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'st-lbl',type:'symbol',source:'stl',filter:['all',['!=',['get','lb'],''],['==',['get','pri'],0]],layout:{'text-field':['get','lb'],'text-font':['Noto Sans Regular'],'text-size':11,'symbol-sort-key':['get','lp'],'text-variable-anchor':['top','bottom','right','left'],'text-radial-offset':1.05,'text-padding':3,'text-allow-overlap':false},paint:{'text-color':'#F2F2F0','text-halo-color':'#0E0F11','text-halo-width':1.6}});
    // selected and compared stores always labeled, above everything else
    map.addLayer({id:'st-lbl-pri',type:'symbol',source:'stl',filter:['>',['get','pri'],0],layout:{'text-field':['case',['!=',['get','lb'],''],['concat','#',['get','id'],'  ',['get','lb']],['concat','#',['get','id']]],'text-font':['Noto Sans Regular'],'text-size':12,'text-offset':[0,1.4],'text-anchor':'top','text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#FFFFFF','text-halo-color':'#0E0F11','text-halo-width':2}});
    map.addLayer({id:'pc-lbl',type:'symbol',source:'pcp',layout:{visibility:'none','text-field':['format',['get','name'],{'font-scale':1},'\n',{},['get','lab'],{'font-scale':0.92}],'text-font':['Noto Sans Regular'],'text-size':['case',['==',['get','small'],1],10.5,12],'symbol-sort-key':['-',0,['get','ar']],'text-padding':2,'text-allow-overlap':false},paint:{'text-color':'#F2F3F5','text-halo-color':'#0E0F11','text-halo-width':1.8}});
    try{const cv=document.createElement('canvas');cv.width=cv.height=24;const cx=cv.getContext('2d');cx.fillStyle='rgba(14,15,17,0.94)';cx.strokeStyle='#4A4F57';cx.lineWidth=2;cx.beginPath();if(cx.roundRect)cx.roundRect(1,1,22,22,7);else cx.rect(1,1,22,22);cx.fill();cx.stroke();
      map.addImage('tagbg',{width:24,height:24,data:cx.getImageData(0,0,24,24).data},{pixelRatio:2,stretchX:[[9,15]],stretchY:[[9,15]],content:[7,5,17,19]});
      map.addLayer({id:'st-sel-tag',type:'symbol',source:'stl',filter:['>',['get','pri'],0],layout:{visibility:'none','text-field':['concat','#',['get','id']],'text-font':['Noto Sans Regular'],'text-size':11,'text-anchor':'bottom','text-offset':[0,-1.05],'icon-image':'tagbg','icon-text-fit':'both','icon-text-fit-padding':[2,6,1,6],'text-allow-overlap':true,'icon-allow-overlap':true,'symbol-sort-key':['-',0,['get','pri']]},paint:{'text-color':'#F2F3F5'}})}catch(e){}
    popup=new maplibregl.Popup({closeButton:false,closeOnClick:false,offset:10});
    map.on('mousemove','st-c',e=>{if(st.disp==='pc'&&!st.pc.stores)return;const fh=stHit(e.point);if(!fh.length){popup.remove();return}map.getCanvas().style.cursor='pointer';const k=fh[0].properties.key,en=byKey(k);if(!en)return;const m=M(),L=locAt(en,st.y),f=flags(en,st.y);
      popup.setLngLat(e.lngLat).setHTML(`<div class="pop"><b>Store ${en.s.id}</b> · ${esc(L.a)}<br><span class="mut">${esc(SHORT[L.j]||L.j||'')}${tagsTxt(en)}</span><br>FY${st.y}: <span class="m">${oper(en,st.y)?money(gross(en,st.y)):'not operating'}</span>${f?` <span class="mut">(${esc([...f].map(x=>FLAGTXT[x]).join(', '))})</span>`:''}${m.k!=='g'&&!m.cat?`<br>${esc(m.l)}: <span class="m">${ok(m.get(en,st.y))?esc(m.f(m.get(en,st.y))):m.k==='comp'&&oper(en,st.y)?'excluded ('+esc(whyNot(en,st.y,st.c))+')':(m.k==='sf'||m.k==='rent')?'N/A for FY'+st.y:'-'}</span>`:''}${st.lbl==='growth'&&growthKey()!==m.k?`<br>${esc(growthName())}: <span class="m">${ok(growthOf(en,st.y))?pct(growthOf(en,st.y)):'excluded ('+esc(whyNot(en,st.y,st.c))+')'}</span>`:''}${/approx|nonexact|none/.test(L.g)?'<br><span class="mut">Pin approximate</span>':''}</div>`).addTo(map)});
    map.on('mouseleave','st-c',()=>{map.getCanvas().style.cursor='';popup.remove()});
    map.on('click',e=>{
      if(st.ta.mode==='pin'){taSetCenter([e.lngLat.lng,e.lngLat.lat],'Dropped pin');return}
      if(st.ta.mode==='poly'){st.ta.draft.push([e.lngLat.lng,e.lngLat.lat]);paintTA();return}
      const f=stHit(e.point);if(f.length){selectEnt(f[0].properties.key,false);return}
      if(st.disp==='pc'){const h=map.queryRenderedFeatures(e.point,{layers:['pc-f']});if(h.length){pcSelect(h[0].properties.id,false);if(st.tab!=='percap'&&!isMob())setTab('percap');return}if(st.pc.sel){pcSelect(st.pc.sel,false);return}}
      if(st.disp==='heat'){const h=map.queryRenderedFeatures(e.point,{layers:['hex-f']});if(h.length){if(h[0].properties.hk===HEXSEL)hexClear();else hexSelect(h[0].properties.hk);return}if(HEXSEL){hexClear();return}}
      taClick(e)});
    map.on('mousemove','pc-f',e=>{if(st.disp!=='pc'||!PC)return;if(st.pc.stores&&stHit(e.point).length)return;const f=e.features&&e.features[0];if(!f)return;map.getCanvas().style.cursor='pointer';const a=pcArea(f.properties.id);if(!a)return;const r=pcRow(a,st.y),M0=PCM[st.pc.m];
      popup.setLngLat(e.lngLat).setHTML(`<div class="pop"><b>${esc(a.name)}</b><br>${esc(M0.l)}, FY${st.y}: <span class="m">${ok(r.v)?esc(M0.f(r.v)):'no store'}</span><br><span class="mut">${num(r.pop)} residents · ${r.n} stores · ${money(r.g)} sales</span></div>`).addTo(map)});
    map.on('mouseleave','pc-f',()=>{map.getCanvas().style.cursor='';popup.remove()});
    map.on('mousemove','hex-f',e=>{if(!stHit(e.point).length)map.getCanvas().style.cursor='pointer'});
    map.on('mouseleave','hex-f',()=>{map.getCanvas().style.cursor=''});
    map.on('mousemove',e=>{if(st.ta.mode||!st.ta.areas.length)return;const p=e.point;const h=map.queryRenderedFeatures([[p.x-5,p.y-5],[p.x+5,p.y+5]],{layers:['ta-l','ta-p']});if(h.length&&!map.queryRenderedFeatures(p,{layers:['st-c']}).length)map.getCanvas().style.cursor='pointer';else if(map.getCanvas().style.cursor==='pointer'&&!map.queryRenderedFeatures(p,{layers:['st-c']}).length)map.getCanvas().style.cursor=''});
    map.on('moveend',()=>saveHash());map.on('zoomend',()=>paintLegend());
    try{const at=document.querySelector('.maplibregl-ctrl-attrib');if(at){at.classList.remove('maplibregl-compact-show');at.removeAttribute('open')}}catch(e){}
    try{map.addSource('ofm',{type:'vector',url:'https://tiles.openfreemap.org/planet'});for(const l of window._baseLayers)map.addLayer(l,'cty-f');for(const id of ['cty-lbl','place-lbl'])if(map.getLayer(id))map.moveLayer(id,'ta-f')}catch(err){basemapErr=true;note('Basemap tiles did not load. Pins and boundaries still work.')}
    mapOK=true;$('#mstate').classList.add('hide');applyBasemap();
    if(st._view){try{map.jumpTo(st._view)}catch(e){}st._view=null}
    render()});
}
function showMapFallback(why){
  mapOK=false;mapErr=why;$('#mstate').classList.remove('hide');
  $('#msin').innerHTML=`<div class="err">The map could not start: ${esc(why)}.</div><div class="note">Every panel, table and export still works. The store list below follows the same filters and metric.</div><div class="btns" style="justify-content:center"><button class="btn" id="mretry">Retry map</button></div><div class="scroll" style="max-height:52vh;margin-top:10px;text-align:left"><table id="fbl"></table></div>`;
  $('#mretry').onclick=retryMap;paintFallback()}
function paintFallback(){const t=$('#fbl');if(!t)return;const m=M(),y=st.y;
  const es=scope(y).map(e=>({e,v:m.get(e,y)})).sort((p,q)=>(ok(q.v)?q.v:-1e18)*(m.rev?-1:1)-(ok(p.v)?p.v:-1e18)*(m.rev?-1:1));
  const two=m.k!=='g';t.innerHTML=`<tr><th class="t">Store</th><th>${esc(m.l)}</th>${two?`<th>FY${y} sales</th>`:''}</tr>`+es.map(o=>`<tr class="clk" data-k="${o.e.key}"><td class="t">${o.e.s.id} · ${esc(locAt(o.e,y).a)}</td><td class="n">${esc(m.cat?(o.v||''):m.f(o.v))}</td>${two?`<td class="n">${money(gross(o.e,y))}</td>`:''}</tr>`).join('');
  t.onclick=ev=>{const r=ev.target.closest('tr[data-k]');if(r)selectEnt(r.dataset.k,false)}}
let _cty=null;
function retryMap(){$('#msin').innerHTML='<div class="mono mut">Starting map…</div>';
  const go=()=>{try{initMap(_cty)}catch(e){showMapFallback(e.message)}};
  if(!window.maplibregl){loadLib('maplibre').then(go).catch(()=>showMapFallback('the map library could not be downloaded'))}else go()}
function paintMap(){
  paintLegend();
  if(!mapOK){paintFallback();return}
  const fc=features();map.getSource('st').setData(fc);map.getSource('stl').setData(fc);
  map.setFilter('st-sel',['==',['get','key'],st.sel||'']);
  $('#mempty').classList.toggle('hide',fc.features.length>0);
  map.setFilter('st-sel-o',['==',['get','key'],st.sel||'']);
  const heat=st.disp==='heat',pcm=st.disp==='pc',bub=!heat&&!pcm,lay=(l,v)=>{if(map.getLayer(l))map.setLayoutProperty(l,'visibility',v?'visible':'none')},pp=(l,p,v)=>{if(map.getLayer(l))map.setPaintProperty(l,p,v)};
  for(const l of ['hex-f','hex-l','hex-sel','cty-l2','cty-i2','st-sel-o','st-sel-tag'])lay(l,heat);
  for(const l of ['cty-i','cty-f','st-lbl-pri','st-ap'])lay(l,bub);for(const l of ['cty-lbl','st-lbl','st-cmp','st-sel'])lay(l,!pcm);
  lay('cty-l',!heat);for(const l of ['pc-f','pc-l','pc-sel','pc-lbl'])lay(l,pcm);lay('st-c',!pcm||st.pc.stores);
  if(pcm){$('#mempty').classList.add('hide');paintPC();pp('pc-f','fill-opacity',st.bm==='sat'?0.62:0.82);pp('pc-l','line-color',st.bm==='street'?'#FFFFFF':'#0E0F11')}
  if(heat){paintHex();paintLegend()}else hexClear(true);
  applyBasemap();
  if(pcm){// stores as small hollow dots over the choropleth, to show clustering and border effects
    pp('st-c','circle-radius',['interpolate',['linear'],['zoom'],8,2.4,12,3.4,15,4.5]);pp('st-c','circle-color','rgba(0,0,0,0)');pp('st-c','circle-opacity',1);pp('st-c','circle-stroke-opacity',['case',['==',['get','op'],1],0.95,0]);pp('st-c','circle-stroke-width',1.1);paintTA();return}
  // hex mode: pins hidden at regional zoom, small white dots with a dark outline from zoom ~10; selected and compared stores always show
  const S0=window._ST0||{},vis=['interpolate',['linear'],['zoom'],HEX_PIN_Z-0.4,['case',['>',['get','pri'],0],1,0],HEX_PIN_Z+0.8,0.95];
  pp('st-c','circle-radius',heat?['interpolate',['linear'],['zoom'],9,1.6,13,2,16,2.6]:S0.r);
  pp('st-c','circle-color',heat?['case',['==',['get','op'],1],'#FFFFFF','rgba(0,0,0,0)']:['case',['==',['get','op'],1],['get','c'],'rgba(0,0,0,0)']);
  pp('st-c','circle-opacity',heat?vis:['case',['>',['get','pri'],0],1,0.88]);
  pp('st-c','circle-stroke-opacity',heat?vis:['case',['==',['get','op'],1],st.bm==='street'?1:0.9,1]);
  pp('st-c','circle-stroke-width',heat?1:S0.sw);
  pp('st-sel','circle-radius',heat?['interpolate',['linear'],['zoom'],8,5,16,6.5]:S0.sel);
  pp('st-sel','circle-stroke-width',heat?1.6:S0.selw);
  pp('st-cmp','circle-radius',heat?['interpolate',['linear'],['zoom'],8,5,16,6.5]:S0.cmp);
  paintTA()}
/* hex heat map. One fixed grid (hexagons about 4.3 mi across) at every zoom, so a hexagon's total and class never change on pan or zoom.
   Classes are quantiles of the hexagons that hold at least one operating store. With "Lock scale" on, the class breaks come from the latest FY,
   so colors mean the same dollars in every year; with it off they come from the selected FY. */
const HEXC=['#303E66','#48597C','#69738A','#908A87','#BD9F6B','#E9B64F','#FFE78B'];
const HEXKM=4,HEX_PIN_Z=10.4;
let HEX={km:HEXKM,br:[],cls:[],hk:'g',n:0,tot:0,min:0,max:0,ref:2025,by:new Map()},HEXSEL='';
// store hit test: a few pixels of slack so small pins are tappable; in hex mode, pins hidden at regional zoom are ignored unless selected or compared
const stHit=pt=>{if(!mapOK||(st.disp==='pc'&&!st.pc.stores))return[];const s=st.disp==='heat'?7:3;let f=map.queryRenderedFeatures([[pt.x-s,pt.y-s],[pt.x+s,pt.y+s]],{layers:['st-c']});
  if(st.disp==='heat'&&map.getZoom()<HEX_PIN_Z)f=f.filter(x=>x.properties.pri>0);
  if(st.disp!=='heat')f=f.filter(x=>{const c=map.project(x.geometry.coordinates),r=(x.properties.r||5)*(map.getZoom()<=8?0.6:map.getZoom()>=15?1.6:1)+3;return Math.hypot(c.x-pt.x,c.y-pt.y)<=Math.max(r,s+2)});
  return f.sort((a,b)=>{const A=map.project(a.geometry.coordinates),B=map.project(b.geometry.coordinates);return Math.hypot(A.x-pt.x,A.y-pt.y)-Math.hypot(B.x-pt.x,B.y-pt.y)})};
const hexKey=m=>['g','gal','nsp'].includes(m.k)?m.k:'g';
const hexFmt=hk=>hk==='gal'?(v=>shortM(v)+' gal'):(v=>'$'+shortM(v));
const HX_R=6378137,HX_D=Math.PI/180,HX_S=HEXKM*1000/Math.cos(38.8*HX_D),HX_3=Math.sqrt(3);
function hexOf(lat,lng){const x=HX_R*lng*HX_D,yy=HX_R*Math.log(Math.tan(Math.PI/4+lat*HX_D/2));
  const q=(HX_3/3*x-yy/3)/HX_S,r=(2/3*yy)/HX_S;let rx=Math.round(q),rz=Math.round(r),ry=Math.round(-q-r);const dx=Math.abs(rx-q),dz=Math.abs(rz-r),dy=Math.abs(ry+q+r);
  if(dx>dy&&dx>dz)rx=-ry-rz;else if(dz>=dy)rz=-rx-ry;return[rx,rz]}
function hexAgg(y,hk){const bins=new Map();if(!Y.includes(y))return bins;
  for(const e of scope(y)){if(!oper(e,y))continue;const L=locAt(e,y);if(!L||L.lat==null)continue;const v=hk==='g'?gross(e,y):val(e,y,hk);if(!ok(v)||(v<=0&&hk!=='nsp'))continue; // a store's loss counts against its hexagon
    const [q,r]=hexOf(L.lat,L.lng),k=q+','+r;let b=bins.get(k);if(!b){b={k,q,r,v:0,n:0,top:null,tv:-1,es:[]};bins.set(k,b)}b.v+=v;b.n++;b.es.push(e);if(v>b.tv){b.tv=v;b.top=e}}
  return bins}
function hexBreaks(vals){const vs=vals.slice().sort((a,b)=>a-b);const K=Math.min(HEXC.length,vs.length);const br=[];
  for(let i=1;i<K;i++){const t=vs[Math.floor(i*vs.length/K)];if(!br.includes(t)&&t>vs[0])br.push(t)}return{br,min:vs[0]||0,max:vs[vs.length-1]||0}}
function hexBins(){
  const y=st.y,m=M(),hk=hexKey(m),ref=st.lock?Y[Y.length-1]:y;
  const cur=hexAgg(y,hk),arr=[...cur.values()];const B=hexBreaks([...(ref===y?cur:hexAgg(ref,hk)).values()].map(b=>b.v));
  const K=B.br.length+1,pal=K<=1?[HEXC[HEXC.length-1]]:Array.from({length:K},(_,i)=>HEXC[Math.round(i*(HEXC.length-1)/(K-1))]);
  const prev=hexAgg(y-1,hk);const tot=arr.reduce((a,b)=>a+b.v,0);const vs=arr.map(b=>b.v).sort((a,b)=>a-b);
  arr.sort((a,b)=>b.v-a.v).forEach((b,i)=>{b.rank=i+1;b.cl=B.br.filter(t=>b.v>=t).length;const p=prev.get(b.k);b.pv=p?p.v:null;b.pn=p?p.n:0});
  const toLL=(mx,my)=>[mx/HX_R/HX_D,(2*Math.atan(Math.exp(my/HX_R))-Math.PI/2)/HX_D];
  const fs=arr.map((b,i)=>{const cx=HX_S*HX_3*(b.q+b.r/2),cy=HX_S*1.5*b.r;const ring=[];for(let j=0;j<=6;j++){const a=(60*(j%6)-30)*HX_D;ring.push(toLL(cx+HX_S*Math.cos(a),cy+HX_S*Math.sin(a)))}
    return{type:'Feature',id:i,geometry:{type:'Polygon',coordinates:[ring]},properties:{hk:b.k,v:b.v,n:b.n,cl:b.cl,col:pal[b.cl]}}});
  HEX={km:HEXKM,br:B.br,cls:pal,hk,n:arr.length,tot,min:B.min,max:B.max,ref,y,by:new Map(arr.map(b=>[b.k,b])),curMin:vs[0]||0,curMax:vs[vs.length-1]||0,hasPrev:Y.includes(y-1)};
  return{type:'FeatureCollection',features:fs}}
function paintHex(){if(!mapOK)return;map.getSource('hex').setData(hexBins());if(HEXSEL&&!HEX.by.has(HEXSEL))HEXSEL='';applyHexSel();hexCard()}
function applyHexSel(){if(!mapOK||!map.getLayer('hex-f'))return;map.setFilter('hex-sel',['==',['get','hk'],HEXSEL]);const o=HEXSEL?['case',['==',['get','hk'],HEXSEL],0.94,0.4]:0.94,o2=HEXSEL?['case',['==',['get','hk'],HEXSEL],0.5,0.25]:0.5;map.setPaintProperty('hex-f','fill-opacity',['interpolate',['linear'],['zoom'],11.5,o,13.5,o2])}
function hexSelect(k){HEXSEL=k;applyHexSel();hexCard();paintLegend()}
function hexClear(silent){const had=!!HEXSEL;HEXSEL='';applyHexSel();const c=$('#hexcard');if(c)c.classList.add('hide');if(had&&!silent)paintLegend()}
const titleCase=s=>s.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase());
// locality from the geocoded address: 'STREET, CITY, VA, ZIP' (Census) or '..., Locality, X County, Virginia, ZIP, United States' (OSM)
function addrCity(r){const p=(r||'').split(',').map(s=>s.trim());const i=p.findIndex((s,k)=>k>0&&/^(VA|Virginia)$/i.test(s));if(i<1)return'';let j=i-1;if(/County$/i.test(p[j]))j--;return j>=0&&!/^\d/.test(p[j])?titleCase(p[j]):''}
function hexArea(b){const y=st.y,cnt=new Map(),jur=new Set();
  for(const e of b.es){const L=locAt(e,y);if(L.j)jur.add(SHORT[L.j]||L.j);const c=addrCity(L.r);if(c)cnt.set(c,(cnt.get(c)||0)+1)}
  const cities=[...cnt.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);return{name:cities.slice(0,2).join(' · ')||[...jur].join(' · ')||'Hexagon',jur:[...jur].join(' · '),fromCity:cities.length>0}}
function hexCard(){const c=$('#hexcard');if(!c)return;const b=HEXSEL&&HEX.by.get(HEXSEL);if(!b||st.disp!=='heat'){c.classList.add('hide');return}
  const hk=HEX.hk,y=st.y,mv=hk==='gal'?num:money,lab={g:'Gross sales',gal:'Gallons',nsp:'Net store profit'}[hk],A=hexArea(b);
  const ch=b.pv>0?b.v/b.pv-1:null;
  const cell=(l,v,cls='')=>`<div class="hc"><span>${l}</span><b class="m ${cls}">${v}</b></div>`;
  c.innerHTML=`<div class="hh"><div><div class="hn">${esc(A.name)}</div><div class="hs2">${esc(A.jur)}</div></div><button class="hx" id="hexx" aria-label="Close hexagon details">✕</button></div><div class="hg">`+
    cell(`FY${y} ${hk==='g'?'sales':lab.toLowerCase()}`,esc(mv(b.v)))+cell('Stores',String(b.n))+cell('Avg / store',esc(mv(b.v/b.n)))+
    cell(HEX.hasPrev?`vs FY${y-1}`:'YoY',ch==null?'n/a':esc(pct(ch,1)),ch==null?'':ch>=0?'up':'down')+
    cell('Share',HEX.tot>0?(b.v/HEX.tot*100).toFixed(1)+'%':'-')+cell('Rank',`${ord(b.rank)} / ${HEX.n}`)+
    `</div><div class="hf">Top: <button class="lnk" data-hk="${esc(b.top.key)}">#${b.top.s.id} ${esc(locAt(b.top,y).a)}</button><br>${HEX.hasPrev?(ch==null?`No stores in this hexagon in FY${y-1}. `:`Change is all stores in the hexagon each year (FY${y-1}: ${b.pn}), not same-store. `):''}${A.fromCity?'Name from store address localities.':''}</div>`;
  c.classList.remove('hide');$('#hexx').onclick=()=>hexClear();const tb=c.querySelector('[data-hk]');if(tb)tb.onclick=()=>selectEnt(tb.dataset.hk,true)}
function paintLegend(){
  const m=M(),d=domainFor(m),gm=gmaxNow();
  let h='';
  const shown=scope(st.y).length,pop=population(st.y).length;
  h+=`<div class="cnt mono">${shown} of ${pop} stores shown${st.j.size||st.gl!=='all'||st.stat!=='op'?' (filtered)':''}</div>`;
  $('#legend').classList.toggle('hx',st.disp==='heat');
  $('#legend').classList.toggle('pcl',st.disp==='pc');
  if(st.disp==='pc'){if(!PC){$('#legend').innerHTML='<div class="note">Population data did not load.</div>';return}
    const pm=st.pc.m,M0=PCM[pm],dd=pcDomain(),rp=pm==='rps',lo=rp?dd[1]:dd[0],hi=rp?dd[0]:dd[1];
    const endL=rp?`${shortK(dd[1])} · fewer stores`:esc(M0.f(dd[0])),endR=rp?`${shortK(dd[0])} · denser stores`:esc(M0.f(dd[1]));
    const noS=st.pc.geo==='j'&&pcAreas('j').some(a=>!ok(pcRow(a,st.y).v));
    $('#legend').innerHTML=`<div class="lt"><span>${esc(M0.l)} · FY${st.y}${st.pc.geo==='m'?' · cities merged':''}</span></div><div class="bar" style="background:linear-gradient(90deg,${HEXC.join(',')})"></div><div class="ends"><span>${endL}</span><span>${endR}</span></div>`+
      `<div class="keys">${noS?`<span><i class="k" style="background:${pcNull()};border-color:#4a4e56"></i>No ABC store</span>`:''}${st.pc.stores?'<span><i class="k" style="background:none;border-color:#F2F3F5"></i>ABC store</span>':''}</div>`+
      `<div class="note hn2">${st.lock?`Scale fixed FY${Y[0]} to FY${Y[Y.length-1]} (Lock scale)`:`Scale: FY${st.y} only`}. ${rp?'Brighter = fewer residents per store.':'Brighter = higher.'}${pm==='g'?' Nominal $.':''}</div>`;return}
  if(st.disp==='heat'){const hk=hexKey(m),hl={g:'Gross sales',gal:'Gallons',nsp:'Net store profit'}[hk],fm=hexFmt(hk),K=HEX.cls.length,E=[HEX.min,...HEX.br,HEX.max];
    const sb=HEXSEL&&HEX.by.get(HEXSEL),sc=sb?sb.cl:-1,mi=(HEXKM*Math.sqrt(3)/1.609).toFixed(1),mid=Math.floor(K/2);
    const rng=i=>i<K-1?`${fm(E[i])}–${fm(E[i+1]).replace('$','')}`:`${fm(E[i])}+`;
    h=`<div class="lt"><span>${hl} per hexagon · FY${st.y}</span><span class="lx" aria-hidden="true">▾</span></div>`+
      `<div class="strip">${HEX.cls.map((c,i)=>`<i style="background:${c}"${i===sc?' class="on"':''} title="${esc(rng(i))}"></i>`).join('')}</div>`+
      (K?`<div class="ends3"><span>${esc(fm(E[0]))}</span><span>${K>2?esc(rng(mid)):''}</span><span>${esc(K>1?fm(E[K-1])+'+':fm(E[1]))}</span></div>`:'')+
      `<div class="hexk">${HEX.cls.map((c,i)=>`<span${i===sc?' class="on"':''}><i style="background:${c}"></i>${esc(rng(i))}</span>`).join('')}</div>`+
      `<div class="note hn2">${shown} of ${pop} stores shown${st.j.size||st.gl!=='all'||st.stat!=='op'?' (filtered)':''}. ${HEX.n} hexagons, each about ${mi} mi across, fixed at every zoom. Classes are quantiles${st.lock?` of FY${HEX.ref} hexagons (Lock scale on), so colors mean the same dollars in every year`:` of FY${st.y} hexagons`}.${HEX.curMax>HEX.max?` Some FY${st.y} hexagons exceed the FY${HEX.ref} top value.`:''}${hk!==m.k?` "${esc(m.l)}" is not additive, so hexagons show gross sales.`:''}</div>`;
    $('#legend').innerHTML=h;return}
  else if(m.cat)h+=`<div>${esc(m.l)}, FY${st.c+1} to FY${st.y}</div><div style="display:flex;gap:10px;margin-top:4px">${Object.entries({open:'Opened',close:'Closed',relo:'Relocated'}).map(([k,l])=>`<span><i class="sw" style="background:${EVTC[k]}"></i>${l}</span>`).join('')}<span><i class="sw" style="background:#4a4e56"></i>None</span></div>`;
  else{const cols=m.div?DIV:(m.rev?[...seqC()].reverse():seqC());const e=Math.max(Math.abs(d[0]),Math.abs(d[1]));
    h+=`<div>${esc(m.l)}, FY${st.y}${m.div?' vs FY'+st.c:''}${st.lock&&!m.div?' · scale locked to FY2025':''}</div><div class="bar" style="background:linear-gradient(90deg,${cols.join(',')})"></div>`+
      (m.div?`<div class="ends"><span>${esc(m.f(-e))}</span><span>0</span><span>${esc(m.f(e))}</span></div>`:`<div class="ends"><span>${esc(m.f(m.rev?d[1]:d[0]))}</span><span>${esc(m.f(m.rev?d[0]:d[1]))}</span></div>`)}
  if(st.disp!=='heat'){const cand=[2.5e5,5e5,1e6,2e6,5e6,1e7,1.5e7,2e7].filter(x=>x<=gm*1.02);const steps=cand.slice(-3);const z=mapOK?map.getZoom():10,zf=z<=8?0.6:z>=15?1.6:z<=11?0.6+(z-8)/3*0.4:1+(z-11)/4*0.6;
    const gm2=m.k==='comp',na2=['chg','dchg','cagr','sf','rent','occ'].includes(m.k),pt2=['chg','dchg','cagr'].includes(m.k);
    h+=`<div class="sz">${steps.map(s=>{const r=(3+18*Math.sqrt(s/gm))*zf;return`<span><i style="width:${2*r}px;height:${2*r}px"></i>${money(s,0)}</span>`}).join('')}<span style="align-self:center;max-width:90px">Bubble size = gross sales${st.lock?' (locked)':''}</span></div>
    <div class="keys">${gm2?`<span><i class="k" style="background:${EXCL};border-color:#C39BFF"></i>Excluded by rule${m.k==='comp'?' (label: NEW, RELO, CLOSED, TEMP)':''}</span>`:`<span><i class="k" style="background:${NODATA};border-color:#4a4e56"></i>${na2?'Not available':'Not published'}</span>`}${pt2?'<span>* partial year in window</span>':''}<span><i class="k" style="background:none;border-color:#A7ACB4"></i>Not operating</span><span><i class="k" style="background:none;border-color:#FFD199"></i>Approx. pin</span>${st.cmp.length?`<span><i class="k" style="background:none;border-color:${CCOL[0]};border-width:2px"></i>Compared</span>`:''}</div>`}
  if(st.lbl!=='none')h+=`<div class="note" style="margin-top:3px">Labels: ${({id:'store number',sales:'FY'+st.y+' gross sales',growth:growthName()+' FY'+st.c+' to FY'+st.y,metric:esc(m.l)})[st.lbl]}. Dense areas hide overlapping labels; zoom in for all.</div>`;
  $('#legend').innerHTML=h}
