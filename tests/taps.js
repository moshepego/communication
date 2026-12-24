// Real clicks, as a person does: every link in the menus of both worlds and of the program opens its page and leaves the world in place,
// every exercise card opens an exercise, and then random taps on everything look for script errors. node tests/taps.js [seconds] [seed]
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),PORT=8142,SEC=Number(process.argv[2]||14),SEED=Number(process.argv[3]||Date.now()%1e6);let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad++};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':/html$/.test(p)?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':d)})}).listen(PORT);
const VOICE=`(()=>{const v={lang:'he-IL',name:'test',localService:true};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[v],cancel(){},pause(){},resume(){},speaking:false,addEventListener(){},speak(u){setTimeout(()=>u.onend&&u.onend(),15)}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t};window.print=()=>{};window.open=()=>null})()`;
const PHONE={width:390,height:844},DESKTOP={width:1280,height:800};
(async()=>{
  const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']}),errs=new Map(); /* a pretend microphone and camera */
  const open=async(vp,name)=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block',acceptDownloads:false}),p=await c.newPage();p.last='';p.on('dialog',d=>d.accept('5').catch(()=>{}));
    p.on('pageerror',e=>errs.set(name+': '+e.message.slice(0,200)+' '+(e.stack||'').split('\n').slice(1,3).join(' < ').slice(0,200),p.last));await p.addInitScript(VOICE);await p.goto(`http://localhost:${PORT}/`);
    await p.waitForFunction(()=>typeof W!=='undefined'&&W.speak.api&&W.read.api,null,{timeout:15000});await p.evaluate(()=>{xk().met=1;saveX();paint(true)});return p};
  const world=async(p,w)=>(await p.evaluateHandle(w=>W[w].frame,w)).asElement().contentFrame();
  const inPlace=(p,w)=>p.evaluate(w=>{try{const f=W[w].frame.contentWindow;return f.location.href.startsWith('about:srcdoc')&&!!f.document.querySelector('.side')}catch(e){return false}},w);

  /* the menu of a world, then every link inside its pages */
  const links=async(w,vp,name)=>{
    const p=await open(vp,name);await p.click('.wt.'+w);await p.waitForTimeout(200);const f=await world(p,w),wrong=[],ids=await f.$$eval('.side a.nl',l=>l.filter(a=>a.getClientRects().length).map(a=>a.getAttribute('href')));
    for(const h of ids){await f.click(`.side a.nl[href="${h}"]`);await p.waitForTimeout(90);if(!await inPlace(p,w)){wrong.push(h);break}
      const cur=await f.$eval(`.side a.nl[href="${h}"]`,a=>a.getAttribute('aria-current')||a.className);if(!/page|true|on|cur/.test(cur))wrong.push(h+' not marked')}
    ok(ids.length>8&&!wrong.length,name+': '+ids.length+' links of the menu, clicked '+wrong);
    const seen=new Set(ids),inner=[];for(const h of ids){await f.click(`.side a.nl[href="${h}"]`).catch(()=>{});await p.waitForTimeout(60);const l=await f.$$eval('#main a[href^="#"]',l=>l.filter(x=>x.offsetParent).map(a=>a.getAttribute('href')));
      for(const x of new Set(l)){if(seen.has(h+x))continue;seen.add(h+x);inner.push(x);await f.click(`#main a[href="${x}"] >> visible=true >> nth=0`,{timeout:2000}).catch(()=>{});await p.waitForTimeout(60);if(!await inPlace(p,w)){wrong.push(h+' > '+x);break}await f.click(`.side a.nl[href="${h}"]`,{timeout:2000}).catch(()=>{});await p.waitForTimeout(40)}if(wrong.length)break}
    ok(!wrong.length,name+': '+inner.length+' links inside the pages '+wrong);await p.context().close();
  };
  /* the program's own links: bars, home, tools */
  const shell=async()=>{
    const p=await open(DESKTOP,'program'),out=[];for(const [s,h] of [['.wt.speak','#/speak'],['.wt.read','#/read'],['.wt.home','#/']]){await p.click(s);await p.waitForTimeout(80);if(!p.url().endsWith(h))out.push(s+' '+p.url())}
    for(const r of ['#/','#/ai/gen','#/kids','#/progress','#/settings','#/today']){await p.evaluate(r=>{location.hash=r},r);await p.waitForTimeout(100);const l=[...new Set(await p.$$eval('#view a[href^="#/"]',l=>l.filter(x=>x.offsetParent).map(a=>a.getAttribute('href'))))];
      for(const h of l){await p.click(`#view a[href="${h}"] >> visible=true >> nth=0`,{timeout:2000}).catch(e=>out.push(r+' > '+h));await p.waitForURL(u=>String(u).endsWith(h.replace('/backup','')),{timeout:1500}).catch(()=>{});if(!p.url().endsWith(h.replace('/backup','')))out.push(r+' > '+h+' '+p.url());await p.evaluate(r=>{location.hash=r},r);await p.waitForTimeout(60)}}
    ok(!out.length,'program: every link goes where it says '+out);await p.context().close();
  };

  /* random taps; the seed is printed, so a failure can be repeated */
  let n=SEED;const rnd=()=>(n=(n*1103515245+12345)%2147483648)/2147483648;
  const taps=async(name,vp,start)=>{
    const p=await open(vp,name),end=Date.now()+SEC*1000;let k=0,lost='';await p.evaluate(()=>{addKid({name:'ילד "ב" <b>',ava:'🐢',age:'6',grade:'ב'});rosterChanged()});
    while(Date.now()<end&&!lost){const h=start[Math.floor(rnd()*start.length)];await p.evaluate(h=>{if(typeof h==='string'){location.hash=h;return}location.hash='#/'+h[0];if(h[2])W[h[0]].api.start(h[1],h[2]);else W[h[0]].api.open(h[1])},h);await p.waitForTimeout(50);
      for(let j=0;j<12&&Date.now()<end;j++){p.last=await p.evaluate(([a,b,c])=>{const w=Object.values(W).find(w=>w.frame.classList.contains('show')&&document.body.classList.contains('in-world')),D=w&&a<.93?w.frame.contentDocument:document;if(!D)return 'LOST';
          const l=[...D.querySelectorAll('button,a,select,input,textarea,summary,[role=button]')].filter(x=>x.offsetParent&&!x.disabled&&!(x.tagName==='A'&&!(x.getAttribute('href')||'').startsWith('#')));if(!l.length)return '-';const x=l[Math.floor(b*l.length)],id=x.tagName+(x.id?'#'+x.id:'')+' '+x.textContent.trim().slice(0,24)+' '+location.hash;
          if(x.tagName==='SELECT'){x.selectedIndex=Math.floor(c*x.options.length);x.dispatchEvent(new Event('change',{bubbles:true}))}else if(/INPUT|TEXTAREA/.test(x.tagName)&&!/checkbox|radio|file/.test(x.type)){x.value=['','5','שלום','א'.repeat(300),'<img src=x>','-1'][Math.floor(c*6)];x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}))}else if(x.type!=='file')x.click();return id},[rnd(),rnd(),rnd()]);k++;
        if(rnd()<.1)await p.keyboard.press(['Escape','Enter','1','2','h','Tab','Control+k'][Math.floor(rnd()*7)]);await p.waitForTimeout(rnd()<.2?200:10)}
      if(!await inPlace(p,'speak')||!await inPlace(p,'read'))lost=p.last}
    ok(!lost,name+': '+k+' random taps, both worlds still in place '+lost);await p.context().close();
  };
  const E=(a,l)=>l.flatMap(m=>[1,2,3,4].map(fix=>['speak',a,{mode:m,n:3,fix}]));
  const talk=[...E('listen',['pick','same','say','memory']),...E('words',['point','name','cat','riddle','describe','opp','syn','keep']),...[1,3,5,7].map(l=>['speak','artic',{snd:'s',lvl:l,n:4}]),...E('fluency',['breath','onset','turtle','talk','meter','melody'])],
    lang=[...E('understand',['concepts','dir','story','wh']),...E('grammar',['plural','gender','order','tense','prep','poss']),...E('story',['seq','retell']),...E('social',['feel','say','role'])],
    reading=['home','teach','sounds','language','letters','syllables','words','spelling','fluency','roots','grammar','aramaic','ran','progress'].map(v=>['read',v]),
    pages=['#/','#/today','#/settings','#/progress','#/kids','#/hand',...['gen','chat','plan','free','page','letter','photo','cheder','social','coach','friend','together','expand','companion','profile','need','aac','class'].map(t=>'#/ai/'+t)];
  const safe=l=>l.map(x=>x.catch(e=>ok(false,e.message.slice(0,300))));
  await Promise.all(safe([links('speak',DESKTOP,'speech, computer'),links('read',DESKTOP,'reading, computer'),links('speak',PHONE,'speech, phone'),links('read',PHONE,'reading, phone'),shell()]));
  await Promise.all(safe([taps('exercises 1',PHONE,talk),taps('exercises 2',PHONE,lang),taps('reading',DESKTOP,reading),taps('pages',PHONE,pages)]));
  ok(!errs.size,'no script errors (seed '+SEED+') '+[...errs].map(([k,v])=>k+' | after '+v).join(' || '));await b.close();srv.close();console.log(bad?`\n${bad} FAILED`:'\nPASSED');process.exit(bad?1:0);
})();
