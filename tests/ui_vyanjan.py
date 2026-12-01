# Vyanjan (Hindi and Kannada consonants): the tab and its home, each practice activity to the end with stars,
# the trace checker, the no-voice fallback, a class room with three phones, and the fit at five screen sizes.
# Needs the stand-in (bash prepare-mock.sh). Headless Chromium has no voices, so sounds show as "ka", "kha"…
import asyncio
from playwright.async_api import async_playwright
BASE='http://localhost:8788/'
TAB='.game-tab[data-game="vyanjan"]'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        async def page(name, w=390, h=780, url=BASE):
            pg=await (await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, has_touch=True)).new_page()
            pg.on('pageerror', lambda e: errs.append(f'{name}: {e}')); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await pg.goto(url); await pg.fill('#nameInput',name); await pg.click('#nameGo'); await pg.wait_for_timeout(250); return pg
        P=lambda pg: pg.evaluate("() => { const p = window.KOVyanjan._p(); return p && { act: p.act, i: p.i, right: p.right, end: p.end, n: (p.items||p.cards||[]).length } }")

        a=await page('Asha')
        print('tabs:', await a.locator('.game-tab').all_inner_texts())
        await a.click(TAB); await a.wait_for_timeout(400)
        print('home:', await a.text_content('#homeTitle'), '| langs', await a.locator('.vy-lang').all_inner_texts(), '| sets', await a.locator('.vy-set').count(),
              '| acts', [t.split('\n')[0+1] for t in await a.locator('.vy-act').all_inner_texts()], '| generic start tiles hidden', not await a.is_visible('#soloBtn'), '| voice note', await a.is_visible('#vyVoiceNote'))
        await a.screenshot(path='vy1_home.png', full_page=True)

        # Hear & pick on one row: no voice here, so the sound is written ("ka")
        await a.click('.vy-set >> nth=1'); await a.click('.vy-act[data-act="hear"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('hear: prompt', await a.text_content('.vy-roman'), '| options', await a.locator('#vyBody .vy-opt').all_inner_texts(), '| step', await a.text_content('#vyStep'))
        await a.screenshot(path='vy2_hear.png')
        wrong_once=False
        for i in range(10):
            ans=await a.evaluate("() => { const p=window.KOVyanjan._p(); const q=p.items[p.i]; return q.opts.indexOf(q.a) }")
            if not wrong_once:
                await a.click(f'#vyBody .vy-opt >> nth={(ans+1)%4}'); wrong_once=True
                print('wrong tap:', ' '.join((await a.text_content('#vyFeedback')).split()), '| button off', await a.is_disabled(f'#vyBody .vy-opt >> nth={(ans+1)%4}'))
            await a.click(f'#vyBody .vy-opt >> nth={ans}'); await a.wait_for_timeout(60)
            if i==0: print('right tap:', ' '.join((await a.text_content('#vyFeedback')).split())); await a.screenshot(path='vy3_right.png')
            await a.click('#vyFoot .primary')
        st=await P(a); print('hear end:', st['end'], '|', await a.text_content('.vy-endstars'), '|', await a.text_content('.vy-endline'))
        await a.screenshot(path='vy4_stars.png')
        await a.click('#vyFoot .ghost'); await a.wait_for_selector('#home:not(.hidden)')
        print('stars on tile:', await a.text_content('.vy-act[data-act="hear"] .vy-stars'), '| other row has none:', end=' ')
        await a.click('.vy-set >> nth=2'); print(await a.text_content('.vy-act[data-act="hear"] .vy-stars'))

        # Picture match, Kannada, all letters
        await a.click('.vy-lang >> nth=1'); await a.wait_for_timeout(100)
        print('kannada sets:', await a.locator('.vy-set').all_inner_texts())
        await a.click('.vy-act[data-act="picture"]'); await a.wait_for_selector('#vyanjan:not(.hidden)')
        print('picture:', await a.text_content('.vy-pic'), await a.text_content('#vyBody .vy-ask'), '| options', await a.locator('#vyBody .vy-opt').all_inner_texts())
        await a.screenshot(path='vy5_picture.png')
        for i in range(10):
            ans=await a.evaluate("() => { const p=window.KOVyanjan._p(); const q=p.items[p.i]; return q.opts.indexOf(q.a) }")
            await a.click(f'#vyBody .vy-opt >> nth={ans}'); await a.wait_for_timeout(40)
            if i==0: print('word shown after:', ' '.join((await a.text_content('#vyFeedback')).split()))
            await a.click('#vyFoot .primary')
        print('picture end:', (await P(a))['end'])
        await a.click('#vyFoot .ghost'); await a.wait_for_selector('#home:not(.hidden)')

        # Trace: a scribble fails, covering the letter passes; checker numbers for a few letters
        await a.click('.vy-lang >> nth=0'); await a.click('.vy-set >> nth=1')
        await a.click('.vy-act[data-act="trace"]'); await a.wait_for_selector('#vyPad')
        await a.wait_for_timeout(200)
        print('trace:', await a.text_content('.vy-trace-ch'), await a.text_content('.vy-trace-r'), '| pad', await a.evaluate("() => Math.round(document.getElementById('vyPad').getBoundingClientRect().width)"))
        await a.click('#vyCheck'); print('empty check:', await a.text_content('#vyFeedback'))
        r=await a.locator('#vyPad').bounding_box()
        await a.mouse.move(r['x']+10, r['y']+10); await a.mouse.down(); await a.mouse.move(r['x']+r['width']-10, r['y']+20, steps=8); await a.mouse.up()
        await a.click('#vyCheck'); print('scribble:', await a.text_content('#vyFeedback'))
        await a.screenshot(path='vy6_trace_bad.png')
        # trace the letter: drag along every row of the letter's own pixels (what a careful child would cover)
        async def trace_letter():
            r=await a.locator('#vyPad').bounding_box()
            pts=await a.evaluate("() => { const p=window.KOVyanjan._p(); const m=window.KOVyanjan._thin(p.items[p.i].ch); const out=[]; m.forEach((v,i)=>{ if(v) out.push([(i%96+.5)/96, (Math.floor(i/96)+.5)/96]) }); return out }")
            await a.click('#vyFoot .ghost >> text=Clear')
            for (x,y) in pts:
                await a.mouse.move(r['x']+x*r['width'], r['y']+y*r['height']); await a.mouse.down(); await a.mouse.move(r['x']+x*r['width']+1, r['y']+y*r['height']); await a.mouse.up()
            await a.click('#vyCheck')
            return await a.text_content('#vyFeedback')
        r=await a.locator('#vyPad').bounding_box()
        print('traced:', await trace_letter())
        await a.screenshot(path='vy7_trace_good.png')
        await a.click('#vyCheck')  # next letter
        for i in range(4):
            r=await a.locator('#vyPad').bounding_box()
            fb=await trace_letter()
            ch=await a.text_content('.vy-trace-ch')
            print('next letter', ch, 'traced:', fb)
            if 'wrote' not in fb:
                q=await a.evaluate("() => { const p=window.KOVyanjan._p(); const r=window.KOVyanjan._traceScore(p.items[p.i].ch, p.strokes); return [r.cover, r.onPath, r.inside, r.part] }"); print('   scores', q)
                await a.screenshot(path=f'vy_trace_fail_{i}.png'); await a.click('#vySkip') if await a.is_visible('#vySkip') else None
                if not await a.is_visible('#vySkip'): await a.click('#vyCheck'); await a.click('#vyCheck'); await a.click('#vySkip')
                continue
            await a.click('#vyCheck')
        print('trace end:', (await P(a))['end'])
        # the checker on its own. A real trace from the owner's phone (ख: a straight stroke for the loop, a zig-zag for the
        # rest) must fail. Following the centre line passes, also with a hand that drifts up to about 2 of 96; half the letter does not.
        import json
        fx=json.load(open('fixtures/trace_kha_real.json'))
        real=await a.evaluate("([l,i]) => { const r=window.KOVyanjan._scoreMasks([...l].map(Number),[...i].map(Number)); return [Math.round(r.cover*100),Math.round(r.onPath*100),Math.round(r.inside*100),Math.round(r.part*100)] }", [fx['letter'],fx['ink']])
        print('owner\'s real ख trace [cover, on path, inside, worst part %]:', real)
        sc=await a.evaluate("""() => { const V=window.KOVyanjan; const ok=q=>q.cover>=.75&&q.onPath>=.7&&q.inside>=.85&&q.part>=.5;
            let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647 };
            const run=(ch,drift,keep)=>{ const m=V._thin(ch); const ax=rnd()*6, ay=rnd()*6; const s=[]; m.forEach((v,i)=>{ if(!v) return; const x=i%96, y=Math.floor(i/96); if(!keep(x,y)) return;
                s.push([[ (x+.5+drift*Math.sin(y/9+ax))/96, (y+.5+drift*Math.cos(x/9+ay))/96 ]]) }); const q=V._traceScore(ch,s); return [Math.round(q.cover*100),Math.round(q.onPath*100),Math.round(q.inside*100),Math.round(q.part*100), ok(q)] };
            const all=()=>true; const out={};
            for (const ch of ['क','ख','म','ज्ञ','ಕ','ಖ','ಮ','ಳ']) { out[ch+' traced']=run(ch,0,all); out[ch+' wobbly']=run(ch,2,all); out[ch+' left half']=run(ch,0,x=>x<48) }
            out['ಕ a line below']=(q=>[Math.round(q.cover*100),0,0,0,ok(q)])(V._traceScore('ಕ',[[[.1,.92],[.9,.92]]]));
            return out }""")
        for k,v in sc.items(): print('  checker', k, v)
        await a.click('#vyFoot .ghost'); await a.wait_for_selector('#home:not(.hidden)')

        # Memory pairs
        await a.click('.vy-act[data-act="memory"]'); await a.wait_for_selector('.vy-mem')
        print('memory cards:', await a.locator('.vy-card').count())
        await a.click('.vy-card >> nth=0'); await a.wait_for_timeout(50)
        await a.screenshot(path='vy8_memory.png')
        pairs=await a.evaluate("() => { const p=window.KOVyanjan._p(); const m=new Map(); p.cards.forEach((c,i)=>{ const k=c.x.ch; m.set(k,[...(m.get(k)||[]),i]) }); return [...m.values()] }")
        # one miss first (two cards that do not pair), then all the pairs
        first=pairs[0][0] if pairs[0][0]!=0 else pairs[0][1]
        await a.click(f'.vy-card >> nth={pairs[1][0]}'); await a.wait_for_timeout(1300)
        for pr in pairs:
            for i in pr:
                if await a.locator(f'.vy-card >> nth={i}').evaluate('e => e.classList.contains("up")'): continue
                await a.click(f'.vy-card >> nth={i}'); await a.wait_for_timeout(60)
            await a.wait_for_timeout(80)
        await a.wait_for_timeout(900)
        print('memory end:', (await P(a))['end'], '|', await a.text_content('.vy-endline'))
        await a.click('#vyFoot .ghost')
        print('stars kept after reload:', end=' ')
        await a.reload(); await a.wait_for_timeout(400); await a.click(TAB); await a.wait_for_timeout(300); await a.click('.vy-set >> nth=1')
        print([await a.text_content(f'.vy-act[data-act="{x}"] .vy-stars') for x in ['hear','picture','trace','memory']], '| language remembered:', await a.text_content('.vy-lang.on b'))
        # phone Back on the practice screen goes back to the tab
        await a.click('.vy-act[data-act="hear"]'); await a.wait_for_selector('#vyanjan:not(.hidden)'); await a.wait_for_timeout(300); await a.go_back(); await a.wait_for_timeout(300)
        print('Back button: home', await a.is_visible('#home'), '| tab', await a.get_attribute(TAB,'aria-selected'))

        # ── class room: the teacher and two students ──
        await a.click('#vyClassBtn'); await a.wait_for_selector('#lobby:not(.hidden)'); code=(await a.text_content('#lobbyCode')).strip()
        vis=lambda pg, ids: asyncio.gather(*[pg.is_visible('#'+i) for i in ids])
        print('waiting room:', await a.text_content('#lobbyGame'), '| own settings', await vis(a,['vyLangInput','vySetInput','vyKindInput','vyCountInput','vyTimeInput']),
              '| hidden', await vis(a,['turnTimeInput','botLevelInput','addBotBtn','handSizeInput','pkChipsInput','crRulesInput']), '| start:', await a.text_content('#startBtn'))
        s1=await page('Ravi', url=BASE+'?room='+code);
        if await s1.is_visible('#inviteJoin'): await s1.click('#inviteJoin')
        s2=await page('Meena')
        await s2.click(TAB); await s2.wait_for_timeout(400)
        print('room list on the tab:', await s2.locator('#roomList li').count())
        await s2.click('#roomList li button'); await s2.wait_for_selector('#lobby:not(.hidden)')
        await s1.wait_for_selector('#lobby:not(.hidden)')
        await a.select_option('#vyLangInput','kn'); await a.wait_for_timeout(200)
        print('kannada rows in setting:', await a.locator('#vySetInput option').all_inner_texts())
        await a.select_option('#vySetInput','0'); await a.select_option('#vyCountInput','5'); await a.select_option('#vyTimeInput','10'); await a.wait_for_timeout(250)
        print('student sees:', await s1.text_content('#guestSettings'), '| start:', await a.text_content('#startBtn'))
        await a.click('#startBtn')
        for pg in (a,s1,s2): await pg.wait_for_selector('#vyroom:not(.hidden)')
        await a.wait_for_timeout(300)
        print('question:', await a.text_content('#vrCount'), '|', ' '.join((await a.inner_text('#vrPrompt')).split()), '| options', await a.locator('#vrOpts .vy-opt').all_inner_texts(), '| host buttons', await vis(a,['vrNext','vrStop']), '| student buttons', await vis(s1,['vrNext','vrStop']))
        await s1.screenshot(path='vy9_class_q.png')
        async def right(pg): return await pg.evaluate("() => null")
        # Ravi answers: locked in; Meena and Asha answer: the answer shows straight away
        await s1.click('#vrOpts .vy-opt >> nth=0'); await s1.wait_for_timeout(250)
        print('Ravi locked:', await s1.text_content('#vrNote'), '| buttons off', await s1.is_disabled('#vrOpts .vy-opt >> nth=1'), '| teacher sees', await a.text_content('#vrAnswered'))
        await s2.click('#vrOpts .vy-opt >> nth=1'); await a.click('#vrOpts .vy-opt >> nth=2'); await a.wait_for_timeout(400)
        print('shown:', await s1.text_content('#vrNote'), '|', await s2.text_content('#vrNote'), '| right marked', await s1.locator('#vrOpts .vy-opt.right').count(), '| board', [' '.join(x.split()) for x in await a.locator('#vrBoard li').all_inner_texts()])
        await a.screenshot(path='vy10_class_shown.png')
        # next questions: nobody answers one (the 10 s clock closes it), then the host moves things along
        await a.click('#vrNext'); await a.wait_for_timeout(300); print('host Next →', await a.text_content('#vrCount'))
        await a.wait_for_timeout(10600); print('time up:', await s1.text_content('#vrNote'))
        for k in range(8):
            if not await a.is_visible('#vrNext'): break
            await a.click('#vrNext'); await a.wait_for_timeout(250)
        await a.wait_for_timeout(300)
        print('end:', await a.text_content('#vrCount'), '|', await a.text_content('#vrPrompt'), '| Ravi:', await s1.text_content('#vrNote'), '| again for host', await a.is_visible('#vrAgain'), '| student waits', await s1.is_visible('#vrWait'))
        await s1.screenshot(path='vy11_class_end.png')
        # fit: the class-room screen never scrolls
        await a.click('#vrAgain'); await a.wait_for_timeout(500)
        for (w,h) in [(320,568),(360,640),(390,780),(412,915),(800,1280)]:
            await s2.set_viewport_size({'width':w,'height':h}); await s2.wait_for_timeout(250)
            m=await s2.evaluate("() => { const r=e=>e.getBoundingClientRect(); const o=[...document.querySelectorAll('#vrOpts .vy-opt')].map(r); return { wide: [...document.querySelectorAll('body *')].filter(e=>e.offsetParent && e.getBoundingClientRect().right>innerWidth+0.5 && !e.closest('#chatDrawer, .chat-drawer')).map(e=>e.id||e.className).slice(0,4), scroll: document.documentElement.scrollHeight-innerHeight, side: document.documentElement.scrollWidth-innerWidth, optH: Math.round(Math.min(...o.map(x=>x.height))), bottom: Math.round(Math.max(...o.map(x=>x.bottom))-innerHeight) } }")
            print(f'fit {w}x{h}:', m)
            if (w,h)==(320,568): await s2.screenshot(path='vy12_class_small.png')
            if (w,h)==(800,1280): await s2.screenshot(path='vy13_class_tablet.png')
        # leaving
        await s1.click('#leaveBtn'); await s1.wait_for_selector('#home:not(.hidden)'); print('student left: back on tab', await s1.get_attribute(TAB,'aria-selected'))
        print('errors:', errs or 'none')
        await b.close()
asyncio.run(main())
