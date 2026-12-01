# Vyanjan on a computer screen (900 px and wider): the home in two columns, the practice card wider, memory four
# across, the trace pad bigger and still checked right with a mouse, nothing sideways, the buttons on the screen.
# Needs the stand-in (bash prepare-mock.sh).
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        for w,h in [(1366,768),(1920,1080),(1024,768)]:
            c=await b.new_context(viewport={'width':w,'height':h}); a=await c.new_page(); a.on('pageerror', lambda e: errs.append(str(e)))
            await a.goto('http://localhost:8788/?only=vyanjan'); await a.fill('#nameInput','Asha'); await a.click('#nameGo'); await a.wait_for_timeout(400)
            print(f'{w}x{h} home:', await a.evaluate("() => { const l = document.getElementById('vyLangs').getBoundingClientRect(), s = document.getElementById('vySets').getBoundingClientRect(); return { card: Math.round(document.querySelector('.home-card').getBoundingClientRect().width), twoColumns: s.left > l.right && Math.abs(s.top - l.top) < 80, sideways: document.documentElement.scrollWidth - innerWidth }; }"))
            if w==1366: await a.screenshot(path='vyd1_home.png')
            for act in ['picture','memory','trace']:
                await a.click(f'.vy-act[data-act="{act}"]'); await a.wait_for_timeout(400)
                print(f'  {act}:', await a.evaluate("() => ({ card: Math.round(document.querySelector('#vyanjan .sc-card').getBoundingClientRect().width), below: Math.round(Math.max(document.querySelector('#vyFoot').getBoundingClientRect().bottom, document.querySelector('#vyBody').getBoundingClientRect().bottom) - innerHeight), memCols: document.querySelector('.vy-mem') ? getComputedStyle(document.querySelector('.vy-mem')).gridTemplateColumns.split(' ').length : null, pad: document.getElementById('vyPad') ? Math.round(document.getElementById('vyPad').getBoundingClientRect().width) : null })"))
                if w==1366: await a.screenshot(path=f'vyd2_{act}.png')
                if act=='trace' and w==1366:
                    r=await a.locator('#vyPad').bounding_box()
                    pts=await a.evaluate("() => { const p=window.KOVyanjan._p(); const m=window.KOVyanjan._thin(p.items[p.i].ch); const out=[]; m.forEach((v,i)=>{ if(v) out.push([(i%96+.5)/96, (Math.floor(i/96)+.5)/96]) }); return out }")
                    for (x,y) in pts:
                        await a.mouse.move(r['x']+x*r['width'], r['y']+y*r['height']); await a.mouse.down(); await a.mouse.move(r['x']+x*r['width']+1, r['y']+y*r['height']); await a.mouse.up()
                    await a.click('#vyCheck'); print('  traced with a mouse on the big pad:', await a.text_content('#vyFeedback'))
                await a.click('#vyBack'); await a.wait_for_timeout(200)
            await c.close()
        # a phone and an upright tablet are as before
        for w,h in [(390,780),(800,1280)]:
            c=await b.new_context(viewport={'width':w,'height':h}); a=await c.new_page()
            await a.goto('http://localhost:8788/?only=vyanjan'); await a.fill('#nameInput','Asha'); await a.click('#nameGo'); await a.wait_for_timeout(400)
            print(f'{w}x{h}: one column', await a.evaluate("() => getComputedStyle(document.getElementById('vyHome')).columnCount === 'auto'"), '| card', await a.evaluate("() => Math.round(document.querySelector('.home-card').getBoundingClientRect().width)"))
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
