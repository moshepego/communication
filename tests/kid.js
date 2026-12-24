// The child's screen and moving on in a plan: the way in and out, what a child alone gets,
// that every exercise there needs no adult, and that each one can really be finished. node tests/kid.js
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),PORT=8139;let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad++};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':/html$/.test(p)?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':d)})}).listen(PORT);
const VOICE=`(()=>{const v={lang:'he-IL',name:'test',localService:true};Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[v],cancel(){},pause(){},resume(){},speaking:false,addEventListener(){},speak(u){(window.top.__said=window.top.__said||[]).push(u.text);setTimeout(()=>u.onend&&u.onend(),20)}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t}})()`;
const PHONE={width:390,height:844},SMALL={width:360,height:640},DESKTOP={width:1280,height:800};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const ready=async p=>{await p.waitForFunction(()=>typeof W!=='undefined'&&W.speak.api&&W.read.api,null,{timeout:15000})};
  const open=async(vp,grade,mute)=>{const c=await b.newContext({viewport:vp,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));if(!mute)await p.addInitScript(VOICE);
    await p.goto(`http://localhost:${PORT}/`);await ready(p);await p.evaluate(g=>{xk().met=1;if(g)R.kids[R.cur].grade=g;saveX();paint(true)},grade);return p};
  const world=async(p,w)=>{const h=await p.evaluateHandle(w=>W[w].frame,w);return h.asElement().contentFrame()};
  const wait=(p,ms)=>p.waitForTimeout(ms);
  const seen=async(p,s)=>p.isVisible(s);

  /* in, the lock, and out */
  const lock=async()=>{
    const p=await open(PHONE);await p.evaluate(()=>{location.hash='#/today'});await wait(p,150);
    await p.evaluate(()=>{location.hash='#/hand'});await p.waitForSelector('[data-kid=solo]:not([disabled])');ok(await p.locator('#hdS .hlist li').count()===3,'the adult sees the three exercises before giving the phone');ok(!await p.locator('#hdV').count(),'with a Hebrew voice there is no warning');
    await p.click('[data-kid=solo]');await wait(p,250);ok(p.url().endsWith('#/kid')&&!await seen(p,'.top')&&!await seen(p,'#todayBar'),'the child sees no menus');
    ok(await p.locator('.kstep').count()===3&&await p.locator('.kstep.now').count()===1,'three steps, and the first is marked');
    for(const h of ['#/','#/settings','#/ai/chat','#/progress','#/kids','#/speak','#/read','#/hand']){await p.evaluate(h=>{location.hash=h},h);await wait(p,60);if(!p.url().endsWith('#/kid')){ok(false,'locked: '+h+' '+p.url());break}}
    ok(p.url().endsWith('#/kid'),'the other pages are closed');
    await p.keyboard.press('Control+k');await wait(p,100);ok(p.url().endsWith('#/kid')&&!await seen(p,'#fQ'),'the search key too');
    await p.reload();await ready(p);await wait(p,300);ok(p.url().endsWith('#/kid')&&await seen(p,'.kgo'),'opening the program again stays on the child\'s screen');
    await p.click('#kOut');await p.fill('#kA','1');await p.click('#kF [type=submit]');ok(await seen(p,'#kF')&&(await p.textContent('#kE')).length>3,'a wrong sum does not open');
    await p.click('#kNo');ok(await seen(p,'.kgo')&&!await seen(p,'#kF'),'back to the practice');
    await p.click('#kOut');const [x,y]=(await p.textContent('#kF .label')).match(/\d+/g).map(Number);await p.fill('#kA',String(x+y));await p.keyboard.press('Enter');await wait(p,200);
    ok(p.url().endsWith('#/')&&await seen(p,'.top'),'the right sum opens the full program');ok(await p.evaluate(()=>!document.documentElement.dataset.kid&&!W.speak.frame.contentDocument.documentElement.dataset.kid&&!W.read.frame.contentDocument.documentElement.dataset.kid),'in all three pages');
    await p.context().close();
  };

  /* everything the child reads or hears is pointed, and nothing is missing */
  const words=async()=>{
    const p=await open(PHONE);const r=await p.evaluate(()=>{
      const nik=t=>t.split(/[\s,.:!?]+/).filter(w=>/[א-ת]{2}/.test(w)).every(w=>/[\u05b0-\u05bc\u05c1\u05c2]/.test(w)),bad=[];
      Object.entries(KIDT).forEach(([w,m])=>Object.entries(m).forEach(([k,x])=>{if(!nik(x[1]))bad.push(w+':'+k)}));Object.entries(KIDHOW).forEach(([k,x])=>{if(!nik(x))bad.push(k)});KIDN.forEach(x=>{if(!nik(x))bad.push(x)});
      const c=W.speak.api.catalog(),miss=[];Object.entries(SOLO).forEach(([a,l])=>l.forEach(m=>{const id=m.replace('*','');if(!KIDHOW[a+':'+id])miss.push(a+':'+id);if(!(c.modes[a]||[]).some(x=>x.id===id))miss.push('no exercise '+a+':'+id);if(!KIDT.speak[a])miss.push('no name '+a)}));
      SOLO_READ.forEach(v=>{if(!KIDHOW['read:'+v]||!KIDT.read[v]||!W.read.api.views[v])miss.push('read:'+v)});return {bad,miss}});
    ok(!r.bad.length,'all the child\'s texts have nikud '+r.bad);ok(!r.miss.length,'every exercise there has a name and an explanation '+r.miss);
    const plan=async g=>{const q=await open(PHONE,g);const l=await q.evaluate(()=>{const M=soloMenu(R.cur);return {star:M.speak.filter(s=>SOLO[s.act].includes(s.opt.mode+'*')).length,read:M.read.length,n:M.speak.length,p:buildSolo(R.cur).steps.length}});await q.context().close();return l};
    const [gan,big]=await Promise.all([plan('גן'),plan('ה')]);ok(!gan.star&&!gan.read&&gan.n>=9&&gan.p===3,'a child who does not read gets no written answers '+JSON.stringify(gan));ok(big.star>3&&big.read===5&&big.p===3,'a child who reads gets them too '+JSON.stringify(big));
    await p.context().close();
  };

  /* every exercise for a child alone: no buttons for an adult to judge, and answering really brings the end */
  const solve=async(s,limit)=>{ /* answers like a child who tries everything */
    for(let k=0;k<limit;k++){if(await s.locator('#again').count())return true;
      const did=await s.evaluate(()=>{const v=x=>x&&x.offsetParent&&!x.disabled,q=t=>[...document.querySelectorAll(t)].filter(v);
        const go=q('#stage button').find(x=>/^(מתחילים|שמיעה|שמיעת הסיפור|לשאלות|שמיעת ההוראה|בדיקה|הבא|הלאה|המשך)/.test(x.textContent.replace(/[\ue000-\uf8ff\u05b0-\u05c2]/g,'').trim())&&!x.dataset.used);
        const o=q('#stage .opt,#stage .box,#oT .tl');const w=q('#stage .slot.w');if(w.length){w.forEach(x=>x.click());return 1}if(o.length){o[Math.floor(Math.random()*o.length)].click();if(go&&/בדיקה|הבא|הלאה/.test(go.textContent))go.click();return 1}if(go){if(!/בדיקה|הבא/.test(go.textContent))go.dataset.used=1;go.click();return 1}return 0});
      await s.waitForTimeout(did?60:120)}
    return await s.locator('#again').count()>0};
  const each=async(part,of)=>{
    const p=await open(PHONE,'ה');await p.evaluate(()=>{setUI({kid:'solo'})});const s=await world(p,'speak');
    const l=(await p.evaluate(()=>Object.entries(SOLO).flatMap(([a,m])=>m.map(x=>[a,x.replace('*','')])))).filter((x,i)=>i%of===part),marks=[],stuck=[],adult=[];
    await p.evaluate(()=>{const T=todayOf();T.active=true;T.cur=0;saveX();location.hash='#/speak'});await wait(p,150);
    for(const [a,m] of l){await p.evaluate(([a,m])=>W.speak.api.start(a,{mode:m,n:2,lv:1}),[a,m]);await wait(p,250);
      const r=await s.evaluate(()=>({m:[...document.querySelectorAll('#stage .marks button')].filter(x=>x.offsetParent).length,d:[...document.querySelectorAll('#stage details.adult,.side')].filter(x=>x.offsetParent).length}));if(r.m)marks.push(a+':'+m);if(r.d)adult.push(a+':'+m);
      if(!/^(opp|syn)$/.test(m)&&!await solve(s,140))stuck.push(a+':'+m);
      if((await s.evaluate(()=>[...document.querySelectorAll('#stage .marks button')].some(x=>x.offsetParent))))marks.push(a+':'+m+' later')}
    ok(!marks.length,l.length+' exercises for a child alone: no adult has to judge '+marks);ok(!adult.length,'and nothing written for an adult '+adult);ok(!stuck.length,'and each one comes to its end '+stuck);await p.context().close();
  };

  /* a whole practice by the child: explain, do, next, one more, finished */
  const flow=async()=>{
    const p=await open(PHONE,'ב');await p.evaluate(()=>{kidStart('solo')});await wait(p,200);
    await p.evaluate(()=>{const T=todayOf();T.active=true;T.steps=[{w:'speak',ic:'',t:'א',why:'',act:'words',opt:{mode:'point',n:2}},{w:'read',ic:'',t:'ב',why:'',view:'words',need:2,got:0}];saveX();paint(true)});
    await p.click('.kgo');await wait(p,500);ok(await seen(p,'#kGo')&&(await p.evaluate(()=>window.__said||[])).some(t=>/מַקְשִׁיבִים/.test(t)),'before the exercise the narrator says what to do');
    await p.click('#kGo');await wait(p,300);const s=await world(p,'speak');ok(await s.isVisible('#stage .opt'),'the exercise opens');
    await s.click('#sBack');await wait(p,150);ok(p.url().endsWith('#/kid')&&await seen(p,'.kpath'),'the X goes back to the child\'s own page');
    await p.click('.kgo');await wait(p,100);await p.click('#kGo');await wait(p,200);ok(await solve(s,120),'the child finishes');await wait(p,200);
    ok(await s.isVisible('#nextS')&&!/%/.test(await s.textContent('#stage'))&&!await s.locator('.hardl').count(),'at the end: next, and no percent');
    ok(await p.evaluate(()=>todayOf().steps[0].done),'the step is marked by itself');await s.click('#nextS');await wait(p,200);ok(await seen(p,'#kGo'),'next leads to the next explanation');
    await p.click('#kGo');await wait(p,300);const r=await world(p,'read');ok(await r.isVisible('#stage .opt')&&!await r.isVisible('.side'),'the reading exercise opens with no menu');
    const cover=await r.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tb')));ok(cover>40,'and there is room under it for the bar: '+cover);
    for(let k=0;k<60&&!await p.evaluate(()=>todayOf().steps[1].done);k++){await r.evaluate(()=>{const n=[...document.querySelectorAll('#stage .btn.primary')].find(x=>/הבאה/.test(x.textContent));if(n)return n.click();const o=[...document.querySelectorAll('#stage .opt')].filter(x=>!x.disabled);if(o.length)o[0].click()});await wait(p,60)}
    ok(await p.evaluate(()=>todayOf().steps[1].done),'stars finish the reading step');await p.click('#todayBar [data-nx]');await wait(p,200);ok(p.url().endsWith('#/kid')&&await p.locator('.kstep.done').count()===2&&await seen(p,'#kMore'),'all done, and one more is offered');
    ok((await p.textContent('.kstk')).includes('1'),'the sticker is shown');const msg=async()=>{await wait(p,350);return p.evaluate(()=>{const t=document.querySelector('#toast'),r=t.getBoundingClientRect(),g=document.querySelector('.kgo').getBoundingClientRect();return {on:t.classList.contains('show'),h:r.height,free:r.bottom<=g.top}})};ok(!(await msg()).on,'no message over the child\'s page');await p.evaluate(()=>{toast('הודעה ארוכה לבדיקה, שתופסת יותר משורה אחת בטלפון קטן של ילד')});const m=await msg();ok(m.on&&m.h>20&&m.h<130&&m.free,'and one that must come is small, at the top '+JSON.stringify(m));await p.click('#kMore');await wait(p,200);ok(await seen(p,'#kGo')&&await p.evaluate(()=>todayOf().steps.length)===3,'one more exercise');
    const kept=await p.evaluate(()=>{const T=xk();kidEnd();return {solo:T.solo.steps.length,today:!!todayOf()&&todayOf()!==T.solo}});ok(kept.solo===3&&kept.today,'the practice alone is kept apart from today\'s practice');await p.context().close();
  };

  /* with an adult, in the usual program: the end of an exercise leads to the next step */
  const next=async()=>{
    const p=await open(PHONE,'ב');await p.evaluate(()=>{const T=todayOf();T.active=true;T.steps=[{w:'speak',ic:'',t:'א',why:'',act:'words',opt:{mode:'point',n:2}},{w:'speak',ic:'',t:'שלב שני',why:'',act:'social',opt:{mode:'feel',n:2}}];saveX();startStep(0)});await wait(p,300);
    const s=await world(p,'speak');ok(!await seen(p,'#todayBar'),'the bar of today does not cover an exercise');await solve(s,120);await wait(p,200);ok(/שלב שני/.test(await s.textContent('.nxs')),'the end offers the next step by its name');
    await p.keyboard.press('Enter');await wait(p,300);ok(await p.evaluate(()=>todayOf().cur)===1,'Enter goes on to it');await solve(s,120);await wait(p,200);ok(/סיימתם/.test(await s.textContent('#nextS')),'and at the last one, that today is finished');
    await s.click('#nextS');await wait(p,200);ok(p.url().endsWith('#/'),'home');
    await p.evaluate(()=>W.speak.api.start('social',{mode:'feel',n:1}));await p.evaluate(()=>{location.hash='#/speak'});await wait(p,200);const T=await p.evaluate(()=>todayOf().active);await solve(s,80);await wait(p,150);ok(T||!await s.locator('#nextS').count(),'an exercise outside the plan ends as before');await p.context().close();
  };

  /* what the child touches is on the screen, also on a small phone */
  const fit=async()=>{
    {const p=await open(PHONE,'ב',true);await p.evaluate(()=>{location.hash='#/hand'});await p.waitForSelector('#hdV');ok(true,'a device with no Hebrew voice: the adult is told before giving it to the child');await p.evaluate(()=>kidStart('solo'));await wait(p,150);await p.click('.kgo');await wait(p,600);ok(!await p.evaluate(()=>document.querySelector('#toast').classList.contains('show')),'and the child is not shown a message for adults');await p.context().close()}
    for(const [vp,n] of [[SMALL,'small phone'],[DESKTOP,'computer']]){const p=await open(vp,'ב');await p.evaluate(()=>kidStart('solo'));await wait(p,250);const box=s=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth},s);
      ok(await box('.kgo')&&await box('.kstep.now'),n+': start is on the screen');await p.click('.kgo');await wait(p,150);ok(await box('#kGo')&&await box('.khow'),n+': the explanation and its button too');ok(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),n+': nothing runs off');await p.context().close()}
    const p=await open(PHONE);await p.evaluate(()=>{location.hash='#/speak';W.speak.api.start('listen',{mode:'same',n:1})});const s=await world(p,'speak');await wait(p,200);await s.evaluate(()=>{logMiss({label:'שונות',hard:'גַּן – גַּל'},{label:'אותו דבר'})});await solve(s,60);await wait(p,100);ok(/גַּן – גַּל/.test(await s.textContent('.hardl')),'"same or different" shows the two words, not the answer');
    /* quick fingers: a tap after the last right picture does nothing */
    await p.evaluate(()=>W.speak.api.start('listen',{mode:'memory',n:2}));await wait(p,150);await p.evaluate(()=>{window.__said=[]});await s.click('#mGo');await s.waitForSelector('#mG:not([hidden])');
    const heard=await p.evaluate(()=>window.__said);await s.evaluate(l=>{const all=[...document.querySelectorAll('#mG .opt')];l.forEach(w=>all.find(x=>x.getAttribute('aria-label')===w).click());all.find(x=>!x.disabled).click()},heard);
    ok(heard.length>1&&/ok/.test(await s.getAttribute('#mFb','class'))&&!await s.locator('#mG .wrong').count(),'a tap after the last right picture changes nothing');await p.context().close();
  };

  await Promise.all([lock(),words(),each(0,3),each(1,3),each(2,3),flow(),next(),fit()].map(x=>x.catch(e=>ok(false,e.message.slice(0,400)))));
  ok(!errs.length,'no script errors '+errs.join(' | '));await b.close();srv.close();console.log(bad?`\n${bad} FAILED`:'\nPASSED');process.exit(bad?1:0);
})();
