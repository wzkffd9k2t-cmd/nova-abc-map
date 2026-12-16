/* ================= colour / scales ================= */
const SEQ=['#3a2a14','#6b4410','#a8620f','#F7931A','#FFC57A','#FFEBD0'];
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
function colorOf(m,v,d){if(!ok(v))return NODATA;if(m.cat)return EVTC[v]||'#4a4e56';let t=(v-d[0])/((d[1]-d[0])||1);if(m.div)t=(v/(Math.max(Math.abs(d[0]),Math.abs(d[1]))||1)+1)/2;if(m.rev)t=1-t;return m.div?ramp(DIV,t):ramp(SEQ,t)}
/* ================= features ================= */
function features(){
  const m=M(),y=st.y,d=domainFor(m),gm=gmaxNow();st.dom=d;
  const es=scope(y);const gk=growthKey(),gm2=METRICS.find(x=>x.k===gk);const growthM=['comp','chg','dchg','cagr'].includes(m.k);
  const hk=['g','gal','nsp'].includes(m.k)?m.k:'g';let hmax=1;for(const e of es){const v=hk==='g'?gross(e,y):val(e,y,hk);if(oper(e,y)&&v>hmax)hmax=v}
  const fs=[];
  for(const e of es){const L=locAt(e,y);if(!L||L.lat==null)continue;
    const g=gross(e,y)||0,v=m.get(e,y),op=oper(e,y),f=flags(e,y);
    const ex=op&&!ok(v)&&(growthM||m.k==='sf'||m.k==='rent')?1:0; // operating but excluded by the metric's rule
    const gv=gm2.get(e,y),why=gk==='comp'&&!ok(gv)&&op?exShort(e,y,st.c):'';
    let lb='';if(st.lbl==='id')lb=String(e.s.id);else if(st.lbl==='sales')lb=op?money(g):'';
    else if(st.lbl==='growth')lb=op?(ok(gv)?pct(gv,gk==='cagr'?1:0):(why||'N/A')):'';
    else if(st.lbl==='metric')lb=op?(m.cat?(v?({open:'NEW',close:'CLOSED',relo:'RELO'})[v]:''):ok(v)?m.f(v):(m.k==='comp'?exShort(e,y,st.c):'N/A')):'';
    const ci=st.cmp.indexOf(e.key);const pri=e.key===st.sel?3:ci>=0?2:0;
    const hv=op?(hk==='g'?g:val(e,y,hk)):0;
    fs.push({type:'Feature',id:fs.length,geometry:{type:'Point',coordinates:[L.lng,L.lat]},properties:{key:e.key,c:ex?EXCL:colorOf(m,v,d),r:op?3+18*Math.sqrt(g/gm):5,g,hw:ok(hv)&&hv>0?hv/hmax:0,op:op?1:0,ex,ap:/approx|nonexact|none/.test(L.g)?1:0,sp:/[ocrutzi]/.test(f)?1:0,lb,pri,lp:pri?-pri:1-g/gm,cc:ci>=0?CCOL[ci]:'',id:String(e.s.id)}})}
  return{type:'FeatureCollection',features:fs}}
/* ================= basemap ================= */
const BM={
 dark:{bg:'#0E0F11',water:'#13202c',park:'#12171a',road1:'#4d525c',road2:'#30343b',label:'#B9BEC6',place:'#D7DBE0',halo:'#0E0F11',cty:'#F7931A',sat:0},
 street:{bg:'#ECEAE5',water:'#A9CBE0',park:'#D7E6CF',road1:'#FFFFFF',road2:'#FFFFFF',label:'#2a2d31',place:'#111316',halo:'#ffffff',cty:'#B35F00',sat:0,case:'#C9C4BA'},
 sat:{bg:'#0E0F11',water:'rgba(0,0,0,0)',park:'rgba(0,0,0,0)',road1:'rgba(255,255,255,.35)',road2:'rgba(255,255,255,.18)',label:'#ffffff',place:'#ffffff',halo:'#000000',cty:'#FFC57A',sat:1}};
function applyBasemap(){if(!mapOK)return;const b=BM[st.bm];
  const sp=(id,p,v)=>{try{map.getLayer(id)&&map.setPaintProperty(id,p,v)}catch(e){}};
  sp('bg','background-color',b.bg);map.setLayoutProperty('sat','visibility',b.sat?'visible':'none');
  sp('water','fill-color',b.water);sp('park','fill-color',b.park);sp('roads-case','line-color',b.case||'rgba(0,0,0,0)');
  sp('roads','line-color',['match',['get','class'],['motorway','trunk','primary'],b.road1,b.road2]);
  for(const id of['road-lbl','street-lbl','place-lbl']){sp(id,'text-color',id==='place-lbl'?(b.place||b.label):b.label);sp(id,'text-halo-color',b.halo)}
  sp('streets','line-color',b.road2);
  sp('cty-l','line-color',b.cty);sp('st-c','circle-stroke-color',st.bm==='street'?'#ffffff':'#0E0F11');sp('st-lbl','text-color',st.bm==='street'?'#111':'#F2F2F0');sp('st-lbl','text-halo-color',st.bm==='street'?'#fff':'#0E0F11')}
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
    map.addSource('cty',{type:'geojson',data:counties});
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
    map.addLayer({id:'cty-l',type:'line',source:'cty',paint:{'line-color':'#F7931A','line-width':1.6,'line-opacity':0.75,'line-dasharray':[3,2]}});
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
    map.addLayer({id:'hex-f',type:'fill',source:'hex',layout:{visibility:'none'},paint:{'fill-color':['get','col'],'fill-opacity':0.78}},'ta-f');
    map.addLayer({id:'hex-l',type:'line',source:'hex',layout:{visibility:'none'},paint:{'line-color':'#0E0F11','line-width':1,'line-opacity':0.85}},'ta-f');
    map.addLayer({id:'st-c',type:'circle',source:'st',layout:{'circle-sort-key':['get','pri']},paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['*',['get','r'],0.6],11,['get','r'],15,['*',['get','r'],1.6]],
      'circle-color':['case',['==',['get','op'],1],['get','c'],'rgba(0,0,0,0)'],'circle-opacity':['case',['>',['get','pri'],0],1,0.88],
      'circle-stroke-color':['case',['==',['get','ex'],1],'#C39BFF',['==',['get','op'],1],'#0E0F11','#A7ACB4'],'circle-stroke-width':['case',['==',['get','ex'],1],1.5,['==',['get','op'],1],1,1.5]}});
    map.addLayer({id:'st-cmp',type:'circle',source:'st',filter:['!=',['get','cc'],''],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['+',['*',['get','r'],0.6],4],11,['+',['get','r'],4],15,['+',['*',['get','r'],1.6],4]],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':['get','cc'],'circle-stroke-width':2.5}});
    map.addLayer({id:'st-ap',type:'circle',source:'st',filter:['==',['get','ap'],1],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['+',['*',['get','r'],0.6],3],11,['+',['get','r'],3],15,['+',['*',['get','r'],1.6],3]],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':'#FFD199','circle-stroke-width':1.2,'circle-stroke-opacity':0.9}});
    map.addLayer({id:'st-sel',type:'circle',source:'st',filter:['==',['get','key'],''],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['+',['*',['get','r'],0.6],5],11,['+',['get','r'],5],15,['+',['*',['get','r'],1.6],5]],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':'#FFFFFF','circle-stroke-width':2.2}});
    map.addSource('stl',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'st-lbl',type:'symbol',source:'stl',filter:['all',['!=',['get','lb'],''],['==',['get','pri'],0]],layout:{'text-field':['get','lb'],'text-font':['Noto Sans Regular'],'text-size':11,'symbol-sort-key':['get','lp'],'text-variable-anchor':['top','bottom','right','left'],'text-radial-offset':1.05,'text-padding':3,'text-allow-overlap':false},paint:{'text-color':'#F2F2F0','text-halo-color':'#0E0F11','text-halo-width':1.6}});
    // selected and compared stores always labeled, above everything else
    map.addLayer({id:'st-lbl-pri',type:'symbol',source:'stl',filter:['>',['get','pri'],0],layout:{'text-field':['case',['!=',['get','lb'],''],['concat','#',['get','id'],'  ',['get','lb']],['concat','#',['get','id']]],'text-font':['Noto Sans Regular'],'text-size':12,'text-offset':[0,1.4],'text-anchor':'top','text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#FFFFFF','text-halo-color':'#0E0F11','text-halo-width':2}});
    popup=new maplibregl.Popup({closeButton:false,closeOnClick:false,offset:10});
    map.on('mousemove','st-c',e=>{map.getCanvas().style.cursor='pointer';const k=e.features[0].properties.key,en=byKey(k);if(!en)return;const m=M(),L=locAt(en,st.y),f=flags(en,st.y);
      popup.setLngLat(e.lngLat).setHTML(`<div class="pop"><b>Store ${en.s.id}</b> · ${esc(L.a)}<br><span class="mut">${esc(SHORT[L.j]||L.j||'')}${tagsTxt(en)}</span><br>FY${st.y}: <span class="m">${oper(en,st.y)?money(gross(en,st.y)):'not operating'}</span>${f?` <span class="mut">(${esc([...f].map(x=>FLAGTXT[x]).join(', '))})</span>`:''}${m.k!=='g'&&!m.cat?`<br>${esc(m.l)}: <span class="m">${ok(m.get(en,st.y))?esc(m.f(m.get(en,st.y))):m.k==='comp'&&oper(en,st.y)?'excluded ('+esc(whyNot(en,st.y,st.c))+')':(m.k==='sf'||m.k==='rent')?'N/A for FY'+st.y:'-'}</span>`:''}${st.lbl==='growth'&&growthKey()!==m.k?`<br>${esc(growthName())}: <span class="m">${ok(growthOf(en,st.y))?pct(growthOf(en,st.y)):'excluded ('+esc(whyNot(en,st.y,st.c))+')'}</span>`:''}${/approx|nonexact|none/.test(L.g)?'<br><span class="mut">Pin approximate</span>':''}</div>`).addTo(map)});
    map.on('mouseleave','st-c',()=>{map.getCanvas().style.cursor='';popup.remove()});
    map.on('click',e=>{
      if(st.ta.mode==='pin'){taSetCenter([e.lngLat.lng,e.lngLat.lat],'Dropped pin');return}
      if(st.ta.mode==='poly'){st.ta.draft.push([e.lngLat.lng,e.lngLat.lat]);paintTA();return}
      const f=map.queryRenderedFeatures(e.point,{layers:['st-c']});if(f.length){selectEnt(f[0].properties.key,false);return}
      if(st.disp==='heat'){const h=map.queryRenderedFeatures(e.point,{layers:['hex-f']});if(h.length){hexPop(h[0],e.lngLat,true);return}}
      taClick(e)});
    map.on('mousemove','hex-f',e=>{if(map.queryRenderedFeatures(e.point,{layers:['st-c']}).length)return;map.getCanvas().style.cursor='pointer';hexPop(e.features[0],e.lngLat,false)});
    map.on('mouseleave','hex-f',()=>{map.getCanvas().style.cursor='';if(!hexPopup||!hexPopup._pin)hexPopup&&hexPopup.remove()});
    map.on('mousemove',e=>{if(st.ta.mode||!st.ta.areas.length)return;const p=e.point;const h=map.queryRenderedFeatures([[p.x-5,p.y-5],[p.x+5,p.y+5]],{layers:['ta-l','ta-p']});if(h.length&&!map.queryRenderedFeatures(p,{layers:['st-c']}).length)map.getCanvas().style.cursor='pointer';else if(map.getCanvas().style.cursor==='pointer'&&!map.queryRenderedFeatures(p,{layers:['st-c']}).length)map.getCanvas().style.cursor=''});
    map.on('moveend',()=>saveHash());map.on('zoomend',()=>{if(st.disp==='heat'&&hexKm()!==HEX.km)paintHex();paintLegend()});
    try{const at=document.querySelector('.maplibregl-ctrl-attrib');if(at){at.classList.remove('maplibregl-compact-show');at.removeAttribute('open')}}catch(e){}
    try{map.addSource('ofm',{type:'vector',url:'https://tiles.openfreemap.org/planet'});for(const l of window._baseLayers)map.addLayer(l,'cty-f')}catch(err){basemapErr=true;note('Basemap tiles did not load. Pins and boundaries still work.')}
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
  const heat=st.disp==='heat';
  for(const l of ['hex-f','hex-l'])map.setLayoutProperty(l,'visibility',heat?'visible':'none');
  if(heat){paintHex();paintLegend()}else if(hexPopup)hexPopup.remove();
  // in hex mode pins shrink to small white dots so the hexagon colors read cleanly; click and hover still work
  if(!window._stR)window._stR=map.getPaintProperty('st-c','circle-radius');
  map.setPaintProperty('st-c','circle-radius',heat?['interpolate',['linear'],['zoom'],8,2,13,4]:window._stR);
  map.setPaintProperty('st-c','circle-color',heat?['case',['==',['get','op'],1],'#F2F2F0','rgba(0,0,0,0)']:['case',['==',['get','op'],1],['get','c'],'rgba(0,0,0,0)']);
  map.setPaintProperty('st-c','circle-opacity',heat?0.85:['case',['>',['get','pri'],0],1,0.88]);
  for(const l of ['st-cmp','st-ap','st-sel'])map.setLayoutProperty(l,'visibility',heat&&l==='st-ap'?'none':'visible');
  paintTA()}
/* hex heat map. Hex size follows zoom; classes are quantiles of the hexes that hold at least one operating store. */
const HEXC=['#3D4FB8','#2F86C9','#22AFA3','#7DC35B','#E9D24B','#F7931A','#E0452C'];
const HEXZ=[[9.5,4],[10.5,2.6],[11.5,1.6],[12.5,0.9],[99,0.5]];
let HEX={km:0,br:[],cls:[],hk:'g',n:0,tot:0},hexPopup=null;
const hexKm=()=>{const z=mapOK?map.getZoom():10;return HEXZ.find(([zz])=>z<zz)[1]};
const hexKey=m=>['g','gal','nsp'].includes(m.k)?m.k:'g';
const hexFmt=hk=>hk==='gal'?(v=>shortM(v)+' gal'):(v=>'$'+shortM(v));
function hexBins(){
  const y=st.y,m=M(),hk=hexKey(m),km=hexKm(),R=6378137,D2R=Math.PI/180,S=km*1000/Math.cos(38.8*D2R),s3=Math.sqrt(3);
  const bins=new Map();
  for(const e of scope(y)){if(!oper(e,y))continue;const L=locAt(e,y);if(!L||L.lat==null)continue;const v=hk==='g'?gross(e,y):val(e,y,hk);if(!(ok(v)&&v>0))continue;
    const x=R*L.lng*D2R,yy=R*Math.log(Math.tan(Math.PI/4+L.lat*D2R/2));
    const q=(s3/3*x-yy/3)/S,r=(2/3*yy)/S;let rx=Math.round(q),rz=Math.round(r),ry=Math.round(-q-r);const dx=Math.abs(rx-q),dz=Math.abs(rz-r),dy=Math.abs(ry+q+r);
    if(dx>dy&&dx>dz)rx=-ry-rz;else if(dz>=dy)rz=-rx-ry;
    const k=rx+','+rz;let b=bins.get(k);if(!b){b={q:rx,r:rz,v:0,n:0,top:null,tv:-1,keys:[]};bins.set(k,b)}b.v+=v;b.n++;b.keys.push(e.key);if(v>b.tv){b.tv=v;b.top=e}}
  const arr=[...bins.values()];const vs=arr.map(b=>b.v).sort((a,b)=>a-b);const K=Math.min(HEXC.length,vs.length);
  const br=[];for(let i=1;i<K;i++){const t=vs[Math.floor(i*vs.length/K)];if(!br.includes(t)&&t>vs[0])br.push(t)}
  const toLL=(mx,my)=>[mx/R/D2R,(2*Math.atan(Math.exp(my/R))-Math.PI/2)/D2R];
  const pal=br.length+1<=1?[HEXC[5]]:Array.from({length:br.length+1},(_,i)=>HEXC[Math.round(i*(HEXC.length-1)/br.length)]);
  const tot=arr.reduce((a,b)=>a+b.v,0);
  const fs=arr.map((b,i)=>{const cx=S*s3*(b.q+b.r/2),cy=S*1.5*b.r;const ring=[];for(let j=0;j<=6;j++){const a=(60*(j%6)-30)*D2R;ring.push(toLL(cx+S*Math.cos(a),cy+S*Math.sin(a)))}
    const cl=br.filter(t=>b.v>=t).length;
    return{type:'Feature',id:i,geometry:{type:'Polygon',coordinates:[ring]},properties:{v:b.v,n:b.n,cl,col:pal[cl],top:b.top?b.top.key:'',tv:b.tv,keys:b.keys.join('|')}}});
  HEX={km,br,cls:pal,hk,n:arr.length,tot,min:vs[0]||0,max:vs[vs.length-1]||0};
  return{type:'FeatureCollection',features:fs}}
function paintHex(){if(!mapOK)return;map.getSource('hex').setData(hexBins());if(hexPopup)hexPopup.remove()}
function hexPop(f,ll,pin){const p=f.properties,hk=HEX.hk,fm=hexFmt(hk);const top=p.top&&byKey(p.top);const mi=(HEX.km*Math.sqrt(3)/1.609).toFixed(1);
  if(!hexPopup)hexPopup=new maplibregl.Popup({closeButton:true,closeOnClick:false,offset:6,className:'hexpop'});hexPopup._pin=pin;
  hexPopup.setLngLat(ll).setHTML(`<div class="pop"><b>Hexagon, about ${mi} mi across</b><br>${p.n} operating store${p.n>1?'s':''} · FY${st.y} ${hk==='g'?'gross sales':hk==='gal'?'gallons':'net store profit'}: <span class="m">${esc(hk==='gal'?num(p.v):money(p.v))}</span><br><span class="mut">${HEX.tot>0?pct(p.v/HEX.tot,1)+' of the total shown':''}</span>${top?`<br>Top: <button class="lnk" data-hk="${esc(top.key)}">#${top.s.id} ${esc(locAt(top,st.y).a)}</button>`:''}</div>`).addTo(map);
  const b=hexPopup.getElement().querySelector('[data-hk]');if(b)b.onclick=()=>{hexPopup.remove();selectEnt(b.dataset.hk,true)}}
function paintLegend(){
  const m=M(),d=domainFor(m),gm=gmaxNow();
  let h='';
  const shown=scope(st.y).length,pop=population(st.y).length;
  h+=`<div class="cnt mono">${shown} of ${pop} stores shown${st.j.size||st.gl!=='all'||st.stat!=='op'?' (filtered)':''}</div>`;
  if(st.disp==='heat'){const hk=hexKey(m);const hl={g:'Gross sales',gal:'Gallons',nsp:'Net store profit'}[hk];const fm=hexFmt(hk);const mi=((HEX.km||hexKm())*Math.sqrt(3)/1.609).toFixed(1);
    const edges=[HEX.min,...HEX.br,HEX.max];
    h+=`<div><b>${hl} per hexagon</b>, FY${st.y}</div><div class="note" style="margin:2px 0">Hexagons about ${mi} mi across; size changes with zoom. ${HEX.n} hexagons hold a store. Classes are quantiles, so each color holds about the same number of hexagons.${hk!==m.k?` "${esc(m.l)}" is not additive, so hexagons show gross sales.`:''}</div>`+
      `<div class="hexk">${HEX.cls.map((c,i)=>`<span><i style="background:${c}"></i>${esc(fm(edges[i]))}${i<HEX.cls.length-1?' to '+esc(fm(edges[i+1])):'+'}</span>`).join('')}</div>`}
  else if(m.cat)h+=`<div>${esc(m.l)}, FY${st.c+1} to FY${st.y}</div><div style="display:flex;gap:10px;margin-top:4px">${Object.entries({open:'Opened',close:'Closed',relo:'Relocated'}).map(([k,l])=>`<span><i class="sw" style="background:${EVTC[k]}"></i>${l}</span>`).join('')}<span><i class="sw" style="background:#4a4e56"></i>None</span></div>`;
  else{const cols=m.div?DIV:(m.rev?[...SEQ].reverse():SEQ);const e=Math.max(Math.abs(d[0]),Math.abs(d[1]));
    h+=`<div>${esc(m.l)}, FY${st.y}${m.div?' vs FY'+st.c:''}${st.lock&&!m.div?' · scale locked FY2004 to FY2025':''}</div><div class="bar" style="background:linear-gradient(90deg,${cols.join(',')})"></div>`+
      (m.div?`<div class="ends"><span>${esc(m.f(-e))}</span><span>0</span><span>${esc(m.f(e))}</span></div>`:`<div class="ends"><span>${esc(m.f(m.rev?d[1]:d[0]))}</span><span>${esc(m.f(m.rev?d[0]:d[1]))}</span></div>`)}
  if(st.disp!=='heat'){const cand=[2.5e5,5e5,1e6,2e6,5e6,1e7,1.5e7,2e7].filter(x=>x<=gm*1.02);const steps=cand.slice(-3);const z=mapOK?map.getZoom():10,zf=z<=8?0.6:z>=15?1.6:z<=11?0.6+(z-8)/3*0.4:1+(z-11)/4*0.6;
    const gm2=['comp','chg','dchg','cagr','sf','rent'].includes(m.k);
    h+=`<div class="sz">${steps.map(s=>{const r=(3+18*Math.sqrt(s/gm))*zf;return`<span><i style="width:${2*r}px;height:${2*r}px"></i>${money(s,0)}</span>`}).join('')}<span style="align-self:center;max-width:90px">Bubble area = gross sales${st.lock?' (locked)':''}</span></div>
    <div class="keys">${gm2?`<span><i class="k" style="background:${EXCL};border-color:#C39BFF"></i>Excluded by rule${m.k==='comp'?' (label: NEW, RELO, CLOSED, TEMP)':''}</span>`:`<span><i class="k" style="background:${NODATA};border-color:#4a4e56"></i>Not published</span>`}<span><i class="k" style="background:none;border-color:#A7ACB4"></i>Not operating</span><span><i class="k" style="background:none;border-color:#FFD199"></i>Approx. pin</span>${st.cmp.length?`<span><i class="k" style="background:none;border-color:${CCOL[0]};border-width:2px"></i>Compared</span>`:''}</div>`}
  if(st.lbl!=='none')h+=`<div class="note" style="margin-top:3px">Labels: ${({id:'store number',sales:'FY'+st.y+' gross sales',growth:growthName()+' FY'+st.c+' to FY'+st.y,metric:esc(m.l)})[st.lbl]}. Dense areas hide overlapping labels; zoom in for all.</div>`;
  $('#legend').innerHTML=h}
