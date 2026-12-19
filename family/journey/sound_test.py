"""Reproducible signal fixtures and microphone lifecycle. No human audio."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as api:
 b=api.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':360,'height':768})
 p.set_default_timeout(6000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
 result=p.evaluate("""()=>{
  const sr=48000
  let seed=27
  const noise=()=>((seed=seed*16807%2147483647)/2147483647-.5)*.1
  const wave=(i,f)=>.04*[0,250,500,750,1000].reduce((s,k)=>s+Math.sin(2*Math.PI*(f+k)*i/sr),0)
  const check=(f=3000,opt={})=>inspectSound(Float32Array.from({length:opt.len||sr},(_,i)=>{
   if(opt.early&&i>=15000&&i<21000)return wave(i,f)
   if(i<26400)return opt.bg?noise()*opt.bg:0
   if(opt.tone)return .08*Math.sin(2*Math.PI*opt.tone*i/sr)
   if(opt.burst)return noise()
   if(opt.nan&&i===27400)return NaN
   if(opt.short&&i>=28800)return 0
   if(opt.clip&&i<26700)return 1
   return wave(i,opt.unstable&&Math.floor(i/1200)%2?7000:f)*(opt.gain||1)
  }),opt.sr||sr)
  return {low:check(),high:check(7000),bad:[{early:true},...[3062,3333,4137,6120,7062,8120].map(tone=>({tone})),{len:8000},{sr:16000},{short:true},{gain:.01},{bg:1},{clip:true},{nan:true},{unstable:true},{bg:.2,gain:.2},...Array(20).fill({burst:true})].map(o=>check(3000,o))}
 }""")
 assert p.evaluate('''()=>[44100,48000].every(sr=>{
  const y=Float32Array.from({length:sr},(_,i)=>i<sr/2?0:
   .04*[0,250,500,750,1000].reduce((s,k)=>s+Math.sin(2*Math.PI*(3000+k)*i/sr),0))
  return Math.abs(spectrum(y,sr)-3500)<50
 })''')
 print('Synthetic exclusions',len(result['bad']),flush=True)
 assert abs(result['low']['hz']-3500)<50 and abs(result['high']['hz']-7500)<50
 assert all(x['hz'] is None and x['reason'] for x in result['bad'])
 assert 'לא ניתן' in p.evaluate('contrast([7500,3500,5570])')
 assert 'לדוגמת ס' in p.evaluate('contrast([7500,3500,7400])')
 def click(k):p.locator('[data-do="'+k+'"]').first.click()
 click('sound');click('sampleSound:0')
 p.get_by_text('עכשיו · ס׳').wait_for()
 click('resetSamples')
 assert p.evaluate('stream===null&&samples.length===0&&!url')
 click('sampleSound:1');p.wait_for_selector('audio')
 assert 'קרובה יותר' not in p.inner_text('#acoustic')
 click('resetSamples')
 assert not p.locator('audio').count()
 assert p.evaluate('localStorage.length===0')
 assert not errors,errors
 print('PASS: signal quality and cancellation')
