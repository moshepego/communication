// The pictures in README.md, from the built program, with an invented child and a stand-in for the AI.
// node src/build/pictures.js      (needs Playwright, and the net for the fonts)
const http=require('http'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'../..'),OUT=ROOT+'/docs/',PORT=8141;
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':'text/html; charset=utf-8'});r.end(e?'':d)})}).listen(PORT);
const AI=()=>{
  const A=[
    ['סיפור קצר',{title:'הָרַכֶּבֶת לְסַבָּא',text:'יוֹסִי נָסַע עִם אַבָּא בָּרַכֶּבֶת. סַבָּא חִכָּה בַּתַּחֲנָה. הוּא הֵבִיא סַל עִם תַּפּוּחִים.',questions:[{q:'לְאָן נָסַע יוֹסִי?',options:['לְסַבָּא','לַחֲנוּת','לַיָּם'],answer:0},{q:'מָה הָיָה בַּסַּל?',options:['תַּפּוּחִים','סְפָרִים','כַּדּוּר'],answer:0}]}],
    ['נתח את הטעויות',{summary:'יוסי מתבלבל בעיקר בין ס לשׁ, ובאותיות סופיות בכתיבה.',patterns:[{title:'ס / שׁ',evidence:'סוס/שוש ×6',why:'כדאי לשמוע את ההבדל לפני שאומרים',world:'speak',area:'listen',mode:'pick',sound:'',level:0,view:'',confusion:'ס / שׁ'},{title:'אותיות סופיות',evidence:'שלומ במקום שלום',why:'לחזור על הכלל עם כמה מילים קצרות',world:'read',area:'',mode:'',sound:'',level:0,view:'spelling',confusion:''}]}],
    ['בנה תוכנית לאימון',{focus:'היום מתמקדים בצליל ס.',blocks:[{area:'artic',mode:'',sound:'s',level:3,why:'הצליל העיקרי'},{area:'listen',mode:'pick',sound:'',level:0,why:'שמיעה'}]}],
    ['תוכנית',{summary:'יוסי תרגל חמש פעמים השבוע. מהירות הקריאה עלתה מ־18 ל־33 מילים בדקה.',focus:['צליל ס במילים','קריאה חוזרת של קטע קצר'],items:[{area:'artic',mode:'',sound:'s',level:3,freq:5,why:'כמעט יציב, כדאי לסיים'},{area:'listen',mode:'pick',sound:'',level:0,freq:3,why:'עוזר להבדיל בין ס לשׁ'}],tip:'חמש דקות אחרי ארוחת הערב מספיקות.'}]];
  const pick=t=>{for(const [k,v] of A)if(t.includes(k))return JSON.parse(JSON.stringify(v));return {ok:true}};
  const sample=async t=>({text:JSON.stringify(pick(t))});sample.json=async t=>pick(t);sample.limits=async()=>({images:true});window.claude={use:async n=>n==='sample'?sample:null};
};
/* a quiet Hebrew voice, so that no picture shows the warning that there is none */
const VOICE=()=>{const v={lang:'he-IL',name:'x',localService:true};try{Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[v],cancel(){},pause(){},resume(){},addEventListener(){},speak(u){setTimeout(()=>u.onend&&u.onend(),50)}},configurable:true})}catch(e){}window.SpeechSynthesisUtterance=function(t){this.text=t}};
const SEED=()=>{
  if(localStorage.getItem('hub-v1'))return;const day=o=>{const d=new Date();d.setDate(d.getDate()-o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const sess=[];for(let i=0;i<16;i++)sess.push({d:day(46-i*3),ts:Date.now()-(46-i*3)*864e5,a:['words','listen','artic'][i%3],k:'',l:'',c:7,t:10,p:55+i*2,hw:''});
  const st={sess,stats:{artic:{c:51,t:64},listen:{c:38,t:60},words:{c:47,t:55},understand:{c:29,t:40}},stickers:['🚂','🐢','🌳','🚜'],artic:{s:{lvl:3,h:[{d:day(5),l:3,p:80}]}},errs:[0,1,2,3,4,5].map(i=>({d:day(i),a:'listen',m:'pick',t:'סוּס',g:'שׁוּשׁ'})),hw:{items:[{id:'h1',act:'listen',opt:{mode:'pick',n:10},freq:5,note:'',from:day(6)}],log:[],notes:[]}};
  localStorage.setItem('mb-v1',JSON.stringify({cur:'s1',order:['s1','s2'],kids:{s1:{id:'s1',name:'יוסי',ava:'🦁',age:'7',upd:1,st},s2:{id:'s2',name:'שמעון',ava:'🐻',age:'5',upd:1,st:{}}}}));
  const days={};[30,20,14,10,8,6,4,3,2,1].forEach(o=>days[day(o)]=12);
  localStorage.setItem('kk-v2',JSON.stringify({cur:'s1',order:['s1'],kids:{s1:{id:'s1',name:'יוסי',ava:'🦁',grade:'א',st:{stars:72,days,flu:{p1:[[30,18],[24,21],[18,22],[12,26],[7,29],[4,33]].map(([o,w])=>({d:day(o),w,a:95,s:80}))},
    errs:[{d:day(4),k:'syl:בָּ',v:'syllables'},{d:day(4),k:'syl:בָּ',v:'syllables'},{d:day(4),k:'w:שֻׁלְחָן',v:'words'},{d:day(4),k:'spw',w:'שָׁלוֹם',g:'שלומ',e:[['ם','מ','final']]}]}}}}));
};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async(w,h,opt)=>{const c=await b.newContext(Object.assign({viewport:{width:w,height:h},deviceScaleFactor:2,serviceWorkers:'block',colorScheme:'light'},opt||{}));const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
    await p.addInitScript(AI);await p.addInitScript(VOICE);await p.addInitScript(SEED);await p.goto(`http://localhost:${PORT}/`);await p.waitForFunction(()=>typeof W!=='undefined'&&W.speak.api&&W.read.api,null,{timeout:20000});await p.evaluate(()=>{xk().met=1;xk().goal=45;saveX();paint(true)});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(700);return p};
  const to=async(p,h)=>{await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(700)},shot=(p,n,o)=>p.screenshot(Object.assign({path:OUT+n+'.png'},o||{}));
  const done=p=>p.context().close();
  await Promise.all([
    (async()=>{const p=await open(1280,800);await shot(p,'home');await to(p,'#/speak');await shot(p,'speak');await to(p,'#/read');await shot(p,'read');await to(p,'#/');await p.fill('#fQ','סיפור');await p.waitForTimeout(250);await shot(p,'search');await done(p)})(),
    (async()=>{const p=await open(1180,800);await p.locator('.today').screenshot({path:OUT+'today.png'});await to(p,'#/progress');await p.locator('.card',{has:p.locator('#wpm')}).last().screenshot({path:OUT+'progress.png'});await done(p)})(),
    (async()=>{const p=await open(390,844,{isMobile:true,hasTouch:true});await p.evaluate(()=>kidStart('solo'));await p.waitForTimeout(600);await shot(p,'kid-home');await p.click('.kgo');await p.waitForTimeout(600);await shot(p,'kid-how');await p.evaluate(()=>{KID.step=-1;const T=todayOf();T.active=true;T.cur=0;saveX();W.speak.api.start('words',{mode:'point',n:8});go('#/speak')});await p.waitForTimeout(700);await shot(p,'kid-play');await done(p)})(),
    (async()=>{const p=await open(390,844,{isMobile:true,hasTouch:true});await shot(p,'mobile');await p.evaluate(()=>{setUI({theme:'dark'});W.speak.api.start('artic',{snd:'s',lvl:3,n:6})});await to(p,'#/speak');await shot(p,'mobile-dark');await done(p)})(),
    (async()=>{const p=await open(1280,900);await to(p,'#/ai/gen');await p.click('#gK button[data-v=story]');await p.click('#gGo');await p.waitForTimeout(500);await shot(p,'ai-gen');await to(p,'#/ai/errors');await p.click('#eGo');await p.waitForTimeout(500);await shot(p,'ai-errors');await done(p)})(),
    (async()=>{const p=await open(1280,900);await to(p,'#/ai/aac');await p.click('#aaG .acell >> nth=0');await p.click('#aaG .acell >> nth=1');await p.waitForTimeout(200);await shot(p,'ai-aac');await to(p,'#/ai/coach');await p.click('#coAI');await p.waitForTimeout(400);await p.click('#coGo');await p.waitForTimeout(900);await p.evaluate(()=>HUB.event('session',{world:'speak',act:'artic',pct:92}));await p.waitForTimeout(5200);await shot(p,'ai-coach');await done(p)})()]);
  await b.close();srv.close();console.log(errs.length?errs:'pictures are ready');process.exit(errs.length?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
