/* ================= store detail ================= */
const byKey=k=>ENT().find(e=>e.key===k)||STO.find(e=>e.key===k)||LOC.find(e=>e.key===k);
function cagrN(e,y,n){const a=gross(e,y),b=gross(e,y-n);if(!(a>0&&b>0))return{v:null};let part=false;for(let t=y-n;t<=y;t++)if(NONFULL.test(flags(e,t)))part=true;return{v:Math.pow(a/b,1/n)-1,part}}
function nearby(e,y,k=8){const L=locAt(e,y);if(!L||L.lat==null)return[];return ENT().filter(x=>x!==e&&x.s!==e.s&&oper(x,y)&&inGeo(x,y)).map(x=>{const q=locAt(x,y);return q&&q.lat!=null?{e:x,d:hav(L.lat,L.lng,q.lat,q.lng)}:null}).filter(Boolean).sort((p,q)=>p.d-q.d).slice(0,k)}
const SERIES={g:{l:'Gross sales',f:money,y:v=>'$'+shortM(v),get:(e,t)=>gross(e,t)>0?gross(e,t):null},gal:{l:'Gallons',f:num,y:shortM,get:(e,t)=>oper(e,t)?val(e,t,'gal'):null},
  ppg:{l:'$ / gallon',f:x=>usd(x),y:v=>'$'+v.toFixed(0),get:(e,t)=>{const a=gross(e,t),b=val(e,t,'gal');return a>0&&b>0?a/b:null}},nsp:{l:'Net store profit',f:money,y:v=>'$'+shortM(v),get:(e,t)=>oper(e,t)?val(e,t,'nsp'):null},
  sf:{l:'Sales / SF',f:x=>usd(x,0),y:v=>'$'+v.toFixed(0),get:(e,t)=>{const l=leaseSF(e,t),a=gross(e,t);return l&&a>0?a/l.sf:null}}};
function benchSeries(e,k,kind){return Y.map(t=>{const j=jurAt(e,t);const pool=ENT().filter(x=>oper(x,t)&&inGeo(x,t)&&(kind==='r'||jurAt(x,t)===j)&&!/[ocrutzip]/.test(flags(x,t)));return median(pool.map(x=>SERIES[k].get(x,t)))})}
function paintStore(){
  const P=$('#p-store');const e=st.sel?byKey(st.sel):null;
  if(!e){P.innerHTML=`<button class="btn s" id="sback">← Back to ${esc(navLabel())}</button><h2>Store detail</h2><div class="note">Click a pin, a table row or search for a store. On a phone, swipe left or right on an open store to move through the ranking.</div>`;$('#sback').onclick=()=>navBack();return}
  const s=e.s,y=st.y,c=st.c,L=locAt(e,y),f=flags(e,y),g=gross(e,y),gb=gross(e,c),rk=rankOf(e,y);
  const leases=leaseOf(e),lsf=leaseSF(e,y),lrec=leaseRec(e);const pk=peakOf(e,y);
  const center=(leases.find(l=>l.center)||{}).center;
  const yrs=Object.keys(e.y).map(Number).sort((a,b)=>a-b);const fY=yrs[0],lY=yrs[yrs.length-1];
  const cg3=cagrN(e,y,3),cg5=cagrN(e,y,5),cg7=cagrN(e,y,7);
  const nsp=val(e,y,'nsp');
  const pctile=rk.r?Math.max(1,Math.round((1-(rk.r-1)/Math.max(1,rk.n-1))*100)):null;
  let h=`<button class="btn s" id="sback">← Back to ${esc(navLabel())}</button><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><h2 style="margin:4px 0 2px">${e.kind==='loc'?'Location · store':'ABC store'} ${s.id}${center?' · '+esc(center):''}</h2>
   <div style="font:600 15px/20px Inter">${esc(L.a)}</div><div class="note" style="margin-top:2px">${esc(SHORT[L.j]||L.j||'')} · address shown is the FY${y} location${tags(e)}</div></div><button class="btn s" id="sclose" aria-label="Close store">✕</button></div>
  ${pcStrip(e,y)}
  <div class="btns"><button class="btn s" id="sring">3-mi ring</button><button class="btn s" id="scmp">${st.cmp.includes(e.key)?'In compare':'Add to compare'}</button><button class="btn s" id="snear">Compare nearby</button><button class="btn s" id="spdf">PDF</button><button class="btn s" id="scsv">CSV</button></div>
  ${f?`<div class="note err">FY${y} is a partial or changed year: ${esc([...f].map(x=>FLAGTXT[x]).join(', '))}. Excluded from same-store growth.</div>`:''}
  <div class="kpis" style="margin-top:8px">
   ${kpi(`FY${y} gross sales`,oper(e,y)?money(g):'-',oper(e,y)?`${pct(g>0&&gb>0&&c<y?g/gb-1:null)} vs FY${c}${compOK(e,y,c)?' (same-store)':''}`:'not operating this FY')}
   ${kpi('Rank in region',rk.r?'#'+rk.r:'-',rk.r?`of ${rk.n} · ${ord(pctile)} percentile`:'')}
   ${kpi('Rank in jurisdiction',rk.jr?'#'+rk.jr:'-',rk.jr?`of ${rk.jn} in ${esc(SHORT[L.j]||'')}`:'')}
   ${kpi('Peak sales',money(pk.p),pk.py?`FY${pk.py} · now ${pct(g>0&&pk.p?g/pk.p-1:null)} vs peak`:'')}
   ${kpi('CAGR 3 / 5 / 7 yr',`<span style="font-size:13px">${[cg3,cg5,cg7].map(x=>`<span class="${cls(x.v)}">${pct(x.v)}${x.part?'*':''}</span>`).join(' / ')}</span>`,`to FY${y}${[cg3,cg5,cg7].some(x=>x.part)?' · * window has a partial year':''}`)}
   ${kpi('Gallons',num(val(e,y,'gal')),g>0&&val(e,y,'gal')?usd(g/val(e,y,'gal'))+' per gallon':'')}
   ${kpi('Net store profit',money(nsp),ok(nsp)&&g>0?`margin ${upct(nsp/g)} · RoR ${ok(val(e,y,'ror'))?val(e,y,'ror').toFixed(1)+'%':'-'}`:'not published before FY2009')}
   ${kpi('Sales per SF',lsf&&g>0?usd(g/lsf.sf,0):'N/A',lsf?`indicative: ${num(lsf.sf)} SF, FY${leaseFY(lsf)} record`:lrec?`no lease on record for FY${y} (record is FY${leaseFY(lrec)})`:'no lease record with SF')}
   ${kpi('Occupancy ratio',lsf&&lsf.baseRent&&g>0?upct(lsf.baseRent/g,2):'N/A',lsf&&lsf.baseRent?`year-1 base rent ${money(lsf.baseRent)} / FY${y} gross sales`:lrec?`no lease on record for FY${y} (record is FY${leaseFY(lrec)})`:'no lease record with rent')}
  </div>`;
  // lease
  if(leases.length)h+=`<h2>Lease records (ABC Board, dated reference)</h2><div class="note">These records are from FY${leaseFY(leases[0])}. They describe that lease action, not the rent in earlier years. Occupancy metrics are shown only for FY${leaseFY(leases[0])} and are indicative because lease start dates were not published.</div>`+leases.map(l=>leaseCard(l,e)).join('');
  // history chart
  const k=SERIES[st.ser]&&(st.ser!=='sf'||lrec)?st.ser:'g';
  h+=`<h2>History</h2><div class="seg" id="serseg">${Object.entries(SERIES).map(([kk,o])=>`<button data-v="${kk}" aria-pressed="${kk===k}" ${kk==='sf'&&!lrec?'disabled title="No lease SF on record"':''}>${o.l}</button>`).join('')}</div>
   <div class="mrow"><label><input type="checkbox" id="bR" ${st.bench.r?'checked':''}>Regional median store</label><label><input type="checkbox" id="bJ" ${st.bench.j?'checked':''}>${esc(SHORT[L.j]||'Jurisdiction')} median store</label></div>
   <div class="chart" id="c-store"></div><div class="note">Dashed blue lines mark relocations (gold = address change without an ABC record). Benchmarks are medians of full-year stores. Chart range starts at the store's first year.</div>`;
  // timeline
  const tl=[];if(s.opened)tl.push({d:s.opened.date,fy:s.opened.fy,t:s.opened.date?`Opened`:`First year in ABC data (opening date not published)`});
  for(const m of s.moves)tl.push({d:m.opened||m.closed,fy:m.fy,t:`${m.basis==='abc'?'Relocated':'Address changed (no ABC relocation record)'}: ${m.frm} → ${m.to}`,r:m.report});
  for(const ev of s.events.filter(x=>/temporarily|closed$/.test(x.kind)&&!/relocation/.test(x.kind)))tl.push({d:ev.date,fy:ev.fy,t:ev.kind[0].toUpperCase()+ev.kind.slice(1),r:ev.report});
  tl.sort((p,q)=>p.fy-q.fy);
  h+=`<h2>Opening and relocation timeline</h2><table>${tl.map(x=>`<tr><td class="n">FY${x.fy}</td><td class="n">${x.d?fmtDate(x.d):''}</td><td class="t">${esc(x.t)}${x.r?` <a href="${rptURL(x.r)}" target="_blank" rel="noopener">${esc(x.r.split(';')[0])}</a>`:''}</td></tr>`).join('')||'<tr><td class="note">In ABC data FY'+fY+' to FY'+lY+'; no openings, closures or relocations recorded.</td></tr>'}</table>`;
  // location history
  if(e.kind==='store'){const segs=[];for(const t of yrs){const Li=s.L[t];const key=Li>=0?Li:'s'+t;const last=segs[segs.length-1];if(last&&last.k===key&&Li>=0)last.to=t;else segs.push({k:key,fr:t,to:t,Li})}
    h+=`<h2>Physical locations</h2><table><tr><th>FY</th><th class="t">Address</th><th class="t">Pin</th></tr>${segs.map(sg=>sg.Li>=0?`<tr><td class="n">${sg.fr}${sg.to>sg.fr?'–'+sg.to:''}</td><td class="t">${esc(D.locs[sg.Li].a)}</td><td class="t note">${esc(GEO[D.locs[sg.Li].g]||D.locs[sg.Li].g)}</td></tr>`:`<tr><td class="n">${sg.fr}</td><td class="t" colspan="2"><span class="tag a">SPLIT YEAR</span> ${esc(D.locs[s.S[sg.fr][0]].a)} → ${esc(D.locs[s.S[sg.fr][1]].a)}</td></tr>`).join('')}</table>`}
  // nearby
  const nb=nearby(e,y);
  h+=`<h2>Nearby stores, FY${y}</h2><div class="scroll"><table><tr><th class="t">Store</th><th>mi</th><th>Sales</th><th>vs FY${c}</th></tr>${nb.map(o=>{const a=gross(o.e,y),b=gross(o.e,c);return`<tr class="clk" data-k="${o.e.key}"><td class="t">${sname(o.e)}</td><td class="n">${o.d.toFixed(1)}</td><td class="n">${money(a)}</td><td class="n ${cls(a>0&&b>0?a/b-1:null)}">${pct(a>0&&b>0&&c<y?a/b-1:null)}</td></tr>`}).join('')}</table></div><div class="note">Straight-line miles between pins.</div>`;
  // year table
  h+=`<h2>Every year, with source</h2><div class="scroll"><table><tr><th>FY</th><th>Gross</th><th>YoY</th><th>Gallons</th><th>Net profit</th><th class="t">Flags</th><th>Source</th></tr>`+[...yrs].reverse().map(t=>{const r=e.y[t];const p=gross(e,t-1);return`<tr class="${t===y?'on':''}"><td class="n">FY${t}</td><td class="n">${money(r[0])}</td><td class="n ${cls(r[0]>0&&p>0?r[0]/p-1:null)}">${pct(r[0]>0&&p>0?r[0]/p-1:null)}</td><td class="n">${num(r[1])}</td><td class="n">${money(r[4])}</td><td class="t note" style="margin:0">${esc([...flags(e,t)].map(x=>FLAGTXT[x]).join(', '))}</td><td><a href="${esc(D.meta.src[t])}#page=${r[8]}" target="_blank" rel="noopener" title="Open the FY${t} ABC annual report at the page">p.${r[8]}</a></td></tr>`}).join('')+`</table></div>`;
  P.innerHTML=h;
  // chart
  const X=Y.filter(t=>t>=fY&&t<=Math.max(lY,fY+1));const S=SERIES[k];
  const series=[{label:'Store',stroke:'#F7931A',short:'Store'}],data=[X,X.map(t=>S.get(e,t))];
  if(st.bench.r&&k!=='sf'){series.push({label:'Regional median',stroke:'#A7ACB4',dash:[4,3],short:'Region'});data.push(benchSeries(e,k,'r').slice(Y.indexOf(X[0]),Y.indexOf(X[0])+X.length))}
  if(st.bench.j&&k!=='sf'){series.push({label:'Jurisdiction median',stroke:'#8FC1FF',dash:[2,3],short:SHORT[L.j]||'Juris'});data.push(benchSeries(e,k,'j').slice(Y.indexOf(X[0]),Y.indexOf(X[0])+X.length))}
  const marks=s.moves.filter(m=>e.kind==='store').map((m,i)=>({x:m.fy,t:'→ '+m.to,col:m.basis==='abc'?'#8FC1FF':'#FFD199',row:i%3}));
  chart('c-store',{series,data,fmt:S.f,yfmt:S.y,hi:y,marks,height:180,xr:X.length===1?[X[0]-1,X[0]+1]:undefined});
  $('#serseg').onclick=ev=>{const b=ev.target.closest('button');if(b&&!b.disabled){st.ser=b.dataset.v;paintStore()}};
  $('#bR').onchange=ev=>{st.bench.r=ev.target.checked?1:0;paintStore()};$('#bJ').onchange=ev=>{st.bench.j=ev.target.checked?1:0;paintStore()};
  $('#sclose').onclick=()=>navBack();$('#sback').onclick=()=>navBack();
  $('#sring').onclick=()=>{if(L.lat==null)return;taSetCenter([L.lng,L.lat],`Store ${s.id}`,[3]);setTab('trade')};
  $('#scmp').onclick=()=>{toggleCmp(e.key)};
  $('#snear').onclick=()=>{st.cmp=[e.key,...nb.slice(0,4).map(o=>o.e.key)];setTab('compare');render();fitKeys(st.cmp)};
  $('#spdf').onclick=()=>exportPDF('store');$('#scsv').onclick=()=>csvStore(e)}
const rptURL=r=>{const m=String(r).match(/(\d{4})\/(RD\d+)/);return m?`https://rga.lis.virginia.gov/Published/${m[1]}/${m[2]}/PDF`:'#'};
function leaseCard(l,e){const y=st.y,g=e?gross(e,y):null;const retail=l.space==='retail';
  const rent=l.baseRent;const rows=[['Status',`<b>${esc(l.status)}</b>${l.conf?` <span class="tag g">confidence: ${esc(l.conf)}</span>`:''}`],['Transaction',esc(l.type||'')],['Center / address',esc([l.center,l.address].filter(Boolean).join(', ')||'not stated')],
   ['Space',l.sf?`${num(l.sf)} SF ${l.space==='warehouse'?'<span class="tag a">WAREHOUSE</span>':''}`:'-'],['Base rent',l.rate?`${usd(l.rate)}/SF · ${money(rent)}/yr (year 1)`:'-'],['Escalations',esc(l.esc||'not stated')],['Term',esc(l.term||'not stated')],['Options',esc(l.options||'not stated')],
   ['TI',esc(l.ti||'not stated')],['Commencement / expiration',`${esc(l.commence||'not published')} / ${esc(l.expire||'not published')}`],['REC vote',esc(l.recVote||'not stated')],['Board approval',esc(l.approval||'not stated')]];
  const lfy=leaseFY(l);rows.unshift(['Record fiscal year',lfy?`FY${lfy} (earliest REC or Board date)`:'not dated']);
  if(retail&&l.sf&&/Renewal|Option/.test(l.type)&&e&&e.s.status==='open'){
    if(leaseSF(e,y)===l&&g>0){const nsp=val(e,y,'nsp');const cg5=cagrN(e,y,5).v;
    rows.push(['Indicative, FY'+y,'<span class="tag a">INDICATIVE</span> FY'+y+' sales against this record\'s year-1 rent. Lease start date not published.'],['Sales / SF',`${usd(g/l.sf,0)} (FY${y})`],['Occupancy ratio (base rent / gross sales)',upct(rent/g,2)],['Net store profit / SF',ok(nsp)?usd(nsp/l.sf,0):'-'],['Sales growth vs escalation',`5-yr sales CAGR ${pct(cg5)} vs escalation ${esc(l.esc||'?')}`],['Remaining term','not computable: commencement date not published'])}
    else rows.push(['Occupancy metrics, FY'+y,`N/A. ${lfy&&y<lfy?`This record is from FY${lfy}; no lease rent or SF is on record for FY${y}.`:'Premises in FY'+y+' differ from the premises in this record.'} Select FY${lfy||2025} to see indicative figures.`])}
  if(l.prior)rows.push(['Prior',esc(l.prior)]);if(l.note)rows.push(['Note',esc(l.note)]);
  rows.push(['Source',`<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.doc)}</a>${l.page?`, ${l.pageLabel}`:''}${l.approvalSrc?`<br><a href="${esc(l.approvalUrl)}" target="_blank" rel="noopener">${esc(l.approvalSrc)}</a>`:''}`]);
  return`<div class="facts" style="border:1px solid var(--rule);padding:6px 8px;margin-top:6px;background:var(--s2)">${rows.map(([a,b])=>`<span>${a}</span><span>${b}</span>`).join('')}</div>`}
/* ================= compare ================= */
const CCOL=['#F7931A','#8FC1FF','#3DDC97','#C39BFF','#FF8FB1'];
function toggleCmp(k){const i=st.cmp.indexOf(k);if(i>=0)st.cmp.splice(i,1);else{if(st.cmp.length>=5){note('Compare holds up to five stores. Remove one first.');return}st.cmp.push(k)}render();if(st.tab==='compare')fitKeys(st.cmp)}
function fitKeys(keys,maxZoom=13){if(!mapOK||!keys.length)return;const pts=keys.map(byKey).filter(Boolean).map(e=>locAt(e,st.y)).filter(L=>L&&L.lat!=null);if(!pts.length)return;
  const xs=pts.map(p=>p.lng),ys=pts.map(p=>p.lat);const mob=innerWidth<=860;
  map.fitBounds([[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]],{padding:mob?{top:60,bottom:Math.round(innerHeight*0.5),left:30,right:30}:60,maxZoom,duration:600})}
function paintCompare(){const P=$('#p-compare');const es=st.cmp.map(byKey).filter(Boolean);const y=st.y,c=st.c;
  $('#cmpn').textContent=es.length;
  if(!es.length){P.innerHTML='<h2>Store comparison</h2><div class="note">Add up to five stores with "Add to compare" in a store panel, or use "Compare nearby".</div>';return}
  const rowsDef=[['Address (FY'+y+')',e=>esc(locAt(e,y).a),1],['Jurisdiction',e=>esc(SHORT[jurAt(e,y)]||''),1],['Status',e=>e.s.status+(e.s.moves.length?', relocated':''),1],[`FY${y} sales`,e=>money(gross(e,y))],[`vs FY${c}`,e=>{const a=gross(e,y),b=gross(e,c);return pct(a>0&&b>0&&c<y?a/b-1:null)}],
   ['Same-store',e=>compOK(e,y,c)?'yes':'no: '+esc(whyNot(e,y,c)),1],['5-yr CAGR',e=>pct(cagrN(e,y,5).v)],['7-yr CAGR',e=>pct(cagrN(e,y,7).v)],['Rank in region',e=>{const r=rankOf(e,y);return r.r?'#'+r.r+' of '+r.n:'-'}],['Gallons',e=>num(val(e,y,'gal'))],['Sales / gallon',e=>{const a=gross(e,y),b=val(e,y,'gal');return a>0&&b?usd(a/b):'-'}],
   ['Net store profit',e=>money(val(e,y,'nsp'))],['Margin',e=>{const a=gross(e,y),b=val(e,y,'nsp');return a>0&&ok(b)?upct(b/a):'-'}],['Peak',e=>{const p=peakOf(e,y);return p.py?money(p.p)+' FY'+p.py:'-'}],
   ['Lease record SF',e=>{const l=leaseRec(e);return l?num(l.sf)+' <span class="mut">FY'+leaseFY(l)+'</span>':'-'}],['Rent / SF (record)',e=>{const l=leaseRec(e);return l?usd(l.rate)+' <span class="mut">FY'+leaseFY(l)+'</span>':'-'}],['Escalation',e=>{const l=leaseRec(e);return l?esc(l.esc):'-'}],['Lease status',e=>{const l=leaseOf(e)[0];return l?esc(l.status):'no record'}],[`Sales / SF, FY${y}`,e=>{const l=leaseSF(e,y),a=gross(e,y);return l&&a>0?usd(a/l.sf,0)+' <span class="mut">indicative</span>':leaseRec(e)?'N/A':'-'}]];
  let h=`<h2>Comparing ${es.length} store${es.length>1?'s':''}</h2><div class="cmpbar">${es.map((e,i)=>`<span class="chip"><i class="sw" style="background:${CCOL[i]}"></i>#${e.s.id}<button data-rm="${e.key}" aria-label="Remove">✕</button></span>`).join('')}<button class="btn s" id="cclear">Clear</button><button class="btn s" id="cpdf">PDF</button></div>
  <div class="scroll stk cmpw"><table class="stk"><thead><tr><th>Metric</th>${es.map((e,i)=>`<th class="t"><span style="color:${CCOL[i]}">● #${e.s.id}</span></th>`).join('')}</tr></thead>${rowsDef.map(([l,fn,t])=>`<tr><td class="mut">${l}</td>${es.map(e=>`<td class="${t?'t':'n'}">${fn(e)}</td>`).join('')}</tr>`).join('')}</table></div>
  <div class="cmpc">${es.map((e,i)=>`<div class="card" style="border-left-color:${CCOL[i]}"><div class="ch" data-k="${e.key}"><b style="color:${CCOL[i]}">● #${e.s.id}</b></div><div class="facts">${rowsDef.map(([l,fn])=>`<span>${l}</span><span>${fn(e)}</span>`).join('')}</div></div>`).join('')}</div>
  <div class="mrow"><span class="seg" id="cidx"><button data-v="0" aria-pressed="${!st.cmpIdx}">Dollars</button><button data-v="1" aria-pressed="${st.cmpIdx}">Indexed (FY${st.base}=100)</button></span></div>
  <h2>Gross sales</h2><div class="chart" id="c-cmp1"></div><h2>Sales per gallon</h2><div class="chart" id="c-cmp2"></div><div class="note">Charts share a cursor. Indexed view uses FY${st.base} (set under Market) and leaves stores without FY${st.base} sales blank.</div>`;
  P.innerHTML=h;
  const series=es.map((e,i)=>({label:'#'+e.s.id,short:'#'+e.s.id,stroke:CCOL[i]}));
  const d1=[Y,...es.map(e=>Y.map(t=>{const g=gross(e,t);if(!(g>0))return null;if(!st.cmpIdx)return g;const b=gross(e,st.base);return b>0?g/b*100:null}))];
  chart('c-cmp1',{series,data:d1,fmt:st.cmpIdx?v=>v.toFixed(1):money,yfmt:st.cmpIdx?v=>v.toFixed(0):v=>'$'+shortM(v),hi:y,sync:'cmp'});
  chart('c-cmp2',{series,data:[Y,...es.map(e=>Y.map(t=>SERIES.ppg.get(e,t)))],fmt:v=>usd(v),yfmt:v=>'$'+v.toFixed(0),hi:y,sync:'cmp'});
  P.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>toggleCmp(b.dataset.rm));
  $('#cclear').onclick=()=>{st.cmp=[];render()};$('#cpdf').onclick=()=>exportPDF('compare');
  $('#cidx').onclick=ev=>{const b=ev.target.closest('button');if(b){st.cmpIdx=b.dataset.v==='1';paintCompare()}}}
