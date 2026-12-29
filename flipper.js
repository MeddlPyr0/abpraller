// Glockenturm: klassischer Flipper für einen Spieler. Nur Physik und Regeln, kein Bild und kein Ton.
// Maße: x nach rechts 0 bis 560, y nach unten 0 bis 1100, z ist die Höhe. Kugelradius 14 entspricht 27 mm.
const FL = {
  r: 14, g: 860, gz: 7400, step: 1 / 600, vmax: 3100,
  flip: { len: 82, r0: 11, r1: 7, rest: .5, up: -.52, acc: 5200, vup: 30.5, vdown: 17, y: 940, xl: 155, xr: 361 },
  wall: 12, sep: 504, lane: 548
};
const flSeg = (x1, y1, x2, y2, o = {}) => { const l = Math.hypot(x2 - x1, y2 - y1); return { x1, y1, x2, y2, l, tx: (x2 - x1) / l, ty: (y2 - y1) / l, t: 3, e: .42, ...o }; };
const arcSegs = (cx, cy, r, a0, a1, n, o) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n; return flSeg(cx + r * Math.cos(a), cy + r * Math.sin(a), cx + r * Math.cos(b), cy + r * Math.sin(b), o); });
const mir = x => 516 - x, D2R = Math.PI / 180;

const TABLE = (() => {
  const walls = [], posts = [], P = (x, y, r = 6, e = .7) => posts.push({ x, y, r, e }), chrome = { kind: 'chrome', e: .3 }, wood = { kind: 'wood' }, rub = { kind: 'rubber', e: .72, t: 4 };
  walls.push(flSeg(12, 268, 12, 1100, wood), ...arcSegs(280, 268, 268, Math.PI, 2 * Math.PI, 40, { ...wood, e: .3 }), flSeg(548, 268, 548, 1100, wood), flSeg(504, 275, 504, 1100, { ...wood, t: 4 }));
  // innere Führung der beiden Umläufe bis zu den Oberbahnen
  walls.push(flSeg(60, 268, 60, 408, chrome), ...arcSegs(280, 268, 220, 180 * D2R, 248.7 * D2R, 12, chrome), flSeg(200, 63, 200, 138, chrome), flSeg(254, 68, 254, 138, chrome), flSeg(308, 68, 308, 138, chrome), flSeg(362, 64, 362, 138, chrome), ...arcSegs(280, 268, 220, 291.9 * D2R, 324 * D2R, 6, chrome), flSeg(458, 138.7, 458, 408, chrome));
  P(60, 410); P(458, 410);
  // Rampenkästen und Kathedrale
  for (const m of [x => x, mir]) { walls.push(flSeg(m(98), 436, m(98), 352, chrome), flSeg(m(98), 352, m(162), 352, chrome), flSeg(m(162), 352, m(162), 436, chrome)); P(m(98), 438, 5); P(m(162), 438, 5); }
  walls.push(flSeg(212, 396, 212, 352, wood), flSeg(212, 352, 304, 352, wood), flSeg(304, 352, 304, 396, wood)); P(212, 398, 5); P(304, 398, 5);
  // Bahnen unten, gespiegelt
  for (const m of [x => x, mir]) { walls.push(flSeg(m(54), 806, m(54), 882, chrome), flSeg(m(54), 882, m(147), 935, chrome)); P(m(54), 803, 6); walls.push(flSeg(m(96), 772, m(96), 852, rub), flSeg(m(96), 852, m(144), 880, rub)); P(m(96), 770, 6); P(m(96), 853, 6); P(m(145), 881, 6); }
  walls.push(flSeg(12, 690, 24, 704, rub), flSeg(24, 704, 12, 740, rub), flSeg(504, 690, 492, 704, rub), flSeg(492, 704, 504, 740, rub));
  const slings = [0, 1].map(k => { const m = k ? mir : x => x; return { ...flSeg(m(98), 768, m(148), 879, { t: 5 }), k, cx: m(123), cy: 823, n: k ? { x: -.9118, y: -.4107 } : { x: .9118, y: -.4107 } }; });
  const bumpers = [{ x: 200, y: 222, r: 25 }, { x: 316, y: 214, r: 25 }, { x: 260, y: 298, r: 25 }];
  const drops = 'NACHT'.split('').map((c, i) => ({ c, x: 24, y: 494 + i * 34, h: 15, face: 1 })), candles = [0, 1, 2].map(i => ({ x: 492, y: 508 + i * 46, h: 17, face: -1 }));
  const lanes = [{ c: 'U', x: 227 }, { c: 'H', x: 281 }, { c: 'R', x: 335 }].map(l => ({ ...l, y: 104 }));
  // Rampen als Raumkurve: Eingang unten, oben hinüber, auf der anderen Seite zurück in die Innenbahn
  const L = [[130, 432, 0], [130, 372, 20], [131, 300, 50], [140, 228, 78], [178, 168, 94], [250, 142, 100], [335, 146, 99], [412, 182, 95], [458, 256, 88], [474, 350, 78], [476, 460, 66], [470, 570, 54], [455, 670, 42], [442, 742, 32], [441, 782, 26]];
  const ramps = [L, L.map(([x, y, z], i) => [mir(x), y, z + (i > 2 && i < 10 ? 34 : i === 10 || i === 2 ? 14 : 0)])].map(track);
  return { walls, posts, slings, bumpers, drops, candles, lanes, ramps, spinner: { x: 36, y: 330 }, gateY: 396, stop: { x1: 200, y1: 66, x2: 184, y2: 14 }, wire: { x1: 500, y1: 268, x2: 552, y2: 222 } };
})();
// Glatte Kurve durch die Punkte, abgetastet nach Länge
function track(P) {
  const S = []; const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < 24; k++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; S.push([0, 1, 2].map(j => cr(a[j], b[j], c[j], d[j], k / 24))); }
  S.push(P.at(-1)); const len = [0]; for (let i = 1; i < S.length; i++) len.push(len[i - 1] + Math.hypot(...[0, 1, 2].map(j => S[i][j] - S[i - 1][j])));
  const top = S.reduce((m, p, i) => p[2] > S[m][2] ? i : m, 0);
  return { S, len, total: len.at(-1), top: len[top], pts: P, at(s) { s = clamp(s, 0, this.total - .001); let lo = 0, hi = len.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; len[m] <= s ? lo = m : hi = m; } const f = (s - len[lo]) / (len[hi] - len[lo]), a = S[lo], b = S[hi], d = len[hi] - len[lo]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, dx: (b[0] - a[0]) / d, dy: (b[1] - a[1]) / d, dz: (b[2] - a[2]) / d }; } };
}

const MISSIONS = [
  { name: 'Fledermausplage', text: 'Triff 20-mal die Bumper', need: 20, time: 45, on: 'bump' },
  { name: 'Geisterkutsche', text: 'Fahr 3 Umläufe außen herum', need: 3, time: 50, on: 'orbit' },
  { name: 'Kerzenlicht', text: 'Triff 6 Ziele links und rechts', need: 6, time: 50, on: 'target' },
  { name: 'Orgelsturm', text: 'Schieß 4 Rampen', need: 4, time: 55, on: 'ramp' }
];
class Flipper {
  constructor(seed) {
    this.t = 0; this.ev = []; this.balls = []; this.id = 0; this.score = 0; this.ball = 1; this.max = 3; this.phase = 'ready'; this.btn = [0, 0]; this.plunge = 0; this.charge = 0;
    this.fl = [0, 1].map(k => ({ k, a: FL.flip.rest, w: 0, x: k ? FL.flip.xr : FL.flip.xl, y: FL.flip.y }));
    this.drops = TABLE.drops.map(() => ({ down: 0, t: 0 })); this.hit = { bump: [0, 0, 0], sling: [0, 0], candle: [0, 0, 0], gate: 0 }; this.spin = { a: 0, w: 0 };
    this.lanes = [0, 0, 0]; this.candles = [0, 0, 0]; this.x = 1; this.clock = 0; this.bash = 0; this.open = false; this.kick = true; this.extra = 0; this.extraLit = false; this.locks = 0; this.lockLit = false; this.done = [0, 0, 0, 0]; this.mission = null; this.multi = 0; this.superLit = false; this.midnight = 0;
    this.combo = 0; this.comboT = 0; this.stats = { ramp: 0, orbit: 0, bump: 0, spin: 0, combo: 0, jack: 0, mission: 0 }; this.count = { ramp: 0, orbit: 0, bump: 0 }; this.tilt = 0; this.tilted = false; this.warn = 0; this.saver = 0; this.last = {}; this.hold = []; this.queue = []; this.skill = 1; this.replay = 2500000; this.newBall();
  }
  say(...a) { this.ev.push(a); }
  add(n, x, y, big) { if (this.tilted) return; n *= this.midnight > 0 ? 2 : 1; this.score += n; if (big) this.say('pts', n, x, y); if (this.score >= this.replay) { this.replay += 5000000; this.extra++; this.say('extra'); } }
  newBall() {
    this.skill = Math.floor(Math.random() * 3); this.skillOn = true; this.count = { ramp: 0, orbit: 0, bump: 0 }; this.tilted = false; this.tilt = 0; this.warn = 0; this.saver = 0; this.started = false; this.idle = 0; this.resetDrops();
    this.spawn(); this.phase = 'plunge'; this.say('newball', this.ball);
  }
  spawn(auto) { const b = { id: ++this.id, x: 528, y: 1030, z: 0, vx: 0, vy: 0, on: null, lane: true, auto: auto ? .7 : 0, still: 0, trail: [], spin: [0, 0] }; this.balls.push(b); return b; }
  resetDrops() { for (const d of this.drops) d.down = 0; }
  launch(b, v) { b.vy = -v; b.vx = 0; this.say('launch', v); }
  nudge(dx, dy = 0) {
    if (this.tilted || this.phase === 'over') return; for (const b of this.balls) if (!b.on && !b.held) { b.vx += dx * 150; b.vy += dy * 170; } this.tilt += 1; this.say('nudge', dx, dy);
    if (this.tilt > 3.4) { this.tilted = true; this.mission = null; this.say('tilt'); } else if (this.tilt > 2.2) this.say('danger');
  }
  tick(dt) {
    this.acc = (this.acc || 0) + dt; while (this.acc >= FL.step) { this.acc -= FL.step; this.step(FL.step); }
  }
  step(dt) {
    this.t += dt; if (this.phase === 'over') { this.flippers(dt); return; }
    for (const k in this.hit) { const h = this.hit[k]; if (Array.isArray(h)) for (let i = 0; i < h.length; i++) h[i] = Math.max(0, h[i] - dt * 7); else this.hit[k] = Math.max(0, h - dt * 5); }
    this.tilt = Math.max(0, this.tilt - dt * .45); this.spin.a += this.spin.w * dt; const w0 = this.spin.w; this.spin.w *= Math.exp(-1.1 * dt); if (Math.abs(this.spin.w) < 2) this.spin.w *= Math.exp(-6 * dt);
    const n0 = Math.floor((this.spin.a - w0 * dt) / Math.PI), n1 = Math.floor(this.spin.a / Math.PI); if (n0 !== n1) { this.add(this.mission?.i === 1 ? 5000 : 1000); this.stats.spin++; this.say('spin'); }
    this.flippers(dt); this.rules(dt);
    for (const b of [...this.balls]) this.move(b, dt);
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) {
      const a = this.balls[i], b = this.balls[j]; if (a.on || b.on || a.held || b.held) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = 2 * FL.r - d; if (o <= 0) continue;
      const x = dx / d, y = dy / d, v = (b.vx - a.vx) * x + (b.vy - a.vy) * y; a.x -= x * o / 2; a.y -= y * o / 2; b.x += x * o / 2; b.y += y * o / 2; if (v < 0) { const m = v * .96; a.vx += m * x; a.vy += m * y; b.vx -= m * x; b.vy -= m * y; if (v < -60) this.say('click', a.x, a.y, -v); }
    }
  }
  flippers(dt) {
    const F = FL.flip; for (const f of this.fl) { const on = this.btn[f.k] && !this.tilted && this.phase !== 'over', w = clamp(f.w + (on ? -F.acc : F.acc * .6) * dt, -F.vup, F.vdown), a = clamp(f.a + w * dt, F.up, F.rest); f.w = (a - f.a) / dt; if (f.a === a) f.w = 0; else f.w = w; f.a = a; }
  }
  bounce(b, nx, ny, e, mu = .04, vx = 0, vy = 0) { const vn = (b.vx - vx) * nx + (b.vy - vy) * ny; if (vn >= 0) return 0; b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; const tx = -ny, ty = nx, vt = (b.vx - vx) * tx + (b.vy - vy) * ty, j = clamp(vt * .28, mu * vn, -mu * vn); b.vx -= j * tx; b.vy -= j * ty; return -vn; }
  hitSeg(b, s, e = s.e) {
    const u = clamp((b.x - s.x1) * s.tx + (b.y - s.y1) * s.ty, 0, s.l), px = s.x1 + s.tx * u, py = s.y1 + s.ty * u, dx = b.x - px, dy = b.y - py, R = FL.r + s.t, d2 = dx * dx + dy * dy; if (d2 >= R * R) return -1; const d = Math.sqrt(d2) || .001; b.x += dx / d * (R - d); b.y += dy / d * (R - d); return this.bounce(b, dx / d, dy / d, e);
  }
  move(b, dt) {
    if (b.held) { if ((b.held -= dt) <= 0) { b.held = 0; b.y = 424; b.x = 258; b.vx = 95 + Math.random() * 40; b.vy = 760; this.say('eject', b.x, b.y); } return; }
    if (b.on) return this.ride(b, dt);
    if (b.auto && (b.auto -= dt) <= 0) { b.auto = 0; this.launch(b, 1950 + Math.random() * 250); }
    const T = TABLE; b.vy += FL.g * dt; const f = 1 - .05 * dt; b.vx *= f; b.vy *= f; const v = Math.hypot(b.vx, b.vy); if (v > FL.vmax) { b.vx *= FL.vmax / v; b.vy *= FL.vmax / v; }
    const oy = b.y; b.x += b.vx * dt; b.y += b.vy * dt; b.spin[0] += b.vx * dt / FL.r; b.spin[1] += b.vy * dt / FL.r;
    // Einwegklappe über der Abschussbahn
    if (!b.lane && b.vy > 0 && b.x > 484 && b.y < 285) { const w = T.wire, l = Math.hypot(w.x2 - w.x1, w.y2 - w.y1); this.hitSeg(b, { ...w, l, tx: (w.x2 - w.x1) / l, ty: (w.y2 - w.y1) / l, t: 2 }, .3); }
    if (b.lane && b.y < 196) { b.lane = false; if (!this.started) { this.started = true; this.saver = Math.max(this.saver, 13); this.phase = 'play'; this.say('go'); } }
    if (b.lane && b.y > 1030) { b.y = 1030; if (b.vy > 0) b.vy *= -.25; }
    // Klappe links oben: hält Abschuss und rechten Umlauf an, dann fällt die Kugel in die Oberbahnen
    if (b.vx < 0 && b.y < 80 && b.x > 176 && b.x < 230 && oy < 90) { const w = T.stop, l = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), side = (b.x - w.x1) * (w.y2 - w.y1) - (b.y - w.y1) * (w.x2 - w.x1); if (side < 0) { const h = this.hitSeg(b, { ...w, l, tx: (w.x2 - w.x1) / l, ty: (w.y2 - w.y1) / l, t: 2 }, .28); if (h > 30) { this.say('metal', b.x, b.y, h); if (this.t - (this.last.R ?? -9) < 2.5) this.orbit(b, 'R'); } } }
    for (const s of T.walls) { if (b.x < Math.min(s.x1, s.x2) - 20 || b.x > Math.max(s.x1, s.x2) + 20 || b.y < Math.min(s.y1, s.y2) - 20 || b.y > Math.max(s.y1, s.y2) + 20) continue; const h = this.hitSeg(b, s); if (h > 130) this.say(s.kind === 'chrome' ? 'metal' : s.kind === 'rubber' ? 'rubber' : 'wall', b.x, b.y, h); }
    for (const p of T.posts) { const dx = b.x - p.x, dy = b.y - p.y, R = p.r + FL.r; if (Math.abs(dx) > R || Math.abs(dy) > R) continue; const d = Math.hypot(dx, dy); if (d < R) { b.x += dx / d * (R - d); b.y += dy / d * (R - d); const h = this.bounce(b, dx / d, dy / d, p.e); if (h > 110) this.say('rubber', b.x, b.y, h); } }
    T.bumpers.forEach((p, i) => { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy), R = p.r + FL.r; if (d >= R) return; const x = dx / d, y = dy / d; b.x = p.x + x * R; b.y = p.y + y * R; this.bounce(b, x, y, .6); if (this.tilted) return; const vn = b.vx * x + b.vy * y, w = 780 + Math.random() * 160; if (vn < w) { b.vx += x * (w - vn); b.vy += y * (w - vn); } this.hit.bump[i] = 1; this.stats.bump++; this.count.bump++; this.add(this.mission?.i === 0 ? 5000 : 1500); this.say('bump', p.x, p.y, i); this.progress('bump'); });
    for (const s of T.slings) { const vn = b.vx * s.n.x + b.vy * s.n.y, h = this.hitSeg(b, s, .5); if (h > 60 && vn < 0 && !this.tilted) { const u = ((b.x - s.x1) * s.tx + (b.y - s.y1) * s.ty) / s.l; if (u > .08 && u < .92) { b.vx += s.n.x * 560; b.vy += s.n.y * 560; this.hit.sling[s.k] = 1; this.add(500); this.say('sling', s.cx, s.cy, s.k); } } }
    T.drops.forEach((d, i) => { if (this.drops[i].down) return; const h = this.hitSeg(b, flSeg(d.x, d.y - d.h, d.x, d.y + d.h, { t: 3 }), .35); if (h > 70) { this.drops[i].down = 1; this.add(4000, d.x, d.y); this.say('drop', d.x, d.y, i); this.progress('target'); if (this.drops.every(x => x.down)) this.bank(); } });
    T.candles.forEach((c, i) => { const h = this.hitSeg(b, flSeg(c.x, c.y - c.h, c.x, c.y + c.h, { t: 3 }), .5); if (h > 70) { this.hit.candle[i] = 1; this.add(3000); this.say('candle', c.x, c.y, i, this.candles[i]); this.progress('target'); if (!this.candles[i]) { this.candles[i] = 1; if (this.candles.every(Boolean)) { this.candles = [0, 0, 0]; this.add(25000, c.x - 60, c.y, 1); if (!this.kick) { this.kick = true; this.say('kicklit'); } else this.say('candles'); } } } });
    // Kathedrale: dreimal gegen das Tor, dann ist die Krypta offen
    if (b.y < 440 && b.y > 380 && b.x > 206 && b.x < 310) {
      if (!this.open) { const h = this.hitSeg(b, flSeg(214, 396, 302, 396, { t: 4 }), .55); if (h > 150 && !this.tilted) { this.hit.gate = 1; this.bash++; this.add(10000, 258, 380, 1); this.say('gate', 258, 396, this.bash); if (this.multi && this.superLit) this.superJackpot(); else if (this.bash >= 3) { this.open = true; this.say('open'); } } }
      else if (b.y < 396 && b.x > 218 && b.x < 298) { b.held = 1.5; b.x = 258; b.y = 372; b.vx = b.vy = 0; this.crypt(); return; }
    }
    // Rampen
    if (b.vy < -240 && b.y < 432 && b.y > 408) for (const k of [0, 1]) { const x = k ? 386 : 130; if (Math.abs(b.x - x) < 31) { b.on = { k, s: 2, v: -b.vy * .97, done: false }; this.say('rampin', b.x, b.y, k); return; } }
    // Umläufe und Spinner
    if (b.x < 60 && oy > 330 && b.y <= 330) { this.spin.w += Math.min(70, -b.vy * .035); this.last.L = this.t; } if (b.x < 60 && oy < 330 && b.y >= 330) this.spin.w -= Math.min(60, b.vy * .03);
    if (b.x > 458 && b.x < 504 && oy < 330 && b.y >= 330 && this.t - (this.last.L ?? -9) < 2.5) this.orbit(b, 'L'); if (b.x > 458 && b.x < 504 && oy > 330 && b.y <= 330) this.last.R = this.t;
    // Oberbahnen
    if (oy < 104 && b.y >= 104) T.lanes.forEach((l, i) => { if (Math.abs(b.x - l.x) < 26) this.top(i, l); });
    // Innenbahnen und Außenbahnen
    for (const k of [0, 1]) { const x = k ? mir(b.x) : b.x; if (oy < 850 && b.y >= 850) { if (x > 54 && x < 98) { this.add(2000); this.say('inlane', b.x, b.y, k); } if (x > 12 && x < 54 && b.x < 504) { this.add(8000, b.x, b.y - 40, 1); this.say('outlane', b.x, b.y, k); } } }
    if (b.x < 54 && b.y > 985 && b.vy > 0 && this.kick && !this.tilted) { this.kick = false; b.x = 33; b.vx = 0; b.vy = -1750; this.say('kickback', 33, 985); }
    this.flipHit(b);
    if (!b.lane) { b.still = v < 18 ? b.still + dt : 0; if (b.still > (this.btn[0] || this.btn[1] ? 14 : 3.5)) { b.vx += (Math.random() - .5) * 400; b.vy -= 350; b.still = 0; } }
    if (b.y > 1085 && !b.lane || !isFinite(b.x)) this.drain(b);
  }
  flipHit(b) {
    const F = FL.flip; if (b.y < 860 || b.y > 1040) return;
    for (const f of this.fl) {
      const m = f.k ? -1 : 1, cx = m * Math.cos(f.a), cy = Math.sin(f.a), rx = b.x - f.x, ry = b.y - f.y, c = clamp(rx * cx + ry * cy, 0, F.len), r = F.r0 + (F.r1 - F.r0) * c / F.len, dx = rx - cx * c, dy = ry - cy * c, d = Math.hypot(dx, dy) || .001, R = r + FL.r; if (d >= R) continue;
      const nx = dx / d, ny = dy / d; b.x += nx * (R - d); b.y += ny * (R - d); const vx = -m * Math.sin(f.a) * f.w * c, vy = Math.cos(f.a) * f.w * c, fast = Math.abs(f.w) > 4, h = this.bounce(b, nx, ny, fast ? .38 : .3, .1, vx, vy); if (h > 150) this.say('flipball', b.x, b.y, h, f.k);
    }
  }
  tip(k) { const f = this.fl[k], m = k ? -1 : 1; return { x: f.x + m * Math.cos(f.a) * FL.flip.len, y: f.y + Math.sin(f.a) * FL.flip.len }; }
  ride(b, dt) {
    const o = b.on, T = TABLE.ramps[o.k], p = T.at(o.s); o.v += (FL.g * p.dy - FL.gz * p.dz) * dt; o.v *= 1 - .22 * dt; o.s += o.v * dt; const q = T.at(o.s); b.x = q.x; b.y = q.y; b.z = q.z; b.spin[1] += o.v * dt / FL.r;
    if (!o.done && o.s > T.top) { o.done = true; this.ramp(o.k, b); }
    if (o.s <= 0) { b.on = null; b.z = 0; b.y = 438; b.vx = (Math.random() - .5) * 60; b.vy = Math.max(80, -o.v); this.say('rampfail'); return; }
    if (o.done && this.lockHere && o.s > T.top + 4 && b.lock) { b.lock = false; }
    if (o.s >= T.total - 1) { b.on = null; b.z = 0; b.vx = q.dx * 60; b.vy = Math.min(420, Math.max(120, o.v * .4)); this.say('rampout', b.x, b.y, o.k); }
  }
  /* Regeln */
  progress(kind, n = 1) { const m = this.mission; if (!m || MISSIONS[m.i].on !== kind) return; m.n += n; this.say('step', m.i, m.n); if (m.n >= MISSIONS[m.i].need) { this.done[m.i] = 1; this.stats.mission++; this.mission = null; const p = 250000 + 100000 * (this.done.filter(Boolean).length - 1); this.add(p, 258, 520, 1); this.say('mission', m.i, p); } }
  chain() { this.combo = this.comboT > 0 ? this.combo + 1 : 1; this.comboT = 4.5; if (this.combo > 1) { this.stats.combo = Math.max(this.stats.combo, this.combo); this.add(10000 * this.combo, 258, 560, 1); this.say('combo', this.combo); } }
  ramp(k, b) {
    if (this.tilted) return; this.stats.ramp++; this.count.ramp++; this.chain(); this.add(15000, b.x, b.y, 1); this.say('ramp', b.x, b.y, k); this.progress('ramp');
    if (this.multi) { this.jackpot(k); return; }
    if (this.clock < 12) { this.clock++; this.say('hour', this.clock); if (this.clock === 6) { this.extraLit = true; this.say('extralit'); } if (this.clock === 12) { this.open = true; this.say('midnightlit'); } }
    if (this.lockLit && k === 1) { this.locks++; this.balls = this.balls.filter(x => x !== b); if (this.locks >= 2) { this.locks = 0; this.lockLit = false; this.multiball(3); } else { this.say('lock', this.locks); this.saver = Math.max(this.saver, 8); this.spawn(true); } }
  }
  orbit(b, from) { this.last = {}; if (this.tilted) return; this.stats.orbit++; this.count.orbit++; this.chain(); this.add(12000, b.x, b.y, 1); this.say('orbit', b.x, b.y, from); this.progress('orbit'); if (this.multi) this.jackpot(from === 'L' ? 0 : 1, .5); }
  top(i, l) {
    if (this.skillOn && this.saver > 6) { this.skillOn = false; if (i === this.skill) { this.add(75000, l.x, l.y + 50, 1); this.say('skill', 75000); } }
    this.skillOn = false; this.add(2500); this.say('lane', l.x, l.y, i, this.lanes[i]); this.lanes[i] = 1; if (this.lanes.every(Boolean)) { this.lanes = [0, 0, 0]; this.x = Math.min(6, this.x + 1); this.add(20000, 281, 170, 1); this.say('bonusx', this.x); }
  }
  shift(d) { this.lanes = d > 0 ? [this.lanes[2], this.lanes[0], this.lanes[1]] : [this.lanes[1], this.lanes[2], this.lanes[0]]; }
  bank() { this.add(30000, 80, 570, 1); this.say('bank'); this.bankT = 1; if (!this.multi) { this.lockLit = true; this.say('locklit'); } else { this.superLit = true; this.say('superlit'); } }
  crypt() {
    this.bash = 0; this.open = false; if (this.tilted) return; this.say('crypt'); this.add(20000, 258, 470, 1);
    if (this.extraLit) { this.extraLit = false; this.extra++; this.say('extra'); }
    if (this.multi && this.superLit) return this.superJackpot();
    if (this.clock >= 12) { this.clock = 0; this.midnight = 45; this.mission = null; this.say('midnight'); this.multiball(4); return; }
    if (!this.mission && !this.multi) { let i = this.done.findIndex(x => !x); if (i < 0) { this.done = [0, 0, 0, 0]; this.add(1000000, 258, 560, 1); this.say('allmissions'); i = 0; } this.mission = { i, n: 0, t: MISSIONS[i].time }; this.say('start', i); }
  }
  multiball(n) { this.multi = 1; this.superLit = false; this.jp = 100000; this.saver = 16; this.say('multi', n, this.midnight > 0); const now = this.balls.length; for (let i = now; i < n; i++) { const b = this.spawn(true); b.auto = .8 + (i - now) * 1.1; b.y = 1030; b.wait = i; } }
  jackpot(k, f = 1) { this.stats.jack++; const p = this.jp * f; this.jp += 10000; this.add(p, 258, 520, 1); this.say('jackpot', p); if (this.stats.jack % 3 === 0 && !this.superLit) { this.superLit = true; this.open = true; this.say('superlit'); } }
  superJackpot() { this.superLit = false; this.stats.jack++; const p = this.jp * 5; this.add(p, 258, 520, 1); this.say('super', p); }
  rules(dt) {
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.combo = 0; if (this.midnight > 0 && (this.midnight -= dt) <= 0) { this.midnight = 0; this.say('midnightend'); } if (this.saver > 0 && this.phase === 'play' && !this.balls.some(b => b.held)) this.saver -= dt;
    if (this.bankT > 0 && (this.bankT -= dt) <= 0) { this.resetDrops(); this.say('dropsup'); }
    const m = this.mission; if (m && !this.balls.every(b => b.held) && (m.t -= dt) <= 0) { this.mission = null; this.say('fail', m.i); }
    const b = this.balls.find(b => b.lane && b.y > 1015 && !b.auto);
    if (b && this.phase === 'plunge') { if (this.plunge) this.charge = Math.min(1, this.charge + dt * .95); else if (this.charge > 0) { this.launch(b, 1180 + 1500 * this.charge); this.charge = 0; } }
    else { this.charge = 0; if (b && this.phase === 'play') b.auto = .6; } if (b && this.phase === 'plunge' && !b.auto && b.vy > -5 && this.charge === 0) this.idle += dt; else this.idle = 0;
  }
  drain(b) {
    this.balls = this.balls.filter(x => x !== b); if (this.saver > 0 && !this.tilted) { this.say('saved'); if (this.balls.length === 0 && !this.multi) this.saver = Math.min(this.saver, 4); this.spawn(true); return; }
    this.say('drain', b.x); if (this.multi && this.balls.length <= 1) { this.multi = 0; this.superLit = false; this.midnight = 0; if (this.balls.length) this.say('multiend'); } if (this.balls.length) return;
    if (this.mission) { this.mission = null; } const c = this.count, base = c.ramp * 5000 + c.orbit * 4000 + c.bump * 500 + this.clock * 2000, bonus = this.tilted ? 0 : base * this.x; this.score += bonus; this.say('bonus', { ...c, clock: this.clock, x: this.x, bonus }); this.lockLit = false; this.phase = 'bonus'; this.open = this.clock >= 12;
  }
  // nach der Bonusanzeige von außen aufgerufen
  next() { if (this.phase !== 'bonus') return; this.x = 1; if (this.extra > 0) { this.extra--; this.say('again'); this.newBall(); } else if (this.ball < this.max) { this.ball++; this.newBall(); } else { this.phase = 'over'; this.say('over', this.score); } }
}
