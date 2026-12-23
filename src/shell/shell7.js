
/* ============================================================
   What the child needs: a few questions when the program is new,
   and from then on the daily plan follows the answers.
   Saved in xk(id).needs = {l:[need ids], snd:[sound ids]}
   ============================================================ */
const ASKS=[
  /* w: world. a: practice area in the speech world, v: page in the reading world */
  {id:'sound',w:'speak',ic:'⟦record_voice_over⟧',t:'צלילים שלא יוצאים נכון',a:'artic'},
  {id:'hear',w:'speak',ic:'⟦hearing⟧',t:'מחליף צלילים דומים',a:'listen'},
  {id:'words',w:'speak',ic:'⟦shopping_basket⟧',t:'חסרות לו מילים',a:'words'},
  {id:'sent',w:'speak',ic:'⟦view_module⟧',t:'משפטים קצרים או לא נכונים',a:'grammar'},
  {id:'und',w:'speak',ic:'⟦lightbulb⟧',t:'לא תמיד מבין מה אומרים לו',a:'understand'},
  {id:'tell',w:'speak',ic:'⟦auto_stories⟧',t:'קשה לו לספר מה קרה',a:'story'},
  {id:'flow',w:'speak',ic:'⟦waves⟧',t:'גמגום או דיבור מהיר מאוד',a:'fluency'},
  {id:'talk',w:'speak',ic:'⟦handshake⟧',t:'שיחה עם חברים',a:'social'},
  {id:'start',w:'read',ic:'⟦spellcheck⟧',t:'עוד לא קורא, או רק מתחיל',v:'teach'},
  {id:'mix',w:'read',ic:'⟦troubleshoot⟧',t:'מתבלבל באותיות ובניקוד',v:'syllables'},
  {id:'slow',w:'read',ic:'⟦speed⟧',t:'קורא נכון, אבל לאט',v:'fluency'},
  {id:'spell',w:'read',ic:'⟦edit⟧',t:'שגיאות כתיב',v:'spelling'},
  {id:'gem',w:'read',ic:'⟦history_edu⟧',t:'ארמית לגמרא',v:'aramaic'}
];
const GRADES=['גן','א','ב','ג','ד','ה','ו','ז','ח'];
const needOf=i=>ASKS.find(n=>n.id===i);
function needsOf(id){const n=X.kids[id]&&X.kids[id].needs;return n&&Array.isArray(n.l)?{l:n.l.filter(needOf),snd:Array.isArray(n.snd)?n.snd:[]}:{l:[],snd:[]}}
/* a child from the third grade up, or from the age of nine, is past learning the letters, unless the adult said otherwise */
function pastStart(id){const k=R.kids[id]||{};return k.grade?GRADES.indexOf(k.grade)>=3:Number(k.age)>=9}
function needsLine(){const n=needsOf(R.cur);return n.l.length?'מה שההורה או המלמד ביקשו לחזק: '+n.l.map(i=>needOf(i).t).join(', ')+'.':''}

/* one speech step for a need */
function needSpeak(n,D,cat,day){
  const why='ביקשתם לחזק: '+n.t;
  if(n.id==='sound'){
    const st=cat.sounds.map(s=>soundState(s.id,s.name,D)),want=needsOf(D.id).snd,open=st.filter(s=>s.s!=='ok');
    const pool=open.filter(s=>want.includes(s.id)).length?open.filter(s=>want.includes(s.id)):open.filter(s=>s.s==='on'||s.s==='no');
    if(!pool.length)return D.s&&D.s.probe?null:{w:'speak',ic:'⟦record_voice_over⟧',t:'סקירת צלילים',why:'כדי לדעת מאיזה צליל להתחיל',open:'probe'};
    /* the sound already in progress comes first, so a child finishes one before starting another */
    const s=pool.sort((a,b)=>b.lvl-a.lvl)[0];
    return {w:'speak',ic:'⟦record_voice_over⟧',t:'היגוי: '+s.name,why:s.lvl?'ממשיכים מהשלב שהגיעו אליו':why,act:'artic',opt:{snd:s.id,lvl:Math.min(7,s.lvl||1),n:10}};
  }
  const ms=cat.modes[n.a];if(!ms||!ms.length)return null;
  const m=ms[day%ms.length],opt={mode:m.id,n:10};if(n.a==='understand')opt.lv=1;
  return {w:'speak',ic:'⟦record_voice_over⟧',t:((cat.areas.find(a=>a.id===n.a)||{}).t||'')+': '+m.t,why,act:n.a,opt};
}
/* the needs take turns: a different one leads each day, and all of them come round */
const turns=(list,day)=>list.length?list.map((x,i)=>list[(day+i)%list.length]):[];
function needSteps(id,D,cat,rv,taken){
  const l=needsOf(id).l.map(needOf),day=dayNo(),sp=turns(l.filter(n=>n.w==='speak'),day),rd=turns(l.filter(n=>n.w==='read'),day),out=[];
  if(!l.length)return null;D.id=id;
  const room=sp.length?(sp.length>1||!rd.length?2:1)-taken.length:0;/* homework counts as speech practice */
  for(let r=0;r<3&&cat&&sp.length;r++)for(const n of sp){
    if(out.length>=room)break;
    const s=needSpeak(n,D,cat,day+r);if(s&&![...taken,...out].some(x=>x.t===s.t||(s.act==='artic'&&x.act==='artic')))out.push(s)}
  rd.slice(0,sp.length||taken.length?1:2).forEach(n=>{
    if(!rv[n.v])return;const L=D.learned;
    if(n.v==='teach'&&L&&L.all)return out.push({w:'read',ic:'⟦menu_book⟧',t:rv.fluency+': קוראים קטע',why:'סיימתם את לימוד הקריאה. עכשיו שטף',view:'fluency',need:10,got:0});
    out.push({w:'read',ic:'⟦menu_book⟧',t:n.v==='teach'?teachTitle(L):rv[n.v]+(n.v==='fluency'?': קוראים קטע':''),why:n.v==='fluency'?'אפשר לבחור "יחד עם הקריין"':'ביקשתם לחזק: '+n.t,view:n.v,need:10,got:0})});
  return out;
}
const teachTitle=L=>!L||!L.started?'לימוד קריאה: מתחילים':`לימוד קריאה: שיעור ${Math.min(L.lessons,L.lesson+1)}`;

/* ---------- the questions themselves: used in the first meeting and in the child's details ---------- */
function needsHTML(){
  const grp=(w,t)=>`<div class="ngrp"><span class="small muted">${t}</span><div class="chips2">${ASKS.filter(n=>n.w===w).map(n=>`<button type="button" class="chip" data-need="${n.id}" aria-pressed="false">${n.ic} ${n.t}</button>`).join('')}</div></div>`;
  return `<div class="field"><span class="label">מה כדאי לחזק? <span class="small muted">(אפשר לבחור כמה)</span></span>${grp('speak','דיבור ושפה')}
    <div class="ngrp nsnd" data-snds hidden><span class="small muted">אילו צלילים? אם לא בטוחים, לא מסמנים, והתוכנה תתחיל בסקירה קצרה</span><div class="chips2"></div></div>${grp('read','קריאה וכתיבה')}</div>`;
}
function needsBind(box,v,ch){
  const sb=$('[data-snds]',box),sl=$('.chips2',sb),sp=W.speak.api,snds=sp?sp.catalog().sounds:[];
  sl.innerHTML=snds.map(s=>`<button type="button" class="chip" data-snd="${esc(s.id)}" aria-pressed="false">${esc(s.name)}</button>`).join('');
  const flip=(a,x)=>{const i=a.indexOf(x);if(i<0)a.push(x);else a.splice(i,1)};
  const draw=()=>{$$('[data-need]',box).forEach(b=>b.setAttribute('aria-pressed',String(v.l.includes(b.dataset.need))));$$('[data-snd]',box).forEach(b=>b.setAttribute('aria-pressed',String(v.snd.includes(b.dataset.snd))));sb.hidden=!v.l.includes('sound')||!snds.length};
  $$('[data-need]',box).forEach(b=>b.onclick=()=>{flip(v.l,b.dataset.need);draw();ch&&ch()});$$('[data-snd]',box).forEach(b=>b.onclick=()=>{flip(v.snd,b.dataset.snd);draw();ch&&ch()});draw();
}
/* new answers make a new plan, unless today's practice has already started */
function saveNeeds(id,v){
  const x=xk(id),was=JSON.stringify(x.needs||null);x.needs={l:ASKS.map(n=>n.id).filter(i=>v.l.includes(i)),snd:v.l.includes('sound')?v.snd.slice():[]};
  const T=x.today;if(was!==JSON.stringify(x.needs)&&T&&!T.steps.some(s=>s.done||s.got))x.today=null;saveX(id);
}

/* ---------- the first meeting: on the home page, while the list still holds only the stand-in child ---------- */
const MEET={id:'',v:null,touched:false};
function meetOpen(){
  const k=curKid();if(!k||!k.auto||xk().met||R.order.length>1||(IN_CLAUDE&&!CLOUD.done))return false;
  const sp=sumOf('speak'),rd=sumOf('read');return !(sp&&sp.sessions)&&!(rd&&rd.stars);
}
function meetHTML(){
  return `<section class="card stack meet" id="meet" aria-labelledby="mtT"><h2 id="mtT">ברוכים הבאים! נכיר את הילד</h2>
    <p class="muted" style="margin:0">חצי דקה, והתוכנה תבנה תרגול יומי שמתאים בדיוק לו. אפשר לשנות הכול אחר כך.</p>
    <div class="row" style="align-items:flex-end"><label class="field" style="flex:3 1 260px"><span class="label">איך קוראים לו?</span><input type="text" id="mN" maxlength="40" autocomplete="off"></label>
      <label class="field" style="flex:1 1 100px"><span class="label">גיל</span><select id="mA"><option value="">לא צוין</option>${[3,4,5,6,7,8,9,10,11,12,13].map(a=>`<option>${a}</option>`).join('')}</select></label>
      <label class="field" style="flex:1 1 100px"><span class="label">כיתה</span><select id="mG"><option value="">לא צוין</option>${GRADES.map(a=>`<option>${a}</option>`).join('')}</select></label></div>
    <div id="mNeeds">${needsHTML()}</div>
    <div class="row"><button class="btn ai lg" id="mS" type="button">לבנות את התרגול שלו ⟦arrow_back⟧</button><button class="btn" id="mX" type="button">אחר כך</button></div></section>`;
}
function meetBind(){
  const box=$('#meet');if(!box)return;if(MEET.id!==R.cur||!MEET.v){MEET.id=R.cur;MEET.v={name:'',age:'',grade:'',l:[],snd:[]};MEET.touched=false}
  const v=MEET.v,t=()=>{MEET.touched=true};$('#mN').value=v.name;$('#mA').value=v.age;$('#mG').value=v.grade;
  $('#mN').oninput=e=>{v.name=e.target.value;t()};$('#mA').onchange=e=>{v.age=e.target.value;t()};$('#mG').onchange=e=>{v.grade=e.target.value;t()};
  needsBind($('#mNeeds'),v,t);
  $('#mX').onclick=()=>{MEET.touched=false;xk().met=1;saveX();paint(true)};
  $('#mS').onclick=()=>{
    const name=v.name.trim();if(!name){toast('כדאי לכתוב שם, או כינוי');$('#mN').focus();return}
    const id=R.cur;MEET.touched=false;Object.assign(R.kids[id],{name:name.slice(0,40),age:v.age,grade:v.grade,upd:Date.now(),auto:false});xk(id).met=1;saveNeeds(id,v);
    rosterChanged();go('#/today');toast(v.l.length?'התרגול מוכן, לפי מה שסימנתם':'נשמר. אפשר להתחיל',3000)};
}
/* do not redraw the home page under someone who is answering */
const meetBusy=()=>ROUTE.r==='home'&&MEET.touched&&MEET.id===R.cur&&!!$('#meet');

/* ============================================================
   The site on a phone: install it, and work without a connection.
   Only on the site: inside Claude and in the desktop program there is no need.
   ============================================================ */
const SITE=!IN_CLAUDE&&!DESK&&/(^|\.)github\.io$|^localhost$/.test(location.hostname)&&location.protocol!=='file:'&&'serviceWorker' in navigator;
const INST={ev:null,key:'hub-inst-v1',app:(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true,
  ios:/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)};
function initSite(){
  if(!SITE)return;
  const link=(rel,href)=>{const l=document.createElement('link');l.rel=rel;l.href=href;document.head.appendChild(l)};
  link('manifest','manifest.webmanifest');link('apple-touch-icon','icons/icon-192.png');
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();INST.ev=e;paint()});
  addEventListener('appinstalled',()=>{INST.ev=null;INST.app=true;paint();toast('התוכנה הותקנה. היא נמצאת עכשיו בין היישומים.',3500)});
  /* ask the browser not to clear the progress when the device is short of room */
  if(INST.app&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(reg=>later(()=>{
    /* the fonts were loaded before the helper woke up: tell it which ones, so the first visit is already enough */
    const urls=new Set();[window,...Object.values(W).map(w=>w.frame&&w.frame.contentWindow)].forEach(w=>{try{w.performance.getEntriesByType('resource').forEach(e=>{if(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(e.name))urls.add(e.name)})}catch(e){}});
    if(reg.active)reg.active.postMessage({keep:[...urls]})},4000)).catch(()=>{});
}
function instHTML(){
  if(!SITE||INST.app||(!INST.ev&&!INST.ios))return '';try{if(localStorage.getItem(INST.key))return ''}catch(e){}
  return `<section class="card stack inst" id="inst"><h2>להתקין במכשיר</h2><p class="muted" style="margin:0">התוכנה נפתחת כמו יישום רגיל, ועובדת גם בלי אינטרנט (חוץ מהכלים שצריכים AI).</p>
    ${INST.ev?'':'<p style="margin:0">לוחצים על כפתור <b>השיתוף</b> של הדפדפן, ובוחרים <b>"הוספה למסך הבית"</b>.</p><p class="small muted" style="margin:0">כדאי להתקין לפני שמתחילים לתרגל: באייפון היישום שומר את ההתקדמות בנפרד מהדפדפן. כבר תרגלתם? שומרים גיבוי בדף "הילדים", ומשחזרים ביישום.</p>'}
    <div class="row">${INST.ev?'<button class="btn pri" id="inGo" type="button">להתקין</button>':''}<button class="btn" id="inX" type="button">${INST.ev?'לא עכשיו':'הבנתי'}</button></div></section>`;
}
function instBind(){
  if($('#inX'))$('#inX').onclick=()=>{try{localStorage.setItem(INST.key,'1')}catch(e){}$('#inst').remove()};
  if($('#inGo'))$('#inGo').onclick=async()=>{const e=INST.ev;INST.ev=null;if(!e)return;e.prompt();try{await e.userChoice}catch(x){}paint()};
}
