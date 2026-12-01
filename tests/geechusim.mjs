// Geechu rules: whole games in every word pack, with players guessing right, wrong and not at all, people leaving
// and joining mid-game, and checks that the word never reaches someone who has not guessed it.
import * as G from '../public/shared/geechu.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const online = s => new Set(s.players.map(p => p.id));

ok(G.norm('Ice-Cream') === G.norm('ice cream'), 'norm');
ok(G.isClose('elephent', 'elephant') && !G.isClose('cat', 'cot') && !G.isClose('banana', 'mango'), 'close');
ok(G.cleanWords('apple, Apple\nmango ; a ;<b>kite</b>').join('|') === 'apple|mango|bkite/b', 'cleanWords ' + G.cleanWords('apple, Apple\nmango ; a ;<b>kite</b>').join('|'));
ok(G.maskOf('ice cream', [0, 4], 1) === 'i__ _____', 'mask ' + G.maskOf('ice cream', [0, 4], 1));
ok(G.maskOf('ಮರ', [], 0) === null && G.hintCount('cat') === 0 && G.hintCount('elephant') === 2, 'hints');
for (const p of ['en', 'in', 'mix', 'kn', 'hi']) ok(G.packSize(p) >= 50, 'pack size ' + p + ' ' + G.packSize(p));

let games = 0, turns = 0;
for (const pack of ['mix', 'en', 'in', 'own', 'kn', 'hi']) for (let n = 2; n <= 8; n++) for (let rep = 0; rep < 4; rep++) {
  const s = G.newRoom();
  const ids = []; for (let i = 0; i < n; i++) ids.push(G.addPlayer(s, 'P' + i).id);
  const host = ids[0];
  ok(G.handle(s, ids[1], { t: 'settings', rounds: 2 }).error, 'guest cannot set');
  G.handle(s, host, { t: 'settings', rounds: 2, drawTime: 40, pack });
  if (pack === 'own') {
    ok(G.handle(s, host, { t: 'start' }).error, 'own needs words');
    G.handle(s, host, { t: 'settings', words: 'red fort, gol gumbaz, mysore palace, vidhana soudha, lalbagh, cubbon park, hampi' });
    ok(!JSON.stringify(G.viewFor(s, ids[1], online(s))).includes('hampi') && G.viewFor(s, host, online(s)).settings.words.length === 7, 'own words stay with the host');
  }
  ok(!G.handle(s, host, { t: 'start' }).error, 'start');
  const drew = {}; let now = Date.now(), guard = 0, leftOnce = rep !== 2, joined = rep !== 3;
  while (s.phase === 'playing' && guard++ < 400) {
    const d = s.drawerId, type = G.modeOf(pack) === 'type';
    if (s.stage === 'pick') {
      const v = G.viewFor(s, d, online(s));
      ok(v.turn.choices.length === 3, 'three choices');
      ok(!G.viewFor(s, s.players.find(p => p.id !== d).id, online(s)).turn.choices, 'choices only for the drawer');
      if (!joined) { joined = true; G.addPlayer(s, 'Late'); ok(s.spectators.length === 1, 'late joiner watches'); }
      if (rnd() < 0.3) { now = s.deadline + 1; G.timeoutMove(s, now); } else ok(!G.handle(s, d, { t: 'word', i: Math.floor(rnd() * 3) }).error, 'choose');
      ok(s.stage === 'draw', 'drawing'); drew[d] = (drew[d] || 0) + 1; turns++;
      continue;
    }
    if (s.stage === 'draw') {
      const w = s.word.w;
      ok(G.handle(s, d, { t: 'guess', text: w, o: 0 }).error, 'drawer cannot guess');
      ok(G.chatBlocked(s, d, 'it is ' + w.toUpperCase() + '!') && !G.chatBlocked(s, d, 'hello'), 'chat filter');
      for (const p of s.players.slice()) {
        if (p.id === d || s.stage !== 'draw') continue;
        const before = G.viewFor(s, p.id, online(s));
        if (type) ok((pack === 'own' && p.id === s.hostId) || !JSON.stringify({ ...before, log: [] }).toLowerCase().includes('"' + w.toLowerCase() + '"') && !before.turn.word, 'word hidden from a guesser');
        else ok(before.turn.opts.length === 4 && before.turn.opts.includes(w) && !before.turn.word, 'four options');
        const r = rnd(); p.guessAt = 0;
        if (r < 0.55) { ok(!G.handle(s, p.id, type ? { t: 'guess', text: ' ' + w.toUpperCase() + ' ' } : { t: 'guess', o: s.opts.indexOf(w) }).error, 'right guess'); ok(p.score > 0, 'scored'); if (s.stage === 'draw') ok(G.viewFor(s, p.id, online(s)).turn.word === w, 'guesser now sees the word'); }
        else if (r < 0.8) { G.handle(s, p.id, type ? { t: 'guess', text: 'zzzz' } : { t: 'guess', o: (s.opts.indexOf(w) + 1) % 4 }); }
      }
      if (s.stage === 'draw' && !leftOnce && s.players.length > 3) { leftOnce = true; G.removePlayer(s, d); ok(s.stage === 'show' || s.phase !== 'playing', 'drawer left: turn over'); continue; }
      while (s.stage === 'draw' && s.phase === 'playing') { // hints, then time up
        const h = s.hints; now = s.deadline + 1; G.timeoutMove(s, now);
        if (s.stage === 'draw') { ok(s.hints === h + 1, 'a hint'); const m = G.viewFor(s, s.players.find(p => p.id !== d && s.got[p.id] == null)?.id, online(s)).turn.mask; ok(!m || [...m].filter(c => /[a-z]/i.test(c)).length === s.hints, 'mask shows ' + s.hints + ' letters: ' + m); }
      }
      continue;
    }
    ok(s.lastTurn && s.lastTurn.w, 'word shown'); const v = G.viewFor(s, s.players[0].id, online(s)); ok(v.turn.last.w === s.lastTurn.w, 'everyone sees the word');
    now = s.deadline + 1; G.timeoutMove(s, now);
  }
  ok(s.phase === 'ended', 'game ends ' + pack + ' ' + n);
  ok(s.lastRound.ranking.every((r, i, a) => !i || a[i - 1].score >= r.score), 'ranked');
  for (const p of s.players) if (leftOnce === (rep !== 2) && joined === (rep !== 3) && s.players.length === n) ok(drew[p.id] === 2, 'everyone drew twice ' + drew[p.id]);
  ok(!s.spectators.length || s.players.length === 8, 'watchers seated at the end');
  ok(!G.handle(s, s.hostId, { t: 'start' }).error && s.round === 1 && s.players.every(p => p.score === 0), 'play again');
  games++;
}
// down to one player: the game ends
{ const s = G.newRoom(); const a = G.addPlayer(s, 'A').id, b = G.addPlayer(s, 'B').id; G.handle(s, a, { t: 'start' }); G.removePlayer(s, b); ok(s.phase === 'ended', 'one left ends'); }
console.log(`geechu: ${games} games, ${turns} turns`, fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
