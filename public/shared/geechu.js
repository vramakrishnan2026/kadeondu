// Geechu ("scribble" in Kannada): one player draws a word, the others race to guess it.
// Rules only: who draws, the words, the clock, the letter hints and the points. The drawing itself never comes
// here: strokes are passed straight from the drawer's phone to the others by the room server (relayInk in
// worker.js) and are never stored. The same file runs on the server and in the tests.
//
// Two ways to guess, decided by the words in use:
//   type : English words. Letter blanks show how long the word is, letters appear as hints, players type guesses.
//   pick : Kannada and Hindi words. Typing those scripts on a phone is slow, so each player picks one of four words.

export const GAME = 'geechu';
export const MAX_PLAYERS = 8;
export const MIN_PLAYERS = 2;
export const ROUNDS = [2, 3, 4, 5];
export const DRAW_TIMES = [40, 60, 80, 100, 120];
export const PACKS = { mix: 'Everyday + Indian', en: 'Everyday English', in: 'Indian flavour', own: "Host's own words", kn: 'ಕನ್ನಡ Kannada', hi: 'हिन्दी Hindi' };
export const PICK_MS = 15000;      // the drawer has this long to choose a word (then one is chosen for them)
export const SHOW_MS = 6000;       // how long the word and the points stay up after a turn
export const CHOICES = 3;          // words the drawer chooses from
export const OPTIONS = 4;          // words to pick from in a Kannada or Hindi room
export const OWN_MIN = 5, OWN_MAX = 150, WORD_MAX = 24;
export const GUESS_MAX = 40;
export const GUESS_GAP_MS = 600;
const FEED_MAX = 30;
const LOG_MAX = 40;

// ── Words. Things that can be drawn in a minute. Written for this game (not taken from a textbook or another game). ──
const EN = ('cat dog fish bird cow horse elephant monkey snake frog butterfly spider lion tiger rabbit duck owl bee ant mouse ' +
  'giraffe zebra camel crocodile turtle shark whale octopus crab snail penguin bat hen goat sheep pig bear fox deer parrot ' +
  'apple banana mango grapes orange carrot tomato onion potato chilli pumpkin watermelon pineapple lemon bread egg cake pizza burger biscuit milk cheese popcorn lollipop ' +
  'tree flower leaf sun moon star cloud rain rainbow mountain river island volcano lightning snowman beach cave waterfall ' +
  'house door window chair table bed lamp clock key lock book pencil scissors bag bottle cup spoon knife plate bowl fork ' +
  'phone television computer camera radio torch battery car bus train bicycle boat aeroplane rocket helicopter tractor ambulance ship ' +
  'ball kite drum guitar piano whistle hat shoe sock shirt glasses umbrella watch ring crown necklace glove scarf belt ' +
  'eye ear nose hand foot tooth heart bone moustache ladder bridge road tent candle balloon gift flag bell hammer saw nail ' +
  'broom bucket comb toothbrush soap mirror fan envelope map anchor robot ghost dragon castle swing slide seesaw ' +
  'doctor farmer teacher pirate clown king queen baby chef painter sleeping running swimming dancing fishing crying laughing ' +
  'pillow blanket stairs fence gate well chimney pond nest web feather egg cage basket rope chain magnet rocket igloo')
  .split(' ');
const EN_TWO = ['ice cream', 'light bulb', 'traffic light', 'washing machine', 'tooth brush', 'fire engine', 'birthday cake', 'school bus', 'paper boat', 'hot air balloon', 'shooting star', 'treasure map', 'bow and arrow', 'water bottle', 'post box'];
const IN = ['auto rickshaw', 'dosa', 'idli', 'samosa', 'chai', 'coconut', 'banana leaf', 'rangoli', 'diya', 'cricket bat', 'wicket', 'temple', 'peacock', 'sari', 'turban', 'bindi', 'bangles', 'mehndi',
  'tabla', 'sitar', 'veena', 'flute', 'lotus', 'banyan tree', 'cobra', 'bullock cart', 'scooter', 'metro', 'lorry', 'traffic jam', 'pothole', 'chapati', 'biryani', 'laddu', 'jalebi', 'pani puri',
  'vada', 'tiffin box', 'pressure cooker', 'coconut tree', 'jasmine', 'firecracker', 'lantern', 'taj mahal', 'mosquito', 'mosquito net', 'ceiling fan', 'lungi', 'kurta', 'chappal',
  'carrom board', 'ludo', 'kabaddi', 'hockey stick', 'jackfruit', 'sugarcane', 'tender coconut', 'filter coffee', 'lassi', 'pickle jar', 'rupee', 'post box', 'garland', 'wedding', 'monsoon',
  'elephant ride', 'snake charmer', 'kite flying', 'holi', 'crackers', 'tulsi plant', 'bullet bike', 'toll gate', 'railway station', 'chaiwala', 'cow on the road', 'pongal pot', 'mango pickle', 'steel tumbler'];
// [word, what it means in English]. The meaning is shown to the drawer, and to everyone once the turn is over.
const HI = [['सूरज', 'sun'], ['चाँद', 'moon'], ['तारा', 'star'], ['पेड़', 'tree'], ['फूल', 'flower'], ['घर', 'house'], ['पानी', 'water'], ['आग', 'fire'], ['बिल्ली', 'cat'], ['कुत्ता', 'dog'],
  ['गाय', 'cow'], ['हाथी', 'elephant'], ['घोड़ा', 'horse'], ['बंदर', 'monkey'], ['शेर', 'lion'], ['मछली', 'fish'], ['चिड़िया', 'bird'], ['तितली', 'butterfly'], ['साँप', 'snake'], ['मोर', 'peacock'],
  ['आम', 'mango'], ['केला', 'banana'], ['सेब', 'apple'], ['अंगूर', 'grapes'], ['रोटी', 'roti'], ['दूध', 'milk'], ['अंडा', 'egg'], ['किताब', 'book'], ['कलम', 'pen'], ['कुर्सी', 'chair'],
  ['मेज़', 'table'], ['दरवाज़ा', 'door'], ['खिड़की', 'window'], ['घड़ी', 'clock'], ['चाबी', 'key'], ['छाता', 'umbrella'], ['जूता', 'shoe'], ['टोपी', 'cap'], ['गेंद', 'ball'], ['पतंग', 'kite'],
  ['नाव', 'boat'], ['गाड़ी', 'car'], ['बस', 'bus'], ['रेलगाड़ी', 'train'], ['साइकिल', 'bicycle'], ['हवाई जहाज़', 'aeroplane'], ['आँख', 'eye'], ['कान', 'ear'], ['नाक', 'nose'], ['हाथ', 'hand'],
  ['पैर', 'foot'], ['दाँत', 'tooth'], ['बादल', 'cloud'], ['बारिश', 'rain'], ['पहाड़', 'mountain'], ['नदी', 'river'], ['दीया', 'lamp'], ['ढोल', 'drum'], ['चश्मा', 'glasses'], ['ताला', 'lock']];
const KN = [['ಸೂರ್ಯ', 'sun'], ['ಚಂದ್ರ', 'moon'], ['ನಕ್ಷತ್ರ', 'star'], ['ಮರ', 'tree'], ['ಹೂವು', 'flower'], ['ಮನೆ', 'house'], ['ನೀರು', 'water'], ['ಬೆಂಕಿ', 'fire'], ['ಬೆಕ್ಕು', 'cat'], ['ನಾಯಿ', 'dog'],
  ['ಹಸು', 'cow'], ['ಆನೆ', 'elephant'], ['ಕುದುರೆ', 'horse'], ['ಕೋತಿ', 'monkey'], ['ಸಿಂಹ', 'lion'], ['ಹುಲಿ', 'tiger'], ['ಮೀನು', 'fish'], ['ಹಕ್ಕಿ', 'bird'], ['ಚಿಟ್ಟೆ', 'butterfly'], ['ಹಾವು', 'snake'],
  ['ನವಿಲು', 'peacock'], ['ಮಾವಿನ ಹಣ್ಣು', 'mango'], ['ಬಾಳೆಹಣ್ಣು', 'banana'], ['ಸೇಬು', 'apple'], ['ದ್ರಾಕ್ಷಿ', 'grapes'], ['ಹಾಲು', 'milk'], ['ಮೊಟ್ಟೆ', 'egg'], ['ಪುಸ್ತಕ', 'book'], ['ಕುರ್ಚಿ', 'chair'], ['ಮೇಜು', 'table'],
  ['ಬಾಗಿಲು', 'door'], ['ಕಿಟಕಿ', 'window'], ['ಗಡಿಯಾರ', 'clock'], ['ಬೀಗ', 'lock'], ['ಕೊಡೆ', 'umbrella'], ['ಚಪ್ಪಲಿ', 'sandal'], ['ಟೋಪಿ', 'cap'], ['ಚೆಂಡು', 'ball'], ['ಗಾಳಿಪಟ', 'kite'], ['ದೋಣಿ', 'boat'],
  ['ಕಾರು', 'car'], ['ಬಸ್ಸು', 'bus'], ['ರೈಲು', 'train'], ['ಸೈಕಲ್', 'bicycle'], ['ವಿಮಾನ', 'aeroplane'], ['ಕಣ್ಣು', 'eye'], ['ಕಿವಿ', 'ear'], ['ಮೂಗು', 'nose'], ['ಕೈ', 'hand'], ['ಕಾಲು', 'leg'],
  ['ಹಲ್ಲು', 'tooth'], ['ಮೋಡ', 'cloud'], ['ಮಳೆ', 'rain'], ['ಬೆಟ್ಟ', 'hill'], ['ನದಿ', 'river'], ['ದೀಪ', 'lamp'], ['ತೆಂಗಿನಕಾಯಿ', 'coconut'], ['ಕನ್ನಡಕ', 'glasses'], ['ಎಲೆ', 'leaf'], ['ಕಪ್ಪೆ', 'frog'],
  ['ಇರುವೆ', 'ant'], ['ಕೋಳಿ', 'hen'], ['ಮೊಲ', 'rabbit']];

const uniq = list => [...new Set(list)];
const asEntries = list => uniq(list).map(w => ({ w }));
const BUILT = {
  en: asEntries([...EN, ...EN_TWO]),
  in: asEntries(IN),
  mix: asEntries([...EN, ...EN_TWO, ...IN]),
  hi: HI.map(([w, g]) => ({ w, g })),
  kn: KN.map(([w, g]) => ({ w, g })),
};
export const packOf = p => (Object.prototype.hasOwnProperty.call(PACKS, p) ? p : 'mix');
export const modeOf = pack => (pack === 'kn' || pack === 'hi' ? 'pick' : 'type');
export const wordsOf = (st) => (packOf(st.pack) === 'own' ? (st.words || []).map(w => ({ w })) : BUILT[packOf(st.pack)]);
export const packSize = p => (BUILT[p] ? BUILT[p].length : 0);

// The host's own list: one word or short phrase per line (commas work too).
export function cleanWords(text) {
  const out = [], seen = new Set();
  for (const raw of String(text || '').slice(0, 6000).split(/[\n,;]+/)) {
    const w = raw.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, WORD_MAX).trim();
    const key = norm(w);
    if (key.length < 2 || seen.has(key)) continue;
    seen.add(key); out.push(w);
    if (out.length >= OWN_MAX) break;
  }
  return out;
}

// What counts as the same word: letters and digits only, any case ("Ice-Cream" = "ice cream").
export function norm(t) {
  return String(t || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
}
// A near miss, told to that player only: one letter out (two for long words).
export function isClose(guess, word) {
  const a = norm(guess), b = norm(word);
  if (a === b || b.length < 4 || Math.abs(a.length - b.length) > 2) return false;
  const max = b.length >= 8 ? 2 : 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length] <= max;
}
// Letter blanks only for plain English letters; other scripts do not split into letters cleanly.
const maskable = w => /^[A-Za-z][A-Za-z '-]*$/.test(w);
const letterSpots = w => [...w].map((ch, i) => (/[A-Za-z]/.test(ch) ? i : -1)).filter(i => i >= 0);
export function hintCount(w) {
  if (!maskable(w)) return 0;
  const n = letterSpots(w).length;
  return n <= 3 ? 0 : n <= 5 ? 1 : n <= 8 ? 2 : 3;
}
const HINT_AT = { 1: [0.5], 2: [0.45, 0.7], 3: [0.4, 0.6, 0.8] }; // how far through the drawing time each letter appears
export function maskOf(w, order, shown) {
  if (!maskable(w)) return null;
  const open = new Set(order.slice(0, shown));
  return [...w].map((ch, i) => (/[A-Za-z]/.test(ch) && !open.has(i) ? '_' : ch)).join('');
}
// Quick guesses score most: 50 to 150.
export const pointsFor = (msLeft, msTotal) => 50 + Math.round(100 * Math.max(0, Math.min(1, msLeft / msTotal)));

function cryptoRand() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}
let rand = cryptoRand;
export const _test = { rand(fn) { rand = fn || cryptoRand; } };
function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export function randomId(len = 16) {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const b = new Uint8Array(len);
  crypto.getRandomValues(b);
  return Array.from(b, x => abc[x % abc.length]).join('');
}

export function newRoom() {
  return {
    game: GAME,
    phase: 'lobby',  // lobby | playing | ended
    players: [],     // { id, token, name, score }
    spectators: [],  // came in during a turn: they are seated when the next turn starts
    hostId: null,
    settings: { rounds: 3, drawTime: 80, pack: 'mix', words: [], private: false, reactions: false },
    round: 0,        // which round is on (everyone draws once a round)
    turnNo: 0,       // goes up with every turn; the drawing on the phones belongs to one turn number
    drawerId: null,
    drawn: [],       // who has drawn in this round
    stage: 'pick',   // pick (drawer chooses a word) | draw | show (the word and the points)
    choices: [],
    word: null,      // { w, g? }
    opts: null,      // pick rooms: the four words on offer
    got: {},         // { playerId: points } for this turn
    tried: {},       // pick rooms: who picked a wrong word (one pick each)
    hintOrder: [], hints: 0,
    drawStart: 0, drawEnds: 0,
    feed: [],        // this turn's guesses: { n, p, text } wrong, { n, p, ok: true } right
    used: [],        // words already drawn in this game
    lastTurn: null,  // { w, g, drawerId, drawer, gains: { id: pts }, all }
    deadline: null,
    roundEndsAt: null,
    lastRound: null, // { ranking: [{ id, name, score }] }
    log: [],
    seq: 0,
  };
}
function log(s, entry) {
  s.seq++;
  s.log.push({ n: s.seq, ...entry });
  if (s.log.length > LOG_MAX) s.log.splice(0, s.log.length - LOG_MAX);
}
const playerById = (s, id) => s.players.find(p => p.id === id);
const spectatorById = (s, id) => (s.spectators || []).find(p => p.id === id);
const firstHuman = s => [...s.players, ...(s.spectators || [])][0]?.id ?? null;
function cleanName(name) {
  const n = String(name || '').replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 20);
  return n || 'Player';
}
function uniqueName(s, name) {
  let n = name, i = 2;
  const all = [...s.players, ...(s.spectators || [])];
  while (all.some(p => p.name.toLowerCase() === n.toLowerCase())) n = `${name} ${i++}`;
  return n;
}

export function addPlayer(s, name) {
  const p = { id: randomId(10), token: randomId(24), name: uniqueName(s, cleanName(name)), score: 0 };
  if (s.phase === 'playing' || s.players.length >= MAX_PLAYERS) {
    s.spectators ||= [];
    s.spectators.push(p);
    log(s, { k: 'watch', p: p.name, full: s.phase !== 'playing' });
  } else {
    s.players.push(p);
    log(s, { k: 'join', p: p.name });
  }
  if (!s.hostId) s.hostId = p.id;
  return p;
}
function seatSpectators(s) {
  while (s.spectators?.length && s.players.length < MAX_PLAYERS) { const p = s.spectators.shift(); p.score = p.score || 0; s.players.push(p); }
}
export function removePlayer(s, id, kind = 'leave') {
  const si = (s.spectators || []).findIndex(p => p.id === id);
  if (si >= 0) {
    const [sp] = s.spectators.splice(si, 1);
    log(s, { k: kind, p: sp.name });
  } else {
    const i = s.players.findIndex(p => p.id === id);
    if (i < 0) return;
    const [p] = s.players.splice(i, 1);
    log(s, { k: kind, p: p.name });
    delete s.got[id]; delete s.tried[id];
    if (s.phase === 'playing') {
      if (s.players.length < MIN_PLAYERS) finish(s);
      else if (s.drawerId === id) { // the drawer has gone: the word is shown and the turn is over
        if (s.stage === 'pick') nextTurn(s);
        else if (s.stage === 'draw') endTurn(s);
      } else if (s.stage === 'draw' && everyoneDone(s)) endTurn(s);
    }
  }
  if (s.hostId === id) s.hostId = firstHuman(s);
  if (s.phase !== 'playing') seatSpectators(s);
}

export function startRound(s) {
  seatSpectators(s);
  if (s.players.length < MIN_PLAYERS) return 'Geechu needs at least 2 players';
  if (packOf(s.settings.pack) === 'own' && (s.settings.words || []).length < OWN_MIN) return `Add at least ${OWN_MIN} words of your own first`;
  for (const p of s.players) p.score = 0;
  s.phase = 'playing';
  s.round = 1; s.drawn = []; s.used = []; s.lastRound = null; s.lastTurn = null;
  log(s, { k: 'gstart', rounds: s.settings.rounds });
  startTurn(s, s.players[0]);
  return null;
}
function startTurn(s, drawer, now = Date.now()) {
  s.turnNo++;
  s.drawerId = drawer.id;
  s.stage = 'pick';
  s.word = null; s.opts = null; s.got = {}; s.tried = {}; s.feed = []; s.hints = 0; s.hintOrder = [];
  const all = wordsOf(s.settings);
  let pool = all.filter(x => !s.used.includes(x.w));
  if (pool.length < CHOICES) { // every word has been drawn: start the list again, but not with the word just drawn
    s.used = s.used.slice(-1);
    pool = all.filter(x => !s.used.includes(x.w));
  }
  s.choices = shuffle(pool).slice(0, CHOICES);
  s.deadline = now + PICK_MS;
  log(s, { k: 'gturn', p: drawer.name, id: drawer.id, r: s.round });
}
function choose(s, i, now = Date.now()) {
  const word = s.choices[i] || s.choices[0];
  s.word = word;
  s.used.push(word.w);
  s.drawn.push(s.drawerId);
  s.stage = 'draw';
  s.drawStart = now;
  s.drawEnds = now + s.settings.drawTime * 1000;
  s.hintOrder = shuffle(letterSpots(word.w));
  s.hints = 0;
  if (modeOf(s.settings.pack) === 'pick') {
    const others = shuffle(wordsOf(s.settings).filter(x => x.w !== word.w)).slice(0, OPTIONS - 1);
    s.opts = shuffle([word, ...others]).map(x => x.w);
  }
  s.choices = [];
  s.deadline = nextStop(s);
}
// the next moment the clock matters: a letter hint, or the end of the drawing time
function nextStop(s) {
  const at = HINT_AT[hintCount(s.word.w)] || [];
  return s.hints < at.length ? s.drawStart + Math.round(at[s.hints] * s.settings.drawTime * 1000) : s.drawEnds;
}
const guessers = s => s.players.filter(p => p.id !== s.drawerId);
const everyoneDone = s => guessers(s).length > 0 && guessers(s).every(p => s.got[p.id] != null || s.tried[p.id]);
function endTurn(s, now = Date.now()) {
  const drawer = playerById(s, s.drawerId);
  const gains = { ...s.got };
  const g = guessers(s);
  // the drawer earns the average of what the guessers earned: a clear, quick drawing pays
  const mine = g.length ? Math.round(Object.values(s.got).reduce((a, b) => a + b, 0) / g.length) : 0;
  if (drawer) { drawer.score += mine; gains[drawer.id] = mine; }
  const right = Object.keys(s.got).length;
  s.lastTurn = { w: s.word.w, g: s.word.g || '', drawerId: s.drawerId, drawer: drawer?.name || '', gains, right, of: g.length };
  s.stage = 'show';
  s.deadline = now + SHOW_MS;
  log(s, { k: 'gword', w: s.word.w, right, of: g.length });
}
function nextTurn(s, now = Date.now()) {
  seatSpectators(s);
  if (s.players.length < MIN_PLAYERS) return finish(s);
  let next = s.players.find(p => !s.drawn.includes(p.id));
  if (!next) {
    if (s.round >= s.settings.rounds) return finish(s);
    s.round++; s.drawn = [];
    next = s.players[0];
  }
  startTurn(s, next, now);
}
function finish(s) {
  s.phase = 'ended'; s.deadline = null; s.stage = 'pick'; s.drawerId = null; s.word = null; s.opts = null; s.choices = []; s.feed = [];
  const ranking = s.players.slice().sort((a, b) => b.score - a.score).map(p => ({ id: p.id, name: p.name, score: p.score }));
  s.lastRound = { ranking };
  log(s, { k: 'gend', p: ranking[0]?.name || '', score: ranking[0]?.score || 0 });
  seatSpectators(s);
}
// the clock: a word is chosen for a slow drawer, a hint letter appears, the drawing time ends, the points move on
function step(s, now) {
  if (s.stage === 'pick') choose(s, Math.floor(rand() * Math.max(1, s.choices.length)), now);
  else if (s.stage === 'draw') {
    if (now >= s.drawEnds) endTurn(s, now);
    else { s.hints++; s.deadline = nextStop(s); }
  } else nextTurn(s, now);
}
export function timeoutMove(s, now = Date.now()) {
  if (s.phase !== 'playing' || !s.deadline || now < s.deadline) return false;
  step(s, now);
  return true;
}
export function refreshDeadline() {}
export function roundTimeUp() { return false; }
// Room chat: a message that contains the word while it is being drawn is refused (see onChat in worker.js).
export function chatBlocked(s, pid, text) {
  return s.phase === 'playing' && s.stage === 'draw' && !!s.word && norm(text).includes(norm(s.word.w));
}

export function handle(s, pid, msg) {
  const p = playerById(s, pid) || spectatorById(s, pid);
  if (!p) return { error: 'You are not in this room' };
  const watching = !playerById(s, pid);
  const isHost = s.hostId === pid;
  const t = msg?.t;

  if (t === 'settings') {
    if (!isHost) return { error: 'Only the host can change settings' };
    if (s.phase === 'playing') return { error: 'Change settings between games' };
    const st = s.settings;
    if (ROUNDS.includes(msg.rounds)) st.rounds = msg.rounds;
    if (DRAW_TIMES.includes(msg.drawTime)) st.drawTime = msg.drawTime;
    if (typeof msg.pack === 'string' && PACKS[msg.pack]) st.pack = msg.pack;
    if (typeof msg.words === 'string') st.words = cleanWords(msg.words);
    for (const k of ['private', 'reactions']) if (typeof msg[k] === 'boolean') st[k] = msg[k];
    return {};
  }
  if (t === 'start') {
    if (!isHost) return { error: 'Only the host can start' };
    if (s.phase === 'playing') return { error: 'The game is already running' };
    const e = startRound(s);
    return e ? { error: e } : {};
  }
  if (t === 'addbot') return { error: 'No computer players in Geechu' };
  if (t === 'rename') {
    const name = cleanName(msg.name);
    if (name === p.name) return {};
    p.name = '';
    p.name = uniqueName(s, name);
    return {};
  }
  if (t === 'kick' || t === 'kickidle') {
    if (!isHost) return { error: 'Only the host can remove players' };
    if (msg.target === pid) return { error: 'Use Leave instead' };
    if (!playerById(s, msg.target) && !spectatorById(s, msg.target)) return { error: 'No such player' };
    removePlayer(s, msg.target, 'kick');
    return { kick: msg.target };
  }
  if (t === 'leave') {
    removePlayer(s, pid, 'leave');
    return { kick: pid };
  }
  if (s.phase !== 'playing') return { error: 'No game running' };
  if (t === 'skipturn' || t === 'next') { // host: move things on (a drawer who has gone quiet)
    if (!isHost) return { error: 'Only the host can do that' };
    if (s.stage === 'draw') endTurn(s); else step(s, Date.now());
    return {};
  }
  if (t === 'stop') {
    if (!isHost) return { error: 'Only the host can end the game' };
    finish(s);
    return {};
  }
  if (watching) return { error: 'You join at the next turn' };
  if (t === 'word') {
    if (pid !== s.drawerId || s.stage !== 'pick') return { error: 'Not your word to choose' };
    if (!Number.isInteger(msg.i) || msg.i < 0 || msg.i >= s.choices.length) return { error: 'Pick one of the words' };
    choose(s, msg.i);
    return {};
  }
  if (t === 'guess') {
    if (s.stage !== 'draw') return { error: 'Wait for the drawing' };
    if (pid === s.drawerId) return { error: 'You are drawing this one' };
    if (s.got[pid] != null) return { error: 'You have got it already' };
    const now = Date.now();
    const pick = modeOf(s.settings.pack) === 'pick';
    let ok;
    if (pick) {
      if (s.tried[pid]) return { error: 'One pick each' };
      if (!Number.isInteger(msg.o) || msg.o < 0 || msg.o >= (s.opts || []).length) return { error: 'Pick one of the words' };
      ok = s.opts[msg.o] === s.word.w;
      if (!ok) { s.tried[pid] = msg.o + 1; feed(s, { p: p.name, miss: true }); }
    } else {
      const text = String(msg.text || '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, GUESS_MAX);
      if (!norm(text)) return { error: 'Type a guess' };
      if (now - (p.guessAt || 0) < GUESS_GAP_MS) return { error: 'Slow down a little' };
      p.guessAt = now;
      ok = norm(text) === norm(s.word.w);
      if (!ok) feed(s, { p: p.name, text, ...(isClose(text, s.word.w) ? { c: pid } : {}) });
    }
    if (ok) {
      const pts = pointsFor(s.drawEnds - now, s.settings.drawTime * 1000);
      s.got[pid] = pts;
      p.score += pts;
      feed(s, { p: p.name, ok: true });
    }
    if (everyoneDone(s)) endTurn(s, now);
    return {};
  }
  return { error: 'Unknown action' };
}
function feed(s, item) {
  s.seq++;
  s.feed.push({ n: s.seq, ...item });
  if (s.feed.length > FEED_MAX) s.feed.splice(0, s.feed.length - FEED_MAX);
}

export function viewFor(s, pid, online) {
  const me = playerById(s, pid);
  const playing = s.phase === 'playing';
  const drawing = playing && s.drawerId === pid;
  const show = playing && s.stage === 'show';
  const st = s.settings;
  const mode = modeOf(st.pack);
  const isHost = s.hostId === pid;
  const now = Date.now();
  const total = !playing ? 0 : s.stage === 'pick' ? PICK_MS : s.stage === 'draw' ? st.drawTime * 1000 : SHOW_MS;
  const ends = !playing ? null : s.stage === 'draw' ? s.drawEnds : s.deadline;
  return {
    t: 'state',
    game: GAME,
    you: pid,
    phase: s.phase,
    round: s.round,
    hostId: s.hostId,
    // the host's own words stay with the host: everyone else sees only how many there are
    settings: { rounds: st.rounds, drawTime: st.drawTime, pack: packOf(st.pack), wordCount: packOf(st.pack) === 'own' ? (st.words || []).length : packSize(packOf(st.pack)), private: !!st.private, reactions: !!st.reactions, ...(isHost ? { words: st.words || [] } : {}) },
    players: s.players.map(p => ({
      id: p.id, name: p.name, score: p.score || 0, online: online.has(p.id), bot: false, idleOut: false,
      drawing: playing && p.id === s.drawerId,
      got: playing && s.stage !== 'pick' && s.got[p.id] != null,
      missed: playing && s.stage !== 'pick' && !!s.tried[p.id],
      ...(show && s.lastTurn?.gains[p.id] != null ? { gain: s.lastTurn.gains[p.id] } : {}),
    })),
    spectating: !me && !!spectatorById(s, pid),
    spectators: (s.spectators || []).map(p => ({ id: p.id, name: p.name, online: online.has(p.id) })),
    turn: playing ? {
      no: s.turnNo, drawerId: s.drawerId, drawer: playerById(s, s.drawerId)?.name || '', stage: s.stage, round: s.round, rounds: st.rounds, mode,
      ...(s.stage === 'pick' && drawing ? { choices: s.choices } : {}),
      ...(s.stage === 'draw' ? (drawing || s.got[pid] != null
        ? { word: s.word.w, g: s.word.g || '' }                                         // the drawer, and anyone who has got it, see the word
        : mode === 'pick' ? { opts: s.opts, picked: s.tried[pid] ? s.tried[pid] - 1 : null }
          : { mask: maskOf(s.word.w, s.hintOrder, s.hints) }) : {}),
      ...(s.stage === 'draw' ? { gotIt: s.got[pid] != null ? s.got[pid] : null } : {}),
      ...(show ? { last: s.lastTurn } : {}),
      feed: s.feed.slice(-8).map(f => ({ n: f.n, p: f.p, ...(f.ok ? { ok: true } : f.miss ? { miss: true } : { text: f.text, ...(f.c === pid ? { close: true } : {}) }) })),
    } : null,
    turnId: playing ? s.drawerId : null,
    deadlineIn: ends ? Math.max(0, ends - now) : null,
    totalMs: total,
    roundEndsIn: null,
    lastRound: s.lastRound,
    log: s.log.slice(-8),
  };
}

export function summary(s, code, onlineCount) {
  const host = playerById(s, s.hostId) || spectatorById(s, s.hostId);
  return { code, game: GAME, host: host ? host.name : '', players: s.players.length, watching: (s.spectators || []).length, phase: s.phase, online: onlineCount, private: !!s.settings.private };
}
export function botName() { return 'Computer'; }
export function botMove() { return null; }
export function nextBotAction() { return null; }
