from playwright.sync_api import sync_playwright
import os
with sync_playwright() as a:
 b=a.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':320,'height':720});p.set_default_timeout(2500)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto('http://localhost:'+os.getenv('PORT','3000')+'/journey.html#/coach')
 def click(k):
  p.locator('[data-do="'+k+'"]').first.click()
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), k
 def say(t):
  p.fill('#reply',t);p.press('#reply','Enter')
 def question(s):assert s in p.inner_text('#question'),p.inner_text('#question')
 click('talk');say('דינוזאור');question('הדינוזאור')
 say('בעצם, לא דינוזאור אלא הַחָתוּל');question('החתול')
 say('אני לא יודעת');assert p.inner_text('#idea');question('מה קורה')
 say('הוא לא רעב, הוא עצוב');question('איך אפשר לעזור')
 click('storyBack');question('החתול');click('storyBack');question('את מי')
 say('עצבני');question('החיה שבסיפור')
 say('אני לא רוצה להפסיק');question('החיה שבסיפור')
 say('אני רוצה להפסיק');assert p.evaluate('chat===null')
 for i,q in enumerate(['ארוחה','למשחק','חלום','לטיול']):
  click('talk');click('storyChoice:1');click('storyChoice:'+str(i));question(q)
  click('idea');assert p.inner_text('#idea')
  click('storyChoice:0');assert 'סיפרנו סיפור' in p.inner_text('h1')
  click('coach')
 click('talk');say('חתול');say('הוא רעב בעצם הוא משחק');question('למשחק')
 say('תעזרי לי');question('למשחק');assert 'צב' in p.inner_text('#idea')
 say('בעצם');question('למשחק');assert 'לתקן' in p.inner_text('#idea')
 say('בעצם הוא עָיֵף');question('חלום');question('החתול')
 click('storyBack');question('מה קורה')
 say('הוא משחק');say('התכוונתי שהוא רעב');question('ארוחה')
 click('storyChoice:0');assert 'דיברנו על ארוחה' in p.inner_text('main')
 assert 'תפוח' in p.inner_text('main')
 click('coach');click('talk');say('אולי החתול או הכלב')
 assert p.locator('#idea button').count()==2 and p.evaluate('chat.turn===0')
 p.locator('#idea button').first.press('Enter');question('החתול')
 say('הוא עייף אבל לא ממש רעב');question('חלום')
 say('בעצם הוא משחק או מטייל')
 assert p.locator('#idea button').count()==2
 p.locator('#idea button').last.click();question('לטיול')
 click('storyBack');question('החתול')
 say('הוא לא רוצה לישון אבל הוא רוצה לשחק');question('למשחק')
 say('די');click('talk');say('לא חתול או כלב');question('הכלב')
 say('הוא רעב או אוכל');question('ארוחה')
 assert p.evaluate('localStorage.length===0')
 assert not errors,errors
 print('PASS story corrections, boundaries, stopping, picture choices and local privacy')
