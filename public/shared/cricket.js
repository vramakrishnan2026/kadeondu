// Cricket: the rules. One batter faces one bowler at a time; two sides, a set number of overs and wickets.
// The same file runs on the room server (src/worker.js), in Play vs computer (on the phone) and in the tests.
//
// How a ball works:
//   bowl  : the bowler taps the pitch where the ball should land and picks the kind of ball. The server adds the
//           swing or the turn and works out where the ball reaches the batter (the delivery).
//   ball  : every phone plays the delivery from the moment it arrives. The batter's phone measures, on its own clock,
//           how early or late the swing was against the moment the ball reached the bat (dt, in ms), and sends
//           that with the kind of shot and its direction. Network delay therefore does not affect timing.
//   show  : the server works out what happened (runs, out) and every phone plays the shot.
//
// The timing windows, the kinds of ball, swing before the bounce and turn after it, and the carry-to-runs scale
// are adapted from HardHit by Parth Kaushal (https://github.com/p8kaushal/HardHit, MIT licence,
// Copyright (c) 2026 Parth Kaushal). The rest is written for this project.

export const GAME = 'cricket';
export const MAX_PLAYERS = 8;
export const MIN_PLAYERS = 2;
export const OVERS = [1, 2, 5];
export const WICKETS = [1, 2, 3, 5];
export const TURN_TIMES = [0, 10, 15, 20, 30, 45, 60];          // time for the bowler to choose (0 = off)
export const TYPES = ['fast', 'medium', 'slow', 'offspin', 'legspin'];
export const SHOTS = ['defend', 'drive', 'loft'];
export const RUNUP_MS = 1150;                            // run-up before the ball leaves the hand
export const FLIGHT = { fast: 760, medium: 900, slow: 1120, offspin: 1060, legspin: 1060 }; // hand to bat, ms
export const GRACE_MS = 2600;                            // after the ball has passed: no swing counts as a leave
export const SHOW_MS = { dot: 2600, run: 3400, four: 5200, six: 6200, out: 5200 }; // how long a result plays
export const BREAK_MS = 6500;                            // between the innings
export const PITCH = 20.12;                              // metres, stumps to stumps
export const BOUNDARY = 66;                              // metres from the bat
const LOG_MAX = 40;

// ── Where the ball goes (metres; the batter's stumps at 0, the bowler's end at -PITCH, +x is the off side) ──
export const lineOf = x => (x > 0.16 ? 'off' : x < -0.16 ? 'leg' : 'middle');
export const lengthOf = d => (d < 1.6 ? 'yorker' : d < 3.6 ? 'full' : d < 6.2 ? 'good' : d < 8.6 ? 'short' : 'bouncer');
// height of the ball as it reaches the batter, by length
export const ARRIVE_H = { yorker: 0.14, full: 0.42, good: 0.78, short: 1.15, bouncer: 1.62 };
export const STUMP_HALF = 0.13;  // a ball inside this (plus the ball) hits the stumps
export const STUMP_TOP = 0.71;

// HardHit's timing window: a base of 150 ms, wider for safe shots, narrower for hard lengths (all ± ms).
const W_BASE = 150;
const W_SHOT = { defend: 1.6, drive: 1.2, loft: 0.75 };
const W_LEN = { good: 1.0, full: 0.85, short: 0.85, yorker: 0.62, bouncer: 0.62 };
const W_TYPE = { fast: 0.9, medium: 1, slow: 1.08, offspin: 1.02, legspin: 1.02 };
export const windowMs = (shot, length, type) => W_BASE * (W_SHOT[shot] || 1) * (W_LEN[length] || 1) * (W_TYPE[type] || 1);
// HardHit's carry-to-runs scale (metres)
export const runsFor = (dist, air) => (dist >= BOUNDARY ? (air ? 6 : 4) : dist >= 55 ? 3 : dist >= 33 ? 2 : dist >= 14 ? 1 : 0);

function cryptoRand() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] / 4294967296;
}
let rand = cryptoRand;
export const _test = { rand(fn) { rand = fn || cryptoRand; } };
const pick = list => list[Math.floor(rand() * list.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const gauss = () => { let u = 0, v = 0; while (!u) u = rand(); while (!v) v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
export function randomId(len = 16) {
  const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const b = new Uint8Array(len);
  crypto.getRandomValues(b);
  return Array.from(b, x => abc[x % abc.length]).join('');
}

// The delivery: where the bowler aimed (x across, d = distance from the batter's stumps where it bounces),
// what the air and the pitch do to it, and where it reaches the batter (cx at height h).
export function makeDelivery(type, x, d) {
  type = TYPES.includes(type) ? type : 'medium';
  x = clamp(Number(x) || 0, -0.85, 0.85);
  d = clamp(Number(d) || 4.5, 0.6, 10.5);
  const pace = type === 'fast' || type === 'medium';
  const swing = pace ? Math.round((rand() - 0.5) * (type === 'fast' ? 1.3 : 1.0) * 100) / 100 : 0; // + = away (towards off)
  const turn = type === 'offspin' ? -(0.22 + rand() * 0.2) : type === 'legspin' ? 0.22 + rand() * 0.24 : 0; // after the bounce
  const sw = swing * 0.32 * clamp(d / 6, 0.4, 1.3);           // swing shows more on fuller balls
  const turnAtBat = turn * clamp(d / 5, 0.25, 1);              // turn needs room after the bounce to show
  const cx = clamp(x + sw * 0.35 + turnAtBat, -1.1, 1.1);
  const length = lengthOf(d);
  const flight = Math.round(FLIGHT[type] * (1 + (rand() - 0.5) * 0.08));
  return { type, x: Math.round(x * 1000) / 1000, d: Math.round(d * 1000) / 1000, swing, turn: Math.round(turn * 1000) / 1000, cx: Math.round(cx * 1000) / 1000, h: ARRIVE_H[length], line: lineOf(cx), length, flight };
}
const onStumps = b => Math.abs(b.cx) < STUMP_HALF + 0.04 && b.h < STUMP_TOP + 0.05;
// the direction the ball wants to go: off-side balls to the off side, leg-side balls to the leg side
const naturalAng = b => clamp(b.cx * 1.4, -0.9, 0.9);

// What happens to a ball. sw = { dt, shot, ang } or null for no stroke.
export function resolve(b, sw) {
  const out = (how, text) => ({ runs: 0, out: true, how, text, q: 0, carry: 0, air: false });
  if (!sw) {
    if (onStumps(b)) return out(rand() < 0.5 ? 'bowled' : 'lbw', b.length === 'yorker' ? 'OUT! Yorked' : 'OUT! Bowled');
    return { runs: 0, out: false, text: Math.abs(b.cx) > 0.5 ? 'Left alone' : 'Beaten!', q: 0, carry: 0, air: false, beaten: true };
  }
  const shot = SHOTS.includes(sw.shot) ? sw.shot : 'drive';
  const W = windowMs(shot, b.length, b.type);
  const dt = clamp(Number(sw.dt) || 0, -3000, 3000);
  let ang = clamp(Number(sw.ang) || 0, -2.6, 2.6);
  let q = Math.max(0, 1 - Math.abs(dt) / W);
  // across the line: a big swing against where the ball is going costs contact
  const off = Math.abs(ang - naturalAng(b));
  if (q > 0) q = Math.max(0.01, q - Math.max(0, off - 0.7) * 0.22 - (shot === 'loft' && b.length === 'yorker' ? 0.12 : 0) - (shot === 'drive' && b.length === 'bouncer' ? 0.1 : 0));
  // a late swing goes squarer, an early one goes straighter / across
  ang = clamp(ang + clamp(dt / W, -1, 1) * 0.35, -2.6, 2.6);
  const r = rand();
  if (q === 0) { // missed it
    if (onStumps(b)) return { ...out(dt < 0 ? 'bowled' : (rand() < 0.5 ? 'bowled' : 'lbw'), 'OUT! Bowled'), ang, dt, shot };
    if (shot !== 'defend' && Math.abs(b.cx) < 0.45 && r < 0.12) return { ...out('caught behind', 'OUT! Caught behind'), ang, dt, shot, edge: true };
    return { runs: 0, out: false, text: 'Beaten!', q, carry: 0, air: false, beaten: true, ang, dt, shot };
  }
  const base = { q, ang, dt, shot };
  if (q < 0.35 && shot !== 'defend' && r < 0.16 + (shot === 'loft' ? 0.1 : 0)) {
    // a mistimed loft goes straight up and is caught; a mistimed drive takes the edge to the keeper
    if (shot === 'loft') return { ...base, ...out('caught', 'OUT! Caught'), q, carry: 14 + rand() * 16, air: true };
    return { ...base, ...out('caught behind', 'OUT! Edged and caught'), q, edge: true };
  }
  if (shot === 'defend') {
    const carry = 1.5 + q * 6 + rand() * 3;
    return { ...base, runs: carry > 9.5 && r < 0.4 ? 1 : 0, out: false, carry, air: false, text: q > 0.6 ? 'Solid defence' : 'Blocked' };
  }
  if (shot === 'drive') {
    const carry = (q >= 0.85 ? 70 : 64 * (0.18 + 0.82 * q)) * (0.94 + rand() * 0.16) * (b.type === 'slow' ? 0.92 : 1);
    const runs = runsFor(carry, false);
    return { ...base, runs, out: false, carry: runs === 4 ? BOUNDARY + 4 : carry, air: false, text: runs === 4 ? 'FOUR!' : runs ? `${runs} run${runs > 1 ? 's' : ''}` : 'Dot ball' };
  }
  // lofted: big reward, and a mistimed one goes up and is caught
  const carry = 92 * (0.15 + 0.85 * q) * (0.9 + rand() * 0.2);
  if (carry >= BOUNDARY) return { ...base, runs: 6, out: false, carry: Math.max(carry, BOUNDARY + 6), air: true, text: 'SIX!' };
  if (q < 0.62 && r < 0.55) return { ...base, ...out('caught', 'OUT! Caught'), q, carry: clamp(carry, 18, 60), air: true };
  const runs = carry > 52 ? 4 : runsFor(carry * 0.85, false);
  return { ...base, runs, out: false, carry: runs === 4 ? BOUNDARY + 4 : carry * 0.85, air: true, text: runs === 4 ? 'FOUR!' : runs ? `${runs} run${runs > 1 ? 's' : ''}` : 'Dot ball' };
}

export function newRoom() {
  return {
    game: GAME,
    phase: 'lobby',   // lobby | playing | ended
    players: [],      // { id, token, name, team (0|1), bot, level, bat: { r, b, out }, bowl: { b, r, w } }
    spectators: [],
    hostId: null,
    settings: { overs: 2, wickets: 3, turnTime: 15, botLevel: 'normal', private: false, reactions: false },
    round: 0,         // matches played in this room
    teams: [],        // [{ name, ids: [] }, { name, ids: [] }]
    innings: 0,       // 0 or 1
    first: 0,         // the side that batted first
    score: [],        // per side: { r, w, b }
    over: [],         // this over so far: '•' '1' '4' '6' 'W' …
    stage: 'bowl',    // bowl | ball | show | break
    ballNo: 0,
    ball: null,       // the delivery in flight: makeDelivery() + { no, at, bowlerId, batterId }
    last: null,       // the last result: resolve() + { no, batterId, bowlerId, ball }
    deadline: null,
    roundEndsAt: null,
    lastRound: null,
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
const firstHuman = s => [...s.players, ...(s.spectators || [])].find(p => !p.bot)?.id ?? null;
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
const BOT_NAMES = ['Chintu', 'Pinky', 'Bunty', 'Golu', 'Munna', 'Tinku', 'Sonu', 'Babloo', 'Dolly', 'Raju', 'Guddu', 'Pappu'];
export function botName(s) {
  const used = new Set([...s.players, ...(s.spectators || [])].map(p => p.name.toLowerCase()));
  const free = BOT_NAMES.filter(n => !used.has(n.toLowerCase()));
  return free.length ? pick(free) : 'Computer';
}

export function addPlayer(s, name, opts = {}) {
  const p = { id: randomId(10), token: randomId(24), name: uniqueName(s, cleanName(name)), team: 0 };
  if (opts.bot) { p.bot = true; p.level = opts.level === 'easy' ? 'easy' : 'normal'; }
  if (s.phase === 'playing' || s.players.length >= MAX_PLAYERS) {
    s.spectators ||= [];
    s.spectators.push(p);
    log(s, { k: 'watch', p: p.name, full: s.phase !== 'playing' });
  } else {
    s.players.push(p);
    log(s, { k: 'join', p: p.name });
  }
  if (!s.hostId && !p.bot) s.hostId = p.id;
  return p;
}
function seatSpectators(s) {
  while (s.spectators?.length && s.players.length < MAX_PLAYERS) s.players.push(s.spectators.shift());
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
    if (s.phase === 'playing') {
      const wasOn = s.ball && (s.ball.batterId === id || s.ball.bowlerId === id);
      for (const t of s.teams) t.ids = t.ids.filter(x => x !== id);
      const empty = s.teams.findIndex(t => !t.ids.length);
      if (empty >= 0) finish(s, 1 - empty, `${s.teams[empty].name} has nobody left to play`);
      else if (s.stage === 'ball' && wasOn) toBowl(s); // that ball does not count
      else if (s.stage === 'bowl') toBowl(s);
    }
  }
  if (s.hostId === id) s.hostId = firstHuman(s);
  if (s.phase !== 'playing') seatSpectators(s);
}

// ── whose turn ──
const batSide = s => (s.first + s.innings) % 2;
const bowlSide = s => 1 - batSide(s);
export function batterId(s) {
  const t = s.teams[batSide(s)];
  return t?.ids.length ? t.ids[s.score[batSide(s)].w % t.ids.length] : null;
}
export function bowlerId(s) {
  const t = s.teams[bowlSide(s)];
  return t?.ids.length ? t.ids[Math.floor(s.score[batSide(s)].b / 6) % t.ids.length] : null;
}
const target = s => (s.innings === 1 ? s.score[s.first].r + 1 : null);

export function startRound(s) {
  seatSpectators(s);
  if (s.players.length < MIN_PLAYERS) return 'Cricket needs at least 2 players (add a computer player)';
  s.round++;
  // sides: alternate down the list of players (1 against 1, 2 against 1, 2 against 2 …)
  const a = s.players.filter((_, i) => i % 2 === 0), b = s.players.filter((_, i) => i % 2 === 1);
  const nameOf = list => (list.length === 1 ? list[0].name : `Team ${list[0].name}`);
  s.teams = [{ name: nameOf(a), ids: a.map(p => p.id) }, { name: nameOf(b), ids: b.map(p => p.id) }];
  for (const p of s.players) { p.team = a.includes(p) ? 0 : 1; p.bat = { r: 0, b: 0, out: 0, fours: 0, sixes: 0 }; p.bowl = { b: 0, r: 0, w: 0 }; }
  s.phase = 'playing';
  s.innings = 0;
  s.first = rand() < 0.5 ? 0 : 1;
  s.score = [{ r: 0, w: 0, b: 0 }, { r: 0, w: 0, b: 0 }];
  s.over = []; s.last = null; s.ball = null; s.lastRound = null;
  log(s, { k: 'ktoss', team: s.teams[s.first].name, overs: s.settings.overs });
  toBowl(s);
  return null;
}
function toBowl(s, now = Date.now()) {
  s.stage = 'bowl';
  s.ball = null;
  if (s.score[batSide(s)].b % 6 === 0 && s.over.length >= 6) s.over = [];
  const bw = playerById(s, bowlerId(s));
  s.deadline = bw && !bw.bot && s.settings.turnTime ? now + s.settings.turnTime * 1000 : null;
}
function deliver(s, type, x, d, now = Date.now()) {
  if (s.over.length >= 6) s.over = [];
  s.ballNo++;
  s.ball = { ...makeDelivery(type, x, d), no: s.ballNo, at: now, bowlerId: bowlerId(s), batterId: batterId(s) };
  s.stage = 'ball';
  s.deadline = now + RUNUP_MS + s.ball.flight + GRACE_MS;
}
function play(s, sw, now = Date.now()) {
  const b = s.ball;
  const res = resolve(b, sw);
  const side = batSide(s), sc = s.score[side];
  const bat = playerById(s, b.batterId), bowl = playerById(s, b.bowlerId);
  sc.r += res.runs; sc.b++;
  if (res.out) sc.w++;
  if (bat) { bat.bat.r += res.runs; bat.bat.b++; if (res.out) bat.bat.out++; if (res.runs === 4) bat.bat.fours++; if (res.runs === 6) bat.bat.sixes++; }
  if (bowl) { bowl.bowl.b++; bowl.bowl.r += res.runs; if (res.out) bowl.bowl.w++; }
  s.over.push(res.out ? 'W' : res.runs ? String(res.runs) : '•');
  s.last = { ...res, no: b.no, batterId: b.batterId, bowlerId: b.bowlerId, ball: b };
  log(s, { k: 'kball', p: bat?.name || '', b: bowl?.name || '', runs: res.runs, out: !!res.out, how: res.how || '' });
  s.stage = 'show';
  s.deadline = now + (res.out ? SHOW_MS.out : res.runs === 6 ? SHOW_MS.six : res.runs === 4 ? SHOW_MS.four : res.runs ? SHOW_MS.run : SHOW_MS.dot);
}
const inningsOver = s => {
  const sc = s.score[batSide(s)];
  return sc.w >= s.settings.wickets || sc.b >= s.settings.overs * 6 || (s.innings === 1 && sc.r >= target(s));
};
function afterShow(s, now = Date.now()) {
  if (!inningsOver(s)) return toBowl(s, now);
  if (s.innings === 0) {
    s.innings = 1; s.over = []; s.ball = null;
    s.stage = 'break';
    s.deadline = now + BREAK_MS;
    log(s, { k: 'kinn', team: s.teams[batSide(s)].name, need: target(s) });
    return;
  }
  const chase = s.score[batSide(s)], set = s.score[s.first];
  if (chase.r > set.r) finish(s, batSide(s), `${s.teams[batSide(s)].name} won by ${s.settings.wickets - chase.w} wicket${s.settings.wickets - chase.w === 1 ? '' : 's'}`);
  else if (chase.r < set.r) finish(s, s.first, `${s.teams[s.first].name} won by ${set.r - chase.r} run${set.r - chase.r === 1 ? '' : 's'}`);
  else finish(s, -1, 'The match is tied!');
}
function finish(s, winner, text) {
  s.phase = 'ended'; s.deadline = null; s.stage = 'bowl'; s.ball = null;
  s.lastRound = {
    winner, text, first: s.first,
    teams: s.teams.map((t, i) => ({ name: t.name, ...s.score[i] })),
    card: s.players.map(p => ({ id: p.id, name: p.name, team: p.team, bot: !!p.bot, bat: p.bat, bowl: p.bowl })),
  };
  log(s, { k: 'kend', text });
  seatSpectators(s);
}

export function refreshDeadline() {}
export function roundTimeUp() { return false; }
export function timeoutMove(s, now = Date.now()) {
  if (s.phase !== 'playing' || !s.deadline || now < s.deadline) return false;
  if (s.stage === 'bowl') {
    const p = playerById(s, bowlerId(s));
    log(s, { k: 'timeout', p: p?.name || '' });
    const a = botBowl({ level: 'easy' });
    deliver(s, a.type, a.x, a.d, now);
  } else if (s.stage === 'ball') play(s, null, now);
  else if (s.stage === 'show') afterShow(s, now);
  else if (s.stage === 'break') { s.over = []; toBowl(s, now); }
  return true;
}

export function handle(s, pid, msg) {
  const p = playerById(s, pid) || spectatorById(s, pid);
  if (!p) return { error: 'You are not in this room' };
  const watching = !playerById(s, pid);
  const isHost = s.hostId === pid;
  const t = msg?.t;

  if (t === 'settings') {
    if (!isHost) return { error: 'Only the host can change settings' };
    if (s.phase === 'playing') return { error: 'Change settings between matches' };
    const st = s.settings;
    if (OVERS.includes(msg.overs)) st.overs = msg.overs;
    if (WICKETS.includes(msg.wickets)) st.wickets = msg.wickets;
    if (TURN_TIMES.includes(msg.turnTime)) st.turnTime = msg.turnTime;
    if (['easy', 'normal'].includes(msg.botLevel)) st.botLevel = msg.botLevel;
    for (const k of ['private', 'reactions']) if (typeof msg[k] === 'boolean') st[k] = msg[k];
    return {};
  }
  if (t === 'start') {
    if (!isHost) return { error: 'Only the host can start' };
    if (s.phase === 'playing') return { error: 'The match is already on' };
    const e = startRound(s);
    return e ? { error: e } : {};
  }
  if (t === 'addbot') {
    if (!isHost) return { error: 'Only the host can add computer players' };
    if (s.phase === 'playing') return { error: 'Add computer players between matches' };
    if (s.players.length >= MAX_PLAYERS) return { error: `All ${MAX_PLAYERS} places are taken` };
    addPlayer(s, botName(s), { bot: true, level: s.settings.botLevel });
    return {};
  }
  if (t === 'rename') {
    const name = cleanName(msg.name);
    if (name === p.name) return {};
    p.name = '';
    p.name = uniqueName(s, name);
    return {};
  }
  if (t === 'kick') {
    if (!isHost) return { error: 'Only the host can remove players' };
    if (msg.target === pid) return { error: 'Use Leave instead' };
    if (!playerById(s, msg.target) && !spectatorById(s, msg.target)) return { error: 'No such player' };
    removePlayer(s, msg.target, 'kick');
    return { kick: msg.target };
  }
  if (t === 'kickidle') return { error: 'Ask the host to remove them' };
  if (t === 'leave') {
    removePlayer(s, pid, 'leave');
    return { kick: pid };
  }
  if (s.phase !== 'playing') return { error: 'No match on' };
  if (t === 'skipturn') { // host: move on for someone who has gone quiet
    if (!isHost) return { error: 'Only the host can do that' };
    if (s.stage === 'bowl') { const a = botBowl({ level: 'easy' }); deliver(s, a.type, a.x, a.d); }
    else if (s.stage === 'ball') play(s, null);
    return {};
  }
  if (watching) return { error: "You're watching this match" };
  if (t === 'bowl') {
    if (s.stage !== 'bowl') return { error: 'Wait for the next ball' };
    if (pid !== bowlerId(s)) return { error: 'Not your turn to bowl' };
    if (!TYPES.includes(msg.type)) return { error: 'Pick a kind of ball' };
    if (!Number.isFinite(Number(msg.x)) || !Number.isFinite(Number(msg.d))) return { error: 'Tap the pitch where the ball should land' };
    deliver(s, msg.type, msg.x, msg.d);
    return {};
  }
  if (t === 'swing') {
    if (s.stage !== 'ball') return { error: 'No ball to hit' };
    if (pid !== s.ball.batterId) return { error: 'Not your turn to bat' };
    play(s, msg.leave ? null : { dt: msg.dt, shot: msg.shot, ang: msg.ang });
    return {};
  }
  return { error: 'Unknown action' };
}

// ── computer players ──
function botBowl(bot, s) {
  if (bot.level === 'easy') return { type: pick(TYPES), x: (rand() - 0.5) * 1.3, d: 1 + rand() * 9 };
  // normal: mostly a good length on or outside off stump, the odd yorker and bouncer, a mix of kinds
  const r = rand();
  const d = r < 0.18 ? 0.8 + rand() * 0.8 : r < 0.3 ? 8.8 + rand() * 1.4 : 3.8 + rand() * 3.4;
  const x = rand() < 0.65 ? 0.05 + rand() * 0.35 : (rand() - 0.5) * 0.5;
  const last = s?.last?.ball?.type;
  let type = pick(TYPES);
  if (type === last && rand() < 0.6) type = pick(TYPES);
  return { type, x, d };
}
function botSwing(bot, s) {
  const b = s.ball;
  const sc = s.score[batSide(s)];
  const ballsLeft = s.settings.overs * 6 - sc.b, need = target(s) ? target(s) - sc.r : null;
  const hurry = need != null ? need / Math.max(1, ballsLeft) > 1.4 : sc.b >= s.settings.overs * 6 - 3;
  let shot = 'drive';
  if (b.length === 'yorker' && rand() < 0.45) shot = 'defend';
  else if ((b.length === 'short' || b.length === 'full' || hurry) && rand() < (bot.level === 'easy' ? 0.25 : hurry ? 0.6 : 0.35)) shot = 'loft';
  if (Math.abs(b.cx) > 0.55 && rand() < 0.5) return { t: 'swing', leave: true };
  const W = windowMs(shot, b.length, b.type);
  const dt = Math.round(gauss() * W * (bot.level === 'easy' ? 0.85 : 0.5));
  const ang = clamp(naturalAng(b) + (rand() - 0.5) * 0.9, -1.6, 1.6);
  return { t: 'swing', dt, shot, ang: Math.round(ang * 100) / 100 };
}
export function botMove() { return null; }
export function nextBotAction(s, now = Date.now()) {
  if (s.phase !== 'playing') return null;
  if (s.stage === 'bowl') {
    const bw = playerById(s, bowlerId(s));
    if (!bw?.bot) return null;
    const a = botBowl(bw, s);
    return { pid: bw.id, msg: { t: 'bowl', type: a.type, x: Math.round(a.x * 1000) / 1000, d: Math.round(a.d * 1000) / 1000 }, delay: 1300 + Math.floor(rand() * 900) };
  }
  if (s.stage === 'ball') {
    const bt = playerById(s, s.ball.batterId);
    if (!bt?.bot) return null;
    // swings as the ball arrives, so every phone sees the stroke at the right moment
    return { pid: bt.id, msg: botSwing(bt, s), delay: Math.max(0, s.ball.at + RUNUP_MS + s.ball.flight - now) + 60 };
  }
  return null;
}

export function viewFor(s, pid, online) {
  const me = playerById(s, pid);
  const playing = s.phase === 'playing';
  const now = Date.now();
  const bat = playing && s.teams.length ? batSide(s) : 0;
  const bw = playing ? bowlerId(s) : null, bt = playing ? batterId(s) : null;
  return {
    t: 'state',
    game: GAME,
    you: pid,
    phase: s.phase,
    round: s.round,
    hostId: s.hostId,
    settings: s.settings,
    players: s.players.map(p => ({
      id: p.id, name: p.name, team: p.team, online: !!p.bot || online.has(p.id), bot: !!p.bot, idleOut: false,
      bat: p.bat || null, bowl: p.bowl || null,
    })),
    spectating: !me && !!spectatorById(s, pid),
    spectators: (s.spectators || []).map(p => ({ id: p.id, name: p.name, online: online.has(p.id) })),
    teams: s.teams.map(t => ({ name: t.name, ids: t.ids })),
    innings: s.innings, first: s.first, batSide: bat,
    score: s.score, target: playing ? target(s) : null, over: s.over,
    stage: playing ? s.stage : null,
    batterId: bt, bowlerId: bw,
    // the delivery is sent with how long ago it started, so a phone can join its animation at the right point
    ball: playing && s.stage === 'ball' ? { ...s.ball, since: now - s.ball.at, runup: RUNUP_MS } : null,
    last: s.last,
    turnId: !playing ? null : s.stage === 'bowl' ? bw : s.stage === 'ball' ? s.ball.batterId : null,
    deadlineIn: playing && s.deadline ? Math.max(0, s.deadline - now) : null,
    totalMs: playing && s.stage === 'bowl' ? (s.settings.turnTime || 0) * 1000 : 0,
    roundEndsIn: null,
    lastRound: s.lastRound,
    log: s.log.slice(-8),
  };
}

export function summary(s, code, onlineCount) {
  const host = playerById(s, s.hostId) || spectatorById(s, s.hostId);
  return { code, game: GAME, host: host ? host.name : '', players: s.players.length, watching: (s.spectators || []).length, phase: s.phase, online: onlineCount, private: !!s.settings.private };
}
