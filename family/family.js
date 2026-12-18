const family=(()=>{
const tracks=[
 ['קריאה בקול','📖','קראו בקול, מילה אחת בכל פעם.','חכו כמה שניות. אם צריך, הצביעו על האות הראשונה, קראו יחד וחזרו למילה בסוף.',
 ['דָּג','סוּס','שֶׁמֶשׁ','סֵפֶר','יֶלֶד','גַּן','חַלּוֹן','כַּדּוּר','שָׁלוֹם'],
 ['דָּג קָטָן','סוּס לָבָן','שֶׁמֶשׁ חַמָּה','סֵפֶר חָדָשׁ','יֶלֶד שָׂמֵחַ','גַּן גָּדוֹל','חַלּוֹן פָּתוּחַ','כַּדּוּר אָדֹם','שָׁלוֹם לְכֻלָּם']],
 ['הבנת הוראות','🧩','הקריאו פעם אחת ותנו לילד זמן לפעול.','הדגימו את הפעולה הראשונה. אפשר להצביע או להיעזר בתמונות ולהתאים את התנועה לילד.',
 ['געו באף','הצביעו על הדלת','מחאו כף','הרימו יד','געו באוזן','חייכו','נופפו לשלום','הצביעו למעלה','געו בראש'],
 ['געו באף ואז מחאו כף','הצביעו על הדלת ואז על הרצפה','מחאו כף פעמיים ואז חייכו','הרימו יד ואז געו באף','געו באוזן ואז בראש','חייכו ואז נופפו לשלום','נופפו לשלום ואז מחאו כף','הצביעו למעלה ואז למטה','געו בראש ואז באוזן']],
 ['בניית משפט','💬','הציעו לתאר מה קורה בתמונה.','קבלו גם מילה או מחווה. הרחיבו את המסר במילה אחת בלי לדרוש חזרה.',
 ['🐕 ⚽|הכלב משחק','👧 🍎|הילדה אוכלת','🐈 💤|החתול ישן','👦 📖|הילד קורא','🐦 🌳|הציפור נחה','🧑‍🍳 🍲|הטבח מבשל','🐟 🌊|הדג שוחה','👧 🎨|הילדה מציירת','👦 🚲|הילד רוכב'],
 ['🐕 ⚽ 🌳|הכלב משחק בכדור ליד העץ','👧 🍎 🧺|הילדה שמה תפוח בסל','🐈 💤 🛏️|החתול ישן על המיטה','👦 📖 🏠|הילד קורא ספר בבית','🐦 🌳 ☀️|הציפור נחה על העץ בשמש','🧑‍🍳 🍲 🥕|הטבח מכין מרק גזר','🐟 🌊 🐚|הדג שוחה ליד צדף','👧 🎨 🌻|הילדה מציירת פרח','👦 🚲 🌳|הילד רוכב ליד העץ']],
 ['שיחה ותורות','🤝','שחקו בתורות. אפשר לענות בדיבור, בהצבעה או בתקשורת תומכת.','בחרו ראשונים, ספרו מה העדפתם וחכו לתגובה. כל בחירה מתקבלת, כולל ״משהו אחר״.',
 ['🍎 🍌','🐈 🐕','🎨 🎵','🌊 🌳','⚽ 🚲','📖 🧩','🥛 💧','🌞 🌙','🚂 🚌'],
 ['🍎 🍌','🐈 🐕','🎨 🎵','🌊 🌳','⚽ 🚲','📖 🧩','🥛 💧','🌞 🌙','🚂 🚌']]
]
const key=id=>'family-v1-'+id
let owner,store,screen,rec
function load(){
 owner=R.cur;screen='menu'
 try{store=JSON.parse(localStorage.getItem(key(owner))||'null')}catch{}
 store=store?.id===owner?store:{id:owner,goal:0,rows:[],plan:null}
}
function save(){try{localStorage.setItem(key(owner),JSON.stringify(store))}catch{toast('השמירה נכשלה. הנתונים זמניים בלבד')}}
function stop(){window.speechSynthesis?.cancel();if(rec){rec.onresult=rec.onerror=rec.onend=null;rec.abort();rec=null}}
function pickList(g,l){
 let rows=store.rows.filter(r=>r.g===g&&r.l===l), recent=new Map()
 for(const r of rows){recent.delete(r.i);recent.set(r.i,r)}
 let retry=[...recent.values()].filter(r=>r.help).map(r=>r.i)
 let all=Array.from({length:9},(_,i)=>(rows.length+i)%9)
 let list=[...new Set([...retry.slice(0,1),...all.filter(i=>!recent.has(i)),...recent.keys()])].slice(0,3)
 return {list,retry}
}
function begin(g,l,assigned=false){
 let {list,retry}=pickList(g,l)
 if(assigned)list=store.assignment.list
 store.goal=g;store.plan={g,l,list,n:0,date:dkey(),review:retry.includes(list[0]),solo:0};save();open('task')
}
function open(s){stop();screen=s;draw();window.scrollTo(0,0)}
function record(help){
 const p=store.plan;if(!p||p.n>=3||owner!==R.cur||screen!=='task')return
 store.rows.push({d:dkey(),g:p.g,l:p.l,i:p.list[p.n],help})
 if(!help)p.solo++
 p.n++;save();open(p.n===3?'done':'task')
}
const button=(t,act,cls='')=>'<button type="button" class="btn '+cls+'" onclick="family.'+act+'">'+t+'</button>'
function homePrompt(){
 let s
 try{s=JSON.parse(localStorage.getItem(key(R.cur)))}catch{}
 if(!s?.plan)return 'שלוש משימות קצרות עם הדרכה להורים'
 const p=s.plan
 return (p.n<3?'ממשיכים ב'+tracks[p.g][0]+' · '+p.n+' מתוך 3':p.date===dkey()?'השלמתם היום תרגול ב'+tracks[p.g][0]+' · אפשר לצפות בדוח':'תרגול אחרון · '+tracks[p.g][0])
}
const questions=[
 ['מה תרצו לתרגל?',tracks.map(t=>t[0])],
 ['מה נוח כרגע בקריאה?',['עדיין לומדים אותיות','מילים בודדות','צירופים ומשפטים']],
 ['מה אורך התרגול הרצוי?',['סבב אחד · 3 משימות','שני סבבים · 6 משימות']],
 ['איזו תמיכה נוחה לילד?',['הדגמה בקול','הצבעה או מחווה','זמן שקט לחשוב']],
 ['איך להציג טקסט?',['רגיל','מוגדל ומרווח']]
]
const titles=['מטרה','קריאה','היקף','תמיכה','תצוגה']
let draft=null
function vault(){return '<h1>גיבוי מוצפן</h1><p>הגיבוי כולל את הבחירות, המשימות והסימונים בתרגול המשפחתי בלבד. שאר העולמות והספרייה נשמרים בנפרד. שמרו את הסיסמה במקום בטוח. אין אפשרות לשחזר אותה.</p><label>סיסמה של 12 תווים לפחות<input class="fSelect" id="secret" type="password" autocomplete="new-password"></label>'+button('הורדת גיבוי','backup(false)','pri')+'<label>בחירת קובץ לשחזור<input class="fSelect" type="file" id="restore" accept=".json"></label>'+button('שחזור לפרופיל הנוכחי','backup(true)')+'<div id="vaultStatus" role="status"></div>'+button('חזרה',"open('menu')")}
const validIndex=(x,n)=>Number.isInteger(x)&&x>=0&&x<n
function validate(x){
 const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)
 const track=p=>validIndex(p.g,4)&&validIndex(p.l,2)
 const plan=p=>!p||(track(p)&&Array.isArray(p.list)&&p.list.length===3&&p.list.every(i=>validIndex(i,9))&&date(p.date||p.d))
 if(!Array.isArray(x.rows)||!x.rows.every(r=>track(r)&&validIndex(r.i,9)&&date(r.d)&&typeof r.help==='boolean')||
 !plan(x.plan)||!plan(x.assignment)||x.assignment&&!date(x.assignment.d)||x.plan&&(!validIndex(x.plan.n,4)||!validIndex(x.plan.solo,4))||
 x.profile&&(!Array.isArray(x.profile)||x.profile.length!==5||!x.profile.every((a,i)=>validIndex(a,questions[i][1].length))||!Array.isArray(x.baseline.answers)||x.baseline.answers.length!==3||!x.baseline.answers.every(a=>validIndex(a,3))||!validIndex(x.baseline.start,x.rows.length+1)))throw Error()
}
async function backup(importing){
 const status=$('#vaultStatus'),who=owner,pw=$('#secret').value
 if(pw.length<12){status.textContent='בחרו סיסמה של 12 תווים לפחות';return}
 if(!window.crypto?.subtle){status.textContent='ההצפנה דורשת דפדפן עדכני וחיבור מאובטח או localhost';return}
 try{
 let file=$('#restore').files[0]
 if(importing&&(!file||file.size>5000000))throw Error()
 const bytes=n=>crypto.getRandomValues(new Uint8Array(n)),from=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),to=b=>btoa(Array.from(new Uint8Array(b),n=>String.fromCharCode(n)).join(''))
 const source=importing?JSON.parse(await file.text()):null
 const salt=importing?from(source.s):bytes(16),iv=importing?from(source.i):bytes(12)
 const encode=t=>new TextEncoder().encode(t)
 const secret=await crypto.subtle.importKey('raw',encode(pw),'PBKDF2',false,['deriveKey'])
 const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},secret,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 if(owner!==who||!status.isConnected)return
 let alg={name:'AES-GCM',iv}
 if(importing){
 const data=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(alg,k,from(source.c))))
 validate(data)
 if(owner!==who||!status.isConnected||!confirm('להחליף את נתוני התרגול המשפחתי של '+curKid().name+' בגיבוי?'))return
 data.id=who;localStorage.setItem(key(who),JSON.stringify(data));store=data;open('menu');toast('הגיבוי שוחזר')
 }else{
 const c=to(await crypto.subtle.encrypt(alg,k,encode(JSON.stringify(store))))
 if(!status.isConnected)return
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({s:to(salt),i:to(iv),c})],{type:'application/json'}));a.download='family-'+dkey()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 status.textContent='קובץ הגיבוי הוכן להורדה';$('#secret').value=''
 }
 }catch{status.textContent='הפעולה לא הושלמה. בדקו את הסיסמה, הקובץ ומקום האחסון.'}
}

function setup(){
 return '<h1>היכרות קצרה</h1><p>אין צורך בשם מלא או במידע רפואי. אפשר לשנות את הבחירות בכל עת.</p>'+questions.map(([q,options],i)=>'<label>'+q+'<select class="fSelect" id="q'+i+'">'+options.map((a,j)=>'<option value="'+j+'" '+((store.profile?.[i]??0)===j?'selected':'')+'>'+a+'</option>').join('')+'</select></label>').join('')+button('להתנסות קצרה','sample(-1)','pri')+button('חזרה',"open('menu')")
}
function sample(v){
 if(v===-1){draft={values:questions.map((_,i)=>Number($('#q'+i).value)),answers:[]}}
 else if(draft&&screen==='checkup')draft.answers.push(v)
 else return
 if(draft.answers.length===3){
 store.profile=draft.values;store.baseline={d:dkey(),answers:draft.answers,start:store.rows.length};save();draft=null;open('menu');return}
 open('checkup')
}
function checkup(){
 const n=draft.answers.length,g=draft.values[0],t=tracks[g]
 let cue=t[4+(n===2?1:0)][6+n].split('|')[0]
 let intro=t[2]
 if(g===0&&draft.values[1]===0){cue=['מ','ש','ד'][n];intro='בקשו לזהות את האות או להפיק צליל מתאים.'}
 return '<small>היכרות · '+(n+1)+' מתוך 3</small><h2>'+intro+'</h2><div class="fStim">'+cue+'</div><p>זו דגימה קצרה לבחירת תרגול בלבד. אפשר לדלג.</p><div class="row">'+button('לבד','sample(1)','pri')+button('עם עזרה','sample(0)')+button('דילוג','sample(2)')+'</div>'+button('ביטול',"open('menu')")
}
function daily(){
 if(!store.profile)return '<div class="fNote"><h2>בפעם הראשונה כאן?</h2><p>חמש בחירות ושלוש משימות קצרות יעזרו להתאים את התרגול.</p>'+button('היכרות ובחירת רמה',"open('setup')",'pri')+'</div>'
 let [g,r,count,support]=store.profile
 const recent=store.rows.slice(store.baseline.start).filter(x=>x.g===g).slice(-3)
 const total=(count+1)*3,n=store.rows.filter(x=>x.d===dkey()&&x.g===g).length
 const independent=store.baseline.answers.filter(x=>x===1).length
 const l=Number((recent.length===3?recent.every(x=>!x.help):independent===3&&!recent.some(x=>x.help))&&(g!==0||r===2))
 const early=g===0&&r===0
 const resume=store.plan?.n<3
 let action=early?button('לתרגול אותיות','letters()','pri'):n>=total?'<b>הגעתם ליעד להיום!</b>':resume?'יש סבב פתוח למטה. אפשר לסיים אותו לפני התחלת פעילות נוספת.':button('מתחילים סבב','begin('+g+','+l+')','pri')
 return '<section class="fNote"><h2>היום · '+(early?'הכרת אותיות':tracks[g][0]+' · '+(l?'אתגר':'בסיס'))+'</h2><p>בהיכרות הושלמו עצמאית '+independent+' מתוך '+store.baseline.answers.filter(x=>x!==2).length+' משימות שנוסו. '+(recent.length===3?'הרמה מתחשבת גם בשלוש המשימות האחרונות.':'')+'</p>'+(early?'<p>התחילו בזיהוי אותיות לפני מעבר למילים.</p>':'<progress max="'+total+'" value="'+Math.min(total,n)+'"></progress><p>'+n+' משימות היום · יעד '+total+'</p>')+'<div class="row">'+action+button('עדכון בחירות',"open('setup')")+'</div></section>'
}
function letters(){
 if(W.read.api){W.read.api.open('letters');go('#/read')}else toast('התרגול עדיין נטען')
}
function say(){
 const voice=window.speechSynthesis?.getVoices().find(v=>/^he/i.test(v.lang)&&v.localService)
 if(!voice){toast('אין קול עברי מקומי זמין. אפשר להקריא בקול.');return}
 const u=new SpeechSynthesisUtterance($('.fStim').textContent);u.voice=voice;u.lang=voice.lang;u.rate=.8
 window.speechSynthesis.cancel();window.speechSynthesis.speak(u)
}
function studio(){
 const config=store.assignment
 return '<h1>דף עבודה למורה ולקלינאית</h1><p>תכנון משותף במכשיר המשפחה. רק הבחירות שיוצגו כאן ייכללו בדף להדפסה.</p><label class="noPrint">תחום<select id="assignG" class="fSelect">'+tracks.map((t,i)=>'<option value="'+i+'" '+(config?.g===i?'selected':'')+'>'+t[0]+'</option>').join('')+'</select></label><label class="noPrint">רמה<select id="assignL" class="fSelect"><option value="0">בסיס</option><option value="1" '+(config?.l?'selected':'')+'>אתגר</option></select></label><div class="row noPrint">'+button('שמירת משימה','assign()','pri')+button('חזרה',"open('menu')")+'</div>'+(config?'<h2>'+tracks[config.g][0]+' · '+(config.l?'אתגר':'בסיס')+' · '+config.d+'</h2><p>'+tracks[config.g][2]+'</p><p>'+tracks[config.g][3]+'</p>'+config.list.map(i=>'<div class="fNote">'+tracks[config.g][4+config.l][i].split('|')[0]+'　 □ לבד　 □ עם עזרה</div>').join('')+'<div class="row noPrint">'+button('הדפסה','print()')+button('הסרת משימה','unassign()')+'</div>':'')
}
function assign(){
 const g=Number($('#assignG').value),l=Number($('#assignL').value)
 store.assignment={g,l,d:dkey(),list:pickList(g,l).list};save();open('studio')
}
function unassign(){delete store.assignment;save();open('studio')}
function bookSummary(){
 try{let rows=JSON.parse(localStorage.getItem('beyachad-books-1-'+owner)||'[]').filter(r=>dayDiff(dkey(new Date(r.time)),dkey())<7)
 return '<p>בספריית המשפחה · '+rows.length+' קריאות השבוע'+(rows.length?' · תשובות נכונות '+rows.reduce((a,b)=>a+b.correct,0)+' מתוך '+rows.length*2:'')+'</p>'}catch{return ''}
}
function compareWeek(){
 let fields=[0,1].map(i=>store.rows.filter(r=>{let age=dayDiff(r.d,dkey());return age>=i*7&&age<(i+1)*7}))
 return '<h2>השוואת שבועות</h2>'+fields.map((a,i)=>'<div><b>'+(i?'השבוע הקודם':'השבוע האחרון')+'</b> · '+a.length+' משימות, מהן '+a.filter(r=>!r.help).length+' עצמאיות<progress max="'+Math.max(...fields.map(x=>x.length),1)+'" value="'+a.length+'"></progress></div>').join('')+'<small>העמודות מציגות היקף תרגול. רמת המשימות עשויה להשתנות.</small>'
}

function menu(){
 let p=store.plan
 return `<h1>מה נתרגל יחד?</h1><p>בחרו מטרה אחת לשלוש משימות קצרות. אם צריך, אפשר לעצור ולחזור בהמשך.</p>
 ${p&&p.n<3?'<div class="fNote">'+tracks[p.g][0]+' · הושלמו '+p.n+' מתוך 3 '+button('ממשיכים','open(\'task\')','pri')+'<br>בחירת תרגול חדש תחליף את המשימות שנותרו. התוצאות שכבר סומנו נשמרות.</div>':''}
 ${daily()}
 ${store.assignment&&!(p?.n<3)?'<div class="fNote">משימה שנקבעה יחד · '+tracks[store.assignment.g][0]+' '+button('למשימה','begin('+store.assignment.g+','+store.assignment.l+',true)')+'</div>':''}
 <div class="row"><a class="btn" href="reading.html?child=${encodeURIComponent(owner)}">ספריית סיפורים אישית</a>${button('תכנון עם איש מקצוע',"open('studio')")}</div>
 <div class="fGrid">${tracks.map(([name,ic],g)=>{
 let r=store.rows.filter(x=>x.g===g),last=r.slice(-3),ready=last.length===3&&last.every(x=>!x.help&&!x.l)
 return `<article class="card"><h2>${ic} ${name}</h2><p>${!r.length?'מתחילים בהיכרות':ready?'שלוש הצלחות עצמאיות ברצף. אפשר לנסות אתגר.':last.some(x=>x.help)?'בחרו שוב באותה רמה כדי לחזור על משימה שדרשה עזרה.':'אפשר להמשיך באותו קצב.'}</p><div class="row">${button('בסיס','begin('+g+',0)',ready?'':'pri')}${button('אתגר','begin('+g+',1)',ready?'pri':'')}</div></article>`
 }).join('')}</div>
 <div class="row">${button('דוח למשפחה ולאיש המקצוע',"open('report')",'pri')}${button('גיבוי ושחזור',"open('vault')")}<a class="btn" href="#/kids">ניהול ילדים</a><a class="btn" href="reading.html">גרסת הקריאה הקודמת וההיסטוריה שלה</a></div>
 <p class="small muted">הנתונים של מסלול זה נשמרים לפי ילד בדפדפן הזה. בגרסה הקודמת יש פרופיל נפרד אחד. לשמירה על פרטיות השתמשו בכינוי.</p>`
}
function task(){
 const p=store.plan,t=tracks[p.g],item=t[4+p.l][p.list[p.n]].split('|')
 return `<div class="row"><b>${t[1]} ${t[0]} · ${p.l?'אתגר':'בסיס'}</b><span>משימה ${p.n+1} מתוך 3 ${!p.n&&p.review?'· חזרה':''}</span></div>
 <progress value="${p.n+1}" max="3"></progress><h2>${t[2]}</h2>
 <div class="fStim">${item[0]}</div>
 ${p.g<2?button('הקראה מקומית','say()'):''}
 ${store.profile?'<small>תמיכה שנבחרה · '+questions[3][1][store.profile[3]]+'</small>':''}
 ${p.g===3?'<h2>במה נבחר?</h2><p>'+(p.l?'אחרי הבחירה, הזמינו את הילד לשאול מה אתם מעדיפים או לסמן שעכשיו תורכם.':'תנו לכל אחד תור לבחור.')+'</p>':''}
 <details class="fNote"><summary>איך לעזור אם קשה?</summary>${t[3]} ${item[1]?'אפשר לומר ״'+item[1]+'״. גם תיאור אחר מתאים.':''}</details>
 ${!p.g?voice():''}
 <p>איך הושלמה המשימה?</p><div class="row">${button('באופן עצמאי','record(false)','pri')}${button('עם עזרה','record(true)')}${button('הפסקה',"open('menu')")}</div>`
}
function voice(){return `<details class="fNote"><summary>בדיקת תמלול בעברית · ניסיוני</summary><p>הורה יכול להקליד מה שמע או לאשר שימוש בזיהוי הקולי של הדפדפן. קול עשוי להישלח לספק הדפדפן. התמלול לא נשמר בדוח. הזיהוי עלול לטעות, במיוחד אצל ילדים.</p>
 ${window.SpeechRecognition||window.webkitSpeechRecognition?button('אני הורה ומאשר הפעלת מיקרופון','listen()'):'הזיהוי הקולי אינו זמין כאן. אפשר להקליד.'}
 <p><input id="fHeard" aria-label="מה נשמע" placeholder="מה שמעתם?" maxlength="100"> ${button('השוואה','compare()')}</p><div role="status" id="fResult"></div></details>`}
function compare(){
 const clean=s=>s.normalize('NFD').replace(/[^א-ת ]/g,'').trim().replace(/ +/g,' ')
 let p=store.plan,target=clean(tracks[0][4+p.l][p.list[p.n]]),heard=clean($('#fHeard').value)
 $('#fResult').textContent=!heard?'הקלידו מילה בעברית':(heard===target?'התמלול תואם לכתוב ללא ניקוד.':'הציפייה הייתה ״'+target+'״. התקבל ״'+heard+'״. בדקו יחד אם התמלול מדויק.')+' השוואת כתיב בלבד. אין כאן הערכת הגייה.'
}
function listen(){
 stop();const box=$('#fResult')
 try{rec=new (window.SpeechRecognition||window.webkitSpeechRecognition)();rec.lang='he-IL'
 rec.onresult=e=>{$('#fHeard').value=e.results[0][0].transcript;compare()}
 rec.onerror=()=>box.textContent='לא התקבל תמלול. אפשר להקליד.'
 rec.onend=()=>{rec=null;if(box.textContent==='מקשיבים…')box.textContent='אפשר לנסות שוב או להקליד.'}
 box.textContent='מקשיבים…';rec.start()}catch{box.textContent='לא ניתן להפעיל את המיקרופון.'}
}
function done(){
 let p=store.plan
 return `<h1>כל הכבוד על התרגול!</h1><p>השלמתם 3 משימות ב${tracks[p.g][0]}. מתוכן ${p.solo} באופן עצמאי.</p><div class="fNote"><b>מחוץ למסך</b><p>${['חפשו יחד מילה מוכרת על אריזת מזון או בספר.','תנו לילד לתת לכם הוראה בזמן סידור השולחן.','תארו יחד תמונה משפחתית. הוסיפו מילה למה שהילד אומר.','בארוחה הבאה, תנו לכל אחד תור לבחור מה להגיש.'][p.g]}</p></div><div class="row">${button('סיכום להורים',"open('report')",'pri')}${button('לבחירת פעילות',"open('menu')")}</div>`
}
function report(){
 let rows=store.rows.filter(r=>dayDiff(r.d,dkey())>=0&&dayDiff(r.d,dkey())<7),D=data()
 return `<h1>סיכום השבוע האחרון</h1><p>${esc(curKid().name)} · עד ${dkey()} · ימי תרגול משפחתי השבוע: ${new Set(rows.map(r=>r.d)).size}</p>
 <p>במסלולים המלאים השבוע · ${D.sumS?.sessionsThisWeek??'–'} תרגולי דיבור ו־${D.sumR?.daysThisWeek??'–'} ימי קריאה</p>
 ${bookSummary()}${compareWeek()}<h2>משימות עם ההורים</h2>${rows.length?'':'<p>טרם סומנו משימות בשבעת הימים האחרונים.</p>'}
 ${tracks.map((t,g)=>[0,1].map(l=>{
 let a=rows.filter(r=>r.g===g&&r.l===l);if(!a.length)return ''
 let n=a.filter(r=>!r.help).length,review=[...new Map(a.map(r=>[r.i,r])).values()].filter(r=>r.help).map(r=>t[4+l][r.i].split('|')[0])
 return `<div class="fNote"><b>${t[0]} · ${l?'אתגר':'בסיס'}</b><p>${n} באופן עצמאי · ${a.length-n} עם עזרה</p><progress max="${a.length}" value="${n}"></progress>${review.length?'<p>לחזרה · '+review.join(' / ')+'</p>':''}</div>`
 }).join('')).join('')}
 <div class="fNote"><b>לקראת המפגש הבא</b><p>בחרו דוגמה אחת שהצליחה בבית ודוגמה אחת שדרשה עזרה. שאלו באיזה רמז להשתמש ומה לנסות בסביבה אחרת.</p>
 <label for="fNoteText">הערה להדפסה בלבד · לא נשמרת</label>
 <textarea class="noPrint" style="width:100%;font:inherit" rows="3" id="fNoteText" maxlength="400" oninput="document.getElementById('fPaper').textContent=this.value"></textarea><div id="fPaper" style="white-space:pre-wrap;overflow-wrap:anywhere"></div></div>
 <p>הנתונים מבוססים על סימוני ההורים וכוללים חזרות. הם נועדו לשיחה עם איש המקצוע. שינוי תדירות מפגשים דורש הערכה מקצועית.</p>
 <div class="row noPrint">${button('הדפסה או שמירה כ־PDF','print()','pri')}${button('בחירת פעילות',"open('menu')")}<a class="btn" href="#/progress">התקדמות מלאה</a>${button('מחיקת נתוני המסלול','clear()')}</div>`
}
function draw(){
 if(owner!==R.cur||!store)load()
 if(!curKid())return
 const v=$('#view')
 v.innerHTML='<section class="family card '+(store.profile?.[4]?'fLarge':'')+'"><div class="row noPrint"><a href="#/">חזרה לבית</a> · תרגול משפחתי עם '+esc(curKid().name)+'</div>'+({menu,vault,report,task,done,setup,checkup,studio}[screen]())+'</section>'
}
function clear(){if(confirm('למחוק רק את נתוני התרגול המשפחתי של הילד הנבחר?')){localStorage.removeItem(key(owner));store=null;load();draw()}}
return {backup,assign,unassign,sample,say,letters,homePrompt,draw,begin,record,open,listen,compare,clear,stop,print:()=>window.print(),leave(){stop();owner=null},remove(id){try{localStorage.removeItem(key(id));localStorage.removeItem('beyachad-books-1-'+id);localStorage.removeItem('yachad-v1-'+id)}catch{}}}
})()
