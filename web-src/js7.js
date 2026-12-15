/* ================= state: URL hash ================= */
function saveHash(){if(!D)return;const p=new URLSearchParams();p.set('y',st.y);p.set('c',st.c);p.set('m',st.m);if(st.view!=='store')p.set('v',st.view);if(st.stat!=='op')p.set('s',st.stat);if(st.geo!=='x')p.set('g',st.geo);
  if(st.j.size)p.set('j',[...st.j].map(j=>JUR.indexOf(j)).join('.'));if(st.gl!=='all')p.set('gl',st.gl);if(st.lbl!=='none')p.set('lb',st.lbl);if(st.bm!=='dark')p.set('bm',st.bm);if(st.disp!=='bubbles')p.set('d',st.disp);
  if(st.sel)p.set('sel',st.sel);if(st.cmp.length)p.set('cmp',st.cmp.join('.'));if(st.tab!=='market')p.set('t',st.tab);if(st.base!==2015)p.set('b',st.base);if(st.ins!=='top')p.set('i',st.ins);if(!st.lock)p.set('lk','0');
  if(mapOK){const cc=map.getCenter();p.set('z',map.getZoom().toFixed(2));p.set('ll',cc.lat.toFixed(4)+','+cc.lng.toFixed(4))}
  const ta=st.ta.areas.filter(a=>a.c||a.poly).map(a=>a.kind==='poly'?'p'+a.poly.map(q=>q[0].toFixed(4)+'~'+q[1].toFixed(4)).join('~'):'r'+a.c[0].toFixed(4)+'~'+a.c[1].toFixed(4)+'~'+a.radii.join('~'));if(ta.length)p.set('ta',ta.join('|'));
  const h='#'+p.toString();if(location.hash!==h)history.replaceState(null,'',h);try{localStorage.setItem('abcnova2',p.toString())}catch(e){}}
function loadHash(){let s=location.hash.slice(1);if(!s){try{s=localStorage.getItem('abcnova2')||''}catch(e){}}if(!s)return;const p=new URLSearchParams(s);const n=k=>p.has(k)?+p.get(k):null;
  if(Y.includes(n('y')))st.y=n('y');if(Y.includes(n('c')))st.c=n('c');if(METRICS.some(m=>m.k===p.get('m')))st.m=p.get('m');
  if(['store','loc'].includes(p.get('v')))st.view=p.get('v');if(['op','latest','closed','relo','new'].includes(p.get('s')))st.stat=p.get('s');if(p.get('g')==='n')st.geo='n';
  if(p.get('j'))st.j=new Set(p.get('j').split('.').map(i=>JUR[+i]).filter(Boolean));if(['gain','loss'].includes(p.get('gl')))st.gl=p.get('gl');if(['id','sales','growth'].includes(p.get('lb')))st.lbl=p.get('lb');
  if(['street','sat'].includes(p.get('bm')))st.bm=p.get('bm');if(p.get('d')==='heat')st.disp='heat';if(p.get('sel'))st.sel=p.get('sel');if(p.get('cmp'))st.cmp=p.get('cmp').split('.').slice(0,5);
  if(['market','store','compare','trade','insights','leases'].includes(p.get('t')))st.tab=p.get('t');if(Y.includes(n('b')))st.base=n('b');if(INS[p.get('i')])st.ins=p.get('i');if(p.get('lk')==='0')st.lock=false;
  if(p.get('ll')){const [a,b]=p.get('ll').split(',').map(Number);if(ok(a)&&ok(b))st._view={center:[b,a],zoom:n('z')||10}}
  if(p.get('ta'))st.ta.areas=p.get('ta').split('|').slice(0,3).map((t,i)=>{const v=t.slice(1).split('~').map(Number);if(t[0]==='p'){const poly=[];for(let k=0;k+1<v.length;k+=2)poly.push([v[k],v[k+1]]);return{kind:'poly',poly,name:'Custom area'}}return{kind:'ring',c:[v[0],v[1]],radii:v.slice(2).filter(x=>x>0),name:'Area '+(i+1)}}).filter(a=>(a.poly&&a.poly.length>2)||(a.c&&ok(a.c[0])))}
/* ================= render ================= */
let toastT=null;function note(t){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';el.style.cssText='position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#22262B;border:1px solid #F7931A;padding:8px 12px;z-index:90;font-size:12px;max-width:90vw';document.body.appendChild(el)}el.textContent=t;el.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>el.style.display='none',4200)}
function setSeg(sel,attr,v){$$(sel+' button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===String(v))))}
function setTab(t,quiet){st.tab=t;$$('#tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===t)));$$('.pane').forEach(p=>p.classList.toggle('on',p.id==='p-'+t));paintTab();if(!quiet&&innerWidth<=860&&!$('#right').classList.contains('half')&&!$('#right').classList.contains('full'))$('#right').classList.add('half');saveHash()}
function paintTab(){const t=st.tab;try{({market:paintMarket,store:paintStore,compare:paintCompare,trade:paintTrade,insights:paintInsights,leases:paintLeases})[t]()}catch(e){console.error(e);$('#p-'+t).innerHTML=`<div class="note err">This panel hit an error: ${esc(e.message)}</div>`}}
function render(){
  if(st.c>=st.y&&st.y>Y[0])st.c=st.y-1;
  $('#ysel').value=st.y;$('#csel').value=st.c;$('#fy').value=st.y;$('#fyv').textContent='FY'+st.y;$('#msel').value=st.m;$('#mnote').textContent=MNOTE[st.m]||'';
  setSeg('#viewseg','v',st.view);setSeg('#statseg','v',st.stat);setSeg('#geoseg','v',st.geo);setSeg('#gl','v',st.gl);setSeg('#lblseg','v',st.lbl);setSeg('#bmseg','v',st.bm);setSeg('#dispseg','v',st.disp);
  $$('#juris button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.j==='all'?st.j.size===0:st.j.has(b.dataset.j))));
  $$('#presets button').forEach(b=>b.setAttribute('aria-pressed',String(presetC(b.dataset.p)===st.c)));
  $('#statnote').textContent={op:'Every store operating in the selected FY, including stores that later closed. No survivor bias.',latest:'Only stores open in FY2025 (survivor view). Totals exclude stores that later closed.',closed:'Stores that closed or moved away. Hollow pins are not operating in the selected FY and sit at their last location.',relo:'Stores with a relocation or address change in their history, operating in the selected FY.',new:`Stores that opened after FY${st.c} and operate in FY${st.y}.`}[st.stat];
  $('#viewnote').textContent=st.view==='store'?'One entity per ABC store number. Pins move with the store through relocations.':'One entity per physical address. Relocation years are not attributed to either site.';
  $('#geonote2').textContent=st.geo==='n'?'ABC\'s Northern Virginia district only. Ties to ABC\'s published district subtotal.':'ABC NoVA district plus Stafford County stores from ABC\'s Fredericksburg district.';
  $('#lock').checked=st.lock;$('#cmpn').textContent=st.cmp.length;
  paintMap();paintTab();if($('#tblo').classList.contains('on'))paintTable();saveHash()}
function selectEnt(k,fly){if(!byKey(k))return;
  st.sel=k;setTab('store');render();const e=byKey(k),L=e&&locAt(e,st.y);if(fly&&L&&L.lat!=null&&mapOK){const mob=innerWidth<=860;map.easeTo({center:[L.lng,L.lat],zoom:Math.max(map.getZoom(),12),padding:mob?{bottom:Math.max(0,(innerHeight-$('#foot').offsetHeight-64)-innerHeight*0.45),top:50,left:0,right:0}:{top:0,bottom:0,left:0,right:0}})}$('#p-store').scrollTop=0}
function presetC(p){const y=st.y;if(p==='yoy')return y-1;if(p==='19')return 2019;if(p==='10')return y-10;if(p==='peak'){let best=null,bv=-1;for(const t of Y.filter(t=>t<y)){const v=sum(mktSet(t).map(e=>gross(e,t)));if(v>bv){bv=v;best=t}}return best}return null}
/* ================= UI wiring ================= */
let timer=null;
function stopPlay(){if(timer){clearInterval(timer);timer=null;$('#play').textContent='▶'}}
function togglePlay(){if(timer){stopPlay();return}$('#play').textContent='❚❚';if(st.y>=Y[Y.length-1]){st.y=Y[0]+1;st.c=Y[0]}
  timer=setInterval(()=>{if(st.y>=Y[Y.length-1]){stopPlay();return}st.y++;st.c=st.y-1;render()},st.spd)}
function search(q){q=q.trim().toLowerCase();if(!q)return[];const out=[];
  for(const e of STO){const hay=[String(e.s.id),...new Set(Object.values(e.s.L).filter(x=>x>=0).map(i=>D.locs[i].a.toLowerCase())),...leaseOf(e).map(l=>(l.center||'').toLowerCase())].join(' | ');
    const exact=String(e.s.id)===q.replace('#','');if(exact||hay.includes(q))out.push({e,score:exact?0:1})}
  return out.sort((a,b)=>a.score-b.score||(b.e.s.status==='open')-(a.e.s.status==='open')).slice(0,12).map(o=>o.e)}
function initUI(){
  $('#ysel').innerHTML=Y.map(y=>`<option value="${y}">FY${y}</option>`).join('');$('#csel').innerHTML=Y.map(y=>`<option value="${y}">FY${y}</option>`).join('');
  $('#msel').innerHTML=METRICS.map(m=>`<option value="${m.k}">${m.l}</option>`).join('');
  $('#juris').innerHTML=`<button data-j="all">All</button>`+JUR.filter(j=>D.locs.some(l=>l.j===j)).map(j=>`<button data-j="${esc(j)}">${esc(SHORT[j])}</button>`).join('');
  const seg=(id,key,fn)=>$(id).onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){fn(b.dataset[key]);render()}};
  seg('#viewseg','v',v=>{const cur=st.sel&&byKey(st.sel);st.view=v;if(cur){if(v==='loc'){const L=cur.kind==='store'?(cur.s.L[st.y]>=0?cur.s.L[st.y]:(cur.s.S?.[st.y]||[])[1]):cur.li;st.sel=L!=null?'L'+L:null}else st.sel=cur.s.key}st.cmp=[];GMAX=calcGmax()});
  seg('#statseg','v',v=>st.stat=v);seg('#geoseg','v',v=>st.geo=v);seg('#gl','v',v=>st.gl=v);seg('#lblseg','v',v=>st.lbl=v);seg('#dispseg','v',v=>st.disp=v);
  seg('#bmseg','v',v=>{st.bm=v;applyBasemap()});
  seg('#presets','p',p=>{const c=presetC(p);if(c!=null&&c>=Y[0])st.c=c});
  $('#juris').onclick=e=>{const b=e.target.closest('button');if(!b)return;const j=b.dataset.j;if(j==='all')st.j.clear();else st.j.has(j)?st.j.delete(j):st.j.add(j);render()};
  $('#msel').onchange=e=>{st.m=e.target.value;render()};
  $('#ysel').onchange=e=>{st.y=+e.target.value;render()};$('#csel').onchange=e=>{st.c=+e.target.value;if(st.c>=st.y)note('Compare year must be earlier than the selected year.');render()};
  $('#fy').oninput=e=>{const keep=st.y-st.c;st.y=+e.target.value;st.c=Math.max(Y[0],st.y-Math.max(1,keep));render()};
  $('#play').onclick=togglePlay;$('#spd').onchange=e=>{st.spd=+e.target.value;if(timer){stopPlay();togglePlay()}};$('#lock').onchange=e=>{st.lock=e.target.checked;render()};
  $('#taseg').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='ta'){st.ta.mode=st.ta.mode==='pin'?null:'pin';if(st.ta.mode){note('Click the map to drop a trade-area pin.');if(!actA()||actA().c||actA().poly){}}setSeg('#taseg','v',st.ta.mode?'ta':'');setTab('trade')}else startPoly()};
  $('#polyseg').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='finish')finishPoly();else{st.ta.mode=null;st.ta.draft=[];$('#polyseg').classList.add('hide');paintTA();paintTrade()}};
  $('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)setTab(b.dataset.t)};
  $('#right').addEventListener('click',e=>{if(e.target.closest('a,button,input,select,label'))return;const r=e.target.closest('tr[data-k]');if(r){selectEnt(r.dataset.k,true);return}const j=e.target.closest('tr[data-j]');if(j){const k=j.dataset.j;st.j.has(k)&&st.j.size===1?st.j.clear():(st.j.clear(),st.j.add(k));render()}});
  // search with suggestions (fixes stale detail panel: every pick re-renders the store pane)
  let sg=[],hi=0;const q=$('#q'),box=$('#sugg');
  const showS=()=>{sg=search(q.value);hi=0;box.innerHTML=sg.map((e,i)=>`<div data-i="${i}" class="${i===0?'hi':''}"><b class="mono">#${e.s.id}</b> ${esc(e.s.addr)} <span class="mut">${esc(SHORT[e.s.juris]||'')}${e.s.status!=='open'?' · '+e.s.status:''}</span></div>`).join('')||(q.value.trim()?'<div class="mut">No store matches</div>':'');box.classList.toggle('on',!!q.value.trim())};
  const pick=i=>{const e=sg[i];if(!e)return;box.classList.remove('on');q.value='';q.blur();if(st.view==='loc'){const L=e.s.L[st.y]>=0?e.s.L[st.y]:e.s.L[Math.max(...Object.keys(e.s.L).map(Number))];selectEnt('L'+(L>=0?L:e.s.S[Math.max(...Object.keys(e.s.S).map(Number))][1]),true)}else selectEnt(e.key,true)};
  q.oninput=showS;q.onfocus=showS;q.onkeydown=e=>{if(e.key==='ArrowDown'){hi=Math.min(sg.length-1,hi+1)}else if(e.key==='ArrowUp'){hi=Math.max(0,hi-1)}else if(e.key==='Enter'){pick(hi);return}else if(e.key==='Escape'){box.classList.remove('on');return}else return;e.preventDefault();$$('#sugg div').forEach((d,i)=>d.classList.toggle('hi',i===hi))};
  box.onmousedown=e=>{const d=e.target.closest('[data-i]');if(d){e.preventDefault();pick(+d.dataset.i)}};q.onblur=()=>setTimeout(()=>box.classList.remove('on'),150);
  // header
  $('#lt').onclick=()=>{$('#app').classList.toggle('lc');setTimeout(()=>map&&map.resize(),50)};
  $('#mf').onclick=()=>$('#app').classList.add('fm');$('#mfclose').onclick=()=>$('#app').classList.remove('fm');
  $('#tblb').onclick=()=>{$('#tblo').classList.add('on');paintTable()};$('#tblx').onclick=()=>$('#tblo').classList.remove('on');
  $('#colb').onclick=()=>$('#cols').classList.toggle('hide');$('#cols').onchange=e=>{const c=e.target.dataset.c;if(!c)return;e.target.checked?tcols.add(c):tcols.delete(c);paintTable()};
  $('#tbl').onclick=e=>{const th=e.target.closest('th[data-k]');if(th){const k=th.dataset.k;if(COLS.find(c=>c.k===k).nosort)return;const i=tsort.findIndex(s=>s.k===k);if(e.shiftKey){if(i>=0)tsort[i].d*=-1;else tsort.push({k,d:-1})}else tsort=[{k,d:i===0&&tsort.length===1?-tsort[0].d:-1}];paintTable();return}
    const r=e.target.closest('tr[data-k]');if(r){$('#tblo').classList.remove('on');selectEnt(r.dataset.k,true)}};
  $('#csvb').onclick=csvTable;$('#xlsb').onclick=xlsTable;
  const meth=()=>{paintMeth();$('#meth').classList.add('on')};$('#methb').onclick=meth;$('#methl').onclick=e=>{e.preventDefault();meth()};
  $('#cmpb').onclick=()=>setTab('compare');
  $('#fsb').onclick=()=>{const el=$('#map');if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(()=>note('Full screen is not available here.'));else note('Full screen is not available here.')};
  $('#linkb').onclick=()=>{saveHash();const u=location.href;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>note('Link copied. It opens this exact view.')).catch(()=>{prompt('Copy this link:',u)})};
  $('#moreb').onclick=()=>{const m=$('#moremenu');if(m){m.remove();return}const d=document.createElement('div');d.id='moremenu';d.style.cssText='position:fixed;top:50px;right:6px;z-index:80;background:#131518;border:1px solid #2C3036;display:grid;min-width:200px';
    d.innerHTML=['Compare','Data & Methodology','Copy link','Map image (PNG)','Selection CSV'].map((t,i)=>`<button class="hb" style="border:0;border-bottom:1px solid #2C3036;text-align:left;border-radius:0" data-i="${i}">${t}</button>`).join('');document.body.appendChild(d);
    d.onclick=e=>{const b=e.target.closest('button');if(!b)return;d.remove();[()=>setTab('compare'),meth,()=>$('#linkb').onclick(),pngMap,csvSelection][+b.dataset.i]()}};
  $('#resetb').onclick=()=>{Object.assign(st,{view:'store',stat:'op',geo:'x',gl:'all',lbl:'none',disp:'bubbles',m:'g',lock:true});st.j.clear();GMAX=calcGmax();render()};
  $('#pngb').onclick=pngMap;$('#legend').onclick=()=>$('#legend').classList.toggle('x');
  // panel resize (desktop)
  const rs=$('#rs');rs.onpointerdown=e=>{rs.setPointerCapture(e.pointerId);rs.classList.add('drag');const mv=ev=>{const w=Math.min(Math.max(300,innerWidth-ev.clientX-3),Math.min(820,innerWidth-420));document.documentElement.style.setProperty('--rw',w+'px')};
    rs.onpointermove=mv;rs.onpointerup=()=>{rs.onpointermove=null;rs.classList.remove('drag');map&&map.resize();Object.values(charts).forEach(()=>{});paintTab()}};
  // mobile bottom sheet
  const R=$('#right');let sy=null,sh=0;$('#grab').onclick=()=>{R.classList.contains('full')?(R.classList.remove('full'),R.classList.add('half')):R.classList.contains('half')?R.classList.remove('half'):R.classList.add('half')};
  $('#grab').ontouchstart=e=>{sy=e.touches[0].clientY;sh=R.getBoundingClientRect().height};$('#grab').ontouchmove=e=>{if(sy==null)return;R.style.transition='none';R.style.height=Math.max(64,sh+(sy-e.touches[0].clientY))+'px'};
  $('#grab').ontouchend=e=>{if(sy==null)return;const h=R.getBoundingClientRect().height;R.style.transition='';R.style.height='';R.classList.remove('half','full');if(h>innerHeight*0.72)R.classList.add('full');else if(h>innerHeight*0.25)R.classList.add('half');sy=null};
  $('#tabs').addEventListener('click',()=>{if(innerWidth<=860&&!R.classList.contains('full'))R.classList.add('half')});
  // swipe between stores in the store pane
  let tx=null,ty=null;$('#p-store').addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
  $('#p-store').addEventListener('touchend',e=>{if(tx==null||!st.sel)return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;tx=null;if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx))return;
    const m=M();const list=scope(st.y).map(e2=>({e:e2,v:m.cat?gross(e2,st.y):m.get(e2,st.y)})).filter(o=>ok(o.v)).sort((p,q)=>m.rev?p.v-q.v:q.v-p.v).map(o=>o.e.key);const i=list.indexOf(st.sel);if(i<0)return;const n=list[(i+(dx<0?1:-1)+list.length)%list.length];selectEnt(n,true);note(`#${byKey(n).s.id}: ${list.indexOf(n)+1} of ${list.length} by ${m.l.toLowerCase()}`)},{passive:true});
  document.addEventListener('keydown',e=>{const tag=(e.target.tagName||'').toLowerCase();if(e.key===' '&&!['input','select','textarea','button'].includes(tag)){e.preventDefault();togglePlay();return}
    if(e.key==='Escape'){if($('#meth').classList.contains('on'))$('#meth').classList.remove('on');else if($('#tblo').classList.contains('on'))$('#tblo').classList.remove('on');else if(st.ta.mode){st.ta.mode=null;$('#polyseg').classList.add('hide');paintTrade()}else if(st.sel){st.sel=null;render()}}});
  addEventListener('resize',()=>{clearTimeout(window._rz);window._rz=setTimeout(()=>paintTab(),200)});
}
function calcGmax(){let m=1;for(const e of ENT())for(const y of Y){const g=gross(e,y);if(g>m)m=g}return m}
function buildEntities(){
  STO=D.stores.map(s=>({kind:'store',key:s.key,s,y:s.y,F:s.F}));
  LOC=D.locs.map((l,li)=>{const s=D.stores.find(x=>x.key===l.k);const y={},F={};for(const t in s.L)if(s.L[t]===li){y[t]=s.y[t];if(s.F[t])F[t]=s.F[t].replace(/[ru]/g,'')}return{kind:'loc',key:'L'+li,li,s,y,F}}).filter(e=>Object.keys(e.y).length);
  for(const e of STO)for(const t in e.y)if(e.s.L[t]===-1){} // split years stay with the store only
  LEASE={};for(const l of D.leases){(LEASE[l.store]=LEASE[l.store]||[]).push(l)}
  // leases attach to the open store with that number
  for(const k in LEASE)LEASE[k].sort((a,b)=>(/Executed/.test(b.status)?1:0)-(/Executed/.test(a.status)?1:0))}
async function boot(){
  $('#msin').innerHTML='<div class="mono mut">Loading store data…</div>';
  try{
    const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),20000);
    const [d,c]=await Promise.all([fetch('data.json?v=2026121502',{signal:ctl.signal}).then(r=>{if(!r.ok)throw new Error('data.json returned HTTP '+r.status);return r.json()}),fetch('counties.json',{signal:ctl.signal}).then(r=>r.ok?r.json():{type:'FeatureCollection',features:[]}).catch(()=>({type:'FeatureCollection',features:[]}))]);
    clearTimeout(to);
    if(!d||!Array.isArray(d.stores)||!d.stores.length)throw new Error('data.json has no stores');
    if(!d.locs)throw new Error('data.json is an older version without location history; reload the page');
    D=d;Y=D.meta.years.map(Number);_cty=c;buildEntities();
  }catch(e){$('#msin').innerHTML=`<div class="err">Could not load the store data: ${esc(e.name==='AbortError'?'request timed out':e.message)}.</div><div class="btns" style="justify-content:center"><button class="btn" id="dretry">Retry</button></div>`;$('#dretry').onclick=boot;return}
  loadHash();GMAX=calcGmax();initUI();setTab(st.tab,true);render();
  $('#msin').innerHTML='<div class="mono mut">Starting map…</div>';
  try{initMap(_cty)}catch(e){showMapFallback(e.message)}
}
boot();
}
</script>
</body>
</html>
