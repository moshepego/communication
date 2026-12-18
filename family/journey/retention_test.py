"""Synthetic delayed cue follow-ups."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as a:
    b = a.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = b.new_page(viewport={'width':320,'height':800})
    p.set_default_timeout(3000)
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
    assert p.evaluate("""() => {
      const start=Date.now()-8*DAY
      const row=(i,d,h,v)=>({g:1,i,t:start+d*DAY,h,v})
      const prior=row(0,0,1,1)
      data.coach=[prior,row(0,1,0,0)]
      const status=()=>evidence(1)[1][0].status
      const result=[status()]
      data.coach[1].t--
      result.push(status())
      data.coach=[prior,row(0,1,2,1)]
      result.push(status())
      data.coach=[prior,row(0,1,0,3),row(0,2,0,0)]
      result.push(status())
      data.coach=[]
      for(let i=0;i<3;i++){
        data.coach.push(row(i,0,1,1),row(i,1,0,0),row(i+3,2,2,1),row(i+3,3,0,2))
      }
      result.push(compareHints(1).preferred)
      for(let i=0;i<3;i++)data.coach.push(row(i,4,2,1),row(i,5,0,2))
      result.push(compareHints(1).preferred)
      data.coach=[prior];save();coach()
      return result
    }""") == ['solo','early','unknown','skip',0,1]
    def click(key):
        p.locator('[data-do="'+key+'"]').first.click()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),key
    click('probe:1')
    click('showHints')
    assert p.locator('#success').is_disabled()
    click('cue:2')
    click('result:0')
    p.reload()
    assert p.evaluate('data.coach.at(-1).tried && data.coach.at(-1).v===1')
    assert p.evaluate('retention(1,1)') == [0,1]
    click('methods')
    assert 'רמז חוזר' in p.inner_text('main')
    assert not errors,errors
    b.close()
    print('Delayed cue follow-ups passed')
