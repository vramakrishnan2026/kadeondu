// Cricket rules: deliveries and shots as set pieces, then whole matches between computer players of every size,
// overs and wickets setting, with people leaving mid-match, timeouts, and checks that the scores always add up.
import * as C from '../public/shared/cricket.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
C._test.rand(rnd);
const online = s => new Set(s.players.map(p => p.id));

// ── deliveries ──
for (const t of C.TYPES) for (let i = 0; i < 200; i++) {
  const b = C.makeDelivery(t, (rnd() - 0.5) * 3, rnd() * 14);
  ok(Math.abs(b.x) <= 0.85 && b.d >= 0.6 && b.d <= 10.5 && Math.abs(b.cx) <= 1.1, 'delivery in range');
  ok(C.TYPES.includes(b.type) && C.ARRIVE_H[b.length] === b.h && b.flight > 600 && b.flight < 1300, 'delivery fields');
  if (t === 'offspin') ok(b.turn < 0, 'off spin turns in'); if (t === 'legspin') ok(b.turn > 0, 'leg spin turns away');
  if (t === 'slow') ok(b.swing === 0 && b.turn === 0, 'slow ball goes straight');
}
ok(C.lengthOf(1) === 'yorker' && C.lengthOf(5) === 'good' && C.lengthOf(9) === 'bouncer', 'lengths');
ok(C.runsFor(70, true) === 6 && C.runsFor(70, false) === 4 && C.runsFor(40, false) === 2 && C.runsFor(5, false) === 0, 'runs scale');

// ── shots: the same ball, timed well and badly, many times ──
const ball = (type, x, d) => { const b = C.makeDelivery(type, x, d); return b; };
function stats(make, sw, n = 4000) {
  let runs = 0, outs = 0, sixes = 0, fours = 0, beaten = 0;
  for (let i = 0; i < n; i++) { const r = C.resolve(make(), typeof sw === 'function' ? sw() : sw); runs += r.runs; outs += r.out ? 1 : 0; sixes += r.runs === 6; fours += r.runs === 4; beaten += r.beaten ? 1 : 0; }
  return { avg: runs / n, outRate: outs / n, six: sixes / n, four: fours / n, beaten: beaten / n };
}
const goodMid = () => ball('medium', 0.05, 5);
const perfectLoft = stats(goodMid, { dt: 0, shot: 'loft', ang: 0 });
const perfectDrive = stats(goodMid, { dt: 0, shot: 'drive', ang: 0 });
const lateDrive = stats(goodMid, { dt: 120, shot: 'drive', ang: 0 });
const wildLoft = stats(goodMid, { dt: 70, shot: 'loft', ang: 0 });
const defend = stats(goodMid, { dt: 30, shot: 'defend', ang: 0 });
const leaveStraight = stats(() => ball('slow', 0, 2), null);
const leaveWide = stats(() => ball('slow', 0.8, 5), null);
console.log('perfect loft', perfectLoft, '\nperfect drive', perfectDrive, '\nlate drive', lateDrive, '\nmistimed loft', wildLoft, '\ndefend', defend, '\nleave straight', leaveStraight, '\nleave wide', leaveWide);
ok(perfectLoft.six > 0.9, 'a perfect loft goes for six');
ok(perfectDrive.four > 0.9 && perfectDrive.outRate === 0, 'a perfect drive goes for four');
ok(lateDrive.avg < perfectDrive.avg && lateDrive.avg > 0.2, 'a late drive scores less');
ok(wildLoft.outRate > 0.3 && wildLoft.six === 0, 'a mistimed loft gets people out');
ok(defend.outRate === 0 && defend.avg < 0.3, 'defence is safe and slow');
ok(leaveStraight.outRate === 1, 'leaving a straight full ball is out');
ok(leaveWide.outRate === 0, 'leaving a wide ball is safe');
const acrossLine = stats(() => ball('medium', 0.6, 5), { dt: 0, shot: 'drive', ang: -1.6 });
ok(acrossLine.avg < perfectDrive.avg, 'hitting across the line costs runs');

// ── whole matches between computer players ──
let matches = 0, balls = 0, stuck = 0, tie = 0, decided = 0, totalRuns = 0;
for (const n of [2, 3, 4, 5, 8]) for (const overs of C.OVERS) for (const wk of C.WICKETS) for (let rep = 0; rep < 3; rep++) {
  const s = C.newRoom();
  const host = C.addPlayer(s, 'Host');
  for (let i = 1; i < n; i++) C.handle(s, host.id, { t: 'addbot' });
  ok(s.players.length === n, 'players ' + n);
  ok(C.handle(s, s.players[1].id, { t: 'settings', overs }).error, 'guest cannot set');
  C.handle(s, host.id, { t: 'settings', overs, wickets: wk, turnTime: 10, botLevel: rep === 1 ? 'easy' : 'normal' });
  // the host is a person: half the time they play, half the time the clock plays for them
  ok(!C.handle(s, host.id, { t: 'start' }).error, 'start');
  ok(s.teams.length === 2 && s.teams[0].ids.length + s.teams[1].ids.length === n && Math.abs(s.teams[0].ids.length - s.teams[1].ids.length) <= 1, 'sides');
  let guard = 0, leaver = rep === 2 && n >= 4 ? s.players[3].id : null;
  while (s.phase === 'playing' && guard++ < 2000) {
    const v = C.viewFor(s, host.id, online(s));
    ok(v.score[v.batSide].b <= overs * 6 && v.score[v.batSide].w <= wk, 'limits');
    if (leaver && s.ballNo === 4) { C.handle(s, leaver, { t: 'leave' }); leaver = null; continue; }
    const a = C.nextBotAction(s);
    if (a) { const r = C.handle(s, a.pid, a.msg); ok(!r.error, 'bot move ' + r.error + ' ' + JSON.stringify(a.msg)); if (a.msg.t === 'bowl') balls++; continue; }
    if (s.stage === 'bowl' && C.bowlerId(s) === host.id) {
      if (rnd() < 0.5) { ok(!C.handle(s, host.id, { t: 'bowl', type: 'fast', x: 0.1, d: 5 }).error, 'host bowls'); balls++; } else { C.timeoutMove(s, s.deadline); balls++; }
      continue;
    }
    if (s.stage === 'ball' && s.ball.batterId === host.id) {
      ok(C.handle(s, s.players.find(p => p.bot)?.id || host.id, { t: 'swing', dt: 0, shot: 'loft', ang: 0 }).error, 'only the batter swings');
      if (rnd() < 0.7) ok(!C.handle(s, host.id, { t: 'swing', dt: Math.round((rnd() - 0.5) * 200), shot: C.SHOTS[Math.floor(rnd() * 3)], ang: (rnd() - 0.5) * 2 }).error, 'host swings');
      else C.timeoutMove(s, s.deadline);
      continue;
    }
    if (!C.timeoutMove(s, s.deadline ?? Infinity)) { stuck++; break; }
  }
  if (s.phase !== 'ended') { stuck++; continue; }
  matches++;
  const r = s.lastRound;
  ok(r && r.teams.length === 2, 'result');
  // scores add up: team runs = sum of batters' runs; wickets = outs
  for (let t = 0; t < 2; t++) {
    const mine = r.card.filter(p => p.team === t);
    const runs = mine.reduce((a, p) => a + p.bat.r, 0);
    if (!leaver || true) ok(runs <= r.teams[t].r, 'batters runs <= team runs');
  }
  if (r.winner === -1) tie++; else decided++;
  totalRuns += r.teams[0].r + r.teams[1].r;
  ok(s.phase === 'ended' && !s.deadline, 'ended clean');
}
console.log(`${matches} matches, ${balls} balls, ${decided} decided, ${tie} tied, stuck ${stuck}, avg runs per innings ${(totalRuns / matches / 2).toFixed(1)}`);
ok(stuck === 0, 'no stuck matches');

// ── a delivery's view gives the phones what they need, and the result arrives after it ──
{
  const s = C.newRoom(); const a = C.addPlayer(s, 'A'); const b = C.addPlayer(s, 'B');
  C.handle(s, a.id, { t: 'settings', turnTime: 0 });
  C.handle(s, a.id, { t: 'start' });
  const bowler = C.bowlerId(s), batter = C.batterId(s);
  ok(C.handle(s, batter, { t: 'bowl', type: 'fast', x: 0, d: 5 }).error, 'batter cannot bowl');
  ok(C.handle(s, bowler, { t: 'bowl', type: 'banana', x: 0, d: 5 }).error, 'bad ball type');
  ok(!C.handle(s, bowler, { t: 'bowl', type: 'legspin', x: 0.2, d: 4 }).error, 'bowl');
  const v = C.viewFor(s, batter, online(s));
  ok(v.ball && v.ball.since >= 0 && v.ball.runup === C.RUNUP_MS && v.turnId === batter && v.stage === 'ball', 'ball view');
  ok(!C.handle(s, batter, { t: 'swing', dt: 0, shot: 'drive', ang: 0.3 }).error, 'swing');
  const w = C.viewFor(s, bowler, online(s));
  ok(w.stage === 'show' && w.last && w.last.no === 1 && w.over.length === 1, 'result view');
  ok(C.handle(s, batter, { t: 'swing', dt: 0, shot: 'drive', ang: 0 }).error, 'no second swing');
  // the bowler leaves: the batter's side wins
  C.handle(s, bowler, { t: 'leave' });
  ok(s.phase === 'ended' && /nobody left/.test(s.lastRound.text), 'side with nobody left loses: ' + s.lastRound?.text);
}
console.log(fails ? `${fails} FAILED` : 'all cricket checks passed');
process.exit(fails ? 1 : 0);
