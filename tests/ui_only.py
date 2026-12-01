# One-game page: /vyanjan opens the page with only Vyanjan (no game tabs, its own name), and room links keep it so.
# Needs the stand-in (bash prepare-mock.sh).
import asyncio
from playwright.async_api import async_playwright
BASE='http://localhost:8788/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        ctx=await b.new_context(viewport={'width':390,'height':780}, device_scale_factor=2, has_touch=True)
        a=await ctx.new_page(); a.on('pageerror', lambda e: errs.append(str(e)))
        await a.goto(BASE+'vyanjan'); await a.fill('#nameInput','Asha'); await a.click('#nameGo'); await a.wait_for_timeout(400)
        st=lambda pg: pg.evaluate("() => ({ url: location.pathname + location.search, tabsShown: !!document.getElementById('gameTabs').offsetParent, brand: document.querySelector('.brand').textContent, title: document.title, homeTitle: document.getElementById('homeTitle').textContent, tab: document.body.dataset.tab, classes: document.querySelectorAll('.vy-cls').length })")
        print('students page:', await st(a))
        await a.screenshot(path='only_vyanjan.png')
        await a.click('#vyClassBtn'); await a.wait_for_timeout(700)
        link=await a.evaluate("() => location.href"); print('class room link:', link.replace(BASE,'/')[:-4]+'CODE' if 'room=' not in link else link.split('room=')[1][4:], '| only kept', 'only=vyanjan' in link)
        c2=await b.new_context(viewport={'width':390,'height':780}, has_touch=True); s=await c2.new_page(); s.on('pageerror', lambda e: errs.append(str(e)))
        await s.goto(link); await s.fill('#nameInput','Ravi'); await s.click('#nameGo'); await s.wait_for_timeout(900)
        print('student from the room link:', await st(s))
        s.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
        await s.click('#leaveBtn'); await s.wait_for_selector('#home:not(.hidden)'); await s.wait_for_timeout(1500)
        print('student after leaving:', await st(s))
        # the main page is as before: all the tabs
        c3=await b.new_context(viewport={'width':390,'height':780}); m=await c3.new_page(); await m.goto(BASE); await m.wait_for_timeout(400)
        print('main page:', await m.evaluate("() => ({ tabs: document.querySelectorAll('#gameTabs .game-tab').length, shown: !!document.getElementById('gameTabs').offsetParent, brand: document.querySelector('.brand').textContent })"))
        # an unknown or not-ready game in ?only= is ignored
        await m.goto(BASE+'?only=nothing'); await m.wait_for_timeout(300)
        print('?only=nothing:', await m.evaluate("() => ({ shown: !!document.getElementById('gameTabs').offsetParent, brand: document.querySelector('.brand').textContent })"))
        # the second Worker's address starts with the game's id: vyanjan.….workers.dev (here vyanjan.localhost)
        c4=await b.new_context(viewport={'width':390,'height':780}); h=await c4.new_page(); h.on('pageerror', lambda e: errs.append(str(e)))
        await h.goto('http://vyanjan.localhost:8788/'); await h.fill('#nameInput','Mira'); await h.click('#nameGo'); await h.wait_for_timeout(400)
        print('vyanjan address:', await st(h), '| manifest', await h.get_attribute('link[rel=manifest]','href'), '| app name', await h.evaluate("async () => (await (await fetch(document.querySelector('link[rel=manifest]').href)).json()).name"))
        await h.click('#vyClassBtn'); await h.wait_for_timeout(700)
        print('vyanjan address, class room link:', (await h.evaluate("() => location.search"))[:6], '| no only= needed', 'only=' not in await h.evaluate("() => location.href"))
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
