# Vyanjan in French: the third language button, six classes with their own names (accents, letter groups), a question
# of every class and kind fits the phone, trace and memory open, a class room in French.
# Needs the stand-in (bash prepare-mock.sh).
import asyncio
from playwright.async_api import async_playwright
BASE='http://localhost:8788/?only=vyanjan'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        c=await b.new_context(viewport={'width':390,'height':780}, device_scale_factor=2, has_touch=True)
        a=await c.new_page(); a.on('pageerror', lambda e: errs.append(str(e)))
        await a.goto(BASE); await a.fill('#nameInput','Asha'); await a.click('#nameGo'); await a.wait_for_timeout(400)
        print('languages:', [' '.join(t.split()) for t in await a.locator('.vy-lang').all_inner_texts()])
        await a.click('.vy-lang >> nth=2'); await a.wait_for_timeout(200)
        print('classes:', [' '.join(t.split()) for t in await a.locator('.vy-cls').all_inner_texts()])
        await a.screenshot(path='vyf1_home.png')
        shots={}
        for cls in range(6):
            await a.click(f'.vy-cls[data-cls="{cls}"]'); await a.wait_for_timeout(120)
            acts=[await x.get_attribute('data-act') for x in await a.locator('.vy-act').all()]
            print(f'class {cls+1}: rows', await a.locator('.vy-set').all_inner_texts(), '| activities', acts)
            for act in acts:
                await a.click(f'.vy-act[data-act="{act}"]'); await a.wait_for_selector('#vyanjan:not(.hidden)'); await a.wait_for_timeout(250)
                if act in ('hear','picture','gap'):
                    fits=[]; first=None
                    for i in range(10):
                        info=await a.evaluate("() => { const P = window.KOVyanjan._p(); const q = P.items[P.i]; const o = document.querySelector('.vy-opts'); return { k: q.ans != null ? q.ans : q.opts.indexOf(q.a), over: Math.max(...[...o.children].map(x => x.scrollWidth - x.clientWidth)), down: document.documentElement.scrollHeight - innerHeight, prompt: document.querySelector('.vy-prompt').innerText.replace(/\\s+/g,' '), opts: [...o.children].map(x => x.textContent) }; }")
                        fits.append(info['over']<=1 and info['down']<=0)
                        if i==0: first=info; await a.screenshot(path=f'vyf_c{cls+1}_{act}.png')
                        await a.click(f'.vy-opt[data-k="{info["k"]}"]')
                        if i==0: fb=' '.join((await a.inner_text('#vyFeedback')).split())
                        await a.click('#vyFoot .primary'); await a.wait_for_timeout(50)
                    print(f'  {act}: {first["prompt"]} | {first["opts"]} | right: {fb} | all 10 fit: {all(fits)}')
                    await a.click('#vyFoot .ghost >> nth=-1'); await a.wait_for_timeout(150)
                else:
                    print(f'  {act}:', ' '.join((await a.inner_text('#vyBody')).split())[:70], '| fits', await a.evaluate("document.documentElement.scrollHeight <= innerHeight"))
                    if cls in (0,2): await a.screenshot(path=f'vyf_c{cls+1}_{act}.png')
                    await a.click('#vyBack'); await a.wait_for_timeout(150)
        # a class room in French
        await a.click('#vyClassBtn'); await a.wait_for_timeout(700)
        await a.select_option('#vyLangInput','fr'); await a.wait_for_timeout(300); await a.select_option('#vyClassInput','3'); await a.wait_for_timeout(300)
        print('class room rows:', await a.locator('#vySetInput option').all_inner_texts())
        await a.click('#startBtn'); await a.wait_for_timeout(900)
        print('class room question:', ' '.join((await a.inner_text('#vyroom .vr-prompt')).split()), '|', await a.locator('#vyroom .vy-opt').all_inner_texts(), '| fits', await a.evaluate("document.documentElement.scrollHeight <= innerHeight"))
        await a.screenshot(path='vyf_room.png')
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
