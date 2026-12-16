// Lanternwick — game logic. Two paintings of one harbor; click either panel where
// the second painting changed its mind. Keyboard players steer a brass ring.
import { DIFFERENCES, LEVELS, W, H, drawScene, drawMarkers } from './scene.js';

const $ = (id) => document.getElementById(id);
const cvA = $('cvA'), cvB = $('cvB');
const ctxA = cvA.getContext('2d'), ctxB = cvB.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot'); // screenshot poses: cover | market | night | finale

const state = {
  level: 0, found: new Set(), mistakes: 0, score: 0, hints: 0,
  startedAt: performance.now(), penaltySec: 0, over: false,
  hintId: null, hintUntil: 0, sound: true, combo: 0, lastFindAt: 0,
  ring: { x: W / 2, y: H / 2, show: false },
};

const diffs = () => DIFFERENCES.slice(0, LEVELS[state.level].count);
const remaining = () => diffs().length - state.found.size;

// ---------- tiny WebAudio chimes (no assets) ----------
let audio = null;
function tone(freq, t0, dur, type = 'sine', gain = 0.12) {
  if (!state.sound) return;
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, audio.currentTime + t0);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t0 + dur);
  o.connect(g).connect(audio.destination);
  o.start(audio.currentTime + t0); o.stop(audio.currentTime + t0 + dur);
}
const sfx = {
  find: (combo) => { tone(660 + combo * 60, 0, 0.22); tone(990 + combo * 60, 0.09, 0.3); },
  miss: () => tone(160, 0, 0.25, 'triangle', 0.10),
  hint: () => { tone(880, 0, 0.18); tone(1174, 0.12, 0.24); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.42)),
};

// ---------- HUD ----------
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
function elapsed() {
  return (performance.now() - state.startedAt) / 1000 + state.penaltySec;
}
function say(text, cls = '') {
  const m = $('msg'); m.textContent = text; m.className = 'msg ' + cls;
}
function hud() {
  $('sceneName').textContent = LEVELS[state.level].name;
  $('remain').textContent = remaining();
  $('found').textContent = `${state.found.size} / ${diffs().length}`;
  $('mistakes').textContent = state.mistakes;
  $('score').textContent = state.score;
  $('dots').innerHTML = diffs().map(d =>
    `<div class="dot${state.found.has(d.id) ? ' on' : ''}"></div>`).join('');
  document.querySelectorAll('.lvl').forEach((b, i) =>
    b.classList.toggle('active', i === state.level));
}

// ---------- render loop (gentle water shimmer; both panels share the phase) ----------
function frame(now) {
  const phase = shot ? 1.7 : now / 1000;
  const hint = performance.now() < state.hintUntil ? state.hintId : null;
  drawScene(ctxA, state.level, 'A', phase);
  drawMarkers(ctxA, state.found, hint, phase);
  drawScene(ctxB, state.level, 'B', phase);
  drawMarkers(ctxB, state.found, hint, phase);
  if (!shot && !state.over) $('time').textContent = fmtTime(elapsed());
  requestAnimationFrame(frame);
}

// ---------- play ----------
function startLevel(level, pose = null) {
  state.level = level;
  state.found = new Set(pose ?? []);
  state.mistakes = 0; state.score = pose ? pose.length * 120 : 0;
  state.hints = 0; state.penaltySec = 0; state.over = false;
  state.hintId = null; state.combo = 0;
  state.startedAt = performance.now();
  $('overlay').classList.remove('show');
  $('time').textContent = shot ? ['1:24', '2:07', '3:41', '4:02'][level] : '0:00';
  say(pose ? `${remaining()} differences still hiding in ${LEVELS[level].name}.`
           : `Click a difference in either painting — ${diffs().length} are hiding.`);
  hud();
}

function mark(x, y) {
  if (state.over) return;
  const hit = diffs().find(d => !state.found.has(d.id) &&
    Math.hypot(d.x - x, d.y - y) <= d.r);
  if (hit) {
    state.found.add(hit.id);
    const now = performance.now();
    state.combo = now - state.lastFindAt < 9000 ? state.combo + 1 : 0;
    state.lastFindAt = now;
    const gained = 120 + state.combo * 30;
    state.score += gained;
    sfx.find(state.combo);
    say(`Found — ${hit.label}. +${gained}${state.combo ? ` (combo ×${state.combo + 1})` : ''}` +
        (remaining() ? ` · ${remaining()} still hiding.` : ''), 'good');
    hud();
    if (remaining() === 0) win();
  } else {
    const already = diffs().some(d => state.found.has(d.id) &&
      Math.hypot(d.x - x, d.y - y) <= d.r);
    if (already) { say('That one is already ringed — keep looking.', ''); return; }
    state.mistakes++; state.combo = 0;
    state.score = Math.max(0, state.score - 25);
    state.penaltySec += 5;
    sfx.miss();
    say('No — the paintings agree there. −25 points, +5 seconds.', 'bad');
    hud();
  }
}

function win() {
  state.over = true;
  const secs = Math.round(elapsed());
  const timeBonus = Math.max(0, 600 - secs * 2);
  state.score += timeBonus;
  sfx.win();
  const key = `lanternwick-best-${state.level}`;
  const best = Math.max(state.score, Number(localStorage.getItem(key) ?? 0));
  try { localStorage.setItem(key, String(best)); } catch { /* private mode */ }
  $('winTitle').textContent = `${LEVELS[state.level].name} restored`;
  $('winScore').textContent = state.score;
  $('winText').textContent =
    `Every difference found in ${fmtTime(secs)} with ${state.mistakes} mistake${state.mistakes === 1 ? '' : 's'}` +
    ` and ${state.hints} hint${state.hints === 1 ? '' : 's'} (time bonus +${timeBonus}). Best here: ${best}.`;
  $('nextBtn').textContent = state.level < 2 ? 'Next scene →' : 'Back to Dawn Harbor';
  $('overlay').classList.add('show');
  hud();
}

function hint() {
  if (state.over || remaining() === 0) return;
  const hidden = diffs().filter(d => !state.found.has(d.id));
  state.hintId = hidden[Math.floor(Math.random() * hidden.length)].id;
  state.hintUntil = performance.now() + 1600;
  state.hints++; state.score = Math.max(0, state.score - 40);
  sfx.hint();
  say('The brass ring pulses where something changed…', '');
  hud();
}

// mouse: click either painting
for (const cv of [cvA, cvB]) {
  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect();
    mark((e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height);
  });
}

// keyboard: brass ring over both panels at once
function placeRing() {
  for (const [board, ret] of [[$('boardA'), $('retA')], [$('boardB'), $('retB')]]) {
    const r = board.getBoundingClientRect();
    ret.style.display = state.ring.show ? 'block' : 'none';
    ret.style.left = `${state.ring.x * r.width / W}px`;
    ret.style.top = `${state.ring.y * r.height / H}px`;
  }
}
addEventListener('keydown', (e) => {
  const step = e.shiftKey ? 34 : 14;
  const k = e.key.toLowerCase();
  if (k.startsWith('arrow')) {
    state.ring.show = true;
    if (k === 'arrowleft') state.ring.x = Math.max(10, state.ring.x - step);
    if (k === 'arrowright') state.ring.x = Math.min(W - 10, state.ring.x + step);
    if (k === 'arrowup') state.ring.y = Math.max(10, state.ring.y - step);
    if (k === 'arrowdown') state.ring.y = Math.min(H - 10, state.ring.y + step);
    placeRing(); e.preventDefault();
  } else if (k === 'enter' || k === ' ') {
    if (state.ring.show) { mark(state.ring.x, state.ring.y); e.preventDefault(); }
  } else if (k === 'h') hint();
  else if (k === 'r') startLevel(state.level);
  else if (['1', '2', '3'].includes(k)) startLevel(Number(k) - 1);
});
addEventListener('resize', placeRing);

document.querySelectorAll('.lvl').forEach(b =>
  b.addEventListener('click', () => startLevel(Number(b.dataset.level))));
$('hintBtn').addEventListener('click', hint);
$('restartBtn').addEventListener('click', () => startLevel(state.level));
$('soundBtn').addEventListener('click', (e) => {
  state.sound = !state.sound;
  e.target.textContent = `Sound: ${state.sound ? 'on' : 'off'}`;
});
$('nextBtn').addEventListener('click', () => startLevel((state.level + 1) % 3));
$('againBtn').addEventListener('click', () => startLevel(state.level));

// ---------- boot (screenshot poses ring some finds, several still hiding) ----------
const POSES = {
  cover:  [0, ['flag', 'lamp', 'sail']],
  market: [1, ['cloud', 'window', 'cat', 'lantern']],
  night:  [2, ['birds', 'lamp', 'boat', 'buoy', 'star']],
  finale: [1, ['flag', 'birds', 'sail', 'boat', 'lantern', 'window']],
};
if (shot && POSES[shot]) startLevel(POSES[shot][0], POSES[shot][1]);
else startLevel(0);
requestAnimationFrame(frame);
requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
