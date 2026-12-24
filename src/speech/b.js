"use strict";
/* inside "מדברים בקלות · קוראים בקלות" the shell owns the list of children, the AI and the microphone */
const HUB=(()=>{try{return window.parent!==window&&window.parent.HUB||null}catch(e){return null}})();
if(HUB)document.documentElement.classList.add('in-hub');
/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const rnd=n=>Math.floor(Math.random()*n),pick=a=>a[rnd(a.length)];
/* The order of a practice list for this child: items not met yet come first (mixed), then those met longest ago.
   used() remembers an item; after a mistake it is forgotten, so it comes back early next time. Kept in S.x.seen. */
const itemId=x=>{let h=5381;for(const c of JSON.stringify(Array.isArray(x)?x.slice(0,2):x&&x.id||x))h=(h*33^c.charCodeAt(0))>>>0;return h.toString(36)};
const seenOf=k=>{const X=S.x||(S.x={}),A=X.seen||(X.seen={});return A[k]||(A[k]={})};
function freshList(k,list){const s=seenOf(k);return shuffle(list).map(x=>[x,s[itemId(x)]||0]).sort((a,b)=>a[1]-b[1]).map(x=>x[0])}
function used(k,x,right=true){const s=seenOf(k),i=itemId(x);if(right)s[i]=1+Math.max(0,...Object.values(s));else{delete s[i];hard(Array.isArray(x)?x[0]:x)}}
/* what was hard in this round, for the summary at its end; raw = the item itself, when the round can be done again with these only */
function hard(t,raw){t=typeof t==='string'?t.replace(/<[^>]+>/g,'').trim():'';if(!t||t.length>60||!RUN.hard||RUN.hard.length>11||RUN.hard.some(h=>base(h.t)===base(t)))return;RUN.hard.push({t,raw})}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dkey=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>dkey(new Date());
const fmtD=k=>{const [y,m,d]=k.split('-');return `${Number(d)}.${Number(m)}`};
const DAYN=['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'];
const MARKS=/[֑-ׇ]/g,base=s=>s.replace(MARKS,'');
const IN_CLAUDE=!!(window.claude&&typeof window.claude.use==='function');
const PRAISE=['כל הכבוד!','מצוין!','יפה מאוד!','איזה יופי!','נהדר!','ממש טוב!','אלוף!'];
const RETRY=['כמעט! נסו שוב','עוד ניסיון קטן','לאט ובזהירות, נסו שוב'];
let toastT=null;
function toast(m,ms=2200){if(HUB&&HUB.toast){HUB.toast(m,ms);return}const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),ms)}
function clusters(w){const out=[];for(const ch of w){if(/[א-ת]/.test(ch))out.push({l:ch,m:'',t:ch});else if(out.length){out[out.length-1].m+=ch;out[out.length-1].t+=ch}}return out}
function syllables(w){
  const cs=clusters(w),n=cs.length;if(!n)return [w];
  const own=cs.map(c=>/[ֱ-ֻ]/.test(c.m)),shva=cs.map(c=>c.m.includes('ְ')),dag=cs.map(c=>c.m.includes('ּ'));
  const mater=cs.map((c,i)=>{if(c.l!=='ו'||i===0||own[i-1]||shva[i-1])return false;if(/[ֹֺ]/.test(c.m)&&!/[ְ-ָֻ]/.test(c.m))return true;if(dag[i]&&!/[ְ-ֻ]/.test(c.m))return true;return false});
  const v=new Array(n).fill(false);
  for(let i=0;i<n;i++){if(mater[i]){v[i-1]=true;continue}if(own[i]){v[i]=true;continue}
    if(shva[i]){if(i===0)v[i]=true;else if(dag[i]&&v[i-1])v[i]=true}}
  const out=[];let cur='',has=false;
  cs.forEach((c,i)=>{if(v[i]&&has){out.push(cur);cur='';has=false}cur+=c.t;if(v[i])has=true});
  if(cur)out.push(cur);return out;
}
/* a word written with [ ] around the target sound: show it, highlight it, or say it plain */
const plain=w=>w.replace(/[\[\]]/g,'');
const tgtHTML=w=>esc(w).replace(/\[([^\]]+)\]/g,'<span class="tgt">$1</span>');
const firstPart=w=>{const cs=clusters(plain(w));let t=cs[0]?cs[0].t:'';if(cs[1]&&cs[1].l==='ו'&&/[ֹּ]/.test(cs[1].m)&&!/[ְ-ֻ]/.test(cs[0].m))t+=cs[1].t;return t};

/* ---------- speech ----------
   Two narrators. Inside Claude, where the viewer is offered one, a Claude voice (tts capability).
   Everywhere, the device's own Hebrew voice: the best one is picked (natural/online voices first),
   long texts go sentence by sentence (some browsers cut off a long utterance), and the adult can choose. */
const TTS={voice:null,voices:[],warned:false,c:null,cOK:false,cVoices:[],state:'idle',cFails:0};
const GOODV=/natural|online|neural|premium|enhanced|google/i,MALEV=/avri|asaf|אבר|אסף|\bmale/i;
const CVN={buttery:'קול Claude א׳',airy:'קול Claude ב׳',glassy:'קול Claude ג׳',rounded:'קול Claude ד׳'};
function rankV(v){return (GOODV.test(v.name)?4:0)+(MALEV.test(v.name)?2:0)+(/^he/i.test(v.lang)?1:0)}
function loadVoices(){
  try{TTS.voices=speechSynthesis.getVoices().filter(v=>/^(he|iw)/i.test(v.lang)).sort((a,b)=>rankV(b)-rankV(a))}catch(e){TTS.voices=[]}
  let w='auto';try{w=(S&&S.set.voice)||'auto'}catch(e){}
  TTS.for=w;TTS.voice=(w.startsWith('dev:')&&TTS.voices.find(v=>v.voiceURI===w.slice(4)))||TTS.voices[0]||null;
}
if('speechSynthesis' in window){loadVoices();try{speechSynthesis.onvoiceschanged=loadVoices}catch(e){}}
/* the program's own narrator, in the desktop program */
const OWN=()=>{try{return HUB&&HUB.voice&&HUB.voice.ok()?HUB.voice:null}catch(e){return null}};
/* which narrator speaks now */
function engine(){
  const w=(S&&S.set.voice)||'auto';if(TTS.for!==w)loadVoices();
  if(OWN()&&!(w.startsWith('dev:')&&TTS.voice))return 'own';
  if(w.startsWith('claude:'))return TTS.cOK?'claude':'dev';
  if(w.startsWith('dev:'))return 'dev';
  if(TTS.voice&&GOODV.test(TTS.voice.name))return 'dev';   /* a natural device voice is already good */
  return TTS.cOK?'claude':'dev';
}
const vName=n=>String(n).replace(/^(Microsoft|Google|Apple)\s+/i,'').replace(/\s*[-–]\s*(Hebrew|עברית).*$/i,'').replace(/\s*Online\s*\(Natural\)/i,' (טבעי)').trim()||String(n);
function voiceLabel(){
  if(engine()==='own')return 'הקול של התוכנה';
  if(engine()==='claude'){const w=S.set.voice||'';const n=w.startsWith('claude:')?w.slice(7):(TTS.cVoices[0]||'buttery');return CVN[n]||'קול Claude'}
  return TTS.voice?vName(TTS.voice.name):'אין קול עברי במכשיר';
}
async function initTTS(){
  if(!IN_CLAUDE)return;
  try{
    const t=await window.claude.use('tts');if(!t)return;
    let langs;try{langs=t.languages?await t.languages():undefined}catch(e){}
    TTS.c=t;TTS.cOK=!langs||langs.some(l=>/^(he|iw)/i.test(l));
    try{TTS.cVoices=await t.voices()}catch(e){TTS.cVoices=Object.keys(CVN)}
    t.onState(e=>{TTS.state=e.state;const b=$('#ttsStop');if(b)b.hidden=e.state==='idle';
      if(e.reason==='not_granted'||e.reason==='unavailable')TTS.cOK=false});
    if(location.hash==='#kids')route();
  }catch(e){}
}
function devSpeak(text,o){
  if(!('speechSynthesis' in window)){warnVoice();return Promise.resolve()}
  if(!TTS.voice)loadVoices();if(!TTS.voice)warnVoice();
  return new Promise(res=>{try{
    if(!o.queue)speechSynthesis.cancel();
    const parts=text.length>140?text.replace(/([.!?:;])\s+/g,'$1\u0001').split('\u0001').filter(Boolean):[text];
    let left=parts.length,done=false;const fin=()=>{if(!done){done=true;res()}};
    parts.forEach(p=>{const u=new SpeechSynthesisUtterance(p);u.lang=TTS.voice?TTS.voice.lang:'he-IL';if(TTS.voice)u.voice=TTS.voice;
      u.rate=o.rate||(S?S.set.rate:.85);u.onend=u.onerror=()=>{if(--left<=0)fin()};speechSynthesis.speak(u)});
    setTimeout(fin,3500+text.length*230/u_rate(o));
  }catch(e){res()}});
}
const u_rate=o=>o.rate||(S?S.set.rate:.85);
async function claudeSpeak(text,o){
  const w=S.set.voice||'',voice=w.startsWith('claude:')?w.slice(7):undefined;
  const rate=Math.max(.7,Math.min(1.5,u_rate(o)/.85));   /* the device's .85 is the Claude voice's normal pace */
  try{await TTS.c.speak(text.slice(0,2000),{voice,rate,language:'he'});TTS.cFails=0}
  catch(e){const c=e&&e.code;
    if(c==='stopped')return;
    if(c==='not_granted'||c==='unavailable'){TTS.cOK=false;if(c==='unavailable')return devSpeak(text,o);toast('ההקראה בקול Claude כבויה. אפשר להפעיל אותה בתפריט ההרשאות של הדף, או לבחור קול אחר בהגדרות.',5000);return}
    /* a passing hitch (too many starts, a network hiccup, no click yet): say it in the device voice this time */
    if(++TTS.cFails>=3&&c==='rate_limited')toast('הרבה הקראות ברצף. בינתיים מקריא הקול של המכשיר.',4000);
    return devSpeak(text,o)}
}
function speak(text,o={}){
  const t=plain(String(text)).trim();if(!t)return Promise.resolve();
  const E=engine();
  if(E==='own'){try{speechSynthesis.cancel()}catch(e){}return OWN().say(t,{rate:u_rate(o),queue:o.queue})}
  if(OWN())OWN().stop();
  if(E==='claude'){try{speechSynthesis.cancel()}catch(e){}return claudeSpeak(t,o)}
  return devSpeak(t,o);
}
const hush=()=>{try{speechSynthesis.cancel()}catch(e){}if(OWN())OWN().stop();if(TTS.c&&TTS.state!=='idle')TTS.c.stop().catch(()=>{})};
function warnVoice(){if(TTS.warned||soloKid())return;TTS.warned=true;toast('לא נמצא קול עברי במכשיר. המבוגר יכול להקריא במקום, לבחור קול אחר בהגדרות, או להתקין קול עברי במכשיר.',5000)}

/* ---------- data ----------
   Each child: profile + st (state). With the Claude viewer signed in, the list is kept in the person's
   private area (data/users/<id>/...), so a parent or therapist sees it on every device; otherwise on this device. */
const AVATARS=['🦁','🐢','🦊','🐻','🐘','🦉','🐝','🐬','🦒','🐧','🦋','🐳','🐞','🦜','🐼','🐿️'];
const STICKERS=['🦁','🐢','🦊','🐻','🐘','🦉','🐝','🐬','🦒','🐧','🦋','🐳','🐞','🦜','🐼','🐙','🦔','🐿️','🦓','🐪','🌟','🚀','🎈','🌈','🍉','🍓','⚽','🚂','⛵','🎁','🌻','🍎','🎺','🪁','🧸','🏆'];
const DEF={stickers:[],sess:[],stats:{},artic:{},errs:[],x:{},hw:{items:[],log:[],notes:[]},set:{rate:.85,n:10,voice:'auto'}};
const fresh=()=>JSON.parse(JSON.stringify(DEF));
const fill=st=>{const o=Object.assign(fresh(),st||{});o.set=Object.assign({},DEF.set,(st&&st.set)||{});o.hw=Object.assign({items:[],log:[],notes:[]},(st&&st.hw)||{});return o};
const newId=p=>(p||'k')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const LKEY='mb-v1';
let STORE={cur:null,order:[],kids:{}},S=null;
const SYNC={mode:'local',db:null,uid:null,timer:null,dirty:new Set(),busy:{},again:{}};
function makeKid(name,ava,age,st){const id=newId();STORE.kids[id]={id,name,ava,age:age||'',upd:Date.now(),st:fill(st)};STORE.order.push(id);return STORE.kids[id]}
function loadLocal(){
  try{const v=JSON.parse(localStorage.getItem(LKEY)||'null');if(v&&v.kids&&Array.isArray(v.order))STORE=v}catch(e){}
  STORE.order=STORE.order.filter(id=>STORE.kids[id]);
  if(!STORE.order.length)STORE.cur=makeKid('ילד 1',AVATARS[0],'').id;
  STORE.order.forEach(id=>STORE.kids[id].st=fill(STORE.kids[id].st));
  if(!STORE.kids[STORE.cur])STORE.cur=STORE.order[0];S=STORE.kids[STORE.cur].st;
}
const kid=()=>STORE.kids[STORE.cur];
function hubSync(){
  if(!HUB)return;
  const mine=STORE.order.map(id=>{const k=STORE.kids[id];return {id,name:k.name,ava:k.ava,age:k.age||'',data:!!(k.st&&k.st.sess&&k.st.sess.length)}});
  const map=HUB.claim('speak',mine),dirty=new Set();
  Object.keys(map).forEach(wid=>{const rid=map[wid];if(rid===wid)return;const k=STORE.kids[wid];delete STORE.kids[wid];dirty.add(wid);
    if(rid&&k&&!STORE.kids[rid]){k.id=rid;STORE.kids[rid]=k;dirty.add(rid)}});
  const r=HUB.roster();
  r.order.forEach(id=>{const p=r.kids[id];let k=STORE.kids[id];
    if(!k){k=STORE.kids[id]={id,name:p.name,ava:p.ava,age:p.age||'',upd:Date.now(),st:fill(null)};dirty.add(id)}
    if(k.name!==p.name||k.ava!==p.ava||(k.age||'')!==(p.age||'')){k.name=p.name;k.ava=p.ava;k.age=p.age||'';dirty.add(id)}});
  Object.keys(STORE.kids).forEach(id=>{if(!r.kids[id]){delete STORE.kids[id];dirty.add(id)}});
  STORE.order=r.order.filter(id=>STORE.kids[id]);
  STORE.cur=STORE.kids[r.cur]?r.cur:STORE.order[0];S=kid().st;
  saveLocal();
  if(SYNC.mode==='cloud'&&dirty.size){dirty.forEach(id=>SYNC.dirty.add(id));clearTimeout(SYNC.timer);SYNC.timer=setTimeout(flush,1200)}
}
function saveLocal(){const v=JSON.stringify(STORE);if(HUB&&HUB.keep)HUB.keep(LKEY,v);else try{localStorage.setItem(LKEY,v)}catch(e){}}
function save(id){id=id||STORE.cur;const k=STORE.kids[id];if(k)k.upd=Date.now();saveLocal();
  if(SYNC.mode==='cloud'){SYNC.dirty.add(id);clearTimeout(SYNC.timer);SYNC.timer=setTimeout(flush,1200)}}
/* its own shelf in the person's private area, apart from the reading world's */
const col=()=>'data/users/'+SYNC.uid+'/speak/kids';
async function put(key,fn){if(SYNC.busy[key]){SYNC.again[key]=fn;return}SYNC.busy[key]=true;
  try{await fn();setSync('cloud')}catch(e){cloudErr(e)}finally{SYNC.busy[key]=false;const f=SYNC.again[key];if(f){delete SYNC.again[key];put(key,f)}}}
function flush(){
  const ids=[...SYNC.dirty];SYNC.dirty.clear();
  ids.forEach(id=>{const k=STORE.kids[id];put(id,()=>k?SYNC.db.doc(col()+'/'+id).set(JSON.parse(JSON.stringify(k))):SYNC.db.doc(col()+'/'+id).delete())});
  const meta={cur:STORE.cur,order:STORE.order.slice()};put('meta',()=>SYNC.db.doc(col()+'/meta').set(meta));
}
function cloudErr(e){const c=e&&e.code;
  if(['invalid_argument','not_granted','revoked','capability_disabled','capability_removed'].includes(c)){SYNC.mode='local';setSync('local')}
  else setSync('err')}
function setSync(m){const el=$('#syncInfo');if(el)el.textContent=m==='cloud'?'נשמר בחשבון שלכם':m==='load'?'טוען מהחשבון…':m==='err'?'השמירה בחשבון נכשלה. ננסה שוב בשינוי הבא':'נשמר במכשיר הזה'}
async function initCloud(){
  if(!IN_CLAUDE){setSync('local');return}
  setSync('load');
  try{
    const [db,user]=await Promise.all([window.claude.use('db'),window.claude.use('user')]);
    const uid=user?await user.id():null;if(!db||!uid){setSync('local');return}
    SYNC.db=db;SYNC.uid=uid;
    const snap=await Promise.race([db.collection(col()).get(),new Promise((_,r)=>setTimeout(()=>r({code:'timeout'}),10000))]);
    const docs={};snap.docs.forEach(d=>{if(d.exists)docs[d.id]=d.data()});
    const meta=docs.meta;delete docs.meta;
    const ids=Object.keys(docs).filter(id=>docs[id]&&typeof docs[id].name==='string');
    SYNC.mode='cloud';
    if(ids.length){
      const order=((meta&&meta.order)||[]).filter(id=>docs[id]);ids.forEach(id=>{if(!order.includes(id))order.push(id)});
      const kids={};order.forEach(id=>{const k=docs[id];kids[id]={id,name:k.name,ava:k.ava||AVATARS[0],age:k.age||'',upd:k.upd||0,st:fill(k.st)}});
      /* keep a child that was only practised on this device before signing in */
      STORE.order.forEach(id=>{const k=STORE.kids[id];if(!kids[id]&&k.st.sess.length){kids[id]=k;order.push(id);SYNC.dirty.add(id)}});
      STORE={cur:(meta&&kids[meta.cur])?meta.cur:order[0],order,kids};hubSync();S=kid().st;saveLocal();renderWho();route();
      if(SYNC.dirty.size)flush();
    } else {STORE.order.forEach(id=>SYNC.dirty.add(id));flush()}
    setSync('cloud');
  }catch(e){SYNC.mode='local';setSync('local')}
}
function switchKid(id){if(!STORE.kids[id])return;STORE.cur=id;S=kid().st;save();renderWho();route();toast('עכשיו מתרגל: '+kid().name)}
function renderWho(){const k=kid();$('#whoAva').textContent=k.ava;$('#whoName').textContent=k.name}

/* ---------- records ---------- */
function stat(key,c,t){const s=S.stats[key]||(S.stats[key]={c:0,t:0});s.c+=c;s.t+=t}
const acc=key=>{const s=S.stats[key];return s&&s.t?Math.round(100*s.c/s.t):null};
/* a finished session: log it, mark homework, give a sticker */
/* what the child mixed up: kept for the error-pattern check */
let CUR={act:'',opt:{}};
/* on the child's screen, with no adult near (the shell marks the page) */
const soloKid=()=>document.documentElement.dataset.kid==='solo';
const KID_END='עֲבוֹדָה טוֹבָה! יֵשׁ מַדְבֵּקָה חֲדָשָׁה!';
function logMiss(want,got){hard(want&&(want.hard||want.label||want.text));try{const L=x=>String((x&&(x.label||x.text))||'').replace(/<[^>]+>/g,'').slice(0,60);
  S.errs.push({d:today(),a:CUR.act,m:(CUR.opt&&CUR.opt.mode)||(CUR.opt&&CUR.opt.kind)||'',t:(want&&want.hard?want.hard+': ':'')+L(want),g:L(got)});if(S.errs.length>300)S.errs=S.errs.slice(-300);save()}catch(e){}}
function logSession(act,tgtKey,label,c,t,hwId){
  const pct=t?Math.round(100*c/t):100;
  S.sess.push({d:today(),ts:Date.now(),a:act,k:tgtKey||'',l:label||'',c:Math.round(c*10)/10,t,p:pct,hw:hwId||'',...(RUN.lv?{v:RUN.lv.to}:{})});
  if(S.sess.length>600)S.sess=S.sess.slice(-600);
  stat(act,c,t);if(tgtKey)stat(act+':'+tgtKey,c,t);
  if(hwId)S.hw.log.push({d:today(),id:hwId,p:pct});
  if(HUB&&HUB.event)later(()=>{try{HUB.event('session',{world:'speak',act,key:tgtKey||'',label:label||'',pct,t,hw:hwId||''})}catch(e){}},0);
  const st=pick(STICKERS);S.stickers.push(st);save();return {pct,st};
}
const weekStart=(d=new Date())=>{const x=new Date(d);x.setDate(x.getDate()-x.getDay());x.setHours(0,0,0,0);return x};
function weekDays(){const s=weekStart();return [...Array(7)].map((_,i)=>{const x=new Date(s);x.setDate(s.getDate()+i);return dkey(x)})}
const doneDays=id=>{const w=weekDays();return new Set(S.hw.log.filter(l=>l.id===id&&w.includes(l.d)).map(l=>l.d))};

/* ---------- routing ---------- */
const timers=new Set();
const later=(f,ms)=>{const id=setTimeout(()=>{timers.delete(id);f()},ms);timers.add(id);return id};
const MEDIA=new Set();
/* The microphone or the camera, for this page only: leaving the page closes it (stopAll). If the page was left while the browser
   was still asking for permission, it is closed at once and the page that asked never hears of it. */
async function openMedia(c){
  const me=RUN.tok,never=()=>new Promise(()=>{});let st;
  try{if(!navigator.mediaDevices)throw 0;st=await navigator.mediaDevices.getUserMedia(c)}catch(e){if(RUN.tok!==me)return never();throw e}
  if(RUN.tok!==me){st.getTracks().forEach(t=>t.stop());return never()}
  MEDIA.add(st);return st;
}
function stopAll(){timers.forEach(clearTimeout);timers.clear();hush();RUN.tok++;
  MEDIA.forEach(m=>{try{m.getTracks().forEach(t=>t.stop())}catch(e){}});MEDIA.clear()}
const RUN={tok:0};
const VIEWS={};
function route(){
  const h=(location.hash||'').slice(1),v=VIEWS[h]?h:'home';
  stopAll();$('#modalHost').innerHTML='';document.body.classList.remove('playing');if(HUB&&HUB.playing)HUB.playing();
  $$('.nl').forEach(a=>a.setAttribute('aria-current',a.dataset.v===v?'page':'false'));
  const m=$('#main');m.innerHTML='';VIEWS[v](m);window.scrollTo(0,0);
  const a=$('.nl[aria-current="page"]');if(a&&innerWidth<860)a.scrollIntoView({block:'nearest',inline:'center'});
}
window.addEventListener('hashchange',route);
function seg(host,items,cur,on){
  host.innerHTML=items.map(([k,t])=>`<button type="button" data-k="${k}" aria-pressed="${k===cur}">${t}</button>`).join('');
  host.onclick=e=>{const b=e.target.closest('button');if(!b)return;$$('button',host).forEach(x=>x.setAttribute('aria-pressed',x===b));on(b.dataset.k)};
}

/* ---------- keys, on a computer ----------
   1 2 3: the adult's mark, or the answer; H: hear again; Enter: on; Esc: back. Numbers follow the order on the screen. */
document.addEventListener('keydown',e=>{
  if(HUB&&HUB.key&&HUB.key(e))return;
  if(e.ctrlKey||e.metaKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  const press=b=>{if(b&&!b.disabled&&b.offsetParent){e.preventDefault();b.click()}},all=s=>$$(s,$('#stage')||document).filter(b=>b.offsetParent);
  if(e.key==='Escape'){if($('#mdl'))$('#modalHost').innerHTML='';else press($('#sBack'));return}
  if(!document.body.classList.contains('playing'))return;
  if(/^[1-9]$/.test(e.key)){const m=all('.marks button');press((m.length?m:all('.opt,.tl,.box'))[Number(e.key)-1])}
  else if(e.code==='KeyH')press(all('button').find(b=>b.textContent.includes('⟦volume_up⟧')));
  else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='A')press($('#nextS')||$('#again')||all('.btn.pri')[0]);
});

/* ---------- session runner ----------
   An exercise is run(stage, opt, api). It calls api.round(i, n) to show progress, api.score(points)
   for each item (1 right, 0.5 close or with help, 0 not yet), and api.end() when the items are over. */
function startSession(act,opt,hwId){
  stopAll();const A=ACTS[act];const m=$('#main');const me=RUN.tok;CUR={act,opt:opt||{}};RUN.hard=[];RUN.lv=null;document.body.classList.add('playing');if(HUB&&HUB.playing)HUB.playing();window.scrollTo(0,0);
  opt=Object.assign({n:S.set.n},opt||{});
  const label=(A.label?A.label(opt):'')+lvLabel(act,opt);
  m.innerHTML=`<div class="prog ptop noprint"><button class="icb" id="sBack" type="button" aria-label="חזרה" title="חזרה">⟦close⟧</button><div class="meter"><i id="pBar" style="width:0"></i></div><span class="small muted" id="pTxt"></span></div>
    <p class="muted small pname">${hwId?'שיעורי בית · ':''}${esc(A.t)}${label?' · '+esc(label):''}</p>
    <section class="stack" id="stage"></section>`;
  $('#sBack').onclick=()=>{if(HUB&&HUB.leave&&HUB.leave())return;stopAll();if(hwId)location.hash='#home';route()};
  let c=0,t=0;
  const api={
    round(i,n){$('#pTxt').textContent=`${i+1} מתוך ${n}`;$('#pBar').style.width=(100*i/n)+'%'},
    score(p){c+=p;t++},
    alive:()=>RUN.tok===me,
    end(){if(RUN.tok!==me)return;$('#pBar').style.width='100%';$('#pTxt').textContent='סיום';
      const r=logSession(act,A.key?A.key(opt):'',label,c,t,hwId);summary(r)}
  };
  A.run($('#stage'),opt,api);
  function summary(r){
    const st=$('#stage');const good=r.pct>=80,solo=soloKid(); /* a child alone: short pointed words, said aloud, and no percent */
    const extra=A.after?A.after(opt,r):'',H=RUN.hard||[],only=H.filter(h=>h.raw).map(h=>h.raw);RUN.hard=null;
    st.innerHTML=`<div class="card center stack" style="justify-items:center">
      <div class="stkpop" aria-hidden="true">${r.st}</div><h2 class="${solo?'hw':''}">${solo?KID_END:(good?pick(PRAISE):'עבודה טובה!')+' קיבלת מדבקה'}</h2>
      ${t&&!solo?`<p class="muted">${Math.round(c*10)/10} מתוך ${t} · ${r.pct}%</p>`:''}
      ${solo?'':extra+lvNote()}
      ${H.length&&!solo?`<div class="hardl"><b>${H.length===1?'זה היה קשה, כדאי לחזור עליו:':'אלה היו קשים, כדאי לחזור עליהם:'}</b><div class="chips">${H.map((h,j)=>`<button type="button" class="hc" data-h="${j}" aria-label="${esc(h.t)}, לשמיעה">${esc(h.t)}</button>`).join('')}</div>
        ${only.length?'<button class="btn sm" id="onlyH" type="button" style="color:inherit;border-color:currentColor">⟦refresh⟧ סבב קצר רק עם אלה</button>':''}</div>`:''}
      <div class="row center" id="nx"><button class="btn pri lg" id="again" type="button">${solo?'עוֹד פַּעַם':'עוד סבב'}</button><button class="btn lg" id="home2" type="button">${solo?'חֲזָרָה':hwId?'לשיעורי הבית':'חזרה'}</button></div></div>`;
    /* a plan is on (today's practice, the coach): the way to its next step comes first. The shell hears of this session a moment from now */
    later(()=>{const n=HUB&&HUB.next?HUB.next():null,bx=$('#nx');if(!n||!bx)return;
      bx.insertAdjacentHTML('beforebegin',`<div class="stack nxs"><button class="btn pri lg" id="nextS" type="button">${n.end?'⟦check⟧ ':''}<span></span>${n.end?'':' ⟦arrow_back⟧'}</button>${n.t?'<p class="small muted"></p>':''}</div>`);
      $('#nextS span').textContent=n.b;if(n.t)$('.nxs p').textContent=n.t;$('#nextS').onclick=n.go;$('#again').className='btn sm ghost';$('#home2').className='btn sm ghost'},40);
    if(solo)later(()=>speak(KID_END),250);
    $$('[data-h]',st).forEach(b=>b.onclick=()=>speak(H[Number(b.dataset.h)].t));
    if($('#onlyH'))$('#onlyH').onclick=()=>startSession(act,Object.assign({},opt,{only,n:Math.min(10,Math.max(4,only.length*2))}));
    $('#again').onclick=()=>{const o=Object.assign({},opt);if(o.only){delete o.only;o.n=S.set.n}startSession(act,o,hwId)};
    $('#home2').onclick=()=>{if(HUB&&HUB.leave&&HUB.leave())return;if(hwId){location.hash='#home';route()}else route()};
  }
}
/* tap the right picture / answer; calls back with whether it was right the first time */
function choice(stage,{q,say,opts,cls,after,showLabels},cb){
  let first=true;
  stage.innerHTML=`${q?`<p class="q">${q}</p>`:''}
    ${say?'<div class="row center"><button class="btn" id="cSay" type="button">⟦volume_up⟧ שמיעה שוב</button></div>':''}
    <div class="opts">${opts.map((o,j)=>`<button type="button" class="opt ${cls||''}" data-j="${j}" aria-label="${esc(o.label||'')}">${o.e?`<span class="e" aria-hidden="true">${o.e}</span>`:''}${o.text?`<span>${o.text}</span>`:''}${o.label&&showLabels!==false&&o.e?`<small>${esc(o.label)}</small>`:''}</button>`).join('')}</div>
    <p class="fb" id="cFb" aria-live="polite"></p>`;
  if(say){$('#cSay',stage).onclick=say;later(say,250)}
  $$('.opt',stage).forEach(b=>b.onclick=()=>{const o=opts[Number(b.dataset.j)],fb=$('#cFb',stage);
    if(o.ok){b.classList.add('right');$$('.opt',stage).forEach(x=>x.disabled=true);fb.className='fb ok';fb.textContent=pick(PRAISE);
      if(after)after(o);later(()=>cb(first),1300)}
    else{if(first)logMiss(opts.find(x=>x.ok),o);first=false;b.classList.add('wrong','shake');b.disabled=true;fb.className='fb no';fb.textContent=pick(RETRY)}});
}
/* the adult marks how the child said it */
function marker(host,cb,labels){
  const L=labels||['נכון','כמעט','עוד לא'];
  host.innerHTML=`<div class="marks"><button class="btn good lg" data-p="1" type="button">⟦check⟧ ${L[0]}</button><button class="btn sun lg" data-p="0.5" type="button">≈ ${L[1]}</button><button class="btn lg" data-p="0" type="button">${L[2]}</button></div>`;
  $$('button',host).forEach(b=>b.onclick=()=>{$$('button',host).forEach(x=>x.disabled=true);cb(Number(b.dataset.p))});
}
/* adult-only areas: a small sum keeps little hands out */
let ADULT_OK=false;
function adultGate(m,go){
  if(ADULT_OK)return go();
  const a=3+rnd(7),b=4+rnd(6);
  m.innerHTML=`<div class="card stack" style="max-width:420px;margin:40px auto"><h2>אזור למבוגרים</h2><p class="muted">כדי להיכנס, כתבו את התשובה:</p>
    <form id="gate" class="stack"><label class="field"><span class="label">כמה זה ${a} ועוד ${b}?</span><input id="gA" type="number" inputmode="numeric" autocomplete="off"></label>
    <p class="fb no" id="gE"></p><button class="btn pri" type="submit">כניסה</button></form></div>`;
  $('#gA').focus();
  $('#gate').onsubmit=e=>{e.preventDefault();if(Number($('#gA').value)===a+b){ADULT_OK=true;go()}else{$('#gE').textContent='לא נכון. נסו שוב.';$('#gA').select()}};
}
function modal(html){const h=$('#modalHost');h.innerHTML=`<div class="modal" id="mdl"><div class="card stack" role="dialog" aria-modal="true">${html}</div></div>`;
  $('#mdl').onclick=e=>{if(e.target.id==='mdl')h.innerHTML=''};return {close:()=>h.innerHTML='',el:$('#mdl .card')}}
$('#who').onclick=()=>{
  const md=modal(`<h3>מי מתרגל?</h3><div class="stack" style="gap:8px">${STORE.order.map(id=>{const k=STORE.kids[id];return `<button class="who" type="button" data-k="${id}"><span class="ava">${esc(k.ava)}</span><span><b>${esc(k.name)}</b><small>${id===STORE.cur?'מתרגל עכשיו':''}</small></span></button>`}).join('')}</div>
    <a class="btn" href="#kids">ניהול ילדים</a>`);
  $$('[data-k]',md.el).forEach(b=>b.onclick=()=>{md.close();switchKid(b.dataset.k)});
  $('a',md.el).onclick=()=>md.close();
};
