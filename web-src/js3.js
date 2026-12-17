/* ================= charts ================= */
const RO=new ResizeObserver(es=>{for(const e of es){const u=charts[e.target.id];const w=Math.floor(e.target.clientWidth-4);if(u&&w>0&&Math.abs(u.width-w)>1)u.setSize({width:w,height:u.height})}});
function chart(id,{series,data,fmt,height=160,marks=[],hi=null,yfmt,sync,xr}){
  const box=document.getElementById(id);if(!box)return;
  if(charts[id]){charts[id].destroy();delete charts[id]}
  if(!window.uPlot){box.innerHTML='<div class="note" style="padding:6px">Loading chart…</div>';(chart._q=chart._q||{})[id]=arguments[1];
    if(!chart._wait){chart._wait=1;loadLib('uplot').then(()=>{chart._wait=0;const q=chart._q;chart._q={};for(const k in q)if(document.getElementById(k))chart(k,q[k])}).catch(()=>{chart._wait=0;$$('.chart').forEach(b=>{if(!charts[b.id])b.innerHTML='<div class="note" style="padding:6px">Chart library did not load. Figures are in the tables.</div>'})})}return}
  box.innerHTML='<div class="ro"></div>';const ro=box.firstChild;const w=Math.max(220,box.clientWidth-4);
  const fmts=series.map(s=>s.fmt||fmt||(v=>v));
  const def=()=>{const xs=data[0];let i=hi!=null?xs.indexOf(hi):-1;if(i<0){for(let k=xs.length-1;k>=0;k--){if(data.slice(1).some(d=>ok(d[k]))){i=k;break}}}return i};
  const show=i=>{if(i==null||i<0){ro.textContent='';return}const parts=series.map((s,k)=>{const v=data[k+1][i];return ok(v)?(series.length>1?`<span style="color:${s.stroke}">${esc(s.short||s.label)}</span> ${esc(fmts[k](v))}`:esc(fmts[k](v))):null}).filter(Boolean);ro.innerHTML=`FY${data[0][i]}: `+(parts.join(' · ')||'not published')};
  const plugins=[{hooks:{
    setCursor:u=>{const i=u.cursor.idx;show(i==null?def():i)},
    draw:u=>{const c=u.ctx;c.save();
      if(hi!=null&&data[0].includes(hi)){const x=u.valToPos(hi,'x',true);c.fillStyle='rgba(247,147,26,.12)';const wd=Math.max(6,(u.bbox.width/(data[0].length||1))*0.8);c.fillRect(x-wd/2,u.bbox.top,wd,u.bbox.height)}
      for(const mk of marks){if(!data[0].includes(mk.x)&&!(mk.x>=data[0][0]&&mk.x<=data[0][data[0].length-1]))continue;const x=u.valToPos(mk.x,'x',true);c.strokeStyle=mk.col||'#8FC1FF';c.setLineDash([4,4]);c.lineWidth=1*devicePixelRatio;c.beginPath();c.moveTo(x,u.bbox.top);c.lineTo(x,u.bbox.top+u.bbox.height);c.stroke();c.setLineDash([]);
        if(mk.t){c.fillStyle=mk.col||'#8FC1FF';c.font=`${10*devicePixelRatio}px Inter`;c.textAlign=x>u.bbox.left+u.bbox.width*0.6?'right':'left';c.fillText(mk.t,x+(c.textAlign==='left'?4:-4)*devicePixelRatio,u.bbox.top+(12+(mk.row||0)*12)*devicePixelRatio)}}
      c.restore()}}}];
  const opts={width:w,height,legend:{show:false},plugins,cursor:{points:{size:6},sync:sync?{key:sync}:undefined},scales:{x:{time:false,range:xr?()=>xr:undefined}},
    series:[{},...series.map(s=>({spanGaps:false,width:1.8,points:{show:true,size:4},...s}))],
    axes:[{values:(u,vv)=>vv.map(z=>Number.isInteger(z)?"'"+String(z).slice(2):''),stroke:'#A7ACB4',grid:{stroke:'#2C3036',width:1},ticks:{stroke:'#2C3036'},font:'11px Inter',space:34},
          {size:52,values:(u,vv)=>vv.map(z=>(yfmt||fmts[0])(z)),stroke:'#A7ACB4',grid:{stroke:'#2C3036',width:1},ticks:{stroke:'#2C3036'},font:'11px Inter',space:28}]};
  const u=new uPlot(opts,data,box);charts[id]=u;RO.observe(box);
  box.onmouseleave=()=>show(def());show(def());return u}
const shortM=v=>{if(!ok(v))return'';const a=Math.abs(v);return a>=1e9?(v/1e9).toFixed(1)+'B':a>=1e6?(v/1e6).toFixed(a>=1e7?0:1)+'M':a>=1e3?Math.round(v/1e3)+'K':String(Math.round(v))};
function spark(vals,w=120,h=22,col='#F7931A',hiIdx=null){const v=vals.map(x=>ok(x)?x:null),f=v.filter(x=>x!=null);if(f.length<2)return'';const lo=Math.min(...f),hi=Math.max(...f),n=v.length;
  let p='',pen=false;v.forEach((x,i)=>{if(x==null){pen=false;return}const X=(i/(n-1))*(w-2)+1,Yy=h-2-((x-lo)/((hi-lo)||1))*(h-4);p+=(pen?'L':'M')+X.toFixed(1)+','+Yy.toFixed(1);pen=true});
  const hx=hiIdx!=null&&v[hiIdx]!=null?`<circle cx="${((hiIdx/(n-1))*(w-2)+1).toFixed(1)}" cy="${(h-2-((v[hiIdx]-lo)/((hi-lo)||1))*(h-4)).toFixed(1)}" r="2.2" fill="#fff"/>`:'';
  return`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${p}" fill="none" stroke="${col}" stroke-width="1.4"/>${hx}</svg>`}
const kpi=(l,v,s,c='',sp='')=>`<div class="kpi"><div class="l"><span>${l}</span></div><div class="v ${c}">${v}</div><div class="s">${s}</div>${sp}</div>`;
const tagsTxt=e=>{const s=e.s;const t=[];if(s.status==='closed')t.push(' · closed'+(s.closed?.date?' '+fmtDate(s.closed.date):''));if(s.status==='popup')t.push(' · pop-up');if(s.moves.length)t.push(' · relocated '+s.moves.map(m=>'FY'+m.fy).join(', '));return t.join('')};
function tags(e){const s=e.s;let h='';if(s.status==='closed')h+=`<span class="tag c">CLOSED${s.closed?.date?' '+fmtDate(s.closed.date):''}</span>`;if(s.status==='popup')h+='<span class="tag g">POP-UP</span>';
  if(s.moves.some(m=>m.basis==='abc'))h+='<span class="tag r">RELO</span>';if(s.moves.some(m=>m.basis!=='abc'))h+='<span class="tag a">ADDR CHG</span>';if(s.opened&&s.opened.fy>=st.c&&s.opened.fy<=st.y)h+='<span class="tag n">NEW</span>';return h}
const sname=(e,y=st.y)=>`${e.s.id} · ${esc((locAt(e,y)||{}).a||e.s.addr)}`;
/* ================= market tab ================= */
function mktSeries(fn){return Y.map(y=>fn(y))}
function compChain(){ // chain-linked same-store index, base = st.base
  const g={};for(const y of Y){if(y===Y[0]){g[y]=null;continue}const es=mktSet(y).filter(e=>compOK(e,y,y-1));const a=sum(es.map(e=>gross(e,y))),b=sum(es.map(e=>gross(e,y-1)));g[y]=b?a/b-1:null}
  const idx={};idx[st.base]=100;for(let y=st.base+1;y<=Y[Y.length-1];y++)idx[y]=idx[y-1]!=null&&g[y]!=null?idx[y-1]*(1+g[y]):null;for(let y=st.base-1;y>=Y[0];y--)idx[y]=idx[y+1]!=null&&g[y+1]!=null?idx[y+1]/(1+g[y+1]):null;return{g,idx}}
function mktHead(){const y=st.y,c=st.c;const es=mktSet(y),ec=mktSet(c);const T=sum(es.map(e=>gross(e,y))),Tc=sum(ec.map(e=>gross(e,c)));
  const comp=ENT().filter(e=>inScope(e,y,{stat:1})&&(st.stat!=='latest'||e.s.status==='open')&&compOK(e,y,c));const ca=sum(comp.map(e=>gross(e,y))),cb=sum(comp.map(e=>gross(e,c)));
  return{T,Tc,tg:c<y&&Tc?T/Tc-1:null,cg:c<y&&cb?ca/cb-1:null,N:es.length,nComp:comp.length}}
let _mtok=0;
function paintMarket(){
  const y=st.y,c=st.c,P=$('#p-market');const es=mktSet(y),ec=mktSet(c);
  const T=sum(es.map(e=>gross(e,y))),Tc=sum(ec.map(e=>gross(e,c)));
  const G=sum(es.map(e=>val(e,y,'gal'))),Gc=sum(ec.map(e=>val(e,c,'gal')));
  const N=es.length,Nc=ec.length;
  const comp=ENT().filter(e=>inScope(e,y,{stat:1})&&(st.stat!=='latest'||e.s.status==='open')&&compOK(e,y,c));
  const ca=sum(comp.map(e=>gross(e,y))),cb=sum(comp.map(e=>gross(e,c))),cg=c<y&&cb?ca/cb-1:null;
  const cgal=sum(comp.map(e=>val(e,y,'gal'))),cgalb=sum(comp.map(e=>val(e,c,'gal')));
  const med=median(es.map(e=>gross(e,y))),avg=N?T/N:null;
  const sfE=es.filter(e=>leaseSF(e,y)),sfv=sfE.length?sum(sfE.map(e=>gross(e,y)))/sum(sfE.map(e=>leaseSF(e,y).sf)):null;
  const dec=c<y?decompose(c,y):null;
  const scopeName=(st.geo==='n'?'ABC NoVA district':'NoVA + Stafford')+(st.j.size?': '+[...st.j].map(j=>SHORT[j]).join(', '):'');
  const ser=k=>mktSeries(t=>{const s=mktSet(t);return k==='g'?sum(s.map(e=>gross(e,t))):k==='gal'?sum(s.map(e=>val(e,t,'gal'))):k==='n'?s.length:k==='med'?median(s.map(e=>gross(e,t))):k==='avg'?(s.length?sum(s.map(e=>gross(e,t)))/s.length:null):k==='ppg'?sum(s.map(e=>gross(e,t)))/(sum(s.map(e=>val(e,t,'gal')))||NaN):null});
  const yi=Y.indexOf(y);const tg=c<y&&Tc?T/Tc-1:null;
  const galg=c<y&&Gc?G/Gc-1:null,ppg=G?T/G:null,ppgc=Gc?Tc/Gc:null,ppgg=c<y&&ppgc?ppg/ppgc-1:null;
  const chain=compChain();
  // narrative
  const jr=JUR.map(j=>{const a=sum(mktSet(y,false).filter(e=>jurAt(e,y)===j).map(e=>gross(e,y)));const cs=ENT().filter(e=>inGeo(e,y)&&jurAt(e,y)===j&&compOK(e,y,c)&&(st.stat!=='latest'||e.s.status==='open'));const x=sum(cs.map(e=>gross(e,y))),z=sum(cs.map(e=>gross(e,c)));return{j,a,cg:z?x/z-1:null,n:cs.length}}).filter(r=>r.a>0);
  const jrc=jr.filter(r=>r.n>=3&&ok(r.cg)).sort((p,q)=>q.cg-p.cg);
  const top=[...es].sort((p,q)=>gross(q,y)-gross(p,y))[0];
  const contrib=comp.map(e=>({e,d:gross(e,y)-gross(e,c)})).sort((p,q)=>q.d-p.d);
  let narr='';
  if(c<y){narr=`FY${y} gross sales for ${esc(scopeName)} were <b>${money(T)}</b> across ${N} stores, ${tg>=0?'up':'down'} <b>${pct(Math.abs(tg)).replace('+','')}</b> from FY${c}. `+
    (ok(cg)?`On a strict same-store basis (${comp.length} stores at the same location with full years throughout), sales ${cg>=0?'rose':'fell'} <b>${pct(Math.abs(cg)).replace('+','')}</b>. `:'')+
    (dec?`New stores added ${smoney(dec.newS)}, closed stores took out ${smoney(dec.closed)}, relocations ${smoney(dec.relo)}. `:'')+
    (ok(galg)&&ok(ppgg)?`Gallons ${galg>=0?'grew':'fell'} ${pct(Math.abs(galg)).replace('+','')} while sales per gallon moved ${pct(ppgg)}, so ${Math.abs(ppgg)>Math.abs(galg)?'price and mix':'volume'} drove more of the change. `:'')+
    (jrc.length>1?`Strongest same-store jurisdiction: <b>${esc(SHORT[jrc[0].j])}</b> (${pct(jrc[0].cg)}); weakest: <b>${esc(SHORT[jrc[jrc.length-1].j])}</b> (${pct(jrc[jrc.length-1].cg)}). `:'')+
    (top?`Top store: <b>#${top.s.id}</b> ${esc(locAt(top,y).a)} at ${money(gross(top,y))}. `:'')+
    (contrib.length?`Largest same-store dollar gain: #${contrib[0].e.s.id} (${smoney(contrib[0].d)}); largest decline: #${contrib[contrib.length-1].e.s.id} (${smoney(contrib[contrib.length-1].d)}).`:'')}
  else narr='Pick a compare year earlier than the selected year to see growth.';
  const sp=(k,col)=>`<div>${spark(ser(k),150,22,col||'#F7931A',yi)}</div>`;
  const ab=v=>pct(Math.abs(v)).replace('+','');const vb=v=>v>=0?'rose':'declined';
  const head=c<y?`FY${y} sales ${vb(tg)} <b>${ab(tg)}</b>${c!==y-1?` vs FY${c}`:''} across <b>${N}</b> stores.${ok(cg)?` Same-store sales ${vb(cg)} <b>${ab(cg)}</b> (${comp.length} stores).`:''}`:`FY${y} gross sales: <b>${money(T)}</b> across ${N} stores.`;
  // featured insights, calculated from the data for the selected years and geography
  const feat=[];
  if(c<y){const ng=nearbyGap(es,y,c);
    if(ng.length){const hi=ng[ng.length-1],lo=ng[0];
      if(hi.gap>0)feat.push({k:hi.e.key,t:'Outperforming nearby stores',h:`#${hi.e.s.id} ${esc(locAt(hi.e,y).a)}`,b:`Same-store ${pct(hi.g)} vs ${pct(hi.ng)} for ${hi.n} stores within 3 mi`,v:`+${(hi.gap*100).toFixed(1)} pts`,c:'up'});
      if(lo.gap<0)feat.push({k:lo.e.key,t:'Underperforming nearby stores',h:`#${lo.e.s.id} ${esc(locAt(lo.e,y).a)}`,b:`Same-store ${pct(lo.g)} vs ${pct(lo.ng)} for ${lo.n} stores within 3 mi`,v:`${(lo.gap*100).toFixed(1)} pts`,c:'down'})}
    let lo2=Math.max(Y[0],c),ev=null;const findEv=from=>{let best=null;for(const e of es){if(e.kind!=='store')continue;const s=e.s;const g=gross(e,y);if(!(g>0))continue;
        if(s.opened&&s.opened.fy>from&&s.opened.fy<=y&&(!best||g>best.g))best={e,g,kind:'open',fy:s.opened.fy,d:s.opened.date};
        for(const m of s.moves)if(m.basis==='abc'&&m.fy>from&&m.fy<=y&&(!best||g>best.g))best={e,g,kind:'relo',fy:m.fy,m}}return best};
    ev=findEv(c);if(!ev){lo2=Math.max(Y[0],y-5);ev=findEv(lo2)}else lo2=c;
    if(ev){const pre=ev.kind==='relo'?gross(ev.e,ev.fy-1):null;
      const per=lo2+1===y?`in FY${y}`:`FY${lo2+1} to FY${y}`;feat.push({k:ev.e.key,t:ev.kind==='open'?`Largest opening ${per}`:`Largest relocation ${per}`,h:`#${ev.e.s.id} ${esc(locAt(ev.e,y).a)}`,
        b:ev.kind==='open'?`Opened ${ev.d?fmtDate(ev.d):'FY'+ev.fy}${ev.fy===y?' (partial year)':''}; ranked by FY${y} sales`:`Moved FY${ev.fy} from ${esc(ev.m.frm)}${pre>0?`; FY${ev.fy-1} sales ${money(pre)}`:''}`,v:money(ev.g),c:''})}}
  const shown=scope(y).length,filt=st.gl!=='all'||st.stat!=='op';
  let h=`<div class="mhead"><div class="sc">${esc(scopeName)} · FY${y}${c<y?' vs FY'+c:''}</div><div class="hl">${head}</div></div>
  ${st.stat==='latest'?'<div class="note err">Survivor view: only stores open in FY2025 are counted. Switch "Stores shown" to "Operating in FY" for the full market.</div>':''}
  <div class="kpis hero">
   ${kpi('Total gross sales',money(T),`FY${c}: ${money(Tc)}`,'',sp('g'))}
   ${kpi(c===y-1?'Year-over-year change':`Change vs FY${c}`,pct(tg),c<y?smoney(T-Tc):'pick an earlier compare year',cls(tg))}
   ${kpi('Same-store growth (strict)',pct(cg),`${comp.length} qualifying stores`,cls(cg),`<div>${spark(Y.map(t=>chain.g[t]),120,20,'#3DDC97',yi)}</div>`)}
   ${kpi('Operating stores',N,`${Nc} in FY${c}`,'')}
   ${kpi('Median store sales',money(med),`average ${money(avg)}`,'')}
  </div>
  ${filt||st.j.size?`<div class="note">Figures above are the market benchmark for ${esc(scopeName)}: every store operating in FY${y}. ${filt?`The map, table and exports are filtered to <b>${shown} of ${N}</b> stores (${[st.stat!=='op'?$('#statseg [data-v="'+st.stat+'"]').textContent:'',st.gl!=='all'?(st.gl==='gain'?'gaining':'losing')+' by '+growthName():''].filter(Boolean).join(', ')}).`:''}</div>`:''}
  ${feat.length?`<h2>Featured insights</h2><div class="feat">${feat.map(f=>`<button class="fc" data-fk="${f.k}"><span class="ft2">${f.t}</span><span class="fh">${f.h}</span><span class="fb">${f.b}</span><span class="fv mono ${f.c}">${f.v}</span></button>`).join('')}</div>`:''}
  <details class="dd"><summary>About the data</summary><div class="narr">${narr}</div><div class="note">Source: the "Analysis of Store Performance" table in Virginia ABC's annual reports, FY2018 to FY2025, with every store-year linked to its report page. Gross sales include state spirits and wine taxes, not the 5% sales tax, and include licensee (restaurant and bar) purchases. Closed stores are counted in every year they operated. Same-store growth uses only full years at one location. <a href="#" class="methl2">Full data and methodology</a></div></details>
  <details class="dd"><summary>Who is excluded from same-store growth, and why (${dec?dec.ex.length:0})</summary><div class="note">Strict rule: a store counts only if it operated a full year at the same location in every FY from FY${c} through FY${y}. Opening, closing, relocation and temporary-closure years are partial and excluded. Growth is total sales of qualifying stores over their total, not an average of percentages.</div><div class="scroll" style="max-height:260px"><table>${dec?`<tr><th class="t">Store</th><th class="t">Reason</th><th>$ in change</th></tr>`+dec.ex.sort((p,q)=>Math.abs(q.d)-Math.abs(p.d)).map(o=>`<tr class="clk" data-k="${o.e.key}"><td class="t">${sname(o.e)} <span class="tag g">${exShort(o.e,y,c)}</span></td><td class="t">${esc(o.why)}</td><td class="n ${cls(o.d)}">${smoney(o.d)}</td></tr>`).join(''):''}</table></div></details>`;
  if(c<y){const ng=nearbyGap(es,y,c);const row=o=>`<tr class="clk" data-k="${o.e.key}"><td class="t">${sname(o.e)}</td><td class="n ${cls(o.g)}">${pct(o.g)}</td><td class="n">${pct(o.ng)} <span class="mut">(${o.n})</span></td><td class="n ${cls(o.gap)}">${o.gap>0?'+':''}${(o.gap*100).toFixed(1)}</td></tr>`;
    h+=`<h2>Stores vs their nearby competition</h2><div class="note">Same-store growth FY${c} to FY${y} against the combined same-store growth of other same-store stores within 3 miles. Gap in percentage points. ${ng.length} stores have at least two such neighbors.</div>
    ${ng.length?`<div class="scroll"><table><tr><th class="t">Underperformers</th><th>Store</th><th>Nearby</th><th>Gap</th></tr>${ng.slice(0,5).map(row).join('')}<tr><th class="t">Outperformers</th><th>Store</th><th>Nearby</th><th>Gap</th></tr>${ng.slice(-5).reverse().map(row).join('')}</table></div><div class="btns"><button class="btn s" id="ngall">Full list in Insights</button></div>`:'<div class="note">No stores qualify with the current filters.</div>'}`}
  h+=`<h2>More market measures</h2><div class="kpis">
   ${kpi('Gallons',num(G),`${pct(galg)} vs FY${c}`,'',sp('gal','#5ED3E8'))}
   ${kpi('Sales per gallon',usd(ppg),`${pct(ppgg)} vs FY${c}`,'',sp('ppg','#FFD166'))}
   ${kpi('Sales per SF (indicative)',sfv?usd(sfv,0):'N/A',sfE.length?`${sfE.length} stores with an FY${y} lease record`:`no lease records for FY${y}`)}
   ${kpi('Same-store $ change',smoney(ca-cb),`${money(cb)} to ${money(ca)}`)}
   ${PC?(()=>{const a=pcScopeRow(y,'g'),b=c<y?pcScopeRow(c,'g'):null,r=pcScopeRow(y,'rps'),rb=c<y?pcScopeRow(c,'rps'):null;return kpi('Sales per capita',ok(a.v)?usd(a.v,2):'-',`${b&&ok(b.v)?pct(a.v/b.v-1)+' vs FY'+c+' · ':''}${esc(a.lbl)}, nominal $`)+kpi('Residents per store',ok(r.v)?num(r.v):'-',`${rb&&ok(rb.v)?pct(r.v/rb.v-1)+' vs FY'+c+' · ':''}${num(r.pop)} residents, ${r.n} stores`)})():''}
  </div>${PC?'<div class="note">Per capita figures cover every store in the selected jurisdictions with Census population; they ignore the store filters. <a href="#" class="pcgo">Per capita view</a></div>':''}`;
  P.innerHTML=h+'<div id="mrest"><div class="note">Loading the rest of the market view…</div></div>';const tok=++_mtok;
  const fk=()=>{P.querySelectorAll('[data-fk]').forEach(b=>b.onclick=()=>{selectEnt(b.dataset.fk,true)});const na=$('#ngall');if(na)na.onclick=()=>{st.ins='under';setTab('insights')};P.querySelectorAll('.methl2').forEach(a=>a.onclick=ev=>{ev.preventDefault();openMeth(a)})};fk();
  setTimeout(()=>{if(tok!==_mtok||!document.getElementById('mrest'))return;h='';
  if(dec){const items=[['Same-store',dec.comp,dec.nComp],['New stores',dec.newS,dec.nNew],['Closed stores',dec.closed,dec.nClosed],['Relocated',dec.relo,dec.nRelo],['Other partial years',dec.other,dec.nOther]];const mx=Math.max(...items.map(i=>Math.abs(i[1])),1);
    h+=`<h2>What changed sales, FY${c} to FY${y}</h2>`+items.map(([l,v,n])=>`<div class="bar2"><span>${l} <span class="mut mono">${n}</span></span><div class="tr"><div class="z"></div><i style="${v>=0?`left:50%;width:${50*v/mx}%`:`right:50%;width:${50*-v/mx}%`};background:${v>=0?'var(--up)':'var(--down)'}"></i></div><span class="mono ${cls(v)}" style="text-align:right">${smoney(v)}</span></div>`).join('')+
    `<div class="bar2"><b>Total change</b><span></span><b class="mono ${cls(T-Tc)}" style="text-align:right">${smoney(T-Tc)}</b></div>
    <div class="note">Dollars vs gallons vs price/mix: total sales ${pct(tg)} = gallons ${pct(galg)} × sales per gallon ${pct(ppgg)}. Same-store only: gallons ${pct(cgalb?cgal/cgalb-1:null)}, sales per gallon ${pct(cgalb&&cgal&&cb?(ca/cgal)/(cb/cgalb)-1:null)}.</div>`}
  const m=M();const agg=m.agg||'sum';const mk=['g','gal','nsp','ppg','mgn'].includes(m.k)?m.k:'g';
  h+=`<h2>${mk==='g'?'Gross sales':esc(METRICS.find(x=>x.k===mk).l)} by fiscal year</h2><div class="chart" id="c-trend"></div><div class="note">${mk!==m.k?`"${esc(m.l)}" is a per-store measure, so the market chart shows gross sales. `:''}<span style="color:#F7931A">━</span> stores operating each year in scope, closed stores included while they operated.${st.stat==='latest'?' Survivor view.':''}</div>
  <h2>Indexed growth (FY<select id="basesel" aria-label="Index base year" style="width:auto;padding:1px 4px">${Y.map(t=>`<option ${t===st.base?'selected':''}>${t}</option>`).join('')}</select> = 100)</h2><div class="chart" id="c-idx"></div><div class="note"><span style="color:#F7931A">━</span> total market <span style="color:#3DDC97">━</span> same-store, chain-linked year by year (each year's comp set)${st.j.size?'':' <span style="color:#8FC1FF">┅</span> gallons'}</div>`;
  // jurisdictions
  {const groups=st.mj?PCG.map(g=>({k:g.members.join('|'),name:g.short,members:g.members})):JUR.map(j=>({k:j,name:SHORT[j],members:[j]}));
   const s1All=mktSet(y,false),s0All=mktSet(c,false);
   const rows=groups.map(gq=>{const s1=s1All.filter(e=>gq.members.includes(jurAt(e,y))),s0=s0All.filter(e=>gq.members.includes(jurAt(e,c)));const a=sum(s1.map(e=>gross(e,y))),b=sum(s0.map(e=>gross(e,c)));
     const cs=ENT().filter(e=>inGeo(e,y)&&gq.members.includes(jurAt(e,y))&&compOK(e,y,c)&&(st.stat!=='latest'||e.s.status==='open'));const x=sum(cs.map(e=>gross(e,y))),z=sum(cs.map(e=>gross(e,c)));
     const pr=PC&&gq.members.every(m=>PC.jur[m])?pcRow({members:gq.members},y,'g'):null,pp=pr?pcRow({members:gq.members},y,'rps'):null;
     return{...gq,a,b,n:s1.length,md:median(s1.map(e=>gross(e,y))),cg:z?x/z-1:null,cn:cs.length,pc:pr&&ok(pr.v)?pr.v:null,rps:pp&&ok(pp.v)?pp.v:null}}).filter(r=>r.n).sort((p,q)=>q.a-p.a);
   const un=s1All.filter(e=>!JUR.includes(jurAt(e,y))),ua=sum(un.map(e=>gross(e,y)));
   const isOn=r=>{const ms=r.members.filter(m=>D.locs.some(l=>l.j===m));return ms.length&&ms.every(m=>st.j.has(m))&&st.j.size===ms.length};
   h+=`<h2>By jurisdiction, FY${y}</h2>${PC?`<label class="note" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="mjc" ${st.mj?'checked':''}> Merge cities into their counties</label>`:''}<div class="scroll"><table><tr><th>${st.mj?'Area':'Jurisdiction'}</th><th>Sales</th><th>Stores</th><th>Median</th><th>Total vs FY${c}</th><th>Same-store</th>${PC?'<th title="Sales per resident, all stores in the area">$/cap</th><th title="Residents per operating store">Res/store</th>':''}</tr>`+
    rows.map(r=>`<tr class="clk ${isOn(r)?'on':''}" data-j="${esc(r.k)}"><td>${esc(r.name)}</td><td class="n">${money(r.a)}</td><td class="n">${r.n}</td><td class="n">${money(r.md)}</td><td class="n ${cls(c<y&&r.b?r.a/r.b-1:null)}">${pct(c<y&&r.b?r.a/r.b-1:null)}</td><td class="n ${cls(r.cg)}" title="${r.cn} same-store stores">${pct(r.cg)}</td>${PC?`<td class="n">${ok(r.pc)?usd(r.pc,0):'-'}</td><td class="n">${ok(r.rps)?num(r.rps):'-'}</td>`:''}</tr>`).join('')+
    (ua>0?`<tr><td class="mut">Unallocated</td><td class="n mut">${money(ua)}</td><td class="n mut">${un.length}</td><td class="mut" colspan="${PC?5:3}">pop-up store years with no jurisdiction</td></tr>`:'')+`</table></div>`;
   if(st.view==='loc'){const tS=sum(STO.filter(e=>oper(e,y)&&inGeo(e,y)).map(e=>gross(e,y))),tL=sum(LOC.filter(e=>oper(e,y)&&inGeo(e,y)).map(e=>gross(e,y)));if(tS-tL>1)h+=`<div class="note">Physical location view: ${money(tS-tL)} of FY${y} sales from relocation split years is not attributed to either site, so totals here are below the store-number view (${money(tS)}).</div>`}}
  // rankings
  const rk=scope(y).map(e=>({e,v:m.get(e,y)})).filter(o=>ok(o.v)).sort((p,q)=>m.rev?p.v-q.v:q.v-p.v);
  h+=`<h2>Top 10 by ${esc(m.l.toLowerCase())}</h2>${m.cat?'<div class="note">Pick a numeric metric to rank stores.</div>':`<div class="scroll"><table><tr><th>#</th><th class="t">Store</th><th>${esc(m.l)}</th>${m.k!=='g'?'<th>Sales</th>':''}</tr>`+rk.slice(0,10).map((o,i)=>`<tr class="clk ${o.e.key===st.sel?'on':''}" data-k="${o.e.key}"><td class="n mut">${i+1}</td><td class="t">${sname(o.e)}${tags(o.e)}</td><td class="n ${m.div?cls(o.v):''}">${esc(m.f(o.v))}</td>${m.k!=='g'?`<td class="n">${money(gross(o.e,y))}</td>`:''}</tr>`).join('')+'</table></div>'}`;
  // gainers/losers
  const mv=scope(y).filter(e=>st.incPartial?gross(e,y)>0&&gross(e,c)>0:compOK(e,y,c)).map(e=>({e,d:gross(e,y)-gross(e,c),p:gross(e,y)/gross(e,c)-1})).sort((p,q)=>q.p-p.p);
  h+=`<h2>Gainers and losers, FY${y} vs FY${c}</h2><label class="note" style="display:flex;gap:6px;align-items:center"><input type="checkbox" id="incp" ${st.incPartial?'checked':''}> Include partial years (openings, relocations)</label>`+(c<y?`<div class="scroll"><table><tr><th class="t">Store</th><th>%</th><th>$ change</th></tr>`+[...mv.slice(0,5),...mv.slice(-5).reverse()].filter((o,i,a)=>a.indexOf(o)===i).map(o=>`<tr class="clk" data-k="${o.e.key}"><td class="t">${sname(o.e)}${tags(o.e)}</td><td class="n ${cls(o.p)}">${pct(o.p)}</td><td class="n ${cls(o.d)}">${smoney(o.d)}</td></tr>`).join('')+`</table></div><div class="note">${st.incPartial?'Partial years included: openings and relocations can show extreme growth.':`${mv.length} same-store stores ranked by growth.`}</div>`:'<div class="note">Compare year must be earlier.</div>');
  $('#mrest').innerHTML=h;
  const tv=Y.map(t=>{const s=mktSet(t);if(mk==='g')return sum(s.map(e=>gross(e,t)));if(mk==='gal')return sum(s.map(e=>val(e,t,'gal')));if(mk==='nsp'){const v=s.map(e=>val(e,t,'nsp'));return v.some(ok)?sum(v):null}if(mk==='ppg'){const g=sum(s.map(e=>gross(e,t))),q=sum(s.map(e=>val(e,t,'gal')));return q?g/q:null}if(mk==='mgn'){const ss=s.filter(e=>ok(val(e,t,'nsp')));return ss.length?sum(ss.map(e=>val(e,t,'nsp')))/sum(ss.map(e=>gross(e,t))):null}});
  const mf=mk==='g'||mk==='nsp'?money:METRICS.find(x=>x.k===mk).f;
  chart('c-trend',{series:[{label:'Market',stroke:'#F7931A'}],data:[Y,tv],fmt:mf,yfmt:mk==='g'||mk==='nsp'?v=>'$'+shortM(v):mk==='gal'?shortM:mf,hi:y});
  const tot=ser('g'),gal=ser('gal'),bi=Y.indexOf(st.base);
  const idxS=[{label:'Total',stroke:'#F7931A',short:'Total'},{label:'Same-store',stroke:'#3DDC97',short:'Comp'}];const idxD=[Y,tot.map(v=>tot[bi]?v/tot[bi]*100:null),Y.map(t=>chain.idx[t]??null)];
  if(!st.j.size){idxS.push({label:'Gallons',stroke:'#8FC1FF',dash:[4,3],short:'Gal'});idxD.push(gal.map(v=>gal[bi]?v/gal[bi]*100:null))}
  chart('c-idx',{series:idxS,data:idxD,fmt:v=>v.toFixed(1),hi:y});
  $('#basesel').onchange=e=>{st.base=+e.target.value;paintMarket();saveHash()};

  $('#incp').onchange=e=>{st.incPartial=e.target.checked;paintMarket()};if($('#mjc'))$('#mjc').onchange=e=>{st.mj=e.target.checked;paintMarket();saveHash()};document.querySelectorAll('#p-market .pcgo').forEach(a=>a.onclick=ev=>{ev.preventDefault();st.disp='pc';setTab('percap',false,true);render()})},0)}
