<script>
{
/* ================= utilities ================= */
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ok=n=>n!=null&&isFinite(n);
function money(n,dp){if(!ok(n))return'-';const s=n<0?'-':'',a=Math.abs(n);
  if(a>=1e9)return s+'$'+(a/1e9).toFixed(2)+'B';
  if(a>=1e6)return s+'$'+(a/1e6).toFixed(dp??(a>=1e8?0:2))+'M';
  if(a>=1e3)return s+'$'+Math.round(a/1e3)+'K';return s+'$'+Math.round(a)}
const smoney=n=>ok(n)?(n>0?'+':'')+money(n):'-';
const grp=s=>s.replace(/\B(?=(\d{3})+(?!\d))/g,',');
const num=n=>ok(n)?(n<0?'-':'')+grp(String(Math.abs(Math.round(n)))):'-';
const pct=(n,d=1)=>ok(n)?(n>0?'+':n<0?'-':'')+Math.abs(n*100).toFixed(d)+'%':'-';
const upct=(n,d=1)=>ok(n)?(n*100).toFixed(d)+'%':'-';
const cls=n=>!ok(n)?'':n>0?'up':n<0?'down':'';
const usd=(n,d=2)=>{if(!ok(n))return'-';const [i,f]=Math.abs(n).toFixed(d).split('.');return(n<0?'-':'')+'$'+grp(i)+(f?'.'+f:'')};
const fmtDate=iso=>{if(!iso)return'';const [y,m,d]=iso.split('-');return `${+m}/${+d}/${y}`};
const median=a=>{a=a.filter(ok).sort((p,q)=>p-q);if(!a.length)return null;const h=a.length>>1;return a.length%2?a[h]:(a[h-1]+a[h])/2};
const sum=a=>a.reduce((t,x)=>t+(ok(x)?x:0),0);
function hav(a,b,c,d){const R=3958.8,p=Math.PI/180,x=Math.sin((c-a)*p/2)**2+Math.cos(a*p)*Math.cos(c*p)*Math.sin((d-b)*p/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
const I={g:0,gal:1,tax:2,net:3,nsp:4,anp:5,exp:6,ror:7,pg:8,ln:9};
const JUR=['Arlington County','City of Alexandria','Fairfax County','City of Fairfax','City of Falls Church','Loudoun County','Prince William County','City of Manassas','City of Manassas Park','Stafford County'];
const SHORT={'Arlington County':'Arlington','City of Alexandria':'Alexandria','Fairfax County':'Fairfax Co.','City of Fairfax':'Fairfax City','City of Falls Church':'Falls Church','Loudoun County':'Loudoun','Prince William County':'Prince William','City of Manassas':'Manassas','City of Manassas Park':'Manassas Park','Stafford County':'Stafford'};
const JCOL={'Arlington County':'#8FC1FF','City of Alexandria':'#C39BFF','Fairfax County':'#F7931A','City of Fairfax':'#FFD166','City of Falls Church':'#FF8FB1','Loudoun County':'#3DDC97','Prince William County':'#5ED3E8','City of Manassas':'#B5E06A','City of Manassas Park':'#E0E06A','Stafford County':'#F0616D'};
const FLAGTXT={o:'opened',c:'closed',r:'relocated (split year)',u:'address changed, no ABC record',t:'temporarily closed',z:'no sales',i:'first year, opening date not published',p:'pop-up store'};
const NONFULL=/[ocrutzip]/;
const GEO={osm_poi:'OpenStreetMap "Virginia ABC" store point at the reported address',census:'US Census geocoder, exact address match','census+osm':'Census and OpenStreetMap address points agree',osm_address:'OpenStreetMap address point',osm_addr:'OpenStreetMap address point',census_nonexact:'US Census geocoder, close but not exact match',approx:'Approximate (street level or nearest mapped ABC point)',none:'Not geocodable from the published address'};
const MOBW=860,isMob=()=>innerWidth<=MOBW;
let D,Y=[],STO=[],LOC=[],LEASE={},map=null,popup=null,charts={},mapOK=false,mapErr=null,basemapErr=false;
const st={y:2025,c:2024,m:'g',view:'store',stat:'op',geo:'x',j:new Set(),gl:'all',lbl:'none',bm:'dark',disp:'bubbles',sel:null,cmp:[],tab:'market',lock:true,spd:900,
  incPartial:false,base:2019,pc:{m:'g',geo:'m',stores:false,sel:null,sort:'v',dir:-1,off:[]},mj:false,ser:'g',bench:{r:1,j:1},cmpIdx:false,ins:'top',ta:{areas:[],act:0,mode:null,draft:[]},lc:false};

/* ================= data model ================= */
const row=(e,y)=>e.y[y]||null;
const val=(e,y,k)=>{const r=e.y[y];return r?r[I[k]]:null};
const gross=(e,y)=>{const r=e.y[y];return r&&r[0]>0?r[0]:(r?0:null)};
const oper=(e,y)=>{const r=e.y[y];return !!(r&&r[0]>0)};
const flags=(e,y)=>e.F[y]||'';
function locAt(e,y){ // physical location of the entity in FY y
  if(e.kind==='loc')return D.locs[e.li];
  const s=e.s,L=s.L[y];
  if(L!=null)return D.locs[L>=0?L:s.S[y][1]];
  const ys=Object.keys(s.L).map(Number).sort((a,b)=>a-b);if(!ys.length)return null;
  const yy=y<ys[0]?ys[0]:ys.filter(t=>t<=y).pop();const L2=s.L[yy];return D.locs[L2>=0?L2:s.S[yy][1]];
}
const jurAt=(e,y)=>(locAt(e,y)||{}).j||e.s.juris;
const distAt=(e,y)=>{const d=e.s.dist;if(d[y])return d[y];const ks=Object.keys(d).map(Number).sort((a,b)=>a-b);return d[ks.filter(t=>t<=y).pop()??ks[0]]};
const inGeo=(e,y)=>st.geo==='x'||distAt(e,y)==='N';
function compOK(e,y,c){
  if(!(c<y))return false;
  let L0=null;
  for(let t=c;t<=y;t++){const r=e.y[t];if(!r||!(r[0]>0))return false;if(NONFULL.test(flags(e,t)))return false;
    const L=e.kind==='loc'?e.li:e.s.L[t];if(L==null||L<0)return false;if(L0==null)L0=L;else if(L!==L0)return false}
  return true;
}
function whyNot(e,y,c){
  if(!(c<y))return'compare year must be earlier';
  for(let t=c;t<=y;t++){const r=e.y[t];if(!r||!(r[0]>0))return t===c||t===y?`not operating in FY${t}`:`no sales FY${t}`;
    const f=flags(e,t);if(NONFULL.test(f)){const k=f.match(NONFULL)[0];let tx=`${FLAGTXT[k]} FY${t}`;
      const ev=k==='o'&&e.s.opened?.date?` (${fmtDate(e.s.opened.date)})`:k==='c'&&e.s.closed?.date?` (${fmtDate(e.s.closed.date)})`:'';return tx+ev}}
  return'location changed';
}
const leaseOf=e=>LEASE[e.s.id]||[];
const fyOfDate=iso=>{if(!iso)return null;const [y,m]=iso.split('-').map(Number);return m>=7?y+1:y};
// fiscal year of a lease record = FY of its earliest dated action (REC vote or Board approval). Never used as a lease start date.
function leaseFY(l){const ds=[l.recVote,...String(l.approval||'').split(';')].map(s=>String(s||'').trim()).filter(s=>/^\d{4}-\d\d-\d\d$/.test(s)).sort();return ds.length?fyOfDate(ds[0]):null}
// the store's retail renewal/option record (premises it already occupies), whatever the year
const leaseRec=e=>e.s.status==='open'?leaseOf(e).find(l=>l.space==='retail'&&/Renewal|Option/.test(l.type)&&l.sf)||null:null;
// lease record usable with FY y sales: recorded no later than FY y AND the store occupied the same physical premises in FY y as when the record was made.
// Commencement dates are not published, so any FY y result is indicative and labeled as such. Earlier years return null (N/A).
function leaseSF(e,y=st.y){const r=leaseRec(e);if(!r||!oper(e,y))return null;const fy=leaseFY(r);if(fy==null||y<fy)return null;
  const Lr=e.s.L[fy],Ly=e.kind==='loc'?e.li:e.s.L[y];if(Lr==null||Lr<0||Ly!==Lr)return null;return r}
const ord=n=>{if(!ok(n))return'-';const v=n%100;return n+((v>=11&&v<=13)?'th':({1:'st',2:'nd',3:'rd'})[n%10]||'th')};
// short reason a store is not in strict same-store growth (labels, table, exports)
function exShort(e,y,c){if(!(c<y))return'N/A';if(!oper(e,y))return oper(e,c)?'CLOSED':'N/A';const f=Math.min(...Object.keys(e.y).map(Number));if(!oper(e,c)&&f>c)return'NEW';const w=whyNot(e,y,c);
  return /temporarily/.test(w)?'TEMP':/^opened|first year/.test(w)?'NEW':/relocated|address|location changed/.test(w)?'RELO':/^closed/.test(w)?'CLOSED':/pop-up/.test(w)?'POP-UP':'N/A'}
/* ================= metrics ================= */
const prevYear=y=>Math.max(Y[0],y-1);
function peakOf(e,y){let p=0,py=null;for(let t=Y[0];t<=y;t++){const g=gross(e,t);if(g>p){p=g;py=t}}return{p,py}}
const METRICS=[
 {k:'g',l:'Gross sales',f:money,seq:1,agg:'sum',get:(e,y)=>oper(e,y)?gross(e,y):null},
 {k:'chg',l:'Change % vs compare FY',f:pct,div:1,get:(e,y)=>{const a=gross(e,y),b=gross(e,st.c);return st.c<y&&a>0&&b>0?a/b-1:null}},
 {k:'dchg',l:'Change $ vs compare FY',f:smoney,div:1,get:(e,y)=>{const a=gross(e,y),b=gross(e,st.c);return st.c<y&&a>0&&b>0?a-b:null}},
 {k:'comp',l:'Same-store growth (strict)',f:pct,div:1,get:(e,y)=>compOK(e,y,st.c)?gross(e,y)/gross(e,st.c)-1:null},
 {k:'cagr',l:'CAGR vs compare FY',f:pct,div:1,get:(e,y)=>{const a=gross(e,y),b=gross(e,st.c),n=y-st.c;return n>0&&a>0&&b>0?Math.pow(a/b,1/n)-1:null}},
 {k:'gal',l:'Gallons',f:num,seq:1,agg:'sum',get:(e,y)=>oper(e,y)?val(e,y,'gal'):null},
 {k:'ppg',l:'Sales per gallon',f:x=>usd(x),seq:1,agg:'ratio',get:(e,y)=>{const a=gross(e,y),b=val(e,y,'gal');return a>0&&b>0?a/b:null}},
 {k:'nsp',l:'Net store profit',f:money,seq:1,agg:'sum',get:(e,y)=>oper(e,y)?val(e,y,'nsp'):null},
 {k:'mgn',l:'Net store profit margin',f:x=>upct(x),seq:1,agg:'margin',get:(e,y)=>{const a=gross(e,y),b=val(e,y,'nsp');return a>0&&ok(b)?b/a:null}},
 {k:'ror',l:'Return to Virginia (ABC)',f:x=>ok(x)?x.toFixed(1)+'%':'-',seq:1,get:(e,y)=>oper(e,y)?val(e,y,'ror'):null},
 {k:'rank',l:'Rank in region',f:x=>ok(x)?'#'+x:'-',seq:1,rev:1,get:(e,y)=>rankOf(e,y).r},
 {k:'share',l:'Share of market',f:x=>upct(x,2),seq:1,get:(e,y)=>{const a=gross(e,y),t=mktTotal(y);return a>0&&t?a/t:null}},
 {k:'peak',l:'vs own peak',f:pct,div:1,get:(e,y)=>{const a=gross(e,y);if(!(a>0))return null;const {p}=peakOf(e,y);return p?a/p-1:null}},
 {k:'sf',l:'Sales per SF (lease SF, indicative)',f:x=>usd(x,0),seq:1,get:(e,y)=>{const l=leaseSF(e,y),a=gross(e,y);return l&&a>0?a/l.sf:null}},
 {k:'rent',l:'Base rent per SF (lease records)',f:x=>usd(x),seq:1,get:(e,y)=>{const l=leaseSF(e,y);return l&&oper(e,y)?l.rate:null}},
 {k:'occ',l:'Occupancy ratio (base rent / sales)',f:x=>upct(x,2),seq:1,get:(e,y)=>{const l=leaseSF(e,y),a=gross(e,y);return l&&l.baseRent&&a>0?l.baseRent/a:null}},
 {k:'evt',l:'Openings, closures, relocations',cat:1,get:(e,y)=>evtOf(e,y)},
];
const MNOTE={g:'ABC gross sales in nominal dollars (not inflation-adjusted): includes state spirits and wine taxes, excludes the 5% sales tax.',chg:'Gross sales, selected FY vs compare FY. Includes partial years; use Same-store growth for like-for-like.',dchg:'Dollar change in gross sales, selected FY vs compare FY. Includes partial years.',comp:'Only stores with full operating years at the same location in every FY from the compare year to the selected year. Others get a purple outline and a NEW, RELO, CLOSED or TEMP label.',cagr:'Compound annual growth, compare FY to selected FY. Needs compare FY earlier than selected FY.',gal:'Gallons sold.',ppg:'Gross sales divided by gallons: a price and mix measure.',nsp:'ABC net store profit before G&A allocation. Published per store from FY2009.',mgn:'Net store profit divided by gross sales. From FY2009.',ror:'ABC rate of return to Virginia: (adjusted net profit + state taxes) / gross sales. From FY2009.',rank:'Rank by gross sales among stores operating that FY in the selected geography (1 = highest).',share:'Store gross sales as a share of all stores operating that FY in the selected geography, closed stores included.',peak:'Gross sales vs the store\'s highest year up to the selected FY.',sf:'Gross sales / leased SF from an ABC Board lease record (renewal or option of the same premises). Only from the FY of the record (FY2025) onward; earlier years are N/A because no lease for those years is on record. Indicative: lease start dates are not published.',occ:'',rent:'Year-1 base rent per SF from ABC Board lease records, shown only from the FY of the record (FY2025) at the same premises. Earlier years N/A.',evt:'Stores that opened, closed or relocated between the compare FY and the selected FY.'};
const M=()=>METRICS.find(m=>m.k===st.m)||METRICS[0];
function evtOf(e,y){const c=st.c;const s=e.s;let k=null;
  if(e.kind==='loc'){const ys=Object.keys(e.y).map(Number);const f=Math.min(...ys),l=Math.max(...ys);if(f>c&&f<=y)k='open';else if(l>=c&&l<y)k='close';return k}
  if(s.opened&&s.opened.fy>c&&s.opened.fy<=y)k='open';
  if(s.moves.some(m=>m.fy>c&&m.fy<=y))k='relo';
  if(s.closed&&s.closed.fy>c&&s.closed.fy<=y)k='close';
  return k}
const EVTC={open:'#3DDC97',close:'#F0616D',relo:'#8FC1FF'};
/* ================= scope / filters ================= */
const ENT=()=>st.view==='loc'?LOC:STO;
function passStatus(e,y){
  const s=e.s,op=oper(e,y);
  switch(st.stat){
    case'op':return op;
    case'latest':return op&&(e.kind==='loc'?(e.y[2025]&&s.status==='open'):s.status==='open');
    case'closed':return e.kind==='loc'?!(e.y[2025]&&s.status==='open')&&s.status!=='popup':s.status==='closed';
    case'relo':return op&&(e.kind==='loc'?s.moves.length>0:s.moves.length>0);
    case'new':{const f=e.kind==='loc'?Math.min(...Object.keys(e.y).map(Number)):(s.opened?.fy??s.first);return op&&f>st.c&&f<=st.y}
  }return op}
function inScope(e,y,ign){
  if(!inGeo(e,y))return false;
  if(st.j.size&&!st.j.has(jurAt(e,y)))return false;
  if(!(ign&&ign.stat)&&!passStatus(e,y))return false;
  return true}
// one filter model for map, table, insights and exports: geography + jurisdiction + status + Gaining/Losing
const growthKey=()=>st.m==='comp'?'comp':st.m==='cagr'?'cagr':'chg';
const growthOf=(e,y)=>METRICS.find(m=>m.k===growthKey()).get(e,y);
const growthName=()=>({comp:'same-store growth',cagr:'CAGR',chg:'change'})[growthKey()];
function passGL(e,y){if(st.gl==='all')return true;const v=growthOf(e,y);return ok(v)&&(st.gl==='gain'?v>0:v<0)}
const scope=(y=st.y)=>ENT().filter(e=>inScope(e,y)&&passGL(e,y));
const population=(y=st.y)=>ENT().filter(e=>oper(e,y)&&inGeo(e,y));
// market set: every operating entity in geography+jurisdiction (status filter ignored unless survivor view chosen)
const mktSet=(y,jur=true)=>ENT().filter(e=>oper(e,y)&&inGeo(e,y)&&(!jur||!st.j.size||st.j.has(jurAt(e,y)))&&(st.stat!=='latest'||e.s.status==='open'));
const _mt={};function mktTotal(y){const k=st.geo+st.view+y;if(_mt[k]==null)_mt[k]=sum(ENT().filter(e=>oper(e,y)&&inGeo(e,y)).map(e=>gross(e,y)));return _mt[k]}
const _rk={};function rankOf(e,y){const k=st.geo+st.view+y;if(!_rk[k]){const a=ENT().filter(x=>oper(x,y)&&inGeo(x,y)).sort((p,q)=>gross(q,y)-gross(p,y));const m={},jm={},jc={};a.forEach((x,i)=>{m[x.key]=i+1;const j=jurAt(x,y);jc[j]=(jc[j]||0)+1;jm[x.key]=jc[j]});_rk[k]={m,jm,jc,n:a.length}}
  const R=_rk[k];return{r:R.m[e.key]??null,n:R.n,jr:R.jm[e.key]??null,jn:R.jc[jurAt(e,y)]||0}}
function decompose(c,y){ // dollar change in the scoped market from c to y, split by cause
  const out={comp:0,newS:0,closed:0,relo:0,other:0,nComp:0,nNew:0,nClosed:0,nRelo:0,nOther:0,ex:[]};
  for(const e of ENT()){
    const inY=oper(e,y)&&inScope(e,y,{stat:1})&&(st.stat!=='latest'||e.s.status==='open'),inC=oper(e,c)&&inScope(e,c,{stat:1})&&(st.stat!=='latest'||e.s.status==='open');
    if(!inY&&!inC)continue;
    const d=(inY?gross(e,y):0)-(inC?gross(e,c):0);
    let k;
    if(inY&&inC&&compOK(e,y,c))k='comp';
    else{let fl='';for(let t=c;t<=y;t++)fl+=flags(e,t);
      const first=Math.min(...Object.keys(e.y).map(Number));
      if(!inC&&(first>=c||/[oi]/.test(fl)||!oper(e,c)))k=e.kind==='store'&&e.s.moves.some(m=>m.fy>c&&m.fy<=y)&&oper(e,c)?'relo':'newS';
      else if(!inY&&(!oper(e,y)||/c/.test(fl)))k='closed';
      else if(/[ru]/.test(fl)||(inY!==inC))k='relo';
      else if(/o/.test(fl))k='newS';
      else if(/c/.test(fl))k='closed';
      else k='other';
      out.ex.push({e,k,why:whyNot(e,y,c),d})}
    out[k]+=d;out['n'+({comp:'Comp',newS:'New',closed:'Closed',relo:'Relo',other:'Other'})[k]]++;
  }
  return out}
