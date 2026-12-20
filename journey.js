'use strict'
const $=s=>document.querySelector(s),app=$('#app'),notice=t=>$('#status').textContent=t
const levels=[
 ['🌱','יער המילים','קראו בקול את המילה','נסו לחבר את הצלילים לאט ואז לקרוא ברצף.','דָּג|גַּן|תּוּת|חָתוּל|כַּדּוּר|שָׁלוֹם|סֵפֶר|גֶּשֶׁם|בַּיִת'],
 ['⛵','מפרץ המשפטים','קראו בקול את המשפט','עצרו בסוף כל משפט וספרו מה קרה בו.','הַדָּג שָׂט|הַכֶּלֶב רָץ|הַסּוּס עָצַר|הַשֶּׁמֶשׁ זוֹרַחַת|דָּנָה אוֹכֶלֶת תַּפּוּחַ|הַחַלּוֹן פָּתוּחַ|הַגֶּשֶׁם יוֹרֵד|הַחָתוּל יָשֵׁן|דָּוִד קָרָא סֵפֶר'],
 ['🦋','גן ההקשבה','המבוגר מקריא והילד בוחר איך לבצע','אפשר להתאים את הפעולה ליכולת התנועה ולהדגים אחרי ניסיון ראשון.','הצביעו למעלה|געו באף|מחאו כף|חייכו ונופפו|געו באוזן ואז בראש|הצביעו על הדלת ואז למטה|הרימו יד ואז חייכו|מחאו כף ואז געו באף|נופפו ואז הצביעו למעלה'],
 ['🏕️','מחנה הסיפורים','ספרו מה יכול לקרות בתמונה','כל רעיון מתאים. אפשר גם להצביע או להשתמש בלוח תקשורת. הוסיפו פרט אחד לסיפור.','🐈 💤|👧 🍎|🐕 ⚽|🐟 🌊 🐚|👩‍🍳 🥕 🍲|☁️ 🌧️ ☂️|🌱 💧 🌻|🧒 📚 🏠|🐦 🌳 ☀️']
].map(([icon,name,prompt,hint,list])=>({icon,name,prompt,hint,words:list.split('|')}))
const rewards=['עלה זהב','מפרש קסום','כנפי פרפר','מדורת סיפורים'],tips=['כל ניסיון עוזר לי לגלות מה כדאי לתרגל.','אפשר לקחת הפסקה ולחזור אחר כך.','הכוכבים ניתנים על השתתפות, גם כשמבקשים עזרה.']
const fragment=location.hash.slice(1),profile=/^[a-zA-Z0-9_-]{1,90}$/.test(fragment)?fragment:'guest',storage='journey-1-'+profile
const empty=()=>({rows:[],run:null,plan:null,meets:[],coach:[]})
let data=empty(),account=null,screen='',tip=0,stream,recording,url,recognizer,gen=0,busy=false,preview=null,localOK=true
const idx=(x,n)=>Number.isInteger(x)&&x>=0&&x<n
function clean(x){
 if(!Array.isArray(x.rows)||x.rows.length>4800)throw Error('קובץ נתונים לא מתאים')
 let rows=x.rows.map(r=>{
 if(!idx(r.g,4)||!idx(r.i,9)||![0,1].includes(r.help)||!Number.isSafeInteger(r.time)||r.time<=0||r.time>Date.now()+86400000)throw Error('תוצאה לא תקינה')
 return {g:r.g,i:r.i,time:r.time,help:r.help}})
 let plan=null,run=null
 if(x.plan){if(!idx(x.plan.g,4)||!idx(x.plan.tip,3))throw Error('משימה לא תקינה');plan={g:x.plan.g,tip:x.plan.tip}}
 if(x.run){let {g,ids,n}=x.run;if(!idx(g,4)||!Array.isArray(ids)||ids.length!==3||ids.some(i=>!idx(i,9))||!idx(n,3))throw Error('סבב לא תקין');run={g,ids,n}}
 const meets=x.meets??[]
 if(!Array.isArray(meets)||meets.length>200)throw Error('נתוני מפגש לא תקינים')
 return {rows,plan,run,meets:meets.map(validateMeet),coach:validateCoach(x.coach??[])}
}
let snapshot=null,localPending=false,validSnapshot=false
function verifyLocal(){
 if(localStorage.getItem(storage)!==snapshot){
  load()
  map()
  throw Error('הנתונים השתנו בחלון אחר. הגרסה האחרונה נטענה. הפעולה האחרונה לא נשמרה, נסו שוב.')
 }
}
function load(){localPending=false;validSnapshot=false;try{snapshot=localStorage.getItem(storage);localOK=true;data=clean(JSON.parse(snapshot||'null')||empty());validSnapshot=true}catch{data=empty();localOK=false;notice('השמירה המקומית אינה זמינה. התרגול זמני בלבד.')}}
load()
function save(){
 if(account){account.dirty=true;return}
 if(localOK)try{
  verifyLocal()
  const next=JSON.stringify(data)
  localStorage.setItem(storage,next)
  snapshot=next
 }catch(err){if(err.name==='Error')throw err;localOK=false}
 if(!localOK){
  localPending=true
  notice('השמירה אינה זמינה. התוצאות זמניות בלבד.')
 }
}
function retryLocal(){
 if(account||!localPending)return
 if(!validSnapshot||localStorage.getItem(storage)!==snapshot)
  return notice('העותק המקומי השתנה או אינו קריא. שמרו גיבוי מוצפן לפני רענון.')
 const next=JSON.stringify(clean(data))
 try{localStorage.setItem(storage,next)}
 catch{return notice('השמירה עדיין אינה זמינה. אפשר לפנות מקום או לגבות לקובץ.')}
 snapshot=next;localOK=true;localPending=false
 map();notice('ההתקדמות נשמרה במכשיר.')
}
function pendingWarning(){
 return !account&&localPending?'<aside class="note" role="alert">יש התקדמות שלא נשמרה. רענון או סגירה עלולים למחוק אותה. '+B('ניסיון שמירה נוסף','retryLocal')+B('גיבוי מוצפן','backupPage')+'</aside>':''
}
const B=(text,action,cls='')=>'<button class="'+cls+'" data-do="'+action+'">'+text+'</button>'
function stop(){
 localJob?.abort();localJob=null
 if(toneContext){toneContext.close();toneContext=null}
 if($('#tonePlot'))$('#tonePlot').textContent='' 
 resetNarration()
 gen++;stream?.getTracks().forEach(t=>t.stop());stream=null
 if(recording?.state==='recording')recording.stop()
 recording=null
 for(const player of document.querySelectorAll('#listen audio,#audio audio')){
  player.pause();player.removeAttribute('src');player.load();player.remove()
 }
 const micButton=$('[data-do=mic]')
 if(micButton){
  micButton.disabled=false;micButton.textContent='מאשרים ומקליטים'
  $('#sound').textContent=''
  $('[data-do=discardAudio]').hidden=true
 }
 if(url)URL.revokeObjectURL(url);url=null
 if(recognizer){recognizer.onresult=recognizer.onerror=recognizer.onend=null;recognizer.abort();recognizer=null}
 window.speechSynthesis?.cancel()
}
function show(name,html){
 if(party33){party33.reset();party33=null}
 if(name!=='dialog29')round29=null
 if(name!=='chat')chat=null; samples=[]
 stop();screen=name
 document.querySelectorAll('nav button').forEach(el=>el.setAttribute('aria-current',el.dataset.do===name))
 app.innerHTML=pendingWarning()+html+'<footer><small>'+(account?(account.dirty?'יש שינויים במכשיר הזה. עברו לחשבון לשמירה בשרת.':'חשבון מסונכרן לגרסה '+account.rev):'תרגול מקומי · '+(profile==='guest'?'אורח':'פרופיל משפחתי'))+'</small></footer>'
 const h=$('h1');if(h){h.tabIndex=-1;h.focus()}scrollTo(0,0)
}
function hero(title,body){return '<div class="hero"><div><h1>'+title+'</h1>'+body+'</div>'+$('#owl').innerHTML+'</div>'}
const by=(g,rows=data.rows)=>rows.filter(r=>r.g===g)
function model(rows){
 // Beta(1,1) posterior mean, discounted evidence, per skill and item
 let a=1,b=1
 for(const r of rows){const w=2**(-Math.max(0,Date.now()-r.time)/2592000000);a+=r.help*w;b+=(1-r.help)*w}
 return a/(a+b)
}
function recommend(){
 const now=Date.now()
 let evidence=levels.map((_,g)=>({g,rows:by(g).filter(r=>r.time<=now&&now-r.time<=28*DAY)})).filter(x=>x.rows.length>=6&&new Set(x.rows.map(r=>r.i)).size>=3)
 return evidence.sort((a,b)=>model(b.rows)-model(a.rows))[0]
}
// Structured parent-mediated practice. Records are fixed choices only.
function validateMeet(m){
 const {goal,seed,start,time,steps,hint,ended}=m
 if(!idx(goal,4)||!idx(seed,6)||!idx(start,2)||!Number.isSafeInteger(time)||time<=0||!Array.isArray(steps)||steps.length>5||steps.some(a=>!idx(a,4))||!idx(hint,3)||typeof ended!=='boolean'||(!ended&&steps.length===5))throw Error('נתוני מפגש לא תקינים')
 return {goal,seed,start,time,steps,hint,ended}
}
const goals=[
 ['👂','הבנת הוראות','מבצעים פעולה אחת ואז מנסים שתי פעולות ברצף.','בזמן סידור השולחן בקשו להניח כוס. אם מתאים, הוסיפו פעולה שנייה.'],
 ['💬','בקשה ובחירה','מביעים רצון בדיבור, במחווה, בהצבעה או בלוח תקשורת.','במשחק הבא הציעו שתי אפשרויות אמיתיות וכבדו גם בחירה אחרת או סירוב.'],
 ['🌱','הרחבת מסר','מחברים בין דמות לפעולה ומוסיפים פרט.','בתמונה משפחתית תארו מה קורה והוסיפו פרט למה שהילד הביע.'],
 ['📚','סיפור ברצף','מספרים מה קרה קודם ומה קרה אחר כך.','לפני השינה בחרו שני אירועים מהיום וספרו עליהם לפי הסדר.']
]
const scenes=[
 ['🐶','⚽','🌳','כלב','כדור','הכלב משחק בכדור ליד העץ'],
 ['🐈','🛏️','🌙','חתול','מיטה','החתול ישן במיטה בלילה'],
 ['🐰','🥕','🏡','ארנב','גזר','הארנב אוכל גזר בבית'],
 ['🐦','🍎','🌳','ציפור','תפוח','הציפור מנקרת תפוח על העץ'],
 ['🧒','📖','🛋️','ילד','ספר','הילד קורא ספר על הספה'],
 ['👧','🧸','🏡','ילדה','דובי','הילדה מחבקת דובי בבית']
]
const tales=[
 ['🌱','💧','🌻','שתלנו שתיל','השקינו אותו','צמח פרח'],
 ['☁️','🌧️','☂️','הגיע ענן','ירד גשם','פתחנו מטרייה'],
 ['🧺','🍎','🥧','לקחנו סל','קטפנו תפוחים','אפינו עוגה'],
 ['🎁','🧸','😊','קיבלנו מתנה','מצאנו דובי','שמחנו'],
 ['🥣','🍪','😋','הכנו בצק','אפינו עוגיות','טעמנו אותן'],
 ['🏖️','🏰','🌊','הלכנו לים','בנינו ארמון בחול','גל שטף אותו']
]
const outcomes=['ללא רמז','עם עזרה','ניסינו ועדיין קשה','דילוג']
const stages=['היכרות','משחק משותף','עוד ניסיון','שינוי קטן','דוגמה חדשה']
const current=()=>data.meets.at(-1)
function levelAt(m,n){
 let l=m.start
 for(const v of m.steps.slice(0,n)){if(v===0)l=1;else if(v===1||v===2)l=0}
 return l
}
function promptFor(m,n){
 const k=(m.seed+n)%6,l=levelAt(m,n),[a,b,c,u,v,line]=scenes[k]
 const [i,j,z,first,then,last]=tales[k]
 switch(m.goal){
 case 0:{
 const rev=k%2===1
 return [[...(rev?[b,a]:[a,b]),c],l?'הצביעו קודם על '+u+' ואז על '+v:'איפה יש כאן '+u+'?',l?'חלקו את ההוראה לשניים. התחילו ב״איפה יש כאן '+u+'?״':'תארו את מה שמחפשים בלי להצביע עליו.', 'הצביעו על '+u+(l?' ואחר כך על '+v:'')+' ותארו את מה שעשיתם.',rev?[1,0]:[0,1]]
 }
 case 1:return [[a,b],l?'מה נבחר ומה נעשה עם זה?':'מה נבחר למשחק?', 'הציעו בקול ״'+u+' או '+v+'?״ ואפשרו גם סירוב.', 'הדגימו בחירה משלכם. ״בחרתי בתמונה של '+u+'״. עכשיו תנו לילד תור בלי לדרוש חזרה.']
 case 2:return [[a,b,c],l?'מה קורה כאן? הוסיפו איפה או מתי.':'מי בתמונה ומה קורה?', 'הצביעו על הדמות. התחילו ב״אני רואה…״ וחכו להמשך.', 'הציעו דוגמה אחת. ״'+line+'״. גם רעיון אחר מתאים.']
 case 3:return [l?[i,j,z]:[i,j],l?'מה קרה בהתחלה, באמצע ובסוף?':'מה קרה קודם ומה אחר כך?', 'התחילו ב״'+first+'״. הצביעו על התמונה הבאה וחכו.', 'ספרו יחד. ״'+first+', ואז '+then+(l?', ובסוף '+last:'')+'״. קבלו גם סיפור שונה.']
 }
}
function language(){
 const m=current(),open=m&&!m.ended
 show('map',hero('מפגש שפה עם נוּר','<p>חמש משימות קצרות עם מבוגר. הילד יכול לדבר, להצביע, לסמן או להשתמש באמצעי התקשורת הרגיל שלו.</p>'+B('מתי לפנות להערכה?','care')+' '+B('שיחה ותוכנית אישית','coach'))+
 '<div class="box"><b>לפני שמתחילים</b><p>זו גרסת תרגול ניסיונית. הנתונים נשמרים במסע המקומי או בחשבון בסנכרון ידני. התוכנה אינה מאבחנת או קובעת תדירות טיפול. נסו קודם כמבוגרים. אין צורך בשם או בהקלטה. עוצרים אם הילד מסרב או מתוסכל.</p>'+
 (open?'<div class="note">'+goals[m.goal][1]+' · '+m.steps.length+' מתוך 5 סומנו</div><div class="row">'+B('ממשיכים במשחק','stepMeet','primary')+B('סיום מוקדם','endMeet')+'</div>':
 '<h2>מה נרצה לתרגל?</h2><div class="grid">'+goals.map(([icon,title,desc],g)=>'<article><b>'+icon+' '+title+'</b><small>'+desc+'</small>'+B('בחירה והדגמה','introMeet:'+g,'primary')+'</article>').join('')+'</div>')+'</div>'+
 (data.meets.length?B('היסטוריה ודוח','historyMeet'):''))
}
function introMeet(g){
 const prev=data.meets.filter(m=>m.goal===g&&m.ended&&m.steps.some(v=>v!==3)).at(-1)
 let ready=prev&&prev.steps.filter(v=>v!==3).slice(-2).join('')==='00'
 const test={goal:g,seed:(data.meets.filter(m=>m.goal===g).length+5)%6,start:0,steps:[]}
 const [icons,q,,model]=promptFor(test,0)
 show('map','<div class="box"><h1>'+goals[g][1]+'</h1><p>הדגמה למבוגר בלבד · זו דוגמה נפרדת מהמשימות במפגש.</p><div class="target">'+icons.join(' ')+'</div><h2>'+q+'</h2><p>'+model+'</p><div class="note">'+(ready?'בשני הניסיונות האחרונים שנבדקו לא נדרש רמז. אפשר לנסות הרחבה.':'אפשר להתחיל בצעד אחד ולתת זמן לתגובה.')+'</div><p>בקשו את הסכמת הילד לשחק. התחילו רק אם הוא מעוניין.</p><div class="row">'+B('התחלה פשוטה','newMeet:'+g,ready?'':'primary')+B('התחלה מורחבת','newMeet:'+(g+4),ready?'primary':'')+B('חזרה','language')+'</div></div>')
}
function newMeet(code){
 if(current()&&!current().ended)return language()
 const goal=code%4
 if(data.meets.length>=200)return notice('הגיעו ל־200 מפגשים. הדפיסו את הסיכום לפני איפוס המסע.')
 data.meets.push({goal,seed:data.meets.filter(m=>m.goal===goal).length%6,start:Number(code>=4),time:Date.now(),steps:[],hint:0,ended:false})
 save();stepMeet()
}
let touches=[]
function describe(m,n,i){
 const k=(m.seed+n)%6
 if(m.goal===3)return tales[k][3+i]
 if(i===2)return ['עץ','ירח','בית','עץ','ספה','בית'][k]
 return scenes[k][3+(m.goal===0&&k%2?1-i:i)]
}
function stepMeet(){
 const m=current(),n=m.steps.length,[icons,q,h,example]=promptFor(m,n)
 touches=[]
 show('map',`<div class="box"><small>${goals[m.goal][1]} · ${stages[n]} · ${n+1} מתוך 5</small><progress max="5" value="${n}" aria-label="משימות שסומנו"></progress>
 <h1>${q}</h1><p>המבוגר מקריא ומחכה. אפשר לגעת בתמונות או להגיב בדרך אחרת.</p>
 <div class="symbols">${icons.map((a,i)=>'<button aria-label="'+describe(m,n,i)+'" data-do="symbol:'+i+'">'+a+'</button>').join('')}</div>
 <div role="status" id="reaction"></div>
 <div class="row">${B('הקראה מקומית','readMeet')}${m.hint<2?B(m.hint?'הדגמה':'רמז להורה','hintMeet'):''}</div>
 ${m.hint?'<div class="note">'+(m.hint===1?h:example)+'</div>':''}
 <h2>איך הועבר המסר?</h2><small>סמנו לפי תגובת הילד לפני ההדגמה. מחווה עצמאית נחשבת גם היא. אם ניתן רמז, בחרו ״עם עזרה״.</small>
 <div class="row">${outcomes.map((v,i)=>B(v,'rateMeet:'+i,i===0?'primary':'')).join('')}</div>
 <hr><div class="row">${n?B('תיקון קודם','undoMeet'):''}${B('הפסקה','language')}${B('סיום מוקדם','endMeet')}</div></div>`)
}
function touchMeet(i){
 const m=current(),n=m.steps.length,[icons,,,,sequence]=promptFor(m,n)
 let el=$('#reaction')
 if(m.goal===1){el.textContent='בחרתי '+icons[i]+' · עכשיו תורך לבחור!';return}
 if(m.goal!==0){el.textContent='בחרנו '+icons[i]+' · מה עוד אפשר לספר?';return}
 const count=1+levelAt(m,n)
 if(touches.length===count)touches=[]
 touches.push(i)
 el.textContent=touches.map(j=>icons[j]).join(' ← ')+' · '+(touches.length<count?'ומה אחר כך?':touches.every((j,k)=>j===sequence[k])?'מצאתם!':'אפשר להקשיב שוב או לבקש רמז.')
}
function rateMeet(v){
 const m=current()
 if(m.ended)return
 m.steps.push(v);m.hint=0
 if(m.steps.length===5)m.ended=true
 save()
 if(m.ended)return meetReport()
 if(m.steps.slice(-2).join('')==='22')return show('map','<div class="box"><h1>נעצור לרגע</h1><p>שני ניסיונות היו קשים. אפשר לסיים ולשחק יחד בלי שאלות. אם הילד מעוניין להמשיך, המשימה הבאה תהיה פשוטה.</p><div class="row">'+B('סיום להיום','endMeet','primary')+B('הילד רוצה להמשיך','stepMeet')+B('תיקון קודם','undoMeet')+'</div></div>')
 stepMeet()
}
function care(){
 show('map','<div class="box"><h1>מתי לפנות לעזרה?</h1><p>אם יש אובדן של יכולת שפה או תקשורת שכבר נרכשה, פנו בהקדם לרופא הילדים. שינוי דיבור פתאומי, בפרט עם חולשה או בלבול, מחייב פנייה מידית לשירותי החירום.</p><p>אם יש חשש לשמיעה, פנו לבדיקת שמיעה. אם הקושי נמשך, משפיע על התפקוד או מדאיג אתכם, פנו לקלינאית תקשורת ולרופא הילדים. אין צורך להמתין לסיום התרגילים.</p><p>תרגול זה לא מעריך גמגום, הגייה או בליעה. אין לשנות תוכנית טיפול על בסיס התוצאות.</p>'+B('חזרה','language')+'</div>')
}
function meetCounts(m){return outcomes.map((v,i)=>v+' · '+m.steps.filter(a=>a===i).length).join('  |  ')}
function meetReport(index=data.meets.length-1){
 const m=data.meets[index],n=m.steps.filter(x=>x!==3).length
 show('map','<div class="box"><h1>סיכום מפגש שפה</h1><p>'+goals[m.goal][1]+' · '+new Date(m.time).toLocaleDateString('he-IL')+' · '+(m.steps.length===5?'מפגש מלא':'מפגש חלקי')+'</p><p>'+meetCounts(m)+'</p>'+
 m.steps.map((v,i)=>'<p><b>'+stages[i]+' · '+outcomes[v]+'</b><br>'+promptFor(m,i)[0].join(' ')+' '+promptFor(m,i)[1]+'</p>').join('')+
 '<div class="note"><b>הצעה להמשך</b><p>'+(n?goals[m.goal][3]:'אין ניסיונות להערכה. אפשר לחזור בזמן שנוח לילד.')+'</p></div><small>דיווח הורה על תקשורת בכל דרך. אין כאן מדד להפקת דיבור או הערכה קלינית. בררו עם איש מקצוע מה כדאי לתרגל אם הקושי חוזר.</small><div class="row">'+B('הדפסת סיכום','print')+B('מתי לפנות להערכה?','care')+B('למפגשים','language','primary')+'</div></div>')
}
function historyMeet(){
 show('map','<div class="box"><h1>מפגשי שפה</h1><p>לכל מפגש רמת קושי שיכולה להשתנות. הדוחות מבוססים על סימוני המבוגר.</p>'+data.meets.map((m,i)=>'<article><b>'+goals[m.goal][1]+' · '+new Date(m.time).toLocaleDateString('he-IL')+'</b>'+meetCounts(m)+B('לסיכום','reportMeet:'+i)+'</article>').reverse().join('')+B('חזרה','language')+'</div>')
}

function validateCoach(x){
 if(!Array.isArray(x)||x.length>900)throw Error('יומן לא תקין')
 return x.map(({g,i,v,h,t,tried})=>{
 if(!idx(g,4)||!idx(i,6)||!idx(v,4)||!idx(h,3)||!Number.isSafeInteger(t)||t<1||t>Date.now()+86400000)throw Error('סימון לא תקין')
 if(tried!==undefined&&typeof tried!=='boolean')throw Error('סימון ניסיון לא תקין')
 return {g,i,v,h,t,...(tried===true&&h&&g<3?{tried:true}:{})}
 })
}
const domains=['הבנת מילים','שליפת מילים','הרחבת מסר','צליל פותח']
const stimuli=[
 ['🍎','תפוח','גדל על עץ ואפשר לאכול אותו','תַּ','👧','הילדה אוכלת תפוח'],
 ['⚽','כדור','אפשר לבעוט בו','כַּ','🐕','הכלב רץ אל הכדור'],
 ['📖','ספר','אפשר לקרוא בו סיפור','סֵ','🧒','הילד קורא ספר'],
 ['🚲','אופניים','רוכבים עליהם ומסובבים דוושות','אוֹ','👧','הילדה רוכבת על אופניים'],
 ['☂️','מטרייה','פותחים אותה כשיורד גשם','מִ','👦','הילד פותח מטרייה'],
 ['🥕','גזר','ירק כתום שגדל באדמה','גֶּ','🐰','הארנב אוכל גזר']
]
const cueNames=['ללא רמז','רמז משמעות','דגם קולי']
const soundWords=['סַל','שַׁי','סוּס','שׁוּק','סִיר','שִׁיר']
const DAY=86400000
const stamp=r=>new Date(r.t).toLocaleDateString('he-IL')
const records=g=>data.coach.filter(r=>r.g===g).sort((a,b)=>a.t-b.t)
const recent=(g,now=Date.now())=>records(g).filter(r=>r.t<=now&&now-r.t<=28*DAY)
const assessed=g=>records(g).filter(r=>r.v!==3)
// The first subsequent presentation closes each observation, including skips.
// A repeat cue without an explicit unaided attempt is inconclusive.
function evidence(g,now=Date.now()){
 const out=[null,[],[]],last=new Map()
 for(const r of records(g)){
  if(r.t>now)continue
  const prior=last.get(r.i)
  if(prior&&prior.h&&prior.v!==3){
   const delay=r.t-prior.t
   const status=r.v===3?'skip':delay<DAY?'early':r.h&&!r.tried?'unknown':r.v===0&&!r.h?'solo':'support'
   out[prior.h].push({i:r.i,t:r.t,status})
  }
  last.set(r.i,r)
 }
 for(const r of last.values())if(r.h&&r.v!==3)
  out[r.h].push({i:r.i,t:r.t,status:now-r.t>=DAY?'due':'waiting'})
 return out
}
const measured=r=>r.status==='solo'||r.status==='support'
function retention(g,h){
 const a=evidence(g)[h].filter(measured)
 return [a.filter(r=>r.status==='solo').length,a.length]
}
function compareHints(g){
 const now=Date.now(),e=evidence(g,now)
 const latest=h=>new Map(e[h].filter(r=>measured(r)&&now-r.t<=28*DAY).map(r=>[r.i,r.status==='solo']))
 const a=latest(1),b=latest(2),shared=[...a.keys()].filter(i=>b.has(i))
 const wins=m=>shared.filter(i=>m.get(i)).length
 const gap=wins(a)-wins(b)
 const preferred=shared.length>=3&&gap!==0?(gap>0?1:2):0
 const reason=shared.length<3?'עדיין אין שלושה פריטים שנבדקו אחרי שני סוגי הרמזים. נחליף ביניהם.':
 'בקרב '+shared.length+' פריטים משותפים, הצלחות עצמאיות אחרי רמז משמעות · '+wins(a)+' ואחרי דגם קולי · '+wins(b)+'. '+(preferred?'אם יידרש רמז, נציע תחילה '+cueNames[preferred]+'.':'התוצאות שוות. נחליף בין הרמזים.')
 return {preferred,reason}
}
function hintReport(g,h){
 const a=evidence(g)[h],count=status=>a.filter(r=>r.status===status).length
 const [ok,n]=retention(g,h)
 return '<p>'+(n?'ללא עזרה בחזרה מאוחרת · '+ok+' מתוך '+n:'עדיין אין חזרות מאוחרות שניתן להשוות')+'</p>'+
 '<small>ממתינים ליממה · '+count('waiting')+' | זמינים לחזרה · '+count('due')+'<br>לא נספרו · חזרה מוקדמת '+count('early')+', דילוג '+count('skip')+', רמז חוזר ללא תיעוד ניסיון עצמאי '+count('unknown')+'</small>'
}
function planFor(g){
 const now=Date.now(),rows=recent(g,now),a=rows.filter(r=>r.v!==3),last=a.slice(-6)
 const latest=new Map(rows.map(r=>[r.i,r]))
 const due=[...latest.values()].filter(r=>[1,2].includes(r.v)&&now-r.t>=DAY).sort((u,v)=>u.t-v.t)
 const available=Array.from({length:6},(_,n)=>(g+n)%6).sort((u,v)=>(latest.get(u)?.t||0)-(latest.get(v)?.t||0))
 const i=due[0]?.i??available[0]
 const preferred=compareHints(g).preferred||1+a.filter(r=>r.h).length%2
 return {g,i,preferred,count:a.length,lastAt:rows.at(-1)?.t||0,due:due.length>0,weight:last.length<3?10-last.length:(last.filter(r=>r.v!==0).length+1)/(last.length+2)+(due.length?1:0)}
}
const cueButtons=preferred=>'<small>אם צריך, בחרו רמז אחד. הפעם מוצע '+cueNames[preferred]+'.</small><div class="row">'+[1,2].map(h=>B(cueNames[h],'cue:'+h,h===preferred?'primary':'')).join('')+'</div>'
function delayedPrompt(g,i){
 const prev=recent(g).filter(r=>r.i===i).at(-1)
 return !!(prev&&prev.h&&prev.v!==3&&Date.now()-prev.t>=DAY)
}
function caution(){
 let flags=domains.filter((_,g)=>{
 const a=recent(g).filter(r=>r.v!==3).slice(-6).filter(r=>r.v===2)
 return a.length>=3&&new Set(a.map(stamp)).size>=2
 })
 return flags.length?'<div class="note"><b>כדאי להתייעץ עם קלינאית תקשורת</b><p>סימנתם קושי חוזר בתחום '+flags.join(' ובתחום ')+'. הסיבה לתזכורת היא שלושה סימונים לפחות בשני ימים שונים לפחות מתוך עד שש תצפיות אחרונות שניתן להעריך בתחום ב־28 הימים האחרונים. זה כלל תזכורת ניסיוני בלבד.</p>'+B('למי לפנות?','care')+'</div>':''
}
function coach(){
 const plan=[0,1,2].map(planFor).sort((a,b)=>b.weight-a.weight||a.lastAt-b.lastAt)
 show('map',hero('מדברים עם נוּר','<p>מקשיבים, משחקים ומספרים יחד. מתחילים בניסיון עצמאי ומציעים רמז רק אם צריך.</p>'+B('משחקים בעל פה','oralMenu','primary')+B('סיפורי שבת וחסד','familyMenu','primary')+' '+B('שיחה עם נוּר','talk')+' '+B('תמונה אחת, שלוש משימות','compareIntro')+' '+B('תרגול צלילים','sound'))+
 '<div class="box"><h2>לפני התרגול</h2><p>להתנסות של מבוגרים בנתוני דמה. הסימונים מתארים תגובה במשימה, ללא אבחון. אם יש חשש, לא מחכים לתזכורת. באובדן יכולת שכבר נרכשה פנו בהקדם לרופא ילדים. בשינוי דיבור פתאומי פנו מיד לשירותי חירום. אפשר לעצור בכל רגע.</p>'+B('יש חשש לשמיעה, לנסיגה או לקושי מתמשך','care')+'</div>'+caution()+
 '<div class="box"><h2>הצעה למפגש הקרוב</h2><p>התחילו בתחום הראשון. ההצעה מבוססת על 28 הימים האחרונים בלבד. הסדר מתעדכן לאחר כל סימון לפי היקף התרגול, הצורך בעזרה וחזרות אחרי יממה.</p>'+
 plan.map(({g,due,count},n)=>'<article><b>'+(n+1)+' · '+domains[g]+'</b><small>'+(due?'חזרה מאוחרת על פריט שנדרש בו סיוע':count<3?'היכרות · '+count+' מתוך 3 תצפיות':'תרגול לפי הניסיונות האחרונים')+'</small>'+B('מתחילים · '+domains[g],'probe:'+g,n?'':'primary')+'</article>').join('')+'</div>'+
 B('דפוסים ושיטות לאורך זמן','methods')+' '+B('מפגש נוסף בהדרכת הורה','language'))
}
let item=null
function probe(g,picture,step){
 item=planFor(g);item.h=0
 if(picture!==undefined){item.i=picture;item.step=step}
 const {i,preferred}=item,[pic,n]=stimuli[i]
 const options=[i,(i+2)%6,(i+5)%6]
 const shift=(i+records(g).length)%3
 const choices=[...options.slice(shift),...options.slice(0,shift)]
 const q=['איפה התמונה של '+n+'?','איך קוראים למה שבתמונה?','מה קורה כאן? ספרו מי עושה מה.'][g]
 show('map',`<div class="box"><small>${domains[g]}${step===undefined?'':' · משימה '+(step+1)+' מתוך 3'}</small><h1>${q}</h1>
 ${g===0?'<div class="symbols">'+choices.map(j=>'<button aria-label="'+stimuli[j][1]+'" data-do="choosePic:'+j+'">'+stimuli[j][0]+'</button>').join('')+'</div>':'<div class="target">'+(g===2?stimuli[i][4]+' ':'')+pic+'</div>'}
 <p role="status" id="answer"></p><p>${['הקריאו את השאלה. אפשר להצביע בלי לדבר.','אל תגידו את שם התמונה מראש. קבלו גם מילה מתאימה בשפת הבית. אם המושג אינו מוכר, דלגו.','אפשר לתאר במילים או בסמלים. כל תיאור מתאים שמחבר דמות ופעולה מתקבל.'][g]}</p>
 <div id="cues" tabindex="-1" role="group" aria-label="רמז למבוגר">${delayedPrompt(g,i)?'<div class="note">חזרה אחרי יממה לפחות. חכו לתגובה בלי לתת רמז. אם כבר עזרתם בלי ניסיון עצמאי, סמנו ״לא ניתן להעריך״.</div>'+B('ניסינו לבד והיה קשה · הצגת רמזים','showHints'):cueButtons(preferred)}</div>
 <h2>סימון המבוגר</h2><div class="row"><button data-do="result:0" class="primary" id="success">הצליח ללא עזרה</button>${B('עדיין קשה','result:2')}${B('לא ניתן להעריך','result:3')}</div></div>${B('עצירה','coach')}`)
}
function cue(h){
 const {g,i}=item,[pic,name,meaning,first,actor,sentence]=stimuli[i]
 item.h=h
 $('#cues').textContent=h===1?(g===2?'מה אפשר לעשות עם הדבר הזה? ':'')+meaning:
 ['אמרו שוב לאט ״איפה '+name+'?״','השמיעו את תחילת המילה ״'+first+'״','התחילו ב״אני רואה…״. דוגמה אפשרית אחרי הניסיון: '+sentence][g]
 $('#success').disabled=false;$('#success').textContent='הצליח אחרי הרמז'
 $('#cues').setAttribute('aria-label','רמז למבוגר · '+$('#cues').textContent)
 $('#cues').focus()
}
function recordCoach(v){
 if(!item)return
 if(data.coach.length>=900)return notice('יומן התרגול מלא. הדפיסו את הדוח לפני איפוס.')
 const {g,i,h,step,tried}=item;item=null
 data.coach.push({g,i,h,v:h&&v===0?1:v,t:Date.now(),...(tried&&h?{tried:true}:{})});save()
 const next=step===undefined?'':step<2?B('למשימה הבאה','compareStep:'+(i*3+step+1),'primary'):B('להשוואת התצפיות','methods','primary')
 show('map',hero('תודה על הניסיון!',next+(step===2?practiceSuggestion(i)+B('סיפור על אותה תמונה','scene:'+i):'')+'<p>'+(step===2?'אפשר גם לסיים כאן.':step===0?'עכשיו אפשר לתאר מה קורה עם החפץ.':step===1?'עכשיו אפשר לבקש מהילד להצביע על החפץ.':['אפשר לנסות הוראה דומה בסידור השולחן.','נסו לשיים חפץ אחר בבית בלי להקדים רמז.','הרחיבו את המסר של הילד במילה אחת.','אין צורך לדרוש חזרה. אם יש ספק, התייעצו עם קלינאית.'][g])+'</p>'+B('לתוכנית המעודכנת','coach',next?'':'primary')+' '+(step===2?'':B('לדוח','methods'))+' '+B('ביטול הסימון האחרון',step===undefined?'undoCoach':'undoCoach:'+(i*3+step)))+caution())
}
// Use existing journal entries so saved profiles and encrypted backups remain compatible.
const compareOrder=[1,2,0]
function practiceSuggestion(i,now=Date.now()){
 const rows=data.coach.slice(-3)
 const [pic,name,meaning,first,actor,sentence]=stimuli[i]
 const complete=rows.length===3&&rows.every((r,j)=>r.i===i&&r.g===compareOrder[j]&&r.v!==3&&r.t<=now&&now-r.t<=15*60000)
 const [naming,expression,understanding]=rows
 let task
 if(!complete)task='חלק מהתצפיות חסרות או רחוקות בזמן. אפשר לחזור ביום אחר בלי לשנות את רמת הקושי.'
 else if(understanding.v!==0)task='הבנה · הניחו שתי תמונות בלבד זו לצד זו, '+pic+' ותמונה אחרת. בקשו להצביע על '+name+'. אפשר להדגים ולהפסיק.'
 else if(naming.v!==0)task='שליפה · ביום אחר הציגו שוב '+pic+' וחכו למילה. אם צריך, נסו רמז אחד כמו ״'+meaning+'״ או התחלה של המילה ״'+first+'״.'
 else if(expression.v!==0)task='הבעה · הציגו '+actor+' '+pic+' והדגימו ״'+sentence+'״. אפשר להצביע על הדמות ולהוסיף פעולה במילה או בסמל.'
 else task='הרחבה · נסו להמציא יחד מה יקרה אחר כך. אפשר להוסיף לסיפור מקום או דמות חדשה.'
 return '<div id="practiceSuggestion" class="note"><b>רעיון להמשך ללא ניקוד</b><p>'+task+'</p></div>'
}
function recentPicture(i,now=Date.now()){
 const recent=data.coach.filter(r=>r.i===i&&r.g<3&&r.t>=now-7*DAY&&r.t<=now).sort((a,b)=>a.t-b.t)
 return compareOrder.map(g=>recent.filter(r=>r.g===g).at(-1))
}
function choosePicture(){
 // Favor an untouched picture so the naming prompt isn't preceded by its label.
 const now=Date.now()
 const history=data.coach.filter(r=>r.g<3&&r.t<=now).sort((a,b)=>a.t-b.t)
 return stimuli.map((_,i)=>i).sort((a,b)=>history.findLastIndex(r=>r.i===a)-history.findLastIndex(r=>r.i===b))[0]
}
function comparisonIntro(){
 show('map','<div class="box"><h1>תמונה אחת, שלוש משימות</h1>'+
 '<p>תרגול למבוגר עם נתוני דמה. הכינו את הילד מראש לכך שאפשר לעצור, לדלג או להשיב בדרך שנוחה לו.</p>'+
 '<ol><li>שיום · הציגו תמונה בלי לומר את שמה. קבלו גם מילה מוכרת בשפת הבית.</li><li>הבעה · הוסיפו דמות והזמינו תיאור במילים או בסמלים.</li><li>הבנה · אמרו את המילה ובקשו להצביע על התמונה בין שלוש אפשרויות.</li></ol>'+
 '<div class="note">כדי לא לרמוז על השם מראש, השיום מופיע ראשון. תרגול חוזר, רמזים וסדר המשימות יכולים להשפיע על התשובות. אם המושג אינו מוכר, סמנו ״לא ניתן להעריך״.</div>'+
 '<p>כל סימון נשמר בנפרד ביומן התרגול. אפשר לעצור אחרי כל משימה.</p><div class="row">'+B('להצגת התמונה','compareStart','primary')+B('חזרה','coach')+'</div></div>')
}
function comparisonStep(code){
 if(!idx(code,stimuli.length*3))return
 const step=code%3
 probe(compareOrder[step],Math.floor(code/3),step)
}
function paired(){
 const now=Date.now()
 const cards=stimuli.map(([icon,label],i)=>{
  const rows=recentPicture(i,now)
  if(!rows.some(Boolean))return ''
  const [naming,expression,understanding]=rows
  const complete=rows.every(r=>r&&r.v!==3)
  const notes=[]
  if(!complete)notes.push('התמונה חלקית. אין להסיק מסקנה על תחום שלא הוערך.')
  if(understanding?.v===0&&[1,2].includes(naming?.v))
   notes.push('הזיהוי היה עצמאי והשיום דרש עזרה או נותר קשה. נסו ביום אחר תמונה אחרת של אותו חפץ בשפה מוכרת.')
  if(naming?.v===0&&[1,2].includes(expression?.v))
   notes.push('השיום היה עצמאי. בתיאור נדרשה תמיכה או שהמשימה נותרה קשה. אפשר להדגים חיבור של דמות ופעולה.')
  if(naming?.v===0&&[1,2].includes(understanding?.v))
   notes.push('השיום היה עצמאי והבחירה בין התמונות הייתה קשה יותר. בדקו שההוראה והתמונות ברורות.')
  if(rows.every(r=>r?.v===0))notes.push('שלוש התגובות סומנו כעצמאיות. נסו בהמשך דוגמה חדשה מחיי היום־יום.')
  if(!notes.length)notes.push('אפשר לנסות שוב ביום אחר ולתעד אילו רמזים עזרו.')
  return '<article><b>'+icon+' '+label+'</b>'+rows.map((r,j)=>{
   const result=!r?'אין תצפית בשבוע האחרון':(r.v===3?'לא ניתן להעריך':outcomes[r.v]+(r.h?' · '+cueNames[r.h]:''))+' · '+stamp(r)
   return '<div>'+domains[compareOrder[j]]+' · '+result+'</div>'
  }).join('')+'<small>'+notes.join(' ')+'</small></article>'
 }).join('')
 return '<h2>אותה תמונה בתחומי שפה שונים</h2><p>הסימון האחרון בכל תחום בשבעת הימים האחרונים, כולל דילוג. התצפיות יכולות להגיע ממפגשים שונים. חשיפה קודמת למילה, שפת הבית וסדר המשימות עשויים להשפיע. ההשוואה אינה אבחון.</p>'+
 (cards||'<p>עדיין אין תצפיות מהשבוע האחרון.</p>')+B('תרגול שלוש משימות','compareIntro')
}
function periodStats(g,now){
 const rows=recent(g,now)
 const split=now-14*DAY
 function summarize(list){
  const valid=list.filter(r=>r.v!==3)
  return {n:valid.length,skips:list.length-valid.length,days:new Set(valid.map(stamp)).size,
   last:new Map(list.map(r=>[r.i,r.v]))}
 }
 const before=summarize(rows.filter(r=>r.t<split))
 const after=summarize(rows.filter(r=>r.t>=split))
 const shared=[...before.last.keys()].filter(i=>before.last.get(i)<3&&after.last.get(i)<3)
 const count=period=>shared.filter(i=>period.last.get(i)===0).length
 return {before,after,shared,first:count(before),second:count(after)}
}
function periodReport(now=Date.now()){
 const summary=p=>p.n+' תצפיות שניתן להעריך · '+p.days+' ימי תרגול עם תצפית · '+p.skips+' דילוגים או סימוני ספק'
 return '<section id="periods"><h2>השוואת תרגול ביתי לקלינאית</h2><p>נכון ל־'+new Date(now).toLocaleString('he-IL')+
 '. משווים את הסימון האחרון לכל פריט בכל תקופה. דילוג או ספק בסימון האחרון מוציאים את הפריט מההשוואה. הבדלים בתרגול או ברמזים יכולים להשפיע על התוצאות. אין להסיק מכאן שינוי קליני.</p>'+
 domains.map((name,g)=>{
  const {before,after,shared,first,second}=periodStats(g,now)
  const label=g===3?'צליל היעד לפי המבוגר':'הצלחה ללא עזרה'
  const words=g===3?soundWords:stimuli.map(s=>s[1])
  return '<article><h3>'+name+'</h3><p>14 הימים הקודמים · '+summary(before)+'</p><p>14 הימים האחרונים · '+summary(after)+'</p>'+
   (shared.length?'<b>'+label+' · קודם '+first+' מתוך '+shared.length+' · כעת '+second+' מתוך '+shared.length+'</b><p>פריטים משותפים · '+shared.map(i=>words[i]).join(' · ')+'</p>':'<p>אין פריטים משותפים שניתן להשוות.</p>')+'</article>'
 }).join('')+'</section>'
}
function methods(){
 show('clinic','<div class="box"><h1>דפוסים ושיטות תרגול</h1><p>הנתונים מהמסלול ״מדברים עם נוּר״ בלבד. דילוגים וסימוני ספק אינם במכנה. מספר משימות קטן, שפות שונות או חשיפה מוקדמת למילה עשויים להשפיע.</p>'+caution()+periodReport()+paired()+
 domains.map((name,g)=>{
 let a=assessed(g),solo=a.filter(r=>r.v===0).length
 return '<article><b>'+name+'</b>'+(a.length?'<span>'+(g===3?'צליל היעד לפי המבוגר':'עצמאיות')+' · '+solo+' מתוך '+a.length+'</span><progress max="'+a.length+'" value="'+solo+'"></progress>':'עדיין אין תצפיות')+
 (g===3?'הסימון מתאר מה שמע המבוגר, בלי ציון אוטומטי.':[1,2].map(h=>{
 const group=a.filter(r=>r.h===h)
 return '<p>'+cueNames[h]+' · הצלחה עם הרמז '+group.filter(r=>r.v===1).length+' מתוך '+group.length+'</p>'+hintReport(g,h)
 }).join('')+'<p class="note">'+compareHints(g).reason+'</p>')+'<small>'+a.slice(-5).map(r=>stamp(r)+' · '+(g===3?soundWords[r.i]:stimuli[r.i][1])+' · '+(g===3?(r.v===0?'נשמע היעד':'נשמע אחרת'):outcomes[r.v])).join('<br>')+'</small></article>'
 }).join('')+
 '<p>החזרה הבאה באותו תחום ובאותו פריט נספרת רק לאחר 24 שעות ועם ניסיון עצמאי מתועד. גם דילוג או חזרה מוקדמת סוגרים את התצפית הקודמת. הסיכומים כוללים את כל התקופות. להעדפת רמז משווים ב־28 הימים האחרונים את החזרה המאוחרת האחרונה לכל שיטה בכל פריט משותף, משלושה פריטים ומעלה. אלה תצפיות ביתיות ואינן הוכחה ליעילות.</p>'+B('הדפסה','print')+' '+B('חזרה לתוכנית','coach')+'</div>')
}
let chat=null
// Local nearest-neighbour retrieval. Only approved themes may reach the story.
const examples=[
 'הבטן שלו מקרקרת|הבטן שלה מקרקרת|רוצה משהו לאכול|מחפש משהו טעים|מכינים כריך במטבח',
 'העיניים שלו נעצמות|העיניים שלה נעצמות|נכנס למיטה|מתחת לשמיכה|מפהק כל הזמן',
 'בועט לשער|משחקים תופסת|מתנדנד בנדנדה|מחבואים עם חברים',
 'דמעות בעיניים|מרגיש לבד|צריך חיבוק|מתגעגע לאמא',
 'יוצאים לדרך|יצאו להרפתקה|ארז תיק לטיול|הולכים ליער',
 'לקחה צבעים ודף|צבעים על הדף|מכחול ביד|צובע בצבעים',
 'לא מוצא את המפתח|איפה המפתח|מחפשים בכל מקום|מפתח הלך לאיבוד',
 'מגדל מקוביות|שם קובייה על קובייה|מרכיבה בית מקוביות',
 'זז לפי הקצב|מסתובבת עם המוזיקה|קופצת לצלילי השיר'
]
const topicPrompts=['רעב','עייפות','משחק','עצוב','טיול','ציור','לחפש','לבנות','ריקוד']
const topicModel=(()=>{
 const tokens=s=>new Set(s.split(' ').filter(w=>w.length>1&&!['את','על','עם','שלו','שלה','הוא','היא','לא','כל','של'].includes(w)))
 const docs=examples.flatMap((group,i)=>group.split('|').map(s=>({i,terms:tokens(s)})))
 const df=new Map()
 for(const d of docs)for(const t of d.terms)df.set(t,(df.get(t)||0)+1)
 const weight=t=>(1+Math.log((docs.length+1)/(1+(df.get(t)||0))))**2
 const sum=terms=>[...terms].reduce((n,t)=>n+weight(t),0)
 return text=>{
  if(/(^| )(בלי|אין|או|ולא|לא)( |$)/.test(text)&&!/^((הוא|היא) )?לא מוצא את המפתח$/.test(text))return -1
  const query=tokens(text),scores=examples.map(()=>0)
  for(const {i,terms} of docs){
   const overlap=[...terms].filter(t=>query.has(t))
   if(overlap.length<2)continue
   scores[i]=Math.max(scores[i],sum(overlap)/Math.sqrt(sum(query)*sum(terms)))
  }
  const [best,next]=[...scores].sort((a,b)=>b-a)
  return best>=.68&&best-next>=.18?scores.indexOf(best):-1
 }
})()
function suggestTopic(i){
 const box=$('#idea')
 $('#reply').value=''
 box.textContent='האם הסיפור הוא על '+storyPaths[i].theme+'? '
 for(const [label,value] of [['כן, נמשיך',topicPrompts[i]],['רעיון אחר','']]){
  const button=document.createElement('button')
  button.textContent=label
  button.onclick=()=>{
   box.textContent=''
   $('#reply').value=value
   if(value)nextChat(true)
   else $('#reply').focus()
  }
  box.append(button)
 }
 box.querySelector('button').focus()
}
const styleKey=storage+'-support'
function styleVotes(){
 try{
  const votes=JSON.parse(localStorage.getItem(styleKey)||'[]')
  return Array.isArray(votes)?votes.filter(v=>idx(v,3)).slice(-6):[]
 }catch{return []}
}
function preferredStyle(){
 if(account)return 'sentence'
 const votes=styleVotes()
 const counts=[0,1,2].map(i=>votes.filter(v=>v===i).length)
 const winner=counts.findIndex(n=>n>=2&&n>votes.length/2)
 return ['short','sentence','expand'][winner]||'sentence'
}
function voteStyle(i){
 if(account)return
 try{
  if(i===3)localStorage.removeItem(styleKey)
  else if(idx(i,3))localStorage.setItem(styleKey,JSON.stringify([...styleVotes(),i].slice(-6)))
  $('#styleFeedback').textContent=i===3?'הבחירות נמחקו.':'הבחירה נשמרה בדפדפן הזה.'
 }catch{notice('לא ניתן לשמור את הבחירה במכשיר.')}
}
const familyTopics=[
 {name:'לכבוד שבת',icon:'🕯️',scene:'יום שישי. בבית כבר מריחים את החלות, והשולחן עוד ריק.',ask:'מה נביא לשולחן?',choices:[
 ['🍞 חלות','חלה|חלות','במה נכסה את החלות?',['בכיסוי רקום','במפה נקייה']],
 ['🍷 גביע לקידוש','גביע|קידוש','איפה נניח את הגביע?',['ליד החלות','על מגש']]],
 last:'איך נדע שהשולחן מוכן לשבת?',answers:['נסתכל יחד','נשאל מה חסר']},
 {name:'הכנסת אורחים',icon:'🚪',scene:'אורחים הגיעו לסעודת שבת. אחד הילדים עומד בשקט ליד הדלת.',ask:'איך נקבל את פניו?',choices:[
 ['💬 נגיד שבת שלום','שלום|נגיד|נאמר','מה נשאל אחרי הברכה?',['איך קוראים לך?','רוצה לשחק?']],
 ['🪑 נציע מקום','מקום|כיסא|כסא|לשבת','איפה נציע לו לשבת?',['לידנו','ליד המשפחה שלו']]],
 last:'איך נדע מה נעים לאורח?',answers:['נשאל בעדינות','נחכה לתשובה']},
 {name:'השבת אבדה',icon:'🧣',scene:'בדרך הביתה ראינו חפץ שנשאר על הספסל ליד בית הכנסת.',ask:'מה מצאנו?',choices:[
 ['🧣 צעיף','צעיף','איזה סימן מיוחד יש בצעיף?',['פס כחול','כוכב רקום']],
 ['📖 סידור','סידור|סדור','מה בולט בכריכה של הסידור?',['אותיות זהב','מדבקה ירוקה']]],
 last:'למי נוכל לספר כדי לעזור למצוא את הבעלים?',answers:['להורה','לגבאי']},
 {name:'עזרה בבית',icon:'🧺',scene:'עוד מעט יוצאים לבקר את סבא וסבתא. בחדר נשארו דברים על הרצפה.',ask:'מה נסדר יחד?',choices:[
 ['🧩 משחקים','משחקים|פאזל|קוביות','איפה נשים את המשחקים?',['בקופסה','בסל']],
 ['📚 ספרים','ספרים|ספר','איך נסדר את הספרים?',['לפי הגודל','לפי הצבע']]],
 last:'מה אפשר לומר למי שעזר לנו?',answers:['תודה רבה','היה נעים יחד']}
]
const oralGames=[
 ['הבנת הוראות',
 ['נמחא כף פעם אחת.','הדגימו לאט עם הידיים.','אפשר לחקות יחד מחיאת כף אחת.'],
 ['ניגע באף ואז נמחא כף.','מה עושים קודם? נתחיל באף.','געו באף, עצרו לרגע ואז מחאו כף.'],
 ['לפני שניגע בראש, ננופף לשלום.','מה בא קודם, הנפנוף או הנגיעה?','קודם מנופפים לשלום ואחר כך נוגעים בראש.']],
 ['שליפת מילים',
 ['מה שותים כשצמאים?','אפשר למזוג מהברז. המילה מתחילה בצליל מַ.','מים. אפשר לקבל מים בבקשה?'],
 ['איך קוראים ללחם הקלוע שעל שולחן השבת?','המילה מתחילה בצליל חַ.','חלה. החלה מונחת על השולחן.'],
 ['איך קוראים לספר שמתפללים ממנו בימי חול?','המילה מתחילה בצליל סִ.','סידור. פתחתי את הסידור.']],
 ['בניית משפטים',
 ['שרה מוזגת מים. מה שרה עושה?','אפשר להתחיל במילים ״שרה מוזגת…״','שרה מוזגת מים.'],
 ['יוסף מביא כיסא לאורח. איך נספר מי הביא מה ולמי?','יוסף הביא… למי הוא הביא?','יוסף הביא כיסא לאורח.'],
 ['הגיעו עוד אורחים. הוספנו כיסאות. איך נחבר את שני הדברים בעזרת המילה כי?','הוספנו כיסאות כי…','הוספנו כיסאות כי הגיעו עוד אורחים.']],
 ['שיחה עם חבר',
 ['חבר הגיע הביתה. איך נקבל את פניו?','אפשר לברך אותו לשלום.','שלום, טוב שבאת!'],
 ['החבר רוצה לשתות. איך נברר מה הוא אוהב?','אפשר להציע שתי אפשרויות.','מה תרצה לשתות, מים או מיץ?'],
 ['החבר אמר שלא הבין את כללי המשחק. מה נגיד לו ואיך נבדוק אם עכשיו ברור יותר?','נסביר כלל אחד ואז נשאל שאלה.','כל אחד מניח קלף בתורו. רוצה שננסה יחד?']]
]
// Parent-led prototypes. No voice capture, diagnostic scoring or persisted language labels.
const bridgeScenes=[
 ['לקראת שבת נשאר תפוח אחד ושני ילדים רוצים לטעום.','איך אפשר לחלק אותו?','נחתוך לפלחים או נכין סלט פירות?','נכין סלט פירות לכל המשפחה.'],
 ['הכדור התגלגל לחצר של השכן.','מה אפשר לומר לשכן?','איך נבקש רשות?','אפשר בבקשה לקבל את הכדור בחזרה?'],
 ['מצאנו ספר על הספסל ליד בית הכנסת.','איך נוכל להשיב אותו לבעליו?','איפה אולי כתוב השם?','נבדוק אם כתוב שם בתוך הספר.'],
 ['חבר רוצה תור באופניים בחצר.','איך נדע מתי מתחלפים?','אולי נספור סיבובים?','אחרי סיבוב אחד נתחלף.'],
 ['בחוץ יורד גשם ולחבר אין מטרייה.','מה אפשר להציע לחבר?','אפשר ללכת יחד?','נלך יחד מתחת למטרייה.'],
 ['מכינים מרק לשבת והגזר נגמר.','מה נוכל לעשות כדי להכין את המרק?','אפשר לבחור ירק אחר?','נוסיף תפוח אדמה במקום הגזר.']
]
const soundSets=[
 ['ס בתחילת מילה','סוּס','סַל','סֵפֶר'],
 ['ס בסוף מילה','כּוֹס','פַּנָּס','כִּיס'],
 ['שׁ בתחילת מילה','שַׁבָּת','שׁוּלְחָן','שֶׁמֶשׁ'],
 ['שׁ בסוף מילה','דְּבַשׁ','רֹאשׁ','קַשׁ']
]
function bridgeHome(){
 show('map',hero('מהתמונה לשיחה','<p>הדגמה למבוגרים בנתוני דמה. בוחרים דרך להשתתף. אפשר לעצור בכל רגע.</p>'+
 B('לבקש בסמלים','board','primary')+B('שליפה, הבעה והבנה','compareIntro')+B('להקשיב לצלילים','earMenu'))+
 '<section class="box"><h2>סיפור בשניים</h2><p>בחרו חפץ מוכר. חכו לתגובה וקבלו גם מחווה או תשובה בשפת הבית.</p><div class="row">'+stimuli.map(([pic,n],i)=>B(pic+' '+n,'scene:'+i)).join('')+'</div></section>'+
 '<section class="box"><h2>עברית, יידיש או שפה אחרת?</h2><p>שאלו באיזו שפה נוח לדבר היום. אפשר לתרגם בעל פה. אם המילה זרה, דלגו. מבטא שונה או השתהות לבדם אינם מעידים על קושי.</p>'+B('מתי לחזור לתרגול?','coach')+B('למפה','map')+'</section>')
}
function requestBoard(i){
 const message=Number.isInteger(i)?['אפשר לקבל '+stimuli[i]?.[1]+' בבקשה?','אפשר עזרה?','אני רוצה הפסקה.'][i<6?0:i-5]:''
 show('map','<section class="box"><h1>מה מתאים לי?</h1><p>אפשר להצביע או לבחור סמל. למבוגר · חכו ליוזמה והגיבו לבקשה גם בלי דיבור.</p><div class="row">'+
 [...stimuli.map(([pic,n])=>pic+' '+n),'🤝 עזרה','✋ הפסקה'].map((v,j)=>B(v,'requestPic:'+j)).join('')+
 '</div><h2 id="question" aria-live="polite">'+message+'</h2>'+(message?B('להשמעה','speakChat','primary')+B('בחירה חדשה','board'):'')+
 (i<6?B('סיפור על הבחירה שלי','scene:'+i):'')+B('סיום','bridge')+'</section>')
}
function scene(i,stage=0){
 const [story,q,hint,model]=bridgeScenes[i], [pic,n]=stimuli[i]
 const prompts=[story+' '+q,hint,model,'ומה יקרה אחר כך? אפשר להמציא סוף משלנו.']
 show('map','<section class="box"><small>סיפור בשניים · '+n+'</small><div class="target">'+pic+'</div><h1 id="question">'+prompts[stage]+'</h1>'+
 B('להשמעה','speakChat')+'<p>'+['המתינו כמה שניות. אם הילד ענה, חזרו על דבריו והוסיפו פרט אחד.','קבלו גם הצבעה או רעיון שונה.','זו רק דוגמה. אין צורך לחזור אחריה.','החליפו תפקידים. עכשיו הילד יכול לשאול אתכם שאלה.'][stage]+'</p>'+
 (stage<3?B('יש רעיון · מה הלאה?','bridgeEnding:'+i,'primary')+(stage<2?B(stage?'דוגמה':'רמז',(stage?'exampleScene:':'helpScene:')+i):''):B('ננסה שוב','scene:'+i))+
 B('לוח בקשות','board')+B('סיום','bridge')+'</section>')
}
function earMenu(){
 show('map',hero('מקשיבים יחד','<p>בחרו צליל ומיקום. אמרו כל מילה פעם אחת והזמינו חיקוי רק אם מתאים. המילה הראשונה חוזרת בסוף אחרי שתי מילים אחרות.</p><div class="row">'+soundSets.map(([name],i)=>B(name,'ear:'+i)).join('')+'</div><p>השוו לפי ההגייה בבית. אין הקלטה, ציון או שמירה ביומן. במקרה של ספק אפשר לדלג.</p>'+B('חזרה','bridge')))
}
function ear(i,k){
 const [label,a,b,c]=soundSets[i]
 show('map','<section class="box"><small>'+label+' · '+(k+1)+' מתוך 4</small><h1>'+[a,b,c,a][k]+'</h1>'+
 (k<3?'<p>חכו לתגובה. אין צורך לתקן.</p>'+B('המילה הבאה','earStep:'+(4*i+k+1),'primary'):
 '<p>להורה · איך נשמעה המילה ביחס לפעם הראשונה?</p>'+['דומה','שונה','אין מספיק מידע'].map((t,j)=>B(t,'heard:'+j)).join(''))+B('עצירה','earMenu')+'</section>')
}
function heard(j){
 show('map',hero('סיימנו להקשיב','<p>'+['אפשר לנסות את המילה במשפט טבעי ביום אחר.','נסו ביום אחר כששקט ונוח. הבדל בין שתי הפקות אינו מספיק למסקנה.','אפשר לסיים כאן ולבחור בפעם אחרת מילה מוכרת יותר.'][j]+'</p><p>אם יש חשש מתמשך לגבי מובנות הדיבור, כדאי לפנות לקלינאית תקשורת.</p>'+B('צליל אחר','earMenu')+B('סיום','bridge')))
}
// Each scene provides three turns at three levels. Only authored text reaches the DOM.
const moments=[
 ['הכנות לשבת','החלות מוכנות','מפה','מגש','לכסות את החלות','להגיש אותן'],
 ['הכנסת אורחים','האורחים הגיעו','מים','כיסא','להציע משקה','להציע מקום לשבת'],
 ['השבת אבדה','מצאנו סידור','שם','סימן','לבדוק את הכריכה','לברר למי הוא שייך'],
 ['בחצר','חבר עומד לבד','כדור','חבל','לשחק בכדור','לקפוץ בחבל'],
 ['בדרך לחיידר','מתחיל לרדת גשם','מעיל','מטרייה','ללבוש מעיל','לפתוח מטרייה'],
 ['במאפייה','נכנסנו למאפייה','לחמנייה','פיתה','להכין כריך','למלא פיתה בירקות'],
 ['ביקור אצל סבתא','הגענו לביקור','ציור','סיפור','להראות ציור','לספר מה קרה השבוע'],
 ['בסוכה','בונים קישוטים','נייר','צבעים','לקפל שרשרת','לצייר קישוט'],
 ['לקראת פסח','מסדרים את החדר','קופסה','מטאטא','לאסוף משחקים','לטאטא את הרצפה'],
 ['משלוח מנות','מכינים משלוח לשכנים','תפוח','עוגייה','לצרף פרי','לצרף עוגייה'],
 ['בשוק','מכינים מרק','גזר','בצל','לקנות גזר','לבחור בצל'],
 ['בבית הכנסת','מחפשים מקום פנוי','ספסל','כיסא','לשבת על הספסל','לשבת ליד המעבר'],
 ['הפסקת אוכל','חבר שכח אוכל','לחם','פרי','להציע כריך','להציע פרי'],
 ['בגינה','רוצים לשתול משהו','פרחים','עגבניות','לשתול פרחים','לגדל ירקות'],
 ['עזרה בבית','הכביסה יבשה','גרביים','חולצות','למצוא זוגות','לקפל חולצות'],
 ['בדרך לטיול','אורזים תיק','כובע','בקבוק','להתכונן לשמש','להביא מים'],
 ['שעת משחק','האחים רוצים לבנות יחד','קוביות','כיסאות','לבנות מגדל','לבנות בית למשחק'],
 ['ספרייה','מחפשים ספר','חיות','רכבות','ללמוד על חיות','לקרוא על נסיעה'],
 ['מתכוננים לשינה','עוד מעט הולכים לישון','שיר','סיפור','לשיר שיר','לקרוא סיפור'],
 ['ארוחת בוקר','עורכים שולחן','צלחות','כוסות','להגיש אוכל','למזוג מים'],
 ['באוטובוס','מחכים בתחנה','שלט','שעון','לבדוק את מספר הקו','לבדוק מה השעה'],
 ['יום הולדת','מכינים הפתעה','ברכה','בלון','לכתוב איחולים','לקשט את החדר'],
 ['ביקור חולים','חבר נשאר בבית','מכתב','ציור','לכתוב לחבר','לצייר בשבילו'],
 ['חנוכה','מתכנסים אחרי ההדלקה','סביבון','שיר','לסובב סביבון','לשיר לכבוד החג']
]
function turnPrompt(i,t,l,choice=-1,partner=2){
 const [,event,a,b,x,y]=moments[i],plan=choice===0?x:choice===1?y:'להמשיך עם הרעיון שלך'
 const lead=['בחרנו לעשות את זה יחד. ','בחרנו לנסות לבד. ',''][partner]
 return [
  [event+'. '+a+' או '+b+'?',event+'. מה נבחר להביא או לחפש?',event+'. מה נבחר ולמה?'],
  ['רוצים '+plan+' יחד או לבד?','בחרנו '+plan+'. ננסה יחד או לבד, ומדוע?','בחרנו '+plan+'. איך נסביר לחבר אם נרצה לפעול יחד או לבד?'],
  [lead+'רצינו '+plan+'. איך זה נגמר, בשמחה או בהפתעה?',lead+'מה קרה בסוף אחרי שהחלטנו '+plan+'?',lead+'רצינו '+plan+'. מה היה קורה אילו בחרנו אחרת?']
 ][t][l]
}
let round29=null
function dailyConversation(now=new Date()){
 const day=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/DAY
 const themes=[0,1,2,3,4,5,6,10,11,12,13,14,15,16,17,18,19,20,21,22]
 return themes[day%themes.length]
}
function dialogMenu(){
 const today=dailyConversation()
 const due=[0,1,2].map(planFor).filter(x=>x.due).sort((a,b)=>b.weight-a.weight)[0]
 round29=null
 show('map',hero('שיחה בשלושה תורות','<p>בחרו מצב מהיום שלכם. נור יציע שאלה לפי התשובה. אפשר לשנות את הרמה בכל תור. הטקסט זמני בלבד.</p>'+B('השיחה של היום · '+moments[today][0],'moment:'+today,'primary')+
 (due?'<p>עבר יום לפחות מאז שנדרש סיוע. אפשר לנסות שוב בלי רמז.</p>'+B('חזרה קצרה · '+domains[due.g],'probe:'+due.g):'')+
 B('הקשבה לס׳ ושׁ׳','sound')+B('בדיקת דוגמאות לקלינאית','lab29'))+
 '<section class="box"><h2>על מה נדבר?</h2><div class="row">'+moments.map(([title],i)=>B(title,'moment:'+i)).join('')+'</div>'+B('חזרה','oralMenu')+'</section>')
}
const sceneIcons=['🧵 🍽️','💧 🪑','🏷️ 🔍','⚽ 🪢','🧥 ☂️','🥖 🫓','🎨 📖','📄 🖍️','📦 🧹','🍎 🍪','🥕 🧅','🪑 💺','🍞 🍐','🌷 🍅','🧦 👕','🧢 🍶','🧱 🪑','🐘 🚂','🎵 📖','🍽️ 🥛','🚏 🕰️','💌 🎈','✉️ 🎨','🌀 🎶'].map(s=>s.split(' '))
const localAI=document.documentElement.dataset.localAi==='1'&&location.origin==='http://127.0.0.1:8743'
let localJob
function localControls(){
 return localAI?'<section class="note"><b>מעבדה מקומית · נתוני דמה למבוגר בלבד</b><p>הקלטה של עד 6 שניות תעבור רק למנוע במחשב הזה. בדקו את התמלול ואז בקשו פירוש.</p>'+B('אישור והקלטה · Ivrit.ai','record34')+B('פירוש התשובה · DictaLM','interpret34')+B('ביטול ומחיקה','clear34')+'</section>':''
}
async function localTurn(audio){
 if(!localAI||!round29||!$('#answer29'))return
 stop()
 const v=gen,out=$('#status29'),input=$('#answer29'),reply=input.value.trim()
 const job=localJob=new AbortController()
 let body
 const valid=()=>v===gen&&input.isConnected&&input.value.trim()===reply
 try{
  const choices=[moments[round29.i].slice(2,4),['יחד','לבד'],['בשמחה','בהפתעה']][round29.t]
  if(audio){
   out.textContent='ממתינים לאישור מיקרופון…'
   const s=await navigator.mediaDevices.getUserMedia({audio:true})
   if(v!==gen){s.getTracks().forEach(t=>t.stop());return}
   stream=s
   const m=recording=new MediaRecorder(s),chunks=[]
   out.textContent='מקליטים עד שש שניות…'
   await new Promise((resolve,reject)=>{
    m.ondataavailable=e=>chunks.push(e.data);m.onstop=resolve;m.onerror=reject
    m.start();setTimeout(()=>{if(m.state==='recording')m.stop()},6000)
   })
   s.getTracks().forEach(t=>t.stop())
   if(!valid())return
   const ctx=new OfflineAudioContext(1,96000,16000)
   const buf=await ctx.decodeAudioData(await new Blob(chunks,{type:m.mimeType}).arrayBuffer())
   body=Int16Array.from(buf.getChannelData(0).subarray(0,96000),x=>Math.max(-1,Math.min(1,x))*32767)
  }else{
   if(!/[א-ת]/.test(reply)){out.textContent='כתבו תשובה בעברית לפני הפירוש.';return}
   body=JSON.stringify({a:choices[0],b:choices[1],question:$('#question').textContent,reply})
  }
  if(!valid())return
  out.textContent='המחשב מעבד את הבקשה. הפעלה ראשונה יכולה לקחת זמן.'
  const res=await fetch(audio?'/transcribe':'/interpret',{method:'POST',headers:{'X-Nur':'demo'},body,signal:job.signal,credentials:'omit',redirect:'error'})
  if(!res.ok)throw Error()
  const result=await res.json()
  if(!valid())return
  if(audio){
   if(!result.text){out.textContent='לא התקבל תמלול ברור. אפשר להקליד.';return}
   input.value=result.text.slice(0,120);out.textContent='בדקו ותקנו את התמלול לפני ההמשך.'
  }else if([1,2].includes(result.choice)){
   const k=result.choice-1
   out.innerHTML='האם הכוונה היא ״'+choices[k]+'״? '+B('כן, להמשיך','pick29:'+k)+B('לא, אערוך','edit34')
  }else out.textContent='אין בחירה ברורה. אפשר להמשיך עם רעיון אחר.'
 }catch{if(v===gen)out.textContent='המנוע המקומי אינו זמין כרגע. אפשר להקליד או לבחור.'}
 finally{if(v===gen){stream?.getTracks().forEach(t=>t.stop());stream=recording=localJob=null}}
}
function render29(){
 const {i,t,l,c}=round29
 const [title,,a,b]=moments[i]
 const options=[[a,b],['יחד','לבד'],['בשמחה','בהפתעה']][t]
 const icons=[sceneIcons[i],['👥','👤'],['😊','🎁']][t]
 const steps=['בוחרים רעיון','מתכננים','מספרים סוף']
 show('dialog29','<section class="box studio"><div class="row"><b>'+title+'</b><small>תור '+(t+1)+' מתוך 3</small></div>'+
 '<div class="trail">'+steps.map((s,j)=>'<span class="'+(j<=t?'lit':'')+'">'+(j<t?'✓ ':'')+s+'</span>').join('')+'</div>'+
 '<div class="storyHead">'+$('#owl').innerHTML+'<h1 id="question">'+turnPrompt(i,t,l,c,round29.partner)+'</h1></div>'+
 '<div class="row">'+B('להשמעה','speakChat')+(l?B('שאלה פשוטה','level29:0'):'')+(l<2?B('עוד אתגר','level29:2'):'')+'</div>'+
 '<div class="twins">'+options.map((v,j)=>B('<span aria-hidden="true">'+icons[j]+'</span>'+v,'pick29:'+j)).join('')+'</div>'+
 '<div class="row">'+B('רעיון אחר','pick29:2')+B('רמז למשפט','frame31')+'</div><p role="status" id="frame31"></p>'+
 '<label>תשובת דמה בעברית<input id="answer29" maxlength="120" autocomplete="off"></label><div class="row">'+B('המשך','send29','primary')+(localAI?localControls():B('תמלול מקומי באישור מבוגר','listen29'))+'</div><p id="status29" role="status"></p>'+
 '<small>תרגול למבוגר בלבד. אין להכניס פרטים מזהים. בדקו את התמלול לפני המשך.</small>'+(t?B('לתיקון התשובה הקודמת','undo29'):'')+B('סיום','dialog29')+'</section>')
 $('#answer29').addEventListener('input',()=>{$('#status29').textContent=''})
 $('#answer29').addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.isComposing&&!e.repeat){e.preventDefault();advance29()}
 })
}
function recap31(){
 const {i,c,partner,end,order}=round29
 const [,event,,,x,y]=moments[i]
 const cards=[event,(c===2?'חשבנו על רעיון משלנו':'החלטנו '+[x,y][c])+[' יחד',' לבד',''][partner],['שמחנו מאוד','חיכתה לנו הפתעה','המצאנו סוף משלנו'][end]]
 const icons=['🌱',sceneIcons[i][c]||'💡',['😊','🎁','✨'][end]]
 const story=['בהתחלה','אחר כך','בסוף'].map((w,k)=>w+' '+cards[k]+'.').join(' ')
 const buttons=B('עוד שיחה','dialog29','primary')+B('למפה','map')
 if(!order)return show('dialog29',hero('הסיפור שלנו','<p id="question">'+story+'</p>'+B('להשמעה','speakChat')+B('משחק סדר הסיפור','sequence31','primary')+B('לתיקון הסוף','undo29'))+
 '<section class="box"><h2>משחק בבית</h2><p>נסו לספר את הסיפור בלי המסך. המבוגר ישנה פרט אחד בכוונה ויזמין את הילד לתקן אותו.</p>'+buttons+'</section>')
 if(order.length===3)return show('dialog29',hero('סידרנו את הסיפור!','<p id="question">'+story+'</p>'+B('להשמעה','speakChat')+B('לשחק שוב','sequence31')+buttons))
 show('dialog29','<section class="box studio"><small>סדר הסיפור · '+order.length+' מתוך 3</small><h1 id="question">'+['מה קרה בהתחלה?','מה החלטנו לעשות?','איך הסיפור נגמר?'][order.length]+'</h1>'+B('להשמעה','speakChat')+
 '<ol>'+order.map(j=>'<li>'+cards[j]+'</li>').join('')+'</ol><p role="status" id="clue31"></p>'+
 round29.deck.filter(j=>!order.includes(j)).map(j=>'<div class="row tile31">'+B(icons[j]+' '+cards[j],'card31:'+j)+B('השמעה','hear31:'+j)+'</div>').join('')+B('חזרה לסיפור','recap31')+'</section>')
}
/*
js-levenshtein 1.1.6
MIT License

Copyright (c) 2017 Gustaf Andersson

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

diff 8.0.3
BSD 3-Clause License

Copyright (c) 2009-2015, Kevin Decker <kpdecker@gmail.com>
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this
   list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice,
   this list of conditions and the following disclaimer in the documentation
   and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its
   contributors may be used to endorse or promote products derived from
   this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

canvas-confetti 1.9.4
ISC License

Copyright (c) 2020, Kiril Vatev

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.

*/
var NurTools=(()=>{var Ie=Object.create;var J=Object.defineProperty;var Ae=Object.getOwnPropertyDescriptor;var Le=Object.getOwnPropertyNames;var Fe=Object.getPrototypeOf,Se=Object.prototype.hasOwnProperty;var Oe=(y,a)=>()=>(a||y((a={exports:{}}).exports,a),a.exports),De=(y,a)=>{for(var n in a)J(y,n,{get:a[n],enumerable:!0})},oe=(y,a,n,o)=>{if(a&&typeof a=="object"||typeof a=="function")for(let l of Le(a))!Se.call(y,l)&&l!==n&&J(y,l,{get:()=>a[l],enumerable:!(o=Ae(a,l))||o.enumerable});return y};var Re=(y,a,n)=>(n=y!=null?Ie(Fe(y)):{},oe(a||!y||!y.__esModule?J(n,"default",{value:y,enumerable:!0}):n,y)),Be=y=>oe(J({},"__esModule",{value:!0}),y);var se=Oe((Ne,ie)=>{"use strict";ie.exports=(function(){function y(a,n,o,l,C){return a<n||o<n?a>o?o+1:a+1:l===C?n:n+1}return function(a,n){if(a===n)return 0;if(a.length>n.length){var o=a;a=n,n=o}for(var l=a.length,C=n.length;l>0&&a.charCodeAt(l-1)===n.charCodeAt(C-1);)l--,C--;for(var p=0;p<l&&a.charCodeAt(p)===n.charCodeAt(p);)p++;if(l-=p,C-=p,l===0||C<3)return C;var P=0,c,g,m,A,R,I,S,B,M,_,w,O,L=[];for(c=0;c<l;c++)L.push(c+1),L.push(a.charCodeAt(p+c));for(var N=L.length-1;P<C-3;)for(M=n.charCodeAt(p+(g=P)),_=n.charCodeAt(p+(m=P+1)),w=n.charCodeAt(p+(A=P+2)),O=n.charCodeAt(p+(R=P+3)),I=P+=4,c=0;c<N;c+=2)S=L[c],B=L[c+1],g=y(S,g,m,M,B),m=y(g,m,A,_,B),A=y(m,A,R,w,B),I=y(A,R,I,O,B),L[c]=I,R=A,A=m,m=g,g=S;for(;P<C;)for(M=n.charCodeAt(p+(g=P)),I=++P,c=0;c<N;c+=2)S=L[c],L[c]=I=y(S,g,I,M,L[c+1]),g=S;return I}})()});var je={};De(je,{confetti:()=>ce,diffArrays:()=>X,distance:()=>ue.default});var ue=Re(se());var q=class{diff(a,n,o={}){let l;typeof o=="function"?(l=o,o={}):"callback"in o&&(l=o.callback);let C=this.castInput(a,o),p=this.castInput(n,o),P=this.removeEmpty(this.tokenize(C,o)),c=this.removeEmpty(this.tokenize(p,o));return this.diffWithOptionsObj(P,c,o,l)}diffWithOptionsObj(a,n,o,l){var C;let p=w=>{if(w=this.postProcess(w,o),l){setTimeout(function(){l(w)},0);return}else return w},P=n.length,c=a.length,g=1,m=P+c;o.maxEditLength!=null&&(m=Math.min(m,o.maxEditLength));let A=(C=o.timeout)!==null&&C!==void 0?C:1/0,R=Date.now()+A,I=[{oldPos:-1,lastComponent:void 0}],S=this.extractCommon(I[0],n,a,0,o);if(I[0].oldPos+1>=c&&S+1>=P)return p(this.buildValues(I[0].lastComponent,n,a));let B=-1/0,M=1/0,_=()=>{for(let w=Math.max(B,-g);w<=Math.min(M,g);w+=2){let O,L=I[w-1],N=I[w+1];L&&(I[w-1]=void 0);let V=!1;if(N){let Z=N.oldPos-w;V=N&&0<=Z&&Z<P}let H=L&&L.oldPos+1<c;if(!V&&!H){I[w]=void 0;continue}if(!H||V&&L.oldPos<N.oldPos?O=this.addToPath(N,!0,!1,0,o):O=this.addToPath(L,!1,!0,1,o),S=this.extractCommon(O,n,a,w,o),O.oldPos+1>=c&&S+1>=P)return p(this.buildValues(O.lastComponent,n,a))||!0;I[w]=O,O.oldPos+1>=c&&(M=Math.min(M,w-1)),S+1>=P&&(B=Math.max(B,w+1))}g++};if(l)(function w(){setTimeout(function(){if(g>m||Date.now()>R)return l(void 0);_()||w()},0)})();else for(;g<=m&&Date.now()<=R;){let w=_();if(w)return w}}addToPath(a,n,o,l,C){let p=a.lastComponent;return p&&!C.oneChangePerToken&&p.added===n&&p.removed===o?{oldPos:a.oldPos+l,lastComponent:{count:p.count+1,added:n,removed:o,previousComponent:p.previousComponent}}:{oldPos:a.oldPos+l,lastComponent:{count:1,added:n,removed:o,previousComponent:p}}}extractCommon(a,n,o,l,C){let p=n.length,P=o.length,c=a.oldPos,g=c-l,m=0;for(;g+1<p&&c+1<P&&this.equals(o[c+1],n[g+1],C);)g++,c++,m++,C.oneChangePerToken&&(a.lastComponent={count:1,previousComponent:a.lastComponent,added:!1,removed:!1});return m&&!C.oneChangePerToken&&(a.lastComponent={count:m,previousComponent:a.lastComponent,added:!1,removed:!1}),a.oldPos=c,g}equals(a,n,o){return o.comparator?o.comparator(a,n):a===n||!!o.ignoreCase&&a.toLowerCase()===n.toLowerCase()}removeEmpty(a){let n=[];for(let o=0;o<a.length;o++)a[o]&&n.push(a[o]);return n}castInput(a,n){return a}tokenize(a,n){return Array.from(a)}join(a){return a.join("")}postProcess(a,n){return a}get useLongestToken(){return!1}buildValues(a,n,o){let l=[],C;for(;a;)l.push(a),C=a.previousComponent,delete a.previousComponent,a=C;l.reverse();let p=l.length,P=0,c=0,g=0;for(;P<p;P++){let m=l[P];if(m.removed)m.value=this.join(o.slice(g,g+m.count)),g+=m.count;else{if(!m.added&&this.useLongestToken){let A=n.slice(c,c+m.count);A=A.map(function(R,I){let S=o[g+I];return S.length>R.length?S:R}),m.value=this.join(A)}else m.value=this.join(n.slice(c,c+m.count));c+=m.count,m.added||(g+=m.count)}}return l}};var Q=class extends q{tokenize(a){return a.slice()}join(a){return a}removeEmpty(a){return a}},le=new Q;function X(y,a,n){return le.diff(y,a,n)}var Y={};(function y(a,n,o,l){var C=!!(a.Worker&&a.Blob&&a.Promise&&a.OffscreenCanvas&&a.OffscreenCanvasRenderingContext2D&&a.HTMLCanvasElement&&a.HTMLCanvasElement.prototype.transferControlToOffscreen&&a.URL&&a.URL.createObjectURL),p=typeof Path2D=="function"&&typeof DOMMatrix=="function",P=(function(){if(!a.OffscreenCanvas)return!1;try{var r=new OffscreenCanvas(1,1),e=r.getContext("2d");e.fillRect(0,0,1,1);var t=r.transferToImageBitmap();e.createPattern(t,"no-repeat")}catch{return!1}return!0})();function c(){}function g(r){var e=n.exports.Promise,t=e!==void 0?e:a.Promise;return typeof t=="function"?new t(r):(r(c,c),null)}var m=(function(r,e){return{transform:function(t){if(r)return t;if(e.has(t))return e.get(t);var s=new OffscreenCanvas(t.width,t.height),u=s.getContext("2d");return u.drawImage(t,0,0),e.set(t,s),s},clear:function(){e.clear()}}})(P,new Map),A=(function(){var r=Math.floor(16.666666666666668),e,t,s={},u=0;return typeof requestAnimationFrame=="function"&&typeof cancelAnimationFrame=="function"?(e=function(f){var d=Math.random();return s[d]=requestAnimationFrame(function i(h){u===h||u+r-1<h?(u=h,delete s[d],f()):s[d]=requestAnimationFrame(i)}),d},t=function(f){s[f]&&cancelAnimationFrame(s[f])}):(e=function(f){return setTimeout(f,r)},t=function(f){return clearTimeout(f)}),{frame:e,cancel:t}})(),R=(function(){var r,e,t={};function s(u){function f(d,i){u.postMessage({options:d||{},callback:i})}u.init=function(i){var h=i.transferControlToOffscreen();u.postMessage({canvas:h},[h])},u.fire=function(i,h,b){if(e)return f(i,null),e;var E=Math.random().toString(36).slice(2);return e=g(function(x){function T(F){F.data.callback===E&&(delete t[E],u.removeEventListener("message",T),e=null,m.clear(),b(),x())}u.addEventListener("message",T),f(i,E),t[E]=T.bind(null,{data:{callback:E}})}),e},u.reset=function(){u.postMessage({reset:!0});for(var i in t)t[i](),delete t[i]}}return function(){if(r)return r;if(!o&&C){var u=["var CONFETTI, SIZE = {}, module = {};","("+y.toString()+")(this, module, true, SIZE);","onmessage = function(msg) {","  if (msg.data.options) {","    CONFETTI(msg.data.options).then(function () {","      if (msg.data.callback) {","        postMessage({ callback: msg.data.callback });","      }","    });","  } else if (msg.data.reset) {","    CONFETTI && CONFETTI.reset();","  } else if (msg.data.resize) {","    SIZE.width = msg.data.resize.width;","    SIZE.height = msg.data.resize.height;","  } else if (msg.data.canvas) {","    SIZE.width = msg.data.canvas.width;","    SIZE.height = msg.data.canvas.height;","    CONFETTI = module.exports.create(msg.data.canvas);","  }","}"].join(`
`);try{r=new Worker(URL.createObjectURL(new Blob([u])))}catch(f){return typeof console<"u"&&typeof console.warn=="function"&&console.warn("\u{1F38A} Could not load worker",f),null}s(r)}return r}})(),I={particleCount:50,angle:90,spread:45,startVelocity:45,decay:.9,gravity:1,drift:0,ticks:200,x:.5,y:.5,shapes:["square","circle"],zIndex:100,colors:["#26ccff","#a25afd","#ff5e7e","#88ff5a","#fcff42","#ffa62d","#ff36ff"],disableForReducedMotion:!1,scalar:1};function S(r,e){return e?e(r):r}function B(r){return r!=null}function M(r,e,t){return S(r&&B(r[e])?r[e]:I[e],t)}function _(r){return r<0?0:Math.floor(r)}function w(r,e){return Math.floor(Math.random()*(e-r))+r}function O(r){return parseInt(r,16)}function L(r){return r.map(N)}function N(r){var e=String(r).replace(/[^0-9a-f]/gi,"");return e.length<6&&(e=e[0]+e[0]+e[1]+e[1]+e[2]+e[2]),{r:O(e.substring(0,2)),g:O(e.substring(2,4)),b:O(e.substring(4,6))}}function V(r){var e=M(r,"origin",Object);return e.x=M(e,"x",Number),e.y=M(e,"y",Number),e}function H(r){r.width=document.documentElement.clientWidth,r.height=document.documentElement.clientHeight}function Z(r){var e=r.getBoundingClientRect();r.width=e.width,r.height=e.height}function fe(r){var e=document.createElement("canvas");return e.style.position="fixed",e.style.top="0px",e.style.left="0px",e.style.pointerEvents="none",e.style.zIndex=r,e}function de(r,e,t,s,u,f,d,i,h){r.save(),r.translate(e,t),r.rotate(f),r.scale(s,u),r.arc(0,0,1,d,i,h),r.restore()}function he(r){var e=r.angle*(Math.PI/180),t=r.spread*(Math.PI/180);return{x:r.x,y:r.y,wobble:Math.random()*10,wobbleSpeed:Math.min(.11,Math.random()*.1+.05),velocity:r.startVelocity*.5+Math.random()*r.startVelocity,angle2D:-e+(.5*t-Math.random()*t),tiltAngle:(Math.random()*(.75-.25)+.25)*Math.PI,color:r.color,shape:r.shape,tick:0,totalTicks:r.ticks,decay:r.decay,drift:r.drift,random:Math.random()+2,tiltSin:0,tiltCos:0,wobbleX:0,wobbleY:0,gravity:r.gravity*3,ovalScalar:.6,scalar:r.scalar,flat:r.flat}}function me(r,e){e.x+=Math.cos(e.angle2D)*e.velocity+e.drift,e.y+=Math.sin(e.angle2D)*e.velocity+e.gravity,e.velocity*=e.decay,e.flat?(e.wobble=0,e.wobbleX=e.x+10*e.scalar,e.wobbleY=e.y+10*e.scalar,e.tiltSin=0,e.tiltCos=0,e.random=1):(e.wobble+=e.wobbleSpeed,e.wobbleX=e.x+10*e.scalar*Math.cos(e.wobble),e.wobbleY=e.y+10*e.scalar*Math.sin(e.wobble),e.tiltAngle+=.1,e.tiltSin=Math.sin(e.tiltAngle),e.tiltCos=Math.cos(e.tiltAngle),e.random=Math.random()+2);var t=e.tick++/e.totalTicks,s=e.x+e.random*e.tiltCos,u=e.y+e.random*e.tiltSin,f=e.wobbleX+e.random*e.tiltCos,d=e.wobbleY+e.random*e.tiltSin;if(r.fillStyle="rgba("+e.color.r+", "+e.color.g+", "+e.color.b+", "+(1-t)+")",r.beginPath(),p&&e.shape.type==="path"&&typeof e.shape.path=="string"&&Array.isArray(e.shape.matrix))r.fill(pe(e.shape.path,e.shape.matrix,e.x,e.y,Math.abs(f-s)*.1,Math.abs(d-u)*.1,Math.PI/10*e.wobble));else if(e.shape.type==="bitmap"){var i=Math.PI/10*e.wobble,h=Math.abs(f-s)*.1,b=Math.abs(d-u)*.1,E=e.shape.bitmap.width*e.scalar,x=e.shape.bitmap.height*e.scalar,T=new DOMMatrix([Math.cos(i)*h,Math.sin(i)*h,-Math.sin(i)*b,Math.cos(i)*b,e.x,e.y]);T.multiplySelf(new DOMMatrix(e.shape.matrix));var F=r.createPattern(m.transform(e.shape.bitmap),"no-repeat");F.setTransform(T),r.globalAlpha=1-t,r.fillStyle=F,r.fillRect(e.x-E/2,e.y-x/2,E,x),r.globalAlpha=1}else if(e.shape==="circle")r.ellipse?r.ellipse(e.x,e.y,Math.abs(f-s)*e.ovalScalar,Math.abs(d-u)*e.ovalScalar,Math.PI/10*e.wobble,0,2*Math.PI):de(r,e.x,e.y,Math.abs(f-s)*e.ovalScalar,Math.abs(d-u)*e.ovalScalar,Math.PI/10*e.wobble,0,2*Math.PI);else if(e.shape==="star")for(var v=Math.PI/2*3,D=4*e.scalar,j=8*e.scalar,k=e.x,z=e.y,U=5,W=Math.PI/U;U--;)k=e.x+Math.cos(v)*j,z=e.y+Math.sin(v)*j,r.lineTo(k,z),v+=W,k=e.x+Math.cos(v)*D,z=e.y+Math.sin(v)*D,r.lineTo(k,z),v+=W;else r.moveTo(Math.floor(e.x),Math.floor(e.y)),r.lineTo(Math.floor(e.wobbleX),Math.floor(u)),r.lineTo(Math.floor(f),Math.floor(d)),r.lineTo(Math.floor(s),Math.floor(e.wobbleY));return r.closePath(),r.fill(),e.tick<e.totalTicks}function ve(r,e,t,s,u){var f=e.slice(),d=r.getContext("2d"),i,h,b=g(function(E){function x(){i=h=null,d.clearRect(0,0,s.width,s.height),m.clear(),u(),E()}function T(){o&&!(s.width===l.width&&s.height===l.height)&&(s.width=r.width=l.width,s.height=r.height=l.height),!s.width&&!s.height&&(t(r),s.width=r.width,s.height=r.height),d.clearRect(0,0,s.width,s.height),f=f.filter(function(F){return me(d,F)}),f.length?i=A.frame(T):x()}i=A.frame(T),h=x});return{addFettis:function(E){return f=f.concat(E),b},canvas:r,promise:b,reset:function(){i&&A.cancel(i),h&&h()}}}function $(r,e){var t=!r,s=!!M(e||{},"resize"),u=!1,f=M(e,"disableForReducedMotion",Boolean),d=C&&!!M(e||{},"useWorker"),i=d?R():null,h=t?H:Z,b=r&&i?!!r.__confetti_initialized:!1,E=typeof matchMedia=="function"&&matchMedia("(prefers-reduced-motion)").matches,x;function T(v,D,j){for(var k=M(v,"particleCount",_),z=M(v,"angle",Number),U=M(v,"spread",Number),W=M(v,"startVelocity",Number),ye=M(v,"decay",Number),Ce=M(v,"gravity",Number),we=M(v,"drift",Number),re=M(v,"colors",L),be=M(v,"ticks",Number),ae=M(v,"shapes"),Pe=M(v,"scalar"),xe=!!M(v,"flat"),ne=V(v),te=k,K=[],Ee=r.width*ne.x,Te=r.height*ne.y;te--;)K.push(he({x:Ee,y:Te,angle:z,spread:U,startVelocity:W,color:re[te%re.length],shape:ae[w(0,ae.length)],ticks:be,decay:ye,gravity:Ce,drift:we,scalar:Pe,flat:xe}));return x?x.addFettis(K):(x=ve(r,K,h,D,j),x.promise)}function F(v){var D=f||M(v,"disableForReducedMotion",Boolean),j=M(v,"zIndex",Number);if(D&&E)return g(function(W){W()});t&&x?r=x.canvas:t&&!r&&(r=fe(j),document.body.appendChild(r)),s&&!b&&h(r);var k={width:r.width,height:r.height};i&&!b&&i.init(r),b=!0,i&&(r.__confetti_initialized=!0);function z(){if(i){var W={getBoundingClientRect:function(){if(!t)return r.getBoundingClientRect()}};h(W),i.postMessage({resize:{width:W.width,height:W.height}});return}k.width=k.height=null}function U(){x=null,s&&(u=!1,a.removeEventListener("resize",z)),t&&r&&(document.body.contains(r)&&document.body.removeChild(r),r=null,b=!1)}return s&&!u&&(u=!0,a.addEventListener("resize",z,!1)),i?i.fire(v,k,U):T(v,k,U)}return F.reset=function(){i&&i.reset(),x&&x.reset()},F}var G;function ee(){return G||(G=$(null,{useWorker:!0,resize:!0})),G}function pe(r,e,t,s,u,f,d){var i=new Path2D(r),h=new Path2D;h.addPath(i,new DOMMatrix(e));var b=new Path2D;return b.addPath(h,new DOMMatrix([Math.cos(d)*u,Math.sin(d)*u,-Math.sin(d)*f,Math.cos(d)*f,t,s])),b}function ge(r){if(!p)throw new Error("path confetti are not supported in this browser");var e,t;typeof r=="string"?e=r:(e=r.path,t=r.matrix);var s=new Path2D(e),u=document.createElement("canvas"),f=u.getContext("2d");if(!t){for(var d=1e3,i=d,h=d,b=0,E=0,x,T,F=0;F<d;F+=2)for(var v=0;v<d;v+=2)f.isPointInPath(s,F,v,"nonzero")&&(i=Math.min(i,F),h=Math.min(h,v),b=Math.max(b,F),E=Math.max(E,v));x=b-i,T=E-h;var D=10,j=Math.min(D/x,D/T);t=[j,0,0,j,-Math.round(x/2+i)*j,-Math.round(T/2+h)*j]}return{type:"path",path:e,matrix:t}}function Me(r){var e,t=1,s="#000000",u='"Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji", "EmojiOne Color", "Android Emoji", "Twemoji Mozilla", "system emoji", sans-serif';typeof r=="string"?e=r:(e=r.text,t="scalar"in r?r.scalar:t,u="fontFamily"in r?r.fontFamily:u,s="color"in r?r.color:s);var f=10*t,d=""+f+"px "+u,i=new OffscreenCanvas(f,f),h=i.getContext("2d");h.font=d;var b=h.measureText(e),E=Math.ceil(b.actualBoundingBoxRight+b.actualBoundingBoxLeft),x=Math.ceil(b.actualBoundingBoxAscent+b.actualBoundingBoxDescent),T=2,F=b.actualBoundingBoxLeft+T,v=b.actualBoundingBoxAscent+T;E+=T+T,x+=T+T,i=new OffscreenCanvas(E,x),h=i.getContext("2d"),h.font=d,h.fillStyle=s,h.fillText(e,F,v);var D=1/t;return{type:"bitmap",bitmap:i.transferToImageBitmap(),matrix:[D,0,0,D,-E*D/2,-x*D/2]}}n.exports=function(){return ee().apply(this,arguments)},n.exports.reset=function(){ee().reset()},n.exports.create=$,n.exports.shapeFromPath=ge,n.exports.shapeFromText=Me})((function(){return typeof window<"u"?window:typeof self<"u"?self:this||{}})(),Y,!1);var ce=Y.exports,qe=Y.exports.create;return Be(je);})();
// Only ask about one close, unambiguous word. Never grade a transcription.
function nearChoice33(words,options){
 if(words.length!==1||words[0].length<4)return -1
 const hits=options.map(w=>w.length>=4&&NurTools.distance(words[0],w)===1)
 return hits[0]===hits[1]?-1:hits.indexOf(true)
}
function guide33(out,a,b){
 const single=a.length===1&&b.length===1
 const parts=NurTools.diffArrays(single?[...a[0]]:a,single?[...b[0]]:b)
 if(parts.every(p=>!p.added&&!p.removed))return
 const row=document.createElement('div')
 row.className='guide33'
 row.append('בטקסט המקורי · ')
 for(const part of parts){
  const el=document.createElement(part.added||part.removed?'mark':'span')
  el.textContent=part.added?'＋':part.value.join(single?'':' ')
  row.append(el)
  if(!single)row.append(' ')
 }
 const key=document.createElement('small')
 key.textContent='סימון צהוב מציין קטע להשוואה. ＋ מציין תוספת בתמלול. אפשר לבדוק יחד מה נאמר.'
 row.append(key);out.append(row)
}
let party33=null
function celebrate33(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const canvas=document.createElement('canvas')
 canvas.className='party33';canvas.setAttribute('aria-hidden','true')
 app.append(canvas)
 const pop=party33=NurTools.confetti.create(canvas,{resize:true,useWorker:false,disableForReducedMotion:true})
 const done=()=>{canvas.remove();if(party33===pop)party33=null}
 Promise.resolve(pop({particleCount:45,spread:85,startVelocity:28,ticks:85,origin:{y:.55},colors:['#168270','#ffbe44','#9871db','#ee795c']})).then(done,done)
}
function advance29(pick,confirmed=false){
 const r=round29
 if(!r)return
 const before={t:r.t,l:r.l,c:r.c,partner:r.partner}
 if(pick===undefined){
  const input=$('#answer29').value.normalize('NFD').replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/g,'')
  const words=input.match(/[א-ת]+/g)||[]
  const phrase=words.join(' ')
  if(/^(?:אני )?(?:די|עצור|סיום|הפסקה|לא רוצה(?: להמשיך)?|מספיק|רוצה הפסקה|בוא נעצור)(?: בבקשה)?$/.test(phrase))return dialogMenu()
  if(!words.length||/^(?:אני )?(?:לא יודע[ת]?|עזרה|קשה לי|אפשר רמז|לא הבנתי)(?: בבקשה)?$/.test(phrase)){
   r.l=0;render29();$('#status29').textContent='אפשר להצביע או לבחור רעיון.';return
  }
  // A clear revision supersedes earlier wording. Never infer a choice from negation alone.
  const last=phrase.split(/(?:^| )(?:בעצם|אלא|התכוונתי|עדיף) /).at(-1).split(' ')
  const options=[moments[r.i].slice(2,4),['יחד','לבד'],['בשמחה','בהפתעה']][r.t]
  const matches=options.map(w=>last.some(v=>v===w||v==='ה'+w||(w==='יחד'&&v==='ביחד')))
  pick=matches[0]===matches[1]||last.some(w=>['לא','בלי','במקום','ולא','אולי'].includes(w))?2:matches[0]?0:1
  if(!confirmed&&pick===2&&words.length===1){
   const guess=nearChoice33(last,options)
   if(guess>=0){
    stop()
    $('#status29').innerHTML='האם התכוונתם למילה ״'+options[guess]+'״? '+B('כן','pick29:'+guess)+B('לא, להמשיך עם הרעיון שלי','own33')
    return
   }
  }
  r.l=last.length<2?0:last.length>=5?2:1
 }else r.l=0
 r.history.push(before)
 if(r.t===0)r.c=pick
 if(r.t===1)r.partner=pick
 if(r.t===2){r.end=pick;r.order=null}
 if(++r.t<3)return render29()
 return recap31()
}
async function listen29(){
 stop()
 const version=gen,out=$('#status29'),R=window.SpeechRecognition||window.webkitSpeechRecognition
 const fallback='תמלול עברי מקומי לא זמין. אפשר להקליד או לבחור.'
 try{
  if(!R?.available||!('processLocally' in R.prototype))throw Error()
  const state=await R.available({langs:['he-IL'],processLocally:true})
  if(gen!==version)return
  if(state!=='available')throw Error()
  const rec=recognizer=new R()
  rec.lang='he-IL';rec.processLocally=true
  if(rec.processLocally!==true)throw Error()
  rec.onresult=e=>{
   if(gen!==version)return
   const a=e.results[0]?.[0]
   if(!a?.transcript||!Number.isFinite(a.confidence)||a.confidence<.65){out.textContent='לא ברור מה נאמר. אפשר לנסות שוב.';return}
   $('#answer29').value=a.transcript.slice(0,120);out.textContent='בדקו את המילים ולחצו על המשך.'
  }
  rec.onerror=()=>{if(gen===version)out.textContent=fallback}
  rec.onend=()=>{if(gen===version&&out.textContent==='מקשיבים…')out.textContent='אפשר לנסות שוב.'}
  rec.start();out.textContent='מקשיבים…'
 }catch{if(gen===version)out.textContent=fallback}
}
function pair29(s){
 const [a,b,x,y]=s
 if(![a,b,x,y].every(Number.isFinite)||a-b<800||Math.abs(x-y)>700)return -1
 const nearest=v=>Math.abs(v-(a+b)/2)<300||Math.min(Math.abs(v-a),Math.abs(v-b))>1400?-1:Math.abs(v-a)<Math.abs(v-b)?0:1
 return nearest(x)===nearest(y)?nearest(x):-1
}
function compare29(s,i){
 const k=pair29(s)
 return k<0?'אין מספיק מידע עקבי להשוואה. נדרשות ארבע דוגמאות ברורות.':
 'שתי ההתחלות קרובות יותר לדוגמת '+(k?'שׁ':'ס')+(k===i%2?' שבראש המילה.':' השונה מהיעד. אפשר להקשיב שוב.')+' השוואה אקוסטית בלבד, ללא ציון הגייה.'
}
const cases29=[[7500,3500,3720,3610],[7500,3500,7000,3650],[7500,3500,7400,7300],[5500,5200,5300,5400],[7500,3500,5550,5500]]
function lab29(n=0,answer){
 const s=cases29[n]
 show('clinic','<section class="box"><h1>בדיקת כלל ההשוואה</h1><p>נתוני דמה בלבד · '+(n+1)+' מתוך 5. בחרו מה ניתן להסיק ממרכזי התדרים בהרץ. אין כאן הקלטה או תיקוף קליני.</p><p>ס׳ '+s[0]+' · שׁ׳ '+s[1]+'</p><h2>ניסיונות '+s[2]+' ו־'+s[3]+'</h2>'+
 (answer===undefined?['קרוב לס׳','קרוב לשׁ׳','אין הכרעה'].map((v,j)=>B(v,'judge29:'+(n*3+j))).join(''):
 '<p>'+((pair29(s)+3)%3===answer?'יש התאמה לכלל.':'יש פער מול הכלל.')+' '+['קרוב לס׳','קרוב לשׁ׳','אין הכרעה'][(pair29(s)+3)%3]+'</p><p>הכלל נמנע מהכרעה כשהדוגמאות קרובות מדי, כשהניסיונות שונים או כשהם סמוכים לאמצע.</p>'+ (n<4?B('לדוגמה הבאה','lab29:'+(n+1)):'סיימנו את הדוגמאות.'))+B('לשולחן הקלינאית','clinic')+'</section>')
}
/* Pitchy 4.1.0 MIT
Copyright 2018-2021 Ian Johnson

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies
of the Software, and to permit persons to whom the Software is furnished to do
so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

fft.js 4.0.4


This software is licensed under the MIT License.

Copyright Fedor Indutny, 2017.

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to permit
persons to whom the Software is furnished to do so, subject to the
following conditions:

The above copyright notice and this permission notice shall be included
in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN
NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
var NurPitch=(()=>{var Bt=Object.create;var q=Object.defineProperty;var xt=Object.getOwnPropertyDescriptor;var It=Object.getOwnPropertyNames;var zt=Object.getPrototypeOf,Rt=Object.prototype.hasOwnProperty;var Mt=(e,t)=>()=>(t||e((t={exports:{}}).exports,t),t.exports),Ct=(e,t)=>{for(var r in t)q(e,r,{get:t[r],enumerable:!0})},ft=(e,t,r,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let s of It(t))!Rt.call(e,s)&&s!==r&&q(e,s,{get:()=>t[s],enumerable:!(n=xt(t,s))||n.enumerable});return e};var Dt=(e,t,r)=>(r=e!=null?Bt(zt(e)):{},ft(t||!e||!e.__esModule?q(r,"default",{value:e,enumerable:!0}):r,e)),Vt=e=>ft(q({},"__esModule",{value:!0}),e);var ut=Mt((Kt,lt)=>{"use strict";function g(e){if(this.size=e|0,this.size<=1||(this.size&this.size-1)!==0)throw new Error("FFT size must be a power of two and bigger than 1");this._csize=e<<1;for(var t=new Array(this.size*2),r=0;r<t.length;r+=2){let c=Math.PI*r/this.size;t[r]=Math.cos(c),t[r+1]=-Math.sin(c)}this.table=t;for(var n=0,s=1;this.size>s;s<<=1)n++;this._width=n%2===0?n-1:n,this._bitrev=new Array(1<<this._width);for(var o=0;o<this._bitrev.length;o++){this._bitrev[o]=0;for(var i=0;i<this._width;i+=2){var a=this._width-i-2;this._bitrev[o]|=(o>>>i&3)<<a}}this._out=null,this._data=null,this._inv=0}lt.exports=g;g.prototype.fromComplexArray=function(t,r){for(var n=r||new Array(t.length>>>1),s=0;s<t.length;s+=2)n[s>>>1]=t[s];return n};g.prototype.createComplexArray=function(){let t=new Array(this._csize);for(var r=0;r<t.length;r++)t[r]=0;return t};g.prototype.toComplexArray=function(t,r){for(var n=r||this.createComplexArray(),s=0;s<n.length;s+=2)n[s]=t[s>>>1],n[s+1]=0;return n};g.prototype.completeSpectrum=function(t){for(var r=this._csize,n=r>>>1,s=2;s<n;s+=2)t[r-s]=t[s],t[r-s+1]=-t[s+1]};g.prototype.transform=function(t,r){if(t===r)throw new Error("Input and output buffers must be different");this._out=t,this._data=r,this._inv=0,this._transform4(),this._out=null,this._data=null};g.prototype.realTransform=function(t,r){if(t===r)throw new Error("Input and output buffers must be different");this._out=t,this._data=r,this._inv=0,this._realTransform4(),this._out=null,this._data=null};g.prototype.inverseTransform=function(t,r){if(t===r)throw new Error("Input and output buffers must be different");this._out=t,this._data=r,this._inv=1,this._transform4();for(var n=0;n<t.length;n++)t[n]/=this.size;this._out=null,this._data=null};g.prototype._transform4=function(){var t=this._out,r=this._csize,n=this._width,s=1<<n,o=r/s<<1,i,a,c=this._bitrev;if(o===4)for(i=0,a=0;i<r;i+=o,a++){let l=c[a];this._singleTransform2(i,l,s)}else for(i=0,a=0;i<r;i+=o,a++){let l=c[a];this._singleTransform4(i,l,s)}var h=this._inv?-1:1,f=this.table;for(s>>=2;s>=2;s>>=2){o=r/s<<1;var _=o>>>2;for(i=0;i<r;i+=o)for(var v=i+_,b=i,u=0;b<v;b+=2,u+=s){let l=b,m=l+_,d=m+_,p=d+_,y=t[l],F=t[l+1],A=t[m],w=t[m+1],T=t[d],B=t[d+1],x=t[p],I=t[p+1],z=y,R=F,M=f[u],C=h*f[u+1],D=A*M-w*C,V=A*C+w*M,$=f[2*u],K=h*f[2*u+1],G=T*$-B*K,H=T*K+B*$,J=f[3*u],Q=h*f[3*u+1],U=x*J-I*Q,W=x*Q+I*J,X=z+G,E=R+H,S=z-G,Y=R-H,Z=D+U,N=V+W,P=h*(D-U),j=h*(V-W),L=X+Z,O=E+N,tt=X-Z,rt=E-N,st=S+j,nt=Y-P,et=S-j,ot=Y+P;t[l]=L,t[l+1]=O,t[m]=st,t[m+1]=nt,t[d]=tt,t[d+1]=rt,t[p]=et,t[p+1]=ot}}};g.prototype._singleTransform2=function(t,r,n){let s=this._out,o=this._data,i=o[r],a=o[r+1],c=o[r+n],h=o[r+n+1],f=i+c,_=a+h,v=i-c,b=a-h;s[t]=f,s[t+1]=_,s[t+2]=v,s[t+3]=b};g.prototype._singleTransform4=function(t,r,n){let s=this._out,o=this._data,i=this._inv?-1:1,a=n*2,c=n*3,h=o[r],f=o[r+1],_=o[r+n],v=o[r+n+1],b=o[r+a],u=o[r+a+1],l=o[r+c],m=o[r+c+1],d=h+b,p=f+u,y=h-b,F=f-u,A=_+l,w=v+m,T=i*(_-l),B=i*(v-m),x=d+A,I=p+w,z=y+B,R=F-T,M=d-A,C=p-w,D=y-B,V=F+T;s[t]=x,s[t+1]=I,s[t+2]=z,s[t+3]=R,s[t+4]=M,s[t+5]=C,s[t+6]=D,s[t+7]=V};g.prototype._realTransform4=function(){var t=this._out,r=this._csize,n=this._width,s=1<<n,o=r/s<<1,i,a,c=this._bitrev;if(o===4)for(i=0,a=0;i<r;i+=o,a++){let it=c[a];this._singleRealTransform2(i,it>>>1,s>>>1)}else for(i=0,a=0;i<r;i+=o,a++){let it=c[a];this._singleRealTransform4(i,it>>>1,s>>>1)}var h=this._inv?-1:1,f=this.table;for(s>>=2;s>=2;s>>=2){o=r/s<<1;var _=o>>>1,v=_>>>1,b=v>>>1;for(i=0;i<r;i+=o)for(var u=0,l=0;u<=b;u+=2,l+=s){var m=i+u,d=m+v,p=d+v,y=p+v,F=t[m],A=t[m+1],w=t[d],T=t[d+1],B=t[p],x=t[p+1],I=t[y],z=t[y+1],R=F,M=A,C=f[l],D=h*f[l+1],V=w*C-T*D,$=w*D+T*C,K=f[2*l],G=h*f[2*l+1],H=B*K-x*G,J=B*G+x*K,Q=f[3*l],U=h*f[3*l+1],W=I*Q-z*U,X=I*U+z*Q,E=R+H,S=M+J,Y=R-H,Z=M-J,N=V+W,P=$+X,j=h*(V-W),L=h*($-X),O=E+N,tt=S+P,rt=Y+L,st=Z-j;if(t[m]=O,t[m+1]=tt,t[d]=rt,t[d+1]=st,u===0){var nt=E-N,et=S-P;t[p]=nt,t[p+1]=et;continue}if(u!==b){var ot=Y,vt=-Z,mt=E,dt=-S,pt=-h*L,bt=-h*j,gt=-h*P,wt=-h*N,yt=ot+pt,At=vt+bt,Ft=mt+wt,Tt=dt-gt,ht=i+v-u,ct=i+_-u;t[ht]=yt,t[ht+1]=At,t[ct]=Ft,t[ct+1]=Tt}}}};g.prototype._singleRealTransform2=function(t,r,n){let s=this._out,o=this._data,i=o[r],a=o[r+n],c=i+a,h=i-a;s[t]=c,s[t+1]=0,s[t+2]=h,s[t+3]=0};g.prototype._singleRealTransform4=function(t,r,n){let s=this._out,o=this._data,i=this._inv?-1:1,a=n*2,c=n*3,h=o[r],f=o[r+n],_=o[r+a],v=o[r+c],b=h+_,u=h-_,l=f+v,m=i*(f-v),d=b+l,p=u,y=-m,F=b-l,A=u,w=m;s[t]=d,s[t+1]=0,s[t+2]=p,s[t+3]=y,s[t+4]=F,s[t+5]=0,s[t+6]=A,s[t+7]=w}});var Pt={};Ct(Pt,{PitchDetector:()=>k});var _t=Dt(ut(),1),at=class e{_inputLength;_fft;_bufferSupplier;_paddedInputBuffer;_transformBuffer;_inverseBuffer;static forFloat32Array(t){return new e(t,r=>new Float32Array(r))}static forFloat64Array(t){return new e(t,r=>new Float64Array(r))}static forNumberArray(t){return new e(t,r=>Array(r))}constructor(t,r){if(t<1)throw new Error("Input length must be at least one");this._inputLength=t,this._fft=new _t.default(Nt(2*t)),this._bufferSupplier=r,this._paddedInputBuffer=this._bufferSupplier(this._fft.size),this._transformBuffer=this._bufferSupplier(2*this._fft.size),this._inverseBuffer=this._bufferSupplier(2*this._fft.size)}get inputLength(){return this._inputLength}autocorrelate(t,r=this._bufferSupplier(t.length)){if(t.length!==this._inputLength)throw new Error(`Input must have length ${this._inputLength} but had length ${t.length}`);for(let s=0;s<t.length;s++)this._paddedInputBuffer[s]=t[s];for(let s=t.length;s<this._paddedInputBuffer.length;s++)this._paddedInputBuffer[s]=0;this._fft.realTransform(this._transformBuffer,this._paddedInputBuffer),this._fft.completeSpectrum(this._transformBuffer);let n=this._transformBuffer;for(let s=0;s<n.length;s+=2)n[s]=n[s]*n[s]+n[s+1]*n[s+1],n[s+1]=0;this._fft.inverseTransform(this._inverseBuffer,this._transformBuffer);for(let s=0;s<t.length;s++)r[s]=this._inverseBuffer[2*s];return r}};function Et(e){let t=[],r=!1,n=-1/0,s=-1;for(let o=1;o<e.length-1;o++)e[o-1]<=0&&e[o]>0?(r=!0,s=o,n=e[o]):e[o-1]>0&&e[o]<=0?(r=!1,s!==-1&&t.push(s)):r&&e[o]>n&&(n=e[o],s=o);return t}function St(e,t){let[r,n,s]=[e-1,e,e+1],[o,i,a]=[t[r],t[n],t[s]],c=o/2-i+a/2,h=-(o/2)*(n+s)+i*(r+s)-a/2*(r+n),f=o*n*s/2-i*r*s+a*r*n/2,_=-h/(2*c),v=c*_*_+h*_+f;return[_,v]}var k=class e{_autocorrelator;_nsdfBuffer;_clarityThreshold=.9;_minVolumeAbsolute=0;_maxInputAmplitude=1;static forFloat32Array(t){return new e(t,r=>new Float32Array(r))}static forFloat64Array(t){return new e(t,r=>new Float64Array(r))}static forNumberArray(t){return new e(t,r=>Array(r))}constructor(t,r){this._autocorrelator=new at(t,r),this._nsdfBuffer=r(t)}get inputLength(){return this._autocorrelator.inputLength}set clarityThreshold(t){if(!Number.isFinite(t)||t<=0||t>1)throw new Error("clarityThreshold must be a number in the range (0, 1]");this._clarityThreshold=t}set minVolumeAbsolute(t){if(!Number.isFinite(t)||t<0||t>this._maxInputAmplitude)throw new Error(`minVolumeAbsolute must be a number in the range [0, ${this._maxInputAmplitude}]`);this._minVolumeAbsolute=t}set minVolumeDecibels(t){if(!Number.isFinite(t)||t>0)throw new Error("minVolumeDecibels must be a number <= 0");this._minVolumeAbsolute=this._maxInputAmplitude*10**(t/10)}set maxInputAmplitude(t){if(!Number.isFinite(t)||t<=0)throw new Error("maxInputAmplitude must be a number > 0");this._maxInputAmplitude=t}findPitch(t,r){if(this._belowMinimumVolume(t))return[0,0];this._nsdf(t);let n=Et(this._nsdfBuffer);if(n.length===0)return[0,0];let s=Math.max(...n.map(c=>this._nsdfBuffer[c])),o=n.find(c=>this._nsdfBuffer[c]>=this._clarityThreshold*s),[i,a]=St(o,this._nsdfBuffer);return[r/i,Math.min(a,1)]}_belowMinimumVolume(t){if(this._minVolumeAbsolute===0)return!1;let r=0;for(let n=0;n<t.length;n++)r+=t[n]**2;return Math.sqrt(r/t.length)<this._minVolumeAbsolute}_nsdf(t){this._autocorrelator.autocorrelate(t,this._nsdfBuffer);let r=2*this._nsdfBuffer[0],n;for(n=0;n<this._nsdfBuffer.length&&r>0;n++)this._nsdfBuffer[n]=2*this._nsdfBuffer[n]/r,r-=t[n]**2+t[t.length-n-1]**2;for(;n<this._nsdfBuffer.length;n++)this._nsdfBuffer[n]=0}};function Nt(e){return e--,e|=e>>1,e|=e>>2,e|=e>>4,e|=e>>8,e|=e>>16,e++,e}return Vt(Pt);})();
let toneContext=null
function toneGame(){
 show('map',hero('המנגינה של המילים','<p>נסו לומר את אותו משפט בשתי דרכים. ״האורחים הגיעו?״ ואז ״האורחים הגיעו!״ מה השתנה בקול?</p>'+B('דוגמה עולה ↗','toneDemo:1','primary')+B('דוגמה יורדת ↘','toneDemo:0'))+
 '<section class="box"><h2>מסלול הקול</h2><div id="tonePlot" role="status">בחרו דוגמה כדי לשמוע צליל ולראות את התנועה שלו.</div><p>קראו את הקו משמאל לימין. רווחים מציינים חלקים שלא נמדדו בבירור. אין כאן ציון או אבחון.</p>'+
 '<h2>ניסוי למבוגר בלבד</h2><p>אפשר להקליט משפט דמה עד 15 שניות. הניתוח מתבצע במכשיר. ההקלטה נמחקת ביציאה או בלחיצה על מחיקה.</p>'+
 B('מאשרים ומקליטים','mic')+' <button hidden data-do="discardAudio">ביטול ומחיקת ההקלטה</button><div id="sound" role="status"></div><div id="audio"></div>'+
 '<p>נסו גם ״מצאנו את הסידור״ בהפתעה ובשמחה. הקשיבו להבדל בלי לנסות להתאים לקו מסוים.</p>'+B('למשחקים','oralMenu')+'<small dir="ltr">Pitchy 4.1.0 · fft.js 4.0.4 · MIT</small></section>')
}
function melody32(samples,sr){
 const n=Math.round(sr*.05),step=Math.round(sr*.025),det=NurPitch.PitchDetector.forFloat32Array(n),points=[]
 let frames=0
 for(let k=0;k+n<=samples.length;k+=step){
  const frame=samples.subarray(k,k+n)
  let power=0
  for(const x of frame)power+=x*x
  if(power/n<.0004)continue
  frames++
  const [hz,clarity]=det.findPitch(frame,sr)
  if(clarity>=.9&&hz>=75&&hz<=550)points.push([k/samples.length,12*Math.log2(hz)])
 }
 if(points.length<10||points.length<frames*.45)return null
 const sorted=points.map(p=>p[1]).sort((a,b)=>a-b)
 const mid=sorted[Math.floor(sorted.length/2)]
 const scale=64/Math.max(6,mid-sorted[0],sorted.at(-1)-mid)
 const median=a=>a.map(p=>p[1]).sort((a,b)=>a-b)[Math.floor(a.length/2)]
 const count=Math.floor(points.length/4)
 const delta=median(points.slice(-count))-median(points.slice(0,count))
 return {delta,d:points.map(([x,y],j)=>(j&&x-points[j-1][0]<1.6*step/samples.length?'L':'M')+(10+460*x).toFixed(1)+' '+(80-(y-mid)*scale).toFixed(1)).join(' ')}
}
function plot32(samples,sr,demo=false){
 const p=melody32(samples,sr),box=$('#tonePlot')
 if(!p){box.textContent='אין מספיק צליל ברור להשוואה. אפשר להאזין או לנסות בסביבה שקטה.';return}
 const label=Math.abs(p.delta)<1.5?'גובה דומה בתחילה ובסוף':p.delta>0?'הסוף גבוה יותר מההתחלה':'הסוף נמוך יותר מההתחלה'
 box.innerHTML='<b>'+(demo?'צליל הדגמה · ':'הערכה ניסיונית · ')+label+'</b><svg aria-hidden="true" viewBox="0 0 480 160" width="100%"><rect width="480" height="160" rx="18" fill="#eef8f4"/><path d="M10 80H470" stroke="#9fbdb7" stroke-dasharray="5 6"/><path d="'+p.d+'" fill="none" stroke="#126558" stroke-width="5" stroke-linecap="round"/></svg><div class="row" dir="ltr"><small>התחלה</small><span>→</span><small>סוף</small></div>'
}
function demo32(up){
 stop()
 const sr=16000,a=new Float32Array(sr)
 let phase=0
 for(let i=0;i<sr;i++){
  const t=i/sr
  phase+=2*Math.PI*(up?150+130*t:280-130*t)/sr
  a[i]=.16*Math.sin(phase)*Math.min(1,t*30,(1-t)*30)
 }
 plot32(a,sr,true)
 try{
  const ctx=toneContext=new AudioContext(),src=ctx.createBufferSource()
  src.buffer=ctx.createBuffer(1,sr,sr);src.buffer.copyToChannel(a,0);src.connect(ctx.destination)
  src.onended=()=>{if(toneContext===ctx){ctx.close();toneContext=null}}
  src.start()
 }catch{notice('אפשר לעקוב אחר הקו ללא שמע.')}
}
function oralMenu(){
 show('map',hero('משחקים בעל פה','<p>המבוגר מקריא או משמיע. הילד עונה בקול או בתנועה. מחכים כמה שניות לפני שמציעים עזרה. אין צורך לקרוא או להקליד.</p><div class="row">'+B('שיחה בשלושה תורות','dialog29','primary')+B('מהתמונה לשיחה','bridge','primary')+B('המנגינה של המילים','toneGame','primary')+oralGames.map(([name],i)=>B(name,'oral:'+i,'primary')).join('')+'</div><p>במשחק המנגינה אפשר להקליט מקומית באישור מבוגר.</p>'+B('למפה','map')))
}
let oralRound
function oralPlay(i,step){
 if(i!==undefined)oralRound={i,n:0,level:1,help:0}
 const r=oralRound,game=oralGames[r.i]
 if(step==='hint')r.help=Math.min(2,r.help+1)
 if(step==='next'||step==='easy'){
  if(++r.n===3)return show('map',hero('סיימנו יחד · '+game[0],'<p>נחליף תפקידים! עכשיו הילד יכול לתת הוראה או לשאול שאלה, והמבוגר יענה.</p>'+B('משחק נוסף','oralMenu','primary')+B('למפה','map')))
  r.level=step==='easy'?Math.max(1,r.level-1):Math.min(3,r.level+1)
  r.help=0
 }
 const [q,h,m]=game[r.level]
 show('map',hero(game[0],'<small>תור '+(r.n+1)+' מתוך 3</small><h2 id="question">'+q+'</h2>'+B('להשמעה','speakChat')+
 (r.help?'<p>'+(r.help===1?'רמז · '+h:'דוגמה · '+m)+'</p>':'')+
 (r.help<2?B(r.help?'לדוגמה':'רמז','oralHint'):'')+
 '<p>להורה · אפשר לקבל גם תשובה אחרת שמתאימה. מה מתאים עכשיו?</p><div class="row">'+B('עוד צעד','oralNext','primary')+B('ננסה פשוט יותר','oralEasy')+B('סיום','oralMenu')+'</div>'))
}
function familyMenu(){
 show('chat','<section class="box"><h1>מספרים יחד עם נוּר</h1><p>בוחרים סיפור מהבית ומהקהילה. אפשר לספר במילים שלכם או להצביע. יש הרבה תשובות טובות.</p><div class="grid">'+familyTopics.map((t,i)=>'<article><b>'+t.icon+' '+t.name+'</b><p>'+t.scene+'</p>'+B('נתחיל · '+t.name,'familyTopic:'+i,'primary')+'</article>').join('')+'</div></section>'+B('סיפור חופשי על חיות','talk')+B('חזרה למפה','map'))
}
function familyPrompt(){
 const t=familyTopics[chat.family],branch=t.choices[chat.branch]
 const question=chat.turn===0?t.ask:chat.turn===1?(branch?.[2]||'מה נעשה עכשיו?'):t.last
 const options=chat.turn===0?t.choices.map(c=>c[0]):chat.turn===1?(branch?.[3]||['נבקש עזרה','נחשוב יחד']):t.answers
 const style=chat.helped?'short':chatStyle()
 const lead=chat.turn===0?t.scene:(chat.picks.at(-1)?'בחרנו יחד · '+chat.picks.at(-1):t.name)
 const detail=style==='expand'?' למה בחרתם כך?':style==='sentence'?' אפשר להתחיל ב״אפשר…״':''
 const prompt=style==='short'?t.name+' · '+question+' '+options.join(' או ')+'?':lead+' '+question+detail
 return {prompt,options}
}
function familyAnswer(reply,picture){
 const t=familyTopics[chat.family],{options}=familyPrompt()
 let pick=options.indexOf(reply)
 if(chat.turn===0&&pick<0&&!/(^| )(לא|בלי|או|אין)( |$)/.test(reply)){
  const hits=t.choices.map((c,i)=>new RegExp('(^| )[וה]?('+c[1]+')( |$)').test(reply)?i:-1).filter(i=>i>=0)
  if(hits.length===1)pick=hits[0]
 }
 if(pick<0&&/(^| )או( |$)/.test(reply)){
  $('#idea').textContent='במה נבחר קודם? אפשר גם להצביע על אחת התמונות.'
  return
 }
 if(chat.turn===0)chat.branch=pick
 chat.picks.push(options[pick]||'')
 if(!picture&&reply.split(' ').length>=4&&!chat.helped)chat.rich=true
 if(chat.turn<2){chat.turn++;return updateChat()}
 const recap=chat.picks.filter(Boolean).join(' · ')
 show('map',hero('סיפרנו יחד · '+t.name,'<p>'+t.scene+'</p>'+(recap?'<p>מילים מהסיפור שלנו · '+recap+'</p>':'')+'<p>אפשר לספר שוב לפי הסדר. מה היה בהתחלה, מה קרה אחר כך ואיך הסתיים הסיפור?</p>'+B('סיפור נוסף','familyMenu','primary')+B('למפה','map'))+styleFeedback())
}
function talk(family){
 chat={family,picks:[],turn:0,helped:false,rich:false,history:[],path:0,topic:'',q:'בואו נמציא סיפור. את מי נפגוש היום, כלב, חתול או חיה אחרת?'}
 show('chat','<div class="storyHead"><h1>'+(familyTopics[family]?.name||'שיחה עם נוּר')+'</h1>'+$('#owl').innerHTML+'</div>'+
 '<div class="box"><label>סגנון השיחה<select id="chatMode"><option value="auto">התאמה במהלך השיחה</option><option value="short">מילה או הצבעה</option><option value="sentence">משפט קצר</option><option value="expand">הרחבת הסיפור</option></select></label><small>אפשר לשנות בכל רגע. שיחה מודרכת להתנסות בנתוני דמה בלבד.</small><h2 id="question" tabindex="-1" aria-live="polite"></h2><div id="conversationTools"></div>'+B('הקראה מקומית','speakChat')+'<label>התשובה שלכם<input id="reply" maxlength="100" autocomplete="off"></label><div class="row">'+B('המשך השיחה','nextChat','primary')+B('אפשר רעיון?','idea')+'</div><p id="idea" role="status"></p><details><summary>מענה קולי בעברית</summary><p>זיהוי הדיבור של הדפדפן עשוי לשלוח קול לספק חיצוני. להתנסות מבוגר בלבד, בלי פרטים מזהים. התמלול מוצג לתיקון לפני המשך ולא נשמר במסע.</p>'+B('אני מבוגר ומאשר תמלול של התור הזה','voiceChat')+'<p role="status" id="voiceState"></p></details></div>'+B('סיום ומחיקת השיחה','coach'))
 $('#chatMode').onchange=()=>{stop();chat.helped=false;$('#idea').textContent='';renderPrompt()}
 $('#reply').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();notice('');nextChat()}})
 updateChat()
}
function voiceChat(){
 if(localAI)return notice("בגרסה המקומית השתמשו בשיחה בשלושה תורות.")
 stop()
 const out=$('#voiceState')
 try{
 const r=recognizer=new (window.SpeechRecognition||window.webkitSpeechRecognition)()
 r.lang='he-IL';r.onresult=e=>{$('#reply').value=e.results[0][0].transcript.slice(0,100);out.textContent='בדקו את התמלול לפני ההמשך.'}
 r.onerror=()=>out.textContent='לא התקבל תמלול. אפשר להקליד.'
 r.onend=()=>{if(out.textContent==='מקשיבים…')out.textContent='אפשר לנסות שוב או להקליד.'}
 r.start();out.textContent='מקשיבים…'
 }catch{out.textContent='תמלול אינו זמין כאן. אפשר להקליד.'}
}
function speakChat(text){
 stop();const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^he/i.test(v.lang))
 if(!voice)return notice('אין קול עברי מקומי. המבוגר יכול להקריא את השאלה.')
 const u=new SpeechSynthesisUtterance(text||$('#question').textContent);u.voice=voice;u.lang=voice.lang;u.rate=.86;window.speechSynthesis.speak(u)
}
const animals={כלב:'🐕',חתול:'🐈',ארנב:'🐇',ינשוף:'🦉',פיל:'🐘',ציפור:'🐦',דוב:'🐻',סוס:'🐎',צב:'🐢',דינוזאור:'🦕',אריה:'🦁',דג:'🐟',כלבה:'🐕',חתולה:'🐈',פרפר:'🦋'}
const storyPaths=[
 {match:/^(רעב[ה]?|רעבים|אכל[ה]?|אוכל[ת]?|אוכלים|ארוחה|בננה|תפוח)$/,theme:'ארוחה',q:'מה נכין יחד לארוחה?',options:['🍎 תפוח','🍌 בננה','🥪 כריך']},
 {match:/^(ישן|ישנה|עיי?ף|עיי?פה|עיי?פות|נרדם|נרדמה|לישון)$/,theme:'שינה וחלומות',q:'איזה חלום יגיע בלילה?',options:['☁️ טיסה בעננים','🌊 יום בים','🎂 יום הולדת']},
 {match:/^(משחק[ת]?|כדור|רץ|רצה|קפץ|קפצה|לשחק)$/,theme:'משחק משותף',q:'מי עוד יצטרף למשחק?',options:['🐢 צב','🐦 ציפור','🐕 כלב']},
 {match:/^(בוכה|בכה|עצוב[ה]?|פחד|מפחד[ת]?|נבהל[ה]?)$/,theme:'עזרה לחבר',q:'איך אפשר לעזור?',options:['👂 להקשיב','💬 לשאול מה קרה','🫶 להציע חיבוק']},
 {match:/^(הלך|הלכה|טיול|טייל|טיילה|מטייל|מטיילת|לטייל|נסע|נסעה)$/,theme:'טיול',q:'לאן נצא לטיול?',options:['🌳 ליער','🏖️ לים','🏔️ להר']},
 {match:/^(מציירת?|ציירה?|לצייר|ציור)$/,theme:'ציור',q:'מה יופיע בציור?',options:['🌈 קשת','🏠 בית','🌻 חמנייה']},
 {match:/^(מחפשת?|חיפשה?|לחפש|איבדה?|אבד|נעלם|נעלמה)$/,theme:'חיפוש',q:'איפה כדאי לחפש קודם?',options:['🌳 ליד העץ','🛏️ מתחת למיטה','🎒 בתוך התיק']},
 {match:/^(בונה|בנה|בנתה|לבנות|בונים)$/,theme:'בנייה',q:'מה נבנה ביחד?',options:['🏰 ארמון','🌉 גשר','🛖 בקתה']},
 {match:/^(רוקדת?|רקדה?|לרקוד|ריקוד)$/,theme:'ריקוד',q:'איך נרקוד ביחד?',options:['👏 במחיאות כפיים','🌀 בסיבובים','🐾 בצעדים קטנים']},
 {q:'איך יסתיים הסיפור?',options:['🏠 חוזרים הביתה','👋 נפרדים','🎉 חוגגים']}
]
const followUps=[
 ['איך נכין את הארוחה?','נחתוך יחד','נערבב בקערה'],
 ['איך הרגישו בחלום?','שמחה','הפתעה'],
 ['מה נעשה יחד במשחק?','נמסור כדור','נשחק מחבואים'],
 ['איך נדע שהעזרה התאימה?','נשאל','נחכה לתגובה'],
 ['מה נגלה בדרך?','עקבות','פרחים'],
 ['איזה צבע נוסיף לציור?','כחול','ירוק'],
 ['מה נעשה אם לא נמצא?','נבקש עזרה','נחפש שוב'],
 ['ממה נבנה את זה?','מקוביות','מקרטון'],
 ['איזה קצב יתאים לריקוד?','איטי','מהיר'],
 ['מה קרה למחרת?','נפגשנו שוב','יצאנו לטיול']
]
function chatStyle(){
 const mode=$('#chatMode').value
 return mode==='auto'?(chat.helped?'short':chat.rich?'expand':preferredStyle()):mode
}
function renderPrompt(){
 const short=chatStyle()==='short'||chat.helped
 const options=chatOptions()
 const two=options.slice(0,2).map(v=>v.replace(/^[^א-ת]+/,'')).join(' או ')
 const question=chat.turn===0?'את מי נפגוש?':chat.turn===1?'מה קורה עכשיו?':chat.turn===2?storyPaths[chat.path].q:followUps[chat.path][0]
 const explicit=$('#chatMode').value
 const model=(explicit==='sentence'||(explicit==='auto'&&preferredStyle()==='sentence'&&styleVotes().length>=2&&!account))&&chat.turn<2?[' אפשר להתחיל ב״פגשתי…״',' אפשר להתחיל ב״'+chat.topic+'…״'][chat.turn]:''
 const invite=chatStyle()==='expand'&&chat.turn===1?' מה גרם לזה?':''
 const prompt=short?(chat.topic?chat.topic+' · ':'')+question+' '+two+'?':chat.q+model+invite
 $('#question').textContent=chat.family===undefined?prompt:familyPrompt().prompt
 $('#conversationTools').innerHTML='<small>'+(chat.turn===3?'שאלת המשך לבחירה':'שלב '+(chat.turn+1)+' מתוך 3')+' · אפשר להצביע או לענות במילים</small><div class="row">'+options.slice(0,short?2:options.length).map((v,i)=>B(v,'storyChoice:'+i)).join('')+'</div>'+(chat.turn?B('תיקון התור הקודם','storyBack'):'')+(chat.turn===3?B('לסיום הסיפור','finishStory'):'')
}
function chatHelp(){
 stop()
 chat.helped=true
 renderPrompt()
 $('#idea').textContent='אפשר לבחור למשל '+chatOptions()[0]+' או להציע רעיון אחר.'
}
function finishStory(extra){
 const theme=storyPaths[chat.path].theme
 const summary='סיפרנו על '+chat.topic+'. '+(theme?'דיברנו על '+theme+'. ':'')+(chat.end?'בחרנו בסיום ״'+chat.end+'״. ':'')+(extra?'הוספנו לפרק עוד פרט · '+extra+'. ':'')
 const feedback=styleFeedback()
 show('map',hero('סיפרנו סיפור יחד','<p>'+summary+'נסו לספר שוב בבית, הפעם בתורות עם ההורה.</p>'+B('סיפור חדש','talk')+' '+B('לתוכנית','coach'))+feedback)
}
function chatOptions(){
 if(chat.family!==undefined)return familyPrompt().options
 if(chat.turn===3)return followUps[chat.path].slice(1).map((v,i)=>['1️⃣ ','2️⃣ '][i]+v)

 return chat.turn===0?['🐕 כלב','🐈 חתול','🐇 ארנב','🦕 דינוזאור']:chat.turn===1?['🍽️ רעב','⚽ משחק','😴 עייפות','🌳 טיול']:storyPaths[chat.path].options
}
function updateChat(){
 stop()
 renderPrompt()
 $('#reply').value='';$('#idea').textContent='';$('#voiceState').textContent=''
 $('#question').focus()
}
function chatBack(){
 if(!chat.turn)return
 if(chat.family!==undefined){
  chat.turn--;chat.picks.pop()
  return updateChat()
 }
 const prior=chat.history.pop()
 Object.assign(chat,prior,{end:null})
 updateChat()
}
function storyChoice(i){
 const label=chatOptions()[i]
 if(!label)return
 if(chat.family!==undefined){stop();return familyAnswer(label,true)}
 $('#reply').value=label.split(' ').slice(1).join(' ')
 nextChat(true)
}
function nextChat(picture=false){
 stop()
 const words=$('#reply').value.normalize('NFD').replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/g,'').match(/[א-ת]+/g)||[]
 if(!words.length)return notice('אפשר להקליד בעברית, לבחור תמונה או לבקש רעיון.')
 const reply=words.join(' ')
 if(/^(אני )?לא רוצה (לעצור|להפסיק)$/.test(reply)){
  $('#reply').value=''
  $('#idea').textContent='נמשיך יחד. אפשר לבחור תמונה או לספר מה קורה.'
  return
 }
 if(/(?:^| )(די|מספיק|עצור|עצרי|תפסיק|תפסיקי|הפסקה|בוא נעצור|בואי נעצור|רוצה לעצור|רוצה להפסיק|לא בא לי|לא רוצה להמשיך|לא רוצה לשחק)(?: |$)/.test(reply)||['לא רוצה','אני לא רוצה','בוא נפסיק','אני רוצה הפסקה','לעצור','להפסיק'].includes(reply))return coach()
 if(/(?:^| )(לא יודע|לא יודעת|אין לי רעיון|אפשר רעיון|אפשר דוגמה|תעזור לי|תעזרי לי|קשה לי|עזרה|רמז)(?: |$)/.test(reply)){
  $('#reply').value=''
  chatHelp()
  return
 }
 if(chat.family!==undefined)return familyAnswer(reply,false)
 if(chat.turn===3){
  const detail=followUps[chat.path].slice(1).find(v=>v===reply)
  return finishStory(detail)
 }

 // Keep only allowlisted story tokens in memory. Never render user text as markup.
 const repair=words.findLastIndex(w=>['בעצם','התכוונתי','במקום','טעיתי','אלא'].includes(w))
 const phrase=words.slice(repair+1)
 const candidates=[]
 let denied=false
 for(const w of phrase){
  if(['לא','ולא','בלי','אין','אינו','אינה'].includes(w)){denied=true;continue}
  if(['או','אבל','ואז','אך','כן'].includes(w)){denied=false;continue}
  if(denied&&['ממש','כל','כך','רוצה','רוצים','מאוד','בכלל','היה','היתה','הייתה'].includes(w))continue
  if(!denied)candidates.push(w,w.replace(/^ו?[בלמ]?ה?/,''))
  denied=false
 }
 const names=[...new Set(candidates.filter(w=>Object.hasOwn(animals,w)))]
 const paths=[...new Set(candidates.map(w=>storyPaths.findIndex(s=>s.match?.test(w))).filter(i=>i>=0))]
 const word=names.at(-1)
 const path=paths.at(-1)??-1
 if(!picture&&words.length>=4&&repair<0&&!phrase.includes('או')&&!chat.helped&&
    ((chat.turn===0&&word&&path>=0)||(chat.turn===1&&path>=0)))chat.rich=true
 if(chat.turn===1&&repair<0&&path<0&&!picture){
  const guess=topicModel(reply)
  if(guess>=0)return suggestTopic(guess)
 }
 const chooseAnimal=chat.turn===0||chat.turn===1&&repair>=0&&names.length>0
 const choices=chooseAnimal?names:paths
 if((chat.turn<2||repair>=0)&&choices.length>1&&phrase.includes('או')){
  const prompts=topicPrompts
  const box=$('#idea')
  $('#reply').value=''
  box.textContent=chooseAnimal?'מי יהיה במרכז הסיפור? ':'במה נתחיל? '
  for(const choice of choices){
   const button=document.createElement('button')
   button.textContent=chooseAnimal?animals[choice]+' '+choice:storyPaths[choice].theme
   button.onclick=()=>{
    $('#reply').value=(repair>=0?'בעצם ':'')+(chooseAnimal?choice:prompts[choice])
    nextChat()
   }
   box.append(button)
  }
  box.querySelector('button').focus()
  return
 }
 if(chat.turn===2&&repair>=0){
  if(path<0){
   $('#idea').textContent='אפשר לתקן את התור הקודם בכפתור או לומר למשל ״בעצם הוא משחק״.'
   return
  }
  chat.path=path
  chat.q='נעדכן את הסיפור על '+chat.topic+'. '+storyPaths[path].q
  return updateChat()
 }
 if(chat.turn===2){
  const endings=chatOptions().filter(v=>(' '+reply+' ').includes(' '+v.split(' ').slice(1).join(' ')+' '))
  chat.end=endings.length===1&&!words.some(w=>['לא','בלי','או','ולא','אין'].includes(w))?endings[0]:null
  if(chatStyle()!=='expand'||chat.helped)return finishStory()
  chat.history.push({turn:2,topic:chat.topic,q:chat.q,path:chat.path})
  chat.turn=3
  chat.q='בסיפור על '+chat.topic+(chat.end?' בחרנו ״'+chat.end.replace(/^[^א-ת]+/,'')+'״':'')+'. '+followUps[chat.path][0]
  return updateChat()
 }
 const correction=chat.turn===1&&word&&/(^| )(בעצם|התכוונתי|במקום|טעיתי)( |$)/.test(reply)
 if(!correction)chat.history.push({turn:chat.turn,topic:chat.topic,q:chat.q,path:chat.path})
 if(!chat.turn||correction){
  chat.topic=word?'ה'+word:'החיה שבסיפור'
  chat.q=(correction?'בסדר, נעבור לסיפור על ':'נפגשנו עם ')+chat.topic+'! מה קורה עכשיו?'
  chat.turn=1
  if(word&&paths.length===1&&!phrase.includes('או')){
   chat.history.push({turn:1,topic:chat.topic,q:chat.q,path:chat.path})
   chat.path=path
   chat.q='נמשיך את הסיפור על '+chat.topic+'. '+storyPaths[path].q
   chat.turn=2
  }
 }else{
  chat.path=path<0?storyPaths.length-1:path
  chat.q='נמשיך את הסיפור על '+chat.topic+'. '+storyPaths[chat.path].q
  chat.turn=2
 }
 updateChat()
}
const ideas=['אולי נפגוש ארנב קטן?','אולי מצאנו כדור בדרך?','אפשר לסיים בחזרה הביתה.']
// Exploratory frication comparison. Reference clips and features stay in memory.
let samples=[]
function sound(){
 samples=[]
 const i=records(3).length%6
 item={g:3,i,h:0}
 show('map',`<div class="box"><h1>מה שמענו בתחילת המילה?</h1>
 <p>בדיקת שמע ניסיונית למבוגר. הקליטו באותו קול ובאותו מרחק שתי דוגמאות של צליל ממושך, ואז את המילה פעמיים בנפרד. אין להקריא את שם האות.</p>
 <div class="target">${soundWords[i]}</div>
 <p>הקלטה מקומית של עד 3 שניות. המתינו בשקט לסימן ״עכשיו״ לפני כל דוגמה. רק לאחר הסכמה. הדוגמאות נמחקות ביציאה. אין להעביר הקלטות של ילדים לצורך הבדיקה.</p>
 <div class="row">${['ססס','שׁשׁשׁ','מילת התרגול','אותה מילה שוב'].map((a,j)=>B('הקלטת '+a,'sampleSound:'+j)).join('')}</div>
 <div class="note" id="acoustic" role="status">נדרשות ארבע הקלטות. הבדיקה משווה תדרים בתחילת הקול בלבד. היא אינה מזהה פונמות באופן קליני.</div>
 <div id="listen"></div>${B('עצירה ומחיקת הדוגמאות','resetSamples')}
 <h2>מה שמע המבוגר?</h2><p>אם נשמע צליל אחר, אל תתקנו על סמך המדידה. סמנו ספק כשאין ודאות.</p>
 <div class="row">${B('שמעתי '+(i%2?'שׁ':'ס'),'result:0')}${B('נשמע אחרת','result:2')}${B('לא בטוח','result:3')}</div></div>${B('יציאה בלי סימון','coach')}`)
}
// Technical screening only. No diagnostic interpretation of frequency values.
function inspectSound(y,sr){
 const fail=reason=>({hz:null,reason})
 if(!Number.isFinite(sr)||sr<22050||sr>192000)return fail('קצב הדגימה אינו מתאים. אפשר לסמן ידנית.')
 const len=Math.floor(sr*.025),features=[],power=[],bands=[]
 const quietFrames=Math.round(sr*.5/len)
 if(y.length<(quietFrames+4)*len)return fail('ההקלטה קצרה מדי. נסו שוב אחרי חצי שנייה של שקט.')
 for(let k=0;k+len<=y.length;k+=len){
  let sum=0,clipped=0
  for(let j=k;j<k+len;j++){
   if(!Number.isFinite(y[j]))return fail('שגיאה בנתוני הקול. הקליטו שוב.')
   sum+=y[j]*y[j]
   if(Math.abs(y[j])>=.99)clipped++
  }
  if(clipped>=len*.005)return fail('הקול חזק מדי ועלול להיות מעוות. התרחקו מעט מהמיקרופון.')
  power.push(sum/len)
 }
 const background=Math.max(...power.slice(0,quietFrames))
 if(background>.0001)return fail('נשמע קול בתחילת ההקלטה. חכו בשקט עד שיופיע הסימן להתחיל.')
 const threshold=Math.max(.00004,background*16)
 const first=power.findIndex((v,i)=>i>=quietFrames&&v>=threshold)
 if(first<0)return fail('הקול חלש ביחס לרקע. נסו במקום שקט יותר.')
 for(let i=first;i<Math.min(first+8,power.length);i++){
  if(power[i]<threshold)break
  const k=i*len
  let cross=0
  for(let j=1;j<len;j++)if(y[k+j]*y[k+j-1]<0)cross++
  if(cross/len<.075)break
  // A single sinusoid follows x[n-1]+x[n+1]=2*cos(w)*x[n],
  // even between spectrum bins. Reject near-exact fits before averaging.
  let xx=0,xy=0,yy=0
  for(let j=k+1;j<k+len-1;j++){
   const x=y[j],neighbors=y[j-1]+y[j+1]
   xx+=x*x;xy+=x*neighbors;yy+=neighbors*neighbors
  }
  if(xx>0&&yy-xy*xy/xx<.00001*xx)
   return fail('נשמע צליל אחיד מדי להשוואה. כבו צלילי רקע ונסו שוב.')
  let sum=0,total=0,peak=0
  const bins=[]
  for(let f=1000;f<=9500;f+=125){
   const w=2*Math.cos(2*Math.PI*f/sr);let u=0,v=0
   for(let j=0;j<len;j++){const a=y[k+j]+w*u-v;v=u;u=a}
   const p=Math.max(0,u*u+v*v-w*u*v)
   bins.push(p);sum+=p;total+=p*f;peak=Math.max(peak,p)
  }
  if(!sum||peak/sum>=.65)break
  // Reject broadband inputs with no dominant 2 kHz region.
  let windowPower=0,strongest=0
  for(let j=0;j<bins.length;j++){
   windowPower+=bins[j]-(j>=16?bins[j-16]:0)
   strongest=Math.max(strongest,windowPower)
  }
  bands.push(strongest/sum)
  features.push(total/sum)
 }
 if(features.length<4)return fail('אין מספיק צליל פותח ברור. נסו שוב או סמנו ידנית.')
 if(bands.filter(x=>x>=.45).length<Math.ceil(bands.length*.6))return fail('התדרים מפוזרים מדי להשוואה. נסו בסביבה שקטה יותר.')
 features.sort((a,b)=>a-b)
 if(features.at(-1)-features[0]>1200)return fail('תחילת הקול אינה יציבה. הקליטו בלי רעשים נוספים.')
 return {hz:features[Math.floor(features.length/2)],reason:''}
}
function spectrum(y,sr){return inspectSound(y,sr).hz}
function resetSamples(){
 stop();samples=[]
 $('#listen').replaceChildren()
 document.querySelectorAll('[data-do^="sampleSound:"]').forEach(b=>b.disabled=false)
 $('#acoustic').textContent='הדוגמאות נמחקו. אפשר להתחיל מחדש.'
}
function contrast(s){
 if(![0,1,2].every(j=>Number.isFinite(s[j])))return 'נדרשות דוגמאות ברורות יותר. הושלמו '+s.filter(Number.isFinite).length+' מתוך 3.'
 const [a,b,v]=s
 if(a-b<800||Math.abs(v-(a+b)/2)<300||Math.min(Math.abs(v-a),Math.abs(v-b))>1400)return 'אין הפרדה מספקת בין הדוגמאות. לא ניתן להשוות.'
 return 'תחילת ההקלטה קרובה יותר לדוגמת '+(Math.abs(v-a)<Math.abs(v-b)?'ס':'שׁ')+' לפי מרכז הכובד של התדרים. רעש ומיקרופון עשויים לשנות את התוצאה. אין כאן ציון הגייה.'
}
async function sampleSound(j){
 stop();const version=gen,box=$('#acoustic')
 const toggle=on=>document.querySelectorAll('[data-do^="sampleSound:"]').forEach(b=>b.disabled=on)
 $('#listen').replaceChildren()
 const label=['ס׳','שׁ׳','מילת התרגול','אותה מילה שוב'][j]
 if(j<2){samples[2]=samples[3]=null}
 toggle(true);samples[j]=null;box.textContent='ממתינים למיקרופון…'
 try{
 const s=await navigator.mediaDevices.getUserMedia({audio:true})
 if(gen!==version){s.getTracks().forEach(t=>t.stop());return}
 stream=s
 const m=recording=new MediaRecorder(s),chunks=[]
 m.ondataavailable=e=>chunks.push(e.data)
 m.onstop=async()=>{
 s.getTracks().forEach(t=>t.stop());if(gen!==version)return
 let ctx
 try{
 const blob=new Blob(chunks,{type:m.mimeType})
 url=URL.createObjectURL(blob);const audio=new Audio(url);audio.controls=true;$('#listen').replaceChildren(audio)
 ctx=new AudioContext();const buf=await ctx.decodeAudioData(await blob.arrayBuffer())
 if(gen!==version)return
 const result=inspectSound(buf.getChannelData(0),buf.sampleRate)
 samples[j]=result.hz
 box.textContent=label+' · '+(result.reason||compare29(samples,item.i))
 }catch{if(gen===version)box.textContent='לא ניתן לנתח את הקול. אפשר לסמן ידנית.'}finally{ctx?.close();if(gen===version)toggle(false)}
 }
 m.start();box.textContent='מקליטים רקע · המתינו בשקט…'
 setTimeout(()=>{if(gen===version&&m.state==='recording')box.textContent='עכשיו · '+label},500)
 setTimeout(()=>{if(m.state==='recording')m.stop()},3000)
 }catch{if(version===gen){stop();toggle(false);box.textContent='אין גישה למיקרופון. אפשר לסמן ידנית.'}}
}
function coachEvent(action,arg){
 switch(action){
 case 'undoCoach':data.coach.pop();save();return arg===undefined?coach():comparisonStep(+arg)
 case 'coach':return coach()
 case 'compareIntro':return comparisonIntro()
 case 'compareStart':return comparisonStep(choosePicture()*3)
 case 'compareStep':return comparisonStep(+arg)
 case 'probe':return probe(+arg)
 case 'showHints':
  item.tried=true
  $('#cues').innerHTML=cueButtons(item.preferred)
  $('#success').disabled=true
  $('#cues button.primary').focus()
  return
 case 'cue':return cue(+arg)
 case 'choosePic':$('#answer').textContent=+arg===item.i?'מצאתם!':'ננסה להקשיב שוב?';return
 case 'result':return recordCoach(+arg)
 case 'methods':return methods()
 case 'familyMenu':return familyMenu()
 case 'familyTopic':return talk(+arg)
 case 'talk':return talk()
 case 'speakChat':return speakChat()
 case 'voiceChat':return voiceChat()
 case 'nextChat':return nextChat()
 case 'storyBack':return chatBack()
 case 'storyChoice':return storyChoice(+arg)
 case 'idea':chatHelp();return
 case 'finishStory':return finishStory()
 case 'sound':return sound()
 case 'resetSamples':return resetSamples()
 case 'sampleSound':return sampleSound(+arg)
 }
}

const prizeStories=[
 ['🍂','עלה הזהב נחת על המקור של נוּר. מאחוריו הסתתר שביל זעיר. לאן נלך?',
  ['🐜 בעקבות הנמלים','הנמלים פתחו שער בקליפת עץ. בפנים חיכתה ספרייה של ספרים בגודל גרגר!'],
  ['🌻 אל החמנייה','נוּר הניח את העלה על החמנייה. היא הסתובבה אל הירח והאירה את כל השביל.']],
 ['⛵','המפרש הקסום מתמלא ברוח. נוּר שואל איפה נעגון.',
  ['🐋 ליד הלווייתן','הלווייתן שר צליל עמוק. המפרש ענה בצליל גבוה, וכך התחיל הקונצרט הראשון של הים.'],
  ['🏝️ באי הקטן','על החוף מצאנו צדף. כשקירבנו אותו לאוזן שמענו את נוּר מספר את הסיפור שלנו.']],
 ['🦋','כנפי הפרפר מרימות את נוּר מעל הגינה. נשמע צליל רך. למי נקשיב?',
  ['💧 לטיפות','טיפה נחתה על עלה ועוד טיפה על פרח. נוּר הצטרף בתיפוף עדין של הכנפיים.'],
  ['🐝 לדבורה','הדבורה זמזמה מנגינה והובילה אותנו לשדה סגול. כל פרח זמזם תו אחר.']],
 ['🔥','סביב מדורת הסיפורים נשאר מקום אחד פנוי. את מי נזמין?',
  ['🐢 את הצב','הצב הביא מפה מצוירת על השריון. נוּר גילה בה שביל שמוביל ישר לכוכבים.'],
  ['🦊 את השועל','השועל יצר צל של ינשוף על הסלע. נוּר פרש כנפיים ויחד הציגו הצגה לכל היער.']]
]
function resetNarration(){
 const button=$('#readPrize')
 if(!button)return
 button.textContent='🔊 הקראת הסיפור'
 button.setAttribute('aria-pressed','false')
 $('#prizeStatus').textContent=''
}
function readPrize(){
 const button=$('#readPrize'),status=$('#prizeStatus')
 if(!button)return
 const playing=button.getAttribute('aria-pressed')==='true'
 stop()
 if(playing){status.textContent='ההקראה נעצרה.';return}
 const version=gen
 const fallback=()=>{
  if(version!==gen)return
  resetNarration()
  status.textContent='הקראה מקומית בעברית אינה זמינה כרגע. אפשר לנסות שוב או לקרוא יחד עם מבוגר.'
 }
 try{
  const voice=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^(he|iw)(-|$)/i.test(v.lang))
  if(!voice)return fallback()
  const choices=Array.from(document.querySelectorAll('#prizeText button[data-do^="ending:"]'),b=>b.textContent.replace(/^[^א-ת]+/,''))
  const text=$('#prizeText p').textContent+(choices.length?' '+choices.join(' או ')+'?':'')
  const u=new SpeechSynthesisUtterance(text)
  u.voice=voice;u.lang=voice.lang;u.rate=.84
  u.onend=()=>{if(version===gen)resetNarration()}
  u.onerror=fallback
  button.textContent='⏹ עצירת ההקראה'
  button.setAttribute('aria-pressed','true')
  status.textContent='מקריאים בקול מקומי בעברית.'
  window.speechSynthesis.speak(u)
 }catch{fallback()}
}
function prizeStory(g,ending){
 if(!idx(g,prizeStories.length)||by(g).length<3)return map()
 const [icon,opening,...choices]=prizeStories[g]
 const done=idx(ending,choices.length)
 const body=done?'<p>'+choices[ending][1]+'</p><p>רוצים להמציא מה קרה אחר כך? אפשר לספר, להצביע או להציג בתנועה.</p>'+B('לבחירת סוף אחר','prize:'+g):
  '<p>'+opening+'</p><div class="row">'+choices.map(([label],j)=>B(label,'ending:'+(2*g+j),'primary')).join('')+'</div>'
 const audio='<button id="readPrize" data-do="readPrize" aria-pressed="false">🔊 הקראת הסיפור</button><small id="prizeStatus" role="status"></small>'
 show('map',hero(icon+' '+rewards[g],audio+'<div id="prizeText">'+body+'</div>'+'<p>סיפור לבחירה ללא ניקוד. אפשר לעצור בכל רגע.</p>'+B('חזרה למפה','map')))
}
const prizeButton=g=>by(g).length>=3?B('לסיפור הפרס · '+rewards[g],'prize:'+g):''
function familyDay(now=Date.now()){
 const today=t=>t<=now&&new Date(t).toDateString()===new Date(now).toDateString()
 return {games:data.rows.filter(r=>today(r.time)).length,
  observations:data.coach.filter(r=>today(r.t)&&r.v!==3).length,
  sessions:data.meets.filter(m=>today(m.time)).length}
}
const practiceExamples=[
 ['הצגתם את המילה דָּג. אחרי כמה שניות של המתנה הדמות בסיפור קראה אותה בלי רמז.',0,'המתנה נותנת זמן לחשוב. היא אינה רמז.'],
 ['הצגתם את המילה חָתוּל. קראתם יחד את ההברה הראשונה ואז הדמות השלימה את המילה.',1,'ההתחלה שנתתם היא עזרה. אפשר לשבח את הניסיון גם כשהשתמשתם ברמז.'],
 ['בזמן הקריאה נשמע רעש ולא ברור מה נאמר.',2,'כשאין ודאות מדלגים. הדילוג אינו מוסיף תוצאה לדוח הקריאה.']
]
function parentPractice(step,answer){
 const labels=['לבד','עם עזרה','דילוג']
 const exit=B('חזרה למפה','map')
 if(step===practiceExamples.length)return show('map',hero('סיימנו את ההדגמה',
  '<p>התשובות לא נשמרו. בתרגול אפשר לעצור בכל רגע. אם יש חשש להתפתחות השפה, כדאי להתייעץ עם איש מקצוע.</p>'+
  B('לתוכנית להיום','parentDay','primary')+B('מתי לפנות להערכה?','care')+exit))
 if(!idx(step,practiceExamples.length))return
 const [example,expected,why]=practiceExamples[step]
 const feedback=answer===undefined?'<p>איזה סימון מתאים?</p><div class="row">'+labels.map((label,i)=>B(label,'tryMark:'+(3*step+i))).join('')+'</div>':
  '<p>בחרתם ״'+labels[answer]+'״.</p><p class="note">הסימון המתאים בדוגמה הוא ״'+labels[expected]+'״. '+why+'</p>'+
  B(step===2?'סיום ההדגמה':'לדוגמה הבאה','practice:'+(step+1),'primary')+B('לנסות שוב','practice:'+step)
 show('map',hero('הדגמה להורים · '+(step+1)+' מתוך 3',
  '<p>תרגול סימון בקריאה עם נתוני דמה בלבד. אין צורך במיקרופון. הבחירות כאן אינן נשמרות.</p><p>'+example+'</p>'+feedback+exit))
}
function parentDay(){
 const {games,observations,sessions}=familyDay()
 const m=current(),open=m&&!m.ended
 const run=data.run,plan=data.plan,rec=recommend()
 const g=plan?.g??rec?.g??0
 const activity=games+observations+sessions
 const next=run||open?'אפשר להמשיך מאותה נקודה כשתרצו.':
  plan?'משימת הבית שנבחרה קודמת להצעת המערכת.':
  rec?'ההצעה מבוססת על סימוני העזרה ב־28 הימים האחרונים.':'אפשר להתחיל במילה אחת או לבחור משחק שפה.'
 show('map','<div class="box"><h1>היום עם נוּר · להורים</h1>'+
 '<p>להתנסות בנתוני דמה בלבד. ההצעה גמישה ואינה קובעת תדירות טיפול.</p>'+
 '<h2>מה כבר עשינו היום?</h2><p id="dayCounts">משימות משחק שסומנו · '+games+'<br>תצפיות שפה וצליל ללא דילוג · '+observations+'<br>מפגשי שפה שהתחילו היום · '+sessions+'</p>'+
 '<p>'+(activity?'אפשר לסיים כאן ולחזור ביום אחר.':'אפשר לבחור פעילות אחת קצרה. אין מכסה יומית.')+'</p>'+
 '<h2>מה מתאים עכשיו?</h2><p>'+next+'</p>'+
 (plan?'<p class="note">משימת הבית · '+levels[plan.g].name+' · '+hints[plan.tip]+'</p>':'')+
 (run?B('המשך בסבב · '+levels[run.g].name+' · משימה '+(run.n+1)+' מתוך 3','play','primary'):'')+
 (open?B('המשך במפגש · '+goals[m.goal][1]+' · '+m.steps.length+' מתוך 5 סומנו','stepMeet','primary'):'')+
 (!run&&(!open||plan)?B('לסבב קצר · '+levels[g].name,'start:'+g,'primary'):'')+
 (!open?B('לבחירת משחק שפה','language'):'')+
 '<h2>איך לעזור?</h2><ol><li>הציעו בחירה וחכו לתגובה במילים, בהצבעה או בסמל.</li><li>אם צריך, תנו רמז אחד וחכו שוב. סמנו עזרה גם אם התשובה הצליחה אחריו.</li><li>כשיש ספק דלגו. אם הילד מבקש לעצור או מתעייף, סיימו.</li></ol>'+
 B('מתי להתייעץ?','care')+B('חזרה למפה','map')+'</div>')
}
function map(){
 const rec=recommend()
 const g=data.run?.g??data.plan?.g??rec?.g??0
 show('map','<div class="home">'+hero('המסע של נוּר',`<p class="counter">בס״ד　·　⭐ ${data.rows.length} כוכבים　·　${levels.filter((_,i)=>by(i).length>=3).length} מתוך 4 פרסים</p>
 <p>${data.run?'נמשיך מהמקום שבו עצרנו':'נתחיל בשלוש משימות קצרות'} · ${levels[g].name}</p>
 <div class="row">${data.run?B('ממשיכים בסבב','play','primary'):B('מתחילים לתרגל','start:'+g,'primary')}${B('משחקים בעל פה','oralMenu','primary')}${B('סיפורי שבת וחסד','familyMenu','primary')}</div><small>להדגמה עם נתוני דמה בלבד</small>`)+
 '<div class="row spotlight">'+B('השיחה של היום · '+moments[dailyConversation()][0]+' ←','moment:'+dailyConversation(),'primary')+'<small>שלושה תורות ומשחק לסידור הסיפור</small></div><div class="quick">'+B('התוכנית להיום','parentDay')+B('הדגמה להורים','practice:0')+B('מדברים עם נוּר','coach')+B('מפגש שפה מודרך','language')+'</div><h2>בוחרים עולם לתרגול</h2></div>'+
 (data.plan?'<p class="note">משימת הבית · '+levels[data.plan.g].name+' · '+hints[data.plan.tip]+'</p>':'')+
 '<div class="grid">'+levels.map((l,g)=>{let n=by(g).length;return `<article><b><span class="stamp">${l.icon}</span> ${l.name}</b><small>${l.prompt}</small><progress aria-label="התקדמות לפרס" max="3" value="${Math.min(n,3)}"></progress><span>${n>=3?'🏅 '+rewards[g]+' · '+n+' כוכבים':n+' מתוך 3 בדרך לפרס'}</span>${B('כניסה לשלב '+(g+1),'start:'+g,'primary')}${prizeButton(g)}</article>`}).join('')+'</div><div class="row box"><span id="tip">'+tips[tip]+'</span>'+B('נוּר, עוד טיפ','tip')+'</div>')
}
const hints=['חכו לניסיון עצמאי לפני שתציעו רמז','הדגימו פעם אחת ונסו שוב יחד','הציעו בחירה בין שתי אפשרויות']
function recurringReading(g,rows,now){
 const items=new Map()
 for(const r of by(g,rows).filter(r=>r.time<=now&&now-r.time<=28*DAY).sort((a,b)=>a.time-b.time)){
  if(!items.has(r.i))items.set(r.i,new Map())
  items.get(r.i).set(new Date(r.time).toDateString(),r)
 }
 return [...items.values()].map(days=>[...days.values()].slice(-2))
  .filter(pair=>pair.length===2&&pair.every(r=>r.help)&&pair[1].time-pair[0].time>=DAY)
  .map(pair=>pair[1]).sort((a,b)=>a.time-b.time)
}
function readingReport(rows,now=Date.now()){
 const sections=[0,1].map(g=>{
  const repeats=recurringReading(g,rows,now)
  if(!repeats.length)return ''
  const list=repeats.map(r=>levels[g].words[r.i]+' ('+new Date(r.time).toLocaleDateString('he-IL')+')')
  return '<article><h3>'+levels[g].name+'</h3><p>'+list.join(' · ')+'</p><p>'+
   (g?'נסו לקרוא מילה בכל פעם ואחר כך לחבר למשפט.':'נסו להצביע על כל הברה ואז לקרוא ברצף.')+'</p></article>'
 }).join('')
 return '<section id="readingSupport"><h2>עזרה חוזרת בקריאה</h2><p>ב־28 הימים האחרונים נבדק הסימון האחרון בכל יום לכל פריט. מוצגים פריטים שסומנו עם עזרה בשני ימי התרגול האחרונים שלהם בהפרש של יממה לפחות, לצד התאריך האחרון. הסימון מתאר את העזרה שניתנה ואינו מזהה את הסיבה לקושי.</p>'+
 (sections||'<p>אין כרגע פריטים שעומדים בתנאים האלה.</p>')+'</section>'
}
function readingRound(g,now=Date.now()){
 const history=by(g).filter(r=>r.time<=now).sort((a,b)=>a.time-b.time)
 const latest=new Map(history.map(r=>[r.i,r]))
 const ids=levels[g].words.map((_,i)=>i)
 const fresh=ids.filter(i=>!latest.has(i))
 const seen=ids.filter(i=>latest.has(i)).sort((a,b)=>latest.get(a).time-latest.get(b).time)
 const due=seen.filter(i=>latest.get(i).help&&now-latest.get(i).time>=DAY&&now-latest.get(i).time<=28*DAY)
 const priority=recurringReading(g,history,now).find(r=>now-r.time>=DAY)
 if(priority)due.unshift(...due.splice(due.indexOf(priority.i),1))
 // Reserve space for a new item and rotate familiar examples when possible.
 const review=seen.filter(i=>!latest.get(i).help&&now-latest.get(i).time>=DAY&&now-latest.get(i).time<=28*DAY)
 return [...new Set([...due.slice(0,2),...fresh.slice(0,1),...review.slice(0,1),...fresh,...due,...seen])].slice(0,3)
}
function readingHint(){
 const {g,ids,n}=data.run
 if(g===1)return 'קראו מילה בכל פעם, ואז את כל המשפט יחד. '+target().split(' ').join(' · ')
 if(g!==0)return levels[g].hint
 const parts=['דָּג','גַּן','תּוּת','חָ · תוּל','כַּ · דּוּר','שָׁ · לוֹם','סֵ · פֶר','גֶּ · שֶׁם','בַּ · יִת'][ids[n]]
 return (parts.includes('·')?'קראו כל הברה ואז חברו למילה. ':'אמרו את הצליל הראשון ואז קראו את כל המילה. ')+parts
}
function start(g){
 if(data.run&&!confirm('להחליף את הסבב הפתוח? תוצאות שאושרו יישמרו.'))return
 let rows=by(g)
 let score=i=>{const r=rows.filter(x=>x.i===i);return r.length?model(r)*(1-.5*Math.exp(-(Date.now()-r.at(-1).time)/3600000)):.55}
 const ids=g<2?readingRound(g):levels[g].words.map((_,i)=>i).sort((a,b)=>score(b)-score(a)).slice(0,3)
 data.run={g,ids,n:0};save();play()
}
function target(){const {g,ids,n}=data.run;return levels[g].words[ids[n]]}
function play(){
 const {g,n}=data.run,l=levels[g]
 show('map',`<div class="box"><small>${l.icon} ${l.name} · משימה ${n+1} מתוך 3</small><h1>${l.prompt}</h1><div class="target">${target()}</div>
 <div class="row">${B('🦉 רמז מנוּר','hint')}${g<3?B('השמעה מקומית','say'):''}${B('הפסקה','map')}</div><p id="help" aria-live="polite"></p>
 <details><summary>תרגול קולי עם מבוגר</summary><p>הקלטה מקומית עד 15 שניות, באישור ההורה והילד. הקול נמחק ביציאה מהמשימה ואינו נכלל בסנכרון. רעש וסביבה משפיעים על המדידה.</p>
 ${B('מאשרים ומקליטים','mic')} <button hidden data-do="discardAudio">ביטול ומחיקת ההקלטה</button> <span id="sound" role="status"></span><div id="audio"></div>
 ${g!==2?`<label>מה שמעתם? אפשר להקליד בלי מיקרופון<input id="heard" maxlength="220" autocomplete="off"></label>${B('ניתוח טקסט','compare')}
 <details><summary>תמלול דרך ספק הדפדפן</summary><p>השירות עשוי להעביר קול לספק חיצוני. אין להשתמש בפרטים מזהים. אין חובה להפעיל.</p>${B('אני הורה ומאשר שליחה לתמלול','recognize')}</details><div id="analysis" role="status"></div>`:''}</details>
 <p>למבוגר · איך הושלמה המשימה?</p><div class="row">${B('לבד','mark:0','primary')}${B('עם עזרה','mark:1')}${B('דילוג','mark:2')}</div></div>`)
}
function mark(help){
 const p=data.run;if(!p)return
 let g=p.g
 if(help!==2){if(data.rows.length>=4800)return notice('הגעתם למגבלת האחסון. הפיקו דוח לפני איפוס.');data.rows.push({g,i:p.ids[p.n],time:Date.now(),help})}
 if(++p.n===3)data.run=null
 save()
 if(data.run)return play()
 show('map',hero('סיימנו את הסבב!', '<p>'+levels[g].name+' · '+by(g).length+' כוכבים בשלב הזה</p><p>'+(by(g).length>=3?'🏅 באוסף שלך · '+rewards[g]:'אפשר לחזור מתי שנוח.')+'</p>'+prizeButton(g)+B('למפה','map','primary')+' '+B('להתקדמות','progress')))
}
function readingFeedback(expected,heard){
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
 const without=(a,i)=>a.filter((_,j)=>j!==i)
 function difference(a,b,unit){
  if(a.length===b.length){
   const changed=a.map((v,i)=>v===b[i]?-1:i).filter(i=>i>=0)
   const [i,j]=changed
   if(changed.length===2&&j===i+1&&a[i]===b[j]&&a[j]===b[i])
    return 'סדר '+(unit==='אות'?'האותיות':'המילים')+' שונה. עקבו מימין לשמאל וקראו שוב לפי הסדר.'
   if(changed.length===1){
    if(unit==='מילה'){
     const detail=difference([...a[i]],[...b[i]],'אות')
     if(detail)return 'בדקו את המילה ״'+a[i]+'״. '+detail
     return 'במקום המילה ״'+a[i]+'״ מופיעה מילה אחרת. נסו לקרוא אותה בנפרד ואז בתוך המשפט.'
    }
    return 'במקום האות ״'+a[i]+'״ מופיעה אות אחרת. התבוננו באות במקום '+(i+1)+' מימין וקראו שוב.'
   }
  }
  if(a.length===b.length+1){
   const i=a.findIndex((_,j)=>same(without(a,j),b))
   if(i>=0)return 'חסרה בתמלול '+unit+' ״'+a[i]+'״. הצביעו עליה וקראו שוב ברצף.'
  }
  if(b.length===a.length+1){
   const i=b.findIndex((_,j)=>same(without(b,j),a))
   if(i>=0)return b[i]===b[i+1]||b[i]===b[i-1]?
    'יש חזרה על '+unit+' בתמלול. נסו לעקוב באצבע ולקרוא פעם אחת ברצף.':
    'נוספה בתמלול '+unit+'. עברו על הטקסט בקצב נוח.'
  }
 }
 if(same(expected,heard))return 'המילים תואמות ללא ניקוד.'
 if(expected.join('')===heard.join(''))return 'האותיות תואמות אך החלוקה למילים שונה. בדקו את הרווחים בתמלול.'
 return difference(expected,heard,'מילה')||'במקום התאמה יחידה נמצאו כמה הבדלים. בדקו את התמלול עם המבוגר ונסו שוב בחלקים קצרים.'
}
function textAnalysis(){
 const tokenize=s=>s.normalize('NFD').replace(/[\u0591-\u05bd\u05bf\u05c1\u05c2\u05c4\u05c5\u05c7]/g,'').match(/[א-ת]+/g)||[]
 const a=tokenize(target()),b=tokenize($('#heard').value),out=$('#analysis')
 if(!b.length){out.textContent='כתבו מילים בעברית';return}
 if(data.run.g===3){out.textContent='בדגימה זו '+b.length+' מילים ו־'+new Set(b).size+' צורות כתובות שונות. אפשר להרחיב את הסיפור בשאלה ״ומה קרה אחר כך?״';return}
 out.textContent=readingFeedback(a,b)+' ההשוואה מתייחסת לכתב ללא ניקוד. ייתכנו הבדלי כתיב או תמלול. אין כאן הערכת הגייה.'
 guide33(out,a,b)
}
async function mic(){
 if(recording?.state==='recording'){recording.stop();return}
 stop();let v=gen,box=$('#sound'),btn=$('[data-do=mic]');btn.disabled=true
 $('[data-do=discardAudio]').hidden=false
 box.textContent='ממתינים לאישור מיקרופון…'
 try{
 const s=await navigator.mediaDevices.getUserMedia({audio:true})
 if(v!==gen){s.getTracks().forEach(t=>t.stop());return}
 stream=s;const m=recording=new MediaRecorder(s),chunks=[]
 m.ondataavailable=e=>chunks.push(e.data)
 m.onstop=async()=>{
 s.getTracks().forEach(t=>t.stop());if(v!==gen)return
 btn.textContent='הקלטה חוזרת';const blob=new Blob(chunks,{type:m.mimeType})
 url=URL.createObjectURL(blob);const audio=new Audio(url);audio.controls=true;$('#audio').replaceChildren(audio)
 let ctx
 try{ctx=new AudioContext();const buf=await ctx.decodeAudioData(await blob.arrayBuffer());if(v!==gen)return
 const samples=buf.getChannelData(0),size=Math.floor(buf.sampleRate*.04)
 if($('#tonePlot')){plot32(samples,buf.sampleRate);box.textContent='אפשר להאזין להקלטה.';return}
 let active=0,quiet=0,gaps=0
 for(let k=0;k+size<=samples.length;k+=size){let sum=0;for(let j=k;j<k+size;j++)sum+=samples[j]**2
 if(Math.sqrt(sum/size)>.02){if(active&&quiet>=10)gaps++;active++;quiet=0}else quiet++}
 box.textContent=active?'קול מעל הסף במשך '+(active*.04).toFixed(1)+' שניות · '+gaps+' הפסקות שקט של כ־0.4 שניות ומעלה. מדד לעוצמת שמע בלבד.':'לא זוהה קול מספיק חזק.'
 }catch{if(v===gen)box.textContent='ניתן להאזין. מדידת שמע אינה זמינה.'}finally{ctx?.close()}
 }
 m.start();btn.textContent='עצירה';box.textContent='מקליטים…';setTimeout(()=>{if(m.state==='recording')m.stop()},15000)
 }catch{if(v===gen){stop();box.textContent='הקלטה לא זמינה. אפשר להמשיך בלעדיה.'}}finally{if(v===gen)btn.disabled=false}
}
function recognize(){
 if(localAI)return notice("בגרסה המקומית אפשר להקליד.")
 stop();let out=$('#analysis')
 try{const r=recognizer=new (window.SpeechRecognition||window.webkitSpeechRecognition)();r.lang='he-IL';r.onresult=e=>{$('#heard').value=e.results[0][0].transcript;textAnalysis()};r.onerror=()=>out.textContent='אין תמלול. אפשר להקליד.';r.start();out.textContent='מקשיבים…'}catch{out.textContent='אין תמיכה בתמלול. אפשר להקליד.'}
}
function charts(rows,monthly){
 let periods=[]
 for(let n=5;n>=0;n--){
 const d=new Date();d.setHours(0,0,0,0)
 if(monthly){d.setDate(1);d.setMonth(d.getMonth()-n)}else d.setDate(d.getDate()-d.getDay()-7*n)
 const end=new Date(d);if(monthly)end.setMonth(end.getMonth()+1);else end.setDate(end.getDate()+7)
 periods.push({label:monthly?d.toLocaleDateString('he-IL',{month:'short',year:'2-digit'}):d.toLocaleDateString('he-IL',{day:'numeric',month:'numeric'}),a:rows.filter(r=>r.time>=+d&&r.time<+end)})
 }
 return '<h2>'+(monthly?'שישה חודשים':'שישה שבועות')+'</h2><small>תחילת תקופה · היקף התרגול · עצמאיות מתוך כלל המשימות</small>'+periods.map(({label,a})=>'<div class="chart"><span>'+label+'</span><progress max="'+Math.max(1,...periods.map(p=>p.a.length))+'" value="'+a.length+'"></progress><span>'+(a.length?a.filter(r=>!r.help).length+' מתוך '+a.length:'—')+'</span></div>').join('')
}
function progress(){
 const r=recommend()
 show('progress','<div class="box"><h1>ההתקדמות במסע</h1><h2>הצעה אישית לתרגול</h2><div class="note">'+(r?'כדאי לנסות שוב את '+levels[r.g].name+'. נעזרתם ב־'+r.rows.filter(x=>x.help).length+' מתוך '+r.rows.length+' משימות. '+B('לתרגול','start:'+r.g):'נדרשות שש משימות שנוסו בשלושה פריטים שונים לפחות באותו שלב. בינתיים בחרו שלב במפה.')+'</div><details><summary>איך ההמלצה נבחרת?</summary>מודל בייסיאני פשוט לומד מסימוני ההורה ב־28 הימים האחרונים. הוא מתחיל במשקל שווה להצלחה ולעזרה ומפחית את משקל הנתונים בחצי כל 30 יום. מבין התחומים עם מספיק נתונים מוצע התחום עם ההסתברות הגבוהה ביותר לעזרה. דילוגים אינם נכללים. השוואה זו תלויה במשימות שנבחרו ואינה אבחון.</details>'+readingReport(data.rows)+charts(data.rows,false)+'<br>'+charts(data.rows,true)+'<p>התקופה האחרונה עדיין בעיצומה. הדוח כולל רק את עולם המסע.</p>'+B('הדפסה','print')+'</div>')
}
function clinic(){
 const rows=preview||data.rows
 show('clinic',`<div class="box"><h1>שולחן הקלינאית</h1>${B("בדיקת כלל ההשוואה","lab29")}<p>${preview?'דוח חיצוני לצפייה זמנית בלבד':'נתוני המסע הפעיל'} · ${rows.length} סימונים</p>
 <div class="grid">${levels.map((l,g)=>{let a=by(g,rows).filter(r=>r.time<=Date.now()).sort((a,b)=>a.time-b.time),last=new Map(a.map(r=>[r.i,r])),weak=[...last.values()].filter(r=>r.help)
 return '<article><b>'+l.name+'</b><span>עצמאיות '+a.filter(r=>!r.help).length+' · עם עזרה '+a.filter(r=>r.help).length+'</span><small>עזרה בניסיון האחרון בפריט</small>'+(weak.map(r=>l.words[r.i]).join(' · ')||'אין פריטים מסומנים')+'</article>'}).join('')}</div>
 ${readingReport(rows)}${charts(rows,false)}
 ${!preview?B("דוח שיטות ותחומי שפה","methods"):""}
 ${!preview&&data.meets.length?B("דוחות מפגשי שפה להדפסה","historyMeet"):""}
 <div class="controls"><p class="note">קובץ הדוח אינו מוצפן. דוחות מפגשי השפה זמינים בהדפסה בנפרד. הקובץ כולל תאריכים, מזהי משימות וסימוני עזרה בלבד. לשיתוף ידני בהסכמה ובערוץ מוגן.</p>
 ${preview?B('סגירת דוח חיצוני','closeReport'):B('הורדת דוח לקלינאית','exportReport')} ${B('הדפסה','print')}
 <label>פתיחת דוח מהמשפחה<input type="file" id="report" accept=".json"></label>
 <h2>בניית משימת בית</h2><label>תחום<select id="area">${levels.map(l=>'<option>'+l.name+'</option>').join('')}</select></label>
 <label>דרך תמיכה<select id="strategy">${hints.map(h=>'<option>'+h+'</option>').join('')}</select></label>
 <div class="row">${B('הורדת משימה למשפחה','exportPlan','primary')}${preview?'':B('קביעה במסע הנוכחי','setPlan')}</div>
 <label>טעינת משימה מקלינאית<input type="file" id="planFile" accept=".json"></label>${data.plan?B('הסרת משימת הבית','clearPlan'):''}</div></div>`)
}
function file(type,value){
 const a=document.createElement('a');a.download=type+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({type,value})],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
const selection=()=>({g:$('#area').selectedIndex,tip:$('#strategy').selectedIndex})
app.onchange=async e=>{
 const input=e.target;if(!input.files?.length)return
 try{
 if(input.files[0].size>700000)throw Error()
 const {type,value}=JSON.parse(await input.files[0].text());if(!input.isConnected)return
 if(input.id==='report'&&type==='journey-report'){preview=clean({rows:value}).rows;clinic()}
 else if(input.id==='planFile'&&type==='journey-plan'&&value){let plan=clean({rows:[],plan:value}).plan;if(confirm('לקבוע משימה בתחום '+levels[plan.g].name+'?')){data.plan=plan;save();map()}}
 else throw Error()
 }catch{notice('הקובץ אינו מתאים למסך הזה.')}
}
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const enc=t=>new TextEncoder().encode(t)
const b64=b=>btoa(Array.from(new Uint8Array(b),n=>String.fromCharCode(n)).join('')).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
async function keys(secret){
 if(!/^[a-f0-9]{64}$/.test(secret))throw Error('נדרש מפתח מלא של 64 תווים.')
 const derive=label=>crypto.subtle.digest('SHA-256',enc('journey-v1/'+label+'/'+secret))
 return {auth:hex(new Uint8Array(await derive('auth'))),key:await crypto.subtle.importKey('raw',await derive('encrypt'),'AES-GCM',false,['encrypt','decrypt']),rev:0}
}
async function api(a,op,payload){
 const res=await fetch('/api/journey',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Journey-Key':a.auth},body:JSON.stringify({op,rev:a.rev,payload})})
 if(!res.ok)throw Error(res.status===409?'קיימת גרסה אחרת. השמירה נעצרה. נסו לשלב סימונים במסך החשבון לפני טעינה מחדש.':res.status===404?'החשבון לא נמצא או שהשרת לא זמין.':'הפעולה לא הושלמה. בדקו את חיבור השרת.')
 return res.json()
}
async function push(a,source){
 source=clean(source)
 const iv=random(12)
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc(String(a.rev+1))},a.key,enc(JSON.stringify(source)))
 const response=await api(a,'put',b64(new Uint8Array([...iv,...new Uint8Array(ciphertext)])))
 if(response.rev!==a.rev+1)throw Error('גרסת השמירה לא אושרה.')
 a.base=source;a.rev=response.rev;a.dirty=false
}
async function readRemote(a){
 const obj=await api(a,'get'),blob=bytes(obj.payload)
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:blob.slice(0,12),additionalData:enc(String(obj.rev))},a.key,blob.slice(12))
 if(!Number.isSafeInteger(obj.rev)||obj.rev<1||obj.rev<a.rev)throw Error('גרסת השרת אינה עדכנית.')
 return {base:clean(JSON.parse(new TextDecoder().decode(plain))),rev:obj.rev}
}
async function pull(a){
 const remote=await readRemote(a)
 data=clean(remote.base);Object.assign(a,remote,{dirty:false});account=a
}
function combineCoach(base,local,remote){
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 const {coach:prior,...rest}=base
 for(const {coach,...other} of [local,remote]){
  if(!same(rest,other)||!same(prior,coach.slice(0,prior.length)))
   throw Error('השילוב נעצר כי היו שינויים מעבר להוספת סימונים. שני העותקים נשארו בנפרד.')
 }
 const added=local.coach.slice(prior.length)
 const incoming=remote.coach.slice(prior.length)
 if(added.some(x=>incoming.some(y=>x.t===y.t)))
  throw Error('יש סימונים באותו זמן בשני העותקים. השילוב נעצר כדי למנוע כפילות.')
 return clean({...remote,coach:[...remote.coach,...added]})
}
async function reconcile(a){
 const remote=await readRemote(a)
 if(remote.rev===a.rev)throw Error('אין גרסה חדשה בשרת. אפשר לשמור כרגיל.')
 const merged=combineCoach(a.base,clean(data),remote.base)
 if(!confirm('לשלב '+(remote.base.coach.length-a.base.coach.length)+' סימונים מהשרת עם '+(merged.coach.length-remote.base.coach.length)+' מהמכשיר? לאחר מכן יש לשמור בשרת.'))return
 data=merged;Object.assign(a,remote,{dirty:true})
}
const backupType='nur-backup-v1'
function backupPage(){
 show('account','<div class="box"><h1>גיבוי ושחזור</h1><p>הגיבוי כולל את התרגול הפעיל, משימת הבית והיומנים, ללא הקלטות, תמלולים או פרטי כניסה. הקובץ מוצפן במכשיר. שמרו את המפתח בנפרד במנהל סיסמאות. אין דרך לשחזר מפתח שאבד.</p>'+
 B('יצירת מפתח לגיבוי','backupKey')+'<div id="backupTools"></div><hr><h2>שחזור לעותק חדש</h2><p>העותק יישמר בדפדפן הזה ללא הצפנה. השתמשו במכשיר פרטי בלבד. החשבון והפרופיל הנוכחי לא ישתנו.</p>'+
 '<label>קובץ גיבוי<input id="backupFile" type="file" accept=".json"></label><label>מפתח הגיבוי<input id="restoreKey" type="password" dir="ltr" autocomplete="off"></label>'+
 B('בדיקה ושחזור','restoreCopy')+'<div id="copyLink" role="status"></div>'+B('חזרה לחשבון','account')+'</div>')
}
async function backupCrypto(secret){
 if(!/^[a-f0-9]{64}$/.test(secret))throw Error('נדרש מפתח גיבוי מלא של 64 תווים.')
 const raw=Uint8Array.from(secret.match(/../g),pair=>parseInt(pair,16))
 return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])
}
async function exportCopy(){
 if(!$('#backupAck').checked)throw Error('שמרו את המפתח בנפרד ואשרו לפני ההורדה.')
 const key=await backupCrypto($('#copySecret').textContent),iv=random(12)
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc(backupType)},key,enc(JSON.stringify(clean(data))))
 file(backupType,{iv:b64(iv),cipher:b64(cipher)})
 $('#backupTools').textContent='ההורדה התבקשה. ודאו שהקובץ והמפתח נשמרו בנפרד.'
}
async function restoreCopy(){
 const selected=$('#backupFile').files[0]
 if(!selected||selected.size>1000000)throw Error('בחרו קובץ גיבוי מתאים.')
 let restored
 try{
  const key=await backupCrypto($('#restoreKey').value.trim())
  const {type,value}=JSON.parse(await selected.text())
  if(type!==backupType||value.iv.length!==16)throw Error()
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(value.iv),additionalData:enc(type)},key,bytes(value.cipher))
  restored=clean(JSON.parse(new TextDecoder().decode(plain)))
 }catch{throw Error('לא ניתן לפתוח את הגיבוי. בדקו את הקובץ והמפתח.')}
 if(!confirm('לשמור עותק מקומי חדש ללא הצפנה? משימות משחק · '+restored.rows.length+' | תצפיות · '+restored.coach.length+' | מפגשים · '+restored.meets.length))return
 const id='copy-'+hex(random(16)),slot='journey-1-'+id
 try{
  if(localStorage.getItem(slot)!==null)throw Error()
  localStorage.setItem(slot,JSON.stringify(restored))
 }catch{throw Error('לא ניתן לשמור עותק חדש במכשיר. בדקו את שטח האחסון.')}
 $('#restoreKey').value=''
 const link=document.createElement('a')
 link.href='#'+id;link.target='_blank';link.rel='noopener'
 link.textContent='פתיחת העותק המשוחזר בלשונית חדשה'
 $('#copyLink').append(link,document.createTextNode(' · שמרו את כתובת העותק במועדפים בדפדפן הזה.'),document.createElement('br'))
 link.focus()
}
function accountPage(){
 show('account',`<div class="box"><h1>חשבון המסע</h1>${B('גיבוי ושחזור במכשיר','backupPage')}<p>גרסת ניסוי פרטית. השתמשו בנתוני דמה. לכל ילד חשבון נפרד. הסנכרון ידני וכולל את המסע, מפגשי השפה וסימוני הרמזים והצלילים, ללא קול, תמלול או שמות.</p>
 ${account?`<div class="note">גרסה ${account.rev} · ${account.dirty?'יש שינויים שטרם סונכרנו':'אין שינויים מקומיים בחשבון'}</div><p>לאחר תרגול שמרו במכשיר הזה. במכשיר השני טענו מהשרת. חיבור החשבון מסתיים ברענון או ביציאה.</p><div class="row">${B('שמירה מוצפנת בשרת','push','primary')}${account.dirty?B('שילוב סימונים חדשים משני מכשירים','reconcile'):''}${B('טעינה מהשרת','pull')}${B('יציאה לחשבון המקומי','logout')}${B('מחיקת החשבון מהשרת','delete','danger')}</div>`:
 `<div class="note">הגישה באמצעות מפתח אישי. כל מי שמחזיק במפתח יכול לקרוא, לשנות או למחוק את החשבון. שמרו במנהל סיסמאות. אין שחזור מפתח.</div>
 <label>מפתח חשבון<input type="password" id="secret" autocomplete="off" dir="ltr"></label>${B('כניסה לחשבון קיים','login','primary')}<hr>
 <p>יצירת חשבון תעתיק את תוצאות המסע המקומי לשרת מוצפן. המקור המקומי יישאר במכשיר ללא הצפנה. בחיבור ממכשיר אחר נדרש גם חשבון הבעלים של סביבת התצוגה.</p>
 ${B('יצירת מפתח חדש','generate')}<div id="generated"></div><hr>${B('מחיקת המסע המקומי','reset','danger')}`}
 </div>`)
}
window.addEventListener('beforeunload',e=>{if(account?.dirty||busy||localPending){e.preventDefault();e.returnValue=''}})
window.addEventListener('pagehide',()=>$('#acoustic')?resetSamples():stop())
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if($('#acoustic')){resetSamples()}}})
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-do]');if(!el||busy)return
 const [action,arg]=el.dataset.do.split(':');notice('')
 if(!['clinic','print','exportPlan','exportReport'].includes(action))preview=null
 try{
 if(['coach','compareIntro','compareStart','compareStep','probe','cue','choosePic','showHints','result','undoCoach','methods','familyMenu','familyTopic','talk','speakChat','voiceChat','nextChat','idea','finishStory','storyBack','storyChoice','sound','sampleSound','resetSamples'].includes(action))return coachEvent(action,arg)
 switch(action){
 case 'bridge':return bridgeHome()
 case 'board':return requestBoard()
 case 'requestPic':return requestBoard(+arg)
 case 'scene':return scene(+arg)
 case 'helpScene':return scene(+arg,1)
 case 'exampleScene':return scene(+arg,2)
 case 'bridgeEnding':return scene(+arg,3)
 case 'earMenu':return earMenu()
 case 'ear':return ear(+arg,0)
 case 'earStep':return ear(Math.floor(+arg/4),+arg%4)
 case 'heard':return heard(+arg)
 case 'dialog29':return dialogMenu()
 case 'frame31':
  $('#frame31').textContent=['אני בוחר או בוחרת ב… כי…','אני רוצה לעשות את זה… כי…','בסוף קרה משהו… ואז…'][round29.t]
  return
 case 'sequence31':
  round29.order=[]
  round29.deck=[[1,0,2],[2,0,1],[1,2,0],[2,1,0]][Math.floor(Math.random()*4)]
  return recap31()
 case 'recap31':round29.order=null;return recap31()
 case 'hear31':return speakChat(el.previousElementSibling.textContent.replace(/^[^א-ת]+/,''))
 case 'card31':
  if(+arg!==round29.order.length){
   $('#clue31').textContent=['חפשו את המצב לפני שבחרנו מה לעשות.','חפשו את ההחלטה שלנו.','מה קרה בסוף?'][round29.order.length]
   return
  }
  round29.order.push(+arg);recap31()
  if(round29.order.length===3)celebrate33()
  return
 case 'moment':round29={i:+arg,t:0,l:['short','sentence','expand'].indexOf(preferredStyle()),c:-1,history:[]};return render29()
 case 'level29':{
  const draft=$('#answer29').value
  round29.l=+arg;render29();$('#answer29').value=draft;return
 }
 case 'undo29':{
  const prev=round29?.history.pop()
  if(prev){Object.assign(round29,prev);render29()}
  return
 }
 case 'own33':return advance29(undefined,true)
 case 'send29':return advance29()
 case 'pick29':return advance29(+arg)
 case 'record34':return localTurn(true)
 case 'interpret34':return localTurn(false)
 case 'edit34':$('#status29').textContent='';$('#answer29').focus();return
 case 'clear34':stop();$('#answer29').value='';$('#status29').textContent='נמחק מהמסך. עיבוד שכבר החל במחשב עשוי להסתיים.';return
 case 'listen29':return listen29()
 case 'lab29':return lab29(+(arg||0))
 case 'judge29':return lab29(Math.floor(arg/3),arg%3)
 case 'toneGame':return toneGame()
 case 'toneDemo':return demo32(+arg)
 case 'oralMenu':return oralMenu()
 case 'oral':return oralPlay(+arg)
 case 'oralHint':return oralPlay(undefined,'hint')
 case 'oralNext':return oralPlay(undefined,'next')
 case 'oralEasy':return oralPlay(undefined,'easy')
 case 'language':return language()
 case 'introMeet':return introMeet(+arg)
 case 'newMeet':return newMeet(+arg)
 case 'stepMeet':return stepMeet()
 case 'hintMeet':current().hint++;save();return stepMeet()
 case 'rateMeet':return rateMeet(+arg)
 case 'endMeet':current().ended=true;save();return meetReport()
 case 'symbol':return touchMeet(+arg)
 case 'care':return care()
 case 'historyMeet':return historyMeet()
 case 'reportMeet':return meetReport(+arg)
 case 'undoMeet':current().steps.pop();current().hint=0;save();return stepMeet()
 case 'readMeet':{
 const v=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^he/i.test(v.lang))
 if(!v)return notice('אין קול עברי מקומי במכשיר. הקריאו את השאלה בקול.')
 const u=new SpeechSynthesisUtterance($('h1').textContent);u.lang=v.lang;u.voice=v;u.rate=.84;window.speechSynthesis.cancel();window.speechSynthesis.speak(u);return
 }
 case 'readPrize':return readPrize()
 case 'prize':return prizeStory(+arg)
 case 'ending':return prizeStory(Math.floor(+arg/2),+arg%2)
 case 'practice':return parentPractice(+arg)
 case 'tryMark':return parentPractice(Math.floor(+arg/3),+arg%3)
 case 'voteStyle':return voteStyle(+arg)
 case 'parentDay':return parentDay()
 case 'map':return map()
 case 'progress':return progress()
 case 'clinic':return clinic()
 case 'account':return accountPage()
 case 'tip':tip=(tip+1)%tips.length;$('#tip').textContent=tips[tip];return
 case 'start':return start(+arg)
 case 'play':return play()
 case 'hint':$('#help').textContent=readingHint();return
 case 'mark':return mark(+arg)
 case 'discardAudio':
  stop();$('#sound').textContent='ההקלטה בוטלה ונמחקה מהתרגיל.';$('[data-do=mic]').focus();return
 case 'mic':return mic()
 case 'recognize':return recognize()
 case 'compare':return textAnalysis()
 case 'say':{const v=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^he/i.test(v.lang));if(!v)return notice('אין קול עברי מקומי במכשיר. אפשר להקריא יחד.');let u=new SpeechSynthesisUtterance(target());u.lang=v.lang;u.voice=v;u.rate=.8;window.speechSynthesis.speak(u);return}
 case 'print':return window.print()
 case 'closeReport':return clinic()
 case 'exportReport':return file('journey-report',data.rows.map(r=>{let d=new Date(r.time);d.setHours(0,0,0,0);return {...r,time:+d}}))
 case 'exportPlan':return file('journey-plan',selection())
 case 'clearPlan':case 'setPlan':data.plan=action==='setPlan'?selection():null;save();return map()
 case 'retryLocal':return retryLocal()
 case 'reset':if(localPending)return notice('שמרו את התרגול לפני איפוס.');if(confirm('למחוק את המסע המקומי של הפרופיל הזה?')){verifyLocal();localStorage.removeItem(storage);localStorage.removeItem(styleKey);load();map()}return
 case 'backupPage':return backupPage()
 case 'backupKey':
  $('#backupTools').innerHTML='<p>מפתח גיבוי אישי</p><code id="copySecret" class="note" dir="ltr">'+hex(random(32))+'</code><label><input type="checkbox" id="backupAck"> שמרתי את המפתח בנפרד</label>'+B('הורדת גיבוי מוצפן','exportCopy')
  return
 case 'generate':$('#generated').innerHTML='<code class="note">'+hex(random(32))+'</code><label><input type="checkbox" id="ack"> שמרתי את המפתח ומאשר העלאת נתוני הדמה המוצפנים</label>'+B('פתיחת חשבון','register','primary');return
 }
 if(localPending&&['login','register'].includes(action))return notice('יש תרגול זמני. נסו לשמור שוב או גבו לקובץ לפני רענון וכניסה.')
 busy=true;el.disabled=true
 if(action==='exportCopy')return await exportCopy()
 if(action==='restoreCopy')return await restoreCopy()
 if(action==='register'){
 if(!$('#ack').checked)return notice('יש לשמור את המפתח ולאשר במפורש.')
 const a=await keys($('code').textContent);await push(a,data);account=a
 }else if(action==='login'){await pull(await keys($('#secret').value.trim()))}
 else if(action==='push')await push(account,data)
 else if(action==='reconcile')await reconcile(account)
 else if(action==='pull'){if(account.dirty&&!confirm('להחליף שינויים שלא נשמרו בעותק מהשרת?'))return;await pull(account)}
 else if(action==='logout'||action==='delete'){
 if(action==='delete'){if(!confirm('למחוק לצמיתות את חשבון המסע מהשרת?'))return;await api(account,'delete')}
 else if(account.dirty&&!confirm('לצאת ולאבד שינויים שלא נשמרו?'))return
 account=null;data=empty();load()
 }
 accountPage()
 }catch(err){notice(/[א-ת]/.test(err.message)?err.message:'לא ניתן להשלים את הפעולה. נדרש חיבור מאובטח ושרת פעיל.')}
 finally{busy=false;el.disabled=false}
})
if(location.hash==='#/coach')coach();else if(location.hash==='#/language')language();else map()

function styleFeedback(){
 return account?'':'<section class="box" id="styleFeedback"><h2>להורים · מה התאים הפעם?</h2><p>לבחירתכם, נשמור רק את שש הבחירות האחרונות בפרופיל המקומי בדפדפן, ללא תוכן השיחה. אחרי שתי בחירות לפחות, רוב ברור ישפיע על תחילת השיחה האוטומטית. אפשר לשנות בכל שיחה.</p><div class="row">'+['מילה או הצבעה','משפט קצר','הרחבת הסיפור','מחיקת ההעדפות'].map((x,i)=>B(x,'voteStyle:'+i)).join('')+'</div></section>'
}
