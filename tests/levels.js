// The levels of the speech exercises: every level of every exercise is played to its end, and the ladder moves up and down as it should.
// Also checks the word lists that the levels use. Run from the root:  node tests/levels.js
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),PORT=8144;let bad=0;const ok=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)bad++};
/* the world keeps its code to itself; for the test the server leaves a door (INSIDE) */
http.createServer((q,r)=>{const f=q.url.startsWith('/app')?'app':'speech';r.writeHead(200,{'content-type':'text/html; charset=utf-8'});
  r.end(fs.readFileSync(path.join(ROOT,f,'index.html'),'utf8').replace('/* the same small helpers','window.INSIDE=c=>eval(c);\n/* the same small helpers'))}).listen(PORT);
const inside=(p,f,a)=>p.evaluate(([f,a])=>INSIDE('('+f+')')(a),[String(f),a]);
const VOICE=`(()=>{const v={lang:'he-IL',name:'t',localService:true};window.__said=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[v],cancel(){},speaking:false,addEventListener(){},speak(u){__said.push(u.text);setTimeout(()=>u.onend&&u.onend(),10)}},configurable:true});window.SpeechSynthesisUtterance=function(t){this.text=t}})()`;
/* how many answers a level shows */
const N={'listen:pick':[2,4,2,4],'words:point':[3,4,6,4],'words:cat':[3,4,4,3],'words:opp':[2,3,4],'words:syn':[2,3,4],'understand:dir':[6,6,6,6],'understand:wh':[3,3,3],'grammar:tense':[2,3],'grammar:poss':[2,3],'story:seq':[3,4,5]};
(async()=>{
  const b=await chromium.launch(),errs=[];
  const open=async(url='/speech/')=>{const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>errs.push(e.message));await p.clock.install();await p.addInitScript(VOICE);await p.goto(`http://localhost:${PORT}${url}`);await p.clock.runFor(500);return p};

  /* ---- the ladder itself ---- */
  const ladderTest=async()=>{const p=await open();
    const r=await inside(p,()=>{const o={mode:'point'},say=(L,s)=>{for(const c of s)L.mark(c==='1');return L.n},out={};
      let L=ladder('words',o);out.start=L.n;out.fast=say(L,'11');out.fast2=say(L,'11');out.miss=say(L,'0');out.three=say(L,'111');out.four=say(L,'1');out.top=say(L,'1111');out.down=say(L,'00');out.mix=say(L,'1010');out.saved=S.x.lv['words:point'];
      L=ladder('words',o);out.again=L.n;out.two=say(L,'11');out.back=say(L,'0');out.back2=say(L,'0');out.floor=say(L,'0000');out.note=lvNote();
      L=ladder('words',{mode:'point',fix:3});out.fix=say(L,'000000');out.keep=S.x.lv['words:point'];
      const h=JSON.parse(JSON.stringify(S));out.lab=hwLabel({act:'words',opt:{mode:'point',fix:3}});out.old=hwLabel({act:'understand',opt:{mode:'dir',lv:2}});out.list=lvList(h);return out});
    ok(r.start===1&&r.fast===2&&r.fast2===3,'a new child climbs fast: two right answers for a level');
    ok(r.miss===3&&r.three===3&&r.four===4&&r.top===4,'after the first miss a level takes four right in a row, and the top is the top');
    ok(r.down===3&&r.mix===2&&r.saved===2,'two misses close together lead one level down, and the level is kept');
    ok(r.again===2&&r.two===2&&r.back===2&&r.back2===1&&r.floor===1,'the next round starts where the last one ended');
    ok(r.note.includes('הרמה ירדה'),'the adult is told that the level changed');
    ok(r.fix===3&&r.keep===1,'homework can hold a level, and does not touch the level of the child');
    ok(r.lab.includes('שש תמונות')&&r.old.includes('שני צעדים'),'the homework label names the level, also for homework from older versions');
    ok(r.list.length===1&&r.list[0].t.includes('הראו לי')&&r.list[0].of===4,'the shell can read the levels');await p.close()};

  /* ---- the lists behind the levels ---- */
  const lists=async()=>{const p=await open(),q=await open('/app/');
    const r=await inside(p,()=>{const out=[],em=l=>l.map(x=>x[0]),strip=t=>bare(t);
      CATS.forEach(c=>{if(!c.near||c.near.length<3)out.push('near '+c.n);(c.near||[]).forEach(x=>{if(em(c.i).includes(x[0]))out.push('near is in '+c.n+' '+x[1])});
        if(c.i.length<4)out.push('few in '+c.n);(c.mix||[]).forEach(n=>{if(!CATS.some(x=>x.n===n))out.push('mix '+n)});
        CATS.forEach(d=>{if(d!==c&&!(c.mix||[]).includes(d.n))d.i.forEach(x=>{if(em(c.i).includes(x[0]))out.push('both '+c.n+' / '+d.n+' '+x[1])})});
        if(CATS.filter(d=>d!==c&&!(c.mix||[]).includes(d.n)&&!(d.mix||[]).includes(c.n)).length<2)out.push('no other group for '+c.n)});
      Object.keys(LANG.near).concat(Object.keys(LANG.mix)).forEach(n=>{if(!CATS.some(c=>c.n===n))out.push('no group '+n)});
      const dup=(l,f,t)=>{const s={};l.forEach(x=>{const k=f(x);if(s[k])out.push('twice in '+t+' '+k);s[k]=1})};
      dup(VOCAB,x=>strip(x[0]),'VOCAB');dup(VOCAB,x=>x[1],'VOCAB pictures');dup(THINGS,x=>x[0],'THINGS');dup(PAIRS,x=>x.a[0]+x.b[0],'PAIRS');dup(ORDER,x=>x,'ORDER');dup(POSS,x=>x[0],'POSS');dup(STORIES,x=>x.id,'STORIES');dup(SEQS,x=>x.id,'SEQS');dup(PREP,x=>x[0],'PREP');dup(ADJ,x=>x[0],'ADJ');
      VOCAB.forEach(v=>{if(!v[2])out.push('no clue '+v[0]);else if(strip(v[2]).split(/[^א-ת]+/).some(w=>w===strip(v[0])||w===strip(v[0]).slice(0,-1)&&w.length>2))out.push('the clue tells the word '+v[0])});
      THINGS.forEach(t=>{if(!/^ב/.test(t[1])||strip(t[1])!=='ב'+strip(t[2]))out.push('the '+t[1])});
      [3,4,5].forEach(n=>{if(SEQS.filter(s=>s.s.length===n).length<5)out.push('few stories of '+n)});
      [[1,4],[4,5],[5,9]].forEach(([a,z])=>{if(ORDER.filter(s=>{const c=s.split(' ').length;return c>=a&&c<z}).length<8)out.push('few sentences of '+a)});
      [1,2,3].forEach(l=>{if(WH.flatMap(s=>s[2]).filter(q=>whLv(q)===l).length<12)out.push('few questions of level '+l)});
      POSS.concat(TENSE).forEach(x=>{if(new Set(x.slice(1,4)).size<3)out.push('same answers '+x[0])});
      return {out,n:[VOCAB,CATS,THINGS,PAIRS,ORDER,SEQS,STORIES].map(l=>l.length)}});
    ok(!r.out.length,'the lists are whole '+(r.out.slice(0,8).join(' | ')||r.n.join(' ')));
    const s=await inside(q,()=>{const out=[],dup=(l,f,t)=>{const s={};l.forEach(x=>{const k=f(x);if(s[k])out.push('twice in '+t+' '+k);s[k]=1})};
      dup(WORDS,x=>x[0],'WORDS');dup(WORDS,x=>x[1],'WORDS pictures');dup(LSTORIES,x=>x.id,'LSTORIES');dup(LSEQ,x=>x.id,'LSEQ');dup(SWAPS,x=>x[0]+x[4],'SWAPS');dup(DELS,x=>x[0],'DELS');
      const B=t=>t.replace(/[^א-ת]/g,'');SWAPS.forEach(x=>{if(!x[0].startsWith(x[2]))out.push('swap '+x[0]);if(!x[4].startsWith(x[3]))out.push('swap to '+x[4]);if(x[0].slice(x[2].length)!==x[4].slice(x[3].length))out.push('swap end '+x[0]+x[4])});
      DELS.forEach(x=>{if(B(x[1]+x[2])!==B(x[0]))out.push('del '+x[0])});
      const g={};RHYMES.forEach((l,i)=>l.forEach(x=>{if(x[0] in g)out.push('rhyme twice '+x[0]);g[x[0]]=i}));
      return {out,n:[WORDS,RHYMES,SWAPS,DELS,LSTORIES,LSEQ,LCATS].map(l=>l.length)}});
    ok(!s.out.length,'the reading lists are whole '+(s.out.slice(0,8).join(' | ')||s.n.join(' ')));await p.close();await q.close()};

  /* ---- every level, played to the end ---- */
  const step=good=>{const D=document,vis=x=>x&&x.offsetParent&&!x.disabled,q=s=>[...D.querySelectorAll(s)].filter(vis);
    if(D.querySelector('#again'))return 'end';
    const cont=q('#qN,#tGo');if(cont.length){cont[0].click();return 'go'}
    if(D.querySelector('#qC')){const w=q('#qS .slot.w');if(w.length){w.forEach(x=>x.click());return 'fix'}const c=q('#qC .opt'),k=D.querySelector('#qK');if(vis(k)){k.click();return 'check'}if(c.length)c[Math.floor(Math.random()*c.length)].click();return 'card'}
    const m=q('.marks button');if(m.length){m[0].click();return 'mark'}
    const t=q('#oT .tl');if(t.length){t[0].click();return 'word'}
    const o=q('#stage .opt');if(o.length){o[Math.floor(Math.random()*o.length)].click();return 'opt'}return '-'};
  const play=async keys=>{const p=await open();
    for(const k of keys){const [a,m]=k.split(':'),max=await inside(p,k=>lvMax(k),k);
      for(let lv=1;lv<=max;lv++){const e0=errs.length;await inside(p,([a,m,lv])=>{__said.length=0;startSession(a,{mode:m,n:6,fix:lv})},[a,m,lv]);await p.clock.runFor(400);
        const seen=new Set();let end=false,i=0,wide=false;if(/opp|syn/.test(m)){await p.evaluate(step);await p.clock.runFor(300)}
        for(;i<420&&!end;i++){const n=await p.evaluate(()=>document.querySelectorAll('#stage #qC .opt').length||document.querySelectorAll('#stage .opt').length);if(n)seen.add(n);if(await p.evaluate(()=>{const s=document.querySelector('#stage');return !!s&&(s.scrollWidth>s.clientWidth+12||document.documentElement.scrollWidth>innerWidth)}))wide=true;
          end=(await p.evaluate(step))==='end';if(!end)await p.clock.runFor(/opp|syn/.test(m)?1500:900)}
        const want=(N[k]||[])[lv-1],st=await inside(p,()=>({fix:RUN.lv,lv:(S.x||{}).lv||{},said:__said.length}));
        const right=!want||[...seen].every(x=>x===want);
        ok(end&&right&&!wide&&st.fix===null&&!st.lv[k]&&st.said>0&&errs.length===e0,`${k} level ${lv}: played to the end${want?', '+want+' answers':''}${right?'':' (saw '+[...seen]+')'}${wide?' TOO WIDE':''}${errs.slice(e0).join(' ')}`)}}
    await p.close()};

  /* ---- the card: the adult chooses a level, and the round starts from it; homework ---- */
  const card=async()=>{const p=await open('/speech/#words');
    const r=await p.evaluate(()=>{const b=document.querySelector('[data-lvk="words:point"]'),c=b.querySelector('[data-l="3"]');c.click();return [b.querySelector('[data-ln]').textContent,c.getAttribute('aria-pressed'),document.querySelector('#stage')===null,document.querySelectorAll('button button,button [role=button]').length]});
    ok(r[0].includes('שש תמונות')&&r[1]==='true'&&r[2]&&r[3]===0,'touching a level chooses it, and does not start the exercise');
    await p.click('.area[data-k="point"]');await p.clock.runFor(400);ok(await p.evaluate(()=>document.querySelectorAll('#stage .opt').length)===6,'the round starts at the chosen level');
    await inside(p,()=>{stopAll();location.hash='#listen'});await p.clock.runFor(400);
    const c=await p.evaluate(()=>{const n=()=>[...document.querySelectorAll('#pairs .chip')].filter(x=>x.offsetParent).length,a=n();document.querySelector('#pairs [data-more]').click();const z=n();document.querySelector('#pairs [data-p="15"]').click();return [a,z,document.querySelector('#pairs [aria-pressed=true]').dataset.p]});
    ok(c[0]===10&&c[1]===22&&c[2]==='15','the list of sound pairs is short, and opens to all of them '+c);
    await inside(p,()=>{location.hash='#home';stopAll();ADULT_OK=true;location.hash='#homework'});await p.clock.runFor(400);
    if(await p.$('#nA')){await p.selectOption('#nA','words');await p.selectOption('#nM','cat');const l=await p.evaluate(()=>[...document.querySelectorAll('#nLv option')].map(x=>x.textContent));
      ok(l.length===5&&l[0].includes('לבד'),'homework: the level changes by itself, unless one is chosen');await p.selectOption('#nLv','4');await p.click('#nAdd');await p.selectOption('#nA','words');
      await p.selectOption('#nM','name');ok(await p.isHidden('#nLvB'),'homework: no level where there is none');
      const h=await inside(p,()=>S.hw.items.slice(-1)[0]);ok(h.opt.fix===4&&h.opt.mode==='cat','homework keeps the chosen level')}
    else ok(false,'the homework page did not open '+await p.evaluate(()=>location.hash+' '+document.querySelector('#main').textContent.slice(0,80)));
    await p.close()};

  await Promise.all([ladderTest(),lists(),card(),play(['listen:pick','words:point','words:cat','grammar:plural','grammar:tense']),play(['understand:concepts','understand:dir','grammar:poss','story:seq']),play(['understand:wh','grammar:order','words:opp','words:syn'])]);
  ok(!errs.length,'no script errors '+[...new Set(errs)].slice(0,4).join(' | '));
  console.log(bad?'FAILED '+bad:'PASSED');process.exit(bad?1:0);
})().catch(e=>{console.log('FAIL '+e.message);process.exit(1)});
