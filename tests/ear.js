// The desktop program listens to a real Hebrew recording instead of a microphone.
// Run after desktop/prepare.js:  xvfb-run -a node tests/ear.js some-recording.wav "a word that is said in it"
const {_electron}=require('playwright');const path=require('path');
const D=path.resolve(__dirname,'../desktop'),wav=path.resolve(process.argv[2]),word=process.argv[3]||'';
(async()=>{
  const a=await _electron.launch({executablePath:process.env.APP||require(D+'/node_modules/electron'),args:['--no-sandbox','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+wav,...(process.env.APP?[]:[D])]});
  const p=await a.firstWindow(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,300))});
  await p.waitForTimeout(2500);const st=await p.evaluate(()=>({iso:crossOriginIsolated,asr:DESKTOP.asr,ok:listen.ok(),local:listen.local(),cores:navigator.hardwareConcurrency}));console.log(st);
  await p.evaluate(()=>{location.hash='#/ai/need'});await p.waitForSelector('#ndM');let t=Date.now();await p.click('#ndM');
  await p.waitForFunction(()=>document.querySelector('#ndT').value.length>3,null,{timeout:40000});console.log('first words after',Date.now()-t,'ms:',await p.inputValue('#ndT'));
  await p.waitForTimeout(6000);t=Date.now();await p.click('#ndM');await p.waitForFunction(()=>!document.querySelector('#ndS').textContent,null,{timeout:30000});const said=await p.inputValue('#ndT');console.log('stop took',Date.now()-t,'ms, one listening takes',await p.evaluate(()=>Math.round(EAR.ms)),':',said);
  /* the reading world listens through the same ear */
  await p.evaluate(()=>{location.hash='#/read'});await p.waitForTimeout(500);let read=false;
  for(const f of p.frames())if(await f.$('[data-novoice],#nav,aside').catch(()=>null)){const v=await f.evaluate(()=>!!(window.parent.HUB&&window.parent.HUB.listen.local())).catch(()=>false);read=read||v}
  t=Date.now();const got=await p.evaluate(()=>new Promise(r=>{let f='';listen.start({onFinal:t=>{f+=t;r(f)}});setTimeout(()=>r(f),25000)}));await p.evaluate(()=>listen.stop());console.log('a finished stretch arrives by itself after',Date.now()-t,'ms:',got);
  const bad=[];if(!st.iso||!st.ok||!st.local)bad.push('not ready');if(!read)bad.push('the reading world has no ear');if(!got)bad.push('no finished stretch');if(word&&!said.includes(word))bad.push('did not hear '+word);if(errs.length)bad.push(errs.join(' | '));
  await a.close();if(bad.length){console.error('FAILED',bad);process.exit(1)}console.log('PASSED');
})().catch(e=>{console.error(e);process.exit(1)});
