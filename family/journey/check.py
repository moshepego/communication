from playwright.sync_api import sync_playwright
import os
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 errors=[]
 def new(w):
  p=b.new_page(viewport={'width':w,'height':810})
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(3500)
  p.goto('http://localhost:'+os.getenv('PORT','3128')+'/journey.html')
  return p
 p=new(360)
 assert p.evaluate('''()=>{
  const now=Date.now()
  const row=(i,d,help=1,g=0)=>({g,i,time:now-d*DAY,help})
  data.rows=[row(4,1),row(6,3),row(5,2),row(6,4,0),row(0,-1),row(1,5,1,1)]
  const round=readingRound(0,now)
  data.rows=[row(7,1),row(7,4),row(6,3),row(5,2),row(1,29),row(1,1),row(2,.5),row(2,1),row(7,-1,0)]
  if(readingRound(0,now).join()!=='7,6,0'||recurringReading(0,data.rows,now).length!==1)return false
  if(!readingReport(data.rows,now).includes(levels[0].words[7])||readingReport([],now).includes(levels[0].words[7]))return false
  data.rows.push(row(7,0,0))
  if(recurringReading(0,data.rows,now).length)return false
  data.rows=[row(8,29)]
  if(readingRound(0,now).join()!=='0,1,2')return false
  data.rows=Array.from({length:6},(_,i)=>row(i,29))
  if(recommend())return false
  data.rows=[row(4,1),row(5,.99),row(4,0,0)]
  const early=readingRound(0,now)
  data.rows=levels[0].words.map((_,i)=>row(i,i+1,i===8?0:1))
  const mixed=readingRound(0,now)
  data.rows=[]
  return round.join()==='6,5,0'&&early.join()==='0,1,2'&&mixed.join()==='7,6,8'
 }''')
 def click(k):
  p.locator('[data-do="'+k+'"]').first.click()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),k
 assert not p.locator('[data-do^="prize:"]').count()
 before=p.evaluate('JSON.stringify([data,localStorage])')
 click('practice:0');click('tryMark:1')
 assert '״לבד״' in p.inner_text('main')
 click('practice:0')
 for i,label in enumerate(['לבד','עם עזרה','דילוג']):
  click('tryMark:'+str(i*4))
  assert 'הסימון המתאים בדוגמה הוא ״'+label+'״' in p.inner_text('main')
  click('practice:'+str(i+1))
 assert p.evaluate('JSON.stringify([data,localStorage])')==before
 click('parentDay')
 assert 'אין מכסה' in p.inner_text('main')
 assert p.evaluate('''()=>{
  const now=new Date(2026,10,6,0,1).getTime()
  data.rows=[{time:now-120000},{time:now},{time:now+1}]
  data.coach=[{t:now,v:3},{t:now,v:1}]
  data.meets=[{time:now},{time:now-120000}]
  const d=familyDay(now)
  data=empty()
  return d.games===1&&d.observations===1&&d.sessions===1
 }''')
 p.evaluate('''()=>{
  data.run={g:1,ids:[0,1,2],n:1}
  data.plan={g:2,tip:1}
  data.meets=[{goal:0,seed:0,start:0,time:Date.now(),steps:[0],hint:0,ended:false}]
  parentDay()
 }''')
 assert 'משימת הבית' in p.inner_text('main')
 assert p.locator('[data-do="stepMeet"]').count()==1
 assert not p.locator('main [data-do^="start:"]').count()
 click('play')
 assert p.evaluate('data.run.n===1&&current().steps.length===1')
 click('map');click('parentDay');click('stepMeet')
 assert p.evaluate('data.run.n===1&&current().steps.length===1')
 p.evaluate('data=empty();map()')
 click('tip');click('start:0');click('hint');p.locator('summary').first.click();click('mic');p.wait_for_timeout(1200);click('mic')
 p.wait_for_selector('audio')
 print(p.inner_text('#sound'))
 for heard,expected in [('דָּג','תואמות'),('גד','סדר האותיות'),('דגג','חזרה'),('ד','חסרה'),('דב','במקום'),('דג דג','חזרה'),('123','בעברית')]:
  p.fill('#heard',heard);click('compare')
  assert expected in p.inner_text('#analysis'),heard
 assert p.evaluate('data.rows.length===0')
 p.fill('#heard','גן');click('compare');assert 'במקום' in p.inner_text('#analysis')
 for i in range(3):click('mark:1')
 click('prize:0')
 p.evaluate('''()=>{
  window.spoken=[]
  window.voices=[{lang:'he-IL',localService:false},{lang:'en-US',localService:true}]
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
   getVoices:()=>voices,speak:u=>spoken.push(u),cancel:()=>window.stops=(window.stops||0)+1}})
  window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}}
 }''')
 click('readPrize')
 assert 'מבוגר' in p.inner_text('#prizeStatus') and p.evaluate('spoken.length===0')
 p.evaluate("voices.push({lang:'he-IL',localService:true})")
 click('readPrize')
 assert p.evaluate("spoken[0].voice===voices[2] && spoken[0].text.includes('בעקבות הנמלים או אל החמנייה')")
 click('readPrize')
 assert 'נעצרה' in p.inner_text('#prizeStatus')
 click('readPrize')
 p.evaluate('spoken[0].onend()')
 assert p.get_attribute('#readPrize','aria-pressed')=='true'
 previous=p.evaluate('stops')
 click('ending:0')
 assert p.evaluate('stops')>previous
 click('readPrize')
 assert p.evaluate("spoken.at(-1).text===document.querySelector('#prizeText p').textContent")
 p.evaluate('spoken.at(-1).onerror()')
 assert 'מבוגר' in p.inner_text('#prizeStatus')
 click('map')
 assert p.evaluate('data.rows.length===3 && data.rows.every(r=>r.help)')
 for g in [0,1,2,3]:
  click('map');click('start:'+str(g))
  if g==1:
   p.locator('summary').first.click()
   for heard,expected in [('הדג־שט','תואמות'),('שט הדג','סדר המילים'),('הדגשט','הרווחים'),('הדג','חסרה'),('הדג שט שט','חזרה'),('הדג פרטי שט','נוספה'),('אחד שני שלישי','כמה הבדלים')]:
    p.fill('#heard',heard);click('compare')
    assert expected in p.inner_text('#analysis'),heard
    assert 'פרטי' not in p.inner_text('#analysis')
   assert 'פרטי' not in p.evaluate('JSON.stringify(localStorage)')
  if g in (0,1):
   click('hint')
   assert ' · ' in p.inner_text('#help')
   assert p.evaluate("readingHint().split('. ').at(-1).replaceAll(' · ',data.run.g?' ':'')===target()")
  for i in range(3):click('mark:0')
 click('map');p.reload()
 assert p.locator('[data-do^="prize:"]').count()==4
 click('start:0');click('map')
 original=p.evaluate('JSON.stringify(data)')
 for g in range(4):
  click('prize:'+str(g))
  click('ending:'+str(2*g))
  first=p.inner_text('main')
  click('prize:'+str(g));click('ending:'+str(2*g+1))
  assert p.inner_text('main')!=first
  click('map')
 assert p.evaluate('JSON.stringify(data)')==original
 click('play')
 for i in range(3):click('mark:2')
 click('progress');assert 'נעזרתם' in p.inner_text('main')
 assert p.locator('#readingSupport').is_visible()
 click('clinic')
 assert p.locator('#readingSupport').is_visible()
 def download(k):
  with p.expect_download() as d:click(k)
  return d.value.path()
 click('account');click('backupPage');click('backupKey')
 key=p.inner_text('#copySecret')
 p.check('#backupAck')
 copy=download('exportCopy')
 assert key not in copy.read_text() and '"rows"' not in copy.read_text()
 original=p.evaluate('JSON.stringify(localStorage)')
 p.set_input_files('#backupFile',copy)
 p.fill('#restoreKey','0'*64);click('restoreCopy')
 p.locator('#status').get_by_text('לא ניתן לפתוח',exact=False).wait_for()
 p.fill('#restoreKey',key)
 p.once('dialog',lambda d:d.dismiss());click('restoreCopy')
 p.locator('[data-do=restoreCopy]:enabled').wait_for()
 assert p.evaluate('JSON.stringify(localStorage)')==original
 p.once('dialog',lambda d:d.accept());click('restoreCopy')
 with p.expect_popup() as popup:p.locator('#copyLink a').click()
 other=popup.value
 other.wait_for_selector('main h1')
 assert other.evaluate('profile.startsWith("copy-") && data.rows.length===15 && !account')
 assert other.evaluate('JSON.stringify(data)')==p.evaluate('JSON.stringify(clean(data))')
 other.close()
 click('clinic')
 report=download('exportReport')
 p.select_option('#area',index=2)
 plan=download('exportPlan')
 p.once('dialog',lambda d:d.accept());p.set_input_files('#planFile',plan)
 p.wait_for_selector('.note');click('clinic');p.set_input_files('#report',report);click('closeReport')
 click('account');click('generate');secret=p.inner_text('code');p.check('#ack');click('register');p.wait_for_selector('[data-do=logout]')
 p1=p;p=new(1280);click('account');p.fill('#secret',secret);click('login');p.wait_for_selector('[data-do=logout]')
 assert p.evaluate('data.rows.length')==15
 click('map');click('start:3');click('mark:0');click('account');click('push')
 p.get_by_text('גרסה 2',exact=False).first.wait_for();assert p.evaluate('account.rev')==2
 p2=p;p=p1;click('push');p.locator('#status').get_by_text('גרסה אחרת',exact=False).wait_for()
 click('pull');p.get_by_text('גרסה 2',exact=False).first.wait_for();assert p.evaluate('data.rows.length')==16
 p.once('dialog',lambda d:d.accept());click('delete');p.wait_for_selector('#secret')
 assert p.evaluate('data.rows.length')==15
 assert not errors,errors
 print('PASS')
