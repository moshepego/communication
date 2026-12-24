
/* ============================================================
   What the shell keeps for each child, besides the roster:
   today's plan, the reading goal, alerts already seen, speech samples
   ============================================================ */
const XKEY='hub-x-v1';
let X={kids:{}};
try{const v=JSON.parse(localStorage.getItem(XKEY));if(v&&v.kids)X=v}catch(e){}
function xk(id){id=id||R.cur;return X.kids[id]||(X.kids[id]={goal:0,today:null,dis:{},free:[],seen:{},news:[],me:{},upd:0})}
const XC={t:{},db:null,uid:null};
function saveX(id){
  id=id||R.cur;const x=xk(id);x.upd=Date.now();keep(XKEY,JSON.stringify(X));
  if(!XC.db)return;clearTimeout(XC.t[id]);
  XC.t[id]=setTimeout(()=>{try{XC.db.doc('data/users/'+XC.uid+'/hubk/kids/'+id).set(JSON.parse(JSON.stringify(X.kids[id]))).catch(()=>{})}catch(e){}},1200);
}
async function loadXCloud(db,uid){
  XC.db=db;XC.uid=uid;
  for(const id of R.order.slice()){
    try{const s=await db.doc('data/users/'+uid+'/hubk/kids/'+id).get();const c=s&&s.exists!==false&&typeof s.data==='function'?s.data():null;
      if(c&&(c.upd||0)>(xk(id).upd||0))X.kids[id]=Object.assign(xk(id),c)}catch(e){}
  }
  keep(XKEY,JSON.stringify(X));
  paint();renderBar();
}

/* ---------- dates ---------- */
const dkey=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dparse=k=>{const [y,m,d]=String(k).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const dayDiff=(a,b)=>Math.round((dparse(b)-dparse(a))/864e5);
const dshort=k=>{const d=dparse(k);return d.getDate()+'.'+(d.getMonth()+1)};
const weekOf=k=>{const d=dparse(k);d.setDate(d.getDate()-d.getDay());return dkey(d)};
const clone=x=>x==null?x:JSON.parse(JSON.stringify(x));

/* everything the worlds tell about one child */
function data(id){
  id=id||R.cur;const sp=W.speak.api,rd=W.read.api,D={s:null,r:null,hw:[],learned:null,sumS:sumOf('speak',id),sumR:sumOf('read',id)};
  try{if(sp&&sp.series)D.s=clone(sp.series(id))}catch(e){}
  try{if(rd&&rd.series)D.r=clone(rd.series(id))}catch(e){}
  try{if(sp&&sp.homeworkDue)D.hw=clone(sp.homeworkDue(id))||[]}catch(e){}
  if(id===R.cur)D.learned=learnedNow();
  return D;
}
function learnedNow(){try{const rd=W.read.api;return rd&&rd.learned?clone(rd.learned()):null}catch(e){return null}}

/* ============================================================
   Today's practice: one short plan across both worlds
   ============================================================ */
const RVIEW={'שיעורי קריאה':'teach','צליל פותח':'sounds','ספירת הברות':'sounds','חיבור הברות':'sounds','חרוזים':'sounds','הבנת הנשמע':'language','ביצוע הוראות':'language',
  'קבוצות מילים':'language','סדר וסיפור':'language','מציאת אותיות':'letters','צירופים':'syllables','קריאת מילים':'words','כתיבת מילים':'spelling','מילים בקול':'words',
  'קטעים בציון 95 ומעלה':'fluency','שאלות הבנה':'fluency','דקדוק':'grammar','מילים בארמית':'aramaic','כללי הארמית':'aramaic','שורשים':'roots'};
const WEAKV={syl:'syllables',w:'words',let:'letters',sp:'spelling'};
const dayNo=()=>Math.floor(dparse(dkey())/864e5);
function buildToday(id){
  id=id||R.cur;
  const D=data(id),steps=[],sp=W.speak.api,cat=sp?sp.catalog():null,rv=W.read.api?W.read.api.views:{};
  /* 1. homework that is due */
  (D.hw||[]).filter(h=>!h.doneToday&&h.doneThisWeek<h.freq).slice(0,2).forEach(h=>
    steps.push({w:'speak',ic:'⟦assignment⟧',t:'שיעורי בית: '+h.label,why:`השבוע ${h.doneThisWeek} מתוך ${h.freq}`,act:h.act,opt:h.opt,hw:h.id}));
  /* what the adult asked to work on leads the plan */
  const own=needSteps(id,D,cat,rv,steps);const mine=!!own&&own.length+steps.length>0;if(mine)steps.push(...own);
  /* 2. speech: the sound in progress, or the weakest area, or a new area each day */
  if(!mine&&cat&&steps.length<2){
    const art=((D.s&&D.s.artic)||[]).filter(a=>a.lvl<7).sort((a,b)=>a.lvl-b.lvl)[0],snd=art&&cat.sounds.find(x=>x.name===art.sound);
    const hasArt=steps.some(s=>s.act==='artic');
    if(snd&&!hasArt)steps.push({w:'speak',ic:'⟦record_voice_over⟧',t:'היגוי: '+snd.name,why:'ממשיכים מהשלב שהגיעו אליו',act:'artic',opt:{snd:snd.id,lvl:art.lvl,n:10}});
    else{
      const areas=Object.keys(cat.modes).filter(a=>cat.modes[a]&&cat.modes[a].length&&a!=='artic');
      const byName=n=>(cat.areas.find(a=>a.t===n)||{}).id;
      const weak=((D.sumS&&D.sumS.accuracyByArea)||[]).filter(a=>a.items>=5&&a.pct<85).sort((a,b)=>a.pct-b.pct).map(a=>byName(a.area)).find(a=>areas.includes(a));
      const area=weak||areas[dayNo()%areas.length],ms=cat.modes[area],m=ms[dayNo()%ms.length],at=(cat.areas.find(a=>a.id===area)||{}).t||'';
      const opt={mode:m.id,n:10};
      steps.push({w:'speak',ic:'⟦record_voice_over⟧',t:at+': '+m.t,why:weak?'כאן יש עוד מה לחזק':'תרגול מגוון',act:area,opt});
    }
  }
  /* 3. reading: the next lesson, or the weakest area, or reading a passage again */
  const L=D.learned;
  if(mine){}
  else if(rv.teach&&(!L||!L.all)&&((L&&L.started)||!pastStart(id)))steps.push({w:'read',ic:'⟦menu_book⟧',t:teachTitle(L),why:'לפי הסדר של החדר',view:'teach',need:10,got:0});
  else{
    const weak=((D.sumR&&D.sumR.accuracy)||[]).filter(a=>a.items>=5&&a.pct<85).sort((a,b)=>a.pct-b.pct).map(a=>RVIEW[a.area]).find(v=>v&&rv[v]&&v!=='teach');
    const v=weak||'fluency';
    steps.push({w:'read',ic:'⟦menu_book⟧',t:(rv[v]||v)+(v==='fluency'?': קוראים קטע':''),why:weak?'כאן יש עוד מה לחזק':'קריאה חוזרת מחזקת שטף',view:v,need:10,got:0});
  }
  /* 4. a short review of what was hard (spaced repetition picks the hard items first) */
  const wk=(D.r&&D.r.weak)||[],cnt={};wk.forEach(k=>{const p=String(k).split(':')[0];if(WEAKV[p])cnt[p]=(cnt[p]||0)+1});
  const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];
  if((!mine||steps.some(s=>s.w==='read'))&&top&&cnt[top]>=4&&!steps.some(s=>s.view===WEAKV[top])&&rv[WEAKV[top]])steps.push({w:'read',ic:'⟦refresh⟧',t:'חזרה: '+rv[WEAKV[top]],why:`${cnt[top]} פריטים שהיו קשים`,view:WEAKV[top],need:6,got:0});
  return {date:dkey(),steps:steps.slice(0,4),cur:-1,active:false};
}
/* which plan is on: today's practice, or the one for a child who practises alone (shell9.js) */
const planKey=()=>UI.kid==='solo'?'solo':'today';
function todayOf(id){
  const x=xk(id),pk=planKey();
  const T=x[pk],fresh=!T||T.date!==dkey(),idle=T&&!T.active&&!T.steps.some(s=>s.done||s.got);
  if(fresh||idle){if(!W.speak.api||!W.read.api)return fresh?null:T;const n=pk==='solo'?buildSolo(id):buildToday(id);if(fresh||JSON.stringify(n.steps)!==JSON.stringify(T.steps)){x[pk]=n;saveX(id)}}
  return x[pk];
}
function startStep(i){
  const T=todayOf();if(!T||!T.steps[i])return;const s=T.steps[i],sp=W.speak.api,rd=W.read.api;
  T.cur=i;T.active=true;T.hide=false;saveX();
  if(s.w==='speak'&&sp){if(s.open)sp.open(s.open);else sp.start(s.act,clone(s.opt),s.hw||'');go('#/speak')}
  else if(s.w==='read'&&rd){rd.open(s.view);go('#/read')}
  renderBar();
}
function stepDone(i,auto){
  const T=todayOf();if(!T||!T.steps[i]||T.steps[i].done)return;T.steps[i].done=true;saveX();
  const left=T.steps.filter(s=>!s.done).length;
  if(!UI.kid)toast(left?(auto?'⟦check⟧ השלב הושלם! ':'✓ ')+'נשארו עוד '+left:'⟦celebration⟧ כל הכבוד! סיימתם את התרגול של היום',3500);
  renderBar();if(!W[ROUTE.r])paint();
}
/* the worlds report: a speech session ended, reading stars were given */
function hubEvent(type,d){
  d=d||{};const T=xk()[planKey()];if(!T||T.date!==dkey())return;let i=-1;
  if(type==='session'&&d.world==='speak'){
    i=T.steps.findIndex(s=>!s.done&&s.w==='speak'&&s.hw&&s.hw===d.hw);
    if(i<0)i=T.steps.findIndex(s=>!s.done&&s.w==='speak'&&!s.hw&&s.act===d.act);
    if(i>=0)stepDone(i,true);
  }else if(type==='award'&&d.world==='read'){
    i=T.steps.findIndex(s=>!s.done&&s.w==='read'&&s.view===d.view);
    if(i>=0){const s=T.steps[i];s.got=(s.got||0)+(Number(d.n)||0);saveX();if(s.got>=s.need)stepDone(i,true);else renderBar()}
  }
}
/* the small bar inside a world while today's plan runs */
function renderBar(){
  const bar=$('#todayBar');if(!bar)return;later(barRoom,0);const T=xk()[planKey()];
  const show=document.body.classList.contains('in-world')&&T&&T.date===dkey()&&T.active&&!T.hide&&T.steps.length;
  if(!show){bar.hidden=true;return}
  const n=T.steps.length,cur=T.steps[T.cur],next=T.steps.findIndex(s=>!s.done);
  bar.hidden=false;
  const dots=T.steps.map((s,i)=>`<i class="${s.done?'d':''}${i===T.cur?' c':''}" aria-hidden="true"></i>`).join('');
  if(next<0){bar.innerHTML=`<span class="tb-t">⟦celebration⟧ סיימתם את תרגול היום!</span><span class="dots">${dots}</span><button class="btn sm" type="button" data-x>סגירה</button>`}
  else if(cur&&!cur.done){
    bar.innerHTML=`<span class="dots">${dots}</span><span class="tb-t">שלב ${T.cur+1} מתוך ${n}: <b></b>${cur.w==='read'?` <span class="muted">⟦star⟧ ${Math.min(cur.got||0,cur.need)}/${cur.need}</span>`:''}</span><button class="btn sm" type="button" data-ok>⟦check⟧ סיימנו</button><button class="tb-x" type="button" data-x aria-label="הסתרה">⟦close⟧</button>`;
    $('b',bar).textContent=cur.t;
  }else{
    bar.innerHTML=`<span class="dots">${dots}</span><span class="tb-t">הבא: <b></b></span><button class="btn sm pri" type="button" data-go>הבא ⟦arrow_back⟧</button><button class="tb-x" type="button" data-x aria-label="הסתרה">⟦close⟧</button>`;
    $('b',bar).textContent=T.steps[next].t;
  }
  if(UI.kid)kidBar(bar,T,cur,next);
  const b=(k,f)=>{const el=$('['+k+']',bar);if(el)el.onclick=f};
  b('data-ok',()=>stepDone(T.cur,false));b('data-go',()=>startStep(next));b('data-x',()=>{T.hide=true;saveX();renderBar()});
}
function todayCard(){
  const T=todayOf(),k=curKid();if(!T)return '<div class="card think"><span class="spin"></span> מכין את תרגול היום…</div>';
  const done=T.steps.filter(s=>s.done).length,n=T.steps.length,next=T.steps.findIndex(s=>!s.done);
  return `<div class="card today"><div class="row" style="justify-content:space-between"><div><h2>תרגול היום</h2><p class="muted small" style="margin:4px 0 0">${n===1?"שלב אחד קצר":n+" שלבים קצרים"}${new Set(T.steps.map(s=>s.w)).size>1?" בשני העולמות":""}, עד רבע שעה. התוכנה מסמנת לבד מה הושלם.</p></div>
      <div class="ring" style="--pct:${n?Math.round(100*done/n):0}"><b>${done}/${n}</b></div></div>
    <ol class="steps">${T.steps.map((s,i)=>`<li class="${s.done?'done':''} ${s.w}"><span class="ic" aria-hidden="true">${s.done?'⟦check⟧':s.ic}</span><div><b>${esc(s.t)}</b><span class="small muted">${esc(s.why||'')}${s.w==='read'&&!s.done&&s.got?` · ⭐ ${s.got}/${s.need}`:''}</span></div>
      <button class="btn sm ${s.done?'':s.w==='read'?'teal':'pri'}" type="button" data-step="${i}">${s.done?'שוב':'להתחיל'}</button></li>`).join('')}</ol>
    ${next>=0?`<div class="row"><button class="btn lg ${done?'pri':'ai'}" type="button" data-step="${next}">${done?'להמשיך ⟦arrow_back⟧':'⟦play_arrow⟧ להתחיל את תרגול היום'}</button><a class="btn" href="#/hand">⟦face⟧ מסך לילד</a></div>`:`<p class="ok-line">⟦celebration⟧ ${esc(k?k.name:'')} סיים את תרגול היום. כל הכבוד!</p>`}</div>`;
}
function bindSteps(root){$$('[data-step]',root).forEach(b=>b.onclick=()=>startStep(Number(b.dataset.step)))}
function viewToday(v){
  v.innerHTML=`<header class="vh"><h1>תרגול היום</h1><p class="muted">תוכנית קצרה ל<b id="tK"></b>: שיעורי הבית, מה שצריך לחזק, והשלב הבא בקריאה. <a id="tN"></a></p></header><div id="tC"></div>
    <div class="note" style="margin-top:16px">התוכנית נבנית מחדש כל יום לפי מה שהילד תרגל. שלב בדיבור מסומן כשמסיימים תרגול, ושלב בקריאה כשאוספים את הכוכבים שלו. אפשר גם לסמן "סיימנו" בפס שבתחתית.</div>`;
  $('#tN').textContent=needsOf(R.cur).l.length?'לשנות מה מחזקים':'לבחור מה לחזק';$('#tN').href='#/kids/'+encodeURIComponent(R.cur);
  $('#tK').textContent=curKid()?curKid().name:'';$('#tC').innerHTML=todayCard();bindSteps($('#tC'));
  if(!todayOf())later(()=>{if(ROUTE.r==='today')paint()},600);
}

/* ============================================================
   Alerts for the adult: counted from the data, no AI
   ============================================================ */
function alertsFor(id){
  id=id||R.cur;const k=R.kids[id];if(!k)return [];const D=data(id),x=xk(id),out=[],td=dkey(),dow=new Date().getDay();
  /* no practice for a few days (not counting Shabbat) */
  const days=new Set([...((D.s&&D.s.sessions)||[]).map(s=>s.d),...Object.keys((D.r&&D.r.days)||{})]);
  const last=[...days].sort().pop();
  if(last&&dow!==6){const gap=dayDiff(last,td);if(gap>=3)out.push({id:'gap-'+last,k:'warn',ic:'⟦alarm⟧',t:`${k.name} לא תרגל ${gap} ימים`,d:'כדאי לחזור בעדינות: תרגול היום לוקח בערך רבע שעה.',go:['#/today','לתרגול היום']})}
  /* homework that will not fit in the days left (Sunday to Friday) */
  const daysLeft=dow===6?0:6-dow;
  (D.hw||[]).forEach(h=>{const need=h.freq-h.doneThisWeek;if(dow>=3&&dow<6&&need>0&&need>=daysLeft)out.push({id:'hw-'+h.id+'-'+weekOf(td),k:'warn',ic:'⟦assignment⟧',t:'שיעורי הבית מאחור: '+h.label,d:`נשארו ${need} תרגולים ו־${daysLeft} ימים עד שבת.`,go:['#/today','לתרגול היום']})});
  /* reading speed: the last reading of a passage against the one before */
  ((D.r&&D.r.flu)||[]).forEach(f=>{const r=f.recs||[];if(r.length<2)return;const a=r[r.length-2],b=r[r.length-1];if(!a.w||!b.w)return;const ch=(b.w-a.w)/a.w;
    if(ch>=.15&&b.w-a.w>=3)out.push({id:'flu+'+f.title+b.d,k:'good',ic:'⟦rocket_launch⟧',t:`קפיצה בקריאה: ${b.w} מילים בדקה`,d:`ב"${f.title}": מ־${a.w} ל־${b.w} מילים בדקה${b.a?`, בדיוק של ${b.a}%`:''}.`,go:['#/progress','להתקדמות']});
    else if(ch<=-.2)out.push({id:'flu-'+f.title+b.d,k:'watch',ic:'⟦visibility⟧',t:'הקריאה האחרונה הייתה איטית יותר',d:`ב"${f.title}": ${b.w} מילים בדקה, לעומת ${a.w} בפעם הקודמת. לפעמים זו רק עייפות. כדאי לראות שזה לא חוזר.`,go:['#/progress','להתקדמות']})});
  /* speech accuracy: the last 5 sessions against the 5 before */
  const ss=((D.s&&D.s.sessions)||[]).filter(s=>s.t>0);
  if(ss.length>=10){const avg=a=>a.reduce((x,s)=>x+Math.min(100,s.p),0)/a.length,A=avg(ss.slice(-10,-5)),B=avg(ss.slice(-5)),dd=Math.round(B-A),lastD=ss[ss.length-1].d;
    if(dd>=12)out.push({id:'acc+'+lastD,k:'good',ic:'⟦trending_up⟧',t:`עלייה בדיוק בדיבור: ${Math.round(B)}%`,d:`בחמשת התרגולים האחרונים, לעומת ${Math.round(A)}% בחמשת שלפניהם.`,go:['#/progress','להתקדמות']});
    else if(dd<=-15)out.push({id:'acc-'+lastD,k:'watch',ic:'⟦visibility⟧',t:`ירידה בדיוק בדיבור: ${Math.round(B)}%`,d:`לעומת ${Math.round(A)}% קודם. אולי התרגילים קשים מדי כרגע: כדאי לבדוק בניתוח השגיאות.`,go:['#/ai/errors','לניתוח השגיאות']})}
  /* a new articulation level: remembered when first seen */
  x.seen=x.seen||{};x.news=x.news||[];let ch=false;
  ((D.s&&D.s.artic)||[]).forEach(a=>{const was=x.seen['a:'+a.sound];if(was!==a.lvl){if(was&&a.lvl>was){x.news.push({id:'lvl-'+a.sound+'-'+a.lvl,d:td,k:'good',ic:'⟦workspace_premium⟧',t:`עלה שלב בהיגוי: ${a.sound}`,dd:`עכשיו בשלב ${a.lvl} מתוך 7.`})}x.seen['a:'+a.sound]=a.lvl;ch=true}});
  if(ch){x.news=x.news.slice(-20);saveX(id)}
  x.news.filter(n=>dayDiff(n.d,td)<=14).forEach(n=>out.push({id:n.id,k:n.k,ic:n.ic,t:n.t,d:n.dd,go:['#/speak','למדברים בקלות']}));
  /* rapid naming got quicker */
  const ran=(D.r&&D.r.ran)||[];['letters','things','colors'].forEach(set=>{const r=ran.filter(z=>z.set===set);if(r.length<2)return;const a=r[r.length-2],b=r[r.length-1];
    if(b.s&&a.s&&b.s<=a.s*.9)out.push({id:'ran'+set+b.d+b.s,k:'good',ic:'⟦bolt⟧',t:'שיום מהיר: מהר יותר',d:`${Math.round(b.s)} שניות, לעומת ${Math.round(a.s)} בפעם הקודמת.`,go:['#/progress','להתקדמות']})});
  /* one kind of spelling mistake keeps coming back */
  const spl=(D.r&&D.r.spelling)||[];if(spl[0]&&spl[0].count>=5)out.push({id:'spell-'+spl[0].type+'-'+Math.floor(spl[0].count/5),k:'info',ic:'⟦edit⟧',t:'בכתיבה חוזרת טעות אחת',d:`${spl[0].count} פעמים: ${spl[0].type}.`,go:['#/ai/errors','לניתוח השגיאות']});
  return out.filter(a=>!x.dis[a.id]);
}
function dismiss(id,aid){const x=xk(id);x.dis[aid]=dkey();const ks=Object.keys(x.dis);if(ks.length>200)ks.slice(0,ks.length-200).forEach(k=>delete x.dis[k]);saveX(id);paint()}
function alertsHTML(list){
  return list.map(a=>`<div class="al ${a.k}"><span class="ic" aria-hidden="true">${a.ic}</span><div><b>${esc(a.t)}</b><p>${esc(a.d)}</p>${a.go?`<a href="${a.go[0]}">${esc(a.go[1])} ⟦arrow_back⟧</a>`:''}</div><button class="tb-x" type="button" data-dis="${esc(a.id)}" aria-label="הסרת ההתראה">⟦close⟧</button></div>`).join('');
}
function bindAlerts(root){$$('[data-dis]',root).forEach(b=>b.onclick=()=>dismiss(R.cur,b.dataset.dis))}
function updateBell(){const el=$('#bell');if(!el)return;let n=0;try{if(W.speak.api&&W.read.api)n=alertsFor().length}catch(e){}el.hidden=!n;el.textContent=n>9?'9+':String(n);
  const a=$('#progBtn');if(a)a.setAttribute('aria-label','התקדמות'+(n?`, ${n} עדכונים`:''))}
function homeExtras(box){
  if(!box)return;const al=W.speak.api&&W.read.api?alertsFor():[];
  box.innerHTML=`<section class="sec hx"><div class="hx-g"><div id="hT">${todayCard()}</div>
    <div class="card stack"><div class="row" style="justify-content:space-between"><h2>עדכונים</h2><a class="btn sm" href="#/progress">⟦trending_up⟧ כל ההתקדמות</a></div>
      <div class="alerts">${al.length?alertsHTML(al):'<p class="muted" style="margin:0">אין עדכונים חדשים. כשיהיה שינוי חשוב (קפיצה בקריאה, שלב חדש, הפסקה בתרגול), הוא יופיע כאן.</p>'}</div></div></div></section>`;
  bindSteps(box);bindAlerts(box);
  if(!W.speak.api||!W.read.api)later(()=>{if(ROUTE.r==='home')paint()},700);
}

/* ============================================================
   Progress: charts drawn from the data (SVG)
   ============================================================ */
function lsq(P){/* least squares: y = a + b*x */
  const n=P.length;if(n<2)return null;let sx=0,sy=0,sxx=0,sxy=0;P.forEach(p=>{sx+=p.x;sy+=p.y;sxx+=p.x*p.x;sxy+=p.x*p.y});
  const den=n*sxx-sx*sx;if(!den)return null;const b=(n*sxy-sx*sy)/den;return {a:(sy-b*sx)/n,b};
}
function niceMax(v){if(v<=0)return 10;const p=Math.pow(10,Math.floor(Math.log10(v))),m=v/p;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p}
const svgEl=(tag,at)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in at)e.setAttribute(k,at[k]);return e};
/* one series over days; optional trend, forecast and goal line */
function lineChart(host,o){
  host.innerHTML='';host.classList.add('chart');const Wd=Math.max(300,host.clientWidth||640),H=230,m={l:44,r:18,t:16,b:30};
  const P=o.pts,xs=P.map(p=>p.x);let x0=Math.min(...xs),x1=Math.max(...xs,o.xMax||-Infinity);if(x1===x0){x0-=3;x1+=3}
  const ymax=niceMax(Math.max(...P.map(p=>p.y),o.goal||0,o.yMax||0)*1.08),X=x=>m.l+(x-x0)/(x1-x0)*(Wd-m.l-m.r),Y=y=>H-m.b-(y/ymax)*(H-m.t-m.b);
  const svg=svgEl('svg',{viewBox:`0 0 ${Wd} ${H}`,width:'100%',height:H,role:'img','aria-label':o.label,tabindex:'0'});svg.style.direction='ltr';
  for(let i=0;i<=4;i++){const v=ymax*i/4,y=Y(v);svg.appendChild(svgEl('line',{x1:m.l,x2:Wd-m.r,y1:y,y2:y,class:'grid'}));const t=svgEl('text',{x:m.l-8,y:y+4,class:'ax','text-anchor':'end'});t.textContent=Math.round(v*10)/10;svg.appendChild(t)}
  const ticks=[x0,(x0+x1)/2,x1];ticks.forEach((x,i)=>{const t=svgEl('text',{x:X(x),y:H-8,class:'ax','text-anchor':i===0?'start':i===2?'end':'middle'});t.textContent=dshort(xkey(x));svg.appendChild(t)});
  if(o.goal){const y=Y(o.goal);svg.appendChild(svgEl('line',{x1:m.l,x2:Wd-m.r,y1:y,y2:y,class:'goal'}));const t=svgEl('text',{x:Wd-m.r,y:y-6,class:'ax gl','text-anchor':'end'});t.textContent='יעד: '+o.goal;svg.appendChild(t)}
  if(o.area){const d=P.map((p,i)=>(i?'L':'M')+X(p.x)+' '+Y(p.y)).join(' ')+` L${X(P[P.length-1].x)} ${Y(0)} L${X(P[0].x)} ${Y(0)}Z`;svg.appendChild(svgEl('path',{d,class:'wash',style:`fill:${o.color}`}))}
  if(o.trend){const t=o.trend,xa=P[0].x,xb=P[P.length-1].x;svg.appendChild(svgEl('line',{x1:X(xa),y1:Y(Math.max(0,t.a+t.b*xa)),x2:X(xb),y2:Y(Math.max(0,t.a+t.b*xb)),class:'trend'}))}
  if(o.fc){svg.appendChild(svgEl('line',{x1:X(o.fc.x1),y1:Y(o.fc.y1),x2:X(o.fc.x2),y2:Y(Math.min(ymax,o.fc.y2)),class:'fc',style:`stroke:${o.color}`}))}
  if(P.length>1)svg.appendChild(svgEl('path',{d:P.map((p,i)=>(i?'L':'M')+X(p.x)+' '+Y(p.y)).join(' '),class:'ln',style:`stroke:${o.color}`}));
  P.forEach(p=>svg.appendChild(svgEl('circle',{cx:X(p.x),cy:Y(p.y),r:4,class:'pt',style:`fill:${o.color}`})));
  const lp=P[P.length-1],lt=svgEl('text',{x:Math.min(X(lp.x)+8,Wd-4),y:Y(lp.y)-9,class:'val','text-anchor':X(lp.x)>Wd-60?'end':'start'});lt.textContent=o.fmt?o.fmt(lp.y):lp.y;svg.appendChild(lt);
  const cross=svgEl('line',{y1:m.t,y2:H-m.b,class:'cross'});cross.style.display='none';svg.appendChild(cross);
  const hi=svgEl('circle',{r:6,class:'hi',style:`fill:${o.color}`});hi.style.display='none';svg.appendChild(hi);
  host.appendChild(svg);const tip=document.createElement('div');tip.className='tip';tip.hidden=true;host.appendChild(tip);
  let sel=-1;
  const show=i=>{sel=i;const p=P[i];if(!p){cross.style.display=hi.style.display='none';tip.hidden=true;return}
    const cx=X(p.x),cy=Y(p.y);cross.setAttribute('x1',cx);cross.setAttribute('x2',cx);cross.style.display='';hi.setAttribute('cx',cx);hi.setAttribute('cy',cy);hi.style.display='';
    tip.innerHTML='<b></b><span></span>';tip.firstChild.textContent=o.fmt?o.fmt(p.y):p.y;tip.lastChild.textContent=p.tip||'';tip.hidden=false;
    const sx=host.clientWidth/Wd;tip.style.left=Math.max(4,Math.min(host.clientWidth-tip.offsetWidth-4,cx*sx-tip.offsetWidth/2))+'px';tip.style.top=Math.max(0,cy*sx-tip.offsetHeight-14)+'px'};
  svg.addEventListener('pointermove',e=>{const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)*Wd/r.width;let b=0,bd=1e9;P.forEach((p,i)=>{const d=Math.abs(X(p.x)-px);if(d<bd){bd=d;b=i}});show(b)});
  svg.addEventListener('pointerleave',()=>show(-1));svg.addEventListener('blur',()=>show(-1));
  svg.addEventListener('focus',()=>show(P.length-1));
  svg.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'){e.preventDefault();show(Math.max(0,sel-1))}else if(e.key==='ArrowRight'){e.preventDefault();show(Math.min(P.length-1,sel+1))}});
}
/* columns, one per week or per kind */
function colChart(host,o){
  host.innerHTML='';host.classList.add('chart');const Wd=Math.max(300,host.clientWidth||640),H=210,m={l:40,r:10,t:18,b:30},B=o.bars,n=B.length;
  const ymax=o.yMax||niceMax(Math.max(...B.map(b=>b.v))*1.1),slot=(Wd-m.l-m.r)/n,bw=Math.min(24,slot*.6),Y=v=>H-m.b-(v/ymax)*(H-m.t-m.b);
  const svg=svgEl('svg',{viewBox:`0 0 ${Wd} ${H}`,width:'100%',height:H,role:'img','aria-label':o.label});svg.style.direction='ltr';
  for(let i=0;i<=4;i++){const v=ymax*i/4,y=Y(v);svg.appendChild(svgEl('line',{x1:m.l,x2:Wd-m.r,y1:y,y2:y,class:'grid'}));const t=svgEl('text',{x:m.l-8,y:y+4,class:'ax','text-anchor':'end'});t.textContent=Math.round(v)+(o.unit||'');svg.appendChild(t)}
  const tip=document.createElement('div');tip.className='tip';tip.hidden=true;
  B.forEach((b,i)=>{const cx=m.l+slot*(i+.5),y=Y(b.v),h=Math.max(1,H-m.b-y),x=cx-bw/2,r=Math.min(4,h);
    const g=svgEl('g',{tabindex:'0',class:'bar'});
    g.appendChild(svgEl('rect',{x:cx-slot/2,y:m.t,width:slot,height:H-m.t-m.b,fill:'transparent'}));
    g.appendChild(svgEl('path',{d:`M${x} ${y+h}V${y+r}Q${x} ${y} ${x+r} ${y}H${x+bw-r}Q${x+bw} ${y} ${x+bw} ${y+r}V${y+h}Z`,style:`fill:${o.color}`}));
    const lb=svgEl('text',{x:cx,y:H-10,class:'ax','text-anchor':'middle'});lb.textContent=b.l;if(n>8&&i%2&&i!==n-1)lb.textContent='';g.appendChild(lb);
    if(i===n-1){const vt=svgEl('text',{x:cx,y:y-6,class:'val','text-anchor':'middle'});vt.textContent=Math.round(b.v)+(o.unit||'');g.appendChild(vt)}
    const on=()=>{tip.innerHTML='<b></b><span></span>';tip.firstChild.textContent=Math.round(b.v)+(o.unit||'');tip.lastChild.textContent=b.tip||b.l;tip.hidden=false;const sx=host.clientWidth/Wd;
      tip.style.left=Math.max(4,Math.min(host.clientWidth-tip.offsetWidth-4,cx*sx-tip.offsetWidth/2))+'px';tip.style.top=Math.max(0,y*sx-tip.offsetHeight-12)+'px'};
    g.addEventListener('pointerenter',on);g.addEventListener('focus',on);g.addEventListener('pointerleave',()=>tip.hidden=true);g.addEventListener('blur',()=>tip.hidden=true);
    svg.appendChild(g)});
  host.appendChild(svg);host.appendChild(tip);
}
function tableOf(head,rows){return `<details class="tv"><summary>הצגה כטבלה</summary><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`}
const dnum=k=>{const [y,m,d]=String(k).split('-').map(Number);return Date.UTC(y,m-1,d)/864e5};
const xkey=x=>{const d=new Date(Math.floor(x)*864e5);return d.getUTCFullYear()+'-'+(d.getUTCMonth()+1)+'-'+d.getUTCDate()};
const PR={ran:'letters'};
function viewProgress(v){
  const k=curKid(),id=R.cur,x=xk(id);
  if(!W.speak.api||!W.read.api){v.innerHTML='<div class="card think"><span class="spin"></span> טוען את הנתונים…</div>';later(()=>{if(ROUTE.r==='progress')paint()},600);return}
  const D=data(id),ss=(D.s&&D.s.sessions)||[],rdays=(D.r&&D.r.days)||{},al=alertsFor(id);
  /* practice per day: speech sessions and reading stars */
  const act={};ss.forEach(s=>{(act[s.d]=act[s.d]||{s:0,r:0}).s++});Object.keys(rdays).forEach(d=>{(act[d]=act[d]||{s:0,r:0}).r=rdays[d]});
  const td=dkey(),last30=Object.keys(act).filter(d=>dayDiff(d,td)<30&&dayDiff(d,td)>=0).length;
  /* reading speed: the best reading of each day */
  const recs=[];((D.r&&D.r.flu)||[]).forEach(f=>(f.recs||[]).forEach(r=>{if(r.w)recs.push({d:r.d,w:r.w,a:r.a,t:f.title})}));
  const byDay={};recs.forEach(r=>{if(!byDay[r.d]||r.w>byDay[r.d].w)byDay[r.d]=r});
  const wp=Object.keys(byDay).sort().map(d=>({x:dnum(d),y:byDay[d].w,tip:`${dshort(d)} · ${byDay[d].t}${byDay[d].a?` · דיוק ${byDay[d].a}%`:''}`,d}));
  const best=wp.length?Math.max(...wp.map(p=>p.y)):0;
  v.innerHTML=`<header class="vh"><h1>ההתקדמות של <bdi id="pgK"></bdi></h1><p class="muted">הכול מחושב מהתרגולים עצמם, במכשיר הזה${IN_CLAUDE?' ובחשבון שלכם':''}. זה לא אבחון: זו תמונה של התרגול.</p></header>
    ${al.length?`<section class="card stack" style="margin-bottom:16px"><h2>עדכונים</h2><div class="alerts">${alertsHTML(al)}</div></section>`:''}
    <div class="tiles"><div class="tile"><span>ימי תרגול ב־30 הימים האחרונים</span><b>${last30}</b></div><div class="tile"><span>תרגולי דיבור</span><b>${ss.length}</b></div>
      <div class="tile"><span>כוכבים בקריאה</span><b>${(D.r&&D.r.stars)||0}</b></div><div class="tile"><span>הכי מהר: מילים בדקה</span><b>${best||'–'}</b></div></div>
    <section class="card stack"><div><h2>ימי תרגול</h2><p class="small muted">12 השבועות האחרונים. כל משבצת היא יום, וככל שהיא כהה יותר תרגלו בו יותר.</p></div><div id="hm"></div></section>
    <section class="card stack"><div class="row" style="justify-content:space-between;align-items:flex-end"><div><h2>מהירות קריאה</h2><p class="small muted">מילים בדקה בקריאה בקול. לכל יום: הקריאה המהירה ביותר.</p></div>
      <label class="row small" style="gap:6px">יעד: <input type="number" id="goal" min="5" max="200" step="1" style="width:90px;min-height:36px" placeholder="למשל 40"> מילים בדקה</label></div>
      <div id="wpm"></div><p id="fc" class="fcl"></p><div id="wpmT"></div></section>
    <section class="card stack"><div><h2>דיוק בתרגולי הדיבור</h2><p class="small muted">ממוצע אחוז התשובות הנכונות בכל שבוע.</p></div><div id="acc"></div><div id="accT"></div></section>
    ${((D.s&&D.s.lv)||[]).length?`<section class="card stack"><div><h2>הרמות בתרגילי הדיבור</h2><p class="small muted">הרמה עולה ויורדת לבד, לפי התשובות. אפשר לשנות אותה בכרטיס של כל תרגיל במדברים בקלות.</p></div><ul class="lvp">${D.s.lv.map(l=>`<li><span>${esc(l.t)}<br><small class="muted">${esc(l.name)}</small></span><span class="lvd" role="img" aria-label="רמה ${l.n} מתוך ${l.of}">${Array.from({length:l.of},(_,i)=>`<i${i<l.n?' class="on"':''}></i>`).join('')}</span></li>`).join('')}</ul></section>`:''}
    <section class="card stack"><div class="row" style="justify-content:space-between"><div><h2>שיום מהיר</h2><p class="small muted">כמה שניות לקח לקרוא בשמם 40 פריטים. פחות שניות = מהר יותר.</p></div>${seg('ranS',[['letters','אותיות'],['things','תמונות'],['colors','צבעים']],PR.ran)}</div><div id="ran"></div></section>
    <section class="card stack"><div><h2>סוגי הטעויות בכתיבה</h2><p class="small muted">מתוך הטעויות בתרגול "כתיבה" בקוראים בקלות.</p></div><div id="spl"></div></section>
    <section class="card stack"><div><h2>דיבור חופשי</h2><p class="small muted">אורך משפט ממוצע (במילים) בדגימות של "ניתוח דיבור חופשי".</p></div><div id="mlu"></div></section>`;
  $('#pgK').textContent=k?k.name:'';bindAlerts(v);
  /* heatmap: weeks run left to right, like the charts */
  const hm=$('#hm'),start=dparse(td);start.setDate(start.getDate()-start.getDay()-77);let cells='';
  for(let w=0;w<12;w++){cells+='<div class="hmw">';for(let d=0;d<7;d++){const dt=new Date(start);dt.setDate(start.getDate()+w*7+d);const key=dkey(dt),a=act[key],fut=key>td;
    const sc=a?a.s+a.r/8:0,lv=!a?0:sc<1?1:sc<2?2:sc<3.5?3:4;
    cells+=`<i class="l${lv}${fut?' fut':''}" tabindex="${a?0:-1}" data-t="${esc(dshort(key)+(a?` · ${a.s} תרגולי דיבור · ${a.r} כוכבי קריאה`:fut?'':' · לא תרגלו'))}"></i>`}cells+='</div>'}
  hm.innerHTML=`<div class="hm" dir="ltr"><div class="hmd">${['א','ב','ג','ד','ה','ו','ש'].map(x=>`<span>${x}</span>`).join('')}</div>${cells}</div><div class="hml"><span>פחות</span>${[0,1,2,3,4].map(l=>`<i class="l${l}"></i>`).join('')}<span>יותר</span></div><div class="tip" hidden></div>`;
  const ht=$('.tip',hm);$$('.hm i',hm).forEach(c=>{const on=()=>{if(!c.dataset.t)return;ht.textContent=c.dataset.t;ht.hidden=false;const r=c.getBoundingClientRect(),hr=hm.getBoundingClientRect();
    ht.style.left=Math.max(0,Math.min(hm.clientWidth-ht.offsetWidth,r.left-hr.left-ht.offsetWidth/2+r.width/2))+'px';ht.style.top=(r.top-hr.top-ht.offsetHeight-6)+'px'};
    c.addEventListener('pointerenter',on);c.addEventListener('focus',on);c.addEventListener('pointerleave',()=>ht.hidden=true);c.addEventListener('blur',()=>ht.hidden=true)});
  /* reading speed with trend and forecast */
  const gi=$('#goal');gi.value=x.goal||'';
  const drawW=()=>{
    const host=$('#wpm'),goal=Number(x.goal)||0,fc=$('#fc');
    if(!wp.length){host.innerHTML='<div class="empty">עוד אין קריאות בשטף. בקוראים בקלות, בתרגול "שטף", הילד קורא קטע בקול והמבוגר מסמן: כך נמדדת המהירות.<br><a class="btn sm teal" href="#/read" data-open="fluency">לתרגול שטף</a></div>';fc.textContent='';$('#wpmT').innerHTML='';
      const b=$('[data-open]',host);if(b)b.onclick=()=>W.read.api&&W.read.api.open('fluency');return}
    const t=wp.length>=3&&dayDiff(wp[0].d,wp[wp.length-1].d)>=2?lsq(wp):null;let f=null,msg='';
    if(t){const xl=wp[wp.length-1].x,now=t.a+t.b*xl,perW=t.b*7;
      msg=`המגמה: ${perW>=0?'עלייה':'ירידה'} של כ־${Math.abs(Math.round(perW*10)/10)} מילים בדקה בשבוע.`;
      if(goal&&goal>now&&t.b>0){const dd=Math.ceil((goal-now)/t.b);if(dd<=365){const end=new Date(dparse(wp[wp.length-1].d));end.setDate(end.getDate()+dd);
        f={x1:xl,y1:now,x2:xl+Math.min(dd,120),y2:Math.min(goal,now+t.b*Math.min(dd,120))};
        msg+=` אם הקצב יימשך, היעד של ${goal} מילים בדקה יושג בערך ב־${end.toLocaleDateString('he-IL',{day:'numeric',month:'long'})}. זו הערכה בלבד.`}
        else msg+=' בקצב הזה היעד רחוק יותר משנה: כדאי לבחור יעד ביניים.'}
      else if(goal&&goal<=now)msg+=' 🎉 היעד כבר הושג. אפשר לקבוע יעד חדש.';
      else if(goal&&t.b<=0)msg+=' כדי להגיע ליעד צריך עוד תרגול: קריאה חוזרת של אותו קטע עוזרת.'}
    else msg='כדי לראות מגמה צריך לפחות שלוש קריאות בימים שונים.';
    lineChart(host,{pts:wp,color:'var(--c1)',label:'מהירות קריאה, מילים בדקה',trend:t,fc:f,goal:goal||0,xMax:f?f.x2:undefined,area:true,fmt:y=>y+' מילים בדקה'});
    fc.textContent=msg;$('#wpmT').innerHTML=tableOf(['תאריך','מילים בדקה','דיוק','קטע'],wp.map(p=>[dshort(p.d),byDay[p.d].w,byDay[p.d].a?byDay[p.d].a+'%':'',byDay[p.d].t]));
  };
  gi.onchange=()=>{x.goal=Math.max(0,Math.min(200,Number(gi.value)||0));saveX(id);drawW()};
  /* weekly speech accuracy */
  const wk={};ss.filter(s=>s.t>0).forEach(s=>{const w=weekOf(s.d);(wk[w]=wk[w]||[]).push(s.p)});
  const wks=Object.keys(wk).sort().slice(-10).map(w=>({l:dshort(w),v:wk[w].reduce((a,b)=>a+b,0)/wk[w].length,tip:`השבוע של ${dshort(w)} · ${wk[w].length} תרגולים`}));
  const drawA=()=>{if(!wks.length){$('#acc').innerHTML='<div class="empty">עוד אין תרגולים עם תשובות בדיבור.</div>';return}
    colChart($('#acc'),{bars:wks,color:'var(--c2)',unit:'%',yMax:100,label:'דיוק שבועי בדיבור'});$('#accT').innerHTML=tableOf(['שבוע','דיוק','תרגולים'],wks.map((b,i)=>[b.l,Math.round(b.v)+'%',wk[Object.keys(wk).sort().slice(-10)[i]].length]))};
  /* rapid naming per set */
  const drawR=()=>{const r=((D.r&&D.r.ran)||[]).filter(z=>z.set===PR.ran),host=$('#ran');
    if(!r.length){host.innerHTML='<div class="empty">עוד לא תרגלו את הסוג הזה. בקוראים בקלות: "שיום מהיר".</div>';return}
    const pts=r.map((z,i)=>({x:dnum(z.d)+i*.01,y:Math.round(z.s*10)/10,tip:dshort(z.d)+(z.e?` · ${z.e} טעויות`:'')}));
    lineChart(host,{pts,color:'var(--c1)',label:'שיום מהיר, שניות',fmt:y=>y+' שניות'})};
  bindSeg('ranS',v2=>{PR.ran=v2;drawR()});
  /* spelling mistakes by kind: horizontal bars */
  const spl=(D.r&&D.r.spelling)||[],sh=$('#spl');
  if(!spl.length)sh.innerHTML='<div class="empty">עוד אין טעויות כתיבה שנרשמו.</div>';
  else{const mx=Math.max(...spl.map(s=>s.count));sh.innerHTML='<div class="hbars">'+spl.map(s=>`<div class="hb" tabindex="0" title="${esc((s.examples||[]).join(', '))}"><span class="hl">${esc(s.type)}</span><span class="track"><i style="width:${Math.max(4,100*s.count/mx)}%"></i></span><b>${s.count}</b></div>`).join('')+'</div>'+
    tableOf(['סוג','פעמים','דוגמאות'],spl.map(s=>[s.type,s.count,(s.examples||[]).join(', ')]))}
  /* free speech: mean sentence length */
  const fr=(x.free||[]).filter(f=>f.mlu),mh=$('#mlu');
  if(!fr.length){mh.innerHTML='<div class="empty">עוד אין דגימות. <a href="#/ai/free">לניתוח דיבור חופשי ⟦arrow_back⟧</a></div>'}
  else lineChart(mh,{pts:fr.map((f,i)=>({x:dnum(f.d)+i*.01,y:f.mlu,tip:`${dshort(f.d)} · ${f.words} מילים · ${f.uniq} שונות`})),color:'var(--c2)',label:'אורך משפט ממוצע',fmt:y=>y+' מילים במשפט'});
  later(()=>{drawW();drawA();drawR()},0);
}
let resizeT;window.addEventListener('resize',()=>{clearTimeout(resizeT);resizeT=setTimeout(()=>{if(ROUTE.r==='progress')paint(true)},250)});

/* ============================================================
   AI the worlds ask for, and the three new tools
   ============================================================ */
const WE={type:'object',additionalProperties:false,required:['w','e'],properties:{w:{type:'string'},e:{type:'string'}}};
const CONFS=['ס / שׁ','ר / ל','ק / ט','ג / ד','כ / ת','ז / ס','צ / ס','ח / כ'];
let LIMIT=null;
/* letters and vowel marks in a text that the child has not learned yet */
const VOWELS=/[ְ-ׇֻ]/;
function outside(text,L){
  const keyOf=(ch,marks)=>{if('בכפ'.includes(ch))return ch+(marks.includes('ּ')?'ּ':'');if(ch==='ש')return ch+(marks.includes('ׂ')?'ׂ':'ׁ');return ch};
  const okL=new Set(),okV=new Set(),bad=new Set();
  const scan=(s,f)=>{const re=/([א-ת])([֑-ׇ]*)/g;let m;while((m=re.exec(s)))f(m[1],m[2])};
  (L.letters||[]).forEach(l=>scan(l,(c,mk)=>okL.add(keyOf(c,mk))));
  (L.vowels||[]).forEach(v=>{[...v].forEach(ch=>{if(VOWELS.test(ch))okV.add(ch)});scan(v,(c,mk)=>okL.add(keyOf(c,mk)))});
  scan(text,(c,mk)=>{const k=keyOf(c,mk);if(!okL.has(k)&&!(k==='שׁ'&&!mk.includes('ׁ')&&okL.has('שׁ')))bad.add(k);[...mk].forEach(ch=>{if(VOWELS.test(ch)&&!okV.has(ch))bad.add('◌'+ch)})});
  return [...bad].slice(0,12);
}
const FB={type:'object',additionalProperties:false,required:['praise','tip','better'],properties:{praise:{type:'string'},tip:{type:'string'},better:{type:'string'}}};
async function aiCheck(kind,d){
  d=clone(d||{});const k=curKid();const who=`ילד${k&&k.age?' בן '+k.age:''}`;
  const common=`המיקרופון רשם את דברי הילד, ולכן ייתכנו שגיאות כתיב או מילים שלא נקלטו: שפוט לפי הכוונה, בנדיבות.
praise: משפט שבח קצר וחם לילד, על משהו מסוים שהוא אמר. tip: הצעה אחת קצרה למבוגר. better: איך אפשר לומר את זה במשפט מלא ונכון, בשפה של ילד (עם ניקוד), או ריק אם אמר טוב.`;
  if(kind==='describe'){
    const schema={type:'object',additionalProperties:false,required:['features','praise','tip','better'],properties:{features:{type:'object',additionalProperties:false,required:['color','shape','use','place','group'],
      properties:{color:{type:'boolean'},shape:{type:'boolean'},use:{type:'boolean'},place:{type:'boolean'},group:{type:'boolean'}}},praise:{type:'string'},tip:{type:'string'},better:{type:'string'}}};
    return await aiJSON(`תרגול תיאור. ${who} התבקש לתאר: ${d.thing||''}. סמן ב־features מה הוא הזכיר: color (צבע), shape (צורה או גודל), use (מה עושים בו), place (איפה מוצאים אותו), group (לאיזו קבוצה שייך).
${common}
מה שהילד אמר: ${d.said||''}`,schema,{tier:'quick'});
  }
  if(kind==='role')return await aiJSON(`משחק תפקידים. ${who} משחק את עצמו במצב: ${d.scene||''}. הדמות השנייה אמרה: ${d.other||''}. המטרה: ${d.goal||''}.
בדוק אם התשובה מתאימה למצב, מנומסת וברורה.
${common}
מה שהילד ענה: ${d.said||''}`,FB,{tier:'quick'});
  throw {code:'bad_request'};
}
async function passageHelp(p){
  p=clone(p||{});
  return await aiJSON(`זה קטע קריאה לילד${ageLine()?' ('+ageLine()+')':''}.
hard: 3 עד 6 מילים מהקטע שעלולות להיות קשות להבנה, בדיוק כפי שהן כתובות בקטע (w, עם הניקוד), ולכל אחת הסבר פשוט וקצר (m) עם ניקוד.
q: 3 שאלות הבנה על הקטע (t) עם ניקוד; לכל אחת 3 תשובות קצרות (o) עם ניקוד, כשהתשובה הנכונה תמיד ראשונה.
הכותרת: ${p.title||''}
הקטע: ${p.text||''}`,{type:'object',additionalProperties:false,required:['hard','q'],properties:{
    hard:{type:'array',items:{type:'object',additionalProperties:false,required:['w','m'],properties:{w:{type:'string'},m:{type:'string'}}}},
    q:{type:'array',items:{type:'object',additionalProperties:false,required:['t','o'],properties:{t:{type:'string'},o:{type:'array',items:{type:'string'}}}}}}},{tier:'quick'});
}
HUB.event=(type,d)=>{try{hubEvent(type,d)}catch(e){console.warn(e)}};
HUB.ai.check=aiCheck;HUB.ai.passageHelp=passageHelp;
HUB.open=v=>{v=String(v||'');
  if(v==='ai/gen/learned'){Object.assign(STATE.gen,{world:'read',kind:'passage',learned:true});STATE.genOut=null;go('#/ai/gen');return}
  if(/^(ai|kids|today|progress)(\/|$)/.test(v)){go('#/'+v);return}
  go('#/')};

/* ---------- 5. error patterns ---------- */
const ERR_SCHEMA={type:'object',additionalProperties:false,required:['summary','patterns'],properties:{summary:{type:'string'},
  patterns:{type:'array',items:{type:'object',additionalProperties:false,required:['title','evidence','why','world','area','mode','sound','level','view','confusion'],properties:{
    title:{type:'string'},evidence:{type:'string'},why:{type:'string'},world:{type:'string',enum:['speak','read']},area:{type:'string'},mode:{type:'string'},sound:{type:'string'},level:{type:'integer'},view:{type:'string'},confusion:{type:'string'}}}}}};
function errCounts(D){
  const sp={},rd={};
  ((D.s&&D.s.errs)||[]).forEach(e=>{const key=e.a+'|'+e.t+'|'+e.g;(sp[key]=sp[key]||{a:e.a,m:e.m,t:e.t,g:e.g,n:0,last:e.d}).n++;sp[key].last=e.d});
  ((D.r&&D.r.errs)||[]).forEach(e=>{if(e.k==='spw')return;const key=e.k;(rd[key]=rd[key]||{k:e.k,v:e.v,n:0}).n++});
  const by=o=>Object.values(o).sort((a,b)=>b.n-a.n);
  return {speak:by(sp).slice(0,15),read:by(rd).slice(0,15),spelling:(D.r&&D.r.spelling)||[],total:((D.s&&D.s.errs)||[]).length+((D.r&&D.r.errs)||[]).length};
}
const AREA_T=()=>{const c=W.speak.api?W.speak.api.catalog():null;return c?Object.fromEntries(c.areas.map(a=>[a.id,a.t]).concat([['custom','תרגול מותאם']])):{}};
const RKIND={syl:'צירוף',w:'מילה',let:'אות',sp:'כתיבה',vw:'מילה בקול'};
function tabErrors(t){
  const k=curKid(),D=data(),C=errCounts(D),AT=AREA_T();
  const spRows=C.speak.map(e=>`<li><b class="hw">${esc(e.t||'?')}</b> ${e.g&&e.g!=='(הגייה)'?`<span class="muted">ענה:</span> <b class="hw">${esc(e.g)}</b>`:'<span class="muted">(בהגייה)</span>'} <span class="muted small">· ${esc(AT[e.a]||e.a)}</span> <span class="n">×${e.n}</span></li>`).join('');
  const rdRows=C.read.map(e=>{const [p,...r]=String(e.k).split(':');return `<li><b class="hw">${esc(r.join(':')||e.k)}</b> <span class="muted small">· ${esc(RKIND[p]||p)}</span> <span class="n">×${e.n}</span></li>`}).join('');
  t.innerHTML=`<div class="card stack"><h2>ניתוח שגיאות</h2><p>מה <b id="eK"></b> מתבלבל בו, לפי הטעויות שנרשמו בתרגולים. הספירה נעשית כאן במכשיר; ה-AI מחפש דפוסים ומציע תרגול לכל אחד.</p>
    <div class="row" style="align-items:flex-start;gap:18px"><div style="flex:1 1 260px"><h3>בדיבור</h3>${spRows?`<ul class="errl">${spRows}</ul>`:'<p class="muted small">עוד אין טעויות רשומות.</p>'}</div>
      <div style="flex:1 1 260px"><h3>בקריאה</h3>${rdRows?`<ul class="errl">${rdRows}</ul>`:'<p class="muted small">עוד אין טעויות רשומות.</p>'}
      ${C.spelling.length?`<h3 style="margin-top:12px">בכתיבה</h3><ul class="errl">${C.spelling.map(s=>`<li>${esc(s.type)} <span class="n">×${s.count}</span><div class="small muted hw">${esc((s.examples||[]).join(' · '))}</div></li>`).join('')}</ul>`:''}</div></div>
    <div class="row"><button class="btn ai lg" id="eGo" type="button" ${C.total<5||!aiOk()?'disabled':''}>⟦auto_awesome⟧ לחפש דפוסים</button><span class="small muted">${C.total<5?'צריך לפחות 5 טעויות רשומות כדי לחפש דפוסים.':!aiOk()?'החיפוש ב-AI יופיע אחרי שתגדירו את הכלים החכמים.':`${C.total} טעויות רשומות`}</span></div></div>
    <div id="eOut" class="out" style="margin-top:18px"></div>`;
  $('#eK').textContent=k?k.name:'';
  $('#eGo').onclick=async()=>{const btn=$('#eGo'),out=$('#eOut'),cat=W.speak.api?W.speak.api.catalog():null,views=W.read.api?clone(W.read.api.views):{};
    const menu=cat?`במדברים בקלות (world="speak"): area="artic" עם sound מתוך ${JSON.stringify(cat.sounds.map(s=>s.id+'='+s.name))} ו־level 1 עד 7; או area ו־mode מתוך: ${Object.entries(cat.modes).map(([a,ms])=>a+': '+ms.map(m=>m.id).join('/')).join('; ')}.`:'';
    const task=`נתח את הטעויות של ילד${k&&k.age?' בן '+k.age:''} בתרגולי דיבור, קריאה וכתיבה, וחפש דפוסים שחוזרים (למשל: מבלבל בין שני צלילים, מחליף אותיות דומות במראה, מתקשה בתנועה מסוימת, טועה באותיות סופיות).
summary: 2 עד 3 משפטים להורה, עניניים ומעודדים. אל תאבחן.
patterns: 2 עד 5 דפוסים, החשוב קודם. title: שם קצר לדפוס. evidence: הדוגמאות מהנתונים. why: משפט אחד, מה כנראה קורה ומה יעזור.
לכל דפוס בחר תרגול אחד: ${menu}
בקוראים בקלות (world="read"): view מתוך ${JSON.stringify(views)}.
confusion: אם הדפוס הוא בלבול בין שני צלילים או אותיות, כתוב אותם כך: "ס / שׁ". אחרת ריק. שדות שלא צריך: ריק או 0.
טעויות בדיבור (t=המטרה, g=מה שבחר, n=כמה פעמים, a=תחום): ${JSON.stringify(C.speak)}
טעויות בקריאה (k=סוג:פריט, n=כמה פעמים): ${JSON.stringify(C.read)}
טעויות בכתיבה לפי סוג: ${JSON.stringify(C.spelling)}`;
    busy(btn,true,'מנתח…');out.innerHTML='<div class="card think"><span class="spin"></span> ה-AI מחפש דפוסים…</div>';
    try{const r=await aiJSON(task,ERR_SCHEMA,{tier:'complex',effort:'medium'});busy(btn,false);STATE.err={kid:R.cur,r};showErr(r)}catch(e){busy(btn,false);errBox(out,e)}};
  if(STATE.err&&STATE.err.kid===R.cur)showErr(STATE.err.r);
}
function showErr(r){
  const out=$('#eOut');if(!out)return;const sp=W.speak.api,rd=W.read.api,cat=sp?sp.catalog():null,views=rd?rd.views:{};
  out.innerHTML=`<div class="card stack rep"><h2>מה עולה מהטעויות</h2><p id="eS" style="margin:0"></p><span class="small muted">נכתב ב-AI לפי הטעויות שנרשמו · אינו אבחון</span></div><div class="plan" id="eP"></div>`;
  $('#eS').textContent=r.summary||'';
  (r.patterns||[]).forEach(p=>{const d=document.createElement('div');d.className='pi';
    d.innerHTML=`<div><span class="w ${p.world==='read'?'read':'speak'}">${p.world==='read'?'קוראים':'מדברים'}</span><b class="t"></b><div class="small y"></div><div class="small muted f"></div></div><div class="row a" style="flex:none"></div>`;
    $('.t',d).textContent=p.title;$('.y',d).textContent=p.evidence;$('.f',d).textContent=p.why;const A=$('.a',d);
    const b=(l,c,f)=>{const x=document.createElement('button');x.type='button';x.className='btn sm '+c;x.textContent=l;x.onclick=f;A.appendChild(x)};
    const task=planTask(p,cat);
    if(task&&sp)b('⟦play_arrow⟧ לתרגל','pri',()=>{sp.start(task.act,task.opt);go('#/speak')});
    if(p.world==='read'&&rd&&views[p.view])b('⟦menu_book⟧ לתרגל','teal',()=>{rd.open(p.view);go('#/read')});
    if(p.confusion&&p.confusion.trim())b('⟦wand_stars⟧ זוגות מילים לזה','',()=>{Object.assign(STATE.gen,{world:'speak',kind:'pairs',conf:p.confusion.trim()});STATE.genOut=null;go('#/ai/gen')});
    $('#eP').appendChild(d)});
}

/* ---------- 6. free speech ---------- */
const FREE_SCHEMA={type:'object',additionalProperties:false,required:['sentences','errors','strengths','summary','tip'],properties:{
  sentences:{type:'array',items:{type:'string'}},errors:{type:'array',items:{type:'object',additionalProperties:false,required:['said','better','kind'],properties:{said:{type:'string'},better:{type:'string'},kind:{type:'string'}}}},
  strengths:{type:'array',items:{type:'string'}},summary:{type:'string'},tip:{type:'string'}}};
const PROMPTS=['ספר לי מה עשית בשבת','מה היה היום בחדר?','ספר לי על החיה שאתה הכי אוהב','איך מכינים סוכה?','מה אתה רוצה להיות כשתהיה גדול? למה?','ספר לי על טיול שהיית בו'];
const nrm=w=>String(w).replace(/[֑-ׇ]/g,'').replace(/[^א-תa-zA-Z0-9]/g,'');
function freeStats(text,sentences){
  const words=String(text).split(/\s+/).map(nrm).filter(Boolean),uniq=new Set(words).size;
  let sn=sentences&&sentences.length?sentences.length:String(text).split(/[.?!\n]+/).map(s=>s.trim()).filter(s=>s.split(/\s+/).filter(Boolean).length).length||1;
  const mlu=Math.round(words.length/sn*10)/10;
  /* type-token ratio over the first 50 words, so long and short samples compare */
  const w50=words.slice(0,50),ttr=w50.length?Math.round(100*new Set(w50).size/w50.length):0;
  return {words:words.length,uniq,sn,mlu,ttr};
}
function tabFree(t){
  const k=curKid(),x=xk();
  t.innerHTML=`<div class="card stack"><h2>ניתוח דיבור חופשי</h2>
    <p>מבקשים מ<b id="fK"></b> לספר משהו במילים שלו, דקה או שתיים. התוכנה רושמת (או שמקלידים), מחשבת כמה מילים יש במשפט בממוצע וכמה מילים שונות, ${aiOk()?'וה-AI מחלק למשפטים ומסמן טעויות דקדוק.':'ואחרי הגדרת הכלים החכמים גם ה-AI יחלק למשפטים ויסמן טעויות דקדוק.'}</p>
    <div class="field"><span class="label">רעיון לשאלה</span><div class="chips">${PROMPTS.map(p=>`<span class="chip" style="cursor:default">${esc(p)}</span>`).join('')}</div></div>
    <div class="row"><button class="btn" id="fRec" type="button" ${listen.ok()?'':'hidden'}>⟦mic⟧ להקליט</button><span class="small muted" id="fSt" role="status">${listen.ok()?'':'המיקרופון לא זמין כאן: אפשר להקליד את מה שהילד אמר.'}</span></div>
    <textarea id="fTx" rows="5" placeholder="כאן יופיע מה שהילד אמר. אפשר גם להקליד או לתקן."></textarea>
    <div class="row"><button class="btn ${aiOk()?'ai':'pri'} lg" id="fGo" type="button">${aiOk()?'⟦auto_awesome⟧ לנתח':'לחשב'}</button></div></div>
    <div id="fOut" class="out" style="margin-top:18px"></div><div id="fHist" style="margin-top:18px"></div>`;
  $('#fK').textContent=k?k.name:'';let on=false;
  const rec=$('#fRec'),tx=$('#fTx'),st=$('#fSt');
  rec.onclick=async()=>{if(on){on=false;rec.textContent='⟦mic⟧ להקליט';st.textContent='';const s=await listen.stop();if(s)tx.value=s;return}
    const base=tx.value.trim();if(!listen.start({onText:s=>{tx.value=(base?base+' ':'')+s},onEnd:()=>{on=false;rec.textContent='⟦mic⟧ להקליט';st.textContent=''}})){toast('המיקרופון לא זמין כאן.');return}
    on=true;rec.textContent='⟦stop⟧ סיום';st.textContent='מקשיב…'};
  $('#fGo').onclick=async()=>{
    if(on){on=false;rec.textContent='⟦mic⟧ להקליט';const s=await listen.stop();if(s)tx.value=s}
    const text=tx.value.trim();if(text.split(/\s+/).length<5){toast('צריך לפחות כמה משפטים כדי לנתח.');return}
    const out=$('#fOut'),btn=$('#fGo');let r=null;
    if(aiOk()){busy(btn,true,'מנתח…');out.innerHTML='<div class="card think"><span class="spin"></span> ה-AI קורא ומחלק למשפטים…</div>';
      try{r=await aiJSON(`זו דגימה של דיבור חופשי של ילד${k&&k.age?' בן '+k.age:''}, כפי שהמיקרופון רשם אותה או כפי שהמבוגר הקליד. ייתכנו שגיאות רישום: אל תחשיב אותן כטעויות של הילד.
sentences: חלק את הדיבור למשפטים (מבעים), כל משפט כפי שנאמר, בלי לתקן.
errors: טעויות דקדוק או ניסוח אמיתיות (התאמה בזכר ונקבה, ביחיד ורבים, בזמן, מילות יחס, סדר מילים, מילה חסרה). said: מה שנאמר, better: הצורה הנכונה עם ניקוד, kind: סוג הטעות במילה או שתיים. עד 8, הבולטות.
strengths: 1 עד 3 דברים טובים בדיבור. summary: משפט או שניים להורה. tip: הצעה מעשית אחת. אל תאבחן.
הדיבור: ${text}`,FREE_SCHEMA,{tier:'default'})}catch(e){busy(btn,false);errBox(out,e);return}busy(btn,false)}
    const S=freeStats(text,r&&r.sentences);x.free=(x.free||[]).concat([{d:dkey(),text:text.slice(0,1500),words:S.words,uniq:S.uniq,sn:S.sn,mlu:S.mlu,ttr:S.ttr,nerr:r?r.errors.length:null}]).slice(-40);saveX();
    showFree(S,r);hist();
  };
  hist();
  function hist(){const H=(xk().free||[]).slice().reverse(),h=$('#fHist');if(!H.length){h.innerHTML='';return}
    h.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2>הדגימות של ${esc(k?k.name:'')}</h2><a class="btn sm" href="#/progress">⟦trending_up⟧ בגרף</a></div>
      <table class="tbl"><thead><tr><th>תאריך</th><th>מילים</th><th>מילים שונות</th><th>משפטים</th><th>מילים במשפט</th><th>טעויות דקדוק</th></tr></thead><tbody>${H.map(f=>`<tr><td>${dshort(f.d)}</td><td>${f.words}</td><td>${f.uniq}</td><td>${f.sn}</td><td><b>${f.mlu}</b></td><td>${f.nerr==null?'–':f.nerr}</td></tr>`).join('')}</tbody></table>
      ${H.length>=2?`<p class="small muted" style="margin:0">${H[0].mlu>H[H.length-1].mlu?'⟦trending_up⟧ המשפטים התארכו':'המשפטים באורך דומה או קצרים יותר'} מאז הדגימה הראשונה (${H[H.length-1].mlu} ← ${H[0].mlu} מילים במשפט).</p>`:''}</div>`}
}
function showFree(S,r){
  const out=$('#fOut');
  out.innerHTML=`<div class="card stack"><h2>התוצאה</h2><div class="tiles"><div class="tile"><span>מילים</span><b>${S.words}</b></div><div class="tile"><span>מילים שונות</span><b>${S.uniq}</b></div>
      <div class="tile"><span>אורך משפט ממוצע</span><b>${S.mlu}</b></div><div class="tile"><span>גיוון (מתוך 100)</span><b>${S.ttr}</b></div></div>
    <p class="small muted" style="margin:0">אורך משפט ממוצע: מספר המילים חלקי מספר המשפטים${r?' (החלוקה למשפטים של ה-AI)':' (לפי סימני הפיסוק, ולכן גס יותר)'}. גיוון: כמה מהמילים שונות זו מזו, ב־50 המילים הראשונות. משווים את הילד לעצמו לאורך זמן.</p>
    ${r?`<div class="rep stack"><p id="frS" style="margin:0"></p>${r.strengths.length?'<div><h3>מה טוב</h3><ul id="frG"></ul></div>':''}${r.errors.length?'<div><h3>מה אפשר לתקן</h3><ul class="errl" id="frE"></ul></div>':''}<p id="frT" class="note" style="margin:0"></p></div>`:''}</div>`;
  if(r){$('#frS').textContent=r.summary;$('#frT').textContent='הצעה: '+r.tip;r.strengths.forEach(s=>{const l=document.createElement('li');l.textContent=s;$('#frG').appendChild(l)});
    r.errors.forEach(e=>{const l=document.createElement('li');l.innerHTML='<span class="hw"></span> ← <b class="hw"></b> <span class="small muted"></span>';l.children[0].textContent=e.said;l.children[1].textContent=e.better;l.children[2].textContent='· '+e.kind;$('#frE').appendChild(l)})}
}

/* ---------- 7. a letter to a professional ---------- */
const TO=[['slp','קלינאי התקשורת'],['teacher','המלמד'],['remedial','המורה להוראה מתקנת'],['doctor','רופא הילדים']];
function tabLetter(t){
  const k=curKid();STATE.letter=STATE.letter||{to:'slp',note:'',kid:null,text:''};const L=STATE.letter;if(L.kid!==R.cur){L.text='';L.kid=R.cur}
  t.innerHTML=`<div class="card stack"><h2>מכתב לאיש מקצוע</h2><p>מכתב קצר ועניני על התרגול של <b id="lK"></b>: מה תרגלו, מה הולך טוב, איפה יש קושי, ושאלות. כדאי לקרוא ולתקן לפני ששולחים.</p>
    <div class="field"><span class="label">למי</span>${seg('lTo',TO,L.to)}</div>
    <label class="field"><span class="label">מה חשוב לכם לכתוב או לשאול (לא חובה)</span><textarea id="lN" rows="2" placeholder="למשל: שמנו לב שקשה לו יותר בסוף היום. האם להמשיך עם הצליל ר?"></textarea></label>
    <div class="row"><button class="btn ai lg" id="lGo" type="button">⟦auto_awesome⟧ לכתוב מכתב</button></div></div><div id="lOut" class="out" style="margin-top:18px"></div>`;
  $('#lK').textContent=k?k.name:'';$('#lN').value=L.note;$('#lN').oninput=e=>L.note=e.target.value;bindSeg('lTo',v=>L.to=v);
  $('#lGo').onclick=async()=>{const btn=$('#lGo'),out=$('#lOut'),D=data(),C=errCounts(D),x=xk();
    const to=(TO.find(a=>a[0]===L.to)||TO[0])[1];
    const flu=((D.r&&D.r.flu)||[]).map(f=>({text:f.title,reads:(f.recs||[]).map(r=>({d:r.d,wpm:r.w,acc:r.a}))})).slice(-6);
    const task=`כתוב מכתב קצר בעברית מההורים אל ${to} של ${k.name}${k.age?' (בן '+k.age+')':''}${k.grade?', כיתה '+k.grade:''}, על התרגול בבית בתוכנה "מדברים בקלות · קוראים בקלות".
מבנה: פנייה מכובדת, משפט פתיחה, מה תרגלנו ובאיזו תדירות, מה הולך טוב (עם מספרים מדויקים מהנתונים), איפה יש קושי (עם דוגמאות), ${L.note.trim()?'הדברים שההורים ביקשו לכתוב, ':''}ושאלה או שתיים למקצוען. סיום: "בברכה," ושורה ריקה לחתימה.
${L.to==='doctor'?'כתוב רק על התרגול והתקשורת, בלי שום עניין רפואי אחר.':''}
סגנון: עניני, מכבד וקצר (עד עמוד). אל תאבחן ואל תשתמש במונחי אבחון; תאר מה ראינו. אל תמציא נתונים: רק מה שיש כאן.
subject: שורת נושא קצרה. body: גוף המכתב.
${L.note.trim()?'מה ההורים ביקשו לכתוב: '+L.note.trim():''}
מדברים בקלות: ${JSON.stringify(D.sumS)}
קוראים בקלות: ${JSON.stringify(D.sumR)}
מהירות קריאה: ${JSON.stringify(flu)}
שיום מהיר: ${JSON.stringify(((D.r&&D.r.ran)||[]).slice(-6))}
טעויות שחוזרות: ${JSON.stringify({speak:C.speak.slice(0,8),read:C.read.slice(0,8),spelling:C.spelling})}
דיבור חופשי: ${JSON.stringify((x.free||[]).slice(-4).map(f=>({d:f.d,words:f.words,mlu:f.mlu,grammarErrors:f.nerr})))}`;
    busy(btn,true,'כותב…');out.innerHTML='<div class="card think"><span class="spin"></span> ה-AI כותב את המכתב…</div>';
    try{const r=await aiJSON(task,{type:'object',additionalProperties:false,required:['subject','body'],properties:{subject:{type:'string'},body:{type:'string'}}},{tier:'complex',effort:'medium'});
      busy(btn,false);L.text=(r.subject?'הנדון: '+r.subject+'\n\n':'')+String(r.body||'');showLetter()}catch(e){busy(btn,false);errBox(out,e)}};
  if(L.text)showLetter();
  function showLetter(){const out=$('#lOut');out.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2>המכתב</h2><span class="small muted">נכתב ב-AI · אפשר לערוך כאן</span></div>
      <textarea id="lT" class="hw" rows="16" dir="rtl" style="line-height:1.8"></textarea><div class="row"><button class="btn pri" id="lCp" type="button">⟦content_copy⟧ העתקה</button><button class="btn" id="lPr" type="button">⟦print⟧ הדפסה</button></div></div>`;
    const ta=$('#lT');ta.value=L.text;ta.oninput=()=>L.text=ta.value;$('#lCp').onclick=()=>copy(ta.value);
    $('#lPr').onclick=()=>{const w=window.open('','_blank');if(!w){copy(ta.value);toast('לא נפתח חלון הדפסה: המכתב הועתק');return}
      w.document.write('<!DOCTYPE html><html dir="rtl" lang="he"><meta charset="utf-8"><title>מכתב</title><body style="font-family:Arial,sans-serif;white-space:pre-wrap;line-height:1.8;max-width:680px;margin:40px auto;font-size:16px"></body></html>');
      w.document.body.textContent=ta.value;w.document.close();w.focus();w.print()}}
}
