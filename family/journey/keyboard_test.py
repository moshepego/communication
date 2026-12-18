"""Keyboard navigation during a delayed practice task with dummy history."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as a:
    b = a.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    p = b.new_page(viewport={'width':320,'height':640})
    p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
    p.evaluate("""() => {
      data.coach=[{g:1,i:0,v:1,h:1,t:Date.now()-2*DAY}]
      coach()
    }""")
    assert p.get_by_role('button',name='מתחילים · שליפת מילים').count()==1
    def key(k,selector):
        p.keyboard.press(k)
        assert p.locator(selector+':focus').count(),selector
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    for _ in range(20):
        if p.locator('[data-do="probe:1"]:focus').count():
            break
        p.keyboard.press('Tab')
    else:
        raise AssertionError('Could not reach naming task')
    key('Enter','h1')
    key('Tab','[data-do="showHints"]')
    key('Space','#cues button.primary')
    assert p.locator('#success').is_disabled()
    key('Shift+Tab','[data-do="cue:1"]')
    key('Enter','#cues')
    hint=p.locator('#cues')
    assert hint.inner_text() in hint.get_attribute('aria-label')
    key('Tab','#success')
    assert p.evaluate('data.coach.length')==1
    key('Enter','h1')
    assert p.evaluate('data.coach.length===2 && data.coach[1].v===1')
    b.close()
    print('Keyboard practice passed')
