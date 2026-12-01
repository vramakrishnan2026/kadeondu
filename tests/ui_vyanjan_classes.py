# Vyanjan Classes 1–3: the Class chips on the home screen, Class 2 (vowel signs) and Class 3 (joined letters) in each
# practice activity, stars kept per class, and a class room set to Class 3. Needs the stand-in (bash prepare-mock.sh).
import asyncio
from playwright.async_api import async_playwright
BASE='http://localhost:8788/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        async def page(name, w=390, h=780, url=BASE+'?tab=vyanjan'):
            pg=await (await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, has_touch=True)).new_page()
            pg.on('pageerror', lambda e: errs.append(f'{name}: {e}')); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await pg.goto(url); await pg.fill('#nameInput',name); await pg.click('#nameGo'); await pg.wait_for_timeout(300); return pg
        Q="() => { const p=window.KOVyanjan._p(); const q=p.items[p.i]; return q.opts.indexOf(q.a) }"
        async def quiz(pg, n=10, first_shot=None):
            for i in range(n):
                ans=await pg.evaluate(Q)
                if i==0 and first_shot: await pg.screenshot(path=first_shot)
                await pg.click(f'#vyBody .vy-opt >> nth={ans}'); await pg.wait_for_timeout(40)
                await pg.click('#vyFoot .primary')
        a=await page('Asha')
        print('classes:', [' '.join(t.split()) for t in await a.locator('.vy-cls').all_inner_texts()])
        await a.evaluate("document.getElementById('vyClasses').scrollIntoView()"); await a.screenshot(path='vyc1_home.png')

        # Class 2, Hindi: rows are the signs; options in a question share the consonant
        await a.click('.vy-cls[data-cls="1"]'); await a.wait_for_timeout(150)
        print('class 2 rows:', await a.locator('.vy-set').all_inner_texts())
        await a.click('.vy-set >> nth=2')  # कि
        await a.click('.vy-act[data-act="hear"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('class 2 hear:', await a.text_content('.vy-roman'), await a.locator('#vyBody .vy-opt').all_inner_texts())
        await quiz(a, 10, 'vyc2_hear.png'); print('  end', await a.text_content('.vy-endline')); await a.click('#vyFoot .ghost')
        await a.click('.vy-set >> nth=0')  # all signs
        await a.click('.vy-act[data-act="picture"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('class 2 picture:', await a.text_content('.vy-pic'), '|', await a.text_content('#vyBody .vy-ask'), '|', await a.locator('#vyBody .vy-opt').all_inner_texts())
        await quiz(a, 10, 'vyc3_picture.png'); print('  end', await a.text_content('.vy-endline')); await a.click('#vyFoot .ghost')
        # trace a syllable
        await a.click('.vy-set >> nth=1'); await a.click('.vy-act[data-act="trace"]'); await a.wait_for_selector('#vyPad'); await a.wait_for_timeout(200)
        r=await a.locator('#vyPad').bounding_box()
        pts=await a.evaluate("() => { const p=window.KOVyanjan._p(); const m=window.KOVyanjan._thin(p.items[p.i].ch); const o=[]; m.forEach((v,i)=>{ if(v) o.push([(i%96+.5)/96,(Math.floor(i/96)+.5)/96]) }); return o }")
        for (x,y) in pts:
            await a.mouse.move(r['x']+x*r['width'], r['y']+y*r['height']); await a.mouse.down(); await a.mouse.move(r['x']+x*r['width']+1, r['y']+y*r['height']); await a.mouse.up()
        await a.click('#vyCheck'); print('class 2 trace', await a.text_content('.vy-trace-ch'), ':', await a.text_content('#vyFeedback'))
        await a.screenshot(path='vyc4_trace.png'); await a.click('#vyBack'); await a.wait_for_selector('#home:not(.hidden)')

        # Class 3, Kannada: a picture question shows the word with a gap
        await a.click('.vy-lang >> nth=1'); await a.click('.vy-cls[data-cls="2"]'); await a.wait_for_timeout(150)
        print('kannada class 3 rows:', await a.locator('.vy-set').all_inner_texts())
        await a.click('.vy-act[data-act="picture"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('class 3 picture:', await a.text_content('.vy-pic'), '| gap word', await a.text_content('.vy-blank'), '|', await a.text_content('#vyBody .vy-ask'), '|', await a.locator('#vyBody .vy-opt').all_inner_texts())
        await quiz(a, 10, 'vyc5_gap.png'); print('  end', await a.text_content('.vy-endline')); await a.click('#vyFoot .ghost')
        # memory with joined letters
        await a.click('.vy-act[data-act="memory"]'); await a.wait_for_selector('.vy-mem')
        pairs=await a.evaluate("() => { const p=window.KOVyanjan._p(); const m=new Map(); p.cards.forEach((c,i)=>{ m.set(c.x.ch,[...(m.get(c.x.ch)||[]),i]) }); return [...m.values()] }")
        await a.click(f'.vy-card >> nth={pairs[0][0]}'); await a.wait_for_timeout(60); await a.screenshot(path='vyc6_memory.png')
        await a.click(f'.vy-card >> nth={pairs[0][1]}'); await a.wait_for_timeout(100)
        for pr in pairs[1:]:
            for i in pr: await a.click(f'.vy-card >> nth={i}'); await a.wait_for_timeout(60)
        await a.wait_for_timeout(900); print('class 3 memory:', await a.text_content('.vy-endline')); await a.click('#vyFoot .ghost')
        # stars are kept per class
        stars=lambda: a.evaluate("() => [...document.querySelectorAll('.vy-act .vy-stars')].map(e => e.textContent).join(' ')")
        print('stars kn class 3:', await stars(), end=' | ')
        await a.click('.vy-cls[data-cls="0"]'); await a.wait_for_timeout(100); print('kn class 1:', await stars(), end=' | ')
        await a.click('.vy-lang >> nth=0'); await a.click('.vy-cls[data-cls="1"]'); await a.wait_for_timeout(100); print('hi class 2:', await stars())
        await a.reload(); await a.wait_for_timeout(500); print('after reload: class', await a.text_content('.vy-cls.on small'), '| lang', await a.text_content('.vy-lang.on b'))

        # class room on Class 3
        await a.click('#vyClassBtn'); await a.wait_for_selector('#lobby:not(.hidden)'); code=(await a.text_content('#lobbyCode')).strip()
        s1=await page('Ravi', url=BASE+'?room='+code)
        if await s1.is_visible('#inviteJoin'): await s1.click('#inviteJoin')
        await s1.wait_for_selector('#lobby:not(.hidden)')
        await a.select_option('#vyClassInput','2'); await a.wait_for_timeout(200)
        print('room letters list:', await a.locator('#vySetInput option').all_inner_texts())
        await a.select_option('#vyKindInput','picture'); await a.select_option('#vyCountInput','5'); await a.wait_for_timeout(250)
        print('student sees:', await s1.text_content('#guestSettings'))
        await a.click('#startBtn'); await s1.wait_for_selector('#vyroom:not(.hidden)'); await s1.wait_for_timeout(300)
        print('room question:', ' '.join((await s1.inner_text('#vrPrompt')).split()), '|', await s1.locator('#vrOpts .vy-opt').all_inner_texts())
        await s1.screenshot(path='vyc7_room.png')
        m=await s1.evaluate("() => { const t=document.getElementById('chatTab').getBoundingClientRect(), top=document.querySelector('.vr-top').getBoundingClientRect(); return { scroll: document.documentElement.scrollHeight-innerHeight, chatTabClearOfTop: t.top > top.bottom } }"); print('room fits:', m)
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
