// The desktop program's own voice speaks, and the program's own ear writes down what it heard.
// Run after desktop/prepare.js:  xvfb-run -a node tests/say.js      (SAVE=folder keeps the recordings)
const {_electron}=require('playwright');const path=require('path'),fs=require('fs');
const D=path.resolve(__dirname,'../desktop');
const WORDS=(process.env.WORDS||'תַּפּוּחַ בַּיִת מְכוֹנִית שֻׁלְחָן רַכֶּבֶת חָלָב צִפּוֹר').split(' ');
const LINES=['הַיֶּלֶד הוֹלֵךְ לְבֵית הַסֵּפֶר עִם אַבָּא.','הַכֶּלֶב רָץ בֶּחָצֵר וּמְחַפֵּשׂ אֶת הַכַּדּוּר.','בַּבֹּקֶר אֲנִי שׁוֹתֶה כּוֹס חָלָב וְאוֹכֵל לֶחֶם.'];
/* letters that sound alike count as one, and letters that only carry a vowel do not count */
const snd=t=>t.normalize('NFD').replace(/[^א-ת]/g,'').replace(/ך/g,'כ').replace(/ם/g,'מ').replace(/ן/g,'נ').replace(/ף/g,'פ').replace(/ץ/g,'צ').replace(/[אהעוי]/g,'').replace(/ט/g,'ת').replace(/[קח]/g,'כ').replace(/ש/g,'ס').replace(/ב/g,'פ');
const ed=(a,b)=>{let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const q=[i];for(let j=1;j<=b.length;j++)q[j]=Math.min(p[j]+1,q[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=q}return p[b.length]};
const wav=(x,r)=>{const b=Buffer.alloc(44+x.length*2);b.write('RIFF',0);b.writeUInt32LE(36+x.length*2,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(r,24);b.writeUInt32LE(r*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(x.length*2,40);x.forEach((v,i)=>b.writeInt16LE(Math.max(-32767,Math.min(32767,Math.round(v*32767))),44+i*2));return b};
(async()=>{
  const a=await _electron.launch({executablePath:process.env.APP||require(D+'/node_modules/electron'),args:['--no-sandbox',...(process.env.APP?[]:[D])]});
  const p=await a.firstWindow(),errs=[],bad=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});
  await p.waitForTimeout(1500);const st=await p.evaluate(()=>({tts:DESKTOP.tts,ok:VOICE.ok(),asr:DESKTOP.asr}));console.log(st);if(!st.tts||!st.ok)bad.push('no voice');
  const t=await p.evaluate(async()=>{const T=async(w,o)=>{const s=performance.now();const J=VOICE.make(w,.85);await J.part(0);const first=performance.now()-s;return Math.round(first)};
    const out={cold:await T('שָׁלוֹם'),word:await T('מִטְרִיָּה'),again:await T('מִטְרִיָּה'),line:await T('הַיְלָדִים בָּנוּ מִגְדָּל גָּבוֹהַּ.')};
    let s=performance.now();await VOICE.say('כַּדּוּר');out.said=Math.round(performance.now()-s);
    s=performance.now();const long=VOICE.say('הַיְלָדִים בָּנוּ מִגְדָּל גָּבוֹהַּ מִקֻּבִּיּוֹת, וְאָז הוּא נָפַל.');setTimeout(()=>VOICE.stop(),700);await long;out.stopped=Math.round(performance.now()-s);
    s=performance.now();VOICE.say('אַחַת');await VOICE.say('שְׁתַּיִם',{queue:true});out.two=Math.round(performance.now()-s);return out});
  console.log('milliseconds:',t);if(t.again>30)bad.push('a repeated word is made again');if(t.said<300)bad.push('too short');if(t.stopped>1500)bad.push('stop does not stop');if(t.two<t.said)bad.push('the second word was not heard');
  const ipa=await p.evaluate(()=>new Promise(r=>{const w=VOICE.worker(),g=e=>{if(e.data.ipa!=null){w.removeEventListener('message',g);r(e.data.ipa)}};w.addEventListener('message',g);w.postMessage({id:1e9,text:'שלום משה, הַיּוֹם יש 3 ילדים בגן',ask:true})}));console.log('without vowel marks:',ipa);if(!/ʃalˈom/.test(ipa)||!/jeladˈim/.test(ipa))bad.push('plain text: '+ipa);
  /* the narrator knows when each word starts: the words come in order, and the last ones land inside the sound */
  const tm=await p.evaluate(async()=>{const w=[],s=performance.now();await VOICE.say('הַיְלָדִים בָּנוּ מִגְדָּל גָּבוֹהַּ, וְאָז הוּא נָפַל.',{onWord:i=>w.push([i,performance.now()-s])});return {w,end:performance.now()-s}});
  console.log('words at',tm.w.map(x=>Math.round(x[1])).join(' '),'of',Math.round(tm.end));if(tm.w.length!==7||tm.w.some((x,i)=>x[0]!==i||(i&&x[1]<=tm.w[i-1][1]))||tm.w[6][1]>tm.end-150)bad.push('word times are wrong');
  /* both worlds speak with it */
  for(const [h,sel] of [['#/speak','speak'],['#/read','read']]){await p.evaluate(h=>{location.hash=h},h);await p.waitForTimeout(400);let own=false;for(const f of p.frames())if(f!==p.mainFrame()){const v=await f.evaluate(async()=>{if(typeof speak!=='function')return false;const V=window.parent.HUB.voice,o=V.say;let n=0;V.say=(...x)=>{n++;return Promise.resolve()};await speak('שָׁלוֹם');V.say=o;return n===1}).catch(()=>false);own=own||v}console.log(sel+' world uses it:',own);if(!own)bad.push(sel+' world does not use the voice')}
  await p.evaluate(()=>{location.hash='#/'});
  let e=0,n=0,ok=0;const secs=[];
  for(const w of [...LINES,...WORDS]){const r=await p.evaluate(async([w,save])=>{const t0=performance.now(),J=VOICE.make(w,.85),ps=[];for(let i=0;;i++){const x=await J.part(i);if(!x)break;ps.push(x)}
      const R=Math.round(22050*VOICE.TONE),len=ps.reduce((s,x)=>s+x.length,0),c=new OfflineAudioContext(1,Math.ceil(len/R*16000),16000);let at=0;ps.forEach(x=>{const b=c.createBuffer(1,x.length,R);b.copyToChannel(x,0);const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start(at);at+=x.length/R});
      const pcm=(await c.startRendering()).getChannelData(0);const t1=performance.now(),t=await earText(Float32Array.from(pcm));return {t,made:Math.round(t1-t0),heard:Math.round(performance.now()-t1),sec:pcm.length/16000,pcm:save?Array.from(pcm):null}},[w,!!process.env.SAVE]);console.log('  ',w,'|',r.t,'|',r.sec.toFixed(1)+'s, made in',r.made,'heard in',r.heard);
    if(process.env.SAVE)fs.writeFileSync(path.join(process.env.SAVE,(LINES.includes(w)?'line'+LINES.indexOf(w):'word'+WORDS.indexOf(w))+'.wav'),wav(r.pcm,16000));
    const A=snd(w),B=snd(r.t),d=ed(A,B);if(LINES.includes(w)){e+=d;n+=A.length;secs.push(r.sec.toFixed(1))}else if(!d)ok++;}
  console.log(`sentences: ${(100*e/n).toFixed(1)}% consonants wrong, seconds ${secs} | words heard right: ${ok}/${WORDS.length}`);
  if(e/n>.08)bad.push('the sentences are not clear');if(ok<WORDS.length*.7)bad.push('the words are not clear');if(errs.length)bad.push(errs.join(' | '));
  await a.close();if(bad.length){console.error('FAILED',bad);process.exit(1)}console.log('PASSED');
})().catch(e=>{console.error(e);process.exit(1)});
