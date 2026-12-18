from playwright.sync_api import sync_playwright
import json,sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page();p.set_default_timeout(2500)
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/pilot.html')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 def click(t):p.get_by_role('button',name=t,exact=True).click()
 def seed(raw):
  p.evaluate('s=>localStorage.setItem(key,s)',raw);p.reload()
 for raw in ['{','null','{"rows":[],"group":1,"finished":"yes","feedback":[]}']:
  seed(raw);click('הדגמה למבוגר');click('הפסקה');click('יציאה מההדגמה')
  assert p.evaluate('localStorage.getItem(key)')==raw
  assert 'אינה קריאה' in p.inner_text('h1')
 p.once('dialog',lambda d:d.accept());click('מחיקת השמירה הפגומה')
 click('להתחלת התנסות')
 for c in p.locator('input').all():c.check()
 click('מתחילים');click('לבד');click('אישור והמשך');click('הפסקה');click('סיום מוקדם ומשוב')
 p.select_option('#f1',index=2);p.reload();click('המשך ההתנסות')
 assert p.input_value('#f1')=='ארוך מדי'
 click('סיום וצפייה בדוח');p.reload();click('לדוח השמור')
 assert 'ארוך מדי' in p.inner_text('main')
 click('חזרה לבית')
 # Simulate another writer just before deletion, without a storage event.
 p.evaluate("localStorage.setItem(key,JSON.stringify({...state,rows:['לבד','לבד']}))")
 p.on('dialog',lambda d:d.accept())
 click('מחיקת ההתנסות');p.wait_for_selector('h1')
 assert p.evaluate('JSON.parse(localStorage.getItem(key)).rows.length')==2
 assert not errors,errors
 print('PASS: damaged sessions, early feedback restore, stale delete')
