"""Synthetic observations, including a long break and out-of-order dates."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as a:
    b = a.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = b.new_page(viewport={'width':320,'height':800})
    p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
    assert p.evaluate("""() => {
      const now=Date.now()
      const row=(days,v=2)=>({g:1,i:0,v,h:v===2?1:0,t:now-days*DAY})
      data.coach=[row(28),row(29),row(-1)]
      const edge=recent(1,now).length
      data.coach=[row(31),row(30),row(29)]
      const stale=[planFor(1).count,planFor(1).due,!!caution(),delayedPrompt(1,0)]
      data.coach.push(row(1),row(3),row(2))
      const active=[planFor(1).count,planFor(1).due,!!caution()]
      data.coach.push(row(0,3))
      const skip=planFor(1).due
      data.coach.push(...Array(6).fill(row(0,0)))
      save();coach()
      return [edge,...stale,...active,skip,!!caution(),assessed(1).length]
    }""") == [1,0,False,False,False,3,True,True,False,False,12]
    p.reload()
    assert '28 הימים' in p.inner_text('main')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.locator('[data-do="methods"]').click()
    assert '6 מתוך 12' in p.inner_text('main')
    b.close()
    print('Plan and consultation window passed')
