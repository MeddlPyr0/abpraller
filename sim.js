// Spielphysik und Regeln. Kein DOM, kein Netz: läuft bei allen gleich.
const PUCK_R = 32, VMAX = 2500, STEP = 1 / 240;
// Physik zum Nachstellen. Längen in Tischeinheiten, der Tisch zu zweit ist 1240 lang.
const PHY = {
  slide: 14, air: .05, air2: .00009,   // Gleiten: Restreibung, Luftwiderstand linear und quadratisch
  wall: .9, wallLoss: .00007, wallMu: .14, // Bande: Rückprall, Verlust bei hartem Aufprall, Reibung
  malletMu: .2, mass: 6,   // Schläger: Rückprall, Reibung, Gewicht im Vergleich zum Puck
  grip: 28, accel: 70000,              // Hand: wie direkt der Schläger folgt, höchste Beschleunigung
  curve: .003, skillCurve: .016        // Bahnkrümmung durch Drall: normal und beim Kurvenschuss
};
const CHARS = [
  { id: 'blitz', name: 'Blitz', speed: 5, power: 2, size: 2, skill: 'Turbo', text: 'Drei Sekunden lang bekommt der Puck fast doppelt so viel Schwung von dir.', cd: 10, dur: 3 },
  { id: 'ramme', name: 'Ramme', speed: 2, power: 5, size: 2, skill: 'Volltreffer', text: 'Dein nächster Treffer macht den Puck zum Feuerball: viel schneller als jeder normale Schuss.', cd: 11, dur: 6 },
  { id: 'dreher', name: 'Dreher', speed: 3, power: 3, size: 3, skill: 'Kurvenschuss', text: 'Der nächste Schlag fliegt in einer starken Kurve.', cd: 9, dur: 5 },
  { id: 'frost', name: 'Frost', speed: 3, power: 2, size: 4, skill: 'Einfrieren', text: 'Bremst alle Pucks für anderthalb Sekunden.', cd: 13, dur: 1.5 },
  { id: 'mauer', name: 'Mauer', speed: 2, power: 2, size: 5, skill: 'Enges Tor', text: 'Dein Tor ist vier Sekunden nur halb so breit.', cd: 14, dur: 4 }
];
const LEVELS = [
  { name: 'Leicht', speed: .42, noise: 125, react: .2, elo: 850 },
  { name: 'Mittel', speed: .58, noise: 90, react: .13, elo: 1050 },
  { name: 'Schwer', speed: .85, noise: 55, react: .07, elo: 1250 }
];
const dot = (a, b) => a.x * b.x + a.y * b.y;
const dir = a => ({ x: Math.cos(a), y: Math.sin(a) });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Events: erst Ansage mit Countdown, dann dur Sekunden aktiv. Standard kennt nur das erste, Party alle.
const EVENTS = [
  { id: 'zwei', name: 'Zweiter Puck', text: 'Noch ein Puck kommt dazu', dur: 2.5 },
  { id: 'regen', name: 'Puck-Regen', text: 'Drei Pucks auf einmal', dur: 3 },
  { id: 'riese', name: 'Riesenpuck', text: 'Der Puck wird fast doppelt so groß', dur: 12 },
  { id: 'mini', name: 'Mini-Puck', text: 'Klein und schwer zu treffen', dur: 12 },
  { id: 'eis', name: 'Glatteis', text: 'Nichts bremst mehr', dur: 11 },
  { id: 'offen', name: 'Scheunentor', text: 'Alle Tore sind riesig', dur: 9 },
  { id: 'dicht', name: 'Mauseloch', text: 'Alle Tore sind winzig', dur: 9 },
  { id: 'strudel', name: 'Strudel', text: 'Der Tisch dreht den Puck im Kreis', dur: 10 },
  { id: 'flipper', name: 'Flipper', text: 'Kreisende Bumper in der Mitte', dur: 14 },
  { id: 'doppelt', name: 'Doppelschaden', text: 'Jedes Tor kostet zwei Leben', dur: 11 },
  { id: 'klau', name: 'Lebensklau', text: 'Wer trifft, bekommt ein Leben dazu', dur: 12 },
  { id: 'gross', name: 'Dicke Schläger', text: 'Alle Schläger wachsen', dur: 11 },
  { id: 'geist', name: 'Geisterpuck', text: 'Der Puck verschwindet immer wieder', dur: 10 }
];
const WARN = 3;
const SIZES = [1, 1.28, 1.55], PACE = [{ hit: .55, air: 2 }, { hit: .8, air: 1 }, { hit: .95, air: .45 }];
function makeArena(n, f = 1) {   // f: Tischgröße, Puck und Schläger bleiben gleich groß
  const R = { 3: 680, 4: 640, 5: 620 }[n], cut = { 2: 80, 3: 120, 4: 85, 5: 60 }[n];
  const goal = { 2: 150, 3: 180, 4: 165, 5: 150 }[n] * (1 + (f - 1) * .6);
  const corners = [];
  // Seite 0 liegt unten, dann im Uhrzeigersinn. Die Fläche dazwischen gehört niemandem (nur beim Rechteck).
  if (n === 2) corners.push([360, 620, 0], [-360, 620, -1], [-360, -620, 1], [360, -620, -1]);
  else for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + i * 2 * Math.PI / n - Math.PI / n;
    corners.push([R * Math.cos(a), R * Math.sin(a), i]);
  }
  for (const c of corners) { c[0] *= f; c[1] *= f; }
  const pts = [], m = corners.length;
  corners.forEach((c, i) => {
    const p = corners[(i + m - 1) % m], q = corners[(i + 1) % m];
    const to = (o) => { const l = Math.hypot(o[0] - c[0], o[1] - c[1]); return { x: c[0] + (o[0] - c[0]) / l * cut, y: c[1] + (o[1] - c[1]) / l * cut }; };
    pts.push({ ...to(p), owner: -1 }, { ...to(q), owner: c[2] });
  });
  const edges = pts.map((a, i) => {
    const b = pts[(i + 1) % pts.length], mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const len = Math.hypot(b.x - a.x, b.y - a.y), t = { x: (b.x - a.x) / len, y: (b.y - a.y) / len };
    let nn = { x: t.y, y: -t.x }; if (dot(nn, mid) > 0) nn = { x: -nn.x, y: -nn.y };
    return { a, b, mid, len, t, n: nn, owner: a.owner };
  });
  const sides = [], zones = [];
  for (let i = 0; i < n; i++) {
    const th = Math.PI / 2 + i * 2 * Math.PI / n;
    sides.push(edges.find(e => e.owner === i));
    zones.push([dir(th - Math.PI / n + Math.PI / 2), dir(th + Math.PI / n - Math.PI / 2)]);
  }
  return { n, pts, edges, sides, zones, goal };
}

class Sim {
  // players: [{name, char, bot: null|0|1|2}]
  constructor(players, lives = 5, opts = {}) {
    this.n = players.length; this.size = SIZES[opts.size ?? 1]; this.pace = PACE[opts.pace ?? 1]; this.arena = makeArena(this.n, this.size); this.opts = opts; this.remote = !!opts.remote;
    this.lives = lives; this.t = 0; this.phase = 'count'; this.count = opts.demo ? .1 : 3.2; this.ev = []; this.pucks = []; this.pid = 0; this.places = []; this.evt = null; this.next = opts.party ? 9 : 16; this.serve = [];
    this.pl = players.map((p, i) => {
      const c = CHARS[p.char], s = this.arena.sides[i], home = { x: s.mid.x + s.n.x * 150, y: s.mid.y + s.n.y * 150 };
      return { i, name: p.name, char: p.char, c, bot: p.bot ?? null, x: home.x, y: home.y, vx: 0, vy: 0, tx: home.x, ty: home.y, r: 45 + c.size * 3.5,
        max: 1500 + c.speed * 170, pow: .94 + c.power * .06, lives, alive: true, cd: 4, act: 0, look: p.look || { m: 0, t: 0, g: 0 }, ai: { nx: 0, ny: 0, t: 0, aim: 0 } };
    });
    this.addPuck(0, 0, Math.floor(Math.random() * this.n));
  }
  // Ab 75 Sekunden wachsen die Tore langsam, damit keine Runde ewig dauert
  fx(id) { return !!this.evt && this.evt.w <= 0 && EVENTS[this.evt.i].id === id; }
  bumpers() { return this.fx('flipper') ? [0, 1, 2].map(i => ({ ...(a => ({ x: Math.cos(a) * 135 * this.size, y: Math.sin(a) * 135 * this.size }))(this.t * .7 + i * 2.094), r: 40 })) : []; }
  goalHalf(i) { const p = this.pl[i], ev = this.fx('offen') ? 1.6 : this.fx('dicht') ? .55 : 1; return Math.min(this.arena.sides[i].len / 2 - 30, ev * this.arena.goal * (1 + clamp((this.t - 75) / 200, 0, .4)) * (p.c.id === 'mauer' && p.act > 0 ? .5 : 1)); }
  // Jeder hat gleich viel Fläche. Scheidet jemand aus, teilen sich die Nachbarn sein Feld, so bleibt jeder Puck erreichbar.
  areas() {
    const key = this.pl.map(p => +p.alive).join(''); if (key === this.zkey) return this.zcache; this.zkey = key;
    const n = this.n, h = Math.PI / n, many = this.pl.filter(p => p.alive).length > 1;
    return this.zcache = this.pl.map((p, i) => {
      if (!p.alive) return null; let a = 0, b = 0;
      if (many) { while (!this.pl[(i - a - 1 + n) % n].alive) a++; while (!this.pl[(i + b + 1) % n].alive) b++; }
      const th = Math.PI / 2 + i * 2 * h, lo = th - h - a * h, hi = th + h + b * h; return { lo, hi, n: [dir(lo + Math.PI / 2), dir(hi - Math.PI / 2)] };
    });
  }
  zoneOf(p) { const a = Math.atan2(p.y, p.x), Z = this.areas(), T = 2 * Math.PI; for (let i = 0; i < this.n; i++) if (Z[i] && ((a - Z[i].lo) % T + T) % T < Z[i].hi - Z[i].lo) return i; return this.pl.findIndex(p => p.alive); }
  addPuck(x, y, to) {
    const p = { id: ++this.pid, x, y, vx: 0, vy: 0, w: 0, a: 0, idle: 0, last: -1, r: PUCK_R, fire: 0, banks: 0 };
    if (to >= 0) { const s = this.arena.sides[to]; p.vx = -s.n.x * 190; p.vy = -s.n.y * 190; }
    this.pucks.push(p); this.ev.push(['serve', x, y]);
  }
  ability(i) {
    const p = this.pl[i];
    if (!p || !p.alive || p.cd > 0 || this.phase !== 'play') return false;
    p.cd = p.c.cd; p.act = p.c.dur; this.ev.push(['skill', p.x, p.y, i]); return true;
  }
  step() {
    const dt = STEP; this.t += dt;
    if (this.phase === 'count') { this.count -= dt; if (this.count <= 0) this.phase = 'play'; }
    const live = this.phase === 'play';
    if (!this.remote && live) this.rules(dt);
    for (const p of this.pl) if (p.alive) { if (p.bot !== null && live && !this.remote) this.think(p, dt); this.moveMallet(p, dt); }
    if (!live) return;
    const cold = this.pl.some(p => p.alive && p.c.id === 'frost' && p.act > 0), k = cold ? .22 : 1;
    const ice = this.fx('eis'), size = PUCK_R * (this.fx('riese') ? 1.8 : this.fx('mini') ? .6 : 1), pegs = this.bumpers(), grow = this.fx('gross') ? 1.45 : 1;
    for (const p of this.pl) { p.r0 = p.r0 || p.r; p.r += (p.r0 * grow - p.r) * Math.min(1, dt * 7); }
    for (const q of [...this.pucks]) {
      q.r += (size - q.r) * Math.min(1, dt * 7); q.fire = Math.max(0, q.fire - dt * k);
      if (this.fx('strudel')) { const l = Math.hypot(q.x, q.y) || 1; q.vx += (-q.y * 1000 - q.x * 260) / l * dt; q.vy += (q.x * 1000 - q.y * 260) / l * dt; }
      for (const b of pegs) { const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy) || 1; if (d < b.r + q.r) { q.x = b.x + dx / d * (b.r + q.r); q.y = b.y + dy / d * (b.r + q.r); const h = this.bounce(q, dx / d, dy / d, 0, 0, 1.15, .1); if (h > 0) { q.vx += dx / d * 260; q.vy += dy / d * 260; this.ev.push(['wall', b.x + dx / d * b.r, b.y + dy / d * b.r, h + 400]); } } }
      const a = q.w * (q.bend > 0 ? PHY.skillCurve : PHY.curve) * dt * k, c = Math.cos(a), s = Math.sin(a);          // Drall krümmt die Bahn
      [q.vx, q.vy] = [q.vx * c - q.vy * s, q.vx * s + q.vy * c];
      q.bend = Math.max(0, (q.bend || 0) - dt * k);
      const v0 = Math.hypot(q.vx, q.vy), f = v0 > 0 ? Math.max(0, 1 - (PHY.slide / v0 + (PHY.air + PHY.air2 * v0) * (ice || q.fire > 0 ? 0 : this.pace.air)) * dt * k) : 1; q.vx *= f; q.vy *= f; q.w *= Math.exp(-.45 * dt * k);
      q.x += q.vx * dt * k; q.y += q.vy * dt * k; q.a += q.w * dt * k;
      for (const p of this.pl) if (p.alive) this.hitMallet(q, p);
      if (this.walls(q)) continue;
      for (const p of this.pl) if (p.alive) {                                    // eingeklemmt: Schläger weicht zurück
        const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy) || 1, o = p.r + q.r - d;
        if (o > 0) { p.x += dx / d * o; p.y += dy / d * o; }
      }
      const v = Math.hypot(q.vx, q.vy); const top = q.fire > 0 ? 4200 : ice ? 3300 : VMAX; if (v > top) { const c = Math.max(top / v, .97); q.vx *= c; q.vy *= c; }
      q.idle = v < 25 ? q.idle + dt : 0;
      if (q.idle > 5 && !this.remote) { const d = Math.hypot(q.x, q.y); if (d > 60) { q.vx = -q.x / d * 260; q.vy = -q.y / d * 260; } else { q.vx = 200 * Math.cos(this.t); q.vy = 200 * Math.sin(this.t); } q.idle = 0; }
    }
    for (let i = 0; i < this.pucks.length; i++) for (let j = i + 1; j < this.pucks.length; j++) {
      const a = this.pucks[i], b = this.pucks[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = a.r + b.r - d;
      if (o <= 0) continue;
      const x = dx / d, y = dy / d, v = (b.vx - a.vx) * x + (b.vy - a.vy) * y;
      a.x -= x * o / 2; a.y -= y * o / 2; b.x += x * o / 2; b.y += y * o / 2;
      if (v < 0) { const m = v * .97; a.vx += m * x; a.vy += m * y; b.vx -= m * x; b.vy -= m * y; this.ev.push(['wall', a.x + x * a.r, a.y + y * a.r, -v]); }
    }
  }
  rules(dt) {
    for (const p of this.pl) { p.cd = Math.max(0, p.cd - dt); p.act = Math.max(0, p.act - dt); }
    this.serve = this.serve.filter(s => {
      if ((s.t -= dt) > 0) return true;
      const p = this.pl[s.to];
      if (p.alive) { const m = this.arena.sides[s.to].mid; this.addPuck(m.x * .3, m.y * .3, -1); }
      else { const a = this.pl.filter(x => x.alive); this.addPuck(0, 0, a[Math.floor(Math.random() * a.length)].i); }
      return false;
    });
    const E = this.evt;
    if (!E) {
      if (!this.opts.party && !this.opts.extra) return;
      if ((this.next -= dt) < 0) {
        let i = 0; if (this.opts.party) do i = Math.floor(Math.random() * EVENTS.length); while (i === this.lastEvt);
        this.lastEvt = i; this.evt = { i, w: WARN, t: EVENTS[i].dur }; this.ev.push(['warn', i]);
      }
    } else if (E.w > 0) {
      if ((E.w -= dt) <= 0) {
        this.ev.push(['event', E.i]); const id = EVENTS[E.i].id, a = this.pl.filter(x => x.alive), off = Math.floor(Math.random() * a.length);
        for (let k = 0; k < (id === 'zwei' ? 1 : id === 'regen' ? 3 : 0) && this.pucks.length < 4; k++) { const to = a[(off + k) % a.length].i, m = this.arena.sides[to].n; this.addPuck(-m.x * 70, -m.y * 70, to); }
      }
    } else if ((E.t -= dt) <= 0) { this.evt = null; this.next = this.opts.party ? 7 : 20; }
  }
  // Maus und Finger: Der Schläger ist nach T Sekunden exakt am Ziel, ohne Trägheit
  glide(i, T) { const p = this.pl[i], q = { x: p.tx, y: p.ty }; this.keepIn(q, p.r, i); p.gx = (q.x - p.x) / T; p.gy = (q.y - p.y) / T; p.gt = T; }
  moveMallet(p, dt) {
    const turbo = p.c.id === 'blitz' && p.act > 0 ? 1.8 : 1, lim = p.max * turbo * (p.bot !== null ? LEVELS[p.bot].speed : 1);
    if (p.direct) {
      const on = p.gt > dt / 2, cap = 9000, v = on ? Math.hypot(p.gx, p.gy) : 0, s = v > cap ? cap / v : 1;
      p.vx = on ? p.gx * s : 0; p.vy = on ? p.gy * s : 0; p.gt -= dt;
    } else if (!(this.remote && p.i !== this.opts.me)) {
      let vx = (p.tx - p.x) * PHY.grip, vy = (p.ty - p.y) * PHY.grip; const v = Math.hypot(vx, vy);
      if (v > lim) { vx *= lim / v; vy *= lim / v; }
      const ax = vx - p.vx, ay = vy - p.vy, a = Math.hypot(ax, ay), m = PHY.accel * dt, s = a > m ? m / a : 1;   // Trägheit
      p.vx += ax * s; p.vy += ay * s;
    }
    const ox = p.x, oy = p.y; p.x += p.vx * dt; p.y += p.vy * dt;
    this.keepIn(p, p.r, p.i);
    p.vx = (p.x - ox) / dt; p.vy = (p.y - oy) / dt;
    if (p.direct) {   // Schwung für den Schlag: kurz geglättet, begrenzt durch den Charakter
      const m = Math.min(1, dt * 70); p.hx = (p.hx || 0) + (p.vx - (p.hx || 0)) * m; p.hy = (p.hy || 0) + (p.vy - (p.hy || 0)) * m;
    }
    const hx = p.direct ? p.hx : p.vx, hy = p.direct ? p.hy : p.vy, hv = Math.hypot(hx, hy), hl = hv > p.max * turbo ? p.max * turbo / hv : 1;
    p.sx = hx * hl; p.sy = hy * hl;
  }
  keepIn(p, r, i) {
    for (let k = 0; k < 3; k++) {
      for (const e of this.arena.edges) { const d = (p.x - e.mid.x) * e.n.x + (p.y - e.mid.y) * e.n.y; if (d < r) { p.x += e.n.x * (r - d); p.y += e.n.y * (r - d); } }
      for (const z of this.areas()[i]?.n || []) { const d = dot(p, z); if (d < r * .5) { p.x += z.x * (r * .5 - d); p.y += z.y * (r * .5 - d); } }
    }
  }
  // Stoß gegen eine Fläche: Abprall plus Reibung, die Drall erzeugt
  bounce(q, nx, ny, sx, sy, e, mu) {
    const vn = (q.vx - sx) * nx + (q.vy - sy) * ny; if (vn >= 0) return 0;
    q.vx -= (1 + e) * vn * nx; q.vy -= (1 + e) * vn * ny;
    const tx = ny, ty = -nx, slip = (q.vx - sx) * tx + (q.vy - sy) * ty + q.w * q.r, j = clamp(slip / 3, mu * vn * (1 + e), -mu * vn * (1 + e));
    q.vx -= j * tx; q.vy -= j * ty; q.w -= 2 * j / q.r; return -vn;
  }
  hitMallet(q, p) {
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy) || 1, o = p.r + q.r - d; if (o <= 0) return;
    const nx = dx / d, ny = dy / d; q.x += nx * o; q.y += ny * o;
    const bx = q.vx, by = q.vy, share = PHY.mass / (PHY.mass + 1);
    const h = this.bounce(q, nx, ny, p.sx || 0, p.sy || 0, (1 + this.pace.hit) * share - 1, PHY.malletMu); if (!h) return;
    if (!p.direct && !(this.remote && p.i !== this.opts.me)) { p.vx -= (q.vx - bx) / PHY.mass; p.vy -= (q.vy - by) / PHY.mass; }   // Rückstoß
    const push = Math.max(0, (p.sx || 0) * nx + (p.sy || 0) * ny) * (p.pow - 1); q.vx += nx * push; q.vy += ny * push; q.last = p.i; q.banks = 0; q.fire = 0;
    if (p.act > 0 && h > 80) {
      if (p.c.id === 'ramme') { const v = Math.hypot(q.vx, q.vy) || 1; q.vx *= 4000 / v; q.vy *= 4000 / v; q.fire = 1.3; this.ev.push(['fire', q.x, q.y, p.i]); if (!this.remote) p.act = 0; }
      if (p.c.id === 'dreher') { const v = Math.hypot(q.vx, q.vy) || 1, g = Math.max(v, 1300); q.vx *= g / v; q.vy *= g / v; q.w = (q.w < 0 ? -1 : 1) * 105; q.bend = 1.6; if (!this.remote) p.act = 0; }
    }
    if (h > 200 && p.bot !== null && !this.remote) { for (const x of this.pl) x.heat = (x.heat || 0) * .9; this.pl[p.ai.aim].heat += 1; }
    if (h > 40) this.ev.push(['hit', p.x + nx * p.r, p.y + ny * p.r, h, p.i]);
  }
  walls(q) {
    for (const e of this.arena.edges) {
      const rx = q.x - e.mid.x, ry = q.y - e.mid.y, d = rx * e.n.x + ry * e.n.y; if (d >= q.r) continue;
      const s = rx * e.t.x + ry * e.t.y;
      if (e.owner >= 0 && this.pl[e.owner].alive) {
        const g = this.goalHalf(e.owner);
        if (Math.abs(s) < g) {
          if (d < -q.r * .7) { if (!this.remote) this.goal(q, e.owner); return true; }
          for (const k of [-1, 1]) {
            const px = q.x - e.mid.x - e.t.x * g * k, py = q.y - e.mid.y - e.t.y * g * k, l = Math.hypot(px, py) || 1;
            if (l < q.r) { q.x += px / l * (q.r - l); q.y += py / l * (q.r - l); const h = this.bounce(q, px / l, py / l, 0, 0, .85, .1); if (h > 60) this.ev.push(['wall', q.x - px / l * q.r, q.y - py / l * q.r, h]); }
          }
          continue;
        }
      }
      q.x += e.n.x * (q.r - d); q.y += e.n.y * (q.r - d);
      const h = this.bounce(q, e.n.x, e.n.y, 0, 0, Math.max(.7, PHY.wall + PHY.wallLoss * Math.min(0, q.vx * e.n.x + q.vy * e.n.y)), PHY.wallMu); if (h > 60) q.banks++; if (h > 60) this.ev.push(['wall', q.x - e.n.x * q.r, q.y - e.n.y * q.r, h]);
    }
    return false;
  }
  goal(q, i) {
    const p = this.pl[i]; p.hurt = this.t; this.pucks = this.pucks.filter(x => x !== q); p.lives = Math.max(0, p.lives - (this.fx('doppelt') ? 2 : 1));
    const by = this.pl[q.last]; if (this.fx('klau') && by && by !== p && by.alive) by.lives = Math.min(this.lives, by.lives + 1);
    this.ev.push(['goal', q.x, q.y, i, q.last, q.banks > 0 ? 1 : 0, q.fire > 0 ? 1 : 0]);
    if (p.lives <= 0) { p.alive = false; this.places.unshift(i); this.ev.push(['out', p.x, p.y, i]); }
    const left = this.pl.filter(x => x.alive);
    if (left.length === 1 || (!this.opts.demo && left.every(x => x.bot !== null))) {
      this.places.unshift(...left.sort((a, b) => b.lives - a.lives).map(x => x.i));
      this.phase = 'over'; this.ev.push(['over']); return;
    }
    if (!this.pucks.length) this.serve.push({ t: 1, to: i });
  }
  // Wen greift ein Bot an? Am liebsten den mit den meisten Leben, ungern den, der gerade viel abbekommt
  target(p) {
    const o = this.pl.filter(x => x.alive && x !== p), w = o.map(x => (.25 + x.lives / this.lives) / (1 + (x.heat || 0)) * (this.t - (x.hurt ?? -99) < 5 ? .35 : 1)); let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < o.length; i++) if ((r -= w[i]) <= 0) return o[i].i; return o.at(-1)?.i ?? p.i;
  }
  think(p, dt) {
    const A = p.ai, L = LEVELS[p.bot], s = this.arena.sides[p.i]; if ((A.w = (A.w || 0) - dt) > 0) return;   // Reaktionszeit
    A.w = L.react;
    if ((A.t -= L.react) < 0) { A.t = .35; A.nx = (Math.random() - .5) * 2 * L.noise; A.ny = (Math.random() - .5) * L.noise; A.aim = this.target(p); A.off = (Math.random() - .5) * 120; }
    let q = null, best = 1e9;
    for (const x of this.pucks) { const d = Math.hypot(x.x - s.mid.x, x.y - s.mid.y) + ((x.vx * s.n.x + x.vy * s.n.y) > 0 ? 300 : 0); if (d < best) { best = d; q = x; } }
    if (!q) { p.tx = s.mid.x + s.n.x * 150; p.ty = s.mid.y + s.n.y * 150; return; }
    const rel = { x: q.x - s.mid.x, y: q.y - s.mid.y }, depth = dot(rel, s.n), side = dot(rel, s.t), vn = q.vx * s.n.x + q.vy * s.n.y, vt = q.vx * s.t.x + q.vy * s.t.y;
    const mine = this.zoneOf(q) === p.i, danger = vn < -700 && depth < 700 * this.size && Math.abs(side + vt * depth / -vn) < 200;
    if (danger && ['mauer', 'frost'].includes(p.c.id) && Math.random() < .5) this.ability(p.i);
    if (mine && vn > -650) {
      const g = this.arena.sides[A.aim], want = Math.atan2(g.mid.y + g.t.y * A.off - q.y, g.mid.x + g.t.x * A.off - q.x), gap = p.r + q.r + 26, mx = q.x - p.x, my = q.y - p.y, ml = Math.hypot(mx, my) || 1;
      A.hold = Math.hypot(q.vx, q.vy) < 400 ? (A.hold || 0) + L.react : 0;
      const free = (x, y) => { const c = { x, y }; this.keepIn(c, p.r, p.i); return Math.hypot(c.x - x, c.y - y) < 24; };
      // Schussrichtung suchen, bei der hinter dem Puck Platz ist und vor ihm keine Bande
      let d = null;
      for (let k = 0; k < 21 && !d; k++) {
        const c = dir(want + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .3);
        if (dot(c, s.n) < -.25 && Math.abs(side) < this.arena.goal * 1.6) continue;
        if (free(q.x - c.x * gap, q.y - c.y * gap) && this.arena.edges.every(e => (q.x + c.x * 90 - e.mid.x) * e.n.x + (q.y + c.y * 90 - e.mid.y) * e.n.y > q.r * .8)) d = c;
      }
      const skill = !['mauer', 'frost'].includes(p.c.id);
      if (!d || A.hold > 2) {          // eingeklemmt in der Ecke: draufhauen, zurückziehen, wieder draufhauen
        const hit = (this.t * 1.3 + p.i * .3) % 1 < .5, l = Math.hypot(q.x, q.y) || 1, w = hit ? 0 : 190;
        p.tx = q.x - q.x / l * w + (hit ? 0 : A.nx); p.ty = q.y - q.y / l * w + (hit ? 0 : A.ny); if (A.hold > 4) A.hold = 0;
      } else if ((mx * d.x + my * d.y) / ml > .9) { p.tx = q.x + d.x * 90; p.ty = q.y + d.y * 90; if (skill && Math.random() < .3) this.ability(p.i); }
      else if ((mx * d.x + my * d.y) / ml < .35) {   // steht davor: außen herum
        let k = -mx * -d.y + -my * d.x > 0 ? 1 : -1; const at = k => ({ x: q.x - d.y * k * gap * 1.15 - d.x * 20, y: q.y + d.x * k * gap * 1.15 - d.y * 20 });
        if (!free(at(k).x, at(k).y) && free(at(-k).x, at(-k).y)) k = -k; p.tx = at(k).x; p.ty = at(k).y;
      } else { p.tx = q.x + q.vx * .06 - d.x * gap; p.ty = q.y + q.vy * .06 - d.y * gap; }
    } else {
      const D = 135; let w = side * .35;
      if (vn < -60 && depth > D) w = side + vt * (depth - D) / -vn;
      w = clamp(w, -this.arena.goal, this.arena.goal) + A.nx;
      p.tx = s.mid.x + s.t.x * w + s.n.x * (D + A.ny); p.ty = s.mid.y + s.t.y * w + s.n.y * (D + A.ny);
    }
  }
  pack() {
    const r = v => Math.round(v * 10) / 10;
    return { t: r(this.t), ph: this.phase, c: r(this.count), pc: this.places, k: this.pucks.map(q => [q.id, r(q.x), r(q.y), r(q.vx), r(q.vy), r(q.w), r(q.bend || 0), r(q.r), r(q.fire), q.last]),
      e: this.evt ? [this.evt.i, r(this.evt.w), r(this.evt.t)] : 0, p: this.pl.map(p => [r(p.x), r(p.y), r(p.vx), r(p.vy), p.lives, p.alive ? 1 : 0, r(p.cd), r(p.act)]) };
  }
  // Stand vom Gastgeber übernehmen; Sprünge werden als Versatz weich ausgeblendet
  apply(s) {
    this.t = s.t; this.phase = s.ph; this.count = s.c; this.places = s.pc; this.evt = s.e ? { i: s.e[0], w: s.e[1], t: s.e[2] } : null;
    this.pucks = s.k.map(([id, x, y, vx, vy, w, bend, r, fire, last]) => { const o = this.pucks.find(q => q.id === id), q = { id, x, y, vx, vy, w, bend, a: o?.a || 0, idle: 0, last, r, fire, banks: 0, ox: 0, oy: 0, trail: o?.trail };
      if (o) { q.ox = o.x + (o.ox || 0) - x; q.oy = o.y + (o.oy || 0) - y; if (Math.hypot(q.ox, q.oy) > 350) q.ox = q.oy = 0; } return q; });
    s.p.forEach((a, i) => { const p = this.pl[i]; p.lives = a[4]; p.alive = !!a[5]; p.cd = a[6]; p.act = a[7];
      if (i !== this.opts.me) { p.ox = p.x + (p.ox || 0) - a[0]; p.oy = p.y + (p.oy || 0) - a[1]; [p.x, p.y, p.vx, p.vy] = a; } });
  }
}
if (typeof module !== 'undefined') module.exports = { EVENTS, Sim, CHARS, LEVELS, makeArena, STEP, PUCK_R, VMAX };
