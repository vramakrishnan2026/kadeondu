# Vyanjan course: the course card on the home, lesson 1 is the vowels, a step played to the end moves the course on
# (Next: … on the end screen), a finished lesson gets a tick and the course moves to the next lesson, per class and language.
# Needs the stand-in (bash prepare-mock.sh).
import asyncio, json
from playwright.async_api import async_playwright
BASE='http://localhost:8788/'
TAB='.game-tab[data-game="vyanjan"]'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        ctx=await b.new_context(viewport={'width':390,'height':780}, device_scale_factor=2, has_touch=True)
        a=await ctx.new_page(); a.on('pageerror', lambda e: errs.append(str(e)))
        await a.goto(BASE); await a.fill('#nameInput','Asha'); await a.click('#nameGo'); await a.wait_for_timeout(250)
        await a.click(TAB); await a.wait_for_timeout(400)
        card=lambda: a.evaluate("() => document.getElementById('vyCourse').innerText.replace(/\\s+/g,' ')")
        print('course at start:', await card())
        print('class 1 name:', await a.text_content('.vy-cls[data-cls="0"] b'), '| rows', await a.locator('.vy-set').count())
        await a.screenshot(path='vy_course_home.png', full_page=True)

        # step 1: Hear & pick on the vowels, every answer right (the phone has no voice here: the sound is written)
        await a.click('#vyCourseGo'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('opened:', await a.text_content('#vyTitle'), '| row chosen', await a.evaluate("() => JSON.parse(localStorage.getItem('ko-vy-set'))"))
        for _ in range(10):
            want=await a.evaluate("async () => { const V = await import('./shared/vyanjan.js'); const P = window.KOVyanjan._p(); const q = P.items[P.i]; return q.opts.indexOf(q.a); }")
            await a.click(f'.vy-opt[data-k="{want}"]'); await a.click('#vyFoot .primary'); await a.wait_for_timeout(60)
        print('end screen buttons:', await a.locator('#vyFoot button').all_inner_texts())
        await a.screenshot(path='vy_course_end.png')
        await a.click('#vyNextStep'); await a.wait_for_timeout(200)
        print('next step opened:', await a.text_content('#vyTitle'))
        await a.click('#vyBack'); await a.wait_for_timeout(200)
        print('course after step 1:', await card())

        # finish the lesson by giving the other steps a star, as a played round would
        await a.evaluate("() => { const s = JSON.parse(localStorage.getItem('ko-vy-stars')); const set = JSON.parse(localStorage.getItem('ko-vy-set')); for (const act of ['picture','gap','trace','memory']) s[`hi:${set}:${act}`] = 2; localStorage.setItem('ko-vy-stars', JSON.stringify(s)); }")
        await a.reload(); await a.wait_for_timeout(400); await a.click(TAB); await a.wait_for_timeout(400)
        print('course after lesson 1:', await card(), '| ticked rows', await a.locator('.vy-set.done').all_inner_texts())
        # other classes and the other language have their own course
        await a.click('.vy-cls[data-cls="1"]'); await a.wait_for_timeout(120); print('class 2:', await card())
        await a.click('.vy-cls[data-cls="2"]'); await a.wait_for_timeout(120); print('class 3:', await card())
        await a.click('.vy-lang >> nth=1'); await a.click('.vy-cls[data-cls="0"]'); await a.wait_for_timeout(120); print('kannada class 1:', await card())
        # Fill the gap, Kannada lesson 1: a word made of the lesson's letters with one left out; every answer right
        await a.click('.vy-set >> nth=1'); await a.click('.vy-act[data-act="gap"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('gap opened:', await a.text_content('#vyTitle'), '|', ' '.join((await a.inner_text('#vyBody .vy-prompt')).split()), '| options', await a.locator('.vy-opt').all_inner_texts())
        await a.screenshot(path='vy_gap.png')
        seen=[]
        for _ in range(10):
            info=await a.evaluate("async () => { const V = await import('./shared/vyanjan.js'); const P = window.KOVyanjan._p(); const q = P.items[P.i]; return { k: q.opts.indexOf(q.a), w: q.w, kind: q.kind, blank: document.querySelector('.vy-blank')?.textContent, opts: q.opts.map(i => V.letters('kn', 0)[i].row) }; }")
            seen.append(info)
            await a.click(f'.vy-opt[data-k="{info["k"]}"]'); await a.click('#vyFoot .primary'); await a.wait_for_timeout(60)
        print('gap round: all gap questions', all(x['kind']=='gap' for x in seen), '| blanks shown', all('__' in (x['blank'] or '') for x in seen), '| options only from lesson 1', all(max(x['opts'])==0 for x in seen), '| words', [x['w'] for x in seen][:5])
        print('gap end:', ' '.join((await a.inner_text('#vyBody')).split()))
        await a.click('#vyFoot .ghost >> nth=0'); await a.wait_for_timeout(150)
        # a picture word with its letter inside (ನಯನ for ಯ) is shown with a gap in Picture match
        await a.click('.vy-set >> nth=3'); await a.click('.vy-act[data-act="picture"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        pics=[]
        for _ in range(10):
            info=await a.evaluate("async () => { const V = await import('./shared/vyanjan.js'); const P = window.KOVyanjan._p(); const q = P.items[P.i], A = V.letters('kn', 0)[q.a]; return { k: q.opts.indexOf(q.a), ch: A.ch, w: A.w, blank: document.querySelector('.vy-blank')?.textContent || '', ask: document.querySelector('.vy-ask').textContent }; }")
            pics.append(info); await a.click(f'.vy-opt[data-k="{info["k"]}"]'); await a.click('#vyFoot .primary'); await a.wait_for_timeout(60)
        inside=[x for x in pics if not x['w'].startswith(x['ch'])]; start=[x for x in pics if x['w'].startswith(x['ch'])]
        print('picture, letter inside:', inside[0]['ch'], inside[0]['w'], inside[0]['blank'], '|', inside[0]['ask'], '| letter first:', start[0]['ch'], start[0]['w'], repr(start[0]['blank']), '|', start[0]['ask'])
        await a.click('#vyFoot .ghost >> nth=0'); await a.wait_for_timeout(150)
        # Classes 2 and 3 have no Fill the gap tile
        await a.click('.vy-cls[data-cls="1"]'); await a.wait_for_timeout(100); print('class 2 activities:', [t.split('\n')[1] for t in await a.locator('.vy-act').all_inner_texts()])
        await a.click('.vy-cls[data-cls="0"]'); await a.wait_for_timeout(100)
        # Class 4 (words): four class buttons, rows by vowel sign, Hear & pick with words, Fill the gap with syllables, a picture asks for the word, no Trace
        await a.click('.vy-lang >> nth=0'); await a.click('.vy-cls[data-cls="3"]'); await a.wait_for_timeout(150)
        print('classes:', [' '.join(t.split()) for t in await a.locator('.vy-cls').all_inner_texts()])
        print('class 4 rows:', await a.locator('.vy-set').all_inner_texts(), '| activities', [t.split('\n')[1] for t in await a.locator('.vy-act').all_inner_texts()], '| course', await card())
        await a.screenshot(path='vy_class4_home.png', full_page=True)
        await a.click('.vy-set >> nth=2'); await a.click('.vy-act[data-act="hear"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('class 4 hear:', ' '.join((await a.inner_text('#vyBody .vy-prompt')).split()), '| options', await a.locator('.vy-opt').all_inner_texts())
        await a.screenshot(path='vy_class4_hear.png')
        await a.click('#vyBack'); await a.wait_for_timeout(150)
        await a.click('.vy-act[data-act="gap"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        g=[]
        for _ in range(10):
            info=await a.evaluate("() => { const P = window.KOVyanjan._p(); const q = P.items[P.i]; return { k: q.ans, w: q.w, blank: document.querySelector('.vy-blank').textContent, opts: [...document.querySelectorAll('.vy-opt')].map(b => b.textContent) }; }")
            g.append(info)
            if len(g)==1: await a.screenshot(path='vy_class4_gap.png')
            await a.click(f'.vy-opt[data-k="{info["k"]}"]'); await a.click('#vyFoot .primary'); await a.wait_for_timeout(60)
        print('class 4 gap:', g[0]['w'], g[0]['blank'], g[0]['opts'], '| all right answers complete the word', all(x['blank'].replace('__', x['opts'][x['k']])==x['w'] for x in g), '|', ' '.join((await a.inner_text('#vyBody')).split()))
        await a.click('#vyFoot .ghost >> nth=0'); await a.wait_for_timeout(150)
        await a.click('.vy-act[data-act="picture"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('class 4 picture:', ' '.join((await a.inner_text('#vyBody .vy-prompt')).split()), '| options', await a.locator('.vy-opt').all_inner_texts(), '| no blank shown', await a.locator('.vy-blank').count()==0)
        await a.click('#vyBack'); await a.wait_for_timeout(150)
        await a.click('.vy-act[data-act="memory"]'); await a.wait_for_selector('.vy-mem'); print('class 4 memory cards:', await a.locator('.vy-card').count())
        await a.click('#vyBack'); await a.wait_for_timeout(150)
        # Class 5 (numbers, Hindi only): rows of ten, a number asks for its word, hear a word, memory; Kannada has no Class 5
        await a.click('.vy-cls[data-cls="4"]'); await a.wait_for_timeout(150)
        print('class 5 rows:', await a.locator('.vy-set').all_inner_texts(), '| activities', [t.split('\n')[1] for t in await a.locator('.vy-act').all_inner_texts()], '| course', await card())
        await a.click('.vy-set >> nth=1'); await a.click('.vy-act[data-act="picture"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('class 5 picture:', ' '.join((await a.inner_text('#vyBody .vy-prompt')).split()), '| options', await a.locator('.vy-opt').all_inner_texts())
        await a.screenshot(path='vy_class5_number.png')
        nums=[]
        for _ in range(10):
            info=await a.evaluate("async () => { const V = await import('./shared/vyanjan.js'); const P = window.KOVyanjan._p(); const q = P.items[P.i], A = V.letters('hi', 4)[q.a]; return { k: q.opts.indexOf(q.a), n: A.num, shown: document.querySelector('.vy-pic').textContent, word: A.ch }; }")
            nums.append(info); await a.click(f'.vy-opt[data-k="{info["k"]}"]'); await a.click('#vyFoot .primary'); await a.wait_for_timeout(60)
        print('class 5 round: numbers 1-10 each once', sorted(x['n'] for x in nums)==list(range(1,11)), '| shown as', nums[0]['shown'], '=', nums[0]['word'], '|', ' '.join((await a.inner_text('#vyBody')).split()))
        await a.click('#vyFoot .ghost >> nth=0'); await a.wait_for_timeout(150)
        await a.click('.vy-act[data-act="hear"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('class 5 hear:', ' '.join((await a.inner_text('#vyBody .vy-prompt')).split()), '| options', await a.locator('.vy-opt').all_inner_texts())
        await a.click('#vyBack'); await a.wait_for_timeout(150)
        await a.click('.vy-act[data-act="memory"]'); await a.wait_for_selector('.vy-mem'); print('class 5 memory cards:', await a.locator('.vy-card').count())
        await a.click('#vyBack'); await a.wait_for_timeout(150)
        await a.click('.vy-lang >> nth=1'); await a.wait_for_timeout(150)
        print('kannada after class 5:', [' '.join(t.split()) for t in await a.locator('.vy-cls').all_inner_texts()], '| on', await a.text_content('.vy-cls.on small'))
        await a.click('.vy-act[data-act="picture"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('kannada class 5 picture:', ' '.join((await a.inner_text('#vyBody .vy-prompt')).split()), '| options', await a.locator('.vy-opt').all_inner_texts(), '| rows', await a.evaluate("async () => (await import('./shared/vyanjan.js')).rowsOf('kn', 4).map(r => r[0])"))
        await a.screenshot(path='vy_class5_kannada.png')
        await a.click('#vyBack'); await a.wait_for_timeout(150)
        # Class 6 (Hindi sentences): one activity, a sentence with a word left out, four words, the English under it
        await a.click('.vy-lang >> nth=0'); await a.wait_for_timeout(120); await a.click('.vy-cls[data-cls="5"]'); await a.wait_for_timeout(150)
        print('class 6 rows:', await a.locator('.vy-set').all_inner_texts(), '| activities', [t.split('\n')[1] for t in await a.locator('.vy-act').all_inner_texts()], '| course', await card())
        await a.screenshot(path='vy_class6_home.png', full_page=True)
        await a.click('.vy-set >> nth=5'); await a.click('.vy-act[data-act="gap"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('class 6 question:', ' '.join((await a.inner_text('#vyBody .vy-prompt')).split()), '| options', await a.locator('.vy-opt').all_inner_texts())
        await a.screenshot(path='vy_class6_sentence.png')
        fits=[]
        for i in range(10):
            info=await a.evaluate("() => { const P = window.KOVyanjan._p(); const q = P.items[P.i]; const o = document.querySelector('.vy-opts'); return { k: q.ans, over: o.scrollWidth - o.clientWidth, down: document.documentElement.scrollHeight - innerHeight }; }")
            fits.append(info); await a.click(f'.vy-opt[data-k="{info["k"]}"]')
            if i==0: await a.screenshot(path='vy_class6_right.png'); print('class 6 right:', ' '.join((await a.inner_text('#vyFeedback')).split()))
            await a.click('#vyFoot .primary'); await a.wait_for_timeout(60)
        print('class 6 round: fits', all(x['over']<=0 and x['down']<=0 for x in fits), '|', ' '.join((await a.inner_text('#vyBody')).split()))
        await a.click('#vyFoot .ghost >> nth=-1'); await a.wait_for_timeout(150)
        await a.click('.vy-lang >> nth=1'); await a.wait_for_timeout(150)
        print('kannada after class 6:', [' '.join(t.split()) for t in await a.locator('.vy-cls').all_inner_texts()], '| on', await a.text_content('.vy-cls.on small'))
        await a.click('.vy-cls[data-cls="2"]'); await a.wait_for_timeout(120)
        print('kannada class 3 rows:', await a.locator('.vy-set').all_inner_texts())
        await a.click('.vy-cls[data-cls="4"]'); await a.wait_for_timeout(120)
        print('kannada class 5 rows:', await a.locator('.vy-set').all_inner_texts())
        await a.click('.vy-set >> nth=3'); await a.click('.vy-act[data-act="picture"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('kannada 21-30:', ' '.join((await a.inner_text('#vyBody .vy-prompt')).split()), '| options', await a.locator('.vy-opt').all_inner_texts(), '| fits', await a.evaluate("() => { const o = document.querySelector('.vy-opts'); return [...o.children].every(b => b.scrollWidth <= b.clientWidth + 1) && document.documentElement.scrollHeight <= innerHeight; }"))
        await a.screenshot(path='vy_kannada_numbers.png')
        await a.click('#vyBack'); await a.wait_for_timeout(150)
        await a.click('.vy-lang >> nth=0'); await a.click('.vy-cls[data-cls="0"]'); await a.wait_for_timeout(100)
        for w,h in [(320,568),(360,640),(412,915)]:
            await a.set_viewport_size({'width':w,'height':h}); await a.wait_for_timeout(120)
            print(f'fit {w}x{h}:', await a.evaluate("() => ({ sideways: document.documentElement.scrollWidth - innerWidth, go: Math.round(document.getElementById('vyCourseGo').getBoundingClientRect().height) })"))
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
