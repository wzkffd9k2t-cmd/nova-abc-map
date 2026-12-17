/* ================= state: URL hash ================= */
const b64e=s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const b64d=s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))));
function saveHash(){if(!D)return;const p=new URLSearchParams();p.set('y',st.y);p.set('c',st.c);p.set('m',st.m);if(st.view!=='store')p.set('v',st.view);if(st.stat!=='op')p.set('s',st.stat);
  if(st.j.size)p.set('j',[...st.j].map(j=>JUR.indexOf(j)).join('.'));if(st.gl!=='all')p.set('gl',st.gl);if(st.lbl!=='none')p.set('lb',st.lbl);if(st.bm!=='dark')p.set('bm',st.bm);if(st.disp!=='bubbles')p.set('d',st.disp);if(st.pc.m!=='g')p.set('pm',st.pc.m);if(st.pc.geo!=='m')p.set('pg',st.pc.geo);if(st.pc.stores)p.set('ps','1');if(st.pc.sel)p.set('pa',st.pc.sel);if(st.mj)p.set('mj','1');
  if(st.sel)p.set('sel',st.sel);if(st.cmp.length)p.set('cmp',st.cmp.join('.'));if(st.tab!=='market')p.set('t',st.tab);if(st.base!==2019)p.set('b',st.base);if(st.ins!=='top')p.set('i',st.ins);if(!st.lock)p.set('lk','0');
  if(st.ser!=='g')p.set('sr',st.ser);if(st.cmpIdx)p.set('ci','1');if(st.incPartial)p.set('ip','1');if(!st.bench.r||!st.bench.j)p.set('bn',''+st.bench.r+st.bench.j);
  if(mapOK){const cc=map.getCenter();p.set('z',map.getZoom().toFixed(2));p.set('ll',cc.lat.toFixed(4)+','+cc.lng.toFixed(4))}else if(st._view){p.set('z',(+st._view.zoom).toFixed(2));p.set('ll',st._view.center[1].toFixed(4)+','+st._view.center[0].toFixed(4))}
  const areas=st.ta.areas.filter(a=>(a.c&&a.kind==='ring')||(a.poly&&a.kind==='poly'));
  if(areas.length){const act=Math.max(0,areas.indexOf(st.ta.areas[st.ta.act]));p.set('ta2',b64e(JSON.stringify({a:act,l:areas.map(a=>a.kind==='poly'?{p:a.poly.map(q=>[+q[0].toFixed(5),+q[1].toFixed(5)]),n:a.name||''}:{c:[+a.c[0].toFixed(5),+a.c[1].toFixed(5)],r:a.radii,n:a.name||''})})))}
  const h='#'+p.toString();if(location.hash!==h)history.replaceState(null,'',h);try{localStorage.setItem('abcnova2',p.toString())}catch(e){}}
// an explicit link (#...) always wins; the browser's last view is used only when the URL carries no state
function loadHash(){let s=location.hash.slice(1);if(!s){try{s=localStorage.getItem('abcnova2')||''}catch(e){}}if(!s)return;const p=new URLSearchParams(s);const n=k=>p.has(k)?+p.get(k):null;
  if(SERIES[p.get('sr')])st.ser=p.get('sr');if(p.get('ci')==='1')st.cmpIdx=true;if(p.get('ip')==='1')st.incPartial=true;if(/^[01]{2}$/.test(p.get('bn')||''))st.bench={r:+p.get('bn')[0],j:+p.get('bn')[1]};
  if(p.get('ta2')){try{const o=JSON.parse(b64d(p.get('ta2')));const ar=(o.l||[]).slice(0,3).map((a,i)=>a.p?{kind:'poly',poly:a.p.filter(q=>ok(q[0])&&ok(q[1])),c:null,radii:[],name:a.n||'Custom area'}:{kind:'ring',c:[+a.c[0],+a.c[1]],radii:(a.r||[]).map(Number).filter(x=>x>0&&x<=25),name:a.n||'Area '+(i+1),poly:null}).filter(a=>(a.poly&&a.poly.length>2)||(a.c&&ok(a.c[0])&&ok(a.c[1])&&a.radii.length));
    st.ta.areas=ar;st.ta.act=Math.min(Math.max(0,+o.a||0),Math.max(0,ar.length-1))}catch(e){console.warn('trade-area link could not be read',e)}}
  if(Y.includes(n('y')))st.y=n('y');if(Y.includes(n('c')))st.c=n('c');if(METRICS.some(m=>m.k===p.get('m')))st.m=p.get('m');
  if(['store','loc'].includes(p.get('v')))st.view=p.get('v');if(['op','latest','closed','relo','new'].includes(p.get('s')))st.stat=p.get('s');
  if(p.get('j'))st.j=new Set(p.get('j').split('.').map(i=>JUR[+i]).filter(Boolean));if(['gain','loss'].includes(p.get('gl')))st.gl=p.get('gl');if(['id','sales','growth','metric'].includes(p.get('lb')))st.lbl=p.get('lb');
  if(['street','sat'].includes(p.get('bm')))st.bm=p.get('bm');if(['heat','pc'].includes(p.get('d')))st.disp=p.get('d');if(['gal','rps'].includes(p.get('pm')))st.pc.m=p.get('pm');if(p.get('pg')==='j')st.pc.geo='j';if(p.get('ps')==='1')st.pc.stores=true;if(/^(ffx|pw|arl|alx|lou|sta|j\d)$/.test(p.get('pa')||''))st.pc.sel=p.get('pa');if(p.get('mj')==='1')st.mj=true;if(p.get('sel'))st.sel=p.get('sel');if(p.get('cmp'))st.cmp=p.get('cmp').split('.').slice(0,5);
  if(['market','store','compare','trade','percap','insights','leases'].includes(p.get('t')))st.tab=p.get('t');if(Y.includes(n('b')))st.base=n('b');if(INS[p.get('i')])st.ins=p.get('i');if(p.get('lk')==='0')st.lock=false;
  if(p.get('ll')){const [a,b]=p.get('ll').split(',').map(Number);if(ok(a)&&ok(b))st._view={center:[b,a],zoom:n('z')||10}}
  if(p.get('ta')&&!p.get('ta2'))st.ta.areas=p.get('ta').split('|').slice(0,3).map((t,i)=>{const v=t.slice(1).split('~').map(Number);if(t[0]==='p'){const poly=[];for(let k=0;k+1<v.length;k+=2)poly.push([v[k],v[k+1]]);return{kind:'poly',poly,name:'Custom area'}}return{kind:'ring',c:[v[0],v[1]],radii:v.slice(2).filter(x=>x>0),name:'Area '+(i+1)}}).filter(a=>(a.poly&&a.poly.length>2)||(a.c&&ok(a.c[0])))}
/* ================= render ================= */
let toastT=null;function note(t){let el=$('#toast');if(!el){el=document.createElement('div');el.id='toast';el.style.cssText='position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#22262B;border:1px solid #F7931A;padding:8px 12px;z-index:90;font-size:12px;max-width:90vw';document.body.appendChild(el)}el.textContent=t;el.style.display='block';clearTimeout(toastT);toastT=setTimeout(()=>el.style.display='none',4200)}
function setSeg(sel,attr,v){$$(sel+' button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===String(v))))}
function autoW(){if(innerWidth<=860||st.rwManual)return;const wide=['compare','leases','trade','percap'].includes(st.tab);const lw=$('#left').offsetWidth||0;const avail=innerWidth-lw-6-520;
  if(wide&&avail>440)document.documentElement.style.setProperty('--rw',Math.min(700,avail)+'px');else document.documentElement.style.removeProperty('--rw');setTimeout(()=>map&&map.resize(),60)}
function setTab(t,quiet,noPaint){const was=st.tab;st.tab=t;if(was!==t||quiet)autoW();if(t==='compare'&&was!==t&&st.cmp.length)setTimeout(()=>fitKeys(st.cmp),80);$$('#tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===t)));$$('.pane').forEach(p=>p.classList.toggle('on',p.id==='p-'+t));if(!noPaint)paintTab();if(!quiet&&innerWidth<=860&&!$('#right').classList.contains('half')&&!$('#right').classList.contains('full'))$('#right').classList.add('half');saveHash()}
function paintTab(){const t=st.tab;try{({market:paintMarket,store:paintStore,compare:paintCompare,trade:paintTrade,percap:paintPercap,insights:paintInsights,leases:paintLeases})[t]()}catch(e){console.error(e);$('#p-'+t).innerHTML=`<div class="note err">This panel hit an error: ${esc(e.message)}</div>`}}
function render(){
  if(st.c>=st.y&&st.y>Y[0])st.c=st.y-1;
  $('#ysel').value=st.y;$('#csel').value=st.c;$('#msel').value=st.m;
  $('#lblseg [data-v="growth"]').textContent=({comp:'Same-store',cagr:'CAGR',chg:'Change %'})[growthKey()];
  {const pj=population(st.y).filter(e=>!st.j.size||st.j.has(jurAt(e,st.y))).length,pr=population(st.y).length;$('#cntline').textContent=`${scope(st.y).length} of ${pj} stores shown${st.j.size?` in ${[...st.j].map(j=>SHORT[j]).join(', ')} (${pr} region-wide)`:''} · FY${st.y}`}
  paintMobHead();
  setSeg('#viewseg','v',st.view);setSeg('#statseg','v',st.stat);setSeg('#gl','v',st.gl);setSeg('#lblseg','v',st.lbl);setSeg('#bmseg','v',st.bm);setSeg('#dispseg','v',st.disp);setSeg('#pcm','v',st.pc.m);setSeg('#pcg','v',st.pc.geo);$('#pcs').checked=st.pc.stores;$('#pcbar').classList.toggle('hide',st.disp!=='pc');$('#app').classList.toggle('pcm',st.disp==='pc');
  $$('#juris button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.j==='all'?st.j.size===0:st.j.has(b.dataset.j))));
  $$('#presets button').forEach(b=>b.setAttribute('aria-pressed',String(presetC(b.dataset.p)===st.c)));
  $('#lock').checked=st.lock;$('#cmpn').textContent=st.cmp.length;
  paintMap();paintTab();if($('#tblo').classList.contains('on'))paintTable();saveHash()}
/* back navigation: opening a store from a map pin, card, table row or chart remembers where you were.
   The on-screen Back button, Escape, the store's close button and the phone or browser back gesture all return there. */
const NAV=[];
function navPush(){NAV.push({t:st.tab,sel:st.sel,sc:($('#p-'+st.tab)||{}).scrollTop||0});if(NAV.length>40)NAV.shift();try{history.pushState({abcnav:NAV.length},'',location.href)}catch(e){}}
function navLabel(){const p=NAV[NAV.length-1];if(!p)return'Market';if(p.sel&&p.t==='store'){const e=byKey(p.sel);return e?'Store #'+e.s.id:'Store'}return({market:'Market',compare:'Compare',trade:'Trade area',percap:'Per capita',insights:'Insights',leases:'Leases',store:'Store detail'})[p.t]||'Market'}
function navBack(){if(NAV.length){history.back();return}st.sel=null;setTab('market');render()}
function navRestore(){const p=NAV.pop();if(!p)return;st.sel=p.sel;setTab(p.t);render();setTimeout(()=>{const P=$('#p-'+p.t);if(P)P.scrollTop=p.sc},60)}
addEventListener('popstate',()=>{if(HEXSEL)hexClear();if(NAV.length)navRestore()});
function selectEnt(k,fly,noPush){if(!byKey(k))return;
  if(!noPush&&st.sel!==k)navPush();
  st.sel=k;setTab('store');render();const e=byKey(k),L=e&&locAt(e,st.y);if(fly&&L&&L.lat!=null&&mapOK){const mob=innerWidth<=860;map.easeTo({center:[L.lng,L.lat],zoom:Math.max(map.getZoom(),12),padding:mob?{bottom:Math.max(0,(innerHeight-$('#foot').offsetHeight-64)-innerHeight*0.45),top:50,left:0,right:0}:{top:0,bottom:0,left:0,right:0}})}$('#p-store').scrollTop=0}
function presetC(p){const y=st.y;if(p==='yoy')return y-1;if(p==='19')return 2019;if(p==='5')return y-5;if(p==='peak'){let best=null,bv=-1;for(const t of Y.filter(t=>t<y)){const v=sum(mktSet(t).map(e=>gross(e,t)));if(v>bv){bv=v;best=t}}return best}return null}
/* ================= UI wiring ================= */
let timer=null;
function stopPlay(){if(timer){clearInterval(timer);timer=null;$('#play').textContent='▶ Play';$('#play').setAttribute('aria-label','Play years')}}
function togglePlay(){if(timer){stopPlay();return}$('#play').textContent='❚❚ Pause';$('#play').setAttribute('aria-label','Pause playback');if(st.y>=Y[Y.length-1]){st.y=Y[0]+1;st.c=Y[0]}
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
  seg('#statseg','v',v=>st.stat=v);seg('#gl','v',v=>st.gl=v);seg('#lblseg','v',v=>st.lbl=v);seg('#dispseg','v',v=>{const was=st.disp;st.disp=v;if(v==='pc'&&was!=='pc')setTab('percap',isMob(),true);else if(v!=='pc'&&st.tab==='percap')setTab('market',isMob(),true)});
  seg('#pcm','v',v=>st.pc.m=v);seg('#pcg','v',v=>{st.pc.geo=v;st.pc.sel=null;st.pc.off=[]});$('#pcs').onchange=e=>{st.pc.stores=e.target.checked;render()};
  seg('#bmseg','v',v=>{st.bm=v;applyBasemap()});
  seg('#presets','p',p=>{const c=presetC(p);if(c!=null&&c>=Y[0])st.c=c});
  $('#juris').onclick=e=>{const b=e.target.closest('button');if(!b)return;const j=b.dataset.j;if(j==='all')st.j.clear();else st.j.has(j)?st.j.delete(j):st.j.add(j);render();fitScope()};
  $('#mktview').onclick=marketView;$('#memptyb').onclick=marketView;
  $('#msel').onchange=e=>{st.m=e.target.value;render()};
  $('#ysel').onchange=e=>{st.y=+e.target.value;render()};$('#csel').onchange=e=>{st.c=+e.target.value;if(st.c>=st.y)note('Compare year must be earlier than the selected year.');render()};
  $('#right').addEventListener('click',e=>{const ps=e.target.closest('.pcstrip');if(ps){st.disp='pc';st.pc.geo='m';st.pc.sel=ps.dataset.pa;setTab('percap',false,true);render();pcFit(ps.dataset.pa);return}if(e.target.closest('a,button,input,select,label'))return;const r=e.target.closest('tr[data-k]');if(r){selectEnt(r.dataset.k,true);return}const j=e.target.closest('tr[data-j]');if(j){const ks=j.dataset.j.split('|').filter(k=>D.locs.some(l=>l.j===k));const same=ks.length===st.j.size&&ks.every(k=>st.j.has(k));st.j.clear();if(!same)ks.forEach(k=>st.j.add(k));render();fitScope()}});
  $('#mhd').onclick=()=>{setTab('market');$('#right').classList.remove('full');$('#right').classList.add('half')};
  $('#play').onclick=togglePlay;$('#spd').onchange=e=>{st.spd=+e.target.value;if(timer){stopPlay();togglePlay()}};$('#lock').onchange=e=>{st.lock=e.target.checked;render()};
  $('#toolsb').onclick=e=>{e.stopPropagation();const o=!$('#mtools').classList.contains('to');$('#mtools').classList.toggle('to',o);$('#toolsb').setAttribute('aria-expanded',String(o))};
  document.addEventListener('click',e=>{if(!e.target.closest('#toolseg,#taseg')){$('#mtools').classList.remove('to');$('#toolsb').setAttribute('aria-expanded','false')}});
  $('#taseg').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('#mtools').classList.remove('to');$('#toolsb').setAttribute('aria-expanded','false');if(b.dataset.v==='ta'){st.ta.mode=st.ta.mode==='pin'?null:'pin';if(st.ta.mode){note('Click the map to drop a trade-area pin.');if(!actA()||actA().c||actA().poly){}}setSeg('#taseg','v',st.ta.mode?'ta':'');setTab('trade')}else startPoly()};
  $('#polyseg').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='finish')finishPoly();else{st.ta.mode=null;st.ta.draft=[];$('#polyseg').classList.add('hide');paintTA();paintTrade()}};
  $('#tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t==='percap'&&st.disp!=='pc'){st.disp='pc';setTab('percap',false,true);render();return}setTab(b.dataset.t)};
  // search with suggestions (fixes stale detail panel: every pick re-renders the store pane)
  let sg=[],hi=0;const q=$('#q'),box=$('#sugg');
  const showS=()=>{sg=search(q.value);hi=0;box.innerHTML=sg.map((e,i)=>`<div data-i="${i}" class="${i===0?'hi':''}"><b class="mono">#${e.s.id}</b> ${esc(e.s.addr)} <span class="mut">${esc(SHORT[e.s.juris]||'')}${e.s.status!=='open'?' · '+e.s.status:''}</span></div>`).join('')||(q.value.trim()?'<div class="mut">No store matches</div>':'');box.classList.toggle('on',!!q.value.trim())};
  const pick=i=>{const e=sg[i];if(!e)return;box.classList.remove('on');q.value='';q.blur();if(st.view==='loc'){const L=e.s.L[st.y]>=0?e.s.L[st.y]:e.s.L[Math.max(...Object.keys(e.s.L).map(Number))];selectEnt('L'+(L>=0?L:e.s.S[Math.max(...Object.keys(e.s.S).map(Number))][1]),true)}else selectEnt(e.key,true)};
  q.oninput=showS;q.onfocus=showS;q.onkeydown=e=>{if(e.key==='ArrowDown'){hi=Math.min(sg.length-1,hi+1)}else if(e.key==='ArrowUp'){hi=Math.max(0,hi-1)}else if(e.key==='Enter'){pick(hi);return}else if(e.key==='Escape'){box.classList.remove('on');return}else return;e.preventDefault();$$('#sugg div').forEach((d,i)=>d.classList.toggle('hi',i===hi))};
  box.onmousedown=e=>{const d=e.target.closest('[data-i]');if(d){e.preventDefault();pick(+d.dataset.i)}};q.onblur=()=>setTimeout(()=>box.classList.remove('on'),150);
  // header
  const setLC=v=>{$('#app').classList.toggle('lc',v);try{localStorage.setItem('abcnova_lc',v?'1':'0')}catch(e){}autoW();setTimeout(()=>map&&map.resize(),50)};
  $('#lt').onclick=()=>setLC(!$('#app').classList.contains('lc'));$('#lcol').onclick=()=>setLC(true);$('#lopen').onclick=()=>setLC(false);
  try{if(localStorage.getItem('abcnova_lc')==='1'&&innerWidth>860)$('#app').classList.add('lc')}catch(e){}
  $('#mf').onclick=()=>{$('#app').classList.add('fm');openDialog($('#left'),$('#mf'),true)};$('#mfclose').onclick=()=>{$('#app').classList.remove('fm');closeDialog($('#left'),true)};
  $('#tblb').onclick=()=>{paintTable();openDialog($('#tblo'),$('#tblb'))};$('#tblx').onclick=()=>closeDialog($('#tblo'));
  $('#colb').onclick=()=>$('#cols').classList.toggle('hide');$('#cols').onchange=e=>{const c=e.target.dataset.c;if(!c)return;e.target.checked?tcols.add(c):tcols.delete(c);paintTable()};
  const sortBy=(k,shift)=>{if(COLS.find(c=>c.k===k).nosort)return;const i=tsort.findIndex(s=>s.k===k);if(shift){if(i>=0)tsort[i].d*=-1;else tsort.push({k,d:-1})}else tsort=[{k,d:i===0&&tsort.length===1?-tsort[0].d:-1}];paintTable();const th=$(`#tbl th[data-k="${k}"]`);th&&th.focus()};
  $('#tbl').onclick=e=>{const th=e.target.closest('th[data-k]');if(th){sortBy(th.dataset.k,e.shiftKey);return}
    const r=e.target.closest('tr[data-k]');if(r){closeDialog($('#tblo'));selectEnt(r.dataset.k,true)}};
  $('#tbl').onkeydown=e=>{const th=e.target.closest('th[data-k]');if(th&&(e.key==='Enter'||e.key===' ')){e.preventDefault();sortBy(th.dataset.k,e.shiftKey);return}const r=e.target.closest('tr[data-k]');if(r&&e.key==='Enter'){closeDialog($('#tblo'));selectEnt(r.dataset.k,true)}};
  $('#csvb').onclick=csvTable;$('#xlsb').onclick=xlsTable;
  const meth=()=>openMeth($('#methb'));$('#methb').onclick=meth;
  $('#cmpb').onclick=()=>setTab('compare');
  $('#fsb').onclick=()=>{const el=$('#map');if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(()=>note('Full screen is not available here.'));else note('Full screen is not available here.')};
  $('#linkb').onclick=()=>{saveHash();const u=location.href;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(()=>note('Link copied. It opens this exact view.')).catch(()=>{prompt('Copy this link:',u)})};
  $('#moreb').onclick=()=>{const m=$('#moremenu');if(m){m.remove();return}const d=document.createElement('div');d.id='moremenu';d.style.cssText='position:fixed;top:50px;right:6px;z-index:80;background:#131518;border:1px solid #2C3036;display:grid;min-width:200px';
    d.innerHTML=['Compare','Data & Methodology','Copy link','LinkedIn image 1200×630','Slide image 1920×1080','Selection CSV','Market view (clear filters)'].map((t,i)=>`<button class="hb" style="border:0;border-bottom:1px solid #2C3036;text-align:left;border-radius:0" data-i="${i}">${t}</button>`).join('');document.body.appendChild(d);
    d.onclick=e=>{const b=e.target.closest('button');if(!b)return;d.remove();[()=>setTab('compare'),meth,()=>$('#linkb').onclick(),()=>exportImage('li'),()=>exportImage('pr'),csvSelection,marketView][+b.dataset.i]()}};
  $('#resetb').onclick=()=>{Object.assign(st,{view:'store',stat:'op',geo:'x',gl:'all',lbl:'none',disp:'bubbles',m:'g',lock:true,mj:false});Object.assign(st.pc,{m:'g',geo:'m',stores:false,sel:null,off:[]});if(st.tab==='percap')setTab('market',true,true);st.j.clear();GMAX=calcGmax();render();fitScope()};
  $$('#pngm button').forEach(b=>b.onclick=()=>exportImage(b.dataset.f));
  $('#legend').onclick=()=>$('#legend').classList.toggle('x');$('#legend').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#legend').classList.toggle('x')}};
  // panel resize (desktop)
  const rs=$('#rs');rs.onpointerdown=e=>{rs.setPointerCapture(e.pointerId);rs.classList.add('drag');st.rwManual=true;const mv=ev=>{const w=Math.min(Math.max(300,innerWidth-ev.clientX-3),Math.min(820,innerWidth-420));document.documentElement.style.setProperty('--rw',w+'px')};
    rs.onpointermove=mv;rs.onpointerup=()=>{rs.onpointermove=null;rs.classList.remove('drag');map&&map.resize();Object.values(charts).forEach(()=>{});paintTab()}};
  // mobile bottom sheet: grab handle + FY bar + tabs + pane move as one sheet (drag or tap the handle)
  const R=$('#right'),F=$('#foot'),G=$('#grab'),TB=$('#tabs'),FP=F.parentNode,FN=F.nextSibling,MQ=matchMedia('(max-width:860px)');
  const peek=()=>{if(!MQ.matches)return;const pb=parseFloat(getComputedStyle(R).paddingBottom)||0;document.documentElement.style.setProperty('--peek',Math.round(G.offsetHeight+F.offsetHeight+TB.offsetHeight+pb+1)+'px')};
  const place=()=>{if(MQ.matches){if(F.parentNode!==R)R.insertBefore(F,TB)}else{if(F.parentNode!==FP)FP.insertBefore(F,FN);R.classList.remove('half','full','drag');R.style.height=''}peek();mapOK&&map.resize()};
  place();MQ.addEventListener?MQ.addEventListener('change',place):MQ.addListener(place);addEventListener('resize',peek);
  const sheet=s=>{R.classList.remove('half','full');if(s)R.classList.add(s);G.setAttribute('aria-expanded',String(!!s))};
  const sState=()=>R.classList.contains('full')?'full':R.classList.contains('half')?'half':'';
  G.setAttribute('role','button');G.setAttribute('tabindex','0');G.setAttribute('aria-label','Drag or tap to expand or collapse panel');G.setAttribute('aria-expanded','false');
  const cyc=()=>{const s=sState();sheet(s==='full'?'half':s==='half'?'':'half')};
  G.onclick=cyc;G.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cyc()}else if(e.key==='ArrowUp'){e.preventDefault();sheet(sState()?'full':'half')}else if(e.key==='ArrowDown'){e.preventDefault();sheet(sState()==='full'?'half':'')}};
  let SD=null,noClick=0;
  const dStart=e=>{if(!MQ.matches||e.touches.length!==1)return;const t=e.touches[0];SD={x:t.clientX,y:t.clientY,h:R.getBoundingClientRect().height,on:e.currentTarget===G,t:Date.now(),dy:0}};
  const dMove=e=>{if(!SD)return;const t=e.touches[0],dy=SD.y-t.clientY,dx=t.clientX-SD.x;
    if(!SD.on){if(Math.abs(dy)<10&&Math.abs(dx)<10)return;if(Math.abs(dx)>=Math.abs(dy)){SD=null;return}SD.on=true}
    e.preventDefault();const pk=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--peek'))||118,mx=innerHeight-48;
    R.classList.add('drag');R.style.height=Math.min(mx,Math.max(pk,SD.h+dy))+"px";SD.dy=dy};
  const dEnd=()=>{if(!SD)return;const d=SD;SD=null;if(!d.on||!d.dy){R.classList.remove('drag');R.style.height='';return}
    noClick=Date.now()+450;const h=d.h+d.dy,v=d.dy/Math.max(1,Date.now()-d.t),pk=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--peek'))||118;
    const S=[['',pk],['half',innerHeight*0.55],['full',innerHeight-48]];let i;
    i=S.reduce((b,s,k)=>Math.abs(s[1]-h)<Math.abs(S[b][1]-h)?k:b,0);
    if(Math.abs(v)>0.5){const c=S.findIndex(s=>s[1]>=d.h-4),st=Math.max(0,Math.min(2,(c<0?2:c)+(v>0?1:-1)));i=v>0?Math.max(i,st):Math.min(i,st)}
    R.style.height=h+'px';void R.offsetHeight;R.classList.remove('drag');R.style.height='';sheet(S[i][0])};
  [G,F,TB].forEach(el=>{el.addEventListener('touchstart',dStart,{passive:true});el.addEventListener('touchmove',dMove,{passive:false});el.addEventListener('touchend',dEnd);el.addEventListener('touchcancel',dEnd)});
  R.addEventListener('click',e=>{if(Date.now()<noClick){e.stopPropagation();e.preventDefault()}},true);
  TB.addEventListener('click',()=>{if(MQ.matches&&!sState())sheet('half')});
  // swipe between stores in the store pane
  let tx=null,ty=null;$('#p-store').addEventListener('touchstart',e=>{tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
  $('#p-store').addEventListener('touchend',e=>{if(tx==null||!st.sel)return;const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;tx=null;if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx))return;
    const m=M();const list=scope(st.y).map(e2=>({e:e2,v:m.cat?gross(e2,st.y):m.get(e2,st.y)})).filter(o=>ok(o.v)).sort((p,q)=>m.rev?p.v-q.v:q.v-p.v).map(o=>o.e.key);const i=list.indexOf(st.sel);if(i<0)return;const n=list[(i+(dx<0?1:-1)+list.length)%list.length];selectEnt(n,true,true);note(`#${byKey(n).s.id}: ${list.indexOf(n)+1} of ${list.length} by ${m.l.toLowerCase()}`)},{passive:true});
  document.addEventListener('keydown',e=>{const tag=(e.target.tagName||'').toLowerCase();if(e.key===' '&&!['input','select','textarea','button'].includes(tag)){e.preventDefault();togglePlay();return}
    if(e.key==='Escape'){if($('#meth').classList.contains('on'))closeDialog($('#meth'));else if($('#tblo').classList.contains('on'))closeDialog($('#tblo'));else if($('#app').classList.contains('fm')){$('#app').classList.remove('fm');closeDialog($('#left'),true)}else if(st.ta.mode){st.ta.mode=null;$('#polyseg').classList.add('hide');paintTrade()}else if(st.sel){navBack()}}});
  addEventListener('resize',()=>{clearTimeout(window._rz);window._rz=setTimeout(()=>paintTab(),200)});
}
/* dialogs: focus moves in, Tab stays inside, focus returns to the opener on close */
let lastFocus=null;const FOC='button:not([disabled]),[href],input,select,textarea,[tabindex]:not([tabindex="-1"])';
function openDialog(el,opener,noClass){lastFocus=opener||document.activeElement;if(!noClass)el.classList.add('on');el.setAttribute('aria-modal','true');if(!el.getAttribute('role'))el.setAttribute('role','dialog');
  setTimeout(()=>{const f=[...el.querySelectorAll(FOC)].find(x=>x.offsetParent!==null);(f||el).focus()},30);
  el._trap=e=>{if(e.key!=='Tab')return;const fs=[...el.querySelectorAll(FOC)].filter(x=>x.offsetParent!==null);if(!fs.length)return;const a=fs[0],b=fs[fs.length-1];if(e.shiftKey&&document.activeElement===a){e.preventDefault();b.focus()}else if(!e.shiftKey&&document.activeElement===b){e.preventDefault();a.focus()}};el.addEventListener('keydown',el._trap)}
function closeDialog(el,noClass){if(!noClass)el.classList.remove('on');el.removeAttribute('aria-modal');if(el._trap)el.removeEventListener('keydown',el._trap);if(lastFocus&&lastFocus.focus&&lastFocus.offsetParent!==null)lastFocus.focus();lastFocus=null}
function openMeth(opener){paintMeth();openDialog($('#meth'),opener)}
const NOVA_BOUNDS=[[-77.78,38.27],[-77.02,39.33]];
function fitScope(){if(!mapOK)return;const pts=scope(st.y).map(e=>locAt(e,st.y)).filter(L=>L&&L.lat!=null);const mob=innerWidth<=860;const pad=mob?{top:60,bottom:120,left:24,right:24}:48;
  if(!st.j.size&&st.geo==='x'){map.fitBounds(NOVA_BOUNDS,{padding:pad,duration:600});return}if(!pts.length)return;const xs=pts.map(p=>p.lng),ys=pts.map(p=>p.lat);
  map.fitBounds([[Math.min(...xs)-0.01,Math.min(...ys)-0.01],[Math.max(...xs)+0.01,Math.max(...ys)+0.01]],{padding:pad,maxZoom:13,duration:600})}
function marketView(){st.j.clear();st.gl='all';st.stat='op';st.geo='x';st.sel=null;if(innerWidth>860)setTab('market',true);render();if(mapOK)map.fitBounds(NOVA_BOUNDS,{padding:innerWidth<=860?{top:60,bottom:120,left:24,right:24}:24,duration:600})}
function paintMobHead(){const el=$('#mhd');if(!el||!D)return;const h=mktHead();el.innerHTML=`<span class="mono">FY${st.y}</span> <b class="mono">${money(h.T)}</b> <span class="mono ${cls(h.tg)}">${pct(h.tg)}</span> <span class="mut">vs FY${st.c}</span> · same-store <span class="mono ${cls(h.cg)}">${pct(h.cg)}</span> · <span class="mono">${h.N}</span> stores`}
function calcGmax(){let m=1;for(const e of ENT())for(const y of Y){const g=gross(e,y);if(g>m)m=g}return m}
// KG: data shown from FY2018 on. Years before FY0 are dropped at load, with the events, moves and flags in them;
// stores that closed before FY0 drop out. The data file keeps every year.
const FY0=2018;
function trimFY(d,f0){const keep=o=>{const r={};for(const t in o||{})if(+t>=f0)r[t]=o[t];return r};
  d.meta.years=d.meta.years.filter(t=>+t>=f0);
  d.stores=d.stores.filter(s=>s.last>=f0).map(s=>{s.y=keep(s.y);s.L=keep(s.L);s.F=keep(s.F);s.dist=keep(s.dist);if(s.S)s.S=keep(s.S);
    s.moves=(s.moves||[]).filter(m=>m.fy>=f0);s.events=(s.events||[]).filter(v=>v.fy>=f0);if(s.opened&&s.opened.fy<f0)delete s.opened;
    s.first=Math.max(s.first,f0);s.relocated=s.moves.length>0;return s}).filter(s=>Object.keys(s.y).length)}
function buildEntities(){
  STO=D.stores.map(s=>({kind:'store',key:s.key,s,y:s.y,F:s.F}));
  LOC=D.locs.map((l,li)=>{const s=D.stores.find(x=>x.key===l.k);if(!s)return null;const y={},F={};for(const t in s.L)if(s.L[t]===li){y[t]=s.y[t];if(s.F[t])F[t]=s.F[t].replace(/[ru]/g,'')}return{kind:'loc',key:'L'+li,li,s,y,F}}).filter(e=>e&&Object.keys(e.y).length);
  for(const e of STO)for(const t in e.y)if(e.s.L[t]===-1){} // split years stay with the store only
  LEASE={};for(const l of D.leases){(LEASE[l.store]=LEASE[l.store]||[]).push(l)}
  // leases attach to the open store with that number
  for(const k in LEASE)LEASE[k].sort((a,b)=>(/Executed/.test(b.status)?1:0)-(/Executed/.test(a.status)?1:0))}
async function boot(){
  $('#msin').innerHTML='<div class="mono mut">Loading store data…</div>';
  try{
    const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),20000);
    const [d,c]=await Promise.all([fetch('data.json?v=2026121502',{signal:ctl.signal}).then(r=>{if(!r.ok)throw new Error('the store data returned HTTP '+r.status);return r.json()}),fetch('borders.json?v=2026121701',{signal:ctl.signal}).then(r=>r.ok?r.json():{type:'FeatureCollection',features:[]}).catch(()=>({type:'FeatureCollection',features:[]}))]);
    clearTimeout(to);
    try{const [pc,c10]=await Promise.all([fetch('percap.json?v=2026121701').then(r=>r.ok?r.json():null),fetch('counties.json').then(r=>r.ok?r.json():null)]);if(pc&&pc.jur){pc.years=pc.years.filter(t=>t>=FY0);PC=pc}CTY10=c10}catch(e){console.warn('per capita data did not load',e)}
    if(!d||!Array.isArray(d.stores)||!d.stores.length)throw new Error('the store data file is empty');
    if(!d.locs)throw new Error('an older copy of the store data was served; reload the page');
    D=d;trimFY(D,FY0);Y=D.meta.years.map(Number);window._BORD=c;_cty={type:'FeatureCollection',features:(c.features||[]).filter(f=>f.properties.kind==='unit')};buildEntities();
  }catch(e){$('#msin').innerHTML=`<div class="err">Could not load the store data: ${esc(e.name==='AbortError'?'request timed out':e.message)}.</div><div class="btns" style="justify-content:center"><button class="btn" id="dretry">Retry</button></div>`;$('#dretry').onclick=boot;return}
  loadHash();if(!PC){if(st.disp==='pc')st.disp='bubbles';if(st.tab==='percap')st.tab='market'}GMAX=calcGmax();initUI();if(!PC){const b=$('#dispseg [data-v="pc"]');if(b){b.disabled=true;b.title='Population data did not load'}const tb=$('#tabs [data-t="percap"]');if(tb)tb.classList.add('hide')}setTab(st.tab,true,true);render();
  $('#msin').innerHTML='<div class="mono mut">Starting map…</div>';
  // the map library loads after the panels have rendered, so figures appear first
  const go=()=>loadLib('maplibre').then(()=>{try{initMap(_cty)}catch(e){showMapFallback(e.message)}}).catch(()=>showMapFallback('the map library could not be downloaded'));
  // start the map once the first screen has painted; charts below the fold load their library after the map
  const idle=window.requestIdleCallback||(f=>setTimeout(f,200));requestAnimationFrame(()=>setTimeout(()=>idle(go,{timeout:1200}),50));
}
const LIBS={maplibre:{js:'lib/maplibre-gl-4.7.1.js',css:'lib/maplibre-gl-4.7.1.css',g:'maplibregl'},uplot:{js:'lib/uPlot-1.6.32.iife.min.js',css:'lib/uPlot-1.6.32.min.css',g:'uPlot'}};const _lib={};
function loadLib(k){const L=LIBS[k];if(window[L.g])return Promise.resolve();if(_lib[k])return _lib[k];
  const c=document.createElement('link');c.rel='stylesheet';c.href=L.css;document.head.appendChild(c);
  return _lib[k]=new Promise((res,rej)=>{const s=document.createElement('script');s.src=L.js;s.async=true;s.onload=res;s.onerror=()=>{_lib[k]=null;rej(new Error(k+' did not load'))};document.head.appendChild(s)})}
if(/[?&]qa=1/.test(location.search))window.__qa={st,features,scope,byKey,leaseSF,population,exShort,getMap:()=>map,paintTab,render,exportImage,xlsTable,csvTable,hexBins,hexSelect,hexClear,hexsel:()=>HEXSEL,selectEnt,navBack,NAV,hex:()=>HEX,mktSet,gross,jurAt,oper,val,pc:{areas:pcAreas,row:pcRow,region:pcRegion,dom:pcDomain,ranks:pcRanks,data:()=>PC,select:pcSelect,filter:pcFilterStores},seq:seqC,colorOf,M,domainFor,setTab};
boot();
}
</script>
</body>
</html>
