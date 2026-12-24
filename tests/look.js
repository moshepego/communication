// The look and what came with it: icons, search, settings, keys, what was hard, a deleted child comes back,
// the bars on a phone, and large letters that do not break a screen. node tests/look.js
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),PORT=8138;let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad++};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':/html$/.test(p)?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':d)})}).listen(PORT);
const VOICE=`(()=>{const v={lang:'he-IL',name:'test',localService:true};window.__said=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[v],cancel(){},pause(){},resume(){},speaking:false,addEventListener(){},speak(u){(window.top.__said=window.top.__said||[]).push(u.text);setTimeout(()=>u.onend&&u.onend(),5)}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t}})()`;
const PHONE={width:390,height:844},DESKTOP={width:1280,height:800};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async(vp,opt)=>{const c=await b.newContext(Object.assign({viewport:vp,serviceWorkers:'block'},opt||{}));const p=await c.newPage();
    p.on('pageerror',e=>errs.push(e.message));await p.addInitScript(VOICE);await p.goto(`http://localhost:${PORT}/`);await ready(p);return p};
  const ready=async p=>{await p.waitForFunction(()=>typeof W!=='undefined'&&W.speak.api&&W.read.api,null,{timeout:15000});await p.evaluate(()=>{xk().met=1;saveX();paint(true)})};
  const world=async(p,w)=>{const h=await p.evaluateHandle(w=>W[w].frame,w);return h.asElement().contentFrame()};

  const search=async()=>{
    const p=await open(DESKTOP),find=async q=>{await p.fill('#fQ',q);return p.$$eval('.fr b',l=>l.map(x=>x.textContent))};
    ok(!(await p.content()).includes('⟦'),'every icon found its picture');
    ok((await p.evaluate(()=>document.fonts.load('20px Icons','\ue88a').then(f=>f.length)))>0||(await p.evaluate(()=>[...document.fonts].some(f=>/Icons/.test(f.family)))),'the icons are inside the page');
    let l=await find('יוסף עוזר');ok(l[0]==='יוסף עוזר','search finds a reading passage: '+l.slice(0,3));
    l=await find('רגשות');ok(l[0]==='רגשות','search finds an exercise: '+l.slice(0,3));
    l=await find('שורש');ok(l.includes('שורשים'),'search finds a part of a word: '+l.slice(0,3));
    l=await find('הצליל ר');ok(/^הצליל ר/.test(l[0]),'search finds a sound: '+l.slice(0,3));
    l=await find('מצב כהה');ok(l.includes('הגדרות'),'search finds a setting by what it does');
    l=await find('בלהבלה');ok(!l.length&&await p.isVisible('.fnone'),'and says when nothing was found');
    await find('סיפור');await p.keyboard.press('ArrowDown');ok(await p.getAttribute('#fr1','aria-selected')==='true','the arrows move in the results');
    await find('רגשות');await p.keyboard.press('Enter');await p.waitForTimeout(300);
    const s=await world(p,'speak');ok(p.url().endsWith('#/speak')&&await s.isVisible('#stage .opt'),'Enter opens the exercise itself');
    await s.locator('body').press('Control+k');await p.waitForTimeout(250);ok(await p.evaluate(()=>document.activeElement.id)==='fQ','Ctrl K opens the search from inside a world');
    await find('הצליל ל');await p.click('.fr >> nth=0');await p.waitForTimeout(300);ok(await s.isVisible('.lvls'),'a sound opens on its own page');
    await p.evaluate(()=>{location.hash='#/'});await find('יוסף עוזר');await p.keyboard.press('Enter');await p.waitForTimeout(500);
    ok(/יוסף עוזר/.test(await (await world(p,'read')).textContent('#main')),'a passage opens ready to read');
    await p.evaluate(()=>{location.hash='#/'});await p.click('.door.read [data-v="letters"]');await p.waitForTimeout(400);ok(await (await world(p,'read')).isVisible('.lgrid'),'a chip on a world opens that part');
    await p.context().close();
  };

  const settings=async()=>{
    const p=await open(PHONE,{colorScheme:'light'}),bg=()=>p.evaluate(()=>[document,W.speak.frame.contentDocument,W.read.frame.contentDocument].map(d=>getComputedStyle(d.body).backgroundColor));
    const day=await bg();ok(new Set(day).size===1,'the program and both worlds share one background: '+day[0]);
    await p.click('#setBtn');await p.click('#uT [data-k=dark]');const night=await bg();
    ok(night[0]!==day[0]&&new Set(night).size===1,'dark turns all three dark: '+night[0]);
    await p.click('#uS [data-k="1.25"]');ok(await p.evaluate(()=>[document.getElementById('view'),W.speak.frame.contentDocument.getElementById('main'),W.read.frame.contentDocument.getElementById('main')].every(x=>getComputedStyle(x).zoom==='1.25')),'the size grows in all three');
    await p.reload();await ready(p);ok((await bg())[0]===night[0]&&await p.evaluate(()=>getComputedStyle(document.getElementById('view')).zoom)==='1.25','and it is remembered');
    /* large letters on a small phone: nothing runs off the screen */
    await p.setViewportSize({width:360,height:740});const wide=[];
    for(const h of ['#/','#/today','#/settings','#/progress','#/kids','#/ai/gen','#/ai/need','#/ai/page']){await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(120);if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))wide.push(h)}
    for(const [w,l] of [['speak',['home','artic','listen','words','report','probe']],['read',['home','teach','sounds','letters','syllables','words','spelling','fluency','grammar','aramaic','ran']]]){await p.evaluate(w=>{location.hash='#/'+w},w);
      for(const v of l){await p.evaluate(([w,v])=>W[w].api.open(v),[w,v]);await p.waitForTimeout(140);if(await p.evaluate(w=>{const d=W[w].frame.contentDocument.documentElement;return d.scrollWidth>d.clientWidth+1},w))wide.push(w+':'+v)}}
    ok(!wide.length,'the largest size fits a small phone '+wide);
    await p.evaluate(()=>{location.hash='#/settings'});await p.click('.setb[data-o=read]');await p.waitForTimeout(300);ok(await (await world(p,'read')).isVisible('#fontChips'),'the reading settings open from the settings page');
    await p.context().close();
  };

  const bars=async()=>{
    const p=await open(PHONE),box=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom),Math.round(r.left),Math.round(r.right)]},s);
    const w=await box('.worlds'),k=await box('#kidBtn');ok(w[1]===844&&w[0]>740,'on a phone the places are at the bottom: '+w);ok(k[2]>=0&&k[3]<=390,'the child is inside the top bar');
    await p.click('.wt.speak');await p.waitForTimeout(200);let f=await box('.wframe.show');ok(f[0]===56&&f[1]===w[0],'the world is between the two bars: '+f);
    await p.evaluate(()=>W.speak.api.start('social',{mode:'feel',n:6}));await p.waitForTimeout(250);f=await box('.wframe.show');ok(f[0]===0&&f[1]===844&&!await p.isVisible('.top'),'an exercise has the whole screen');
    const s=await world(p,'speak');await s.click('#sBack');await p.waitForTimeout(200);ok(await p.isVisible('.wt.home'),'and going back brings the bars back');
    await p.evaluate(()=>W.speak.api.start('social',{mode:'feel',n:6}));await p.waitForTimeout(150);await p.evaluate(()=>go('#/'));await p.waitForTimeout(150);ok(await p.isVisible('.top'),'the home page always has them');
    await p.context().close();
    for(const vp of [PHONE,DESKTOP]){const q=await open(vp);await q.evaluate(()=>{startStep(todayOf().steps.findIndex(s=>s.w==='read'))});await q.waitForTimeout(300);await q.evaluate(()=>toast('הודעה ארוכה שצריכה להיות מעל הפס של תרגול היום'));await q.waitForTimeout(350);
      const [a,b]=await q.evaluate(()=>['#toast','#todayBar'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.top,r.bottom,r.height]}));ok(b[2]>0&&a[2]>0&&a[1]<=b[0],'a message does not cover the bar of today: '+a.map(Math.round)+' / '+b.map(Math.round));await q.context().close()}
    const d=await open(DESKTOP);const r=await d.evaluate(()=>{const r=document.querySelector('.top').getBoundingClientRect();return [r.right,r.height,r.width]});ok(r[0]===1280&&r[1]===800&&r[2]<100,'on a computer they are a rail on the right');await d.context().close();
  };

  const keys=async()=>{
    const p=await open(DESKTOP);await p.evaluate(()=>W.speak.api.start('artic',{snd:'s',lvl:3,n:4}));await p.evaluate(()=>{location.hash='#/speak'});await p.waitForTimeout(250);
    const s=await world(p,'speak'),at=()=>s.textContent('#pTxt'),word=()=>s.textContent('.pcard .word');
    const w1=await word();await p.keyboard.press('3');await p.waitForTimeout(1000);ok(/^2/.test(await at()),'key 3 marks "not yet" and goes on: '+await at());
    const w2=await word();await p.keyboard.press('1');await p.waitForTimeout(650);await p.keyboard.press('1');await p.waitForTimeout(650);await p.keyboard.press('1');await p.waitForTimeout(700);
    const hard=await s.$$eval('.hc',l=>l.map(x=>x.textContent));ok(hard.length===1&&w1.includes(hard[0]),'the end shows what was hard: '+hard+' ('+w1+')');
    await s.click('#onlyH');await p.waitForTimeout(250);ok(await word()===w1,'a short round with only that word');ok(/מתוך 4/.test(await at()),'and it is short: '+await at());
    await p.keyboard.press('Escape');await p.waitForTimeout(200);ok(!await s.isVisible('#sBack')&&await s.isVisible('.side'),'Esc goes back');
    await p.evaluate(()=>{window.__said=[];W.speak.api.start('social',{mode:'feel',n:5})});await p.waitForTimeout(450);await p.evaluate(()=>{window.__said=[]});await p.keyboard.press('h');await p.waitForTimeout(150);ok((await p.evaluate(()=>window.__said)).length>0,'H says it again');
    await p.keyboard.press('2');await p.waitForTimeout(100);ok(await s.evaluate(()=>{const o=[...document.querySelectorAll('#stage .opt')];return /right|wrong/.test(o[1].className)}),'key 2 answers with the second picture');
    await p.context().close();
  };

  const undo=async()=>{
    const p=await open(PHONE);await p.evaluate(()=>{const a=addKid({name:'ילד ב',ava:'🐢',age:'6'});const c=addKid({name:'ילד ג',ava:'🦊'});R.cur=a;window.__a=a;rosterChanged()});await p.waitForTimeout(100);
    await p.evaluate(()=>{const S=JSON.parse(localStorage.getItem('mb-v1'));W.speak.api.addHomework(__a,{act:'artic',opt:{snd:'s',lvl:3}});W.read.api.addReading('p1',{w:33,a:97,s:30});xk(__a).goal=70;saveX(__a)});
    const st=()=>p.evaluate(()=>({n:R.order.map(i=>R.kids[i].name),cur:R.kids[R.cur].name,hw:(sumOf('speak',__a)||{homework:[]}).homework.length,flu:((sumOf('read',__a)||{}).fluency||[]).length,goal:X.kids[__a]?X.kids[__a].goal:0,rm:R.removed.includes(__a)}));
    const was=await st();ok(was.hw===1&&was.flu===1,'a child with work in both worlds');
    await p.evaluate(()=>{location.hash='#/kids'});await p.waitForTimeout(100);const i=was.n.indexOf('ילד ב');await p.click(`#kGrid .kc:nth-child(${i+1}) [data-a=del]`);await p.waitForTimeout(150);
    const gone=await st();ok(!gone.n.includes('ילד ב')&&gone.rm&&!gone.hw,'is deleted at once');
    await p.click('#toast button');await p.waitForTimeout(200);const back=await st();ok(JSON.stringify(back)===JSON.stringify(was),'and comes back whole: '+JSON.stringify(back));
    await p.reload();await ready(p);ok((await p.evaluate(()=>R.order.map(i=>R.kids[i].name))).includes('ילד ב'),'also after the page is opened again');
    await p.context().close();
  };
  /* a world that tells the shell "I am here" must already be able to answer, whichever world is first */
  const early=async()=>{
    const c=await b.newContext({viewport:PHONE,serviceWorkers:'block'}),p=await c.newPage();await p.addInitScript(()=>{if(window!==window.top)return;let h;window.__reg=[];
      Object.defineProperty(window,'HUB',{get:()=>h,set:v=>{const r=v.register;v.register=(w,a)=>{let e='';try{a.series();a.summary();if(a.catalog)a.catalog();if(a.homeworkDue)a.homeworkDue()}catch(x){e=x.message}window.__reg.push([w,e]);return r.call(v,w,a)};h=v}})});
    await p.goto(`http://localhost:${PORT}/`);await p.waitForFunction(()=>window.__reg.length===2,null,{timeout:15000});const r=await p.evaluate(()=>__reg);ok(r.every(x=>!x[1]),'each world is ready when it reports: '+JSON.stringify(r));await c.close();
  };
  /* leaving a page that listens closes the microphone, and nothing of it goes on in the background */
  const leave=async()=>{
    const c=await b.newContext({viewport:PHONE,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errs.push('leaving: '+e.message));await p.addInitScript(VOICE);
    await p.addInitScript(()=>{window.__mic=0;window.SpeechRecognition=function(){this.start=()=>{window.__mic++};this.stop=()=>{window.__mic--;setTimeout(()=>this.onend&&this.onend(),20)}}});
    await p.goto(`http://localhost:${PORT}/`);await ready(p);const start=async()=>{await p.evaluate(()=>go('#/ai/companion'));await p.waitForSelector('#cmP');await p.selectOption('#cmP',{index:1});await p.click('#cmGo');return p.evaluate(()=>__mic)};
    const on=await start();await p.selectOption('#cmP',{index:2});const other=await p.evaluate(()=>[__mic,document.querySelector('#cmC').textContent]);await p.click('#cmGo');await p.evaluate(()=>go('#/progress'));await p.waitForTimeout(700);
    const off=await p.evaluate(()=>[__mic,LISTEN.s.on,COMP.st.on]);ok(on===1&&other[0]===0&&other[1]==='0:00'&&off[0]===0&&!off[1]&&!off[2],'the microphone closes when the text or the page changes '+JSON.stringify([on,other,off]));await c.close();
  };
  const all=await Promise.allSettled([search(),settings(),bars(),keys(),undo(),early(),leave()]);all.forEach(r=>{if(r.status==='rejected')ok(false,'stopped: '+String(r.reason).slice(0,300))});
  ok(!errs.length,'no errors on the page '+errs.slice(0,3));
  await b.close();srv.close();console.log(bad?'FAILED '+bad:'PASSED');process.exit(bad?1:0);
})();
