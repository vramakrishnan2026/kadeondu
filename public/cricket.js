// Cricket: the screen. Rules are in shared/cricket.js (the room server uses the same file); the stadium, players,
// ball and cameras are in cricket3d.js, loaded with three.js (vendor/three.js) only when Cricket is first opened.
// app.js calls window.KOCricket.init(bridge) once, then render / lobby / tick / reset like the other games.
//
// Bowling: tap (or drag on) the pitch where the ball should land, pick the kind of ball, press Bowl.
// Batting: touch the screen as the ball reaches you. The moment your finger goes down is the swing; the way you
// swipe decides the shot: a tap drives, a swipe up lofts, a swipe down blocks, a swipe left or right aims.
// The timing is measured on this phone against its own animation of the ball, so network delay does not matter.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let KO = null, el = null, E = null, S3 = null, loading = null;
  const TYPE_LABEL = { fast: 'Fast', medium: 'Medium', slow: 'Slow', offspin: 'Off spin', legspin: 'Leg spin' };
  const LEN_LABEL = { yorker: 'Yorker', full: 'Full', good: 'Good length', short: 'Short', bouncer: 'Bouncer' };
  const LINE_LABEL = { off: 'outside off', middle: 'at the stumps', leg: 'down leg' };
  const AIM_KEY = 'ko-cricket-aim';
  let T = null; // what the screen remembers between updates
  // (the last aim and kind of ball are remembered on the phone)
  const fresh0 = () => {
    const sv = KO?.store.get(AIM_KEY) || {};
    return { ballNo: 0, contact: 0, swung: false, shownNo: 0, endClosed: -1, deadlineAt: null, bannerTimer: 0, hinted: 0, lastStage: '',
      type: TYPE_LABEL[sv.type] ? sv.type : 'medium', aim: Number.isFinite(sv.x) && Number.isFinite(sv.d) ? { x: sv.x, d: sv.d } : null };
  };

  async function load() {
    if (!loading) loading = Promise.all([import('./shared/cricket.js'), import('./cricket3d.js')]).then(([e, m]) => { E = e; return m; });
    return loading;
  }
  async function stage() {
    if (S3) return S3;
    const m = await load();
    if (!S3) {
      try { S3 = m.createStage($('ckCanvas')); }
      catch (err) { KO.toast("This phone couldn't start the 3D view"); throw err; }
      new ResizeObserver(() => S3?.resize()).observe($('ckCanvas'));
    }
    return S3;
  }
  function reset() {
    S3?.stop();
    S3?.clearBall();
    T = null;
    $('ckEnd')?.classList.add('hidden');
    $('ckBanner')?.classList.remove('on');
  }

  // ── the waiting room ──
  function lobby(s, isHost) {
    $('ckOversInput').value = String(s.settings.overs);
    $('ckWicketsInput').value = String(s.settings.wickets);
    $('privateInput').checked = !!s.settings.private;
    $('reactionsInput').checked = !!s.settings.reactions;
    $('botLevelInput').value = s.settings.botLevel || 'normal';
    $('turnTimeInput').value = String(s.settings.turnTime || 0);
    $('addBotBtn').disabled = s.players.length >= 8;
    const n = s.players.length;
    const a = s.players.filter((_, i) => i % 2 === 0), b = s.players.filter((_, i) => i % 2 === 1);
    $('ckTeams').textContent = n < 2 ? 'Sides are made when the match starts.' : `Sides: ${a.map(p => p.name).join(', ')}  v  ${b.map(p => p.name).join(', ')}`;
    $('guestSettings').textContent = isHost ? '' : `${s.settings.overs} over${s.settings.overs > 1 ? 's' : ''} a side · ${s.settings.wickets} wicket${s.settings.wickets > 1 ? 's' : ''}` +
      (s.players.some(p => p.bot) ? ` · computer: ${s.settings.botLevel || 'normal'}` : '') + ` · ${s.settings.turnTime ? s.settings.turnTime + ' s to bowl' : 'no bowling timer'}` +
      (s.settings.reactions ? ' · 😄 reactions on' : '') + (s.settings.private ? ' · 🔒 private room' : '');
    $('startBtn').classList.toggle('hidden', !isHost);
    $('startBtn').disabled = n < 2;
    $('startBtn').textContent = n < 2 ? 'Waiting for players… (or add a computer)' : n === 2 ? 'Start match (1 v 1)' : `Start match (${a.length} v ${b.length})`;
    $('waitHost').classList.toggle('hidden', isHost);
    load().catch(() => {}); // get the 3D ready while people gather
  }

  // ── the match ──
  const nameOf = (s, id) => s.players.find(p => p.id === id)?.name ?? '?';
  const oversText = b => `${Math.floor(b / 6)}.${b % 6}`;
  function render(s, fresh, firstState) {
    KO.show('cricket');
    if (!T) T = fresh0();
    if (!S3) {
      $('ckLoading').classList.remove('hidden');
      stage().then(() => { $('ckLoading').classList.add('hidden'); S3.start(); const now = KO.getS(); if (now?.game === 'cricket') render(now, [], true); })
        .catch(() => { $('ckLoading').textContent = "Couldn't load the stadium. Check your connection and reopen."; });
      return;
    }
    S3.start();
    const me = s.players.find(p => p.id === s.you);
    const playing = s.phase === 'playing';
    const isHost = s.hostId === s.you;
    const batting = playing && s.batterId === s.you, bowling = playing && s.bowlerId === s.you;
    const side = me ? me.team : -1;

    // shirt colours: my side always orange, the other side blue (watchers: first side orange)
    const batOrange = side < 0 ? s.batSide === 0 : s.batSide === side;
    S3.setColours(batOrange ? 0xff6a2b : 0x1f7ae0, batOrange ? 0x1f7ae0 : 0xff6a2b);

    // the camera for this moment
    if (playing) {
      const st = s.stage;
      if (st === 'bowl') S3.setView(bowling ? 'bowl' : batting ? 'bat' : 'tv');
      else if (st === 'ball' && T.lastStage !== 'ball') S3.setView(batting ? 'bat' : 'tv');
      else if (st === 'break') S3.setView('orbit');
      if (st === 'bowl') { S3.clearBall(); T.swung = false; }
      if (st === 'bowl' && bowling) { if (T.aim) S3.showAim(T.aim.x, T.aim.d); else S3.showBands(true); } else if (st !== 'ball') S3.hideAim();
      // a new delivery: start it on this phone, joined at the right point
      if (st === 'ball' && s.ball && s.ball.no !== T.ballNo) {
        T.ballNo = s.ball.no;
        T.contact = S3.deliver(s.ball);
        T.swung = false;
        if (batting && T.hinted < 3) { T.hinted++; hint('Touch as the ball reaches you · tap = drive · swipe ↑ = loft · swipe ↓ = block', 2600); }
      }
      // the result: played on the 3D view as the ball reaches the bat, then the big text
      if (s.last && s.last.no !== T.shownNo && (st === 'show' || st === 'break' || st === 'bowl')) {
        T.shownNo = s.last.no;
        if (!firstState) {
          S3.result(s.last);
          const wait = Math.max(0, (S3.hasDelivery(s.last.no) ? T.contact - performance.now() : 0)) + (s.last.how === 'bowled' ? 500 : s.last.runs >= 4 ? 700 : 300);
          banner(s.last, wait, s);
        }
      }
      T.lastStage = st;
    } else S3.setView('orbit');

    scoreboard(s);
    const ws = $('ckWatchers');
    ws.classList.toggle('hidden', !s.spectators.length);
    ws.textContent = s.spectators.length ? `👀 Watching: ${s.spectators.map(p => p.name + (p.id === s.you ? ' (you)' : '')).join(', ')}` : '';
    const at = s._at ?? (s._at = Date.now());
    T.deadlineAt = playing && s.deadlineIn != null && s.stage === 'bowl' ? at + s.deadlineIn : null;
    KO.sideRow(s, me && me.bat ? `You: ${me.bat.r} (${me.bat.b})` : '', me);
    controls(s);
    if (s.phase === 'ended') ended(s, isHost); else $('ckEnd').classList.add('hidden');
    KO.placeChatTab();
  }

  function scoreboard(s) {
    const playing = s.phase === 'playing' || s.phase === 'ended';
    $('ckScore').classList.toggle('hidden', !playing || !s.teams?.length);
    if (!s.teams?.length || !s.score?.length) return;
    const bs = s.phase === 'ended' ? (s.innings === 1 ? 1 - s.first : s.first) : s.batSide;
    const sc = s.score[bs] || { r: 0, w: 0, b: 0 };
    $('ckBatTeam').textContent = s.teams[bs].name;
    $('ckRuns').textContent = `${sc.r}/${sc.w}`;
    $('ckOvers').textContent = `${oversText(sc.b)} / ${s.settings.overs} ov`;
    const other = s.score[1 - bs];
    $('ckNeed').textContent = s.target != null && s.phase === 'playing'
      ? `Need ${Math.max(0, s.target - sc.r)} from ${s.settings.overs * 6 - sc.b} ball${s.settings.overs * 6 - sc.b === 1 ? '' : 's'}`
      : s.innings === 0 && s.phase === 'playing' ? `${s.teams[1 - bs].name} bowling · ${s.settings.wickets} wicket${s.settings.wickets > 1 ? 's' : ''}` : other ? `${s.teams[1 - bs].name} ${other.r}/${other.w}` : '';
    const bt = s.players.find(p => p.id === s.batterId), bw = s.players.find(p => p.id === s.bowlerId);
    $('ckBatter').textContent = bt ? `🏏 ${bt.name}${bt.id === s.you ? ' (you)' : ''} ${bt.bat?.r ?? 0} (${bt.bat?.b ?? 0})` : '';
    $('ckBowler').textContent = bw ? `● ${bw.name}${bw.id === s.you ? ' (you)' : ''} ${bw.bowl?.w ?? 0}-${bw.bowl?.r ?? 0}` : '';
    const ov = $('ckOver');
    ov.replaceChildren(...(s.over || []).map(x => el('i', 'ck-ball' + (x === 'W' ? ' w' : x === '4' ? ' four' : x === '6' ? ' six' : x === '•' ? ' dot' : ''), x)));
    for (let i = (s.over || []).length; i < 6; i++) ov.append(el('i', 'ck-ball empty', ''));
  }

  function controls(s) {
    s = s || KO.getS();
    if (!s || s.game !== 'cricket' || !T) return;
    const playing = s.phase === 'playing';
    const bowling = playing && s.stage === 'bowl' && s.bowlerId === s.you && !s.spectating;
    const batting = playing && s.batterId === s.you && !s.spectating;
    $('ckBowlRow').classList.toggle('hidden', !bowling);
    $('ckBowlBtn').disabled = !bowling || !T.aim;
    document.querySelectorAll('#ckTypes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.type === T.type ? 'true' : 'false'));
    $('ckAgain').classList.toggle('hidden', !(s.phase === 'ended' && s.hostId === s.you && T.endClosed === s.round));
    $('cricket').classList.toggle('ck-batting', batting && (s.stage === 'ball' || s.stage === 'bowl'));
    const st = $('ckStatus');
    st.querySelector('.secs')?.remove();
    st.classList.toggle('mine', bowling || (batting && s.stage === 'ball'));
    const who = id => nameOf(s, id);
    st.textContent = s.phase === 'ended' ? 'Match over'
      : !playing ? ''
      : s.stage === 'break' ? `Innings break · ${s.teams[s.batSide]?.name} need ${s.target} to win`
      : s.stage === 'show' ? ''
      : bowling ? (T.aim ? `${TYPE_LABEL[T.type]} · ${LEN_LABEL[E.lengthOf(T.aim.d)]} ${LINE_LABEL[E.lineOf(T.aim.x)]}` : 'Tap the pitch where the ball should land')
      : s.stage === 'bowl' ? (batting ? `${who(s.bowlerId)} is getting ready to bowl…` : `${who(s.bowlerId)} to bowl to ${who(s.batterId)}`)
      : batting ? 'Here it comes…' : `${who(s.bowlerId)} bowls to ${who(s.batterId)}`;
  }
  function tick() {
    const s = KO.getS();
    if (!s || s.game !== 'cricket' || !T) return;
    const st = $('ckStatus');
    st.querySelector('.secs')?.remove();
    if (!T.deadlineAt || s.phase !== 'playing' || s.stage !== 'bowl') return;
    const secs = Math.max(0, Math.ceil((T.deadlineAt - Date.now()) / 1000));
    st.append(el('span', 'secs' + (secs <= 5 ? ' hurry' : ''), `${secs}s`));
  }

  // big text over the stadium: FOUR! SIX! OUT! …
  function banner(L, wait, s) {
    clearTimeout(T.bannerTimer);
    T.bannerTimer = setTimeout(() => {
      const b = $('ckBanner');
      const kind = L.out ? 'out' : L.runs === 6 ? 'six' : L.runs === 4 ? 'four' : L.runs ? 'runs' : 'dot';
      b.className = 'ck-banner ' + kind;
      const HOW = { bowled: 'Bowled', lbw: 'LBW', caught: 'Caught', 'caught behind': 'Caught behind' };
      const main = L.out ? 'OUT!' : L.runs ? (L.runs >= 4 ? L.text : `${L.runs} run${L.runs > 1 ? 's' : ''}`) : L.text;
      const sub = L.out ? `${HOW[L.how] || ''} · ${nameOf(s, L.batterId)}${L.how !== 'bowled' ? ` · b ${nameOf(s, L.bowlerId)}` : ` by ${nameOf(s, L.bowlerId)}`}` : L.shot && !L.beaten ? shotWord(L) : '';
      b.replaceChildren(el('b', '', main), el('span', '', sub));
      void b.offsetWidth; b.classList.add('on');
      if (L.out || L.runs >= 4) { try { navigator.vibrate?.(L.out ? [80, 60, 120] : 60); } catch {} }
      setTimeout(() => b.classList.remove('on'), L.runs >= 4 || L.out ? 2600 : 1500);
    }, wait);
  }
  function shotWord(L) {
    const q = L.q || 0;
    const timing = q >= 0.85 ? 'Perfect timing' : q >= 0.55 ? 'Good timing' : L.dt < 0 ? 'A bit early' : 'A bit late';
    return L.shot === 'defend' ? timing : `${timing} · ${L.dt > 0 ? '+' : ''}${Math.round(L.dt || 0)} ms`;
  }
  let hintTimer = 0;
  function hint(text, ms) {
    const h = $('ckHint'); h.textContent = text; h.classList.add('on');
    clearTimeout(hintTimer); hintTimer = setTimeout(() => h.classList.remove('on'), ms);
  }

  function ended(s, isHost) {
    const ov = $('ckEnd');
    const show = !!s.lastRound && T.endClosed !== s.round;
    ov.classList.toggle('hidden', !show);
    if (!s.lastRound) return;
    const r = s.lastRound, me = s.players.find(p => p.id === s.you);
    $('ckEndTitle').textContent = r.winner < 0 ? 'Tied! 🤝' : me && me.team === r.winner ? 'You won! 🏆' : `${r.teams[r.winner].name} won`;
    $('ckEndSub').textContent = r.text;
    const box = $('ckEndCard');
    box.replaceChildren();
    const order = [r.first, 1 - r.first];
    for (const t of order) {
      const tm = r.teams[t];
      const h = el('div', 'ck-card-h'); h.append(el('b', '', tm.name), el('span', '', `${tm.r}/${tm.w} (${oversText(tm.b)} ov)`));
      box.append(h);
      for (const p of r.card.filter(x => x.team === t)) {
        const row = el('div', 'ck-card-row');
        row.append(el('span', '', (p.bot ? '🤖 ' : '') + p.name + (p.id === s.you ? ' (you)' : '')),
          el('span', 'muted', `${p.bat?.r ?? 0} (${p.bat?.b ?? 0})${p.bat?.sixes ? ` · ${p.bat.sixes}×6` : ''}${p.bat?.fours ? ` · ${p.bat.fours}×4` : ''}`),
          el('span', 'muted', p.bowl?.b ? `${p.bowl.w}-${p.bowl.r} (${oversText(p.bowl.b)})` : ''));
        box.append(row);
      }
    }
    $('ckEndAgain').classList.toggle('hidden', !isHost);
    $('ckEndWait').classList.toggle('hidden', isHost);
  }

  // ── touch on the stadium ──
  let touch = null;
  function onDown(ev) {
    const s = KO.getS();
    if (!s || s.game !== 'cricket' || !T || !S3) return;
    const playing = s.phase === 'playing';
    if (playing && s.stage === 'bowl' && s.bowlerId === s.you && !s.spectating) {
      ev.preventDefault();
      touch = { kind: 'aim', id: ev.pointerId };
      try { $('ckCanvas').setPointerCapture(ev.pointerId); } catch {}
      aimAt(ev);
      return;
    }
    if (playing && s.stage === 'ball' && s.batterId === s.you && !s.spectating && !T.swung && T.ballNo === s.ball?.no) {
      ev.preventDefault();
      const at = performance.now();
      T.swung = true;
      touch = { kind: 'bat', id: ev.pointerId, x: ev.clientX, y: ev.clientY, at };
      try { $('ckCanvas').setPointerCapture(ev.pointerId); } catch {}
      S3.swing('drive', autoAng(s.ball), at); // the bat moves the moment the finger goes down
    }
  }
  function onMove(ev) { if (touch?.kind === 'aim' && ev.pointerId === touch.id) aimAt(ev); }
  function onUp(ev) {
    if (!touch || ev.pointerId !== touch.id) return;
    const t = touch; touch = null;
    if (t.kind === 'aim') { aimAt(ev); return; }
    const s = KO.getS();
    if (!s?.ball) return;
    const dx = ev.clientX - t.x, dy = ev.clientY - t.y, len = Math.hypot(dx, dy);
    let shot = 'drive', ang = autoAng(s.ball);
    if (len >= 26) {
      if (dy > 26 && dy > Math.abs(dx)) { shot = 'defend'; ang = 0; }
      else if (-dy > 26 && -dy >= Math.abs(dx) * 0.6) { shot = 'loft'; ang = Math.atan2(dx, -dy); }
      else ang = Math.atan2(dx, Math.max(-dy, 0) + 8);
    }
    ang = Math.max(-1.7, Math.min(1.7, ang));
    S3.swing(shot, ang, t.at);
    T.sent = { dt: Math.round(t.at - T.contact), shot, ang: Math.round(ang * 100) / 100 };
    KO.send({ t: 'swing', ...T.sent });
  }
  function onCancel(ev) { if (touch && touch.kind === 'bat' && ev.pointerId === touch.id) onUp(ev); touch = null; }
  const autoAng = b => Math.max(-0.9, Math.min(0.9, (b?.cx || 0) * 1.4));
  function aimAt(ev) {
    const p = S3.pickPitch(ev.clientX, ev.clientY);
    if (!p) return;
    T.aim = p;
    KO.store.set(AIM_KEY, { ...p, type: T.type });
    S3.showAim(p.x, p.d);
    controls();
  }
  function bowl() {
    const s = KO.getS();
    if (!T?.aim || !s || s.stage !== 'bowl' || s.bowlerId !== s.you) return;
    S3.hideAim();
    KO.send({ t: 'bowl', type: T.type, x: Math.round(T.aim.x * 1000) / 1000, d: Math.round(T.aim.d * 1000) / 1000 });
  }

  async function startSolo() {
    let G;
    try { [G] = await Promise.all([import('./shared/cricket.js'), stage()]); } catch { return KO.toast("Couldn't load the game. Check your connection and try again"); }
    const s = G.newRoom();
    s.settings.overs = Number($('ksoloOvers').value);
    s.settings.wickets = Number($('ksoloWickets').value);
    s.settings.botLevel = $('ksoloLevel').value;
    s.settings.turnTime = 0;
    const me = G.addPlayer(s, KO.name() || 'You');
    const n = Number($('ksoloSize').value); // 1: 1 v 1; 2: you and a computer partner against two
    for (let i = 0; i < n * 2 - 1; i++) G.addPlayer(s, G.botName(s), { bot: true, level: s.settings.botLevel });
    G.handle(s, me.id, { t: 'start' });
    reset();
    KO.startSolo(G, s, me.id);
  }

  function init(bridge) {
    KO = bridge; el = KO.el;
    const cv = $('ckCanvas');
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onCancel);
    const types = $('ckTypes');
    for (const [k, v] of Object.entries(TYPE_LABEL)) {
      const b = el('button', 'ck-type', v); b.type = 'button'; b.dataset.type = k;
      b.onclick = () => { if (T) { T.type = k; KO.store.set(AIM_KEY, { ...(T.aim || {}), type: k }); controls(); } };
      types.append(b);
    }
    $('ckBowlBtn').onclick = bowl;
    $('ckAgain').onclick = () => KO.send({ t: 'start' });
    $('ckEndAgain').onclick = () => KO.send({ t: 'start' });
    $('ckEndClose').onclick = () => { const s = KO.getS(); if (T && s) { T.endClosed = s.round; $('ckEnd').classList.add('hidden'); controls(); } };
    $('ckOversInput').onchange = e => KO.send({ t: 'settings', overs: Number(e.target.value) });
    $('ckWicketsInput').onchange = e => KO.send({ t: 'settings', wickets: Number(e.target.value) });
    $('ksoloCancel').onclick = () => $('cricketSoloModal').classList.add('hidden');
    $('ksoloStart').onclick = () => { $('cricketSoloModal').classList.add('hidden'); startSolo(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) S3?.stop(); else if (!$('cricket').classList.contains('hidden')) S3?.start(); });
  }

  window.KOCricket = {
    init, render, lobby, tick, reset, controls,
    onTab(id) { if (id === 'cricket') load().catch(() => {}); },
    soloOpen: () => $('cricketSoloModal').classList.remove('hidden'),
    _stage: () => S3,                                 // test hook
    _contact: () => T?.contact || 0,                  // test hook: when the ball reaches the bat (performance.now)
    _sent: () => T?.sent || null,                      // test hook: the last stroke sent
    logText(e) {
      switch (e.k) {
        case 'ktoss': return `${e.team} bat first · ${e.overs} over${e.overs > 1 ? 's' : ''} a side`;
        case 'kball': return e.out ? `${e.p} out (${e.how}) · ${e.b}` : `${e.p}: ${e.runs ? e.runs + (e.runs === 1 ? ' run' : ' runs') : 'no run'}`;
        case 'kinn': return `Innings break: ${e.team} need ${e.need}`;
        case 'kend': return e.text;
        default: return '';
      }
    },
  };
})();
