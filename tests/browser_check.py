"""Optional Chromium smoke test using Python Playwright and a running HTTP preview."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE=os.environ.get('FLAME_TEST_URL','http://127.0.0.1:3000/')
CHROMIUM=os.environ.get('FLAME_CHROMIUM','/usr/bin/chromium')
SHOTS=os.environ.get('FLAME_SCREENSHOTS')

def check_fit(page):
    assert page.locator('#screen').evaluate('(e) => e.getBoundingClientRect().right <= innerWidth')
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    if page.locator('#console').is_visible():
        assert page.locator('#ok-key').evaluate('(e) => e.getBoundingClientRect().bottom <= innerHeight')

def shot(page,name):
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS)/f'{name}.png'))

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=CHROMIUM,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
    for width,height in [(320,568),(390,844),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},has_touch=width<500,is_mobile=width<500)
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('console',lambda message:errors.append(message.text) if message.type=='error' else None)
        page.on('response',lambda response:errors.append(f'{response.status}: {response.url}') if response.status>=400 else None)
        page.goto(BASE)
        page.evaluate('navigator.serviceWorker.ready')
        page.wait_for_function('navigator.serviceWorker.controller !== null')
        page.wait_for_timeout(250)
        check_fit(page)
        shot(page,f'title-{width}')
        page.get_by_role('button',name='はじめから').click()
        page.get_by_role('textbox',name='名前').fill('ヒナ')
        page.get_by_role('button',name='鈴の旅人').click()
        page.get_by_role('button',name='旅立つ').click()
        for _ in range(2):
            page.get_by_role('button',name='決定',exact=True).click()
        page.get_by_text('ヨスガ村',exact=True).wait_for()
        check_fit(page)
        shot(page,f'town-{width}')
        page.get_by_role('button',name='メニュー',exact=True).click()
        page.get_by_role('button',name='仲間・育成').click()
        page.get_by_role('button',name='ヒナ').click()
        page.get_by_text('振り分け可能なスキルポイント 0').wait_for()
        for _ in range(3):
            page.get_by_role('button',name='閉じる').click()
        if width<500:
            page.get_by_role('button',name='下',exact=True).tap()
        else:
            page.keyboard.press('ArrowDown')
        page.get_by_text('アウレの街道',exact=True).wait_for()
        for key in ['ArrowUp','ArrowUp']+['ArrowRight']*4+['ArrowUp']:
            page.keyboard.press(key)
            page.wait_for_timeout(112)
        page.get_by_text('風止まり',exact=True).wait_for()
        check_fit(page)
        shot(page,f'dungeon-{width}')
        context.set_offline(True)
        page.reload(wait_until='load')
        page.get_by_role('button',name='旅をつづける').click()
        page.get_by_role('button',name='記録を開く').click()
        page.get_by_text('風止まり',exact=True).wait_for()
        page.wait_for_timeout(200)
        if width==390:
            for _ in range(3):
                page.keyboard.press('ArrowRight')
            page.keyboard.press('z')
            page.get_by_text('宝箱',exact=True).wait_for(timeout=5000)
            page.get_by_role('button',name='決定',exact=True).click()
            for i in range(30):
                page.keyboard.press('ArrowLeft' if i%2==0 else 'ArrowRight')
                if page.get_by_role('button',name='攻撃',exact=True).is_visible():
                    break
            page.get_by_role('button',name='攻撃',exact=True).wait_for(timeout=5000)
            check_fit(page)
            page.wait_for_timeout(300)
            shot(page,'battle-390')
            page.get_by_role('button',name='速度 1×').click()
            page.get_by_role('button',name='速度 2×').click()
            page.get_by_role('button',name='オート',exact=True).click()
            page.get_by_text('勝利',exact=True).wait_for(timeout=20000)
        assert not errors,errors
        context.close()
    browser.close()
print('Chromium UI, touch, keyboard, save/resume and offline passed at 320, 390 and 1280 px.')
