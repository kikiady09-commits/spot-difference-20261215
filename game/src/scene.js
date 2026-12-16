// Lanternwick scene painter. One harbor, painted twice: drawScene(ctx, level, variant, phase)
// where variant is 'A' (the first painting) or 'B' (the second, altered one).
// Every difference is a named toggle below; the B painting flips it, the A painting does not.
// Coordinates are the logical 640x480 panel. Everything is procedural canvas paint —
// gradients, grain and glow, no images — so both panels stay pixel-aligned except
// exactly where a difference lives.

export const W = 640, H = 480;

// The master list of differences. Each level uses a prefix of it, so later scenes
// hide more changes in the same beloved harbor.
export const DIFFERENCES = [
  { id: 'flag',    x: 108, y: 108, r: 30, label: 'the lighthouse flag changed colour' },
  { id: 'cloud',   x: 196, y: 74,  r: 44, label: 'a cloud drifted away' },
  { id: 'birds',   x: 348, y: 104, r: 40, label: 'one gull left the flock' },
  { id: 'lamp',    x: 96,  y: 168, r: 34, label: 'the lighthouse lamp went dark' },
  { id: 'window',  x: 288, y: 266, r: 34, label: 'a window upstairs went out' },
  { id: 'sail',    x: 452, y: 300, r: 54, label: 'the big sail was repainted' },
  { id: 'cat',     x: 146, y: 404, r: 36, label: 'the harbor cat slipped off its crate' },
  { id: 'lantern', x: 528, y: 214, r: 38, label: 'one market lantern changed colour' },
  { id: 'boat',    x: 252, y: 384, r: 42, label: 'the little rowboat is gone' },
  { id: 'buoy',    x: 386, y: 428, r: 34, label: 'the buoy lost its stripes' },
  { id: 'star',    x: 566, y: 410, r: 36, label: 'the crate lost its painted star' },
];

export const LEVELS = [
  { name: 'Dawn Harbor',        count: 7,  theme: 0 },
  { name: 'Lantern Market',     count: 9,  theme: 1 },
  { name: 'Observatory Night',  count: 11, theme: 2 },
];

const THEMES = [
  { // dawn
    sky: ['#2e4a7a', '#7a6aa8', '#e88ca0', '#ffc98a'], sea: ['#2a6a8a', '#173f5c'],
    hill: '#3d4a72', hill2: '#2c3757', sun: '#ffe9b0', sunX: 548, sunY: 92, sunR: 30,
    stars: 0, glow: '#ffb347', roof: '#7a3b4a', wall: ['#e8c9a0', '#d9a878', '#c98d68', '#e2b48c'],
  },
  { // lantern market dusk
    sky: ['#241a4e', '#5c2a63', '#b84a6e', '#f08a4b'], sea: ['#3a3a72', '#1c1c44'],
    hill: '#33254f', hill2: '#241a3d', sun: '#ffb37a', sunX: 548, sunY: 128, sunR: 34,
    stars: 40, glow: '#ff9a3c', roof: '#5c2a44', wall: ['#d9a878', '#c98d68', '#b87a5c', '#d9b48c'],
  },
  { // observatory night
    sky: ['#060a24', '#101c44', '#1d3263', '#2a4a72'], sea: ['#12294d', '#081630'],
    hill: '#16223f', hill2: '#0e1830', sun: '#f2ecd8', sunX: 548, sunY: 78, sunR: 24,
    stars: 170, glow: '#ffd98a', roof: '#2a2a4d', wall: ['#8a7a72', '#77655c', '#6b5a63', '#847468'],
  },
];

// Deterministic scatter so both paintings share every star, sparkle and grain fleck.
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const STARS = (() => { const r = rng(1234); return Array.from({ length: 200 }, () => [r() * W, r() * 240, r() * 1.6 + 0.4, r()]); })();
const SPARKS = (() => { const r = rng(987); return Array.from({ length: 130 }, () => [r() * W, 318 + r() * 150, 6 + r() * 26, r()]); })();
const GRAIN = (() => { const r = rng(55); return Array.from({ length: 900 }, () => [r() * W, r() * H, r()]); })();

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function blob(ctx, x, y, r, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  for (const [dx, dy, r] of [[0, 0, 26], [-30, 6, 19], [30, 7, 21], [-12, -10, 18], [16, -8, 16]]) {
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, r * s, r * 0.62 * s, 0, 0, 7); ctx.fill();
  }
}
function bird(ctx, x, y, s, color) {
  ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 11 * s, y); ctx.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y);
  ctx.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 11 * s, y);
  ctx.stroke();
}
function lantern(ctx, x, y, color, glow) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, 26);
  g.addColorStop(0, glow + 'cc'); g.addColorStop(1, glow + '00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, 8, 11, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#00000055'; ctx.lineWidth = 1;
  for (const dx of [-5, 0, 5]) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(dx) + 1.5, 11, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#3a2a14'; ctx.fillRect(x - 4, y - 14, 8, 3); ctx.fillRect(x - 4, y + 11, 8, 3);
}
function windowLit(ctx, x, y, lit, theme) {
  ctx.fillStyle = '#2a2138'; ctx.fillRect(x - 8, y - 11, 16, 22);
  if (lit) {
    const g = ctx.createRadialGradient(x, y, 1, x, y, 22);
    g.addColorStop(0, theme.glow + 'aa'); g.addColorStop(1, theme.glow + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(x - 6, y - 9, 12, 18);
    ctx.fillStyle = '#e8a84b'; ctx.fillRect(x - 6, y + 2, 12, 7);
  } else {
    ctx.fillStyle = '#3d4468'; ctx.fillRect(x - 6, y - 9, 12, 18);
    ctx.fillStyle = '#565f8a'; ctx.beginPath();
    ctx.moveTo(x - 6, y + 9); ctx.lineTo(x + 2, y - 9); ctx.lineTo(x + 6, y - 9); ctx.lineTo(x - 2, y + 9); ctx.fill();
  }
  ctx.strokeStyle = '#2a2138'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 11); ctx.lineTo(x, y + 11);
  ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y); ctx.stroke();
}

export function drawScene(ctx, levelIdx, variant, phase = 0) {
  const level = LEVELS[levelIdx], t = THEMES[level.theme];
  const diff = (id) => variant === 'B' && DIFFERENCES.slice(0, level.count).some(d => d.id === id);

  // ---- sky ----
  ctx.fillStyle = grad(ctx, 0, 0, 0, 330, t.sky.map((c, i) => [i / (t.sky.length - 1), c]));
  ctx.fillRect(0, 0, W, 330);
  for (let i = 0; i < t.stars; i++) {
    const [x, y, r, a] = STARS[i];
    ctx.globalAlpha = 0.35 + a * 0.65; blob(ctx, x, y, r, '#fff6dd');
  }
  ctx.globalAlpha = 1;

  // sun / moon with halo
  const halo = ctx.createRadialGradient(t.sunX, t.sunY, 4, t.sunX, t.sunY, 110);
  halo.addColorStop(0, t.glow + '99'); halo.addColorStop(1, t.glow + '00');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(t.sunX, t.sunY, 110, 0, 7); ctx.fill();
  blob(ctx, t.sunX, t.sunY, t.sunR, t.sun);
  if (level.theme === 2) { // moon craters + shadow bite
    blob(ctx, t.sunX - 8, t.sunY - 4, 5, '#ddd3ba'); blob(ctx, t.sunX + 7, t.sunY + 9, 4, '#ddd3ba');
    blob(ctx, t.sunX + 3, t.sunY - 11, 3, '#e6dcc4');
  }

  // clouds (one is a difference)
  const cloudCol = level.theme === 2 ? '#2a3863cc' : '#ffffff55';
  cloud(ctx, 420, 58, 0.8, cloudCol);
  cloud(ctx, 96, 132, 0.62, cloudCol);
  if (!diff('cloud')) cloud(ctx, 196, 74, 1.05, level.theme === 2 ? '#33457acc' : '#ffffff77');
  cloud(ctx, 590, 168, 0.7, cloudCol);

  // gulls (one leaves in the second painting)
  const birdCol = level.theme === 2 ? '#aebadd' : '#2c3757';
  bird(ctx, 318, 96, 1, birdCol); bird(ctx, 352, 116, 0.85, birdCol);
  bird(ctx, 384, 92, 0.7, birdCol);
  if (!diff('birds')) bird(ctx, 348, 84, 0.9, birdCol);

  // ---- hills ----
  ctx.fillStyle = t.hill;
  ctx.beginPath(); ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(150, 216, 320, 268); ctx.quadraticCurveTo(480, 310, 640, 252);
  ctx.lineTo(640, 330); ctx.lineTo(0, 330); ctx.fill();
  ctx.fillStyle = t.hill2;
  ctx.beginPath(); ctx.moveTo(0, 322);
  ctx.quadraticCurveTo(200, 262, 400, 304); ctx.quadraticCurveTo(540, 330, 640, 300);
  ctx.lineTo(640, 340); ctx.lineTo(0, 340); ctx.fill();
  // hilltop pines
  ctx.fillStyle = level.theme === 2 ? '#0c1a26' : '#22384a';
  const rPine = rng(31);
  for (let i = 0; i < 26; i++) {
    const x = 150 + rPine() * 480, y = 262 + rPine() * 44, s = 0.7 + rPine() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y - 20 * s); ctx.lineTo(x - 7 * s, y); ctx.lineTo(x + 7 * s, y); ctx.fill();
    ctx.fillRect(x - 1.5, y, 3, 6 * s);
  }

  // ---- sea ----
  ctx.fillStyle = grad(ctx, 0, 318, 0, H, [[0, t.sea[0]], [1, t.sea[1]]]);
  ctx.fillRect(0, 318, W, H - 318);
  // sun path on the water
  const path = ctx.createLinearGradient(t.sunX - 46, 0, t.sunX + 46, 0);
  path.addColorStop(0, t.glow + '00'); path.addColorStop(0.5, t.glow + '55'); path.addColorStop(1, t.glow + '00');
  ctx.fillStyle = path; ctx.fillRect(t.sunX - 46, 318, 92, H - 318);
  // sparkles (identical in both paintings, same phase)
  ctx.lineCap = 'round';
  for (const [x, y, len, a] of SPARKS) {
    const wob = Math.sin(phase * 1.6 + x * 0.05 + y * 0.11) * 4;
    ctx.strokeStyle = `rgba(255,233,190,${0.10 + a * 0.30})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + wob, y); ctx.lineTo(x + wob + len, y); ctx.stroke();
  }

  // ---- lighthouse on its rock (left) ----
  ctx.fillStyle = '#4a4058';
  ctx.beginPath(); ctx.moveTo(28, 348); ctx.quadraticCurveTo(96, 306, 168, 348);
  ctx.lineTo(176, 372); ctx.lineTo(20, 372); ctx.fill();
  ctx.fillStyle = '#5c5070';
  ctx.beginPath(); ctx.moveTo(48, 348); ctx.quadraticCurveTo(96, 318, 146, 348); ctx.fill();
  // tower with bands
  for (let i = 0; i < 5; i++) {
    const y0 = 196 + i * 27, w0 = 30 - i * 1.6;
    ctx.fillStyle = i % 2 ? '#e8e0d0' : '#c24a4a';
    ctx.beginPath();
    ctx.moveTo(96 - w0, y0 + 27); ctx.lineTo(96 - w0 + 2, y0);
    ctx.lineTo(96 + w0 - 2, y0); ctx.lineTo(96 + w0, y0 + 27); ctx.fill();
    ctx.fillStyle = '#00000022'; ctx.fillRect(96 + w0 - 9, y0, 7, 27);
  }
  // gallery + lamp room (lamp is a difference)
  ctx.fillStyle = '#2c2438'; ctx.fillRect(66, 186, 60, 10);
  for (let x = 70; x <= 122; x += 8) ctx.fillRect(x, 174, 3, 14);
  ctx.fillRect(64, 170, 64, 5);
  const lampOn = !diff('lamp');
  if (lampOn) {
    const beam = ctx.createLinearGradient(96, 168, 420, 120);
    beam.addColorStop(0, '#ffe9b066'); beam.addColorStop(1, '#ffe9b000');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(104, 160); ctx.lineTo(430, 96); ctx.lineTo(430, 168); ctx.lineTo(104, 176); ctx.fill();
    const lg = ctx.createRadialGradient(96, 168, 2, 96, 168, 44);
    lg.addColorStop(0, '#fff3c4dd'); lg.addColorStop(1, '#ffb34700');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(96, 168, 44, 0, 7); ctx.fill();
  }
  ctx.fillStyle = lampOn ? '#ffe9b0' : '#39405e'; ctx.fillRect(82, 150, 28, 22);
  ctx.strokeStyle = '#2c2438'; ctx.lineWidth = 3; ctx.strokeRect(82, 150, 28, 22);
  ctx.beginPath(); ctx.moveTo(96, 150); ctx.lineTo(96, 172); ctx.stroke();
  // roof + flag (flag colour is a difference)
  ctx.fillStyle = '#2c2438';
  ctx.beginPath(); ctx.moveTo(76, 150); ctx.lineTo(96, 128); ctx.lineTo(116, 150); ctx.fill();
  ctx.strokeStyle = '#2c2438'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(96, 128); ctx.lineTo(96, 104); ctx.stroke();
  ctx.fillStyle = diff('flag') ? '#37d6c4' : '#ff5a6e';
  ctx.beginPath(); ctx.moveTo(96, 104);
  ctx.quadraticCurveTo(112, 100, 124, 106); ctx.quadraticCurveTo(112, 112, 96, 116); ctx.fill();
  // tower door + window
  ctx.fillStyle = '#3a2a1c'; ctx.beginPath();
  ctx.moveTo(88, 331); ctx.lineTo(88, 312); ctx.quadraticCurveTo(96, 304, 104, 312); ctx.lineTo(104, 331); ctx.fill();
  windowLit(ctx, 96, 262, true, t);

  // ---- harbor houses (middle) ----
  const houses = [
    { x: 196, w: 74, h: 92, c: 0 }, { x: 268, w: 66, h: 112, c: 1 },
    { x: 332, w: 78, h: 84, c: 2 }, { x: 408, w: 62, h: 100, c: 3 },
  ];
  for (const hs of houses) {
    const top = 348 - hs.h;
    ctx.fillStyle = t.wall[hs.c]; ctx.fillRect(hs.x, top, hs.w, hs.h);
    ctx.fillStyle = '#00000026'; ctx.fillRect(hs.x + hs.w - 14, top, 14, hs.h);
    ctx.fillStyle = t.roof;
    ctx.beginPath(); ctx.moveTo(hs.x - 6, top + 4); ctx.lineTo(hs.x + hs.w / 2, top - 30);
    ctx.lineTo(hs.x + hs.w + 6, top + 4); ctx.fill();
    ctx.fillStyle = '#00000033';
    ctx.beginPath(); ctx.moveTo(hs.x + hs.w / 2, top - 30); ctx.lineTo(hs.x + hs.w + 6, top + 4);
    ctx.lineTo(hs.x + hs.w / 2, top + 4); ctx.fill();
    // chimney with a curl of smoke
    ctx.fillStyle = '#6b4a44'; ctx.fillRect(hs.x + hs.w - 20, top - 26, 11, 22);
    ctx.fillStyle = '#ffffff30';
    blob(ctx, hs.x + hs.w - 12, top - 36, 6, '#ffffff30');
    blob(ctx, hs.x + hs.w - 6, top - 48, 8, '#ffffff24');
    blob(ctx, hs.x + hs.w + 2, top - 62, 10, '#ffffff18');
    // windows; the marked one upstairs can go out
    for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
      const wx = hs.x + 20 + col * (hs.w - 40), wy = top + 30 + row * 40;
      const isMarked = wx === 288 && wy === 266; // upstairs window of the tall house
      windowLit(ctx, wx, wy, !(isMarked && diff('window')), t);
    }
    // door + awning
    ctx.fillStyle = '#3a2a1c'; ctx.fillRect(hs.x + hs.w / 2 - 10, 318, 20, 30);
    ctx.fillStyle = ['#b84a6e', '#2a8a7a', '#e8a84b', '#5c6ab8'][hs.c];
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(hs.x + 6 + i * ((hs.w - 12) / 5), 306);
      ctx.lineTo(hs.x + 6 + (i + 1) * ((hs.w - 12) / 5), 306);
      ctx.lineTo(hs.x + 2 + (i + 1) * ((hs.w - 12) / 5), 318);
      ctx.lineTo(hs.x + 2 + i * ((hs.w - 12) / 5), 318);
      ctx.fillStyle = i % 2 ? '#f2e4c8' : ['#b84a6e', '#2a8a7a', '#e8a84b', '#5c6ab8'][hs.c];
      ctx.fill();
    }
  }

  // ---- market stalls + lantern strings (right) ----
  ctx.strokeStyle = '#1c1430'; ctx.lineWidth = 2;
  const strings = [[452, 168, 636, 196], [452, 212, 636, 238]];
  const lanternCols = ['#ff8a5c', '#ffc65c', '#ff7a8a', '#37d6c4', '#ffb37a', '#ff8a5c'];
  strings.forEach(([x0, y0, x1, y1], si) => {
    ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 34, x1, y1); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const u = (i + 0.5) / 6;
      const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * ((x0 + x1) / 2) + u * u * x1;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * (Math.max(y0, y1) + 34) + u * u * y1;
      let col = lanternCols[(i + si * 2) % lanternCols.length];
      // the marked lantern: second string, near x=528
      if (si === 0 && i === 2 && diff('lantern')) col = '#7a9aff';
      lantern(ctx, x, y + 14, col, t.glow);
    }
  });
  // stall counter with jars and fruit
  ctx.fillStyle = '#5c4030'; ctx.fillRect(478, 300, 150, 48);
  ctx.fillStyle = '#7a5540'; ctx.fillRect(472, 292, 162, 12);
  const rJar = rng(77);
  for (let i = 0; i < 9; i++) {
    const x = 490 + i * 16, col = ['#e86a4b', '#ffc65c', '#7ab84b', '#b84a6e'][i % 4];
    blob(ctx, x, 286 - rJar() * 4, 7, col);
    blob(ctx, x - 3, 280 - rJar() * 4, 5, col);
  }
  ctx.fillStyle = '#8a2a44';
  ctx.beginPath(); ctx.moveTo(466, 292); ctx.lineTo(484, 252); ctx.lineTo(622, 252); ctx.lineTo(640, 292); ctx.fill();
  ctx.fillStyle = '#f2e4c8';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(484 + i * 36, 252); ctx.lineTo(502 + i * 36, 252);
    ctx.lineTo(510 + i * 36, 292); ctx.lineTo(486 + i * 36, 292); ctx.fill();
  }
  ctx.fillStyle = '#3a2a1c'; ctx.fillRect(480, 252, 5, 44); ctx.fillRect(620, 252, 5, 44);
  // jars, bottles and a hanging sign on the stall front
  for (let i = 0; i < 7; i++) {
    const x = 492 + i * 19, col = ['#e86a4b', '#ffc65c', '#7ab84b', '#37b8a8', '#b84a6e'][i % 5];
    ctx.fillStyle = col; ctx.fillRect(x, 316, 12, 22);
    ctx.fillStyle = '#f2e4c8'; ctx.fillRect(x + 2, 312, 8, 5);
    ctx.fillStyle = '#ffffff66'; ctx.fillRect(x + 2, 319, 3, 16);
  }
  ctx.fillStyle = '#2c2438'; ctx.fillRect(528, 262, 64, 20);
  ctx.strokeStyle = '#ffc65c'; ctx.lineWidth = 1.6; ctx.strokeRect(530, 264, 60, 16);
  ctx.fillStyle = '#ffc65c'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('M A R K E T', 560, 276);

  // ---- pier ----
  ctx.fillStyle = '#4a3428'; ctx.fillRect(0, 348, W, 14);
  ctx.fillStyle = '#5c4434'; ctx.fillRect(0, 348, W, 5);
  ctx.strokeStyle = '#33241a'; ctx.lineWidth = 2;
  for (let x = 8; x < W; x += 34) { ctx.beginPath(); ctx.moveTo(x, 348); ctx.lineTo(x, 362); ctx.stroke(); }
  for (let x = 30; x < W; x += 92) { ctx.fillStyle = '#3a2a20'; ctx.fillRect(x, 362, 10, 34); }

  // ---- boats ----
  // big sailboat (sail colour is a difference)
  const bob = Math.sin(phase * 1.3) * 2;
  ctx.save(); ctx.translate(452, 344 + bob);
  ctx.strokeStyle = '#2c2438'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -96); ctx.stroke();
  ctx.fillStyle = diff('sail') ? '#37b8a8' : '#f2e4c8';
  ctx.beginPath(); ctx.moveTo(4, -92); ctx.quadraticCurveTo(48, -52, 40, -6); ctx.lineTo(4, -6); ctx.fill();
  ctx.fillStyle = diff('sail') ? '#2a8a7e' : '#e2cfa8';
  ctx.beginPath(); ctx.moveTo(-4, -84); ctx.quadraticCurveTo(-34, -48, -28, -6); ctx.lineTo(-4, -6); ctx.fill();
  ctx.fillStyle = '#ff5a6e';
  ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(20, -90); ctx.lineTo(0, -84); ctx.fill();
  ctx.fillStyle = '#7a3b2e';
  ctx.beginPath(); ctx.moveTo(-52, 0); ctx.lineTo(56, 0); ctx.lineTo(40, 20); ctx.lineTo(-36, 20); ctx.fill();
  ctx.fillStyle = '#f2e4c8'; ctx.fillRect(-52, 0, 108, 5);
  ctx.restore();
  // little rowboat (can vanish)
  if (!diff('boat')) {
    ctx.save(); ctx.translate(252, 384 + Math.sin(phase * 1.3 + 2) * 2); ctx.scale(1.25, 1.25);
    ctx.fillStyle = '#2a6a8a';
    ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(42, 0); ctx.lineTo(30, 16); ctx.lineTo(-28, 16); ctx.fill();
    ctx.fillStyle = '#f2e4c8'; ctx.fillRect(-40, 0, 82, 4);
    ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-34, 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -2); ctx.lineTo(36, 12); ctx.stroke();
    blob(ctx, 2, -8, 7, '#e8b48c'); // fisher's head
    ctx.fillStyle = '#e8a84b'; ctx.beginPath(); ctx.ellipse(2, -13, 11, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#b84a6e'; ctx.fillRect(-5, -4, 14, 8);
    ctx.restore();
  }
  // buoy (stripes can vanish)
  ctx.save(); ctx.translate(386, 428 + Math.sin(phase * 1.7 + 1) * 2.5);
  ctx.fillStyle = '#d84a4a';
  ctx.beginPath(); ctx.moveTo(-13, 12); ctx.lineTo(-7, -14); ctx.lineTo(7, -14); ctx.lineTo(13, 12); ctx.fill();
  if (!diff('buoy')) { ctx.fillStyle = '#f7ead2'; ctx.fillRect(-10.5, -4, 21, 7); }
  blob(ctx, 0, -19, 5, '#ffc65c');
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 15, 24, 5, 0, 0, 7); ctx.stroke();
  ctx.restore();

  // ---- foreground crates, barrels, cat, star crate ----
  function crate(x, y, s) {
    ctx.fillStyle = '#8a6a44'; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#75582f'; ctx.fillRect(x, y + s - 9, s, 9);
    ctx.strokeStyle = '#5c4426'; ctx.lineWidth = 3; ctx.strokeRect(x + 2, y + 2, s - 4, s - 4);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + s);
    ctx.moveTo(x + s, y); ctx.lineTo(x, y + s); ctx.stroke();
  }
  crate(112, 392, 64); crate(64, 414, 48); crate(532, 384, 66);
  // painted star on the right crate (can vanish)
  if (!diff('star')) {
    ctx.fillStyle = '#ffc65c'; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 8 : 19;
      const x = 565 + Math.cos(a) * r, y = 417 + Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  }
  // barrels
  for (const bx of [196, 226]) {
    ctx.fillStyle = '#6b4a30';
    ctx.beginPath(); ctx.ellipse(bx, 430, 17, 26, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3;
    for (const dy of [-16, 0, 16]) { ctx.beginPath(); ctx.ellipse(bx, 430 + dy, 16.4, 5, 0, 0, Math.PI); ctx.stroke(); }
  }
  // the harbor cat on its crate (can slip away)
  if (!diff('cat')) {
    ctx.save(); ctx.translate(146, 392);
    ctx.fillStyle = '#2c2438';
    ctx.beginPath(); ctx.ellipse(0, -12, 17, 14, 0, 0, 7); ctx.fill();      // body
    blob(ctx, 13, -28, 11, '#2c2438');                                       // head
    ctx.beginPath();                                                          // ears
    ctx.moveTo(5, -36); ctx.lineTo(7, -47); ctx.lineTo(13, -38);
    ctx.moveTo(16, -38); ctx.lineTo(22, -47); ctx.lineTo(23, -35); ctx.fill();
    ctx.strokeStyle = '#2c2438'; ctx.lineWidth = 6; ctx.lineCap = 'round';    // tail
    ctx.beginPath(); ctx.moveTo(-15, -6); ctx.quadraticCurveTo(-32, -10, -30, -30); ctx.stroke();
    blob(ctx, 10, -29, 1.9, '#ffc65c'); blob(ctx, 17, -29, 1.9, '#ffc65c');   // eyes
    ctx.fillStyle = '#ff7a8a'; ctx.fillRect(6, -20, 15, 4);                   // collar
    ctx.restore();
  }
  // coiled rope + gull on a post
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
  for (const r of [16, 11, 6]) { ctx.beginPath(); ctx.ellipse(318, 446, r, r * 0.42, 0, 0, 7); ctx.stroke(); }
  ctx.fillStyle = '#3a2a20'; ctx.fillRect(606, 388, 9, 62);
  ctx.save(); ctx.translate(610, 384);
  ctx.fillStyle = '#f2f0e8'; ctx.beginPath(); ctx.ellipse(0, 0, 15, 9, -0.25, 0, 7); ctx.fill();
  blob(ctx, 13, -8, 6.5, '#f2f0e8');
  ctx.fillStyle = '#e8a84b'; ctx.beginPath(); ctx.moveTo(19, -8); ctx.lineTo(28, -5); ctx.lineTo(19, -3); ctx.fill();
  ctx.fillStyle = '#c9ced8'; ctx.beginPath(); ctx.ellipse(-3, -2, 11, 5.5, -0.35, 0, 7); ctx.fill();
  blob(ctx, 15, -9, 1.6, '#1c1430');
  ctx.restore();

  // ---- painterly finish: grain + vignette (same in both) ----
  for (const [x, y, a] of GRAIN) {
    ctx.fillStyle = a > 0.5 ? 'rgba(255,244,214,.05)' : 'rgba(10,6,24,.06)';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(8,4,20,.34)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

// Found markers + hint pulse, drawn over either painting at the same spot.
export function drawMarkers(ctx, found, hintId, phase) {
  for (const d of DIFFERENCES) {
    if (!found.has(d.id)) continue;
    const pulse = 1 + Math.sin(phase * 3) * 0.03;
    ctx.strokeStyle = '#37d6c4'; ctx.lineWidth = 4;
    ctx.shadowColor = '#37d6c4'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r * 0.78 * pulse, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#37d6c4';
    ctx.beginPath(); ctx.arc(d.x + d.r * 0.55, d.y - d.r * 0.55, 11, 0, 7); ctx.fill();
    ctx.strokeStyle = '#0b3d37'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x + d.r * 0.55 - 5, d.y - d.r * 0.55);
    ctx.lineTo(d.x + d.r * 0.55 - 1.5, d.y - d.r * 0.55 + 4);
    ctx.lineTo(d.x + d.r * 0.55 + 5.5, d.y - d.r * 0.55 - 4);
    ctx.stroke();
  }
  if (hintId) {
    const d = DIFFERENCES.find(x => x.id === hintId);
    if (d) {
      const r = d.r * (1.25 + Math.sin(phase * 6) * 0.18);
      ctx.strokeStyle = '#ffc65c'; ctx.lineWidth = 3.5; ctx.setLineDash([9, 7]);
      ctx.shadowColor = '#ffc65c'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 7); ctx.stroke();
      ctx.setLineDash([]); ctx.shadowBlur = 0;
    }
  }
}
