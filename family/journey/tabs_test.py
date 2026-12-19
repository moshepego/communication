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
 def full(p):
  p.evaluate("""()=>{window.write=Storage.prototype.setItem
   Storage.prototype.setItem=()=>{throw new DOMException('full','QuotaExceededError')}}""")
 def recover(p):p.evaluate('()=>{Storage.prototype.setItem=window.write}')
 full(first)
 click(first,'play');click(first,'mark:1');click(first,'map')
 assert first.locator('[data-do=retryLocal]').is_visible()
 assert first.evaluate("localPending && !dispatchEvent(new Event('beforeunload',{cancelable:true}))")
 click(first,'retryLocal')
 assert first.evaluate('localPending && data.rows.length===3')
 recover(first);click(first,'retryLocal');first.reload()
 assert first.evaluate('!localPending && data.rows.length===3 && !data.run')
 second.reload();full(first)
 click(first,'start:1');click(first,'mark:0')
 recover(first);click(second,'start:2');click(first,'retryLocal')
 assert first.evaluate('localPending && data.rows.length===4 && JSON.parse(localStorage.getItem(storage)).run.g===2')
 click(first,'backupPage')
 assert first.locator('[data-do=backupKey]').is_visible()
 assert first.evaluate('localPending && data.run.g===1')
 print('PASS: quota recovery and preservation of conflicting temporary data')
