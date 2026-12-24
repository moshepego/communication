// The progress is kept safe: a full storage is told and the backup has everything, a reminder to keep a file, two open windows,
// a new day, and what a child alone sees at the end of a story. node tests/keep.js
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),PORT=8143;let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad++};
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':/html$/.test(p)?'text/html; charset=utf-8':'application/octet-stream'});r.end(e?'':d)})}).listen(PORT);
const VOICE=`(()=>{const v={lang:'he-IL',name:'test',localService:true};window.__said=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[v],cancel(){},speaking:false,addEventListener(){},speak(u){(window.top.__said||window.__said).push(u.text);setTimeout(()=>u.onend&&u.onend(),5)}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t}})()`;
/* storage that can be filled in the middle: top.__full=true, and every save fails */
const FULL=`(()=>{const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){let f=false;try{f=window.top.__full}catch(e){}if(f)throw new DOMException('full','QuotaExceededError');return s.call(this,k,v)}})()`;
(async()=>{
  const b=await chromium.launch(),errs=[];
  const ready=p=>p.waitForFunction(()=>typeof W!=='undefined'&&W.speak.api&&W.read.api,null,{timeout:15000});
  const page=async(c)=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${PORT}/`);await ready(p);await p.evaluate(()=>{if(xk().met)return;xk().met=1;saveX();paint(true)});return p};
  const ctx=async()=>{const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c.addInitScript(VOICE);await c.addInitScript(FULL);return c};
  /* practice on n different days, put straight into the speech world's own store */
  const practise=(p,n)=>p.evaluate(n=>{const st=JSON.parse(localStorage.getItem('mb-v1')),k=st.kids[st.cur];for(let i=1;i<=n;i++){const d=new Date();d.setDate(d.getDate()-i);k.st.sess.push({d:dkey(d),a:'words',l:'x',p:80,t:Date.now()})}localStorage.setItem('mb-v1',JSON.stringify(st))},n).then(()=>p.reload()).then(()=>ready(p)).then(()=>p.waitForTimeout(200));
  const hide=(p,h)=>p.evaluate(h=>{Object.defineProperty(document,'hidden',{value:h,configurable:true});document.dispatchEvent(new Event('visibilitychange'))},h);
  const file=async(p,sel)=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(sel)]);return JSON.parse(fs.readFileSync(await d.path(),'utf8'))};

  const full=async()=>{
    const c=await ctx(),p=await page(c);ok(!await p.$('#keepC'),'nothing about saving on a usual day');
    await p.evaluate(()=>{window.__full=true;addKid({name:'דוד',age:'6'});rosterChanged()});await p.waitForTimeout(150);
    ok(await p.isVisible('.keepc.bad')&&(await p.textContent('#toast')).includes('לא נשמרת'),'a full storage: the adult is told');
    ok(!await p.evaluate(()=>localStorage.getItem('hub-v1').includes('דוד')),'and it was really not saved');
    const f=await file(p,'#kpSave');ok(f.data['hub-v1'].includes('דוד')&&!!f.data['mb-v1'],'the backup file has also what was not saved');ok(await p.isVisible('.keepc.bad'),'the warning stays');
    await p.click('#kpTry');await p.waitForTimeout(100);ok(await p.isVisible('.keepc.bad'),'trying again with no room: still a warning');
    await p.evaluate(()=>{window.__full=false});await p.click('#kpTry');await p.waitForTimeout(150);ok(!await p.$('#keepC')&&await p.evaluate(()=>localStorage.getItem('hub-v1').includes('דוד')),'with room again: saved, and the warning is gone');
    await p.evaluate(()=>{setUI({kid:'solo'});window.__full=true;saveX();document.querySelector('#toast').classList.remove('show')});await p.evaluate(()=>{KEEP.told=0;saveX()});ok(!await p.evaluate(()=>document.querySelector('#toast').classList.contains('show')),'a child alone is not troubled with it');await c.close();
  };
  const remind=async()=>{
    const c=await ctx(),p=await page(c);await practise(p,7);ok(!await p.$('#keepC'),'7 days of practice: no reminder yet');await practise(p,9);
    ok(await p.isVisible('#keepC')&&/9 ימי תרגול/.test(await p.textContent('#keepC')),'9 days that are only here: a reminder to keep a file');
    await p.click('#kpX');ok(!await p.$('#keepC'),'"not now" closes it');await p.reload();await ready(p);await p.waitForTimeout(200);ok(!await p.$('#keepC'),'and it does not come back at once');
    await p.evaluate(()=>{bkMark({later:'2020-01-01'});paint()});const f=await file(p,'#kpSave');ok(f.app==='medabrim-korim'&&!await p.$('#keepC'),'saving the file closes the reminder');
    await p.evaluate(()=>{location.hash='#/kids/backup'});await p.waitForTimeout(300);ok(/הגיבוי האחרון: היום/.test(await p.textContent('#bkWhen')),'the children page says when the last backup was');
    const at=await p.evaluate(()=>{const r=document.querySelector('#bkSave').getBoundingClientRect();return r.top>0&&r.bottom<innerHeight});ok(at&&p.url().endsWith('#/kids'),'the way to the backup opens the page at the backup');
    await p.evaluate(()=>{const d=new Date();d.setDate(d.getDate()-40);bkMark({at:dkey(d)});location.hash='#/'});await p.waitForTimeout(150);ok(/מאז הגיבוי האחרון נוספו 9/.test(await p.textContent('#keepC')),'later, a reminder about what was added since');await c.close();
  };
  const windows=async()=>{
    const c=await ctx(),a=await page(c),z=await page(c);await hide(a,true);await z.evaluate(()=>{addKid({name:'משה',age:'7'});rosterChanged()});await z.waitForTimeout(100);
    await Promise.all([a.waitForEvent('load'),hide(a,false)]);await ready(a);ok(await a.evaluate(()=>R.order.some(id=>R.kids[id].name==='משה')),'two windows: going back to the first loads what the second saved');
    await a.evaluate(()=>{location.hash='#/speak'});await a.waitForTimeout(100);await hide(a,true);await z.evaluate(()=>{addKid({name:'שמואל',age:'7'});rosterChanged()});await z.waitForTimeout(100);await hide(a,false);
    ok(await a.isVisible('#other')&&a.url().endsWith('#/speak'),'in the middle of practice it asks first');await Promise.all([a.waitForEvent('load'),a.click('#other button')]);await ready(a);ok(await a.evaluate(()=>R.order.length===3),'and then loads it');
    let loads=0;a.on('load',()=>loads++);await a.evaluate(()=>{location.hash='#/';saveX()});await hide(a,true);await hide(a,false);await a.waitForTimeout(200);ok(!loads&&!await a.$('#other'),'one window that saved by itself: nothing happens');await c.close();
  };
  const day=async()=>{
    const c=await ctx(),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.install({time:new Date('2027-01-05T23:50:00')});await p.goto(`http://localhost:${PORT}/`);await p.clock.runFor(3000);await ready(p);await p.evaluate(()=>{xk().met=1;saveX();paint(true)});
    const d1=await p.evaluate(()=>[document.querySelector('.hero .date').textContent,todayOf().date]);await hide(p,true);await p.clock.setFixedTime(new Date('2027-01-06T07:10:00'));await hide(p,false);
    const d2=await p.evaluate(()=>[document.querySelector('.hero .date').textContent,todayOf().date]);ok(d1[0]!==d2[0]&&d2[1]==='2027-01-06','left open for the night: in the morning there is a new day and a new plan');await c.close();
  };
  const story=async()=>{
    const c=await ctx(),p=await page(c);await p.evaluate(()=>{setUI({kid:'solo'});xk().solo={date:dkey(),steps:[{w:'read',ic:'',t:'x',why:'',view:'language',need:8,got:0}],cur:-1,active:true};kidOpen(0)});await p.waitForTimeout(150);await p.click('#kGo');await p.waitForTimeout(500);
    const f=await(await p.evaluateHandle(()=>W.read.frame)).asElement().contentFrame();let n=0;
    for(;n<2;n++){await f.click('#lsGo');for(let i=0;i<9;i++){if(await f.$('.lopt:not([disabled])')===null)break;for(let j=0;j<4;j++){const o=await f.$('.lopt:not([disabled])');if(!o)break;await o.click()}await p.waitForTimeout(1500)}
      if(!n)ok(!/מתוך|בקשו מהילד/.test(await f.textContent('#lsQ'))&&/נִגְמַר הַסִּפּוּר/.test(await f.textContent('#lsQ')),'a child alone: the end of a story has no marks and no notes to the adult');
      await p.waitForTimeout(120);if(await f.$('#kidNext'))break;await f.click('#lsQ .btn.primary')}
    ok(n===1&&await p.evaluate(()=>xk().solo.steps[0].done===true),'two stories finish the step, also with mistakes');
    await f.click('#kidNext');await p.waitForTimeout(150);ok(p.url().endsWith('#/kid'),'and the big button goes on');await c.close();
  };
  await Promise.all([full,remind,windows,day,story].map(f=>f().catch(e=>ok(false,f.name+': '+e.message.slice(0,300)))));
  ok(!errs.length,'no script errors '+errs.slice(0,3).join(' | '));await b.close();srv.close();console.log(bad?`\n${bad} FAILED`:'\nPASSED');process.exit(bad?1:0);
})();
