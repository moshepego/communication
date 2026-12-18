"""Matched items in consecutive 14-day windows, synthetic history only."""
from playwright.sync_api import sync_playwright
import os

with sync_playwright() as a:
    b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page(viewport={'width':320,'height':700})
    p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
    assert p.evaluate("""()=>{
      const now=Date.now()
      const row=(i,d,v,g=1)=>({i,t:now-d*DAY,v,g,h:0})
      data.coach=[row(0,14,0),row(0,28,2),row(1,15,0),row(1,1,3),row(1,2,0),
        row(2,29,2),row(2,1,0),row(0,-1,2),row(0,16,2,3),row(0,1,0,3)]
      const r=periodStats(1,now)
      return [r.before.n,r.after.n,r.after.skips,r.shared,r.first,r.second]
    }""")==[2,3,1,[0],0,1]
    p.evaluate('()=>{data.coach[1].t+=60000;data.coach[0].t+=60000}')
    p.locator('[data-do=methods]').click()
    report=p.locator('#periods article')
    assert report.count()==4
    assert 'אין פריטים' in report.nth(0).inner_text()
    assert 'קודם 0 מתוך 1 · כעת 1 מתוך 1' in report.nth(1).inner_text()
    assert 'צליל היעד לפי המבוגר' in report.nth(3).inner_text()
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.emulate_media(media='print')
    assert report.first.is_visible()
    p.evaluate('preview=[];clinic()')
    assert not report.count() and not p.locator('[data-do=methods]').count()
    b.close()
    print('Matched periods passed')
