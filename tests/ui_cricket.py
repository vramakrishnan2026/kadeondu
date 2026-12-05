# Cricket: the tab and home, a match vs computer (aiming on the pitch, bowling, batting on timing), a room with two
# phones (both see the same ball and the same result), the end of a match, and the fit at five screen sizes.
# Needs the stand-in (bash prepare-mock.sh). The 3D view needs WebGL: Chromium runs it in software here.
import asyncio, os, sys
from playwright.async_api import async_playwright
BASE = 'http://localhost:8788/'
OUT = os.environ.get('SHOTS', '.')
GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
TAB = '.game-tab[data-game="cricket"]'

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=GL); errs = []
        async def page(name, w=390, h=780):
            pg = await (await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True)).new_page()
            pg.on('pageerror', lambda e: errs.append(f'{name}: {e}'))
            pg.on('console', lambda m: errs.append(f'{name} console: {m.text}') if m.type == 'error' else None)
            pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await pg.goto(BASE); await pg.fill('#nameInput', name); await pg.click('#nameGo'); await pg.wait_for_timeout(250); return pg
        async def status(pg): return ' '.join((await pg.inner_text('#ckStatus')).split())
        async def score(pg): return ' '.join((await pg.inner_text('#ckScore')).split()) if await pg.is_visible('#ckScore') else ''
        async def tap_pitch(pg, fx=0.52, fy=0.55):
            r = await pg.locator('#ckCanvas').bounding_box(); await pg.mouse.click(r['x'] + r['width'] * fx, r['y'] + r['height'] * fy)
        async def bowling(pg): return await pg.is_visible('#ckBowlRow')
        async def batting(pg): return await pg.evaluate("document.getElementById('cricket').classList.contains('ck-batting')")
        async def bat(pg, early_ms=0, swipe=None):
            # wait for the ball, then touch the stadium as it reaches the bat (optionally swiping). The touch is sent
            # from inside the page at the right moment: the test runner itself is too slow to time it from outside.
            for _ in range(80):
                c = await pg.evaluate("window.KOCricket._contact() - performance.now()")
                if 0 < c < 4000: break
                await pg.wait_for_timeout(100)
            else: return False
            await pg.evaluate("""([early, sw]) => new Promise(done => {
                const cv = document.getElementById('ckCanvas'), r = cv.getBoundingClientRect();
                const x = r.left + r.width * 0.5, y = r.top + r.height * 0.7;
                const fire = (type, cx, cy) => cv.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, clientX: cx, clientY: cy, pointerType: 'touch', isPrimary: true }));
                const go = () => { fire('pointerdown', x, y); setTimeout(() => { fire('pointerup', x + (sw ? sw[0] : 0), y + (sw ? sw[1] : 0)); done(); }, 60); };
                const wait = () => { const left = window.KOCricket._contact() - performance.now() + early; if (left <= 2) go(); else if (left > 30) setTimeout(wait, left - 25); else requestAnimationFrame ? setTimeout(wait, 1) : go(); };
                wait();
            })""", [early_ms, list(swipe) if swipe else None])
            return True

        a = await page('Arun')
        print('tabs:', await a.locator('.game-tab').all_inner_texts())
        await a.click(TAB); await a.wait_for_timeout(300)
        print('tab: title', await a.text_content('#homeTitle'), '| how line', await a.is_visible('.tab-cricket'), '| note', await a.is_visible('.ck-note'), '| ondu lines hidden', not await a.is_visible('.tab-ondu'))
        await a.screenshot(path=f'{OUT}/cricket1_home.png')

        # ── vs computer ──
        await a.click('#soloBtn'); await a.wait_for_timeout(200); print('solo set-up:', await a.is_visible('#cricketSoloModal'))
        await a.select_option('#ksoloOvers', '1'); await a.select_option('#ksoloWickets', '2')
        await a.click('#ksoloStart'); await a.wait_for_selector('#cricket:not(.hidden)'); await a.wait_for_selector('#ckScore:not(.hidden)', timeout=20000); await a.wait_for_timeout(1500)
        print('solo:', await status(a), '|', await score(a))
        await a.screenshot(path=f'{OUT}/cricket2_solo_start.png')
        shots = {'bowl': 0, 'bat': 0}; banners = []
        for i in range(40):
            if await a.is_visible('#ckEnd'): break
            if await bowling(a):
                await tap_pitch(a, 0.5 + (i % 3 - 1) * 0.04, 0.5 + (i % 2) * 0.08); await a.wait_for_timeout(150)
                st = await status(a)
                if shots['bowl'] == 0: await a.screenshot(path=f'{OUT}/cricket3_aim.png'); print('aiming:', st, '| bowl enabled', await a.is_enabled('#ckBowlBtn'))
                await a.click('#ckTypes button >> nth=' + str(i % 5)); await a.click('#ckBowlBtn'); shots['bowl'] += 1
                if shots['bowl'] == 1: await a.wait_for_timeout(1500); await a.screenshot(path=f'{OUT}/cricket4_bowled_tv.png')
            elif await batting(a) and await a.evaluate("window.KOCricket._contact() - performance.now() > 0"):
                ok = await bat(a, 0, (0, -120) if shots['bat'] % 2 else None); shots['bat'] += ok
                if shots['bat'] == 1: await a.wait_for_timeout(200); await a.screenshot(path=f'{OUT}/cricket5_batting.png')
                await a.wait_for_timeout(1300); t = ' '.join((await a.inner_text('#ckBanner')).split()); banners.append(f"{t} [{(await a.evaluate('window.KOCricket._sent()'))}]")
                if shots['bat'] == 2: await a.wait_for_timeout(600); await a.screenshot(path=f'{OUT}/cricket6_after_shot.png')
            await a.wait_for_timeout(500)
        print('vs computer:', shots, '| banners', banners[:6], '|', await score(a))
        for _ in range(160):
            if await a.is_visible('#ckEnd'): break
            if await bowling(a): await tap_pitch(a); await a.click('#ckBowlBtn')
            elif await batting(a): await bat(a)
            await a.wait_for_timeout(400)
        print('match over:', await a.is_visible('#ckEnd'), '|', await a.text_content('#ckEndTitle'), '|', await a.text_content('#ckEndSub'))
        await a.screenshot(path=f'{OUT}/cricket7_end.png')
        await a.click('#ckEndClose'); await a.click('#leaveBtn'); await a.wait_for_selector('#home:not(.hidden)'); print('quit: cricket tab', await a.get_attribute(TAB, 'aria-selected'))

        # ── a room with two phones ──
        k = await page('Kiran')
        await a.click('#createBtn'); await a.wait_for_selector('#lobby:not(.hidden)')
        print('waiting room:', await a.text_content('#lobbyGame'), '| overs', await a.is_visible('#ckOversInput'), '| others hidden', not await a.is_visible('#pkChipsInput') and not await a.is_visible('#handSizeInput') and not await a.is_visible('#gcRoundsInput'))
        await k.click(TAB); await k.wait_for_timeout(400); await k.click('#roomList li button'); await k.wait_for_selector('#lobby:not(.hidden)')
        await a.select_option('#ckOversInput', '1'); await a.select_option('#ckWicketsInput', '1'); await a.select_option('#turnTimeInput', '0'); await a.wait_for_timeout(250)
        print('guest sees:', await k.text_content('#guestSettings'), '| sides:', await a.text_content('#ckTeams'), '| start:', await a.text_content('#startBtn'))
        await a.click('#startBtn'); await a.wait_for_selector('#cricket:not(.hidden)'); await k.wait_for_selector('#cricket:not(.hidden)')
        await a.wait_for_selector('#ckScore:not(.hidden)', timeout=20000); await k.wait_for_selector('#ckScore:not(.hidden)', timeout=20000); await a.wait_for_timeout(800)
        print('Arun:', await status(a), '| Kiran:', await status(k))
        same = 0
        for i in range(80):
            if await a.is_visible('#ckEnd') and await k.is_visible('#ckEnd'): break
            for pg in (a, k):
                if await bowling(pg): await tap_pitch(pg, 0.5, 0.52); await pg.click('#ckBowlBtn'); await pg.wait_for_timeout(200)
            for pg in (a, k):
                if await batting(pg) and await pg.evaluate("window.KOCricket._contact() - performance.now() > 0"):
                    await bat(pg, 0, (30, -110) if i % 2 else None); await pg.wait_for_timeout(1200)
                    sa, sk = await score(a), await score(k); same += sa.replace(' (you)', '') == sk.replace(' (you)', '')
                    if i < 2: print('after a ball: Arun', sa, '| Kiran', sk, '| banner', ' '.join((await k.inner_text('#ckBanner')).split()))
                    if i == 1: await k.screenshot(path=f'{OUT}/cricket8_room_other_phone.png')
            await a.wait_for_timeout(500)
        print('room: same score on both phones', same, 'times | ended', await a.is_visible('#ckEnd'), await k.is_visible('#ckEnd'), '|', await a.text_content('#ckEndSub'))
        print('play again (host only):', await a.is_visible('#ckEndAgain'), not await k.is_visible('#ckEndAgain'))

        # ── fit on five phones ──
        for w, h in [(320, 568), (360, 640), (390, 780), (412, 915), (768, 1024)]:
            f = await page('Fit', w, h)
            await f.click(TAB); await f.click('#soloBtn'); await f.click('#ksoloStart')
            await f.wait_for_selector('#ckScore:not(.hidden)', timeout=20000); await f.wait_for_timeout(600)
            for _ in range(20):
                if await bowling(f): break
                await f.wait_for_timeout(500)
            m = await f.evaluate("() => ({scroll: document.documentElement.scrollHeight - innerHeight, bottom: Math.round(document.getElementById('ckActions').getBoundingClientRect().bottom - innerHeight), stage: Math.round(document.querySelector('.ck-stage').getBoundingClientRect().height), types: [...document.querySelectorAll('#ckTypes button')].every(b => b.scrollWidth <= b.clientWidth + 1)})")
            print(f'fit {w}x{h}:', m, '| bowling', await bowling(f))
            if w == 320: await f.screenshot(path=f'{OUT}/cricket9_320.png')
            await f.context.close()
        print('errors:', errs[:8])
        await b.close()
asyncio.run(main())
