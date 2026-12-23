/* ---------- views ---------- */
const AREAS=[
 {v:'artic',t:'היגוי',g:'⟦graphic_eq⟧',d:'לומדים להגיד צלילים נכון: לבד, בהברות, במילים ובמשפטים.',a:'artic'},
 {v:'listen',t:'שמיעה והבחנה',g:'⟦hearing⟧',d:'שומעים את ההבדל בין מילים קרובות: קוֹף או תּוֹף?',a:'listen'},
 {v:'words',t:'אוצר מילים',g:'⟦style⟧',d:'מכירים מילים, אומרים אותן, וממיינים לקבוצות.',a:'words'},
 {v:'understand',t:'הבנה',g:'⟦psychology⟧',d:'מושגים, הוראות, וסיפור ששומעים ועונים עליו.',a:'understand'},
 {v:'grammar',t:'דקדוק',g:'⟦spellcheck⟧',d:'יחיד ורבים, זכר ונקבה: משלימים משפט בקול.',a:'grammar'},
 {v:'story',t:'סיפור',g:'⟦auto_stories⟧',d:'מסדרים תמונות לפי הסדר, ומספרים סיפור מחדש.',a:'story'},
 {v:'fluency',t:'שטף ודיבור רגוע',g:'⟦waves⟧',d:'נשימה, התחלה רכה ודיבור צב איטי וחלק.',a:'fluency'},
 {v:'social',t:'תקשורת חברתית',g:'⟦mood⟧',d:'מבינים רגשות, ויודעים מה אומרים במצבים שונים.',a:'social'}
];
const MODES={
 listen:[['pick','איזו תמונה?','שומעים מילה ובוחרים את התמונה מתוך זוג מילים קרובות.'],['same','אותו דבר או שונה?','שומעים שתי מילים ואומרים אם הן אותו דבר.'],['say','אני אומר, המבוגר בוחר','הילד אומר מילה, והמבוגר מקיש על מה ששמע. כך הילד מגלה שהצליל משנה את המשמעות.']],
 words:[['point','הראו לי','שומעים מילה ומצביעים על התמונה. הבנת מילים.'],['name','מה זה?','רואים תמונה ואומרים את שמה, עם רמזים לפי הצורך.'],['cat','קבוצות','מה לא שייך? מה שייך לקבוצה?']],
 understand:[['concepts','מושגים','גדול וקטן, צבעים, ראשון ואחרון, למעלה ולמטה, הרבה ומעט.'],['dir','הוראות','מקשיבים להוראה של צעד, שניים או שלושה, ועושים לפי הסדר.'],['story','סיפור ושאלות','שומעים סיפור קצר ועונים: מי, מה, איפה, מתי, למה.']],
 grammar:[['plural','יחיד ורבים','כֶּלֶב אֶחָד, וְהַרְבֵּה… כְּלָבִים.'],['gender','זכר ונקבה','כֶּלֶב גָּדוֹל, וְעוּגָה… גְּדוֹלָה.']],
 story:[['seq','סדר וסיפור','מסדרים 3 או 4 תמונות לפי הסדר, ומספרים.'],['retell','שמיעה וסיפור מחדש','שומעים סיפור, והילד מספר אותו במילים שלו.']],
 fluency:[['breath','נשימה רגועה','חמש נשימות איטיות עם העיגול.'],['onset','התחלה רכה','מתחילים מילה ברכות, עם מעט אוויר.'],['turtle','דיבור צב','אומרים משפט לאט ורך, הברה אחרי הברה.'],['talk','שיחה רגועה','עונים על שאלות בדיבור איטי ורגוע.']],
 social:[['feel','רגשות','איך הוא מרגיש? שמח, עצוב, כועס, מפחד או מופתע.'],['say','מה אומרים?','תודה, סליחה, בבקשה, ומה עושים כשלא מבינים.']]
};
const INTRO={
 listen:'לפני שאומרים צליל נכון, צריך לשמוע אותו. כאן מתרגלים זוגות של מילים ששונות בצליל אחד בלבד.',
 words:'ככל שיש לילד יותר מילים, כך קל לו יותר להבין ולהתבטא. מתחילים בהבנה ("הראו לי"), וממשיכים לשיום ("מה זה?").',
 understand:'הבנת שפה בשמיעה: מושגים בסיסיים, ביצוע הוראות, והבנת סיפור. אין צורך לקרוא.',
 grammar:'הילד שומע התחלה של משפט ומשלים אותו בקול. המבוגר מסמן, ותמיד אפשר לשמוע את התשובה הנכונה.',
 story:'סיפור לפי הסדר עוזר להבנה, לדיבור ובהמשך גם לקריאה ולכתיבה.',
 fluency:'תרגילים לדיבור רגוע וחלק. לילד שמגמגם, כדאי לתרגל לפי ההנחיה של קלינאי התקשורת, בלי לחץ ובלי לתקן אותו באמצע משפט.',
 social:'תקשורת היא לא רק מילים: להבין מה אחר מרגיש, ולדעת מה מתאים להגיד.'
};
function areaView(act){
  return m=>{
    const A=AREAS.find(x=>x.a===act),ms=MODES[act];let lv=1;
    m.innerHTML=`<header class="vh"><h2>${A.t}</h2><p class="muted">${INTRO[act]}</p></header>
      ${act==='listen'?`<div class="field" style="margin-bottom:16px"><span class="label">אילו צלילים?</span><div class="chips" id="pairs"><button class="chip" type="button" data-p="all" aria-pressed="true">כל הזוגות</button>${PAIRS.map((p,j)=>`<button class="chip" type="button" data-p="${j}" aria-pressed="false">${p.c}</button>`).join('')}</div></div>`:''}
      <div class="grid">${ms.map(([k,t,d])=>{const a=acc(act+':'+k);return `<button class="area" type="button" data-k="${k}" style="text-align:start;cursor:pointer"><h3>${t}</h3><p>${d}</p>
        ${k==='dir'?`<div class="chips" data-lv>${['צעד אחד','שני צעדים','שלושה','לפני ואחרי'].map((x,j)=>`<span class="chip" role="button" tabindex="0" data-l="${j+1}" aria-pressed="${j===0}">${x}</span>`).join('')}</div>`:''}
        <div class="meter"><i class="${a>=80?'hi':''}" style="width:${a||0}%"></i></div><span class="small muted">${a==null?'עוד לא תרגלנו':`דיוק ${a}%`}</span></button>`}).join('')}</div>`;
    let pair='all';
    if(act==='listen')$('#pairs').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;pair=b.dataset.p;$$('#pairs .chip').forEach(x=>x.setAttribute('aria-pressed',x===b))};
    $$('[data-lv] .chip',m).forEach(c=>{const f=e=>{e.stopPropagation();lv=Number(c.dataset.l);$$('[data-lv] .chip',m).forEach(x=>x.setAttribute('aria-pressed',x===c))};c.onclick=f;c.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')f(e)}});
    $$('.area[data-k]',m).forEach(b=>b.onclick=()=>startSession(act,{mode:b.dataset.k,pair,lv}));
  };
}
['listen','words','understand','grammar','story','fluency','social'].forEach(a=>VIEWS[a]=areaView(a));

/* a sound chosen from outside (the shell's search) */
let OPEN_SND=null;
VIEWS.artic=m=>{
  let sel=OPEN_SND;OPEN_SND=null;draw();
  function draw(){
    if(!sel){
      m.innerHTML=`<header class="vh"><h2>היגוי</h2><p class="muted">בוחרים צליל. כל צליל מתרגלים בשלבים: לבד, בהברות, במילים, במשפטים ובדיבור חופשי. עוברים שלב אחרי שני סבבים ברצף עם 80% ומעלה.</p></header>
        <div class="snd">${SOUNDS.map(s=>{const a=S.artic[s.id];return `<button class="sb" type="button" data-s="${s.id}"><b>${esc(s.L)}</b><span>${esc(s.name)}</span><small>${a?'שלב '+a.lvl+' מתוך 7':'עוד לא התחלנו'}</small></button>`}).join('')}</div>
        <p class="note" style="margin-top:18px">לא בטוחים איזה צליל לתרגל? <a href="#probe">סקירת הצלילים</a> עוזרת לבחור. ההחלטה מה לתרגל היא של קלינאי התקשורת.</p>`;
      $$('.sb',m).forEach(b=>b.onclick=()=>{sel=b.dataset.s;draw()});return}
    const s=SND[sel],a=S.artic[sel]||{lvl:1,h:[]};let n=S.set.n;
    m.innerHTML=`<header class="vh"><button class="btn sm" id="bk" type="button" style="justify-self:start">⟦arrow_forward⟧ כל הצלילים</button><h2>הצליל <span class="tgt hw">${esc(s.L)}</span></h2></header>
      <div class="mouth" style="margin-bottom:16px"><div class="L">${esc(s.L)}</div><div><b>איך אומרים</b><p>${esc(s.cue)}</p></div></div>
      <div class="field" style="margin-bottom:14px"><span class="label">כמה פעמים בסבב?</span><div class="chips" id="nn">${[10,20,30].map(x=>`<button class="chip" type="button" data-n="${x}" aria-pressed="${x===n}">${x}</button>`).join('')}</div>
        <span class="small muted">הרבה חזרות בכל סבב עוזרות ללמוד צליל חדש.</span></div>
      <div class="lvls">${LEVELS.map(L=>{const h=a.h.filter(x=>x.l===L.n),lp=h.length?h[h.length-1].p:null;
        return `<button class="lv${L.n===a.lvl?' cur':''}${L.n<a.lvl?' ok':''}" type="button" data-l="${L.n}"><span class="n">${L.n<a.lvl?'⟦check⟧':L.n}</span><span><b>${L.t}</b><br><span class="small muted">${L.d}</span></span><span class="small muted">${lp==null?'':lp+'%'}</span></button>`}).join('')}</div>`;
    $('#bk').onclick=()=>{sel=null;draw()};
    $('#nn').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;n=Number(b.dataset.n);$$('#nn .chip').forEach(x=>x.setAttribute('aria-pressed',x===b))};
    $$('.lv',m).forEach(b=>b.onclick=()=>startSession('artic',{snd:sel,lvl:Number(b.dataset.l),n}));
  }
};

/* ---------- home ---------- */
VIEWS.home=m=>{
  const k=kid(),items=S.hw.items,wk=weekDays(),td=today();
  const date=new Date().toLocaleDateString('he-IL',{weekday:'long',day:'numeric',month:'long'});
  const stk=S.stickers.slice(-24);
  m.innerHTML=`<section class="hero">
    <div class="hello">
      <div class="row"><span class="ava" style="width:56px;height:56px;font-size:34px">${esc(k.ava)}</span><div><p class="small" style="opacity:.85">${esc(date)}</p><h1 id="hi"></h1></div></div>
      <h3>${items.length?'שיעורי הבית להיום':'מה נתרגל היום?'}</h3>
      <div class="today">${items.length?items.map(it=>{const A=ACTS[it.act],dd=doneDays(it.id),did=dd.has(td),f=it.freq||3;
        return `<button class="task${did?' done':''}" type="button" data-h="${it.id}"><span class="ti">${did?'⟦check⟧':esc((AREAS.find(x=>x.a===it.act)||{}).g||'•')}</span>
          <span><b>${esc(A.t)}</b><br><span class="small" style="opacity:.85">${esc(A.label?A.label(it.opt):'')}${it.note?' · '+esc(it.note):''}</span></span>
          <span class="dots" aria-label="${dd.size} מתוך ${f} השבוע">${[...Array(f)].map((_,j)=>`<i class="${j<dd.size?'on':''}"></i>`).join('')}</span></button>`}).join('')
        :`<p style="opacity:.9">עוד אין שיעורי בית. המבוגר יכול לבנות תוכנית ב<a href="#homework" style="color:inherit;font-weight:700">שיעורי הבית</a>, או לבחור תרגול מהרשימה למטה.</p>`}</div>
    </div>
    <div class="album"><h3>אלבום המדבקות</h3><p class="small" style="color:var(--sun-ink)">${S.stickers.length} מדבקות. על כל תרגול שמסיימים מקבלים מדבקה.</p>
      <div class="stk">${stk.map(x=>`<span>${x}</span>`).join('')}${[...Array(Math.max(0,12-stk.length))].map(()=>'<span class="empty"></span>').join('')}</div></div>
  </section>
  <h2 style="margin-bottom:14px">כל התרגולים</h2>
  <div class="grid">${AREAS.map(A=>{const a=acc(A.a);return `<a class="area" href="#${A.v}"><span class="ai">${A.g}</span><h3>${A.t}</h3><p>${A.d}</p>
    <div class="meter"><i class="${a>=80?'hi':''}" style="width:${a||0}%"></i></div><span class="small muted">${a==null?'עוד לא תרגלנו':`דיוק ${a}%`}</span></a>`}).join('')}</div>
  <p class="note" style="margin-top:22px"><b>למבוגר שמלווה:</b> 10 עד 15 דקות כמעט כל יום עדיפות על שעה פעם בשבוע. מסמנים בהגינות, משבחים על המאמץ, ועוצרים לפני שהילד מתעייף. התוכנה היא כלי לתרגול, ולא תחליף לאבחון ולטיפול של קלינאי תקשורת.</p>`;
  $('#hi').textContent='שלום, '+k.name+'!';
  $$('.task[data-h]',m).forEach(b=>b.onclick=()=>{const it=S.hw.items.find(x=>x.id===b.dataset.h);if(it)startSession(it.act,Object.assign({},it.opt),it.id)});
};

/* ---------- homework (adult) ---------- */
function hwLabel(it){const A=ACTS[it.act];return A.t+(A.label?' · '+A.label(it.opt):'')}
function hwHow(it){
  if(it.act==='artic'){const s=SND[it.opt.snd];return `הילד אומר כל מילה פעמיים או שלוש, והמבוגר מסמן. ${s.cue}`}
  if(it.act==='custom')return ({words:'הילד אומר כל מילה פעמיים או שלוש, והמבוגר מסמן.',story:'שומעים את הסיפור יחד, ועונים על השאלות.',retell:'שומעים את הסיפור, והילד מספר אותו במילים שלו: מי, איפה, מה קרה ואיך זה נגמר.'})[it.opt.kind]||'';
  const md=(MODES[it.act]||[]).find(x=>x[0]===it.opt.mode);return md?md[2]:'';
}
VIEWS.homework=m=>adultGate(m,()=>{
  let tab='plan';draw();
  function draw(){
    m.innerHTML=`<header class="vh"><h2>שיעורי בית: <span id="hwN"></span></h2><p class="muted">בונים תוכנית לשבוע: מה מתרגלים ובכמה ימים. המשימות מופיעות לילד בעמוד הבית, וכל תרגול שהוא מסיים נרשם כאן לבד.</p></header>
      <div class="seg" id="tabs"></div><div id="tb"></div>`;
    $('#hwN').textContent=kid().name;
    seg($('#tabs'),[['plan','התוכנית'],['week','השבוע'],['sheet','דף לבית'],['notes','הערות'],['move','גיבוי והעברה']],tab,k=>{tab=k;body()});body();
  }
  function body(){const h=$('#tb');({plan,week,sheet,notes,move})[tab](h)}
  function plan(h){
    const items=S.hw.items;
    h.innerHTML=`<div class="stack">${items.length?items.map(it=>`<div class="hwi"><div><b>${esc(hwLabel(it))}</b><br><span class="small muted">${it.freq||3} פעמים בשבוע · סבב של ${it.opt.n||S.set.n}${it.note?' · '+esc(it.note):''}</span></div>
        <div class="row"><button class="btn sm" type="button" data-try="${it.id}">ניסיון</button><button class="btn sm" type="button" data-del="${it.id}">הסרה</button></div></div>`).join(''):'<p class="muted">עוד אין משימות.</p>'}
      <div class="card stack"><h3>משימה חדשה</h3>
        <div class="row" style="align-items:flex-end">
          <label class="field" style="flex:1 1 180px"><span class="label">תחום</span><select id="nA">${AREAS.map(A=>`<option value="${A.a}">${A.t}</option>`).join('')}</select></label>
          <span id="nSub" class="row" style="flex:2 1 260px;align-items:flex-end"></span></div>
        <div class="row" style="align-items:flex-end">
          <label class="field" style="flex:1 1 140px"><span class="label">פעמים בשבוע</span><select id="nF">${[1,2,3,4,5,6,7].map(x=>`<option ${x===4?'selected':''}>${x}</option>`).join('')}</select></label>
          <label class="field" style="flex:1 1 140px"><span class="label">פריטים בסבב</span><select id="nN">${[5,10,15,20,30].map(x=>`<option ${x===10?'selected':''}>${x}</option>`).join('')}</select></label>
          <label class="field" style="flex:3 1 240px"><span class="label">הערה להורים (לא חובה)</span><input type="text" id="nNote" maxlength="80" placeholder="למשל: לפני השינה, מול המראה"></label></div>
        <div class="row"><button class="btn pri" id="nAdd" type="button">הוספה לתוכנית</button></div></div>
      <p class="note">כדאי 2 עד 4 משימות בשבוע, לא יותר. משימה קצרה שנעשית כמעט כל יום עדיפה על הרבה משימות שלא נעשות.</p></div>`;
    const sub=()=>{const a=$('#nA').value;$('#nSub').innerHTML=a==='artic'
      ?`<label class="field" style="flex:1"><span class="label">צליל</span><select id="nS">${SOUNDS.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
        <label class="field" style="flex:2"><span class="label">שלב</span><select id="nL">${LEVELS.map(L=>`<option value="${L.n}">${L.n}. ${L.t}</option>`).join('')}</select></label>`
      :`<label class="field" style="flex:1"><span class="label">תרגול</span><select id="nM">${MODES[a].map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}</select></label>
        ${a==='understand'?'<label class="field" style="flex:1"><span class="label">רמת הוראות</span><select id="nLv"><option value="1">צעד אחד</option><option value="2">שני צעדים</option><option value="3">שלושה</option><option value="4">לפני ואחרי</option></select></label>':''}`;
      if(a==='artic'){$('#nS').onchange=()=>{const x=S.artic[$('#nS').value];$('#nL').value=String(x?x.lvl:1)};$('#nS').onchange()}};
    $('#nA').onchange=sub;sub();
    $('#nAdd').onclick=()=>{const a=$('#nA').value,opt={n:Number($('#nN').value)};
      if(a==='artic'){opt.snd=$('#nS').value;opt.lvl=Number($('#nL').value)}else{opt.mode=$('#nM').value;if($('#nLv'))opt.lv=Number($('#nLv').value)}
      S.hw.items.push({id:newId('h'),act:a,opt,freq:Number($('#nF').value),note:$('#nNote').value.trim(),from:today()});save();toast('המשימה נוספה');plan(h)};
    $$('[data-del]',h).forEach(b=>b.onclick=()=>{S.hw.items=S.hw.items.filter(x=>x.id!==b.dataset.del);save();plan(h)});
    $$('[data-try]',h).forEach(b=>b.onclick=()=>{const it=S.hw.items.find(x=>x.id===b.dataset.try);startSession(it.act,Object.assign({},it.opt),it.id)});
  }
  function week(h){
    const w=weekDays(),td=today(),items=S.hw.items;
    const need=items.reduce((s,it)=>s+(it.freq||3),0),got=items.reduce((s,it)=>s+Math.min(it.freq||3,doneDays(it.id).size),0);
    h.innerHTML=`<div class="stack"><p><b>${got} מתוך ${need}</b> תרגולים שתוכננו לשבוע הזה נעשו.</p>
      <div class="scroll"><table class="wk"><thead><tr><th>משימה</th>${w.map((d,i)=>`<th>${DAYN[i]}<br><span class="small muted">${fmtD(d)}</span></th>`).join('')}<th>יעד</th></tr></thead>
      <tbody>${items.map(it=>{const dd=doneDays(it.id);return `<tr><td>${esc(hwLabel(it))}</td>${w.map(d=>`<td class="${dd.has(d)?'on':''} ${d===td?'today':''}">${dd.has(d)?'⟦check⟧':''}</td>`).join('')}<td>${dd.size}/${it.freq||3}</td></tr>`}).join('')||`<tr><td colspan="9" class="muted">אין משימות בתוכנית.</td></tr>`}</tbody></table></div>
      <p class="small muted">הסימון נעשה לבד כשהילד מסיים סבב של המשימה מעמוד הבית.</p></div>`;
  }
  function sheetText(){
    const k=kid(),w=weekDays();let t=`שיעורי בית בתקשורת: ${k.name}\nשבוע מ־${fmtD(w[0])} עד ${fmtD(w[6])}\n\n`;
    S.hw.items.forEach((it,i)=>{t+=`${i+1}. ${hwLabel(it)}: ${it.freq||3} פעמים בשבוע.${it.note?' '+it.note+'.':''}\n   ${hwHow(it)}\n`;
      if(it.act==='artic'&&it.opt.lvl>=3&&it.opt.lvl<=5){const s=SND[it.opt.snd];t+='   מילים: '+s[['i','m','f'][it.opt.lvl-3]].map(x=>plain(x[0])).join(', ')+'\n'}});
    return t+'\nמסמנים ✓ בכל יום שתרגלנו. בהצלחה!';
  }
  function sheet(h){
    const k=kid(),w=weekDays();
    h.innerHTML=`<div class="row noprint" style="margin-bottom:12px">${IN_CLAUDE?'':'<button class="btn pri" id="pr" type="button">הדפסה</button>'}<button class="btn" id="cp" type="button">העתקת הדף כטקסט</button>
      ${IN_CLAUDE?'<span class="small muted">להדפסה: פותחים את התוכנה בדפדפן רגיל, או מעתיקים את הטקסט.</span>':''}</div>
      <div class="sheet"><h2>שיעורי בית בתקשורת</h2><p><b>${esc(k.name)}</b> · שבוע מ־${fmtD(w[0])} עד ${fmtD(w[6])}</p>
      ${S.hw.items.length?S.hw.items.map((it,i)=>{let words='';
        if(it.act==='custom'&&it.opt.kind==='words')words=`<div class="wl">${(it.opt.words||[]).map(x=>`<div><span class="e">${esc(x.e||'')}</span>${esc(x.w||'')}</div>`).join('')}</div>`;
        if(it.act==='artic'&&it.opt.lvl>=3&&it.opt.lvl<=6){const s=SND[it.opt.snd],L=it.opt.lvl;const ws=L===6?[...s.i,...s.m,...s.f]:s[['i','m','f'][L-3]];
          words=`<div class="wl">${ws.map(x=>`<div><span class="e">${x[1]}</span>${tgtHTML(x[0])}</div>`).join('')}</div>`}
        return `<h3 style="margin-top:16px">${i+1}. ${esc(hwLabel(it))}</h3><p>${esc(hwHow(it))}${it.note?' <b>'+esc(it.note)+'</b>':''}</p>${words}
          <table><tr>${DAYN.map(d=>`<th>${d}</th>`).join('')}</tr><tr>${DAYN.map(()=>'<td style="height:34px"></td>').join('')}</tr></table>`}).join(''):'<p>עוד אין משימות בתוכנית.</p>'}
      <p style="margin-top:16px">מסמנים ✓ בכל יום שתרגלנו. 10 עד 15 דקות ביום, בנחת ובשמחה.</p></div>`;
    if($('#pr'))$('#pr').onclick=()=>{try{window.print()}catch(e){}};
    $('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(sheetText());toast('הטקסט הועתק')}catch(e){toast('ההעתקה לא הצליחה במכשיר הזה')}};
  }
  function notes(h){
    h.innerHTML=`<div class="stack"><label class="field"><span class="label">הערה חדשה (מההורים או מהקלינאי)</span><textarea id="nt" maxlength="600" placeholder="למשל: השבוע ה־ס יצאה נכון גם בשיחה, בעיקר בתחילת מילה."></textarea></label>
      <div class="row"><button class="btn pri" id="ntAdd" type="button">שמירה</button></div>
      <div class="stack">${S.hw.notes.slice().reverse().map(n=>`<div class="note"><span class="small muted">${fmtD(n.d)}</span><p class="ntx"></p></div>`).join('')||'<p class="muted">עוד אין הערות.</p>'}</div></div>`;
    const rev=S.hw.notes.slice().reverse();$$('.ntx',h).forEach((p,i)=>p.textContent=rev[i].t);
    $('#ntAdd').onclick=()=>{const t=$('#nt').value.trim();if(!t)return;S.hw.notes.push({d:today(),t});save();notes(h);toast('ההערה נשמרה')};
  }
  function move(h){
    const code=btoa(unescape(encodeURIComponent(JSON.stringify({v:1,name:kid().name,ava:kid().ava,age:kid().age,st:S}))));
    h.innerHTML=`<div class="stack"><p class="muted">${SYNC.mode==='cloud'?'הנתונים נשמרים בחשבון שלכם, ומופיעים בכל מכשיר שנכנסים ממנו לאותו חשבון.':'הנתונים נשמרים בדפדפן של המכשיר הזה בלבד.'} כדי להעביר ילד למכשיר או לאדם אחר (למשל מהקלינאי להורים), מעתיקים את הקוד ומדביקים אותו שם.</p>
      <label class="field"><span class="label">קוד הגיבוי של ${esc(kid().name)}</span><textarea id="cd" readonly style="min-height:110px;font-size:12px;direction:ltr"></textarea></label>
      <div class="row"><button class="btn" id="cdC" type="button">העתקת הקוד</button></div>
      <label class="field"><span class="label">הדבקת קוד מילד אחר</span><textarea id="cdI" style="min-height:90px;font-size:12px;direction:ltr" placeholder="מדביקים כאן קוד גיבוי"></textarea></label>
      <div class="row"><button class="btn pri" id="cdGo" type="button">הוספה כילד חדש</button></div><p class="fb no" id="cdE"></p>
      <p class="small muted">הקוד כולל את השם, ההתקדמות ושיעורי הבית. כדאי לשלוח אותו רק למי שמטפל בילד.</p></div>`;
    $('#cd').value=code;
    $('#cdC').onclick=async()=>{try{await navigator.clipboard.writeText(code);toast('הקוד הועתק')}catch(e){$('#cd').select();toast('סמנו והעתיקו ידנית')}};
    $('#cdGo').onclick=()=>{try{const o=JSON.parse(decodeURIComponent(escape(atob($('#cdI').value.trim()))));if(!o||typeof o.name!=='string'||!o.st)throw 0;
        const k=makeKid(String(o.name).slice(0,40),AVATARS.includes(o.ava)?o.ava:AVATARS[0],String(o.age||'').slice(0,10),o.st);save(k.id);toast(o.name+' נוסף');switchKid(k.id)}
      catch(e){$('#cdE').textContent='הקוד לא תקין. בדקו שהועתק במלואו.'}};
  }
});

/* ---------- quick sound check ---------- */
VIEWS.probe=m=>{
  const list=SOUNDS.flatMap(s=>['i','m','f'].map((p,j)=>({s,p,j,w:s[p][0]})));let i=0;const res={};
  intro();
  function intro(){
    const last=S.probe;
    m.innerHTML=`<header class="vh"><h2>סקירת צלילים</h2><p class="muted">בדיקה קצרה ולא רשמית: הילד אומר את שם התמונה, והמבוגר מסמן אם הצליל המודגש נאמר נכון. ${list.length} תמונות, בערך חמש דקות.</p></header>
      <div class="card stack"><p>חשוב: אומרים לילד רק "מה זה?", בלי להגיד לו את המילה קודם. אם הוא לא מכיר את המילה, אומרים אותה ומבקשים שיחזור, ומסמנים לפי מה שאמר.</p>
      <div class="row"><button class="btn pri lg" id="go" type="button">להתחיל</button></div></div>
      ${last?`<div class="card stack" style="margin-top:16px"><h3>הסקירה האחרונה (${fmtD(last.d)})</h3>${resultTable(last.r)}</div>`:''}
      <p class="note" style="margin-top:16px">הסקירה עוזרת לבחור מה לתרגל. היא לא אבחון. אבחון של היגוי ושל שפה עושה קלינאי תקשורת, שמתחשב גם בגיל הילד ובשפות שהוא שומע בבית.</p>`;
    $('#go').onclick=()=>{i=0;step()};
  }
  function step(){
    if(i>=list.length)return finish();const it=list[i];
    m.innerHTML=`<div class="prog"><span class="small muted">${i+1} מתוך ${list.length}</span><div class="meter"><i style="width:${100*i/list.length}%"></i></div></div>
      <div class="pcard"><div class="pic">${it.w[1]}</div><p class="q">מָה זֶה?</p><details class="adult"><summary>למבוגר: המילה</summary><span class="word" style="font-size:2rem">${tgtHTML(it.w[0])}</span></details></div>
      <p class="center muted small" style="margin-top:12px">הצליל הנבדק: <b class="tgt hw">${esc(it.s.L)}</b> ${['בתחילת המילה','באמצע המילה','בסוף המילה'][it.j]}</p>
      <div class="marks"><button class="btn good lg" type="button" data-p="1">⟦check⟧ נכון</button><button class="btn lg" type="button" data-p="0">✗ לא נכון</button><button class="btn sm" type="button" data-p="-1">דילוג</button></div>`;
    $$('.marks button',m).forEach(b=>b.onclick=()=>{const p=Number(b.dataset.p);(res[it.s.id]||(res[it.s.id]=[null,null,null]))[it.j]=p<0?null:p;i++;step()});
  }
  function finish(){
    S.probe={d:today(),r:res};save();
    const need=SOUNDS.filter(s=>(res[s.id]||[]).some(x=>x===0));
    m.innerHTML=`<header class="vh"><h2>תוצאות הסקירה</h2></header><div class="card stack">${resultTable(res)}
      ${need.length?`<h3>צלילים שכדאי לבדוק עם קלינאי תקשורת, ואולי לתרגל</h3><div class="stack">${need.map(s=>{const r=res[s.id],lvl=r.every(x=>x!==1)?1:3;
        return `<div class="hwi"><div><b class="hw">${esc(s.name)}</b> <span class="small muted">מומלץ להתחיל ב${LEVELS[lvl-1].t}</span></div><button class="btn sm pri" type="button" data-s="${s.id}" data-l="${lvl}">הוספה לשיעורי הבית</button></div>`}).join('')}</div>`
      :'<p class="fb ok">כל הצלילים נאמרו נכון בסקירה.</p>'}
      <div class="row"><a class="btn" href="#report">למעקב</a><button class="btn" id="again" type="button">סקירה נוספת</button></div></div>`;
    $$('[data-s]',m).forEach(b=>b.onclick=()=>{S.hw.items.push({id:newId('h'),act:'artic',opt:{snd:b.dataset.s,lvl:Number(b.dataset.l),n:10},freq:4,note:'',from:today()});
      if(!S.artic[b.dataset.s])S.artic[b.dataset.s]={lvl:Number(b.dataset.l),h:[]};save();b.disabled=true;b.textContent='נוסף ✓'});
    $('#again').onclick=intro;
  }
};
function resultTable(r){
  const c=x=>x===1?'<span style="color:var(--ok)">⟦check⟧</span>':x===0?'<span style="color:var(--coral)">⟦close⟧</span>':'<span class="muted">–</span>';
  return `<div class="scroll"><table class="log"><thead><tr><th>צליל</th><th>בהתחלה</th><th>באמצע</th><th>בסוף</th></tr></thead><tbody>${SOUNDS.filter(s=>r[s.id]).map(s=>`<tr><td class="hw"><b>${esc(s.name)}</b></td>${r[s.id].map(x=>`<td>${c(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------- report ---------- */
VIEWS.report=m=>{
  const k=kid(),w=weekDays(),wk=S.sess.filter(s=>w.includes(s.d));
  const items=S.hw.items,need=items.reduce((s,it)=>s+(it.freq||3),0),got=items.reduce((s,it)=>s+Math.min(it.freq||3,doneDays(it.id).size),0);
  const days=new Set(S.sess.map(s=>s.d)).size;
  const tile=(b,t)=>`<div class="card" style="padding:14px"><b style="font-size:1.8rem;display:block">${b}</b><span class="small muted">${t}</span></div>`;
  m.innerHTML=`<header class="vh"><h2>מעקב: <span id="rN"></span></h2><p class="muted">אחוז הדיוק הוא סך הנקודות מתוך מספר הפריטים. "כמעט" ותשובה אחרי רמז שוות חצי נקודה.</p></header>
   <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));margin-bottom:16px">${tile(wk.length,'תרגולים השבוע')}${tile(need?`${got}/${need}`:'—','שיעורי בית השבוע')}${tile(days,'ימי תרגול בסך הכל')}${tile(S.stickers.length,'מדבקות')}</div>
   <div class="card stack" style="margin-bottom:16px"><h3>דיוק לפי תחום</h3><div class="bars">${AREAS.map(A=>{const a=acc(A.a),s=S.stats[A.a];return `<div class="br"><span>${A.t}</span><div class="meter"><i class="${a>=80?'hi':''}" style="width:${a||0}%"></i></div><span class="v">${a==null?'—':a+'% · '+s.t}</span></div>`}).join('')}</div></div>
   <div class="card stack" style="margin-bottom:16px"><h3>היגוי לפי צליל</h3>${Object.keys(S.artic).length?`<div class="scroll"><table class="log stack-t"><thead><tr><th>צליל</th><th>השלב עכשיו</th><th>סבבים</th><th>שלושת האחרונים</th></tr></thead><tbody>
     ${SOUNDS.filter(s=>S.artic[s.id]).map(s=>{const a=S.artic[s.id];return `<tr><td class="hw" data-l="צליל"><b>${esc(s.name)}</b></td><td data-l="השלב עכשיו">${a.lvl}. ${LEVELS[a.lvl-1].t}</td><td class="n" data-l="סבבים">${a.h.length}</td><td data-l="אחרונים">${a.h.slice(-3).map(x=>`${x.p}% (שלב ${x.l})`).join(' · ')||'—'}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="muted">עוד לא תורגל היגוי.</p>'}</div>
   ${S.probe?`<div class="card stack" style="margin-bottom:16px"><h3>סקירת צלילים אחרונה (${fmtD(S.probe.d)})</h3>${resultTable(S.probe.r)}</div>`:''}
   <div class="card stack"><div class="row" style="justify-content:space-between"><h3>יומן תרגולים</h3><button class="btn sm" id="cpR" type="button">העתקת סיכום</button></div>
    ${S.sess.length?`<div class="scroll"><table class="log stack-t"><thead><tr><th>תאריך</th><th>תרגול</th><th>פרטים</th><th>תוצאה</th></tr></thead><tbody>${S.sess.slice(-40).reverse().map(s=>`<tr><td data-l="תאריך">${fmtD(s.d)}</td><td data-l="תרגול">${esc(ACTS[s.a]?ACTS[s.a].t:s.a)}${s.hw?' 🏠':''}</td><td data-l="פרטים">${esc(s.l)}</td><td class="n" data-l="תוצאה">${s.t?s.p+'%':'✓'}</td></tr>`).join('')}</tbody></table></div><p class="small muted">🏠 = שיעורי בית.</p>`:'<p class="muted">עוד אין תרגולים.</p>'}</div>`;
  $('#rN').textContent=k.name;
  $('#cpR').onclick=async()=>{
    let t=`סיכום תרגול: ${k.name} (${fmtD(today())})\nתרגולים השבוע: ${wk.length}. שיעורי בית השבוע: ${need?got+'/'+need:'אין'}.\n`;
    AREAS.forEach(A=>{const a=acc(A.a);if(a!=null)t+=`${A.t}: ${a}% (${S.stats[A.a].t} פריטים)\n`});
    SOUNDS.filter(s=>S.artic[s.id]).forEach(s=>{const a=S.artic[s.id];t+=`היגוי ${s.name}: שלב ${a.lvl} (${LEVELS[a.lvl-1].t}), אחרון: ${a.h.length?a.h[a.h.length-1].p+'%':'—'}\n`});
    try{await navigator.clipboard.writeText(t);toast('הסיכום הועתק')}catch(e){toast('ההעתקה לא הצליחה במכשיר הזה')}};
};

/* ---------- children and settings ---------- */
const TEST_LINE='שָׁלוֹם! כָּךְ אֲנִי מַקְרִיא: סֵפֶר, שֶׁמֶשׁ, רַכֶּבֶת, זְאֵב, לִימוֹן. בּוֹאוּ נְדַבֵּר יַחַד.';
VIEWS.kids=m=>adultGate(m,()=>{
  let edit=null,del=null;draw();
  function draw(){
    m.innerHTML=`<header class="vh"><h2>ילדים והגדרות</h2><p class="muted">לכל ילד יש תוכנית, מדבקות ומעקב משלו. ${SYNC.mode==='cloud'?'הרשימה נשמרת בחשבון שלכם בלבד: גם מי שמקבל מכם את הקישור לא רואה אותה.':'הרשימה נשמרת בדפדפן של המכשיר הזה.'} מספיק שם פרטי.</p></header>
      ${HUB?'<div class="card row" style="justify-content:space-between"><span>את רשימת הילדים מנהלים במסך הילדים של התוכנה.</span><button class="btn pri" type="button" id="toHubKids">לרשימת הילדים</button></div>':''}
      <div class="stack kidlist">${STORE.order.map(id=>{const k=STORE.kids[id];return `<div class="hwi"><div class="row"><span class="ava">${esc(k.ava)}</span><div><b class="kn" data-id="${id}"></b><br><span class="small muted">${k.age?'גיל '+esc(k.age)+' · ':''}${k.st.sess.length} תרגולים${id===STORE.cur?' · מתרגל עכשיו':''}</span></div></div>
        <div class="row">${id!==STORE.cur?`<button class="btn sm pri" type="button" data-go="${id}">לתרגל</button>`:''}<button class="btn sm" type="button" data-ed="${id}">עריכה</button>
        ${del===id?`<button class="btn sm bad" type="button" data-del2="${id}">למחוק הכל?</button><button class="btn sm" type="button" data-no="1">ביטול</button>`:`<button class="btn sm" type="button" data-del="${id}">מחיקה</button>`}</div></div>`}).join('')}
      <form class="card stack" id="kf"><h3>${edit&&edit!=='new'?'עריכת פרטים':'ילד חדש'}</h3>
        <div class="row" style="align-items:flex-end"><label class="field" style="flex:2 1 200px"><span class="label">שם</span><input type="text" id="kN" maxlength="40" required></label>
        <label class="field" style="flex:1 1 100px"><span class="label">גיל</span><input type="text" id="kA" maxlength="10" placeholder="למשל 5"></label></div>
        <div class="chips" id="kAv">${AVATARS.map(a=>`<button class="chip" type="button" data-a="${a}" style="font-size:22px">${a}</button>`).join('')}</div>
        <div class="row"><button class="btn pri" type="submit">${edit&&edit!=='new'?'שמירה':'הוספה'}</button>${edit&&edit!=='new'?'<button class="btn" type="button" id="kC">ביטול</button>':''}</div></form>
      <div class="card stack"><h3>הגדרות של ${esc(kid().name)}</h3>
        <div class="field"><span class="label">קול המקריא</span><div class="stack" id="vl" style="gap:8px"></div>
          <span class="small muted" id="vh"></span></div>
        <label class="field"><span class="label">קצב ההקראה: <b id="rv"></b></span><input type="range" id="rt" min="0.55" max="1.15" step="0.05" value="${S.set.rate}"></label>
        <label class="field"><span class="label">פריטים בסבב, כברירת מחדל</span><select id="dn" style="max-width:200px">${[5,10,15,20].map(x=>`<option ${x===S.set.n?'selected':''}>${x}</option>`).join('')}</select></label>
        </div></div></div>`;
    $$('.kn',m).forEach(b=>b.textContent=STORE.kids[b.dataset.id].name);
    if($('#toHubKids'))$('#toHubKids').onclick=()=>HUB.open('kids');
    const k=edit&&edit!=='new'?STORE.kids[edit]:null;let ava=k?k.ava:AVATARS[STORE.order.length%AVATARS.length];
    $('#kN').value=k?k.name:'';$('#kA').value=k?k.age:'';
    const mark=()=>$$('#kAv .chip').forEach(c=>c.setAttribute('aria-pressed',c.dataset.a===ava));mark();
    $('#kAv').onclick=e=>{const b=e.target.closest('.chip');if(b){ava=b.dataset.a;mark()}};
    $('#kf').onsubmit=e=>{e.preventDefault();const n=$('#kN').value.trim();if(!n){$('#kN').focus();return}
      if(k){k.name=n;k.age=$('#kA').value.trim();k.ava=ava;save(k.id);renderWho()}else{const x=makeKid(n,ava,$('#kA').value.trim());save(x.id);toast(n+' נוסף')}
      edit=null;draw()};
    if($('#kC'))$('#kC').onclick=()=>{edit=null;draw()};
    $$('[data-go]',m).forEach(b=>b.onclick=()=>switchKid(b.dataset.go));
    $$('[data-ed]',m).forEach(b=>b.onclick=()=>{edit=b.dataset.ed;draw();$('#kN').focus()});
    $$('[data-del]',m).forEach(b=>b.onclick=()=>{del=b.dataset.del;draw()});
    $$('[data-no]',m).forEach(b=>b.onclick=()=>{del=null;draw()});
    $$('[data-del2]',m).forEach(b=>b.onclick=()=>{const id=b.dataset.del2;delete STORE.kids[id];STORE.order=STORE.order.filter(x=>x!==id);
      if(!STORE.order.length)makeKid('ילד 1',AVATARS[0],'');if(!STORE.kids[STORE.cur]){STORE.cur=STORE.order[0];S=kid().st}
      if(SYNC.mode==='cloud')SYNC.dirty.add(id);save();renderWho();del=null;toast('נמחק');draw()});
    const rateName=r=>r<=.65?'איטי מאוד':r<=.8?'איטי':r<=.95?'רגיל לילדים':'מהיר';
    const showRate=()=>$('#rv').textContent=rateName(S.set.rate);showRate();
    $('#rt').oninput=e=>{S.set.rate=Number(e.target.value);showRate();save()};
    $('#rt').onchange=()=>speak(TEST_LINE);
    $('#dn').onchange=e=>{S.set.n=Number(e.target.value);save()};
    voiceList();
  }
  function voiceList(){
    loadVoices();const cur=S.set.voice||'auto';
    const opts=OWN()?[['auto','הקול של התוכנה','קול עברי שנמצא בתוך התוכנה. עובד בלי אינטרנט.']]:[['auto','אוטומטי','הקול הטוב ביותר שנמצא. עכשיו: '+voiceLabel()]];
    if(TTS.cOK)(TTS.cVoices.length?TTS.cVoices:Object.keys(CVN)).forEach(v=>opts.push(['claude:'+v,CVN[v]||('קול Claude '+v),'קול איכותי שמגיע מ־Claude. דורש חיבור לרשת.']));
    TTS.voices.forEach(v=>opts.push(['dev:'+v.voiceURI,vName(v.name),(GOODV.test(v.name)?'קול טבעי של המכשיר':'קול של המכשיר')+(v.localService?', עובד גם בלי רשת':'')]));
    $('#vl').innerHTML=opts.map(([k],i)=>`<div class="hwi" style="padding:10px 14px"><label class="row" style="gap:10px;cursor:pointer;flex:1"><input type="radio" name="vv" value="${i}" ${k===cur?'checked':''} style="width:20px;height:20px"><span><b class="vn"></b><br><span class="small muted vd"></span></span></label>
      <button class="btn sm" type="button" data-t="${i}" aria-label="השמעה">⟦volume_up⟧</button></div>`).join('');
    $$('#vl .vn').forEach((x,i)=>x.textContent=opts[i][1]);$$('#vl .vd').forEach((x,i)=>x.textContent=opts[i][2]);
    $$('#vl input').forEach(r=>r.onchange=()=>{S.set.voice=opts[Number(r.value)][0];save();loadVoices();speak(TEST_LINE);voiceList()});
    $$('#vl [data-t]').forEach(b=>b.onclick=()=>{const keep=S.set.voice;S.set.voice=opts[Number(b.dataset.t)][0];loadVoices();speak(TEST_LINE);S.set.voice=keep;loadVoices()});
    $('#vh').textContent=OWN()?'':TTS.voices.length?(TTS.voices.some(v=>GOODV.test(v.name))?'':'הקולות העבריים הטבעיים ביותר נמצאים בדרך כלל בדפדפן Edge, ובטלפונים עם "המרת טקסט לדיבור" של Google.')
      :'לא נמצא קול עברי במכשיר הזה. אפשר להתקין קול עברי בהגדרות המכשיר (שפה ודיבור), או לפתוח את התוכנה בדפדפן Edge.';
  }
});

VIEWS.about=m=>{
  m.innerHTML=`<header class="vh"><h2>על התוכנה</h2><p class="muted">"מדברים בקלות" היא כלי לתרגול בבית ובחדר, בין המפגשים עם קלינאי התקשורת. כאן מוסבר על מה היא נשענת.</p></header>
  <div class="card prose">
   <h3>מה יש בה</h3>
   <ul><li><b>היגוי</b> בשבעה שלבים, מהצליל לבד ועד דיבור חופשי, ל־9 צלילים שילדים מתקשים בהם לעתים קרובות: ס, ש, ז, צ, ל, ר, כ/ק, ג, ח. לכל צליל הסבר איך אומרים אותו, מראה והקלטה.</li>
    <li><b>שמיעה והבחנה</b> בזוגות מילים ששונות בצליל אחד, <b>אוצר מילים</b> עם רמזים מדורגים, <b>הבנה</b>, <b>דקדוק</b>, <b>סיפור</b>, <b>שטף</b> ו<b>תקשורת חברתית</b>.</li>
    <li><b>שיעורי בית</b>: תוכנית שבועית, משימות בעמוד הבית של הילד, סימון אוטומטי, דף לבית, הערות, וקוד להעברה בין הקלינאי להורים.</li>
    <li><b>סקירת צלילים</b> קצרה, ו<b>מעקב</b> עם יומן ועם סיכום להעתקה.</li></ul>
   <h3>על מה זה נשען</h3>
   <ul>
    <li><b>הרבה חזרות, ומשוב שהולך ופוחת:</b> בלמידה של תנועות הדיבור, תרגול עם מספר רב של חזרות עוזר. לכן כל סבב היגוי כולל 10 עד 30 פריטים, ועוברים שלב רק אחרי הצלחה עקבית.<div class="cite">Maas et al., 2008</div></li>
    <li><b>זוגות מילים:</b> תרגול בזוגות מילים ששונות בצליל אחד (קוֹף–תּוֹף) הוא אחת הגישות המבוססות לטיפול בקשיי היגוי של ילדים. במצב "אני אומר, המבוגר בוחר" הילד מגלה בעצמו שהצליל משנה את המשמעות.<div class="cite">Baker & McLeod, 2011</div></li>
    <li><b>בלי תרגילי פה "יבשים":</b> סקירה שיטתית לא מצאה ראיות שתרגילי שפתיים ולשון שאינם דיבור (נשיפה, ליקוק) משפרים היגוי. לכן כל התרגול כאן הוא בדיבור עצמו.<div class="cite">Lee & Gibbon, 2015 (Cochrane)</div></li>
    <li><b>ההורים כשותפים:</b> מטא־אנליזה מצאה שהתערבויות שפה שההורים מבצעים, בהדרכת איש מקצוע, משפרות את השפה של ילדים. לכן יש כאן שיעורי בית מסודרים ודף לבית.<div class="cite">Roberts & Kaiser, 2011</div></li>
    <li><b>סיפור:</b> טיפול בעזרת סיפורים שיפר אצל ילדים עם לקות שפה את היכולת לספר. לכן יש סידור תמונות וסיפור מחדש, עם רשימת מרכיבים לסימון.<div class="cite">Petersen, 2011</div></li>
    <li><b>קשיי שפה נפוצים:</b> לקות שפה התפתחותית נמצאה אצל כ־7.6% מהילדים בתחילת בית הספר, ולכן יש כאן גם תרגול של הבנה, אוצר מילים ודקדוק, ולא רק של היגוי.<div class="cite">Norbury et al., 2016</div></li>
    <li><b>ר בעברית:</b> אצל רוב הדוברים בארץ ר נהגית מאחור, בגרון. ר׳ מתגלגלת בקדמת הפה תקינה גם היא, ומתרגלים לפי מה שמדברים בבית.</li>
   </ul>
   <h3>חשוב לדעת</h3>
   <ul><li>התוכנה לא מאבחנת ולא מחליפה קלינאי תקשורת. מה לתרגל, באיזה שלב ובאיזה קצב, קובע איש המקצוע.</li>
    <li>ילד שמגמגם: מתרגלים שטף רק לפי הנחיה מקצועית, בלי לחץ ובלי לתקן אותו באמצע דיבור.</li>
    <li>המראה וההקלטה עובדות כשפותחים את התוכנה בדפדפן רגיל. בתוך Claude הן חסומות, ואפשר להיעזר במראה אמיתית.</li>
    <li>את הקול של המקריא בוחרים ב<a href="#kids">ילדים והגדרות</a>. בתוך Claude אפשר לבחור קול איכותי של Claude, ובכל מקום אחר אפשר לבחור את הקולות העבריים של המכשיר: התוכנה בוחרת לבד את הטבעי ביותר. אם אין קול עברי, המבוגר מקריא.</li></ul>
  </div>`;
};

/* ---------- start ---------- */
loadLocal();hubSync();loadVoices();renderWho();route();initCloud();initTTS();
if(HUB){const n=$('.nl[data-v="kids"]');if(n)n.lastChild.textContent='הגדרות';HUB.register('speak',HUB_API)}
document.getElementById('ttsStop').onclick=()=>hush();
