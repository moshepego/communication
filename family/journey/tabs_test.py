import os
from playwright.sync_api import sync_playwright
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 ctx=b.new_context()
 first,second=[ctx.new_page() for _ in range(2)]
 for p in (first,second):
  p.set_default_timeout(2500)
  p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#tabtest')
 def click(p,k):p.locator('[data-do="'+k+'"]').first.click()
 click(first,'start:0');click(first,'mark:1')
 click(second,'start:2')
 assert 'חלון אחר' in second.inner_text('#status')
 assert second.evaluate('data.rows.length===1&&data.run.g===0')
 click(second,'play');click(second,'mark:0')
 first.reload()
 assert first.evaluate('data.rows.length===2&&data.run.n===2')
 print('PASS: stale tab recovered without losing newer data')
