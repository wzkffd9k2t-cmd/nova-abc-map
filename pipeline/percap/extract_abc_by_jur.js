const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
 await p.route('**/*',r=>/^http:\/\/127\.0\.0\.1/.test(r.request().url())?r.continue():r.abort());
 await p.goto('http://127.0.0.1:8771/abc-nova/?qa=1');await p.waitForFunction(()=>window.__qa&&__qa.mktSet&&__qa.scope(2025).length,null,{timeout:30000});
 const out=await p.evaluate(()=>{const {mktSet,gross,jurAt,oper,val}=__qa;const Y=Array.from({length:22},(_,i)=>2004+i);const r={};for(const y of Y){const m={};for(const e of mktSet(y)){const g=gross(e,y);if(!(g>0))continue;const j=jurAt(e,y);m[j]=m[j]||{g:0,n:0,gal:0};m[j].g+=g;m[j].n+=oper(e,y)?1:0;const gl=val(e,y,'gal');if(gl>0)m[j].gal+=gl}r[y]=m}return r});
 require('fs').writeFileSync('/tmp/census/abc_by_jur.json',JSON.stringify(out,null,1));
 const y=out[2025];console.log(Object.entries(y).map(([k,v])=>k+' '+(v.g/1e6).toFixed(2)+'M '+v.n).join('\n'));console.log('total',(Object.values(y).reduce((a,v)=>a+v.g,0)/1e6).toFixed(2));await b.close()})();
