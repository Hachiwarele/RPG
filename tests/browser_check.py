"""Optional Chromium smoke test using Python Playwright and a running HTTP preview."""
import os
import re
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

BASE=os.environ.get('FLAME_TEST_URL','http://127.0.0.1:3000/')
CHROMIUM=os.environ.get('FLAME_CHROMIUM','/usr/bin/chromium')
SHOTS=os.environ.get('FLAME_SCREENSHOTS')
PROXY=os.environ.get('HTTPS_PROXY') if urlparse(BASE).scheme=='https' else None

def check_fit(page):
    assert page.locator('#screen').evaluate('(e) => e.getBoundingClientRect().right <= innerWidth')
    assert page.evaluate('document.documentElement.scrollWidth === innerWidth')
    if page.locator('#console').is_visible():
        assert page.locator('#ok-key').evaluate('(e) => e.getBoundingClientRect().bottom <= innerHeight')

def check_font(page,session,selector,expected):
    page.locator(selector).wait_for()
    page.evaluate('document.fonts.ready')
    root=session.send('DOM.getDocument')['root']['nodeId']
    node=session.send('DOM.querySelector',{'nodeId':root,'selector':selector})['nodeId']
    fonts=session.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts']
    assert len(fonts)==1 and fonts[0]['familyName']==expected and fonts[0]['isCustomFont'], (selector,fonts)

def shot(page,name):
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS)/f'{name}.png'))

with sync_playwright() as p:
    args=['--no-sandbox','--disable-dev-shm-usage']
    if not PROXY:
        args.append('--no-proxy-server')
    browser=p.chromium.launch(executable_path=CHROMIUM,args=args,proxy={'server':PROXY} if PROXY else None)
    for width,height in [(320,568),(390,844),(1280,900)]:
        context=browser.new_context(viewport={'width':width,'height':height},has_touch=width<500,is_mobile=width<500)
        page=context.new_page()
        page.set_default_timeout(10000)
        cdp=context.new_cdp_session(page)
        cdp.send('DOM.enable')
        cdp.send('CSS.enable')
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('console',lambda message:errors.append(message.text) if message.type=='error' else None)
        page.on('response',lambda response:errors.append(f'{response.status}: {response.url}') if response.status>=400 else None)
        page.goto(BASE)
        check_font(page,cdp,'.title h1','Flame Japanese Serif')
        page.wait_for_function('navigator.serviceWorker.controller !== null')
        page.wait_for_timeout(250)
        check_fit(page)
        shot(page,f'title-{width}')
        page.get_by_role('button',name='はじめから').click()
        page.get_by_role('textbox',name='名前').fill('ヒナ')
        page.get_by_role('button',name='鈴の旅人').click()
        page.get_by_role('button',name='旅立つ').click()
        check_font(page,cdp,'.dialog p','Flame Japanese Sans')
        shot(page,f'dialog-{width}')
        for _ in range(2):
            page.get_by_role('button',name='決定',exact=True).click()
        page.get_by_text('ヨスガ村',exact=True).wait_for()
        check_fit(page)
        shot(page,f'town-{width}')
        page.get_by_role('button',name='メニュー',exact=True).click()
        page.get_by_role('button',name='仲間・育成').click()
        page.get_by_role('button',name='ヒナ').click()
        page.get_by_text('使えるスキルポイント 0').wait_for()
        for _ in range(3):
            page.get_by_role('button',name='閉じる').click()
        if width==390:
            for key in ['ArrowLeft']*4+['ArrowUp']*2:
                page.keyboard.press(key)
            page.get_by_role('button',name='鍛冶屋',exact=True).click()
            page.locator('.zone').get_by_text('鍛冶屋',exact=True).wait_for()
            for key in ['ArrowUp']*2:
                page.keyboard.press(key)
            page.get_by_role('button',name='鍛冶職人',exact=True).click()
            check_font(page,cdp,'.panel-head h2','Flame Japanese Serif')
            shot(page,'forge-390')
            page.get_by_role('button',name='閉じる').click()
            for key in ['ArrowDown']*3:
                page.keyboard.press(key)
            page.locator('.zone').get_by_text('ヨスガ村',exact=True).wait_for()
            for key in ['ArrowDown']*2+['ArrowRight']*4:
                page.keyboard.press(key)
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
        check_font(page,cdp,'.zone','Flame Japanese Sans')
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
            page.get_by_role('button',name='旅を続ける').click()
            page.get_by_role('button',name='メニュー',exact=True).click()
            page.get_by_role('button',name='図鑑',exact=True).click()
            page.get_by_role('button',name=re.compile('魔物図鑑')).click()
            shot(page,'monster-book-390')
            page.get_by_role('combobox',name='記録の状態').select_option('defeated')
            known=page.locator('.folio-entry:not([disabled])').first
            name=known.locator('.entry-name').text_content()
            page.get_by_role('searchbox',name='名前で検索').fill(name)
            assert page.locator('.folio-entry:not([disabled])').count()==1
            known.click()
            page.locator('.folio-fact').get_by_text('ドロップ',exact=True).wait_for()
            shot(page,'monster-page-390')
            page.get_by_role('button',name='閉じる').click()
            page.get_by_role('button',name='閉じる').click()
            page.get_by_role('button',name=re.compile('武器・防具・道具図鑑')).click()
            page.get_by_role('combobox',name='種類').select_option('消耗品')
            page.locator('.folio-entry').get_by_text('薬草',exact=True).click()
            page.locator('.folio-fact').get_by_text('購入',exact=True).wait_for()
            shot(page,'item-page-390')
            for _ in range(3):
                page.get_by_role('button',name='閉じる').click()
            page.get_by_role('button',name='タイトルに戻る').click()
            save=(Path(__file__).parent/'fixtures'/'save-pre-1.1.json').read_text()
            page.evaluate("(data) => localStorage.setItem('legacy-of-the-flame.save', data)",save)
            page.reload(wait_until='load')
            page.get_by_role('button',name='旅をつづける').click()
            page.get_by_role('button',name='記録を開く').click()
            page.locator('.zone').get_by_text('墓標の砂洲',exact=True).wait_for()
            for _ in range(4):
                page.keyboard.press('ArrowRight')
            assert page.locator('.member').count()==4
            check_fit(page)
            page.wait_for_timeout(270)
            shot(page,'four-travelers-390')
        assert not errors,errors
        context.close()
    browser.close()
print('Chromium UI, touch, keyboard, save/resume and offline passed at 320, 390 and 1280 px.')
