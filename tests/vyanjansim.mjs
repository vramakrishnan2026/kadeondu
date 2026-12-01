// Vyanjan: letters data, question maker, and the class-room rules (no browser needed)
//   node vyanjansim.mjs
import * as V from '../public/shared/vyanjan.js';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };

// ── letters and picture words, for each class ──
for (const l of Object.keys(V.LANGS)) for (let c = 0; c < V.CLASSES; c++) {
  const all = V.letters(l, c);
  const chars = new Set(all.map(x => x.ch));
  ok(chars.size === all.length, `${l} class ${c + 1}: no letter twice`);
  for (const x of all) {
    ok(x.ch && x.r, `${l} ${x.ch}: has a sound`);
    if (x.w) {
      ok(x.e && x.m && x.wr, `${l} ${x.ch}: picture word complete`);
      if (c === 2) ok(x.w.includes(x.ch), `${l} ${x.ch}: ${x.w} has the joined letter`);
      else ok(x.w.startsWith(x.ch), `${l} ${x.ch}: ${x.w} starts with it`);
      // Class 1: the word starts with the plain letter (not a joined letter made from it)
      if (c === 0) ok(!/^.[\u094D\u0CCD]/u.test(x.w), `${l} ${x.ch}: ${x.w} starts with the plain letter`);
      // Class 2: the first syllable is exactly this one (no further vowel sign or joined letter on it)
      if (c === 1) ok(!/^[\u094D\u0CCD\u093E-\u094C\u0CBE-\u0CCC\u0902\u0C82]/u.test(x.w.slice(x.ch.length)), `${l} ${x.ch}: ${x.w} starts with exactly ${x.ch}`);
      if (c === 2) ok(V.blankWord(x.w, x.ch).includes('__') && !V.blankWord(x.w, x.ch).includes(x.ch), `${l} ${x.ch}: gap word`);
    }
  }
  const emoji = all.filter(x => x.e).map(x => x.e);
  ok(new Set(emoji).size === emoji.length, `${l} class ${c + 1}: every picture is different`);
  if (c === 1) {
    ok(all.every(x => x.base && x.ch.startsWith(x.base)), `${l} class 2: every syllable is a consonant + sign`);
    ok(all.filter(x => x.w).length >= 30, `${l} class 2: picture words for most signs`);
  }
}
ok(V.letters('hi').length === 49 && V.letters('kn').length === 49, 'letter counts: Hindi 33 + 3 + 13 vowels, Kannada 34 + 15 vowels');
// vowels come after the consonant rows (row numbers from before vowels are unchanged), but are taught first
ok(V.rowsOf('hi', 0)[0][1][0].ch === 'क' && V.rowsOf('kn', 0)[0][1][0].ch === 'ಕ', 'row 0 is still the ka row');
ok(V.rowsOf('hi', 0)[V.lessonOrder('hi', 0)[0]][1][0].ch === 'अ' && V.rowsOf('kn', 0)[V.lessonOrder('kn', 0)[0]][1][0].ch === 'ಅ', 'lesson 1 is the vowels');

// ── course: lessons in order, four steps each ──
for (const l of Object.keys(V.LANGS)) for (let c = 0; c < V.CLASSES; c++) {
  const order = V.lessonOrder(l, c), n = V.rowsOf(l, c).length;
  ok(order.length === n && new Set(order).size === n, `${l} class ${c + 1}: every row is a lesson once`);
  const st = {};
  let co = V.courseOf(l, c, st);
  ok(co.done === 0 && co.total === n && co.next.lesson === 0 && co.next.act === 'hear', 'course starts at lesson 1, Hear & pick');
  let steps = 0;
  while (co.next && steps < 500) {
    const before = co.next;
    st[V.starKey(l, c, before.set, before.act)] = 1 + (steps % 3);
    co = V.courseOf(l, c, st); steps++;
    if (co.next) ok(co.next.lesson > before.lesson || (co.next.lesson === before.lesson && V.STEPS.indexOf(co.next.act) > V.STEPS.indexOf(before.act)), 'course moves forward');
  }
  ok(steps === n * 4 && co.done === n && !co.next, `${l} class ${c + 1}: ${n} lessons × 4 steps finish the course`);
  // a step with no stars (a poor round) is not done; stars of another class or language do not count
  ok(V.courseOf(l, c, { [V.starKey(l, c, order[0], 'hear')]: 0 }).next.act === 'hear', 'no stars: step not done');
  ok(V.courseOf(l, c, { [V.starKey(l === 'hi' ? 'kn' : 'hi', c, order[0], 'hear')]: 3, [V.starKey(l, (c + 1) % 3, order[0], 'hear')]: 3 }).next.act === 'hear', 'other class or language: not counted');
}
ok(V.starKey('hi', 0, 2, 'trace') === 'hi:2:trace' && V.starKey('kn', 1, -1, 'hear') === 'kn:c1:-1:hear', 'star keys as before');

// ── questions ──
let qn = 0;
for (const l of Object.keys(V.LANGS)) for (let c = 0; c < V.CLASSES; c++) {
  for (let set = -1; set < V.rowsOf(l, c).length; set++) {
    for (const kind of V.KINDS) {
      for (let seed = 1; seed <= 10; seed++) {
        const qs = V.makeQuestions(l, c, set, kind, 20, V.seeded(seed * 97 + set));
        ok(qs.length === 20, 'count');
        let prev = -1;
        for (const q of qs) {
          qn++;
          const A = V.letters(l, c)[q.a];
          ok(q.opts.length === V.OPTIONS && new Set(q.opts).size === V.OPTIONS, 'four different options');
          ok(q.opts.includes(q.a), 'answer among the options');
          ok(set < 0 || A.row === set, `${l} set ${set}: answer from the chosen row`);
          if (q.kind === 'picture') ok(!!A.w, 'picture questions only for letters with a word');
          if (kind === 'hear') ok(q.kind === 'hear', 'sounds only');
          if (kind === 'picture' && V.pool(l, c, set).some(x => x.w)) ok(q.kind === 'picture', 'pictures only');
          const cands = V.pool(l, c, set).filter(x => q.kind !== 'picture' || x.w).length;
          if (cands > 1 && (kind !== 'mix')) ok(q.a !== prev, 'never the same letter twice in a row');
          // Class 2: the wrong options are the same consonant with other signs (कि or की?)
          if (c === 1) ok(q.opts.every(i => V.letters(l, c)[i].base === A.base), `${l} class 2: options share the consonant`);
          prev = q.a;
        }
      }
    }
  }
}
// a row with no picture words still works for "pictures only" (falls back to sounds)
const conj = V.makeQuestions('hi', 0, 7, 'picture', 5, V.seeded(3));
ok(conj.every(q => q.kind === 'hear'), 'क्ष त्र ज्ञ: pictures only falls back to sounds');
ok(V.starsFor(10, 10) === 3 && V.starsFor(7, 10) === 2 && V.starsFor(4, 10) === 1 && V.starsFor(3, 10) === 0, 'stars');

// ── class room ──
const online = s => new Set([...s.players, ...s.spectators].map(p => p.id));
for (let g = 0; g < 300; g++) {
  const s = V.newRoom();
  const n = 1 + (g % 12);
  const ps = Array.from({ length: n }, (_, i) => V.addPlayer(s, 'Kid' + i));
  const host = ps[0];
  ok(s.hostId === host.id, 'first in is host');
  ok(V.handle(s, ps[1]?.id || 'x', { t: 'settings', count: 5 }).error || n === 1, 'only host changes settings');
  V.handle(s, host.id, { t: 'settings', lang: g % 2 ? 'kn' : 'hi', cls: g % 3, count: V.Q_COUNTS[g % 4], kind: V.KINDS[g % 3], qTime: 10 });
  V.handle(s, host.id, { t: 'settings', set: (g % 5) - 1 });
  ok(s.settings.cls === g % 3, 'class setting');
  ok(V.handle(s, host.id, { t: 'addbot' }).error, 'no computer players');
  ok(!V.handle(s, host.id, { t: 'start' }).error, 'start');
  ok(s.phase === 'playing' && s.stage === 'ask', 'playing');
  const late = V.addPlayer(s, 'Late');
  ok(s.spectators.some(p => p.id === late.id), 'late joiner waits');
  ok(V.handle(s, late.id, { t: 'answer', q: 0, o: 0 }).error, 'late joiner cannot answer');
  let t = Date.now();
  let guard = 0;
  while (s.phase === 'playing' && guard++ < 500) {
    if (s.stage === 'ask') {
      const v = V.viewFor(s, host.id, online(s));
      ok(v.question && v.question.right === undefined, 'answer hidden while asking');
      ok(v.question.opts.length === 4, 'four letters shown');
      if (v.question.kind === 'picture' && s.settings.cls === 2) ok(v.question.blank && v.question.blank.includes('__') && v.question.ask === 'has', 'class 3: word with a gap');
      for (const p of s.players) {
        if (Math.random() < 0.15) continue; // some kids do not answer
        const r = V.handle(s, p.id, { t: 'answer', q: s.q, o: Math.floor(Math.random() * 4) });
        if (s.stage !== 'ask') break;
        ok(!r.error, 'answer accepted: ' + r.error);
        ok(V.handle(s, p.id, { t: 'answer', q: s.q, o: 0 }).error, 'one answer each');
      }
      if (s.stage === 'ask') { t = s.deadline; ok(V.timeoutMove(s, t), 'time up closes the question'); }
      ok(s.stage === 'show', 'answer shown');
      const v2 = V.viewFor(s, host.id, online(s));
      ok(Number.isInteger(v2.question.right), 'answer revealed');
    } else {
      t = s.deadline;
      ok(V.timeoutMove(s, t), 'moves on');
    }
  }
  ok(s.phase === 'ended', 'quiz ends');
  ok(s.lastRound.ranking.length === n, 'everyone who played is ranked');
  ok(s.players.length === n + 1 && !s.spectators.length, 'late joiner seated for the next quiz');
  const total = s.players.reduce((a, p) => a + p.right, 0);
  ok(total <= s.qs.length * n, 'right answers counted sensibly');
  for (let i = 1; i < s.lastRound.ranking.length; i++) ok(s.lastRound.ranking[i - 1].score >= s.lastRound.ranking[i].score, 'ranking sorted');
  // play again resets scores
  ok(!V.handle(s, host.id, { t: 'start' }).error, 'again');
  ok(s.players.every(p => p.score === 0), 'scores reset');
  // host leaves mid-quiz: someone else is host, the quiz goes on
  if (n > 1) {
    V.handle(s, host.id, { t: 'leave' });
    ok(s.hostId && s.hostId !== host.id, 'new host');
    ok(s.phase === 'playing', 'quiz goes on');
    // everyone left but one answers: the question closes at once
    const others = s.players;
    for (const p of others) V.handle(s, p.id, { t: 'answer', q: s.q, o: 1 });
    ok(s.stage === 'show', 'all answered: shown at once');
  }
  // host skips and ends
  const h = s.hostId;
  V.handle(s, h, { t: 'next' }); V.handle(s, h, { t: 'stop' });
  ok(s.phase === 'ended', 'host can end the quiz');
}
// points: quick right answers score more
ok(V.pointsFor(15000, 15000) === 150 && V.pointsFor(0, 15000) === 100, 'points');
// summary for the room list
const s0 = V.newRoom(); V.addPlayer(s0, 'Teacher');
ok(V.summary(s0, 'ABCD', 1).game === 'vyanjan', 'summary says vyanjan');

console.log(`${qn} questions checked over 3 classes, 300 class-room quizzes`);
console.log(fails ? `${fails} FAILED` : 'all passed');
process.exit(fails ? 1 : 0);
