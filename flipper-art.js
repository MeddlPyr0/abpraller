// Bemalung des Spielfelds und Lampen des Flippers „Glockenturm“. Alles im Code gemalt.
const FA = { gold: '#e8bd5a', red: '#e23a4a', violet: '#a06bff', ice: '#8fd3ff', amber: '#ffb13d', green: '#5fe08a', white: '#fff6dc' };
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711);
// Lampen: k = Zustand (Funktion), s = Form, c = Farbe
const LAMPS = (() => {
  const L = [], add = (id, x, y, s, c, on, o = {}) => L.push({ id, x, y, s, c, on, r: 11, a: 0, ...o }), bl = (t, f = 6) => Math.sin(t * f) > 0;
  const go = m => (g, t) => g.mission && MISSIONS[g.mission.i].on === m && bl(t, 9), jp = (g, t) => g.multi && bl(t, 12);
  add('oL', 36, 452, 'arrow', FA.ice, (g, t) => jp(g, t) || go('orbit')(g, t) || !g.mission && !g.multi && bl(t + .2, 3) * .35); add('oR', 480, 452, 'arrow', FA.ice, (g, t) => jp(g, t) || go('orbit')(g, t) || !g.mission && !g.multi && bl(t + .4, 3) * .35);
  add('rL', 131, 482, 'arrow', FA.violet, (g, t) => jp(g, t) || go('ramp')(g, t) || !g.multi && g.comboT > 0 && bl(t, 14) || !g.mission && bl(t + .6, 3) * .5); add('rR', 385, 482, 'arrow', FA.amber, (g, t) => jp(g, t) || go('ramp')(g, t) || !g.multi && g.comboT > 0 && bl(t, 14) || g.lockLit && bl(t, 8) || !g.mission && bl(t + .8, 3) * .5);
  add('lock', 385, 520, 'round', FA.red, (g, t) => g.lockLit && !g.multi && bl(t, 8), { r: 13 });
  add('g0', 226, 432, 'round', FA.red, (g, t) => g.open ? bl(t, 10) : g.bash > 0, { r: 8 }); add('g1', 258, 426, 'round', FA.red, (g, t) => g.open ? bl(t + .1, 10) : g.bash > 1, { r: 8 }); add('g2', 290, 432, 'round', FA.red, (g, t) => g.open ? bl(t + .2, 10) : g.bash > 2, { r: 8 });
  add('gA', 258, 488, 'arrow', FA.red, (g, t) => g.superLit ? bl(t, 16) : g.open ? bl(t, 8) : .4 * bl(t, 3)); add('ex', 318, 480, 'round', FA.green, (g, t) => g.extraLit && bl(t, 7), { r: 14 });
  for (let i = 0; i < 12; i++) { const a = (i + 1) * 30 * D2R - Math.PI / 2; add('h' + i, 258 + Math.cos(a) * 84, 650 + Math.sin(a) * 84, 'tear', i === 11 ? FA.red : FA.gold, (g, t) => g.midnight > 0 ? bl(t * 1 - i * .5, 8) : g.clock > i ? 1 : g.clock === i && bl(t, 5) * .6, { r: 11, rot: a + Math.PI / 2 }); }
  add('mid', 258, 650, 'star', FA.red, (g, t) => g.midnight > 0 ? 1 : g.clock >= 12 && bl(t, 8), { r: 24 });
  [FA.ice, FA.violet, FA.amber, FA.green].forEach((c, i) => add('m' + i, 183 + i * 50, 780, 'window', c, (g, t) => g.mission?.i === i ? bl(t, 8) : g.done[i], { r: 15 }));
  for (let i = 0; i < 5; i++) add('x' + i, 178 + i * 40, 856 - Math.sin((i + .5) / 5 * Math.PI) * 12, 'round', FA.gold, g => g.x >= i + 2, { r: 10 });
  add('again', 258, 985, 'round', FA.green, (g, t) => g.saver > 0 ? bl(t, 10) : g.extra > 0, { r: 15 });
  add('kick', 33, 905, 'arrow', FA.green, g => g.kick, { r: 11 });
  TABLE.lanes.forEach((l, i) => add('l' + i, l.x, 118, 'round', FA.ice, (g, t) => g.skillOn && g.phase === 'plunge' ? i === g.skill && bl(t, 10) : g.lanes[i], { r: 12 }));
  TABLE.drops.forEach((d, i) => add('d' + i, 50, d.y, 'round', FA.red, g => g.drops[i].down, { r: 9 })); TABLE.candles.forEach((c, i) => add('c' + i, 467, c.y, 'tear', FA.amber, (g, t) => g.candles[i] || go('target')(g, t), { r: 12, rot: 0 }));
  return L;
})();
function lampPath(g, l, k = 1) {
  const r = l.r * k; g.beginPath();
  if (l.s === 'round') g.arc(0, 0, r, 0, 7);
  if (l.s === 'arrow') { g.moveTo(0, -r * 1.7); g.lineTo(r * 1.15, r * .1); g.lineTo(r * .5, r * .1); g.lineTo(r * .5, r * 1.3); g.lineTo(-r * .5, r * 1.3); g.lineTo(-r * .5, r * .1); g.lineTo(-r * 1.15, r * .1); g.closePath(); }
  if (l.s === 'tear') { g.moveTo(0, -r * 1.35); g.quadraticCurveTo(r * .95, -r * .1, r * .62, r * .55); g.quadraticCurveTo(0, r * 1.25, -r * .62, r * .55); g.quadraticCurveTo(-r * .95, -r * .1, 0, -r * 1.35); }
  if (l.s === 'star') { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, q = i % 2 ? r * .5 : i % 4 ? r * .8 : r * 1.15; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); }
  if (l.s === 'window') { g.moveTo(-r * .7, r * 1.2); g.lineTo(-r * .7, -r * .35); g.quadraticCurveTo(-r * .6, -r * 1.1, 0, -r * 1.5); g.quadraticCurveTo(r * .6, -r * 1.1, r * .7, -r * .35); g.lineTo(r * .7, r * 1.2); g.closePath(); }
}
function batShape(g, x, y, s, f = 0) { g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(0, -.25); g.quadraticCurveTo(.12, -.5, .16, -.2); g.quadraticCurveTo(.5, -.75 + f, 1, -.35 + f); g.quadraticCurveTo(.72, -.2 + f * .5, .68, .12); g.quadraticCurveTo(.5, -.08, .36, .2); g.quadraticCurveTo(.2, .02, 0, .42); g.quadraticCurveTo(-.2, .02, -.36, .2); g.quadraticCurveTo(-.5, -.08, -.68, .12); g.quadraticCurveTo(-.72, -.2 + f * .5, -1, -.35 + f); g.quadraticCurveTo(-.5, -.75 + f, -.16, -.2); g.quadraticCurveTo(-.12, -.5, 0, -.25); g.fill(); g.restore(); }
function church2D(g, x, y, s, body, light) {   // gotische Fassade als Schattenriss mit erleuchteten Fenstern
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = body; const tower = (tx, w, h, sp) => { g.fillRect(tx - w / 2, -h, w, h); g.beginPath(); g.moveTo(tx - w / 2 - 3, -h); g.lineTo(tx, -h - sp); g.lineTo(tx + w / 2 + 3, -h); g.fill(); for (const m of [-1, 1]) { g.beginPath(); g.moveTo(tx + m * w / 2 - 4, -h); g.lineTo(tx + m * w / 2, -h - sp * .35); g.lineTo(tx + m * w / 2 + 4, -h); g.fill(); } g.fillRect(tx - 1, -h - sp - 10, 2, 12); g.fillRect(tx - 4, -h - sp - 6, 8, 2); };
  g.fillRect(-60, -70, 120, 70); g.beginPath(); g.moveTo(-60, -70); g.lineTo(0, -118); g.lineTo(60, -70); g.fill(); tower(-62, 34, 118, 74); tower(62, 34, 118, 74); tower(0, 14, 112, 62);
  for (const m of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(m * (79 + i * 16), 0); g.quadraticCurveTo(m * (84 + i * 16), -50 + i * 14, m * 78, -72 + i * 10); g.lineWidth = 5; g.strokeStyle = body; g.stroke(); }
  const win = (wx, wy, w, h) => { g.beginPath(); g.moveTo(wx - w / 2, wy); g.lineTo(wx - w / 2, wy - h * .6); g.quadraticCurveTo(wx - w / 2, wy - h * .85, wx, wy - h); g.quadraticCurveTo(wx + w / 2, wy - h * .85, wx + w / 2, wy - h * .6); g.lineTo(wx + w / 2, wy); g.fill(); };
  g.fillStyle = light; g.shadowColor = light; g.shadowBlur = 14; for (const wx of [-38, -22, 22, 38]) win(wx, -14, 9, 40); for (const wx of [-62, 62]) { win(wx, -30, 10, 34); win(wx, -78, 8, 26); } win(0, 0, 20, 34); g.beginPath(); g.arc(0, -66, 14, 0, 7); g.fill(); g.shadowBlur = 0; g.strokeStyle = body; g.lineWidth = 1.6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, -66); g.lineTo(Math.cos(i * 1.047) * 14, -66 + Math.sin(i * 1.047) * 14); g.stroke(); } g.beginPath(); g.arc(0, -66, 6, 0, 7); g.stroke(); g.restore();
}
function arcText(g, s, cx, cy, r, a0, size, col, flip) { g.save(); g.font = `${size}px Pirata,serif`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = [...s].map(c => g.measureText(c).width + size * .06), T = w.reduce((a, b) => a + b, 0); let a = a0 - (flip ? -1 : 1) * T / 2 / r; [...s].forEach((c, i) => { const h = w[i] / 2 / r * (flip ? -1 : 1); a += h; g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + (flip ? -Math.PI / 2 : Math.PI / 2)); g.fillText(c, 0, 0); g.restore(); a += h; }); g.restore(); }
function flipperArt(g) {
  const W = 560, H = 1100, rg = (x, y, r0, r1, a, b) => { const q = g.createRadialGradient(x, y, r0, x, y, r1); q.addColorStop(0, a); q.addColorStop(1, b); return q; };
  let f = g.createLinearGradient(0, 0, 0, H); [['0', '#0a0a26'], ['.22', '#1b1450'], ['.42', '#3a1a6e'], ['.6', '#5a2168'], ['.76', '#7c2c4e'], ['.88', '#3b1530'], ['1', '#150712']].forEach(([a, b]) => f.addColorStop(+a, b)); g.fillStyle = f; g.fillRect(0, 0, W, H);
  g.fillStyle = rg(258, 650, 40, 380, '#ffcf8a66', '#ffcf8a00'); g.fillRect(0, 200, W, 900); g.fillStyle = rg(260, 240, 10, 260, '#6f5bff55', '#6f5bff00'); g.fillRect(0, 0, W, 560);
  for (let i = 0; i < 420; i++) { const y = rnd() ** 1.6 * 560; g.globalAlpha = .25 + rnd() * .75; g.fillStyle = rnd() < .2 ? '#ffd9a0' : '#dfe6ff'; g.beginPath(); g.arc(rnd() * W, y, rnd() ** 3 * 1.5 + .3, 0, 7); g.fill(); } g.globalAlpha = 1;
  // Wolkenbänder
  for (let k = 0; k < 26; k++) { const y = 180 + rnd() * 560, x = rnd() * W, w = 80 + rnd() * 190; g.fillStyle = `rgba(${150 + rnd() * 90 | 0},${90 + rnd() * 60 | 0},${190 + rnd() * 50 | 0},.05)`; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + (rnd() - .5) * w, y + (rnd() - .5) * 16, w * .3, 7 + rnd() * 11, 0, 0, 7); g.fill(); } }
  // Lichtbahnen von den Flippern zu den Schüssen
  g.globalCompositeOperation = 'lighter'; for (const [x, y, c, fx] of [[36, 420, '#4fa8ff', 330], [131, 440, '#9a5cff', 330], [258, 405, '#ff4a5e', 258], [385, 440, '#ffa63d', 186], [480, 420, '#4fa8ff', 186]]) { const q = g.createLinearGradient(x, y, fx, 940); q.addColorStop(0, c + '66'); q.addColorStop(1, c + '00'); g.fillStyle = q; g.beginPath(); g.moveTo(x - 17, y); g.lineTo(x + 17, y); g.lineTo(fx + 5, 920); g.lineTo(fx - 5, 920); g.fill(); } g.globalCompositeOperation = 'source-over';
  // Mond mit Uhr
  g.shadowColor = '#ffd58a'; g.shadowBlur = 90; g.fillStyle = rg(225, 610, 10, 150, '#fff4d6', '#d9a35c'); g.beginPath(); g.arc(258, 650, 116, 0, 7); g.fill(); g.shadowBlur = 0; for (const [x, y, r] of [[205, 600, 17], [310, 690, 22], [290, 590, 11], [222, 712, 13], [322, 628, 8], [192, 660, 9]]) { g.fillStyle = '#b9824433'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.save(); g.translate(258, 650); g.fillStyle = '#1a0c22e8'; g.beginPath(); g.arc(0, 0, 104, 0, 2 * Math.PI); g.moveTo(66, 0); g.arc(0, 0, 66, 0, 2 * Math.PI, true); g.fill(); for (const [r, w] of [[106, 4], [101, 1.4], [66, 3], [62, 1.2], [40, 1.6]]) { g.strokeStyle = FA.gold; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
  g.strokeStyle = '#7b4a1e'; g.lineWidth = 2.2; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * Math.PI / 6); g.beginPath(); g.moveTo(0, -40); g.quadraticCurveTo(13, -52, 0, -63); g.quadraticCurveTo(-13, -52, 0, -40); g.stroke(); g.restore(); } g.fillStyle = '#7b4a1e'; for (const [a, l, w] of [[-.5, 34, 4], [.05, 52, 3]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-w, 8); g.lineTo(0, -l); g.lineTo(w, 8); g.fill(); g.restore(); } g.restore();
  // Kirchen, Hügel, Friedhof
  church2D(g, 80, 772, .74, '#1c0d2b', '#ffbf57'); church2D(g, 436, 772, .74, '#1c0d2b', '#ffbf57');
  g.fillStyle = '#1b0b22'; g.beginPath(); g.moveTo(0, 752); g.quadraticCurveTo(80, 730, 150, 764); g.quadraticCurveTo(258, 806, 366, 764); g.quadraticCurveTo(440, 730, 560, 752); g.lineTo(560, 1100); g.lineTo(0, 1100); g.fill(); g.fillStyle = '#26102c'; g.beginPath(); g.moveTo(0, 830); g.quadraticCurveTo(130, 800, 258, 838); g.quadraticCurveTo(390, 800, 560, 830); g.lineTo(560, 1100); g.lineTo(0, 1100); g.fill();
  g.fillStyle = '#120616'; for (const [x, y, s, t] of [[66, 838, 1, 0], [112, 826, .8, 1], [402, 826, .8, 1], [448, 838, 1, 0], [208, 884, .9, 1], [306, 884, .9, 0]]) { g.save(); g.translate(x, y); g.scale(s, s); if (t) { g.fillRect(-2.5, -28, 5, 30); g.fillRect(-9, -21, 18, 5); } else { g.beginPath(); g.moveTo(-10, 2); g.lineTo(-10, -16); g.arc(0, -16, 10, Math.PI, 0); g.lineTo(10, 2); g.fill(); } g.restore(); }
  g.strokeStyle = '#120616'; g.lineWidth = 2; for (let x = 6; x < W; x += 11) { const y = 868 + Math.sin(x * .02) * 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 21); g.stroke(); g.beginPath(); g.moveTo(x - 2.5, y - 20); g.lineTo(x, y - 26); g.lineTo(x + 2.5, y - 20); g.fill(); } g.fillRect(0, 852, W, 2.5); g.fillRect(0, 864, W, 2.5);
  // Nebel
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(190,150,255,.035)'; g.beginPath(); g.ellipse(rnd() * W, 800 + rnd() * 260, 60 + rnd() * 90, 8 + rnd() * 12, 0, 0, 7); g.fill(); }
  // Fledermäuse
  for (const [x, y, s] of [[92, 560, 19], [430, 575, 23], [150, 612, 11], [366, 548, 13], [400, 690, 12], [120, 690, 15], [238, 556, 9], [330, 180, 10], [190, 160, 9]]) { g.fillStyle = '#0d0516'; batShape(g, x, y, s, rnd() * .3); }
  // Bumperfeld: Rosette
  g.save(); g.translate(258, 245); g.fillStyle = '#0c0a2488'; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fill(); rosette(g, 108, FA.gold, .75); const C = ['#c22f45', '#3157c9', '#d08a22', '#23805a', '#7238c4']; for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.globalAlpha = .5; g.fillStyle = C[i % 5]; g.beginPath(); g.moveTo(48, -5); g.quadraticCurveTo(78, -12, 98, 0); g.quadraticCurveTo(78, 12, 48, 5); g.fill(); g.restore(); } g.restore();
  // Rahmen und Schrift
  g.strokeStyle = FA.gold; g.lineWidth = 1.6; g.globalAlpha = .7; g.strokeRect(18, 742, 0, 0); for (const m of [1, -1]) { g.save(); g.translate(m > 0 ? 0 : 516, 0); g.scale(m, 1); g.beginPath(); g.moveTo(64, 446); g.lineTo(64, 660); g.quadraticCurveTo(66, 706, 104, 716); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(70, 480 + i * 50, 6, -1.6, 1.6); g.stroke(); } g.restore(); } g.globalAlpha = 1;
  const T = (s, x, y, z, c = FA.white, st = '#1a0820') => { g.font = `${z}px Pirata,serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * .22; g.strokeStyle = st; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); };
  T('Glockenturm', 258, 906, 46, '#ffd77a', '#3a0d16'); T('Krypta', 258, 452, 16); T('Extraball', 318, 502, 11, FA.green); T('Sarg', 385, 541, 13, '#ff8a94'); T('Orgelrampe', 131, 512, 13); T('Umlauf', 38, 480, 11); T('Umlauf', 478, 480, 11); T('Bonus', 258, 868, 11, FA.gold); T('Noch mal', 258, 1008, 12, FA.green); T('Retter', 33, 932, 11, FA.green);
  MISSIONS.forEach((m, i) => { const [a, b] = [['Fleder-', 'mausplage'], ['Geister-', 'kutsche'], ['Kerzen-', 'licht'], ['Orgel-', 'sturm']][i]; T(a, 183 + i * 50, 811, 10.5); T(b, 183 + i * 50, 821, 10.5); });
  // Lampenfassungen
  for (const l of LAMPS) { g.save(); g.translate(l.x, l.y); if (l.rot) g.rotate(l.rot); lampPath(g, l, 1.24); g.fillStyle = '#0a0410'; g.fill(); g.strokeStyle = '#d8b46a'; g.lineWidth = 1; g.stroke(); lampPath(g, l); g.fillStyle = l.c; g.globalAlpha = .34; g.fill(); g.globalAlpha = 1; g.restore(); }
  const small = (s, x, y, z = 11, c = '#0d0410') => { g.font = `${z}px Pirata,serif`; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }; for (let i = 0; i < 5; i++) { const l = LAMPS.find(q => q.id === 'x' + i); small(i + 2 + 'x', l.x, l.y + .5, 11, '#fff2c8'); } TABLE.lanes.forEach(l => small(l.c, l.x, 119, 17, '#eaf6ff')); TABLE.drops.forEach(d => small(d.c, 50, d.y + .5, 13, '#ffd9dc'));
  // Körnung und Abdunklung am Rand
  g.fillStyle = rg(258, 560, 300, 780, '#0000', '#04010acc'); g.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { g.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.028)' : 'rgba(0,0,0,.06)'; g.fillRect(rnd() * W, rnd() * H, 1.4, 1.4); }
}
