from playwright.sync_api import sync_playwright
from urllib.request import Request,urlopen
from urllib.error import HTTPError
import json
host='http://127.0.0.1:8743'
for origin in ['https://example.org',host]:
 try:
  req=Request(host+'/transcribe',bytes(32000),{'Origin':origin,'X-Nur':'demo'})
  assert json.load(urlopen(req))['text']=='' and origin==host
 except HTTPError as e:assert origin!=host and e.code==403
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
 p=b.new_page(viewport={'width':320,'height':720});p.set_default_timeout(60000)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:errors.append(r.url) if not r.url.startswith(host+'/') else None)
 p.goto(host)
 def click(k):p.locator('[data-do="'+k+'"]').first.click()
 for k in ['oralMenu','dialog29','moment:1']:click(k)
 p.fill('#answer29','אני צמא');click('interpret34')
 p.locator('#status29 button').first.wait_for()
 assert 'מים' in p.inner_text('#status29') and p.evaluate('round29.t===0')
 print('DictaLM OK',flush=True)
 click('edit34');click('clear34')
 with p.expect_response('**/transcribe') as response:click('record34')
 assert response.value.ok
 p.wait_for_timeout(300);assert p.evaluate('!stream&&!localJob')
 assert p.evaluate('localStorage.length===0')
 click('clear34');assert not p.input_value('#answer29')
 click('record34');p.wait_for_timeout(300);assert p.evaluate('!!stream');click('dialog29')
 assert p.evaluate('!stream&&!recording') and not errors,errors
 print('microphone, silence, origin, cleanup OK')
