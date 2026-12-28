// Pinball für 2 bis 6. Der Tisch fällt zu jedem Spieler hin ab, jeder verteidigt mit zwei Flippern sein Loch.
// Baut auf Sim auf, damit Menü, Online, Pause und Punkte dieselben bleiben.
const PINS = [
  { id: 'retter', name: 'Retter', skill: 'Ballretter', text: 'Drei Sekunden lang ist dein Loch zu und die Kugel springt zurück.', cd: 16, dur: 3 },
  { id: 'rempler', name: 'Rempler', skill: 'Rempler', text: 'Du rempelst den Tisch: Alle Kugeln in deinem Feld fliegen nach oben.', cd: 11, dur: .35 },
  { id: 'extra', name: 'Nachlader', skill: 'Extrakugel', text: 'Schießt aus deinem Feld eine zusätzliche Kugel auf die anderen.', cd: 18, dur: .35 }
];
const PIN = {
  ball: 17, g: 760, vmax: 2500,
  half: 125, depth: 112, len: 106, thick: 10,     // Loch: halbe Breite, Höhe der Drehpunkte, Flipperlänge, halbe Dicke
  rest: -.5, up: .54, rise: 25, fall: 13,         // Winkel und Tempo der Flipper
  side: 340, slope: .47
};
function makePinTable(n) {
  const R = { 2: 590, 3: 590, 4: 590, 5: 660, 6: 740 }[n], h = Math.PI / n, seats = [], segs = [], pts = [];
  // Schräge vom Flipper hoch bis zur Seitenwand oder zur Grenze des Nachbarn
  const rho = Math.min(PIN.side / Math.sin(h), (R - PIN.depth + PIN.half * PIN.slope) / (Math.cos(h) + Math.sin(h) * PIN.slope));
  const edgeS = rho * Math.sin(h), edgeH = R - rho * Math.cos(h), kneeH = PIN.depth + (edgeS - PIN.half) * PIN.slope;
  for (let i = 0; i < n; i++) {
    const th = Math.PI / 2 + i * 2 * h, o = dir(th), r = { x: o.y, y: -o.x }, at = (s, y) => ({ x: o.x * (R - y) + r.x * s, y: o.y * (R - y) + r.y * s });
    seats.push({ i, th, o, r, at });
    const line = [[edgeS, edgeH], ...(edgeH - kneeH > 6 ? [[edgeS, kneeH]] : []), [PIN.half, PIN.depth], [PIN.half, 0], [-PIN.half, 0], [-PIN.half, PIN.depth], ...(edgeH - kneeH > 6 ? [[-edgeS, kneeH]] : []), [-edgeS, edgeH]].map(q => at(...q));
    const hole = line.length / 2 - 1;
    for (let k = 0; k + 1 < line.length; k++) { segs.push({ a: line[k], b: line[k + 1], owner: i, hole: k === hole, slope: Math.abs(k - hole) === 2 }); pts.push(line[k]); }
  }
  for (const s of segs) { const l = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y); s.len = l; s.t = { x: (s.b.x - s.a.x) / l, y: (s.b.y - s.a.y) / l }; s.n = { x: s.t.y, y: -s.t.x }; const m = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 }; s.mid = m; }
  // Normalen nach innen: Umlaufsinn über die Fläche bestimmen
  const area = pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p.x * q.y - q.x * p.y; }, 0); if (area > 0) for (const s of segs) s.n = { x: -s.n.x, y: -s.n.y };
  return { n, R, seats, segs, pts, edges: segs, goal: PIN.half, sides: seats.map(s => ({ mid: s.at(0, 0), n: { x: -s.o.x, y: -s.o.y }, t: s.r, len: 2 * PIN.half, owner: s.i })), zones: [] };
}

class PinSim extends Sim {
  constructor(players, lives = 5, opts = {}) {
    super(players, lives, { ...opts, puck: 0, map: 0, size: 0 });
    this.pin = true; this.coop = opts.pm === 2; this.table = this.arena = makePinTable(this.n); this.size = 1; this.pucks = []; this.serve = []; this.ev = []; this.hot = [];
    this.pl.forEach((p, i) => { const s = this.table.seats[i], q = s.at(0, 170); Object.assign(p, { c: PINS[p.char] || PINS[0], x: q.x, y: q.y, direct: false, fl: 0, a: [PIN.rest, PIN.rest], w: [0, 0], stun: 0, lit: 0, dmg: 0, cd: 5 }); });
    const ring = this.coop ? 250 : 150;
    this.bumps = Array.from({ length: 5 }, (_, k) => ({ x: Math.cos(k * 1.2566 + .3) * ring, y: Math.sin(k * 1.2566 + .3) * ring, r: 34 })); if (!this.coop) this.bumps.push({ x: 0, y: 0, r: 46 });
    this.lamps = this.coop ? [] : Array.from({ length: 10 }, (_, k) => ({ x: Math.cos(k * .6283) * 262, y: Math.sin(k * .6283) * 262, own: -1 }));
    if (this.coop) { this.lives = this.team = 4 + this.n * 2; this.boss = { x: 0, y: 0, r: 80, hp: 150 + 130 * this.n, max: 150 + 130 * this.n, next: 8, hurt: 0 }; for (const p of this.pl) p.lives = this.team; }
    this.addPuck(0, 0, Math.floor(Math.random() * this.n));
  }
  pool() { return EVENTS.map((e, i) => e.only === 'pin' || ['zwei', 'regen', 'riese', 'mini', 'strudel', 'doppelt', 'klau', 'geist'].includes(e.id) && !(this.coop && e.id === 'klau') ? i : -1).filter(i => i >= 0); }
  goalHalf() { return PIN.half; }
  bumpers() { return []; } pillars() { return []; } keepIn() { }
  sector(p) { const T = 2 * Math.PI, w = T / this.n; return Math.floor((((Math.atan2(p.y, p.x) - Math.PI / 2 + w / 2) % T) + T) % T / w) % this.n; }
  local(i, q) { const s = this.table.seats[i], d = q.x * s.o.x + q.y * s.o.y; return { s: q.x * s.r.x + q.y * s.r.y, h: this.table.R - d, vs: q.vx * s.r.x + q.vy * s.r.y, vh: -(q.vx * s.o.x + q.vy * s.o.y) }; }
  setLocal(i, q, vs, vh) { const s = this.table.seats[i]; q.vx = s.r.x * vs - s.o.x * vh; q.vy = s.r.y * vs - s.o.y * vh; }
  addPuck(x, y, to) {
    if (!this.table) return; const a = to >= 0 ? this.table.seats[to].th + (Math.random() - .5) * .9 : Math.random() * 6.3, d = this.coop ? 130 : 95;
    const q = { id: ++this.pid, x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, w: 0, a: 0, idle: 0, last: -1, r: PIN.ball, fire: 0, zap: 0, fake: 0, banks: 0 };
    this.pucks.push(q); this.ev.push(['serve', q.x, q.y]); return q;
  }
  ability(i) {
    const p = this.pl[i]; if (!p || !p.alive || p.cd > 0 || this.phase !== 'play') return false;
    p.cd = p.c.cd; p.act = p.c.dur; const s = this.table.seats[i], c = s.at(0, 60); this.ev.push(['skill', c.x, c.y, i]);
    if (p.c.id === 'rempler') for (const q of this.pucks) if (this.sector(q) === i) { this.setLocal(i, q, (Math.random() - .5) * 700, 1300 + Math.random() * 300); q.last = i; }
    if (p.c.id === 'extra' && this.pucks.length < 6) { const q = this.addPuck(0, 0, i), c = s.at(0, 190); q.x = c.x; q.y = c.y; q.last = i; this.setLocal(i, q, (Math.random() - .5) * 600, 1700); }
    return true;
  }
  // Fläche oder Punkt, gegen den die Kugel stößt
  hitPoint(q, px, py, rad, e, vx = 0, vy = 0) {
    const dx = q.x - px, dy = q.y - py, d = Math.hypot(dx, dy) || .001, o = rad + q.r - d; if (o <= 0) return -1;
    q.x += dx / d * o; q.y += dy / d * o; return this.bounce(q, dx / d, dy / d, vx, vy, e, .08);
  }
  step() {
    const dt = STEP; this.t += dt; if (this.phase === 'count') { this.count -= dt; if (this.count <= 0) this.phase = 'play'; }
    const live = this.phase === 'play', T = this.table; if (live && !this.remote) this.rules(dt);
    for (const p of this.pl) {
      if (p.bot !== null && live && !this.remote && p.alive) this.think(p, dt); p.stun = Math.max(0, p.stun - dt);
      const f = p.stun > 0 || !p.alive ? 0 : this.fx('falsch') ? (p.fl & 1) << 1 | p.fl >> 1 : p.fl;
      for (const k of [0, 1]) { const on = f >> k & 1, a0 = p.a[k]; p.a[k] = on ? Math.min(PIN.up, a0 + PIN.rise * dt) : Math.max(PIN.rest, a0 - PIN.fall * dt); p.w[k] = (p.a[k] - a0) / dt; if (on && a0 === PIN.rest) this.ev.push(['flip', ...Object.values(T.seats[p.i].at(k ? 60 : -60, 100)), p.i]); }
    }
    if (this.boss) this.bossStep(dt, live); if (!live) return;
    const size = PIN.ball * (this.fx('riese') ? 1.55 : this.fx('mini') ? .65 : 1), g = PIN.g * (this.fx('mond') ? .35 : this.fx('steil') ? 1.9 : 1);
    for (const q of [...this.pucks]) {
      q.r += (size - q.r) * Math.min(1, dt * 7); const i = this.sector(q), s = T.seats[i], p = this.pl[i];
      q.vx += s.o.x * g * dt; q.vy += s.o.y * g * dt; if (this.fx('strudel')) { const l = Math.hypot(q.x, q.y) || 1; q.vx -= q.y / l * 900 * dt; q.vy += q.x / l * 900 * dt; }
      const f = 1 - .12 * dt; q.vx *= f; q.vy *= f; q.x += q.vx * dt; q.y += q.vy * dt; q.a += Math.hypot(q.vx, q.vy) / q.r * dt;
      let gone = false;
      for (const e of T.segs) {
        const rx = q.x - e.a.x, ry = q.y - e.a.y, u = clamp(rx * e.t.x + ry * e.t.y, 0, e.len), px = e.a.x + e.t.x * u, py = e.a.y + e.t.y * u; if (Math.abs(q.x - px) > 60 || Math.abs(q.y - py) > 60) continue;
        if (e.hole) {
          const d = rx * e.n.x + ry * e.n.y, w = this.pl[e.owner], shut = !w.alive || w.act > 0 && w.c.id === 'retter'; if (d > q.r || Math.abs(this.local(e.owner, q).s) > PIN.half) continue;
          if (shut) { q.x += e.n.x * (q.r - d); q.y += e.n.y * (q.r - d); if (!this.remote) { this.setLocal(e.owner, q, (Math.random() - .5) * 260, 1350 + Math.random() * 350); if (w.alive) q.last = w.i; this.ev.push(['kick', q.x, q.y, e.owner]); } }
          else if (d < -4) { if (!this.remote) this.goal(q, e.owner); gone = true; break; }
          continue;
        }
        const h = this.hitPoint(q, px, py, 0, e.slope ? .32 : .58); if (h > 90) { q.banks++; this.ev.push(['wall', px, py, h * .8]); }
      }
      if (gone) continue;
      for (let k = 0; k < this.bumps.length; k++) { const b = this.bumps[k], h = this.hitPoint(q, b.x, b.y, b.r, .9); if (h > 0) { const v = Math.hypot(q.vx, q.vy) || 1, w = Math.max(v, 900); q.vx *= w / v; q.vy *= w / v; this.ev.push(['bump', b.x, b.y, k, q.last]); } }
      if (this.boss) { const b = this.boss, h = this.hitPoint(q, b.x, b.y, b.r, .75); if (h > 40) { const v = Math.hypot(q.vx, q.vy) || 1, w = Math.max(v, 700); q.vx *= w / v; q.vy *= w / v; if (!this.remote) this.hurtBoss(q, h); } }
      if (!this.remote) for (const l of this.lamps) if (q.last >= 0 && l.own !== q.last && Math.hypot(q.x - l.x, q.y - l.y) < 24) { l.own = q.last; this.ev.push(['lamp', l.x, l.y, q.last]); if (this.lamps.filter(x => x.own === q.last).length >= 5) this.jackpot(q.last); }
      for (const j of [i, (i + 1) % this.n, (i + this.n - 1) % this.n]) this.flippers(q, this.pl[j]);
      const v = Math.hypot(q.vx, q.vy); if (v > PIN.vmax) { q.vx *= PIN.vmax / v; q.vy *= PIN.vmax / v; }
      q.idle = v < 30 ? q.idle + dt : 0; if (q.idle > (p.alive && p.fl ? 8 : 2) && !this.remote) { this.setLocal(i, q, (Math.random() - .5) * 500, 900); q.idle = 0; }
      if (Math.hypot(q.x, q.y) > T.R + 80 && !this.remote) { q.x = 0; q.y = 100; q.vx = q.vy = 0; }
    }
    for (let i = 0; i < this.pucks.length; i++) for (let j = i + 1; j < this.pucks.length; j++) {
      const a = this.pucks[i], b = this.pucks[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = a.r + b.r - d; if (o <= 0) continue;
      const x = dx / d, y = dy / d, v = (b.vx - a.vx) * x + (b.vy - a.vy) * y; a.x -= x * o / 2; a.y -= y * o / 2; b.x += x * o / 2; b.y += y * o / 2;
      if (v < 0) { const m = v * .95; a.vx += m * x; a.vy += m * y; b.vx -= m * x; b.vy -= m * y; if (v < -90) this.ev.push(['wall', a.x + x * a.r, a.y + y * a.r, -v]); }
    }
  }
  tip(i, k, c = PIN.len) { const p = this.pl[i], m = k ? -1 : 1; return this.table.seats[i].at(-m * PIN.half + m * Math.cos(p.a[k]) * c, PIN.depth + Math.sin(p.a[k]) * c); }
  flippers(q, p) {
    if (!p.alive) return; const l = this.local(p.i, q); if (l.h > PIN.depth + PIN.len + 40 || Math.abs(l.s) > PIN.half + 40) return;
    const S = this.table.seats[p.i];
    for (const k of [0, 1]) {
      const m = k ? -1 : 1, a = p.a[k], cx = m * Math.cos(a), cy = Math.sin(a), rs = l.s + m * PIN.half, rh = l.h - PIN.depth, c = clamp(rs * cx + rh * cy, 0, PIN.len), pt = S.at(-m * PIN.half + cx * c, PIN.depth + cy * c);
      const vs = -m * Math.sin(a) * p.w[k] * c, vh = Math.cos(a) * p.w[k] * c, h = this.hitPoint(q, pt.x, pt.y, PIN.thick, p.w[k] > 1 ? .42 : .28, S.r.x * vs - S.o.x * vh, S.r.y * vs - S.o.y * vh);
      if (h >= 0) { if (p.w[k] > 1 || q.last < 0) { if (q.last !== p.i) { q.prev = q.last; q.prevT = this.t; } if (h > 60) { q.last = p.i; q.banks = 0; } } if (h > 120) this.ev.push(['hit', pt.x, pt.y, h, p.i]); }
    }
  }
  jackpot(i) { for (const l of this.lamps) l.own = -1; this.ev.push(['jack', 0, 0, i]); for (let k = 0; k < 2 && this.pucks.length < 5; k++) { const o = this.pl.filter(p => p.alive && p.i !== i), q = this.addPuck(0, 0, o[Math.floor(Math.random() * o.length)]?.i ?? i); q.last = i; } }
  goal(q, i) {
    const p = this.pl[i], from = q.last !== i ? q.last : this.t - (q.prevT ?? -99) < 6 ? q.prev ?? -1 : -1, by = this.pl[from], loss = this.fx('doppelt') ? 2 : 1; let stole = 0;
    this.pucks = this.pucks.filter(x => x !== q);
    if (this.coop) {
      this.team = Math.max(0, this.team - loss); for (const x of this.pl) x.lives = this.team; this.ev.push(['goal', q.x, q.y, i, -1, 0, 0, 0]);
      if (!this.team) return this.end(false);
    } else {
      p.lives = Math.max(0, p.lives - loss); if (this.fx('klau') && by?.alive && by.lives < this.lives + 3) { by.lives++; stole = 1; }
      this.ev.push(['goal', q.x, q.y, i, from, q.banks > 0 ? 1 : 0, 0, stole]);
      if (p.lives <= 0) { p.alive = false; p.fl = 0; this.places.unshift(i); this.ev.push(['out', q.x, q.y, i]); }
      const left = this.pl.filter(x => x.alive); if (left.length === 1 || !this.opts.demo && left.every(x => x.bot !== null)) { this.places.unshift(...left.sort((a, b) => b.lives - a.lives).map(x => x.i)); this.phase = 'over'; this.ev.push(['over']); return; }
    }
    if (!this.pucks.length) this.serve.push({ t: 1, to: i });
  }
  end(won) { this.won = won; this.places = this.pl.map(p => p.i).sort((a, b) => this.pl[b].dmg - this.pl[a].dmg); this.phase = 'over'; this.ev.push(['over']); }
  hurtBoss(q, h) {
    const b = this.boss; if (this.t - b.hurt < .05) return; const d = Math.round(clamp(h / 90, 3, 26)); b.hurt = this.t; b.hp = Math.max(0, b.hp - d); if (this.pl[q.last]) this.pl[q.last].dmg += d; this.ev.push(['boss', q.x, q.y, d, q.last]);
    if (!b.hp) { this.ev.push(['bossdown', b.x, b.y]); this.end(true); }
  }
  // Boss: wandert, spuckt Kugeln aus und legt Flipper lahm, je weniger Leben, desto öfter
  bossStep(dt, live) {
    const b = this.boss, rage = 1 - b.hp / b.max; b.x = Math.cos(this.t * (.5 + rage * .5)) * 70; b.y = Math.sin(this.t * (.8 + rage * .6)) * 70; if (!live || this.remote || (b.next -= dt) > 0) return;
    b.next = 9 - rage * 4; if (Math.random() < .5 && this.pucks.length < 2 + Math.floor(this.n / 2)) { this.addPuck(0, 0, Math.floor(Math.random() * this.n)); this.ev.push(['spit', b.x, b.y]); }
    else { const p = this.pl[Math.floor(Math.random() * this.n)], c = this.table.seats[p.i].at(0, 100); p.stun = 2.2; this.ev.push(['stun', c.x, c.y, p.i]); }
  }
  think(p, dt) {
    const A = p.ai, L = p.bot; if (A.hold > 0) { if ((A.hold -= dt) <= 0) p.fl = 0; return; } if ((A.cool = (A.cool || 0) - dt) > 0) return;
    for (const q of this.pucks) {
      const l = this.local(p.i, q); if (l.h > 330 || Math.abs(l.s) > 190 || l.vh > 250) continue;
      if (this.fx('geist') && Math.sin(this.t * 3.2) < .1 && Math.random() < .97) continue;
      if (l.h < 150 && Math.abs(l.s) < 38 && l.vh < -250 && p.c.id === 'retter' && Math.random() < .02 + L * .03) this.ability(p.i);
      if (l.h < 170 && l.vh < -200 && p.c.id === 'rempler' && Math.random() < .01 + L * .015) this.ability(p.i);
      const lead = .045, s = l.s + l.vs * lead, h = l.h + l.vh * lead, k = s < 0 ? 0 : 1, m = k ? -1 : 1, c = (s + m * PIN.half) * m, top = PIN.depth + Math.sin(PIN.rest) * c;
      if (c > 28 && c < PIN.len + 16 && h - top < 40 && h - top > -30) {
        if (Math.random() < [.3, .14, .04][L]) { A.cool = .16; return; }          // verpasst
        p.fl = this.fx('falsch') && Math.random() < .5 ? 2 - k : 1 << k; A.hold = .13; A.cool = .1; return;
      }
    }
    if (p.c.id === 'extra' && !p.cd && Math.random() < .002) this.ability(p.i);
  }
  pack() { const o = super.pack(); o.f = this.pl.map(p => [p.fl, Math.round(p.stun * 10) / 10, p.dmg]); o.l = this.lamps.map(l => l.own); if (this.boss) o.b = [this.boss.hp, this.team, this.won === undefined ? -1 : +this.won]; return o; }
  apply(s) {
    super.apply(s); s.f?.forEach(([fl, st, d], i) => { const p = this.pl[i]; if (i !== this.opts.me) p.fl = fl; p.stun = st; p.dmg = d; p.ox = p.oy = 0; }); s.l?.forEach((o, i) => { if (this.lamps[i]) this.lamps[i].own = o; });
    if (s.b && this.boss) { this.boss.hp = s.b[0]; this.team = s.b[1]; if (s.b[2] >= 0) this.won = !!s.b[2]; }
  }
}
if (typeof module !== 'undefined') module.exports = { PinSim, PINS, PIN, makePinTable };
