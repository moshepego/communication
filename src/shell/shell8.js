
/* ============================================================
   How it looks and feels: light or dark, size of the letters, keys on a computer.
   Kept on this device, for all the children. The worlds ask through HUB.ui().
   ============================================================ */
const UKEY='hub-ui-v1';
let UI={theme:'auto',size:1,kid:''};
try{const u=JSON.parse(localStorage.getItem(UKEY));if(u){if(['auto','light','dark'].includes(u.theme))UI.theme=u.theme;if([1,1.12,1.25].includes(u.size))UI.size=u.size;if(['with','solo'].includes(u.kid))UI.kid=u.kid}}catch(e){}
/* what the page around us asked for (the Claude viewer marks its own theme here) */
let HOST_THEME=document.documentElement.dataset.theme||'';
function uiState(){return {theme:UI.theme==='auto'?HOST_THEME:UI.theme,size:UI.size}}
function dressPage(doc){
  const s=uiState(),d=doc.documentElement;if(s.theme){if(d.dataset.theme!==s.theme)d.dataset.theme=s.theme}else if(d.dataset.theme)delete d.dataset.theme;
  d.style.setProperty('--zoom',String(s.size));if(UI.kid)d.dataset.kid=UI.kid;else delete d.dataset.kid;
}
function dress(){dressPage(document);Object.values(W).forEach(w=>{try{if(w.frame&&w.frame.contentDocument)dressPage(w.frame.contentDocument)}catch(e){}})}
function setUI(p){Object.assign(UI,p);try{localStorage.setItem(UKEY,JSON.stringify(UI))}catch(e){}dress()}
new MutationObserver(()=>{const v=document.documentElement.dataset.theme||'';if(UI.theme==='auto'&&v!==HOST_THEME){HOST_THEME=v;dress()}}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
dress();

/* an exercise is on: on a phone the bars step aside */
function playing(on){
  let p=!!on;if(on===undefined)try{const f=W[ROUTE.r]&&W[ROUTE.r].frame;p=!!(f&&f.contentDocument.body.classList.contains('playing'))}catch(e){p=false}
  document.body.classList.toggle('playing',p);
}
function openWorld(w,v){const a=W[w].api;if(!a){toast('עוד רגע, נטען…');return}a.open(v);go('#/'+w)}

/* ---------- deleting a child, with a way back ----------
   The child leaves the list at once; the progress in both worlds is put back whole if the adult regrets it. */
function deleteKid(id){
  const k=R.kids[id];if(!k)return;
  const was={kid:JSON.parse(JSON.stringify(k)),at:R.order.indexOf(id),cur:R.cur,x:X.kids[id]?JSON.parse(JSON.stringify(X.kids[id])):null,w:{}};
  Object.keys(W).forEach(w=>{try{if(W[w].api.takeOut)was.w[w]=W[w].api.takeOut(id)}catch(e){}});
  removeKid(id);
  toast(`${was.kid.name} נמחק, עם כל ההתקדמות`,9000,['ביטול',()=>{
    R.removed=R.removed.filter(x=>x!==id);R.kids[id]=Object.assign(was.kid,{upd:Date.now()});
    R.order=R.order.filter(x=>x!==id&&!(R.kids[x].auto&&was.cur===id&&R.order.length===1));R.order.splice(Math.max(0,was.at),0,id);
    if(!R.order.includes(R.cur)||was.cur===id)R.cur=was.cur===id?id:R.order[0];
    Object.keys(R.kids).forEach(x=>{if(!R.order.includes(x))delete R.kids[x]});
    Object.keys(W).forEach(w=>{R.links[w][id]=1});
    if(was.x){X.kids[id]=was.x;saveX(id)}
    saveR();Object.keys(was.w).forEach(w=>{try{W[w].api.putBack(id,was.w[w])}catch(e){console.warn(e)}});
    notify();paint();toast(was.kid.name+' חזר לרשימה')}]);
}

/* ============================================================
   Search over everything: exercises, sounds, passages, tools and pages.
   No connection and no AI are needed; vowel points and end letters do not matter.
   ============================================================ */
const plain=s=>String(s||'').replace(/[\u0591-\u05C7]/g,'').replace(/[ךםןףץ]/g,c=>'כמנפצ'['ךםןףץ'.indexOf(c)]).replace(/["'׳״.,:;!?()־–-]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
let FIND={list:null,key:''};
function findList(){
  const sp=W.speak.api,rd=W.read.api,key=[!!sp,!!rd,TOOLS.length].join();if(FIND.list&&FIND.key===key)return FIND.list;
  const L=[],add=(t,d,ic,g,go,more)=>L.push({t,d,ic,g,go,a:plain(t),b:plain(d+' '+(more||''))});
  const page=(t,d,ic,h,more)=>add(t,d,ic,'g1',()=>go(h),more);
  page('תרגול היום','התוכנית של היום','⟦today⟧','#/today','להתחיל שיעורי בית');
  page('מסך לילד','תרגול בלי תפריטים, גם לילד שמתרגל לבד','⟦face⟧','#/hand','לבד עצמאי נעילה');
  page('התקדמות','גרפים, עדכונים ויעד','⟦trending_up⟧','#/progress','מעקב נתונים מצב');
  page('הילדים','להוסיף, לערוך או להחליף ילד','⟦group⟧','#/kids','תלמידים רשימה שם גיל');
  if(!IN_CLAUDE)page('גיבוי ושחזור','לשמור את ההתקדמות בקובץ','⟦save⟧','#/kids','קובץ מחשב אחר');
  page('הגדרות','מצב כהה, גודל האותיות, מקשים','⟦settings⟧','#/settings','צבע בהיר לילה עיצוב מקלדת');
  if(sp&&sp.catalog)try{const c=sp.catalog(),at=Object.fromEntries(c.areas.map(a=>[a.id,a.t]));
    c.areas.forEach(a=>add(a.t,'מדברים בקלות','⟦record_voice_over⟧','g1',()=>openWorld('speak',a.id),'דיבור'));
    Object.entries(c.modes).forEach(([a,ms])=>ms.forEach(m=>add(m.t,'תרגיל · '+(at[a]||''),'⟦play_arrow⟧','g1',()=>{sp.start(a,{mode:m.id});go('#/speak')},m.d)));
    c.sounds.forEach(s=>add('הצליל '+s.name,'היגוי','⟦graphic_eq⟧','g1',()=>{if(sp.sound)sp.sound(s.id);else sp.open('artic');go('#/speak')},'אות לתרגל להגיד '+(s.L||'')));
    [['homework','שיעורי בית'],['probe','סקירת צלילים'],['report','מעקב בדיבור']].forEach(([v,t])=>add(t,'מדברים בקלות','⟦assignment⟧','g1',()=>openWorld('speak',v),'למבוגר'));
  }catch(e){console.warn(e)}
  if(rd)try{
    Object.entries(rd.views||{}).forEach(([v,t])=>add(t,'קוראים בקלות','⟦menu_book⟧','g3',()=>openWorld('read',v),'קריאה'));
    if(!(rd.views||{}).guide)add('מדריך להורים','קוראים בקלות','⟦help⟧','g3',()=>openWorld('read','guide'),'עזרה הסבר');
    rd.passages().forEach(p=>add(p.title,'קטע קריאה'+(p.lvl?' · רמה '+p.lvl:''),'⟦auto_stories⟧','g3',()=>{if(rd.passage)rd.passage(p.id);else rd.open('fluency');go('#/read')},p.text));
  }catch(e){console.warn(e)}
  TOOLS.forEach(t=>add(t.t,t.d,t.ic,t.g,()=>go('#/ai/'+t.id),'כלי חכם ai'));
  FIND={list:L,key};return L;
}
function findFor(q){
  const w=plain(q).split(' ').filter(Boolean);if(!w.length)return [];
  return findList().map(x=>{let n=0;for(const k of w){
      const i=(' '+x.a).indexOf(' '+k);
      if(x.a===k)n+=12;else if(i===0)n+=9;else if(i>0)n+=7;else if(x.a.includes(k))n+=4;else if((' '+x.b).includes(' '+k))n+=2;else if(k.length>2&&x.b.includes(k))n+=1;else return null}
    return {x,n}}).filter(Boolean).sort((a,b)=>b.n-a.n).slice(0,9).map(r=>r.x);
}
const findHTML=()=>`<div class="find" role="search"><div class="find-b"><span aria-hidden="true">⟦search⟧</span><input type="search" id="fQ" placeholder="חיפוש תרגיל, צליל, קטע או כלי" aria-label="חיפוש בתוכנה" role="combobox" aria-expanded="false" aria-controls="fR" autocomplete="off" enterkeyhint="search"><button class="icb" id="fX" type="button" aria-label="ניקוי החיפוש" hidden>⟦close⟧</button><kbd id="fK">Ctrl K</kbd></div><div class="found" id="fR" role="listbox" aria-label="תוצאות" hidden></div></div>`;
const findBusy=()=>ROUTE.r==='home'&&!!$('#fQ')&&!!$('#fQ').value;
function findBind(){
  const q=$('#fQ'),box=$('#fR');let at=0,hits=[];
  const mark=()=>{$$('.fr',box).forEach((b,i)=>{b.setAttribute('aria-selected',String(i===at));if(i===at){b.scrollIntoView({block:'nearest'});q.setAttribute('aria-activedescendant',b.id)}})};
  const close=()=>{box.hidden=true;q.setAttribute('aria-expanded','false')};
  const pick=i=>{const x=hits[i];if(!x)return;q.value='';close();x.go()};
  const draw=()=>{
    const v=q.value.trim();$('#fX').hidden=!v;$('#fK').hidden=!!v;if(!v){close();return}
    hits=findFor(v);at=0;box.hidden=false;q.setAttribute('aria-expanded','true');
    box.innerHTML=hits.length?hits.map((x,i)=>`<button type="button" class="fr" role="option" id="fr${i}" tabindex="-1"><span class="tic ${x.g}" aria-hidden="true">${x.ic}</span><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></button>`).join('')
      :'<div class="fnone">לא נמצא. אפשר לנסות מילה אחרת, למשל שם של צליל או של תרגיל.</div>';
    $$('.fr',box).forEach((b,i)=>b.onclick=()=>pick(i));mark()};
  q.oninput=draw;q.onfocus=()=>{if(q.value.trim())draw()};
  q.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!hits.length)return;e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+hits.length)%hits.length;mark()}
    else if(e.key==='Enter'){e.preventDefault();pick(at)}else if(e.key==='Escape'){q.value='';draw();q.blur()}};
  $('#fX').onclick=()=>{q.value='';draw();q.focus()};
  $('.find').addEventListener('focusout',()=>later(()=>{if(!$('.find')||!$('.find').contains(document.activeElement))close()},150));
}
function findOpen(){if(UI.kid)return;if(ROUTE.r!=='home')go('#/');later(()=>{const q=$('#fQ');if(q){q.focus();q.select()}},ROUTE.r==='home'?0:60)}
/* keys that work everywhere, also while a world has the focus */
function hubKey(e){
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&(e.code==='KeyK')){e.preventDefault();findOpen();return true}
  return false;
}
document.addEventListener('keydown',e=>{if(hubKey(e))return;
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&!e.target.isContentEditable){e.preventDefault();findOpen()}});

/* ============================================================
   Settings
   ============================================================ */
function viewSettings(v){
  const row=(ic,t,d,x)=>`<div><span class="si" aria-hidden="true">${ic}</span><span class="sx"><b>${t}</b><span>${d}</span></span>${x}</div>`;
  const link=(ic,t,d,h)=>`<a href="${h}"><span class="si" aria-hidden="true">${ic}</span><span class="sx"><b>${t}</b><span>${d}</span></span><span class="go" aria-hidden="true">⟦arrow_back⟧</span></a>`;
  const segs=(id,l,cur)=>`<div class="seg" id="${id}" role="group">${l.map(([k,t])=>`<button type="button" data-k="${k}" aria-pressed="${String(k)===String(cur)}">${t}</button>`).join('')}</div>`;
  const keys=[['1 2 3','לבחור תשובה, או לסמן "נכון", "כמעט", "עוד לא"'],['H','לשמוע שוב (באות י)'],['Enter','להמשיך, או עוד סבב'],['Esc','לחזור מהתרגיל'],['Ctrl K','חיפוש, מכל מקום']];
  v.innerHTML=`<header class="vh"><h1>הגדרות</h1><p class="muted">נשמרות במכשיר הזה, לכל הילדים.</p></header>
    <div class="sets">
      ${row('⟦contrast⟧','צבעים','בהיר, כהה, או כמו שמוגדר במכשיר',segs('uT',[['auto','לפי המכשיר'],['light','⟦light_mode⟧ בהיר'],['dark','⟦dark_mode⟧ כהה']],UI.theme))}
      ${row('⟦format_size⟧','גודל התצוגה','מגדיל את הכול: כפתורים, תמונות ומילים',segs('uS',[[1,'רגיל'],[1.12,'גדול'],[1.25,'גדול מאוד']],UI.size))}
    </div>
    <div class="sets">
      ${link('⟦face⟧','מסך לילד','מסך נקי עם התרגול בלבד, גם לילד שמתרגל לבד','#/hand')}
      ${link('⟦group⟧','הילדים','שמות, גיל, ומה מחזקים','#/kids')}
      ${IN_CLAUDE?'':link('⟦save⟧','גיבוי ושחזור','לשמור את כל ההתקדמות בקובץ','#/kids/backup')+link('⟦key⟧','כלים חכמים',aiOk()?'המפתח מוגדר':'עוד לא הוגדר מפתח','#/ai/key')}
      <button type="button" class="setb" data-o="speak"><span class="si" aria-hidden="true">⟦record_voice_over⟧</span><span class="sx"><b>מדברים בקלות</b><span>כמה פריטים בתרגיל, מהירות הקול</span></span><span class="go" aria-hidden="true">⟦arrow_back⟧</span></button>
      <button type="button" class="setb" data-o="read"><span class="si" aria-hidden="true">⟦menu_book⟧</span><span class="sx"><b>קוראים בקלות</b><span>גופן, גודל וריווח של טקסט הקריאה, רקע הדף</span></span><span class="go" aria-hidden="true">⟦arrow_back⟧</span></button>
    </div>
    <div class="sets kbs"><div><h3>⟦keyboard⟧ מקשים במחשב</h3><dl class="keys">${keys.map(([k,d])=>`<dt>${k.split(' ').map(x=>`<kbd>${x}</kbd>`).join('')}</dt><dd>${d}</dd>`).join('')}</dl></div></div>
    ${DESK&&DESK.version?`<p class="small muted">גרסה ${esc(DESK.version)}</p>`:''}`;
  const bind=(id,f)=>$$('#'+id+' button').forEach(b=>b.onclick=()=>{$$('#'+id+' button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));f(b.dataset.k)});
  bind('uT',k=>setUI({theme:k}));bind('uS',k=>setUI({size:Number(k)}));
  $$('.setb').forEach(b=>b.onclick=()=>{const w=b.dataset.o,a=W[w].api;if(!a)return;if(a.settings)a.settings();else a.open(w==='speak'?'kids':'home');go('#/'+w)});
}
