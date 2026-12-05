# The owner's stats page sections (the password, notice and reconnect checks are in ui_stats.py): real joins on the stand-in record the game and room code; then the page is drawn from a
# made-up 90-day log (old entries without a game, rooms, a reused room code) and checked at phone width:
# summary tiles, joins per day / per hour chart, by game, busiest times, regulars, new names, by room, recent joins.
# Needs the stand-in (bash prepare-mock.sh). Its stats password is 'test-stats-key-123'.
import asyncio, json, random, time, urllib.request
from playwright.async_api import async_playwright
BASE = 'http://localhost:8788/'
KEY = 'test-stats-key-123'

def real_rows():
    req = urllib.request.Request(BASE + 'api/stats', headers={'x-stats-key': KEY})
    return json.loads(urllib.request.urlopen(req).read().decode())['rows']

def fake_log():
    random.seed(7)
    now = int(time.time() * 1000); day = 86400000
    names = ['Arun', 'Priya', 'Kiran', 'Meera', 'Vinay', 'Sahana', 'Rohit', 'Divya', 'Ankit', 'Leela']
    cities = [('Bengaluru', 'Karnataka', 'IN'), ('Mysuru', 'Karnataka', 'IN'), ('Chennai', 'Tamil Nadu', 'IN'), ('Pune', 'Maharashtra', 'IN')]
    games = ['ondu', 'ondu', 'ondu', 'ludo', 'ludo', 'carrom', 'geechu', 'ruthless']
    rows = []
    for d in range(85, -1, -1):
        for _ in range(random.choice([0, 1, 1, 2, 3]) if d > 2 else 2):
            hour = random.choice([13, 20, 21, 21, 22, 22, 22, 23]) if d % 7 in (0, 6) else random.choice([19, 20, 21, 22])
            t = now - d * day
            t = t - (t % day) + (hour - 5) * 3600000 + random.randint(0, 3000000)  # roughly that hour in India
            if t > now: t = now - random.randint(60000, 3600000)
            host = random.choice(names[:6]) if d > 1 else random.choice(names)
            game = random.choice(games); code = random.choice(['ABCD', 'KX7Q', 'M2PL', 'ZZ99', 'R4TU'])
            people = [host] + random.sample([n for n in names if n != host], random.randint(1, 3))
            for i, n in enumerate(people):
                c = cities[0] if random.random() < .6 else random.choice(cities)
                r = {'at': t + i * 40000, 'name': n, 'city': c[0], 'region': c[1], 'country': c[2], 'kind': 'create' if i == 0 else 'join'}
                if d < 10: r.update(game=game, room=code)  # older joins were logged without game and room
                rows.append(r)
    rows.sort(key=lambda r: -r['at'])
    return rows

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []

        # 1. real joins on the stand-in: a Ludo room and a card-game room
        async def player(name, tab=None):
            ctx = await b.new_context(viewport={'width': 390, 'height': 780})
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(f'{name}: {e}'))
            await pg.goto(BASE); await pg.fill('#nameInput', name); await pg.click('#nameGo'); await pg.wait_for_timeout(250)
            if tab: await pg.click(f'.game-tab[data-game="{tab}"]'); await pg.wait_for_timeout(300)
            return pg
        a = await player('StatsLudo', 'ludo'); await a.click('#createBtn'); await a.wait_for_selector('#lobby:not(.hidden)')
        ludo_code = (await a.text_content('#lobbyCode')).strip()
        c = await player('StatsCard'); await c.click('#createBtn'); await c.wait_for_selector('#lobby:not(.hidden)')
        card_code = (await c.text_content('#lobbyCode')).strip()
        await a.wait_for_timeout(300)
        got = {r['name']: r for r in reversed(real_rows())}  # newest wins (the stand-in keeps earlier runs)
        print('real joins:', {n: (got[n].get('game'), got[n].get('room')) for n in ('StatsLudo', 'StatsCard')})
        assert got['StatsLudo']['game'] == 'ludo' and got['StatsLudo']['room'] == ludo_code
        assert got['StatsCard']['game'] == 'ondu' and got['StatsCard']['room'] == card_code

        # 2. the page, drawn from a made-up log
        log = fake_log()
        ctx = await b.new_context(viewport={'width': 390, 'height': 780}, device_scale_factor=2, has_touch=True, timezone_id='Asia/Kolkata')
        pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(f'stats: {e}'))
        async def fake(route): await route.fulfill(json={'rows': log, 'keepDays': 90, 'max': 5000})
        await pg.route('**/api/stats', fake)
        await pg.goto(BASE + 'stats.html'); await pg.fill('#key', KEY); await pg.click('#go'); await pg.wait_for_selector('#stats:not(.hidden)')
        for days in ('30', '90', '7', '1'):
            await pg.select_option('#days', days); await pg.wait_for_timeout(100)
            tiles = await pg.evaluate("() => [...document.querySelectorAll('.tile')].map(t => t.innerText.replace('\\n', ' '))")
            bars = await pg.locator('#bars > div').count()
            print(f'{days} days: bars {bars} |', ' | '.join(tiles))
            assert bars == (24 if days == '1' else int(days))
        await pg.select_option('#days', '30'); await pg.wait_for_timeout(100)
        print('chart:', await pg.text_content('#readout'))
        await pg.locator('#bars > div').nth(29).click(); print('tap last bar:', await pg.text_content('#readout'))
        print('by game:', await pg.evaluate("() => [...document.querySelectorAll('#byGame tr')].map(r => r.innerText.replace(/\\s+/g, ' ').trim())"))
        print('busiest:', await pg.text_content('#heatReadout'), '| squares', await pg.locator('#heat .c').count())
        assert await pg.locator('#heat .c').count() == 168
        print('regulars:', await pg.evaluate("() => [...document.querySelectorAll('#regulars tr')].slice(0, 3).map(r => r.innerText.replace(/\\s+/g, ' '))"))
        who = await pg.evaluate("() => [...document.querySelectorAll('#whoPlays tr')].slice(0, 3).map(r => r.innerText.replace(/\\s+/g, ' '))")
        print('who plays what:', who); assert len(who) == 3 and 'Not recorded' in who[0]
        await pg.select_option('#days', '7'); await pg.wait_for_timeout(100)
        who7 = await pg.evaluate("() => [...document.querySelectorAll('#whoPlays tr')].slice(0, 2).map(r => r.innerText.replace(/\\s+/g, ' '))")
        print('who plays what (7 days):', who7); assert 'Not recorded' not in ' '.join(who7)
        await pg.select_option('#days', '30'); await pg.wait_for_timeout(100)
        print('new names:', await pg.text_content('#newNames'))
        print('rooms:', await pg.locator('#byRoom tr').count(), '| first:', (await pg.locator('#byRoom tr').first.inner_text()).replace('\n', ' / '))
        print('recent first:', (await pg.locator('#recent tr').first.inner_text()).replace('\n', ' / '))
        wide = await pg.evaluate("() => document.documentElement.scrollWidth > innerWidth + 1")
        print('sideways scroll at 390 px:', wide); assert not wide
        await pg.screenshot(path='stats_phone.png', full_page=True)
        small = await b.new_context(viewport={'width': 320, 'height': 640}); sp = await small.new_page(); await sp.route('**/api/stats', fake)
        await sp.goto(BASE + 'stats.html'); await sp.fill('#key', KEY); await sp.click('#go'); await sp.wait_for_selector('#stats:not(.hidden)')
        wide = await sp.evaluate("() => document.documentElement.scrollWidth > innerWidth + 1")
        print('sideways scroll at 320 px:', wide); assert not wide
        # demo link: no password, made-up data, never asks the server
        calls = []
        dm = await (await b.new_context(viewport={'width': 360, 'height': 780}, device_scale_factor=2)).new_page()
        dm.on('pageerror', lambda e: errs.append(f'demo: {e}')); dm.on('request', lambda r: calls.append(r.url) if '/api/' in r.url else None)
        await dm.goto(BASE + 'stats.html?demo'); await dm.wait_for_selector('#stats:not(.hidden)')
        tiles = await dm.evaluate("() => [...document.querySelectorAll('.tile')].map(t => t.innerText.replace('\\n', ' '))")
        print('demo:', await dm.is_visible('#demoNote'), '| login hidden', not await dm.is_visible('#login'), '| refresh/logout hidden', not await dm.is_visible('#refresh') and not await dm.is_visible('#logout'), '|', ' | '.join(tiles))
        assert await dm.is_visible('#demoNote') and not await dm.is_visible('#login')
        for days in ('1', '7', '90', '30'):
            await dm.select_option('#days', days); await dm.wait_for_timeout(80)
            assert await dm.locator('#recent tr').count() > 1 and await dm.locator('#whoPlays tr').count() > 1, f'demo {days} days empty'
        print('demo new names (30 days):', await dm.text_content('#newNames'), '| by game rows', await dm.locator('#byGame tr').count())
        wide = await dm.evaluate("() => document.documentElement.scrollWidth > innerWidth + 1"); assert not wide
        print('demo api calls:', calls); assert not calls
        await dm.screenshot(path='stats_demo.png')
        print('errors:', errs); assert not errs
        await b.close()
if __name__ == "__main__": asyncio.run(main())
