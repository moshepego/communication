const http=require('http'),fs=require('fs'),path=require('path');
const { chromium } = require('playwright');
// Smoke test of the shared program with a stand-in for the AI (no key, no network).
// Needs Node.js and Playwright with Chromium:  npm i -D playwright && npx playwright install chromium
// Run from the repository root:  node tests/smoke.js      (screenshots go to tests/shots/, not committed)
const ROOT=path.resolve(__dirname,'..'),SH=__dirname+'/shots/';const PORT=8133;fs.mkdirSync(SH,{recursive:true});
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(d)})}).listen(PORT);
const MOCK=`(()=>{
 window.__calls=[];window.__imgs=0;
 const R=[
  ['בתמונה דף מספר',{title:'הַסֻּכָּה',text:'בָּנִינוּ סֻכָּה גְּדוֹלָה. אַבָּא תָּלָה קִשּׁוּטִים.',hard:[{w:'קִשּׁוּטִים',m:'דְּבָרִים יָפִים שֶׁתּוֹלִים'}],questions:[{q:'מָה בָּנוּ?',options:['סֻכָּה','בַּיִת','גַּג'],answer:0}],unclear:''}],
  ['דף ממחברת',{words:[{g:'שלומ',w:'שלום',ok:false,type:'אות סופית'},{g:'ספר',w:'ספר',ok:true,type:''},{g:'כיסא',w:'כסא',ok:false,type:'אות חסרה או מיותרת'}],summary:'רוב המילים נכונות.',tip:'לתרגל אותיות סופיות.',unclear:''}],
  ['תמונות, לפי הסדר',{title:'המטבח שלנו',items:[{i:0,w:'תַּפּוּחַ',ok:true},{i:1,w:'כּוֹס',ok:true},{i:2,w:'אִישׁ',ok:false},{i:3,w:'כַּדּוּר',ok:true}]}],
  ['תיאר אותה במילים שלו',{mentioned:['תפוח אדום'],missed:['מָה יֵשׁ לְמַעְלָה?'],model:'יֵשׁ תַּפּוּחַ אָדֹם וְגָדוֹל.',words:['עָלֶה'],praise:'יפה שראית את הצבע!',tip:'לשאול על הגודל'}],
  ['עדכן את הפרופיל',{strengths:'זוכר סיפורים',goals:'צליל ס במילים',interests:'רכבות',helps:'הפסקות קצרות',why:'הוספתי מטרה לפי ההיגוי.'}],
  ['למד היום בחדר',{title:'בראשית',words:[{w:'בְּרֵאשִׁית',m:'בַּהַתְחָלָה',aram:false},{w:'אִתְּמַר',m:'נֶאֱמַר',aram:true}],questions:[{q:'מָה בָּרָא?',options:['שָׁמַיִם וָאָרֶץ','יָם','הָר'],answer:0}],note:''}],
  ['social story',{title:'מְחַכִּים בַּתּוֹר',pages:[{text:'לִפְעָמִים אֲנִי מְחַכֶּה בַּתּוֹר.',e:'⏳'},{text:'אֲנִי יָכוֹל לִנְשֹׁם לְאַט.',e:'🌬️'},{text:'בַּסּוֹף מַגִּיעַ הַתּוֹר שֶׁלִּי.',e:'😀'}]}],
  ['חוברת שבועית',{passageTitle:'בַּגַּן',passage:'דָּנִי בַּגַּן. הוּא רָץ.',questions:[{q:'אֵיפֹה דָּנִי?',options:['בַּגַּן','בַּבַּיִת','בַּיָּם'],answer:0}],soundName:'ס',words:[{w:'סוּס',e:'🐴'},{w:'סַל',e:'🧺'},{w:'כּוֹס',e:'👩'}],tip:'לקרוא יחד כל ערב.'}],
  ['בנה תוכנית לאימון',{focus:'היום מתמקדים בצליל ס.',blocks:[{area:'artic',mode:'',sound:'s',level:3,why:'הצליל העיקרי'},{area:'listen',mode:'pick',sound:'',level:0,why:'שמיעה'}]}],
  ['סכם להורה אימון',{text:'אימון טוב! הצליח לעלות שלב.'}],
  ['סכם להורה שיחה',{praise:'דיבר במשפטים ארוכים!',tip:'לשאול למה'}],
  ['משוחח בקול',{reply:'שָׁלוֹם! אֲנִי דֻּבִּי. מָה עָשִׂיתָ הַיּוֹם?',note:''}],
  ['סדר אותו לסיפור שלם',{title:'הַכֶּלֶב וְהַכַּדּוּר',text:'הָיָה כֶּלֶב. הוּא מָצָא כַּדּוּר. הוּא שָׂמַח.',pages:[{text:'הָיָה כֶּלֶב.',e:'🐶'},{text:'הוּא מָצָא כַּדּוּר.',e:'⚽'}],questions:[{q:'מָה מָצָא?',options:['כַּדּוּר','עֶצֶם','בַּיִת'],answer:0}]}],
  ['בונה סיפור ביחד',{text:'הָיָה פַּעַם כֶּלֶב קָטָן.',ask:'מָה הוּא מָצָא?'}],
  ['קרא בקול קטע',{pattern:'מילים עם שווא',tip:'לקרוא לאט'}],
  ['שואלים על ההתקדמות',{answer:'כן, המהירות עלתה מ־18 ל־33.',metric:'read_speed',also:'כדאי לבדוק דיוק'}],
  ['לוח תקשורת תומכת',{title:'בסוכה',cells:[{t:'סוכה',e:'🛖'},{t:'אוכל',e:'🍽️'},{t:'אישה',e:'👩'}]}],
  ['לחלק את הילדים בכיתה',{groups:[{title:'קריאה',kids:['ילד 1'],focus:'שטף',activity:'קריאה בזוגות'},{title:'דיבור',kids:['ילד 2'],focus:'ס',activity:'משחק'}],note:'ילד 2 לא תרגל השבוע'}]
 ];
 const pick=input=>{for(const [k,v] of R)if(input.includes(k))return JSON.parse(JSON.stringify(v));return {ok:true}};
 const sample=async(input,o)=>{window.__calls.push(input);if(o&&o.images)window.__imgs+=o.images.length;await new Promise(r=>setTimeout(r,60));return {text:'\`\`\`json\\n'+JSON.stringify(pick(input))+'\\n\`\`\`'}};
 sample.json=async input=>{window.__calls.push(input);await new Promise(r=>setTimeout(r,60));return pick(input)};
 sample.limits=async()=>({images:true});
 window.claude={use:async n=>n==='sample'?sample:null};
})();`;
const dk=o=>{const d=new Date();d.setDate(d.getDate()-o);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const IMG=__dirname+'/apple.jpg';
const fails=[];const expect=(ok,what)=>{if(!ok)fails.push(what)};
(async()=>{
  const b=await chromium.launch();const errs=[];
  const ctx=await b.newContext({viewport:{width:1280,height:900}});await ctx.addInitScript(MOCK);
  const p=await ctx.newPage();p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>m.type()==='error'&&errs.push('CE '+m.text().slice(0,200)));
  const pages=[];ctx.on('page',x=>pages.push(x));
  const U='http://localhost:'+PORT+'/';
  await p.goto(U);await p.waitForTimeout(1500);
  const cur=await p.evaluate(()=>R.cur);
  await p.evaluate(({cur,days})=>{
    const sp=JSON.parse(localStorage.getItem('mb-v1')),rd=JSON.parse(localStorage.getItem('kk-v2'));const s=sp.kids[cur].st,r=rd.kids[cur].st;
    s.sess=[];for(let i=0;i<14;i++)s.sess.push({d:days[40-i*3],ts:0,a:i%2?'listen':'words',k:'',l:'x',c:5,t:10,p:i<7?55+i*2:70+i*2,hw:''});
    s.artic={s:{lvl:3,h:[{d:days[5],l:3,p:80}]}};
    r.flu={p1:[{d:days[30],w:18,a:90,s:95},{d:days[20],w:22,a:92,s:96},{d:days[10],w:26,a:94,s:97},{d:days[4],w:33,a:96,s:98}]};
    r.days={};[30,20,10,4].forEach(o=>r.days[days[o]]=12);r.stars=48;
    localStorage.setItem('mb-v1',JSON.stringify(sp));localStorage.setItem('kk-v2',JSON.stringify(rd));
  },{cur,days:[...Array(60)].map((_,i)=>dk(i))});
  await p.reload();await p.waitForTimeout(2000);
  await p.screenshot({path:SH+'t3-home.png',fullPage:true});
  console.log('home groups:',await p.$$eval('.tgh',x=>x.map(e=>e.textContent)),'tools',await p.locator('.tools4 .tool').count());
  expect(await p.locator('.tools4 .tool').count()===21,'21 tools on the home page');
  const go=async h=>{await p.goto(U+'#/ai/'+h);await p.waitForTimeout(350)};
  const choose=async(sel)=>{const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click(sel)]);await fc.setFiles([IMG]);await p.waitForTimeout(500)};
  // 8 profile first
  await go('profile');await p.fill('.pfg textarea[data-k=interests]','רכבות וקוביות');await p.click('#pfSave');
  await p.click('#pfAI');await p.waitForTimeout(400);console.log('profile suggestion fields',await p.locator('#pfN .field').count());await p.click('#pfOk');await p.waitForTimeout(200);
  console.log('profile saved goals:',await p.evaluate(()=>xk().prof.goals),'| profLine:',await p.evaluate(()=>profLine().slice(0,80)));
  // 1 page photo
  await go('photo');await choose('#phPick');console.log('thumbs',await p.locator('#phTh .th').count());
  await p.click('#phGo');await p.waitForTimeout(500);console.log('page text:',await p.inputValue('#pgX'),'| imgs sent',await p.evaluate(()=>window.__imgs),'| profile in prompt',await p.evaluate(()=>__calls[__calls.length-1].includes('רכבות')));
  expect(await p.evaluate(()=>window.__imgs)===1,'the photo reaches the AI');expect(await p.evaluate(()=>__calls[__calls.length-1].includes('רכבות')),'the profile is in the request');
  await p.screenshot({path:SH+'t3-photo-page.png',fullPage:true});
  await p.click('text=לקרוא עם המלווה');await p.waitForTimeout(400);console.log('companion src:',await p.locator('#cmT').innerText());
  // 7 companion (manual: no mic in mock)
  await p.click('#cmGo');await p.waitForTimeout(1200);await p.click('#cmW .cw >> nth=2');await p.click('#cmStop');await p.waitForTimeout(300);
  console.log('companion result:',await p.$$eval('#cmOut .tile b',x=>x.map(e=>e.textContent)));
  await p.click('text=המבוגר מאשר');await p.waitForTimeout(300);
  console.log('reading saved custom:',await p.evaluate(()=>{const s=W.read.api.series();return JSON.stringify(s.flu.map(f=>[f.title,f.recs.length]))}));
  expect(await p.evaluate(()=>W.read.api.series().flu.some(f=>f.title==='טקסט משלכם'&&f.recs.length===1)),'the reading is saved');
  await p.click('text=מה כדאי לתרגל');await p.waitForTimeout(300);console.log('comp AI:',await p.locator('#cmF p').first().innerText());
  await p.screenshot({path:SH+'t3-companion.png',fullPage:true});
  console.log('align test:',await p.evaluate(()=>{const P='אבא בא הביתה מהעבודה ושמח מאוד'.split(' ').map(plainW);return JSON.stringify(alignRead(P,'אבא בה הביתה ושמח'.split(' ').map(plainW)))}));
  expect(await p.evaluate(()=>JSON.stringify(alignRead('אבא בא הביתה מהעבודה ושמח מאוד'.split(' ').map(plainW),'אבא בה הביתה ושמח'.split(' ').map(plainW))))==='[0,1,0,2,0,-1]','reading alignment');
  // 2 notebook
  await go('photo');await p.click('#phM button[data-v=notebook]');await p.waitForTimeout(200);await choose('#phPick');await p.click('#phGo');await p.waitForTimeout(500);
  console.log('notebook rows',await p.locator('#nbT tbody tr').count());await p.click('text=לשמור את הטעויות');await p.waitForTimeout(300);
  console.log('spelling now:',await p.evaluate(()=>JSON.stringify(W.read.api.series().spelling.map(s=>[s.type,s.count]))));
  expect(await p.evaluate(()=>W.read.api.series().spelling.length)>=2,'notebook mistakes are saved');
  // 3 things
  await p.click('#phM button[data-v=things]');await p.waitForTimeout(200);
  {const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#phPick')]);await fc.setFiles([IMG,IMG,IMG,IMG]);await p.waitForTimeout(800)}
  await p.click('#phGo');await p.waitForTimeout(500);console.log('things cards',await p.locator('#thG .pw').count());
  expect(await p.locator('#thG .pw').count()===3,'a photo with a person is left out');
  await p.screenshot({path:SH+'t3-things.png',fullPage:true});
  await p.click('text=לשמור את הסט');await p.waitForTimeout(200);console.log('lib sets',await p.locator('#plL .pi').count());
  await p.click('#thA >> text=מה זה?');await p.waitForTimeout(900);const sf=p.frameLocator('iframe[title="מדברים בקלות"]');
  console.log('speak photo card img:',await sf.locator('.pcard img.phimg').count(),await sf.locator('.pcard .word').innerText().catch(()=>'?'));
  await p.screenshot({path:SH+'t3-photocard.png'});
  await go('photo');await p.locator('#plL button', {hasText:'איפה'}).first().click();await p.waitForTimeout(1200);console.log('find opts imgs:',await sf.locator('.opt img').count(),await sf.locator('.q').innerText().catch(()=>'?'));
  // 4 describe
  await go('photo');await p.click('#phM button[data-v=describe]');await p.waitForTimeout(200);await choose('#phPick');await p.fill('#phSaid','יש תפוח אדום גדול');await p.click('#phGo');await p.waitForTimeout(500);
  console.log('describe praise:',await p.locator('#dsP').innerText());
  // 13 cheder
  await go('cheder');await p.fill('#chX','בְּרֵאשִׁית בָּרָא אֱלֹקִים אֵת הַשָּׁמַיִם וְאֵת הָאָרֶץ');await p.click('#chGo');await p.waitForTimeout(400);
  console.log('cheder cards',await p.locator('#chW .wcard').count(),'aram',await p.locator('.tagA').count());await p.click('#chW .wcard >> nth=0');
  await p.screenshot({path:SH+'t3-cheder.png',fullPage:true});
  // 11 social
  await go('social');await p.click('#soC .chip >> nth=0');await p.click('#soGo');await p.waitForTimeout(400);console.log('social page:',await p.locator('#sbX').innerText());
  await p.click('#sbN');await p.click('text=לשמור בספרייה');await p.waitForTimeout(200);await p.screenshot({path:SH+'t3-social.png',fullPage:true});
  await p.click('text=להדפסה כספרון');await p.waitForTimeout(800);console.log('print window:',pages.length,pages.length?await pages[pages.length-1].title():'');
  // 6 together
  await go('together');await p.click('#tgGo');await p.waitForTimeout(400);await p.fill('#tgIn','הוא מצא כדור');await p.click('#tgAdd');await p.waitForTimeout(400);
  console.log('story so far:',await p.locator('#tgS').innerText());await p.click('#tgFin');await p.waitForTimeout(400);console.log('final story:',await p.locator('#tsT').innerText(),'saved',await p.evaluate(()=>xk().stories.length));
  await p.screenshot({path:SH+'t3-together.png',fullPage:true});
  // 5 friend
  await go('friend');await p.click('#frGo');await p.waitForTimeout(400);await p.fill('#frIn','אני הלכתי לגן ראיתי שני כלב');await p.click('#frSend');await p.waitForTimeout(400);
  console.log('friend msgs',await p.locator('#frLog .msg').count());await p.click('#frEnd');await p.waitForTimeout(400);console.log('friend end:',await p.locator('#feP').innerText());
  await p.screenshot({path:SH+'t3-friend.png',fullPage:true});
  // 9 coach
  await go('coach');await p.click('#coAI');await p.waitForTimeout(400);console.log('coach plan:',await p.$$eval('#coPlan li b',x=>x.map(e=>e.textContent)));
  await p.click('#coGo');await p.waitForTimeout(900);console.log('coach bar:',await p.locator('#coachBar').innerText(),'| today bar hidden',await p.locator('#todayBar').isHidden());
  await p.evaluate(()=>HUB.event('session',{world:'speak',act:'artic',pct:92}));await p.waitForTimeout(200);console.log('after 92%:',await p.locator('#coachBar').innerText());
  expect(await p.evaluate(()=>COACH.next.b.opt.lvl)===4,'coach goes up after success');
  await p.screenshot({path:SH+'t3-coachbar.png'});
  await p.click('#coachBar [data-go]');await p.waitForTimeout(700);await p.evaluate(()=>HUB.event('session',{world:'speak',act:'artic',pct:50}));await p.waitForTimeout(200);console.log('after 50%:',await p.locator('#coachBar').innerText());
  await p.click('#coachBar [data-stop]');await p.waitForTimeout(600);console.log('coach summary rows',await p.locator('#ceT tr').count(),await p.locator('#ceAI').innerText());
  // 10 ask
  await go('ask');await p.click('#akC .chip >> nth=0');await p.waitForTimeout(500);console.log('ask:',await p.locator('#akA').innerText(),'chart',await p.locator('#akCh svg').count());
  await p.screenshot({path:SH+'t3-ask.png',fullPage:true});
  // 12 aac
  await go('aac');await p.click('#aaG .acell >> nth=0');await p.click('#aaG .acell >> nth=1');console.log('strip:',await p.locator('#aaS').innerText());
  await p.fill('#aaNew','בסוכה');await p.click('#aaGo');await p.waitForTimeout(400);console.log('boards',await p.locator('#aaB .chip').count(),'cells',await p.locator('#aaG .acell').count(),'woman replaced:',await p.$$eval('#aaG .acell .e',x=>x.map(e=>e.textContent).join(' ')));
  await p.click('#aaE');await p.waitForTimeout(200);await p.fill('#aaG .at >> nth=0','סוכה גדולה');await p.press('#aaG .at >> nth=0','Tab');await p.click('#aaE');await p.waitForTimeout(200);
  console.log('edited:',await p.locator('#aaG .acell b').first().innerText());await p.screenshot({path:SH+'t3-aac.png',fullPage:true});
  expect(!(await p.$$eval('#aaG .acell .e',x=>x.map(e=>e.textContent).join(' '))).includes('👩'),'no pictures of women on the board');
  // 14 booklet
  await go('booklet');await p.click('#bkGo');await p.waitForTimeout(500);console.log('booklet h2s:',await p.$$eval('#bkPv h2',x=>x.map(e=>e.textContent)));
  await p.screenshot({path:SH+'t3-booklet.png',fullPage:true});
  // 15 class
  await p.evaluate(()=>{addKid({name:'דוד',ava:'🐻'});rosterChanged()});await p.waitForTimeout(800);
  await go('class');console.log('class rows',await p.locator('#clT tr').count());await p.click('#clGo');await p.waitForTimeout(400);
  console.log('groups:',await p.$$eval('#clG .pi .y',x=>x.map(e=>e.textContent)),'names sent?',await p.evaluate(()=>__calls[__calls.length-1].includes('דוד')));
  expect(!(await p.evaluate(()=>__calls[__calls.length-1].includes('דוד'))),'names are not sent to the AI in class mode');
  await p.screenshot({path:SH+'t3-class.png',fullPage:true});
  // AI studio sidebar
  await go('gen');await p.screenshot({path:SH+'t3-studio.png'});
  expect(!errs.length,'page errors: '+errs.join(' | '));
  console.log('ERRORS:',errs.length?errs:'none');
  await b.close();srv.close();
  if(fails.length){console.error('FAILED:\n- '+fails.join('\n- '));process.exit(1)}
  console.log('PASSED');
})().catch(e=>{console.error(e);process.exit(1)});
