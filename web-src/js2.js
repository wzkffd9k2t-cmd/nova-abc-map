/* ================= colour / scales ================= */
const SEQ=['#3a2a14','#6b4410','#a8620f','#F7931A','#FFC57A','#FFEBD0'];
const DIV=['#F0616D','#A8444D','#50545C','#2F8A66','#3DDC97'];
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
function colorOf(m,v,d){if(!ok(v))return'#4a4e56';if(m.cat)return EVTC[v]||'#4a4e56';let t=(v-d[0])/((d[1]-d[0])||1);if(m.div)t=(v/(Math.max(Math.abs(d[0]),Math.abs(d[1]))||1)+1)/2;if(m.rev)t=1-t;return m.div?ramp(DIV,t):ramp(SEQ,t)}
/* ================= features ================= */
function features(){
  const m=M(),y=st.y,d=domainFor(m),gm=gmaxNow();st.dom=d;
  let es=scope(y);
  if(st.gl!=='all')es=es.filter(e=>{const a=gross(e,y),b=gross(e,st.c);if(!(a>0&&b>0))return false;return st.gl==='gain'?a>b:a<b});
  const fs=[];
  for(const e of es){const L=locAt(e,y);if(!L||L.lat==null)continue;
    const g=gross(e,y)||0,v=m.get(e,y),op=oper(e,y),f=flags(e,y);
    let lb='';if(st.lbl==='id')lb=String(e.s.id);else if(st.lbl==='sales')lb=op?money(g):'';else if(st.lbl==='growth'){const a=gross(e,y),b=gross(e,st.c);lb=a>0&&b>0&&st.c<y?pct(a/b-1,0):''}
    fs.push({type:'Feature',id:fs.length,geometry:{type:'Point',coordinates:[L.lng,L.lat]},properties:{key:e.key,c:colorOf(m,v,d),r:op?3+18*Math.sqrt(g/gm):5,g,op:op?1:0,ap:/approx|nonexact|none/.test(L.g)?1:0,sp:/[ocrutzi]/.test(f)?1:0,lb}})}
  return{type:'FeatureCollection',features:fs}}
/* ================= basemap ================= */
const BM={
 dark:{bg:'#0E0F11',water:'#13202c',park:'#12171a',road1:'#454a53',road2:'#2b2f36',label:'#9aa0a8',halo:'#0E0F11',cty:'#F7931A',sat:0},
 street:{bg:'#ECEAE5',water:'#A9CBE0',park:'#D7E6CF',road1:'#FFFFFF',road2:'#FFFFFF',label:'#3a3d42',halo:'#ffffff',cty:'#B35F00',sat:0,case:'#C9C4BA'},
 sat:{bg:'#0E0F11',water:'rgba(0,0,0,0)',park:'rgba(0,0,0,0)',road1:'rgba(255,255,255,.35)',road2:'rgba(255,255,255,.18)',label:'#ffffff',halo:'#000000',cty:'#FFC57A',sat:1}};
function applyBasemap(){if(!mapOK)return;const b=BM[st.bm];
  const sp=(id,p,v)=>{try{map.getLayer(id)&&map.setPaintProperty(id,p,v)}catch(e){}};
  sp('bg','background-color',b.bg);map.setLayoutProperty('sat','visibility',b.sat?'visible':'none');
  sp('water','fill-color',b.water);sp('park','fill-color',b.park);sp('roads-case','line-color',b.case||'rgba(0,0,0,0)');
  sp('roads','line-color',['match',['get','class'],['motorway','trunk','primary'],b.road1,b.road2]);
  for(const id of['road-lbl','place-lbl']){sp(id,'text-color',b.label);sp(id,'text-halo-color',b.halo)}
  sp('cty-l','line-color',b.cty);sp('st-c','circle-stroke-color',st.bm==='street'?'#ffffff':'#0E0F11');sp('st-lbl','text-color',st.bm==='street'?'#111':'#F2F2F0');sp('st-lbl','text-halo-color',st.bm==='street'?'#fff':'#0E0F11')}
function initMap(counties){
  mapErr=null;
  if(!window.maplibregl)throw new Error('the map library did not load');
  if(!(()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}})())throw new Error('this browser has WebGL turned off');
  if(map){try{map.remove()}catch(e){}map=null}
  map=new maplibregl.Map({container:'map',preserveDrawingBuffer:true,attributionControl:{compact:true,customAttribution:'Store data: Virginia ABC. Pins: US Census geocoder, OpenStreetMap. Imagery: Esri, Maxar, Earthstar Geographics.'},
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
      {id:'road-lbl',type:'symbol',source:'ofm','source-layer':'transportation_name',minzoom:11,filter:['match',['get','class'],['motorway','trunk','primary','secondary','tertiary'],true,false],
        layout:{'symbol-placement':'line','text-field':['coalesce',['get','ref'],['get','name']],'text-font':['Noto Sans Regular'],'text-size':11},paint:{'text-color':'#9aa0a8','text-halo-color':'#0E0F11','text-halo-width':1.4}},
      {id:'place-lbl',type:'symbol',source:'ofm','source-layer':'place',filter:['match',['get','class'],['city','town','suburb','village'],true,false],
        layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':['interpolate',['linear'],['zoom'],8,10,13,13]},paint:{'text-color':'#9aa0a8','text-halo-color':'#0E0F11','text-halo-width':1.4}}];
    map.addLayer({id:'cty-f',type:'fill',source:'cty',paint:{'fill-color':'#F7931A','fill-opacity':0.02}});
    map.addLayer({id:'cty-l',type:'line',source:'cty',paint:{'line-color':'#F7931A','line-width':1.6,'line-opacity':0.75,'line-dasharray':[3,2]}});
    map.addSource('ta',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'ta-f',type:'fill',source:'ta',paint:{'fill-color':['get','col'],'fill-opacity':0.06}});
    map.addLayer({id:'ta-l',type:'line',source:'ta',paint:{'line-color':['get','col'],'line-width':1.5}});
    map.addLayer({id:'ta-p',type:'circle',source:'ta',filter:['==',['geometry-type'],'Point'],paint:{'circle-radius':5,'circle-color':['get','col'],'circle-stroke-color':'#000','circle-stroke-width':1}});
    map.addSource('st',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
    map.addLayer({id:'heat',type:'heatmap',source:'st',layout:{visibility:'none'},paint:{'heatmap-weight':['/',['get','g'],8000000],'heatmap-radius':['interpolate',['linear'],['zoom'],8,25,13,60],'heatmap-intensity':0.9,
      'heatmap-color':['interpolate',['linear'],['heatmap-density'],0,'rgba(0,0,0,0)',0.2,'#3a2a14',0.45,'#6b4410',0.7,'#F7931A',1,'#FFE9C9'],'heatmap-opacity':0.85}});
    map.addLayer({id:'st-c',type:'circle',source:'st',paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['*',['get','r'],0.6],11,['get','r'],15,['*',['get','r'],1.6]],
      'circle-color':['case',['==',['get','op'],1],['get','c'],'rgba(0,0,0,0)'],'circle-opacity':0.9,'circle-stroke-color':['case',['==',['get','op'],1],'#0E0F11','#A7ACB4'],'circle-stroke-width':['case',['==',['get','op'],1],1,1.5]}});
    map.addLayer({id:'st-ap',type:'circle',source:'st',filter:['==',['get','ap'],1],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['+',['*',['get','r'],0.6],3],11,['+',['get','r'],3],15,['+',['*',['get','r'],1.6],3]],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':'#FFD199','circle-stroke-width':1.2,'circle-stroke-opacity':0.9}});
    map.addLayer({id:'st-sel',type:'circle',source:'st',filter:['==',['get','key'],''],paint:{'circle-radius':['interpolate',['linear'],['zoom'],8,['+',['*',['get','r'],0.6],5],11,['+',['get','r'],5],15,['+',['*',['get','r'],1.6],5]],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':'#FFFFFF','circle-stroke-width':2.2}});
    map.addLayer({id:'st-lbl',type:'symbol',source:'st',filter:['!=',['get','lb'],''],layout:{'text-field':['get','lb'],'text-font':['Noto Sans Regular'],'text-size':11,'text-offset':[0,1.3],'text-anchor':'top','text-allow-overlap':false},paint:{'text-color':'#F2F2F0','text-halo-color':'#0E0F11','text-halo-width':1.5}});
    popup=new maplibregl.Popup({closeButton:false,closeOnClick:false,offset:10});
    map.on('mousemove','st-c',e=>{map.getCanvas().style.cursor='pointer';const k=e.features[0].properties.key,en=byKey(k);if(!en)return;const m=M(),L=locAt(en,st.y),f=flags(en,st.y);
      popup.setLngLat(e.lngLat).setHTML(`<div class="pop"><b>Store ${en.s.id}</b> · ${esc(L.a)}<br><span class="mut">${esc(SHORT[L.j]||L.j||'')}${tagsTxt(en)}</span><br>FY${st.y}: <span class="m">${oper(en,st.y)?money(gross(en,st.y)):'not operating'}</span>${f?` <span class="mut">(${esc([...f].map(x=>FLAGTXT[x]).join(', '))})</span>`:''}${m.k!=='g'&&!m.cat?`<br>${esc(m.l)}: <span class="m">${esc(m.f(m.get(en,st.y)))}</span>`:''}${/approx|nonexact|none/.test(L.g)?'<br><span class="mut">Pin approximate</span>':''}</div>`).addTo(map)});
    map.on('mouseleave','st-c',()=>{map.getCanvas().style.cursor='';popup.remove()});
    map.on('click',e=>{
      if(st.ta.mode==='pin'){taSetCenter([e.lngLat.lng,e.lngLat.lat],'Dropped pin');return}
      if(st.ta.mode==='poly'){st.ta.draft.push([e.lngLat.lng,e.lngLat.lat]);paintTA();return}
      const f=map.queryRenderedFeatures(e.point,{layers:['st-c']});if(f.length)selectEnt(f[0].properties.key,false)});
    map.on('moveend',()=>saveHash());map.on('zoomend',()=>paintLegend());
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
  if(!window.maplibregl){const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/maplibre-gl/4.7.1/maplibre-gl.js?r='+Date.now();s.onload=go;s.onerror=()=>showMapFallback('the map library could not be downloaded');document.head.appendChild(s)}else go()}
function paintMap(){
  paintLegend();
  if(!mapOK){paintFallback();return}
  map.getSource('st').setData(features());
  map.setFilter('st-sel',['==',['get','key'],st.sel||'']);
  const heat=st.disp==='heat';
  map.setLayoutProperty('heat','visibility',heat?'visible':'none');
  map.setPaintProperty('st-c','circle-opacity',heat?0.25:0.9);
  paintTA()}
function paintLegend(){
  const m=M(),d=domainFor(m),gm=gmaxNow();
  let h='';
  if(st.disp==='heat')h+=`<div>Heat weighted by FY${st.y} gross sales</div><div class="bar" style="background:linear-gradient(90deg,#1b1e23,#6b4410,#F7931A,#FFE9C9)"></div><div class="ends"><span>lower</span><span>higher</span></div>`;
  else if(m.cat)h+=`<div>${esc(m.l)}, FY${st.c+1} to FY${st.y}</div><div style="display:flex;gap:10px;margin-top:4px">${Object.entries({open:'Opened',close:'Closed',relo:'Relocated'}).map(([k,l])=>`<span><i class="sw" style="background:${EVTC[k]}"></i>${l}</span>`).join('')}<span><i class="sw" style="background:#4a4e56"></i>None</span></div>`;
  else{const cols=m.div?DIV:(m.rev?[...SEQ].reverse():SEQ);const e=Math.max(Math.abs(d[0]),Math.abs(d[1]));
    h+=`<div>${esc(m.l)}, FY${st.y}${m.div?' vs FY'+st.c:''}${st.lock&&!m.div?' · scale locked FY2004 to FY2025':''}</div><div class="bar" style="background:linear-gradient(90deg,${cols.join(',')})"></div>`+
      (m.div?`<div class="ends"><span>${esc(m.f(-e))}</span><span>0</span><span>${esc(m.f(e))}</span></div>`:`<div class="ends"><span>${esc(m.f(m.rev?d[1]:d[0]))}</span><span>${esc(m.f(m.rev?d[0]:d[1]))}</span></div>`)}
  if(st.disp!=='heat'){const cand=[2.5e5,5e5,1e6,2e6,5e6,1e7,1.5e7,2e7].filter(x=>x<=gm*1.02);const steps=cand.slice(-3);const z=mapOK?map.getZoom():10,zf=z<=8?0.6:z>=15?1.6:z<=11?0.6+(z-8)/3*0.4:1+(z-11)/4*0.6;
    h+=`<div class="sz">${steps.map(s=>{const r=(3+18*Math.sqrt(s/gm))*zf;return`<span><i style="width:${2*r}px;height:${2*r}px"></i>${money(s,0)}</span>`}).join('')}<span style="align-self:center;max-width:90px">Bubble area = gross sales${st.lock?' (locked)':''}</span></div><div class="note" style="margin-top:4px">Grey = no value. Hollow = not operating that FY. Gold ring = approximate pin.</div>`}
  $('#legend').innerHTML=h}
