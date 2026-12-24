/* ============================================================
   The child's screen: only the practice, with no menus, settings or tools.
   UI.kid: '' off, 'with' an adult (today's practice), 'solo' the child alone (only exercises the program checks by itself).
   The texts here are for the child: short, with full nikud, and read aloud.
   ============================================================ */
/* the speech exercises that need nobody to judge the answer; * = the answers are written, so only for a child who reads */
const SOLO={listen:['pick','memory','same*'],words:['point','riddle','cat','opp*','syn*'],understand:['concepts','dir','story','wh*'],story:['seq'],social:['feel','say*'],grammar:['prep*','order*','tense*','poss*']};
const SOLO_READ=['words','spelling','sounds','roots','language'];
/* for the child: a picture, a name, and what to do */
const KIDT={
  speak:{artic:['🗣️','אוֹמְרִים אֶת הַצְּלִיל'],listen:['👂','מַקְשִׁיבִים טוֹב'],words:['🧩','מִשְׂחֲקֵי מִלִּים'],understand:['💡','מְבִינִים'],grammar:['🧱','בּוֹנִים מִשְׁפָּט'],story:['📖','סִפּוּר'],fluency:['🐢','מְדַבְּרִים לְאַט'],social:['🤝','חֲבֵרִים'],custom:['⭐','תַּרְגִּיל מְיֻחָד'],open:['🖼️','מָה זֶה?']},
  read:{teach:['📗','לוֹמְדִים לִקְרֹא'],sounds:['🎵','מִשְׂחֲקֵי צְלִילִים'],language:['📖','סִפּוּר וּשְׁאֵלוֹת'],letters:['🔎','אוֹתִיּוֹת'],syllables:['🧩','אוֹת וּתְנוּעָה'],words:['📘','קוֹרְאִים מִלִּים'],spelling:['✏️','כּוֹתְבִים מִלִּים'],fluency:['📜','קוֹרְאִים קֶטַע'],roots:['🌳','מִשְׁפְּחוֹת מִלִּים'],grammar:['📏','כְּלָלֵי הַקְּרִיאָה'],aramaic:['📚','מִלִּים בָּאֲרָמִית'],ran:['⏱️','אוֹמְרִים מַהֵר']}};
const KIDHOW={
  'listen:pick':'מַקְשִׁיבִים לַמִּלָּה, וְנוֹגְעִים בַּתְּמוּנָה שֶׁלָּהּ.','listen:same':'שׁוֹמְעִים שְׁתֵּי מִלִּים. הֵן אוֹתוֹ דָּבָר, אוֹ שׁוֹנוֹת?','listen:memory':'שׁוֹמְעִים כַּמָּה מִלִּים, וְנוֹגְעִים בַּתְּמוּנוֹת לְפִי הַסֵּדֶר.',
  'words:point':'מַקְשִׁיבִים, וּמַרְאִים אֶת הַתְּמוּנָה הַנְּכוֹנָה.','words:cat':'מַקְשִׁיבִים לַשְּׁאֵלָה, וּבוֹחֲרִים תְּמוּנָה.','words:riddle':'מַקְשִׁיבִים לַחִידָה, וּמְנַחֲשִׁים: מָה אֲנִי?',
  'words:opp':'שׁוֹמְעִים מִלָּה, וּבוֹחֲרִים אֶת הַהֵפֶךְ שֶׁלָּהּ.','words:syn':'שׁוֹמְעִים מִלָּה, וּבוֹחֲרִים מִלָּה שֶׁאוֹמֶרֶת כִּמְעַט אוֹתוֹ דָּבָר.',
  'understand:concepts':'מַקְשִׁיבִים לַשְּׁאֵלָה, וְנוֹגְעִים בַּתְּשׁוּבָה.','understand:dir':'מַקְשִׁיבִים טוֹב, וְעוֹשִׂים מָה שֶׁשָּׁמַעְנוּ, לְפִי הַסֵּדֶר.','understand:story':'מַקְשִׁיבִים לַסִּפּוּר, וְאַחַר כָּךְ עוֹנִים עַל שְׁאֵלוֹת.','understand:wh':'מַקְשִׁיבִים לַמִּשְׁפָּט, וְעוֹנִים עַל הַשְּׁאֵלָה.',
  'grammar:order':'נוֹגְעִים בַּמִּלִּים לְפִי הַסֵּדֶר, וּבוֹנִים מִשְׁפָּט.','grammar:tense':'מָה חָסֵר בַּמִּשְׁפָּט? בּוֹחֲרִים אֶת הַמִּלָּה הַמַּתְאִימָה.','grammar:prep':'מִסְתַּכְּלִים בַּתְּמוּנָה: אֵיפֹה זֶה?','grammar:poss':'בּוֹחֲרִים מִלָּה אַחַת שֶׁאוֹמֶרֶת אוֹתוֹ דָּבָר.',
  'story:seq':'מָה קָרָה קֹדֶם, וּמָה אַחַר כָּךְ? נוֹגְעִים בַּתְּמוּנוֹת לְפִי הַסֵּדֶר.','social:feel':'מַקְשִׁיבִים, וּבוֹחֲרִים: אֵיךְ הוּא מַרְגִּישׁ?','social:say':'מַקְשִׁיבִים, וּבוֹחֲרִים: מָה כְּדַאי לְהַגִּיד?',
  'read:words':'קוֹרְאִים אֶת הַמִּלָּה, וּבוֹחֲרִים אֶת הַתְּמוּנָה שֶׁלָּהּ.','read:spelling':'שׁוֹמְעִים מִלָּה, וּבוֹנִים אוֹתָהּ מֵאוֹתִיּוֹת.','read:sounds':'מַקְשִׁיבִים לַמִּלָּה, וְעוֹנִים עַל הַשְּׁאֵלָה.','read:roots':'מְחַפְּשִׂים מִלִּים מֵאוֹתָהּ מִשְׁפָּחָה.','read:language':'מַקְשִׁיבִים לְסִפּוּר, וְעוֹנִים עַל שְׁאֵלוֹת.'};
const KIDN=['','תַּרְגִּיל אֶחָד','שְׁנֵי תַּרְגִּילִים','שְׁלוֹשָׁה תַּרְגִּילִים','אַרְבָּעָה תַּרְגִּילִים','חֲמִשָּׁה תַּרְגִּילִים','שִׁשָּׁה תַּרְגִּילִים','שִׁבְעָה תַּרְגִּילִים','שְׁמוֹנָה תַּרְגִּילִים'];
const kidT=s=>(KIDT[s.w]||{})[s.w==='read'?s.view:s.open?'open':s.act]||['⭐','תַּרְגִּיל'];
const kidHow=s=>KIDHOW[s.w==='read'?'read:'+s.view:s.act+':'+((s.opt||{}).mode||'')]||'';
const kidSay=t=>{try{W.speak.api.say(t)}catch(e){}};

/* ---------- the plan for a child alone ----------
   What the adult asked to strengthen comes first, then the weakest area, then the rest in turn. */
function soloMenu(id){
  const D=data(id),L=D.learned,reads=pastStart(id)||!!(L&&L.started),day=dayNo(),cat=W.speak.api.catalog(),rv=W.read.api.views,N=needsOf(id).l.map(needOf);
  const can=a=>(SOLO[a]||[]).filter(m=>reads||!m.endsWith('*')).map(m=>m.replace('*','')),areas=Object.keys(SOLO).filter(a=>can(a).length);
  const weak=((D.sumS&&D.sumS.accuracyByArea)||[]).filter(a=>a.items>=5&&a.pct<85).sort((a,b)=>a.pct-b.pct).map(a=>(cat.areas.find(x=>x.t===a.area)||{}).id);
  const order=[...new Set([...turns(N.map(n=>n.a).filter(Boolean),day),...weak,...turns(areas,day)])].filter(a=>areas.includes(a));
  const step=(a,r)=>{const ms=can(a),m=ms[(day+r)%ms.length],opt={mode:m,n:8};if(a==='understand')opt.lv=reads?2:1;
    return {w:'speak',ic:'⟦record_voice_over⟧',t:(cat.areas.find(x=>x.id===a)||{}).t+': '+(cat.modes[a].find(x=>x.id===m)||{}).t,why:'התוכנה בודקת לבד',act:a,opt}};
  const speak=[0,1,2].flatMap(r=>order.filter(a=>r<can(a).length).map(a=>step(a,r)));
  const byNeed={mix:'words',slow:'words',spell:'spelling'},hard=((D.sumR&&D.sumR.accuracy)||[]).filter(a=>a.items>=5&&a.pct<85).sort((a,b)=>a.pct-b.pct).map(a=>RVIEW[a.area]);
  const read=!reads?[]:[...new Set([...N.map(n=>byNeed[n.id]).filter(Boolean),...hard,...turns(SOLO_READ,day)])].filter(v=>SOLO_READ.includes(v)&&rv[v]).map(v=>({w:'read',ic:'⟦menu_book⟧',t:rv[v],why:'התוכנה בודקת לבד',view:v,need:8,got:0}));
  return {speak,read};
}
function buildSolo(id){const M=soloMenu(id||R.cur);return {date:dkey(),steps:(M.read.length?[M.speak[0],M.read[0],M.speak[1]]:M.speak.slice(0,3)).filter(Boolean),cur:-1,active:false}}
/* one more, when the child finished and wants to go on */
function soloMore(){
  const T=todayOf();if(!T||T.steps.length>=8)return -1;const M=soloMenu(R.cur),has=s=>T.steps.some(x=>x.w===s.w&&(s.w==='read'?x.view===s.view:x.act===s.act&&x.opt.mode===s.opt.mode));
  const l=[...M.speak,...M.read].filter(s=>!has(s)),lastW=T.steps[T.steps.length-1].w,n=l.find(s=>s.w!==lastW)||l[0];if(!n)return -1;T.steps.push(n);saveX();return T.steps.length-1;
}

/* ---------- moving on: asked by a world when an exercise ends ---------- */
function planNext(){
  if(COACH.on&&COACH.next&&COACH.next.b)return {b:'לבלוק הבא',t:blockLabel(COACH.next.b),go:()=>coachRun(COACH.next.b,COACH.next.why)};
  if(COACH.on)return null;
  const T=xk()[planKey()],k=UI.kid;if(!T||T.date!==dkey()||!T.active)return null;const cur=T.steps[T.cur];if(!cur||!cur.done)return null;
  const i=T.steps.findIndex(s=>!s.done);
  if(i<0)return {b:k?'סִיַּמְנוּ!':'סיימתם את תרגול היום',end:true,go:()=>go(k?'#/kid':'#/')};
  return {b:k?'הַבָּא':'לשלב הבא',t:k?'':T.steps[i].t,go:()=>k?kidOpen(i):startStep(i)};
}
/* room for the bar at the bottom, so it never covers a button of the world under it */
function barRoom(){
  let b=0;$$('.tbar').forEach(x=>{if(x.offsetHeight){const f=W[ROUTE.r]&&W[ROUTE.r].frame;if(f)b=Math.max(b,f.getBoundingClientRect().bottom-x.getBoundingClientRect().top+8)}});
  Object.values(W).forEach(w=>{try{w.frame.contentDocument.documentElement.style.setProperty('--tb',Math.round(b)+'px')}catch(e){}});
}
addEventListener('resize',()=>later(barRoom,50));

/* ---------- going in and out ---------- */
const KID={step:-1,ask:null};
const kidMay=()=>{const T=xk()[planKey()];return !!(T&&T.active&&T.date===dkey())};
function kidLeave(){if(!UI.kid)return false;KID.step=-1;go('#/kid');return true}
function kidStart(mode){
  setUI({kid:mode});KID.step=-1;KID.ask=null;const T=todayOf();if(T){T.active=false;T.hide=false;saveX()}
  /* a full screen keeps small hands in the exercise; not every device allows it */
  try{const p=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen({navigationUI:'hide'});if(p&&p.catch)p.catch(()=>{})}catch(e){}
  go('#/kid');
}
function kidEnd(){const T=xk()[planKey()];if(T){T.active=false;saveX()}setUI({kid:''});KID.ask=null;try{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}catch(e){}go('#/')}
function kidOpen(i){KID.step=i;const T=todayOf();if(!T||!T.steps[i])return;if(kidHow(T.steps[i])){if(ROUTE.r==='kid')paint(true);else go('#/kid')}else kidRun(i)}
function kidRun(i){KID.step=-1;try{W.speak.api.hush()}catch(e){}startStep(i)}

/* the page for the adult: who practises */
function viewHand(v){
  const k=curKid(),ready=W.speak.api&&W.read.api,M=ready?soloMenu(R.cur):null,solo=ready?buildSolo(R.cur).steps:[],T=todayOf(),mute=ready&&!W.speak.api.voiced();
  const list=l=>`<ul class="hlist">${l.map(s=>`<li>${s.ic} <span></span></li>`).join('')}</ul>`;
  v.innerHTML=`<header class="vh"><h1>מסך לילד</h1><p class="muted">מסך נקי וגדול ל<b id="hdN"></b>: רק התרגול, בלי תפריטים, הגדרות וכלים. כדי לצאת ממנו פותרים תרגיל חשבון קצר.</p></header>
    <div class="hand"><section class="card stack" id="hdW"><span class="hi">🧔👦</span><h2>יחד עם מבוגר</h2><p class="muted">התרגול של היום. המבוגר יושב לידו ומסמן איך הוא אמר.</p>${T?list(T.steps):''}<button class="btn pri lg" type="button" data-kid="with">להתחיל יחד</button></section>
    <section class="card stack" id="hdS"><span class="hi">👦</span><h2>הילד לבד</h2><p class="muted">תרגילים קצרים שהתוכנה בודקת לבד, לפי מה שכדאי לחזק. הקריין מסביר לו מה לעשות.</p>${list(solo)}${mute?'<p class="note warn" id="hdV">במכשיר הזה אין קול עברי, ובתרגול לבד הילד צריך לשמוע. אפשר להתקין קול עברי בהגדרות המכשיר, או להשתמש בתוכנה למחשב, שיש בה קריין משלה.</p>':''}<button class="btn teal lg" type="button" data-kid="solo">להתחיל לבד</button></section></div>
    <div class="note" style="margin-top:16px">היגוי, סיפור וקריאה בקול לא נכנסים לתרגול לבד, כי צריך מבוגר שיקשיב. ${M&&!M.read.length?'גם תרגילי קריאה לא נכנסים, כי הילד עוד לא התחיל את לימוד הקריאה. ':''}ההתקדמות נשמרת כרגיל.</div>`;
  $('#hdN').textContent=k?k.name:'';
  [['#hdW',T?T.steps:[]],['#hdS',solo]].forEach(([b,l])=>$$(b+' .hlist span').forEach((e,i)=>e.textContent=l[i].t));
  $$('[data-kid]',v).forEach(b=>{b.disabled=!ready;b.onclick=()=>kidStart(b.dataset.kid)});
  if(!ready)later(()=>{if(ROUTE.r==='hand')paint()},600);
  if(mute)later(()=>{if(ROUTE.r==='hand'&&W.speak.api.voiced())paint()},1200); /* some browsers find their voices late */
}

/* ---------- the child's own page ---------- */
function viewKid(v){
  const k=curKid(),T=todayOf();
  const lock=`<button class="btn sm ghost klock" id="kOut" type="button">⟦lock⟧ למבוגר</button>`;
  if(!T){v.innerHTML=`<div class="kid">${lock}<div class="think"><span class="spin"></span></div></div>`;$('#kOut').onclick=kidAsk;later(()=>{if(ROUTE.r==='kid')paint()},500);return}
  if(KID.ask)return kidGate(v);
  const st=T.steps[KID.step];
  if(st){/* what we do now, said aloud */
    const [e,t]=kidT(st),how=kidHow(st);
    v.innerHTML=`<div class="kid"><button class="icb kback" id="kBk" type="button" aria-label="חזרה">⟦arrow_forward⟧</button><div class="kmid"><div class="kpic" aria-hidden="true">${e}</div><h1 class="hw">${t}</h1><p class="hw khow">${how}</p><button class="btn" id="kSay" type="button">⟦volume_up⟧ לִשְׁמֹעַ שׁוּב</button></div>
      <button class="btn pri kgo" id="kGo" type="button">⟦play_arrow⟧ מַתְחִילִים</button></div>`;
    $('#kBk').onclick=()=>{KID.step=-1;paint(true)};$('#kSay').onclick=()=>kidSay(how);$('#kGo').onclick=()=>kidRun(T.steps.indexOf(st));later(()=>{if(ROUTE.r==='kid'&&T.steps[KID.step]===st)kidSay(how)},350);return;
  }
  const n=T.steps.length,done=T.steps.filter(s=>s.done).length,next=T.steps.findIndex(s=>!s.done);
  let stk=[];try{stk=W.speak.api.stickers(R.cur)}catch(e){}
  const line=next<0?'סִיַּמְנוּ אֶת הַכֹּל. כָּל הַכָּבוֹד!':done?'יֹפִי! מַמְשִׁיכִים?':'הַיּוֹם יֵשׁ לָנוּ '+KIDN[Math.min(n,8)]+'.';
  v.innerHTML=`<div class="kid">${lock}
    <header class="khead"><button type="button" class="ava kava" id="kAva" aria-label="לשמיעה"></button><div><h1 class="hw">שָׁלוֹם, <bdi id="kNm"></bdi>!</h1><p class="hw" id="kLn">${line}</p></div></header>
    <ol class="kpath">${T.steps.map((s,i)=>{const [e,t]=kidT(s);return `<li><button type="button" class="kstep${s.done?' done':i===next?' now':''}" data-ks="${i}"><span class="ke" aria-hidden="true">${e}</span><b class="hw">${t}</b><span class="kn">${s.done?'⟦check⟧':i===next?'⟦play_arrow⟧':i+1}</span></button></li>`}).join('')}</ol>
    ${stk.length?`<div class="kstk"><b class="hw">הַמַּדְבֵּקוֹת שֶׁלִּי: ${stk.length}</b><div>${stk.slice(-12).reverse().map(x=>`<span>${esc(x)}</span>`).join('')}</div></div>`:''}
    ${next>=0?`<button class="btn pri kgo hw" type="button" data-ks="${next}">⟦play_arrow⟧ ${done?'מַמְשִׁיכִים':'מַתְחִילִים'}</button>`:UI.kid==='solo'&&n<8?'<button class="btn teal kgo hw" id="kMore" type="button">⟦add⟧ עוֹד תַּרְגִּיל</button>':''}</div>`;
  $('#kAva').textContent=k?k.ava:'';$('#kNm').textContent=k?k.name:'';$('#kOut').onclick=kidAsk;$('#kAva').onclick=()=>kidSay('שָׁלוֹם '+(k?k.name:'')+'. '+line);
  $$('[data-ks]',v).forEach(b=>b.onclick=()=>kidOpen(Number(b.dataset.ks)));if($('#kMore'))$('#kMore').onclick=()=>{const i=soloMore();if(i<0)return paint();kidOpen(i)};
}
/* the way out is for an adult */
function kidAsk(){KID.ask=[3+Math.floor(Math.random()*7),4+Math.floor(Math.random()*6)];paint(true)}
function kidGate(v){
  const [a,b]=KID.ask;
  v.innerHTML=`<div class="kid"><form class="card stack kgate" id="kF"><h2>יציאה למסך המלא</h2><label class="field"><span class="label">למבוגר: כמה זה ${a} ועוד ${b}?</span><input id="kA" type="number" inputmode="numeric" autocomplete="off"></label><p class="err" id="kE" role="alert"></p>
    <div class="row"><button class="btn pri" type="submit">יציאה</button><button class="btn" type="button" id="kNo">חזרה לתרגול</button></div></form></div>`;
  $('#kA').focus();$('#kNo').onclick=()=>{KID.ask=null;paint(true)};
  $('#kF').onsubmit=e=>{e.preventDefault();if(Number($('#kA').value)===a+b)kidEnd();else{$('#kE').textContent='לא נכון. נסו שוב.';$('#kA').select()}};
}
/* in the reading world the bar stays: how many stars are left, and the way back */
function kidBar(bar,T,cur,next){
  const fin=cur&&cur.done,n=planNext();
  bar.innerHTML=`<button class="icb" type="button" data-home aria-label="חזרה">⟦home⟧</button><span class="dots">${T.steps.map((s,i)=>`<i class="${s.done?'d':''}${i===T.cur?' c':''}" aria-hidden="true"></i>`).join('')}</span><span class="tb-t grow">${!fin&&cur&&cur.need?`⭐ ${Math.min(cur.got||0,cur.need)}/${cur.need}`:''}</span>${fin&&n?`<button class="btn pri" type="button" data-nx><span class="hw">${n.b}</span>${n.end?'':' ⟦arrow_back⟧'}</button>`:UI.kid==='with'?'<button class="btn sm" type="button" data-ok>⟦check⟧ סיימנו</button>':''}`;
  const on=(s,f)=>{const e=$('['+s+']',bar);if(e)e.onclick=f};on('data-home',kidLeave);on('data-nx',()=>n.go());on('data-ok',()=>stepDone(T.cur,false));
}
