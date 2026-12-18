from playwright.sync_api import sync_playwright
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page();p.on('pageerror',lambda e:print('error',e));p.set_default_timeout(3000)
 p.route("https://**",lambda r:r.abort())
 p.goto('http://localhost:3000/')
 p.wait_for_timeout(1400)
 def click(t):p.get_by_text(t,exact=True).first.click()
 def fit():
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),p.evaluate("document.documentElement.scrollWidth")
 p.set_viewport_size(dict(width=360,height=800))
 fit();click('בוחרים מטרה ←');p.wait_for_selector('.family')
 fit();click('בסיס');fit()
 p.locator('.family summary').last.click()
 p.fill('#fHeard','דג');click('השוואה');print(p.inner_text('#fResult'))
 click('עם עזרה');p.reload();click('ממשיכים');click('באופן עצמאי');click('באופן עצמאי');click('סיכום להורים');fit()
 print(p.inner_text('.family')[:230])
 p.evaluate("window.one=R.cur;window.two=addKid({name:'שני'});setCur(two)")
 p.wait_for_timeout(400);print(p.inner_text('.family')[:100])
 assert 'שני' in p.inner_text('.family')
 click('דוח למשפחה ולאיש המקצוע')
 assert 'טרם סומנו' in p.inner_text('.family')
 p.evaluate('setCur(one)');p.wait_for_timeout(300);click('בסיס');assert 'חזרה' in p.inner_text('.family')
 for i in range(4):
  for j in range(2):
   p.evaluate(f"family.begin({i},{j})")
   for k in range(3):fit();p.evaluate("family.record(false)")
   assert 'כל הכבוד' in p.inner_text('.family')
 click('סיכום להורים');p.pdf(path='work/report.pdf',format='A4')
 for route in ['read','speak','progress','today','ai','kids','']:
  p.evaluate("location.hash='#/"+route+"'");p.wait_for_timeout(300)
  print(route,p.evaluate('ROUTE.r'),p.evaluate('document.documentElement.scrollWidth'))
