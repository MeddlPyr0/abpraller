// Zeichnen, Effekte und Ton
const COL = ['#ff8a2b', '#6fc3ff', '#ffd93b', '#ff5c93', '#b5f23d'];
const cv = document.getElementById('c'), cx = cv.getContext('2d', { desynchronized: true }), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const glow = COL.concat('#ffffff').map(c => { const g = document.createElement('canvas'); g.width = g.height = 128; const x = g.getContext('2d'), r = x.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, c + 'cc'); r.addColorStop(.4, c + '44'); r.addColorStop(1, c + '00'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); return g; });
const V = { rot: 0, k: 1, ox: 0, oy: 0, bg: null, key: '', parts: [], shake: 0, flash: [], pop: [], waves: [], later: [], dpr: 1 };
const toWorld = (x, y) => { if (V.three) return View3D.toWorld(x, y); const a = (x - V.ox) / V.k, b = (y - V.oy) / V.k, c = Math.cos(-V.rot), s = Math.sin(-V.rot); return { x: a * c - b * s, y: a * s + b * c }; };
const TT = () => performance.now() / 1000, RAIN = ['#ff5c5c', '#ffb02b', '#ffe93b', '#6be86b', '#5cc8ff', '#c98bff'];
function symbol(g, char) {
  g.fillStyle = g.strokeStyle = '#1a1206'; g.lineWidth = .3; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (char === 0) { g.moveTo(.25, -1); g.lineTo(-.6, .2); g.lineTo(0, .2); g.lineTo(-.25, 1); g.lineTo(.6, -.2); g.lineTo(0, -.2); g.closePath(); g.fill(); }
  if (char === 1) { g.moveTo(-.9, -.6); g.lineTo(.1, 0); g.lineTo(-.9, .6); g.closePath(); g.fill(); g.fillRect(.3, -.9, .4, 1.8); }
  if (char === 2) { for (let a = 0; a < 10; a += .3) g.lineTo(Math.cos(a) * a * .095, Math.sin(a) * a * .095); g.stroke(); }
  if (char === 3) { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.moveTo(Math.cos(a), Math.sin(a)); g.lineTo(-Math.cos(a), -Math.sin(a)); } g.stroke(); }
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
  if (act) { const hot = char === 1 || char === 2, w = calm ? 0 : Math.sin(TT() * 14) * 3; g.strokeStyle = hot ? '#ff7a1a' : '#fff'; g.lineWidth = hot ? 11 : 5; g.beginPath(); g.arc(x, y, r + 10 + w, 0, 7); g.stroke(); if (hot) { g.strokeStyle = '#ffe9a8'; g.lineWidth = 4; g.stroke(); } }
}
function shade(c, k) { const n = parseInt(c.slice(1), 16); return `rgb(${(n >> 16) * k | 0},${(n >> 8 & 255) * k | 0},${(n & 255) * k | 0})`; }
function fit(sim, me, menu) {
  const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  const key = [w, h, d, sim.n, me, menu, sim.size, sim.pl.map(p => +p.alive)].join(); if (key === V.key && V.sim === sim) return; V.key = key; V.sim = sim; V.dpr = d;
  cv.width = w * d; cv.height = h * d; V.rot = -me * 2 * Math.PI / sim.n;
  const c = Math.cos(V.rot), s = Math.sin(V.rot), P = sim.arena.pts.map(p => ({ x: p.x * c - p.y * s, y: p.x * s + p.y * c })), xs = P.map(p => p.x), ys = P.map(p => p.y);
  const x0 = Math.min(...xs) - 62, x1 = Math.max(...xs) + 62, y0 = Math.min(...ys) - 62, y1 = Math.max(...ys) + 62, top = menu ? 0 : 62, H = menu ? Math.max(200, document.querySelector('#home>div').getBoundingClientRect().top) : h - top - 8;
  V.k = Math.min(w / (x1 - x0), H / (y1 - y0)); V.ox = w / 2 - (x0 + x1) / 2 * V.k; V.oy = top + H / 2 - (y0 + y1) / 2 * V.k;
  const b = V.bg = document.createElement('canvas'); b.width = cv.width; b.height = cv.height; const g = b.getContext('2d'); g.scale(d, d);
  let f = g.createRadialGradient(w / 2, V.oy, 0, w / 2, V.oy, Math.max(w, h) * .8); f.addColorStop(0, '#0f5058'); f.addColorStop(1, '#06262b'); g.fillStyle = f; g.fillRect(0, 0, w, h);
  g.translate(V.ox, V.oy); g.scale(V.k, V.k); g.rotate(V.rot);
  const path = (o = 0) => { g.beginPath(); for (const p of sim.arena.pts) { const l = Math.hypot(p.x, p.y); g.lineTo(p.x * (1 + o / l), p.y * (1 + o / l)); } g.closePath(); };
  g.save(); g.translate(0, 0); g.shadowColor = '#000a'; g.shadowBlur = 60 * V.k * d; g.fillStyle = '#04191c'; path(48); g.fill(); g.restore();
  g.fillStyle = '#134e55'; path(48); g.fill(); g.fillStyle = '#0a3338'; path(20); g.fill();
  g.save(); path(); g.clip();
  f = g.createRadialGradient(0, 0, 0, 0, 0, 720 * sim.size); f.addColorStop(0, '#e9fbf6'); f.addColorStop(1, '#b4dcd9'); f = (() => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 720 * sim.size); q.addColorStop(0, '#1b6a72'); q.addColorStop(1, '#0d434a'); return q; })(); g.fillStyle = f; g.fillRect(-1400, -1400, 2800, 2800);
  sim.arena.sides.forEach((e, i) => { if (!sim.pl[i].alive) return; const q = g.createRadialGradient(e.mid.x, e.mid.y, 0, e.mid.x, e.mid.y, 430 * sim.size); q.addColorStop(0, COL[i] + '66'); q.addColorStop(1, COL[i] + '00'); g.fillStyle = q; g.fillRect(-1400, -1400, 2800, 2800); });
  g.fillStyle = '#06262b77'; for (let x = -1116; x <= 1116; x += 36) for (let y = -1116; y <= 1116; y += 36) { g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); }
  g.strokeStyle = '#d9fff655'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 105, 0, 7); g.stroke();
  for (const z of sim.areas()) if (z) { const a = z.lo; g.beginPath(); g.moveTo(105 * Math.cos(a), 105 * Math.sin(a)); g.lineTo(1400 * Math.cos(a), 1400 * Math.sin(a)); g.stroke(); }
  sim.arena.sides.forEach((e, i) => { if (!sim.pl[i].alive) return; g.strokeStyle = COL[i] + '99'; g.beginPath(); g.arc(e.mid.x, e.mid.y, sim.arena.goal + 45, 0, 7); g.stroke(); });
  g.restore();
}
function text(g, s, x, y, size, col) { g.save(); g.translate(x, y); g.rotate(-V.rot); g.font = `italic 800 ${size}px Exo,system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, 0); g.restore(); }
function burst(x, y, c, n, sp) { if (calm) n = Math.min(n, 4); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = sp * (.3 + Math.random()); V.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, c, s: 3 + Math.random() * 6 }); } if (V.parts.length > 400) V.parts.splice(0, V.parts.length - 400); }
function cheer(x, y, i, style) {
  burst(x, y, COL[i], style ? 30 : 70, 900);
  if (style === 1) for (const c of RAIN) burst(x, y, c, 16, 1100);
  if (style === 2) for (const d of [0, .15, .3]) V.waves.push({ x, y, l: 1 + d, c: '#fff' });
  if (style === 3) for (let k = 0; k < 6; k++) V.later.push({ t: k * .16, x: x * (.75 - k * .12) + (Math.random() - .5) * 260, y: y * (.75 - k * .12) + (Math.random() - .5) * 260, c: RAIN[k] });
}
function effects(sim, ev) {
  for (const e of ev) {
    const [k, x, y, a, b] = e;
    if (k === 'hit') { burst(x, y, COL[b], Math.min(14, a / 150 | 0), a * .25); V.shake = Math.max(V.shake, Math.min(7, a / 400)); snd('hit', a / 2500); }
    if (k === 'wall') { burst(x, y, '#d9fff6', Math.min(8, a / 220 | 0), a * .2); snd('wall', a / 2500); }
    if (k === 'fire') { burst(x, y, '#ff7a1a', 50, 900); burst(x, y, '#ffe93b', 30, 600); V.shake = 16; snd('fire', 1); }
    if (k === 'warn') snd('warn', 1);
    if (k === 'event') { snd('event', 1); V.shake = 8; }
    if (k === 'goal') { cheer(x, y, a, b >= 0 && b !== a ? sim.pl[b].look.g : 0); if (e[6]) V.pop.push({ s: 'Volltreffer!', l: 1.4, x: 0, y: 0 }); else if (e[5] && b !== a) V.pop.push({ s: 'Bandentor!', l: 1.4, x: 0, y: 0 }); V.shake = 20; V.flash.push({ i: a, l: 1 }); snd('goal', 1); }
    if (k === 'out') burst(x, y, '#ffffff', 60, 600);
    if (k === 'skill') { burst(x, y, '#ffffff', 26, 420); snd('skill', 1); }
    if (k === 'serve') snd('serve', .6);
  }
}
function trailParts(q, x, y, c, st) {
  if (calm) return; const jit = () => (Math.random() - .5) * q.r; if (st === 9) for (let i = 0; i < 4; i++) V.parts.push({ x: x + jit(), y: y + jit(), vx: -q.vx * .1 + jit() * 5, vy: -q.vy * .1 + jit() * 5, l: 1, c: ['#ff4a1a', '#ff9a2b', '#ffe93b'][i % 3], s: 14 }); if (st === 1) V.parts.push({ x: x + jit(), y: y + jit(), vx: jit() * 4, vy: jit() * 4, l: 1, c: '#fff6c8', s: 6 }); if (st === 2) V.parts.push({ x: x + jit(), y: y + jit(), vx: jit(), vy: jit(), l: 1, c: COL[c] || '#fff', s: 13, o: 1 }); if (st === 4) V.parts.push({ x: x + jit(), y: y + jit(), vx: jit() * 2, vy: jit() * 2, l: 1.2, c: Math.random() < .5 ? '#ff5a1a' : '#ffb02b', s: 10 }); 
}
function draw(sim, me, dt, menu) {
  if (V.three) return View3D.draw(sim, me, dt, menu);
  fit(sim, me, menu); const g = cx, d = V.dpr; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(V.bg, 0, 0);
  V.shake *= Math.exp(-9 * dt); const sh = calm || menu ? 0 : V.shake;
  g.setTransform(d, 0, 0, d, 0, 0); g.translate(V.ox + (Math.random() - .5) * sh, V.oy + (Math.random() - .5) * sh); g.scale(V.k, V.k); g.rotate(V.rot);
  const A = sim.arena; g.lineCap = 'round';
  A.edges.forEach(e => {
    const o = e.owner, on = o >= 0 && sim.pl[o].alive; g.strokeStyle = on ? COL[o] : '#7fb5b3'; g.lineWidth = 13;
    const seg = (s, t) => { g.beginPath(); g.moveTo(e.mid.x + e.t.x * s - e.n.x * 6, e.mid.y + e.t.y * s - e.n.y * 6); g.lineTo(e.mid.x + e.t.x * t - e.n.x * 6, e.mid.y + e.t.y * t - e.n.y * 6); g.stroke(); };
    if (!on) return seg(-e.len / 2, e.len / 2);
    const h = sim.goalHalf(o); g.strokeStyle = '#020c0e'; g.lineWidth = 34; g.lineCap = 'butt'; const m = { x: e.mid.x - e.n.x * 17, y: e.mid.y - e.n.y * 17 };
    g.beginPath(); g.moveTo(m.x - e.t.x * h, m.y - e.t.y * h); g.lineTo(m.x + e.t.x * h, m.y + e.t.y * h); g.stroke(); g.lineCap = 'round'; g.lineWidth = 13; g.strokeStyle = COL[o];
    seg(-e.len / 2, -h); seg(h, e.len / 2); g.fillStyle = '#fff'; for (const s of [-h, h]) { g.beginPath(); g.arc(e.mid.x + e.t.x * s - e.n.x * 6, e.mid.y + e.t.y * s - e.n.y * 6, 10, 0, 7); g.fill(); }
    const p = sim.pl[o]; for (let i = 0; i < sim.lives; i++) { const s = h + 34 + i * 26; if (s > e.len / 2) break; g.fillStyle = i < p.lives ? COL[o] : '#04191c'; g.beginPath(); g.arc(e.mid.x + e.t.x * s - e.n.x * 33, e.mid.y + e.t.y * s - e.n.y * 33, 9, 0, 7); g.fill(); }
  });
  if (!menu) sim.pl.forEach((p, i) => { const e = A.sides[i]; if (p.alive) text(g, p.name, e.mid.x + e.n.x * 42, e.mid.y + e.n.y * 42, 30, '#ffffffb0'); });
  g.globalCompositeOperation = 'lighter';
  V.flash = V.flash.filter(f => { f.l -= dt * 1.4; if (f.l <= 0) return false; const e = A.sides[f.i], r = 520 * (1.3 - f.l * .3); g.globalAlpha = f.l; g.drawImage(glow[f.i], e.mid.x - r, e.mid.y - r, r * 2, r * 2); return true; });
  V.waves = V.waves.filter(w => { w.l -= dt * 1.3; if (w.l <= 0) return false; if (w.l < 1) { g.globalAlpha = w.l * .7; g.strokeStyle = w.c; g.lineWidth = 26 * w.l; g.beginPath(); g.arc(w.x, w.y, (1 - w.l) * 750, 0, 7); g.stroke(); } return true; });
  V.later = V.later.filter(w => { if ((w.t -= dt) > 0) return true; burst(w.x, w.y, w.c, 34, 700); return false; });
  if (sim.fx('strudel')) for (let i = 0; i < 4; i++) { g.globalAlpha = .28; g.strokeStyle = '#8ff0ff'; g.lineWidth = 10; g.beginPath(); for (let a = 0; a < 3.4; a += .2) g.lineTo(Math.cos(a + i * 1.571 + sim.t * 2.4) * (40 + a * 105), Math.sin(a + i * 1.571 + sim.t * 2.4) * (40 + a * 105)); g.stroke(); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  if (sim.fx('eis')) { g.fillStyle = '#d6f4ff30'; g.beginPath(); for (const p of A.pts) g.lineTo(p.x, p.y); g.fill(); }
  for (const b of sim.bumpers()) { g.fillStyle = '#0006'; g.beginPath(); g.arc(b.x + 5, b.y + 9, b.r, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); g.fillStyle = '#ff5c93'; g.beginPath(); g.arc(b.x, b.y, b.r * .78, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r * .35, 0, 7); g.fill(); }
  g.globalCompositeOperation = 'lighter';
  const ghost = sim.fx('geist') ? .05 + .95 * Math.max(0, Math.sin(sim.t * 3.2)) : 1;
  const cold = sim.pl.some(p => p.alive && p.c.id === 'frost' && p.act > 0), ease = Math.exp(-14 * dt);
  for (const q of sim.pucks) {
    q.ox = (q.ox || 0) * ease; q.oy = (q.oy || 0) * ease; const x = q.x + q.ox, y = q.y + q.oy, c = q.last >= 0 ? q.last : 5;
    q.trail = q.trail || []; q.trail.push(x, y); if (q.trail.length > 36) q.trail.splice(0, 2);
    const T = q.trail, st = q.fire > 0 ? 9 : sim.pl[q.last]?.look.t || 0, sp = Math.hypot(q.vx, q.vy); g.strokeStyle = st === 9 ? '#ff7a1a' : COL[c] || '#d9fff6';
    if (ghost > .5 && sp > 250) trailParts(q, x, y, c, st); for (let i = 2; i < T.length; i += 2) { if (st === 3) g.strokeStyle = RAIN[(i >> 1) % 6]; g.globalAlpha = i / T.length * (st === 3 ? .7 : .4) * ghost; g.lineWidth = q.r * 1.7 * i / T.length; g.beginPath(); g.moveTo(T[i - 2], T[i - 1]); g.lineTo(T[i], T[i + 1]); g.stroke(); }
    g.globalAlpha = .9 * ghost; const gr = q.r * (q.fire > 0 ? 5.5 : 2.8); g.drawImage(glow[cold ? 1 : q.fire > 0 ? 0 : c], x - gr, y - gr, gr * 2, gr * 2);
  }
  for (const p of sim.pl) if (p.alive) { p.ox = (p.ox || 0) * ease; p.oy = (p.oy || 0) * ease; g.globalAlpha = .55; const r = p.r * 2.3; g.drawImage(glow[p.i], p.x + p.ox - r, p.y + p.oy - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (const q of sim.pucks) {
    const x = q.x + q.ox, y = q.y + q.oy; g.globalAlpha = ghost; g.fillStyle = '#0007'; g.beginPath(); g.arc(x + 4, y + 7, q.r, 0, 7); g.fill();
    g.fillStyle = '#9fb8b6'; g.beginPath(); g.arc(x, y, q.r, 0, 7); g.fill(); g.fillStyle = cold ? '#cfeaff' : q.fire > 0 ? '#ffb02b' : '#f7fffc'; g.beginPath(); g.arc(x - 1.5, y - 2, q.r - 4, 0, 7); g.fill();
    g.strokeStyle = COL[q.last] || '#2c6a70'; g.lineWidth = q.r * .19; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x - 1.5, y - 2, q.r * .5, q.a + i * 2.09, q.a + i * 2.09 + 1.2); g.stroke(); }
  }
  g.globalAlpha = 1;
  for (const p of sim.pl) if (p.alive) {
    const x = p.x + p.ox, y = p.y + p.oy; g.save(); g.translate(x, y); g.rotate(-V.rot); drawMallet(g, 0, 0, p.r, COL[p.i], p.char, p.act > 0, p.look.m); g.restore();
    if (p.cd <= 0) { g.strokeStyle = '#ffffffaa'; g.lineWidth = 3; g.setLineDash([12, 10]); g.beginPath(); g.arc(x, y, p.r + 9, 0, 7); g.stroke(); g.setLineDash([]); }
  }
  V.parts = V.parts.filter(p => { p.l -= dt * 2; if (p.l <= 0) return false; const f = Math.exp(-3 * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = p.l; g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s * Math.min(1, p.l), 0, 7); if (p.o) { g.strokeStyle = p.c; g.lineWidth = 3; g.stroke(); } else g.fill(); return true; }); g.globalAlpha = 1;
  if (sim.evt?.w > 0 && !menu) { const E = EVENTS[sim.evt.i], z = sim.size; g.globalAlpha = .92; text(g, E.name, 0, 0, 74 * z, '#ffffff'); const dn = { x: Math.sin(V.rot), y: Math.cos(V.rot) }; text(g, 'in ' + Math.ceil(sim.evt.w), dn.x * 72 * z, dn.y * 72 * z, 58 * z, '#ffd93b'); g.globalAlpha = 1; }
  V.pop = V.pop.filter(p => { p.l -= dt; if (p.l <= 0) return false; g.globalAlpha = Math.min(1, p.l * 2); const up = { x: -Math.sin(V.rot), y: -Math.cos(V.rot) }, h = 130 + (1.4 - p.l) * 60; if (!menu) text(g, p.s, up.x * h, up.y * h, 80 * sim.size, '#ffd93b'); g.globalAlpha = 1; return true; });
  if (sim.phase === 'count' && !menu) text(g, String(Math.max(1, Math.ceil(sim.count))), 0, 0, 230, '#ffffff');
}
// Ton: tiefe, kurze Klänge. Alles läuft durch einen Filter, der die Höhen wegnimmt.
const VOL = [['Ton: normal', .55], ['Ton: leise', .22], ['Ton: aus', 0]];
let AC = null, OUT = null, NOISE = null, vol = 0, lastS = {};
function setVol(i) { vol = i; if (OUT) OUT.gain.value = VOL[i][1]; }
function audio() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || webkitAudioContext)(); OUT = AC.createGain(); const f = AC.createBiquadFilter(), c = AC.createDynamicsCompressor(); f.type = 'lowpass'; f.frequency.value = 1500; f.Q.value = .4;
      OUT.connect(f).connect(c).connect(AC.destination); setVol(vol);
      NOISE = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (AC.state === 'suspended') AC.resume();
  } catch { }
}
function snd(k, v) {
  if (!AC || !VOL[vol][1] || !G.playing) return; const t = AC.currentTime; if (t - (lastS[k] || -1) < .05) return; lastS[k] = t; v = Math.min(1, Math.max(.05, v));
  const env = (g, at, len, a, peak) => { g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), at + a); g.gain.exponentialRampToValueAtTime(.0001, at + len); };
  const tone = (f0, f1, len, peak, at = 0, a = .003) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + len); env(g, t + at, len, a, peak); o.connect(g).connect(OUT); o.start(t + at); o.stop(t + at + len + .02); };
  const puff = (freq, len, peak, at = 0) => { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NOISE; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.2; env(g, t + at, len, .002, peak); s.connect(f).connect(g).connect(OUT); s.start(t + at, Math.random() * .2, len + .02); };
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
