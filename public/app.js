(() => {
  'use strict';
  const CFG = window.GAME_CONFIG || { name: 'Card game', callWord: 'Last card!', tagline: '', theme: {} };
  const $ = id => document.getElementById(id);
  const COLOR_NAMES = { r: 'red', y: 'yellow', g: 'green', b: 'blue' };
  const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const SESSION_KEY = 'cardgame-session';
  const CID_KEY = 'cardgame-cid';
  const SEAT_KEY = 'cardgame-seat'; // a private key for this browser: the room server uses it to give you your own seat back
  const NAME_KEY = 'cardgame-name';

  // ── One game only: /vyanjan (the server sends it to ?only=vyanjan) opens the page with just that game: no game tabs,
  // the game's own name in the header, and room and share links that keep it that way. For sharing with a class.
  // The same happens, with nothing in the link, on an address that starts with the game's id: vyanjan.….workers.dev
  // (the second Worker, vyanjan/wrangler.jsonc). There the installed app is that game's too (vyanjan.webmanifest).
  const onlyGame = id => { const g = id && (CFG.games || []).find(x => x && x.id === id && x.ready && x.label); return g ? g.id : ''; };
  const HOST_ONLY = onlyGame(location.hostname.split('.')[0]);
  const ONLY = HOST_ONLY || onlyGame(new URLSearchParams(location.search).get('only'));
  const onlyQ = sep => (ONLY && !HOST_ONLY ? `${sep}only=${ONLY}` : '');
  if (HOST_ONLY) {
    document.querySelector('link[rel=manifest]')?.setAttribute('href', `${HOST_ONLY}.webmanifest`);
    document.querySelector('meta[name=apple-mobile-web-app-title]')?.setAttribute('content', CFG.games.find(x => x.id === HOST_ONLY).label);
  }
  if (ONLY) { CFG.name = CFG.games.find(x => x.id === ONLY).label; document.body.classList.add('only-game'); }

  // ── Apply the rename-able config ──────────────────────────
  document.title = CFG.name;
  document.querySelectorAll('[data-name]').forEach(el => (el.textContent = CFG.name));
  document.querySelectorAll('[data-tagline]').forEach(el => (el.textContent = CFG.tagline || ''));
  document.querySelectorAll('[data-call]').forEach(el => (el.textContent = CFG.callWord));
  document.querySelectorAll('[data-credits]').forEach(el => (el.textContent = CFG.credits || ''));
  const th = CFG.theme || {};
  const rootStyle = document.documentElement.style;
  for (const [k, v] of Object.entries({ red: th.red, yellow: th.yellow, green: th.green, blue: th.blue, accent: th.accent, bg: th.background })) {
    if (v) rootStyle.setProperty('--' + k, v);
  }
  if (th.background) document.querySelector('meta[name=theme-color]').content = th.background;

  // ── Game tabs on the home screen ──────────────────────────
  // Built from `games` in config.js. The first tab is this game. A tab that isn't ready shows
  // the "Brewing…" notice (coffee cup) in place of the name and menu steps.
  const GAMES = (Array.isArray(CFG.games) ? CFG.games : []).filter(g => g && g.id).map((g, i) => ({ ...g, label: g.label || CFG.name, ready: i === 0 || !!g.ready }));
  let currentGame = GAMES.length ? GAMES[0].id : '';
  // A link can open on one game's tab: ?tab=vyanjan (or ludo, carrom, poker, ruthless). A room link (?room=) still wins.
  const linkTab = new URLSearchParams(location.search).get('tab');
  if (linkTab && GAMES.some(g => g.id === linkTab && g.ready)) currentGame = linkTab;
  if (ONLY) currentGame = ONLY;
  function selectGame(id) {
    if (GAMES.length < 2) return;
    const g = GAMES.find(x => x.id === id) || GAMES[0];
    currentGame = g.id;
    const brewing = !g.ready;
    document.querySelectorAll('#gameTabs .game-tab').forEach(b => {
      const on = b.dataset.game === g.id;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    document.querySelector('.home-card').classList.toggle('brewing-on', brewing);
    $('brewing').classList.toggle('hidden', !brewing);
    const homeTitle = $('homeTitle');
    homeTitle.textContent = g.label;
    if (g.id === 'geechu') {
      const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      mark.setAttribute('class', 'geechu-scribble');
      mark.setAttribute('viewBox', '0 0 42 28');
      mark.setAttribute('aria-hidden', 'true');
      const stroke = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      stroke.setAttribute('d', 'M3 20 C7 5 10 5 12 16 S17 25 20 11 S26 4 27 15 S32 23 39 7');
      mark.append(stroke);
      homeTitle.append(mark);
    }
    $('brewGame').textContent = g.label;
    document.querySelector('.home-card .tagline').textContent = (g === GAMES[0] ? CFG.tagline : g.tagline) || '';
    document.body.dataset.tab = g.id; // the home screen's per-game lines follow this (style.css)
    if (brewing) window.scrollTo(0, 0);
    try { renderRooms(lastRooms); } catch {} // the list shows this game's rooms (not ready yet during start-up)
    window.KOPoker?.onTab(g.id); // Poker School draws its own part of the home screen
    window.KOCarrom?.onTab(g.id);
    window.KOVyanjan?.onTab(g.id);
    window.KOGeechu?.onTab(g.id);
    window.KOCricket?.onTab(g.id);
  }
  const tabGame = () => (['ludo', 'poker', 'carrom', 'ruthless', 'vyanjan', 'geechu', 'cricket'].includes(currentGame) ? currentGame : ''); // what the room server calls the game on the open tab
  if (GAMES.length > 1) {
    const tabs = $('gameTabs');
    tabs.innerHTML = '';
    for (const g of GAMES) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'game-tab';
      b.dataset.game = g.id;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-controls', g.ready ? 'home' : 'brewing');
      const label = document.createElement('span');
      label.textContent = g.label;
      b.append(label);
      if (!g.ready) {
        const soon = document.createElement('small');
        soon.textContent = 'Soon';
        b.append(soon);
      }
      b.addEventListener('click', () => selectGame(g.id));
      tabs.append(b);
    }
    tabs.classList.remove('hidden');
    $('brewBack').textContent = 'Back to ' + GAMES[0].label;
    $('brewBack').addEventListener('click', () => selectGame(GAMES[0].id));
    selectGame(currentGame);
  }

  // ── Small helpers ─────────────────────────────────────────
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  let toastTimer;
  function toast(text, big = false) {
    const t = $('toast');
    t.textContent = text;
    t.classList.toggle('big-toast', big);
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), big ? 1800 : 2600);
  }
  function toastLong(text) {
    toast(text);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.add('hidden'), 7000);
  }
  function show(screen) {
    for (const id of ['home', 'lobby', 'game', 'ludo', 'poker', 'school', 'carrom', 'vyanjan', 'vyroom', 'geechu', 'cricket']) $(id).classList.toggle('hidden', id !== screen);
    if (screen !== 'home' && GAMES.length && !GAMES.find(g => g.id === currentGame)?.ready) selectGame(GAMES[0].id); // joined a room from a "Brewing" tab (an invite): come back to a real game's home
    document.body.classList.toggle('in-game', screen === 'game' || screen === 'ludo' || screen === 'poker' || screen === 'carrom' || screen === 'vyroom' || screen === 'geechu' || screen === 'cricket'); // game screens fit the phone, no scrolling
    // the small-buttons row (reactions, mute, skip, scores, mic) is shared: it sits under whichever game is on screen
    const side = document.querySelector('.act-side'), host = $(screen === 'ludo' ? 'ludoActions' : screen === 'poker' ? 'pokerActions' : screen === 'carrom' ? 'carromActions' : screen === 'vyroom' ? 'vyActions' : screen === 'geechu' ? 'gcActions' : screen === 'cricket' ? 'ckActions' : 'gameActions');
    if (side.parentNode !== host) { host.append(side); host.after($('micEnable')); }
    placeChatTab();
    requestAnimationFrame(placeChatTab); // again once the new screen has been laid out
  }

  // ── Removing an inactive player (✕ on their cards): always asks first ──
  let kickTarget = null, wasIdleOut = false;
  function askKick(p) {
    kickTarget = p.id;
    $('kickText').textContent = `Remove ${p.name} for being inactive? The game has played their last 5 turns. They can join again with the link.`;
    $('kickConfirm').classList.remove('hidden');
  }
  function closeKick() { kickTarget = null; $('kickConfirm').classList.add('hidden'); }
  $('kickNo').onclick = closeKick;
  $('kickYes').onclick = () => { if (kickTarget) send({ t: 'kickidle', target: kickTarget }); closeKick(); };

  // ── Room chat: text for everyone in the room. Hidden at the edge while playing. ──
  let chatLog = [], chatOpen = false, chatUnread = false;
  function chatAvailable() { // in a room with other people (never in Play vs computer), on the waiting-room or game screen
    try { return !!room && !solo && !!session && $('home').classList.contains('hidden'); } catch { return false; }
  }
  function placeChatTab() {
    const tab = $('chatTab');
    const on = chatAvailable();
    $('ludoActions').classList.toggle('with-chat', on); // the Roll row leaves room for the tab at the edge
    $('pokerActions').classList.toggle('with-chat', on);
    $('carromActions').classList.toggle('with-chat', on);
    $('vyActions').classList.toggle('with-chat', on);
    $('ckActions').classList.toggle('with-chat', on);
    $('geechu').classList.toggle('with-chat', on);
    tab.classList.toggle('hidden', !on || chatOpen);
    if (!on) { if (chatOpen) setChatOpen(false); return; }
    // on the game screen it sits in the table's empty bottom corner; in the waiting room, mid-screen
    if (!$('game').classList.contains('hidden')) {
      const r = $('ring').getBoundingClientRect();
      tab.style.top = `${Math.max(60, r.bottom - tab.offsetHeight - 2)}px`;
    } else if (!$('ludo').classList.contains('hidden')) {
      // at the end of the Roll row, like one more button (the board fills the rest of the screen)
      const r = $('ludoActions').querySelector('.act-main').getBoundingClientRect();
      tab.style.top = `${Math.max(60, r.top + (r.height - tab.offsetHeight) / 2)}px`;
    } else if (!$('poker').classList.contains('hidden') || !$('carrom').classList.contains('hidden') || !$('vyroom').classList.contains('hidden')) {
      const host = $(!$('poker').classList.contains('hidden') ? 'pokerActions' : !$('carrom').classList.contains('hidden') ? 'carromActions' : 'vyActions');
      // (a Vyanjan student has no buttons in the top row, which is then hidden: use the whole row of buttons instead)
      const main = host.querySelector('.act-main'), r = (main.offsetParent ? main : host).getBoundingClientRect();
      tab.style.top = `${Math.max(60, r.top + (r.height - tab.offsetHeight) / 2)}px`;
    } else if (!$('cricket').classList.contains('hidden')) {
      // beside the status line under the stadium (the controls row may be empty while batting)
      const r = $('ckStatus').getBoundingClientRect();
      tab.style.top = `${Math.max(60, r.top + (r.height - tab.offsetHeight) / 2)}px`;
    } else if (!$('geechu').classList.contains('hidden')) {
      // beside the line of guesses under the paper (that line leaves room for it)
      const r = $('gcFeed').getBoundingClientRect();
      tab.style.top = `${Math.max(60, r.top + (r.height - tab.offsetHeight) / 2)}px`;
    } else tab.style.top = '42%';
    $('chatDot').classList.toggle('hidden', !chatUnread);
    tab.setAttribute('aria-label', chatUnread ? 'Open room chat (new messages)' : 'Open room chat');
  }
  function renderChat(stick) {
    const list = $('chatList');
    const nearEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    list.replaceChildren();
    if (!chatLog.length) list.append(el('p', 'chat-empty', 'No messages yet. Say hello 👋'));
    for (const m of chatLog) {
      const mine = m.from === session?.playerId;
      const row = el('div', 'chat-msg' + (mine ? ' mine' : ''));
      if (!mine) row.append(el('b', '', m.name + (m.w ? ' · watching' : '')));
      row.append(el('span', '', m.text));
      list.append(row);
    }
    if (stick || nearEnd) list.scrollTop = list.scrollHeight;
    placeChatTab();
  }
  function fitChat() { // keep the typing box above the phone's keyboard
    const vv = window.visualViewport, c = $('chat');
    if (!vv || !chatOpen) { c.style.height = ''; c.style.top = ''; return; }
    c.style.height = `${vv.height}px`;
    c.style.top = `${vv.offsetTop}px`;
    $('chatList').scrollTop = $('chatList').scrollHeight;
  }
  function setChatOpen(on) {
    chatOpen = !!on;
    if (chatOpen) chatUnread = false;
    $('chat').classList.toggle('open', chatOpen);
    $('chat').setAttribute('aria-hidden', String(!chatOpen));
    $('chatBack').classList.toggle('hidden', !chatOpen);
    if (!chatOpen) $('chatInput').blur();
    fitChat();
    placeChatTab();
    if (chatOpen) $('chatList').scrollTop = $('chatList').scrollHeight;
  }
  $('chatTab').onclick = () => setChatOpen(true);
  $('chatClose').onclick = () => setChatOpen(false);
  $('chatBack').onclick = () => setChatOpen(false);
  $('chatForm').onsubmit = e => {
    e.preventDefault();
    const text = $('chatInput').value.trim();
    if (!text) return;
    if (ws?.readyState !== 1) return toast('Reconnecting…');
    ws.send(JSON.stringify({ t: 'chat', text }));
    $('chatInput').value = '';
  };
  window.visualViewport?.addEventListener('resize', fitChat);
  window.visualViewport?.addEventListener('scroll', fitChat);
  // pull the tab out, or push the open chat back to the edge
  let chatDrag = null;
  const chatSide = () => (document.body.classList.contains('lefty') ? -1 : 1);
  $('chatTab').addEventListener('pointerdown', e => { chatDrag = { x: e.clientX, open: false }; });
  $('chat').addEventListener('pointerdown', e => { if (!e.target.closest('input, button')) chatDrag = { x: e.clientX, open: true }; });
  window.addEventListener('pointerup', e => {
    if (!chatDrag) return;
    const dx = (e.clientX - chatDrag.x) * chatSide();
    if (!chatDrag.open && dx < -24) setChatOpen(true);
    if (chatDrag.open && dx > 60) setChatOpen(false);
    chatDrag = null;
  });
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  const roomLink = code => `${location.origin}${location.pathname}?room=${code}${onlyQ('&')}`;

  function cardLabel(v) {
    return { skip: '⊘', rev: '⇄', d2: '+2', wild: '★', wd4: '+4', d4: '+4', skipall: '⊘⊘', dump: '↓↓', wrd4: '⇄+4', wd6: '+6', wd10: '+10', roul: '?' }[v] ?? v;
  }
  function cardName(c) {
    const v = { skip: 'Skip', rev: 'Reverse', d2: 'Draw 2', wild: 'Wild', wd4: 'Wild +4', d4: 'Draw 4', skipall: 'Skip All', dump: 'Dump', wrd4: 'Wild Reverse +4', wd6: 'Wild +6', wd10: 'Wild +10', roul: 'Roulette' }[c.v] ?? c.v;
    return c.c === 'w' ? v : `${COLOR_NAMES[c.c]} ${v}`;
  }
  function makeCard(c) {
    const d = el('div', `card c-${c.c}`);
    const lab = cardLabel(c.v);
    d.append(el('span', 'burst'), el('span', 'corner tl', lab), el('span', 'mid', lab), el('span', 'corner br', lab));
    if (c.v === '6' || c.v === '9') d.classList.add('ul'); // tell 6 from 9 upside down
    if (lab.length >= 3 || c.v === 'skipall' || c.v === 'dump') d.classList.add('long'); // +10, ⇄+4 and the double symbols need smaller lettering
    d.setAttribute('aria-label', cardName(c));
    return d;
  }
  const ORDER = { r: 0, y: 1, g: 2, b: 3, w: 4 };
  const VORDER = v => (/^\d$/.test(v) ? Number(v) : { skip: 10, rev: 11, skipall: 12, dump: 13, d2: 14, d4: 15, wild: 16, roul: 17, wd4: 18, wrd4: 19, wd6: 20, wd10: 21 }[v]);
  const sortHand = h => [...h].sort((a, b) => ORDER[a.c] - ORDER[b.c] || VORDER(a.v) - VORDER(b.v));

  const ordinal = n => `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || (n % 100 > 10 && n % 100 < 14) ? 0 : n % 10]}`;
  function logText(e) {
    switch (e.k) {
      case 'join': return `${e.p} joined`;
      case 'watch': return S?.game === 'poker' ? (e.full ? `${e.p} is watching (the table is full)` : `${e.p} is watching (gets a seat at the next hand)`)
        : e.full ? `${e.p} is watching (all 4 seats are taken)` : S?.game === 'ludo' ? `${e.p} is watching` : `${e.p} is watching (joins next round)`;
      case 'leave': return `${e.p} left`;
      case 'kick': return `${e.p} was removed`;
      case 'idle': return `${e.p} was removed for being inactive`;
      case 'start': return `Round ${e.r} started` + (e.decks > 1 ? ` (${e.decks} decks)` : '');
      case 'play': return `${e.p} played ${cardName(e.card)}` + (e.card.c === 'w' ? ` → ${COLOR_NAMES[e.col]}` : '');
      case 'draw': return e.forced ? `${e.p} picked up ${e.x}` : e.x > 1 ? `${e.p} drew ${e.x} cards` : `${e.p} drew a card`;
      case 'botsonly': return 'Only computer players left: round over';
      case 'ko': return `${e.p} is out: ${S?.koAt || 25} cards!`;
      case 'swap': return `${e.p} swapped hands with ${e.q}`;
      case 'passhands': return 'Everyone passed their hand along';
      case 'dump': return `${e.p} dumped ${e.x} more ${COLOR_NAMES[e.col].toLowerCase()} card${e.x === 1 ? '' : 's'}`;
      case 'roul': return `Roulette: ${e.p} drew ${e.x} to find ${COLOR_NAMES[e.col].toLowerCase()}`;
      case 'pass': return `${e.p} kept their card`;
      case 'call': return `${e.p}: ${CFG.callWord}`;
      case 'catch': return `${e.p} caught ${e.q}! +2 cards`;
      case 'win': return `${e.p} wins the round (+${e.x})`;
      case 'reshuffle': return 'Discard pile shuffled back in';
      case 'newdeck': return 'A fresh deck was opened';
      case 'skipped': return `${e.p}'s turn was skipped`;
      case 'toofew': return 'Not enough players, back to the lobby';
      case 'timeout': return `Time's up for ${e.p}. Auto-move`;
      case 'timeup': return "Round time is up. Lowest card points wins";
      // Ludo
      case 'lstart': return `Game ${e.r} started. ${e.p} rolls first`;
      case 'roll': return `${e.p} rolled ${e.d}`;
      case 'nomove': return `${e.p} rolled ${e.d}: no move`;
      case 'three6': return `${e.p} rolled three 6s: turn lost`;
      case 'lmove': return e.cap ? `${e.p} sent ${e.cap[0].q} back home!` : e.home ? `${e.p} got a token home` : e.from === -1 ? `${e.p} brought a token out` : `${e.p} moved ${e.d}`;
      case 'done': return `${e.p} finished ${ordinal(e.x)}!`;
      case 'lend': return e.p ? `${e.p} wins the game` : 'Game over';
      default: return window.KOPoker?.logText(e) || window.KOCarrom?.logText(e) || window.KOVyanjan?.logText(e) || window.KOGeechu?.logText(e) || window.KOCricket?.logText(e) || '';
    }
  }

  // ── Connection ────────────────────────────────────────────
  let ws = null, room = null, session = store.get(SESSION_KEY);
  let wantOpen = false, retry = 0, pingTimer = null, createTries = 0, joinIntent = {};
  let S = null, lastSeq = 0, pendingWild = null, prevTurn = null, leaving = false;

  // Top-right dot: green = connected, amber = connecting, red = can't reach the server.
  // In a room it shows the room connection; elsewhere the home-screen connection.
  let netFails = 0;
  function setNet() {
    const sock = wantOpen ? ws : listWs;
    const st = sock?.readyState;
    const cls = st === 1 ? 'on' : st === 0 ? 'wait' : 'off';
    const d = $('netDot');
    d.className = 'net-dot ' + cls;
    d.title = cls === 'on' ? 'Connected' : cls === 'wait' ? 'Connecting…' : 'Not connected, retrying';
  }

  // This browser's seat key. Unlike the id used for the "who's online" list, it is never shown to other players,
  // so nobody else can use it to take your seat.
  let seatKey = store.get(SEAT_KEY);
  if (!/^[a-z0-9]{24}$/.test(seatKey || '')) {
    seatKey = Array.from(crypto.getRandomValues(new Uint8Array(24)), b => 'abcdefghijkmnopqrstuvwxyz23456789'[b % 33]).join('');
    store.set(SEAT_KEY, seatKey);
  }
  let pendingLeave = false, leaveTimer = null; // Leave was pressed while the connection was down: say goodbye once it is back

  function connect(code, intent) {
    room = code;
    joinIntent = intent;
    wantOpen = true;
    if (ws) { try { ws.onclose = null; ws.close(); } catch {} }
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?room=${code}`;
    ws = new WebSocket(url);
    setNet();
    ws.onopen = () => {
      retry = 0;
      setNet();
      const s = session && session.room === room ? session : null;
      ws.send(JSON.stringify({
        t: 'join',
        name: $('nameInput').value.trim() || store.get(NAME_KEY) || 'Player',
        playerId: s?.playerId, token: s?.token,
        seat: seatKey,
        create: !s && joinIntent.create, joinOnly: !joinIntent.create,
        ...(joinIntent.create && joinIntent.game ? { game: joinIntent.game } : {}), // which game a new room plays
      }));
      clearInterval(pingTimer);
      pingTimer = setInterval(() => { if (ws?.readyState === 1) ws.send('ping'); }, 25000);
    };
    ws.onmessage = ev => {
      if (ev.data === 'pong') return;
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      onMessage(m);
    };
    ws.onclose = () => {
      clearInterval(pingTimer);
      setNet();
      if (!wantOpen) return;
      const wait = Math.min(8000, 500 * 2 ** retry++);
      if (retry === 3) toast("Can't reach the game room. Retrying…");
      setTimeout(() => wantOpen && connect(room, { create: false }), wait);
    };
  }
  function send(obj) {
    if (solo) return soloSend(obj);
    if (ws?.readyState === 1) ws.send(JSON.stringify(obj));
    else toast('Reconnecting…');
  }
  function goHome(msg) {
    if (solo) { clearTimeout(solo.timer); clearTimeout(solo.tt); solo = null; }
    try { stopRec(); releaseMic(); } catch {}
    wantOpen = false;
    try { ws?.close(); } catch {}
    ws = null; S = null; room = null; lastSeq = 0;
    session = null; store.del(SESSION_KEY);
    pendingLeave = false; clearTimeout(leaveTimer);
    history.replaceState(null, '', location.pathname + onlyQ('?'));
    $('roomChip').classList.add('hidden');
    $('leaveBtn').classList.add('hidden');
    $('inviteTopBtn').classList.add('hidden');
    $('peopleModal').classList.add('hidden');
    $('endOverlay').classList.add('hidden');
    $('colorPicker').classList.add('hidden');
    chatLog = []; chatUnread = false; setChatOpen(false); renderChat();
    closeKick(); wasIdleOut = false;
    ludoReset();
    window.KOPoker?.reset();
    window.KOCarrom?.reset();
    window.KOVyanjan?.reset();
    window.KOGeechu?.reset();
    window.KOCricket?.reset();
    setNet();
    myName = $('nameInput').value.trim();
    inviteRoom = '';
    show('home');
    if (myName) showMenu(); else showNameStep();
    hello();
    if (msg) toast(msg);
  }

  function onMessage(m) {
    if (m.t === 'welcome') {
      session = { room, playerId: m.playerId, token: m.token };
      store.set(SESSION_KEY, session);
      if (pendingLeave) { pendingLeave = false; clearTimeout(leaveTimer); leaving = true; send({ t: 'leave' }); return; }
      history.replaceState(null, '', `?room=${room}${onlyQ('&')}`);
      window.KOGeechu?.onWelcome(); // (re)connected: the drawing may have moved on meanwhile
      $('roomChip').textContent = room;
      $('roomChip').classList.remove('hidden');
      $('leaveBtn').classList.remove('hidden');
      $('inviteTopBtn').classList.remove('hidden');
      myName = m.name;
      hello();
      for (const to of pendingInvites.splice(0)) sendInvite(to);
    } else if (m.t === 'state') {
      render(m);
    } else if (m.t === 'error') {
      if (m.code === 'taken' && createTries++ < 6) return connect(newCode(), { create: true, game: joinIntent.game });
      if (m.code === 'noroom') return goHome('No room with that code');
      toast(m.msg);
    } else if (m.t === 'kicked') {
      goHome(leaving ? 'You left the room' : 'You were removed');
      leaving = false;
    } else if (m.t === 'aim') {
      window.KOCarrom?.onAim(m);
    } else if (m.t === 'ink') {
      window.KOGeechu?.onInk(m);
    } else if (m.t === 'react') {
      showReaction(m.name, m.id);
    } else if (m.t === 'voice') {
      playVoice(m);
    } else if (m.t === 'chatlog') {
      chatLog = Array.isArray(m.list) ? m.list.slice(-200) : [];
      chatUnread = false;
      renderChat(true);
    } else if (m.t === 'chat') {
      if (!m.m) return;
      chatLog.push(m.m);
      if (chatLog.length > 200) chatLog.shift();
      if (!chatOpen && m.m.from !== session?.playerId) chatUnread = true;
      renderChat(m.m.from === session?.playerId);
    } else if (m.t === 'replaced') {
      wantOpen = false;
      toast('This game is open in another tab');
    }
  }

  // ── Rendering ─────────────────────────────────────────────
  function render(s) {
    const firstState = !S;
    if (room && !solo) $('roomChip').textContent = (s.settings?.private ? '🔒 ' : '') + room;
    S = s;
    const me = s.players.find(p => p.id === s.you);
    const isHost = s.hostId === s.you;
    const name = id => s.players.find(p => p.id === id)?.name ?? '?';
    const ludo = s.game === 'ludo', poker = s.game === 'poker', carrom = s.game === 'carrom', ruthless = s.game === 'ruthless', vyanjan = s.game === 'vyanjan', geechu = s.game === 'geechu', cricket = s.game === 'cricket';
    // the home tab follows the game of the room you are in, so Leave brings you back to that game's home
    const tab = ludo ? 'ludo' : poker ? 'poker' : carrom ? 'carrom' : ruthless ? 'ruthless' : vyanjan ? 'vyanjan' : geechu ? 'geechu' : cricket ? 'cricket' : GAMES[0]?.id;
    if (GAMES.length > 1 && tab && currentGame !== tab && GAMES.some(g => g.id === tab)) selectGame(tab);

    // log + toasts for new events
    const fresh = s.log.filter(e => e.n > lastSeq);
    if (!firstState) {
      for (const e of fresh) {
        if (e.k === 'play' && e.card?.v === 'wd4' && s.settings.wd4Fx && FX.enabled) setTimeout(showDrawFour, 550); // let the +4 land first
        if (e.k === 'call') toast(logText(e), true);
        else if (e.k === 'timeout' && e.p === s.players.find(p => p.id === s.you)?.name) toast(ludo ? "Time's up! The game played for you" : "Time's up! A move was made for you");
        else if (e.k === 'catch' || e.k === 'win') toast(logText(e), e.k === 'win');
        else if (e.k === 'ko') toast(e.id === s.you ? `You are out this round: ${s.koAt} cards!` : logText(e), true);
        else if (e.k === 'swap' || e.k === 'passhands' || e.k === 'roul' || e.k === 'dump') toast(logText(e));
      }
    }
    if (s.log.length) lastSeq = s.log[s.log.length - 1].n;
    const lastText = [...s.log].reverse().map(logText).find(Boolean) || '';
    $('logLine').textContent = lastText;

    if (s.phase === 'lobby') {
      show('lobby');
      $('endOverlay').classList.add('hidden');
      $('lobbyCode').textContent = room;
      $('playerCount').textContent = `(${s.players.length})`;
      const ul = $('lobbyPlayers');
      ul.replaceChildren();
      for (const p of s.players) {
        const li = el('li');
        li.append(el('span', 'dot' + (p.online ? '' : ' away')), el('span', 'name', (p.bot ? '🤖 ' : '') + p.name));
        if (p.bot) li.append(el('span', 'tag you', 'COMPUTER'));
        if (p.id === s.hostId) li.append(el('span', 'tag', 'HOST'));
        if (p.id === s.you) li.append(el('span', 'tag you', 'YOU'));
        if (isHost && p.id !== s.you) {
          const k = el('button', 'kick', 'Remove');
          k.onclick = () => confirm(`Remove ${p.name}?`) && send({ t: 'kick', target: p.id });
          li.append(k);
        }
        ul.append(li);
      }
      $('hostSettings').classList.toggle('hidden', !isHost);
      // which game this room plays decides which settings are shown
      document.querySelectorAll('#lobby .only-ondu').forEach(x => x.classList.toggle('hidden', ludo || poker || carrom || vyanjan || geechu || cricket));
      document.querySelectorAll('#lobby .only-ludo').forEach(x => x.classList.toggle('hidden', !ludo));
      document.querySelectorAll('#lobby .only-poker').forEach(x => x.classList.toggle('hidden', !poker));
      document.querySelectorAll('#lobby .only-carrom').forEach(x => x.classList.toggle('hidden', !carrom));
      document.querySelectorAll('#lobby .only-vyanjan').forEach(x => x.classList.toggle('hidden', !vyanjan));
      document.querySelectorAll('#lobby .no-vyanjan').forEach(x => x.classList.toggle('hidden', vyanjan || geechu));
      document.querySelectorAll('#lobby .only-geechu').forEach(x => x.classList.toggle('hidden', !geechu));
      document.querySelectorAll('#lobby .only-cricket').forEach(x => x.classList.toggle('hidden', !cricket));
      document.querySelectorAll('#lobby .only-ruthless').forEach(x => x.classList.toggle('hidden', !ruthless));
      if (ruthless) for (const id of ['stackingInput', 'wd4FxInput']) $(id).closest('label').classList.add('hidden'); // stacking is always on, and there is no +4 animation
      $('lobbyGame').classList.toggle('hidden', !ludo && !poker && !carrom && !ruthless && !vyanjan && !geechu && !cricket);
      $('lobbyGame').textContent = ludo ? '· 🎲 Ludo' : poker ? '· ♠ Poker table' : carrom ? '· 🎯 Carrom' : ruthless ? '· 🔥 Ondu Ruthless' : vyanjan ? '· 🔤 Vyanjan class room' : geechu ? '· ✏️ Geechu' : cricket ? '· 🏏 Cricket' : '';
      const watching = s.spectators || [];
      $('lobbyWatchers').classList.toggle('hidden', !watching.length);
      $('lobbyWatchers').textContent = watching.length ? `👀 Watching (${poker ? 'the table is full' : geechu || cricket ? 'all 8 places are taken' : 'all 4 seats are taken'}): ${watching.map(p => p.name + (p.id === s.you ? ' (you)' : '')).join(', ')}` : '';
      if (poker) return window.KOPoker.lobby(s, isHost);
      if (carrom) return window.KOCarrom.lobby(s, isHost);
      if (vyanjan) return window.KOVyanjan.lobby(s, isHost);
      if (geechu) return window.KOGeechu.lobby(s, isHost);
      if (cricket) return window.KOCricket.lobby(s, isHost);
      if (ludo) {
        for (const [id, key] of LUDO_RULES) $(id).checked = !!s.settings[key];
        $('privateInput').checked = !!s.settings.private;
        $('reactionsInput').checked = !!s.settings.reactions;
        $('botLevelInput').value = s.settings.botLevel || 'normal';
        $('turnTimeInput').value = String(s.settings.turnTime || 0);
        $('addBotBtn').disabled = s.players.length >= 4;
        $('guestSettings').textContent = isHost ? '' : ludoRulesText(s.settings) +
          (s.players.some(p => p.bot) ? ` · computer: ${s.settings.botLevel || 'normal'}` : '') +
          ` · ${s.settings.turnTime ? s.settings.turnTime + ' s per turn' : 'no turn timer'}` +
          (s.settings.reactions ? ' · 😄 reactions on' : '') + (s.settings.private ? ' · 🔒 private room' : '');
        $('startBtn').classList.toggle('hidden', !isHost);
        $('startBtn').disabled = s.players.length < 2;
        $('startBtn').textContent = s.players.length < 2 ? 'Waiting for players… (2 to 4)' : s.players.length === 3 && !s.players.some(p => p.bot) ? 'Start Ludo (3 players + 1 computer)' : `Start Ludo (${s.players.length} players)`;
        $('waitHost').classList.toggle('hidden', isHost);
        return;
      }
      $('addBotBtn').disabled = false;
      $('stackingInput').checked = s.settings.stacking;
      $('wd4FxInput').checked = !!s.settings.wd4Fx;
      // effect switched off in config.js: no setting to show, and a room that still has it on is turned off
      $('wd4FxInput').closest('label').classList.toggle('hidden', !FX.enabled);
      if (!FX.enabled && s.settings.wd4Fx && isHost && !wd4OffSent) { wd4OffSent = true; send({ t: 'settings', wd4Fx: false }); }
      $('privateInput').checked = !!s.settings.private;
      $('reactionsInput').checked = !!s.settings.reactions;
      $('botLevelInput').value = s.settings.botLevel || 'normal';
      $('turnTimeInput').value = String(s.settings.turnTime || 0);
      $('roundTimeInput').value = String(s.settings.roundTime || 0);
      $('handSizeInput').value = String(s.settings.handSize);
      $('guestSettings').textContent = isHost ? '' :
        `${s.settings.handSize} cards each · stacking ${s.settings.stacking ? 'on' : 'off'}` +
        (s.players.some(p => p.bot) ? ` · computer: ${s.settings.botLevel || 'normal'}` : '') +
        ` · ${s.settings.turnTime ? s.settings.turnTime + ' s per turn' : 'no turn timer'}` +
        (s.settings.roundTime ? ` · round ends after ${s.settings.roundTime} min` : '') +
        (s.settings.wd4Fx && FX.enabled ? ' · Wild +4 laugh on' : '') + (s.settings.reactions ? ' · 😄 reactions on' : '') + (s.settings.private ? ' · 🔒 private room' : '');
      $('startBtn').classList.toggle('hidden', !isHost);
      $('startBtn').disabled = s.players.length < 2;
      $('startBtn').textContent = s.players.length < 2 ? 'Waiting for players…' : `Start game (${s.players.length} players)`;
      $('waitHost').classList.toggle('hidden', isHost);
      return;
    }

    if (ludo) return renderLudo(s, fresh, firstState);
    if (poker) { $('endOverlay').classList.add('hidden'); return window.KOPoker.render(s, fresh, firstState); }
    if (carrom) { $('endOverlay').classList.add('hidden'); return window.KOCarrom.render(s, fresh, firstState); }
    if (vyanjan) { $('endOverlay').classList.add('hidden'); return window.KOVyanjan.render(s, fresh, firstState); }
    if (geechu) { $('endOverlay').classList.add('hidden'); return window.KOGeechu.render(s, fresh, firstState); }
    if (cricket) { $('endOverlay').classList.add('hidden'); return window.KOCricket.render(s, fresh, firstState); }
    $('nextRoundBtn').textContent = 'Next round'; // (the Ludo screen borrows this pop-up and renames the button)
    show('game');
    const myTurn = s.phase === 'playing' && s.turnId === s.you;
    if (myTurn && prevTurn !== s.you && !firstState) { try { navigator.vibrate?.(120); } catch {} }
    prevTurn = s.turnId;

    // seats around the table: the others clockwise in turn order. You have no seat of your own
    // (your place is the bottom of the table, where your cards are).
    const seats = $('seats');
    seats.replaceChildren();
    const n = s.players.length;
    const meIdx = Math.max(0, s.players.findIndex(p => p.id === s.you));
    const showScores = s.players.some(p => p.score > 0); // nothing to show until someone has points
    const fanMax = n > 14 ? 5 : 7;
    $('ring').classList.toggle('crowded', n > 8);
    $('ring').classList.toggle('packed', n > 14);
    s.players.forEach((p, i) => {
      const k = (i - meIdx + n) % n;
      const ang = Math.PI / 2 + (k * 2 * Math.PI) / n;   // 90° = bottom, increasing = clockwise
      if (p.id === s.you) return;
      const d = el('div', 'seat' + (p.id === s.turnId ? ' turn' : '') + (p.online ? '' : ' away') + (s.vulnerable === p.id ? ' vulnerable' : ''));
      d.dataset.ang = ang;
      d.dataset.name = p.name;
      d.dataset.count = p.count;
      // their hand, held like a real one: one face-down card per card (up to 7, then "+N")
      const fan = el('div', 'fan');
      const shown = Math.min(p.count, fanMax);
      for (let c = 0; c < shown; c++) {
        const card = el('i', 'fc');
        card.style.transform = `rotate(${shown === 1 ? 0 : (c - (shown - 1) / 2) * Math.min(11, 56 / (shown - 1))}deg)`;
        fan.append(card);
      }
      if (p.count > shown) fan.append(el('span', 'more', `+${p.count - shown}`));
      fan.setAttribute('aria-label', `${p.count} cards`);
      d.append(fan, el('div', 'sname', (p.bot ? '🤖 ' : '') + p.name));
      if (showScores) d.append(el('div', 'sscore', `${p.score} pts`));
      // inactive: the timer has played 5 turns in a row for them, so any player may remove them
      if (p.idleOut && !s.spectating) {
        const x = el('button', 'seat-x', '✕');
        x.setAttribute('aria-label', `Remove ${p.name} for being inactive`);
        x.onclick = () => askKick(p);
        d.classList.add('idle-out');
        d.append(x);
      }
      seats.append(d);
    });

    // watchers
    const w = $('watchers');
    w.classList.toggle('hidden', !s.spectators.length);
    w.textContent = s.spectators.length ? `👀 Watching: ${s.spectators.map(p => p.name + (p.id === s.you ? ' (you)' : '')).join(', ')}` : '';
    $('watchNote').classList.toggle('hidden', !s.spectating);
    $('hand').classList.toggle('hidden', s.spectating);
    $('callBtn').classList.toggle('hidden', s.spectating || s.phase !== 'playing');
    // Catch! lives in one fixed place: grey until someone forgets to call, then red
    const canCatch = s.phase === 'playing' && !s.spectating && !!s.vulnerable && s.vulnerable !== s.you;
    $('catchBtn').classList.toggle('hidden', s.spectating || s.phase !== 'playing');
    $('catchBtn').disabled = !canCatch;
    const mine = s.players.find(p => p.id === s.you);
    if (mine?.idleOut && !wasIdleOut) toastLong('You have missed 5 turns in a row. Play your next turn, or the others can remove you.');
    wasIdleOut = !!mine?.idleOut;
    if (kickTarget && !s.players.some(p => p.id === kickTarget && p.idleOut)) closeKick(); // they came back, or someone else removed them
    $('myInfo').textContent = !mine || s.spectating ? '' : `${mine.count} card${mine.count === 1 ? '' : 's'}` + (ruthless ? ` · out at ${s.koAt}` : '') + (showScores && !ruthless ? ` · ${mine.score} pts` : '');
    $('micBtn').classList.toggle('hidden', !!solo);
    $('reactBtn').classList.toggle('hidden', !s.settings.reactions || s.phase === 'lobby');
    if (!s.settings.reactions) $('reactTray').classList.add('hidden');
    updateMicEnable();
    $('muteBtn').classList.toggle('hidden', !!solo);

    // table
    const disc = $('discard');
    disc.replaceChildren();
    if (s.top) disc.append(makeCard(s.top));
    $('colorDot').style.background = s.color ? `var(--${COLOR_NAMES[s.color]})` : 'transparent';
    $('colorDot').style.color = s.color ? `var(--${COLOR_NAMES[s.color]})` : 'transparent';
    if (s.color) $('ring').dataset.color = s.color; else delete $('ring').dataset.color; // table felt shows the colour being played
    $('dirArrow').classList.toggle('ccw', s.dir === -1);
    $('deckCount').textContent = `${s.deckCount} left`;
    // Put the seats on their oval. If a fan would land on the piles (side seats on a narrow phone), use the smaller fan.
    const placeSeats = tight => {
      $('ring').classList.toggle('tight', tight);
      const ring = $('ring').getBoundingClientRect();
      const narrow = innerWidth <= 380;
      // half a seat, so every seat stays fully inside the table area
      const half = n > 14 ? { x: 30, y: 24 } : n > 8 ? { x: 38, y: 30 } : tight ? (narrow ? { x: 36, y: 30 } : { x: 42, y: 34 }) : narrow ? { x: 42, y: 34 } : { x: 48, y: 38 };
      const rx = 50 - ((half.x + 4) / Math.max(ring.width, 1)) * 100;
      // The table sits a little low (centre at 55%): with no seat of your own, the space at the bottom belongs to the felt.
      const cy = 55, hy = ((half.y + 2) / Math.max(ring.height, 1)) * 100;
      // how far down the lowest seats reach: the two next to you, or the very bottom when you are only watching
      const lowest = [...seats.children].some(d => Math.sin(+d.dataset.ang) > 0.99) ? 1 : Math.cos((2 * Math.PI) / n);
      const ry = Math.max(10, Math.min(cy - hy, lowest > 0.05 ? (100 - cy - hy) / lowest : Infinity));
      for (const d of seats.children) {
        d.style.left = `${50 + rx * Math.cos(+d.dataset.ang)}%`;
        d.style.top = `${cy + ry * Math.sin(+d.dataset.ang)}%`;
      }
    };
    const fansHitPiles = () => {
      const piles = [$('drawPile'), $('discard'), $('roundClock'), $('deckCount')].map(e => e.getBoundingClientRect());
      return [...seats.querySelectorAll('.fan, .sname')].some(e => {
        const f = e.getBoundingClientRect();
        return piles.some(r => f.right > r.left + 2 && f.left < r.right - 2 && f.bottom > r.top + 2 && f.top < r.bottom - 2);
      });
    };
    placeSeats(false);
    if (n <= 8 && fansHitPiles()) placeSeats(true);

    const canDraw = myTurn && s.drawnCardId === null && !s.mustPlay; // (Ruthless: no drawing while a card fits)
    $('drawPile').classList.toggle('can', canDraw);
    $('drawPile').disabled = !canDraw;

    // status
    const st = $('status');
    st.classList.toggle('mine', myTurn);
    if (s.phase === 'ended') st.textContent = 'Round over';
    else if (s.knockedOut) st.textContent = `You are out this round (${s.koAt} cards) · ${name(s.turnId)}'s turn`;
    else if (s.spectating) st.textContent = `Watching · ${name(s.turnId)}'s turn`;
    else if (myTurn) {
      st.textContent = s.pendingDraw > 0 ? (ruthless ? `Answer with a draw card as big or bigger, or pick up ${s.pendingDraw}` : `Stack a card or pick up ${s.pendingDraw}`)
        : s.drawnCardId !== null ? (ruthless ? 'You must play the card you drew' : 'Play the card you drew, or keep it')
        : s.playable.length ? (ruthless ? 'Your turn: you must play a card' : 'Your turn') : ruthless ? 'No match: draw until a card fits' : 'Your turn: no match, draw a card';
    } else {
      st.textContent = `${name(s.turnId)}'s turn` + (s.pendingDraw > 0 ? ` (+${s.pendingDraw} waiting)` : '');
    }

    st.dataset.base = st.textContent;
    // "time left" numbers count from the moment this state arrived, not from now: the same state is
    // drawn again on a rotate, a pop-up closing and so on, and must not wind the clocks back up
    const at = s._at ?? (s._at = Date.now());
    deadlineAt = s.phase === 'playing' && s.deadlineIn != null ? at + s.deadlineIn : null;
    turnLength = (s.settings.turnTime || 0) * 1000;
    roundEndAt = s.phase === 'playing' && s.roundEndsIn != null ? at + s.roundEndsIn : null;
    buzzed = false;
    tickClock();

    // actions
    // Draw stays in the same spot (greyed out when it isn't your turn); "Keep & pass" takes its place after drawing
    const keeping = myTurn && s.drawnCardId !== null;
    $('drawBtn').classList.toggle('hidden', s.phase !== 'playing' || s.spectating || keeping);
    $('drawBtn').disabled = !canDraw;
    $('drawBtn').classList.toggle('penalty', myTurn && s.pendingDraw > 0);
    $('drawBtn').querySelector('.draw-lbl').textContent = myTurn && s.pendingDraw > 0 ? `Pick up ${s.pendingDraw}` : 'Draw';
    $('drawBtn').setAttribute('aria-label', myTurn && s.pendingDraw > 0 ? `Pick up ${s.pendingDraw} cards` : 'Draw a card');
    $('passBtn').classList.toggle('hidden', !keeping || ruthless); // (Ruthless: the drawn card must be played)
    $('drawBtn').classList.toggle('hidden', s.phase !== 'playing' || s.spectating || (keeping && !ruthless));
    $('callBtn').disabled = !s.canCall;
    const turnPlayer = s.players.find(p => p.id === s.turnId);
    $('skipTurnBtn').classList.toggle('hidden', !(isHost && s.phase === 'playing' && turnPlayer && !turnPlayer.online && turnPlayer.id !== s.you));

    // hand
    const hand = $('hand');
    hand.replaceChildren();
    const playable = new Set(s.playable);
    for (const c of sortHand(s.hand)) {
      const d = makeCard(c);
      if (myTurn) d.classList.add(playable.has(c.id) ? 'playable' : 'dim');
      if (playable.has(c.id)) {
        d.setAttribute('role', 'button');
        d.onclick = () => playCard(c, d);
      }
      hand.append(d);
    }
    const cw = hand.firstChild ? hand.firstChild.getBoundingClientRect().width : 80;
    hand.classList.toggle('roomy', s.hand.length * (cw + 6) < hand.clientWidth - 20);

    if (!firstState) animateEvents(fresh, s);

    // round over
    const roundOver = s.phase === 'ended' && !!s.lastRound;
    if (!roundOver) endClosedRound = null;
    const endClosed = roundOver && endClosedRound === s.round;
    $('scoresBtn').classList.toggle('hidden', !endClosed);
    $('nextRoundBarBtn').classList.toggle('hidden', !(endClosed && isHost));
    $('nextRoundBarBtn').disabled = s.players.length < 2;
    if (roundOver) {
      $('endOverlay').classList.toggle('hidden', endClosed);
      const w = s.lastRound.winnerId;
      $('endTitle').textContent = w === s.you ? 'You win! 🎉' : `${name(w)} wins!`;
      $('endPoints').textContent = (s.lastRound.botsOnly ? `Only computer players were left, so the round ended. Lowest card points in hand wins (${s.lastRound.left}). ` : '') + (s.lastRound.timeUp ? `⏳ Time's up. Lowest card points in hand wins (${s.lastRound.left}). ` : '') +
        `+${s.lastRound.points} points from everyone's leftover cards`;
      const ol = $('scoreList');
      ol.replaceChildren();
      for (const p of [...s.players].sort((a, b) => b.score - a.score)) {
        const li = el('li', '', p.name + (p.id === s.you ? ' (you)' : ''));
        li.append(el('span', '', String(p.score)));
        ol.append(li);
      }
      $('nextRoundBtn').classList.toggle('hidden', !isHost);
      $('addBotEndBtn').classList.toggle('hidden', !isHost);
      $('nextRoundBtn').disabled = s.players.length < 2;
      $('endWait').classList.toggle('hidden', isHost);
    } else {
      $('endOverlay').classList.add('hidden');
    }
    if (s.phase !== 'playing') $('colorPicker').classList.add('hidden');
    if (s.phase !== 'playing' || s.turnId !== s.you) $('swapPicker').classList.add('hidden');
  }

  // ═══════════════════════════════════════════════════════════
  // Ludo. The rules live in shared/ludo.js (room server, and here for Play vs computer).
  // This part draws the board, moves the tokens and runs the Roll button.
  // ═══════════════════════════════════════════════════════════
  const LUDO_RULES = [['ludoReleaseOne', 'releaseOne'], ['ludoCaptureBonus', 'captureBonus'], ['ludoHomeBonus', 'homeBonus'], ['ludoThreeSixes', 'threeSixes'], ['ludoBlocks', 'blocks']];
  for (const [id, key] of LUDO_RULES) $(id).onchange = e => send({ t: 'settings', [key]: e.target.checked });
  function ludoRulesText(st) {
    return `out on a ${st.releaseOne ? '1 or 6' : '6'}` + (st.captureBonus ? ' · capture rolls again' : '') + (st.homeBonus ? ' · home rolls again' : '') +
      (st.threeSixes ? ' · three 6s lose the turn' : '') + (st.blocks ? ' · blocks on' : '');
  }

  // The board is a 15 × 15 grid. Seat 0's yard is top left, then clockwise: 1 top right, 2 bottom right, 3 bottom left.
  // LUDO_TRACK lists the 52 squares of the loop as [column, row], starting at seat 0's start square.
  const LUDO_TRACK = (() => {
    const P = [];
    for (let c = 1; c <= 5; c++) P.push([c, 6]);
    for (let r = 5; r >= 0; r--) P.push([6, r]);
    P.push([7, 0]);
    for (let r = 0; r <= 5; r++) P.push([8, r]);
    for (let c = 9; c <= 14; c++) P.push([c, 6]);
    P.push([14, 7]);
    for (let c = 14; c >= 9; c--) P.push([c, 8]);
    for (let r = 9; r <= 14; r++) P.push([8, r]);
    P.push([7, 14]);
    for (let r = 14; r >= 9; r--) P.push([6, r]);
    for (let c = 5; c >= 0; c--) P.push([c, 8]);
    P.push([0, 7], [0, 6]);
    return P;
  })();
  const LUDO_START = [0, 13, 26, 39], LUDO_STARS = [8, 21, 34, 47];
  const LUDO_COL = [
    [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]], [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
    [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]], [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  ];
  const LUDO_YARD = [[0, 0], [9, 0], [9, 9], [0, 9]];
  const LUDO_HOME = [[6.55, 7.5], [7.5, 6.55], [8.45, 7.5], [7.5, 8.45]];
  const LUDO_TRI = [[[6, 6], [6, 9]], [[6, 6], [9, 6]], [[9, 6], [9, 9]], [[6, 9], [9, 9]]]; // each seat's side of the centre
  let ludoTurns = 0; // quarter turns clockwise, so that your own yard is bottom left
  const ludoRot = (x, y) => { for (let k = 0; k < ludoTurns; k++) [x, y] = [15 - y, x]; return [x, y]; };
  // Centre of the spot where a token stands, in board units (0–15), as shown on this phone
  function ludoSpot(seat, t, i) {
    let x, y;
    if (t < 0) { const [ox, oy] = LUDO_YARD[seat]; x = ox + (i % 2 ? 4.05 : 1.95); y = oy + (i < 2 ? 1.95 : 4.05); }
    else if (t <= 50) { const [c, r] = LUDO_TRACK[(LUDO_START[seat] + t) % 52]; x = c + .5; y = r + .5; }
    else if (t <= 55) { const [c, r] = LUDO_COL[seat][t - 51]; x = c + .5; y = r + .5; }
    else [x, y] = LUDO_HOME[seat];
    return ludoRot(x, y);
  }
  function ludoStar(cx, cy, R = 3.1, r = 1.35) {
    let d = '';
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5, rad = k % 2 ? r : R;
      d += `${k ? 'L' : 'M'}${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`;
    }
    return d + 'Z';
  }
  // Draw the board (original artwork: plain shapes in the game's four colours)
  function ludoBuild() {
    const U = 10, f = n => (n * U).toFixed(1);
    const cell = (c, r, cls) => { const [x, y] = ludoRot(c + .5, r + .5); return `<rect class="${cls}" x="${f(x - .5)}" y="${f(y - .5)}" width="${U}" height="${U}"/>`; };
    let h = '<rect class="lb-base" x="0" y="0" width="150" height="150" rx="6"/>';
    for (let s = 0; s < 4; s++) {
      const [ox, oy] = LUDO_YARD[s];
      const [cx, cy] = ludoRot(ox + 3, oy + 3);
      h += `<rect class="lb-yard ls${s}" x="${f(cx - 3)}" y="${f(cy - 3)}" width="60" height="60" rx="6"/>`;
      h += `<rect class="lb-yard-in" x="${f(cx - 2.2)}" y="${f(cy - 2.2)}" width="44" height="44" rx="9"/>`;
      for (let i = 0; i < 4; i++) { const [x, y] = ludoSpot(s, -1, i); h += `<circle class="lb-spot ls${s}" cx="${f(x)}" cy="${f(y)}" r="6.4"/>`; }
    }
    LUDO_TRACK.forEach(([c, r], k) => {
      const s = LUDO_START.indexOf(k);
      h += cell(c, r, s >= 0 ? `lb-cell lb-fill ls${s}` : 'lb-cell');
    });
    for (let s = 0; s < 4; s++) for (const [c, r] of LUDO_COL[s]) h += cell(c, r, `lb-cell lb-fill ls${s}`);
    // centre: four triangles, one per colour, where the tokens finish
    const [mx, my] = [75, 75];
    for (let s = 0; s < 4; s++) {
      const [a, b] = LUDO_TRI[s].map(([x, y]) => ludoRot(x, y));
      h += `<path class="lb-tri ls${s}" d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}L${mx} ${my}Z"/>`;
    }
    h += `<rect class="lb-mid" x="60" y="60" width="30" height="30"/>`;
    // stars: safe squares (start squares are safe too, so they get a small one)
    for (const k of LUDO_STARS) { const [x, y] = ludoRot(LUDO_TRACK[k][0] + .5, LUDO_TRACK[k][1] + .5); h += `<path class="lb-star" d="${ludoStar(x * U, y * U)}"/>`; }
    for (const k of LUDO_START) { const [x, y] = ludoRot(LUDO_TRACK[k][0] + .5, LUDO_TRACK[k][1] + .5); h += `<path class="lb-star on-fill" d="${ludoStar(x * U, y * U, 2.6, 1.1)}"/>`; }
    // a small arrow on the square where each colour turns into its home column
    for (let s = 0; s < 4; s++) {
      const [c, r] = LUDO_TRACK[(LUDO_START[s] + 50) % 52], [c2, r2] = LUDO_COL[s][0];
      const [x, y] = ludoRot(c + .5, r + .5), [x2, y2] = ludoRot(c2 + .5, r2 + .5);
      const ang = (Math.atan2(y2 - y, x2 - x) * 180) / Math.PI;
      h += `<path class="lb-arrow ls${s}" transform="translate(${f(x)} ${f(y)}) rotate(${ang.toFixed(0)})" d="M-2.6 -2.8L2.8 0L-2.6 2.8Z"/>`;
    }
    $('ludoSvg').innerHTML = h;
  }

  // What the Ludo screen remembers between updates
  let LU = null;
  const ludoFresh = () => ({ turns: -1, pos: new Map(), els: new Map(), queue: [], busy: false, waiting: false, die: null, dieSeat: null, moving: null });
  function ludoReset() {
    LU = null;
    $('ludoTokens').replaceChildren();
    $('ludoTop').replaceChildren(); $('ludoBottom').replaceChildren();
    $('scoresBtn').classList.add('hidden');
    $('addBotEndBtn').disabled = false;
  }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const tokKey = (seat, i) => `${seat}-${i}`;

  // Put every token on its spot. Tokens sharing a spot shrink and sit side by side.
  function ludoPlace() {
    const L = LU; if (!L) return;
    const groups = new Map();
    for (const [key, t] of L.pos) {
      const node = L.els.get(key); if (!node) continue;
      const [seat, i] = key.split('-').map(Number);
      const [x, y] = ludoSpot(seat, t, i);
      const g = key === L.moving ? 'moving' : `${x.toFixed(1)},${y.toFixed(1)}`;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push({ node, x, y });
    }
    for (const [g, list] of groups) {
      const n = list.length;
      const sc = g === 'moving' ? 1.18 : n === 1 ? 1 : n === 2 ? .8 : n === 3 ? .72 : .64;
      list.forEach((tk, k) => {
        let dx = 0, dy = 0;
        if (n === 2) dx = k ? .2 : -.2;
        else if (n === 3) { dx = [-.2, .2, 0][k]; dy = [-.16, -.16, .2][k]; }
        else if (n >= 4) { dx = k % 2 ? .21 : -.21; dy = (Math.floor(k / 2) - (Math.ceil(n / 2) - 1) / 2) * .4; }
        tk.node.style.left = `${((tk.x + dx) / 15) * 100}%`;
        tk.node.style.top = `${((tk.y + dy) / 15) * 100}%`;
        tk.node.style.setProperty('--sc', sc);
        tk.node.style.zIndex = g === 'moving' ? 30 : 10 + k;
      });
    }
  }
  // Show the board exactly as the game says it is (no animation)
  function ludoSync(s) {
    const L = LU; if (!L) return;
    const want = new Set();
    for (const p of s.players) {
      if (p.seat == null) continue;
      p.tokens.forEach((t, i) => {
        const key = tokKey(p.seat, i);
        want.add(key);
        if (!L.els.has(key)) {
          const b = el('button', `ltok ls${p.seat}`);
          b.type = 'button';
          b.dataset.seat = p.seat; b.dataset.i = i;
          b.append(el('i'));
          L.els.set(key, b);
          $('ludoTokens').append(b);
        }
        L.pos.set(key, t);
      });
    }
    for (const [key, node] of L.els) if (!want.has(key)) { node.remove(); L.els.delete(key); L.pos.delete(key); }
    L.moving = null;
    ludoPlace();
    const lastRoll = [...s.log].reverse().find(e => e.k === 'roll');
    ludoDie(s.phase === 'lobby' ? null : s.dice, lastRoll ? lastRoll.c : null);
  }
  function ludoDie(value, seat, rolling = false) {
    const d = $('ludoDie');
    d.className = 'die' + (seat != null ? ` ls${seat}` : '') + (rolling ? ' rolling' : '') + (value ? '' : ' blank');
    d.dataset.v = value || '';
    d.setAttribute('aria-label', value ? `Dice: ${value}` : 'Dice');
    if (d.childElementCount !== 9) { d.replaceChildren(); for (let k = 0; k < 9; k++) d.append(el('i')); }
  }
  async function ludoRollAnim(e) {
    for (let k = 0; k < 7; k++) { ludoDie(1 + Math.floor(Math.random() * 6), e.c, true); await sleep(75); }
    ludoDie(e.d, e.c);
    await sleep(220);
  }
  async function ludoMoveAnim(e) {
    const L = LU; if (!L) return;
    const key = tokKey(e.c, e.i), node = L.els.get(key);
    if (!node) return;
    L.moving = key;
    if (e.from === -1) { L.pos.set(key, 0); ludoPlace(); await sleep(280); }
    else for (let t = e.from + 1; t <= e.to; t++) { L.pos.set(key, t); ludoPlace(); await sleep(120); if (LU !== L) return; }
    L.moving = null;
    ludoPlace();
    if (e.cap) {
      for (const c of e.cap) {
        const k2 = tokKey(c.c, c.i);
        L.els.get(k2)?.classList.add('sent');
        L.pos.set(k2, -1);
      }
      ludoPlace();
      toast(logText(e));
      const mine = S?.players.find(p => p.id === S.you);
      if (mine && e.cap.some(c => c.c === mine.seat)) { try { navigator.vibrate?.([80, 60, 80]); } catch {} }
      await sleep(450);
      for (const c of e.cap) L.els.get(tokKey(c.c, c.i))?.classList.remove('sent');
    }
    if (e.home) { node.classList.add('arrived'); if (S?.phase !== 'ended') toast(logText(e)); await sleep(350); node.classList.remove('arrived'); } // (at the very end the pop-up says it)
    await sleep(120);
  }
  // Play the new events one after another, then settle on the latest state
  async function ludoRun() {
    const L = LU;
    if (!L || L.busy) return;
    L.busy = true;
    ludoControls();
    while (LU === L && L.queue.length) {
      const e = L.queue.shift();
      if (e.k === 'sync') { ludoSync(e.s); continue; }
      if (e.k === 'roll') await ludoRollAnim(e);
      else if (e.k === 'lmove') await ludoMoveAnim(e);
      else if (e.k === 'nomove' || e.k === 'three6') {
        // your own "no move" is worth a word; other people's would be a toast on almost every roll early on
        const mine = e.p === S?.players.find(p => p.id === S.you)?.name;
        if (e.k === 'three6' || mine) toast(e.k === 'nomove' ? `No move with a ${e.d}` : logText(e));
        await sleep(450);
      }
      else if (e.k === 'done') { if (S?.phase !== 'ended') { toast(logText(e), true); await sleep(550); } } // at the very end the pop-up says it
    }
    if (LU !== L) return;
    L.busy = false;
    ludoControls();
  }

  // Name plates in the four corners, next to each player's yard
  function ludoPlates(s) {
    const corners = [null, null, null, null]; // 0 top left, 1 top right, 2 bottom right, 3 bottom left
    for (const p of s.players) if (p.seat != null) corners[(p.seat + ludoTurns) % 4] = p;
    const plate = p => {
      if (!p) return el('div', 'lplate empty');
      const d = el('div', `lplate ls${p.seat}` + (p.id === s.turnId ? ' turn' : '') + (p.online ? '' : ' away') + (p.id === s.you ? ' me' : '') + (p.place ? ' done' : ''));
      d.dataset.id = p.id;
      const home = p.tokens.filter(t => t === 56).length;
      const pips = el('span', 'lp-home');
      for (let k = 0; k < 4; k++) pips.append(el('i', k < home ? 'in' : ''));
      pips.setAttribute('aria-label', `${home} of 4 home`);
      d.append(el('i', 'lp-dot'), el('span', 'lp-name', (p.bot ? '🤖 ' : '') + p.name), pips);
      if (p.place) d.append(el('span', 'lp-place', ordinal(p.place)));
      else if (p.wins) d.append(el('span', 'lp-wins', `🏆${p.wins}`));
      if (p.idleOut && !s.spectating && p.id !== s.you) {
        const x = el('button', 'lp-x', '✕');
        x.setAttribute('aria-label', `Remove ${p.name} for being inactive`);
        x.onclick = () => askKick(p);
        d.append(x);
      }
      d.append(el('i', 'lp-clock'));
      return d;
    };
    $('ludoTop').replaceChildren(plate(corners[0]), plate(corners[1]));
    $('ludoBottom').replaceChildren(plate(corners[3]), plate(corners[2]));
  }

  function renderLudo(s, fresh, firstState) {
    const L = LU || (LU = ludoFresh());
    show('ludo');
    L.waiting = false;
    const mine = s.players.find(p => p.id === s.you);
    const seated = !!mine && mine.seat != null && !s.spectating;
    const isHost = s.hostId === s.you;
    const myTurn = s.phase === 'playing' && s.turnId === s.you && seated;
    if (myTurn && prevTurn !== s.you && !firstState) { try { navigator.vibrate?.(120); } catch {} }
    prevTurn = s.turnId;

    // your own yard is always bottom left
    const turns = seated ? (3 - mine.seat + 4) % 4 : 0;
    const rebuilt = turns !== L.turns || !$('ludoSvg').childElementCount;
    if (rebuilt) { ludoTurns = L.turns = turns; ludoBuild(); }
    ludoPlates(s);

    const w = $('ludoWatchers');
    w.classList.toggle('hidden', !s.spectators.length);
    w.textContent = s.spectators.length ? `👀 Watching: ${s.spectators.map(p => p.name + (p.id === s.you ? ' (you)' : '')).join(', ')}` : '';

    // the shared small-buttons row
    if (mine?.idleOut && !wasIdleOut) toastLong('You have missed 5 turns in a row. Play your next turn, or the others can remove you.');
    wasIdleOut = !!mine?.idleOut;
    if (kickTarget && !s.players.some(p => p.id === kickTarget && p.idleOut)) closeKick();
    const home = seated ? mine.tokens.filter(t => t === 56).length : 0;
    $('myInfo').textContent = seated ? `${home} of 4 home` + (mine.wins ? ` · 🏆 ${mine.wins}` : '') : '';
    $('micBtn').classList.toggle('hidden', !!solo);
    $('muteBtn').classList.toggle('hidden', !!solo);
    $('reactBtn').classList.toggle('hidden', !s.settings.reactions);
    if (!s.settings.reactions) $('reactTray').classList.add('hidden');
    updateMicEnable();
    const turnPlayer = s.players.find(p => p.id === s.turnId);
    $('skipTurnBtn').classList.toggle('hidden', !(isHost && s.phase === 'playing' && turnPlayer && !turnPlayer.online && turnPlayer.id !== s.you));

    // clocks count from the moment this state arrived (see the card game's render)
    const at = s._at ?? (s._at = Date.now());
    deadlineAt = s.phase === 'playing' && s.deadlineIn != null ? at + s.deadlineIn : null;
    turnLength = (s.settings.turnTime || 0) * 1000;
    roundEndAt = null;
    buzzed = false;

    // what just happened: play it step by step, unless there is nothing to show or too much has piled up
    const evs = firstState || rebuilt || reduceMotion || document.hidden ? [] : fresh.filter(e => ['roll', 'lmove', 'nomove', 'three6', 'done'].includes(e.k));
    if (L.queue.length > 14) L.queue.length = 0;
    if (!evs.length && !L.busy) ludoSync(s);
    else L.queue.push(...evs, { k: 'sync', s });
    ludoRun();
    ludoControls();
    tickLudoClock();
  }

  // Roll button, status line, which tokens can be tapped, and the game-over pop-up.
  // Called again when the animations finish, so nothing is offered before the board has caught up.
  function ludoControls() {
    const s = S, L = LU;
    if (!s || s.game !== 'ludo' || !L || s.phase === 'lobby') return;
    const busy = L.busy;
    const mine = s.players.find(p => p.id === s.you);
    const seated = !!mine && mine.seat != null && !s.spectating;
    const isHost = s.hostId === s.you;
    const playing = s.phase === 'playing';
    const myTurn = playing && s.turnId === s.you && seated;
    const canRoll = myTurn && s.step === 'roll' && !busy && !L.waiting;
    const choosing = myTurn && s.step === 'move' && !busy && !L.waiting;
    const who = s.players.find(p => p.id === s.turnId)?.name ?? '?';

    const roll = $('ludoRoll');
    roll.classList.toggle('hidden', !playing || !seated);
    roll.disabled = !canRoll;
    roll.classList.toggle('go', canRoll);
    roll.textContent = choosing ? 'Tap a token' : 'Roll';
    $('ludoDie').classList.toggle('hidden', s.phase === 'ended' && !busy);

    for (const [key, node] of L.els) {
      const [seat, i] = key.split('-').map(Number);
      const can = choosing && seat === mine.seat && s.movable.includes(i);
      node.classList.toggle('can', can);
      node.disabled = !can;
      node.setAttribute('aria-label', can ? `Move this token ${s.dice}` : 'Token');
    }

    $('ludo').classList.toggle('busy', busy); // (the browser tests wait on this)
    // The status line changes only once the board has caught up, so it never gives a roll away early
    const st = $('ludoStatus');
    if (!busy || !st.textContent) {
      st.querySelector('.secs')?.remove();
      st.classList.toggle('mine', myTurn);
      st.textContent = s.phase === 'ended' ? 'Game over'
        : !seated ? `Watching · ${who}'s turn`
        : myTurn ? (s.step === 'move' ? `You rolled ${s.dice}: tap a token to move` : s.sixes ? 'Roll again!' : 'Your turn: roll the dice')
        : `${who}'s turn`;
    }

    // game over: the places, once the last move has been shown
    const over = s.phase === 'ended' && !!s.lastRound && !busy;
    if (s.phase !== 'ended') endClosedRound = null;
    if (!over) $('endOverlay').classList.add('hidden');
    const closed = over && endClosedRound === s.round;
    $('scoresBtn').classList.toggle('hidden', !closed);
    $('ludoAgain').classList.toggle('hidden', !(closed && isHost));
    $('ludoAgain').disabled = s.players.length < 2;
    if (over) {
      $('endOverlay').classList.toggle('hidden', closed);
      const name = id => s.players.find(p => p.id === id)?.name ?? '?';
      const w = s.lastRound.winnerId;
      $('endTitle').textContent = w === s.you ? 'You win! 🎉' : `${name(w)} wins!`;
      $('endPoints').textContent = s.lastRound.botsOnly ? 'Final places. Only computer players were still racing, so they are placed as they stood.' : 'Final places';
      const ol = $('scoreList');
      ol.replaceChildren();
      s.lastRound.places.filter(id => s.players.some(p => p.id === id)).forEach((id, k) => {
        const li = el('li', '', `${['🥇', '🥈', '🥉'][k] || '🎲'} ${name(id)}` + (id === s.you ? ' (you)' : ''));
        const wins = s.players.find(p => p.id === id)?.wins || 0;
        li.append(el('span', '', wins ? `🏆 ${wins}` : '')); // games won in this room
        ol.append(li);
      });
      $('nextRoundBtn').textContent = 'Play again';
      $('nextRoundBtn').classList.toggle('hidden', !isHost);
      $('nextRoundBtn').disabled = s.players.length < 2;
      $('addBotEndBtn').classList.toggle('hidden', !isHost);
      $('addBotEndBtn').disabled = s.players.length >= 4;
      $('endWait').classList.toggle('hidden', isHost);
    }
    placeChatTab();
  }

  function tickLudoClock() {
    const st = $('ludoStatus');
    st.querySelector('.secs')?.remove();
    document.querySelectorAll('.lplate.timing').forEach(x => x.classList.remove('timing', 'hurry'));
    if (!deadlineAt || !S || S.phase !== 'playing' || LU?.busy) return;
    const left = Math.max(0, deadlineAt - Date.now());
    const secs = Math.ceil(left / 1000);
    const hurry = secs <= 5;
    const plate = [...document.querySelectorAll('.lplate')].find(x => x.dataset.id === S.turnId);
    if (plate) {
      plate.classList.add('timing');
      plate.classList.toggle('hurry', hurry);
      plate.style.setProperty('--left', turnLength ? Math.min(1, left / turnLength).toFixed(3) : 1);
    }
    st.append(el('span', 'secs' + (hurry ? ' hurry' : ''), `${Math.min(secs, Math.round(turnLength / 1000) || secs)}s`));
    if (hurry && !buzzed && S.turnId === S.you) { buzzed = true; try { navigator.vibrate?.([60, 60, 60]); } catch {} }
  }

  $('ludoRoll').onclick = () => {
    if (!LU || LU.busy || LU.waiting) return;
    LU.waiting = true; // one tap, one roll: wait for the answer
    ludoControls();
    send({ t: 'roll' });
  };
  $('ludoAgain').onclick = () => send({ t: 'start' });
  // Tapping the board picks the nearest token that can move, so small tokens are still easy to hit
  $('ludoBoard').addEventListener('click', ev => {
    const s = S, L = LU;
    if (!s || s.game !== 'ludo' || !L || L.busy || L.waiting || s.turnId !== s.you || s.step !== 'move' || !s.movable?.length) return;
    const mine = s.players.find(p => p.id === s.you);
    if (!mine || mine.seat == null) return;
    let pick = null;
    const hit = ev.target.closest?.('.ltok.can');
    if (hit) pick = Number(hit.dataset.i);
    else {
      const r = $('ludoBoard').getBoundingClientRect();
      const x = ((ev.clientX - r.left) / r.width) * 15, y = ((ev.clientY - r.top) / r.height) * 15;
      let best = 1.7; // within about one and a half squares
      for (const i of s.movable) {
        const [tx, ty] = ludoSpot(mine.seat, mine.tokens[i], i);
        const dist = Math.hypot(tx - x, ty - y);
        if (dist < best) { best = dist; pick = i; }
      }
    }
    if (pick === null) return;
    L.waiting = true;
    ludoControls();
    send({ t: 'move', token: pick });
  });

  // Ludo vs computer: the whole game runs here on the phone (same idea as the card game's solo mode)
  async function startSoloLudo() {
    let G;
    try { G = await import('./shared/ludo.js'); }
    catch { return toast("Couldn't load the game. Check your connection and try again"); }
    const s = G.newRoom();
    s.settings.releaseOne = $('lsoloReleaseOne').checked;
    s.settings.captureBonus = $('lsoloCaptureBonus').checked;
    s.settings.homeBonus = $('lsoloHomeBonus').checked;
    s.settings.threeSixes = $('lsoloThreeSixes').checked;
    s.settings.blocks = $('lsoloBlocks').checked;
    s.settings.botLevel = $('lsoloLevel').value;
    s.settings.turnTime = Number($('lsoloTime').value);
    s.settings.reactions = $('lsoloReactions').checked;
    const me = G.addPlayer(s, $('nameInput').value.trim() || 'You');
    for (let i = 0; i < Number($('lsoloCount').value); i++) G.addPlayer(s, G.botName(s), { bot: true, level: s.settings.botLevel });
    G.handle(s, me.id, { t: 'start' });
    solo = { G, s, me: me.id, timer: null };
    S = null; lastSeq = 0; prevTurn = null;
    ludoReset();
    $('roomChip').textContent = 'VS COMPUTER';
    $('roomChip').classList.remove('hidden');
    $('leaveBtn').classList.remove('hidden');
    $('inviteTopBtn').classList.add('hidden');
    soloRender();
    soloKick();
  }
  $('lsoloCancel').onclick = () => $('ludoSoloModal').classList.add('hidden');
  $('lsoloStart').onclick = () => { $('ludoSoloModal').classList.add('hidden'); startSoloLudo(); };

  // ── Wild +4 effect: Mani grows over the deck with an evil laugh ──
  const FX = CFG.drawFourEffect || {};
  let wd4OffSent = false;
  $('soloWd4Fx').closest('label').classList.toggle('hidden', !FX.enabled);
  if (FX.enabled && FX.image) { const pre = new Image(); pre.src = FX.image; }
  let fxNode = null;
  let laughBuf = null;
  async function loadLaugh() { // decoded once after the first tap, so it plays instantly (and on iPhone)
    if (!FX.enabled || laughBuf || typeof FX.sound !== 'string' || !audioCtx) return;
    try { laughBuf = await audioCtx.decodeAudioData(await (await fetch(FX.sound)).arrayBuffer()); } catch {}
  }
  function evilLaugh() {
    if (!FX.sound) return;
    try {
      if (typeof FX.sound === 'string') {
        if (audioCtx && laughBuf) {
          audioCtx.resume?.();
          const src = audioCtx.createBufferSource(), g = audioCtx.createGain();
          g.gain.value = 0.9; src.buffer = laughBuf; src.connect(g).connect(audioCtx.destination); src.start();
          return;
        }
        const a = new Audio(FX.sound); a.volume = 0.9; a.play().catch(() => {});
        return;
      }
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance('Mwa ha ha ha haaa!');
      u.pitch = 0.1; u.rate = 0.85; u.volume = 1;
      speechSynthesis.speak(u);
    } catch {}
  }
  function showDrawFour() {
    if (!FX.enabled || !FX.image) return;
    const dur = FX.durationMs || 3000;
    fxNode?.remove();
    // centre of the screen, both ways
    const cx = innerWidth / 2;
    const cy = innerHeight / 2;
    const wrap = el('div', 'fx-laugh');
    const flash = el('div', 'fx-flash');
    const who = el('div', 'fx-who');
    who.style.left = `${cx}px`;
    who.style.top = `${cy}px`;
    const bob = el('div', 'fx-bob');
    const img = el('img');
    img.src = FX.image;
    img.alt = '';
    bob.append(img);
    if (FX.text) bob.append(el('div', 'fx-text', FX.text));
    who.append(bob);
    wrap.append(flash, who);
    document.body.append(wrap);
    fxNode = wrap;
    // grow from the deck, hold big while laughing, fade away
    who.animate([
      { transform: 'translate(-50%,-50%) scale(.12) rotate(-8deg)', opacity: 0, filter: 'brightness(2)' },
      { transform: 'translate(-50%,-50%) scale(.75) rotate(3deg)', opacity: 1, filter: 'brightness(1.3)', offset: .14 },
      { transform: 'translate(-50%,-50%) scale(1.15) rotate(-1deg)', opacity: 1, filter: 'brightness(1)', offset: .8 },
      { transform: 'translate(-50%,-50%) scale(1.45) rotate(0deg)', opacity: 0, filter: 'brightness(1.6)' },
    ], { duration: dur, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' });
    // laughing: quick head-bob and shake
    if (!reduceMotion) bob.animate([
      { transform: 'translateY(0) rotate(0deg)' },
      { transform: 'translateY(-10px) rotate(-3deg)' },
      { transform: 'translateY(4px) rotate(2.5deg)' },
      { transform: 'translateY(-6px) rotate(-1.5deg)' },
      { transform: 'translateY(0) rotate(0deg)' },
    ], { duration: 260, iterations: Math.ceil(dur / 260) - 1, delay: dur * 0.1 });
    flash.animate([{ opacity: 0 }, { opacity: 1, offset: .12 }, { opacity: .6, offset: .7 }, { opacity: 0 }],
      { duration: dur, fill: 'forwards' });
    try { navigator.vibrate?.([120, 80, 120, 80, 200]); } catch {}
    evilLaugh();
    setTimeout(() => { if (fxNode === wrap) { wrap.remove(); fxNode = null; } }, dur + 50);
  }

  // re-seat players when the screen size changes (rotation, address bar)
  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => { if (S && !($('game').classList.contains('hidden') && $('ludo').classList.contains('hidden') && $('poker').classList.contains('hidden') && $('carrom').classList.contains('hidden') && $('vyroom').classList.contains('hidden'))) render(S); });
  });

  // ── Emoji reactions ───────────────────────────────────────
  const REACTS = (CFG.reactions || []).filter(r => r.emoji);
  (function buildTray() {
    const tray = $('reactTray');
    for (const r of REACTS) {
      const b = el('button', 'react-pick');
      b.setAttribute('aria-label', r.label || r.id);
      b.append(el('span', 'em', r.emoji));
      b.onclick = () => { sendReaction(r.id); tray.classList.add('hidden'); };
      tray.append(b);
    }
  })();
  let lastReactAt = 0;
  function sendReaction(id) {
    if (Date.now() - lastReactAt < 1200) return toast('One reaction at a time');
    lastReactAt = Date.now();
    if (solo) {
      const me = solo.s.players.find(p => p.id === solo.me);
      return showReaction(me?.name, id);
    }
    if (ws?.readyState === 1) ws.send(JSON.stringify({ t: 'react', id }));
  }
  $('reactBtn').onclick = e => { e.stopPropagation(); $('reactTray').classList.toggle('hidden'); };
  document.addEventListener('pointerdown', e => {
    if (!$('reactTray').classList.contains('hidden') && !e.target.closest('#reactTray, #reactBtn')) $('reactTray').classList.add('hidden');
  });
  // Reactions float up the side of the screen (right side; left when left-handed),
  // the sent emoji first, followed by a trail of smaller copies.
  function floatUp(node, { x, startY, endY, size, delay, dur, sway, fadeFrom = .7 }) {
    node.style.width = `${size}px`;
    node.style.fontSize = `${Math.round(size * 0.78)}px`; // the emoji fills its box
    node.style.left = `${x}px`;
    node.style.top = `${startY}px`;
    document.body.append(node);
    const rise = endY - startY, steps = 8, kf = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const dx = Math.sin(t * Math.PI * 2.2) * sway;          // gentle side-to-side wobble
      const sc = t < .12 ? .3 + (t / .12) * .8 : 1.1 - t * .25;
      const op = t < .1 ? t / .1 : t > fadeFrom ? Math.max(0, 1 - (t - fadeFrom) / (1 - fadeFrom)) : 1;
      kf.push({ transform: `translate(calc(-50% + ${dx.toFixed(1)}px), ${(rise * t).toFixed(1)}px) scale(${sc.toFixed(2)})`, opacity: op });
    }
    node.animate(kf, { duration: dur, delay, easing: 'linear', fill: 'both' }).finished.then(() => node.remove(), () => node.remove());
  }
  function showReaction(name, id) {
    const r = REACTS.find(x => x.id === id);
    if (!r || !name) return;
    const lefty = document.body.classList.contains('lefty');
    const edge = Math.min(64, innerWidth * 0.16);
    const baseX = lefty ? edge : innerWidth - edge;
    const actions = document.querySelector('.screen:not(.hidden) .actions')?.getBoundingClientRect();
    const startY = (actions && actions.top > 0 ? actions.top : innerHeight * 0.7) - 70;
    const endY = Math.max(70, innerHeight * 0.14);
    const isMe = name === S?.players.find(p => p.id === S.you)?.name;
    // the emoji itself, with the sender's name
    const main = el('div', 'react-float main');
    main.append(el('span', 'em', r.emoji), el('div', 'react-who', isMe ? 'You' : name));
    floatUp(main, { x: baseX - (lefty ? -1 : 1) * 8, startY, endY, size: Math.min(96, innerWidth * 0.24), delay: 0, dur: 3000, sway: 10 });
    // a steady stream of small copies: even timing + fixed lanes so they stay spaced out
    const lanes = [0, -34, 30, -16, 16, -40, 38];
    const count = 14, gap = 150, flight = 1900;
    for (let i = 0; i < count; i++) {
      const small = el('div', 'react-float');
      small.append(el('span', 'em', r.emoji));
      const lane = lanes[i % lanes.length] * (lefty ? -1 : 1);
      floatUp(small, {
        x: baseX + lane, startY: startY + 30, endY: endY + 20 + (i % 3) * 30,
        size: 34 + (i % 3) * 5, delay: 120 + i * gap,
        dur: flight, sway: 6 + (i % 2) * 3, fadeFrom: .6,
      });
    }
  }

  // ── Turn clock ─────────────────────────────────────────
  let deadlineAt = null, turnLength = 0, buzzed = false, roundEndAt = null;
  function tickRoundClock() {
    const rc = $('roundClock');
    const on = !!roundEndAt && !!S && S.phase === 'playing';
    rc.classList.toggle('on', on);
    if (!on) { rc.textContent = '\u00a0'; rc.classList.remove('hurry'); return; }
    const secs = Math.ceil(Math.max(0, roundEndAt - Date.now()) / 1000);
    rc.textContent = `⏳ ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    rc.classList.toggle('hurry', secs <= 30);
  }
  function tickClock() {
    if (S?.game === 'ludo') return tickLudoClock();
    if (S?.game === 'poker') return window.KOPoker.tick();
    if (S?.game === 'carrom') return window.KOCarrom.tick();
    if (S?.game === 'vyanjan') return window.KOVyanjan.tick();
    if (S?.game === 'geechu') return window.KOGeechu.tick();
    if (S?.game === 'cricket') return window.KOCricket.tick();
    tickRoundClock();
    const st = $('status');
    st.querySelector('.secs')?.remove();
    document.querySelectorAll('#seats .clock').forEach(x => x.remove());
    if (!deadlineAt || !S || S.phase !== 'playing') return;
    const left = Math.max(0, deadlineAt - Date.now());
    const secs = Math.ceil(left / 1000);
    const hurry = secs <= 5;
    const turnName = S.players.find(p => p.id === S.turnId)?.name;
    const seat = [...document.querySelectorAll('#seats .seat')].find(x => x.dataset.name === turnName);
    if (seat) {
      const ring = el('span', 'clock' + (hurry ? ' hurry' : ''));
      ring.style.setProperty('--left', turnLength ? (left / turnLength).toFixed(3) : 1);
      seat.append(ring);
    }
    st.append(el('span', 'secs' + (hurry ? ' hurry' : ''), `${secs}s`));
    if (hurry && !buzzed && S.turnId === S.you) { buzzed = true; try { navigator.vibrate?.([60, 60, 60]); } catch {} }
  }
  setInterval(tickClock, 250);

  // ── Card flight animations (built-in Web Animations, no library) ──
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function centerOf(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function seatRect(name) {
    const seat = [...document.querySelectorAll('#seats .seat')].find(x => x.dataset.name === name);
    return seat ? seat.querySelector('.fan').getBoundingClientRect() : null;
  }
  function fly(node, fromRect, toRect, { delay = 0, duration = 480, fromScale = 0.55, toScale = 1, spin = 0 } = {}) {
    if (!fromRect || !toRect) return Promise.resolve();
    const a = centerOf(fromRect), b = centerOf(toRect);
    node.classList.add('flying');
    node.style.left = `${b.x}px`;
    node.style.top = `${b.y}px`;
    document.body.append(node);
    const lift = Math.min(90, Math.hypot(b.x - a.x, b.y - a.y) * 0.25);
    const anim = node.animate([
      { transform: `translate(-50%,-50%) translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${fromScale}) rotate(${spin}deg)`, opacity: 0.9 },
      { transform: `translate(-50%,-50%) translate(${(a.x - b.x) / 2}px, ${(a.y - b.y) / 2 - lift}px) scale(${(fromScale + toScale) / 2 + 0.1}) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(-50%,-50%) scale(${toScale}) rotate(0deg)`, opacity: 1 },
    ], { duration, delay, easing: 'cubic-bezier(.25,.8,.3,1)', fill: 'backwards' });
    return anim.finished.then(() => node.remove(), () => node.remove());
  }
  function animateEvents(events, s) {
    if (reduceMotion || !events.length) return;
    const myName = s.players.find(p => p.id === s.you)?.name;
    let drawDelay = 0;
    for (const e of events.slice(-6)) {
      if (e.k === 'play') {
        const target = $('discard').querySelector('.card');
        if (!target) continue;
        const toRect = target.getBoundingClientRect();
        const mine = e.p === myName && lastPlayFrom && Date.now() - lastPlayFrom.at < 4000;
        const fromRect = mine ? lastPlayFrom.rect : seatRect(e.p);
        if (mine) lastPlayFrom = null;
        target.style.visibility = 'hidden';
        const card = makeCard({ c: e.card.c, v: e.card.v });
        card.style.width = `${toRect.width}px`;
        fly(card, fromRect, toRect, { fromScale: mine ? 1 : 0.45, spin: (Math.random() * 50 - 25) }).then(() => {
          target.style.visibility = '';
          target.animate([{ transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 160 });
        });
      } else if (e.k === 'draw') {
        const to = e.p === myName ? $('hand').getBoundingClientRect() : seatRect(e.p);
        const from = $('drawPile').getBoundingClientRect();
        if (!to) continue;
        const toRect = e.p === myName
          ? { left: to.left + to.width / 2 - 30, top: to.top + 10, width: 60, height: 80 }
          : to;
        for (let i = 0; i < Math.min(e.x || 1, 6); i++) {
          const back = el('div', 'card back');
          back.style.width = `${from.width}px`;
          fly(back, from, toRect, { delay: drawDelay + i * 110, duration: 420, fromScale: 1, toScale: 0.4, spin: 10 });
        }
        drawDelay += 120;
      }
    }
  }

  let lastPlayFrom = null; // where my card was when I tapped it
  // ── Voice notes: hold the mic, release to send (max 5 s). Never stored. ──
  const VOICE_MAX_MS = 5000;
  let voiceMuted = !!store.get('cardgame-voice-muted');
  let rec = null, recStream = null, recChunks = [], recStartAt = 0, recTimer = null, recWanted = false;
  function setMuteIcon() {
    $('muteBtn').classList.toggle('muted', voiceMuted);
    $('muteBtn').setAttribute('aria-label', voiceMuted ? 'Unmute voice notes' : 'Mute voice notes');
  }
  setMuteIcon();
  $('muteBtn').onclick = () => {
    voiceMuted = !voiceMuted;
    store.set('cardgame-voice-muted', voiceMuted);
    setMuteIcon();
    toast(voiceMuted ? 'Voice notes muted' : 'Voice notes on');
  };
  function pickMime() {
    // MP4/AAC first: iPhones play it, and so does everything else
    for (const t of ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm']) {
      if (window.MediaRecorder?.isTypeSupported?.(t)) return t;
    }
    return '';
  }
  // Keep the microphone open once allowed, so Safari doesn't ask (and cancel) on every hold.
  async function getMic() {
    if (recStream && recStream.getAudioTracks().some(t => t.readyState === 'live')) return recStream;
    // iPhone: a "playback only" audio session blocks the microphone, so switch it for recording
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch {}
    recStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    return recStream;
  }
  const isBrave = !!navigator.brave || /Brave/i.test(navigator.userAgent);

  // ── Microphone permission: ask with a tap, explain if blocked ──
  let micState = 'unknown'; // granted | denied | prompt | unknown
  let micPerm = null;
  try {
    navigator.permissions?.query({ name: 'microphone' }).then(p => {
      micPerm = p; micState = p.state; updateMicEnable();
      p.onchange = () => { micState = p.state; updateMicEnable(); };
    }).catch(() => {});
  } catch {}
  function updateMicEnable() {
    const b = $('micEnable');
    const inGame = !solo && S && !$('game').classList.contains('hidden');
    const show = inGame && micState !== 'granted' && !!navigator.mediaDevices?.getUserMedia;
    b.classList.toggle('hidden', !show);
    b.classList.toggle('blocked', micState === 'denied');
    b.textContent = micState === 'denied' ? '🎙 Mic blocked: how to fix' : '🎙 Turn on voice notes';
  }
  async function enableMic() {
    if (micState === 'denied') return openMicHelp();
    try {
      await getMic();
      micState = 'granted';
      updateMicEnable();
      toast('Voice notes on: hold the mic button to talk');
    } catch (err) {
      if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') { micState = 'denied'; updateMicEnable(); openMicHelp(); }
      else toastLong(micErrorText(err));
    }
  }
  function micHelpSteps() {
    const ua = navigator.userAgent;
    if (isiOS && isBrave) return [
      'Tap the <b>Brave lion</b> icon in the address bar and turn <b>Shields off</b> for this site.',
      'Open the iPhone <b>Settings</b> app → scroll to <b>Brave</b> → turn <b>Microphone</b> on.',
      'Come back here and tap <b>Try again</b>. If Brave asks, tap <b>Allow</b>.'];
    if (isiOS && /CriOS/.test(ua)) return [
      'Open the iPhone <b>Settings</b> app → scroll to <b>Chrome</b> → turn <b>Microphone</b> on.',
      'Come back, reload this page, and tap <b>Try again</b>. Tap <b>Allow</b> when asked.'];
    if (isiOS) return [
      'In Safari, tap <b>aA</b> (or the page icon) in the address bar → <b>Website Settings</b> → <b>Microphone</b> → <b>Allow</b>.',
      'Also check the iPhone <b>Settings</b> app → <b>Apps → Safari</b> → <b>Microphone</b> is set to <b>Ask</b> or <b>Allow</b>.',
      'Come back and tap <b>Try again</b>.'];
    if (isBrave) return [
      'Tap the <b>lock</b> icon next to the address → <b>Permissions</b> (or Site settings) → <b>Microphone</b> → <b>Allow</b>.',
      'If it still fails, tap the <b>Brave lion</b> icon and turn <b>Shields off</b> for this site.',
      'Check the phone Settings → Apps → <b>Brave</b> → Permissions → <b>Microphone</b> is allowed.',
      'Come back and tap <b>Try again</b>.'];
    return [
      'Tap the <b>lock</b> (or settings) icon next to the address → <b>Permissions</b> → <b>Microphone</b> → <b>Allow</b>.',
      'Check the phone Settings → Apps → your browser → Permissions → <b>Microphone</b> is allowed.',
      'Come back and tap <b>Try again</b>.'];
  }
  function openMicHelp() {
    $('micHelpSteps').innerHTML = micHelpSteps().map(t => `<li>${t}</li>`).join('');
    $('micHelp').classList.remove('hidden');
  }
  $('micEnable').onclick = enableMic;
  $('micHelpClose').onclick = () => $('micHelp').classList.add('hidden');
  $('micRetry').onclick = async () => {
    $('micHelp').classList.add('hidden');
    micState = 'unknown';
    await enableMic();
  };
  function micErrorText(err) {
    const name = err?.name || '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      if (isBrave) return 'Brave blocked the mic. Tap the Brave lion icon → turn Shields off for this site, and check iPhone Settings → Brave → Microphone';
      if (isiOS) return 'Mic blocked. Tap "aA" in the address bar → Website Settings → Microphone → Allow, and check iPhone Settings → Safari → Microphone';
      return 'Mic blocked. Allow the microphone for this site in your browser settings';
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No microphone found on this device';
    if (name === 'NotReadableError' || name === 'AbortError') return 'The mic is busy (another app or call is using it). Close it and try again';
    return `Couldn't start the mic (${name || 'unknown error'})`;
  }
  function releaseMic() {
    recStream?.getTracks().forEach(t => t.stop());
    recStream = null;
    try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch {}
  }
  async function startRec() {
    if (solo || rec) return;
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('Voice notes are not supported on this browser');
    recWanted = true;
    const hadMic = !!recStream;
    let stream;
    try { stream = await getMic(); micState = 'granted'; updateMicEnable(); }
    catch (err) {
      recWanted = false;
      if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') { micState = 'denied'; updateMicEnable(); return openMicHelp(); }
      return toastLong(micErrorText(err));
    }
    if (!recWanted) { if (!hadMic) toast('Mic ready. Now hold the button to talk'); return; } // let go while the permission pop-up was open
    const mime = pickMime();
    try {
      rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 });
    } catch {
      try { rec = new MediaRecorder(stream); } catch { recWanted = false; return toast("This phone can't record voice notes"); }
    }
    recChunks = [];
    rec.ondataavailable = e => e.data.size && recChunks.push(e.data);
    rec.onstop = finishRec;
    rec.onerror = ev => toastLong(`Recording failed (${ev?.error?.name || 'error'}), try again`);
    rec.start();
    recStartAt = Date.now();
    $('micBtn').classList.add('rec');
    $('micBtn').style.setProperty('--rec', `${VOICE_MAX_MS}ms`);
    recTimer = setTimeout(stopRec, VOICE_MAX_MS);
  }
  function stopRec() {
    recWanted = false;
    clearTimeout(recTimer);
    if (rec && rec.state !== 'inactive') rec.stop();
  }
  function finishRec() {
    const r = rec, took = Date.now() - recStartAt;
    rec = null;
    $('micBtn').classList.remove('rec');
    if (took < 400) return toast('Hold the mic to talk');
    const type = (r?.mimeType || recChunks[0]?.type || 'audio/mp4').split(';')[0] || 'audio/mp4';
    const blob = new Blob(recChunks, { type });
    if (!blob.size) return toast('Nothing was recorded, try again');
    if (blob.size > 200000) return toast('Voice note too long');
    const fr = new FileReader();
    fr.onload = () => { send({ t: 'voice', data: fr.result }); toast('Voice note sent'); };
    fr.readAsDataURL(blob);
  }
  const mic = $('micBtn');
  if ('ontouchstart' in window) {
    // touch phones: handle the touch ourselves so iOS doesn't turn the hold into text selection
    mic.addEventListener('touchstart', e => { e.preventDefault(); unlockAudio(); startRec(); }, { passive: false });
    mic.addEventListener('touchend', e => { e.preventDefault(); stopRec(); }, { passive: false });
    mic.addEventListener('touchcancel', stopRec);
  } else {
    mic.addEventListener('pointerdown', e => { e.preventDefault(); mic.setPointerCapture?.(e.pointerId); startRec(); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) mic.addEventListener(ev, stopRec);
  }
  mic.addEventListener('contextmenu', e => e.preventDefault());
  // close the mic when the page is hidden (phone locked / app switched)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { stopRec(); releaseMic(); } });

  // iPhones only play sound that a tap started. On the first tap anywhere we "unlock"
  // one audio player and reuse it for every voice note after that.
  let voiceEl = null, audioCtx = null, voiceQueue = [], voicePlaying = false, unlockHinted = false;
  function silentWav() {
    const n = 800, sr = 8000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
    const w = (o, str) => [...str].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
  }
  function unlockAudio() {
    if (voiceEl) return;
    try { if (navigator.audioSession && !recStream) navigator.audioSession.type = 'playback'; } catch {}
    voiceEl = new Audio();
    voiceEl.setAttribute('playsinline', '');
    voiceEl.src = silentWav();
    voiceEl.play().then(() => voiceEl.pause()).catch(() => {});
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { audioCtx = new AC(); audioCtx.resume?.(); loadLaugh(); }
    } catch {}
    for (const ev of ['pointerdown', 'touchend', 'keydown']) document.removeEventListener(ev, unlockAudio, true);
    if (voiceQueue.length) nextVoice();
  }
  for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, unlockAudio, true);

  function playVoice(m) {
    if (voiceMuted || solo) return;
    voiceQueue.push(m);
    if (voiceQueue.length > 3) voiceQueue.shift(); // don't pile up a backlog
    if (!voiceEl) {
      if (!unlockHinted) { unlockHinted = true; toast('Tap anywhere to hear voice notes'); }
      return;
    }
    if (!voicePlaying) nextVoice();
  }
  function nextVoice() {
    const m = voiceQueue.shift();
    if (!m) { voicePlaying = false; return; }
    voicePlaying = true;
    const seat = [...document.querySelectorAll('#seats .seat')].find(x => x.dataset.name === m.name);
    const bubble = el('div', 'voice-bubble', '🔊');
    (seat || $('micBtn').parentElement).append(bubble); // no seat of your own: your notes show by the mic
    if (!seat) bubble.classList.add('by-mic');
    let finished = false;
    const done = () => { if (finished) return; finished = true; bubble.remove(); setTimeout(nextVoice, 150); };
    const safety = setTimeout(done, VOICE_MAX_MS + 2500);
    const end = () => { clearTimeout(safety); done(); };
    const viaWebAudio = async () => {
      // second route: decode the clip ourselves (handles formats the player refuses)
      if (!audioCtx) throw new Error('no audio');
      const bytes = await (await fetch(m.data)).arrayBuffer();
      const buf = await new Promise((ok, bad) => audioCtx.decodeAudioData(bytes, ok, bad));
      const src = audioCtx.createBufferSource();
      src.buffer = buf; src.connect(audioCtx.destination); src.onended = end; src.start();
    };
    voiceEl.onended = end;
    voiceEl.onerror = () => viaWebAudio().catch(() => { toast(`Couldn't play ${m.name}'s voice note on this phone`); end(); });
    voiceEl.src = m.data;
    voiceEl.play().catch(() => viaWebAudio().catch(() => { toast(`Couldn't play ${m.name}'s voice note on this phone`); end(); }));
  }

  let endClosedRound = null; // round whose result pop-up this player closed
  function playCard(c, node) {
    if (node) lastPlayFrom = { rect: node.getBoundingClientRect(), at: Date.now() };
    if (c.c === 'w') {
      pendingWild = c.id;
      $('colorPicker').classList.remove('hidden');
    } else if (S?.game === 'ruthless' && c.v === '7' && S.players.length > 2 && S.hand.length > 1) {
      // Ruthless: a 7 swaps hands with a player you choose
      const list = $('swapList');
      list.replaceChildren();
      for (const p of S.players) {
        if (p.id === S.you) continue;
        const b = el('button', 'ghost swap-pick');
        b.append(el('span', '', (p.bot ? '🤖 ' : '') + p.name), el('b', '', `${p.count} card${p.count === 1 ? '' : 's'}`));
        b.onclick = () => { $('swapPicker').classList.add('hidden'); send({ t: 'play', cardId: c.id, target: p.id }); };
        list.append(b);
      }
      $('swapMine').textContent = `You hold ${S.hand.length - 1} after playing the 7.`;
      $('swapPicker').classList.remove('hidden');
    } else {
      send({ t: 'play', cardId: c.id });
    }
  }

  // ── Always-on link to the lobby: open rooms, who's online, invites ──
  let cid = store.get(CID_KEY);
  if (!/^[a-z0-9]{16}$/.test(cid || '')) {
    cid = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => 'abcdefghijkmnopqrstuvwxyz23456789'[b % 33]).join('');
    store.set(CID_KEY, cid);
  }
  let listWs = null, listRetry = 0, listPing = null, myName = '';
  let people = [], pendingInvites = [], invitedAt = {}, currentInvite = null;
  const inRoom = () => !!(wantOpen && room && session && session.room === room);

  function hello() {
    if (listWs?.readyState !== 1) return;
    listWs.send(JSON.stringify({ t: 'hello', cid, name: myName, room: inRoom() ? room : null }));
  }
  function openLobby() {
    if (listWs && listWs.readyState <= 1) return;
    listWs = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/lobby`);
    listWs.onopen = () => {
      listRetry = 0;
      setNet();
      netFails = 0;
      hello();
      clearInterval(listPing);
      listPing = setInterval(() => listWs?.readyState === 1 && listWs.send('ping'), 25000);
    };
    listWs.onmessage = ev => {
      if (ev.data === 'pong') return;
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.t === 'rooms') renderRooms(m.rooms);
      else if (m.t === 'people') { people = m.people; renderPeople(); }
      else if (m.t === 'invited') showInvite(m);
      else if (m.t === 'invite-sent') toast(`Invite sent to ${m.to}`);
      else if (m.t === 'declined') toast(`${m.from} can't play right now`);
      else if (m.t === 'no-answer') toast(`${m.from} didn't answer`);
      else if (m.t === 'error') toast(m.msg);
    };
    listWs.onclose = () => {
      clearInterval(listPing);
      setNet();
      if (++netFails === 3 && !wantOpen) toast("Can't reach the game server. Retrying…");
      setTimeout(openLobby, Math.min(10000, 1000 * 2 ** listRetry++));
    };
  }

  function renderRooms(all) {
    lastRooms = all;
    const rooms = all.filter(r => (r.game || '') === tabGame()); // each game's home lists its own rooms
    $('roomsCount').textContent = rooms.length ? `${rooms.length} open` : '';
    updateInviteCard();
    const ul = $('roomList');
    ul.replaceChildren();
    $('noRooms').classList.toggle('hidden', rooms.length > 0);
    for (const r of rooms) {
      const li = el('li');
      const info = el('div', 'rinfo');
      info.append(
        el('div', 'rname', r.host ? `${r.host}'s room` : `Room ${r.code}`),
        el('div', 'rmeta', `${r.code} · ${r.players} playing` + (r.watching ? ` · ${r.watching} watching` : '')),
      );
      const live = r.phase === 'playing';
      const badge = el('span', 'badge' + (live ? ' live' : ''), live ? 'In game' : r.phase === 'ended' ? (r.game && r.game !== 'ondu' && r.game !== 'ruthless' ? 'Game over' : 'Between rounds') : 'Waiting');
      const btn = el('button', live ? 'ghost small' : 'primary small', live ? 'Watch' : 'Join');
      btn.onclick = () => {
        if (needName()) return;
        connect(r.code, { create: false });
      };
      li.append(info, badge, btn);
      ul.append(li);
    }
  }

  function personRow(p, fromHome) {
    const li = el('li');
    const info = el('div', 'rinfo');
    const free = !p.room;
    const here = !free && inRoom() && p.room === room;
    info.append(
      el('div', 'rname', p.name),
      el('div', 'status-txt' + (free ? ' free' : ''), free ? '● Online' : p.private ? 'In a private room' : here ? 'In this room' : `In ${p.roomHost ? p.roomHost + "'s" : 'a'} room`),
    );
    li.append(info);
    if (free) {
      const recently = Date.now() - (invitedAt[p.id] || 0) < 10000;
      const btn = el('button', 'primary small', recently ? 'Invited ✓' : 'Invite');
      btn.disabled = recently;
      btn.onclick = () => {
        if (fromHome && !inRoom()) {
          // Not in a room yet: make one, then invite once we're in
          if (needName()) return;
          pendingInvites = [p.id];
          createTries = 0;
          session = null;
          connect(newCode(), { create: true, game: tabGame() });
        } else {
          sendInvite(p.id);
        }
        invitedAt[p.id] = Date.now();
        renderPeople();
        setTimeout(renderPeople, 10100);
      };
      li.append(btn);
    }
    return li;
  }

  function renderPeople() {
    const others = people.filter(p => p.id !== cid);
    $('peopleCount').textContent = others.length ? `(${others.length})` : '';
    const home = $('peopleHome');
    home.replaceChildren(...others.map(p => personRow(p, true)));
    $('noPeople').classList.toggle('hidden', others.length > 0);
    const list = $('peopleList');
    list.replaceChildren(...others.map(p => personRow(p, false)));
    $('noPeopleModal').classList.toggle('hidden', others.length > 0);
  }

  function sendInvite(to) {
    if (listWs?.readyState === 1) listWs.send(JSON.stringify({ t: 'invite', to }));
    else toast('Reconnecting…');
  }

  function showInvite(m) {
    if (inRoom() || solo) return; // already playing somewhere
    if (ONLY && (m.game || 'ondu') !== ONLY) return; // a one-game page: no invites to the other games
    currentInvite = m;
    const ludoInvite = m.game === 'ludo' || m.game === 'poker' || m.game === 'carrom' || m.game === 'vyanjan' || m.game === 'geechu' || m.game === 'cricket'; // (these let a late joiner watch)
    $('inviteTitle').textContent = m.game === 'poker' ? `${m.from} invited you to a poker practice table` : m.game === 'carrom' ? `${m.from} invited you to play Carrom` : m.game === 'ruthless' ? `${m.from} invited you to play Ondu Ruthless` : m.game === 'vyanjan' ? `${m.from} invited you to a Vyanjan class room` : m.game === 'geechu' ? `${m.from} invited you to draw and guess in Geechu` : m.game === 'cricket' ? `${m.from} invited you to a cricket match` : `${m.from} invited you to play ${ludoInvite ? (GAMES.find(g => g.id === 'ludo')?.label || 'Ludo') : CFG.name}`;
    $('inviteSub').textContent = m.phase === 'playing'
      ? (ludoInvite ? `${m.roomHost}'s room (${m.room}) is in the middle of a game. You can watch.` : `${m.roomHost}'s room (${m.room}) is mid-round. You'll watch, then get dealt in next round.`)
      : `${m.roomHost}'s room · ${m.room}`;
    $('inviteModal').classList.remove('hidden');
    startRinging();
  }

  // An invite rings (sound + buzz) every 3 s until it is answered, for up to 30 s. Then the inviter is told there was no answer.
  const RING_EVERY_MS = 3000, RING_FOR_MS = 30000;
  let ringTimer = null, ringStop = null;
  function ringOnce() {
    $('inviteModal').dataset.rings = String(Number($('inviteModal').dataset.rings || 0) + 1);
    try { navigator.vibrate?.([120, 80, 120, 80, 200]); } catch {} // Android only: web pages can't buzz an iPhone
    try {
      if (!audioCtx) return;              // sound is only allowed once the page has been touched
      audioCtx.resume?.();
      const t0 = audioCtx.currentTime;
      [[659, 0], [784, 0.16], [988, 0.32]].forEach(([hz, at]) => { // three rising notes
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain();
        osc.type = 'triangle'; osc.frequency.value = hz;
        gain.gain.setValueAtTime(0.0001, t0 + at);
        gain.gain.exponentialRampToValueAtTime(0.35, t0 + at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.22);
        osc.connect(gain).connect(audioCtx.destination);
        osc.start(t0 + at); osc.stop(t0 + at + 0.25);
      });
    } catch {}
  }
  function stopRinging() {
    clearInterval(ringTimer); clearTimeout(ringStop); ringTimer = ringStop = null;
    $('inviteModal').classList.remove('ringing');
  }
  function startRinging() {
    stopRinging();
    $('inviteModal').dataset.rings = '0';
    $('inviteModal').classList.add('ringing');
    ringOnce();
    ringStop = setTimeout(() => { // nobody tapped: close it and let the inviter know
      stopRinging();
      $('inviteModal').classList.add('hidden');
      if (currentInvite && listWs?.readyState === 1) listWs.send(JSON.stringify({ t: 'noanswer', to: currentInvite.fromId }));
      if (currentInvite) toast(`You missed an invite from ${currentInvite.from}`);
      currentInvite = null;
    }, RING_FOR_MS);
    ringTimer = setInterval(ringOnce, RING_EVERY_MS); // set after the stop timer, so the last ring is at 27 s, not at the moment it gives up
  }
  $('acceptInvite').onclick = () => {
    stopRinging();
    $('inviteModal').classList.add('hidden');
    if (!currentInvite) return;
    if (!$('nameInput').value.trim()) $('nameInput').value = myName || 'Player';
    store.set(NAME_KEY, $('nameInput').value.trim());
    connect(currentInvite.room, { create: false });
    currentInvite = null;
  };
  $('declineInvite').onclick = () => {
    stopRinging();
    $('inviteModal').classList.add('hidden');
    if (currentInvite && listWs?.readyState === 1) listWs.send(JSON.stringify({ t: 'decline', to: currentInvite.fromId }));
    currentInvite = null;
  };
  const openPeople = () => { renderPeople(); $('peopleModal').classList.remove('hidden'); };
  $('inviteTopBtn').onclick = openPeople;
  $('inviteLobbyBtn').onclick = openPeople;
  $('closePeople').onclick = () => $('peopleModal').classList.add('hidden');

  // ── Wire up controls ─────────────────────────────────────
  $('nameInput').value = store.get(NAME_KEY) || '';
  $('nameInput').addEventListener('change', () => store.set(NAME_KEY, $('nameInput').value.trim()));
  let nameTimer;
  $('nameInput').addEventListener('input', () => {
    clearTimeout(nameTimer);
    nameTimer = setTimeout(() => { if (!inRoom()) { myName = $('nameInput').value.trim(); hello(); } }, 400);
  });
  // ── Home flow: step 1 name, step 2 menu ──────────────────
  let inviteRoom = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  if (!/^[A-Z0-9]{4,8}$/.test(inviteRoom)) inviteRoom = '';
  let lastRooms = [];
  function showNameStep(editing = false) {
    $('nameStep').classList.remove('hidden');
    $('menu').classList.add('hidden');
    const inv = !!inviteRoom && !editing;
    $('nameInvite').classList.toggle('hidden', !inv);
    if (inv) $('nameInvite').innerHTML = `<div class="inv-title">You're invited!</div><div class="inv-meta">Room <b>${inviteRoom}</b>. Enter your name to join.</div>`;
    $('nameGo').textContent = editing ? 'Save' : inv ? 'Join the game' : "Let's play";
    document.querySelector('#nameStep .how').classList.toggle('hidden', editing);
    setTimeout(() => $('nameInput').focus(), 50);
  }
  function showMenu() {
    $('nameStep').classList.add('hidden');
    $('menu').classList.remove('hidden');
    $('helloName').textContent = $('nameInput').value.trim();
    updateInviteCard();
  }
  function updateInviteCard() {
    const card = $('inviteCard');
    card.classList.toggle('hidden', !inviteRoom);
    if (!inviteRoom) return;
    const r = lastRooms.find(x => x.code === inviteRoom);
    $('inviteInfo').textContent = r
      ? `${r.host ? r.host + "'s room" : 'Room ' + r.code} · ${r.players} playing` + (r.phase === 'playing' ? ' · in a round (you’ll watch, then get dealt in)' : '')
      : `Room ${inviteRoom}`;
  }
  function saveName() {
    const n = $('nameInput').value.trim();
    if (!n) { $('nameInput').focus(); toast('Type your name first'); return false; }
    store.set(NAME_KEY, n);
    myName = n;
    hello();
    return true;
  }
  $('nameGo').onclick = () => {
    if (!saveName()) return;
    if ($('nameGo').textContent === 'Join the game' && inviteRoom) return connect(inviteRoom, { create: false });
    showMenu();
  };
  $('nameInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('nameGo').click(); });
  $('editName').onclick = () => showNameStep(true);
  $('inviteJoin').onclick = () => { if (!needName()) connect(inviteRoom, { create: false }); };
  function needName() {
    const n = $('nameInput').value.trim();
    if (!n) { showNameStep(); toast('Type your name first'); return true; }
    store.set(NAME_KEY, n);
    return false;
  }
  $('createBtn').onclick = () => {
    if (needName()) return;
    createTries = 0;
    session = null;
    connect(newCode(), { create: true, game: tabGame() });
  };
  function joinFromInput() {
    if (needName()) return;
    const code = $('codeInput').value.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(code)) return toast('Room codes are 4 letters/numbers');
    connect(code, { create: false });
  }
  $('joinBtn').onclick = joinFromInput;
  $('codeInput').addEventListener('keydown', e => e.key === 'Enter' && joinFromInput());

  // ── Share / copy the link ──────────────────────────────
  function shareInfo() {
    if (room && (inRoom() || wantOpen)) {
      return { url: roomLink(room), title: `Join my ${CFG.name} game`, text: `Join my ${CFG.name} game! Room ${room}` };
    }
    return { url: `${location.origin}/${ONLY && !HOST_ONLY ? ONLY : ''}`, title: CFG.name, text: `Come play ${CFG.name} with me!` };
  }
  async function copyLink() {
    const { url } = shareInfo();
    try { await navigator.clipboard.writeText(url); toast('Link copied'); return; } catch {}
    try { // older browsers
      const t = document.createElement('textarea');
      t.value = url; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.append(t); t.select(); document.execCommand('copy'); t.remove();
      toast('Link copied');
    } catch { prompt('Copy this link', url); }
  }
  async function nativeShare() {
    const info = shareInfo();
    if (!navigator.share) return false;
    try { await navigator.share(info); } catch (e) { if (e.name !== 'AbortError') return false; }
    return true;
  }
  function openShare() {
    const info = shareInfo();
    $('shareTitle').textContent = info.title;
    $('shareUrl').textContent = info.url;
    $('shareNative').classList.toggle('hidden', !navigator.share);
    $('shareWa').href = `https://wa.me/?text=${encodeURIComponent(`${info.text} ${info.url}`)}`;
    $('shareModal').classList.remove('hidden');
  }
  $('shareTopBtn').onclick = openShare;
  $('shareNative').onclick = async () => { if (await nativeShare()) $('shareModal').classList.add('hidden'); };
  $('shareCopy').onclick = async () => { await copyLink(); $('shareModal').classList.add('hidden'); };
  $('shareWa').onclick = () => $('shareModal').classList.add('hidden');
  $('closeShare').onclick = () => $('shareModal').classList.add('hidden');
  $('shareBtn').onclick = async () => { if (!(await nativeShare())) openShare(); };
  $('copyBtn').onclick = copyLink;
  $('stackingInput').onchange = e => send({ t: 'settings', stacking: e.target.checked });
  $('wd4FxInput').onchange = e => send({ t: 'settings', wd4Fx: e.target.checked });
  $('privateInput').onchange = e => send({ t: 'settings', private: e.target.checked });
  $('reactionsInput').onchange = e => send({ t: 'settings', reactions: e.target.checked });
  // left-handed layout (saved on this phone)
  const applyLefty = on => document.body.classList.toggle('lefty', on);
  $('leftyInput').checked = !!store.get('cardgame-lefty');
  applyLefty($('leftyInput').checked);
  $('leftyInput').onchange = e => { store.set('cardgame-lefty', e.target.checked); applyLefty(e.target.checked); };
  $('handSizeInput').onchange = e => send({ t: 'settings', handSize: Number(e.target.value) });
  $('startBtn').onclick = () => send({ t: 'start' });
  $('botLevelInput').onchange = e => send({ t: 'settings', botLevel: e.target.value });
  $('turnTimeInput').onchange = e => send({ t: 'settings', turnTime: Number(e.target.value) });
  $('roundTimeInput').onchange = e => send({ t: 'settings', roundTime: Number(e.target.value) });
  $('addBotBtn').onclick = () => send({ t: 'addbot' });
  $('addBotEndBtn').onclick = () => send({ t: 'addbot' });
  $('nextRoundBtn').onclick = () => send({ t: 'start' });
  $('nextRoundBarBtn').onclick = () => send({ t: 'start' });
  $('closeEnd').onclick = () => { endClosedRound = S?.round ?? null; $('endOverlay').classList.add('hidden'); if (S) render(S); };
  $('scoresBtn').onclick = () => { endClosedRound = null; if (S) render(S); };
  $('drawPile').onclick = () => send({ t: 'draw' });
  $('drawBtn').onclick = () => send({ t: 'draw' });
  $('catchBtn').onclick = () => { if (S?.vulnerable) send({ t: 'catch', target: S.vulnerable }); };
  $('passBtn').onclick = () => send({ t: 'pass' });
  $('callBtn').onclick = () => send({ t: 'ondu' });
  $('skipTurnBtn').onclick = () => send({ t: 'skipturn' });
  $('leaveBtn').onclick = () => {
    if (solo) { if (confirm('Quit this game?')) goHome(); return; }
    if (!confirm(S?.game === 'ludo' ? 'Leave this room? Your tokens come off the board.' : S?.game === 'poker' ? 'Leave this table? Your cards are folded.' : S?.game === 'carrom' ? 'Leave this room? The board ends for everyone.' : S?.game === 'vyanjan' ? 'Leave this class room? Your score in this quiz goes.' : S?.game === 'geechu' ? 'Leave this room? Your points in this game go.' : S?.game === 'cricket' ? 'Leave this match? Your side plays on without you.' : 'Leave this room? Your cards go back in the deck.')) return;
    leaving = true;
    if (ws?.readyState === 1) return send({ t: 'leave' });
    // Not connected right now (the phone was asleep, or the app has just been reopened). Going home quietly here
    // used to leave the seat behind in the room, and the next join got a second seat ("Vinay 2").
    // Instead: reconnect, tell the room, then go home. If the room cannot be reached in a few seconds, go home anyway.
    pendingLeave = true;
    toast('Leaving…');
    connect(room, { create: false });
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(() => { if (pendingLeave) { pendingLeave = false; goHome('You left the room'); leaving = false; } }, 5000);
  };
  document.querySelectorAll('#colorPicker [data-color]').forEach(b => {
    b.onclick = () => {
      $('colorPicker').classList.add('hidden');
      if (pendingWild !== null) send({ t: 'play', cardId: pendingWild, color: b.dataset.color });
      pendingWild = null;
    };
  });
  $('cancelPick').onclick = () => { pendingWild = null; $('colorPicker').classList.add('hidden'); };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && wantOpen && ws?.readyState !== 1) connect(room, { create: false });
  });

  myName = $('nameInput').value.trim();
  openLobby();

  // ── Play vs computer: the whole game runs here on the phone ──
  let solo = null; // { G, s, me, timer }
  function soloRender() {
    render(solo.G.viewFor(solo.s, solo.me, new Set([solo.me])));
    // my turn clock
    clearTimeout(solo.tt);
    // whichever comes first: my turn's deadline or the round's time limit
    const d = Math.min(solo.s.deadline || Infinity, solo.s.roundEndsAt || Infinity);
    if (d !== Infinity) solo.tt = setTimeout(() => {
      if (solo && (solo.G.roundTimeUp(solo.s) || solo.G.timeoutMove(solo.s))) { soloRender(); soloKick(); }
    }, Math.max(0, d - Date.now()) + 30);
  }
  function soloKick() {
    if (!solo || solo.timer) return;
    const a = solo.G.nextBotAction(solo.s);
    if (!a) return;
    solo.timer = setTimeout(() => {
      if (!solo) return;
      solo.timer = null;
      const b = solo.G.nextBotAction(solo.s);
      if (b) { solo.G.handle(solo.s, b.pid, b.msg); soloRender(); }
      soloKick();
    }, a.delay);
  }
  function soloSend(obj) {
    if (obj.t === 'leave') return goHome();
    const res = solo.G.handle(solo.s, solo.me, obj);
    if (res.error) toast(res.error);
    soloRender();
    soloKick();
  }
  async function startSolo() {
    let G;
    const ruthless = currentGame === 'ruthless';
    try { G = await import(ruthless ? './shared/ruthless.js' : './shared/game.js'); }
    catch { return toast("Couldn't load the game. Check your connection and try again"); }
    const s = G.newRoom();
    s.settings.stacking = ruthless || $('soloStacking').checked;
    s.settings.handSize = Number($('soloHand').value);
    s.settings.botLevel = $('soloLevel').value;
    s.settings.turnTime = Number($('soloTime').value);
    s.settings.roundTime = Number($('soloRoundTime').value);
    s.settings.wd4Fx = !ruthless && !!FX.enabled && $('soloWd4Fx').checked;
    s.settings.reactions = $('soloReactions').checked;
    const me = G.addPlayer(s, $('nameInput').value.trim() || 'You');
    for (let i = 0; i < Number($('soloCount').value); i++) G.addPlayer(s, G.botName(s), { bot: true, level: s.settings.botLevel });
    G.handle(s, me.id, { t: 'start' });
    solo = { G, s, me: me.id, timer: null };
    S = null; lastSeq = 0; prevTurn = null;
    $('roomChip').textContent = 'VS COMPUTER';
    $('roomChip').classList.remove('hidden');
    $('leaveBtn').classList.remove('hidden');
    $('inviteTopBtn').classList.add('hidden');
    soloRender();
    soloKick();
  }
  $('soloBtn').onclick = () => {
    if (needName()) return;
    if (currentGame === 'poker') return window.KOPoker.soloOpen();
    if (currentGame === 'carrom') return window.KOCarrom.soloOpen();
    if (currentGame === 'cricket') return window.KOCricket.soloOpen();
    // the same set-up serves Ondu Ruthless, without the two options that do not apply there
    for (const id of ['soloStacking', 'soloWd4Fx']) $(id).closest('label')?.classList.toggle('solo-na', currentGame === 'ruthless');
    $(currentGame === 'ludo' ? 'ludoSoloModal' : 'soloModal').classList.remove('hidden');
  };
  $('soloCancel').onclick = () => $('soloModal').classList.add('hidden');
  $('soloStart').onclick = () => { $('soloModal').classList.add('hidden'); startSolo(); };

  // ── Install as an app ────────────────────────────────────
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
  const standalone = window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
  const isiOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    installEvt = e;
    if (!standalone) $('installBtn').classList.remove('hidden');
  });
  window.addEventListener('appinstalled', () => { $('installBtn').classList.add('hidden'); toast('Installed! Open it from your home screen'); });
  if (isiOS && !standalone) $('installBtn').classList.remove('hidden');
  $('installBtn').onclick = async () => {
    if (installEvt) {
      installEvt.prompt();
      const r = await installEvt.userChoice.catch(() => null);
      if (r?.outcome === 'accepted') $('installBtn').classList.add('hidden');
      installEvt = null;
    } else if (isiOS) {
      $('iosInstall').classList.remove('hidden');
    } else {
      toast("Use your browser menu (⋮) and choose 'Install app' or 'Add to Home screen'");
    }
  };
  $('closeIos').onclick = () => $('iosInstall').classList.add('hidden');

  // ── Ondu Ruthless: the card guide ──
  function showRuthlessRules() {
    const ul = $('ruthlessCards');
    if (!ul.children.length) for (const [c, v, text] of [
      ['r', 'd4', 'Draw 4. Like +2 but bigger.'], ['w', 'wd6', 'Wild +6: pick the colour, the next player picks up 6.'], ['w', 'wd10', 'Wild +10: the biggest hit in the deck.'],
      ['w', 'wrd4', 'Wild Reverse +4: play turns round and the player now next picks up 4.'], ['g', 'skipall', 'Skip All: everyone else misses a turn. You go again.'],
      ['b', 'dump', 'Dump: every card of this colour leaves your hand with it.'], ['w', 'roul', 'Roulette: you name a colour. The next player draws until that colour turns up, and misses the turn.'],
      ['y', '7', 'Seven: swap hands with a player you choose.'], ['y', '0', 'Zero: everyone passes their hand to the next player.'],
    ]) { const li = el('li'); li.append(makeCard({ c, v }), el('span', '', text)); ul.append(li); }
    $('ruthlessRules').classList.remove('hidden');
  }
  document.querySelectorAll('.ruthless-rules-btn').forEach(b => { b.onclick = showRuthlessRules; });
  $('ruthlessRulesClose').onclick = () => $('ruthlessRules').classList.add('hidden');
  $('swapCancel').onclick = () => $('swapPicker').classList.add('hidden');

  // ── The phone's Back button ──
  // The app is one page, so without this Back has nowhere to go and closes the app.
  // While anything is open (a pop-up, chat, a lesson, a room) one extra history entry is kept; Back lands on it and
  // we undo one step: close the pop-up, go back to the home screen, or ask before leaving a room. On the plain home
  // screen there is no extra entry, so Back closes the app as usual.
  let backGuard = false, backSkip = 0;
  const openOverlay = () => [...document.querySelectorAll('.overlay:not(.hidden)')].pop() || null;
  const onScreen = id => !$(id).classList.contains('hidden');
  const backDeep = () => !onScreen('home') || !!openOverlay() || chatOpen || onScreen('reactTray') || onScreen('brewing');
  function backSync() {
    const deep = backDeep();
    if (deep && !backGuard) { backGuard = true; try { history.pushState({ ko: 1 }, ''); } catch { backGuard = false; } }
    else if (!deep && backGuard) { backGuard = false; backSkip++; try { history.back(); } catch { backSkip--; } } // went home by a button: drop the entry
  }
  function backStep() { // one step back, nearest thing first
    const ov = openOverlay();
    if (onScreen('reactTray')) return $('reactTray').classList.add('hidden');
    if (ov) {
      if (ov.id === 'endOverlay') return $('closeEnd').click();
      if (ov.id === 'pkEndOverlay') return $('pkEndClose').click();
      if (ov.id === 'kickConfirm') return closeKick();
      if (ov.id === 'inviteModal') return $('declineInvite').click();
      if (ov.id === 'colorPicker') pendingWild = null;
      return ov.classList.add('hidden');
    }
    if (chatOpen) return setChatOpen(false);
    if (onScreen('pkAdvice')) return $('pkAdvice').classList.add('hidden');
    if (onScreen('school')) return $('scBack').click();
    if (onScreen('vyanjan')) return $('vyBack').click();
    if (!onScreen('home')) return $('leaveBtn').click(); // in a room or a game: asks first, and stays if the answer is no
    if (onScreen('brewing')) return selectGame(GAMES[0].id);
  }
  window.addEventListener('popstate', () => {
    if (backSkip > 0) { backSkip--; return; }
    if (!backGuard) return;
    backGuard = false;
    try { backStep(); } catch {}
    setTimeout(backSync, 0);
  });
  let backQueued = false;
  new MutationObserver(() => { if (backQueued) return; backQueued = true; setTimeout(() => { backQueued = false; backSync(); }, 50); })
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

  // ── Poker School (poker.js): what it needs from this file ──
  const bridge = {
    el, store, toast, toastLong, show, send, placeChatTab, askKick,
    getS: () => S,
    isSolo: () => !!solo,
    name: () => $('nameInput').value.trim(),
    // the shared small-buttons row under a table: reactions, mute, skip, info text, mic
    sideRow(s, info, mine) {
      if (mine?.idleOut && !wasIdleOut) toastLong('You have missed 5 turns in a row. Play your next turn, or the others can remove you.');
      wasIdleOut = !!mine?.idleOut;
      if (kickTarget && !s.players.some(p => p.id === kickTarget && p.idleOut)) closeKick();
      $('myInfo').textContent = info;
      $('micBtn').classList.toggle('hidden', !!solo);
      $('muteBtn').classList.toggle('hidden', !!solo);
      $('reactBtn').classList.toggle('hidden', !s.settings.reactions);
      if (!s.settings.reactions) $('reactTray').classList.add('hidden');
      $('scoresBtn').classList.add('hidden');
      updateMicEnable();
      const turnPlayer = s.players.find(p => p.id === s.turnId);
      $('skipTurnBtn').classList.toggle('hidden', !(s.hostId === s.you && s.phase === 'playing' && turnPlayer && !turnPlayer.online && turnPlayer.id !== s.you));
    },
    // a game against the computer that runs on this phone (engine G, room s, my player id)
    startSolo(G, s, me) {
      solo = { G, s, me, timer: null };
      S = null; lastSeq = 0; prevTurn = null;
      $('roomChip').textContent = 'VS COMPUTER';
      $('roomChip').classList.remove('hidden');
      $('leaveBtn').classList.remove('hidden');
      $('inviteTopBtn').classList.add('hidden');
      soloRender();
      soloKick();
    },
  };
  window.KOPoker?.init(bridge);
  window.KOCarrom?.init(bridge);
  window.KOVyanjan?.init(bridge);
  window.KOGeechu?.init(bridge);
  window.KOCricket?.init(bridge);
  if (currentGame === 'vyanjan') window.KOVyanjan?.onTab('vyanjan');
  if (currentGame === 'poker') window.KOPoker?.onTab('poker');

  // ── Start: rejoin a saved game or prefill a shared link ──
  const urlRoom = (new URLSearchParams(location.search).get('room') || '').toUpperCase();
  if (urlRoom) $('codeInput').value = urlRoom;
  if (session && (!urlRoom || urlRoom === session.room)) {
    inviteRoom = '';
    connect(session.room, { create: false });
  } else {
    if (session) { session = null; store.del(SESSION_KEY); }
    show('home');
    if ($('nameInput').value.trim()) showMenu(); else showNameStep();
  }
})();
