// The melody game with a computer-made voice, and the locked backup. Run from the root:  node tests/voice.js
const http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),SH=__dirname+'/shots/',PORT=8134;fs.mkdirSync(SH,{recursive:true});
const srv=http.createServer((q,r)=>{let p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(p.endsWith('/'))p+='index.html';fs.readFile(p,(e,d)=>{r.writeHead(e?404:200,{'content-type':'text/html; charset=utf-8'});r.end(e?'':d)})}).listen(PORT);
const plain=s=>String(s).replace(/[\u0591-\u05C7]/g,'');
const fails=[],ok=(c,w)=>{console.log((c?'ok   ':'FAIL ')+w);if(!c)fails.push(w)};
// a stand-in microphone: glide(from,to) hums with overtones, like a voice
const MIC=`navigator.mediaDevices.getUserMedia=async()=>{const c=new AudioContext(),d=c.createMediaStreamDestination();window.glide=(a,b,flat)=>{[1,2,3].forEach(h=>{const o=c.createOscillator(),g=c.createGain(),t=c.currentTime+.15;
 o.frequency.setValueAtTime(a*h,t);if(flat)o.frequency.setValueAtTime(a*h,t+.8);o.frequency.exponentialRampToValueAtTime(b*h,t+1.2);g.gain.setValueAtTime(.2/h,t);o.connect(g).connect(d);o.start(t);o.stop(t+1.3)})};return d.stream}`;
const store=p=>p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('mb-v1'));return (s.kids[s.cur]||Object.values(s.kids)[0]).st});
(async()=>{
  const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});const errs=[];
  const melody=async()=>{const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>errs.push(e.message));
    await p.addInitScript(MIC);await p.goto(`http://localhost:${PORT}/speech/`);await p.waitForTimeout(500);
    const pure=await p.evaluate(()=>[110,220,350,500].map(f=>{const b=new Float32Array(2048);for(let i=0;i<2048;i++)b[i]=.3*Math.sin(2*Math.PI*f*i/48000)+.2*Math.sin(4*Math.PI*f*i/48000);return pitchOf(b,48000)}));
    ok(pure.every((v,i)=>Math.abs(v/[110,220,350,500][i]-1)<.01),'pitch is right: '+pure.map(Math.round));
    ok(await p.evaluate(()=>{const b=new Float32Array(2048);for(let i=0;i<2048;i++)b[i]=Math.random()*.4-.2;return pitchOf(b,48000)})===0,'noise is not a voice');
    await p.evaluate(()=>{location.hash='#fluency'});await p.click('[data-k=melody]');await p.click('#mlGo');await p.waitForSelector('#mlR');
    const say=async(x,y,flat)=>{await p.click('#mlR');await p.evaluate(([x,y,f])=>glide(x,y,f),[x,y,flat]);await p.waitForFunction(()=>/ok|no/.test(document.querySelector('#mlF').className),null,{timeout:9000});return p.textContent('#mlF')};
    ok((await say(200,380)).includes('עלה!'),'a rising siren counts as up');await p.screenshot({path:SH+'melody.png'});await p.waitForTimeout(1800);
    ok((await say(200,380)).includes('לא ירד'),'a rising voice does not count as down');await p.waitForTimeout(2400);
    ok((await say(380,200)).includes('ירד!'),'a second try succeeds');await p.waitForTimeout(1800);
    ok((await say(250,360,true)).includes('עלה!'),'a question that rises at the end');await p.close()};
  const backup=async()=>{const p=await(await b.newContext({acceptDownloads:true})).newPage();p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>d.accept());
    await p.goto(`http://localhost:${PORT}/`);await p.waitForTimeout(800);await p.evaluate(()=>{localStorage.setItem('probe','שלום');localStorage.setItem(KEYK,'secret-key');location.hash='#/kids'});await p.waitForSelector('#bkSave');
    await p.fill('#bkPw','סיסמה טובה');const [d]=await Promise.all([p.waitForEvent('download'),p.click('#bkSave')]);const f=SH+'locked.json';await d.saveAs(f);const t=fs.readFileSync(f,'utf8');
    ok(JSON.parse(t).locked&&!t.includes('שלום')&&!t.includes('secret-key'),'the locked backup is unreadable');
    await p.evaluate(()=>localStorage.setItem('probe','אחר'));await p.fill('#bkPw','לא נכון בכלל');await p.setInputFiles('#bkFile',f);await p.waitForTimeout(2500);
    ok(await p.evaluate(()=>localStorage.getItem('probe'))==='אחר','a wrong password changes nothing');
    await p.fill('#bkPw','סיסמה טובה');await Promise.all([p.waitForEvent('load'),p.setInputFiles('#bkFile',f)]);await p.waitForTimeout(800);
    ok(await p.evaluate(()=>localStorage.getItem('probe')+localStorage.getItem('hub-anthropic-key'))==='שלוםsecret-key','the right password restores, and the AI key stays');await p.close()};
  const need=async()=>{const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>errs.push(e.message));
    await p.goto(`http://localhost:${PORT}/#/ai/need`);await p.waitForSelector('#ndT');const go=async s=>{await p.fill('#ndT',s);await p.click('#ndGo');await p.waitForTimeout(150);return p.$$eval('#ndG .acell b',x=>x.map(e=>e.textContent))};
    ok(plain((await go('מיים'))[0]).includes('לשתות'),'"מיים" -> water');ok(plain((await go('תיפור'))[0]||'').includes('סיפור')||plain((await go('סיפול'))[0]).includes('ספור'),'swapped sounds -> story');
    await go('בבו');await p.fill('#ndX','אֲנִי רוֹצֶה בָּנָנָה');await p.click('#ndXs');await p.screenshot({path:SH+'need-done.png',fullPage:true});
    ok(plain((await go('בבו'))[0]).includes('בננה'),'a confirmed word is remembered');await p.click('[data-s=cry]');await p.click('[data-w=sleep]');await go('');await p.waitForTimeout(200);await p.screenshot({path:SH+'need.png',fullPage:true});
    ok((await p.$$('#ndG .acell')).length===4,'signs alone give guesses');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'fits a phone');await p.close()};
  /* the counter counts 12 short bursts; the drill reaches 50 with a break in the middle */
  const drill=async()=>{const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>errs.push(e.message));
    await p.goto(`http://localhost:${PORT}/speech/#artic`);await p.waitForSelector('.sb');
    ok(await p.evaluate(()=>{const B=burstCounter();let n=0;for(let t=0;t<12;t+=.016)if(B((t%1)<.35?.08:.002,.016))n++;return n})===12,'counts 12 attempts');
    await p.click('.sb');await p.waitForSelector('#dBox');await p.screenshot({path:SH+'artic.png',fullPage:true});await p.click('[data-g="50"]');let breaks=0;
    for(let i=1;i<=50;i++){await p.click('#dT');if(i===24)await p.screenshot({path:SH+'drill.png',fullPage:true});if(i%10===0){await p.click('#dKm [data-p="1"]');if(await p.$('#dGo')){breaks++;await p.click('#dGo')}}}
    await p.waitForSelector('#again');ok(breaks===1,'one break in the middle');await p.waitForTimeout(400);const S=await store(p),L=S.sess.slice(-1)[0];ok(L.p===100&&S.artic[L.k.replace(/\d$/,'')].h.length===1,'the drill is saved, and counts for the sound');await p.close()};
  const keep=async()=>{const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();p.on('pageerror',e=>errs.push(e.message));
    await p.goto(`http://localhost:${PORT}/speech/`);await p.waitForTimeout(400);const log=[];
    const play=async()=>{await p.goto('about:blank');await p.goto(`http://localhost:${PORT}/speech/#words`);await p.click('[data-k=keep]');
      for(let i=0;i<40;i++){await p.waitForSelector('#kG,#kM button:not([disabled]),#again');if(await p.$('#again'))break;const e=await p.textContent('.pic');if(await p.$('#kG')){log.push('+'+e);await p.click('#kG')}else{log.push('?'+e);if(log.length>=6&&!log.shot&&(log.shot=1))await p.screenshot({path:SH+'keep.png',fullPage:true});await p.click('#kM [data-p="1"]');await p.waitForTimeout(950)}}};
    await play();const news=log.filter(x=>x[0]==='+');ok(news.length===3&&log.filter(x=>x[0]==='?').length===9,'3 new words, each asked 3 times: '+log.join(' '));
    await p.waitForTimeout(400);const v=Object.values((await store(p)).x.keep),tm=await p.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});ok(v.length===3&&v.every(x=>x.due===tm),'they come back tomorrow');
    await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('mb-v1'));Object.values(s.kids).forEach(k=>Object.values((k.st.x||{}).keep||{}).forEach(x=>x.due='2020-01-01'));localStorage.setItem('mb-v1',JSON.stringify(s))});log.length=0;await play();ok(log[0][0]==='?'&&(await p.waitForTimeout(400),Object.values((await store(p)).x.keep).filter(x=>x.b===1).length)===3,'the next day they are asked first, and move to 3 days');await p.close()};
  /* three sentences with pauses, in rooms from silent to noisy: three stretches, and nothing from noise alone */
  const finder=async()=>{const p=await(await b.newContext()).newPage();await p.goto(`http://localhost:${PORT}/`);await p.waitForTimeout(500);
    for(const noise of [0,.004,.012,.025]){const r=await p.evaluate(noise=>{const R=16000,run=talk=>{const F=voiceFinder(R),out=[];for(let k=0;k<20*R/1024;k++){const c=new Float32Array(1024);for(let i=0;i<1024;i++){const t=(k*1024+i)/R;
        const syl=Math.max(0,Math.sin(2*Math.PI*3.5*t)),on=talk&&(t>2&&t<5||t>7&&t<9||t>12&&t<16);c[i]=(Math.random()*2-1)*noise*1.7+(on?.16*(.25+syl)*Math.sin(2*Math.PI*210*t):0)}const s=F.push(c);if(s)out.push(+(s.length/R).toFixed(1))}return out};
        return {talk:run(true),none:run(false)}},noise);ok(r.talk.length===3&&!r.none.length,'noise '+noise+': stretches '+r.talk+' | from noise alone '+r.none.length)}await p.close()};
  await Promise.all([melody(),backup(),need(),drill(),keep(),finder()]);ok(!errs.length,'no page errors '+errs.join(' | '));await b.close();srv.close();
  if(fails.length)process.exit(1);console.log('PASSED');
})().catch(e=>{console.error(e);process.exit(1)});
