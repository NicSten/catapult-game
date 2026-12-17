"""Run after node build.mjs with Python Playwright and Chromium installed."""
from pathlib import Path
import shutil
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 t=b.new_page(viewport={'width':1280,'height':800})
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(4000)
 if len(sys.argv)>1:
  t.goto(sys.argv[1])
 else:
  t.set_content(Path('Rival-Keeps.html').read_text())
 t.wait_for_selector('#fire')
 for width in [320,375,550,768,901,1024,1280]:
  t.set_viewport_size({'width':width,'height':800})
  assert t.evaluate('document.documentElement.scrollWidth')==width
 t.focus('#wall')
 t.keyboard.press('Enter')
 assert t.evaluate('document.activeElement.id')=='wall'
 assert t.get_attribute('#wall','aria-pressed')=='true'
 assert t.is_disabled('[data-card=mend]')
 t.click('#sound')
 t.click('#sound')
 t.click('text=How to play')
 t.click('text=Back to battle')
 t.clock.install()
 for mode in ['captain','solo','hard','local']:
  t.set_viewport_size({'width':375,'height':810})
  t.emulate_media(reduced_motion='reduce' if mode=='solo' else 'no-preference')
  t.click('#reset')
  t.click('[data-mode='+mode+']')
  assert t.evaluate('document.body.scrollWidth')==375
  for r in range(10):
   for j in range(2 if mode=='local' else 1):
    if mode=='local' and (r or j):
     assert t.is_visible('#ready')
     assert not t.locator('.face').count()
     t.click('#ready')
    if not r:
     t.click('#reroll')
     assert t.is_disabled('#reroll')
     t.click('#raid')
    if r<3 and t.is_enabled('[data-card='+['salvo','vault','mend'][r]+']'):t.click('[data-card='+['salvo','vault','mend'][r]+']')
    assert t.locator('.face').count()==2
    assert t.locator('.controls button[aria-pressed=true]:disabled').count()==0
    t.click('#fire')
   t.clock.run_for(1500)
   assert not errors,errors
   if t.is_visible('#again'):break
  assert t.is_visible('#again')
  t.click('#history')
  assert t.locator('#ledger article').count()==r+1
  t.click('#log button')
  print(mode,t.inner_text('.controls'))
  t.click('#again')
  assert '1/10' in t.inner_text('main')
  assert t.is_hidden('#history')
  assert t.is_enabled('[data-card=salvo]')
 assert not errors,errors
