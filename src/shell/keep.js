
/* ============================================================
   Keeping the progress safe: everything lives in this one device.
   - a save that fails (the storage is full or blocked) is told to the adult, and the backup includes what was not saved;
   - a reminder to keep a backup file, after some days of practice since the last one;
   - the browser is asked not to clear the progress;
   - the program open in two windows: the older one does not write over the newer.
   All of it is for a program that saves in the device; inside Claude the progress is saved in the account.
   ============================================================ */
const RKEY='hub-rev-v1',BKEY='hub-backup-v1',KEEP={rev:null,lost:{},day:'',told:0};
const keptRev=()=>{try{return localStorage.getItem(RKEY)}catch(e){return null}};
/* every save goes through here, also from the worlds (HUB.keep) */
function keep(k,v){
  try{localStorage.setItem(k,v)}catch(e){KEEP.lost[k]=v;keepBad();return false}
  if(k in KEEP.lost){delete KEEP.lost[k];if(!keepLost())keepPaint()}
  const r=Date.now().toString(36)+Math.random().toString(36).slice(2,7);try{localStorage.setItem(RKEY,r);KEEP.rev=r}catch(e){}
  return true;
}
const keepLost=()=>!IN_CLAUDE&&Object.keys(KEEP.lost).length>0;
const keepPaint=()=>{if(ROUTE.r==='home'||(ROUTE.r==='kids'&&!ROUTE.sub))later(()=>paint(),0)};
function keepBad(){
  if(IN_CLAUDE)return;if(!UI.kid&&Date.now()-KEEP.told>6e4){KEEP.told=Date.now();toast('שימו לב: ההתקדמות לא נשמרת. בדף הבית מוסבר מה לעשות.',6000)}
  keepPaint();
}
/* days of practice of all the children, after the given day */
function practiceDays(after){
  const days=new Set();R.order.forEach(id=>{const D=data(id);((D.s&&D.s.sessions)||[]).forEach(s=>s.d>after&&days.add(id+s.d));Object.keys((D.r&&D.r.days)||{}).forEach(d=>d>after&&days.add(id+d))});return days.size;
}
const bkInfo=()=>{try{return JSON.parse(localStorage.getItem(BKEY))||{}}catch(e){return {}}};
function bkMark(p){try{localStorage.setItem(BKEY,JSON.stringify(Object.assign(bkInfo(),p)))}catch(e){}}
function bkWhen(){
  const b=bkInfo();if(!b.at)return 'עוד לא נשמר גיבוי.';const n=dayDiff(b.at,dkey());
  return 'הגיבוי האחרון: '+(n<=0?'היום':n===1?'אתמול':n===2?'לפני יומיים':`לפני ${n} ימים`)+` (${dshort(b.at)}).`;
}
/* the backup file was saved, or the person closed the window that asks where */
function bkDone(ok){
  if(!ok){toast('הגיבוי לא נשמר.',3000);return}const pw=backupSave.pw;
  toast(pw?'הגיבוי הנעול נשמר. בלי הסיסמה אי אפשר לפתוח אותו.':DESK?'הגיבוי נשמר':'הגיבוי נשמר בתיקיית ההורדות',pw?4500:3500);
  bkMark({at:dkey(),later:''});keepAsk(true);if($('#bkWhen'))$('#bkWhen').textContent=bkWhen();if($('#keepC')&&!keepLost())$('#keepC').remove();
}
const BK_DAYS=8,BK_SNOOZE=14;
function bkDue(){
  if(IN_CLAUDE||UI.kid||!W.speak.api||!W.read.api)return 0;const b=bkInfo(),t=dkey();
  if(b.later&&dayDiff(b.later,t)<BK_SNOOZE)return 0;const n=practiceDays(b.at||'');return n>=BK_DAYS?n:0;
}
/* the card at the top of the home page: a warning, or a reminder */
function keepHTML(){
  if(keepLost())return `<section class="card stack keepc bad" id="keepC" role="alert"><h2>⟦save⟧ ההתקדמות לא נשמרת</h2><p style="margin:0">${DESK?'אין מקום פנוי במחשב, או שהתוכנה אינה יכולה לכתוב בו.':'האחסון של הדפדפן מלא או חסום. זה קורה גם בגלישה פרטית.'} שמרו עכשיו גיבוי לקובץ: הוא כולל גם את מה שלא נשמר. אחר כך פנו מקום במכשיר, פתחו את התוכנה מחדש ושחזרו מהקובץ.</p>
    <div class="row"><button class="btn pri" id="kpSave" type="button">⟦save⟧ שמירת גיבוי לקובץ</button><button class="btn" id="kpTry" type="button">לנסות שוב לשמור</button></div></section>`;
  const n=bkDue();if(!n)return '';
  return `<section class="card stack keepc" id="keepC"><h2>⟦save⟧ כדאי לשמור גיבוי</h2><p class="muted" style="margin:0">${bkInfo().at?`מאז הגיבוי האחרון נוספו ${n} ימי תרגול.`:`כבר ${n} ימי תרגול שמורים כאן.`} הם נמצאים רק במכשיר הזה. קובץ גיבוי שומר עליהם גם אם המכשיר מתקלקל או מתנקה.</p>
    <div class="row"><button class="btn pri" id="kpSave" type="button">שמירת גיבוי לקובץ</button><a class="btn" href="#/kids/backup">גיבוי עם סיסמה</a><button class="btn" id="kpX" type="button">לא עכשיו</button></div></section>`;
}
function keepBind(){
  if($('#kpSave'))$('#kpSave').onclick=()=>backupSave();
  if($('#kpX'))$('#kpX').onclick=()=>{bkMark({later:dkey()});$('#keepC').remove()};
  if($('#kpTry'))$('#kpTry').onclick=()=>{Object.entries(KEEP.lost).forEach(([k,v])=>keep(k,v));toast(keepLost()?'עדיין אין מקום לשמור.':'נשמר. הכול בסדר.',3500);paint()};
}
/* browsers may clear a site that was not opened for a while; after real practice they are asked not to (Firefox asks the person, so there only with a backup) */
function keepAsk(click){
  if(IN_CLAUDE||DESK||!navigator.storage||!navigator.storage.persist)return;if(!click&&(/Firefox/.test(navigator.userAgent)||practiceDays('')<3))return;
  navigator.storage.persist().catch(()=>{});
}
/* back to this window: a new day has a new plan, and progress saved meanwhile in another window is loaded instead of being written over */
function keepFresh(){
  if(document.hidden)return;const world=!!W[ROUTE.r];
  if(KEEP.day&&KEEP.day!==dkey()&&!world){KEEP.day=dkey();paint()}
  if(IN_CLAUDE||keepLost()||(keptRev()||'')===(KEEP.rev||''))return;
  if(['home','kids','progress','settings','hand','kid','today'].includes(ROUTE.r)&&!ROUTE.sub){location.reload();return}
  if($('#other'))return;const b=document.createElement('div');b.id='other';b.className='otherw';b.setAttribute('role','alert');
  b.innerHTML='<span>התוכנה פתוחה גם בחלון אחר, ושם נשמר תרגול חדש.</span><button class="btn sm pri" type="button">לטעון אותו</button>';b.querySelector('button').onclick=()=>location.reload();document.body.appendChild(b);
}
function initKeep(){
  KEEP.rev=keptRev();KEEP.day=dkey();document.addEventListener('visibilitychange',keepFresh);addEventListener('pageshow',e=>{if(e.persisted)keepFresh()});
  if(!DESK)addEventListener('beforeunload',e=>{if(keepLost())e.preventDefault()});
  later(()=>{if(W.speak.api&&W.read.api)keepAsk(false)},6000);
}
HUB.keep=keep;
