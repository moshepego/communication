// The first meeting with a child, the daily plan that follows from it, the site without a connection, and contrast.
// Run from the root:  node tests/start.js      (screenshots go to tests/shots/, not committed)
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),SH=__dirname+'/shots/',PORT=8136,U=`http://localhost:${PORT}/`;fs.mkdirSync(SH,{recursive:true});
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webmanifest':'application/manifest+json','.png':'image/png'};let down=false;
const srv=http.createServer((q,r)=>{if(down)return q.socket.destroy();let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':TYPE[path.extname(p)]||'text/plain'});r.end(e?'':d)})}).listen(PORT);
const fails=[],ok=(c,w)=>{console.log((c?'ok   ':'FAIL ')+w);if(!c)fails.push(w)};
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
/* text that is hard to read against its background (WCAG AA: 4.5, or 3 for large text) */
const LOW=()=>{const vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'&&s.opacity!=='0'};
  const cv=document.createElement('canvas').getContext('2d',{willReadFrequently:true}),rgba=c=>{cv.clearRect(0,0,1,1);cv.fillStyle=c;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data]};
  const lum=m=>m.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  const bg=e=>{for(;e;e=e.parentElement){const s=getComputedStyle(e);if(s.backgroundImage!=='none')return null;const m=rgba(s.backgroundColor);if(m[3]>250)return lum(m);if(m[3]>0)return null}return null};
  const low=new Set(),seen=new Set(),w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode()){const t=n.textContent.trim(),e=n.parentElement;if(!/[א-תA-Za-z0-9]/.test(t)||seen.has(e)||!vis(e)||e.closest('[disabled],script,style,option,[aria-disabled=true],.done'))continue;seen.add(e);
    const s=getComputedStyle(e),f=rgba(s.color),b=bg(e);if(b==null||f[3]<250)continue;const l=lum(f),c=(Math.max(l,b)+.05)/(Math.min(l,b)+.05),z=parseFloat(s.fontSize);
    if(c<(z>=24||z>=18.6&&+s.fontWeight>=700?3:4.5))low.add((typeof e.className==='string'?e.className:'')+' "'+t.slice(0,20)+'" '+c.toFixed(1))}return [...low]};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async(o={},init)=>{const c=await b.newContext(Object.assign({viewport:{width:390,height:844},serviceWorkers:'block'},o)),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));if(init)await p.addInitScript(init);await p.goto(U);await p.waitForFunction(()=>W.speak.api&&W.read.api,null,{timeout:20000});await p.waitForTimeout(900);return p};

  const meet=async()=>{
    const p=await open();ok(await p.isVisible('#meet'),'a new program asks about the child');ok(await wide(p),'the questions fit a phone');
    await p.fill('#mN','דוד');await p.evaluate(()=>paint());ok(await p.inputValue('#mN')==='דוד'&&await p.evaluate(()=>document.activeElement.id==='mN'),'a redraw does not disturb someone who is typing');
    await p.selectOption('#mG','ד');await p.click('[data-need=sound]');ok(await p.isVisible('[data-snds]'),'then it asks which sounds');await p.screenshot({path:SH+'meet.png',fullPage:true});
    const snd=await p.evaluate(()=>W.speak.api.catalog().sounds[4]);await p.click(`[data-snd="${snd.id}"]`);await p.click('[data-need=slow]');await p.click('#mS');await p.waitForTimeout(500);
    const T=await p.evaluate(()=>({s:todayOf().steps.map(s=>[s.act||s.view,(s.opt||{}).snd]),n:curKid().name,g:curKid().grade}));
    ok(T.n==='דוד'&&T.g==='ד'&&JSON.stringify(T.s)===JSON.stringify([['artic',snd.id],['fluency',null]]),'the plan is what was asked: '+JSON.stringify(T.s));await p.screenshot({path:SH+'meet-plan.png',fullPage:true});
    ok(await p.evaluate(()=>profLine().includes('קורא נכון, אבל לאט')),'the AI tools know what to work on');
    await p.click('[data-step="0"]');await p.waitForTimeout(500);ok((await p.evaluate(()=>location.hash))==='#/speak','the step opens');
    await p.goto(U+'#/');await p.reload();await p.waitForTimeout(900);ok(!await p.$('#meet'),'it asks only once');
    /* change it in the child's details */
    await p.goto(U+'#/today');await p.waitForTimeout(300);await p.click('#tN');await p.waitForTimeout(300);ok(await p.getAttribute('#fNd [data-need=slow]','aria-pressed')==='true','the answers can be changed later');
    await p.click('#fNd [data-need=slow]');await p.click('#fNd [data-need=flow]');await p.click('#fS');await p.waitForTimeout(300);
    const s=await p.evaluate(()=>todayOf().steps.map(s=>s.act||s.view));ok(s.length===2&&s.includes('artic')&&s.includes('fluency')&&(await p.evaluate(()=>todayOf().steps.every(s=>s.w==='speak'))),'and the plan follows: '+s);await p.close()};

  const plans=async()=>{
    /* every need by itself, and mixtures, over two weeks: the steps are real ones and nothing repeats in a day */
    const p=await open();const r=await p.evaluate(()=>{const bad=[],id=R.cur,seen={},real=Date,day0=Date.now();const at=d=>{window.Date=class extends real{constructor(...a){a.length?super(...a):super(day0+d*864e5)}static now(){return day0+d*864e5}}};xk().met=1;const cat=W.speak.api.catalog(),rv=W.read.api.views;
      const sets=[...ASKS.map(n=>[n.id]),['sound','sent'],['sound','slow'],['words','und','tell','start'],['mix','spell'],ASKS.map(n=>n.id)];
      for(const l of sets)for(let d=0;d<14;d++){at(d);saveNeeds(id,{l,snd:[]});const s=buildToday(id).steps,nm=l.join('+');
        if(!s.length||s.length>4)bad.push(nm+' has '+s.length+' steps');if(new Set(s.map(x=>x.t)).size!==s.length)bad.push(nm+' repeats');
        s.forEach(x=>{if(x.w==='read'?!rv[x.view]:x.open?x.open!=='probe':!(x.act==='artic'?cat.sounds.some(c=>c.id===x.opt.snd):cat.modes[x.act].some(m=>m.id===x.opt.mode)))bad.push(nm+': '+JSON.stringify(x));
          if(!l.some(i=>{const n=needOf(i);return n.a===x.act||n.v===x.view||x.open&&i==='sound'}))bad.push(nm+' was not asked for '+x.t)});
        s.forEach(x=>(seen[nm]=seen[nm]||new Set()).add(x.act||x.view||x.open))}
      /* in two weeks every need comes round */
      const all=seen[ASKS.map(n=>n.id).join('+')];ASKS.forEach(n=>{if(!all.has(n.a||n.v)&&!(n.id==='sound'&&all.has('probe')))bad.push('never came: '+n.id)});
      window.Date=real;saveNeeds(id,{l:[],snd:[]});const first=(g,a)=>{Object.assign(R.kids[id],{grade:g,age:a});return buildToday(id).steps.map(s=>s.view||s.act)};
      return {bad:[...new Set(bad)],big:first('ה',''),small:first('א',''),none:first('','')}});
    ok(!r.bad.length,'the plan is sound for every need, for two weeks '+r.bad.slice(0,6).join(' | '));
    ok(!r.big.includes('teach')&&r.small.includes('teach')&&r.none.includes('teach'),'a child in the fifth grade is not sent to learn letters');
    await p.evaluate(()=>{saveNeeds(R.cur,{l:['sound'],snd:[]});location.hash='#/today'});await p.waitForTimeout(300);await p.click('[data-step="0"]');await p.waitForTimeout(600);
    ok(await p.evaluate(()=>/probe/.test(W.speak.frame.contentWindow.location.hash)),'the short survey of sounds opens');await p.close()};

  const phone=async()=>{
    const p=await open();await p.evaluate(()=>{location.hash='#/ai/page'});await p.waitForTimeout(300);
    ok(await p.isVisible('#tPick')&&!await p.isVisible('.studio .tabs')&&await p.inputValue('#tPick')==='page','the tools are one list on a phone');ok(await p.evaluate(()=>document.querySelectorAll('#tPick option').length===TOOLS.length+1),'with every tool in it');
    await p.selectOption('#tPick','aac');await p.waitForTimeout(300);ok(await p.evaluate(()=>location.hash)==='#/ai/aac','choosing a tool opens it');await p.screenshot({path:SH+'tool-pick.png'});await p.close();
    const i=await open({userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'});ok(await i.isVisible('#inst'),'an iPhone is told how to install');await i.locator('#inst').screenshot({path:SH+'inst.png'});await i.click('#inX');await i.reload();await i.waitForTimeout(700);ok(!await i.$('#inst'),'only until it is dismissed');await i.close()};

  const offline=async()=>{
    const p=await open({serviceWorkers:'allow'});const m=await p.evaluate(async()=>{const r=await fetch(document.querySelector('link[rel=manifest]').href),j=await r.json();const s=await Promise.all(j.icons.map(i=>createImageBitmap?fetch(i.src).then(r=>r.blob()).then(createImageBitmap).then(b=>b.width+'x'+b.height===i.sizes):true));return s.every(Boolean)});ok(m,'the site can be installed: name and icons');
    await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:8000});await p.evaluate(()=>{xk().met=1;saveX()});
    down=true;await p.reload();await p.waitForFunction(()=>typeof W!=='undefined'&&W.speak.api&&W.read.api,null,{timeout:15000});await p.waitForTimeout(600);
    ok(await p.isVisible('.hero')&&await p.evaluate(()=>!!(W.speak.api&&W.read.api)),'without a connection the program and both worlds open');
    await p.goto(U+'#/today');await p.waitForTimeout(400);await p.click('[data-step="0"]');await p.waitForTimeout(400);ok(await p.evaluate(()=>location.hash!=='#/today'),'and practice starts');down=false;
    /* a new version arrives by itself when the net is back */
    await p.goto(U);ok(await p.evaluate(async()=>{const c=await caches.open('medabrim-korim-1'),a=await(await c.match('./')).text(),b=await(await fetch('index.html',{cache:'no-store'})).text();return a===b}),'the saved copy is the newest one');await p.close()};

  const colours=async dark=>{
    const p=await open({colorScheme:dark?'dark':'light',viewport:{width:1100,height:800}}),bad=[];const look=async(f,w)=>(await f.evaluate(LOW)).forEach(x=>bad.push(w+': '+x));
    for(const h of ['','today','progress','kids','kids/new','ai/key','ai/page','ai/aac','ai/gen','ai/need']){await p.evaluate(h=>{location.hash='#/'+h},h);await p.waitForTimeout(170);await look(p,h||'home')}
    const frames=await Promise.all(['speak','read'].map(async w=>(await (await p.evaluateHandle(w=>W[w].frame,w)).asElement().contentFrame())));
    await p.evaluate(()=>{location.hash='#/speak'});await p.waitForTimeout(150);
    for(const v of ['home','artic','listen','words','homework','probe','report','kids']){await p.evaluate(v=>W.speak.api.open(v),v);await p.waitForTimeout(150);await look(frames[0],'speak '+v)}
    const acts=await p.evaluate(()=>{const c=W.speak.api.catalog();return [['artic',{snd:c.sounds[0].id,lvl:3,n:10}],...Object.entries(c.modes).flatMap(([a,m])=>m.map(x=>[a,{mode:x.id,n:10,lv:1}]))]});
    for(const [a,o] of acts){await p.evaluate(([a,o])=>W.speak.api.start(a,o),[a,o]);await p.waitForTimeout(110);await look(frames[0],'speak '+a+'/'+(o.mode||''))}
    await p.evaluate(()=>{location.hash='#/read'});await p.waitForTimeout(150);
    for(const v of await p.evaluate(()=>['home','progress','guide','about',...Object.keys(W.read.api.views)])){await p.evaluate(v=>W.read.api.open(v),v);await p.waitForTimeout(150);await look(frames[1],'read '+v)}
    const u=[...new Set(bad)];ok(!u.length,(dark?'dark':'light')+` colours are readable (${acts.length} exercises and all pages) `+u.slice(0,40).join('\n       '));await p.close()};

  const parts={meet,plans,phone,offline,dark:()=>colours(true),light:()=>colours(false)},want=process.argv.slice(2).filter(x=>parts[x]);
  /* "offline" stops the server, so it runs by itself */
  await Promise.all((want.length?want:Object.keys(parts)).filter(x=>x!=='offline').map(x=>parts[x]().catch(e=>ok(false,x+': '+e.message.slice(0,300)))));
  if(!want.length||want.includes('offline'))await offline().catch(e=>ok(false,'offline: '+e.message.slice(0,300)));
  ok(!errs.length,'no errors on the page '+[...new Set(errs)].slice(0,3).join(' | '));await b.close();srv.close();
  console.log(fails.length?'FAILED':'PASSED');process.exit(fails.length?1:0)})();
