// Reading with the narrator, word families, "how does it sound to you?" and the page for the speech therapist.
// Run from the root:  node tests/practice.js      (screenshots go to tests/shots/, not committed)
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),SH=__dirname+'/shots/',PORT=8135;fs.mkdirSync(SH,{recursive:true});
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':'text/html; charset=utf-8'});r.end(e?'':q.url.startsWith('/app')?String(d).replace(/\}\)\(\);\n<\/script>(?![\s\S]*<script)/,'window.INSIDE=c=>eval(c);\n})();\n</script>'):d)})}).listen(PORT);
/* the reading world keeps its code to itself; for the test the server leaves a door (INSIDE) */
const inside=(p,f,a)=>p.evaluate(([f,a])=>INSIDE('('+f+')')(a),[String(f),a]);
const URL0=`http://localhost:${PORT}`,fails=[],ok=(c,w)=>{console.log((c?'ok   ':'FAIL ')+w);if(!c)fails.push(w)};
/* a stand-in Hebrew voice: 25 ms a word. With words=true it reports each word, like some browsers do */
const VOICE=words=>`(()=>{const v={lang:'he-IL',name:'test',localService:true};let q=[],on=null;const S={getVoices:()=>[v],cancel(){q=[];if(on){on.dead=true;on=null}},pause(){},resume(){},speaking:false,addEventListener(){},
 speak(u){q.push(u);if(!on)run()}};window.__said=[];
 function run(){const u=on=q.shift();if(!u)return;__said.push(u.text);setTimeout(()=>{if(u.dead)return;u.onstart&&u.onstart({});const at=[...u.text.matchAll(/[^\\s־]+/g)].map(m=>m.index);let i=0;
  (function step(){if(u.dead)return;if(i>=at.length){on=null;u.onend&&u.onend({});return run()}if(${words}&&u.onboundary)u.onboundary({name:'word',charIndex:at[i]});i++;setTimeout(step,${words?40:300})})()},5)}
 Object.defineProperty(window,'speechSynthesis',{value:S,configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t}})()`;
/* a stand-in microphone: a hum for half a second after it opens */
const MIC=`navigator.mediaDevices.getUserMedia=async()=>{const c=new AudioContext(),d=c.createMediaStreamDestination(),o=c.createOscillator(),g=c.createGain();o.frequency.value=220;g.gain.value=0;g.gain.setValueAtTime(.3,c.currentTime+.4);g.gain.setValueAtTime(0,c.currentTime+.9);o.connect(g).connect(d);o.start();return d.stream}`;
const wide=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']}),errs=[];
  const open=async(url,init)=>{const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>errs.push(e.message));for(const i of [].concat(init||[]))await p.addInitScript(i);await p.goto(URL0+url);await p.waitForTimeout(600);return p};

  const along=async()=>{for(const words of [true,false]){const p=await open('/app/#fluency',VOICE(words));
    await p.click('[data-p=p5]');await inside(p,()=>{S.listen=false});await p.waitForSelector('#ptext');
    await p.click('[data-m=along]');ok(await p.isHidden('#tools')&&await p.isVisible('#along'),'the steps are shown');
    await p.evaluate(()=>{window.__lit=[];new MutationObserver(l=>l.forEach(m=>{const w=m.target;if(w.classList&&w.classList.contains('now')&&__lit[__lit.length-1]!==+w.dataset.i)__lit.push(+w.dataset.i)})).observe(document.querySelector('#ptext'),{subtree:true,attributes:true,attributeFilter:['class']})});
    await p.click('#go');if(words){await p.waitForTimeout(300);await p.screenshot({path:SH+'along.png',fullPage:true})}
    await p.waitForFunction(()=>document.querySelector('#go').textContent.includes('יחד'),null,{timeout:40000});
    const r=await p.evaluate(()=>({n:document.querySelectorAll('#ptext .wd').length,lit:__lit}));const inOrder=r.lit.every((x,i)=>!i||x>r.lit[i-1]);
    ok(inOrder&&r.lit.length>=r.n*(words?1:.7),(words?'voice reports words':'times are estimated')+`: ${r.lit.length} of ${r.n} words lit, in order`);
    if(words){/* inside the page, so a slow computer cannot reach the end of the text first */
      const on=await p.evaluate(()=>new Promise(r=>{const g=document.querySelector('#go');g.click();const t=setInterval(()=>{if(document.querySelector('.wd.now')){clearInterval(t);g.click();r(true)}},10)}));ok(on&&!await p.$('.wd.now')&&(await p.textContent('#go')).includes('יחד'),'stop works');
      await inside(p,()=>{S.flu.p5=[{d:'2026-01-01',w:20,a:90,s:60}]});await p.click('#alS [data-s="3"]');await p.click('#go');await p.waitForTimeout(700);await p.click('#go');await p.waitForSelector('#result .grade, #result .feedback');
      const t=await p.textContent('#result');ok(t.includes('לפני הקריאה עם הקריין: 20'),'before and after are compared');ok(await inside(p,()=>S.flu.p5.slice(-1)[0].al)===1,'the reading is marked as after the narrator');ok(await wide(p),'reading fits a phone')}
    await p.close()}
    /* every passage: the sentences together hold exactly the words on the screen */
    const p=await open('/app/#fluency',VOICE(true));const bad=await inside(p,async()=>{const out=[];for(const x of PASSAGES){FLU_OPEN=x.id;viewFluency(document.querySelector('#main'));document.querySelector('[data-m=along]').click();
      const n=document.querySelectorAll('#ptext .wd').length;let s=0;const keep=narrate;let list;narrate=async(l,o)=>{list=l;return false};document.querySelector('#go').click();await 0;narrate=keep;list.forEach(y=>{if(y.first!==s)s=-1e9;s+=y.n});if(s!==n)out.push(x.id+':'+s+'/'+n);document.querySelector('#go').click()}return out});
    ok(!bad.length,'all passages split into sentences without losing a word '+bad.join(' '));await p.close()};

  const roots=async()=>{const p=await open('/app/#roots',VOICE(true));
    const data=await inside(p,()=>{const bad=[];LONG.forEach(x=>{if(!ROOTS.some(r=>r.r===x.r))bad.push('root '+x.r);if(rootIdx(x.p[x.k],x.r).size!==3)bad.push('letters '+x.p.join('|'));x.p.forEach((t,i)=>{if(i!==x.k&&!PIECE[t])bad.push('piece '+t)});if(rootIdx(x.b,x.r).size!==3)bad.push('short '+x.b)});
      FITS.forEach(([r,s,...w])=>{const R=ROOTS.find(x=>x.r===r);if(s.split('___').length!==2)bad.push(s);if(new Set(w).size!==3)bad.push('twice '+s);w.forEach(x=>{if(!R.w.includes(x))bad.push('not in the family: '+x)})});return bad});
    ok(!data.length,'word families are sound '+data.join(', '));
    const solve=async(mode,times)=>{await p.click(`#seg [data-m=${mode}]`);for(let i=0;i<times;i++){if(i===0)await p.screenshot({path:SH+`roots-${mode}.png`,fullPage:true});
      await inside(p,mode=>{const st=document.querySelector('#stage'),$$=s=>[...st.querySelectorAll(s)];
        if(mode==='fits'){const s=st.querySelector('.paper').textContent,f=FITS.find(f=>s.startsWith(f[1].split('___')[0])&&s.endsWith(f[1].split('___')[1])&&f[2]&&$$('.qopt').some(b=>b.dataset.a===f[2]));$$('.qopt').find(b=>b.dataset.a===f[2]).click();return}
        if(mode==='apart'){const w=$$('.rl').map(b=>b.textContent).join(''),x=LONG.find(x=>x.p.join('')===w);let at=0;x.p.forEach((t,i)=>clusters(t).forEach(()=>{if(i!==x.k)st.querySelectorAll('.rl')[at].click();at++}));st.querySelector('#chk').click();return}
        const m=st.querySelector('#bM').firstChild.textContent.trim(),b=st.querySelector('p b').textContent,x=LONG.find(x=>x.m===m&&x.b===b);x.p.forEach(t=>[...st.querySelectorAll('#bT button')].find(q=>q.textContent===t).click());st.querySelector('#chk').click()},mode);
      if(!await p.$('#fb.ok')){ok(false,mode+' item '+i+': '+await p.textContent('#stage'));return}if(i===0)await p.screenshot({path:SH+`roots-${mode}-done.png`,fullPage:true});await p.click('#stage .btn.lg')}ok(true,mode+': '+times+' solved')};
    await solve('apart',27);await solve('build',27);await solve('fits',28);ok(await wide(p),'word families fit a phone');
    /* a wrong piece gets an explanation */
    await p.click('#seg [data-m=build]');await inside(p,()=>{const x=[...document.querySelectorAll('#bT button')].find(q=>PIECE[q.textContent]&&!LONG.some(l=>l.m===document.querySelector('#bM').firstChild.textContent.trim()&&l.p.includes(q.textContent)));x.click();document.querySelector('#chk').click()});
    ok(/bad/.test(await p.getAttribute('#fb','class')),'a wrong piece is explained: '+await p.textContent('#fb'));await p.close()};

  const hear=async mic=>{const p=await open('/speech/#artic',mic?[VOICE(true),MIC]:[VOICE(true),`navigator.mediaDevices.getUserMedia=async()=>{throw 0}`]);await p.click('.sb');await p.waitForSelector('#hGo');if(mic)await p.screenshot({path:SH+'hear-door.png',fullPage:true});await p.click('#hGo');
    for(let i=0;i<6;i++){await p.waitForSelector('#hR:not([disabled])');await p.click('#hR');await p.waitForSelector('#hK [data-k]',{timeout:15000});if(!i&&mic){ok(await p.isVisible('#hM'),'the recording can be heard again');await p.screenshot({path:SH+'hear.png',fullPage:true})}
      await p.click(`#hK [data-k="${i<2?2:0}"]`);await p.click('#hA [data-p="1"]');await p.waitForFunction(i=>document.querySelector('#again')||document.querySelector('#pTxt').textContent.startsWith(String(i+2)),i,{timeout:6000})}
    await p.waitForSelector('#again');await p.waitForTimeout(300);const r=await p.evaluate(()=>({h:Object.values(JSON.parse(localStorage.getItem('mb-v1')).kids)[0].st.x.hear,t:document.querySelector('#stage').textContent}));
    ok(r.h.length===1&&r.h[0].n===6&&r.h[0].same===4&&r.t.includes('4 מתוך 6'),(mic?'with':'without')+' a microphone: the child judged like the adult 4 of 6');ok(await wide(p),'fits a phone');await p.close()};

  const page=async()=>{const p=await open('/',VOICE(true));
    await p.waitForFunction(()=>W.speak.api&&W.speak.api.catalog);await p.waitForTimeout(500);
    await p.evaluate(()=>{const ids=W.speak.api.catalog().sounds.map(s=>s.id),s=JSON.parse(localStorage.getItem('mb-v1')),d=pgAgo(0);const k=Object.assign(s.kids[s.cur].st,{stats:{},errs:[]});
      k.probe={d,r:Object.fromEntries(ids.map((s,i)=>[s,i<4?[1,1,1]:i<7?[0,1,0]:i<8?[1,null,1]:[null,null,null]]))};k.artic={[ids[4]]:{lvl:4,h:[{d,l:3,p:60},{d,l:3,p:85},{d,l:4,p:90}]},[ids[5]]:{lvl:6,h:[{d,l:6,p:85},{d,l:6,p:90}]}};
      k.x={hear:[{d,s:ids[4],l:3,n:6,same:5}]};k.sess=[...Array(8)].map((_,i)=>({d,ts:1,a:i%2?'artic':'listen',k:'',l:'x',c:6,t:10,p:60+i*3,hw:''}));window.__keep=JSON.stringify(s);
      window.addEventListener('pagehide',()=>localStorage.setItem('mb-v1',__keep));localStorage.setItem('mb-v1',__keep);location.hash='#/ai/page'});await p.reload();
    await p.waitForSelector('#pgV .sm');const st=await p.$$eval('#pgV .sm',x=>x.map(e=>e.className.replace('sm ','')));
    ok(st.slice(0,4).every(x=>x==='ok')&&st[4]==='on'&&st[5]==='ok'&&st[6]==='no'&&st[7]==='ok'&&st[8]==='un','the map: '+st.join(' '));
    await p.fill('#pgN','<b>שאלה</b> על הצליל');const t=await p.textContent('#pgV');ok(t.includes('<b>שאלה</b>')&&t.includes('5 מתוך 6')&&t.includes('8 תרגולים'),'the page tells what was practised');await p.screenshot({path:SH+'slp.png',fullPage:true});ok(await wide(p),'fits a phone');
    await p.evaluate(()=>{document.body.style.letterSpacing='.12em'});await p.waitForTimeout(100);ok(await wide(p),'and with a wider font');await p.evaluate(()=>{document.body.style.letterSpacing=''});
    const txt=await p.evaluate(()=>pageText(pageData(28)));ok(txt.split('\n').length>20&&!/undefined|NaN|null/.test(txt+t),'as plain text too');
    const [w]=await Promise.all([p.context().waitForEvent('page'),p.click('#pgP')]);await w.waitForSelector('.slp');await w.setViewportSize({width:718,height:1000});const pdf=await w.pdf({format:'A4',path:SH+'slp.pdf',preferCSSPageSize:true});
    ok((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length===1,'one printed page');await w.close();
    /* a new child: nothing breaks */
    await p.evaluate(()=>{addKid({name:'חדש',ava:'🐻'});rosterChanged()});await p.waitForTimeout(600);await p.evaluate(()=>{location.hash='#/home'});await p.waitForTimeout(200);await p.evaluate(()=>{location.hash='#/ai/page'});await p.waitForSelector('#pgV .slp');await p.close()};

  await Promise.all([along(),roots(),hear(true),hear(false),page()]);ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();srv.close();
  if(fails.length){console.error('FAILED:\n- '+fails.join('\n- '));process.exit(1)}console.log('PASSED');
})().catch(e=>{console.error(e);process.exit(1)});
