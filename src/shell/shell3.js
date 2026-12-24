
/* ============================================================
   Advanced AI tools (third round): photos, conversation, memory, the class
   ============================================================ */
const TOOL_GROUPS=[['make','⟦wand_stars⟧ יוצרים תרגול'],['practice','⟦target⟧ מתרגלים עם AI'],['know','⟦analytics⟧ מכירים את הילד'],['aids','⟦handyman⟧ עזרים ותקשורת']];
Object.assign(TOOLS.find(t=>t.id==='gen'),{grp:'make'});
Object.assign(TOOLS.find(t=>t.id==='retell'),{grp:'practice'});
Object.assign(TOOLS.find(t=>t.id==='free'),{grp:'practice'});
['plan','errors','letter'].forEach(id=>TOOLS.find(t=>t.id===id).grp='know');
Object.assign(TOOLS.find(t=>t.id==='chat'),{grp:'aids'});
TOOLS.push(
  {id:'photo',grp:'make',g:'g2',ic:'⟦photo_camera⟧',t:'מתמונה לתרגול',d:'מצלמים דף מספר, מחברת, חפצים בבית או תמונה, וה-AI הופך את זה לתרגול.'},
  {id:'cheder',grp:'make',g:'g7',ic:'⟦history_edu⟧',t:'מה למדנו בחדר',d:'מדביקים את הפסוק או השורות שנלמדו, ומקבלים מילים קשות, מילים בארמית ושאלות על הטקסט.'},
  {id:'social',grp:'make',g:'g3',ic:'⟦handshake⟧',t:'סיפור חברתי',d:'ספרון קצר שמכין את הילד למצב חדש או קשה: תור, אורחים, יום ראשון בחדר.'},
  {id:'booklet',grp:'make',g:'g4',ic:'⟦print⟧',t:'חוברת שבועית',d:'דפים להדפסה לשבוע: קטע קריאה, מילים לצליל, שאלות, ומה התקדם השבוע.'},
  {id:'coach',grp:'practice',g:'g1',ic:'⟦explore⟧',t:'מאמן חכם',d:'אימון דיבור שמתאים את עצמו: קל יותר אחרי טעויות, קשה יותר אחרי הצלחה, ועוצר כשהילד מתעייף.'},
  {id:'friend',grp:'practice',g:'g6',ic:'⟦forum⟧',t:'חבר לשיחה',d:'דמות של בעל חיים מדברת עם הילד בקול, שואלת ומקשיבה, ומחזקת משפטים ארוכים ונכונים.'},
  {id:'together',grp:'practice',g:'g5',ic:'⟦auto_stories⟧',t:'בונים סיפור ביחד',d:'הילד וה-AI ממציאים סיפור, משפט אחרי משפט. בסוף הוא נהיה קטע קריאה וספרון.'},
  {id:'companion',grp:'practice',g:'g2',ic:'⟦hearing⟧',t:'מלווה קריאה',d:'הילד קורא בקול, התוכנה עוקבת אחרי המילים, מחשבת מהירות ודיוק, והמבוגר מאשר.'},
  {id:'profile',grp:'know',g:'g4',ic:'⟦extension⟧',t:'הפרופיל של הילד',d:'חוזקות, מטרות ותחומי עניין. כל הכלים החכמים משתמשים בו כדי להתאים את התוכן.'},
  {id:'ask',grp:'know',g:'g1',ic:'⟦trending_up⟧',t:'שאלו את הנתונים',d:'שואלים במילים פשוטות, למשל "האם הקריאה השתפרה החודש?", ומקבלים תשובה וגרף.'},
  {id:'aac',grp:'aids',g:'g6',ic:'⟦grid_view⟧',t:'לוח תקשורת',d:'לוח תמונות: הילד לוחץ, והתוכנה אומרת בקול. אפשר לבנות משפט ולהכין לוחות חדשים.'},
  {id:'class',grp:'aids',g:'g5',ic:'⟦group⟧',t:'מצב הכיתה',d:'למלמד ולמורה: כל הילדים בטבלה אחת, וה-AI מציע קבוצות עבודה לפי הצורך.'}
);
const NO_AI_OK=new Set(['key','retell','errors','free','companion','aac','profile','class','coach']);
const TABFN={gen:tabGen,retell:tabRetell,chat:tabChat,plan:tabPlan,key:tabKey,errors:tabErrors,free:tabFree,letter:tabLetter,
  photo:tabPhoto,cheder:tabCheder,social:tabSocial,booklet:tabBooklet,coach:tabCoach,friend:tabFriend,together:tabTogether,
  companion:tabCompanion,profile:tabProfile,ask:tabAsk,aac:tabAAC,class:tabClass};

/* ---------- small helpers ---------- */
const kidName=()=>{const k=curKid();return k?k.name:'הילד'};
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
function btnIn(host,label,cls,fn){const x=el('button','btn '+(cls||''),label);x.type='button';x.onclick=fn;host.appendChild(x);return x}
const QS=r=>(r||[]).filter(q=>q&&q.q&&Array.isArray(q.options)&&q.options.length>1).slice(0,6).map(q=>({q:String(q.q),options:q.options.map(String).slice(0,4),answer:Math.max(0,Math.min(q.options.length-1,Number(q.answer)||0))}));
const toReadQ=qs=>(qs||[]).map(q=>({t:q.q,o:[q.options[q.answer],...q.options.filter((_,j)=>j!==q.answer)]}));
function qList(host,qs){if(!qs||!qs.length)return;host.appendChild(el('h3',null,'שאלות'));const ol=el('ol','qs hw');
  qs.forEach(q=>{const li=el('li',null,q.q),sp=el('span');q.options.forEach((o,j)=>{const x=el(j===q.answer?'b':'span',j===q.answer?'ok':'',(j?' · ':'')+o+(j===q.answer?' ✓':''));sp.appendChild(x)});li.appendChild(sp);ol.appendChild(li)});host.appendChild(ol)}
const think=(box,t)=>{box.innerHTML='<div class="card think"><span class="spin"></span> <span></span></div>';$('.think span:last-child',box).textContent=t};
const sayIt=t=>{const sp=W.speak.api;if(sp)return sp.say(t);return Promise.resolve()};
const hush2=()=>{try{W.speak.api&&W.speak.api.hush&&W.speak.api.hush()}catch(e){}};
/* print a page of our own, with the program's fonts */
function printPage(title,body,extraCss){
  const w=window.open('','_blank');if(!w){toast('הדפדפן חסם חלון חדש. אפשר לאשר חלונות קופצים ולנסות שוב.',4000);return}
  const fonts=$$('link[rel="stylesheet"]').map(l=>`<link rel="stylesheet" href="${esc(l.href)}">`).join('');
  w.document.write(`<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>${esc(title)}</title>${fonts}<style>
    @page{size:A4;margin:16mm}body{font-family:'Google Sans','Noto Sans Hebrew',sans-serif;color:#111;line-height:1.6;margin:0}
    h1{font-family:'Google Sans',sans-serif;font-weight:500;font-size:26px;margin:0 0 6px}h2{font-family:'Google Sans',sans-serif;font-weight:500;font-size:19px;margin:18px 0 8px;border-bottom:2px solid #ddd;padding-bottom:4px}
    .hw{font-family:'Noto Serif Hebrew','Alef',serif}.big{font-size:22px;line-height:2.1}.muted{color:#555}.small{font-size:13px}
    .pg{page-break-after:always}.pg:last-child{page-break-after:auto}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
    .cell{border:2px solid #ccc;border-radius:12px;padding:10px;text-align:center}.cell .e{font-size:40px;line-height:1.2}.cell b{display:block;font-size:20px}
    table{border-collapse:collapse;width:100%}td,th{border:1px solid #bbb;padding:6px 8px;text-align:start}ol li{margin-bottom:8px}
    ${extraCss||''}</style></head><body>${body}<script>setTimeout(()=>{print()},600)<\/script></body></html>`);
  w.document.close();
}

/* ---------- pictures: made smaller here before the AI sees them ---------- */
function fileData(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f)})}
async function shrink(file,max,q){
  const src=await fileData(file);
  const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej({code:'bad_image'});i.src=src});
  const s=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),w=Math.max(1,Math.round(img.naturalWidth*s)),h=Math.max(1,Math.round(img.naturalHeight*s));
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(img,0,0,w,h);
  const data=c.toDataURL('image/jpeg',q||.85),b64=data.slice(data.indexOf(',')+1);
  const bin=atob(b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
  return {data,b64,blob:new Blob([u],{type:'image/jpeg'}),w,h};
}
function pickPhotos(o,cb){
  const inp=el('input');inp.type='file';inp.accept='image/*';if(o.multiple)inp.multiple=true;inp.hidden=true;document.body.appendChild(inp);
  inp.onchange=async()=>{const fs=[...inp.files].slice(0,o.max||1);inp.remove();if(!fs.length)return;
    try{const out=[];for(const f of fs)out.push({ai:await shrink(f,o.size||1568,.85),thumb:o.thumb?await shrink(f,o.thumb,.72):null});cb(out)}
    catch(e){toast('לא הצלחתי לפתוח את התמונה. אפשר לנסות תמונה אחרת.',3500)}};
  inp.click();
}

/* ============================================================
   1-4. From a photo: a page, a notebook, things at home, describing a picture
   ============================================================ */
const PH={mode:'page',imgs:[],out:null,target:'',said:''};
const PHOTO_MODES=[['page','⟦menu_book⟧ דף מספר'],['notebook','⟦edit⟧ מחברת'],['things','⟦toys⟧ חפצים בבית'],['describe','⟦image⟧ תיאור תמונה']];
const PHOTO_HELP={
  page:'מצלמים דף מספר, מדף עבודה או מהלוח. ה-AI מעתיק את הטקסט עם ניקוד, מסמן מילים קשות ומכין שאלות. אחר כך קוראים אותו ב"קוראים בקלות" או עם מלווה הקריאה.',
  notebook:'מצלמים דף ממחברת או מהכתבה. ה-AI קורא את כתב היד, משווה למה שהיה צריך לכתוב, ומסמן את סוגי הטעויות. כתב יד של ילד לא תמיד ברור: כדאי לעבור על התוצאה ולתקן לפני ששומרים.',
  things:'מצלמים 3 עד 8 חפצים בבית (כוס, נעליים, כדור). ה-AI נותן לכל אחד שם עם ניקוד, והתמונות של הבית נהיות כרטיסים לתרגול: "מה זה?" ו"איפה…?". צלמו רק חפצים, בלי אנשים. התמונות נשמרות רק במכשיר הזה.',
  describe:'מצלמים תמונה מספר או ציור. הילד מתאר מה הוא רואה (בקול או שמקלידים), וה-AI בודק מה הוא הזכיר, מה החסיר, ונותן דוגמה לתיאור עשיר יותר.'
};
const PKEY='hub-photos-v1';
function photoSets(){try{return JSON.parse(localStorage.getItem(PKEY))||{}}catch(e){return {}}}
function savePhotoSet(set){const all=photoSets(),L=all[R.cur]||(all[R.cur]=[]);L.unshift(set);all[R.cur]=L.slice(0,4);
  for(;;){try{localStorage.setItem(PKEY,JSON.stringify(all));return true}catch(e){if(all[R.cur].length>1)all[R.cur].pop();else return false}}}
function tabPhoto(t){
  t.innerHTML=`<div class="card stack"><h2>מתמונה לתרגול</h2>${seg('phM',PHOTO_MODES,PH.mode)}<p class="muted" id="phH" style="margin:0"></p>
    <div id="phIn" class="stack"></div><div class="row"><button class="btn" id="phPick" type="button">⟦photo_camera⟧ צילום או בחירת תמונה</button><button class="btn ai lg" id="phGo" type="button" disabled>⟦auto_awesome⟧ ליצור</button><span class="small muted" id="phSt"></span></div>
    <div class="thumbs" id="phTh"></div></div><div id="phOut" class="out" style="margin-top:18px"></div><div id="phLib" style="margin-top:18px"></div>`;
  bindSeg('phM',v=>{PH.mode=v;PH.imgs=[];PH.out=null;tabPhoto(t)});
  $('#phH').textContent=PHOTO_HELP[PH.mode];
  const inBox=$('#phIn');
  if(PH.mode==='notebook'){inBox.innerHTML=`<label class="field"><span class="label">מה היה צריך לכתוב? (לא חובה: עוזר ל-AI להבין את כתב היד)</span><textarea id="phTg" rows="2" placeholder="למשל, המילים של ההכתבה: שֻׁלְחָן, כִּסֵּא, סֵפֶר"></textarea></label>`;$('#phTg').value=PH.target;$('#phTg').oninput=e=>PH.target=e.target.value}
  if(PH.mode==='describe'){inBox.innerHTML=`<div class="row"><button class="btn" id="phRec" type="button" ${listen.ok()?'':'hidden'}>⟦mic⟧ הילד מתאר</button><span class="small muted" id="phRs">${listen.ok()?'':'אין מיקרופון כאן: מקלידים את מה שהילד אמר.'}</span></div>
    <textarea id="phSaid" rows="3" placeholder="מה הילד אמר על התמונה"></textarea>`;$('#phSaid').value=PH.said;$('#phSaid').oninput=e=>PH.said=e.target.value;micInto($('#phRec'),$('#phSaid'),$('#phRs'),v=>PH.said=v)}
  const max=PH.mode==='things'?8:PH.mode==='page'?2:1;
  const draw=()=>{const th=$('#phTh');th.innerHTML='';PH.imgs.forEach((x,i)=>{const d=el('div','th'),im=el('img');im.src=(x.thumb||x.ai).data;im.alt='';d.appendChild(im);
      const b=el('button','tb-x','✕');b.type='button';b.setAttribute('aria-label','הסרה');b.onclick=()=>{PH.imgs.splice(i,1);draw()};d.appendChild(b);th.appendChild(d)});
    $('#phGo').disabled=!PH.imgs.length;$('#phSt').textContent=PH.imgs.length?`${PH.imgs.length} מתוך ${max}`:''};
  $('#phPick').onclick=()=>pickPhotos({multiple:max>1,max:max-PH.imgs.length,size:PH.mode==='things'?768:1568,thumb:PH.mode==='things'?360:0},a=>{PH.imgs=PH.imgs.concat(a).slice(0,max);draw()});
  $('#phGo').onclick=()=>photoRun($('#phGo'));
  draw();if(PH.out)photoShow(PH.out);
  if(PH.mode==='things')photoLib();
}
/* a microphone button that writes into a textarea */
function micInto(btn,ta,st,onv){
  if(!btn)return;let on=false;
  const end=()=>{on=false;btn.textContent=btn.dataset.l||'🎙️';if(st)st.textContent=''};btn.dataset.l=btn.textContent;
  btn.onclick=async()=>{if(on){const s=await listen.stop();end();if(s){ta.value=s;onv&&onv(s)}return}
    const base=ta.value.trim();
    if(!listen.start({onText:s=>{ta.value=(base?base+' ':'')+s;onv&&onv(ta.value)},onEnd:end})){toast('המיקרופון לא זמין כאן.');return}
    on=true;btn.textContent='⟦stop⟧ סיום';if(st)st.textContent='מקשיב…'};
}
const WQ={type:'object',additionalProperties:false,required:['w','m'],properties:{w:{type:'string'},m:{type:'string'}}};
async function photoRun(btn){
  const out=$('#phOut');if(!await aiImages()){out.innerHTML='<div class="note">ה-AI לא יכול לראות תמונות בתצוגה הזאת. אפשר להקליד את הטקסט ב"יוצר תרגולים" או ב"מה למדנו בחדר".</div>';return}
  const imgs=PH.imgs.map(x=>x.ai),k=curKid();let task,schema;
  if(PH.mode==='page'){
    task=`בתמונה דף מספר, מדף עבודה או מהלוח, שילד${k&&k.age?' בן '+k.age:''} צריך לקרוא. ${ageLine()}
text: העתק את הטקסט העיקרי שבדף בדיוק כפי שהוא כתוב, עם ניקוד מלא ומדויק (אם בדף אין ניקוד, הוסף ניקוד נכון). בלי מספרי עמודים, כותרות שוליים או הוראות לתלמיד. אם הטקסט ארוך מ־150 מילים, קח את 150 המילים הראשונות עד סוף משפט.
אם זה טקסט מן המקורות (פסוק, משנה, גמרא, תפילה): העתק אותו מילה במילה, בלי לשנות ובלי להוסיף פירוש או דברי תורה משלך.
title: כותרת קצרה עם ניקוד. hard: עד 8 מילים מהטקסט שעלולות להיות קשות לילד (w כפי שהיא בטקסט עם ניקוד), ו־m: הסבר קצר ופשוט או תרגום מילולי. אם אינך בטוח בפירוש, כתוב "לברר עם המלמד".
questions: 3 שאלות הבנה על מה שכתוב בטקסט עצמו (בלי לשאול על דברים שאינם כתובים בו), עם ניקוד, 3 תשובות קצרות לכל אחת, answer מספר הנכונה מ־0.
unclear: אם חלק מהטקסט לא היה קריא בתמונה, כתוב משפט קצר על כך. אחרת ריק.`;
    schema={type:'object',additionalProperties:false,required:['title','text','hard','questions','unclear'],properties:{title:{type:'string'},text:{type:'string'},hard:{type:'array',items:WQ},questions:Q_SCHEMA,unclear:{type:'string'}}};
  }else if(PH.mode==='notebook'){
    task=`בתמונה דף ממחברת של ילד${k&&k.age?' בן '+k.age:''} שלומד לכתוב. ${PH.target.trim()?'המילים שהוא היה צריך לכתוב: '+PH.target.trim():'לא נמסר מה היה צריך לכתוב: הסק לפי ההקשר.'}
words: לכל מילה שהילד כתב (עד 30): g = מה שהילד כתב בפועל, אות אחר אות, בלי ניקוד ובלי לתקן; w = המילה הנכונה בלי ניקוד; ok = true אם כתב נכון; type = אם יש טעות, סוג אחד: "אותיות שנשמעות דומה" (כמו ט/ת, כ/ק, ס/שׂ, א/ע), "אות סופית", "אותיות דומות במראה", "אות חסרה או מיותרת", "סדר אותיות", "אחר". אם הכתב לא קריא, דלג על המילה.
summary: 2 משפטים להורה על מה שרואים, בלי לאבחן. tip: הצעה מעשית אחת לתרגול. unclear: אם הכתב היה קשה לקריאה, ציין זאת. אחרת ריק.`;
    schema={type:'object',additionalProperties:false,required:['words','summary','tip','unclear'],properties:{words:{type:'array',items:{type:'object',additionalProperties:false,required:['g','w','ok','type'],properties:{g:{type:'string'},w:{type:'string'},ok:{type:'boolean'},type:{type:'string'}}}},summary:{type:'string'},tip:{type:'string'},unclear:{type:'string'}}};
  }else if(PH.mode==='things'){
    task=`יש כאן ${imgs.length} תמונות, לפי הסדר (0 עד ${imgs.length-1}). בכל תמונה אמור להיות חפץ, מאכל או בעל חיים מהבית של ילד, לתרגול אוצר מילים והגייה. ${ageLine()}
items: לכל תמונה, לפי הסדר: i = מספר התמונה; w = שם הדבר הבולט בתמונה, מילה אחת או שתיים שילד מכיר, עם ניקוד מלא, עם ה"א הידיעה רק אם טבעי; ok = false אם בתמונה רואים אדם, אם לא ברור מה בתמונה, או אם היא לא מתאימה לילדים. אחרת true.
title: שם קצר לסט (בלי ניקוד), למשל "המטבח שלנו".`;
    schema={type:'object',additionalProperties:false,required:['title','items'],properties:{title:{type:'string'},items:{type:'array',items:{type:'object',additionalProperties:false,required:['i','w','ok'],properties:{i:{type:'integer'},w:{type:'string'},ok:{type:'boolean'}}}}}};
  }else{
    const said=($('#phSaid')||{}).value||PH.said;if(said.trim().split(/\s+/).length<2){toast('קודם הילד מתאר את התמונה (או שמקלידים מה הוא אמר).');return}
    task=`בתמונה ציור או צילום. ילד${k&&k.age?' בן '+k.age:''} תיאר אותה במילים שלו (המיקרופון רשם, ייתכנו שגיאות רישום שאינן של הילד): "${said.trim()}"
mentioned: מה מהתמונה הילד הזכיר (דברים, פעולות, פרטים). missed: עד 5 דברים חשובים בתמונה שהוא לא הזכיר, בניסוח של שאלה קצרה שאפשר לשאול אותו עם ניקוד (למשל "מָה עוֹשֶׂה הַכֶּלֶב?").
model: תיאור לדוגמה של התמונה ב־3 עד 4 משפטים, בשפה שמתאימה לגיל, עם ניקוד מלא: קצת יותר עשיר ממה שהילד אמר, עם מילות קישור (וְ, כִּי, אַחַר כָּךְ) ותארים.
words: עד 5 מילים חדשות מהתמונה שכדאי ללמד, עם ניקוד. praise: משפט שבח קצר לילד על משהו מסוים שאמר. tip: הצעה אחת למבוגר.
אם רואים בתמונה אנשים, התייחס רק לפעולות ולחפצים. אל תאבחן.`;
    schema={type:'object',additionalProperties:false,required:['mentioned','missed','model','words','praise','tip'],properties:{mentioned:{type:'array',items:{type:'string'}},missed:{type:'array',items:{type:'string'}},model:{type:'string'},words:{type:'array',items:{type:'string'}},praise:{type:'string'},tip:{type:'string'}}};
  }
  busy(btn,true,'מסתכל…');think(out,'ה-AI מסתכל על התמונה…');
  try{const r=await aiJSON(task,schema,{tier:'default',images:imgs});busy(btn,false);
    PH.out={mode:PH.mode,r,said:PH.said,imgs:PH.mode==='things'?PH.imgs.map(x=>(x.thumb||x.ai).data):[]};photoShow(PH.out)}
  catch(e){busy(btn,false);errBox(out,e)}
}
function photoShow(P){
  const out=$('#phOut');if(!out)return;const r=P.r,sp=W.speak.api,rd=W.read.api;
  out.innerHTML='<div class="card stack" id="phC"></div>';const c=$('#phC');
  if(P.mode==='page'){
    c.innerHTML=`<div class="row" style="justify-content:space-between"><h2 class="hw" id="pgT"></h2><span class="small muted">אפשר לתקן את הטקסט לפני שמתרגלים</span></div>
      <textarea id="pgX" class="hw big" rows="6"></textarea><div id="pgH"></div><div id="pgQ"></div><p class="small" id="pgU" style="color:var(--bad);margin:0"></p><div class="row" id="pgA"></div>`;
    $('#pgT').textContent=r.title||'';$('#pgX').value=r.text||'';$('#pgU').textContent=r.unclear||'';
    if((r.hard||[]).length){const h=$('#pgH');h.appendChild(el('h3',null,'מילים קשות'));const ul=el('ul','hardl hw');r.hard.forEach(x=>{const li=el('li');li.appendChild(el('b',null,x.w));li.appendChild(el('span',null,' – '+x.m));ul.appendChild(li)});h.appendChild(ul)}
    const qs=QS(r.questions);qList($('#pgQ'),qs);const A=$('#pgA'),txt=()=>$('#pgX').value.trim();
    if(sp)btnIn(A,'⟦volume_up⟧ להקשיב','',()=>sayIt(txt()));
    if(rd)btnIn(A,'⟦menu_book⟧ לקרוא בקוראים בקלות','teal',()=>{rd.openText({title:r.title,text:txt(),q:toReadQ(qs),hard:(r.hard||[]).map(x=>({w:x.w,m:x.m}))});go('#/read')});
    btnIn(A,'⟦hearing⟧ לקרוא עם המלווה','',()=>{COMP.src={id:'custom',title:r.title||'הדף שצולם',text:txt()};go('#/ai/companion')});
    btnIn(A,'📋 העתקה','',()=>copy((r.title?r.title+'\n\n':'')+txt()));
  }else if(P.mode==='notebook'){
    const W2=(r.words||[]).slice(0,30);
    c.innerHTML=`<h2>מה רואים במחברת</h2><p id="nbS" style="margin:0"></p><p class="small" id="nbU" style="color:var(--bad);margin:0"></p>
      <p class="small muted" style="margin:0">בדקו את הטבלה: אם ה-AI קרא לא נכון, מתקנים או מוחקים שורה. רק מה שמסומן "טעות" נשמר.</p>
      <div class="tblw"><table class="tbl" id="nbT"><thead><tr><th>מה כתב</th><th>הנכון</th><th>סוג</th><th>טעות?</th><th></th></tr></thead><tbody></tbody></table></div>
      <p class="note" id="nbTip" style="margin:0"></p><div class="row" id="nbA"></div>`;
    $('#nbS').textContent=r.summary||'';$('#nbU').textContent=r.unclear||'';$('#nbTip').textContent='הצעה: '+(r.tip||'');
    const tb=$('#nbT tbody');
    W2.forEach((x,i)=>{const tr=el('tr');tr.innerHTML='<td><input class="hw" data-k="g"></td><td><input class="hw" data-k="w"></td><td class="small"></td><td><input type="checkbox" data-k="bad" style="width:20px;height:20px"></td><td><button class="tb-x" type="button" aria-label="מחיקה">⟦close⟧</button></td>';
      $('[data-k="g"]',tr).value=x.g;$('[data-k="w"]',tr).value=x.w;tr.children[2].textContent=x.ok?'':x.type;$('[data-k="bad"]',tr).checked=!x.ok;
      $('button',tr).onclick=()=>tr.remove();tb.appendChild(tr)});
    const A=$('#nbA');
    if(rd)btnIn(A,'⟦save⟧ לשמור את הטעויות במעקב הכתיבה','pri',e=>{const list=$$('#nbT tbody tr').filter(tr=>$('[data-k="bad"]',tr).checked).map(tr=>({g:$('[data-k="g"]',tr).value.trim(),w:$('[data-k="w"]',tr).value.trim()}));
      const n=rd.addSpell(list);toast(n?`נשמרו ${n} טעויות. רואים אותן ב"ניתוח שגיאות" ובהתקדמות.`:'לא נשמר כלום: אין שורות שמסומנות כטעות.',3500);if(n)e.currentTarget.disabled=true});
    if(rd)btnIn(A,'⟦edit⟧ לתרגל כתיבה','teal',()=>{rd.open('spelling');go('#/read')});
    btnIn(A,'⟦troubleshoot⟧ לניתוח השגיאות','',()=>go('#/ai/errors'));
  }else if(P.mode==='things'){
    const items=(r.items||[]).filter(x=>x&&x.ok&&x.w&&P.imgs[x.i]).map(x=>({w:String(x.w).trim(),img:P.imgs[x.i]}));
    const skipped=P.imgs.length-items.length;
    c.innerHTML=`<div class="row" style="justify-content:space-between"><h2 id="thT"></h2><span class="small muted">אפשר לתקן כל מילה</span></div>
      ${skipped?`<p class="small muted" style="margin:0">${skipped} תמונות לא נכנסו (לא היה ברור מה בהן, או שהיה בהן אדם).</p>`:''}<div class="phw" id="thG"></div><div class="row" id="thA"></div>`;
    $('#thT').textContent=r.title||'החפצים שלנו';const g=$('#thG');
    items.forEach(x=>{const d=el('div','pw'),im=el('img');im.src=x.img;im.alt='';d.appendChild(im);const i=el('input','hw');i.value=x.w;i.oninput=()=>x.w=i.value.trim();d.appendChild(i);g.appendChild(d)});
    const A=$('#thA'),set=()=>({id:'p'+Date.now().toString(36),title:r.title||'החפצים שלנו',d:dkey(),words:items.filter(x=>x.w).map(x=>({w:x.w,e:'📷',img:x.img}))});
    if(items.length&&sp){
      btnIn(A,'⟦play_arrow⟧ מה זה? (הילד אומר)','pri',()=>{const s=set();sp.start('custom',{kind:'words',title:s.title,words:s.words});go('#/speak')});
      if(items.length>=3)btnIn(A,'⟦play_arrow⟧ איפה…? (הילד מוצא)','',()=>{const s=set();sp.start('custom',{kind:'find',title:s.title,words:s.words,n:Math.min(12,s.words.length*2)});go('#/speak')});
      btnIn(A,'⟦save⟧ לשמור את הסט','',e=>{toast(savePhotoSet(set())?'הסט נשמר במכשיר':'אין מספיק מקום במכשיר לשמור את התמונות');e.currentTarget.disabled=true;photoLib()});
    }
  }else{
    c.innerHTML=`<h2>התיאור של ${esc(kidName())}</h2><p class="praise" id="dsP"></p>
      <div class="row" style="align-items:flex-start;gap:18px"><div style="flex:1 1 240px"><h3>מה הוא הזכיר</h3><ul id="dsM"></ul></div><div style="flex:1 1 240px"><h3>שאלות להמשך</h3><ul class="hw" id="dsQ"></ul></div></div>
      <h3>תיאור לדוגמה</h3><p class="hw big" id="dsMo" style="margin:0"></p><div id="dsW"></div><p class="note" id="dsT" style="margin:0"></p><div class="row" id="dsA"></div><div id="dsS"></div>`;
    $('#dsP').textContent=r.praise||'';$('#dsMo').textContent=r.model||'';$('#dsT').textContent='למבוגר: '+(r.tip||'');
    (r.mentioned||[]).forEach(x=>$('#dsM').appendChild(el('li',null,x)));(r.missed||[]).forEach(x=>$('#dsQ').appendChild(el('li',null,x)));
    if((r.words||[]).length){$('#dsW').appendChild(el('h3',null,'מילים חדשות'));const ch=el('div','chips');r.words.forEach(w=>{const b=el('button','chip hw',w);b.type='button';b.onclick=()=>sayIt(w);ch.appendChild(b)});$('#dsW').appendChild(ch)}
    const A=$('#dsA');if(sp){btnIn(A,'⟦volume_up⟧ להקשיב לדוגמה','',()=>sayIt(r.model));btnIn(A,'⟦volume_up⟧ לשאול את השאלות','',async()=>{for(const q of r.missed||[]){await sayIt(q)}})}
    const S=freeStats(P.said||'',null);
    btnIn(A,'⟦save⟧ לשמור כדגימת דיבור','',e=>{const x=xk();x.free=(x.free||[]).concat([{d:dkey(),text:String(P.said).slice(0,1500),words:S.words,uniq:S.uniq,sn:S.sn,mlu:S.mlu,ttr:S.ttr,nerr:null,src:'pic'}]).slice(-40);saveX();toast('נשמר בדגימות הדיבור');e.currentTarget.disabled=true});
  }
}
function photoLib(){
  const box=$('#phLib');if(!box)return;const L=photoSets()[R.cur]||[],sp=W.speak.api;
  if(!L.length){box.innerHTML='';return}
  box.innerHTML=`<div class="card stack"><h2>הסטים השמורים של ${esc(kidName())}</h2><div class="stack" id="plL"></div></div>`;
  L.forEach((s,i)=>{const d=el('div','pi'),info=el('div');info.appendChild(el('b',null,s.title));const th=el('div','thumbs sm');s.words.slice(0,8).forEach(w=>{const im=el('img');im.src=w.img;im.alt=w.w;th.appendChild(im)});info.appendChild(th);d.appendChild(info);
    const A=el('div','row');A.style.flex='none';
    if(sp){btnIn(A,'⟦play_arrow⟧ מה זה?','sm pri',()=>{sp.start('custom',{kind:'words',title:s.title,words:s.words});go('#/speak')});
      if(s.words.length>=3)btnIn(A,'⟦play_arrow⟧ איפה…?','sm',()=>{sp.start('custom',{kind:'find',title:s.title,words:s.words,n:Math.min(12,s.words.length*2)});go('#/speak')})}
    btnIn(A,'🗑️','sm',()=>{const all=photoSets();(all[R.cur]||[]).splice(i,1);try{localStorage.setItem(PKEY,JSON.stringify(all))}catch(e){}photoLib()});
    d.appendChild(A);$('#plL').appendChild(d)});
}

/* ============================================================
   8. The child's profile: what every AI tool knows about him
   ============================================================ */
const PROF_F=[['strengths','⟦fitness_center⟧ חוזקות','למשל: זוכר סיפורים היטב, אוהב לשיר, מבין הוראות'],['goals','⟦target⟧ מטרות','למשל: להגיד ר נכון במילים, לקרוא בשטף קטע קצר'],
  ['interests','⟦star⟧ תחומי עניין','למשל: רכבות, בעלי חיים, לבנות בקוביות'],['helps','⟦handshake⟧ מה עוזר לו','למשל: הפסקה קצרה, מדבקה בסוף, דוגמה לפני שמתחילים']];
function prof(id){const x=xk(id);return x.prof||(x.prof={strengths:'',goals:'',interests:'',helps:'',upd:0})}
function profLine(){
  if(!R.cur)return '';const p=xk().prof||{};
  const parts=PROF_F.filter(([k])=>String(p[k]||'').trim()).map(([k,t])=>t.replace(/^\S+\s/,'')+': '+String(p[k]).trim().slice(0,300));
  const nl=needsLine();if(nl)parts.push(nl.replace(/\.$/,''));
  return parts.length?`מה שידוע על הילד (מהפרופיל שההורה אישר; השתמש בזה כדי להתאים את התוכן, בעדינות ובלי לצטט אותו): ${parts.join('. ')}.`:'';
}
const PROF_SCHEMA={type:'object',additionalProperties:false,required:['strengths','goals','interests','helps','why'],properties:{strengths:{type:'string'},goals:{type:'string'},interests:{type:'string'},helps:{type:'string'},why:{type:'string'}}};
function tabProfile(t){
  const p=prof(),k=curKid();
  t.innerHTML=`<div class="card stack"><h2>הפרופיל של <bdi id="pfK"></bdi></h2>
    <p class="muted" style="margin:0">מה שכותבים כאן מצורף לכל בקשה לכלים החכמים (יוצר התרגולים, החבר לשיחה, הסיפורים, המאמן ועוד), כדי שהתוכן יתאים ל${esc(kidName())}. כדאי לכתוב בקצרה.</p>
    <div class="pfg">${PROF_F.map(([key,label,ph])=>`<label class="field"><span class="label">${label}</span><textarea data-k="${key}" rows="3" placeholder="${esc(ph)}"></textarea></label>`).join('')}</div>
    <div class="row"><button class="btn pri" id="pfSave" type="button">⟦save⟧ שמירה</button><button class="btn ai" id="pfAI" type="button" ${aiOk()?'':'disabled'}>⟦auto_awesome⟧ הצעה לעדכון לפי הנתונים</button>
      <span class="small muted">${p.upd?'עודכן לאחרונה: '+esc(new Date(p.upd).toLocaleDateString('he-IL')):'עוד לא נשמר'}</span></div></div>
    <div id="pfOut" class="out" style="margin-top:18px"></div>`;
  $('#pfK').textContent=k?k.name:'';
  $$('.pfg textarea').forEach(a=>a.value=p[a.dataset.k]||'');
  const save=()=>{$$('.pfg textarea').forEach(a=>p[a.dataset.k]=a.value.trim().slice(0,600));p.upd=Date.now();saveX();toast('הפרופיל נשמר')};
  $('#pfSave').onclick=save;
  $('#pfAI').onclick=async()=>{const btn=$('#pfAI'),out=$('#pfOut'),D=data();
    const cur={};$$('.pfg textarea').forEach(a=>cur[a.dataset.k]=a.value.trim());
    const task=`עדכן את הפרופיל של ילד${k&&k.age?' בן '+k.age:''} לפי נתוני התרגול שלו. הפרופיל הנוכחי (ההורה כתב): ${JSON.stringify(cur)}
שמור על מה שההורה כתב, אלא אם הנתונים מראים בבירור שזה השתנה (למשל מטרה שכבר הושגה). הוסף מה שעולה מהנתונים. כל שדה: משפט או שניים, או רשימה קצרה מופרדת בפסיקים.
strengths: חוזקות. goals: 2 עד 4 מטרות לתקופה הקרובה, מעשיות. interests: תחומי עניין (אל תמציא: רק מה שכתוב או עולה מהנתונים). helps: מה עוזר לו בתרגול. why: משפט אחד להורה, מה שינית ולמה.
נתונים: מדברים בקלות: ${JSON.stringify(D.sumS)}. קוראים בקלות: ${JSON.stringify(D.sumR)}. דגימות דיבור חופשי: ${JSON.stringify((xk().free||[]).slice(-5).map(f=>({d:f.d,mlu:f.mlu,words:f.words})))}. אל תאבחן.`;
    busy(btn,true,'חושב…');think(out,'ה-AI עובר על הנתונים…');
    try{const r=await aiJSON(task,PROF_SCHEMA,{tier:'default',noProf:true});busy(btn,false);
      out.innerHTML=`<div class="card stack rep"><h2>הצעה לעדכון</h2><p id="pfW" style="margin:0"></p><div class="pfg" id="pfN"></div><div class="row"><button class="btn pri" id="pfOk" type="button">⟦check⟧ לקבל את ההצעה</button><span class="small muted">אפשר לקבל ואחר כך לתקן למעלה</span></div></div>`;
      $('#pfW').textContent=r.why||'';PROF_F.forEach(([key,label])=>{const d=el('div','field');d.appendChild(el('span','label',label));d.appendChild(el('p',null,r[key]||''));$('#pfN').appendChild(d)});
      $('#pfOk').onclick=()=>{PROF_F.forEach(([key])=>{const a=$(`.pfg textarea[data-k="${key}"]`);if(a&&r[key])a.value=r[key]});save();out.innerHTML=''};
    }catch(e){busy(btn,false);errBox(out,e)}};
}

/* ============================================================
   13. What we learned in the cheder: only the text the adult gives
   ============================================================ */
const CH={text:'',kind:'chumash',out:null};
const CH_KINDS=[['chumash','חומש'],['mishna','משנה'],['gemara','גמרא'],['tefila','תפילה'],['other','אחר']];
const CH_SCHEMA={type:'object',additionalProperties:false,required:['title','words','questions','note'],properties:{title:{type:'string'},
  words:{type:'array',items:{type:'object',additionalProperties:false,required:['w','m','aram'],properties:{w:{type:'string'},m:{type:'string'},aram:{type:'boolean'}}}},questions:Q_SCHEMA,note:{type:'string'}}};
function tabCheder(t){
  t.innerHTML=`<div class="card stack"><h2>מה למדנו בחדר</h2>
    <p class="muted" style="margin:0">מדביקים או מקלידים את מה ש${esc(kidName())} למד היום (פסוק, משנה, כמה שורות גמרא). ה-AI עובד רק על הטקסט הזה: מוציא מילים קשות ומילים בארמית עם תרגום מילולי, ושואל שאלות על מה שכתוב. הוא לא מוסיף פירושים משלו.</p>
    <div class="field"><span class="label">מה למדו</span>${seg('chK',CH_KINDS,CH.kind)}</div>
    <textarea id="chX" class="hw big" rows="5" placeholder="הדביקו כאן את הטקסט, רצוי עם ניקוד"></textarea>
    <div class="row"><button class="btn ai lg" id="chGo" type="button">⟦auto_awesome⟧ להכין חזרה</button><button class="btn" id="chPh" type="button">⟦photo_camera⟧ מתמונה של הדף</button></div>
    <p class="small muted" style="margin:0">את הפירוש והתרגום כדאי לבדוק מול מה שהמלמד לימד. בשאלות בהלכה פונים לרב.</p></div>
    <div id="chOut" class="out" style="margin-top:18px"></div>`;
  $('#chX').value=CH.text;$('#chX').oninput=e=>CH.text=e.target.value;bindSeg('chK',v=>CH.kind=v);
  $('#chPh').onclick=()=>{PH.mode='page';PH.imgs=[];PH.out=null;go('#/ai/photo')};
  $('#chGo').onclick=async()=>{const btn=$('#chGo'),out=$('#chOut'),x=CH.text.trim();if(x.split(/\s+/).length<3){toast('הדביקו קודם את הטקסט שנלמד');return}
    const kind=(CH_KINDS.find(k=>k[0]===CH.kind)||[])[1];
    const task=`ילד${curKid()&&curKid().age?' בן '+curKid().age:''} למד היום בחדר את הטקסט הבא (${kind}). המבוגר רוצה לחזור איתו על מה שלמד.
חשוב מאוד: עבוד רק על הטקסט שלמטה. אל תוסיף פירושים, דרשות, חידושים, הלכות או מקורות שאינם כתובים בו. התרגום של כל מילה: מילולי ופשוט, כפי שמלמדים בחדר. אם אינך בטוח בתרגום של מילה, כתוב במקום התרגום "לברר עם המלמד".
title: כותרת קצרה (למשל שם הפרשה או המסכת אם כתוב בטקסט, אחרת "החזרה של היום").
words: עד 14 מילים מהטקסט שילד עלול לא להכיר, לפי הסדר שבטקסט: w = המילה כפי שהיא בטקסט (עם ניקוד אם יש), m = התרגום או ההסבר המילולי בעברית פשוטה, aram = true אם המילה בארמית.
questions: 3 עד 5 שאלות על מה שכתוב בטקסט עצמו (מי, מה, מה פירוש המילה), עם ניקוד, 3 תשובות קצרות לכל אחת, answer מספר הנכונה מ־0. שאלות שהתשובה עליהן כתובה בטקסט בלבד.
note: אם הטקסט לא ברור או חסר, משפט קצר על כך. אחרת ריק.
הטקסט:
${x.slice(0,3000)}`;
    busy(btn,true,'מכין…');think(out,'ה-AI מכין חזרה על הטקסט…');
    try{const r=await aiJSON(task,CH_SCHEMA,{tier:'default'});busy(btn,false);CH.out={r,text:x};chShow(CH.out)}catch(e){busy(btn,false);errBox(out,e)}};
  if(CH.out)chShow(CH.out);
}
function chShow(C){
  const out=$('#chOut');if(!out)return;const r=C.r,rd=W.read.api,qs=QS(r.questions);
  out.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2 class="hw" id="chT"></h2><span class="small muted">נוצר ב-AI מתוך הטקסט שהדבקתם · לבדוק מול המלמד</span></div>
    <p class="small" id="chN" style="color:var(--bad);margin:0"></p><div class="wcards" id="chW"></div><div id="chQ"></div><div class="row" id="chA"></div></div>`;
  $('#chT').textContent=r.title||'החזרה של היום';$('#chN').textContent=r.note||'';
  (r.words||[]).forEach(w=>{const d=el('button','wcard');d.type='button';d.innerHTML='<b class="hw"></b><span></span>';$('b',d).textContent=w.w;$('span',d).textContent=w.m;if(w.aram)d.appendChild(el('i','tagA','ארמית'));
    d.onclick=()=>d.classList.toggle('open');$('#chW').appendChild(d)});
  if((r.words||[]).length)$('#chW').insertAdjacentHTML('beforebegin','<p class="small muted" style="margin:0">מקישים על כרטיס כדי לראות את התרגום. אפשר לשאול את הילד קודם.</p>');
  qList($('#chQ'),qs);const A=$('#chA');
  if(rd)btnIn(A,'⟦menu_book⟧ לקרוא ולענות בקוראים בקלות','teal',()=>{rd.openText({title:r.title,text:C.text,q:toReadQ(qs),hard:(r.words||[]).map(w=>({w:w.w,m:w.m}))});go('#/read')});
  btnIn(A,'🖨️ דף חזרה להדפסה','',()=>printPage(r.title||'חזרה',`<h1 class="hw">${esc(r.title||'החזרה של היום')}</h1><p class="hw big">${esc(C.text)}</p>
    <h2>מילים</h2><table><tbody>${(r.words||[]).map(w=>`<tr><td class="hw" style="font-size:20px">${esc(w.w)}</td><td>${esc(w.m)}${w.aram?' <small>(ארמית)</small>':''}</td></tr>`).join('')}</tbody></table>
    <h2>שאלות</h2><ol class="hw" style="font-size:19px">${qs.map(q=>`<li>${esc(q.q)}<br><small>${q.options.map(o=>'◯ '+esc(o)).join('&nbsp;&nbsp;&nbsp;')}</small></li>`).join('')}</ol>`));
  btnIn(A,'📋 העתקה','',()=>copy((r.title||'')+'\n\n'+(r.words||[]).map(w=>w.w+' – '+w.m).join('\n')+'\n\n'+qs.map((q,i)=>`${i+1}. ${q.q}`).join('\n')));
}

/* ============================================================
   11. Social stories: a short book for a new or hard situation
   ============================================================ */
const SOC={sit:'',out:null,page:0};
const SITS=['מחכים בתור','אורחים בשבת','יום ראשון בחדר','מספרה ותספורת','ביקור אצל רופא','כשיש רעש גדול','כשמפסידים במשחק','בבית הכנסת בשקט','נסיעה ארוכה ברכב','כשמשהו משתנה פתאום'];
const SOC_SCHEMA={type:'object',additionalProperties:false,required:['title','pages'],properties:{title:{type:'string'},pages:{type:'array',items:{type:'object',additionalProperties:false,required:['text','e'],properties:{text:{type:'string'},e:{type:'string'}}}}}};
function tabSocial(t){
  const lib=xk().social||[];
  t.innerHTML=`<div class="card stack"><h2>סיפור חברתי</h2>
    <p class="muted" style="margin:0">סיפור קצר בגוף ראשון, ש${esc(kidName())} הוא הגיבור שלו. הוא מתאר מה קורה במצב מסוים, מה מרגישים, ומה אפשר לעשות. קוראים אותו כמה ימים לפני המצב, ושוב ביום עצמו.</p>
    <div class="field"><span class="label">המצב</span><div class="chips" id="soC">${SITS.map(s=>`<button type="button" class="chip" aria-pressed="${SOC.sit===s}">${s}</button>`).join('')}</div>
      <input type="text" id="soF" maxlength="100" placeholder="או מצב משלכם, למשל: סבא בא לגור אצלנו"></div>
    <div class="row"><button class="btn ai lg" id="soGo" type="button">⟦auto_awesome⟧ לכתוב סיפור</button></div></div>
    <div id="soOut" class="out" style="margin-top:18px"></div>
    ${lib.length?`<div class="card stack" style="margin-top:18px"><h2>הספרייה של ${esc(kidName())}</h2><div class="chips" id="soL"></div></div>`:''}`;
  $('#soF').value=SITS.includes(SOC.sit)?'':SOC.sit;$('#soF').oninput=e=>{SOC.sit=e.target.value.trim();$$('#soC .chip').forEach(c=>c.setAttribute('aria-pressed','false'))};
  $$('#soC .chip').forEach(c=>c.onclick=()=>{SOC.sit=c.textContent;$('#soF').value='';$$('#soC .chip').forEach(x=>x.setAttribute('aria-pressed',String(x===c)))});
  lib.forEach((s,i)=>{const b=el('button','chip',s.title);b.type='button';b.onclick=()=>{SOC.out=s;SOC.page=0;socShow()};$('#soL').appendChild(b)});
  $('#soGo').onclick=async()=>{const btn=$('#soGo'),out=$('#soOut'),sit=SOC.sit.trim();if(!sit){toast('בחרו מצב');return}const k=curKid();
    const task=`כתוב סיפור חברתי (social story) לילד בשם ${k?k.name:'הילד'}${k&&k.age?', בן '+k.age:''}, על המצב: ${sit}.
הסיפור בגוף ראשון ("אני"), בזמן הווה, בשפה פשוטה וחמה, 6 עד 9 עמודים, בכל עמוד משפט אחד או שניים עם ניקוד מלא.
מבנה: רוב המשפטים מתארים מה קורה ואיפה ומי שם (אבא, סבא, המלמד, הרופא, חברים מהחדר); חלק מתארים מה אנשים מרגישים או חושבים; מעט משפטים אומרים מה אני יכול לעשות ("אֲנִי יָכוֹל…", לא "אני חייב"). מסיימים במשפט מרגיע וחיובי.
לא מבטיחים דברים שאולי לא יקרו. לא מפחידים. ${sit.match(/רופא/)?'בלי פרטים רפואיים: רק מה רואים ומה עושים.':''}
pages: לכל עמוד text ו־e = אמוג'י אחד מתאים של חפץ, מקום, בעל חיים או ילד (בלי אמוג'י של נשים). title: שם הסיפור עם ניקוד.`;
    busy(btn,true,'כותב…');think(out,'ה-AI כותב את הסיפור…');
    try{const r=await aiJSON(task,SOC_SCHEMA,{tier:'default'});busy(btn,false);
      const s={title:String(r.title||sit),sit,d:dkey(),pages:(r.pages||[]).filter(p=>p&&p.text).slice(0,12).map(p=>({text:String(p.text),e:safeEmoji(p.e)}))};
      if(!s.pages.length)throw {code:'invalid_json'};SOC.out=s;SOC.page=0;socShow()}catch(e){busy(btn,false);errBox(out,e)}};
  if(SOC.out)socShow();
}
function socShow(){
  const out=$('#soOut');if(!out)return;const s=SOC.out,n=s.pages.length;SOC.page=Math.max(0,Math.min(n-1,SOC.page));const p=s.pages[SOC.page];
  out.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2 class="hw" id="sbT"></h2><span class="small muted">עמוד ${SOC.page+1} מתוך ${n}</span></div>
    <div class="sbook"><div class="e" aria-hidden="true" id="sbE"></div><p class="hw" id="sbX"></p></div>
    <div class="row" style="justify-content:center"><button class="btn" id="sbP" type="button" ${SOC.page?'':'disabled'}>⟦arrow_forward⟧ הקודם</button><button class="btn pri" id="sbS" type="button">⟦volume_up⟧ להקריא</button><button class="btn" id="sbN" type="button" ${SOC.page<n-1?'':'disabled'}>הבא ⟦arrow_back⟧</button></div>
    <div class="row" id="sbA"></div></div>`;
  $('#sbT').textContent=s.title;$('#sbE').textContent=p.e;$('#sbX').textContent=p.text;
  $('#sbP').onclick=()=>{SOC.page--;socShow()};$('#sbN').onclick=()=>{SOC.page++;socShow()};$('#sbS').onclick=()=>sayIt(p.text);
  const A=$('#sbA'),x=xk(),lib=x.social||(x.social=[]),saved=lib.some(z=>z.title===s.title&&z.d===s.d);
  if(!saved)btnIn(A,'⟦save⟧ לשמור בספרייה','',e=>{lib.unshift(clone(s));x.social=lib.slice(0,12);saveX();toast('נשמר בספרייה');e.currentTarget.disabled=true});
  else btnIn(A,'⟦delete⟧ להסיר מהספרייה','',()=>{x.social=lib.filter(z=>!(z.title===s.title&&z.d===s.d));saveX();SOC.out=null;tabSocial($('#tab'))});
  btnIn(A,'⟦volume_up⟧ להקריא את כל הסיפור','',async()=>{for(const q of s.pages)await sayIt(q.text)});
  btnIn(A,'🖨️ להדפסה כספרון','',()=>printPage(s.title,`<div class="pg" style="text-align:center;padding-top:80px"><div style="font-size:110px">${esc(s.pages[0].e)}</div><h1 class="hw" style="font-size:36px">${esc(s.title)}</h1><p class="muted">הסיפור של ${esc(kidName())}</p></div>`+
    s.pages.map((q,i)=>`<div class="pg" style="text-align:center;padding-top:60px"><div style="font-size:120px">${esc(q.e)}</div><p class="hw" style="font-size:30px;line-height:2">${esc(q.text)}</p><p class="muted small">${i+1}</p></div>`).join('')));
}

/* ============================================================
   14. The weekly booklet, to print
   ============================================================ */
const BK={parts:{progress:true,passage:true,words:true,story:true,social:false,tip:true},out:null};
const BK_SCHEMA={type:'object',additionalProperties:false,required:['passageTitle','passage','questions','soundName','words','tip'],properties:{passageTitle:{type:'string'},passage:{type:'string'},questions:Q_SCHEMA,soundName:{type:'string'},words:{type:'array',items:WE},tip:{type:'string'}}};
function tabBooklet(t){
  const P=BK.parts;
  const opts=[['progress','⟦trending_up⟧ מה התקדם השבוע ושיעורי הבית'],['passage','⟦menu_book⟧ קטע קריאה חדש עם שאלות'],['words','⟦record_voice_over⟧ מילים לצליל שמתרגלים'],['story','⟦auto_stories⟧ הסיפור האחרון שבנינו ביחד'],['social','⟦handshake⟧ הסיפור החברתי האחרון'],['tip','⟦lightbulb⟧ הצעה להורים']];
  t.innerHTML=`<div class="card stack"><h2>חוברת שבועית</h2><p class="muted" style="margin:0">כמה דפים להדפסה ל${esc(kidName())}: לתרגל בלי מסך, בבית או בשבת. ה-AI כותב את הקטע והמילים לפי מה שהוא לומד עכשיו.</p>
    <div class="stack" style="gap:8px">${opts.map(([k,l])=>`<label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" data-k="${k}" style="width:20px;height:20px" ${P[k]?'checked':''}> <span>${l}</span></label>`).join('')}</div>
    <div class="row"><button class="btn ai lg" id="bkGo" type="button">⟦auto_awesome⟧ להכין את החוברת</button><span class="small muted">${aiOk()?'':'בלי AI החוברת כוללת רק את ההתקדמות ואת מה שכבר נשמר.'}</span></div></div><div id="bkOut" class="out" style="margin-top:18px"></div>`;
  $$('[data-k]',t).forEach(c=>c.onchange=()=>P[c.dataset.k]=c.checked);
  $('#bkGo').onclick=async()=>{const btn=$('#bkGo'),out=$('#bkOut');let r=null;
    if(aiOk()&&(P.passage||P.words||P.tip)){
      const D=data(),cat=W.speak.api?W.speak.api.catalog():null,art=(D.s&&D.s.artic)||[],cur=art.filter(a=>a.lvl<7).sort((a,b)=>a.lvl-b.lvl)[0];
      const L=learnedNow(),lim=L&&L.started&&!L.all?L:null;
      const task=`הכן חומר לחוברת שבועית מודפסת לילד. ${ageLine()}
passage: קטע קריאה של 5 עד 8 משפטים עם ניקוד מלא, על נושא מחיי הילד או מהשבוע (שבת, החדר, הבית).${lim?` הילד למד רק את האותיות: ${lim.letters.join(' ')} ואת התנועות: ${lim.vowelNames.join(', ')}. השתמש רק בהן.`:''} passageTitle: כותרת עם ניקוד. questions: 3 שאלות הבנה עם ניקוד, 3 תשובות לכל אחת, answer מ־0.
words: 12 מילים לתרגול הגייה של הצליל ${cur?'"'+cur.sound+'"':'שהילד מתרגל (אם לא ידוע, בחר ר)'}, שמות עצם מוחשיים, w עם ניקוד ו־e אמוג'י אחד של חפץ, מאכל, בעל חיים או מקום. soundName: שם הצליל.
tip: הצעה אחת להורים לשבוע הזה, שני משפטים, לפי הנתונים: ${JSON.stringify({speak:D.sumS,read:D.sumR})}`;
      busy(btn,true,'מכין…');think(out,'ה-AI כותב את הדפים…');
      try{r=await aiJSON(task,BK_SCHEMA,{tier:'default'})}catch(e){busy(btn,false);errBox(out,e);return}busy(btn,false)}
    BK.out=r;bkShow()};
  if(BK.out!==null&&BK.out!==undefined)bkShow();
}
function bkHTML(){
  const P=BK.parts,r=BK.out,k=curKid(),D=data(),x=xk(),parts=[];
  parts.push(`<div style="text-align:center;margin-bottom:10px"><h1>החוברת של ${esc(k?k.name:'')}</h1><p class="muted">${esc(hebDate())}</p></div>`);
  if(P.progress){const sp=D.sumS,rd=D.sumR;
    parts.push(`<h2>📈 השבוע</h2><table><tbody>${sp?`<tr><td>תרגולי דיבור השבוע</td><td><b>${sp.sessionsThisWeek}</b></td></tr>`:''}${rd?`<tr><td>ימי קריאה השבוע</td><td><b>${rd.daysThisWeek}</b></td></tr><tr><td>כוכבים</td><td><b>${rd.stars}</b></td></tr>`:''}
      ${sp&&sp.articulation?sp.articulation.map(a=>`<tr><td>הצליל ${esc(a.sound)}</td><td>${esc(a.level)}</td></tr>`).join(''):''}</tbody></table>
      ${sp&&sp.homework&&sp.homework.length?`<h2>שיעורי הבית</h2><table><thead><tr><th>מה</th><th>בשבוע</th><th>א</th><th>ב</th><th>ג</th><th>ד</th><th>ה</th><th>ו</th></tr></thead><tbody>${sp.homework.map(h=>`<tr><td>${esc(h.task)}</td><td>${h.perWeek}</td>${'<td></td>'.repeat(6)}</tr>`).join('')}</tbody></table>`:''}`)}
  if(r&&P.passage&&r.passage){const qs=QS(r.questions);parts.push(`<div class="pg"></div><h2>📖 ${esc(r.passageTitle)}</h2><p class="hw big" style="font-size:26px;line-height:2.2">${esc(r.passage)}</p>
    <h2>שאלות</h2><ol class="hw" style="font-size:20px">${qs.map(q=>`<li>${esc(q.q)}<br><span style="font-size:17px">${q.options.map(o=>'◯ '+esc(o)).join('&nbsp;&nbsp;&nbsp;&nbsp;')}</span></li>`).join('')}</ol>`)}
  if(r&&P.words&&(r.words||[]).length)parts.push(`<div class="pg"></div><h2>🗣️ מילים לצליל ${esc(r.soundName||'')}</h2><p class="muted small">אומרים כל מילה שלוש פעמים, וצובעים את העיגול.</p><div class="grid">${r.words.slice(0,16).map(w=>`<div class="cell"><div class="e">${esc(safeEmoji(w.e))}</div><b class="hw">${esc(w.w)}</b>◯ ◯ ◯</div>`).join('')}</div>`);
  const st=(x.stories||[])[0];if(P.story&&st)parts.push(`<div class="pg"></div><h2>📚 ${esc(st.title)}</h2><p class="muted small">סיפור שהמצאנו ביחד</p><p class="hw big">${esc(st.text)}</p>`);
  const so=(x.social||[])[0];if(P.social&&so)parts.push(`<div class="pg"></div><h2>🤝 ${esc(so.title)}</h2>${so.pages.map(p=>`<p class="hw" style="font-size:22px"><span style="font-size:34px">${esc(p.e)}</span> ${esc(p.text)}</p>`).join('')}`);
  if(r&&P.tip&&r.tip)parts.push(`<h2>💡 להורים</h2><p>${esc(r.tip)}</p>`);
  parts.push(`<p class="muted small" style="margin-top:24px">מדברים בקלות · קוראים בקלות. התוכנה לתרגול, ואינה מחליפה אבחון או טיפול.</p>`);
  return parts.join('');
}
function bkShow(){
  const out=$('#bkOut');if(!out)return;const h=bkHTML();
  out.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2>תצוגה מקדימה</h2><div class="row"><button class="btn pri" id="bkPr" type="button">⟦print⟧ להדפסה</button></div></div><div class="bkprev" id="bkPv"></div></div>`;
  $('#bkPv').innerHTML=h.replace(/<div class="pg"><\/div>/g,'<hr>');$('#bkPr').onclick=()=>printPage('החוברת של '+kidName(),h.replace(/<div class="pg"><\/div>/g,'<div style="page-break-before:always"></div>'));
}

/* ============================================================
   9. The smart coach: speech blocks that follow the child
   ============================================================ */
const COACH={on:false,kid:null,max:5,blocks:[],start:0,plan:[],focus:'',end:null,hide:false};
const AREA_ORDER=['artic','listen','words','understand','grammar','story'];
function coachMenu(){const c=W.speak.api?W.speak.api.catalog():null;return c}
function blockLabel(b){const c=coachMenu();if(!c)return b.act;
  if(b.act==='artic'){const s=c.sounds.find(x=>x.id===b.opt.snd),L=c.levels.find(x=>x.n===b.opt.lvl);return `היגוי ${s?s.name:''}: ${L?L.t:'שלב '+b.opt.lvl}`}
  const A=c.areas.find(a=>a.id===b.act),M=(c.modes[b.act]||[]).find(m=>m.id===b.opt.mode);return (A?A.t:b.act)+(M?': '+M.t:'')}
/* the first block: from the AI's plan, or from the data */
function firstBlocks(){
  const c=coachMenu(),D=data(),art=((D.s&&D.s.artic)||[]).filter(a=>a.lvl<7);
  const sid=n=>{const s=c.sounds.find(x=>x.name===n);return s?s.id:null};
  const out=[];
  art.sort((a,b)=>a.lvl-b.lvl).slice(0,2).forEach(a=>{const id=sid(a.sound);if(id)out.push({act:'artic',opt:{snd:id,lvl:a.lvl,n:10}})});
  const acc=(D.sumS&&D.sumS.accuracyByArea)||[];
  acc.filter(a=>a.items>=5).sort((a,b)=>a.pct-b.pct).slice(0,2).forEach(a=>{const A=c.areas.find(x=>x.t===a.area);if(A&&c.modes[A.id]&&A.id!=='artic'&&A.id!=='fluency')out.push({act:A.id,opt:{mode:c.modes[A.id][0].id,n:8}})});
  if(!out.length)out.push({act:'words',opt:{mode:'point',n:8}},{act:'listen',opt:{mode:'pick',n:8}});
  return out;
}
const COACH_SCHEMA={type:'object',additionalProperties:false,required:['focus','blocks'],properties:{focus:{type:'string'},blocks:{type:'array',items:{type:'object',additionalProperties:false,required:['area','mode','sound','level','why'],properties:{area:{type:'string'},mode:{type:'string'},sound:{type:'string'},level:{type:'integer'},why:{type:'string'}}}}}};
/* after a block: harder, easier, the same, something else, or a break */
function nextBlock(){
  const B=COACH.blocks,last=B[B.length-1],c=coachMenu(),p=last.pct==null?70:last.pct,mins=(Date.now()-COACH.start)/60000;
  const ps=B.map(b=>b.pct).filter(x=>x!=null);
  if(ps.length>=3&&ps[ps.length-1]<ps[ps.length-2]-10&&ps[ps.length-2]<ps[ps.length-3]-10)return {stop:'tired',why:'הדיוק ירד בשני הבלוקים האחרונים: כנראה הוא עייף. כדאי לעצור עכשיו, כשעוד נעים.'};
  if(mins>=20)return {stop:'time',why:'עברו כבר 20 דקות. זה זמן טוב לסיים.'};
  if(B.length>=COACH.max)return {stop:'done',why:'סיימתם את כל הבלוקים.'};
  const same=B.length>=2&&B[B.length-2].act===last.act;
  let b=clone({act:last.act,opt:last.opt}),why='';
  if(last.act==='artic'){
    if(p>=85&&b.opt.lvl<7){b.opt.lvl++;why=`הצליח (${p}%), אז עולים שלב.`}
    else if(p<60&&b.opt.lvl>1){b.opt.lvl--;why=`היה קשה (${p}%), אז יורדים שלב כדי להצליח.`}
    else why=p>=85?'הצליח! עוד סבב באותו שלב.':`עוד סבב באותו שלב (${p}%).`;
  }else{
    const ms=(c.modes[b.act]||[]).map(m=>m.id),i=ms.indexOf(b.opt.mode);
    if(p>=85&&i<ms.length-1){b.opt.mode=ms[i+1];why=`הצליח (${p}%), אז עוברים לתרגיל קשה יותר.`}
    else if(p<60&&i>0){b.opt.mode=ms[i-1];why=`היה קשה (${p}%), אז חוזרים לתרגיל קל יותר.`}
    else if(p<60){b.opt.n=Math.max(5,(b.opt.n||8)-3);why=`היה קשה (${p}%): סבב קצר יותר.`}
    else why=`עוד סבב (${p}%).`;
  }
  if(same&&p>=60){/* two blocks of the same kind: change, so it stays fresh */
    const nx=COACH.plan.find(x=>x.act!==last.act&&!B.some(y=>y.act===x.act))||COACH.plan.find(x=>x.act!==last.act);
    if(nx){b=clone(nx);why='מחליפים לתרגיל אחר, כדי שיישאר מעניין.'}}
  return {b,why};
}
function coachStart(){
  if(!W.speak.api){toast('העולם עוד נטען');return}
  COACH.on=true;COACH.kid=R.cur;COACH.blocks=[];COACH.start=Date.now();COACH.end=null;COACH.hide=false;
  if(!COACH.plan.length)COACH.plan=firstBlocks();coachRun(clone(COACH.plan[0]),COACH.plan[0].why||'מתחילים במה שהכי חשוב עכשיו.');
}
function coachRun(b,why){COACH.blocks.push({act:b.act,opt:b.opt,why,label:blockLabel(b),pct:null});W.speak.api.start(b.act,clone(b.opt));go('#/speak');renderCoach()}
function coachEvent(type,d){
  if(!COACH.on||type!=='session'||!d||d.world!=='speak'||R.cur!==COACH.kid)return;
  const last=COACH.blocks[COACH.blocks.length-1];if(!last||last.pct!=null||last.act!==d.act)return;
  last.pct=typeof d.pct==='number'?d.pct:null;COACH.next=nextBlock();
  if(COACH.next.stop)coachFinish(COACH.next.why);else renderCoach();
}
function coachFinish(why){
  COACH.on=false;const x=xk();x.coach=(x.coach||[]).concat([{d:dkey(),n:COACH.blocks.length,mins:Math.round((Date.now()-COACH.start)/60000),b:COACH.blocks.map(b=>({l:b.label,p:b.pct}))}]).slice(-30);saveX();
  COACH.end={why,blocks:clone(COACH.blocks)};renderCoach();
  toast('⟦celebration⟧ האימון הסתיים. הסיכום בכלים החכמים, ב"מאמן חכם".',4000);
}
function renderCoach(){
  let bar=$('#coachBar');if(!bar){bar=el('div','tbar');bar.id='coachBar';bar.setAttribute('role','status');document.body.appendChild(bar)}
  const show=COACH.on&&!COACH.hide&&document.body.classList.contains('in-world');
  if(!show){if(!bar.hidden){bar.hidden=true;later(barRoom,0)}return}
  $('#todayBar').hidden=true;bar.hidden=false;later(barRoom,0);const B=COACH.blocks,last=B[B.length-1];
  const dots=Array.from({length:COACH.max},(_,i)=>`<i class="${i<B.length-1||(B[i]&&B[i].pct!=null)?'d':''}${i===B.length-1?' c':''}" aria-hidden="true"></i>`).join('');
  if(last&&last.pct==null)bar.innerHTML=`<span class="dots">${dots}</span><span class="tb-t">⟦explore⟧ בלוק ${B.length}: <b></b></span><button class="btn sm" type="button" data-stop>סיום</button><button class="tb-x" type="button" data-x aria-label="הסתרה">⟦close⟧</button>`;
  else bar.innerHTML=`<span class="dots">${dots}</span><span class="tb-t">⟦explore⟧ <span class="muted"></span> הבא: <b></b></span><button class="btn sm pri" type="button" data-go>הבא ⟦arrow_back⟧</button><button class="btn sm" type="button" data-stop>סיום</button>`;
  if(last&&last.pct==null)$('b',bar).textContent=last.label;
  else if(COACH.next&&COACH.next.b){$('.muted',bar).textContent=COACH.next.why;$('b',bar).textContent=blockLabel(COACH.next.b)}
  const on=(k,f)=>{const e=$('['+k+']',bar);if(e)e.onclick=f};
  on('data-go',()=>coachRun(COACH.next.b,COACH.next.why));on('data-stop',()=>{coachFinish('סיימתם לפי הבחירה שלכם.');go('#/ai/coach')});on('data-x',()=>{COACH.hide=true;renderCoach()});
}
window.addEventListener('hashchange',()=>later(renderCoach,0));
{const he0=HUB.event;HUB.event=(type,d)=>{he0(type,d);try{coachEvent(type,d)}catch(e){console.warn(e)}}}
function tabCoach(t){
  const c=coachMenu(),log=(xk().coach||[]).slice().reverse();
  t.innerHTML=`<div class="card stack"><h2>מאמן חכם</h2>
    <p class="muted" style="margin:0">אימון דיבור של כמה בלוקים קצרים. אחרי כל בלוק המאמן בודק איך הלך: אחרי הצלחה עולים שלב, אחרי קושי יורדים שלב, אחרי שני בלוקים דומים מחליפים תרגיל, וכשהדיוק יורד שוב ושוב הוא מציע לעצור.${aiOk()?' ה-AI בונה את התוכנית לפי הנתונים והפרופיל, וכותב סיכום בסוף.':''}</p>
    <div class="field"><span class="label">כמה בלוקים</span>${seg('coN',[['3','3 (קצר)'],['5','5'],['7','7 (ארוך)']],String(COACH.max))}</div>
    <div id="coPlan" class="stack"></div>
    <div class="row"><button class="btn pri lg" id="coGo" type="button" ${c?'':'disabled'}>⟦play_arrow⟧ להתחיל אימון</button>${aiOk()?'<button class="btn ai" id="coAI" type="button">⟦auto_awesome⟧ תוכנית מה-AI</button>':''}${COACH.on?'<button class="btn" id="coBack" type="button">⟦arrow_back⟧ לחזור לאימון</button>':''}</div></div>
    <div id="coOut" class="out" style="margin-top:18px"></div>
    ${log.length?`<div class="card stack" style="margin-top:18px"><h2>אימונים קודמים</h2><table class="tbl"><thead><tr><th>תאריך</th><th>בלוקים</th><th>דקות</th><th>דיוק</th></tr></thead><tbody>${log.slice(0,10).map(l=>`<tr><td>${dshort(l.d)}</td><td>${l.n}</td><td>${l.mins}</td><td>${esc(l.b.map(b=>b.p==null?'–':b.p+'%').join(' · '))}</td></tr>`).join('')}</tbody></table></div>`:''}`;
  bindSeg('coN',v=>COACH.max=Number(v));
  if(c&&!COACH.plan.length)COACH.plan=firstBlocks();
  const drawPlan=()=>{const P=$('#coPlan');P.innerHTML='';if(COACH.focus)P.appendChild(el('p','note',COACH.focus));
    const ul=el('ol','stack');ul.style.margin='0';ul.style.gap='6px';COACH.plan.forEach(b=>{const li=el('li');li.appendChild(el('b',null,blockLabel(b)));if(b.why)li.appendChild(el('span','small muted',' · '+b.why));ul.appendChild(li)});
    P.appendChild(el('span','label','התרגילים שהמאמן יתחיל בהם'));P.appendChild(ul)};
  if(c)drawPlan();
  $('#coGo').onclick=coachStart;if($('#coBack'))$('#coBack').onclick=()=>{COACH.hide=false;go('#/speak');renderCoach()};
  if($('#coAI'))$('#coAI').onclick=async()=>{const btn=$('#coAI'),out=$('#coOut'),D=data();
    const task=`בנה תוכנית לאימון דיבור קצר של ${COACH.max} בלוקים לילד. ${ageLine()}
focus: משפט אחד להורה: על מה מתמקדים היום ולמה.
blocks: 3 עד 4 תרגילים שונים, החשוב קודם. בכל אחד: area="artic" עם sound מתוך ${JSON.stringify(c.sounds.map(s=>s.id+'='+s.name))} ו־level 1 עד 7 (השלב שהילד נמצא בו), mode ריק; או area ו־mode מתוך: ${Object.entries(c.modes).filter(([a])=>a!=='fluency').map(([a,ms])=>a+': '+ms.map(m=>m.id).join('/')).join('; ')}, ו־sound ריק ו־level 0. why: חצי משפט.
הנתונים: ${JSON.stringify(D.sumS)}. התרגול ישתנה לפי ההצלחה, אז בחר נקודת התחלה טובה.`;
    busy(btn,true,'חושב…');think(out,'ה-AI בונה תוכנית…');
    try{const r=await aiJSON(task,COACH_SCHEMA,{tier:'default'});busy(btn,false);out.innerHTML='';
      const pl=(r.blocks||[]).map(b=>b.area==='artic'?(c.sounds.some(s=>s.id===b.sound)?{act:'artic',opt:{snd:b.sound,lvl:Math.max(1,Math.min(7,b.level||1)),n:10},why:b.why}:null)
        :(c.modes[b.area]||[]).some(m=>m.id===b.mode)?{act:b.area,opt:{mode:b.mode,n:8},why:b.why}:null).filter(Boolean);
      if(pl.length){COACH.plan=pl;COACH.focus=r.focus||''}drawPlan()}catch(e){busy(btn,false);errBox(out,e)}};
  if(COACH.end)coachSummary();
}
async function coachSummary(){
  const out=$('#coOut');if(!out||!COACH.end)return;const E=COACH.end;
  out.innerHTML=`<div class="card stack rep"><h2>סיכום האימון</h2><p class="note" style="margin:0" id="ceW"></p><table class="tbl"><thead><tr><th>#</th><th>תרגיל</th><th>למה</th><th>דיוק</th></tr></thead><tbody id="ceT"></tbody></table><div id="ceAI"></div></div>`;
  $('#ceW').textContent=E.why;E.blocks.forEach((b,i)=>{const tr=el('tr');[String(i+1),b.label,b.why,b.pct==null?'–':b.pct+'%'].forEach(v=>tr.appendChild(el('td',null,v)));$('#ceT').appendChild(tr)});
  if(!aiOk()||E.ai===undefined&&E.asked)return;
  if(E.ai){$('#ceAI').appendChild(el('p',null,E.ai));return}
  E.asked=true;const box=$('#ceAI');box.innerHTML='<p class="small muted"><span class="spin"></span> ה-AI כותב סיכום…</p>';
  try{const r=await aiJSON(`סכם להורה אימון דיבור קצר שהילד עשה עכשיו, בשני או שלושה משפטים חמים ועניניים: מה הלך טוב, ומה לתרגל בפעם הבאה. אל תאבחן. ${ageLine()}
הבלוקים (תרגיל, הסיבה, אחוז הצלחה): ${JSON.stringify(E.blocks.map(b=>[b.label,b.why,b.pct]))}. למה הסתיים: ${E.why}`,{type:'object',additionalProperties:false,required:['text'],properties:{text:{type:'string'}}},{tier:'default'});
    E.ai=r.text||'';if($('#ceAI'))$('#ceAI').innerHTML='',$('#ceAI').appendChild(el('p',null,E.ai))}catch(e){if($('#ceAI'))$('#ceAI').innerHTML=''}
}

/* ============================================================
   5. A friend to talk with: an animal who speaks and listens
   ============================================================ */
const FRIENDS=[['bear','🐻','דֻּבִּי','דובי הדוב: חם, סקרן ואוהב דבש'],['owl','🦉','יַנְשׁוּפִי','ינשופי: חכם, אוהב לשאול שאלות ולספר עובדות קטנות'],['turtle','🐢','צָבִי','צבי הצב: איטי ורגוע, מדבר לאט'],['lion','🦁','אַרְיֵה','אריה: אמיץ, אוהב הרפתקאות'],['dog','🐶','כַּלְבְּלָב','כלבלב: שמח ומשחקי']];
const FGOALS=[['talk','שיחה חופשית'],['long','משפטים ארוכים'],['why','למה ואיך'],['snd','מילים עם צליל']];
const FR={who:'bear',topic:'',goal:'talk',snd:'',log:[],on:false,done:null};
const FR_SCHEMA={type:'object',additionalProperties:false,required:['reply','note'],properties:{reply:{type:'string'},note:{type:'string'}}};
function tabFriend(t){
  const c=coachMenu(),F=FRIENDS.find(f=>f[0]===FR.who);
  t.innerHTML=`<div class="card stack" id="frSet"><h2>חבר לשיחה</h2>
    <p class="muted" style="margin:0">${esc(kidName())} משוחח עם חבר מעולם החיות. החבר מדבר בקול, שואל שאלה אחת בכל פעם ומקשיב. כשהילד אומר משהו לא מדויק, החבר חוזר על זה בצורה הנכונה בטבעיות, בלי לתקן. המבוגר יושב ליד.</p>
    <div class="field"><span class="label">מי החבר</span><div class="chips" id="frW">${FRIENDS.map(f=>`<button type="button" class="chip" data-w="${f[0]}" aria-pressed="${f[0]===FR.who}"><span style="font-size:1.4em">${f[1]}</span> ${f[2]}</button>`).join('')}</div></div>
    <div class="field"><span class="label">על מה מדברים</span><div class="chips" id="frT">${TOPICS.map(x=>`<button type="button" class="chip" aria-pressed="${FR.topic===x}">${x}</button>`).join('')}</div></div>
    <div class="row" style="align-items:flex-end"><div class="field"><span class="label">מה מחזקים</span>${seg('frG',FGOALS,FR.goal)}</div>
      <label class="field" id="frSw" style="max-width:220px" ${FR.goal==='snd'?'':'hidden'}><span class="label">הצליל</span><select id="frS">${(c?c.sounds:[]).map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label></div>
    <div class="row"><button class="btn ai lg" id="frGo" type="button">${FR.log.length?'⟦refresh⟧ שיחה חדשה':'⟦play_arrow⟧ להתחיל לדבר'}</button></div></div>
    <div class="card stack friend" id="frBox" ${FR.log.length?'':'hidden'}><div class="fhead"><span class="fava" id="frA"></span><b id="frN"></b><span class="small muted" id="frC"></span></div>
      <div class="chat" id="frLog" aria-live="polite"></div>
      <div class="row"><button class="btn pri lg" id="frMic" type="button" ${listen.ok()?'':'hidden'}>⟦mic⟧ לדבר</button><input type="text" id="frIn" style="flex:1 1 200px" placeholder="${listen.ok()?'או להקליד את מה שהילד אמר':'מקלידים את מה שהילד אמר'}"><button class="btn" id="frSend" type="button">שליחה</button></div>
      <div class="row"><button class="btn sm" id="frRe" type="button">⟦volume_up⟧ שוב</button><button class="btn sm" id="frEnd" type="button">סיום וסיכום</button></div></div>
    <div id="frOut" class="out" style="margin-top:18px"></div>`;
  $$('#frW .chip').forEach(b=>b.onclick=()=>{FR.who=b.dataset.w;$$('#frW .chip').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))});
  $$('#frT .chip').forEach(b=>b.onclick=()=>{FR.topic=FR.topic===b.textContent?'':b.textContent;$$('#frT .chip').forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===FR.topic)))});
  bindSeg('frG',v=>{FR.goal=v;$('#frSw').hidden=v!=='snd'});if(c){if(!FR.snd)FR.snd=c.sounds[0].id;$('#frS').value=FR.snd;$('#frS').onchange=e=>FR.snd=e.target.value}
  $('#frGo').onclick=()=>{FR.log=[];FR.done=null;frDraw();$('#frBox').hidden=false;frTurn()};
  $('#frSend').onclick=()=>{const v=$('#frIn').value.trim();if(v){$('#frIn').value='';frChild(v)}};
  $('#frIn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#frSend').click()}};
  $('#frRe').onclick=()=>{const l=FR.log.filter(m=>m.r==='f').pop();if(l)sayIt(l.t)};
  $('#frEnd').onclick=frEnd;
  let on=false;const mic=$('#frMic');
  mic.onclick=async()=>{if(on){on=false;mic.textContent='⟦mic⟧ לדבר';const s=await listen.stop();if(s.trim())frChild(s.trim());return}
    hush2();if(!listen.start({onText:s=>{$('#frIn').value=s},onEnd:()=>{on=false;mic.textContent='⟦mic⟧ לדבר'}})){toast('המיקרופון לא זמין כאן.');return}
    on=true;mic.textContent='⟦stop⟧ סיימתי';$('#frIn').value=''};
  frDraw();if(FR.done)frShowEnd();
}
function frDraw(){const F=FRIENDS.find(f=>f[0]===FR.who),log=$('#frLog');if(!log)return;$('#frA').textContent=F[1];$('#frN').textContent=F[2];
  $('#frC').textContent=FR.log.length?`· ${FR.log.filter(m=>m.r==='k').length} תשובות של ${kidName()}`:'';
  log.innerHTML='';FR.log.forEach(m=>{const d=el('div','msg '+(m.r==='k'?'me':'ai'));if(m.r==='f'){d.appendChild(el('span','fe',F[1]+' '));d.appendChild(el('span','hw',m.t))}else d.textContent=m.t;log.appendChild(d)});
  if(log.lastElementChild)log.lastElementChild.scrollIntoView({block:'nearest'})}
function frChild(text){if(BUSY.n)return;FR.log.push({r:'k',t:text});frDraw();frTurn()}
async function frTurn(){
  const F=FRIENDS.find(f=>f[0]===FR.who),k=curKid(),c=coachMenu(),sname=c&&FR.goal==='snd'?(c.sounds.find(s=>s.id===FR.snd)||{}).name:'';
  const goal={talk:'שיחה נעימה וטבעית',long:'לעודד משפטים ארוכים: שאל שאלות פתוחות ("ספר לי…", "מה קרה אחר כך?") ולא שאלות של כן ולא',why:'לעודד הסברים: שאל "למה?" ו"איך?" בעדינות',snd:`הרבה מילים עם הצליל "${sname}" בדברים שלך, ושאלות שהתשובה עליהן כוללת מילים כאלה`}[FR.goal];
  const hist=FR.log.slice(-14).map(m=>(m.r==='f'?F[2]:'הילד')+': '+m.t).join('\n');
  const task=`אתה ${F[3]}. אתה משוחח בקול עם ילד בשם ${k?k.name:''}${k&&k.age?', בן '+k.age:''}. הנושא: ${FR.topic||'מה שהילד רוצה'}. המטרה: ${goal}.
כללים: משפט אחד או שניים קצרים בלבד, בשפה פשוטה של גן או כיתה א, עם ניקוד מלא, ובסוף שאלה אחת. התלהב ממה שהילד אומר והתייחס לתוכן שלו.
אם הילד אמר משהו בצורה לא נכונה (דקדוק, מילה), אל תתקן ואל תגיד "טעית": חזור על הרעיון שלו בצורה הנכונה בתוך התשובה שלך (למשל: הילד: "אני הלכתי לגן חיות ראיתי שני כלב". אתה: "רָאִיתָ שְׁנֵי כְּלָבִים בְּגַן הַחַיּוֹת? אֵיזֶה יֹפִי! מָה הֵם עָשׂוּ?").
המיקרופון רושם את דברי הילד וייתכנו שגיאות רישום: נחש את הכוונה. אם לא הבנת, בקש בחביבות שיגיד שוב.
${FR.log.length?'':'זו תחילת השיחה: הצג את עצמך בשמך במשפט קצר ושאל שאלה ראשונה על הנושא.'}
note: הערה קצרה למבוגר (לא לילד) אם שמת לב למשהו בדיבור של הילד בתור האחרון, למשל טעות שחזרת עליה נכון. אחרת ריק.
השיחה עד עכשיו:
${hist||'(עוד לא התחילה)'}`;
  const log=$('#frLog'),w=el('div','msg ai');w.innerHTML='<span class="spin" aria-hidden="true"></span>';if(log)log.appendChild(w);BUSY.n++;
  try{const r=await aiJSON(task,FR_SCHEMA,{tier:'default'});const reply=String(r.reply||'').trim();
    FR.log.push({r:'f',t:reply,note:r.note||''});frDraw();if(reply)sayIt(reply);
    if(FR.log.filter(m=>m.r==='k').length>=10)toast('שיחה יפה! אפשר להמשיך, או ללחוץ "סיום וסיכום".',3500);}
  catch(e){w.textContent=errText(e)}finally{BUSY.n--}
}
async function frEnd(){
  const kid=FR.log.filter(m=>m.r==='k').map(m=>m.t);if(!kid.length){toast('עוד לא דיברו');return}
  const S=freeStats(kid.join('. '),kid),F=FRIENDS.find(f=>f[0]===FR.who),out=$('#frOut');
  FR.done={S,notes:FR.log.map(m=>m.note).filter(Boolean),ai:null};const x=xk();
  x.friend=(x.friend||[]).concat([{d:dkey(),who:FR.who,turns:kid.length,mlu:Math.round(S.words/kid.length*10)/10}]).slice(-30);saveX();
  think(out,'ה-AI מסכם את השיחה…');
  try{const r=await aiJSON(`סכם להורה שיחה בין ילד לדמות ${F[2]}. ${ageLine()} שני חלקים: praise = משפט אחד חם על הדיבור של הילד; tip = הצעה אחת מעשית להמשך. אל תאבחן.
מה שהילד אמר (כפי שנרשם): ${JSON.stringify(kid)}. הערות שנרשמו במהלך השיחה: ${JSON.stringify(FR.done.notes)}`,{type:'object',additionalProperties:false,required:['praise','tip'],properties:{praise:{type:'string'},tip:{type:'string'}}},{tier:'default'});FR.done.ai=r}catch(e){}
  frShowEnd();
}
function frShowEnd(){
  const out=$('#frOut'),D=FR.done;if(!out||!D)return;const kidTurns=FR.log.filter(m=>m.r==='k').length;
  out.innerHTML=`<div class="card stack rep"><h2>סיכום השיחה</h2><div class="tiles"><div class="tile"><span>תשובות</span><b>${kidTurns}</b></div><div class="tile"><span>מילים</span><b>${D.S.words}</b></div><div class="tile"><span>מילים בתשובה</span><b>${Math.round(D.S.words/Math.max(1,kidTurns)*10)/10}</b></div><div class="tile"><span>מילים שונות</span><b>${D.S.uniq}</b></div></div>
    <p class="praise" id="feP"></p><p class="note" id="feT" style="margin:0"></p><ul class="small muted" id="feN"></ul></div>`;
  if(D.ai){$('#feP').textContent=D.ai.praise;$('#feT').textContent='הצעה: '+D.ai.tip}else{$('#feP').remove();$('#feT').remove()}
  D.notes.forEach(n=>$('#feN').appendChild(el('li',null,n)));
}

/* ============================================================
   6. Building a story together
   ============================================================ */
const TG={log:[],topic:'',out:null};
const TG_SCHEMA={type:'object',additionalProperties:false,required:['text','ask'],properties:{text:{type:'string'},ask:{type:'string'}}};
const TGF_SCHEMA={type:'object',additionalProperties:false,required:['title','text','pages','questions'],properties:{title:{type:'string'},text:{type:'string'},pages:{type:'array',items:{type:'object',additionalProperties:false,required:['text','e'],properties:{text:{type:'string'},e:{type:'string'}}}},questions:Q_SCHEMA}};
function tabTogether(t){
  const lib=xk().stories||[];
  t.innerHTML=`<div class="card stack"><h2>בונים סיפור ביחד</h2>
    <p class="muted" style="margin:0">ה-AI מתחיל סיפור, ו${esc(kidName())} ממשיך: מה קרה עכשיו? כך, משפט אחרי משפט, עד שהסיפור נגמר. בסוף מקבלים סיפור מסודר עם ניקוד: לקריאה, לשאלות ולהדפסה כספרון.</p>
    <div class="field"><span class="label">על מה הסיפור</span><div class="chips" id="tgT">${TOPICS.map(x=>`<button type="button" class="chip" aria-pressed="${TG.topic===x}">${x}</button>`).join('')}</div></div>
    <div class="row"><button class="btn ai lg" id="tgGo" type="button">${TG.log.length?'⟦refresh⟧ סיפור חדש':'⟦play_arrow⟧ להתחיל'}</button></div></div>
    <div class="card stack" id="tgBox" ${TG.log.length?'':'hidden'}><div class="story" id="tgS"></div><p class="hw tgask" id="tgAsk"></p>
      <div class="row"><button class="btn pri lg" id="tgMic" type="button" ${listen.ok()?'':'hidden'}>⟦mic⟧ הילד ממשיך</button><input type="text" id="tgIn" style="flex:1 1 220px" placeholder="מה קרה אחר כך? (הילד אומר, ואפשר להקליד)"><button class="btn" id="tgAdd" type="button">להוסיף</button></div>
      <div class="row"><button class="btn sm" id="tgRe" type="button">⟦volume_up⟧ להקשיב לסיפור עד עכשיו</button><button class="btn sm ai" id="tgFin" type="button">⟦auto_awesome⟧ לסיים את הסיפור</button></div></div>
    <div id="tgOut" class="out" style="margin-top:18px"></div>
    ${lib.length?`<div class="card stack" style="margin-top:18px"><h2>הסיפורים שבנינו</h2><div class="chips" id="tgL"></div></div>`:''}`;
  $$('#tgT .chip').forEach(b=>b.onclick=()=>{TG.topic=TG.topic===b.textContent?'':b.textContent;$$('#tgT .chip').forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===TG.topic)))});
  lib.forEach(s=>{const b=el('button','chip',s.title);b.type='button';b.onclick=()=>{TG.out=s;tgShow()};$('#tgL').appendChild(b)});
  $('#tgGo').onclick=()=>{TG.log=[];TG.out=null;$('#tgBox').hidden=false;tgDraw();tgTurn()};
  $('#tgAdd').onclick=()=>{const v=$('#tgIn').value.trim();if(v){$('#tgIn').value='';TG.log.push({r:'k',t:v});tgDraw();tgTurn()}};
  $('#tgIn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#tgAdd').click()}};
  $('#tgRe').onclick=()=>sayIt(TG.log.map(m=>m.t).join(' '));
  $('#tgFin').onclick=()=>tgFinish($('#tgFin'));
  let on=false;const mic=$('#tgMic');
  mic.onclick=async()=>{if(on){on=false;mic.textContent='⟦mic⟧ הילד ממשיך';const s=await listen.stop();if(s.trim())$('#tgIn').value=s.trim();return}
    hush2();if(!listen.start({onText:s=>{$('#tgIn').value=s},onEnd:()=>{on=false;mic.textContent='⟦mic⟧ הילד ממשיך'}})){toast('המיקרופון לא זמין כאן.');return}on=true;mic.textContent='⟦stop⟧ סיים'};
  tgDraw();if(TG.out)tgShow();
}
function tgDraw(){const s=$('#tgS');if(!s)return;s.innerHTML='';TG.log.forEach(m=>{const x=el('span',m.r==='k'?'kid':'ai',m.t+' ');s.appendChild(x)});const a=TG.log.filter(m=>m.r==='a').pop();$('#tgAsk').textContent=a&&a.ask?'❓ '+a.ask:''}
async function tgTurn(){
  const k=curKid(),n=TG.log.filter(m=>m.r==='k').length;
  const task=`אתה בונה סיפור ביחד עם ילד בשם ${k?k.name:''}${k&&k.age?', בן '+k.age:''}. ${TG.topic?'הנושא: '+TG.topic+'.':''}
${TG.log.length?`הסיפור עד עכשיו (משפטים של הילד מסומנים [ילד]):\n${TG.log.map(m=>(m.r==='k'?'[ילד] ':'')+m.t).join('\n')}\n\nהמשך את הסיפור: קבל את מה שהילד אמר באהבה (גם אם הוא מפתיע), והוסף משפט אחד או שניים שממשיכים אותו.${n>=4?' הסיפור מתקרב לסוף: התחל לכוון לסוף טוב.':''}`:'התחל סיפור: שני משפטים קצרים שמציגים גיבור (ילד, בעל חיים או חפץ) ומקום, ומשהו מעניין שמתחיל לקרות.'}
text: המשפטים החדשים שלך בלבד, עם ניקוד מלא, בשפה פשוטה. ask: שאלה קצרה לילד עם ניקוד, שעוזרת לו להמשיך (למשל "וּמָה קָרָה אָז?" או "מָה הַכֶּלֶב מָצָא?").`;
  const s=$('#tgS');const w=el('span','ai');w.innerHTML='<span class="spin" aria-hidden="true"></span>';if(s)s.appendChild(w);BUSY.n++;
  try{const r=await aiJSON(task,TG_SCHEMA,{tier:'default'});TG.log.push({r:'a',t:String(r.text||'').trim(),ask:String(r.ask||'').trim()});tgDraw();
    await sayIt(r.text);if(r.ask)sayIt(r.ask)}catch(e){w.textContent=errText(e)}finally{BUSY.n--}
}
async function tgFinish(btn){
  if(TG.log.filter(m=>m.r==='k').length<1){toast('קודם הילד מוסיף לפחות משפט אחד');return}const out=$('#tgOut'),k=curKid();
  const task=`ילד בשם ${k?k.name:''} בנה סיפור ביחד עם המחשב. סדר אותו לסיפור שלם וקצר (6 עד 12 משפטים) עם התחלה, אמצע וסוף טוב.
שמור על הרעיונות של הילד (המשפטים המסומנים [ילד]) כמעט כמו שהם, בעברית תקינה. אם חסר סוף, הוסף סוף קצר.
text: הסיפור כולו עם ניקוד מלא. title: שם הסיפור עם ניקוד. pages: הסיפור מחולק ל־4 עד 6 עמודים לספרון, בכל עמוד text ואמוג'י אחד e (חפץ, מקום, בעל חיים או ילד; בלי אמוג'י של נשים). questions: 3 שאלות הבנה עם ניקוד, 3 תשובות לכל אחת, answer מ־0.
הסיפור:
${TG.log.map(m=>(m.r==='k'?'[ילד] ':'')+m.t).join('\n')}`;
  busy(btn,true,'מסדר…');think(out,'ה-AI מסדר את הסיפור…');
  try{const r=await aiJSON(task,TGF_SCHEMA,{tier:'default'});busy(btn,false);
    TG.out={title:String(r.title||'הסיפור שלנו'),text:String(r.text||''),d:dkey(),pages:(r.pages||[]).filter(p=>p&&p.text).slice(0,8).map(p=>({text:String(p.text),e:safeEmoji(p.e)})),questions:QS(r.questions)};
    const x=xk();x.stories=[clone(TG.out)].concat(x.stories||[]).slice(0,15);saveX();tgShow()}catch(e){busy(btn,false);errBox(out,e)}
}
function tgShow(){
  const out=$('#tgOut'),s=TG.out;if(!out||!s)return;const sp=W.speak.api,rd=W.read.api;
  out.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2 class="hw" id="tsT"></h2><span class="small muted">נשמר בסיפורים של ${esc(kidName())}</span></div><p class="hw big" id="tsX" style="margin:0"></p><div id="tsQ"></div><div class="row" id="tsA"></div></div>`;
  $('#tsT').textContent=s.title;$('#tsX').textContent=s.text;qList($('#tsQ'),s.questions);const A=$('#tsA');
  if(sp)btnIn(A,'⟦volume_up⟧ להקשיב','',()=>sayIt(s.text));
  if(rd)btnIn(A,'⟦menu_book⟧ לקרוא בקוראים בקלות','teal',()=>{rd.openText({title:s.title,text:s.text,q:toReadQ(s.questions)});go('#/read')});
  if(sp&&s.questions.length)btnIn(A,'⟦record_voice_over⟧ שמיעה ושאלות','pri',()=>{sp.start('custom',{kind:'story',title:s.title,text:s.text,questions:s.questions});go('#/speak')});
  btnIn(A,'⟦hearing⟧ לקרוא עם המלווה','',()=>{COMP.src={id:'custom',title:s.title,text:s.text};go('#/ai/companion')});
  btnIn(A,'🖨️ ספרון להדפסה','',()=>printPage(s.title,`<div class="pg" style="text-align:center;padding-top:80px"><div style="font-size:110px">${esc((s.pages[0]||{}).e||'📚')}</div><h1 class="hw" style="font-size:36px">${esc(s.title)}</h1><p class="muted">כתבו: ${esc(kidName())} והמחשב</p></div>`+
    (s.pages.length?s.pages:[{text:s.text,e:'📚'}]).map((p,i)=>`<div class="pg" style="text-align:center;padding-top:60px"><div style="font-size:120px">${esc(p.e)}</div><p class="hw" style="font-size:28px;line-height:2.1">${esc(p.text)}</p><p class="muted small">${i+1}</p></div>`).join('')));
}

/* ============================================================
   7. Reading companion: the child reads aloud, the program follows
   ============================================================ */
const COMP={src:null,st:null};
const plainW=w=>String(w).replace(/[֑-ׇ]/g,'').replace(/[^א-תa-zA-Z0-9]/g,'').replace(/[ךםןףץ]/g,c=>({'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'}[c]));
function lev(a,b){if(a===b)return 0;const m=a.length,n=b.length;if(!m||!n)return Math.max(m,n);let p=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){const c=[i];for(let j=1;j<=n;j++)c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));p=c}return p[n]}
const simW=(a,b)=>{if(!a||!b)return 0;return 1-lev(a,b)/Math.max(a.length,b.length)};
/* line up what was heard with the passage: each passage word is read (0), misread (1), skipped (2) or not reached (-1) */
function alignRead(P,H){
  const m=H.length,n=P.length,INF=1e9,dp=Array.from({length:m+1},()=>new Float64Array(n+1)),bk=Array.from({length:m+1},()=>new Uint8Array(n+1));
  for(let j=1;j<=n;j++){dp[0][j]=j;bk[0][j]=2}for(let i=1;i<=m;i++){dp[i][0]=i;bk[i][0]=1}
  for(let i=1;i<=m;i++)for(let j=1;j<=n;j++){const s=simW(H[i-1],P[j-1]),sub=s>=.75?0:s>=.5?.6:1.2;
    let best=dp[i-1][j-1]+sub,b=0;if(dp[i-1][j]+1<best){best=dp[i-1][j]+1;b=1}if(dp[i][j-1]+1<best){best=dp[i][j-1]+1;b=2}dp[i][j]=best;bk[i][j]=b}
  /* the reader stopped where the alignment is cheapest; among ties, the furthest point */
  let end=0,bc=INF;for(let j=0;j<=n;j++){const c=dp[m][j];if(c<bc-1e-9||Math.abs(c-bc)<1e-9){bc=c;end=j}}
  const st=new Array(n).fill(-1);let i=m,j=end;
  while(i>0||j>0){const b=bk[i][j];if(i>0&&j>0&&b===0){const s=simW(H[i-1],P[j-1]);st[j-1]=s>=.75?0:1;i--;j--}else if(j>0&&(i===0||b===2)){st[j-1]=2;j--}else i--}
  return st;
}
function tabCompanion(t){
  const rd=W.read.api,ps=rd&&rd.passages?rd.passages():[],src=COMP.src;
  t.innerHTML=`<div class="card stack"><h2>מלווה קריאה</h2>
    <p class="muted" style="margin:0">${listen.ok()?`${esc(kidName())} קורא בקול, והתוכנה עוקבת אחרי המילים: מסמנת מה נקרא, מה דילג ומה נקרא אחרת, ומחשבת מילים נכונות לדקה. זיהוי הדיבור לא מושלם, ולכן בסוף המבוגר מקיש על מילה כדי לתקן את הסימון, ורק אז שומרים.`:`המבוגר מפעיל את השעון, ${esc(kidName())} קורא בקול, ומקישים על כל מילה שנקראה לא נכון. בסוף מסמנים איפה עצר. (המיקרופון לא זמין כאן, ולכן המעקב האוטומטי כבוי.)`}</p>
    <label class="field"><span class="label">מה קוראים</span><select id="cmP"><option value="">בחרו קטע…</option>${src&&src.id==='custom'?`<option value="__src">${esc(src.title)}</option>`:''}${ps.map(p=>`<option value="${esc(p.id)}">${esc(p.title)} · רמה ${p.lvl}</option>`).join('')}<option value="__paste">טקסט משלכם…</option></select></label>
    <textarea id="cmX" class="hw" rows="4" hidden placeholder="הדביקו כאן טקסט עם ניקוד"></textarea></div>
    <div class="card stack" id="cmBox" hidden><div class="row" style="justify-content:space-between"><h2 class="hw" id="cmT"></h2><span class="cmclock" id="cmC">0:00</span></div>
      <div class="cmtext hw" id="cmW"></div>
      <div class="row"><button class="btn pri lg" id="cmGo" type="button">⟦play_arrow⟧ להתחיל לקרוא</button><button class="btn lg" id="cmStop" type="button" hidden>⟦stop⟧ סיימתי</button><span class="small muted" id="cmS" role="status"></span></div></div>
    <div id="cmOut" class="out" style="margin-top:18px"></div>`;
  const sel=$('#cmP'),X=$('#cmX');
  const load=()=>{const v=sel.value;X.hidden=v!=='__paste';let p=null;
    if(v==='__src')p=src;else if(v==='__paste')p=X.value.trim()?{id:'custom',title:'טקסט משלכם',text:X.value.trim()}:null;else p=ps.find(x=>x.id===v)||null;
    COMP.cur=p;$('#cmBox').hidden=!p;$('#cmOut').innerHTML='';if(p)cmSetup(p)};
  sel.onchange=load;X.oninput=load;
  if(src&&src.id==='custom'){sel.value='__src';load()}
}
function cmSetup(p){
  hush2();if(COMP.st&&COMP.st.on){COMP.st.on=false;listen.drop()}const words=p.text.split(/\s+/).filter(Boolean);const P=words.map(plainW);
  const S=COMP.st={p,words,P,st:words.map(()=>-1),t0:0,sec:0,timer:null,on:false,end:null,auto:listen.ok()};
  $('#cmT').textContent=p.title;const box=$('#cmW');box.innerHTML='';
  words.forEach((w,i)=>{const s=el('span','cw',w);s.dataset.i=i;s.onclick=()=>cmTap(i);box.appendChild(s);box.appendChild(document.createTextNode(' '))});
  $('#cmC').textContent='0:00';$('#cmS').textContent='';$('#cmGo').hidden=false;$('#cmStop').hidden=true;
  $('#cmGo').onclick=()=>{S.on=true;S.t0=Date.now();S.st=words.map(()=>-1);S.end=null;cmPaint();$('#cmGo').hidden=true;$('#cmStop').hidden=false;
    S.timer=setInterval(()=>{if(COMP.st!==S||!box.isConnected){S.on=false;clearInterval(S.timer);return}S.sec=(Date.now()-S.t0)/1000;$('#cmC').textContent=Math.floor(S.sec/60)+':'+String(Math.floor(S.sec%60)).padStart(2,'0')},250);
    if(S.auto){const ok=listen.start({onText:h=>{if(!S.on)return;S.heard=h;const st=alignRead(P,h.split(/\s+/).map(plainW).filter(Boolean));S.st=st;cmPaint()},onEnd:()=>{}});
      if(!ok){S.auto=false;$('#cmS').textContent='המיקרופון לא נפתח: מסמנים ביד.'}else $('#cmS').textContent='מקשיב…'}
    else $('#cmS').textContent='מקישים על מילה שנקראה לא נכון.'};
  $('#cmStop').onclick=async()=>{S.on=false;clearInterval(S.timer);S.sec=(Date.now()-S.t0)/1000;$('#cmStop').hidden=true;$('#cmGo').hidden=false;$('#cmGo').textContent='⟦refresh⟧ לקרוא שוב';
    if(S.auto){$('#cmS').textContent='מסיים…';const h=await listen.stop();if(h){S.heard=h;S.st=alignRead(P,h.split(/\s+/).map(plainW).filter(Boolean))}}
    else{S.st=S.st.map(v=>v===-1?0:v)}
    const last=S.st.reduce((a,v,i)=>v===0||v===1?i:a,-1);S.end=last<0?words.length-1:last;
    for(let i=0;i<=S.end;i++)if(S.st[i]===-1)S.st[i]=0;
    $('#cmS').textContent='';cmPaint();cmResult()};
}
function cmTap(i){const S=COMP.st;if(!S)return;
  if(S.on&&!S.auto){S.st[i]=S.st[i]===1?-1:1;cmPaint();return}
  if(S.end==null)return;
  if(i>S.end){for(let j=S.end+1;j<=i;j++)S.st[j]=0;S.end=i}else S.st[i]=S.st[i]===0?1:S.st[i]===1?2:0;
  cmPaint();cmResult()}
function cmPaint(){const S=COMP.st;$$('#cmW .cw').forEach((s,i)=>{const v=S.st[i];s.className='cw'+(v===0?' ok':v===1?' bad':v===2?' skip':'')+(S.end!=null&&i>S.end?' far':'')})}
function cmCalc(){const S=COMP.st,n=S.end+1,bad=S.st.slice(0,n).filter(v=>v===1||v===2).length,sec=Math.max(1,S.sec);
  return {n,bad,sec:Math.round(sec),w:Math.round((n-bad)/(sec/60)),a:Math.round(100*(n-bad)/Math.max(1,n))}}
function cmResult(){
  const S=COMP.st,out=$('#cmOut'),C=cmCalc(),rd=W.read.api,miss=S.words.filter((w,i)=>i<=S.end&&(S.st[i]===1||S.st[i]===2));
  out.innerHTML=`<div class="card stack"><h2>התוצאה</h2><div class="tiles"><div class="tile"><span>מילים נכונות לדקה</span><b>${C.w}</b></div><div class="tile"><span>דיוק</span><b>${C.a}%</b></div><div class="tile"><span>מילים שנקראו</span><b>${C.n}/${S.words.length}</b></div><div class="tile"><span>שניות</span><b>${C.sec}</b></div></div>
    <p class="small muted" style="margin:0">ירוק: נקרא · אדום: נקרא אחרת · אפור מקווקו: דילג. מקישים על מילה כדי לשנות את הסימון, או על מילה אחרי הסוף כדי להזיז את המקום שבו עצר.</p>
    ${miss.length?`<p class="hw" style="margin:0">לתרגל: <b>${esc(miss.slice(0,12).join(' · '))}</b></p>`:''}
    <div class="row" id="cmA"></div><div id="cmF"></div></div>`;
  const A=$('#cmA');
  if(rd&&rd.addReading)btnIn(A,'⟦check⟧ המבוגר מאשר: לשמור','pri',e=>{rd.addReading(S.p.id,{w:C.w,a:C.a,s:C.sec,text:S.p.id==='custom'?S.p.text:''});toast('נשמר בשטף הקריאה. רואים בגרף ההתקדמות.',3500);e.currentTarget.disabled=true});
  if(aiOk()&&miss.length)btnIn(A,'⟦auto_awesome⟧ מה כדאי לתרגל?','ai',async e=>{const b=e.currentTarget,f=$('#cmF');busy(b,true,'חושב…');
    try{const r=await aiJSON(`ילד${curKid()&&curKid().age?' בן '+curKid().age:''} קרא בקול קטע. אלה המילים שהוא קרא לא נכון או דילג עליהן: ${JSON.stringify(miss.slice(0,20))}. הקטע: ${S.p.text.slice(0,1200)}
${S.heard?'מה שהמיקרופון שמע (לא מדויק, רק לעזר): '+S.heard.slice(0,800):''}
pattern: משפט אחד או שניים להורה: מה משותף למילים (אותיות, תנועות, אורך, מילים עם שווא), בזהירות ובלי לאבחן. tip: הצעה אחת לתרגול.`,{type:'object',additionalProperties:false,required:['pattern','tip'],properties:{pattern:{type:'string'},tip:{type:'string'}}},{tier:'default'});
      busy(b,false);f.innerHTML='<div class="rep stack"><p style="margin:0"></p><p class="note" style="margin:0"></p></div>';$('p',f).textContent=r.pattern;$('.note',f).textContent='הצעה: '+r.tip}catch(err){busy(b,false);errBox(f,err)}});
}

/* ============================================================
   10. Ask the data: a question in words, an answer and a chart
   ============================================================ */
const ASKQ=['האם הקריאה השתפרה החודש?','באיזה תחום בדיבור הוא הכי מתקדם?','כמה הוא תרגל בכל שבוע?','איך מתקדם ההיגוי?','מה הכי כדאי לתרגל השבוע?'];
/* the numbers are computed here; the AI only reads them and picks a chart */
function metricsOf(id){
  const D=data(id),M={},wk=k=>weekOf(k);
  const flu=((D.r&&D.r.flu)||[]).flatMap(p=>p.recs.map(r=>({d:r.d,w:r.w,a:r.a,t:p.title})));
  const byDay=(arr,f)=>{const o={};arr.forEach(x=>{const v=f(x);if(v!=null)(o[x.d]=o[x.d]||[]).push(v)});return Object.keys(o).sort().map(d=>({x:d,y:Math.round(o[d].reduce((a,b)=>a+b,0)/o[d].length)}))};
  M.read_speed={t:'מהירות קריאה (מילים נכונות לדקה)',kind:'line',pts:byDay(flu,x=>x.w)};
  M.read_acc={t:'דיוק בקריאה (%)',kind:'line',unit:'%',pts:byDay(flu,x=>x.a)};
  const ss=(D.s&&D.s.sessions)||[];
  const wkc={};ss.forEach(s=>{const k=wk(s.d);wkc[k]=(wkc[k]||0)+1});M.speak_sessions_week={t:'תרגולי דיבור בשבוע',kind:'col',pts:Object.keys(wkc).sort().slice(-12).map(k=>({x:k,y:wkc[k]}))};
  const wka={};ss.filter(s=>s.t).forEach(s=>{const k=wk(s.d);(wka[k]=wka[k]||[]).push(s.p)});M.speak_acc_week={t:'דיוק בדיבור, ממוצע שבועי (%)',kind:'col',unit:'%',pts:Object.keys(wka).sort().slice(-12).map(k=>({x:k,y:Math.round(wka[k].reduce((a,b)=>a+b,0)/wka[k].length)}))};
  const ar={};ss.filter(s=>s.t).forEach(s=>{(ar[s.area]=ar[s.area]||[]).push(s.p)});M.speak_by_area={t:'דיוק לפי תחום בדיבור (%)',kind:'bars',unit:'%',pts:Object.keys(ar).map(k=>({x:k,y:Math.round(ar[k].reduce((a,b)=>a+b,0)/ar[k].length)}))};
  ((D.s&&D.s.artic)||[]).forEach(a=>{M['artic_'+a.sound]={t:'היגוי '+a.sound+': אחוז הצלחה',kind:'line',unit:'%',pts:(a.h||[]).filter(h=>h.d).map(h=>({x:h.d,y:h.p}))}});
  const days=(D.r&&D.r.days)||{};const wks={};Object.keys(days).forEach(d=>{const k=wk(d);wks[k]=(wks[k]||0)+days[d]});M.read_stars_week={t:'כוכבים בקריאה בשבוע',kind:'col',pts:Object.keys(wks).sort().slice(-12).map(k=>({x:k,y:wks[k]}))};
  const ran=(D.r&&D.r.ran)||[];if(ran.length)M.ran={t:'שיום מהיר (שניות, פחות זה טוב)',kind:'line',pts:ran.map(r=>({x:r.d,y:r.s}))};
  const fr=xk(id).free||[];if(fr.length)M.free_mlu={t:'אורך משפט בדיבור חופשי (מילים)',kind:'line',pts:fr.map(f=>({x:f.d,y:f.mlu}))};
  Object.keys(M).forEach(k=>{if(!M[k].pts.length)delete M[k]});return M;
}
const ASK_SCHEMA={type:'object',additionalProperties:false,required:['answer','metric','also'],properties:{answer:{type:'string'},metric:{type:'string'},also:{type:'string'}}};
function tabAsk(t){
  t.innerHTML=`<div class="card stack"><h2>שאלו את הנתונים</h2><p class="muted" style="margin:0">שואלים על ההתקדמות של ${esc(kidName())} במילים פשוטות. המספרים מחושבים כאן מהתרגולים, וה-AI קורא אותם, עונה ובוחר גרף.</p>
    <div class="chips" id="akC">${ASKQ.map(q=>`<button type="button" class="chip">${esc(q)}</button>`).join('')}</div>
    <div class="composer"><input type="text" id="akIn" maxlength="200" placeholder="מה תרצו לדעת?" style="flex:1"><button class="btn ai" id="akGo" type="button">לשאול</button></div></div><div id="akOut" class="out" style="margin-top:18px"></div>`;
  $$('#akC .chip').forEach(c=>c.onclick=()=>{$('#akIn').value=c.textContent;$('#akGo').click()});
  $('#akIn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('#akGo').click()}};
  $('#akGo').onclick=async()=>{const q=$('#akIn').value.trim(),btn=$('#akGo'),out=$('#akOut');if(!q)return;const M=metricsOf();
    if(!Object.keys(M).length){out.innerHTML='<div class="note">עוד אין מספיק נתונים. אחרי כמה תרגולים יהיה על מה לשאול.</div>';return}
    const task=`הורה או מלמד שואלים על ההתקדמות של ילד: "${q}"
הנה הנתונים, מחושבים מהתרגולים (לכל מדד: t=שם, pts=נקודות, x=תאריך או תחילת שבוע או תחום, y=ערך): ${JSON.stringify(Object.fromEntries(Object.entries(M).map(([k,v])=>[k,{t:v.t,pts:v.pts.slice(-30)}])))}
סיכום נוסף: ${JSON.stringify({speak:sumOf('speak'),read:sumOf('read')})}
answer: תשובה ישירה בשניים עד ארבעה משפטים, לפי המספרים בלבד. אם אין בנתונים תשובה, אמור זאת בפשטות. אל תאבחן.
metric: המפתח של המדד שהכי מתאים להראות בגרף (אחד מ: ${Object.keys(M).join(', ')}), או ריק אם אין. also: משפט אחד, מה עוד כדאי לבדוק או לתרגל.`;
    busy(btn,true,'בודק…');think(out,'ה-AI קורא את הנתונים…');
    try{const r=await aiJSON(task,ASK_SCHEMA,{tier:'default'});busy(btn,false);
      out.innerHTML=`<div class="card stack rep"><p class="big" id="akA" style="margin:0"></p><div id="akCh"></div><p class="small muted" id="akAl" style="margin:0"></p></div>`;
      $('#akA').textContent=r.answer;$('#akAl').textContent=r.also||'';const m=M[r.metric];
      if(m){const h=$('#akCh');h.appendChild(el('h3',null,m.t));const host=el('div');h.appendChild(host);
        if(m.kind==='line'&&m.pts.length>1){const P=m.pts.map(p=>({x:dnum(p.x),y:p.y,tip:dshort(p.x)}));lineChart(host,{pts:P,label:m.t,color:'var(--c1)',trend:P.length>=3?lsq(P):null,fmt:v=>v+(m.unit||'')})}
        else colChart(host,{bars:m.pts.map(p=>({l:m.kind==='bars'?p.x:dshort(p.x),v:p.y,tip:m.kind==='bars'?p.x:'שבוע '+dshort(p.x)})),label:m.t,color:'var(--c2)',unit:m.unit||'',yMax:m.unit==='%'?100:0});
        h.insertAdjacentHTML('beforeend',tableOf(['',m.t],m.pts.map(p=>[/^\d{4}-/.test(p.x)?dshort(p.x):p.x,String(p.y)])))}
    }catch(e){busy(btn,false);errBox(out,e)}};
}

/* ============================================================
   12. AAC communication board: tap a picture, the program says it
   ============================================================ */
const AAC_BASE=[
  {id:'base',title:'בסיסי',cells:[['אני רוצה','🙋‍♂️'],['עוד','➕'],['די','✋'],['כן','👍'],['לא','👎'],['עזרה','🆘'],['לשתות','🥤'],['לאכול','🍽️'],['לשירותים','🚽'],['כואב לי','🤕'],['לשחק','🧸'],['הביתה','🏠'],['תודה','🙏'],['סליחה','😔'],['אני לא יודע','🤷‍♂️'],['לחכות','⏳']]},
  {id:'food',title:'אוכל',cells:[['מים','💧'],['חלב','🥛'],['לחם','🍞'],['תפוח','🍎'],['בננה','🍌'],['ביצה','🥚'],['גבינה','🧀'],['עוגה','🍰'],['שוקו','🍫'],['מרק','🍲'],['אורז','🍚'],['עוד','➕']]},
  {id:'feel',title:'רגשות',cells:[['שמח','😀'],['עצוב','😢'],['כועס','😠'],['מפחד','😨'],['עייף','😴'],['רעב','🍽️'],['צמא','🥤'],['חם לי','🥵'],['קר לי','🥶'],['משעמם','😐'],['רוצה חיבוק','🤗'],['רוצה לבד','🚪']]},
  {id:'shabbat',title:'שבת',cells:[['שבת שלום','🕯️'],['קידוש','🍷'],['חלה','🍞'],['בית הכנסת','🕍'],['סידור','📖'],['זמירות','🎶'],['דגים','🐟'],['עוף','🍗'],['סעודה','🍽️'],['לישון','🛏️'],['לטייל','🌳'],['הבדלה','🕯️']]},
  {id:'cheder',title:'בחדר',cells:[['המלמד','👨‍🏫'],['חומש','📖'],['אות','🔤'],['להקשיב','👂'],['לשאול','❓'],['לא הבנתי','🤔'],['עוד פעם','🔁'],['הפסקה','⏸️'],['לצייר','🖍️'],['תיק','🎒'],['חבר','👦'],['סיימתי','✅']]}
].map(b=>({id:b.id,title:b.title,cells:b.cells.map(([t,e])=>({t,e}))}));
const AAC_SCHEMA={type:'object',additionalProperties:false,required:['title','cells'],properties:{title:{type:'string'},cells:{type:'array',items:{type:'object',additionalProperties:false,required:['t','e'],properties:{t:{type:'string'},e:{type:'string'}}}}}};
const AAC={strip:[],edit:false};
function aacData(){const x=xk();if(!x.aac)x.aac={boards:clone(AAC_BASE),cur:'base'};return x.aac}
function tabAAC(t){
  const A=aacData(),b=A.boards.find(z=>z.id===A.cur)||A.boards[0];A.cur=b.id;
  t.innerHTML=`<div class="card stack aac"><div class="row" style="justify-content:space-between"><h2>לוח תקשורת</h2><div class="row"><button class="btn sm" id="aaE" type="button" aria-pressed="${AAC.edit}">⟦edit⟧ ${AAC.edit?'סיום עריכה':'עריכה'}</button><button class="btn sm" id="aaF" type="button">⟦fullscreen⟧ מסך מלא</button></div></div>
    <div class="chips" id="aaB">${A.boards.map(z=>`<button type="button" class="chip" data-b="${esc(z.id)}" aria-pressed="${z.id===b.id}"></button>`).join('')}</div>
    <div class="strip2"><div class="sline" id="aaS" aria-live="polite"></div><button class="btn pri" id="aaSay" type="button">⟦volume_up⟧ להגיד</button><button class="btn" id="aaDel" type="button" aria-label="מחיקה">⟦backspace⟧</button><button class="btn" id="aaClr" type="button">ניקוי</button></div>
    <div class="agrid" id="aaG"></div>
    ${AAC.edit?`<div class="row"><button class="btn" id="aaAdd" type="button">+ תא חדש</button><label class="row" style="gap:6px">שם הלוח: <input type="text" id="aaRen" maxlength="30" style="width:160px" value="${esc(b.title)}"></label>${b.id==='base'?'':'<button class="btn" id="aaRm" type="button">⟦delete⟧ מחיקת הלוח</button>'}<button class="btn" id="aaReset" type="button">לוחות ההתחלה</button></div>`:''}
    <div class="row" style="align-items:flex-end"><label class="field" style="flex:1 1 260px"><span class="label">לוח חדש בעזרת AI</span><input type="text" id="aaNew" maxlength="80" placeholder="למשל: בגן המשחקים, בסוכה, נסיעה באוטובוס"></label><button class="btn ai" id="aaGo" type="button" ${aiOk()?'':'disabled'}>⟦auto_awesome⟧ ליצור לוח</button></div>
    <p class="small muted" style="margin:0">הלוח עובד גם בלי AI ובלי אינטרנט (הקול לפי המכשיר). הלוחות נשמרים לכל ילד.</p></div>`;
  $$('#aaB .chip').forEach(c=>{c.textContent=A.boards.find(z=>z.id===c.dataset.b).title;c.onclick=()=>{A.cur=c.dataset.b;saveX();tabAAC(t)}});
  const g=$('#aaG');
  b.cells.forEach((c,i)=>{
    if(AAC.edit){const x=el('div','acell ed');x.innerHTML='<input class="ae" maxlength="8" aria-label="תמונה (אמוג\'י)"><input class="at" maxlength="30" aria-label="המילה"><button class="tb-x" type="button" aria-label="מחיקת התא">⟦close⟧</button>';
      $('.ae',x).value=c.e;$('.at',x).value=c.t;$('.ae',x).onchange=e=>{c.e=safeEmoji(e.target.value);e.target.value=c.e;saveX()};$('.at',x).onchange=e=>{if(e.target.value.trim()){c.t=e.target.value.trim().slice(0,30);saveX()}};
      $('button',x).onclick=()=>{b.cells.splice(i,1);saveX();tabAAC(t)};g.appendChild(x);return}
    const x=el('button','acell');x.type='button';x.innerHTML='<span class="e" aria-hidden="true"></span><b></b>';$('.e',x).textContent=c.e;$('b',x).textContent=c.t;x.setAttribute('aria-label',c.t);
    x.onclick=()=>{AAC.strip.push(c);drawS();sayIt(c.t)};g.appendChild(x)});
  const drawS=()=>{const s=$('#aaS');s.innerHTML='';AAC.strip.forEach(c=>{const x=el('span','schip');x.appendChild(el('span',null,c.e+' '));x.appendChild(el('b',null,c.t));s.appendChild(x)});if(!AAC.strip.length)s.appendChild(el('span','muted small','לוחצים על תמונות כדי לבנות משפט'))};drawS();
  $('#aaSay').onclick=()=>{if(AAC.strip.length)sayIt(AAC.strip.map(c=>c.t).join(' '))};$('#aaDel').onclick=()=>{AAC.strip.pop();drawS()};$('#aaClr').onclick=()=>{AAC.strip=[];drawS()};
  $('#aaE').onclick=()=>{AAC.edit=!AAC.edit;tabAAC(t)};
  $('#aaF').onclick=()=>{const c=$('.aac');if(document.fullscreenElement)document.exitFullscreen();else if(c.requestFullscreen)c.requestFullscreen().catch(()=>{})};
  if(AAC.edit){$('#aaAdd').onclick=()=>{b.cells.push({t:'מילה',e:'🔹'});saveX();tabAAC(t);const l=$$('#aaG .at').pop();if(l){l.focus();l.select()}};
    $('#aaRen').onchange=e=>{if(e.target.value.trim()){b.title=e.target.value.trim().slice(0,30);saveX();tabAAC(t)}};
    const twice=(id,fn)=>{const x=$(id);if(!x)return;x.onclick=()=>{if(x.dataset.sure){fn();return}x.dataset.sure='1';x.textContent='ללחוץ שוב לאישור';later(()=>{if(x.isConnected){delete x.dataset.sure;x.textContent=x.dataset.l}},4000)};x.dataset.l=x.textContent};
    twice('#aaRm',()=>{A.boards=A.boards.filter(z=>z!==b);A.cur='base';saveX();tabAAC(t)});
    twice('#aaReset',()=>{const own=A.boards.filter(z=>!AAC_BASE.some(y=>y.id===z.id));A.boards=clone(AAC_BASE).concat(own);A.cur='base';saveX();tabAAC(t)})}
  $('#aaGo').onclick=async()=>{const sit=$('#aaNew').value.trim(),btn=$('#aaGo');if(!sit){toast('כתבו לאיזה מצב הלוח');return}
    busy(btn,true,'יוצר…');
    try{const r=await aiJSON(`צור לוח תקשורת תומכת חליפית (תת"ח) לילד, למצב: ${sit}. ${ageLine()}
cells: 12 עד 16 תאים: המילים והביטויים שילד הכי צריך במצב הזה (בקשות, דברים, פעולות, רגשות, "עוד", "די", "עזרה"). t = מילה או ביטוי קצר מאוד בלי ניקוד. e = אמוג'י אחד ברור (חפץ, מקום, פעולה, בעל חיים, או ילד; בלי אמוג'י של נשים). title: שם קצר ללוח.`,AAC_SCHEMA,{tier:'default'});
      busy(btn,false);const nb={id:'a'+Date.now().toString(36),title:String(r.title||sit).slice(0,30),cells:(r.cells||[]).filter(c=>c&&c.t).slice(0,20).map(c=>({t:String(c.t).slice(0,30),e:safeEmoji(c.e)}))};
      if(!nb.cells.length)throw {code:'invalid_json'};A.boards.push(nb);A.cur=nb.id;saveX();tabAAC(t);toast('הלוח החדש מוכן')}catch(e){busy(btn,false);toast(errText(e),4000)}};
}

/* ============================================================
   15. The class: all the children together, for the melamed
   ============================================================ */
const CLS_SCHEMA={type:'object',additionalProperties:false,required:['groups','note'],properties:{groups:{type:'array',items:{type:'object',additionalProperties:false,required:['title','kids','focus','activity'],properties:{title:{type:'string'},kids:{type:'array',items:{type:'string'}},focus:{type:'string'},activity:{type:'string'}}}},note:{type:'string'}}};
function classRows(){
  return R.order.map(id=>{const k=R.kids[id],sp=sumOf('speak',id),rd=sumOf('read',id),D=data(id);
    const flu=((D.r&&D.r.flu)||[]).flatMap(p=>p.recs);const last=flu.slice().sort((a,b)=>a.d<b.d?-1:1).pop();
    const acc=sp&&sp.accuracyByArea&&sp.accuracyByArea.length?Math.round(sp.accuracyByArea.reduce((a,x)=>a+x.pct,0)/sp.accuracyByArea.length):null;
    let al=0;try{if(id===R.cur)al=alertsFor(id).length}catch(e){}
    return {id,name:k.name,ava:k.ava,age:k.age||'',grade:k.grade||'',week:(sp?sp.sessionsThisWeek:0)+(rd?rd.daysThisWeek:0),wcpm:last?last.w:null,racc:last?last.a:null,
      sacc:acc,artic:sp&&sp.articulation?sp.articulation.map(a=>a.sound+' '+String(a.level).split('.')[0]).join(', '):'',stars:rd?rd.stars:0,
      teach:D.r&&D.r.teach?D.r.teach.done+'/'+D.r.teach.of:'',spell:((D.r&&D.r.spelling)||[]).slice(0,2).map(s=>s.type).join(', '),weak:((sp&&sp.accuracyByArea)||[]).filter(a=>a.items>=5).sort((a,b)=>a.pct-b.pct).slice(0,2).map(a=>a.area).join(', '),al}});
}
function tabClass(t){
  const rows=classRows();
  t.innerHTML=`<div class="card stack"><div class="row" style="justify-content:space-between"><h2>מצב הכיתה</h2><div class="row"><button class="btn sm" id="clPr" type="button">⟦print⟧ הדפסה</button></div></div>
    <p class="muted" style="margin:0">כל הילדים ברשימה, במבט אחד. לוחצים על שם כדי לעבור לילד. ${rows.length<2?'כדי לראות כיתה, מוסיפים ילדים בדף "הילדים".':''}</p>
    <div class="tblw"><table class="tbl cls"><thead><tr><th>ילד</th><th>תרגולים השבוע</th><th>קריאה: מילים לדקה</th><th>דיוק קריאה</th><th>שיעורי קריאה</th><th>דיוק בדיבור</th><th>היגוי</th><th>לחזק</th></tr></thead><tbody id="clT"></tbody></table></div>
    <div class="row"><button class="btn ai lg" id="clGo" type="button" ${aiOk()&&rows.length>=2?'':'disabled'}>⟦auto_awesome⟧ לחלק לקבוצות עבודה</button><span class="small muted">${!aiOk()?'החלוקה לקבוצות ב-AI תופיע אחרי הגדרת הכלים החכמים.':rows.length<2?'צריך לפחות שני ילדים.':'השמות לא נשלחים ל-AI: רק מספרים.'}</span></div></div>
    <div id="clOut" class="out" style="margin-top:18px"></div>`;
  const tb=$('#clT');
  rows.forEach(r=>{const tr=el('tr');const n=el('td'),b=el('button','linkb');b.type='button';b.textContent=r.ava+' '+r.name;b.onclick=()=>setCur(r.id);n.appendChild(b);tr.appendChild(n);
    [r.week,r.wcpm==null?'–':r.wcpm,r.racc==null?'–':r.racc+'%',r.teach||'–',r.sacc==null?'–':r.sacc+'%',r.artic||'–',r.weak||r.spell||'–'].forEach((v,i)=>{const d=el('td',null,String(v));d.dataset.l=['תרגולים השבוע','מילים לדקה','דיוק קריאה','שיעורי קריאה','דיוק בדיבור','היגוי','לחזק'][i];tr.appendChild(d)});
    if(r.week===0)tr.classList.add('idle');tb.appendChild(tr)});
  $('#clPr').onclick=()=>printPage('מצב הכיתה',`<h1>מצב הכיתה</h1><p class="muted">${esc(hebDate())}</p><table><thead><tr><th>ילד</th><th>תרגולים השבוע</th><th>מילים לדקה</th><th>דיוק קריאה</th><th>שיעורי קריאה</th><th>דיוק בדיבור</th><th>היגוי</th><th>לחזק</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r.name)}</td><td>${r.week}</td><td>${r.wcpm==null?'–':r.wcpm}</td><td>${r.racc==null?'–':r.racc+'%'}</td><td>${esc(r.teach||'–')}</td><td>${r.sacc==null?'–':r.sacc+'%'}</td><td>${esc(r.artic||'–')}</td><td>${esc(r.weak||r.spell||'–')}</td></tr>`).join('')}</tbody></table>${$('#clOut').innerHTML?'<h2>קבוצות עבודה</h2>'+$('#clOut').innerText.split('\n').map(l=>l.trim()?`<p>${esc(l)}</p>`:'').join(''):''}`);
  $('#clGo').onclick=async()=>{const btn=$('#clGo'),out=$('#clOut');const anon=rows.map((r,i)=>({id:'ילד '+(i+1),age:r.age,grade:r.grade,practiceThisWeek:r.week,readingWCPM:r.wcpm,readingAcc:r.racc,readingLessons:r.teach,speechAcc:r.sacc,articulation:r.artic,weakAreas:r.weak,spelling:r.spell}));
    const task=`אתה עוזר למלמד או למורה לחלק את הילדים בכיתה לקבוצות עבודה קטנות לפי הצורך, לפי נתוני התרגול. הילדים מסומנים במספרים.
groups: 2 עד 5 קבוצות. title: שם קצר לקבוצה לפי הצורך המשותף. kids: המזהים (למשל "ילד 3"). focus: על מה עובדים, משפט אחד. activity: פעילות קבוצתית קצרה של 10 דקות בחדר, מעשית, בלי מסך.
note: משפט אחד: ילדים שכדאי לשים אליהם לב (למשל לא תרגלו השבוע), בלי לאבחן. כל ילד בקבוצה אחת בלבד.
הנתונים: ${JSON.stringify(anon)}`;
    busy(btn,true,'מחלק…');think(out,'ה-AI מחפש מה משותף לילדים…');
    try{const r=await aiJSON(task,CLS_SCHEMA,{tier:'default',noProf:true});busy(btn,false);
      const nm=s=>{const m=String(s).match(/\d+/);const x=m?rows[Number(m[0])-1]:null;return x?x.name:String(s)};
      out.innerHTML=`<div class="card stack rep"><h2>קבוצות עבודה</h2><p class="note" id="clN" style="margin:0"></p><div class="plan" id="clG"></div><p class="small muted" style="margin:0">הצעה של AI לפי הנתונים. המלמד מכיר את הילדים טוב יותר: משנים לפי שיקול דעת.</p></div>`;
      $('#clN').textContent=r.note||'';if(!r.note)$('#clN').remove();
      (r.groups||[]).forEach(g=>{const d=el('div','pi'),i=el('div');i.appendChild(el('b',null,g.title));i.appendChild(el('div','y',(g.kids||[]).map(nm).join(' · ')));i.appendChild(el('div','small',g.focus));i.appendChild(el('div','small muted','פעילות: '+g.activity));d.appendChild(i);$('#clG').appendChild(d)});
    }catch(e){busy(btn,false);errBox(out,e)}};
}
