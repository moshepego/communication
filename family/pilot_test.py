from playwright.sync_api import sync_playwright
import json,pathlib,sys
url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/pilot.html'
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for width in (320,390,1280):
  p=b.new_page(viewport={'width':width,'height':800})
  p.set_default_timeout(2200)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(url)
  def click(s):
   p.get_by_role('button',name=s,exact=True).click()
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),s
  def start():
   click('להתחלת התנסות');click('מתחילים');assert p.locator('form').count()
   for c in p.locator('input').all():c.check()
   click('מתחילים')
  def answer(i):
   click(['לבד','עם עזרה','עדיין לא','לא נבדק'][i%4]);click('אישור והמשך')
  click('הדגמה למבוגר');answer(0);click('הפסקה');click('יציאה מההדגמה');start()
  answer(0);click('תיקון הסימון הקודם');click('לבד');click('שינוי');answer(0)
  click('הפסקה');click('חזרה לבית');p.reload();click('המשך ההתנסות')
  for i in range(1,12):
   if i==6:click('לסבב השני')
   answer(i)
  p.select_option('#f0',index=1);click('סיום וצפייה בדוח')
  with p.expect_download() as d:click('הורדת נתונים (JSON)')
  data=json.loads(d.value.path().read_text())
  assert len(set(x['word'] for x in data['items']))==12 and data['completed']
  assert data['feedback'][0][1]=='ברורות'
  p.reload();click('לדוח השמור');click('חזרה לבית')
  p.once('dialog',lambda d:d.accept());click('מחיקת ההתנסות');start()
  answer(3);click('הפסקה');click('סיום מוקדם ומשוב');click('סיום וצפייה בדוח')
  assert 'סיכום חלקי' in p.inner_text('h1')
  assert not errors,errors
  print('OK',width)
