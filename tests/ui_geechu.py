# Geechu (draw and guess): tab and waiting room, choosing a word, drawing with the finger and seeing it on the other
# phones, undo and clear, a late joiner getting the picture so far, wrong / close / right guesses, the word and points,
# a Kannada room (pick 1 of 4), the end of the game, the keyboard layout, and the fit at five screen sizes.
# Needs the stand-in (bash prepare-mock.sh). Uses its /__test/geechu shortcut.
import asyncio, json, urllib.request
from playwright.async_api import async_playwright
BASE='http://localhost:8788/'
def hit(path): return json.loads(urllib.request.urlopen(BASE+path).read().decode())
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); errs=[]
        async def page(name, w=390, h=780, init=None):
            ctx=await b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, has_touch=True)
            if init: await ctx.add_init_script(init)
            pg=await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(f'{name}: {e}')); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            await pg.goto(BASE); await pg.fill('#nameInput',name); await pg.click('#nameGo'); await pg.wait_for_timeout(250); return pg
        TAB='.game-tab[data-game="geechu"]'
        strokes=lambda pg: pg.evaluate("() => (KOGeechu._d()?.strokes || []).map(s => s.p.length)")
        async def join(pg):
            await pg.click(TAB); await pg.wait_for_timeout(400); await pg.click('#roomList li button'); await pg.wait_for_selector('#lobby:not(.hidden)')
        a=await page('Arun')
        await a.click(TAB); await a.wait_for_timeout(300)
        scribble_count = await a.locator('#homeTitle .geechu-scribble').count()
        print('tab: title', await a.text_content('#homeTitle'), '| scribble', scribble_count, '| how-to shown', await a.is_visible('.gc-note'), '| no Vs computer', not await a.is_visible('#soloBtn'), '| tabs fit', await a.evaluate("() => [...document.querySelectorAll('.game-tab')].every(t => t.scrollWidth <= t.clientWidth + 1)"))
        assert scribble_count == 1
        await a.screenshot(path='geechu1_home.png')
        await a.click('#createBtn'); await a.wait_for_selector('#lobby:not(.hidden)'); code=(await a.text_content('#lobbyCode')).strip()
        print('waiting room:', await a.text_content('#lobbyGame'), '| settings', await a.is_visible('#gcRoundsInput'), await a.is_visible('#gcPackInput'), '| others hidden', not await a.is_visible('#turnTimeInput') and not await a.is_visible('#addBotBtn') and not await a.is_visible('#handSizeInput') and not await a.is_visible('#gcOwnBox'), '| start:', await a.text_content('#startBtn'), await a.is_disabled('#startBtn'))
        # the host's own words
        await a.select_option('#gcPackInput','own'); await a.wait_for_timeout(250)
        print('own words: box', await a.is_visible('#gcOwnBox'), '|', await a.text_content('#gcOwnCount'))
        await a.fill('#gcWordsInput','mysore palace\nmasala dosa\nlalbagh'); await a.click('#gcWordsSave'); await a.wait_for_timeout(250)
        print('own words saved:', await a.text_content('#gcOwnCount'))
        await a.screenshot(path='geechu2_lobby.png', full_page=True)
        await a.select_option('#gcPackInput','mix'); await a.select_option('#gcRoundsInput','2'); await a.select_option('#gcTimeInput','60'); await a.wait_for_timeout(200)
        k=await page('Kiran'); await join(k); pr=await page('Priya'); await join(pr); await a.wait_for_timeout(300)
        print('guest sees:', await k.text_content('#guestSettings'), '| start:', await a.text_content('#startBtn'))
        await a.click('#startBtn')
        for pg in (a,k,pr): await pg.wait_for_selector('#geechu:not(.hidden)')
        await a.wait_for_timeout(400)
        pages={'Arun':a,'Kiran':k,'Priya':pr}
        st=hit(f'__test/geechu?room={code}'); d=pages[st['drawer']]; g1,g2=[pg for n,pg in pages.items() if n!=st['drawer']]
        print('choosing:', st['drawer'], 'draws | drawer has', await d.locator('.gc-choice').count(), 'words | guesser sees:', await g1.text_content('#gcWord'), '| guesser has no choices', await g1.locator('.gc-choice').count()==0)
        await d.screenshot(path='geechu3_choose.png')
        await d.locator('.gc-choice').first.click(); await d.wait_for_timeout(400)
        st=hit(f'__test/geechu?room={code}'); word=st['word']
        mask=(await g1.text_content('#gcWord'))
        print('drawing: drawer sees', repr(await d.text_content('#gcWord')), '| guesser sees blanks', '_' in mask and word not in await g1.inner_text('#geechu'), '| letters', await g1.text_content('#gcLen'), len(word.replace(' ','')),
              '| pens: drawer', await d.is_visible('#gcTools'), 'guesser', await g1.is_visible('#gcTools'), '| guess box: drawer', await d.is_visible('#gcForm'), 'guesser', await g1.is_visible('#gcForm'))
        # draw with the pointer: a red line, then a thick blue one
        r=await d.locator('#gcCanvas').bounding_box()
        await d.click('.gc-col[data-c="2"]'); await d.mouse.move(r['x']+r['width']*.2, r['y']+r['height']*.3); await d.mouse.down()
        for i in range(1,11): await d.mouse.move(r['x']+r['width']*(.2+.06*i), r['y']+r['height']*(.3+.03*i))
        await d.mouse.up(); await d.wait_for_timeout(300)
        await d.click('.gc-col[data-c="6"]'); await d.click('.gc-size[data-w="2"]'); await d.mouse.move(r['x']+r['width']*.2, r['y']+r['height']*.8); await d.mouse.down()
        for i in range(1,9): await d.mouse.move(r['x']+r['width']*(.2+.07*i), r['y']+r['height']*.8)
        await d.mouse.up(); await d.wait_for_timeout(400)
        sd, s1, s2 = await strokes(d), await strokes(g1), await strokes(g2)
        print('drawn: drawer', sd, '| same on both guessers', sd==s1==s2 and len(sd)==2, '| red ink on a guesser at the line', await g1.evaluate("() => KOGeechu._inkAt(500, 375)"), '| blue', await g1.evaluate("() => KOGeechu._inkAt(480, 600)"), '| blank elsewhere', await g1.evaluate("() => KOGeechu._inkAt(900, 100)"))
        print('guesser cannot draw:', await g1.evaluate("() => KOGeechu._stroke([[10,10],[50,50]])"))
        await d.screenshot(path='geechu4_drawer.png'); await g1.screenshot(path='geechu5_guesser.png')
        # a late joiner watches and gets the picture so far
        l=await page('Lata')
        await l.click(TAB); await l.wait_for_timeout(400); await l.click('#roomList li button'); await l.wait_for_selector('#geechu:not(.hidden)'); await l.wait_for_timeout(900)
        print('late joiner: sees the drawing', await strokes(l)==sd, '| note:', await l.text_content('#gcNote'), '| no guess box', not await l.is_visible('#gcForm'), '| listed', await d.text_content('#gcWatchers'))
        # undo, clear
        await d.click('#gcUndo'); await d.wait_for_timeout(300); print('undo:', await strokes(d), await strokes(g1)==await strokes(d), await strokes(l)==await strokes(d))
        await d.evaluate("() => KOGeechu._stroke([[100,100],[300,300],[500,100]], 5, 1)"); await d.wait_for_timeout(300)
        await d.click('#gcClear'); await d.wait_for_timeout(300); print('clear:', await strokes(d), await strokes(g1), '| paper white again', await g1.evaluate("() => KOGeechu._inkAt(500, 375)"))
        await d.evaluate("() => KOGeechu._stroke([[200,200],[800,200],[800,600],[200,600],[200,200]], 0, 1)"); await d.wait_for_timeout(300)
        # guesses: wrong, close, right
        await g1.fill('#gcInput','zebra crossing'); await g1.click('#gcGo'); await g1.wait_for_timeout(400)
        print('wrong guess shown to all:', repr(await d.inner_text('#gcFeed')), '| still guessing', await g1.is_visible('#gcForm'), '| box emptied and still focused', await g1.input_value('#gcInput')=='' and await g1.evaluate("document.activeElement.id")=='gcInput')
        if len(word)>=4:
            near=word[:-1]+('x' if word[-1]!='x' else 'y'); await g1.wait_for_timeout(400); await g1.fill('#gcInput',near); await g1.press('#gcInput','Enter'); await g1.wait_for_timeout(400)
            print('close guess: toast', repr(await g1.text_content('#toast')), '| marked only for the guesser', await g1.locator('.gc-f.close').count(), await g2.locator('.gc-f.close').count())
        await g1.wait_for_timeout(500); await g1.fill('#gcInput',word.upper()); await g1.press('#gcInput','Enter'); await g1.wait_for_timeout(400)
        print('right guess:', repr(await g1.text_content('#gcNote')), '| sees the word', word in await g1.text_content('#gcWord'), '| the others still do not', word not in await g2.inner_text('#geechu'), '| feed:', repr((await g2.inner_text('#gcFeed')).split('\n')[-1]), '| chip', await d.locator('.gc-p.got').count())
        await g1.screenshot(path='geechu6_gotit.png')
        # fit while drawing and guessing, at five sizes
        for (wd,ht) in [(320,568),(360,600),(390,780),(412,860),(1280,720)]:
            for who,pg in (('drawer',d),('guesser',g2)):
                await pg.set_viewport_size({'width':wd,'height':ht}); await pg.wait_for_timeout(350)
                m=await pg.evaluate("() => { const r=e=>e.getBoundingClientRect(); const els=[...document.querySelectorAll('#geechu .gc-wrap, #geechu .gc-wrap *, #gcActions, #gcActions *')].filter(e => e.offsetParent && !e.closest('.gc-over')); const pp=r(document.getElementById('gcPaper')); const btn=[...document.querySelectorAll('#gcTools button, #gcForm input, #gcForm button')].filter(e => e.offsetParent).map(e => Math.round(r(e).height)); const cv=document.getElementById('gcCanvas'); return { scroll: document.documentElement.scrollHeight-innerHeight, side: Math.round(Math.max(...els.map(e => r(e).right))-innerWidth), left: Math.round(Math.min(...els.map(e => r(e).left))), bottom: Math.round(r(document.getElementById('gcActions')).bottom-innerHeight), paper: Math.round(pp.width)+'x'+Math.round(pp.height), ratio: Math.abs(pp.width/pp.height-4/3)<0.02, minBtn: Math.min(...btn), canvasMatches: Math.abs(cv.width/cv.height-4/3)<0.02, ink: KOGeechu._inkAt(500,200)[0]<60 } }")
                print(f'{wd}x{ht} {who}:', m, 'OK' if m['scroll']<=0 and m['side']<=0 and m['left']>=0 and m['bottom']<=0 and m['ratio'] and int(m['paper'].split('x')[0])>=240 and m['minBtn']>=40 and m['canvasMatches'] and m['ink'] else 'PROBLEM')
                if (wd,ht)==(320,568): await pg.screenshot(path=f'geechu7_small_{who}.png')
        for pg in (d,g2): await pg.set_viewport_size({'width':390,'height':780})
        await d.wait_for_timeout(300)
        # the last guesser gets it: the turn ends, the word and the points show
        await g2.fill('#gcInput',word); await g2.press('#gcInput','Enter'); await g2.wait_for_timeout(500)
        print('turn over:', repr(await l.text_content('#gcWord')), '| cover:', repr(' '.join((await d.inner_text('#gcOver')).split())), '| drawer scored', await d.text_content('#myInfo'))
        await d.screenshot(path='geechu8_word.png')
        hit(f'__test/geechu?room={code}&ms=50'); await a.wait_for_timeout(600)
        st=hit(f'__test/geechu?room={code}')
        print('next turn:', st['stage'], st['drawer'], 'draws | late joiner seated', await a.locator('.gc-p').count()==4, '| paper clean', await strokes(g1)==[])
        # a word is chosen for a slow drawer, then letters appear as hints
        hit(f'__test/geechu?room={code}&ms=50'); await a.wait_for_timeout(600); st=hit(f'__test/geechu?room={code}')
        print('slow drawer: word chosen for them', st['stage']=='draw' and bool(st['word']))
        # play on to the end with the clock
        for _ in range(60):
            st=hit(f'__test/geechu?room={code}&ms=30'); await a.wait_for_timeout(120)
            if st['phase']!='playing': break
        await a.wait_for_timeout(400)
        print('game over:', repr(' '.join((await a.inner_text('#gcOver')).split())[:90]), '| host can play again', await a.is_visible('#gcAgain'), '| guest waits:', repr(await k.text_content('#gcNote')), '| no pens or guess box', not await a.is_visible('#gcTools') and not await k.is_visible('#gcForm'))
        await a.screenshot(path='geechu9_end.png')
        await a.click('#gcAgain'); await a.wait_for_timeout(500); print('play again:', hit(f'__test/geechu?room={code}')['stage'], '| scores back to 0', await a.text_content('#myInfo'))

        # a Kannada room: pick 1 of 4
        x=await page('Usha'); await x.click(TAB); await x.wait_for_timeout(300); await x.click('#createBtn'); await x.wait_for_selector('#lobby:not(.hidden)'); code2=(await x.text_content('#lobbyCode')).strip()
        await x.select_option('#gcPackInput','kn'); y=await page('Ravi'); await y.click(TAB); await y.wait_for_timeout(400)
        await y.locator('#roomList li', has_text='Usha').locator('button').click(); await y.wait_for_selector('#lobby:not(.hidden)'); await x.wait_for_timeout(300)
        print('Kannada room, guest sees:', await y.text_content('#guestSettings'))
        await x.click('#startBtn'); await x.wait_for_selector('#geechu:not(.hidden)'); await x.wait_for_timeout(400)
        st=hit(f'__test/geechu?room={code2}'); dr,gs=(x,y) if st['drawer']=='Usha' else (y,x)
        print('choices with meanings:', await dr.locator('.gc-choice').first.inner_text())
        await dr.locator('.gc-choice').nth(1).click(); await dr.wait_for_timeout(400); st=hit(f'__test/geechu?room={code2}')
        print('pick room: drawer sees', repr(await dr.text_content('#gcWord')), '| guesser has', await gs.locator('.gc-opt').count(), 'words, no typing box', not await gs.is_visible('#gcForm'), '| the word is one of them', st['word'] in st['opts'])
        await dr.evaluate("() => KOGeechu._stroke([[300,300],[700,300],[500,600],[300,300]], 4, 2)"); await gs.wait_for_timeout(300); await gs.screenshot(path='geechu10_pick.png')
        await gs.locator('.gc-opt').nth(st['opts'].index(st['word'])).click(); await gs.wait_for_timeout(500)
        print('right pick: turn over', hit(f'__test/geechu?room={code2}')['stage'], '|', repr(' '.join((await gs.inner_text('#gcOver')).split())[:70]))

        # the keyboard: with the guess box in use and the screen cut to what a keyboard leaves, the word, paper and box stay in view
        kb=await page('Kavya', init="Object.defineProperty(window,'visualViewport',{value:{height:340,width:390,offsetTop:0,addEventListener(){}}});")
        await kb.click(TAB); await kb.wait_for_timeout(300); await kb.click('#createBtn'); await kb.wait_for_selector('#lobby:not(.hidden)'); code3=(await kb.text_content('#lobbyCode')).strip()
        z=await page('Zoya'); await z.click(TAB); await z.wait_for_timeout(400); await z.locator('#roomList li', has_text='Kavya').locator('button').click(); await z.wait_for_selector('#lobby:not(.hidden)'); await kb.wait_for_timeout(300)
        await kb.click('#startBtn'); await kb.wait_for_selector('#geechu:not(.hidden)'); await kb.wait_for_timeout(300)
        if hit(f'__test/geechu?room={code3}')['drawer']=='Kavya': # let Zoya draw instead
            await kb.locator('.gc-choice').first.click(); await kb.wait_for_timeout(200); hit(f'__test/geechu?room={code3}&ms=30'); await kb.wait_for_timeout(300); hit(f'__test/geechu?room={code3}&ms=30'); await kb.wait_for_timeout(400)
        await z.locator('.gc-choice').first.click(); await z.wait_for_timeout(300); await z.evaluate("() => KOGeechu._stroke([[200,200],[800,600]], 0, 1)")
        await kb.click('#gcInput'); await kb.wait_for_timeout(600)
        m=await kb.evaluate("() => { const r=e=>e.getBoundingClientRect(); const f=r(document.getElementById('gcForm')), p=r(document.getElementById('gcPaper')), w=r(document.getElementById('gcWord')); return { kb: document.getElementById('geechu').classList.contains('gc-kb'), formBottom: Math.round(f.bottom), paper: Math.round(p.width)+'x'+Math.round(p.height), paperTop: Math.round(p.top), wordTop: Math.round(w.top), scoresHidden: !document.getElementById('gcPlayers').offsetParent } }")
        print('keyboard up (340 px left):', m, 'OK' if m['kb'] and m['formBottom']<=340 and m['wordTop']>=0 and int(m['paper'].split('x')[1])>=120 and m['scoresHidden'] else 'PROBLEM')
        await kb.screenshot(path='geechu11_keyboard.png')
        await kb.evaluate("document.getElementById('gcInput').blur()"); await kb.wait_for_timeout(400); print('keyboard away: back to the full screen', not await kb.evaluate("document.getElementById('geechu').classList.contains('gc-kb')"), await kb.is_visible('#gcPlayers'))
        print('errors', errs); await b.close()
asyncio.run(main())
