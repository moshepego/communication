from playwright.sync_api import sync_playwright
import os
with sync_playwright() as api:
 b=api.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':320,'height':760})
 p.set_default_timeout(3500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
 def click(action):
  p.locator('[data-do="'+action+'"]').first.click()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),action
 click('compareIntro');click('compareStart')
 assert 'תפוח' not in p.inner_text('main')
 click('cue:2');click('result:0');click('compareStep:1')
 click('result:3');click('undoCoach:1')
 assert p.evaluate('item.g===2&&item.i===0&&data.coach.length===1')
 click('result:3');click('compareStep:2');click('choosePic:0');click('result:0')
 assert 'חלק מהתצפיות' in p.inner_text('#practiceSuggestion')
 click('methods')
 assert p.evaluate('data.coach.map(r=>[r.g,r.i,r.v])')==[[1,0,1],[2,0,3],[0,0,0]]
 assert 'הזיהוי היה עצמאי' in p.inner_text('main')
 assert 'הרחבת מסר · לא ניתן להעריך' in p.inner_text('main')
 p.reload();click('methods');click('compareIntro');click('compareStart')
 assert p.evaluate('item.i===1')
 click('result:0');click('compareStep:4');click('result:2');click('methods')
 assert 'השיום היה עצמאי' in p.inner_text('main')
 assert 'הבנת מילים · אין תצפית' in p.inner_text('main')
 p.evaluate('data.coach[0].t-=8*DAY;methods()')
 assert 'הזיהוי היה עצמאי' not in p.inner_text('main')
 p.evaluate("data.coach.push({i:1,g:2,t:Date.now(),h:0,v:3});methods()")
 assert 'השיום היה עצמאי' not in p.inner_text('main')
 assert p.evaluate('''()=>{
  const now=Date.now()
  const row=(g,i,v,t)=>({g,i,v,t,h:0})
  data.coach=[row(1,0,3,now),row(1,0,0,now-100)]
  if(recentPicture(0,now)[0].v!==3)return false
  data.coach=[0,1,2,3,4,5].map(i=>row(1,i,0,now-i*100))
  data.coach.push(row(1,5,0,now+100))
  return choosePicture()===5
 }''')
 for values,expected in [([0,0,2],'שתי תמונות'),([1,0,0],'שליפה'),([0,2,0],'הילדה אוכלת תפוח'),([0,0,0],'הרחבה'),([3,0,0],'חלק מהתצפיות')]:
  assert p.evaluate('''([values,expected])=>{
   data.coach=compareOrder.map((g,j)=>({g,i:0,v:values[j],h:0,t:Date.now()}))
   const before=JSON.stringify(data)
   return practiceSuggestion(0).includes(expected)&&JSON.stringify(data)===before&&practiceSuggestion(0,Date.now()+DAY).includes('חלק מהתצפיות')
  }''',[values,expected])
 assert not errors,errors
 print('PASS: paired tasks, undo, skip, rotation, persistence, stale observations')
