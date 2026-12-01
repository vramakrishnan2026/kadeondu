// Vyanjan: the Hindi and Kannada consonants tab. Letters, words and the class-room rules are in shared/vyanjan.js.
// Practice (one child on their own) runs entirely on the phone: Hear & pick, Picture match, Trace, Memory pairs,
// with stars per row of letters. A class room uses the room server like the other games: app.js calls
// window.KOVyanjan.init(bridge) once, then render / lobby / tick / reset / onTab at the same points as the others.
//
// Sounds come from the phone's own voice (speechSynthesis), which is free. Many Android phones have no Kannada
// voice: then the sound is written in English letters instead ("ka", "kha") and the 🔊 buttons are hidden.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let KO = null, el = null, V = null;
  async function engine() { if (!V) V = await import('./shared/vyanjan.js'); return V; }

  const LANG_KEY = 'ko-vy-lang', CLS_KEY = 'ko-vy-cls', SET_KEY = 'ko-vy-set', STARS_KEY = 'ko-vy-stars';
  let lang = 'hi', cls = 0, set = -1, stars = {};
  const ACTS = [
    { id: 'hear', ico: '🔊', name: 'Hear & pick', sub: 'Listen, find the letter' },
    { id: 'picture', ico: '🖼️', name: 'Picture match', sub: 'Which letter does it start with?' },
    { id: 'gap', ico: '🧩', name: 'Fill the gap', sub: 'Which letter is missing?' }, // Class 1 only
    { id: 'trace', ico: '✍️', name: 'Trace', sub: 'Write it with your finger' },
    { id: 'memory', ico: '🃏', name: 'Memory pairs', sub: 'Find the letter and its picture' },
  ];
  const ROUND = 10;     // questions in a Hear or Picture round
  const TRACES = 5;     // letters in a Trace round
  const PAIRS = 6;      // pairs in Memory

  // ── The phone's voice ──
  const voices = { all: [] };
  function loadVoices() { try { voices.all = window.speechSynthesis?.getVoices() || []; } catch { voices.all = []; } }
  function voiceFor(l) {
    const code = (V?.LANGS[l]?.speech || (l === 'kn' ? 'kn-IN' : 'hi-IN')).toLowerCase();
    const short = code.slice(0, 2);
    const list = voices.all.filter(v => (v.lang || '').replace('_', '-').toLowerCase().startsWith(short));
    return list.find(v => v.lang.replace('_', '-').toLowerCase() === code) || list[0] || null;
  }
  const canSpeak = l => !!voiceFor(l);
  function say(text, l = lang) {
    const v = voiceFor(l);
    if (!v || !text) return false;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v; u.lang = v.lang; u.rate = 0.8;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
      return true;
    } catch { return false; }
  }
  if (window.speechSynthesis) {
    loadVoices();
    try { speechSynthesis.addEventListener('voiceschanged', () => { loadVoices(); if (V) homeRender(); }); } catch {}
  }

  const font = l => (l === 'kn' ? 'vy-kn' : 'vy-hi'); // CSS class with the right letter font
  const L = () => V.letters(lang, cls);
  const starKey = act => V.starKey(lang, cls, set, act); // (Class 1 keeps the keys from before classes)
  // the label of a row of letters: its letters (Classes 1 and 3), or the vowel sign on क (Class 2)
  const rowLabel = (row, c = cls) => (c === 1 || c >= 3 ? row[0] : row[1].map(x => x.ch).join(' '));
  const latin = (l = lang) => !!V?.LANGS[l]?.latin; // French: English letters, accents and letter groups
  const allLabel = (c, l = lang) => (latin(l) ? ['All letters', 'All accents', 'All letter groups', 'All words', 'All numbers', 'All sentences'] : ['All letters', 'All signs', 'All joined letters', 'All words', 'All numbers', 'All sentences'])[c];
  const dots = (...parts) => parts.filter(Boolean).join(' · '); // (French words have no English-letter reading to show)
  // what a picture question asks, by class
  function pictureText(x, ask, c) {
    if (ask === 'gap') return c === 5 ? 'Which word fits?' : c === 3 ? (latin() ? 'Which letter is missing?' : 'Which part is missing?') : x.m ? `${cap(x.m)}: which letter is missing?` : 'Which letter is missing?';
    if (ask === 'word') return `${cap(x.m)}: which word is it?`;
    if (ask === 'has') return latin() ? `${cap(x.m)}: which ${c === 2 ? 'letters fill' : 'letter fills'} the gap?` : `${cap(x.m)}: which ${c === 2 ? 'joined ' : ''}letter fills the gap?`;
    return `${cap(x.m)}: which ${c === 1 ? 'one' : 'letter'} does it start with?`;
  }
  const starText = n => '★'.repeat(n) + '☆'.repeat(3 - n);

  // ── Home: language, row of letters, the four activities, and a class room ──
  function homeRender() {
    if (!V) return;
    const langs = $('vyLangs');
    langs.replaceChildren(...Object.entries(V.LANGS).map(([id, x]) => {
      const b = el('button', 'vy-lang ' + font(id) + (id === lang ? ' on' : ''));
      b.type = 'button';
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === lang ? 'true' : 'false');
      b.append(el('b', '', x.name), el('span', '', x.label));
      b.onclick = () => { lang = id; set = -1; KO.store.set(LANG_KEY, lang); KO.store.set(SET_KEY, set); homeRender(); };
      return b;
    }));
    // Class 1 · 2 · 3, each named in the language (व्यंजन, मात्राएँ, संयुक्ताक्षर) with the English underneath
    if (!V.classesOf(lang).includes(cls)) { cls = 0; set = -1; KO.store.set(CLS_KEY, cls); KO.store.set(SET_KEY, set); } // (a class the language does not have)
    $('vyClasses').replaceChildren(...V.classesOf(lang).map(c => {
      const b = el('button', 'vy-cls' + (c === cls ? ' on' : ''));
      b.type = 'button'; b.dataset.cls = c;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', c === cls ? 'true' : 'false');
      b.append(el('small', '', `Class ${c + 1}`), el('b', font(lang), V.CLASS_NAMES[lang][c]), el('span', '', V.classEn(lang, c) === V.CLASS_NAMES[lang][c] ? '' : V.classEn(lang, c)));
      b.onclick = () => { cls = c; set = -1; KO.store.set(CLS_KEY, cls); KO.store.set(SET_KEY, set); homeRender(); };
      return b;
    }));
    const rows = V.rowsOf(lang, cls);
    const course = V.courseOf(lang, cls, stars);
    courseRender(course, rows);
    const doneSets = new Set(course.lessons.filter(l => l.done).map(l => l.set));
    const chips = [[allLabel(cls), -1], ...rows.map((row, i) => [rowLabel(row), i])];
    $('vySets').replaceChildren(...chips.map(([label, i]) => {
      const b = el('button', 'vy-set ' + (i >= 0 ? font(lang) : '') + (i === set ? ' on' : '') + (doneSets.has(i) ? ' done' : ''), label);
      b.type = 'button';
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === set ? 'true' : 'false');
      b.onclick = () => { set = i; KO.store.set(SET_KEY, set); homeRender(); };
      return b;
    }));
    $('vyActs').replaceChildren(...ACTS.filter(a => V.stepsOf(cls).includes(a.id)).map(a => {
      const b = el('button', 'tile vy-act');
      b.type = 'button'; b.dataset.act = a.id;
      const n = stars[starKey(a.id)] || 0;
      const sub = cls === 5 ? 'Which word fits the sentence?' : cls >= 3 ? { hear: 'Listen, find the word', picture: cls === 4 ? 'Which word is the number?' : 'Which word is it?', memory: cls === 4 ? 'Find the word and its number' : 'Find the word and its picture' }[a.id] || a.sub : a.sub;
      b.append(el('span', 't-ico', a.ico), el('span', 't-title', a.name), el('span', 't-sub', sub), el('span', 'vy-stars' + (n ? ' got' : ''), starText(n)));
      b.onclick = () => startPractice(a.id);
      return b;
    }));
    const noVoice = !canSpeak(lang);
    $('vyVoiceNote').classList.toggle('hidden', !noVoice);
    $('vyVoiceNote').textContent = noVoice ? `This phone has no ${V.LANGS[lang].label} voice, so sounds are written in English letters${latin() ? '' : ' (ka, kha…)'}. To hear them, add the ${V.LANGS[lang].label} voice in the phone's text-to-speech settings.` : '';
  }

  // The course card: the rows of this class as lessons in teaching order, and one button for the next step
  function courseRender(course, rows) {
    const box = $('vyCourse');
    const head = el('div', 'vy-course-head');
    head.append(el('b', '', `Class ${cls + 1} course`), el('span', 'muted small-text', `${course.done} of ${course.total} lessons done`));
    const bar = el('div', 'sc-bar vy-course-bar'); const fill = el('i'); fill.style.width = `${(course.done / course.total) * 100}%`; bar.append(fill);
    box.replaceChildren(head, bar);
    const nx = course.next;
    if (!nx) { box.append(el('p', 'vy-course-line', '🎉 Course finished! Play any row again for more stars.')); return; }
    const a = ACTS.find(x => x.id === nx.act);
    const line = el('p', 'vy-course-line');
    line.append(el('span', '', `Lesson ${nx.lesson + 1}: `), el('b', font(lang), rowLabel(rows[nx.set])));
    const dots = el('span', 'vy-course-steps');
    course.lessons[nx.lesson].steps.forEach((n, k) => dots.append(el('i', n ? 'got' : (course.acts[k] === nx.act ? 'now' : ''), ACTS.find(x => x.id === course.acts[k]).ico)));
    const go = el('button', 'primary big vy-course-go', `${course.done || course.lessons[nx.lesson].steps.some(Boolean) ? 'Continue' : 'Start'}: ${a.name} ›`);
    go.type = 'button'; go.id = 'vyCourseGo';
    go.onclick = () => courseStep(nx);
    box.append(line, dots, go);
  }
  function courseStep(nx) {
    set = nx.set; KO.store.set(SET_KEY, set);
    startPractice(nx.act, true);
  }

  // ── Practice screen ──
  let P = null; // the round on screen: { act, items, i, right, tries, … }
  function practiceShell(title) {
    KO.show('vyanjan');
    $('vyTitle').textContent = title;
    $('vyBody').className = 'vy-body ' + font(lang);
    $('vyFoot').replaceChildren();
    window.scrollTo(0, 0);
  }
  function progress(done, total) {
    $('vyStep').textContent = total ? `${Math.min(done + 1, total)} of ${total}` : '';
    $('vyBar').firstElementChild.style.width = `${total ? (done / total) * 100 : 0}%`;
  }
  function stopPractice() {
    try { speechSynthesis?.cancel(); } catch {}
    P = null;
    KO.show('home');
    homeRender();
  }
  async function startPractice(act, inCourse = false) {
    await engine();
    const a = ACTS.find(x => x.id === act);
    if (act === 'trace') {
      const items = shuffle(V.pool(lang, cls, set)).slice(0, TRACES);
      P = { act, items, i: 0, right: 0, tries: 0 };
    } else if (act === 'memory') {
      let pics = shuffle(V.pool(lang, cls, set).filter(x => x.w));
      if (pics.length < PAIRS) pics = [...pics, ...shuffle(L().filter(x => x.w && !pics.includes(x)))]; // a short row: topped up from the other rows
      pics = pics.slice(0, PAIRS);
      const cards = shuffle(pics.flatMap(x => [{ x, side: 'letter' }, { x, side: 'pic' }]));
      P = { act, cards, open: [], done: 0, moves: 0, lock: false };
    } else {
      P = { act, items: V.makeQuestions(lang, cls, set, act, ROUND), i: 0, right: 0, tries: 0 };
    }
    P.course = inCourse;
    practiceShell(a.name);
    draw();
  }
  function draw() {
    if (!P) return;
    if (P.end) return drawEnd();
    if (P.act === 'trace') return drawTrace();
    if (P.act === 'memory') return drawMemory();
    return drawQuestion();
  }
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function speakBtn(label, text, cls = '') {
    const b = el('button', 'vy-say ' + cls);
    b.type = 'button';
    b.append(el('span', 'vy-say-ico', '🔊'), el('span', '', label));
    b.onclick = () => say(text);
    return b;
  }

  // Hear & pick, Picture match: one question at a time, four big letters
  function drawQuestion() {
    const q = P.items[P.i], A = L()[q.a];
    progress(P.i, P.items.length);
    const body = $('vyBody');
    body.replaceChildren();
    const prompt = el('div', 'vy-prompt');
    if (q.kind === 'hear') {
      if (canSpeak(lang)) {
        prompt.append(el('p', 'vy-ask', cls >= 3 ? 'Listen, then tap the word you hear' : A.say && A.say === A.w ? 'Listen to the word, then tap the letters you hear in it' : 'Listen, then tap the letter you hear'), speakBtn('Hear it again', A.say || A.ch, 'big'));
        if (!P.spoken || P.spoken !== P.i) { P.spoken = P.i; setTimeout(() => say(A.say || A.ch), 250); }
      } else {
        prompt.append(el('p', 'vy-ask', cls >= 3 ? (A.r ? 'Tap the word that reads' : 'Tap the word that means') : latin() && cls < 2 ? 'Tap the letter with this name' : latin() && cls === 2 ? 'Tap the letters that sound like' : 'Tap the letter that sounds like'), el('div', 'vy-roman' + (cls >= 3 || (latin() && cls) ? ' word' : ''), A.r || A.m));
      }
    } else {
      // a picture, or a word with a letter left out (Fill the gap, and picture words that have their letter inside)
      const word = q.kind === 'gap' ? q.w : A.w, ask = q.kind === 'gap' ? 'gap' : V.askOf(A, cls), isPic = word === A.w && (ask !== 'gap' || cls !== 3);
      const hint = cls === 5 ? A.m : cls >= 3 ? A.r || A.m : V.romanOf(lang, word);
      if (isPic) prompt.append(el('div', 'vy-pic' + (cls === 4 ? ' num' : ''), A.e));
      if (ask === 'has' || ask === 'gap') prompt.append(el('div', 'vy-blank' + (cls === 5 ? ' sent' : ''), q.blank || V.blankWord(word, A.ch)));
      prompt.append(el('p', 'vy-ask', pictureText(isPic ? A : {}, ask, cls)));
      // (a picture of a word must not say or spell the word: that is the answer)
      if (ask !== 'word' && cls !== 5 && canSpeak(lang)) prompt.append(speakBtn('Hear the word', word));
      else if (ask === 'gap' && !isPic && hint) prompt.append(el('div', 'vy-roman small', hint));
    }
    body.append(prompt);
    const opts = el('div', 'vy-opts' + ((cls >= 3 && !q.texts) || cls === 5 ? ' words' : ''));
    q.opts.forEach((li, k) => {
      const b = el('button', 'vy-opt', q.texts ? q.texts[k] : L()[li].ch);
      b.type = 'button'; b.dataset.k = k;
      b.onclick = () => pick(k, b);
      opts.append(b);
    });
    body.append(opts);
    const fb = el('div', 'vy-feedback'); fb.id = 'vyFeedback'; fb.setAttribute('aria-live', 'polite');
    body.append(fb);
    $('vyFoot').replaceChildren();
  }
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
  function pick(k, btn) {
    const q = P.items[P.i], A = L()[q.a];
    if (P.answered) return;
    const ok = q.ans != null ? k === q.ans : q.opts[k] === q.a;
    const shown = i => (q.texts ? q.texts[i] : L()[q.opts[i]].ch); // what option i shows
    if (ok) {
      P.answered = true;
      if (!P.tries) P.right++;
      btn.classList.add('right');
      document.querySelectorAll('#vyBody .vy-opt').forEach(b => (b.disabled = true));
      const fb = $('vyFeedback');
      fb.className = 'vy-feedback good';
      const gw = q.kind === 'gap' && q.w !== A.w ? q.w : '', gr = gw && V.romanOf(lang, gw);
      fb.replaceChildren(el('b', '', P.tries ? 'Got it!' : pickCheer()), el('span', '', cls === 5 ? ` ${A.ch} ${A.m}` : cls === 4 ? ' ' + dots(A.ch, A.r, A.e) : cls === 3 ? ' ' + dots(A.ch, A.r) + (A.e ? ` ${A.e} ${A.m}` : '')
        : ' ' + dots(A.ch, A.r) + (gw ? ` · ${gw}` + (gr ? ` (${gr})` : '') : A.w ? ` · ${A.w}${A.wr ? ` (${A.wr})` : ''} ${A.e}` : '')));
      say(cls >= 3 ? A.ch : gw || (A.w && q.kind !== 'hear' ? A.w : A.ch));
      try { navigator.vibrate?.(40); } catch {}
      const next = el('button', 'primary big', P.i + 1 < P.items.length ? 'Next ›' : 'See my stars');
      next.onclick = advance;
      $('vyFoot').replaceChildren(next);
      next.focus({ preventScroll: true });
    } else {
      P.tries++;
      btn.classList.add('wrong'); btn.disabled = true;
      const fb = $('vyFeedback');
      fb.className = 'vy-feedback bad';
      fb.replaceChildren(el('b', '', 'Not that one.'), el('span', '', q.texts ? ` That is ${shown(k)}. Try again!` : ` That is ${shown(k)}${L()[q.opts[k]].r ? ` (${L()[q.opts[k]].r})` : ''}. Try again!`));
      say(shown(k));
    }
  }
  const CHEERS = ['Shabash!', 'Well done!', 'Super!', 'Correct!', 'Great!'];
  const pickCheer = () => CHEERS[Math.floor(Math.random() * CHEERS.length)];
  function advance() {
    P.i++; P.tries = 0; P.answered = false;
    if (P.i >= P.items.length) return finishPractice(P.right, P.items.length);
    draw();
  }
  function finishPractice(right, total) {
    const n = V.starsFor(right, total);
    const key = starKey(P.act);
    const best = Math.max(n, stars[key] || 0);
    const newBest = n > (stars[key] || 0);
    stars[key] = best;
    KO.store.set(STARS_KEY, stars);
    P.end = { right, total, n, newBest };
    draw();
  }
  function drawEnd() {
    const e = P.end;
    $('vyStep').textContent = '';
    $('vyBar').firstElementChild.style.width = '100%';
    const body = $('vyBody');
    body.replaceChildren(
      el('div', 'vy-endstars', starText(e.n)),
      el('p', 'vy-endline', P.act === 'memory' ? `All ${e.total} pairs found in ${e.right} turns` : `${e.right} of ${e.total} right first time`),
      el('p', 'vy-endsub', e.n === 3 ? 'Perfect! Try the next row.' : e.n ? (e.newBest ? 'A new best for this row!' : 'Play again for more stars.') : 'Keep practising, you will get there.'),
    );
    // in the course: the next step (or the next lesson) is the main button
    const nx = P.course ? V.courseOf(lang, cls, stars).next : null;
    const again = el('button', nx ? 'ghost' : 'primary big', 'Play again');
    again.onclick = () => startPractice(P.act, P.course);
    const back = el('button', 'ghost', 'Done');
    back.onclick = stopPractice;
    if (nx) {
      const go = el('button', 'primary big', nx.set === set ? `Next: ${ACTS.find(x => x.id === nx.act).name} ›` : `Lesson ${nx.lesson + 1} ›`);
      go.id = 'vyNextStep';
      go.onclick = () => courseStep(nx);
      $('vyFoot').replaceChildren(back, again, go);
    } else $('vyFoot').replaceChildren(back, again);
  }

  // Trace: draw along the letter with a finger. The check works on a small 96 × 96 copy and compares the child's
  // line with the letter's centre line (the dotted line shown on the letter), not with its filled shape:
  //   cover     – how much of the centre line has the child's line near it (within 3.5 of 96, about a fingertip)
  //   onPath    – how much of the child's line runs near the centre line (a zig-zag or a stray stroke lowers it)
  //   inside    – how much of the child's ink is on the letter at all
  //   parts     – the letter is split 3 × 3; every part with some of the letter in it must be traced at least half
  // A thick finger line that wanders over a fat letter used to pass on filled area alone (owner's screenshot of ख,
  // Dec 2026: a straight stroke for the loop and a zig-zag for the rest was marked right). This version fails it.
  // It checks that the child followed the letter shown; it is not handwriting recognition, and stroke order is not checked.
  const GRID = 96, INK = 0.0525, TOL = 3.5;
  const PASS = { cover: 0.75, onPath: 0.7, inside: 0.85, part: 0.5 };
  function letterFont(px) { return `800 ${px}px ${lang === 'kn' ? '"Baloo Tamma 2"' : '"Baloo 2"'}, "Noto Sans ${lang === 'kn' ? 'Kannada' : 'Devanagari'}", sans-serif`; }
  function paintLetter(ctx, size, ch, style, outline = 0) {
    ctx.font = letterFont(Math.round(size * 0.62));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const m = ctx.measureText(ch);
    // centre the ink, not the text box (Devanagari's top line and Kannada's low marks sit unevenly)
    const asc = m.actualBoundingBoxAscent || size * 0.3, desc = m.actualBoundingBoxDescent || size * 0.3;
    const y = size / 2 + (asc - desc) / 2;
    ctx.fillStyle = style; ctx.strokeStyle = style;
    if (outline) { ctx.lineWidth = outline; ctx.lineJoin = 'round'; ctx.strokeText(ch, size / 2, y); }
    ctx.fillText(ch, size / 2, y);
  }
  function maskOf(drawFn) {
    const c = document.createElement('canvas'); c.width = c.height = GRID;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    drawFn(ctx);
    const d = ctx.getImageData(0, 0, GRID, GRID).data;
    const m = new Uint8Array(GRID * GRID);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 100 ? 1 : 0;
    return m;
  }
  // Zhang–Suen thinning: a filled shape → its one-pixel centre line. Then (for the letter) 3 rounds of trimming
  // loose ends, which removes the little spurs a bold font's corners leave.
  function thin(src, trims = 3) {
    const G = GRID, m = Uint8Array.from(src);
    const at = (x, y) => (x < 0 || y < 0 || x >= G || y >= G ? 0 : m[y * G + x]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const step of [0, 1]) {
        const del = [];
        for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
          if (!m[y * G + x]) continue;
          const n = [at(x, y - 1), at(x + 1, y - 1), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1), at(x - 1, y + 1), at(x - 1, y), at(x - 1, y - 1)];
          const b = n.reduce((a, v) => a + v, 0);
          if (b < 2 || b > 6) continue;
          let a = 0; for (let k = 0; k < 8; k++) if (!n[k] && n[(k + 1) % 8]) a++;
          if (a !== 1) continue;
          if (step === 0 ? (n[0] * n[2] * n[4] || n[2] * n[4] * n[6]) : (n[0] * n[2] * n[6] || n[0] * n[4] * n[6])) continue;
          del.push(y * G + x);
        }
        for (const i of del) m[i] = 0;
        if (del.length) changed = true;
      }
    }
    for (let r = 0; r < trims; r++) {
      const ends = [];
      for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
        if (!m[y * G + x]) continue;
        let b = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && at(x + dx, y + dy)) b++;
        if (b <= 1) ends.push(y * G + x);
      }
      for (const i of ends) m[i] = 0;
    }
    return m;
  }
  // distance from every pixel to the nearest set pixel of a mask (two-pass chamfer, close to straight-line distance)
  function distTo(mask) {
    const G = GRID, D = new Float32Array(G * G), F = 1e6, d1 = 1, d2 = Math.SQRT2;
    for (let i = 0; i < D.length; i++) D[i] = mask[i] ? 0 : F;
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const i = y * G + x; let v = D[i];
      if (x > 0) v = Math.min(v, D[i - 1] + d1);
      if (y > 0) { v = Math.min(v, D[i - G] + d1); if (x > 0) v = Math.min(v, D[i - G - 1] + d2); if (x < G - 1) v = Math.min(v, D[i - G + 1] + d2); }
      D[i] = v;
    }
    for (let y = G - 1; y >= 0; y--) for (let x = G - 1; x >= 0; x--) {
      const i = y * G + x; let v = D[i];
      if (x < G - 1) v = Math.min(v, D[i + 1] + d1);
      if (y < G - 1) { v = Math.min(v, D[i + G] + d1); if (x < G - 1) v = Math.min(v, D[i + G + 1] + d2); if (x > 0) v = Math.min(v, D[i + G - 1] + d2); }
      D[i] = v;
    }
    return D;
  }
  const letterMask = ch => maskOf(ctx => paintLetter(ctx, GRID, ch, '#000'));
  function inkMask(strokes) {
    return maskOf(ctx => {
      ctx.strokeStyle = '#000'; ctx.lineWidth = GRID * INK; ctx.lineCap = ctx.lineJoin = 'round';
      for (const s of strokes) {
        ctx.beginPath();
        s.forEach(([x, y], i) => (i ? ctx.lineTo(x * GRID, y * GRID) : ctx.moveTo(x * GRID, y * GRID)));
        if (s.length === 1) ctx.lineTo(s[0][0] * GRID + 0.1, s[0][1] * GRID);
        ctx.stroke();
      }
    });
  }
  // the scoring itself, on masks (so a test can feed in a trace taken from a real phone)
  function scoreMasks(letter, ink) {
    const G = GRID, path = thin(letter), line = thin(ink, 0); // (the child's line keeps its ends: a short dab, like a dot, must still count)
    const dLine = distTo(line), dPath = distTo(path), dLetter = distTo(letter);
    let P1 = 0, c = 0, K = 0, k = 0, I = 0, n = 0, x0 = G, x1 = 0, y0 = G, y1 = 0;
    for (let i = 0; i < G * G; i++) {
      if (path[i]) { P1++; if (dLine[i] <= TOL) c++; const x = i % G, y = (i / G) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (line[i]) { K++; if (dPath[i] <= TOL) k++; }
      if (ink[i]) { I++; if (dLetter[i] <= 1.5) n++; }
    }
    // the 3 × 3 parts of the letter, and which centre-line pixels were missed (shown in red after a miss)
    const cells = Array.from({ length: 9 }, () => [0, 0]), missed = [];
    for (let i = 0; i < G * G; i++) {
      if (!path[i]) continue;
      const x = i % G, y = (i / G) | 0;
      const cx = Math.min(2, Math.floor((x - x0) * 3 / (x1 - x0 + 1))), cy = Math.min(2, Math.floor((y - y0) * 3 / (y1 - y0 + 1)));
      const cell = cells[cy * 3 + cx]; cell[0]++;
      if (dLine[i] <= TOL) cell[1]++; else missed.push(i);
    }
    const parts = cells.filter(([t]) => t >= 0.06 * P1).map(([t, h]) => h / t);
    return { cover: P1 ? c / P1 : 0, onPath: K ? k / K : 0, inside: I ? n / I : 0, part: parts.length ? Math.min(...parts) : 0, missed };
  }
  function traceScore(ch, strokes) { return scoreMasks(letterMask(ch), inkMask(strokes)); }
  const traceOk = r => r.cover >= PASS.cover && r.onPath >= PASS.onPath && r.inside >= PASS.inside && r.part >= PASS.part;
  function traceHint(r) {
    if (r.inside < PASS.inside) return 'Your line went outside the letter. Clear and try again.';
    if (r.part < PASS.part || r.cover < PASS.cover) return 'You missed the red part. Clear and trace the whole letter along the dots.';
    return 'Follow the dotted line through the middle of the letter. Clear and try again.';
  }
  function drawTrace() {
    const A = P.items[P.i];
    progress(P.i, P.items.length);
    const body = $('vyBody');
    body.replaceChildren();
    const head = el('div', 'vy-trace-head');
    head.append(el('span', 'vy-trace-ch', A.ch), el('span', 'vy-trace-r', A.r));
    if (canSpeak(lang)) head.append(speakBtn('Hear it', A.ch));
    body.append(head, el('p', 'vy-ask', 'Trace the letter along the dotted line'));
    const wrap = el('div', 'vy-pad');
    const cv = el('canvas'); cv.id = 'vyPad'; cv.setAttribute('aria-label', `Trace the letter ${A.r}`);
    wrap.append(cv);
    body.append(wrap);
    const fb = el('div', 'vy-feedback'); fb.id = 'vyFeedback'; fb.setAttribute('aria-live', 'polite');
    body.append(fb);
    P.strokes = []; P.done = false; P.missed = null; P.path = null;
    const clear = el('button', 'ghost', 'Clear'); clear.onclick = () => { P.strokes = []; P.missed = null; padPaint(); fb.className = 'vy-feedback'; fb.textContent = ''; };
    const check = el('button', 'primary big', 'Check'); check.id = 'vyCheck';
    check.onclick = () => {
      if (P.done) return advanceTrace();
      if (!P.strokes.length) { fb.className = 'vy-feedback bad'; fb.textContent = 'Trace the letter first.'; return; }
      const r = traceScore(A.ch, P.strokes);
      if (traceOk(r)) {
        P.done = true;
        if (!P.tries) P.right++;
        fb.className = 'vy-feedback good';
        fb.replaceChildren(el('b', '', pickCheer()), el('span', '', ` You wrote ${A.ch}.`));
        say(A.ch);
        padPaint(true);
        check.textContent = P.i + 1 < P.items.length ? 'Next letter ›' : 'See my stars';
      } else {
        P.tries++;
        fb.className = 'vy-feedback bad';
        fb.textContent = traceHint(r);
        P.missed = r.missed; padPaint();
        if (P.tries >= 2 && !$('vySkip')) {
          const skip = el('button', 'ghost', 'Skip'); skip.id = 'vySkip'; skip.onclick = advanceTrace;
          $('vyFoot').prepend(skip);
        }
      }
    };
    $('vyFoot').replaceChildren(clear, check);
    padSetup(cv);
    if (document.fonts?.load) document.fonts.load(letterFont(60), A.ch).then(() => { if (P) P.path = null; padPaint(); }).catch(() => {});
  }
  function advanceTrace() {
    P.i++; P.tries = 0;
    if (P.i >= P.items.length) return finishPractice(P.right, P.items.length);
    draw();
  }
  let pad = null;
  function padSetup(cv) {
    const size = Math.round(cv.getBoundingClientRect().width) || 300;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = cv.height = Math.round(size * dpr);
    pad = { cv, ctx: cv.getContext('2d'), size: cv.width, cur: null };
    const pt = ev => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (ev.clientY - r.top) / r.height))]; };
    cv.onpointerdown = ev => { if (P?.done) return; ev.preventDefault(); cv.setPointerCapture?.(ev.pointerId); pad.cur = [pt(ev)]; P.strokes.push(pad.cur); padPaint(); };
    cv.onpointermove = ev => { if (!pad.cur) return; ev.preventDefault(); pad.cur.push(pt(ev)); padPaint(); };
    cv.onpointerup = cv.onpointercancel = () => { pad.cur = null; };
    padPaint();
  }
  function padPaint(good = false) {
    if (!pad || !P || P.act !== 'trace') return;
    const { ctx, size } = pad, A = P.items[P.i];
    ctx.clearRect(0, 0, size, size);
    // dotted guide lines, then the faint letter, then the ink
    ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = Math.max(1, size / 300); ctx.setLineDash([size / 60, size / 60]);
    ctx.beginPath(); ctx.moveTo(0, size / 2); ctx.lineTo(size, size / 2); ctx.moveTo(size / 2, 0); ctx.lineTo(size / 2, size); ctx.stroke();
    ctx.setLineDash([]);
    paintLetter(ctx, size, A.ch, good ? 'rgba(60,207,110,.35)' : 'rgba(255,255,255,.2)');
    // the dotted centre line to trace along (worked out once per letter, after the font has loaded)
    if (!P.path) { const m = thin(letterMask(A.ch)); P.path = []; for (let i = 0; i < m.length; i++) if (m[i]) P.path.push(i); }
    const k = size / GRID;
    ctx.fillStyle = good ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.75)';
    for (const i of P.path) { const x = i % GRID, y = (i / GRID) | 0; if ((x + y) % 3) continue; ctx.beginPath(); ctx.arc((x + 0.5) * k, (y + 0.5) * k, k * 0.42, 0, 7); ctx.fill(); }
    // after a miss: the parts of the centre line that were not traced, in red
    if (P.missed && !good) {
      ctx.fillStyle = 'rgba(255,77,82,.95)';
      for (const i of P.missed) { const x = i % GRID, y = (i / GRID) | 0; ctx.beginPath(); ctx.arc((x + 0.5) * k, (y + 0.5) * k, k * 0.75, 0, 7); ctx.fill(); }
    }
    ctx.strokeStyle = good ? '#3ccf6e' : '#ff8a4c'; ctx.lineWidth = size * INK; ctx.lineCap = ctx.lineJoin = 'round';
    for (const s of P.strokes || []) {
      ctx.beginPath();
      s.forEach(([x, y], i) => (i ? ctx.lineTo(x * size, y * size) : ctx.moveTo(x * size, y * size)));
      if (s.length === 1) ctx.lineTo(s[0][0] * size + 0.5, s[0][1] * size);
      ctx.stroke();
    }
  }

  // Memory pairs: a letter and its picture make a pair
  function drawMemory() {
    $('vyStep').textContent = `${P.done} of ${P.cards.length / 2} pairs`;
    $('vyBar').firstElementChild.style.width = `${(P.done / (P.cards.length / 2)) * 100}%`;
    const grid = el('div', 'vy-mem');
    P.cards.forEach((c, i) => {
      const up = c.found || P.open.includes(i);
      const b = el('button', 'vy-card' + (up ? ' up' : '') + (c.found ? ' found' : ''));
      b.type = 'button'; b.dataset.i = i;
      b.setAttribute('aria-label', up ? (c.side === 'letter' ? `Letter ${c.x.r}` : `Picture: ${c.x.m}`) : 'Hidden card');
      if (up) {
        if (c.side === 'letter') b.append(el('span', 'vy-card-ch', c.x.ch));
        else b.append(el('span', 'vy-card-pic', c.x.e), el('span', 'vy-card-w', cls === 4 ? '' : cls === 3 ? c.x.m : c.x.w));
      } else b.append(el('span', 'vy-card-back', '?'));
      b.onclick = () => flip(i);
      grid.append(b);
    });
    $('vyBody').replaceChildren(grid);
    $('vyFoot').replaceChildren(el('p', 'vy-mem-moves muted small-text', `Turns: ${P.moves}`));
  }
  function flip(i) {
    const c = P.cards[i];
    if (P.lock || c.found || P.open.includes(i)) return;
    P.open.push(i);
    if (c.side === 'letter') say(c.x.ch); else if (cls < 3) say(c.x.w);
    if (P.open.length === 2) {
      P.moves++;
      const [a, b] = P.open.map(k => P.cards[k]);
      if (a.x === b.x && a.side !== b.side) {
        a.found = b.found = true; P.done++; P.open = [];
        try { navigator.vibrate?.(40); } catch {}
        drawMemory();
        if (P.done === P.cards.length / 2) setTimeout(() => { if (P?.act === 'memory') finishMemory(); }, 700);
        return;
      }
      P.lock = true;
      drawMemory();
      setTimeout(() => { if (!P || P.act !== 'memory') return; P.open = []; P.lock = false; drawMemory(); }, 1100);
      return;
    }
    drawMemory();
  }
  function finishMemory() {
    const pairs = P.cards.length / 2;
    const n = P.moves <= pairs + 2 ? 3 : P.moves <= pairs * 2 ? 2 : 1;
    const key = starKey('memory');
    const newBest = n > (stars[key] || 0);
    stars[key] = Math.max(n, stars[key] || 0);
    KO.store.set(STARS_KEY, stars);
    P.end = { right: P.moves, total: pairs, n, newBest };
    draw();
  }

  // ───────────────────────────────────────────────────────────
  // Class room
  // ───────────────────────────────────────────────────────────
  let R = null; // { qn, spokenFor, deadlineAt }
  function lobby(s, isHost) {
    const st = s.settings;
    const LG = V ? V.LANGS : null;
    $('vyLangInput').value = st.lang;
    $('vyClassInput').value = String(st.cls || 0);
    fillSets(st.lang, st.cls || 0, st.set);
    $('vyKindInput').value = st.kind;
    $('vyCountInput').value = String(st.count);
    $('vyTimeInput').value = String(st.qTime);
    $('privateInput').checked = !!st.private;
    $('reactionsInput').checked = !!st.reactions;
    const c = st.cls || 0, setName = V ? (st.set >= 0 ? rowLabel(V.rowsOf(st.lang, c)[st.set] || ['', []], c) : allLabel(c, st.lang).toLowerCase()) : '';
    const kindName = { mix: 'a mix', hear: 'sounds', picture: 'pictures', gap: 'missing letters' }[st.kind];
    $('guestSettings').textContent = isHost ? '' : `${LG ? LG[st.lang].label : ''} · Class ${c + 1} · ${setName} · ${st.count} questions (${kindName}) · ${st.qTime} s each` +
      (st.reactions ? ' · 😄 reactions on' : '') + (st.private ? ' · 🔒 private room' : '');
    const n = s.players.length;
    $('startBtn').classList.toggle('hidden', !isHost);
    $('startBtn').disabled = n < 1;
    $('startBtn').textContent = n < 2 ? 'Start quiz (send the link to your class)' : `Start quiz (${n} players)`;
    $('waitHost').classList.toggle('hidden', isHost);
    if (!V) engine().then(() => { if (KO.getS() === s) lobby(s, isHost); }).catch(() => {});
  }
  function fillSets(l, c, cur) {
    const sel = $('vySetInput');
    if (!V) return;
    const want = [['-1', allLabel(c, l)], ...V.rowsOf(l, c).map((row, i) => [String(i), rowLabel(row, c)])];
    if (sel.dataset.key !== l + c) {
      sel.replaceChildren(...want.map(([v, t]) => { const o = el('option', '', t); o.value = v; return o; }));
      sel.dataset.key = l + c;
    }
    sel.value = String(cur);
  }

  function render(s, fresh, firstState) {
    if (!V) { engine().then(() => { if (KO.getS() === s) render(s, fresh, firstState); }).catch(() => KO.toast("Couldn't load the game. Check your connection")); KO.show('vyroom'); return; }
    if (!R) R = { qn: -1, spokenFor: '', deadlineAt: null };
    KO.show('vyroom');
    const isHost = s.hostId === s.you;
    const me = s.players.find(p => p.id === s.you);
    const q = s.question;
    const at = s._at ?? (s._at = Date.now());
    R.deadlineAt = s.phase === 'playing' && s.deadlineIn != null ? at + s.deadlineIn : null;
    R.total = q?.stage === 'show' ? 3500 : s.qTimeMs;
    $('vyroom').className = 'screen ' + font(s.settings.lang);
    const prompt = $('vrPrompt'), opts = $('vrOpts'), note = $('vrNote');

    if (s.phase === 'playing' && q) {
      $('vrCount').textContent = `Question ${q.n + 1} of ${q.total}`;
      $('vrAnswered').textContent = q.stage === 'ask' ? `${q.answeredCount} of ${s.players.length} answered` : '';
      prompt.replaceChildren();
      const speak = canSpeak(s.settings.lang);
      if (q.kind === 'hear') {
        if (speak) {
          const b = el('button', 'vy-say big', ''); b.type = 'button';
          b.append(el('span', 'vy-say-ico', '🔊'), el('span', '', 'Listen'));
          b.onclick = () => say(q.say || q.letter, s.settings.lang);
          prompt.append(b);
        } else prompt.append(el('div', 'vy-roman', q.roman));
        const c4 = (s.settings.cls || 0) >= 3;
        if (c4 && !speak) prompt.lastChild.classList.add('word');
        prompt.append(el('p', 'vy-ask', c4 ? (speak ? 'Tap the word you hear' : latin(s.settings.lang) ? 'Tap the word that means' : 'Tap the word that reads like this') : speak ? (latin(s.settings.lang) && (s.settings.cls || 0) === 2 ? 'Listen to the word, then tap the letters you hear in it' : 'Tap the letter you hear') : latin(s.settings.lang) ? ((s.settings.cls || 0) === 2 ? 'Tap the letters that sound like' : 'Tap the letter with this name') : 'Tap the letter that sounds like this'));
      } else {
        if (q.e) prompt.append(el('div', 'vy-pic' + ((s.settings.cls || 0) === 4 ? ' num' : ''), q.e));
        if (q.blank) prompt.append(el('div', 'vy-blank' + ((s.settings.cls || 0) === 5 ? ' sent' : ''), q.blank));
        prompt.append(el('p', 'vy-ask', pictureText(q, q.ask, s.settings.cls || 0)));
        if ((q.ask === 'has' || q.ask === 'gap') && q.say && speak) { const b = el('button', 'vy-say', ''); b.type = 'button'; b.append(el('span', 'vy-say-ico', '🔊'), el('span', '', 'Hear the word')); b.onclick = () => say(q.say, s.settings.lang); prompt.append(b); }
        else if (q.ask === 'gap' && !q.e && q.hint) prompt.append(el('div', 'vy-roman small', q.hint));
      }
      // say a new sound question once, when it appears
      const key = `${s.round}:${q.n}`;
      if (q.kind === 'hear' && q.stage === 'ask' && R.spokenFor !== key && !firstState) { R.spokenFor = key; setTimeout(() => say(q.say, s.settings.lang), 200); }
      if (q.stage === 'ask' && R.qn !== q.n) { R.qn = q.n; try { navigator.vibrate?.(30); } catch {} }
      const canAnswer = !!me && !s.spectating && q.stage === 'ask' && q.mine == null;
      opts.classList.toggle('words', ((s.settings.cls || 0) >= 3 && q.ask !== 'gap') || (s.settings.cls || 0) === 5);
      opts.replaceChildren(...q.opts.map((ch, k) => {
        const b = el('button', 'vy-opt', ch); b.type = 'button';
        if (q.mine === k) b.classList.add('chosen');
        if (q.stage === 'show') { if (k === q.right) b.classList.add('right'); else if (q.mine === k) b.classList.add('wrong'); }
        b.disabled = !canAnswer;
        b.onclick = () => { if (!canAnswer) return; b.classList.add('chosen'); opts.querySelectorAll('button').forEach(x => (x.disabled = true)); KO.send({ t: 'answer', q: q.n, o: k }); };
        return b;
      }));
      note.className = 'vr-note';
      if (q.stage === 'show') {
        note.classList.add(q.ok ? 'good' : 'bad');
        note.textContent = (s.spectating || !me ? '' : q.mine == null ? '⏰ No answer. ' : q.ok ? `✅ Right! +${q.pts} ` : '❌ ') + q.letter + (q.roman ? ` (${q.roman})` : '') + (q.word ? ` · ${q.word}` + (q.wordRoman ? ` (${q.wordRoman})` : '') : '');
        if (R.spokenFor !== key + 's' && !firstState) { R.spokenFor = key + 's'; if (q.kind !== 'hear' && q.word) say(q.word, s.settings.lang); }
      } else note.textContent = s.spectating ? 'You are watching. You join the next quiz.' : q.mine != null ? 'Answer locked in. Waiting for the others…' : '';
      board(s, q.stage === 'show', 5);
    } else if (s.phase === 'ended' && s.lastRound) {
      $('vrCount').textContent = 'Quiz over';
      $('vrAnswered').textContent = '';
      const top = s.lastRound.ranking[0];
      prompt.replaceChildren(el('div', 'vy-pic', '🏆'), el('p', 'vy-ask', top ? `${top.name} wins with ${top.score} points!` : 'Quiz over'));
      opts.replaceChildren();
      const mine = s.lastRound.ranking.findIndex(r => r.id === s.you);
      note.className = 'vr-note';
      note.textContent = mine >= 0 ? `You came ${ordinal(mine + 1)}: ${s.lastRound.ranking[mine].right} of ${s.lastRound.total} right` : '';
      board(s, false, 8, s.lastRound.ranking);
    }
    $('vrNext').classList.toggle('hidden', !(isHost && s.phase === 'playing'));
    $('vrNext').textContent = q?.stage === 'ask' ? 'Show answer' : 'Next ›';
    $('vrStop').classList.toggle('hidden', !(isHost && s.phase === 'playing'));
    $('vrAgain').classList.toggle('hidden', !(isHost && s.phase === 'ended'));
    $('vrWait').classList.toggle('hidden', !(s.phase === 'ended' && !isHost));
    const w = $('vrWatchers');
    w.classList.toggle('hidden', !s.spectators.length);
    w.textContent = s.spectators.length ? `👀 Joining next quiz: ${s.spectators.map(p => p.name + (p.id === s.you ? ' (you)' : '')).join(', ')}` : '';
    KO.sideRow(s, me ? `You: ${me.score} pts` : '', me);
    tick();
    KO.placeChatTab();
  }
  const ordinal = n => n + (n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th');
  function board(s, showMarks, max, ranking) {
    const list = ranking || s.players.slice().sort((a, b) => b.score - a.score || b.right - a.right);
    const mineAt = list.findIndex(p => p.id === s.you);
    let rows = list.slice(0, max).map((p, i) => [p, i]);
    if (mineAt >= max) rows = [...rows.slice(0, max - 1), [list[mineAt], mineAt]];
    $('vrBoard').replaceChildren(...rows.map(([p, i]) => {
      const live = s.players.find(x => x.id === p.id) || p;
      const li = el('li', p.id === s.you ? 'me' : '');
      li.append(el('span', 'vr-rank', String(i + 1)), el('span', 'vr-name', p.name + (p.id === s.you ? ' (you)' : '')));
      if (showMarks) li.append(el('span', 'vr-mark', live.ok === true ? `✅ +${live.pts}` : live.ok === false ? '❌' : '⏰'));
      else if (s.phase === 'playing' && s.question?.stage === 'ask') li.append(el('span', 'vr-mark', live.answered ? '✔' : '…'));
      li.append(el('b', 'vr-score', String(p.score)));
      return li;
    }));
  }
  function tick() {
    const bar = $('vrTimer');
    if (!R || !R.deadlineAt || $('vyroom').classList.contains('hidden')) { bar.classList.remove('on'); return; }
    const left = Math.max(0, R.deadlineAt - Date.now());
    bar.classList.add('on');
    bar.firstElementChild.style.width = `${Math.min(100, (left / (R.total || 15000)) * 100)}%`;
    bar.classList.toggle('hurry', KO.getS()?.question?.stage === 'ask' && left < 4000);
    bar.classList.toggle('showing', KO.getS()?.question?.stage === 'show');
  }
  function reset() {
    R = null;
    try { speechSynthesis?.cancel(); } catch {}
  }

  function init(bridge) {
    KO = bridge; el = KO.el;
    lang = KO.store.get(LANG_KEY) === 'kn' ? 'kn' : 'hi';
    const sv = KO.store.get(SET_KEY); set = Number.isInteger(sv) ? sv : -1;
    const cv = KO.store.get(CLS_KEY); cls = [0, 1, 2, 3, 4, 5].includes(cv) ? cv : 0;
    stars = KO.store.get(STARS_KEY) || {};
    $('vyBack').onclick = stopPractice;
    $('vyClassBtn').onclick = () => $('createBtn').click();
    $('vyLangInput').onchange = e => KO.send({ t: 'settings', lang: e.target.value });
    $('vySetInput').onchange = e => KO.send({ t: 'settings', set: Number(e.target.value) });
    $('vyClassInput').onchange = e => KO.send({ t: 'settings', cls: Number(e.target.value) });
    $('vyKindInput').onchange = e => KO.send({ t: 'settings', kind: e.target.value });
    $('vyCountInput').onchange = e => KO.send({ t: 'settings', count: Number(e.target.value) });
    $('vyTimeInput').onchange = e => KO.send({ t: 'settings', qTime: Number(e.target.value) });
    $('vrNext').onclick = () => KO.send({ t: 'next' });
    $('vrStop').onclick = () => { if (confirm('End the quiz now? Scores so far are kept.')) KO.send({ t: 'stop' }); };
    $('vrAgain').onclick = () => KO.send({ t: 'start' });
    window.addEventListener('resize', () => { if (P?.act === 'trace' && !$('vyanjan').classList.contains('hidden') && $('vyPad')) padSetup($('vyPad')); });
  }

  window.KOVyanjan = {
    init, render, lobby, tick, reset,
    onTab(id) { if (id === 'vyanjan') engine().then(homeRender).catch(() => {}); },
    open: () => !$('vyanjan').classList.contains('hidden'),
    back: stopPractice,
    _traceScore: (ch, strokes) => traceScore(ch, strokes), // test hooks
    _scoreMasks: (letter, ink) => scoreMasks(Uint8Array.from(letter), Uint8Array.from(ink)),
    _thin: ch => Array.from(thin(letterMask(ch))),
    _p: () => P,
    _say: say,
    logText(e) {
      switch (e.k) {
        case 'vstart': return `Quiz ${e.r} started: ${e.total} questions`;
        case 'vshow': return `${e.right} of ${e.of} got it right`;
        case 'vend': return e.p ? `${e.p} won the quiz with ${e.score} points` : 'Quiz over';
        default: return '';
      }
    },
  };
})();
