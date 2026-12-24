
/* ============================================================
   18. One page for the speech therapist: a map of the sounds, what was practised, what changed, and questions.
   No AI here: only what the adult marked.
   ============================================================ */
const PG_ST={ok:['✓','יציב'],on:['◐','בתרגול'],no:['✗','עוד לא'],un:['·','לא נבדק']};
/* where a sound stands. Practice marked after the sound check counts more than the check itself */
function soundState(id,name,D){
  const a=((D.s&&D.s.artic)||[]).find(x=>x.sound===name),pr=D.s&&D.s.probe,r=(pr&&pr.r&&pr.r[id])||null,h=(a&&a.h)||[],late=pr?h.filter(x=>x.d>=pr.d):h;
  const top=h.filter(x=>x.l>=6).slice(-2),sure=top.length===2&&top.every(x=>x.p>=80),seen=r?r.filter(x=>x!=null):[];
  let s='un';
  if(sure)s='ok';else if(late.length)s='on';else if(seen.length)s=seen.every(x=>x===1)?'ok':h.length?'on':'no';else if(h.length)s='on';
  return {id,name,s,sure,lvl:a?a.lvl:0,h,pos:sure?null:r};
}
const pgAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const pgShow=d=>d.split('-').reverse().map(Number).join('.');
const PG={days:28,note:'',kid:null};
function pageData(days){
  const D=data(),from=days?pgAgo(days):'0000',list=((D.s&&D.s.sounds)||[]).map(x=>soundState(x.id,x.name,D));
  const ses=((D.s&&D.s.sessions)||[]).filter(x=>x.d>=from),mean=a=>a.length?Math.round(a.reduce((s,x)=>s+x,0)/a.length):null,areas={};
  ses.forEach(x=>{const a=areas[x.area]=areas[x.area]||{n:0,ps:[]};a.n++;if(x.t)a.ps.push(x.p)});
  const rows=Object.entries(areas).map(([t,a])=>{const h=Math.floor(a.ps.length/2);return {t,n:a.n,all:mean(a.ps),was:h>=2?mean(a.ps.slice(0,h)):null,now:h>=2?mean(a.ps.slice(-h)):null}}).sort((x,y)=>y.n-x.n);
  const levels=W.speak.api?W.speak.api.catalog().levels:[];
  const moves=list.map(x=>{const h=x.h.filter(y=>y.d>=from);if(!h.length)return null;const a=h[0],b=h[h.length-1];return {name:x.name,n:h.length,l0:a.l,p0:a.p,l1:b.l,p1:b.p}}).filter(Boolean);
  const hear=((D.s&&D.s.hear)||[]).filter(x=>x.d>=from);
  const flu=((D.r&&D.r.flu)||[]).map(f=>({t:f.title,r:(f.recs||[]).filter(r=>r.d>=from)})).filter(f=>f.r.length).sort((a,b)=>a.r[a.r.length-1].d<b.r[b.r.length-1].d?1:-1).slice(0,3);
  const C=errCounts({s:{errs:((D.s&&D.s.errs)||[]).filter(e=>e.d>=from)},r:{errs:[]}});
  return {list,ses,rows,moves,levels,lv:(D.s&&D.s.lv)||[],flu,heard:hear.reduce((s,x)=>s+x.n,0),same:hear.reduce((s,x)=>s+x.same,0),errs:(C.speak||[]).filter(e=>e.n>=2).slice(0,5),
    dates:new Set(ses.map(x=>x.d)).size,probe:D.s&&D.s.probe?D.s.probe.d:null};
}
function pageHTML(P){
  const k=curKid(),lt=n=>{const L=P.levels.find(x=>x.n===n);return L?esc(L.t):''},where=['התחלה','אמצע','סוף'];
  const who=[k?k.name:'',k&&k.age?'גיל '+k.age:'',k&&k.grade?'כיתה '+k.grade:''].filter(Boolean).map(esc).join(' · ');
  const span=PG.days===28?'ארבעת השבועות האחרונים, עד':PG.days?'שלושת החודשים האחרונים, עד':'כל התקופה, עד';
  const cell=x=>`<div class="sm ${x.s}"><b class="hw">${esc(x.name)}</b><span>${PG_ST[x.s].join(' ')}</span>${x.pos?`<small>${x.pos.map((v,i)=>v==null?'':`<i>${where[i]} ${v===1?'⟦check⟧':'✗'}</i>`).filter(Boolean).join(' · ')}</small>`:''}${x.sure?'<small>לפי התרגול</small>':x.lvl&&x.s==='on'?`<small>${lt(x.lvl)}</small>`:''}</div>`;
  const map=P.list.length?`<div class="smap">${P.list.map(cell).join('')}</div>
     <p class="small muted">⟦check⟧ יציב: כל מה שנבדק נאמר נכון, או שני סבבים אחרונים במשפטים עם 80% ומעלה. ◐ בתרגול. ✗ עוד לא: היתה טעות בסקירה, ועוד לא תורגל. ${P.probe?'סקירת הצלילים האחרונה: '+pgShow(P.probe)+'.':'עוד לא נעשתה סקירת צלילים.'}</p>`:'<p>עוד אין נתונים על צלילים.</p>';
  const done=P.ses.length?`<p>${P.ses.length===1?'תרגול אחד':P.ses.length+' תרגולים'}${P.dates===1?', ביום אחד':` ב־${P.dates} ימים`}.</p><div style="overflow-x:auto"><table><thead><tr><th>תחום</th><th>תרגולים</th><th>דיוק</th><th>בהתחלה</th><th>עכשיו</th></tr></thead><tbody>${P.rows.slice(0,8).map(r=>`<tr><td>${esc(r.t)}</td><td>${r.n}</td><td>${r.all==null?'—':r.all+'%'}</td><td>${r.was==null?'—':r.was+'%'}</td><td>${r.now==null?'—':r.now+'%'}</td></tr>`).join('')}</tbody></table></div>`:'<p>לא נרשמו תרגולי דיבור בתקופה הזאת.</p>';
  const moved=P.moves.slice(0,6).map(m=>`<li><b class="hw">${esc(m.name)}</b>: ${m.n===1?`סבב אחד. ${lt(m.l0)}, ${m.p0}%`:`בהתחלה ${lt(m.l0)}, ${m.p0}%. עכשיו ${lt(m.l1)}, ${m.p1}%. סך הכל ${m.n} סבבים`}</li>`);
  const more=[...P.errs.map(e=>`<li>טעות שחזרה ${e.n} פעמים: במקום <b class="hw">${esc(e.t)}</b> נבחר <b class="hw">${esc(e.g)}</b></li>`),
    ...(P.heard?[`<li>שמיעה עצמית: ב־${P.same} מתוך ${P.heard} מילים הילד שפט את עצמו כמו המבוגר.</li>`]:[]),
    ...P.flu.map(f=>{const a=f.r[0],b=f.r[f.r.length-1];return `<li>קריאת "${esc(f.t)}": ${f.r.length===1?`${b.w} מילים נכונות לדקה, דיוק ${b.a}%`:`בהתחלה ${a.w} מילים נכונות לדקה ודיוק ${a.a}%, עכשיו ${b.w} ודיוק ${b.a}%`}</li>`})];
  return `<div class="slp"><h1>דף לקלינאי התקשורת</h1><p class="muted">${who} · ${span} ${pgShow(pgAgo(0))}</p>
   <h2>מפת הצלילים</h2>${map}<h2>מה תרגלנו בדיבור</h2>${done}
   ${moved.length?`<h2>מה השתנה בהיגוי</h2><ul>${moved.join('')}</ul>`:''}${P.lv.length?`<h2>הרמה היום בתרגילי השפה</h2><ul>${P.lv.map(l=>`<li>${esc(l.t)}: רמה ${l.n} מתוך ${l.of} (${esc(l.name)})</li>`).join('')}</ul>`:''}${more.length?`<h2>עוד דברים שראינו</h2><ul>${more.join('')}</ul>`:''}
   ${PG.note.trim()?`<h2>מה חשוב לנו לספר או לשאול</h2><p style="white-space:pre-wrap">${esc(PG.note.trim())}</p>`:''}
   <h2>הערות הקלינאי</h2><div class="lines"><i></i><i></i><i></i></div>
   <p class="small muted">לפי הסימון של המבוגר בתרגול בבית, בתוכנה "מדברים בקלות · קוראים בקלות". זה סיכום תרגול, לא אבחון.</p></div>`;
}
const PG_CSS=`.slp .smap{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px}
  .slp .sm{border:2px solid #bbb;border-radius:10px;padding:5px 6px;text-align:center;line-height:1.35;break-inside:avoid;color:#16201d;background:#fff}
  .slp .sm b{display:block;font-size:20px}.slp .sm i{font-style:normal;white-space:nowrap}.slp .sm span,.slp .sm small{display:block;font-size:12px}
  .slp .sm.ok{border-color:#2f8f5b;background:#e8f6ee}.slp .sm.on{border-color:#c98a10;background:#fdf3dc}.slp .sm.no{border-color:#c0492f;background:#fbe9e4}.slp .sm.un{border-style:dashed}
  .slp table{border-collapse:collapse;width:100%}.slp td,.slp th{border:1px solid #bbb;padding:5px 8px;text-align:start}
  .slp ul{margin:0;padding-inline-start:22px}.slp .lines i{display:block;border-bottom:1px solid #999;height:26px}.slp p{margin:4px 0}`;
const PG_PRINT='@page{margin:11mm}body{font-size:13px;line-height:1.45}h1{font-size:22px}h2{font-size:15px;margin:10px 0 5px}.slp td,.slp th{padding:3px 6px}.slp .sm{-webkit-print-color-adjust:exact;print-color-adjust:exact}';
/* the same page as plain text, for a message */
function pageText(P){
  const box=el('div'),out=[];box.innerHTML=pageHTML(P);const join=(x,s)=>[...x.children].map(c=>c.textContent.trim()).join(s);
  $$('h1,h2,p,li,tbody tr,.sm',box).forEach(x=>{if(x.matches('h2'))out.push('');out.push(x.matches('tr')?join(x,' | '):x.matches('.sm')?join(x,' '):x.textContent.trim())});
  return out.join('\n');
}
function tabPage(t){
  if(PG.kid!==R.cur){PG.kid=R.cur;PG.note=''}
  if(!W.speak.api||!W.read.api){t.innerHTML='<div class="card think"><span class="spin"></span> טוען את הנתונים…</div>';later(()=>{if(t.isConnected)tabPage(t)},600);return}
  t.innerHTML=`<style>${PG_CSS}.slp h2{margin:16px 0 8px}</style><div class="card stack"><h2>דף לקלינאי התקשורת</h2><p class="muted" style="margin:0">דף אחד לקחת לפגישה: אילו צלילים כבר יציבים, מה תרגלתם ומה השתנה. הכל לפי מה שסימנתם, בלי AI.</p>
    <div class="field"><span class="label">התקופה</span>${seg('pgD',[['28','ארבעה שבועות'],['91','שלושה חודשים'],['0','הכל']],String(PG.days))}</div>
    <label class="field"><span class="label">מה חשוב לכם לספר או לשאול (לא חובה)</span><textarea id="pgN" rows="2" maxlength="600" placeholder="למשל: הצליל ר יוצא טוב במילים, אבל לא בשיחה."></textarea></label>
    <div class="row"><button class="btn pri lg" id="pgP" type="button">⟦print⟧ הדפסה</button><button class="btn" id="pgC" type="button">⟦content_copy⟧ העתקת הטקסט</button><button class="btn" id="pgS" type="button">⟦search⟧ לסקירת הצלילים</button></div></div><div class="card" id="pgV" style="margin-top:18px;min-width:0"></div>`;
  let P=pageData(PG.days);const show=()=>{$('#pgV').innerHTML=pageHTML(P)};show();
  $('#pgN').value=PG.note;$('#pgN').oninput=e=>{PG.note=e.target.value;show()};
  bindSeg('pgD',v=>{PG.days=Number(v);P=pageData(PG.days);show()});
  $('#pgP').onclick=()=>printPage('דף לקלינאי התקשורת',pageHTML(P),PG_CSS+PG_PRINT);
  $('#pgC').onclick=()=>copy(pageText(P));
  $('#pgS').onclick=()=>{W.speak.api.open('probe');go('#/speak')};
}
TOOLS.splice(TOOLS.findIndex(x=>x.id==='letter'),0,{id:'page',grp:'know',g:'g6',ic:'⟦map⟧',t:'דף לקלינאי התקשורת',d:'מפת הצלילים של הילד, מה תרגלתם ומה השתנה, בדף אחד להדפסה לפני הפגישה.'});
NO_AI_OK.add('page');TABFN.page=tabPage;
