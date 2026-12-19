import os
from playwright.sync_api import sync_playwright
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':340,'height':785});p.set_default_timeout(2200)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/language')
 def click(k):
  p.locator('[data-do="'+k+'"]').first.click()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),k
 click('care');click('language')
 for g in range(4):
  click('introMeet:'+str(g));click('newMeet:'+str(g))
  click('symbol:0')
  if g==0:assert 'מצאתם' in p.inner_text('#reaction')
  click('rateMeet:0');assert p.evaluate('levelAt(current(),1)')==1
  click('hintMeet');click('hintMeet');click('rateMeet:1');assert p.evaluate('levelAt(current(),2)')==0
  click('language');p.reload();click('stepMeet');click('rateMeet:3');click('undoMeet')
  click('rateMeet:2');click('rateMeet:2');click('stepMeet');click('rateMeet:3')
  assert 'מפגש מלא' in p.inner_text('main')
  click('language')
 click('introMeet:1');click('newMeet:5');click('endMeet');assert 'מפגש חלקי' in p.inner_text('main')
 click('clinic');click('historyMeet');click('reportMeet:0');click('map');click('language')
 assert p.evaluate('data.meets.length')==5
 assert not errors,errors
 print('PASS')
