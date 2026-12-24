"""Exercise Ver.1.2's transfers, commerce, map, quests and sprite decoding."""
import json
import os
import re
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

BASE=os.environ.get('FLAME_TEST_URL','http://127.0.0.1:3000/')
CHROMIUM=os.environ.get('FLAME_CHROMIUM','/usr/bin/chromium')
SAVE_KEY='legacy-of-the-flame.save'
FIXTURES=Path(__file__).parent/'fixtures'
SHOTS=os.environ.get('FLAME_SCREENSHOTS')

def button(page,name):
    return page.get_by_role('button',name=name,exact=isinstance(name,str))

def shot(page,name):
    if SHOTS:
        page.screenshot(path=str(Path(SHOTS)/f'{name}.png'))

def continue_game(page):
    button(page,'旅をつづける').click()
    button(page,'記録を開く').click()

with sync_playwright() as p:
    proxy=os.environ.get('HTTPS_PROXY') if urlparse(BASE).scheme=='https' else None
    opts=['--no-sandbox','--disable-dev-shm-usage']
    if not proxy: opts.append('--no-proxy-server')
    browser=p.chromium.launch(executable_path=CHROMIUM,args=opts,proxy={'server':proxy} if proxy else None)
    context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,accept_downloads=True)
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda message:errors.append((message.text,message.location)) if message.type=='error' else None)
    page.set_default_timeout(12500)
    page.goto(BASE)
    page.wait_for_function('navigator.serviceWorker.controller !== null',timeout=20000)
    assert page.locator('#save-indicator').text_content()=='Ver. 1.2'

    # Decode each actual sprite file while offline, through the active worker.
    context.set_offline(True)
    sheets=page.evaluate("""async () => {
      const {monsters}=await import('./game/catalog.js');
      const {sprites}=await import('./game/sprite-data.js');
      return await Promise.all(Object.values(monsters).map(async m => {
        const sprite=new Image();
        sprite.src='./assets/sprites/'+m.art+'.png';
        await sprite.decode();
        return [m.art,sprite.naturalWidth===sprites[m.art][0]*12];
      }));
    }""")
    assert len(sheets)==len({name for name,valid in sheets})==80 and all(valid for name,valid in sheets)

    button(page,'設定').click()
    button(page,'セーブデータ').click()
    button(page,'JSONファイルから復元').click()
    page.get_by_label('セーブファイルを選ぶ').set_input_files(str(FIXTURES/'save-v1.1.json'))
    page.get_by_role('dialog',name='復元内容を確認').wait_for()
    page.get_by_text(re.compile('ナギ.*宿屋')).wait_for()
    assert page.evaluate("(key)=>localStorage.getItem(key)",SAVE_KEY) is None
    shot(page,'restore-preview')
    button(page,'この記録に復元する').click()
    continue_game(page)
    page.locator('.zone').get_by_text('宿屋',exact=True).wait_for()
    for key in ['ArrowUp','ArrowUp','ArrowLeft','ArrowLeft','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight']:
        page.keyboard.press(key)
    assert page.locator('.member').count()==4
    button(page,'ミニマップを拡大').click()
    page.get_by_role('dialog',name='周辺地図').wait_for()
    shot(page,'minimap-expanded')
    button(page,'小地図を隠す').click()
    button(page,'閉じる').click()
    assert page.locator('.map-widget').is_hidden()

    button(page,'メニュー').click()
    button(page,'設定').click()
    button(page,'セーブデータ').click()
    with page.expect_download() as download:
        button(page,'JSONファイルを保存').click()
    file=download.value
    assert file.suggested_filename.startswith('継火の旅路_')
    exported=json.loads(Path(file.path()).read_text())
    assert json.loads(exported['body'])['name']=='ナギ'
    button(page,'JSONファイルから復元').click()
    before=page.evaluate("(key)=>localStorage.getItem(key)",SAVE_KEY)
    page.get_by_label('セーブファイルを選ぶ').set_input_files(
        {'name':'broken.json','mimeType':'application/json','buffer':b'{"version":2}'})
    page.get_by_text('継火の旅路の記録を読み取れません。',exact=False).wait_for()
    assert page.evaluate("(key)=>localStorage.getItem(key)",SAVE_KEY)==before

    for _ in range(4):
        button(page,'閉じる').click()
    button(page,'タイトルに戻る').click()
    page.evaluate("""async () => {
      const {newJourney,transition,give}=await import('./game/state.js');
      const {saveGame}=await import('./game/save.js');
      const state=newJourney('ルリ','ranger');
      state.pending=[];
      state.gold=100;
      give(state,'e1-0');
      transition(state,'s0-2');
      saveGame(localStorage,state);
    }""")
    page.reload(wait_until='load')
    continue_game(page)
    page.keyboard.press('ArrowUp');page.keyboard.press('ArrowUp')
    button(page,'道具屋の店員').click()
    button(page,'買う').click()
    button(page,re.compile('薬草')).click()
    page.get_by_role('spinbutton',name='数量').fill('3')
    assert page.locator('.market-totals dd').last.text_content()=='64 G'
    shot(page,'bulk-purchase')
    button(page,'購入する').click()
    assert page.get_by_text('所持金 64 G',exact=True).is_visible()
    button(page,'閉じる').click()
    button(page,'閉じる').click()
    button(page,'メニュー').click()
    button(page,'装備').click()
    button(page,re.compile('ルリ')).click()
    button(page,'おすすめ装備').click()
    page.get_by_text(re.compile('柳の剣.*流木の剣')).wait_for()
    shot(page,'recommended-gear')
    button(page,'この装備に変更').click()
    page.get_by_text('流木の剣',exact=True).wait_for()

    for _ in range(2):
        button(page,'閉じる').click()
    button(page,'タイトルに戻る').click()
    page.evaluate("""async () => {
      const {newJourney,transition}=await import('./game/state.js');
      const {saveGame}=await import('./game/save.js');
      const s=newJourney('ルリ','ranger');
      s.pending=[];
      transition(s,'t0',[11,11]);
      s.face=[0,-1];
      saveGame(localStorage,s);
    }""")
    page.reload(wait_until='load')
    continue_game(page)
    button(page,'依頼掲示板').click()
    button(page,re.compile('夕方の羽音')).click()
    button(page,'引き受ける').click()
    assert re.search('討伐.*0 / 2',page.locator('.puzzle-status').text_content())
    shot(page,'quest-detail')
    button(page,'閉じる').click()
    button(page,'閉じる').click()
    assert '夕方の羽音' in page.locator('#objective').text_content()
    assert not errors,errors
    browser.close()

print('Ver.1.2 Chromium: 80 offline sprites, legacy import, export, damaged-file rejection, map, bulk purchase, equipment and quest tracking passed.')
