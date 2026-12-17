/* ================= per capita (jurisdiction level) =================
   Sales, gallons and store counts per jurisdiction come from percap.json, built from the same store data (pipeline/percap).
   Population: U.S. Census Bureau PEP county estimates; an FY uses the mean of the two July 1 estimates that bracket it.
   These are jurisdiction values, never store values, so they are not in the store COLOR BY list. */
let PC=null,CTY10=null;
const PCG=[
 {id:'ffx',name:'Fairfax County + Fairfax City + Falls Church',short:'Fairfax (merged)',unit:'Fairfax County',members:['Fairfax County','City of Fairfax','City of Falls Church']},
 {id:'pw',name:'Prince William + Manassas + Manassas Park',short:'Prince William (merged)',unit:'Prince William',members:['Prince William County','City of Manassas','City of Manassas Park']},
 {id:'arl',name:'Arlington',short:'Arlington',unit:'Arlington',members:['Arlington County']},
 {id:'alx',name:'Alexandria',short:'Alexandria',unit:'Alexandria',members:['City of Alexandria']},
 {id:'lou',name:'Loudoun',short:'Loudoun',unit:'Loudoun',members:['Loudoun County']},
 {id:'sta',name:'Stafford',short:'Stafford',unit:'Stafford',members:['Stafford County']}];
const PCM={g:{l:'Sales per capita',s:'Sales / cap',f:v=>usd(v,2),ax:v=>'$'+num(v)},gal:{l:'Gallons per capita',s:'Gallons / cap',f:v=>num2(v),ax:v=>num2(v)},rps:{l:'Residents per store',s:'Residents / store',f:v=>num(v),ax:v=>shortK(v)}};
const num2=v=>ok(v)?v.toFixed(2):'-';
const shortK=v=>ok(v)?(Math.abs(v)>=1000?(v/1000).toFixed(1)+'k':num(v)):'-';
const PCLC=['#8FC1FF','#C39BFF','#3DDC97','#FFD199','#F0616D','#7FD4E8','#E9B64F','#B7BCC4','#FF9BC2','#9BE15D'];
function pcAreas(geo=st.pc.geo){if(!PC)return[];return geo==='m'?PCG:JUR.filter(j=>PC.jur[j]).map((j,i)=>({id:'j'+JUR.indexOf(j),name:PC.jur[j].short,short:PC.jur[j].short,unit:PC.jur[j].short,members:[j]}))}
const pcArea=id=>pcAreas('m').concat(pcAreas('j')).find(a=>a.id===id)||null;
// area containing a jurisdiction, in the current geography
const pcAreaOfJ=(j,geo=st.pc.geo)=>pcAreas(geo).find(a=>a.members.includes(j))||null;
function pcPop(members,y){let p=0;for(const j of members){const P=PC.jur[j].popJul;if(!ok(P[y-1])||!ok(P[y]))return null;p+=(P[y-1]+P[y])/2}return p}
const pcSum=(members,f,y)=>members.reduce((a,j)=>a+(PC.jur[j][f][y]||0),0);
function pcVal(m,pop,g,gal,n){if(!ok(pop)||!pop)return null;if(m==='rps')return n>0?pop/n:null;if(!(n>0||g>0))return null;return m==='g'?g/pop:gal/pop}
function pcRow(a,y,m=st.pc.m){const pop=pcPop(a.members,y),g=pcSum(a.members,'g',y),gal=pcSum(a.members,'gal',y),n=pcSum(a.members,'n',y);return{pop,g,gal,n,v:pcVal(m,pop,g,gal,n)}}
const pcUn=y=>(PC.unassigned||{})[y]||{g:0,gal:0,n:0};
function pcRegion(y,m=st.pc.m){const all=Object.keys(PC.jur),u=pcUn(y);const pop=pcPop(all,y),g=pcSum(all,'g',y)+u.g,gal=pcSum(all,'gal',y)+u.gal,n=pcSum(all,'n',y)+u.n;return{pop,g,gal,n,v:pcVal(m,pop,g,gal,n)}}
// ranks: 1 = highest per capita, or fewest residents per store
function pcRanks(y,m=st.pc.m,geo=st.pc.geo){const A=pcAreas(geo).map(a=>({a,v:pcRow(a,y,m).v})).filter(o=>ok(o.v)).sort((p,q)=>m==='rps'?p.v-q.v:q.v-p.v);const r=new Map();A.forEach((o,i)=>r.set(o.a.id,i+1));return{r,n:A.length}}
const _pcd={};
function pcDomain(m=st.pc.m,geo=st.pc.geo){const k=[m,geo,st.lock,st.lock?'':st.y].join('|');if(_pcd[k])return _pcd[k];const vs=[];
  for(const y of (st.lock?Y:[st.y]))for(const a of pcAreas(geo)){const v=pcRow(a,y,m).v;if(ok(v))vs.push(v)}
  let d=vs.length?[Math.min(...vs),Math.max(...vs)]:[0,1];if(d[0]===d[1])d[1]=d[0]+1;return _pcd[k]=d}
const pcNull=()=>st.bm==='street'?'#D5D3CE':'#1B1E22';
function pcColor(v,d,m=st.pc.m){if(!ok(v))return pcNull();let t=(v-d[0])/((d[1]-d[0])||1);if(m==='rps')t=1-t;return ramp(HEXC,t)}
const ringOf=g=>(g.type==='Polygon'?g.coordinates:g.coordinates.slice().sort((a,b)=>b[0].length-a[0].length)[0])[0];
const ringArea=r=>{let s=0;for(let i=0;i<r.length-1;i++)s+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];return Math.abs(s/2)};
// visual centroid: polygon centroid of the outer ring
function ringCtr(r){let a=0,x=0,y=0;for(let i=0;i<r.length-1;i++){const f=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1];a+=f;x+=(r[i][0]+r[i+1][0])*f;y+=(r[i][1]+r[i+1][1])*f}return a?[x/(3*a),y/(3*a)]:r[0]}
function pcGeom(a,geo=st.pc.geo){const src=geo==='m'?((window._BORD||{}).features||[]).filter(f=>f.properties.kind==='unit'):((CTY10||{}).features||[]);
  const f=src.find(x=>x.properties.name===a.unit);return f?f.geometry:null}
function pcFC(){if(!PC)return{fc:{type:'FeatureCollection',features:[]},pts:{type:'FeatureCollection',features:[]}};
  const m=st.pc.m,geo=st.pc.geo,y=st.y,d=pcDomain(),fs=[],ps=[];
  for(const a of pcAreas(geo)){const g=pcGeom(a,geo);if(!g)continue;const r=pcRow(a,y,m),ring=ringOf(g),ar=ringArea(ring);
    const lab=ok(r.v)?PCM[m].f(r.v):'no store';
    fs.push({type:'Feature',properties:{id:a.id,name:a.short,col:pcColor(r.v,d),v:ok(r.v)?r.v:-1,ar},geometry:g});
    ps.push({type:'Feature',properties:{id:a.id,name:a.short.replace(' (merged)',''),lab,ar,small:ar<0.01?1:0},geometry:{type:'Point',coordinates:ringCtr(ring)}})}
  fs.sort((p,q)=>q.properties.ar-p.properties.ar);ps.sort((p,q)=>q.properties.ar-p.properties.ar);
  return{fc:{type:'FeatureCollection',features:fs},pts:{type:'FeatureCollection',features:ps}}}
function paintPC(){if(!mapOK||!map.getSource('pc'))return;const {fc,pts}=pcFC();map.getSource('pc').setData(fc);map.getSource('pcp').setData(pts);
  map.setFilter('pc-sel',['==',['get','id'],st.pc.sel||''])}
function pcFit(id){const a=pcArea(id);if(!a||!mapOK)return;const g=pcGeom(a,a.id.startsWith('j')?'j':'m');if(!g)return;const r=ringOf(g),xs=r.map(p=>p[0]),ys=r.map(p=>p[1]);
  map.fitBounds([[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]],{padding:isMob()?{top:90,bottom:160,left:30,right:30}:60,maxZoom:12,duration:600})}
function pcSelect(id,fit){st.pc.sel=st.pc.sel===id?null:id;if(st.pc.sel&&fit)pcFit(id);paintPC();if(st.tab==='percap')paintPercap();saveHash()}
// stores live inside the area's jurisdictions: Filter stores here switches to Bubbles filtered to them
function pcFilterStores(id){const a=pcArea(id);if(!a)return;st.j.clear();for(const j of a.members)if(D.locs.some(l=>l.j===j))st.j.add(j);st.disp='bubbles';st.pc.sel=null;setTab('market');render();fitScope()}
// one line of jurisdiction context for the Store tab
function pcStrip(e,y){if(!PC)return'';const j=jurAt(e,y);if(!j||!PC.jur[j])return'';const out=[];
  for(const geo of ['m']){const a=pcAreaOfJ(j,geo);if(!a)continue;const r=pcRow(a,y,'g'),rp=pcRow(a,y,'rps'),rk=pcRanks(y,'g',geo);
    out.push(`<button class="pcstrip" data-pa="${a.id}" title="Open the Per capita view for this area"><b>${esc(a.short)}</b>: ${ok(r.v)?usd(r.v,0)+'/cap':'no store'} · ${ok(rp.v)?num(rp.v)+' res/store':'-'} · Rank ${rk.r.get(a.id)||'-'} of ${rk.n} <span class="mut">FY${y} sales per capita</span></button>`)}
  return out.join('')}
function paintPercap(){const P=$('#p-percap');if(!P)return;
  if(!PC){P.innerHTML='<h2>Per capita</h2><div class="note err">Population data did not load. Reload the page to try again.</div>';return}
  const y=st.y,c=st.c,m=st.pc.m,geo=st.pc.geo,M0=PCM[m],f0=Y[0];
  const R=pcRegion(y),Rc=Y.includes(c)&&c<y?pcRegion(c):null,R0=pcRegion(f0);
  const dir=(a,b)=>!ok(a)||!ok(b)?'':(a>=b)!==(m==='rps')?'up':'down';
  let h=`<div class="pchd"><h2 style="margin:0">${esc(M0.l)} · FY${y}${geo==='m'?' · cities merged':''}</h2></div>
  <div class="seg" id="pcm2" role="group" aria-label="Per capita measure">${Object.entries(PCM).map(([k,o])=>`<button data-v="${k}" aria-pressed="${k===m}">${o.s}</button>`).join('')}</div>
  <div class="seg" id="pcg2" role="group" aria-label="Per capita geography" style="margin-top:6px"><button data-v="m" aria-pressed="${geo==='m'}">Cities merged</button><button data-v="j" aria-pressed="${geo==='j'}">10 jurisdictions</button></div>
  <div class="kpis" style="margin-top:8px">
   ${kpi('Region, FY'+y,esc(ok(R.v)?M0.f(R.v):'-'),m==='rps'?`${num(R.pop)} residents ÷ ${R.n} stores`:m==='gal'?`${num(R.gal)} gal ÷ ${num(R.pop)} residents`:`${money(R.g)} ÷ ${num(R.pop)} residents (nominal $)`)}
   ${kpi('vs FY'+c,Rc?pct(R.v/Rc.v-1):'-',Rc?`FY${c}: ${esc(M0.f(Rc.v))}`:'compare year must be earlier',dir(R.v,Rc&&Rc.v))}
   ${kpi('vs FY'+f0,y>f0?pct(R.v/R0.v-1):'-',`FY${f0}: ${esc(M0.f(R0.v))}${m==='g'?' (nominal)':''}`,y>f0?dir(R.v,R0.v):'')}
   ${kpi('Residents and stores',num(R.pop),`${R.n} operating stores · ${num(R.pop/R.n)} per store`)}
  </div>`;
  const rk=pcRanks(y,m,geo);
  const A=pcAreas(geo).map(a=>{const r=pcRow(a,y,m),rc=Rc?pcRow(a,c,m):null;return{a,...r,chg:ok(r.v)&&rc&&ok(rc.v)?r.v/rc.v-1:null,rk:rk.r.get(a.id)||null,name:a.short}});
  const sk=st.pc.sort,sd=st.pc.dir;A.sort((p,q)=>{const x=p[sk],z=q[sk];if(sk==='name')return sd*String(x).localeCompare(z);return sd*((ok(x)?x:-1e18)-(ok(z)?z:-1e18))});
  const cols=[['name','Area','t'],['pop','Residents'],['n','Stores'],['g','Gross sales'],['v',M0.s],['chg','vs FY'+c],['rk','Rank']];
  const u=pcUn(y),sel=st.pc.sel&&A.find(o=>o.a.id===st.pc.sel);
  h+=`<h2>By ${geo==='m'?'area (cities merged)':'jurisdiction'}, FY${y}</h2><div class="scroll"><table class="pct"><tr>${cols.map(([k,l,t])=>`<th class="${t||''}" data-pk="${k}" tabindex="0" role="button"${k===sk?` aria-sort="${sd<0?'descending':'ascending'}"`:''}>${esc(l)}${k===sk?(sd<0?' ▼':' ▲'):''}</th>`).join('')}</tr>`+
    A.map(o=>`<tr class="clk ${o.a.id===st.pc.sel?'on':''}" data-pa="${o.a.id}"><td class="t"><i class="sw" style="background:${pcColor(o.v,pcDomain())}"></i>${esc(o.name)}</td><td class="n">${num(o.pop)}</td><td class="n">${o.n}</td><td class="n">${money(o.g)}</td><td class="n">${ok(o.v)?esc(M0.f(o.v)):'<span class="mut">no store</span>'}</td><td class="n ${ok(o.chg)?((o.chg>=0)!==(m==='rps')?'up':'down'):'mut'}">${pct(o.chg)}</td><td class="n">${o.rk||'-'}</td></tr>`).join('')+
    (u.g>0?`<tr><td class="t mut">Unallocated</td><td class="n mut">-</td><td class="n mut">${u.n}</td><td class="n mut">${money(u.g)}</td><td class="n mut" colspan="3" style="text-align:left">pop-up store years with no jurisdiction</td></tr>`:'')+
    `<tr class="tot"><td class="t">Region</td><td class="n">${num(R.pop)}</td><td class="n">${R.n}</td><td class="n">${money(R.g)}</td><td class="n">${esc(M0.f(R.v))}</td><td class="n">${Rc?pct(R.v/Rc.v-1):'-'}</td><td></td></tr></table></div>`+
    (sel?`<div class="btns"><button class="btn" id="pcfilt">Filter stores here →</button><span class="note" style="margin:0">${esc(sel.a.name)}: switches to Bubbles filtered to its stores.</span></div>`:`<div class="note">Click a row or an area on the map to highlight it. ${m==='rps'?'Rank 1 = fewest residents per store.':'Rank 1 = highest.'}</div>`);
  // chart: region + areas, legend chips toggle series
  const X=Y,ser=[{label:'Region',stroke:'#F7931A',width:2.6,short:'Region',id:'reg'},...pcAreas(geo).map((a,i)=>({label:a.short,short:a.short.replace(' (merged)',''),stroke:PCLC[i%PCLC.length],width:1.4,id:a.id}))];
  const datOf=s=>s.id==='reg'?X.map(t=>pcRegion(t,m).v):X.map(t=>pcRow(pcArea(s.id),t,m).v);
  const on=ser.filter(s=>!st.pc.off.includes(s.id));
  h+=`<h2>${esc(M0.l)} by fiscal year${m==='g'?' (nominal $)':''}</h2><div class="chips" id="pcchips">${ser.map(s=>`<button class="chip" data-ps="${s.id}" aria-pressed="${!st.pc.off.includes(s.id)}"><i style="background:${s.stroke}"></i>${esc(s.short)}</button>`).join('')}</div><div class="chart" id="c-pc"></div>
  <div class="note">Population: U.S. Census Bureau county estimates, average of the two July 1 figures that bracket each fiscal year. Sales: ABC gross sales in the area's stores. It measures where liquor is bought, not where buyers live. Method and sources under <a href="#" id="pcmeth">Data &amp; Methodology</a>.</div>`;
  P.innerHTML=h;
  if(on.length)chart('c-pc',{series:on,data:[X,...on.map(datOf)],fmt:v=>M0.f(v),yfmt:M0.ax,hi:y,height:200});else $('#c-pc').innerHTML='<div class="note" style="padding:6px">All series hidden. Turn one on above.</div>';
  const segp=(id,k)=>$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;st.pc[k]=b.dataset.v;if(k==='geo'){st.pc.sel=null;st.pc.off=[]}render()};segp('#pcm2','m');segp('#pcg2','geo');
  P.querySelector('table.pct').onclick=e=>{const th=e.target.closest('th[data-pk]');if(th){const k=th.dataset.pk;if(st.pc.sort===k)st.pc.dir*=-1;else{st.pc.sort=k;st.pc.dir=k==='name'?1:-1}paintPercap();return}const r=e.target.closest('tr[data-pa]');if(r)pcSelect(r.dataset.pa,true)};
  P.querySelector('table.pct').onkeydown=e=>{const th=e.target.closest('th[data-pk]');if(th&&(e.key==='Enter'||e.key===' ')){e.preventDefault();th.click()}};
  $('#pcchips').onclick=e=>{const b=e.target.closest('[data-ps]');if(!b)return;const id=b.dataset.ps,i=st.pc.off.indexOf(id);i>=0?st.pc.off.splice(i,1):st.pc.off.push(id);paintPercap()};
  if($('#pcfilt'))$('#pcfilt').onclick=()=>pcFilterStores(st.pc.sel);
  $('#pcmeth').onclick=e=>{e.preventDefault();openMeth($('#pcmeth'));setTimeout(()=>{const s=$('#meth-pc');s&&s.scrollIntoView()},60)}}

// per capita for the Market tab's jurisdiction scope (all stores in the selected jurisdictions; region when none selected)
function pcScopeRow(y,m){if(!st.j.size){const r=pcRegion(y,m);return{...r,lbl:'NoVA + Stafford'}}const ms=[...st.j].filter(j=>PC.jur[j]);const r=pcRow({members:ms},y,m);return{...r,lbl:ms.map(j=>SHORT[j]).join(', ')}}
