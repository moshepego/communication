"""Chromium fake microphone only. No external transcription."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as a:
    b=a.chromium.launch(executable_path='/usr/bin/chromium',args=[
        '--no-sandbox','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
    p=b.new_page()
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
    p.evaluate('start(0)')
    p.locator('main summary').first.click()
    mic=p.locator('[data-do=mic]')
    delete=p.locator('[data-do=discardAudio]')
    assert delete.is_hidden()
    p.evaluate("""() => {
      const devices=navigator.mediaDevices, real=devices.getUserMedia.bind(devices)
      devices.getUserMedia=()=>new Promise((resolve,reject)=>{
        window.rejectOld=reject;devices.getUserMedia=real
      })
    }""")
    mic.click()
    delete.click()
    mic.click()
    p.get_by_role('button',name='עצירה',exact=True).wait_for()
    p.evaluate("rejectOld(new Error('late denial'))")
    assert p.evaluate("recording.state==='recording'")
    p.wait_for_timeout(400)
    mic.click()
    p.locator('#audio audio').wait_for()
    p.evaluate("window.oldPlayer=document.querySelector('#audio audio')")
    delete.click()
    assert p.evaluate("url===null && !oldPlayer.isConnected && !oldPlayer.hasAttribute('src') && oldPlayer.paused")
    assert delete.is_hidden() and mic.is_enabled()
    mic.click()
    p.get_by_role('button',name='עצירה',exact=True).wait_for()
    p.evaluate("""() => {
      window.track=stream.getTracks()[0]
      Object.defineProperty(document,'hidden',{value:true})
      document.dispatchEvent(new Event('visibilitychange'))
    }""")
    assert p.evaluate("track.readyState==='ended' && recording===null && url===null && data.run.n===0")
    assert delete.is_hidden() and mic.is_enabled()
    assert not errors,errors
    b.close()
    print('Audio privacy passed')
