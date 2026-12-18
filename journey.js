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
const empty=()=>({rows:[],run:null,plan:null,meets:[]})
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
 return {rows,plan,run,meets:meets.map(validateMeet)}
}
function load(){try{data=clean(JSON.parse(localStorage.getItem(storage)||'null')||empty())}catch{data=empty();localOK=false;notice('השמירה המקומית אינה זמינה. התרגול זמני בלבד.')}}
load()
function save(){
 if(account){account.dirty=true;return}
 if(localOK)try{localStorage.setItem(storage,JSON.stringify(data))}catch{localOK=false}
 if(!localOK)notice('השמירה אינה זמינה. התוצאות זמניות בלבד.')
}
const B=(text,action,cls='')=>'<button class="'+cls+'" data-do="'+action+'">'+text+'</button>'
function stop(){
 gen++;stream?.getTracks().forEach(t=>t.stop());stream=null
 if(recording?.state==='recording')recording.stop()
 recording=null;if(url)URL.revokeObjectURL(url);url=null
 if(recognizer){recognizer.onresult=recognizer.onerror=recognizer.onend=null;recognizer.abort();recognizer=null}
 window.speechSynthesis?.cancel()
}
function show(name,html){
 stop();screen=name
 document.querySelectorAll('nav button').forEach(el=>el.setAttribute('aria-current',el.dataset.do===name))
 app.innerHTML=html+'<footer><small>'+(account?(account.dirty?'יש שינויים במכשיר הזה. עברו לחשבון לשמירה בשרת.':'חשבון מסונכרן לגרסה '+account.rev):'תרגול מקומי · '+(profile==='guest'?'אורח':'פרופיל משפחתי'))+'</small></footer>'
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
 let evidence=levels.map((_,g)=>({g,rows:by(g)})).filter(x=>x.rows.length>=6&&new Set(x.rows.map(r=>r.i)).size>=3)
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
 show('map',hero('מפגש שפה עם נוּר','<p>חמישה משימות קצרות עם מבוגר. הילד יכול לדבר, להצביע, לסמן או להשתמש באמצעי התקשורת הרגיל שלו.</p>'+B('מתי לפנות להערכה?','care'))+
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

function map(){
 const rec=recommend()
 show('map',hero('המסע של נוּר',`<b>⭐ ${data.rows.length} כוכבים · ${levels.filter((_,i)=>by(i).length>=3).length} מתוך 4 פרסים</b>
 <p id="tip">${tips[tip]}</p><div class="row">${B('מפגש שפה מודרך','language')}${B('נוּר, עוד טיפ','tip')}${data.run?B('ממשיכים בסבב','play','primary'):B('יוצאים לדרך','start:'+(data.plan?.g??rec?.g??0),'primary')}</div>`)+
 (data.plan?'<p class="note">משימת הבית · '+levels[data.plan.g].name+' · '+hints[data.plan.tip]+'</p>':'')+
 '<div class="grid">'+levels.map((l,g)=>{let n=by(g).length;return `<article><b><span class="stamp">${l.icon}</span> ${l.name}</b><small>${l.prompt}</small><progress aria-label="התקדמות לפרס" max="3" value="${Math.min(n,3)}"></progress><span>${n>=3?'🏅 '+rewards[g]+' · '+n+' כוכבים':n+' מתוך 3 בדרך לפרס'}</span>${B('כניסה לשלב '+(g+1),'start:'+g,'primary')}</article>`}).join('')+'</div>')
}
const hints=['חכו לניסיון עצמאי לפני שתציעו רמז','הדגימו פעם אחת ונסו שוב יחד','הציעו בחירה בין שתי אפשרויות']
function start(g){
 if(data.run&&!confirm('להחליף את הסבב הפתוח? תוצאות שאושרו יישמרו.'))return
 let rows=by(g)
 let score=i=>{const r=rows.filter(x=>x.i===i);return r.length?model(r)*(1-.5*Math.exp(-(Date.now()-r.at(-1).time)/3600000)):.55}
 const ids=levels[g].words.map((_,i)=>i).sort((a,b)=>score(b)-score(a)).slice(0,3)
 data.run={g,ids,n:0};save();play()
}
function target(){const {g,ids,n}=data.run;return levels[g].words[ids[n]]}
function play(){
 const {g,n}=data.run,l=levels[g]
 show('map',`<div class="box"><small>${l.icon} ${l.name} · משימה ${n+1} מתוך 3</small><h1>${l.prompt}</h1><div class="target">${target()}</div>
 <div class="row">${B('🦉 רמז מנוּר','hint')}${g<3?B('השמעה מקומית','say'):''}${B('הפסקה','map')}</div><p id="help" aria-live="polite"></p>
 <details><summary>תרגול קולי עם מבוגר</summary><p>הקלטה מקומית עד 15 שניות, באישור ההורה והילד. הקול נמחק ביציאה מהמשימה ואינו נכלל בסנכרון. רעש וסביבה משפיעים על המדידה.</p>
 ${B('מאשרים ומקליטים','mic')} <span id="sound" role="status"></span><div id="audio"></div>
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
 show('map',hero('סיימנו את הסבב!', '<p>'+levels[g].name+' · '+by(g).length+' כוכבים בשלב הזה</p><p>'+(by(g).length>=3?'🏅 באוסף שלך · '+rewards[g]:'אפשר לחזור מתי שנוח.')+'</p>'+B('למפה','map','primary')+' '+B('להתקדמות','progress')))
}
function textAnalysis(){
 const tokenize=s=>s.normalize('NFD').replace(/[\u0591-\u05c7]/g,'').match(/[א-ת]+/g)||[]
 const a=tokenize(target()),b=tokenize($('#heard').value),out=$('#analysis')
 if(!b.length){out.textContent='כתבו מילים בעברית';return}
 if(data.run.g===3){out.textContent='בדגימה זו '+b.length+' מילים ו־'+new Set(b).size+' צורות כתובות שונות. אפשר להרחיב את הסיפור בשאלה ״ומה קרה אחר כך?״';return}
 const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i+j))
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]))
 let i=a.length,j=b.length,notes=[]
 while(i||j){
 if(i&&j&&d[i][j]===d[i-1][j-1]+Number(a[i-1]!==b[j-1])){if(a[i-1]!==b[j-1])notes.push('במקום '+a[i-1]+' נכתב '+b[j-1]);i--;j--}
 else if(i&&d[i][j]===d[i-1][j]+1)notes.push('חסר בתמלול '+a[--i])
 else notes.push('נוסף בתמלול '+b[--j])
 }
 out.textContent=(notes.reverse().join(' · ')||'התמלול תואם לטקסט')+'. השוואת מילים בלי ניקוד. תמלול שגוי אפשרי, ואין כאן הערכת הגייה.'
}
async function mic(){
 if(recording?.state==='recording'){recording.stop();return}
 stop();let v=gen,box=$('#sound'),btn=$('[data-do=mic]');btn.disabled=true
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
 let active=0,quiet=0,gaps=0
 for(let k=0;k+size<=samples.length;k+=size){let sum=0;for(let j=k;j<k+size;j++)sum+=samples[j]**2
 if(Math.sqrt(sum/size)>.02){if(active&&quiet>=10)gaps++;active++;quiet=0}else quiet++}
 box.textContent=active?'קול מעל הסף במשך '+(active*.04).toFixed(1)+' שניות · '+gaps+' הפסקות שקט של כ־0.4 שניות ומעלה. מדד לעוצמת שמע בלבד.':'לא זוהה קול מספיק חזק.'
 }catch{box.textContent='ניתן להאזין. מדידת שמע אינה זמינה.'}finally{ctx?.close()}
 }
 m.start();btn.textContent='עצירה';box.textContent='מקליטים…';setTimeout(()=>{if(m.state==='recording')m.stop()},15000)
 }catch{stop();box.textContent='הקלטה לא זמינה. אפשר להמשיך בלעדיה.'}finally{btn.disabled=false}
}
function recognize(){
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
 show('progress','<div class="box"><h1>ההתקדמות במסע</h1><h2>הצעה אישית לתרגול</h2><div class="note">'+(r?'כדאי לנסות שוב את '+levels[r.g].name+'. נעזרתם ב־'+r.rows.filter(x=>x.help).length+' מתוך '+r.rows.length+' משימות. '+B('לתרגול','start:'+r.g):'נדרשות שש משימות שנוסו בשלושה פריטים שונים לפחות באותו שלב. בינתיים בחרו שלב במפה.')+'</div><details><summary>איך ההמלצה נבחרת?</summary>מודל בייסיאני פשוט לומד מסימוני ההורה. הוא מתחיל במשקל שווה להצלחה ולעזרה ומפחית את משקל הנתונים בחצי כל 30 יום. מבין התחומים עם מספיק נתונים מוצע התחום עם ההסתברות הגבוהה ביותר לעזרה. דילוגים אינם נכללים. השוואה זו תלויה במשימות שנבחרו ואינה אבחון.</details>'+charts(data.rows,false)+'<br>'+charts(data.rows,true)+'<p>התקופה האחרונה עדיין בעיצומה. הדוח כולל רק את עולם המסע.</p>'+B('הדפסה','print')+'</div>')
}
function clinic(){
 const rows=preview||data.rows
 show('clinic',`<div class="box"><h1>שולחן הקלינאית</h1><p>${preview?'דוח חיצוני לצפייה זמנית בלבד':'נתוני המסע הפעיל'} · ${rows.length} סימונים</p>
 <div class="grid">${levels.map((l,g)=>{let a=by(g,rows),last=new Map(a.map(r=>[r.i,r])),weak=[...last.values()].filter(r=>r.help)
 return '<article><b>'+l.name+'</b><span>עצמאיות '+a.filter(r=>!r.help).length+' · עם עזרה '+a.filter(r=>r.help).length+'</span><small>עזרה בניסיון האחרון בפריט</small>'+(weak.map(r=>l.words[r.i]).join(' · ')||'אין פריטים מסומנים')+'</article>'}).join('')}</div>
 ${charts(rows,false)}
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
 if(!res.ok)throw Error(res.status===409?'קיימת גרסה אחרת. השמירה נעצרה. הורידו דוח לפני טעינה מחדש.':res.status===404?'החשבון לא נמצא או שהשרת לא זמין.':'הפעולה לא הושלמה. בדקו את חיבור השרת.')
 return res.json()
}
async function push(a,source){
 const iv=random(12)
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc(String(a.rev+1))},a.key,enc(JSON.stringify(source)))
 const response=await api(a,'put',b64(new Uint8Array([...iv,...new Uint8Array(ciphertext)])))
 a.rev=response.rev;a.dirty=false
}
async function pull(a){
 const obj=await api(a,'get'),blob=bytes(obj.payload)
 const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:blob.slice(0,12),additionalData:enc(String(obj.rev))},a.key,blob.slice(12))
 const x=clean(JSON.parse(new TextDecoder().decode(plain)));data=x;a.rev=obj.rev;a.dirty=false;account=a
}
function accountPage(){
 show('account',`<div class="box"><h1>חשבון המסע</h1><p>גרסת ניסוי פרטית. השתמשו בנתוני דמה. לכל ילד חשבון נפרד. הסנכרון ידני וכולל את המסע ומפגשי השפה, ללא קול, תמלול או שמות.</p>
 ${account?`<div class="note">גרסה ${account.rev} · ${account.dirty?'יש שינויים שטרם סונכרנו':'אין שינויים מקומיים בחשבון'}</div><p>לאחר תרגול שמרו במכשיר הזה. במכשיר השני טענו מהשרת. חיבור החשבון מסתיים ברענון או ביציאה.</p><div class="row">${B('שמירה מוצפנת בשרת','push','primary')}${B('טעינה מהשרת','pull')}${B('יציאה לחשבון המקומי','logout')}${B('מחיקת החשבון מהשרת','delete','danger')}</div>`:
 `<div class="note">הגישה באמצעות מפתח אישי. כל מי שמחזיק במפתח יכול לקרוא, לשנות או למחוק את החשבון. שמרו במנהל סיסמאות. אין שחזור מפתח.</div>
 <label>מפתח חשבון<input type="password" id="secret" autocomplete="off" dir="ltr"></label>${B('כניסה לחשבון קיים','login','primary')}<hr>
 <p>יצירת חשבון תעתיק את תוצאות המסע המקומי לשרת מוצפן. המקור המקומי יישאר במכשיר ללא הצפנה. בחיבור ממכשיר אחר נדרש גם חשבון הבעלים של סביבת התצוגה.</p>
 ${B('יצירת מפתח חדש','generate')}<div id="generated"></div><hr>${B('מחיקת המסע המקומי','reset','danger')}`}
 </div>`)
}
window.addEventListener('beforeunload',e=>{if(account?.dirty||busy){e.preventDefault();e.returnValue=''}})
window.addEventListener('pagehide',stop)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-do]');if(!el||busy)return
 const [action,arg]=el.dataset.do.split(':');notice('')
 if(!['clinic','print','exportPlan','exportReport'].includes(action))preview=null
 try{
 switch(action){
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
 case 'map':return map()
 case 'progress':return progress()
 case 'clinic':return clinic()
 case 'account':return accountPage()
 case 'tip':tip=(tip+1)%tips.length;$('#tip').textContent=tips[tip];return
 case 'start':return start(+arg)
 case 'play':return play()
 case 'hint':$('#help').textContent=levels[data.run.g].hint;return
 case 'mark':return mark(+arg)
 case 'mic':return mic()
 case 'recognize':return recognize()
 case 'compare':return textAnalysis()
 case 'say':{const v=window.speechSynthesis?.getVoices().find(v=>v.localService&&/^he/i.test(v.lang));if(!v)return notice('אין קול עברי מקומי במכשיר. אפשר להקריא יחד.');let u=new SpeechSynthesisUtterance(target());u.lang=v.lang;u.voice=v;u.rate=.8;window.speechSynthesis.speak(u);return}
 case 'print':return window.print()
 case 'closeReport':return clinic()
 case 'exportReport':return file('journey-report',data.rows.map(r=>{let d=new Date(r.time);d.setHours(0,0,0,0);return {...r,time:+d}}))
 case 'exportPlan':return file('journey-plan',selection())
 case 'clearPlan':case 'setPlan':data.plan=action==='setPlan'?selection():null;save();return map()
 case 'reset':if(confirm('למחוק את המסע המקומי של הפרופיל הזה?')){localStorage.removeItem(storage);data=empty();map()}return
 case 'generate':$('#generated').innerHTML='<code class="note">'+hex(random(32))+'</code><label><input type="checkbox" id="ack"> שמרתי את המפתח ומאשר העלאת נתוני הדמה המוצפנים</label>'+B('פתיחת חשבון','register','primary');return
 }
 busy=true;el.disabled=true
 if(action==='register'){
 if(!$('#ack').checked)return notice('יש לשמור את המפתח ולאשר במפורש.')
 const a=await keys($('code').textContent);await push(a,data);account=a
 }else if(action==='login'){await pull(await keys($('#secret').value.trim()))}
 else if(action==='push')await push(account,data)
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
if(location.hash==='#/language')language();else map()
