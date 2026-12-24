"use strict";
/* ============================================================
   "מדברים בקלות · קוראים בקלות": the shell.
   It owns the list of children, the microphone and the AI, and hosts two worlds,
   each a whole program in its own frame. WORLDS (the two pages) is set by the build.
   ============================================================ */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const IN_CLAUDE=!!(window.claude&&typeof window.claude.use==='function');
/* the desktop program (Electron) says so through its preload script */
const DESK=window.DESKTOP||null;
const later=(f,ms)=>setTimeout(f,ms||0);
/* act: [text, what to do], a button in the message (undo) */
function toast(t,ms,act){const el=$('#toast');el.textContent=t;if(act){const b=document.createElement('button');b.type='button';b.textContent=act[0];b.onclick=()=>{el.classList.remove('show');act[1]()};el.appendChild(b)}el.classList.add('show');clearTimeout(toast.t);
  /* above the bar of today's practice, when there is one */
  setTimeout(()=>{const bar=[...document.querySelectorAll('.tbar')].find(x=>x.offsetHeight);el.style.bottom=bar?Math.round(innerHeight-bar.getBoundingClientRect().top+10)+'px':''},0);
  toast.t=setTimeout(()=>el.classList.remove('show'),ms||2600)}
const newId=()=>'k'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- the worlds reach Claude through the shell (their frames cannot hand it plain data of their own) ---------- */
(function(){
  function toP(v){
    if(v==null||typeof v!=='object')return v;
    if(Array.isArray(v))return Array.from(v,toP);
    if(typeof v.aborted==='boolean'&&typeof v.addEventListener==='function'){const c=new AbortController();if(v.aborted)c.abort();else v.addEventListener('abort',()=>c.abort());return c.signal}
    if(Object.prototype.toString.call(v)==='[object Object]'){const o={};for(const k of Object.keys(v))o[k]=toP(v[k]);return o}
    return v;
  }
  function ret(r){if(r&&typeof r==='object'&&typeof r.then!=='function'&&!Array.isArray(r))return wrap(r);return r}
  function wrap(ns){
    const call=(f,self)=>(...a)=>ret(f.apply(self,a.map(toP)));
    const target=typeof ns==='function'?function(){}:{};
    return new Proxy(target,{apply(_,th,a){return ret(ns(...a.map(toP)))},get(_,k){const v=ns[k];return typeof v==='function'?call(v,ns):v},has(_,k){return k in ns}});
  }
  window.__bridgeClaude=()=>IN_CLAUDE?{use:async n=>{const ns=await window.claude.use(n);return ns?wrap(ns):null}}:undefined;
})();

/* ============================================================
   Children: one list for both worlds
   ============================================================ */
const AVAS=['🦁','🐻','🐼','🦊','🐯','🐨','🐸','🐵','🐰','🐶','🐱','🦉','🐢','🐬','🐘','🦒','🐝','🐞','🦋','🐧','🐳','🐿️','🚀','🚂','🚒','🌟','🍎','🎈','📚','✏️','👦','🧒'];
const PLACEHOLDER=/^(תלמיד|ילד)\s*\d+$/;
const norm=s=>String(s||'').replace(/[֑-ׇ]/g,'').replace(/\s+/g,' ').trim();
const HKEY='hub-v1';
let R={order:[],cur:null,kids:{},removed:[],links:{read:{},speak:{}},upd:0};
function loadR(){
  try{const x=JSON.parse(localStorage.getItem(HKEY)||'null');if(x&&x.kids&&Array.isArray(x.order)){R=Object.assign(R,x);R.links=Object.assign({read:{},speak:{}},x.links||{});R.removed=x.removed||[]}}catch(e){}
  R.order=R.order.filter(id=>R.kids[id]);
  if(!R.kids[R.cur])R.cur=R.order[0]||null;
}
function saveR(cloud){R.upd=Date.now();keep(HKEY,JSON.stringify(R));if(cloud!==false)queueCloud()}
const curKid=()=>R.kids[R.cur]||null;
const sig=()=>JSON.stringify([R.order,R.cur,R.order.map(id=>{const k=R.kids[id];return [k.name,k.ava,k.age,k.grade]})]);
function addKid(p){
  const id=p.id||newId();
  R.kids[id]={id,name:String(p.name||'ילד').slice(0,40),ava:p.ava||AVAS[R.order.length%AVAS.length],age:String(p.age||''),grade:String(p.grade||''),upd:Date.now(),auto:!!p.auto};
  if(!R.order.includes(id))R.order.push(id);if(!R.cur)R.cur=id;return id;
}

/* a world tells the shell which children it has; the answer maps each of them to a child on the list (or null: drop it) */
function claim(world,list){
  const before=sig(),links=R.links[world]||(R.links[world]={}),map={};let real=false;
  (list||[]).forEach(x=>{
    const id=String(x.id),nm=norm(x.name);
    if(R.kids[id]){const k=R.kids[id];if(x.data)k.auto=false;
      if(!k.age&&x.age)k.age=String(x.age);if(!k.grade&&x.grade)k.grade=String(x.grade);
      links[id]=1;map[id]=id;return}
    if(R.removed.includes(id)){map[id]=null;return}
    /* the same child, made separately in each world before they met */
    const twin=R.order.find(rid=>!links[rid]&&norm(R.kids[rid].name)===nm);
    if(twin){links[twin]=1;if(x.data)R.kids[twin].auto=false;map[id]=twin;return}
    if(x.data||!PLACEHOLDER.test(nm)){addKid({id,name:x.name,ava:x.ava,age:x.age,grade:x.grade});links[id]=1;map[id]=id;real=true;return}
    map[id]=null;
  });
  /* a child made only to have someone on the list gives way to real ones */
  if(real)R.order.filter(id=>R.kids[id].auto).forEach(id=>{delete R.kids[id];Object.keys(map).forEach(w=>{if(map[w]===id)map[w]=null})});
  R.order=R.order.filter(id=>R.kids[id]);
  if(!R.order.length){const f=(list||[])[0];
    if(f){const id=String(f.id);addKid({id,name:PLACEHOLDER.test(norm(f.name))?'ילד 1':f.name,ava:f.ava,age:f.age,grade:f.grade,auto:!f.data});map[id]=id}
    else addKid({name:'ילד 1',ava:'🦁',auto:true})}
  if(!R.kids[R.cur])R.cur=R.order[0];
  R.order.forEach(id=>{links[id]=1});
  const changed=sig()!==before;saveR(changed);
  if(changed)later(()=>{notify(world);paint()});
  return map;
}
function roster(){return JSON.parse(JSON.stringify({order:R.order,cur:R.cur,kids:R.kids}))}
function notify(except){Object.keys(W).forEach(w=>{if(w!==except&&W[w].api)try{W[w].api.onRoster()}catch(e){console.warn(e)}})}
function rosterChanged(){saveR();notify();paint()}
function setCur(id){if(!R.kids[id]||R.cur===id)return;R.cur=id;rosterChanged();toast('עכשיו מתרגל: '+R.kids[id].name)}
function removeKid(id){
  if(!R.kids[id])return;delete R.kids[id];R.order=R.order.filter(x=>x!==id);
  R.removed.push(id);if(R.removed.length>300)R.removed=R.removed.slice(-300);
  if(!R.order.length)addKid({name:'ילד 1',ava:'🦁',auto:true});
  if(!R.kids[R.cur])R.cur=R.order[0];rosterChanged();
}

/* ---------- the list in the person's account, when the program runs inside Claude ---------- */
const CLOUD={ref:null,timer:null,busy:false,again:false,last:''};
function queueCloud(){if(!CLOUD.ref)return;clearTimeout(CLOUD.timer);CLOUD.timer=setTimeout(pushCloud,900)}
async function pushCloud(){
  if(!CLOUD.ref)return;if(CLOUD.busy){CLOUD.again=true;return}
  const doc={order:R.order.slice(),cur:R.cur,removed:R.removed.slice(),kids:JSON.parse(JSON.stringify(R.kids)),upd:R.upd};
  const s=JSON.stringify([doc.order,doc.cur,doc.removed,doc.kids]);if(s===CLOUD.last)return;
  CLOUD.busy=true;try{await CLOUD.ref.set(doc);CLOUD.last=s}catch(e){if(['not_granted','revoked','capability_disabled','capability_removed','invalid_argument'].includes(e&&e.code))CLOUD.ref=null}
  finally{CLOUD.busy=false;if(CLOUD.again){CLOUD.again=false;queueCloud()}}
}
async function initCloud(){
  if(!IN_CLAUDE)return;
  try{
    const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    const uid=user?await user.id():null;if(!db||!uid)return;loadXCloud(db,uid);
    const ref=db.doc('data/users/'+uid+'/hub');
    const snap=await Promise.race([ref.get(),new Promise((_,r)=>setTimeout(()=>r({code:'timeout'}),10000))]);
    const c=snap&&snap.exists!==false&&typeof snap.data==='function'?snap.data():null;
    if(c&&Array.isArray(c.order)&&c.kids)mergeCloud(c);
    CLOUD.ref=ref;queueCloud();
  }catch(e){}finally{CLOUD.done=true;if(ROUTE.r==='home')paint()}
}
function mergeCloud(c){
  const removed=[...new Set([...(c.removed||[]),...R.removed])].slice(-300);
  const kids={},order=[];const cloudHas=c.order.some(id=>c.kids[id]&&!removed.includes(id));
  c.order.forEach(id=>{const k=c.kids[id];if(!k||removed.includes(id))return;const l=R.kids[id];kids[id]=l&&(l.upd||0)>(k.upd||0)?l:Object.assign({},k);order.push(id)});
  R.order.forEach(id=>{const l=R.kids[id];if(kids[id]||removed.includes(id))return;if(l.auto&&cloudHas)return;kids[id]=l;order.push(id)});
  R.kids=kids;R.order=order;R.removed=removed;
  if(!R.kids[R.cur])R.cur=kids[c.cur]?c.cur:order[0];
  if(!R.order.length)addKid({name:'ילד 1',ava:'🦁',auto:true});
  saveR(false);notify();paint();
}

/* ============================================================
   The worlds
   ============================================================ */
const W={
  speak:{name:'מדברים בקלות',frame:null,api:null},
  read:{name:'קוראים בקלות',frame:null,api:null}
};
function makeFrames(){
  Object.keys(W).forEach(w=>{
    const f=document.createElement('iframe');
    f.className='wframe';f.title=W[w].name;f.setAttribute('allow','microphone *; autoplay *; clipboard-write *');
    f.srcdoc=WORLDS[w];$('#frames').appendChild(f);W[w].frame=f;
  });
}
function sumOf(w,id){try{const a=W[w].api;return a&&a.summary?JSON.parse(JSON.stringify(a.summary(id||R.cur))):null}catch(e){return null}}

/* ---------- the microphone, for the worlds (the retelling check) ---------- */
const LISTEN={d:null,sr:null,s:null};
async function initListen(){
  if(IN_CLAUDE){
    try{const d=await window.claude.use('dictation');if(!d)return;LISTEN.d=d;
      d.onPartial(({text})=>{const s=LISTEN.s;if(s){s.part=text||'';s.onText&&s.onText(heard(s))}});
      d.onFinal(({text})=>{const s=LISTEN.s;if(s){s.fin=(s.fin+' '+(text||'')).trim();s.part='';s.onText&&s.onText(heard(s))}});
      d.onState(({state})=>{const s=LISTEN.s;if(s&&state==='idle'&&s.on){s.on=false;s.onEnd&&s.onEnd()}});
    }catch(e){}
  }
}
const heard=s=>(s.fin+' '+s.part).trim();
/* in the desktop program the browser's speech recognition has no service behind it */
const SRC=DESK?null:(window.SpeechRecognition||window.webkitSpeechRecognition);
const listen={
  ok:()=>!!(LISTEN.d||(!IN_CLAUDE&&SRC)||(EAR.can&&!EAR.bad)),
  local:()=>EAR.can&&!EAR.bad,
  start(o){
    o=o||{};const old=LISTEN.s;if(old&&old.on&&old.finish){old.on=false;old.onText=null;old.finish()}
    const s=LISTEN.s={fin:'',part:'',on:true,onText:o.onText,onEnd:o.onEnd,onPartial:o.onPartial,onFinal:o.onFinal,onOpen:o.onOpen};
    if(EAR.can&&!EAR.bad)return ear.start(s);
    if(LISTEN.d){LISTEN.d.start().catch(e=>{s.on=false;toast(e&&e.code==='not_granted'?'לא ניתן אישור למיקרופון.':'המיקרופון לא נפתח. נסו שוב.',3500);s.onEnd&&s.onEnd()});return true}
    if(!SRC)return false;
    try{const r=LISTEN.sr=new SRC();r.lang='he-IL';r.continuous=true;r.interimResults=true;
      r.onresult=ev=>{let fin='',part='';for(let i=0;i<ev.results.length;i++){const x=ev.results[i];if(x.isFinal)fin+=x[0].transcript+' ';else part+=x[0].transcript}s.fin=fin.trim();s.part=part;s.onText&&s.onText(heard(s))};
      r.onerror=ev=>{if(ev.error==='not-allowed')toast('לא ניתן אישור למיקרופון.',3500)};
      r.onend=()=>{const w=s.on;s.on=false;if(r._done)r._done(heard(s));if(w)s.onEnd&&s.onEnd()};
      r.start();return true}catch(e){return false}
  },
  /* the page that listened is gone: close the microphone, and tell nobody */
  drop(){const s=LISTEN.s;if(!s||!s.on)return;s.onText=s.onEnd=s.onPartial=s.onFinal=s.onOpen=null;if(s.cut){s.on=false;s.cut()}else listen.stop().catch(()=>{})},
  async stop(){
    const s=LISTEN.s;if(!s)return '';
    if(s.finish){s.on=false;return await s.finish()}
    if(LISTEN.d){s.on=false;try{await LISTEN.d.stop()}catch(e){}return heard(s)}
    const r=LISTEN.sr;if(!r)return heard(s);
    return await new Promise(res=>{r._done=res;s.on=false;try{r.stop()}catch(e){res(heard(s))}setTimeout(()=>res(heard(s)),2500)});
  }
};

/* ============================================================
   AI: inside Claude it asks Claude; elsewhere it uses the person's own key
   ============================================================ */
const KEYK='hub-anthropic-key',MODEL='claude-opus-5-5';
const AI={mode:'none',sample:null,client:null};
const getKey=()=>{try{return localStorage.getItem(KEYK)||''}catch(e){return ''}};
async function initAI(){
  if(IN_CLAUDE){try{AI.sample=await window.claude.use('sample')}catch(e){}AI.mode=AI.sample?'claude':'none'}
  else AI.mode=getKey()?'key':'none';
  paint();
}
const aiOk=()=>AI.mode!=='none';
async function client(){
  if(AI.client)return AI.client;
  const key=getKey();if(!key)throw {code:'no_key'};
  let mod;try{mod=await import(DESK?'app://app/sdk.mjs':'https://esm.sh/@anthropic-ai/sdk')}catch(e){throw {code:'network'}}
  const Anthropic=mod.default||mod.Anthropic;
  AI.client=new Anthropic({apiKey:key,dangerouslyAllowBrowser:true});return AI.client;
}
function keyErr(e){
  if(e&&e.code)return e;const st=e&&e.status;
  if(e&&(e.name==='AbortError'||/abort/i.test(e.name||'')))return {code:'aborted'};
  if(st===401||st===403)return {code:'bad_key'};
  if(st===429)return {code:'rate_limited'};
  if(st===400)return {code:'bad_request',message:String(e.message||'')};
  if(st>=500)return {code:'upstream_error'};
  return {code:'network'};
}
const textOf=m=>(m.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('');

/* the guidance every request carries */
const GUIDE=`אתה עוזר מקצועי בתוכנה "מדברים בקלות · קוראים בקלות": תוכנה לתרגול דיבור, שפה וקריאה בעברית לילדים, להורים ולמלמדים.
כללים לכל תוכן:
- הקהל: ילדים ממשפחות שומרות תורה ומצוות, הוריהם ומלמדיהם. שפה נקייה, חמה ומכבדת.
- בלי תרבות פופולרית (טלוויזיה, סרטים, ספורט, זמרים ומוזיקה), בלי דתות אחרות ובלי זרמים אחרים.
- דמויות בסיפורים ובדוגמאות: בנים, אבא, סבא, המלמד, הרב, בעלי חיים וחפצים.
- נושאים מתאימים: הבית והמשפחה, החדר והתלמוד תורה, שבת וחגים, טבע ובעלי חיים, כלי רכב, מידות טובות וחסד.
- אינך מאבחן. בשאלה על אבחון או על טיפול מפנים לקלינאי תקשורת. בשאלה בהלכה לא פוסקים: מפנים לרב. בנושא רפואי רגיש מפנים לרופא.
- כל טקסט שהילד קורא או שומע: עברית תקינה עם ניקוד מלא ומדויק.`;

async function aiJSON(task,schema,o){
  o=o||{};const pl=o.noProf?'':profLine();const prompt=GUIDE+(pl?'\n\n'+pl:'')+'\n\n'+task;const imgs=(o.images||[]).filter(Boolean);
  if(AI.mode==='claude'){
    const ask=prompt+'\n\nענה ב־JSON בלבד, בדיוק לפי המבנה הזה (JSON Schema):\n'+JSON.stringify(schema);
    if(imgs.length){const r=await AI.sample(ask,{modelTier:o.tier||'default',signal:o.signal,images:imgs.map(i=>i.blob)});return jsonIn(r&&r.text)}
    return await AI.sample.json(ask,{modelTier:o.tier||'default',signal:o.signal});
  }
  if(AI.mode==='key'){
    const c=await client();let m;
    const content=imgs.length?[...imgs.map(i=>({type:'image',source:{type:'base64',media_type:'image/jpeg',data:i.b64}})),{type:'text',text:prompt}]:prompt;
    try{m=await c.messages.create({model:MODEL,max_tokens:16000,output_config:{effort:o.effort||'low',format:{type:'json_schema',schema}},messages:[{role:'user',content}]},{signal:o.signal})}
    catch(e){throw keyErr(e)}
    if(m.stop_reason==='refusal')throw {code:'refused'};
    try{return JSON.parse(textOf(m))}catch(e){throw {code:'invalid_json'}}
  }
  throw {code:'no_ai'};
}
/* JSON inside a free answer (the answer about pictures) */
function jsonIn(t){t=String(t||'').replace(/^\s*```(?:json)?/i,'').replace(/```\s*$/,'').trim();
  try{return JSON.parse(t)}catch(e){}
  const a=Math.min(...['{','['].map(c=>{const i=t.indexOf(c);return i<0?1e9:i})),b=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));
  if(a<b)try{return JSON.parse(t.slice(a,b+1))}catch(e){}
  throw {code:'invalid_json'}}
/* can the AI look at pictures here? */
async function aiImages(){if(AI.mode==='key')return true;if(AI.mode!=='claude')return false;try{const l=await AI.sample.limits();return !!(l&&l.images)}catch(e){return false}}
async function aiChat(msgs,onText,signal){
  if(AI.mode==='claude'){const r=await AI.sample(msgs,{onText:({text})=>onText(text),signal,cache:false,modelTier:'default'});return r.text}
  if(AI.mode==='key'){
    const c=await client();
    try{const s=c.messages.stream({model:MODEL,max_tokens:8000,output_config:{effort:'medium'},messages:msgs},{signal});
      s.on('text',(d,snap)=>onText(snap));const m=await s.finalMessage();
      if(m.stop_reason==='refusal')throw {code:'refused'};return textOf(m)}
    catch(e){throw keyErr(e)}
  }
  throw {code:'no_ai'};
}
function errText(e){
  const c=e&&e.code;
  return ({not_granted:'לא ניתן אישור לשימוש בכלים החכמים. אפשר לאשר בפעם הבאה שתתבקשו.',rate_limited:'היו הרבה בקשות בזמן קצר. כדאי לחכות דקה ולנסות שוב.',
    refused:'הבקשה לא התקבלה. אפשר לנסח אותה אחרת.',invalid_json:'התשובה הגיעה בצורה לא תקינה. כדאי לנסות שוב.',
    no_key:'כדי להשתמש בכלים החכמים כאן צריך להגדיר מפתח (בכלים החכמים, בלשונית "הגדרה").',no_ai:'הכלים החכמים לא זמינים כאן.',
    bad_key:'המפתח לא התקבל. כדאי לבדוק שהוא הועתק בשלמותו.',network:'אין חיבור לשירות. כדאי לבדוק את החיבור לאינטרנט.',
    upstream_error:'השירות עמוס כרגע. כדאי לנסות שוב בעוד רגע.',aborted:'הבקשה הופסקה.',timeout:'הבקשה לקחה יותר מדי זמן. כדאי לנסות שוב.'})[c]
    ||'משהו השתבש. כדאי לנסות שוב.';
}
/* emoji pictures: animals, things and boys only */
const NOT_SHOWN=/[\u{1F467}\u{1F469}\u{1F475}\u{1F478}\u{1F470}\u{1F930}\u{1F931}\u{1F483}\u{1F481}\u{1F486}\u{1F487}\u{1F645}\u{1F646}\u{1F64B}\u{1F64D}\u{1F64E}\u{1F937}\u{1F926}\u{1F9D5}\u{1F46D}\u{1F46B}\u{1F46F}\u{1F9DA}-\u{1F9DF}♀]/u;
const safeEmoji=e=>{e=String(e||'').trim().slice(0,8);return !e||NOT_SHOWN.test(e)||/[A-Za-z0-9<>]/.test(e)?'🔹':e};

const ELEMS={type:'object',additionalProperties:false,required:['who','where','what','end','order'],properties:{who:{type:'boolean'},where:{type:'boolean'},what:{type:'boolean'},end:{type:'boolean'},order:{type:'boolean'}}};
async function retellCheck(x){
  const k=curKid();
  const task=`בדיקת סיפור מחדש. ילד${k&&k.age?' בן '+k.age:''} שמע סיפור קצר וסיפר אותו במילים שלו. המיקרופון רשם את דבריו, ולכן ייתכנו שגיאות כתיב או מילים שלא נקלטו: שפוט לפי הכוונה, בנדיבות.
סמן לכל רכיב אם הילד כלל אותו: who (מי היה בסיפור), where (איפה או מתי), what (מה קרה: הבעיה או האירוע), end (איך זה נגמר), order (סיפר לפי הסדר).
praise: משפט שבח קצר וחם לילד, על משהו מסוים שהוא אמר.
tip: הצעה אחת קצרה למבוגר, מה לשאול או לתרגל בפעם הבאה.
שם הסיפור: ${x.title||''}
הסיפור: ${x.story||''}
מה שהילד סיפר: ${x.retelling||''}`;
  return await aiJSON(task,{type:'object',additionalProperties:false,required:['elements','praise','tip'],properties:{elements:ELEMS,praise:{type:'string'},tip:{type:'string'}}},{tier:'quick'});
}

/* ============================================================
   What the worlds may call
   ============================================================ */
window.HUB={
  voice:{ok:()=>VOICE.ok(),say:(t,o)=>VOICE.say(t,o),stop:()=>VOICE.stop()},
  claim,roster,
  register(w,api){if(!W[w])return;W[w].api=api;dress();if(ROUTE.r===w)try{api.onShow()}catch(e){}paint()},
  open(v){go(v==='kids'?'#/kids':v==='ai'?'#/ai':'#/')},
  setCur,listen,ui:uiState,playing,key:hubKey,toast,next:planNext,leave:kidLeave,
  ai:{ok:aiOk,retellCheck,errText}
};

/* ============================================================
   Routing: home, the two worlds, children, AI tools
   ============================================================ */
const ROUTE={r:'home',sub:''};
function go(h){if(location.hash===h)route();else location.hash=h}
function route(){
  const h=(location.hash||'#/').replace(/^#\/?/,'');const [r,sub]=h.split('/');
  VOICE.stop();listen.drop();const prev=ROUTE.r;ROUTE.r=['speak','read','kids','ai','today','progress','settings','hand','kid'].includes(r)?r:'home';ROUTE.sub=sub||'';
  /* the child's screen: only it, and the exercise it opened */
  if(UI.kid?!(W[ROUTE.r]&&kidMay()):ROUTE.r==='kid'){ROUTE.r=UI.kid?'kid':'home';ROUTE.sub='';try{history.replaceState(null,'',UI.kid?'#/kid':'#/')}catch(e){}}
  if(prev!==ROUTE.r&&W[prev]&&W[prev].api)try{W[prev].api.onHide()}catch(e){}
  Object.keys(W).forEach(w=>W[w].frame&&W[w].frame.classList.toggle('show',w===ROUTE.r));
  document.body.classList.toggle('in-world',!!W[ROUTE.r]);playing();renderBar();
  $$('[data-r]').forEach(a=>a.setAttribute('aria-current',a.dataset.r===(['today','hand'].includes(ROUTE.r)?'home':ROUTE.r)?'page':'false'));
  if(W[ROUTE.r]){if(prev!==ROUTE.r&&W[ROUTE.r].api)try{W[ROUTE.r].api.onShow()}catch(e){}
    $('#topT').textContent=W[ROUTE.r].name;if(prev!==ROUTE.r)W[ROUTE.r].frame.focus();
    document.title=W[ROUTE.r].name+' · מדברים בקלות · קוראים בקלות';return}
  document.title='מדברים בקלות · קוראים בקלות';$('#topT').textContent='מדברים · קוראים';
  closeMenu();paint(true);
}
/* the current page draws again on a change; true = also scroll to top */
let lastPaint='';
function paint(fresh){
  renderKidBtn();updateBell();
  if(W[ROUTE.r])return;
  const v=$('#view');
  if(!fresh&&(meetBusy()||findBusy()))return;
  if(!fresh&&ROUTE.r==='ai'&&BUSY.n)return;/* never redraw under a running request */
  const key=ROUTE.r+'/'+ROUTE.sub;
  if(ROUTE.r==='home')viewHome(v);else if(ROUTE.r==='kids')viewKids(v);else if(ROUTE.r==='ai')viewAI(v);else if(ROUTE.r==='today')viewToday(v);else if(ROUTE.r==='progress')viewProgress(v);else if(ROUTE.r==='settings')viewSettings(v);else if(ROUTE.r==='hand')viewHand(v);else if(ROUTE.r==='kid')viewKid(v);
  if(fresh||key!==lastPaint){window.scrollTo(0,0)}lastPaint=key;
}

/* ---------- top bar: the child ---------- */
function renderKidBtn(){const k=curKid();if(!k)return;$('#kidAva').textContent=k.ava;$('#kidName').textContent=k.name}
function openMenu(){
  const m=$('#kidMenu');
  m.innerHTML=`<div class="small muted" style="padding:6px 10px">מי מתרגל עכשיו?</div>${R.order.map(id=>`<button type="button" role="menuitemradio" data-id="${esc(id)}" aria-current="${id===R.cur}"><span class="ava" style="width:32px;height:32px;font-size:20px"></span><span class="n"></span></button>`).join('')}
    <hr><a href="#/kids" role="menuitem">⟦group⟧ ניהול הילדים</a>`;
  $$('[data-id]',m).forEach(b=>{const k=R.kids[b.dataset.id];$('.ava',b).textContent=k.ava;$('.n',b).textContent=k.name;b.onclick=()=>{setCur(b.dataset.id);closeMenu()}});
  $$('a',m).forEach(a=>a.onclick=closeMenu);
  m.hidden=false;$('#kidBtn').setAttribute('aria-expanded','true');
}
function closeMenu(){$('#kidMenu').hidden=true;$('#kidBtn').setAttribute('aria-expanded','false')}
$('#kidBtn').onclick=e=>{e.stopPropagation();$('#kidMenu').hidden?openMenu():closeMenu()};
document.addEventListener('click',e=>{if(!$('#kidMenu').hidden&&!e.target.closest('#kidMenu'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});

/* ============================================================
   Home
   ============================================================ */
/* the soft round shape behind a big icon */
const COOKIE=`<svg class="art" viewBox="0 0 100 100" aria-hidden="true"><path d="${(()=>{let d='';for(let i=0;i<=180;i++){const a=i*Math.PI/90,q=44+4.5*Math.cos(9*a);d+=(i?'L':'M')+(50+q*Math.cos(a)).toFixed(1)+' '+(50+q*Math.sin(a)).toFixed(1)}return d})()}Z"/></svg>`;
function hello(){const h=new Date().getHours();return h<5?'לילה טוב':h<12?'בוקר טוב':h<17?'צהריים טובים':h<20?'ערב טוב':'לילה טוב'}
function hebDate(){
  const d=new Date();let he='';try{he=new Intl.DateTimeFormat('he-IL-u-ca-hebrew',{day:'numeric',month:'long'}).format(d)}catch(e){}
  return ['יום ראשון','יום שני','יום שלישי','יום רביעי','יום חמישי','יום שישי','שבת קודש'][d.getDay()]+(he?' · '+he:'');
}
const TOOLS=[
  {id:'gen',g:'g1',ic:'⟦wand_stars⟧',t:'יוצר תרגולים',d:'מילים לצליל, סיפור עם שאלות או קטע קריאה מנוקד, לפי הגיל והנושא שתבחרו.'},
  {id:'retell',g:'g2',ic:'⟦mic⟧',t:'בדיקת סיפור בקול',d:'הילד מספר את הסיפור, התוכנה רושמת, וה-AI מסמן מה הוא כלל ומציע מה לתרגל.'},
  {id:'chat',g:'g3',ic:'⟦chat_bubble⟧',t:'עוזר להורה ולמלמד',d:'שאלות על התרגול בבית ובחדר: איך לעזור, מה לשים לב, ורעיונות למשחק.'},
  {id:'plan',g:'g4',ic:'⟦assignment⟧',t:'דוח ותוכנית שבועית',d:'סיכום ההתקדמות בשני העולמות ותוכנית לשבוע, שאפשר להוסיף לשיעורי הבית.'},
  {id:'errors',g:'g5',ic:'⟦troubleshoot⟧',t:'ניתוח שגיאות',d:'מה הילד מבלבל בדיבור, בקריאה ובכתיבה, אילו דפוסים חוזרים, ותרגול שמתאים לכל דפוס.'},
  {id:'free',g:'g6',ic:'⟦forum⟧',t:'ניתוח דיבור חופשי',d:'הילד מספר במילים שלו. מחשבים אורך משפט ומגוון מילים, וה-AI מסמן טעויות דקדוק. רואים את המגמה לאורך זמן.'},
  {id:'letter',g:'g7',ic:'⟦mail⟧',t:'מכתב לאיש מקצוע',d:'סיכום מסודר ועניני לקלינאי התקשורת, למלמד או למורה, לפי נתוני התרגול. אפשר לערוך ולהעתיק.'}
];
function viewHome(v){
  const k=curKid(),sp=sumOf('speak'),rd=sumOf('read');
  const spStat=sp?`<span>⟦calendar_month⟧ השבוע: ${sp.sessionsThisWeek} תרגולים</span>${sp.homework&&sp.homework.length?`<span>⟦assignment⟧ שיעורי בית: ${sp.homework.reduce((a,h)=>a+Math.min(h.doneThisWeek,h.perWeek),0)}/${sp.homework.reduce((a,h)=>a+h.perWeek,0)}</span>`:''}`:'<span>נטען…</span>';
  const rdStat=rd?`<span>⟦star⟧ ${rd.stars} כוכבים</span><span>⟦calendar_month⟧ השבוע: ${rd.daysThisWeek} ימים</span>${rd.streak>1?`<span>⟦local_fire_department⟧ ${rd.streak} ימים ברצף</span>`:''}`:'<span>נטען…</span>';
  const meet=meetOpen();
  const door=(w,ic,t,d,list,stat)=>`<div class="door ${w}">${COOKIE}<i aria-hidden="true">${ic}</i><h2><a href="#/${w}">${t}</a></h2><p>${d}</p>
      <div class="chips">${list.map(([v,x])=>`<button type="button" data-w="${w}" data-v="${v}">${x}</button>`).join('')}</div><div class="stat">${stat}</div></div>`;
  v.innerHTML=`${findHTML()}${keepLost()?keepHTML():''}
  <section class="hero" aria-labelledby="hT"><span class="ava" id="hAva"></span><div><div class="date">${esc(hebDate())}</div><h1 id="hT">${hello()}, <bdi id="hName"></bdi></h1></div></section>
  ${meet?meetHTML():''}
  <div id="hExtra"></div>
  ${keepLost()?'':keepHTML()}
  <section class="doors" aria-label="שני העולמות">
    ${door('speak','⟦record_voice_over⟧','מדברים בקלות','הגייה, אוצר מילים, הבנה, סיפור ודיבור רגוע.',[['artic','היגוי'],['listen','שמיעה'],['words','אוצר מילים'],['understand','הבנה'],['story','סיפור'],['fluency','שטף']],spStat)}
    ${door('read','⟦menu_book⟧','קוראים בקלות','מהאותיות ועד קריאה שוטפת, דקדוק וארמית.',[['letters','אותיות'],['syllables','צירופים'],['words','מילים'],['fluency','שטף'],['spelling','כתיבה'],['aramaic','ארמית']],rdStat)}
  </section>
  ${instHTML()}
  <section class="sec" aria-labelledby="aiT">
    <div class="sec-h"><h2 id="aiT">כלים חכמים</h2><span class="small muted">${AI.mode==='claude'?'פועלים דרך Claude':AI.mode==='key'?'פועלים עם המפתח שהגדרתם':IN_CLAUDE?'לא זמינים בתצוגה הזאת':'צריך הגדרה קצרה של מפתח'}</span></div>
    ${TOOL_GROUPS.map(([gid,gt])=>`<h3 class="tgh">${gt}</h3><div class="tools4">${TOOLS.filter(t=>t.grp===gid).map(t=>`<a class="tool" href="#/ai/${t.id}"><span class="ic ${t.g}" aria-hidden="true">${t.ic}</span><h3>${t.t}</h3><p>${t.d}</p>${aiOk()||NO_AI_OK.has(t.id)?'':`<span class="need">${IN_CLAUDE?'לא זמין':'דורש מפתח'}</span>`}</a>`).join('')}</div>`).join('')}
  </section>
  <section class="sec" aria-labelledby="kT">
    <div class="sec-h"><h2 id="kT">הילדים</h2><a class="btn sm" href="#/kids">ניהול הילדים</a></div>
    <div class="strip" id="kStrip"></div>
  </section>
  <footer class="foot">
    <span>התוכנה מיועדת לתרגול בבית ובחדר, ואינה מחליפה אבחון או טיפול של קלינאי תקשורת.</span>
    <span>תוכן שנוצר בכלים החכמים כדאי לקרוא לפני שנותנים לילד.</span>
    <span>${IN_CLAUDE?'ההתקדמות נשמרת בחשבון שלכם, והיא פרטית לכם.':DESK?'ההתקדמות נשמרת בתוכנה, במחשב הזה. כדאי לשמור גיבוי מדי פעם (בדף "הילדים").':'ההתקדמות נשמרת במכשיר הזה בלבד.'}</span>${DESK&&DESK.version?`<span>גרסה ${esc(DESK.version)}</span>`:''}
  </footer>`;
  findBind();$$('.door [data-v]').forEach(b=>b.onclick=()=>openWorld(b.dataset.w,b.dataset.v));
  if(k){$('#hAva').textContent=k.ava;$('#hName').textContent=k.name}
  const st=$('#kStrip');
  R.order.forEach(id=>{const x=R.kids[id],b=document.createElement('button');b.type='button';b.className='kchip';b.setAttribute('aria-pressed',String(id===R.cur));
    b.innerHTML='<span class="ava"></span><span></span>';b.firstChild.textContent=x.ava;b.lastChild.textContent=x.name;b.onclick=()=>setCur(id);st.appendChild(b)});
  const add=document.createElement('a');add.className='kchip';add.href='#/kids/new';add.textContent='⟦add⟧ ילד חדש';st.appendChild(add);
  homeExtras($('#hExtra'));instBind();keepBind();if(meet)meetBind();
}

/* ============================================================
   Children page
   ============================================================ */
function viewKids(v){
  const editing=ROUTE.sub==='new'?'new':(ROUTE.sub&&R.kids[ROUTE.sub]?ROUTE.sub:'');
  v.innerHTML=`<header class="vh"><h1>הילדים</h1><p class="muted">רשימה אחת לשני העולמות. מה שמשנים כאן משתנה גם במדברים בקלות וגם בקוראים בקלות.</p></header>
    <div id="kForm"></div><div class="kgrid" id="kGrid"></div>
    ${IN_CLAUDE?'':`<section class="card stack" id="bkSec" style="margin-top:22px;scroll-margin-top:70px"><h2>גיבוי ושחזור</h2>
      <p class="muted" style="margin:0">כל הילדים וכל ההתקדמות שמורים ${DESK?'בתוכנה, במחשב הזה':'בדפדפן, במכשיר הזה'}. כדאי לשמור גיבוי בקובץ מדי פעם: כך אפשר לשחזר אחרי פרמוט, או להעביר למחשב אחר. <b id="bkWhen">${bkWhen()}</b></p>
      <div class="row"><button class="btn pri" id="bkSave" type="button">⟦save⟧ שמירת גיבוי לקובץ</button><button class="btn" id="bkLoad" type="button">⟦folder_open⟧ שחזור מקובץ גיבוי</button><input type="file" id="bkFile" accept=".json,application/json" hidden></div>
      <label class="small" style="display:block;margin-top:10px;max-width:360px">סיסמה לגיבוי (לא חובה)<br><input class="inp" type="password" id="bkPw" autocomplete="new-password" maxlength="100" dir="auto"></label><p class="small muted" style="margin:4px 0 0">עם סיסמה, רק מי שיודע אותה יכול לפתוח את הקובץ. אין דרך לשחזר סיסמה שנשכחה.</p>
      <p class="small muted" style="margin:0">הגיבוי לא כולל את מפתח ה-AI.</p></section>`}`;
  const g=$('#kGrid');
  R.order.forEach(id=>{
    const k=R.kids[id],sp=sumOf('speak',id),rd=sumOf('read',id),c=document.createElement('div');c.className='card kc';
    c.innerHTML=`<div class="top2"><span class="ava"></span><div style="flex:1"><h3 class="nm"></h3><div class="small muted mt"></div></div>${id===R.cur?'<span class="small now-on">מתרגל עכשיו</span>':''}</div>
      <div class="stats"><div class="s"><span>מדברים בקלות</span><b>${sp?sp.sessions:'–'}</b><span class="small muted">תרגולים</span></div><div class="r"><span>קוראים בקלות</span><b>${rd?rd.stars:'–'}</b><span class="small muted">כוכבים</span></div></div>
      <div class="row">${id===R.cur?'':'<button class="btn sm pri" data-a="pick" type="button">לתרגל עם הילד הזה</button>'}<a class="btn sm" href="#/kids/${encodeURIComponent(id)}">עריכה</a><button class="btn sm" data-a="del" type="button">מחיקה</button></div>`;
    $('.ava',c).textContent=k.ava;$('.nm',c).textContent=k.name;$('.mt',c).textContent=[k.age?'גיל '+k.age:'',k.grade?'כיתה '+k.grade:''].filter(Boolean).join(' · ')||' ';
    const pk=$('[data-a=pick]',c);if(pk)pk.onclick=()=>setCur(id);
    $('[data-a=del]',c).onclick=()=>{
      if(R.order.length<2&&!k.auto){toast('צריך להישאר לפחות ילד אחד ברשימה. אפשר לערוך אותו.');return}
      deleteKid(id)};
    g.appendChild(c);
  });
  const add=document.createElement('a');add.className='card kc';add.href='#/kids/new';add.style.cssText='place-items:center;place-content:center;text-decoration:none;min-height:180px;background:none;border:2px dashed var(--line);color:var(--speak);font-weight:500;font-size:1.1rem';add.textContent='⟦add⟧ הוספת ילד';g.appendChild(add);
  if(editing)kidForm($('#kForm'),editing==='new'?null:editing);
  if($('#bkSave')){$('#bkSave').onclick=backupSave;$('#bkLoad').onclick=()=>$('#bkFile').click();$('#bkFile').onchange=e=>{const f=e.target.files[0];if(f)backupLoad(f);e.target.value=''}}
  /* #/kids/backup: the same page, opened at the backup */
  if(ROUTE.sub==='backup'){ROUTE.sub='';try{history.replaceState(null,'','#/kids')}catch(e){}later(()=>{const s=$('#bkSec');if(s)s.scrollIntoView({block:'start'})},80)}
}
/* backup: every saved key except the AI key, in one file; with a password, the file is encrypted (AES-GCM, key by PBKDF2) */
const b64=u=>{let s='';const a=new Uint8Array(u);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function bkKey(pw,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw.normalize('NFC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function lockBackup(b,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const c=await crypto.subtle.encrypt({name:'AES-GCM',iv},await bkKey(pw,salt),new TextEncoder().encode(JSON.stringify(b)));
  return {app:'medabrim-korim',v:2,locked:true,salt:b64(salt),iv:b64(iv),c:b64(c)}}
async function openBackup(b,pw){const t=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(b.iv)},await bkKey(pw,unb64(b.salt)),unb64(b.c));return JSON.parse(new TextDecoder().decode(t))}
async function backupSave(){
  const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k!==KEYK)data[k]=localStorage.getItem(k)}
  Object.assign(data,KEEP.lost);/* what could not be saved here is in the file too */
  const d=new Date(),stamp=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  let out={app:'medabrim-korim',v:1,date:stamp,data};const pw=$('#bkPw')?$('#bkPw').value:'';
  if(pw){if(pw.length<8){toast('בסיסמה צריך להיות 8 תווים לפחות.',3500);return}
    try{out=await lockBackup(out,pw)}catch(e){toast('אי אפשר לנעול את הגיבוי בדפדפן הזה. הגיבוי לא נשמר.',4000);return}}
  const blob=new Blob([JSON.stringify(out,null,1)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='גיבוי מדברים וקוראים '+stamp+(pw?' נעול':'')+'.json';document.body.appendChild(a);a.click();
  later(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);backupSave.pw=!!pw;if(!DESK)bkDone(true);/* the desktop program asks where to save, and calls when it is done */
}
async function backupLoad(file){
  let b;try{b=JSON.parse(await file.text())}catch(e){toast('הקובץ הזה אינו גיבוי תקין.',3500);return}
  if(b&&b.app==='medabrim-korim'&&b.locked){const f=$('#bkPw'),pw=f?f.value:'';
    if(!pw){toast('הגיבוי נעול. כותבים את הסיסמה בשדה, ובוחרים שוב את הקובץ.',4500);if(f)f.focus();return}
    try{b=await openBackup(b,pw)}catch(e){toast('הסיסמה אינה נכונה, או שהקובץ פגום.',4000);return}}
  if(!b||b.app!=='medabrim-korim'||!b.data||typeof b.data!=='object'){toast('הקובץ הזה אינו גיבוי של התוכנה.',3500);return}
  if(!confirm(`לשחזר את הגיבוי מ־${b.date||'?'}? כל מה ששמור עכשיו יוחלף במה שבגיבוי.`))return;
  const was={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);was[k]=localStorage.getItem(k)}
  const put=o=>{localStorage.clear();Object.entries(o).forEach(([k,v])=>{if(typeof v==='string')localStorage.setItem(k,v)})};
  const now=Object.assign({},b.data);delete now[KEYK];if(was[KEYK])now[KEYK]=was[KEYK];
  try{put(now)}catch(e){try{put(was)}catch(e2){}toast('השחזור נכשל. מה שהיה שמור נשאר.',4000);return}
  location.hash='#/';location.reload();
}
function kidForm(box,id){
  const k=id?R.kids[id]:{name:'',ava:AVAS[R.order.length%AVAS.length],age:'',grade:''};let ava=k.ava;
  box.innerHTML=`<div class="card stack" style="margin-bottom:20px"><h2>${id?'עריכת פרטים':'ילד חדש'}</h2>
    <div class="row" style="align-items:flex-end"><label class="field" style="flex:3 1 260px"><span class="label">שם</span><input type="text" id="fN" maxlength="40" autocomplete="off"></label>
      <label class="field" style="flex:1 1 110px"><span class="label">גיל</span><select id="fA"><option value="">לא צוין</option>${[3,4,5,6,7,8,9,10,11,12,13].map(a=>`<option>${a}</option>`).join('')}</select></label>
      <label class="field" style="flex:1 1 110px"><span class="label">כיתה</span><select id="fG"><option value="">לא צוין</option>${['גן','א','ב','ג','ד','ה','ו','ז','ח'].map(a=>`<option>${a}</option>`).join('')}</select></label></div>
    <div class="field"><span class="label">תמונה</span><div class="avas" id="fV">${AVAS.map(a=>`<button type="button" aria-pressed="false">${a}</button>`).join('')}</div></div>
    <div id="fNd">${needsHTML()}</div>
    <div class="row"><button class="btn pri" id="fS" type="button">${id?'שמירה':'הוספה'}</button><a class="btn" href="#/kids">ביטול</a></div></div>`;
  $('#fN').value=k.name;$('#fA').value=k.age||'';$('#fG').value=k.grade||'';
  const mark=()=>$$('#fV button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===ava)));mark();
  $$('#fV button').forEach(b=>b.onclick=()=>{ava=b.textContent;mark()});
  const nd=id?needsOf(id):{l:[],snd:[]};needsBind($('#fNd'),nd);
  $('#fN').focus();
  $('#fS').onclick=()=>{
    const name=$('#fN').value.trim();if(!name){toast('כדאי לכתוב שם');$('#fN').focus();return}
    if(id){Object.assign(R.kids[id],{name,ava,age:$('#fA').value,grade:$('#fG').value,upd:Date.now(),auto:false});saveNeeds(id,nd)}
    else{
      /* the first real child takes the place of the stand-in the program started with, if it was never used */
      const unused=x=>{const sp=sumOf('speak',x),rd=sumOf('read',x);return R.kids[x].auto&&!(sp&&sp.sessions)&&!(rd&&(rd.stars||rd.practiceDays))};
      R.order.filter(unused).forEach(x=>{delete R.kids[x];R.order=R.order.filter(y=>y!==x);R.removed.push(x)});
      const nid=addKid({name,ava,age:$('#fA').value,grade:$('#fG').value});R.cur=nid;saveNeeds(nid,nd)}
    rosterChanged();toast(id?'נשמר':'נוסף, ועכשיו הוא מתרגל');go('#/kids');
  };
}

/* ============================================================
   AI tools
   ============================================================ */
const BUSY={n:0};
const STATE={gen:{world:'speak',kind:'words',snd:'',pos:'start',topic:'',free:'',level:'b',focus:'',conf:'',learned:false,psnd:''},genOut:null,chat:[],ctx:true,plan:null};
const TOPICS=['שבת קודש','החגים','החדר והמלמד','הבית והמשפחה','בעלי חיים','בטבע','כלי רכב','מידות טובות','חסד ועזרה'];
function viewAI(v){
  const tab=TOOLS.some(x=>x.id===ROUTE.sub)||ROUTE.sub==='key'?ROUTE.sub:'gen';const k=curKid();
  v.innerHTML=`<header class="vh"><h1>כלים חכמים</h1><p class="muted">בעזרת AI, בשביל <b id="aiKid"></b>.<span class="wideonly"> להחלפה לוחצים על התמונה של הילד.</span></p></header>
    <div class="studio"><nav class="tabs" aria-label="הכלים">${TOOL_GROUPS.map(([gid,gt])=>`<div class="tgrp">${gt}</div>`+TOOLS.filter(t=>t.grp===gid).map(t=>`<a href="#/ai/${t.id}" aria-current="${t.id===tab?'page':'false'}"><span class="${t.g}" aria-hidden="true">${t.ic}</span>${t.t}</a>`).join('')).join('')}
      ${IN_CLAUDE?'':`<a href="#/ai/key" aria-current="${tab==='key'?'page':'false'}"><span class="g4" aria-hidden="true">⟦key⟧</span>הגדרה</a>`}
      <div class="aistat"><span class="dot ${aiOk()?'on':''}"></span>${AI.mode==='claude'?'מחובר דרך Claude':AI.mode==='key'?'מחובר עם המפתח שלכם':IN_CLAUDE?'לא זמין בתצוגה הזאת':'עוד לא הוגדר מפתח'}</div></nav>
      <div>
      <label class="tpick"><span class="label">הכלי</span><select id="tPick">${TOOL_GROUPS.map(([gid,gt])=>`<optgroup label="${gt}">`+TOOLS.filter(t=>t.grp===gid).map(t=>`<option value="${t.id}" ${t.id===tab?'selected':''}>${t.t}</option>`).join('')+'</optgroup>').join('')}${IN_CLAUDE?'':`<option value="key" ${tab==='key'?'selected':''}>הגדרה</option>`}</select></label>
      <div id="tab"></div></div></div>`;
  $('#tPick').onchange=e=>go('#/ai/'+e.target.value);
  $('#aiKid').textContent=k?k.name:'';
  const t=$('#tab');
  if(!NO_AI_OK.has(tab)&&!aiOk()){noAI(t);return}
  (TABFN[tab]||tabGen)(t);
}
function noAI(t){
  t.innerHTML=IN_CLAUDE?`<div class="card stack"><h2>הכלים החכמים לא זמינים כאן</h2><p class="muted">בתצוגה הזאת אין גישה ל־Claude. אפשר לפתוח את התוכנה ב־Claude בחשבון שלכם, או להשתמש בגרסה שב־GitHub עם מפתח.</p></div>`
    :`<div class="card stack"><h2>עוד צעד קטן</h2><p>כדי להשתמש בכלים החכמים מחוץ ל־Claude צריך מפתח אישי של Anthropic. ההגדרה לוקחת דקה.</p><div class="row"><a class="btn ai lg" href="#/ai/key">⟦key⟧ להגדרת המפתח</a></div></div>`;
}
function busy(btn,on,label){BUSY.n+=on?1:-1;if(btn){btn.disabled=on;if(on){btn.dataset.l=btn.innerHTML;btn.innerHTML='<span class="spin" aria-hidden="true"></span> '+esc(label||'רגע…')}else if(btn.dataset.l)btn.innerHTML=btn.dataset.l}}
function errBox(box,e){box.innerHTML='<div class="note" role="alert" style="border-color:var(--bad);color:var(--bad)"></div>';box.firstChild.textContent=errText(e)}
function copy(text){
  const done=()=>toast('הועתק');
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(done,fallback);else fallback();
  function fallback(){const ta=document.createElement('textarea');ta.value=text;ta.style.cssText='position:fixed;opacity:0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');done()}catch(e){toast('לא הצלחתי להעתיק')}ta.remove()}
}
function seg(id,opts,val,on){return `<div class="seg" id="${id}" role="group">${opts.map(([v,t])=>`<button type="button" data-v="${v}" aria-pressed="${v===val}">${t}</button>`).join('')}</div>`}
function bindSeg(id,on){$$('#'+id+' button').forEach(b=>b.onclick=()=>{$$('#'+id+' button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));on(b.dataset.v)})}
const ageLine=()=>{const k=curKid();return k?(k.age?`גיל הילד: ${k.age}.`:k.grade?`כיתה: ${k.grade}.`:'גיל הילד: 5 עד 7.'):''};

/* ---------- 1. practice maker ---------- */
function tabGen(t){
  const G=STATE.gen,cat=W.speak.api?W.speak.api.catalog():null;
  const sounds=cat?cat.sounds:[];if(!G.snd&&sounds.length)G.snd=sounds[0].id;
  t.innerHTML=`<div class="card stack">
    <div class="row" style="justify-content:space-between"><h2>יוצר תרגולים</h2>${seg('gW',[['speak','⟦record_voice_over⟧ מדברים בקלות'],['read','⟦menu_book⟧ קוראים בקלות']],G.world)}</div>
    <div id="gKind"></div>
    <div id="gOpts" class="stack"></div>
    <div class="field"><span class="label">נושא</span><div class="chips" id="gT">${TOPICS.map(x=>`<button type="button" class="chip" aria-pressed="${G.topic===x}">${x}</button>`).join('')}</div>
      <input type="text" id="gF" maxlength="80" placeholder="או נושא משלכם, למשל: הסוכה שבנינו, טיול לגן החיות"></div>
    <div class="row"><button class="btn ai lg" id="gGo" type="button">⟦auto_awesome⟧ ליצור</button><span class="small muted">${esc(ageLine())}</span></div>
  </div><div id="gOut" class="out" style="margin-top:18px"></div>`;
  $('#gF').value=G.free;$('#gF').oninput=e=>{G.free=e.target.value;if(G.free){G.topic='';$$('#gT .chip').forEach(c=>c.setAttribute('aria-pressed','false'))}};
  $$('#gT .chip').forEach(c=>c.onclick=()=>{G.topic=G.topic===c.textContent?'':c.textContent;$$('#gT .chip').forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===G.topic)))});
  bindSeg('gW',v=>{G.world=v;G.kind=v==='speak'?'words':'passage';kinds()});
  function kinds(){
    const ks=G.world==='speak'?[['words','מילים לצליל'],['pairs','זוגות לבלבול'],['story','סיפור ושאלות'],['personal','סיפור אישי'],['retell','סיפור לסיפור מחדש']]:[['passage','קטע קריאה מנוקד'],['personal','סיפור אישי לקריאה']];
    if(!ks.some(x=>x[0]===G.kind))G.kind=ks[0][0];
    $('#gKind').innerHTML=`<div class="field"><span class="label">מה ליצור</span>${seg('gK',ks,G.kind)}</div>`;bindSeg('gK',v=>{G.kind=v;opts()});opts();
  }
  function opts(){
    const o=$('#gOpts');
    if(G.kind==='words'){
      o.innerHTML=`<div class="row" style="align-items:flex-end"><label class="field" style="flex:1 1 160px"><span class="label">צליל</span><select id="gS">${sounds.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>
        <div class="field" style="flex:3 1 300px"><span class="label">מקום הצליל במילה</span>${seg('gP',[['start','בהתחלה'],['middle','באמצע'],['end','בסוף'],['any','מעורב']],G.pos)}</div></div>`;
      $('#gS').value=G.snd;$('#gS').onchange=e=>G.snd=e.target.value;bindSeg('gP',v=>G.pos=v);
    }else if(G.kind==='passage'){
      o.innerHTML=`<div class="field"><span class="label">רמה</span>${seg('gL',[['a','מתחילים: משפטים קצרים'],['b','קטע קצר'],['c','קטע ארוך יותר']],G.level)}</div>
        <label class="field"><span class="label">אותיות או תנועות להדגיש (לא חובה)</span><input type="text" id="gFo" maxlength="40" placeholder="למשל: חיריק, ש ו־ס"></label>
        <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" id="gLe" style="width:20px;height:20px" ${G.learned?'checked':''}> <span>רק אותיות ותנועות ש<b id="gLk"></b> כבר למד ב"לימוד קריאה"</span></label><p class="small muted" id="gLi"></p>`;
      bindSeg('gL',v=>G.level=v);$('#gFo').value=G.focus;$('#gFo').oninput=e=>G.focus=e.target.value;
      $('#gLk').textContent=curKid()?curKid().name:'הילד';
      const showL=()=>{const L=learnedNow();$('#gLi').textContent=!G.learned?'':!L?'העולם של הקריאה עוד נטען.':!L.started?'עוד לא סיימו אף שיעור ב"לימוד קריאה". הקטע ייכתב בלי ההגבלה.':L.all?'כל השיעורים כבר נלמדו: אין צורך בהגבלה.':
        `עד שיעור ${L.lesson} מתוך ${L.lessons}. אותיות: ${L.letters.join(' ')}. תנועות: ${L.vowelNames.join(', ')}.`};
      $('#gLe').onchange=e=>{G.learned=e.target.checked;showL()};showL();
    }else if(G.kind==='pairs'){
      o.innerHTML=`<div class="field"><span class="label">מה הילד מבלבל?</span><div class="chips" id="gC">${CONFS.map(x=>`<button type="button" class="chip" aria-pressed="${G.conf===x}">${x}</button>`).join('')}</div>
        <input type="text" id="gCf" maxlength="40" placeholder="או בלבול אחר, למשל: ק ו־ט"></div><p class="small muted">ה-AI יוצר זוגות מילים שההבדל ביניהן הוא רק הצליל הזה (קוֹף / תּוֹף). בתרגול הילד שומע ובוחר תמונה, ואחר כך אומר בעצמו.</p>`;
      $('#gCf').value=CONFS.includes(G.conf)?'':G.conf;$('#gCf').oninput=e=>{G.conf=e.target.value.trim();$$('#gC .chip').forEach(c=>c.setAttribute('aria-pressed','false'))};
      $$('#gC .chip').forEach(c=>c.onclick=()=>{G.conf=c.textContent;$('#gCf').value='';$$('#gC .chip').forEach(x=>x.setAttribute('aria-pressed',String(x===c)))});
    }else if(G.kind==='personal'){
      const me=xk().me||{};
      o.innerHTML=`<p class="small muted">סיפור ש<b id="gPk"></b> הוא הגיבור שלו. מה שתכתבו כאן נשמר רק בשביל הסיפורים, ואפשר להשאיר ריק.</p>
        <div class="row" style="align-items:flex-end"><label class="field" style="flex:1 1 220px"><span class="label">מה הוא אוהב</span><input type="text" id="gMl" maxlength="80" placeholder="למשל: רכבות, לבנות בקוביות, החתול שלנו"></label>
        <label class="field" style="flex:1 1 220px"><span class="label">מי במשפחה</span><input type="text" id="gMf" maxlength="80" placeholder="למשל: אבא, סבא משה, האח הקטן יוסי"></label></div>
        ${G.world==='speak'?`<label class="field" style="max-width:280px"><span class="label">צליל לתרגל בסיפור (לא חובה)</span><select id="gPs"><option value="">בלי</option>${sounds.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label>`:''}`;
      $('#gPk').textContent=curKid()?curKid().name:'הילד';$('#gMl').value=me.likes||'';$('#gMf').value=me.family||'';
      const keep=()=>{const x=xk();x.me={likes:$('#gMl').value.trim(),family:$('#gMf').value.trim()};saveX()};$('#gMl').onchange=keep;$('#gMf').onchange=keep;
      if($('#gPs')){$('#gPs').value=G.psnd;$('#gPs').onchange=e=>G.psnd=e.target.value}
    }else o.innerHTML=`<p class="small muted">${G.kind==='story'?'סיפור קצר להקראה, ושלוש או ארבע שאלות הבנה עם תשובות לבחירה.':'סיפור קצר עם התחלה, אמצע וסוף ברורים. הילד שומע אותו ומספר מחדש, והמיקרופון והבדיקה עוזרים לסמן.'}</p>`;
  }
  kinds();
  $('#gGo').onclick=()=>generate($('#gGo'));
  if(STATE.genOut)showGen(STATE.genOut);
}
const Q_SCHEMA={type:'array',items:{type:'object',additionalProperties:false,required:['q','options','answer'],properties:{q:{type:'string'},options:{type:'array',items:{type:'string'}},answer:{type:'integer'}}}};
async function generate(btn){
  const G=STATE.gen,cat=W.speak.api?W.speak.api.catalog():{sounds:[]},topic=G.free.trim()||G.topic||'נושא מחיי הילד, לבחירתך';
  const sname=(cat.sounds.find(s=>s.id===G.snd)||{}).name||G.snd;
  let task,schema;
  if(G.kind==='words'){
    const pos={start:'בתחילת המילה',middle:'באמצע המילה',end:'בסוף המילה',any:'בהתחלה, באמצע ובסוף (מעורב)'}[G.pos];
    task=`צור רשימה של 12 מילים לתרגול הגייה של הצליל "${sname}" ${pos}. ${ageLine()} נושא מועדף: ${topic}.
מילים מוחשיות ומוכרות לילד (שמות עצם), שאפשר להראות כל אחת בסמל אמוג'י אחד של חפץ, מאכל, בעל חיים או מקום. בלי אמוג'י של אנשים.
w: המילה עם ניקוד מלא. e: אמוג'י אחד. title: כותרת קצרה לתרגול (בלי ניקוד).`;
    schema={type:'object',additionalProperties:false,required:['title','words'],properties:{title:{type:'string'},words:{type:'array',items:{type:'object',additionalProperties:false,required:['w','e'],properties:{w:{type:'string'},e:{type:'string'}}}}}};
  }else if(G.kind==='story'){
    task=`כתוב סיפור קצר להקראה לילד (5 עד 8 משפטים) בנושא: ${topic}. ${ageLine()}
text: הסיפור עם ניקוד מלא. title: שם הסיפור עם ניקוד. questions: 4 שאלות הבנה עם ניקוד, לכל אחת 3 תשובות קצרות לבחירה (options), ו־answer הוא מספר התשובה הנכונה מ־0.`;
    schema={type:'object',additionalProperties:false,required:['title','text','questions'],properties:{title:{type:'string'},text:{type:'string'},questions:Q_SCHEMA}};
  }else if(G.kind==='retell'){
    task=`כתוב סיפור קצר מאוד (4 עד 6 משפטים) שילד יספר מחדש, בנושא: ${topic}. ${ageLine()}
חייבים להיות בו בבירור: מי, איפה או מתי, מה קרה (בעיה או אירוע), ואיך זה נגמר. text: הסיפור עם ניקוד מלא. title: שם הסיפור עם ניקוד.`;
    schema={type:'object',additionalProperties:false,required:['title','text'],properties:{title:{type:'string'},text:{type:'string'}}};
  }else if(G.kind==='pairs'){
    const c=G.conf.trim();if(!c){toast('בחרו מה הילד מבלבל');return}
    task=`צור 8 זוגות מילים מינימליים לתרגול שמיעה והגייה לילד שמבלבל בין: ${c}. ${ageLine()}
בכל זוג שתי מילים שההבדל היחיד ביניהן הוא הצליל הזה (למשל לבלבול ק/ת: קוֹף / תּוֹף). שתי המילים מוכרות לילד, מוחשיות, ואפשר להראות כל אחת באמוג'י אחד של חפץ, מאכל, בעל חיים או מקום (בלי אנשים). אם אין מספיק זוגות מושלמים, הבא פחות זוגות ולא זוגות לא נכונים.
a ו־b: w = המילה עם ניקוד מלא, e = אמוג'י אחד. title: כותרת קצרה (בלי ניקוד).`;
    schema={type:'object',additionalProperties:false,required:['title','pairs'],properties:{title:{type:'string'},pairs:{type:'array',items:{type:'object',additionalProperties:false,required:['a','b'],properties:{a:WE,b:WE}}}}};
  }else if(G.kind==='personal'){
    const k=curKid(),me=xk().me||{},ps=G.world==='speak'&&G.psnd?(cat.sounds.find(s=>s.id===G.psnd)||{}).name:'';
    task=`כתוב סיפור אישי קצר (6 עד 9 משפטים) שהגיבור שלו הוא ילד בשם ${k?k.name:'הילד'}. ${ageLine()} נושא: ${topic}.
${me.likes?`הוא אוהב: ${me.likes}.`:''}${me.family?` במשפחה: ${me.family}.`:''} השתמש בפרטים בעדינות ובטבעיות, בלי להמציא עליו דברים מביכים. הסיפור חם, עם התחלה, אמצע וסוף, וסוף טוב.
${ps?`כלול הרבה מילים עם הצליל "${ps}".`:''}${G.world==='read'?' המשפטים קצרים והמילים פשוטות, כי הילד יקרא אותו בעצמו.':''}
text: הסיפור עם ניקוד מלא. title: שם הסיפור עם ניקוד. questions: 3 שאלות הבנה עם ניקוד, 3 תשובות קצרות לכל אחת, answer מספר הנכונה מ־0.`;
    schema={type:'object',additionalProperties:false,required:['title','text','questions'],properties:{title:{type:'string'},text:{type:'string'},questions:Q_SCHEMA}};
  }else{
    const lv={a:'4 עד 5 משפטים קצרים מאוד, מילים של 1 עד 3 הברות',b:'קטע של 6 עד 8 משפטים',c:'קטע של 10 עד 14 משפטים'}[G.level];
    const L=G.learned?learnedNow():null;LIMIT=L&&L.started&&!L.all?L:null;
    task=`כתוב קטע קריאה לילד שלומד לקרוא: ${lv}, בנושא: ${topic}. ${ageLine()}${G.focus.trim()?` הרבה מילים עם: ${G.focus.trim()}.`:''}${LIMIT?`
חשוב מאוד: הילד למד רק את האותיות האלה: ${LIMIT.letters.join(' ')}, ורק את התנועות האלה: ${LIMIT.vowelNames.join(', ')}. השתמש אך ורק בהן: בלי שום אות או תנועה אחרת (גם לא שווא, אם הוא לא ברשימה). מילים שהוא כבר קרא: ${LIMIT.words.slice(-15).join(' ')}. הקטע יכול להיות קצר יותר מהרגיל כדי לעמוד בזה.`:''}
text: הקטע עם ניקוד מלא ומדויק, בלי סימנים מיוחדים. title: כותרת עם ניקוד. questions: 3 שאלות הבנה עם ניקוד, 3 תשובות קצרות לכל אחת, answer מספר הנכונה מ־0.`;
    schema={type:'object',additionalProperties:false,required:['title','text','questions'],properties:{title:{type:'string'},text:{type:'string'},questions:Q_SCHEMA}};
  }
  const out=$('#gOut');busy(btn,true,'יוצר…');out.innerHTML='<div class="card think"><span class="spin"></span> ה-AI כותב, זה לוקח כמה שניות…</div>';
  try{
    let r=await aiJSON(task,schema,{tier:'default'});let bad=[];
    if(G.kind==='passage'&&LIMIT){bad=outside(r.text||'',LIMIT);
      if(bad.length){out.innerHTML='<div class="card think"><span class="spin"></span> בודק שהקטע משתמש רק במה שנלמד, ומתקן…</div>';
        r=await aiJSON(task+`\n\nבניסיון הקודם היו אותיות או תנועות שהילד עוד לא למד: ${bad.join(' ')}. כתוב קטע חדש בלעדיהן.`,schema,{tier:'default'});bad=outside(r.text||'',LIMIT)}}
    const res={kind:G.kind,world:G.world,snd:G.snd,conf:G.conf,bad,limited:!!(G.kind==='passage'&&LIMIT),title:String(r.title||''),text:String(r.text||''),
      pairs:(r.pairs||[]).filter(p=>p&&p.a&&p.b&&p.a.w&&p.b.w).slice(0,12).map(p=>({a:{w:String(p.a.w).trim(),e:safeEmoji(p.a.e)},b:{w:String(p.b.w).trim(),e:safeEmoji(p.b.e)}})),
      words:(r.words||[]).filter(x=>x&&x.w).slice(0,20).map(x=>({w:String(x.w).trim(),e:safeEmoji(x.e)})),
      questions:(r.questions||[]).filter(q=>q&&q.q&&Array.isArray(q.options)&&q.options.length>1).slice(0,6).map(q=>({q:String(q.q),options:q.options.map(String).slice(0,4),answer:Math.max(0,Math.min(q.options.length-1,Number(q.answer)||0))}))};
    if(res.kind==='words'?!res.words.length:res.kind==='pairs'?!res.pairs.length:!res.text){throw {code:'invalid_json'}}
    STATE.genOut=res;busy(btn,false);showGen(res);
  }catch(e){busy(btn,false);errBox(out,e)}
}
function genText(r){
  let s=(r.title?r.title+'\n\n':'');
  if(r.kind==='words')s+=r.words.map(x=>x.e+' '+x.w).join('\n');else if(r.kind==='pairs')s+=r.pairs.map(p=>p.a.w+' / '+p.b.w).join('\n');else s+=r.text;
  if(r.questions&&r.questions.length)s+='\n\nשאלות:\n'+r.questions.map((q,i)=>`${i+1}. ${q.q}\n   ${q.options.map((o,j)=>(j===q.answer?'✓ ':'')+o).join(' / ')}`).join('\n');
  return s;
}
function showGen(r){
  const out=$('#gOut');if(!out)return;
  out.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2 class="hw" id="oT"></h2><span class="small muted">נוצר ב-AI · כדאי לעבור עליו לפני שמתרגלים</span></div><div id="oB"></div>
    <div class="row" id="oA"></div></div>`;
  $('#oT').textContent=r.title;const b=$('#oB');
  if(r.kind==='pairs'){b.innerHTML='<div class="wordsg pairsg"></div>';r.pairs.forEach(p=>{const d=document.createElement('div');d.innerHTML='<span class="e"></span><b class="hw"></b><span class="vs">או</span><span class="e"></span><b class="hw"></b>';
    const c=d.children;c[0].textContent=p.a.e;c[1].textContent=p.a.w;c[3].textContent=p.b.e;c[4].textContent=p.b.w;$('.wordsg',b).appendChild(d)})}
  else if(r.kind==='words'){b.innerHTML='<div class="wordsg"></div>';r.words.forEach(x=>{const d=document.createElement('div');d.innerHTML='<span class="e"></span><b class="hw"></b>';d.firstChild.textContent=x.e;d.lastChild.textContent=x.w;$('.wordsg',b).appendChild(d)})}
  else{const p=document.createElement('p');p.className='hw big';p.style.margin='0';p.textContent=r.text;b.appendChild(p);
    if(r.questions.length){const h=document.createElement('h3');h.textContent='שאלות הבנה';h.style.marginTop='14px';b.appendChild(h);
      const ol=document.createElement('ol');ol.className='qs hw';r.questions.forEach(q=>{const li=document.createElement('li');li.textContent=q.q;const sp=document.createElement('span');
        q.options.forEach((o,j)=>{const x=document.createElement(j===q.answer?'b':'span');if(j===q.answer)x.className='ok';x.textContent=(j?' · ':'')+o+(j===q.answer?' ✓':'');sp.appendChild(x)});li.appendChild(sp);ol.appendChild(li)});b.appendChild(ol)}}
  const A=$('#oA'),sp=W.speak.api,rd=W.read.api;
  const btn=(label,cls,fn)=>{const x=document.createElement('button');x.type='button';x.className='btn '+cls;x.textContent=label;x.onclick=fn;A.appendChild(x);return x};
  const speechText=r.kind==='words'?r.words.map(x=>x.w).join(', '):r.kind==='pairs'?r.pairs.map(p=>p.a.w+', '+p.b.w).join('. '):r.text;
  if(sp)btn('⟦volume_up⟧ להקשיב','',()=>sp.say(speechText));
  const opt=r.kind==='words'?{kind:'words',title:r.title,snd:r.snd,words:r.words}:r.kind==='pairs'?{kind:'pairs',title:r.title,pairs:r.pairs,c:r.conf,n:Math.min(16,r.pairs.length*2)}:r.world==='read'?null:{kind:r.kind==='personal'?'story':r.kind,title:r.title,text:r.text,questions:r.questions};
  if(opt&&sp){
    btn('⟦play_arrow⟧ לתרגל עכשיו','pri',()=>{sp.start('custom',opt);go('#/speak')});
    const hw=btn('⟦assignment⟧ הוספה לשיעורי הבית','',()=>{if(sp.addHomework(R.cur,{act:'custom',opt,freq:3,note:''})){toast('נוסף לשיעורי הבית של '+curKid().name);hw.disabled=true}else toast('לא הצלחתי להוסיף')});
  }
  if(r.limited){const n=document.createElement('p');n.className='small';n.style.margin='10px 0 0';n.style.color=r.bad.length?'var(--bad)':'var(--ok)';
    n.textContent=r.bad.length?'שימו לב: בקטע יש גם סימנים שעוד לא נלמדו: '+r.bad.join(' ')+'. אפשר ליצור שוב, או לעזור לילד בהם.':'⟦check⟧ נבדק: בקטע יש רק אותיות ותנועות שהילד כבר למד.';b.appendChild(n)}
  if((r.kind==='passage'||(r.kind==='personal'&&r.world==='read'))&&rd)btn('⟦menu_book⟧ לקרוא בקוראים בקלות','teal',()=>{rd.openText({title:r.title,text:r.text,q:(r.questions||[]).map(q=>({t:q.q,o:[q.options[q.answer],...q.options.filter((_,j)=>j!==q.answer)]}))});go('#/read')});
  btn('📋 העתקה','',()=>copy(genText(r)));
  btn('⟦refresh⟧ ליצור אחר','',()=>generate(null));
}

/* ---------- 2. retelling check ---------- */
function tabRetell(t){
  const sp=W.speak.api;
  t.innerHTML=`<div class="card stack"><h2>בדיקת סיפור בקול</h2>
    <p>סיפור מחדש הוא אחד התרגולים החשובים לשפה: הילד צריך להבין, לזכור ולסדר את הדברים במילים שלו.</p>
    <ol class="stack" style="gap:8px;margin:0;padding-inline-start:22px"><li>הילד שומע סיפור קצר מהקריין.</li><li>לוחצים "להקליט", והילד מספר את הסיפור במילים שלו. התוכנה רושמת את מה שהוא אומר.</li>
      <li>לוחצים "בדיקה של הסיפור": ה-AI מסמן מה הילד כלל (מי, איפה, מה קרה, הסוף והסדר), כותב מילה טובה לילד והצעה למבוגר.</li><li>המבוגר מתקן את הסימון אם צריך, ומסיים.</li></ol>
    <div class="row"><button class="btn ai lg" id="rGo" type="button">⟦mic⟧ להתחיל עם סיפור מהתוכנה</button><a class="btn lg" href="#/ai/gen">⟦wand_stars⟧ ליצור סיפור חדש</a></div>
    <p class="small muted">${listen.ok()?'':'המיקרופון לא זמין במכשיר או בדפדפן הזה (עובד בכרום ובאפליקציית Claude). אפשר לתרגל גם בלי, והמבוגר מסמן לבד. '}${aiOk()?'':'הבדיקה ב-AI תופיע אחרי שתגדירו את הכלים החכמים.'}</p></div>`;
  $('#rGo').onclick=()=>{if(!sp){toast('העולם עוד נטען. נסו שוב בעוד רגע.');return}sp.start('story',{mode:'retell',n:4});go('#/speak')};
}

/* ---------- 3. assistant ---------- */
const ASK=['איך לתרגל בבית את הצליל ר בלי שהילד יתעייף?','הילד מתבלבל בין ש ל־ס בקריאה. מה אפשר לעשות?','רעיון למשחק קצר לשבת שמחזק אוצר מילים','מה לשים לב כשהילד מספר סיפור?','איך לעודד ילד שמתבייש לדבר בחדר?'];
function mdHTML(s){
  const lines=esc(s).split('\n');let h='',list='';
  const inl=x=>x.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^#{1,4}\s*(.+)$/,'<b>$1</b>');
  const close=()=>{if(list){h+=`</${list}>`;list=''}};
  lines.forEach(l=>{const t=l.trim();let m;
    if((m=t.match(/^[-•*]\s+(.*)$/))){if(list!=='ul'){close();h+='<ul>';list='ul'}h+=`<li>${inl(m[1])}</li>`}
    else if((m=t.match(/^\d+[.)]\s+(.*)$/))){if(list!=='ol'){close();h+='<ol>';list='ol'}h+=`<li>${inl(m[1])}</li>`}
    else{close();if(t)h+=`<p>${inl(t)}</p>`}});
  close();return h;
}
function tabChat(t){
  const k=curKid();
  t.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2>עוזר להורה ולמלמד</h2>${STATE.chat.length?'<button class="btn sm" id="cClr" type="button">שיחה חדשה</button>':''}</div>
      <label class="row" style="gap:10px;cursor:pointer;flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="cCtx" style="width:20px;height:20px;flex:none;margin-top:2px" ${STATE.ctx?'checked':''}> <span>לצרף את נתוני ההתקדמות של <b id="cK"></b>, כדי שהתשובות יתאימו לו</span></label>
      <div class="chat" id="cLog" aria-live="polite"></div>
      <div class="chips" id="cAsk">${STATE.chat.length?'':ASK.map(q=>`<button type="button" class="chip">${esc(q)}</button>`).join('')}</div></div>
    <div class="composer"><textarea id="cIn" rows="1" placeholder="מה תרצו לשאול?" aria-label="שאלה"></textarea><button class="btn ai" id="cGo" type="button">שליחה</button></div>
    <p class="small muted" style="margin-top:10px">העוזר נותן רעיונות והסברים כלליים. הוא לא מאבחן ולא פוסק הלכה: לשאלות כאלה פונים לקלינאי תקשורת או לרב.</p>`;
  $('#cK').textContent=k?k.name:'';
  $('#cCtx').onchange=e=>STATE.ctx=e.target.checked;
  if($('#cClr'))$('#cClr').onclick=()=>{STATE.chat=[];tabChat(t)};
  const log=$('#cLog');STATE.chat.forEach(m=>bubble(log,m.role,m.content));
  $$('#cAsk .chip').forEach(c=>c.onclick=()=>{$('#cIn').value=c.textContent;send()});
  const inp=$('#cIn');inp.oninput=()=>{inp.style.height='auto';inp.style.height=Math.min(180,inp.scrollHeight)+'px'};
  inp.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}};
  $('#cGo').onclick=send;
  async function send(){
    const q=inp.value.trim();if(!q||BUSY.n)return;inp.value='';inp.oninput();$('#cAsk').innerHTML='';
    STATE.chat.push({role:'user',content:q});bubble(log,'user',q);
    const el=bubble(log,'assistant','');el.innerHTML='<span class="spin" aria-hidden="true"></span> <span class="muted">חושב…</span>';
    const k=curKid();let ctx='';
    if(STATE.ctx&&k)ctx=`\n\nנתוני התרגול של הילד (לשימושך, אל תצטט מספרים בלי צורך):\nשם: ${k.name}${k.age?', גיל '+k.age:''}${k.grade?', כיתה '+k.grade:''}\nמדברים בקלות: ${JSON.stringify(sumOf('speak'))}\nקוראים בקלות: ${JSON.stringify(sumOf('read'))}`;
    const head=GUIDE+`\n\nאתה משוחח עם הורה או מלמד. ענה בעברית, בקצרה ובאופן מעשי: כמה משפטים או רשימה קצרה, בלי הקדמות. אם יש בשאלה סימן לקושי משמעותי, המלץ בעדינות על בדיקה אצל קלינאי תקשורת.`+ctx;
    const msgs=STATE.chat.slice(-12).map((m,i,a)=>({role:m.role,content:i===0?head+'\n\nהשאלה:\n'+m.content:m.content}));
    if(msgs[0].role!=='user')msgs.shift();
    busy($('#cGo'),true,'…');
    try{const txt=await aiChat(msgs,s=>{if(s)el.innerHTML=mdHTML(s);log.lastElementChild.scrollIntoView({block:'nearest'})});
      el.innerHTML=mdHTML(txt);STATE.chat.push({role:'assistant',content:txt})}
    catch(e){el.textContent=errText(e);STATE.chat.pop()}
    finally{busy($('#cGo'),false)}
  }
}
function bubble(log,role,text){const d=document.createElement('div');d.className='msg '+(role==='user'?'me':'ai');if(role==='user')d.textContent=text;else d.innerHTML=mdHTML(text);log.appendChild(d);return d}

/* ---------- 4. report and weekly plan ---------- */
const PLAN_SCHEMA={type:'object',additionalProperties:false,required:['headline','strengths','focus','forParents','plan'],properties:{
  headline:{type:'string'},strengths:{type:'array',items:{type:'string'}},focus:{type:'array',items:{type:'string'}},forParents:{type:'array',items:{type:'string'}},
  plan:{type:'array',items:{type:'object',additionalProperties:false,required:['world','title','why','perWeek','area','mode','sound','level','view'],properties:{
    world:{type:'string',enum:['speak','read']},title:{type:'string'},why:{type:'string'},perWeek:{type:'integer'},area:{type:'string'},mode:{type:'string'},sound:{type:'string'},level:{type:'integer'},view:{type:'string'}}}}}};
function tabPlan(t){
  const k=curKid();
  t.innerHTML=`<div class="card stack"><h2>דוח ותוכנית שבועית</h2>
    <p>ה-AI קורא את ההתקדמות של <b id="pK"></b> בשני העולמות, כותב סיכום קצר להורים, ומציע תוכנית לשבוע הקרוב. את המשימות של מדברים בקלות אפשר להוסיף לשיעורי הבית בלחיצה.</p>
    <div class="row"><button class="btn ai lg" id="pGo" type="button">⟦auto_awesome⟧ להכין דוח ותוכנית</button></div></div><div id="pOut" class="out" style="margin-top:18px"></div>`;
  $('#pK').textContent=k?k.name:'';
  $('#pGo').onclick=()=>makePlan($('#pGo'));
  if(STATE.plan&&STATE.plan.kid===R.cur)showPlan(STATE.plan);
}
async function makePlan(btn){
  const k=curKid(),sp=sumOf('speak'),rd=sumOf('read'),cat=W.speak.api?W.speak.api.catalog():null,views=W.read.api?JSON.parse(JSON.stringify(W.read.api.views)):{};
  if(!sp&&!rd){toast('העולמות עוד נטענים. נסו שוב בעוד רגע.');return}
  const menu=cat?`אפשרויות במדברים בקלות (world="speak"):
- area="artic" (היגוי): sound אחד מתוך ${JSON.stringify(cat.sounds.map(s=>s.id+'='+s.name))}, level מ־1 עד 7: ${cat.levels.map(L=>L.n+'='+L.t).join(', ')}. mode="".
${Object.entries(cat.modes).map(([a,ms])=>`- area="${a}": mode אחד מתוך ${ms.map(m=>m.id+'='+m.t).join(', ')}. sound="", level=0.`).join('\n')}`:'';
  const task=`הכן דוח קצר ותוכנית לשבוע הקרוב לילד ${k.name}${k.age?' בן '+k.age:''}${k.grade?', כיתה '+k.grade:''}, לפי נתוני התרגול.
headline: משפט פתיחה חם ומדויק להורים. strengths: 2 עד 4 דברים שהולכים טוב (לפי הנתונים). focus: 2 עד 3 דברים לחזק. forParents: 2 עד 4 טיפים מעשיים לבית.
plan: 3 עד 5 משימות לשבוע, לא יותר. בכל משימה: title קצר, why (משפט אחד: למה), perWeek (2 עד 5).
${menu}
אפשרויות בקוראים בקלות (world="read"): view אחד מתוך ${JSON.stringify(views)}. area="", mode="", sound="", level=0.
בעולם שבו משימה לא צריכה שדה, השאר אותו ריק או 0. אם יש מעט נתונים, אמור זאת בעדינות והצע התחלה פשוטה. אל תאבחן.
נתוני מדברים בקלות: ${JSON.stringify(sp)}
נתוני קוראים בקלות: ${JSON.stringify(rd)}`;
  const out=$('#pOut');busy(btn,true,'מכין…');out.innerHTML='<div class="card think"><span class="spin"></span> ה-AI קורא את הנתונים וכותב…</div>';
  try{const r=await aiJSON(task,PLAN_SCHEMA,{tier:'complex',effort:'medium'});STATE.plan=Object.assign({kid:R.cur},r);busy(btn,false);showPlan(STATE.plan)}
  catch(e){busy(btn,false);errBox(out,e)}
}
/* a plan line the speech world can really run: its activity, with the options it expects */
function planTask(p,cat){
  if(p.world!=='speak'||!cat)return null;
  if(p.area==='artic'){if(!cat.sounds.some(s=>s.id===p.sound))return null;const lvl=Math.max(1,Math.min(7,Number(p.level)||1));return {act:'artic',opt:{snd:p.sound,lvl,n:10}}}
  const ms=cat.modes[p.area];if(!ms||!ms.some(m=>m.id===p.mode))return null;
  const opt={mode:p.mode,n:10};return {act:p.area,opt};
}
function showPlan(P){
  const out=$('#pOut');if(!out)return;const sp=W.speak.api,rd=W.read.api,cat=sp?sp.catalog():null,views=rd?rd.views:{};
  out.innerHTML=`<div class="card stack rep"><h2 id="rH"></h2><span class="small muted">נכתב ב-AI לפי נתוני התרגול · הוא אינו אבחון</span>
      <div class="row" style="align-items:flex-start;gap:18px"><div style="flex:1 1 220px"><h3>מה הולך טוב</h3><ul id="rS"></ul></div><div style="flex:1 1 220px"><h3>מה לחזק</h3><ul id="rF"></ul></div></div>
      <div><h3>טיפים לבית</h3><ul id="rP"></ul></div></div>
    <div class="card stack"><div class="row" style="justify-content:space-between"><h2>התוכנית לשבוע</h2><div class="row"><button class="btn sm" id="pAll" type="button">⟦assignment⟧ להוסיף את כל משימות הדיבור</button><button class="btn sm" id="pCp" type="button">⟦content_copy⟧ העתקה</button></div></div><div class="plan" id="pL"></div></div>`;
  $('#rH').textContent=P.headline||'';
  const li=(ul,a)=>(a||[]).forEach(x=>{const l=document.createElement('li');l.textContent=x;$(ul).appendChild(l)});
  li('#rS',P.strengths);li('#rF',P.focus);li('#rP',P.forParents);
  const adds=[];
  (P.plan||[]).forEach(p=>{
    const d=document.createElement('div');d.className='pi';
    d.innerHTML=`<div><span class="w ${p.world==='read'?'read':'speak'}">${p.world==='read'?'קוראים':'מדברים'}</span><b class="t"></b><div class="small muted y"></div><div class="small f"></div></div><div class="row a" style="flex:none"></div>`;
    $('.t',d).textContent=p.title;$('.y',d).textContent=p.why;$('.f',d).textContent=(p.perWeek||3)+' פעמים בשבוע';
    const A=$('.a',d),task=planTask(p,cat);
    if(task&&sp){const b=document.createElement('button');b.type='button';b.className='btn sm pri';b.textContent='⟦assignment⟧ לשיעורי הבית';
      const add=()=>{if(b.disabled)return;if(sp.addHomework(P.kid,{act:task.act,opt:task.opt,freq:p.perWeek||3,note:String(p.title||'').slice(0,80)})){b.disabled=true;b.textContent='⟦check⟧ נוסף'}};
      b.onclick=()=>{add();toast('נוסף לשיעורי הבית')};adds.push(add);A.appendChild(b)}
    if(p.world==='read'&&rd&&views[p.view]){const b=document.createElement('button');b.type='button';b.className='btn sm teal';b.textContent='⟦menu_book⟧ לפתוח';b.onclick=()=>{rd.open(p.view);go('#/read')};A.appendChild(b)}
    $('#pL').appendChild(d);
  });
  $('#pAll').hidden=!adds.length;$('#pAll').onclick=()=>{adds.forEach(f=>f());toast('המשימות נוספו לשיעורי הבית');$('#pAll').disabled=true};
  $('#pCp').onclick=()=>copy(`${P.headline}\n\nמה הולך טוב:\n${(P.strengths||[]).map(x=>'• '+x).join('\n')}\n\nמה לחזק:\n${(P.focus||[]).map(x=>'• '+x).join('\n')}\n\nטיפים לבית:\n${(P.forParents||[]).map(x=>'• '+x).join('\n')}\n\nהתוכנית לשבוע:\n${(P.plan||[]).map((p,i)=>`${i+1}. ${p.title} (${p.perWeek||3} פעמים בשבוע): ${p.why}`).join('\n')}`);
}

/* ---------- the person's own key (outside Claude) ---------- */
function tabKey(t){
  const has=!!getKey();
  t.innerHTML=`<div class="card stack"><h2>הגדרת הכלים החכמים</h2>
    <p>מחוץ ל־Claude, הכלים החכמים עובדים עם מפתח אישי של Anthropic (החברה שמפתחת את Claude).</p>
    <ol class="stack" style="gap:6px;margin:0;padding-inline-start:22px"><li>נכנסים ל־<b dir="ltr">console.anthropic.com</b> ופותחים חשבון.</li><li>ב־API Keys יוצרים מפתח חדש ומעתיקים אותו.</li><li>מדביקים אותו כאן ושומרים.</li></ol>
    <label class="field"><span class="label">המפתח</span><input type="password" id="kIn" dir="ltr" autocomplete="off" spellcheck="false" placeholder="${has?'•••••••• (שמור במכשיר)':'sk-ant-…'}"></label>
    <div class="row"><button class="btn ai" id="kSave" type="button">שמירה ובדיקה</button>${has?'<button class="btn" id="kDel" type="button">מחיקת המפתח</button>':''}<span class="small" id="kSt" role="status"></span></div>
    <div class="note"><b>חשוב לדעת</b><ul style="margin:6px 0 0;padding-inline-start:20px"><li>המפתח נשמר רק בדפדפן שבמכשיר הזה, ונשלח רק לשרת של Anthropic.</li><li>כל שימוש עולה כסף לבעל המפתח לפי המחירון של Anthropic: בדרך כלל אגורות בודדות לבקשה. כדאי להגדיר תקרת הוצאה בחשבון.</li><li>במחשב משותף כדאי למחוק את המפתח בסוף.</li></ul></div></div>`;
  const st=$('#kSt');
  $('#kSave').onclick=async()=>{
    const v=$('#kIn').value.trim();if(!v){st.textContent='צריך להדביק מפתח';return}
    try{localStorage.setItem(KEYK,v)}catch(e){}AI.client=null;AI.mode='key';busy($('#kSave'),true,'בודק…');st.textContent='';
    try{await aiJSON('בדיקת חיבור. החזר ok=true.',{type:'object',additionalProperties:false,required:['ok'],properties:{ok:{type:'boolean'}}});st.style.color='var(--ok)';st.textContent='⟦check⟧ המפתח עובד. אפשר להשתמש בכלים.';$('#kIn').value=''}
    catch(e){st.style.color='var(--bad)';st.textContent=errText(e);if(e.code==='bad_key'){try{localStorage.removeItem(KEYK)}catch(x){}AI.mode='none'}}
    finally{busy($('#kSave'),false);renderKidBtn()}
  };
  if($('#kDel'))$('#kDel').onclick=()=>{try{localStorage.removeItem(KEYK)}catch(e){}AI.client=null;AI.mode='none';toast('המפתח נמחק מהמכשיר');tabKey(t)};
}


