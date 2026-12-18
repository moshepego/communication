"""Two isolated devices, in-memory simulated revision server only."""
from playwright.sync_api import sync_playwright
import os,json

with sync_playwright() as a:
    b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    db={'rev':0}
    def api(route):
        req=route.request.post_data_json
        if req['op']=='put':
            if req['rev']!=db['rev']:
                return route.fulfill(status=409,body='')
            db.update(rev=db['rev']+1,payload=req['payload'])
        route.fulfill(json=db)
    x,y=b.new_page(),b.new_page()
    for p in [x,y]:
        p.route('**/api/journey',api)
        p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
        p.on('dialog',lambda d:d.accept())
    x.evaluate("async()=>{account=await keys('a'.repeat(64));await push(account,data)}")
    y.evaluate("async()=>pull(await keys('a'.repeat(64)))")
    for i,p in enumerate([x,y]):
        p.evaluate('i=>{data.coach.push({g:1,i,t:1000+i,h:0,v:0});save();accountPage()}',i)
    x.evaluate('push(account,data)')
    assert y.evaluate("push(account,data).then(()=>false,()=>account.dirty)")
    y.locator('[data-do=reconcile]').click()
    y.get_by_text('גרסה 2',exact=False).first.wait_for(timeout=4000)
    assert y.evaluate('data.coach.length===2 && account.dirty && account.base.coach.length===1')
    assert db['rev']==2
    y.evaluate('push(account,data)')
    x.evaluate('pull(account)')
    assert x.evaluate('data.coach.map(r=>r.i)')==[0,1]
    assert x.evaluate("""()=>{
      const test=(a,b,c)=>{try{combineCoach(a,b,c);return false}catch{return true}}
      return test(data,empty(),data)&&test(empty(),data,data)&&test(empty(),{...data,plan:{g:0,tip:1}},empty())
    }""")
    b.close()
    print('Two-device merge passed')
