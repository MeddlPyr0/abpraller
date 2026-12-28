// Zeichnen, Effekte und Ton
const COL = ['#ff8a2b', '#6fc3ff', '#ffd93b', '#ff5c93', '#b5f23d', '#c79bff'];
const cv = document.getElementById('c'), cx = cv.getContext('2d', { desynchronized: true }), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const glow = COL.concat('#ffffff').map(c => { const g = document.createElement('canvas'); g.width = g.height = 128; const x = g.getContext('2d'), r = x.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, c + 'cc'); r.addColorStop(.4, c + '44'); r.addColorStop(1, c + '00'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return g; });
// Aussehen der Tische: bg = Raum, body = Rahmen, ice/ice3 = Spielfläche in 2D/3D, l1 und l2 = Linien
const THEME = [
  { bg: ['#0f5058', '#06262b'], body: ['#134e55', '#0a3338'], ice: ['#1b6a72', '#0d434a'], line: '#d9fff655', ice3: '#dfe8ea', l1: '#c4313f', l2: '#25568f', dots: '#5d6f74', frame: '#15262b', rail: '#23373c', lamp: '#fff1dc' },
  { bg: ['#7fb6cf', '#1d4a63'], body: ['#e8f4f8', '#9cc4d4'], ice: ['#8ec5da', '#4a8dab'], line: '#ffffff99', ice3: '#eaf6fb', l1: '#d0222f', l2: '#1f62b8', dots: '#8fb0bd', frame: '#dfeaee', rail: '#b9ced6', lamp: '#eaf6ff' },
  { bg: ['#2a0d3f', '#0b0414'], body: ['#3d1259', '#1a0628'], ice: ['#2b1046', '#12061f'], line: '#ff4fd8aa', ice3: '#1a1230', l1: '#ff3fd0', l2: '#27e0ff', dots: '#4a3a78', frame: '#160a24', rail: '#2a1244', lamp: '#d9b8ff' },
  { bg: ['#e7bd78', '#a8743a'], body: ['#8a5528', '#5f3817'], ice: ['#caa064', '#9c7238'], line: '#fff4d9aa', ice3: '#f3dfb4', l1: '#e2572e', l2: '#1690a8', dots: '#c9a567', frame: '#7d4b22', rail: '#a5703c', lamp: '#fff0c4' },
  { bg: ['#141a3d', '#04050f'], body: ['#2b3266', '#141838'], ice: ['#232a5e', '#0d1030'], line: '#c9d2ff66', ice3: '#262b58', l1: '#ffb347', l2: '#8f9dff', dots: '#444c86', frame: '#1a1e3c', rail: '#323a70', lamp: '#dfe4ff' },
  { bg: ['#4a4650', '#15131a'], body: ['#57412c', '#2c1f14'], ice: ['#7c7466', '#4b453d'], line: '#f3d48acc', ice3: '#d6ccb8', l1: '#a4262c', l2: '#8b6a24', dots: '#a3967d', frame: '#33231a', rail: '#8d8577', lamp: '#ffd9a0' }
];
const PUCKCOL = ['#c8161d', '#5f6b72', '#f2a51c', '#12a565', '#7440e0'];
// Spitzbogenfenster aus buntem Licht
function lancet(g, x, y, s, al) {
  const C = ['#e0403a', '#3b6fe0', '#f0b429', '#2fa36b', '#8a4be0']; g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha = al;
  g.beginPath(); g.moveTo(0, 2.6); g.lineTo(0, .9); g.quadraticCurveTo(0, .25, .5, 0); g.quadraticCurveTo(1, .25, 1, .9); g.lineTo(1, 2.6); g.closePath(); g.clip();
  for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) { g.fillStyle = C[(r * 3 + c * 2) % 5]; g.beginPath(); g.moveTo(c * .25 + .125, r * .3); g.lineTo(c * .25 + .24, r * .3 + .15); g.lineTo(c * .25 + .125, r * .3 + .29); g.lineTo(c * .25 + .01, r * .3 + .15); g.fill(); }
  g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(.5, .62, .2, 0, 7); g.fill(); g.fillStyle = C[0]; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(.5 + Math.cos(i * 1.047) * .12, .62 + Math.sin(i * 1.047) * .12, .055, 0, 7); g.fill(); } g.restore();
}
// Rosette als Maßwerk, liegt auf der Spielfläche
function rosette(g, r, col, al) {
  g.save(); g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = r * .018; const ring = q => { g.beginPath(); g.arc(0, 0, r * q, 0, 7); g.stroke(); }; ring(1); ring(.94); ring(.42);
  for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * .5236); g.beginPath(); g.moveTo(r * .42, -r * .1); g.quadraticCurveTo(r * .8, -r * .2, r * .93, 0); g.quadraticCurveTo(r * .8, r * .2, r * .42, r * .1); g.stroke(); g.beginPath(); g.arc(r * .7, 0, r * .075, 0, 7); g.stroke(); g.restore(); } g.restore();
}
function scenery(g, w, h, m) {
  if (m === 5) {
    for (let y = 0, r = 0; y < h; y += 58, r++) for (let x = -(r % 2) * 58; x < w; x += 116) { const v = Math.random() * .1; g.fillStyle = `rgba(255,240,220,${v})`; g.fillRect(x + 1, y + 1, 114, 56); }
    for (let i = 0; i < 4; i++) lancet(g, w * (.02 + i * .27), h * (i % 2 ? .02 : .5), Math.min(w, h) * .2, .16);
  }
  if (m === 4) for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .8})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() * 1.5, 0, 7); g.fill(); }
  if (m === 2) { g.strokeStyle = '#ff3fd033'; g.lineWidth = 1.5; for (let i = 0; i < w + h; i += 46) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i - h, h); g.moveTo(i - h, 0); g.lineTo(i, h); g.stroke(); } }
  if (m === 3) for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? '#fff3cf22' : '#5a350f22'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
  if (m === 1) { g.strokeStyle = '#ffffff22'; for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.arc(x, y, 60 + Math.random() * 200, 0, .8); g.stroke(); } }
}
const V = { floats: [], lit: [], boss: 0, rot: 0, k: 1, ox: 0, oy: 0, bg: null, key: '', parts: [], shake: 0, flash: [], pop: [], waves: [], later: [], dpr: 1 };
const toWorld = (x, y) => { if (V.three) return View3D.toWorld(x, y); const a = (x - V.ox) / V.k, b = (y - V.oy) / V.k, c = Math.cos(-V.rot), s = Math.sin(-V.rot); return { x: a * c - b * s, y: a * s + b * c }; };
const TT = () => performance.now() / 1000, RAIN = ['#ff5c5c', '#ffb02b', '#ffe93b', '#6be86b', '#5cc8ff', '#c98bff'];
function symbol(g, char) {
  g.fillStyle = g.strokeStyle = '#1a1206'; g.lineWidth = .3; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (char === 0) { g.moveTo(.25, -1); g.lineTo(-.6, .2); g.lineTo(0, .2); g.lineTo(-.25, 1); g.lineTo(.6, -.2); g.lineTo(0, -.2); g.closePath(); g.fill(); }
  if (char === 1) { g.moveTo(-.9, -.6); g.lineTo(.1, 0); g.lineTo(-.9, .6); g.closePath(); g.fill(); g.fillRect(.3, -.9, .4, 1.8); }
  if (char === 2) { for (let a = 0; a < 10; a += .3) g.lineTo(Math.cos(a) * a * .095, Math.sin(a) * a * .095); g.stroke(); }
  if (char === 3) { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.moveTo(Math.cos(a), Math.sin(a)); g.lineTo(-Math.cos(a), -Math.sin(a)); } g.stroke(); }
  if (char === 5) { g.lineWidth = .42; g.lineCap = 'butt'; g.arc(0, .1, .62, Math.PI, 0, true); g.lineTo(.62, -.8); g.moveTo(-.62, .1); g.lineTo(-.62, -.8); g.stroke(); }
  if (char === 6) { g.lineWidth = .2; for (const x of [-.5, .5]) { g.beginPath(); g.arc(x, .2, .38, 0, 7); g.stroke(); } g.beginPath(); g.arc(0, -.4, .42, 0, 7); g.fill(); }
  if (char === 7) { g.lineWidth = .22; for (const r of [.4, .75, 1.1]) { g.beginPath(); g.arc(-.55, 0, r, -.9, .9); g.stroke(); } }
  if (char === 4) { g.fillRect(-.9, -.75, .8, .6); g.fillRect(.1, -.75, .8, .6); g.fillRect(-.5, .1, 1, .6); }
}
function drawMallet(g, x, y, r, col, char, act, look = 0) {
  g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x + r * .1, y + r * .2, r * 1.03, r, 0, 0, 7); g.fill();
  let f = g.createLinearGradient(x - r, y - r, x + r, y + r); f.addColorStop(0, '#fff'); f.addColorStop(.3, col); f.addColorStop(1, shade(col, .45));
  g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.fillStyle = shade(col, .55); g.beginPath(); g.arc(x, y, r * .76, 0, 7); g.fill();
  f = g.createRadialGradient(x - r * .2, y - r * .25, r * .05, x, y, r * .58); f.addColorStop(0, '#fff'); f.addColorStop(.35, col); f.addColorStop(1, shade(col, .7));
  g.fillStyle = f; g.beginPath(); g.arc(x, y - r * .05, r * .56, 0, 7); g.fill();
  // Zeichen des Charakters auf dem Griff
  g.save(); g.translate(x, y - r * .05); g.scale(r * .3, r * .3); symbol(g, char);
  g.restore();
  const ring = (c, w, q, a = 0, b = 6.29) => { g.strokeStyle = c; g.lineWidth = w * r; g.beginPath(); g.arc(x, y, q * r, a, b); g.stroke(); };
  g.save(); g.lineCap = 'butt';
  if (look === 1) { ring('#fff', .05, .94); ring('#fff', .05, .82); }
  if (look === 2) for (let i = 0; i < 12; i++) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + Math.cos(i * .5236) * r * .88, y + Math.sin(i * .5236) * r * .88, r * .06, 0, 7); g.fill(); }
  if (look === 3) for (let i = 0; i < 10; i++) ring(i % 2 ? '#1a1206' : '#fff', .16, .9, i * .6283, i * .6283 + .32);
  if (look === 4) { ring('#8a5a00', .24, .88); ring('#ffcf3b', .18, .88); ring('#fff6c8', .07, .9, 3.5, 5); }
  if (look === 5) RAIN.forEach((c, i) => ring(c, .22, .88, i * 1.0472 + (calm ? 0 : TT()), i * 1.0472 + 1.06 + (calm ? 0 : TT())));
  g.restore();
  if (act) { const hot = char === 1 || char === 2 || char === 6, w = calm ? 0 : Math.sin(TT() * 14) * 3; g.strokeStyle = hot ? '#ff7a1a' : '#fff'; g.lineWidth = hot ? 11 : 5; g.beginPath(); g.arc(x, y, r + 10 + w, 0, 7); g.stroke(); if (hot) { g.strokeStyle = '#ffe9a8'; g.lineWidth = 4; g.stroke(); } }
}
function shade(c, k) { const n = parseInt(c.slice(1), 16); return `rgb(${(n >> 16) * k | 0},${(n >> 8 & 255) * k | 0},${(n & 255) * k | 0})`; }
function fit(sim, me, menu) {
  const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  const key = [w, h, d, sim.n, me, menu, sim.size, sim.opts.map, sim.pl.map(p => +p.alive)].join(); if (key === V.key && V.sim === sim) return; V.key = key; V.sim = sim; V.dpr = d;
  cv.width = w * d; cv.height = h * d; V.rot = -me * 2 * Math.PI / sim.n;
  const c = Math.cos(V.rot), s = Math.sin(V.rot), P = sim.arena.pts.map(p => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c })), xs = P.map(p => p.x), ys = P.map(p => p.y);
  const M = sim.pin ? 128 : 62, x0 = Math.min(...xs) - M, x1 = Math.max(...xs) + M, y0 = Math.min(...ys) - M, y1 = Math.max(...ys) + M, top = menu ? 0 : 62, H = menu ? Math.max(200, document.querySelector('#home>div').getBoundingClientRect().top) : h - top - 8;
  V.k = Math.min(w / (x1 - x0), H / (y1 - y0)); V.ox = w / 2 - (x0 + x1) / 2 * V.k; V.oy = top + H / 2 - (y0 + y1) / 2 * V.k;
  const b = V.bg = document.createElement('canvas'); b.width = cv.width; b.height = cv.height; const g = b.getContext('2d'); g.scale(d, d);
  let f = g.createRadialGradient(w / 2, V.oy, 0, w / 2, V.oy, Math.max(w, h) * .8); const th = sim.pin ? { bg: ['#6b1522', '#1f060b'] } : THEME[sim.opts.map] || THEME[0]; f.addColorStop(0, th.bg[0]); f.addColorStop(1, th.bg[1]); g.fillStyle = f; g.fillRect(0, 0, w, h); sim.pin ? carpet(g, w, h) : scenery(g, w, h, sim.opts.map);
  g.translate(V.ox, V.oy); g.scale(V.k, V.k); g.rotate(V.rot); if (sim.pin) return pinBack(g, sim);
  const path = (o = 0) => { g.beginPath(); for (const p of sim.arena.pts) { const l = Math.hypot(p.x, p.y); g.lineTo(p.x * (1 + o / l), p.y * (1 + o / l)); } g.closePath(); };
  g.save(); g.translate(0, 0); g.shadowColor = '#000a'; g.shadowBlur = 60 * V.k * d; g.fillStyle = '#04191c'; path(48); g.fill(); g.restore();
  g.fillStyle = th.body[0]; path(48); g.fill(); g.fillStyle = th.body[1]; path(20); g.fill();
  g.save(); path(); g.clip();
  f = g.createRadialGradient(0, 0, 0, 0, 0, 720 * sim.size); f.addColorStop(0, th.ice[0]); f.addColorStop(1, th.ice[1]); g.fillStyle = f; g.fillRect(-1400, -1400, 2800, 2800);
  sim.arena.sides.forEach((e, i) => { if (!sim.pl[i].alive) return; const q = g.createRadialGradient(e.mid.x, e.mid.y, 0, e.mid.x, e.mid.y, 430 * sim.size); q.addColorStop(0, COL[i] + '66'); q.addColorStop(1, COL[i] + '00'); g.fillStyle = q; g.fillRect(-1400, -1400, 2800, 2800); });
  if (sim.opts.map === 5) rosette(g, 330 * sim.size, '#f3d48a', .5);
  g.fillStyle = '#06262b77'; for (let x = -1116; x <= 1116; x += 36) for (let y = -1116; y <= 1116; y += 36) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  g.strokeStyle = th.line; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 105, 0, 7); g.stroke();
  for (const z of sim.areas()) if (z) { const a = z.lo; g.beginPath(); g.moveTo(105 * Math.cos(a), 105 * Math.sin(a)); g.lineTo(1400 * Math.cos(a), 1400 * Math.sin(a)); g.stroke(); }
  sim.arena.sides.forEach((e, i) => { if (!sim.pl[i].alive) return; g.strokeStyle = COL[i] + '99'; g.beginPath(); g.arc(e.mid.x, e.mid.y, sim.arena.goal + 45, 0, 7); g.stroke(); });
  g.restore();
}
function text(g, s, x, y, size, col) { g.save(); g.translate(x, y); g.rotate(-V.rot); g.font = `italic 800 ${size}px Exo,system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); }
function burst(x, y, c, n, sp) { if (calm) n = Math.min(n, 4); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = sp * (.3 + Math.random()); V.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c, s: 3 + Math.random() * 6 }); } if (V.parts.length > 400) V.parts.splice(0, V.parts.length - 400); }
const float = (x, y, s, c) => { V.floats.push({ x, y, s, c, l: 1.1 }); if (V.floats.length > 6) V.floats.shift(); };
function cheer(x, y, i, style) {
  burst(x, y, COL[i], style ? 30 : 70, 900);
  if (style === 1) for (const c of RAIN) burst(x, y, c, 16, 1100);
  if (style === 2) for (const d of [0, .15, .3]) V.waves.push({ x, y, l: 1 + d, c: '#fff' });
  if (style === 3) for (let k = 0; k < 6; k++) V.later.push({ t: k * .16, x: x * (.75 - k * .12) + (Math.random() - .5) * 260, y: y * (.75 - k * .12) + (Math.random() - .5) * 260, c: RAIN[k] });
}
function effects(sim, ev) {
  for (const e of ev) {
    const [k, x, y, a, b] = e;
    if (k === 'hit') { burst(x, y, COL[b], Math.min(14, a / 150 | 0), a * .25); V.shake = Math.max(V.shake, Math.min(7, a / 400)); snd('hit', a / 3200); }
    if (k === 'wall') { burst(x, y, '#d9fff6', Math.min(8, a / 220 | 0), a * .2); snd('wall', a / 2500); }
    if (k === 'fire') { burst(x, y, '#ff7a1a', 50, 900); burst(x, y, '#ffe93b', 30, 600); V.shake = 16; snd('fire', 1); }
    if (k === 'zap') { burst(x, y, '#7fe9ff', 26, 800); V.shake = Math.max(V.shake, 9); snd('zap', 1); }
    if (k === 'trick') { burst(x, y, '#c98bff', 34, 600); snd('skill', 1); }
    if (k === 'poof') { burst(x, y, '#c98bff', 26, 380); snd('poof', .7); }
    if (k === 'save' && a === G.me && G.solo) { float(x, y, 'Parade!', '#7fe9ff'); snd('save', 1); }
    if (k === 'warn') snd('warn', 1);
    if (k === 'event') { snd('event', 1); V.shake = 8; }
    if (k === 'goal') { cheer(x, y, a, b >= 0 && b !== a ? sim.pl[b].look.g : 0); V.shake = 22; V.flash.push({ i: a, l: 1 }); const mine = G.solo && b === G.me, s = mine ? (G.streak = (G.streak || 0) + 1) : 0; if (a === G.me) G.streak = 0;
      const t = e[7] ? 'Leben geklaut!' : mine && s > 1 ? ['Doppelschlag!', 'Dreierpack!', 'Viererpack!', 'Nicht zu stoppen!'][Math.min(s, 5) - 2] : e[6] ? 'Volltreffer!' : e[5] && b >= 0 ? 'Bandentor!' : mine ? 'Tor!' : ''; if (t) V.pop = [{ s: t, l: 1.5, big: s > 1 }];
      if (mine) { float(x * .8, y * .8, '+' + (e[5] ? 10 : 5) + ' XP', '#ffd93b'); for (let i = 0; i < Math.min(s - 1, 3); i++) for (const c of RAIN) burst(x, y, c, 9, 1200); }
      snd(mine ? 'mygoal' : a === G.me && G.solo ? 'ouch' : 'goal', 1, s); }
    if (k === 'out') burst(x, y, '#ffffff', 60, 600);
    if (k === 'skill') { burst(x, y, '#ffffff', 26, 420); if (sim.pl[a]?.c.id === 'welle') { for (const d of [0, .12]) V.waves.push({ x, y, l: 1 + d, c: '#ffffff' }); V.shake = 12; snd('wave', 1); } else snd('skill', 1); }
    if (k === 'serve') snd('serve', .6);
    if (k === 'flip') snd('flip', .5);
    if (k === 'bump') { V.lit[a] = 1; burst(x, y, RAIN[a % 6], 9, 420); V.shake = Math.max(V.shake, 4); snd('bump', .8, a); if (b === G.me && G.solo) G.pts = (G.pts || 0) + 1; }
    if (k === 'lamp') { burst(x, y, COL[a], 8, 240); if (a === G.me) snd('lamp', 1, sim.lamps.filter(l => l.own === a).length); }
    if (k === 'jack') { V.pop = [{ s: a === G.me ? 'Jackpot! Multiball!' : 'Multiball!', l: 1.6, big: 0 }]; for (const c of RAIN) burst(0, 0, c, 16, 900); V.shake = 16; snd('jack'); }
    if (k === 'kick') { burst(x, y, '#ffffff', 16, 500); snd('zap', 1); }
    if (k === 'boss') { V.boss = 1; burst(x, y, '#ffb02b', 6 + a, 600); float(x, y, '-' + a, a > 14 ? '#ffd93b' : '#ffffff'); V.shake = Math.max(V.shake, a * .5); snd('boss', a / 26); }
    if (k === 'spit') { burst(x, y, '#ff5c5c', 30, 700); snd('wave', 1); }
    if (k === 'stun') { burst(x, y, '#5fd4ff', 34, 420); if (a === G.me) V.pop = [{ s: 'Flipper lahmgelegt!', l: 1.3 }]; snd('poof', 1); }
    if (k === 'bossdown') { for (const c of RAIN) burst(x, y, c, 40, 1500); for (const d of [0, .15, .3]) V.waves.push({ x, y, l: 1 + d, c: '#fff' }); V.shake = 30; snd('fire', 1); }
  }
}
function trailParts(q, x, y, c, st) {
  if (calm) return; const jit = () => (Math.random() - .5) * q.r; if (st === 8) for (let i = 0; i < 2; i++) V.parts.push({ x: x + jit() * 1.6, y: y + jit() * 1.6, vx: jit() * 9, vy: jit() * 9, l: .8, c: i ? '#ffffff' : '#5fd4ff', s: 8 }); if (st === 9) for (let i = 0; i < 4; i++) V.parts.push({ x: x + jit(), y: y + jit(), vx: -q.vx * .1 + jit() * 5, vy: -q.vy * .1 + jit() * 5, l: 1, c: ['#ff4a1a', '#ff9a2b', '#ffe93b'][i % 3], s: 14 }); if (st === 1) V.parts.push({ x: x + jit(), y: y + jit(), vx: jit() * 4, vy: jit() * 4, l: 1, c: '#fff6c8', s: 6 }); if (st === 2) V.parts.push({ x: x + jit(), y: y + jit(), vx: jit(), vy: jit(), l: 1, c: COL[c] || '#fff', s: 13, o: 1 }); if (st === 4) V.parts.push({ x: x + jit(), y: y + jit(), vx: jit() * 2, vy: jit() * 2, l: 1.2, c: Math.random() < .5 ? '#ff5a1a' : '#ffb02b', s: 10 }); 
}
function draw(sim, me, dt, menu) {
  if (V.three) return View3D.draw(sim, me, dt, menu);
  fit(sim, me, menu); const g = cx, d = V.dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(V.bg, 0, 0);
  V.shake *= Math.exp(-9 * dt); const sh = calm || menu ? 0 : V.shake;
  g.setTransform(d, 0, 0, d, 0, 0); g.translate(V.ox + (Math.random() - .5) * sh, V.oy + (Math.random() - .5) * sh); g.scale(V.k, V.k); g.rotate(V.rot);
  const A = sim.arena; g.lineCap = 'round'; if (sim.pin) pinParts(g, sim); else
  A.edges.forEach(e => {
    const o = e.owner, on = o >= 0 && sim.pl[o].alive; g.strokeStyle = on ? COL[o] : '#7fb5b3'; g.lineWidth = 13;
    const seg = (s, t) => { g.beginPath(); g.moveTo(e.mid.x + e.t.x * s - e.n.x * 6, e.mid.y + e.t.y * s - e.n.y * 6); g.lineTo(e.mid.x + e.t.x * t - e.n.x * 6, e.mid.y + e.t.y * t - e.n.y * 6); g.stroke(); };
    if (!on) return seg(-e.len / 2, e.len / 2);
    const h = sim.goalHalf(o); g.strokeStyle = '#020c0e'; g.lineWidth = 34; g.lineCap = 'butt'; const m = { x: e.mid.x - e.n.x * 17, y: e.mid.y - e.n.y * 17 };
    g.beginPath(); g.moveTo(m.x - e.t.x * h, m.y - e.t.y * h); g.lineTo(m.x + e.t.x * h, m.y + e.t.y * h); g.stroke(); g.lineCap = 'round'; g.lineWidth = 13; g.strokeStyle = COL[o];
    seg(-e.len / 2, -h); seg(h, e.len / 2); g.fillStyle = '#fff'; for (const s of [-h, h]) { g.beginPath(); g.arc(e.mid.x + e.t.x * s - e.n.x * 6, e.mid.y + e.t.y * s - e.n.y * 6, 10, 0, 7); g.fill(); }
    const p = sim.pl[o]; for (let i = 0; i < sim.lives; i++) { const s = h + 34 + i * 26; if (s > e.len / 2) break; g.fillStyle = i < p.lives ? COL[o] : '#04191c'; g.beginPath(); g.arc(e.mid.x + e.t.x * s - e.n.x * 33, e.mid.y + e.t.y * s - e.n.y * 33, 9, 0, 7); g.fill(); }
  });
  if (!menu) sim.pl.forEach((p, i) => { const e = A.sides[i]; const d = sim.pin ? -78 : 42; if (p.alive) text(g, p.name, e.mid.x + e.n.x * d, e.mid.y + e.n.y * d, 30, sim.pin ? '#fff3da' : '#ffffffb0'); });
  g.globalCompositeOperation = 'lighter';
  V.flash = V.flash.filter(f => { f.l -= dt * 1.4; if (f.l <= 0) return false; const e = A.sides[f.i], r = 520 * (1.3 - f.l * .3); g.globalAlpha = f.l; g.drawImage(glow[f.i], e.mid.x - r, e.mid.y - r, r * 2, r * 2); return true; });
  V.waves = V.waves.filter(w => { w.l -= dt * 1.3; if (w.l <= 0) return false; if (w.l < 1) { g.globalAlpha = w.l * .7; g.strokeStyle = w.c; g.lineWidth = 26 * w.l; g.beginPath(); g.arc(w.x, w.y, (1 - w.l) * 750, 0, 7); g.stroke(); } return true; });
  V.later = V.later.filter(w => { if ((w.t -= dt) > 0) return true; burst(w.x, w.y, w.c, 34, 700); return false; });
  if (sim.fx('strudel')) for (let i = 0; i < 4; i++) { g.globalAlpha = .28; g.strokeStyle = '#8ff0ff'; g.lineWidth = 10; g.beginPath(); for (let a = 0; a < 3.4; a += .2) g.lineTo(Math.cos(a + i * 1.571 + sim.t * 2.4) * (40 + a * 105), Math.sin(a + i * 1.571 + sim.t * 2.4) * (40 + a * 105)); g.stroke(); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (sim.fx('eis')) { g.fillStyle = '#d6f4ff30'; g.beginPath(); for (const p of A.pts) g.lineTo(p.x, p.y); g.fill(); }
  for (const b of sim.pillars()) { g.fillStyle = '#0007'; g.beginPath(); g.arc(b.x + 6, b.y + 10, b.r, 0, 7); g.fill(); g.fillStyle = '#b8ae9a'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * .3927, r = b.r * (i % 2 ? .88 : 1); g.lineTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r); } g.fill(); g.fillStyle = '#e3dac6'; g.beginPath(); g.arc(b.x - 2, b.y - 3, b.r * .66, 0, 7); g.fill(); }
  for (const b of sim.bumpers()) { g.fillStyle = '#0006'; g.beginPath(); g.arc(b.x + 5, b.y + 9, b.r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.fillStyle = '#ff5c93'; g.beginPath(); g.arc(b.x, b.y, b.r * .78, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r * .35, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'lighter';
  const ghost = sim.fx('geist') ? .05 + .95 * Math.max(0, Math.sin(sim.t * 3.2)) : 1;
  const cold = sim.pl.some(p => p.alive && p.c.id === 'frost' && p.act > 0), ease = Math.exp(-14 * dt);
  for (const q of sim.pucks) {
    q.ox = (q.ox || 0) * ease; q.oy = (q.oy || 0) * ease; const x = q.x + q.ox, y = q.y + q.oy, c = q.last >= 0 ? q.last : COL.length;
    q.trail = q.trail || []; q.trail.push(x, y); if (q.trail.length > 36) q.trail.splice(0, 2);
    const T = q.trail, st = q.fire > 0 ? 9 : q.zap > 0 ? 8 : sim.pl[q.last]?.look.t || 0, sp = Math.hypot(q.vx, q.vy); g.strokeStyle = st === 9 ? '#ff7a1a' : st === 8 ? '#5fd4ff' : COL[c] || '#d9fff6';
    if (ghost > .5 && sp > 250) trailParts(q, x, y, c, st); for (let i = 2; i < T.length; i += 2) { if (st === 3) g.strokeStyle = RAIN[(i >> 1) % 6]; g.globalAlpha = i / T.length * (st === 3 ? .7 : .4) * ghost; g.lineWidth = q.r * 1.7 * i / T.length; g.beginPath(); g.moveTo(T[i - 2], T[i - 1]); g.lineTo(T[i], T[i + 1]); g.stroke(); }
    g.globalAlpha = .9 * ghost; const gr = q.r * (q.fire > 0 ? 5.5 : 2.8); g.drawImage(glow[cold || q.zap > 0 ? 1 : q.fire > 0 ? 0 : c], x - gr, y - gr, gr * 2, gr * 2);
  }
  if (!sim.pin) for (const p of sim.pl) if (p.alive) { p.ox = (p.ox || 0) * ease; p.oy = (p.oy || 0) * ease; g.globalAlpha = .55; const r = p.r * 2.3; g.drawImage(glow[p.i], p.x + p.ox - r, p.y + p.oy - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (sim.pin) for (const q of sim.pucks) steel(g, q.x + q.ox, q.y + q.oy, q.r, ghost); else for (const q of sim.pucks) {
    const x = q.x + q.ox, y = q.y + q.oy; g.globalAlpha = ghost; g.fillStyle = '#0007'; g.beginPath(); g.arc(x + 4, y + 7, q.r, 0, 7); g.fill();
    g.fillStyle = '#9fb8b6'; g.beginPath(); g.arc(x, y, q.r, 0, 7); g.fill(); g.fillStyle = cold ? '#cfeaff' : q.fire > 0 ? '#ffb02b' : '#f7fffc'; g.beginPath(); g.arc(x - 1.5, y - 2, q.r - 4, 0, 7); g.fill();
    g.fillStyle = PUCKCOL[sim.opts.puck || 0]; g.beginPath(); g.arc(x - 1.5, y - 2, q.r * .3, 0, 7); g.fill(); g.strokeStyle = COL[q.last] || '#2c6a70'; g.lineWidth = q.r * .19; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x - 1.5, y - 2, q.r * .5, q.a + i * 2.09, q.a + i * 2.09 + 1.2); g.stroke(); }
  }
  g.globalAlpha = 1;
  if (!sim.pin) for (const p of sim.pl) if (p.alive) {
    const x = p.x + p.ox, y = p.y + p.oy; g.save(); g.translate(x, y); g.rotate(-V.rot); drawMallet(g, 0, 0, p.r, COL[p.i], p.char, p.act > 0, p.look.m); g.restore();
    if (p.cd <= 0) { g.strokeStyle = '#ffffffaa'; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.arc(x, y, p.r + 9, 0, 7); g.stroke(); g.setLineDash([]); }
  }
  V.parts = V.parts.filter(p => { p.l -= dt * 2; if (p.l <= 0) return false; const f = Math.exp(-3 * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = p.l; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s * Math.min(1, p.l), 0, 7); if (p.o) { g.strokeStyle = p.c; g.lineWidth = 3; g.stroke(); } else g.fill(); return true; }); g.globalAlpha = 1;
  if (sim.evt?.w > 0 && !menu) { const E = EVENTS[sim.evt.i], z = sim.size; g.globalAlpha = .92; text(g, E.name, 0, 0, 74 * z, '#ffffff'); const dn = { x: Math.sin(V.rot), y: Math.cos(V.rot) }; text(g, 'in ' + Math.ceil(sim.evt.w), dn.x * 72 * z, dn.y * 72 * z, 58 * z, '#ffd93b'); g.globalAlpha = 1; }
  V.floats = V.floats.filter(f => { if ((f.l -= dt) <= 0) return false; const h = 60 + (1.1 - f.l) * 90; g.globalAlpha = Math.min(1, f.l * 2); if (!menu) text(g, f.s, f.x - Math.sin(V.rot) * h, f.y - Math.cos(V.rot) * h, 44 * sim.size, f.c); g.globalAlpha = 1; return true; });
  V.pop = V.pop.filter(p => { p.l -= dt; if (p.l <= 0) return false; g.globalAlpha = Math.min(1, p.l * 2); const up = { x: -Math.sin(V.rot), y: -Math.cos(V.rot) }, h = 130 + (1.4 - p.l) * 60; if (!menu) text(g, p.s, up.x * h, up.y * h, popSize(p) * sim.size, '#ffd93b'); g.globalAlpha = 1; return true; });
  if (sim.phase === 'count' && !menu) text(g, String(Math.max(1, Math.ceil(sim.count))), 0, 0, 150 + 90 * (sim.count % 1), '#ffffff');
}
const popSize = p => (p.big ? 104 : 80) * (calm ? 1 : 1 + Math.max(0, p.l - 1.3) * 3);
// Ton: tiefe, kurze Klänge. Alles läuft durch einen Filter, der die Höhen wegnimmt.
const VOL = [['Ton: normal', .55], ['Ton: leise', .22], ['Ton: aus', 0]];
let BELL = null, AC = null, OUT = null, NOISE = null, vol = 0, lastS = {};
function setVol(i) { vol = i; if (OUT) OUT.gain.value = BELL.gain.value = VOL[i][1]; }
function audio() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || webkitAudioContext)(); OUT = AC.createGain(); const f = AC.createBiquadFilter(), c = AC.createDynamicsCompressor(); f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = .4;
      OUT.connect(f).connect(c).connect(AC.destination); BELL = AC.createGain(); BELL.gain.value = VOL[vol][1]; const f2 = AC.createBiquadFilter(), del = AC.createDelay(), fb = AC.createGain(); f2.type = 'lowpass'; f2.frequency.value = 2600; del.delayTime.value = .19; fb.gain.value = .26; BELL.connect(f2).connect(c); f2.connect(del).connect(fb).connect(del); fb.connect(c); setVol(vol);
      NOISE = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (AC.state === 'suspended') AC.resume();
  } catch { }
}
function snd(k, v = 1, n = 0) {
  if (!AC || !VOL[vol][1] || !(G.playing || k.startsWith('ui'))) return; const t = AC.currentTime; if (t - (lastS[k] || -1) < .05) return; lastS[k] = t; v = Math.min(1, Math.max(.05, v));
  const env = (g, at, len, a, peak) => { g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + a); g.gain.exponentialRampToValueAtTime(.0001, at + len); };
  const tone = (f0, f1, len, peak, at = 0, a = .003) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + len); env(g, t + at, len, a, peak); o.connect(g).connect(OUT); o.start(t + at); o.stop(t + at + len + .02); };
  const puff = (freq, len, peak, at = 0) => { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NOISE; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; env(g, t + at, len, .002, peak); s.connect(f).connect(g).connect(OUT); s.start(t + at, Math.random() * .2, len + .02); };
  // Glocke: weicher Klang mit etwas Oberton und Echo, für alles Schöne. s = Halbtöne über C4
  const bell = (s, at, len = .5, peak = .3) => { const f = 261.6 * 2 ** (s / 12); for (const [m, q, l] of [[1, 1, 1], [2, .32, .6], [3.01, .1, .35]]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f * m; env(g, t + at, len * l, .006, peak * q); o.connect(g).connect(BELL); o.start(t + at); o.stop(t + at + len * l + .02); } };
  if (k === 'flip') { tone(170, 90, .05, .35); puff(1100, .025, .35); }
  if (k === 'bump') { tone(190, 90, .09, .5); bell([0, 3, 5, 7, 10, 12][n % 6] + 12, 0, .22, .2); }
  if (k === 'lamp') bell(12 + n * 2, 0, .3, .2);
  if (k === 'jack') { [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => bell(s, i * .07, .5, .28)); tone(80, 80, .5, .4); }
  if (k === 'boss') { tone(140 - v * 50, 52, .16, .4 + v * .5); puff(320, .08, .5); }
  // Kathedrale: Orgelakkord und Glocke
  const organ = (ch, at, len, peak) => { for (const s of ch) for (const [m, q] of [[.5, .7], [1, 1], [2, .45], [3, .16], [4, .12]]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = 261.6 * 2 ** (s / 12) * m * (1 + (Math.random() - .5) * .003); g.gain.setValueAtTime(.0001, t + at); g.gain.linearRampToValueAtTime(peak * q / ch.length, t + at + .06); g.gain.setValueAtTime(peak * q / ch.length, t + at + len * .6); g.gain.linearRampToValueAtTime(.0001, t + at + len); o.connect(g).connect(BELL); o.start(t + at); o.stop(t + at + len + .02); } };
  const toll = (at, peak) => { for (const [f, q, l] of [[98, 1, 3], [196, .6, 2.4], [233, .4, 1.8], [294, .35, 1.4], [392, .3, 1.1]]) { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = f; env(g, t + at, l, .004, peak * q); o.connect(g).connect(BELL); o.start(t + at); o.stop(t + at + l + .02); } };
  if (G.sim?.opts.map === 5 && !G.sim.pin) {
    if (k === 'mygoal') { organ([0, 4, 7], 0, .5, .5); organ([5, 9, 12], .45, 1.1, .5); toll(.1, .22); return; }
    if (k === 'goal' || k === 'ouch') { organ(k === 'ouch' ? [-3, 0, 4] : [-5, -1, 2], 0, .9, .42); toll(.05, .3); return; }
    if (k === 'uiwin') { [[0, 4, 7], [5, 9, 12], [7, 11, 14], [12, 16, 19]].forEach((c, i) => organ(c, i * .5, i === 3 ? 2 : .56, .55)); toll(1.5, .3); return; }
  }
  const up = Math.min(8, Math.max(0, n - 1) * 2);
  if (k === 'mygoal') { tone(120, 48, .4, .75); puff(300, .22, .45); [0, 4, 7, 12].forEach((s, i) => bell(s + up, .05 + i * .075, .55, .32)); if (n > 1) bell(16 + up, .36, .8, .26); }
  if (k === 'ouch') { tone(130, 40, .55, .9); puff(200, .3, .5); bell(-5, .1, .45, .2); bell(-9, .28, .7, .2); }
  if (k === 'save') { bell(7, 0, .18, .2); bell(12, .06, .3, .2); }
  if (k === 'zap') { puff(1400, .12, .5); tone(120, 420, .16, .3); bell(19, .02, .2, .1); }
  if (k === 'poof') { puff(700, .16, .35); tone(320, 120, .14, .15); }
  if (k === 'wave') { tone(75, 210, .3, .6, 0, .04); puff(350, .35, .7); }
  if (k === 'tick') { tone(300, 260, .07, .4); puff(800, .03, .25); }
  if (k === 'go') [0, 7, 12].forEach((s, i) => bell(s, i * .04, .5, .26));
  if (k === 'heart') { tone(62, 45, .16, .7); tone(58, 40, .18, .5, .2); }
  if (k === 'uiwin') { [[0, 0], [4, .12], [7, .24], [12, .36], [7, .54], [12, .66], [16, .78], [19, .92]].forEach(([s, a]) => bell(s, a, .6, .3)); [0, 4, 7, 12, 16].forEach(s => bell(s, 1.12, 1.8, .2)); tone(65, 65, 1.4, .4, 1.12, .02); [0, .36, .66, 1.12].forEach(a => puff(220, .16, .5, a)); }
  if (k === 'uilose') [[7, 0], [4, .2], [0, .4], [-5, .66]].forEach(([s, a]) => bell(s, a, .8, .2));
  if (k === 'uixp') bell(Math.min(24, n * 2), 0, .16, .13);
  if (k === 'uilevel') { [0, 7, 12, 16, 19, 24].forEach((s, i) => bell(s, i * .08, .7, .26)); [12, 16, 19, 24].forEach(s => bell(s, .55, 1.4, .15)); }
  if (k === 'uitask') { bell(12, 0, .25, .22); bell(19, .1, .5, .22); }
  if (k === 'uiclick') { tone(240, 200, .05, .2); }
  const r = .94 + Math.random() * .12;                                                            // jeder Schlag klingt etwas anders
  if (k === 'hit') { tone((230 + v * 70) * r, 110, .09, .15 + v * .45); puff(900 * r, .035, v * .5); }
  if (k === 'wall') { tone(150 * r, 80, .08, v * .45); puff(480 * r, .04, v * .35); }
  if (k === 'goal') { tone(110, 45, .45, .7); puff(260, .3, .5); [196, 247, 294].forEach((f, i) => tone(f, f, .5, .13, .12 + i * .09, .03)); }
  if (k === 'fire') { tone(160, 38, .5, .9); puff(420, .45, .8); }
  if (k === 'skill') tone(150, 300, .28, .22, 0, .05);
  if (k === 'serve') tone(180, 140, .1, .15);
  if (k === 'warn') [0, 1, 2].forEach(i => tone(220, 215, .12, .22, i, .01));
  if (k === 'event') [165, 220, 330].forEach((f, i) => tone(f, f, .3, .18, i * .08, .015));
}

/* Pinball in 2D. pinArt malt das Spielfeld und dient der 3D-Ansicht als Textur. */
const PINC = { cream: '#f4e6c6', red: '#b3202e', dark: '#3a0c14', gold: '#e9b949' };
function carpet(g, w, h) { for (let i = 0; i < w * h / 5200; i++) { g.save(); g.translate(Math.random() * w, Math.random() * h); g.rotate(Math.random() * 6); g.globalAlpha = .28; g.strokeStyle = g.fillStyle = RAIN[i % 6]; g.lineWidth = 3; g.beginPath(); if (i % 3 === 0) g.arc(0, 0, 9, 0, 4); else if (i % 3 === 1) { g.moveTo(-12, 0); g.lineTo(-4, -8); g.lineTo(4, 0); g.lineTo(12, -8); } else { g.moveTo(-8, 6); g.lineTo(0, -8); g.lineTo(8, 6); g.closePath(); } g.stroke(); g.restore(); } }
const outline = (g, P) => { g.beginPath(); for (const p of P) g.lineTo(p.x, p.y); g.closePath(); };
function hull(P, d) {   // konvexe Hülle, um d nach außen geschoben
  const S = [...P].sort((a, b) => a.x - b.x || a.y - b.y), half = L => { const o = []; for (const p of L) { while (o.length > 1 && (o.at(-1).x - o.at(-2).x) * (p.y - o.at(-2).y) - (o.at(-1).y - o.at(-2).y) * (p.x - o.at(-2).x) <= .01) o.pop(); o.push(p); } o.pop(); return o; };
  return [...half(S), ...half(S.reverse())].map(p => { const l = Math.hypot(p.x, p.y); return { x: p.x * (1 + d / l), y: p.y * (1 + d / l) }; });
}
function star(g, x, y, r, a = 0) { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? r * .42 : r, b = a + i * .6283 - 1.571; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.closePath(); g.fill(); }
function pinArt(g, sim) {
  const T = sim.table; g.fillStyle = PINC.cream; g.fillRect(-1000, -1000, 2000, 2000);
  for (let i = 0; i < 48; i++) { const s = sim.sector(dir(i * .1309 + .065)); g.fillStyle = i % 2 ? COL[s] + '66' : COL[s] + '26'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 1200, i * .1309, (i + 1) * .1309); g.fill(); }
  g.strokeStyle = PINC.red; g.lineWidth = 7; for (const r of [212, 312]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); } g.fillStyle = PINC.red; for (let i = 0; i < 20; i++) { g.save(); g.rotate(i * .31416); star(g, 0, -337, 12); g.restore(); }
  g.fillStyle = PINC.dark; g.beginPath(); g.arc(0, 0, 208, 0, 7); g.fill(); g.fillStyle = PINC.gold; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * .5236); star(g, 0, -188, 9); g.restore(); }
  for (const s of T.seats) { g.save(); g.translate(s.o.x * T.R, s.o.y * T.R); g.rotate(s.th - Math.PI / 2); g.fillStyle = COL[s.i]; for (const [y, z] of [[-255, 22], [-215, 17], [-182, 12]]) { g.beginPath(); g.moveTo(-z, y - z * .6); g.lineTo(z, y - z * .6); g.lineTo(0, y + z * .7); g.fill(); } g.strokeStyle = PINC.dark; g.lineWidth = 5; g.beginPath(); g.arc(0, -PIN.depth, 150, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); g.fillStyle = PINC.red; star(g, -165, -205, 15); star(g, 165, -205, 15); g.restore(); }
}
function pinBack(g, sim) {
  const T = sim.table; g.shadowColor = '#000a'; g.shadowBlur = 40; g.fillStyle = '#8d8f94'; outline(g, hull(T.pts, 92)); g.fill(); g.shadowBlur = 0; g.fillStyle = PINC.red; outline(g, hull(T.pts, 78)); g.fill(); g.strokeStyle = PINC.gold; g.lineWidth = 4; outline(g, hull(T.pts, 62)); g.stroke();
  g.save(); outline(g, T.pts); g.clip(); pinArt(g, sim); g.restore();
}
function steel(g, x, y, r, al) { g.globalAlpha = al; g.fillStyle = '#0006'; g.beginPath(); g.arc(x + 4, y + 7, r, 0, 7); g.fill(); const f = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); f.addColorStop(0, '#fff'); f.addColorStop(.5, '#b9c2c7'); f.addColorStop(1, '#4a5257'); g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.globalAlpha = 1; }
function pinParts(g, sim) {
  const T = sim.table;
  for (const e of T.segs) { const p = sim.pl[e.owner]; if (e.hole) { const shut = !p.alive || p.act > 0 && p.c.id === 'retter'; g.strokeStyle = shut ? (p.alive ? '#7fe9ff' : '#8d8f94') : '#120305'; g.lineWidth = shut ? 14 : 26; } else { g.strokeStyle = e.slope ? COL[e.owner] : '#d5dade'; g.lineWidth = 10; } const o = e.hole ? 10 : 4; g.beginPath(); g.moveTo(e.a.x - e.n.x * o, e.a.y - e.n.y * o); g.lineTo(e.b.x - e.n.x * o, e.b.y - e.n.y * o); g.stroke(); }
  for (const l of sim.lamps) { g.fillStyle = '#3a0c14'; g.beginPath(); g.arc(l.x, l.y, 17, 0, 7); g.fill(); g.fillStyle = l.own < 0 ? '#cbb98f' : COL[l.own]; g.beginPath(); g.arc(l.x, l.y, 13, 0, 7); g.fill(); }
  sim.bumps.forEach((b, k) => { const h = V.lit[k] = (V.lit[k] || 0) * .9; g.fillStyle = '#0005'; g.beginPath(); g.arc(b.x + 5, b.y + 9, b.r, 0, 7); g.fill(); g.fillStyle = h > .3 ? '#fff' : '#f7efe0'; g.beginPath(); g.arc(b.x, b.y, b.r * (1 + h * .12), 0, 7); g.fill(); g.fillStyle = h > .3 ? '#ffe27a' : RAIN[k % 6]; g.beginPath(); g.arc(b.x, b.y, b.r * .74, 0, 7); g.fill(); g.fillStyle = '#fff'; star(g, b.x, b.y, b.r * .5); });
  if (sim.boss) { const b = sim.boss, h = V.boss = V.boss * .9; g.save(); g.translate(b.x, b.y); g.rotate(-V.rot); g.scale(1 + h * .08, 1 + h * .08); g.fillStyle = '#0006'; g.beginPath(); g.arc(6, 11, b.r, 0, 7); g.fill(); g.fillStyle = PINC.gold; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 24 - 14, -b.r * .75); g.lineTo(i * 24, -b.r * 1.32 + Math.abs(i) * 8); g.lineTo(i * 24 + 14, -b.r * .75); g.fill(); } const f = g.createRadialGradient(-22, -26, 8, 0, 0, b.r); f.addColorStop(0, h > .3 ? '#fff' : '#8b7bb0'); f.addColorStop(1, '#2a1f45'); g.fillStyle = f; g.beginPath(); g.arc(0, 0, b.r, 0, 7); g.fill(); g.fillStyle = '#ff3b2f'; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(m * 12, -8); g.lineTo(m * 46, -26); g.lineTo(m * 42, 4); g.fill(); } g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-34 + i * 14, 24); g.lineTo(-20 + i * 14, 24); g.lineTo(-27 + i * 14, 40); g.fill(); } g.restore(); }
  sim.pl.forEach((p, i) => {
    const s = T.seats[i]; if (!sim.coop) for (let k = 0; k < Math.max(sim.lives, p.lives); k++) { const q = s.at((k - (Math.max(sim.lives, p.lives) - 1) / 2) * 24, -46); g.fillStyle = k < p.lives ? '#ffe27a' : '#3a0c14'; g.beginPath(); g.arc(q.x, q.y, 8, 0, 7); g.fill(); }
    if (p.alive) for (const k of [0, 1]) { const a = sim.tip(i, k, 0), b = sim.tip(i, k); g.lineCap = 'round'; for (const [c, w, o] of [['#0005', 24, 5], [p.stun > 0 ? '#5fd4ff' : PINC.red, 24, 0], ['#fffaf0', 14, 0]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a.x + o, a.y + o * 1.6); g.lineTo(b.x + o, b.y + o * 1.6); g.stroke(); } g.fillStyle = '#8d8f94'; g.beginPath(); g.arc(a.x, a.y, 6, 0, 7); g.fill(); }
  });
}
function pinIcon(g, i, col) {
  g.save(); g.translate(52, 52); g.fillStyle = col; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (i === 0) { g.moveTo(-24, 14); g.lineTo(24, 14); g.moveTo(0, 2); g.lineTo(0, -26); g.moveTo(-11, -15); g.lineTo(0, -27); g.lineTo(11, -15); }
  if (i === 1) { g.moveTo(-26, -8); g.lineTo(-12, 8); g.lineTo(0, -8); g.lineTo(12, 8); g.lineTo(26, -8); g.moveTo(-20, 22); g.lineTo(20, 22); }
  if (i === 2) { g.arc(-10, 4, 13, 0, 7); g.moveTo(18, -20); g.lineTo(18, 4); g.moveTo(6, -8); g.lineTo(30, -8); }
  g.stroke(); g.restore();
}
