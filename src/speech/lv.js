/* ============================================================
   Levels that change by themselves.
   An exercise that has steps of difficulty is listed in LADDER (area:mode, then the name of each level, easy to hard).
   While the child works, right answers in a row lead one level up, and two misses close together lead one level down,
   so the exercise stays hard enough to learn from and easy enough to succeed in. The level is kept in S.x.lv.
   The adult can set it by hand; homework can hold it still (opt.fix).
   ============================================================ */
const LADDER={
 'listen:pick':['שתי תמונות','ארבע תמונות','המילה בתוך משפט','משפט וארבע תמונות'],
 'words:point':['שלוש תמונות','ארבע תמונות','שש תמונות מאותה קבוצה','לפי הסבר, בלי המילה'],
 'words:cat':['מה שייך לקבוצה','מה לא שייך','דברים קרובים','מה משותף לכולם'],
 'words:opp':['שתי תשובות','שלוש תשובות','ארבע תשובות'],
 'words:syn':['שתי תשובות','שלוש תשובות','ארבע תשובות'],
 'understand:concepts':['גודל, צבע, הרבה ומעט','סדר ומקום','שתי תכונות יחד','משפטים עם "לא", ושלוש תכונות'],
 'understand:dir':['צעד אחד','שני צעדים','שלושה צעדים','לפני ואחרי'],
 'understand:wh':['מי? מה?','איפה? לאן?','מתי? למה?'],
 'grammar:plural':['לפי הכלל','מילים מיוחדות'],
 'grammar:order':['שלוש מילים','ארבע מילים','חמש מילים ויותר'],
 'grammar:tense':['שתי תשובות','שלוש תשובות'],
 'grammar:poss':['שתי תשובות','שלוש תשובות'],
 'story:seq':['שלוש תמונות','ארבע תמונות','חמש תמונות']
};
const lvMax=k=>(LADDER[k]||[]).length;
const lvFit=(k,n)=>Math.max(1,Math.min(lvMax(k),Math.round(Number(n))||1));
const lvOf=(k,st)=>lvFit(k,(((st||S).x||{}).lv||{})[k]);
function lvSet(k,n){const X=S.x||(S.x={});(X.lv||(X.lv={}))[k]=lvFit(k,n);save()}
/* a level the adult chose for a homework task; "lv" is how directions kept it before */
const lvFixed=(act,o)=>lvMax(act+':'+o.mode)?Number(o.fix)||(act==='understand'&&o.mode==='dir'?Number(o.lv)||0:0):0;
const lvLabel=(act,o)=>{const n=lvFixed(act,o),k=act+':'+o.mode;return n?' · '+LADDER[k][lvFit(k,n)-1]:''};
/* The ladder of one round. n: the level now; mark(right the first time): moves it.
   up: how many right answers in a row lead up. The first time ever, two are enough until the first miss: this finds the child's place fast. */
function ladder(act,o,up=4){
  const k=act+':'+o.mode,fix=lvFixed(act,o),known=!!(((S.x||{}).lv||{})[k]);let run=0,last=[],missed=false;
  const L={k,n:fix?lvFit(k,fix):lvOf(k),mark(ok){
    if(fix)return;ok=!!ok;run=ok?run+1:0;last.push(ok);if(last.length>up)last.shift();if(!ok)missed=true;
    const need=known||missed?up:Math.min(2,up),to=lvFit(k,run>=need?L.n+1:last.filter(x=>!x).length>=2?L.n-1:L.n);
    if(to!==L.n){run=0;last=[];L.n=RUN.lv.to=to}
    if(((S.x||{}).lv||{})[k]!==L.n)lvSet(k,L.n)}};
  RUN.lv=fix?null:{k,from:L.n,to:L.n};
  return L;
}
/* the next item for a level, the least met first; sets(level) gives the items of that level */
function lvPool(key,sets){const q={};return n=>{const l=q[n]||(q[n]=freshList(key,sets(n))),x=l.shift();l.push(x);return x}}
/* for the adult, at the end of a round */
function lvNote(){const v=RUN.lv;if(!v||v.to===v.from)return '';const nm=LADDER[v.k][v.to-1];
  return v.to>v.from?`<p class="note">⟦trending_up⟧ הרמה עלתה לבד, כי זה הלך טוב. עכשיו: <b>${nm}</b>.</p>`
    :`<p class="muted">הרמה ירדה קצת, כדי שיהיה בהצלחה. עכשיו: ${nm}. היא תעלה שוב לבד.</p>`}
/* the levels of an exercise, for its card: numbers to touch, and what the chosen one means */
const lvChips=k=>!lvMax(k)?'':`<div class="lvr" data-lvk="${k}"><span class="small muted">רמה</span>${LADDER[k].map((x,j)=>`<button type="button" class="lvn" data-l="${j+1}" aria-pressed="${j+1===lvOf(k)}" aria-label="רמה ${j+1}: ${esc(x)}">${j+1}</button>`).join('')}<span class="small" data-ln>${esc(LADDER[k][lvOf(k)-1])}</span></div>`;
function lvBind(root){$$('[data-lvk]',root).forEach(b=>b.onclick=e=>{const c=e.target.closest('[data-l]');if(!c)return;const k=b.dataset.lvk;lvSet(k,c.dataset.l);
  $$('[data-l]',b).forEach(x=>x.setAttribute('aria-pressed',x===c));$('[data-ln]',b).textContent=LADDER[k][lvOf(k)-1]})}
/* text without its points, for looking at the letters only */
const bare=t=>String(t).replace(/[\u0591-\u05C7]/g,'');
