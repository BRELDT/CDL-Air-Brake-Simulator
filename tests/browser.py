"""Run with Python Playwright and Chromium installed. Uses only a local server."""
import asyncio
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import threading
import time
from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

async def exam(browser, url, kind):
    ctx = await browser.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True)
    page = await ctx.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.goto(url)
    await page.get_by_role("button",name="Exam",exact=True).click()
    if kind == "B":
        await page.locator("#vehicle").click()
        assert not await page.locator("#red").is_visible()
    assert not await page.locator(".target").count()
    await page.locator("#chock").click()
    for _ in range(5):
        await page.locator("#brake").tap()
    await page.locator("#start").click()
    await page.wait_for_function("document.querySelector('#eventReading').textContent.includes('Cutoff')")
    for control in ["off","on","yellow"]+ (["red"] if kind=="A" else []):
        await page.locator("#"+control).click()
    cdp = await ctx.new_cdp_session(page)
    async def point(selector, finger):
        box = await page.locator(selector).bounding_box()
        return dict(x=box['x']+box['width']/2,y=box['y']+box['height']/2,id=finger)
    brake = await point('#brake',1)
    timer = await point('#timer',2)
    async def touch(action,points):
        await cdp.send('Input.dispatchTouchEvent',dict(type=action,touchPoints=points))
    await touch('touchStart',[brake])
    await asyncio.sleep(1.4)
    await touch('touchStart',[brake,timer])
    # Leave both contacts down until the timed reading is complete.
    start = time.monotonic()
    assert await page.locator("#timer").inner_text()=="Timing…"
    await page.wait_for_function("document.querySelector('#clock').textContent==='01:00'",timeout=65000)
    elapsed=time.monotonic()-start
    assert 59.5 < elapsed < 63, elapsed
    await touch('touchEnd',[])
    for _ in range(24):
        if await page.locator('#yellow').get_attribute('aria-pressed')=='false':break
        await page.locator('#brake').tap()
    for part,prefix in [('Governor cutoff','Both gauges rose'),('Applied leakage','After stabilization'),('Low air warning','The warning came on at 60 PSI while'),('Emergency activation','Trailer supply tripped' if kind=='A' else 'The single-unit')]:
        await page.locator('#explain').click()
        await page.get_by_role('button',name=part,exact=True).click()
        await page.get_by_role('button',name=__import__('re').compile('^'+prefix)).click()
        assert await page.locator('#coach').inner_text()==''
    await page.locator('#finish').click()
    assert 'PASS' in await page.locator('#dialogTitle').inner_text(),await page.locator('#content').inner_text()
    assert not errors,errors
    print(f'Class {kind} PASS, two-finger browser hold {elapsed:.2f} seconds',flush=True)
    await ctx.close()

async def checks(browser,url):
    for width,height in [(375,667),(390,844),(360,740),(844,390),(667,375),(768,1024),(1440,900)]:
        p=await browser.new_page(viewport=dict(width=width,height=height),has_touch=True)
        await p.goto(url)
        await p.locator('#chock').click()
        bounds=await p.locator('#finish').bounding_box()
        assert bounds['y']+bounds['height']<=height,(width,height,bounds)
        assert await p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        pedal=p.locator('#brake')
        before=await pedal.bounding_box()
        for _ in range(5):
            await pedal.tap()
        assert 'Start the engine' in await p.locator('#coach').inner_text()
        after=await pedal.bounding_box()
        assert abs(before['y']-after['y'])<1,(width,height,before,after)
        await p.locator('#start').tap()
        gas=p.locator('#gas')
        await gas.tap()
        assert await gas.get_attribute('aria-pressed')=='false'
        assert await p.locator('#rpm').inner_text()=='650 RPM'
        assert await gas.evaluate("b=>getComputedStyle(b).userSelect==='none'")
        await p.close()
    ctx=await browser.new_context()
    p=await ctx.new_page()
    await p.goto(url)
    await p.get_by_role('button',name='Practice',exact=True).click()
    await p.locator('#practice').select_option('2')
    await p.locator('#timer').click()
    assert 'stabilized' in await p.locator('#coach').inner_text()
    for id in ['off','on','yellow','red']:await p.locator('#'+id).click()
    await p.locator('#brake').focus()
    await p.keyboard.down('Space')
    await asyncio.sleep(1.4)
    await p.keyboard.press('t')
    assert await p.locator('#timer').inner_text()=='Timing…'
    await p.evaluate("window.dispatchEvent(new Event('blur'))")
    assert await p.locator('#timer').inner_text()=='Start timer'
    assert await p.locator('#brake').get_attribute('aria-pressed')=='false'
    assert 'interrupted' in await p.locator('#coach').inner_text()
    await p.keyboard.up('Space')
    p.once('dialog',lambda dialog: dialog.dismiss())
    await p.locator('#vehicle').click()
    assert 'Class A' in await p.locator('#vehicle').inner_text()
    p.once('dialog',lambda dialog: dialog.accept())
    await p.locator('#vehicle').click()
    assert 'Class B' in await p.locator('#vehicle').inner_text()
    await p.evaluate("navigator.serviceWorker.ready")
    await p.wait_for_function("!!navigator.serviceWorker.controller")
    await ctx.set_offline(True)
    await p.reload()
    await p.locator('#chock').click()
    assert 'Installed' in await p.locator('#chock').inner_text()
    assert await p.evaluate("fetch('manifest.webmanifest').then(r=>r.json()).then(m=>m.display==='standalone' && m.scope==='./')")
    print('Seven viewport layouts, practice feedback, keyboard hold interruption, switch confirmation and offline reload PASS',flush=True)
    await ctx.close()

async def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT.parent)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/{ROOT.name}/'
    try:
        async with async_playwright() as pw:
            browser=await pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
            results=await asyncio.gather(exam(browser,url,'A'),exam(browser,url,'B'),checks(browser,url),return_exceptions=True)
            await browser.close()
            for result in results:
                if isinstance(result,BaseException):raise result
    finally:
        server.shutdown()
if __name__=='__main__':
    asyncio.run(main())
