from playwright.sync_api import sync_playwright
import os
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':360,'height':800})
 p.set_default_timeout(2600)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
 def click(k):
  p.locator('[data-do="'+k+'"]').first.click()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),k
 click('talk')
 for ans,expected in [('חתול','החתול'),('הוא רעב','ארוחה'),('גבינה','סיפרנו')]:
  p.fill('#reply',ans);click('nextChat');assert expected in p.inner_text('main')
 assert 'גבינה' not in p.evaluate('JSON.stringify(localStorage)')
 click('coach')
 for i in range(3):
  click('probe:'+str(i))
  if i==0:click('choosePic:0')
  click('cue:1');click('result:0');click('coach')
 p.reload();assert p.evaluate('data.coach.length')==3
 click('methods');click('coach');click('sound');click('sampleSound:0');p.wait_for_selector('audio',timeout=6000)
 assert p.evaluate('spectrum(new Float32Array(48000),48000)===null')
 assert 'לא ניתן' in p.evaluate('contrast([3100,3000,3400])')
 print(p.evaluate("""()=>[3000,7000].map(f=>{let y=Float32Array.from({length:48000},(_,i)=>i<12000?0:.04*[0,250,500,750,1000].reduce((s,k)=>s+Math.sin(2*Math.PI*(f+k)*i/48000),0));return spectrum(y,48000)})"""))
 click('result:3');click('coach')
 p.evaluate('''()=>{data.coach=[0,1,2].map(i=>({g:1,h:1,i,v:2,t:Date.now()-(i+2)*DAY}));data.coach.push({g:1,h:0,i:0,v:0,t:Date.now()});coach()}''')
 assert p.evaluate('retention(1,1)')==[1,1]
 assert 'קושי חוזר' in p.inner_text('main')
 assert not errors,errors
 print('PASS')
