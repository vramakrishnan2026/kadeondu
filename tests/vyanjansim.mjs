// Vyanjan: letters data, question maker, and the class-room rules (no browser needed)
//   node vyanjansim.mjs
import * as V from '../public/shared/vyanjan.js';
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };

// ── letters and picture words, for each class ──
const latin = l => !!V.LANGS[l].latin; // French: no English-letter readings, accents and letter groups in Classes 2 and 3
for (const l of Object.keys(V.LANGS)) for (const c of V.classesOf(l)) {
  const all = V.letters(l, c);
  const chars = new Set(all.map(x => x.ch));
  ok(chars.size === all.length, `${l} class ${c + 1}: no letter twice`);
  for (const x of all) {
    ok(x.ch && (x.r || c === 5 || (latin(l) && c >= 3)), `${l} ${x.ch}: has a sound`);
    if (latin(l) && c >= 3 && c < 5) ok(x.m || !x.e, `${l} ${x.ch}: has its meaning in English`);
    if (x.w) {
      ok(x.e && x.m && (x.wr || latin(l)), `${l} ${x.ch}: picture word complete`);
      // the word has the letter: at the start, or (Class 3, and the textbook's words like ರಸ for ಸ) inside it, shown with a gap
      ok(x.w.includes(x.ch), `${l} ${x.ch}: ${x.w} has the letter`);
      if (c === 1 && !latin(l)) ok(x.w.startsWith(x.ch), `${l} ${x.ch}: ${x.w} starts with it`);
      ok(V.askOf(x, c) === (c >= 3 ? 'word' : c === 2 || !x.w.startsWith(x.ch) ? 'has' : 'start'), 'what the picture question asks');
      // French letter groups: the word that is read out has only this one group of its class (no second right answer)
      if (latin(l) && c === 2) ok(x.say === x.w && all.every(y => y === x || !x.w.includes(y.ch)), `${l} ${x.ch}: ${x.w} has no other group of the class`);
      if (V.askOf(x, c) === 'has') ok(V.blankWord(x.w, x.ch).includes('__'), `${l} ${x.ch}: ${x.w} can be shown with a gap`);
      // Class 1: a single letter's word starts with the plain letter (not a joined letter made from it)
      if (c === 0 && x.ch.length === 1 && x.w.startsWith(x.ch)) ok(!/^.[\u094D\u0CCD]/u.test(x.w), `${l} ${x.ch}: ${x.w} starts with the plain letter`);
      // Class 2: the first syllable is exactly this one (no further vowel sign or joined letter on it)
      if (c === 1) ok(!/^[\u094D\u0CCD\u093E-\u094C\u0CBE-\u0CCC\u0902\u0C82]/u.test(x.w.slice(x.ch.length)), `${l} ${x.ch}: ${x.w} starts with exactly ${x.ch}`);
      if (c === 2) ok(V.blankWord(x.w, x.ch).includes('__') && !V.blankWord(x.w, x.ch).includes(x.ch), `${l} ${x.ch}: gap word`);
    }
  }
  const emoji = all.filter(x => x.e).map(x => x.e);
  ok(new Set(emoji).size === emoji.length, `${l} class ${c + 1}: every picture is different`);
  if (c === 1 && !latin(l)) {
    ok(all.every(x => x.base && x.ch.startsWith(x.base)), `${l} class 2: every syllable is a consonant + sign`);
    ok(all.filter(x => x.w).length >= 30, `${l} class 2: picture words for most signs`);
  }
}
// Class 5: Hindi numbers 1-50 as the book spells them; Kannada 1-10 from the book, 11-50 standard Kannada
{
  const N = V.letters('hi', 4), K = V.letters('kn', 4);
  ok(V.classesOf('hi').join() === '0,1,2,3,4,5' && V.classesOf('kn').join() === '0,1,2,3,4' && V.rowsOf('hi', 4).length === 5 && V.rowsOf('kn', 4).length === 5, 'Class 5: five rows of ten in both; Class 6 is Hindi only');
  ok(N.length === 50 && N.every((x, i) => x.num === i + 1 && x.e.startsWith(`${i + 1} · `) && x.r), 'Hindi numbers 1 to 50 in order');
  ok(N[5].ch === 'छः' && N[14].ch === 'पन्द्रह' && N[27].ch === 'अट्ठाईस' && N[49].ch === 'पचास' && N[6].e === '7 · ७' && N[49].e === '50 · ५०' && N[10].r === 'gyārah', 'the Hindi book\'s spellings, both kinds of digits');
  ok(K.length === 50 && K.every((x, i) => x.num === i + 1 && x.r) && new Set(K.map(x => x.ch)).size === 50 && K[10].ch === 'ಹನ್ನೊಂದು' && K[19].ch === 'ಇಪ್ಪತ್ತು' && K[24].ch === 'ಇಪ್ಪತ್ತೈದು' && K[38].ch === 'ಮೂವತ್ತೊಂಬತ್ತು' && K[49].ch === 'ಐವತ್ತು' && K[49].e === '50 · ೫೦' && K.slice(0, 10).map(x => x.ch).join(' ') === 'ಒಂದು ಎರಡು ಮೂರು ನಾಲ್ಕು ಐದು ಆರು ಏಳು ಎಂಟು ಒಂಬತ್ತು ಹತ್ತು' && K[3].e === '4 · ೪' && K[9].e === '10 · ೧೦' && K[3].r === 'nālku' && K[9].r === 'hattu' && V.rowsOf('kn', 4)[0][0] === '1–10', 'Kannada numbers 1 to 50');
  const r = V.newRoom(), h = V.addPlayer(r, 'T');
  V.handle(r, h.id, { t: 'settings', lang: 'hi', cls: 4 }); V.handle(r, h.id, { t: 'settings', set: 4 }); ok(r.settings.cls === 4 && r.settings.set === 4, 'class room: Class 5 in Hindi, row 41-50');
  V.handle(r, h.id, { t: 'settings', lang: 'kn' }); ok(r.settings.cls === 4, 'class room: switching to Kannada keeps Class 5');
  V.handle(r, h.id, { t: 'settings', lang: 'hi', cls: 5 }); ok(r.settings.cls === 5, 'class room: Class 6 in Hindi');
  V.handle(r, h.id, { t: 'settings', lang: 'kn' }); ok(r.settings.cls === 0 && r.settings.set === -1, 'class room: Kannada has no Class 6, back to Class 1');
}
// French: six classes; letters a-z, accents, letter groups, words by topic, numbers 1-50, sentences
{
  const F = c => V.letters('fr', c);
  ok(V.classesOf('fr').join() === '0,1,2,3,4,5' && F(0).map(x => x.ch).join('') === 'abcdefghijklmnopqrstuvwxyz' && F(0).every(x => x.w && x.w.includes(x.ch)), 'French Class 1: a to z, each with a picture word');
  ok(F(1).length === 13 && F(1).every(x => x.say && x.r) && F(2).length === 14 && V.rowsOf('fr', 3).slice(0, 9).map(r => r[0]).join() === 'Vive la France,Salutations,Mon cartable,Famille,Fruits,Légumes,Couleurs,La semaine,Les mois' && V.letters('fr', 3).some(x => x.ch === 'au revoir') && V.rowsOf('fr', 5).map(r => r[0]).slice(0, 4).join() === "je tu il elle,je m'appelle,être,petit petite", 'French: accents (their names are read out), letter groups, words and sentences in the order of the book\'s lessons');
  const N = F(4);
  ok(N.length === 50 && N.every((x, i) => x.num === i + 1 && x.e === String(i + 1)) && new Set(N.map(x => x.ch)).size === 50 && N[15].ch === 'seize' && N[20].ch === 'vingt-et-un' && N[29].ch === 'trente' && N[48].ch === 'quarante-neuf' && N[49].ch === 'cinquante', 'French numbers 1 to 50');
  ok(V.translit('fr', 'chat') === '' && V.classEn('fr', 1) === 'Accents' && V.classEn('fr', 2) === 'Letter groups' && V.classEn('hi', 1) === 'Vowel signs', 'French: no transliteration; its own class names');
  const sy = V.syllableOf('fr', { ch: 'chat' });
  ok(sy.syl === 'a' && sy.wrong.length >= 3 && !sy.wrong.includes('a'), 'French Class 4 gap: the first vowel is left out');
  const r = V.newRoom(), h = V.addPlayer(r, 'T'); V.addPlayer(r, 'A');
  V.handle(r, h.id, { t: 'settings', lang: 'fr', cls: 2, kind: 'hear' }); V.handle(r, h.id, { t: 'start' });
  const q = V.viewFor(r, h.id, new Set([h.id])).question, A = F(2).find(x => x.say === q.say);
  ok(r.settings.lang === 'fr' && q && q.kind === 'hear' && A && q.opts.includes(A.ch) && q.roman === A.r, 'class room in French, letter groups by sound: the word is read out');
}
// Kannada Class 3: the book's three joined-letter lessons, in its order
ok(V.rowsOf('kn', 2).slice(0, 3).map(r => r[1].map(x => x.ch).join(' ')).join(' / ') === 'ಜ್ಜ ಟ್ಟ ಣ್ಣ ಬ್ಬ ವ್ವ / ಕ್ಕ ಗ್ಗ ಚ್ಚ ಡ್ಡ ದ್ದ ಪ್ಪ ಸ್ಸ ಳ್ಳ / ತ್ತ ನ್ನ ಮ್ಮ ಯ್ಯ ಲ್ಲ ರ್ರ', 'Kannada joined letters: the three lessons of the Class 3 book');
// Class 6 (Hindi): sentences with a word left out
{
  const S = V.letters('hi', 5);
  ok(V.rowsOf('hi', 5).length === 10 && S.length >= 60, 'Class 6: ten lessons of sentences');
  for (const x of S) {
    ok(x.blank.split('__').length === 2 && x.ch === x.blank.replace('__', x.ans) && !x.ch.includes('_') && x.m, `${x.blank}: one gap, an English line`);
    ok(x.wrong.length === 3 && new Set([x.ans, ...x.wrong]).size === 4, `${x.blank}: four different words`);
  }
  const r = V.newRoom(), h = V.addPlayer(r, 'T'); V.addPlayer(r, 'A');
  V.handle(r, h.id, { t: 'settings', lang: 'hi', cls: 5, kind: 'hear' }); V.handle(r, h.id, { t: 'start' });
  const q = V.viewFor(r, h.id, new Set([h.id])).question;
  ok(q && q.kind === 'gap' && q.ask === 'gap' && q.blank.includes('__') && q.opts.length === 4 && !q.say && q.hint && !q.e, 'class room, Class 6: a sentence with a gap, four words, English hint, nothing read out');
}
ok(V.letters('hi').length === 50 && V.letters('kn').length === 49, 'letter counts: Hindi 33 + 4 + 13 vowels, Kannada 34 + 15 vowels');
// Hindi: vowels come after the consonant rows (row numbers from before vowels are unchanged), but are taught first
ok(V.rowsOf('hi', 0)[0][1][0].ch === 'क' && V.rowsOf('hi', 0)[V.lessonOrder('hi', 0)[0]][1][0].ch === 'अ', 'Hindi: row 0 is the ka row, lesson 1 is the vowels');
// Kannada: the textbook's 11 lessons in its order, every letter once, and every word made of letters taught so far
{
  const rows = V.rowsOf('kn', 0), taught = new Set();
  ok(rows.length === 11 && rows[0][1].map(x => x.ch).join(' ') === 'ರ ಗ ಸ ದ ಅ' && V.lessonOrder('kn', 0).join() === [...rows.keys()].join(), 'Kannada: 11 lessons, ರ ಗ ಸ ದ ಅ first');
  const full = 'ಅ ಆ ಇ ಈ ಉ ಊ ಋ ಎ ಏ ಐ ಒ ಓ ಔ ಅಂ ಅಃ ಕ ಖ ಗ ಘ ಙ ಚ ಛ ಜ ಝ ಞ ಟ ಠ ಡ ಢ ಣ ತ ಥ ದ ಧ ನ ಪ ಫ ಬ ಭ ಮ ಯ ರ ಲ ವ ಶ ಷ ಸ ಹ ಳ'.split(' ');
  ok(full.every(ch => V.letters('kn').some(x => x.ch === ch)), 'Kannada: the whole alphabet is in the lessons');
  for (const [name, list, words] of rows) {
    for (const x of list) for (const ch of x.ch) taught.add(ch);
    for (const w of [...list.map(x => x.w).filter(Boolean), ...words.split(' ')]) ok([...w].every(ch => taught.has(ch)), `Kannada ${name}: ${w} uses only letters taught so far`);
    ok(V.gapItems('kn', rows.findIndex(r => r[0] === name)).length >= 3, `Kannada ${name}: gap words`);
  }
  ok(V.translit('hi', 'कागज') === 'kāgaj' && V.translit('hi', 'सीढ़ी') === 'sīṛhī' && V.translit('kn', 'ಗುಡಿಸಲು') === 'guḍisalu' && V.translit('hi', 'घंटा') === 'ghanṭā', 'words in English letters');
  ok(V.romanOf('kn', 'ಗರಗಸ') === 'garagasa' && V.romanOf('kn', 'ಅಂಗಳ') === 'aṁgaḷa' && V.romanOf('hi', 'घर') === '', 'Kannada words in English letters');
}
// gap words: each has its letter, can be shown with a gap, and is listed once
for (const l of Object.keys(V.LANGS)) {
  const g = V.gapItems(l, -1), L = V.letters(l);
  ok(g.length >= 60 && new Set(g.map(x => x.w)).size === g.length, `${l}: gap words, none twice`);
  for (const x of g) ok(x.w.includes(L[x.i].ch) && V.blankWord(x.w, L[x.i].ch).includes('__'), `${l}: ${x.w} has ${L[x.i].ch}`);
}

// ── course: lessons in order, four steps each ──
for (const l of Object.keys(V.LANGS)) for (const c of V.classesOf(l)) {
  const order = V.lessonOrder(l, c), n = V.rowsOf(l, c).length;
  ok(order.length === n && new Set(order).size === n, `${l} class ${c + 1}: every row is a lesson once`);
  const st = {};
  let co = V.courseOf(l, c, st);
  const acts = V.stepsOf(c);
  ok(acts.length === (c === 0 ? 5 : c === 4 ? 3 : c === 5 ? 1 : 4) && co.acts.join() === acts.join() && acts.includes('gap') === (c === 0 || c === 3 || c === 5) && acts.includes('trace') === (c < 3), 'Fill the gap is a step in Classes 1, 4 and 6 (the only one in 6); Classes 4 to 6 have no Trace');
  ok(co.done === 0 && co.total === n && co.next.lesson === 0 && co.next.act === acts[0], 'course starts at lesson 1, its first step');
  let steps = 0;
  while (co.next && steps < 500) {
    const before = co.next;
    st[V.starKey(l, c, before.set, before.act)] = 1 + (steps % 3);
    co = V.courseOf(l, c, st); steps++;
    if (co.next) ok(co.next.lesson > before.lesson || (co.next.lesson === before.lesson && acts.indexOf(co.next.act) > acts.indexOf(before.act)), 'course moves forward');
  }
  ok(steps === n * acts.length && co.done === n && !co.next, `${l} class ${c + 1}: ${n} lessons × ${acts.length} steps finish the course`);
  // a step with no stars (a poor round) is not done; stars of another class or language do not count
  ok(V.courseOf(l, c, { [V.starKey(l, c, order[0], acts[0])]: 0 }).next.act === acts[0], 'no stars: step not done');
  ok(V.courseOf(l, c, { [V.starKey(l === 'hi' ? 'kn' : 'hi', c, order[0], acts[0])]: 3, [V.starKey(l, (c + 1) % V.CLASSES, order[0], acts[0])]: 3 }).next.act === acts[0], 'other class or language: not counted');
}
ok(V.starKey('hi', 0, 2, 'trace') === 'hi:2:trace' && V.starKey('kn', 1, -1, 'hear') === 'kn:c1:-1:hear', 'star keys as before');

// ── questions ──
let qn = 0;
for (const l of Object.keys(V.LANGS)) for (const c of V.classesOf(l)) {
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
          if (c === 5) {
            ok(q.kind === 'gap' && q.texts.length === V.OPTIONS && new Set(q.texts).size === V.OPTIONS && q.texts[q.ans] === A.ans && q.blank === A.blank && q.w === A.ch, 'Class 6: the word that fits, among four');
            ok(set < 0 || A.row === set, 'Class 6: from the chosen row');
            continue;
          }
          if (q.texts) { // Class 4 gap: the options are syllables, sent as text with the place of the right one
            const sy = V.syllableOf(l, A);
            ok(c === 3 && q.texts.length === V.OPTIONS && new Set(q.texts).size === V.OPTIONS && q.texts[q.ans] === sy.syl, 'Class 4 gap: four different syllables, the right one marked');
            ok(q.w === A.ch && q.blank === q.w.replace(sy.syl, '__') && q.blank.includes('__') && (latin(l) || sy.syl.includes(A.sign)), `Class 4 gap ${q.w}: the syllable with the row's sign is left out`);
            const words = new Set(V.letters(l, c).map(x => x.ch));
            ok(q.texts.every((t, i) => i === q.ans || !words.has(q.w.replace(sy.syl, t))), `Class 4 gap ${q.w}: no wrong syllable makes another word`);
          } else ok(q.opts.includes(q.a), 'answer among the options');
          ok(set < 0 || A.row === set, `${l} set ${set}: answer from the chosen row`);
          if (q.kind === 'picture') ok(!!A.w, 'picture questions only for letters with a word');
          if (q.kind === 'gap') {
            ok((c === 0 || c === 3) && q.w.includes(A.ch), 'gap questions: Classes 1 and 4, the word has the answer');
            // no wrong option makes another word the game knows, and none is a part of the answer (ಅ / ಅಂ)
            if (!q.texts) for (const i of q.opts) if (i !== q.a) { const o = V.letters(l, c)[i].ch; ok(!o.startsWith(A.ch) && !A.ch.startsWith(o), `gap ${q.w}: ${o} is not a part of ${A.ch}`); }
          }
          // Kannada lessons build on each other: every option is a letter taught by this lesson
          if (l === 'kn' && c === 0) ok(q.opts.every(i => V.letters(l, c)[i].row <= A.row), `kn ${q.kind} ${q.w || A.ch}: options are letters taught so far`);
          if (kind === 'gap') ok(q.kind === (c === 0 || c === 3 ? 'gap' : 'picture') || c === 4 && q.kind === 'picture' || !V.pool(l, c, set).some(x => x.w), 'missing letters only (Classes 2-3: pictures)');
          if (kind === 'hear') ok(q.kind === 'hear', 'sounds only');
          if (kind === 'picture' && V.pool(l, c, set).some(x => x.w)) ok(q.kind === 'picture', 'pictures only');
          const cands = V.pool(l, c, set).filter(x => q.kind !== 'picture' || x.w).length;
          if (cands > 1 && kind !== 'mix' && q.kind !== 'gap') ok(q.a !== prev, 'never the same letter twice in a row');
          // Class 2: the wrong options are the same consonant with other signs (कि or की?)
          if (c === 1 && !latin(l)) ok(q.opts.every(i => V.letters(l, c)[i].base === A.base), `${l} class 2: options share the consonant`);
          // Class 4: every word has its row's sign, and is written out in English letters for phones with no voice
          if (c === 3 && !latin(l)) ok(A.ch.includes(A.sign) && A.r && /^[a-zāīūṛṭḍṇṅñṣṁḥēōḷ ]+$/.test(A.r), `${l} class 4: ${A.ch} (${A.r})`);
          prev = q.a;
        }
      }
    }
  }
}
// a row with no picture words still works for "pictures only" (falls back to sounds)
const conj = V.makeQuestions('kn', 1, 5, 'picture', 5, V.seeded(3)).concat(V.makeQuestions('hi', 1, 11, 'picture', 5, V.seeded(3)));
ok(V.pool('hi', 1, 11).every(x => !x.w) ? conj.slice(5).every(q => q.kind === 'hear') : true, 'a row with no picture words: pictures only falls back to sounds');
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
  V.handle(s, host.id, { t: 'settings', lang: g % 2 ? 'kn' : 'hi', cls: g % 4, count: V.Q_COUNTS[g % 4], kind: V.KINDS[g % 3], qTime: 10 });
  V.handle(s, host.id, { t: 'settings', set: (g % 5) - 1 });
  ok(s.settings.cls === g % 4, 'class setting');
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
