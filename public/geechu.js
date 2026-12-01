// Geechu: draw and guess. The rules (turns, words, hints, points) are in shared/geechu.js and run on the room server.
// This file is the screen: the paper you draw on, the pens, the guess box and the scores. app.js calls
// window.KOGeechu.init(bridge) once, then lobby / render / tick / reset / onInk at the same points as the other games.
//
// The drawing: every stroke is a list of points on a 1000 x 750 sheet. The drawer's phone sends new points a few
// times a second (message 'ink'); the room server passes them on and keeps nothing. A phone that arrives in the
// middle of a turn asks for the picture so far, and the drawer's phone sends it.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let KO = null, el = null;
  const SHEET_W = 1000, SHEET_H = 750;
  // pen colours (1 is the paper colour: the eraser) and widths on the 1000-wide sheet (the last is the eraser's)
  const COLOURS = ['#15151a', '#ffffff', '#e5484d', '#ff8a1f', '#f2b705', '#2f9e5b', '#1f7ae0', '#8e4ec6', '#8b5a2b'];
  const NAMES = ['Black', 'Eraser', 'Red', 'Orange', 'Yellow', 'Green', 'Blue', 'Purple', 'Brown'];
  const WIDTHS = [7, 15, 32, 64];
  const MAX_STROKES = 500, MAX_VALUES = 1400; // a very long line carries on as a new stroke
  const PACK_NAMES = { mix: 'everyday + Indian words', en: 'everyday English words', in: 'Indian flavour words', own: "the host's own words", kn: 'Kannada words (pick 1 of 4)', hi: 'Hindi words (pick 1 of 4)' };

  let D = null; // this turn's drawing: { turn, strokes: [{ id, c, w, p }], cur, pend, nextId }
  let T = null; // what the clock needs: { endsAt, total, stage }
  let pen = { c: 0, w: 1, erase: false };
  let lastFeed = 0, asked = -1, built = false, resync = false;

  // ── the paper ──
  function canvas() { return $('gcCanvas'); }
  function fitCanvas() {
    const cv = canvas(), box = $('gcPaper');
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; redraw(); }
    return true;
  }
  function ink(g, st, from = 0) { // draw a stroke, or just its points from index `from` on (pairs)
    const k = canvas().width / SHEET_W, p = st.p;
    if (p.length < 2) return;
    g.strokeStyle = g.fillStyle = COLOURS[st.c] || COLOURS[0];
    g.lineWidth = Math.max(1, (WIDTHS[st.w] || WIDTHS[1]) * k);
    g.lineCap = g.lineJoin = 'round';
    const a = Math.max(0, from - 2);
    g.beginPath();
    g.moveTo(p[a] * k, p[a + 1] * k);
    if (p.length - a === 2) g.lineTo(p[a] * k + 0.01, p[a + 1] * k); // a dot
    for (let i = a + 2; i < p.length; i += 2) g.lineTo(p[i] * k, p[i + 1] * k);
    g.stroke();
  }
  function redraw() {
    const cv = canvas(), g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
    if (D) for (const st of D.strokes) ink(g, st);
  }
  function newDrawing(turn) { D = { turn, strokes: [], cur: null, pend: 0, nextId: 1 }; redraw(); }

  // ── drawing with a finger (the drawer only) ──
  const drawingNow = () => { const s = KO.getS(); return !!(s && D && s.phase === 'playing' && s.turn?.stage === 'draw' && s.turn.drawerId === s.you && s.turn.no === D.turn); };
  function point(e) {
    const r = canvas().getBoundingClientRect();
    return [Math.max(0, Math.min(SHEET_W, Math.round(((e.clientX - r.left) / r.width) * SHEET_W))), Math.max(0, Math.min(SHEET_H, Math.round(((e.clientY - r.top) / r.height) * SHEET_H)))];
  }
  function begin(x, y) {
    if (D.strokes.length >= MAX_STROKES) { KO.toast('The paper is full: undo or clear to draw more'); return false; }
    D.cur = { id: D.nextId++, c: pen.erase ? 1 : pen.c, w: pen.erase ? 3 : pen.w, p: [x, y] };
    D.pend = 0;
    D.strokes.push(D.cur);
    ink(canvas().getContext('2d'), D.cur);
    return true;
  }
  function down(e) {
    if (!drawingNow() || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    try { canvas().setPointerCapture(e.pointerId); } catch {}
    const [x, y] = point(e);
    if (begin(x, y)) flushSoon();
  }
  function move(e) {
    if (!D?.cur || !drawingNow()) return;
    e.preventDefault();
    for (const ev of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) {
      const [x, y] = point(ev), p = D.cur.p, n = p.length;
      if (Math.abs(x - p[n - 2]) + Math.abs(y - p[n - 1]) < 3) continue;
      if (n >= MAX_VALUES) { flush(); if (!begin(p[n - 2], p[n - 1])) return; } // carry on as a new stroke from the same spot
      D.cur.p.push(x, y);
      ink(canvas().getContext('2d'), D.cur, D.cur.p.length - 2);
    }
    flushSoon();
  }
  function up() { if (D?.cur) { flush(); D.cur = null; } }
  let flushTimer = null;
  function flushSoon() { if (!flushTimer) flushTimer = setTimeout(flush, 50); }
  function flush() {
    clearTimeout(flushTimer); flushTimer = null;
    const st = D?.cur;
    if (!st || D.pend >= st.p.length) return;
    KO.send({ t: 'ink', k: 's', n: D.turn, id: st.id, c: st.c, w: st.w, p: st.p.slice(D.pend) });
    D.pend = st.p.length;
  }
  function undo() { if (!drawingNow() || !D.strokes.length) return; up(); D.strokes.pop(); redraw(); KO.send({ t: 'ink', k: 'u', n: D.turn }); }
  function clearAll() { if (!drawingNow() || !D.strokes.length) return; up(); D.strokes = []; redraw(); KO.send({ t: 'ink', k: 'c', n: D.turn }); }
  // someone arrived mid-turn: send them the picture so far, a batch of strokes at a time
  function sendAll(to) {
    if (!drawingNow()) return;
    flush();
    let list = [], size = 0, first = true;
    const push = () => { KO.send({ t: 'ink', k: 'b', n: D.turn, to, first, list }); first = false; list = []; size = 0; };
    for (const st of D.strokes) {
      for (let i = 0; i < st.p.length; i += 600) {
        const p = st.p.slice(Math.max(0, i - 2), i + 600); // (each piece starts on the last point of the one before)
        if (size + p.length > 900 && list.length) push();
        list.push({ id: st.id, c: st.c, w: st.w, p }); size += p.length + 8;
      }
    }
    push(); // (also when there is nothing yet: it tells them the paper is blank)
  }

  // ── what the other phones do with it ──
  function onInk(m) {
    const s = KO.getS();
    if (!s || s.game !== 'geechu' || !s.turn) return;
    if (m.k === 'ask') return m.n === D?.turn ? sendAll(m.from) : undefined;
    if (!D || m.n !== D.turn || s.turn.drawerId === s.you) return;
    const g = canvas().getContext('2d');
    const add = x => {
      if (!Array.isArray(x.p) || x.p.length < 2) return;
      const last = D.strokes[D.strokes.length - 1];
      if (last && last.id === x.id) { const from = last.p.length; last.p.push(...x.p); ink(g, last, from); }
      else if (D.strokes.length < MAX_STROKES + 100) { const st = { id: x.id, c: x.c, w: x.w, p: x.p.slice() }; D.strokes.push(st); ink(g, st); }
    };
    if (m.k === 's') add(m);
    else if (m.k === 'u') { D.strokes.pop(); redraw(); }
    else if (m.k === 'c') { D.strokes = []; redraw(); }
    else if (m.k === 'b') { if (m.first) { D.strokes = []; redraw(); } for (const x of m.list || []) add(x); }
  }

  // ── the pens ──
  function buildTools() {
    if (built) return; built = true;
    const cols = $('gcColours'), tools = $('gcPens');
    for (const c of [0, 2, 3, 4, 5, 6, 7, 8]) {
      const b = el('button', 'gc-col'); b.type = 'button'; b.dataset.c = String(c); b.style.setProperty('--c', COLOURS[c]); b.setAttribute('aria-label', NAMES[c]);
      b.onclick = () => { pen.c = c; pen.erase = false; penUi(); };
      cols.append(b);
    }
    for (const w of [0, 1, 2]) {
      const b = el('button', 'gc-size'); b.type = 'button'; b.dataset.w = String(w); b.setAttribute('aria-label', ['Thin pen', 'Medium pen', 'Thick pen'][w]);
      b.append(el('i')); b.onclick = () => { pen.w = w; pen.erase = false; penUi(); };
      tools.append(b);
    }
    const mk = (id, text, label, fn) => { const b = el('button', 'gc-tool', text); b.type = 'button'; b.id = id; b.setAttribute('aria-label', label); b.onclick = fn; tools.append(b); return b; };
    mk('gcErase', '🧽', 'Eraser', () => { pen.erase = !pen.erase; penUi(); });
    mk('gcUndo', '↶', 'Undo the last line', undo);
    mk('gcClear', '🗑', 'Clear the paper', () => { if (D?.strokes.length && confirm('Clear the whole drawing?')) clearAll(); });
    penUi();
  }
  function penUi() {
    document.querySelectorAll('#gcColours .gc-col').forEach(b => b.classList.toggle('on', !pen.erase && Number(b.dataset.c) === pen.c));
    document.querySelectorAll('#gcPens .gc-size').forEach(b => { b.classList.toggle('on', !pen.erase && Number(b.dataset.w) === pen.w); b.style.setProperty('--c', COLOURS[pen.c]); });
    $('gcErase')?.classList.toggle('on', pen.erase);
  }

  // ── waiting room ──
  function lobby(s, isHost) {
    const st = s.settings;
    $('gcRoundsInput').value = String(st.rounds);
    $('gcTimeInput').value = String(st.drawTime);
    $('gcPackInput').value = st.pack;
    $('privateInput').checked = !!st.private;
    $('reactionsInput').checked = !!st.reactions;
    const own = st.pack === 'own';
    $('gcOwnBox').classList.toggle('hidden', !own);
    const ta = $('gcWordsInput');
    if (own && isHost && document.activeElement !== ta && Array.isArray(st.words)) ta.value = st.words.join('\n');
    $('gcOwnCount').textContent = own ? `${st.wordCount} word${st.wordCount === 1 ? '' : 's'} saved${st.wordCount < 5 ? ' (at least 5 needed)' : ''}` : '';
    $('guestSettings').textContent = isHost ? '' : `${st.rounds} rounds · ${st.drawTime} s to draw · ${PACK_NAMES[st.pack] || ''}${own ? ` (${st.wordCount})` : ''}` +
      (st.reactions ? ' · 😄 reactions on' : '') + (st.private ? ' · 🔒 private room' : '');
    const n = s.players.length, short = own && st.wordCount < 5;
    $('startBtn').classList.toggle('hidden', !isHost);
    $('startBtn').disabled = n < 2 || short;
    $('startBtn').textContent = n < 2 ? 'Waiting for players… (2 to 8)' : short ? 'Add at least 5 words to start' : `Start Geechu (${n} players)`;
    $('waitHost').classList.toggle('hidden', isHost);
  }

  // ── the game screen ──
  const spaced = mask => [...mask].map(ch => (ch === ' ' ? ' ' : ch)).join(' ');
  function render(s, fresh, firstState) {
    buildTools();
    KO.show('geechu');
    const t = s.turn, me = s.players.find(p => p.id === s.you);
    const playing = s.phase === 'playing' && !!t;
    const drawer = playing && t.drawerId === s.you;
    const at = s._at ?? (s._at = Date.now());
    T = playing && s.deadlineIn != null ? { endsAt: at + s.deadlineIn, total: s.totalMs || 1, stage: t.stage } : null;
    const scr = $('geechu');
    scr.classList.toggle('gc-drawer', drawer && t.stage === 'draw');

    // the paper belongs to one turn: a new turn starts with a clean sheet
    if (playing && (!D || D.turn !== t.no)) { newDrawing(t.no); asked = -1; lastFeed = 0; }
    if (!playing) { if (D) { D = null; } }
    requestAnimationFrame(() => { if (fitCanvas() && !D) redraw(); });
    if (playing && t.stage === 'draw') {
      if (drawer) {
        // came back after a refresh: everyone starts from my blank sheet. Came back after a lost connection: send the picture again
        if (firstState && !D.strokes.length) KO.send({ t: 'ink', k: 'c', n: t.no });
        else if (resync) sendAll();
      }
      // arrived (or came back) part-way through: ask the drawer's phone for the picture so far
      else if (resync || (asked !== t.no && (firstState || s.totalMs - s.deadlineIn > 1500))) { asked = t.no; KO.send({ t: 'ink', k: 'ask' }); }
      else asked = t.no;
    }

    resync = false;

    // top line: round, the word (or its blanks), the clock
    $('gcRound').textContent = playing ? `Round ${t.round}/${t.rounds}` : s.phase === 'ended' ? 'Game over' : '';
    const word = $('gcWord');
    word.className = 'gc-word';
    let wtext = '';
    if (playing && t.stage === 'pick') wtext = drawer ? 'Choose a word to draw' : `✏️ ${t.drawer} is choosing a word…`;
    else if (playing && t.stage === 'draw') {
      if (t.word) { wtext = (drawer ? 'Draw: ' : '✅ ') + t.word + (t.g ? ` (${t.g})` : ''); word.classList.add('known'); }
      else if (t.mask) { wtext = spaced(t.mask); word.classList.add('mask'); word.setAttribute('aria-label', `${[...t.mask].filter(c => c !== ' ').length} letters`); }
      else wtext = t.mode === 'pick' ? `What is ${t.drawer} drawing?` : 'Guess the word';
    } else if (playing && t.stage === 'show') { wtext = `It was: ${t.last.w}${t.last.g ? ` (${t.last.g})` : ''}`; word.classList.add('known'); }
    word.textContent = wtext;
    if (playing && t.stage === 'draw' && t.mask) $('gcLen').textContent = String([...t.mask].filter(c => c !== ' ').length); else $('gcLen').textContent = '';

    // the sheet's cover: word choice, waiting, the answer, the final scores
    const over = $('gcOver');
    over.replaceChildren();
    let cover = false;
    if (playing && t.stage === 'pick') {
      cover = true;
      if (drawer) {
        over.append(el('p', 'gc-over-h', 'Your turn to draw. Pick a word:'));
        const row = el('div', 'gc-choices');
        (t.choices || []).forEach((c, i) => { const b = el('button', 'gc-choice'); b.type = 'button'; b.append(el('b', '', c.w)); if (c.g) b.append(el('span', '', c.g)); b.onclick = () => KO.send({ t: 'word', i }); row.append(b); });
        over.append(row);
      } else over.append(el('p', 'gc-over-h', `✏️ ${t.drawer} is choosing a word…`), el('p', 'muted small-text', 'Get ready to guess'));
    } else if (playing && t.stage === 'show') {
      cover = true;
      const L = t.last;
      over.append(el('p', 'muted small-text', 'The word was'), el('p', 'gc-answer', L.w + (L.g ? ` (${L.g})` : '')), el('p', 'muted small-text', L.of ? `${L.right} of ${L.of} got it` : ''));
      over.append(gains(s, L));
      over.classList.add('see');
    } else if (s.phase === 'ended') {
      cover = true;
      const R = s.lastRound?.ranking || [];
      over.append(el('p', 'gc-answer', R.length ? `🏆 ${R[0].name} wins!` : 'Game over'));
      const ol = el('ol', 'gc-rank');
      R.forEach((p, i) => { const li = el('li', p.id === s.you ? 'me' : ''); li.append(el('span', '', `${i + 1}. ${p.name}${p.id === s.you ? ' (you)' : ''}`), el('b', '', String(p.score))); ol.append(li); });
      over.append(ol);
    }
    if (!(playing && t.stage === 'show')) over.classList.remove('see');
    over.classList.toggle('hidden', !cover);

    // players: who is drawing, who has got it, the scores
    const strip = $('gcPlayers');
    strip.replaceChildren(...s.players.map(p => {
      const c = el('span', 'gc-p' + (p.drawing ? ' drawing' : '') + (p.got ? ' got' : '') + (p.missed ? ' missed' : '') + (p.id === s.you ? ' me' : '') + (p.online ? '' : ' away'));
      c.append(el('i', '', p.drawing ? '✏️' : p.got ? '✅' : p.missed ? '❌' : ''), el('span', '', p.name), el('b', '', String(p.score)));
      return c;
    }));
    strip.dataset.n = String(Math.min(4, s.players.length));

    // the guesses so far
    const feed = $('gcFeed');
    const items = playing ? t.feed.slice(-3) : [];
    feed.replaceChildren(...items.map(f => {
      const row = el('div', 'gc-f' + (f.ok ? ' ok' : f.miss ? ' miss' : '') + (f.close ? ' close' : ''));
      if (f.ok) row.textContent = `✅ ${f.p} got it!`;
      else if (f.miss) row.textContent = `❌ ${f.p} picked the wrong word`;
      else { row.append(el('b', '', f.p + ': '), document.createTextNode(f.text + (f.close ? '  · so close!' : ''))); }
      return row;
    }));
    if (playing) {
      const newest = t.feed[t.feed.length - 1];
      if (!firstState && newest && newest.n > lastFeed && newest.close) KO.toast('So close!');
      if (newest) lastFeed = Math.max(lastFeed, newest.n);
    }

    // bottom: pens for the drawer, a guess box or four words for everyone else
    const guessing = playing && t.stage === 'draw' && !drawer && !!me && t.gotIt == null;
    const typing = guessing && t.mode === 'type', picking = guessing && t.mode === 'pick';
    $('gcTools').classList.toggle('hidden', !(drawer && t.stage === 'draw'));
    $('gcForm').classList.toggle('hidden', !typing);
    if (!typing && document.activeElement === $('gcInput')) $('gcInput').blur();
    const opts = $('gcOpts');
    opts.classList.toggle('hidden', !picking);
    if (picking) {
      const key = t.no + ':' + (t.picked ?? '');
      if (opts.dataset.key !== key) {
        opts.dataset.key = key;
        opts.replaceChildren(...t.opts.map((w, i) => { const b = el('button', 'gc-opt' + (t.picked === i ? ' wrong' : ''), w); b.type = 'button'; b.disabled = t.picked != null; b.onclick = () => { opts.querySelectorAll('button').forEach(x => (x.disabled = true)); KO.send({ t: 'guess', o: i }); }; return b; }));
      }
    } else opts.dataset.key = '';
    const note = $('gcNote');
    let ntext = '';
    if (s.phase === 'ended') ntext = s.hostId === s.you ? '' : 'Waiting for the host to start the next game…';
    else if (!me) ntext = '👀 You are watching. You join at the next turn.';
    else if (playing && t.stage === 'draw' && !drawer && t.gotIt != null) ntext = `✅ You got it! +${t.gotIt} points`;
    else if (picking && t.picked != null) ntext = '❌ Not that one. One pick each turn.';
    else if (playing && t.stage === 'pick' && !drawer) ntext = 'Watch the paper: the drawing starts in a moment';
    else if (playing && t.stage === 'show') ntext = 'Next turn in a moment…';
    note.textContent = ntext;
    note.classList.toggle('hidden', !ntext);
    $('gcAgain').classList.toggle('hidden', !(s.phase === 'ended' && s.hostId === s.you));

    const w = $('gcWatchers');
    w.classList.toggle('hidden', !s.spectators.length);
    w.textContent = s.spectators.length ? `👀 Joining next turn: ${s.spectators.map(p => p.name + (p.id === s.you ? ' (you)' : '')).join(', ')}` : '';
    KO.sideRow(s, me ? `You: ${me.score} pts` : '', me);
    tick();
    fitKeyboard();
    KO.placeChatTab();
  }
  function gains(s, L) {
    const ol = el('ol', 'gc-rank');
    const rows = s.players.map(p => ({ p, g: L.gains[p.id] })).filter(x => x.g != null || x.p.id === L.drawerId).sort((a, b) => (b.g || 0) - (a.g || 0));
    for (const { p, g } of rows) { const li = el('li', p.id === s.you ? 'me' : ''); li.append(el('span', '', (p.id === L.drawerId ? '✏️ ' : '') + p.name), el('b', '', '+' + (g || 0))); ol.append(li); }
    return ol;
  }
  function tick() {
    const bar = $('gcTimer'), clock = $('gcClock');
    if (!T || $('geechu').classList.contains('hidden')) { bar.classList.remove('on'); clock.textContent = ''; return; }
    const left = Math.max(0, T.endsAt - Date.now());
    bar.classList.add('on');
    bar.firstElementChild.style.width = `${Math.min(100, (left / T.total) * 100)}%`;
    bar.classList.toggle('hurry', T.stage === 'draw' && left < 10000);
    bar.classList.toggle('showing', T.stage === 'show');
    clock.textContent = T.stage === 'show' ? '' : `⏱ ${Math.ceil(left / 1000)}`;
  }
  function reset() { D = null; T = null; asked = -1; lastFeed = 0; resync = false; $('geechu')?.classList.remove('gc-kb'); }

  // While the guess box has the keyboard up, the screen shrinks to the part the keyboard leaves free:
  // the word, the paper and the guess box stay in view; the scores and small buttons step aside.
  function fitKeyboard() {
    const scr = $('geechu'), vv = window.visualViewport;
    const typing = document.activeElement === $('gcInput') && !scr.classList.contains('hidden');
    const up = typing && vv && vv.height < window.innerHeight - 120;
    scr.classList.toggle('gc-kb', !!up);
    if (up) { scr.style.top = `${vv.offsetTop}px`; scr.style.height = `${vv.height}px`; } else { scr.style.top = ''; scr.style.height = ''; }
    requestAnimationFrame(fitCanvas);
  }
  function guess() {
    const inp = $('gcInput'), text = inp.value.trim();
    if (!text) return;
    KO.send({ t: 'guess', text });
    inp.value = '';
    inp.focus();
  }

  function init(bridge) {
    KO = bridge; el = KO.el;
    const cv = canvas();
    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(ev, up);
    new ResizeObserver(() => fitCanvas()).observe($('gcPaper'));
    $('gcForm').addEventListener('submit', e => { e.preventDefault(); guess(); });
    // tapping Guess must not take the keyboard away
    const go = $('gcGo');
    go.addEventListener('mousedown', e => e.preventDefault());
    go.addEventListener('touchend', e => { e.preventDefault(); guess(); });
    $('gcInput').addEventListener('focus', () => setTimeout(fitKeyboard, 250));
    $('gcInput').addEventListener('blur', () => setTimeout(fitKeyboard, 100));
    window.visualViewport?.addEventListener('resize', fitKeyboard);
    window.visualViewport?.addEventListener('scroll', fitKeyboard);
    $('gcAgain').onclick = () => KO.send({ t: 'start' });
    $('gcRoundsInput').onchange = e => KO.send({ t: 'settings', rounds: Number(e.target.value) });
    $('gcTimeInput').onchange = e => KO.send({ t: 'settings', drawTime: Number(e.target.value) });
    $('gcPackInput').onchange = e => KO.send({ t: 'settings', pack: e.target.value });
    $('gcWordsInput').onchange = e => KO.send({ t: 'settings', words: e.target.value });
    $('gcWordsSave').onclick = () => KO.send({ t: 'settings', words: $('gcWordsInput').value });
  }

  window.KOGeechu = {
    init, render, lobby, tick, reset, onInk,
    onWelcome() { resync = true; },
    onTab() {},
    // test hooks
    _d: () => D,
    _stroke(points, c = 0, w = 1) { // draw a line through [x, y] pairs on the 1000 x 750 sheet, as the drawer
      if (!drawingNow()) return false;
      pen = { c, w, erase: false }; penUi();
      if (!begin(points[0][0], points[0][1])) return false;
      for (const [x, y] of points.slice(1)) { D.cur.p.push(x, y); ink(canvas().getContext('2d'), D.cur, D.cur.p.length - 2); }
      up();
      return true;
    },
    _inkAt(x, y) { const cv = canvas(), d = cv.getContext('2d').getImageData(Math.round((x / SHEET_W) * cv.width), Math.round((y / SHEET_W) * cv.width), 1, 1).data; return [d[0], d[1], d[2]]; },
    logText(e) {
      switch (e.k) {
        case 'gstart': return `Geechu started: ${e.rounds} rounds`;
        case 'gturn': return `${e.p} is drawing`;
        case 'gword': return `The word was "${e.w}": ${e.right} of ${e.of} got it`;
        case 'gend': return e.p ? `${e.p} won with ${e.score} points` : 'Game over';
        default: return '';
      }
    },
  };
})();
