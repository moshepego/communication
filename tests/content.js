// The practice lists themselves, the order in which a child meets them, and the clean practice screen on a phone.
// Run from the root:  node tests/content.js      (screenshots go to tests/shots/, not committed)
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),SH=__dirname+'/shots/',PORT=8137;fs.mkdirSync(SH,{recursive:true});
const DOOR={'/speech/':['KEEP.push(',"window.INSIDE=s=>eval(s);KEEP.push("],'/app/':['PASSAGES.forEach(p=>p.q=',"window.INSIDE=s=>eval(s);PASSAGES.forEach(p=>p.q="]};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];let p=path.join(ROOT,decodeURIComponent(u));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':'text/html; charset=utf-8'});r.end(e?'':DOOR[u]?String(d).replace(DOOR[u][0],()=>DOOR[u][1]):d)})}).listen(PORT);
const fails=[],ok=(c,w)=>{console.log((c?'ok   ':'FAIL ')+w);if(!c)fails.push(w)};
const inside=(p,f,a)=>p.evaluate(([f,a])=>INSIDE('('+f+')')(a),[String(f),a]);
/* a letter in the middle of a word with no vowel sign of its own, and not a silent one: almost always a forgotten sign */
const bare=t=>(String(t).match(/[\u05b0-\u05c7א-ת]+/g)||[]).filter(w=>{const L=w.match(/[א-ת][\u05b0-\u05c7]*/g)||[];if(L.length<2)return false;
  return L.some((x,i)=>{if(i===L.length-1)return false;const v=/[\u05b0-\u05bb\u05c7]/.test(x),c=x[0],n=L[i+1]||'';if(v)return false;if(c==='ו'&&/\u05bc/.test(x))return false;if('אי'.includes(c)&&i)return false;return !/^ו[\u05b9\u05bc]/.test(n)&&n!=='וּ'})&&!/^(יְהוָה|יְהֹוָה|יִשָּׂשכָר)/.test(w)});
const BADEMOJI=/[\u{1F467}\u{1F469}\u{1F475}\u{1F470}\u{1F478}\u{1F483}\u{1F930}\u{1F931}\u{1F9D5}\u{1F46D}\u{1F46B}\u{1F46A}\u{1F936}]|\u2640/u;
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async url=>{const p=await(await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'})).newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${PORT}`+url);await p.waitForTimeout(500);return p};
  const speech=async()=>{const p=await open('/speech/');
    const D=await inside(p,()=>({PAIRS,VOCAB,CATS,THINGS,STORIES,SEQS,PLURAL,SITS,SAYS,ONSET,FSENT,QUESTIONS,RIDDLES,OPP,SYN,WH,ORDER,TENSE,PREP,POSS,ROLES,KEEP}));
    const MIN={VOCAB:95,CATS:15,THINGS:28,PAIRS:21,STORIES:15,SEQS:24,PLURAL:32,SITS:20,SAYS:20,ONSET:20,FSENT:20,QUESTIONS:15,RIDDLES:30,OPP:30,SYN:22,WH:17,ORDER:40,TENSE:22,POSS:20,ROLES:9,KEEP:38};
    const few=Object.entries(MIN).filter(([k,n])=>D[k].length<n).map(([k])=>k+' '+D[k].length);ok(!few.length,'enough items in every list '+few.join(', '));
    const words=[...new Set(bare(JSON.stringify(D).replace(/"[a-z]+"/g,' ')))];ok(!words.length,'every word has its vowel signs '+words.join(' '));
    ok(!BADEMOJI.test(JSON.stringify(D)),'pictures keep to the rules');
    const bad=[],uniq=(k,l)=>{if(new Set(l).size!==l.length)bad.push(k+' '+l.filter((x,i)=>l.indexOf(x)!==i).join(' '))};
    for(const k of ['VOCAB','PLURAL','SITS','SAYS','TENSE','POSS','KEEP','OPP'])uniq(k,D[k].map(x=>x[0]));for(const k of ['ONSET','FSENT','QUESTIONS','ORDER'])uniq(k,D[k]);uniq('RIDDLES',D.RIDDLES.map(x=>x[1]));uniq('WH',D.WH.map(x=>x[1]));for(const k of ['STORIES','SEQS'])uniq(k,D[k].map(x=>x.id));
    D.STORIES.forEach(s=>{if(s.q.length!==4)bad.push(s.t);s.q.forEach(q=>{uniq(s.t,q[1].map(a=>a[1]));uniq(s.t+' '+q[0],q[1].map(a=>a[0]))})});D.WH.forEach(w=>{if(w[2].length<3)bad.push(w[1]);w[2].forEach(q=>{if(q.length<4)bad.push(q[0]);uniq(q[0],q.slice(1))})});
    [...D.TENSE,...D.POSS].forEach(t=>uniq(t[0],t.slice(1)));D.TENSE.forEach(t=>{if(t[0].split('___').length!==2)bad.push(t[0])});D.RIDDLES.forEach(r=>{if(r[2].length!==3)bad.push(r[1]);if(r[2].some(c=>c.includes(r[1])))bad.push('clue gives away '+r[1])});
    D.SAYS.forEach(s=>{if(s[1].length!==3)bad.push(s[0]);uniq(s[0],s[1])});D.SITS.forEach(s=>{if(!s[1].length||s[1].some(e=>!'😊😢😠😨😲'.includes(e)))bad.push(s[0])});D.PREP.forEach(x=>{if(x.length!==6||x[5].length<3)bad.push(x[0])});
    D.SEQS.forEach(s=>{if(s.s.length<3||s.s.length>5)bad.push(s.t);uniq(s.t,s.s.map(x=>x[0]))});D.ORDER.forEach(s=>{const n=s.split(' ').length;if(n<3||n>6)bad.push(s);uniq(s,s.split(' '))});ok(!bad.length,'the items are sound '+bad.join(' | '));
    /* the order: nothing twice until all were met, and a mistake comes back at once */
    const o=await inside(p,()=>{const out=[];for(let d=0;d<3;d++)freshList('t',ORDER).slice(0,8).forEach(x=>{used('t',x);out.push(x)});const rest=ORDER.length-new Set(out).size;while(freshList('t',ORDER).some(x=>!seenOf('t')[itemId(x)]))used('t',freshList('t',ORDER)[0]);used('t',ORDER[3],false);return {n:new Set(out).size,rest,back:freshList('t',ORDER)[0]===ORDER[3],ids:[VOCAB,WH,SITS,SAYS,RIDDLES,STORIES,SEQS,ROLES,PLURAL,TENSE,POSS].every(l=>new Set(l.map(itemId)).size===l.length)}});
    ok(o.n===24&&o.back&&o.ids,'three sessions of eight bring 24 different items, and a mistake comes back first');
    await p.close()};
  /* the order as a child meets it, through the real screens */
  const met=async()=>{const p=await open('/speech/');const seen=[];
    for(let d=0;d<3;d++){await inside(p,()=>startSession('social',{mode:'say',n:6}));for(let i=0;i<6;i++){await p.waitForFunction(i=>(document.querySelector('#pTxt')||{}).textContent===`${i+1} מתוך 6`,i,{timeout:8000});
      const t=await inside(p,()=>{const s=SAYS.find(s=>document.querySelector('#stage').textContent.includes(s[0]));[...document.querySelectorAll('.opt')].find(b=>b.textContent.includes(s[1][0])).click();return s[0]});seen.push(t);await p.evaluate(()=>{const n=[...document.querySelectorAll('#stage .btn')].find(b=>/הבא|המשך|הלאה/.test(b.textContent));if(n)n.click()})}
      await p.waitForSelector('#again',{timeout:8000})}
    ok(new Set(seen).size===18,`three sessions of "what do we say" bring ${new Set(seen).size} different questions of 18`);await p.close()};
  const reading=async()=>{const p=await open('/app/');const L=await inside(p,()=>PASSAGES.filter(x=>!x.grp).map(x=>({id:x.id,title:x.title,lvl:x.lvl,text:x.text,q:x.q||[]})));
    const bad=[];L.forEach(x=>{if(x.q.length<2)bad.push(x.title+': no questions');x.q.forEach(q=>{if(new Set(q.o).size!==3)bad.push(q.t)})});ok(L.length>=20&&!bad.length,L.length+' passages, each with questions '+bad.join(' | '));
    const w=[...new Set(bare(JSON.stringify(L.map(x=>[x.text,x.q.map(q=>[q.t,q.o])])).replace(/"/g,' ')))];ok(!w.length,'every word has its vowel signs '+w.join(' '));
    const wc=l=>{const a=L.filter(x=>x.lvl===l).map(x=>x.text.split(/\s+/).length);return a.reduce((x,y)=>x+y,0)/a.length},A=[1,2,3,4,5].map(wc);ok(A.every((x,i)=>!i||x>A[i-1]),'the passages grow with the level: '+A.map(Math.round).join(', ')+' words');await p.close()};
  /* on a phone: during an exercise the menus are away, the adult's buttons are on the screen, and the way back works */
  const phone=async()=>{const p=await open('/');await p.waitForFunction(()=>typeof W!=='undefined'&&W.speak.api&&W.read.api);await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());location.hash='#/speak'});await p.waitForTimeout(300);
    ok((await p.evaluate(()=>document.querySelector('.top').offsetHeight))<=68,'inside a world the top is one row');
    let F=null;for(const x of p.frames())if(await x.evaluate(()=>!!document.querySelector('.side')&&!!document.querySelector('.nl[data-v=artic]')).catch(()=>0))F=x;
    ok(await F.isVisible('.side'),'the menu of the world is there before an exercise');const out=[];
    const acts=await p.evaluate(()=>{const c=W.speak.api.catalog();return [...[1,2,3,4,5,6].map(l=>['artic',{snd:c.sounds[0].id,lvl:l,n:6}]),...Object.entries(c.modes).flatMap(([a,m])=>m.map(x=>[a,{mode:x.id,n:6,lv:1}]))]});let n=0;
    for(const [a,o] of acts){await p.evaluate(([a,o])=>W.speak.api.start(a,o),[a,o]);await p.waitForTimeout(120);const r=await F.evaluate(()=>{const s=document.querySelector('.side'),m=[...document.querySelectorAll('.marks')].filter(x=>x.offsetParent&&x.querySelector('button'));return {side:s.offsetHeight,wide:document.documentElement.scrollWidth>innerWidth,m:m.map(x=>Math.round(x.getBoundingClientRect().bottom-innerHeight))}});
      n+=r.m.length;if(r.side||r.wide||r.m.some(x=>x>0))out.push(a+' '+(o.mode||o.lvl)+' '+JSON.stringify(r))}
    ok(!out.length&&n>8,`${acts.length} exercises: no menu, and the adult's buttons on the screen (${n}) `+out.join(' '));
    await p.evaluate(()=>W.speak.api.start('artic',{snd:W.speak.api.catalog().sounds[0].id,lvl:3,n:6}));await p.waitForTimeout(300);await p.screenshot({path:SH+'play-phone.png'});
    await F.click('#sBack');await p.waitForTimeout(200);ok(await F.isVisible('.side'),'the menu is back after the exercise');
    await F.evaluate(()=>toast('לא נמצא קול עברי במכשיר. המבוגר יכול להקריא במקום, לבחור קול אחר בהגדרות, או להתקין קול עברי במכשיר.',5000)).catch(()=>{});await p.waitForTimeout(400);
    const h=await p.evaluate(()=>{const t=document.querySelector('#toast').getBoundingClientRect();return {h:t.height,w:t.width}});ok(h.h>0&&h.h<130,'a message is wide and short '+JSON.stringify(h));await p.close()};
  await Promise.all([speech(),met(),reading(),phone()].map(x=>x.catch(e=>ok(false,e.message.slice(0,400)))));
  ok(!errs.length,'no script errors '+errs.join(' | '));await b.close();srv.close();console.log(fails.length?`\n${fails.length} FAILED`:'\nPASSED');process.exit(fails.length?1:0)})();
