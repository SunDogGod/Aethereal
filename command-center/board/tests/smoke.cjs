const { chromium } = require('playwright'); const fs = require('fs');
function mock(){
  const docs=new Map(), vers=new Map(), cache=new Map(), subs=[]; let v=0;
  const T='2026-11-26T20:00:00Z';
  const seed={
   'meta/config':{paused:false},
   'projects/aeth':{slug:'aeth',name:'Aeth',status:'active',repo:'o/r',trigger_id:'trig_A',worker_session_url:'https://claude.ai/code/x',goal:'g',guardrails:'r',state:'',autonomy:'manual',order:1},
   'cards/c1':{id:'c1',project:'aeth',title:'<img src=x onerror=window.__xss=1>',brief:'b',status:'needs-you',result:'did it',priority:2,updated_at:T,history:[]},
   'cards/c2':{id:'c2',project:'aeth',title:'Proposal',brief:'p',status:'proposed',priority:2,updated_at:T,history:[]}};
  for(const [k,d] of Object.entries(seed)){docs.set(k,d);vers.set(k,++v);}
  const merge=(a,b)=>{const o={...a};for(const[k,x]of Object.entries(b))o[k]=(x&&typeof x==='object'&&!Array.isArray(x)&&a[k]&&typeof a[k]==='object'&&!Array.isArray(a[k]))?merge(a[k],x):x;return o;};
  const snap=(p)=>{const ver=vers.get(p)||0,ex=docs.has(p),c=cache.get(p);if(c&&c.ver===ver&&c.ex===ex)return c.s;const d=ex?Object.freeze(JSON.parse(JSON.stringify(docs.get(p)))):undefined;const s=Object.freeze({id:p.split('/').pop(),exists:ex,data:()=>d,metadata:{fromCache:false,hasPendingWrites:false}});cache.set(p,{ver,ex,s});return s;};
  const qs=(col)=>{const n=col.split('/').length+1;const d=[...docs.keys()].filter(p=>p.startsWith(col+'/')&&p.split('/').length===n).sort().map(snap);return {docs:d,size:d.length,empty:!d.length,docChanges:()=>[],metadata:{fromCache:false,hasPendingWrites:false}};};
  const ping=()=>{for(const f of subs)f();};
  const db={doc(p){return{id:p.split('/').pop(),path:p,get:async()=>snap(p),
     set:async(d)=>{docs.set(p,JSON.parse(JSON.stringify(d)));vers.set(p,++v);ping();},
     update:async(d)=>{if(!docs.has(p))throw{code:'invalid_argument'};docs.set(p,merge(docs.get(p),JSON.parse(JSON.stringify(d))));vers.set(p,++v);ping();},
     delete:async()=>{docs.delete(p);vers.set(p,++v);ping();},
     onSnapshot(n){const f=()=>n(snap(p));subs.push(f);queueMicrotask(f);return()=>{};}};},
   collection(c){return{path:c,get:async()=>qs(c),onSnapshot(n){const f=()=>n(qs(c));subs.push(f);queueMicrotask(f);return()=>{};}};}};
  window.__docs=docs; window.__fired=[];
  const mcp={callTool:async(s,t,i)=>{window.__fired.push([s,t,i.trigger_id]);return{content:[]};}};
  window.claude={use:async(n)=>n==='db'?db:n==='mcp'?mcp:null};
}
(async()=>{
  const src=fs.readFileSync(process.argv[2],'utf8');
  const html=`<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{margin:0;font:14px system-ui}[hidden]{display:none!important}img{max-width:100%}</style></head><body><script>(${mock.toString()})()</script>${src}</body></html>`;
  fs.writeFileSync(process.argv[3],html);
  const b=await chromium.launch(); const errs=[]; const out={};
  for(const scheme of ['light','dark']){
    const ctx=await b.newContext({viewport:{width:390,height:844},colorScheme:scheme}); const p=await ctx.newPage();
    p.on('pageerror',e=>errs.push(scheme+': '+e.message)); p.on('console',m=>{if(m.type()==='error'&&!/net::|Failed to load/.test(m.text()))errs.push(scheme+' console: '+m.text());});
    await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
    await p.goto('file://'+process.argv[3],{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#l-inbox .card',{timeout:8000});
    const get=(k)=>p.evaluate(k=>window.__docs.get(k),k);
    if(scheme==='light'){
      out.inbox=await p.locator('#l-inbox .card').count();
      out.xss=await p.evaluate(()=>window.__xss===undefined);
      out.pulse=await p.locator('#pulse').innerText();
      await p.getByRole('button',{name:'Approve and start'}).click(); await p.waitForTimeout(300);
      out.approved=(await get('cards/c2')).status;
      await p.getByRole('button',{name:'Reply',exact:true}).click();
      await p.fill('#rp-c1','please redo');
      await p.evaluate(()=>window.__docs.get('cards/c2')); // unrelated
      await p.getByRole('button',{name:'Send back'}).click(); await p.waitForTimeout(300);
      const c1=await get('cards/c1'); out.replied=c1.status+'|'+c1.reply+'|hist'+c1.history.length;
      await p.getByRole('button',{name:'Add earlier work for the worker to read'}).click();
      await p.fill('#nt-aeth','my hand-off text'); await p.getByRole('button',{name:'Save note'}).click(); await p.waitForTimeout(400);
      out.notes=await p.evaluate(()=>[...window.__docs.keys()].filter(k=>k.startsWith('projects/aeth/notes/')).length)+'|count '+(await get('projects/aeth')).notes_count;
      await p.locator('#compose summary').click(); await p.fill('#newTitle','New thing'); await p.getByRole('button',{name:'Add to queue'}).click(); await p.waitForTimeout(300);
      out.cards=await p.evaluate(()=>[...window.__docs.keys()].filter(k=>k.startsWith('cards/')).length);
      await p.waitForTimeout(3000); out.fired=await p.evaluate(()=>JSON.stringify(window.__fired));
      out.ready=await p.locator('#l-ready .card').count();
      await p.getByRole('button',{name:'Pause all'}).click(); await p.waitForTimeout(300);
      out.paused=(await get('meta/config')).paused+'|bar hidden '+(await p.locator('#startbar').isHidden());
    }
    out['overflow_'+scheme]=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
    await p.screenshot({path:process.argv[3].replace('.html','-'+scheme+'.png'),fullPage:true});
    await ctx.close();
  }
  await b.close(); console.log(JSON.stringify(out,null,1)); console.log('ERRORS:',JSON.stringify(errs));
})().catch(e=>{console.error('HARNESS FAIL',e.message);process.exit(1);});
