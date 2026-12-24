"""Check the previous public worker and Ver. 1.2 in one browser profile."""
import io
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import tarfile
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
PREVIOUS='a700ba8'
CHROMIUM=os.environ.get('FLAME_CHROMIUM','/usr/bin/chromium')

class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        fixed=super().translate_path(path)
        return str(self.server.release / Path(fixed).relative_to(self.directory))

    def log_message(self,*args):
        pass

with TemporaryDirectory(prefix='.flame-sw-',dir=ROOT) as directory:
    old=Path(directory)
    archive=subprocess.check_output(['git','archive',PREVIOUS,'public'],cwd=ROOT)
    with tarfile.open(fileobj=io.BytesIO(archive)) as bundle:
        bundle.extractall(old,filter='data')
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(ROOT/'public'))) as server:
        server.release=old/'public'
        Thread(target=server.serve_forever,daemon=True).start()
        url=f'http://127.0.0.1:{server.server_port}/'
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=CHROMIUM,args=['--no-sandbox','--disable-dev-shm-usage','--no-proxy-server'])
            context=browser.new_context()
            old_page=context.new_page()
            old_page.goto(url)
            old_page.wait_for_function('navigator.serviceWorker.controller !== null',timeout=20000)
            assert old_page.locator('#save-indicator').text_content()=='Ver. 1.1'
            old_page.evaluate("(data) => localStorage.setItem('legacy-of-the-flame.save',data)",
                              (ROOT/'tests/fixtures/save-pre-1.1.json').read_text())
            server.release=ROOT/'public'
            old_page.evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update())')
            old_page.wait_for_function('async () => !!(await navigator.serviceWorker.getRegistration()).waiting',timeout=25000)
            old_page.reload()
            assert old_page.locator('#save-indicator').text_content()=='Ver. 1.1'
            old_page.close()
            # An uncontrolled blank page leaves the worker no in-scope clients
            # while the browser completes old-client teardown and activation.
            for _ in range(8):
                new_page=context.new_page()
                new_page.wait_for_timeout(450)
                new_page.goto(url)
                new_page.get_by_role('button',name='旅をつづける').wait_for()
                if new_page.locator('#save-indicator').text_content()=='Ver. 1.2':
                    break
                new_page.close()
            else:
                raise AssertionError('The new worker never took control')
            context.set_offline(True)
            new_page.reload()
            new_page.get_by_role('button',name='旅をつづける').click()
            new_page.get_by_role('button',name='記録を開く').click()
            new_page.locator('.zone').get_by_text('墓標の砂洲',exact=True).wait_for()
            assert new_page.locator('.member').count()==4
            browser.close()
        server.shutdown()
print('Worker upgrade stays consistent across open tabs and restores the old save offline.')
