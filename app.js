// Menü, Eingabe, Online-Räume und Rang
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('abpraller.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('abpraller.' + k, JSON.stringify(v)); } catch { } } };
const ptr = new Map(), keys = new Set(), fl = new Map();
const G = { sim: null, playing: false, me: 0, mode: 'local', n: 5, lives: 5, level: 1, slots: [], acc: 0, slow: 0, conns: new Map(), peer: null, up: null, ids: 0 };
const prof = Object.assign({ name: 'Spieler', char: 0 }, store.get('prof', {})); prof.char = clamp(prof.char | 0, 0, CHARS.length - 1);
prof.pin = clamp(prof.pin | 0, 0, PINS.length - 1);
// Spiele der Spielhalle. Neue kommen hier dazu.
const GAMES = {
  air: { name: 'Airhockey', title: 'Abpraller', text: 'Jeder hat ein Tor, wer keine Leben mehr hat, ist raus.', chars: CHARS, off: 0, modes: ['Standard', 'Party'] },
  pin: { name: 'Pinball', title: 'Pinball', text: 'Zwei Flipper, ein Loch. Schieß die Kugel zu den anderen oder besiegt zusammen den Boss.', chars: PINS, off: 10, modes: ['Versus', 'Party', 'Koop'] }
};
G.game = GAMES[store.get('spiel', 'air')] ? store.get('spiel', 'air') : 'air';
const isPin = () => G.game === 'pin', GM = () => GAMES[G.game], mine = () => isPin() ? prof.pin : prof.char, seatChar = s => isPin() ? s.pinc || 0 : s.char;
const KINDS = { touch: 'Touch', wasd: 'WASD', arrow: 'Pfeile', pad0: 'Controller 1', pad1: 'Controller 2', pad2: 'Controller 3', pad3: 'Controller 4', bot: 'Bot', net: 'Online' };

// Tisch-Einstellungen, bleiben gespeichert und gelten auch für den Schnellstart
const OPT = store.get('tisch', {}); for (const [k, d, m] of [['size', 1, 2], ['zwei', 1, 1], ['party', 0, 1], ['pace', 1, 2], ['lives', 5, 7], ['level', 1, 2], ['puck', 0, 5], ['pm', 0, 2]]) G[k] = clamp((OPT[k] ?? d) | 0, 0, m);
const ANY = MAPS.length; G.map = clamp((OPT.tisch ?? (OPT.map >= 0 && OPT.map < 5 ? OPT.map : ANY)) | 0, 0, ANY);
if (![3, 5, 7].includes(G.lives)) G.lives = 5;
const saveTable = () => store.set('tisch', { ...table(), puck: G.puck, tisch: G.map, map: -1, pm: G.pm, lives: G.lives, level: G.level });
const table = () => ({ size: G.size, zwei: G.zwei, party: G.party, pace: G.pace, puck: G.now?.puck ?? 0, map: G.now?.map ?? 0, pm: G.pm, game: G.game });
// Der letzte Eintrag heißt Wechselnd: jede Runde kommt der nächste Tisch oder ein anderer Puck dran
function draw5() { const r = store.get('runde', 0) + 1; store.set('runde', r); G.now = { map: G.map < ANY ? G.map : r % ANY, puck: G.puck < 5 ? G.puck : (r * 2 + 1) % 5 }; }

/* Rang */
const TIERS = [['Bronze', 0, '#d08a52'], ['Silber', 1000, '#cfdde0'], ['Gold', 1120, '#ffd93b'], ['Platin', 1260, '#7fe3d4'], ['Diamant', 1420, '#6fc3ff'], ['Champion', 1600, '#ff5c93']];
const month = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1); };
function rating() { const r = store.get('rang', { duell: 950, gruppe: 950, s: month(), sp: { duell: 0, gruppe: 0 } }); r.pin ??= 950; r.sp.pin ??= 0; if (r.s !== month()) { for (const k of ['duell', 'gruppe', 'pin']) r[k] = Math.round(1000 + (r[k] - 1000) / 2); r.s = month(); store.set('rang', r); } return r; }
const tier = p => TIERS.filter(t => p >= t[1]).pop();
const ladder = n => isPin() ? 'pin' : n === 2 ? 'duell' : 'gruppe';
function rate(places, seats, me) {   // Elo, paarweise gegen jeden am Tisch
  const k = ladder(seats.length), r = rating(), old = r[k]; let d = 0;
  seats.forEach((s, i) => { if (i === me) return; const w = places.indexOf(me) < places.indexOf(i) ? 1 : 0; d += (s.bot ? 10 : 36) * (w - 1 / (1 + 10 ** ((s.elo - old) / 400))); });
  r[k] = Math.max(0, Math.round(old + d / (seats.length - 1))); r.sp[k]++; store.set('rang', r); return { old, now: r[k] };
}
function showRank() {
  const p = progress(), L = levelOf(p.xp);
  $('lvl').innerHTML = `<div class="tier"><div><b>Level</b><div class="big">${L.l}</div><div class="bar"><b style="width:${L.have / L.need * 100}%;background:var(--hot)"></b></div></div><p style="flex:none">${L.have} von ${L.need} XP</p></div>`;
  $('tasks').innerHTML = p.tasks.map(t => { const T = TASKS.find(x => x.id === t.id); return `<li><span></span><span style="white-space:normal">${T.t(T.n)}<br><small>${t.p >= T.n ? 'Geschafft' : t.p + ' von ' + T.n}</small></span><b>${T.xp} XP</b></li>`; }).join('');
  $('looks').innerHTML = Object.entries(LOOKS).map(([k, o]) => `<div><div class="lab">${o.name}</div><div class="look">${o.list.map(([n, l], i) => `<button data-k="${k}" data-i="${i}" ${l > L.l ? 'disabled' : ''} aria-pressed="${p.look[k] === i}">${n}${l > L.l ? `<small>ab Level ${l}</small>` : ''}</button>`).join('')}</div></div>`).join('');
  const r = rating(); $('tiers').innerHTML = [['duell', 'Airhockey 1 gegen 1'], ['gruppe', 'Airhockey ab 3 Spielern'], ['pin', 'Pinball']].map(([k, t]) => { const T = tier(r[k]), nx = TIERS[TIERS.indexOf(T) + 1], from = T[1] || 800, pc = nx ? clamp((r[k] - from) / (nx[1] - from) * 100, 3, 100) : 100;
    return `<div class="tier"><div><b>${t}</b><div class="big" style="color:${T[2]}">${T[0]}</div><div class="bar"><b style="width:${pc}%;background:${T[2]}"></b></div></div><div style="flex:none;text-align:right"><div class="big">${r[k]}</div><p>${r.sp[k]} ${r.sp[k] === 1 ? 'Spiel' : 'Spiele'}</p></div></div>`; }).join('');
  show('rank');
}

/* Bildschirme */
$('looks').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const p = progress(); p.look[b.dataset.k] = +b.dataset.i; store.set('weg', p); showRank(); hello(); };
G.q = clamp(store.get('gegner', 4) | 0, 1, 5);
function setGame(k) { if (!GAMES[k]) return; G.game = k; store.set('spiel', k); document.body.dataset.game = k; $('gTitle').textContent = GM().title; $('gText').textContent = GM().text; }
function hub() { leave(); demo(); show('hub'); }
$('hub').onclick = $('pins').onclick = e => { const b = e.target.closest('.tile'); if (!b) return; audio(); snd('uiclick'); if (b.dataset.game === 'pinball') return show('pins'); if (b.dataset.game === 'flip') return Klassik.open(); if (b.dataset.game === 'acker') return Acker.open(); setGame(b.dataset.game); home(); }; $('bGames').onclick = () => { hub(); if (isPin()) show('pins'); }; $('pinsBack').onclick = hub;
function quick() { const L = levelOf(progress().xp); $('bRank').textContent = `Level ${L.l} und Rang`; $('segM').innerHTML = GM().modes.map((n, i) => `<button data-v="${i}" aria-pressed="${(isPin() ? G.pm : G.party) === i}">${n}</button>`).join(''); $('qLab').textContent = isPin() && G.pm === 2 ? 'Mitspieler' : 'Gegner'; $('bQuick').textContent = isPin() && G.pm === 2 ? 'Mit Bots gegen den Boss' : 'Schnell gegen Bots'; $('segQ').innerHTML = [1, 2, 3, 4, 5].map(v => `<button data-v="${v}" aria-pressed="${G.q === v}">${v}</button>`).join(''); }
$('segM').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (isPin()) G.pm = +b.dataset.v; else G.party = +b.dataset.v; saveTable(); quick(); if (isPin()) demo(); };
$('segQ').onclick = e => { const b = e.target.closest('button'); if (!b) return; G.q = +b.dataset.v; store.set('gegner', G.q); quick(); demo(); }; quick();
let mt; const msg = s => { $('msg').textContent = s; $('msg').hidden = false; clearTimeout(mt); mt = setTimeout(() => $('msg').hidden = true, 3500); };
function show(id) { for (const s of document.querySelectorAll('.scr')) s.hidden = s.id !== id; $('hud').hidden = !!id; $('menu').hidden = $('ask').hidden = true; if (id) $('boss').hidden = true; cv.style.cursor = id || isPin() ? '' : 'none'; if (id) $('sk').hidden = true; }
function home() { leave(); demo(); quick(); show('home'); }
function demo() { V.floats = []; setPause(false); V.flash = []; V.pop = []; V.waves = []; V.later = []; G.playing = false; G.me = 0; const D = Array.from({ length: G.q + 1 }, (_, i) => ({ name: '', char: isPin() ? i % 3 : i, bot: 1 })); G.sim = isPin() ? new PinSim(D, 5, { demo: true, pm: G.pm }) : new Sim(D, 5, { demo: true, size: 1, map: G.map < ANY ? G.map : 0, puck: G.puck < 5 ? G.puck : 0 }); }
function leave() { if (G.peer) { G.peer.destroy(); G.peer = null; } G.conns.clear(); G.up = null; G.mode = 'local'; }
const seg = (id, vals, key, names) => { $(id).innerHTML = vals.map((v, i) => `<button data-v="${v}" aria-pressed="${G[key] === v}">${names ? names[i] : v}</button>`).join(''); $(id).onclick = e => { const b = e.target.closest('button'); if (b) { G[key] = +b.dataset.v; saveTable(); render(); } }; };
function fixSlots() {
  while (G.slots.length < G.n) G.slots.push({ kind: G.mode === 'host' ? 'net' : 'bot', char: G.slots.length % CHARS.length, pinc: G.slots.length % 3 });
  for (const s of G.slots.splice(G.n)) if (s.conn) { const f = G.slots.find(x => !x.conn && x.kind === 'net') || G.slots.find(x => x.kind === 'bot'); if (f) Object.assign(f, s); else { s.conn.send({ m: 'full' }); G.conns.delete(s.conn.peer); } }
  G.slots.forEach((s, i) => { if (i === 0) { s.char = prof.char; s.pinc = prof.pin; s.name = prof.name; } });
}
// Auswahl von Charakter, Puck und Tisch, steht auf zwei Bildschirmen
const all = (c, f) => document.querySelectorAll(c).forEach(f);
function picks(guest) {
  const L = GM().chars, c = L[mine()], P = progress(); all('.cLab', e => e.textContent = isPin() ? 'Deine Fähigkeit' : 'Charakter');
  all('.vChar', e => { e.innerHTML = L.map((c, i) => `<button data-c="${i}" aria-pressed="${mine() === i}"><canvas width="104" height="104"></canvas>${c.name}<small>Stufe ${mastery(P.ch[GM().off + i])}</small></button>`).join(''); e.querySelectorAll('canvas').forEach((k, i) => face(k, i, COL[guest ? Math.max(0, G.me) : 0], P.look.m)); });
  all('.vText', e => e.innerHTML = `<b style="color:var(--ink)">${c.skill}</b><br>${c.text}`);
  if (isPin()) return;
  all('.vStat', e => e.innerHTML = [['Schwung', c.speed], ['Schlagkraft', c.power], ['Größe', c.size]].map(([n, v]) => `<span>${n}</span><i><b style="width:${v * 20}%"></b></i>`).join(''));
  const card = (k, list, css, any) => [...list, any].map((x, i) => `<button data-${k}="${i}" aria-pressed="${G[k] === i}"><i style="background:${i < list.length ? css(i) : 'conic-gradient(' + list.map((_, j) => `${k === 'puck' ? PUCKCOL[j] : THEME[j].ice3} ${j * 100 / list.length}% ${(j + 1) * 100 / list.length}%`).join() + ')'}"></i><span><b>${x.name}</b><small>${x.text}</small></span></button>`).join('');
  all('.vPuck', e => e.innerHTML = card('puck', PUCKS, i => `radial-gradient(circle,#fff 0 18%,${PUCKCOL[i]} 20% 68%,#0000 70%)`, { name: 'Wechselnd', text: 'Jede Runde ein anderer' }));
  all('.vMap', e => e.innerHTML = card('map', MAPS, i => `linear-gradient(${THEME[i].ice3} 0 60%,${THEME[i].l1} 60% 68%,${THEME[i].ice3} 68% 78%,${THEME[i].bg[0]} 78%)`, { name: 'Wechselnd', text: 'Jede Runde der nächste' }));
}
const face = (k, i, col, look = 0) => { const g = k.getContext('2d'); if (isPin()) pinIcon(g, i, col); else drawMallet(g, 50, 48, 40, col, i, false, look); };
function choose() { picks(); $('chWho').textContent = `${GM().modes[isPin() ? G.pm : G.party]}, ${G.q} ${isPin() && G.pm === 2 ? 'Mitspieler' : 'Gegner'}, Bots ${LEVELS[G.level].name.toLowerCase()}`; show('choose'); }
document.addEventListener('click', e => {
  const b = e.target.closest('.pick button,.cards button'); if (!b) return; const d = b.dataset; audio(); snd('uiclick');
  if (d.c) { if (isPin()) prof.pin = +d.c; else prof.char = +d.c; store.set('prof', prof); hello(); } if (d.puck) { G.puck = +d.puck; saveTable(); } if (d.map) { G.map = +d.map; saveTable(); }
  $('choose').hidden ? render() : picks();
});
function render() {
  const guest = G.mode === 'guest';
  picks(guest);
  $('hostOnly').hidden = guest; $('hostOnly').style.display = guest ? 'none' : 'grid'; $('guestOnly').hidden = !guest; $('room').hidden = G.mode !== 'host';
  $('sTitle').textContent = G.mode === 'local' ? 'Spiel einrichten' : 'Online-Raum';
  $('help').textContent = 'Steuerung: Finger oder Maus bewegen, der Schläger klebt daran. Spezialfähigkeit mit Doppeltipp, Rechtsklick, Leertaste oder dem runden Knopf. Tasten: WASD mit Leertaste, Pfeile mit Enter. Controller: Stick und Knopf A.';
  if (isPin()) $('help').textContent = 'Steuerung: linke und rechte Bildschirmhälfte antippen, linke und rechte Maustaste, Pfeiltasten oder A und D. Fähigkeit mit Leertaste, mittlerer Maustaste oder dem runden Knopf. Controller: Schultertasten und Knopf A. Zu mehreren an einem Gerät tippt jeder in seinem Feld links oder rechts.';
  if (guest) return;
  fixSlots(); seg('segN', [2, 3, 4, 5, 6], 'n'); $('segH').innerHTML = Object.entries(GAMES).map(([k, g]) => `<button data-v="${k}" aria-pressed="${G.game === k}">${g.name}</button>`).join(''); seg('segPM', [0, 1, 2], 'pm', GAMES.pin.modes); $('coopNote').hidden = G.pm !== 2; seg('segL', [3, 5, 7], 'lives'); seg('segT', [0, 1, 2], 'size', ['Klein', 'Groß', 'Riesig']); seg('segG', [0, 1], 'party', ['Standard', 'Party']); $('party').hidden = !G.party; $('zwei').hidden = !!G.party; seg('segE', [0, 1], 'zwei', ['Aus', 'Mit Ansage']); seg('segP', [0, 1, 2], 'pace', ['Ruhig', 'Normal', 'Schnell']); seg('segB', [0, 1, 2], 'level', ['Leicht', 'Mittel', 'Schwer']);
  $('slots').innerHTML = G.slots.map((s, i) => { const ks = Object.keys(KINDS).filter(k => (k !== 'net' || G.mode === 'host') && (i || !['net', 'bot'].includes(k)));
    return `<div class="slot"><canvas width="104" height="104"></canvas>${s.conn ? `<b>${esc(s.name)}</b><span>ist da</span>` : `<select id="kind${i}" data-k="${i}" aria-label="Steuerung Platz ${i + 1}">${ks.map(k => `<option value="${k}" ${k === s.kind ? 'selected' : ''}>${k === 'net' ? 'Online frei' : KINDS[k]}</option>`).join('')}</select>${i ? `<select id="char${i}" data-ch="${i}" aria-label="Charakter Platz ${i + 1}">${GM().chars.map((c, j) => `<option value="${j}" ${j === seatChar(s) ? 'selected' : ''}>${c.name}</option>`).join('')}</select>` : `<b style="overflow:hidden;text-overflow:ellipsis">${esc(prof.name)}</b>`}`}</div>`; }).join('');
  $('slots').querySelectorAll('canvas').forEach((k, i) => face(k, seatChar(G.slots[i]), COL[i]));
  lobby();
}
$('slots').onchange = e => { const d = e.target.dataset; if (d.k) G.slots[d.k].kind = e.target.value; if (d.ch) G.slots[d.ch][isPin() ? 'pinc' : 'char'] = +e.target.value; render(); };
$('segH').onclick = e => { const b = e.target.closest('button'); if (b) { setGame(b.dataset.v); render(); } };
$('iName').value = prof.name; $('iName').oninput = () => { prof.name = $('iName').value.trim().slice(0, 12) || 'Spieler'; store.set('prof', prof); if (G.slots[0]) G.slots[0].name = prof.name; hello(); lobby(); };
document.querySelectorAll('[data-home]').forEach(b => b.onclick = home);
$('bQuick').onclick = choose;
$('bGo').onclick = () => { G.mode = 'local'; G.n = G.q + 1; G.slots = [{ kind: 'touch', char: prof.char }]; while (G.slots.length < G.n) G.slots.push({ kind: 'bot', char: (prof.char + G.slots.length) % CHARS.length, pinc: (prof.pin + G.slots.length) % 3 }); start(); };
$('bLocal').onclick = () => { G.mode = 'local'; G.n = 2; G.slots = [{ kind: 'touch' }, { kind: 'touch', char: 1, pinc: 1 }]; render(); show('setup'); };
$('bCustom').onclick = () => { G.mode = 'local'; G.n = G.q + 1; G.slots = [{ kind: 'touch' }]; render(); show('setup'); };
$('bRank').onclick = showRank; $('bOnline').onclick = () => { $('netNote').hidden = netOk; $('bHost').disabled = $('bJoin').disabled = !netOk; show('join'); };
$('bStart').onclick = start; $('bQuit').onclick = () => { if (G.mode === 'host') cast({ m: 'end' }); G.mode === 'local' ? home() : backToRoom(); };
const sndBtn = i => { setVol(i); $('bSnd').textContent = VOL[i][0]; }; sndBtn(clamp(store.get('ton', 0) | 0, 0, 2)); 
const btn3 = () => $('b3d').textContent = V.three ? 'Ansicht: 3D' : 'Ansicht: 2D';
async function set3D(on) { if (on && !await View3D.load()) { on = false; msg('3D geht auf diesem Gerät nicht.'); } V.three = on; V.key = ''; $('c3').hidden = $('o').hidden = !on; cv.style.opacity = on ? 0 : 1; btn3(); }
$('b3d').onclick = () => { const on = !V.three; store.set('3d', on); set3D(on); }; btn3(); if (store.get('3d', true)) set3D(true);
$('bSnd').onclick = () => { sndBtn((vol + 1) % 3); store.set('ton', vol); };
$('bFull').hidden = !document.documentElement.requestFullscreen; $('bFull').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => msg('Vollbild geht hier nicht.'));
$('bAgain').onclick = () => G.mode === 'local' ? start() : backToRoom();
function backToRoom() { if (G.mode === 'guest' && !G.up) return home(); demo(); render(); show('setup'); }

/* Spielstart und Ende */
const localKinds = k => k !== 'bot' && k !== 'net';
function start() {
  audio(); fixSlots(); draw5(); let guests = 0;
  const seats = G.slots.map((s, i) => { const bot = s.kind === 'bot' || (s.kind === 'net' && !s.conn); if (localKinds(s.kind)) guests++;
    return { look: i === 0 ? progress().look : s.conn ? s.look : { m: 0, t: 0, g: 0 }, name: i === 0 ? prof.name : s.conn ? s.name : bot ? 'Bot ' + GM().chars[seatChar(s)].name : 'Spieler ' + (i + 1), char: seatChar(s), bot, elo: s.conn ? s.elo[ladder(G.n)] : bot ? LEVELS[G.level].elo : rating()[ladder(G.n)] }; });
  G.seats = seats; G.solo = guests === 1; G.rated = guests === 1 && (isPin() ? G.pm === 0 : !G.party); begin(seats, G.lives, 0, false, table());
  for (const s of G.slots) if (s.conn) s.conn.send({ m: 'start', seats, lives: G.lives, o: table(), you: G.slots.indexOf(s) });
}
function begin(seats, lives, me, remote, o = {}) {
  if (o.game && GAMES[o.game]) setGame(o.game); const pm = clamp(o.pm | 0, 0, 2); if (isPin()) o = { pm, party: pm === 1, zwei: 1 };
  o = { pm, size: clamp((o.size ?? 1) | 0, 0, 2), extra: (o.extra ?? o.zwei) ? 1 : 0, party: o.party ? 1 : 0, pace: clamp((o.pace ?? 1) | 0, 0, 2), puck: clamp(o.puck | 0, 0, 4), map: clamp(o.map | 0, 0, MAPS.length - 1) };
  if (remote) G.rated = isPin() ? pm === 0 : !o.party; G.party_ = o.party; G.stat = { goals: 0, banks: 0, skills: 0, against: 0, saves: 0, run: 0, best: 0, dmg: 0, jack: 0 }; G.streak = 0; V.floats = []; setPause(false); G.askT = 0;
  $('bMenu').textContent = G.mode === 'local' ? 'Pause' : 'Menü'; if (o.map || o.puck) msg(`Tisch: ${MAPS[o.map].name}, Puck: ${PUCKS[o.puck].name}`);
  G.me = me; G.seats = seats; G.sim = new (isPin() ? PinSim : Sim)(seats.map(s => ({ name: s.name, char: s.char, look: okLook(s.look), bot: s.bot ? (remote ? 0 : G.level) : null })), lives, remote ? { ...o, remote: true, me } : o);
  if (!isPin()) G.sim.pl.forEach((p, i) => p.direct = remote ? i === me : G.slots[i].kind === 'touch' || !!G.slots[i].conn);
  G.playing = true; G.acc = 0; G.slow = 0; G.ended = false; ptr.clear(); V.parts = []; V.flash = []; V.pop = []; V.waves = []; V.later = []; show(null);
  $('sk').hidden = !G.solo; $('sk').firstChild.textContent = GM().chars[seats[me].char].skill; $('boss').hidden = !G.sim.coop; fl.clear(); if (isPin() && !store.get('pinhilfe', 0)) { store.set('pinhilfe', 1); msg('Links tippen: linker Flipper. Rechts tippen: rechter Flipper.'); }
}
function finish() {
  G.ended = true; const s = G.sim, seats = G.seats, pl = s.places; closeMenu(); $('ask').hidden = true; const won = s.coop ? s.won : G.solo ? pl[0] === G.me : true; snd(won ? 'uiwin' : 'uilose'); if (won) confetti();
  setTimeout(() => {
    if (G.sim !== s) return; const w = pl[0], pos = pl.indexOf(G.me) + 1;
    $('oTitle').textContent = s.coop ? (s.won ? 'Boss besiegt!' : 'Der Boss gewinnt') : G.solo ? (pos === 1 ? 'Gewonnen!' : `Platz ${pos} von ${pl.length}`) : `${seats[w].name} gewinnt!`;
    $('oList').innerHTML = pl.map((i, k) => `<li><span>${k + 1}.</span><span>${esc(seats[i].name)}</span>${s.coop ? `<span>${s.pl[i].dmg} Schaden</span>` : ''}<i class="dot" style="background:${COL[i]}"></i></li>`).join('');
    if (G.rated) { const r = rate(pl, seats, G.me), d = r.now - r.old, a = tier(r.old), b = tier(r.now); $('oRank').textContent = `Rang: ${b[0]}, ${r.now} Punkte (${d >= 0 ? '+' : ''}${d})` + (b[1] > a[1] ? '. Aufgestiegen!' : ''); }
    else $('oRank').textContent = s.coop ? 'Koop zählt nicht für den Rang, XP gibt es trotzdem.' : G.party_ ? 'Party zählt nicht für den Rang, XP gibt es trotzdem.' : 'Freundschaftsspiel, zählt nicht für den Rang.';
    $('bSwap').hidden = G.mode !== 'local'; $('bSwap').textContent = isPin() ? 'Fähigkeit wechseln' : 'Charakter, Puck oder Tisch wechseln'; const bots = seats.some(x => x.bot), g = earn({ ...G.stat, beaten: s.coop ? 0 : pl.length - pos, win: s.coop ? !!s.won : pos === 1, survived: s.pl[G.me].alive, charName: GM().chars[seats[G.me].char].name, hard: bots && G.mode === 'local' ? [.7, 1, 1.4][G.level] : 1.2, hardBots: bots && G.mode === 'local' && G.level === 2, online: G.mode !== 'local', party: G.party_, n: pl.length, char: GM().off + seats[G.me].char });
    $('oXp').innerHTML = `<div class="tier"><div><b>Level ${g.after.l}${g.up ? ' erreicht!' : ''}</b><div class="bar"><b style="width:${g.after.have / g.after.need * 100}%;background:var(--hot)"></b></div></div><div class="big" id="sum" style="flex:none">+0</div></div>` + g.lines.map(([t, v], i) => `<div class="xp" style="animation-delay:${.35 + i * .22}s"><span>${t}</span><b>+${v}</b></div>`).join('') + (g.fresh.length ? `<p style="color:var(--ink)">Neu freigeschaltet: ${g.fresh.join(', ')}. Auswählen unter „Level und Rang“.</p>` : '');
    $('bAgain').textContent = G.mode === 'local' ? 'Nochmal' : 'Zurück in den Raum'; G.playing = false; show('over'); tally(g);
  }, 1500);
}

// XP zählen sichtbar hoch, jede Zeile mit Ton
let tallyT = [];
function tally(g) {
  tallyT.forEach(clearTimeout); tallyT = []; let sum = 0; const el = $('sum');
  g.lines.forEach(([t, v], i) => tallyT.push(setTimeout(() => { sum += v; el.textContent = '+' + sum; if (!calm) el.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], 180); snd(t.startsWith('Aufgabe') ? 'uitask' : 'uixp', 1, i); }, calm ? 0 : 350 + i * 220)));
  if (g.up) tallyT.push(setTimeout(() => { snd('uilevel'); confetti(); }, 500 + g.lines.length * 220));
}
function confetti() {
  if (calm) return; const b = document.createElement('div'); b.className = 'conf'; b.innerHTML = Array.from({ length: 90 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${RAIN[i % 6]};animation-delay:${Math.random() * .7}s;animation-duration:${1.8 + Math.random() * 1.8}s;--x:${(Math.random() - .5) * 220}px"></i>`).join('');
  document.body.append(b); setTimeout(() => b.remove(), 4600);
}

/* Pause: allein sofort, online per Anfrage. Die Hälfte der Mitspieler muss zustimmen. */
const online = () => G.mode !== 'local', others = () => G.mode === 'host' ? G.slots.filter(s => s.conn).length : 1;
function setPause(on) { G.paused = on; keys.clear(); if (!on) { $('menu').hidden = true; } menuText(); }
function menuText() { $('mTitle').textContent = G.paused ? 'Pause' : 'Menü'; $('bResume').textContent = G.paused ? 'Weiterspielen' : 'Zurück zum Spiel'; $('bAsk').hidden = !online() || G.paused; $('mNote').textContent = online() ? (G.paused ? 'Weiter geht es für alle, sobald einer auf Weiterspielen drückt.' : 'Das Spiel läuft weiter.') : 'Nach der Pause gibt es einen kurzen Countdown.'; }
function openMenu() { if (!G.playing || G.ended) return; if (!online()) G.paused = true; fl.clear(); menuText(); $('menu').hidden = false; }
function closeMenu() { if (G.paused) { if (G.mode === 'guest') G.up?.send({ m: 'pr' }); else goOn(); } $('menu').hidden = true; }
function goOn() { setPause(false); G.sim.resume(); if (G.mode === 'host') cast({ m: 'pause', on: 0 }); }
function stopAll() { G.vote = null; $('ask').hidden = true; setPause(true); $('menu').hidden = false; if (G.mode === 'host') cast({ m: 'pause', on: 1 }); }
function showAsk(name) { $('askT').textContent = `${name} möchte eine Pause.`; $('ask').hidden = false; }
// Beim Gastgeber: Anfrage von Platz by
function askPause(by) {
  if (!G.playing || G.ended || G.paused || G.vote) return; const people = G.slots.map((s, i) => i === 0 || s.conn ? i : -1).filter(i => i >= 0 && i !== by); if (!people.length) return stopAll();
  G.vote = { by, people, said: {}, t: 12 }; const name = G.seats[by].name; if (by) showAsk(name); for (const i of people) if (i) G.slots[i].conn.send({ m: 'pask', name });
}
function votePause(i, yes) {
  const v = G.vote; if (!v || !v.people.includes(i) || i in v.said) return; v.said[i] = yes; const all = Object.values(v.said), y = all.filter(Boolean).length, need = Math.ceil(v.people.length / 2);
  if (y >= need) stopAll(); else if (all.length - y > v.people.length - need) noPause();
}
function noPause() { const v = G.vote; G.vote = null; $('ask').hidden = true; if (!v) return; cast({ m: 'pno' }); if (v.by === 0) msg('Pause abgelehnt.'); }
const answer = yes => { $('ask').hidden = true; if (G.mode === 'guest') G.up?.send({ m: 'pv', v: yes ? 1 : 0 }); else votePause(0, yes); };
$('bMenu').onclick = openMenu; $('bResume').onclick = closeMenu; $('bYes').onclick = () => answer(true); $('bNo').onclick = () => answer(false);
$('bAsk').onclick = () => { if (performance.now() - (G.askT || -1e9) < 15000 && G.askT) return msg('Du hast gerade erst gefragt.'); G.askT = performance.now(); $('menu').hidden = true; msg('Pause angefragt …'); if (G.mode === 'guest') G.up?.send({ m: 'pq' }); else askPause(0); };
$('bSwap').onclick = () => { demo(); choose(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.playing && !online()) openMenu(); });
addEventListener('keydown', e => { if (!G.playing || e.repeat) return; if (e.code === 'KeyP' || e.code === 'Escape') { $('menu').hidden ? openMenu() : closeMenu(); } if (!$('ask').hidden && e.code === 'KeyJ') answer(true); if (!$('ask').hidden && e.code === 'KeyN') answer(false); });

/* Eingabe */
const taps = {};
const useSkill = i => { if (G.paused) return; if (G.mode === 'guest') G.up?.send({ m: 'sk' }); else G.sim.ability(i); };
const touchSlots = () => G.mode === 'guest' ? [G.me] : G.slots.map((s, i) => s.kind === 'touch' ? i : -1).filter(i => i >= 0);
const aim = (i, x, y) => { const p = G.sim.pl[i]; p.tx = clamp(x, -1500, 1500); p.ty = clamp(y, -1500, 1500); };
cv.addEventListener('pointerdown', e => {
  audio(); if (!G.playing) return; if (isPin()) { if (e.pointerType !== 'mouse') e.preventDefault(); return pinDown(e); } e.preventDefault(); const T = touchSlots(), w = toWorld(e.clientX, e.clientY), now = performance.now();
  if (T.length === 1) {
    const i = T[0]; if (e.pointerType === 'mouse') { try { cv.setPointerCapture(e.pointerId); } catch { } if (e.button === 2) useSkill(i); else aim(i, w.x, w.y); return; }
    if (ptr.size || now - (taps[i] || 0) < 280) useSkill(i); taps[i] = now; if (!ptr.size) { ptr.set(e.pointerId, { i, rel: true, x: w.x, y: w.y }); const p = G.sim.pl[i]; p.tx = p.x; p.ty = p.y; }
  } else { const i = G.sim.zoneOf(w); if (!T.includes(i)) return; if (now - (taps[i] || 0) < 280) useSkill(i); taps[i] = now; ptr.set(e.pointerId, { i }); aim(i, w.x, w.y); }
});
addEventListener('pointermove', e => {
  if (!G.playing || isPin()) return; const w = toWorld(e.clientX, e.clientY), t = ptr.get(e.pointerId), T = touchSlots();
  if (!t) { if (e.pointerType === 'mouse' && T.length === 1) aim(T[0], w.x, w.y); return; }
  if (t.rel) {                                        // ein Finger: der Schläger folgt der Bewegung, der Daumen verdeckt nichts
    const p = G.sim.pl[t.i], q = { x: p.tx + (w.x - t.x) * 1.35, y: p.ty + (w.y - t.y) * 1.35 }; G.sim.keepIn(q, p.r, t.i); aim(t.i, q.x, q.y); t.x = w.x; t.y = w.y;
  } else aim(t.i, w.x, w.y);
});
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { ptr.delete(e.pointerId); if (e.pointerType === 'mouse') fl.delete('m' + e.button); fl.delete(e.pointerId); });
addEventListener('mouseup', e => fl.delete('m' + e.button)); addEventListener('blur', () => fl.clear());
// Pinball: Jeder Finger hält einen Flipper. fl merkt sich, welcher Zeiger welchen Flipper von welchem Platz hält.
addEventListener('mousedown', e => { if (G.playing && isPin() && !G.paused && e.target === cv) mouseFlip(e.button); });
function mouseFlip(b) { const T = touchSlots(); if (T.length !== 1) return; if (b === 1) useSkill(T[0]); else fl.set('m' + b, [T[0], b === 2 ? 2 : 1]); }
function pinDown(e) {
  const T = touchSlots(); if (e.pointerType === 'mouse' && T.length === 1) return;     // läuft über mousedown, weil Zeiger-Ereignisse nur die erste Taste melden
  if (T.length === 1) { fl.set(e.pointerId, [T[0], e.clientX < innerWidth / 2 ? 1 : 2]); return; }
  const w = toWorld(e.clientX, e.clientY), i = G.sim.sector(w); if (!T.includes(i)) return; const l = G.sim.local(i, { ...w, vx: 0, vy: 0 }); if (l.h > 330) useSkill(i); else fl.set(e.pointerId, [i, l.s < 0 ? 1 : 2]);
}
let sentFl = -1, flT = 0;
function flippers(dt) {
  const s = G.sim, bits = {}; for (const [i, b] of fl.values()) bits[i] = (bits[i] || 0) | b; const k = (a, b) => (keys.has(a) ? 1 : 0) | (keys.has(b) ? 2 : 0), guest = G.mode === 'guest', T = touchSlots();
  if (T.length === 1) { const own = guest ? [] : G.slots.map(x => x.kind); bits[T[0]] = (bits[T[0]] || 0) | (own.includes('wasd') ? 0 : k('KeyA', 'KeyD')) | (own.includes('arrow') ? 0 : k('ArrowLeft', 'ArrowRight')); }
  if (guest) { const v = bits[G.me] || 0; s.pl[G.me].fl = v; if ((v !== sentFl || (flT += dt) > .2) && G.up?.open) { sentFl = v; flT = 0; G.up.send({ m: 'fl', v }); } return; }
  G.slots.forEach((o, i) => {
    if (o.kind === 'touch') s.pl[i].fl = bits[i] || 0; if (o.kind === 'wasd') s.pl[i].fl = k('KeyA', 'KeyD'); if (o.kind === 'arrow') s.pl[i].fl = k('ArrowLeft', 'ArrowRight');
    if (o.kind.startsWith('pad')) { const g = navigator.getGamepads?.()[+o.kind[3]]; if (!g) return; const b = n => g.buttons[n]?.pressed; s.pl[i].fl = (b(4) || b(6) || b(14) || g.axes[0] < -.5 ? 1 : 0) | (b(5) || b(7) || b(15) || g.axes[0] > .5 ? 2 : 0); if (b(0) && !o.b) useSkill(i); o.b = b(0); }
  });
}
cv.addEventListener('contextmenu', e => e.preventDefault()); for (const k of ['gesturestart', 'touchmove']) document.addEventListener(k, e => { if (G.playing) e.preventDefault(); }, { passive: false });
$('sk').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); useSkill(G.me); });
addEventListener('keydown', e => { if (!G.playing) return; keys.add(e.code); if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault(); if (e.repeat) return;
  const f = k => G.mode === 'guest' ? -1 : G.slots.findIndex(s => s.kind === k); if (e.code === 'Space') { const i = f('wasd'); useSkill(i >= 0 ? i : G.me); } if ((e.code === 'Enter' || isPin() && e.code === 'ArrowUp') && f('arrow') >= 0) useSkill(f('arrow')); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function sticks() {
  const s = G.sim; if (G.mode === 'guest') return; const c = Math.cos(-V.rot), n = Math.sin(-V.rot);
  G.slots.forEach((o, i) => {
    let x = 0, y = 0; const k = (a, b) => +keys.has(b) - +keys.has(a);
    if (o.kind === 'wasd') { x = k('KeyA', 'KeyD'); y = k('KeyW', 'KeyS'); } else if (o.kind === 'arrow') { x = k('ArrowLeft', 'ArrowRight'); y = k('ArrowUp', 'ArrowDown'); }
    else if (o.kind.startsWith('pad')) { const g = navigator.getGamepads?.()[+o.kind[3]]; if (!g) return; x = g.axes[0]; y = g.axes[1]; const b = g.buttons[0]?.pressed; if (b && !o.b) useSkill(i); o.b = b; if (Math.hypot(x, y) < .14) x = y = 0; } else return;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const p = s.pl[i], R = 75; aim(i, p.x + (x * c - y * n) * R, p.y + (x * n + y * c) * R);
  });
}

/* Online: direkte Verbindung über WebRTC, der Gastgeber rechnet */
const Q = new URLSearchParams(location.search), PRE = 'abpraller-v11-', AB = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const netOk = !/claude/.test(location.hostname) && 'RTCPeerConnection' in window && typeof Peer !== 'undefined' && !window.claude;
const peerOpt = Q.get('peer') ? { host: 'localhost', port: +Q.get('peer'), path: '/', secure: false } : {};
const cast = o => { for (const c of G.conns.values()) if (c.open) c.send(o); };
const okName = s => String(s ?? 'Gast').trim().slice(0, 12) || 'Gast', okPin = v => clamp(v | 0, 0, PINS.length - 1), okChar = v => clamp(v | 0, 0, CHARS.length - 1), num = (v, d) => Number.isFinite(v) ? v : d;
function lobby() { if (G.mode === 'host') for (const c of G.conns.values()) if (c.open) c.send({ m: 'lobby', game: G.game, you: G.slots.findIndex(s => s.conn === c), list: G.slots.map(s => s.conn || s.kind === 'touch' ? s.name || 'Spieler' : s.kind === 'net' ? 'Frei' : KINDS[s.kind]) }); }
function hello() { if (G.mode === 'guest' && G.up?.open) G.up.send({ m: 'hi', name: prof.name, char: prof.char, pin: prof.pin, look: progress().look, elo: rating() }); }
const perr = e => { const t = { 'peer-unavailable': 'Diesen Raum gibt es nicht.', network: 'Keine Verbindung zum Vermittlungsserver.', 'browser-incompatible': 'Dieser Browser kann kein Online-Spiel.' }[e.type] || 'Verbindung fehlgeschlagen.'; msg(t); $('bHost').disabled = $('bJoin').disabled = false; };
$('bHost').onclick = () => host(3);
function host(tries) {
  leave(); $('bHost').disabled = true; const code = [...crypto.getRandomValues(new Uint8Array(4))].map(v => AB[v % AB.length]).join(''), P = G.peer = new Peer(PRE + code, peerOpt);
  P.on('open', () => { $('bHost').disabled = false; G.mode = 'host'; G.n = 5; G.slots = [{ kind: 'touch' }]; $('code').textContent = G.code = code; render(); show('setup'); });
  P.on('error', e => { if (e.type === 'unavailable-id' && tries) return host(tries - 1); perr(e); }); P.on('disconnected', () => { if (!P.destroyed) setTimeout(() => { if (!P.destroyed && P.disconnected) P.reconnect(); }, 1500); });
  P.on('connection', c => {
    const gone = () => { if (!G.conns.delete(c.peer)) return; const i = G.slots.findIndex(s => s.conn === c); if (i < 0) return; msg(`${G.slots[i].name} ist weg.`); delete G.slots[i].conn; if (G.playing) { G.sim.pl[i].bot = G.level; G.sim.pl[i].direct = false; G.sim.pl[i].fl = 0; if (G.vote) { if (G.vote.by === i) noPause(); else votePause(i, true); } } else render(); };
    c.seen = Date.now(); c.gone = gone; c.on('close', gone); c.on('error', gone); c.on('iceStateChanged', s => { if (s === 'failed' || s === 'closed') gone(); });
    c.on('data', d => {
      c.seen = Date.now(); if (!d || typeof d !== 'object') return; let i = G.slots.findIndex(s => s.conn === c);
      if (d.m === 'hi') {
        if (i < 0) { if (G.playing) { c.send({ m: 'busy' }); return; } i = G.slots.findIndex(s => s.kind === 'net' && !s.conn); if (i < 0) i = G.slots.findIndex(s => s.kind === 'bot'); if (i < 0) { c.send({ m: 'full' }); return; } G.conns.set(c.peer, c); G.slots[i].kind = 'net'; G.slots[i].conn = c; }
        const s = G.slots[i]; s.name = okName(d.name); s.char = okChar(d.char); s.pinc = okPin(d.pin); s.look = okLook(d.look); s.elo = { duell: clamp(num(d.elo?.duell, 950), 0, 3000), gruppe: clamp(num(d.elo?.gruppe, 950), 0, 3000), pin: clamp(num(d.elo?.pin, 950), 0, 3000) }; if (!G.playing) render();
      } else if (i >= 0 && G.playing) { if (d.m === 'fl' && isPin()) G.sim.pl[i].fl = d.v & 3; if (d.m === 'in' && !isPin() && Number.isFinite(d.x) && Number.isFinite(d.y)) { aim(i, d.x, d.y); G.sim.glide(i, .025); } if (d.m === 'sk' && !G.paused) G.sim.ability(i); if (d.m === 'pq') askPause(i); if (d.m === 'pv') votePause(i, !!d.v); if (d.m === 'pr' && G.paused) goOn(); }
    });
  });
}
$('bJoin').onclick = () => join($('iCode').value); $('iCode').onkeydown = e => { if (e.key === 'Enter') join($('iCode').value); };
function join(code) {
  code = code.trim().toUpperCase(); if (code.length !== 4) return msg('Der Code hat vier Zeichen.'); leave(); $('bJoin').disabled = true; msg('Verbinde …');
  const P = G.peer = new Peer(peerOpt); P.on('error', perr);
  P.on('open', () => {
    const c = P.connect(PRE + code, { serialization: 'json', reliable: false }), late = setTimeout(() => { if (!c.open) { $('bJoin').disabled = false; msg('Keine direkte Verbindung möglich. Versucht es im gleichen WLAN.'); } }, 12000);
    c.on('open', () => { clearTimeout(late); $('bJoin').disabled = false; G.up = c; G.mode = 'guest'; G.solo = G.rated = true; G.code = code; hello(); render(); show('setup'); });
    c.on('close', () => { if (G.up !== c) return; msg('Der Gastgeber ist weg.'); home(); });
    c.on('data', d => {
      if (d.m === 'full' || d.m === 'busy') { msg(d.m === 'full' ? 'Der Raum ist voll.' : 'Da läuft gerade ein Spiel, gleich nochmal versuchen.'); home(); }
      if (d.m === 'lobby') { G.me = d.you; if (d.game !== G.game && !G.playing) { setGame(d.game); demo(); G.me = d.you; } $('gList').innerHTML = d.list.map((n, i) => `<li><i class="dot" style="background:${COL[i]}"></i><span>${esc(n)}${i === d.you ? ' (du)' : ''}</span></li>`).join(''); if (!G.playing) render(); }
      if (d.m === 'start') { G.seq = 0; begin(d.seats, d.lives, d.you, true, d.o); }
      if (d.m === 'pask' && G.playing) showAsk(okName(d.name));
      if (d.m === 'pno' && G.playing) { $('ask').hidden = true; msg('Pause abgelehnt.'); }
      if (d.m === 'pause' && G.playing && !G.ended) { $('ask').hidden = true; setPause(!!d.on); if (d.on) $('menu').hidden = false; }
      if (d.m === 'end' && G.playing) { msg('Der Gastgeber hat beendet.'); backToRoom(); }
      if (d.m === 's' && G.playing) { effects(G.sim, d.e); count(d.e); if (d.q > G.seq) { G.seq = d.q; G.sim.apply(d.s); } if (G.sim.phase === 'over' && !G.ended) finish(); }
    });
  });
}
$('bLink').onclick = () => { const u = location.origin + location.pathname + '?raum=' + G.code; navigator.clipboard.writeText(u).then(() => msg('Link kopiert.'), () => msg(u)); };

/* Hauptschleife */
function count(ev) { const S = G.stat; for (const e of ev) { if (e[0] === 'goal') { if (e[3] === G.me) S.against++; else if (e[4] === G.me) { S.goals++; if (e[5]) S.banks++; S.best = Math.max(S.best, ++S.run); } if (e[3] === G.me) S.run = 0; } if (e[0] === 'save' && e[3] === G.me) S.saves++; if (e[0] === 'boss' && e[4] === G.me) S.dmg += e[3]; if (e[0] === 'jack' && e[3] === G.me) S.jack++; if (e[0] === 'skill' && e[3] === G.me) S.skills++; } }
let last = performance.now(), netT = 0, seq = 0, evq = [];
function tick(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; if (Klassik.active) return Klassik.frame(dt); if (Acker.active) return Acker.frame(dt); const s = G.sim;
  if (G.playing) isPin() ? flippers(dt) : sticks(); G.slow = Math.max(0, G.slow - dt); G.acc += G.paused ? 0 : dt * (G.slow > 0 ? .25 : 1);
  if (G.vote && !G.paused && (G.vote.t -= dt) < 0) noPause();
  const steps = Math.floor(G.acc / STEP + 1e-9);
  if (steps && G.playing && !isPin()) s.pl.forEach((p, i) => { if (p.direct && (G.mode === 'guest' || !G.slots[i].conn)) s.glide(i, steps * STEP); });
  for (let i = 0; i < steps; i++) { G.acc -= STEP; s.step(); }
  const ev = s.ev; s.ev = [];
  if (G.mode === 'guest' && G.playing) effects(s, ev.filter(e => e[0] === 'hit' && e[4] === G.me || e[0] === 'flip' && e[3] === G.me)); else if (G.playing) effects(s, ev);
  if (G.playing && G.mode !== 'guest') {
    if (!calm && !online()) { if (ev.some(e => e[0] === 'goal')) G.slow = .4; if (ev.some(e => e[0] === 'fire')) G.slow = Math.max(G.slow, .07); }
    if (ev.some(e => e[0] === 'out') && !calm) G.slow = .9;
    if (s.phase === 'over' && !G.ended) finish();
  }
  if (G.playing && G.mode !== 'guest') count(ev);
  const E = G.playing && s.evt; $('evt').hidden = !E; if (E) { const D = EVENTS[E.i]; $('evt').firstChild.textContent = D.name; $('evt').children[1].textContent = D.text; $('evt').style.setProperty('--w', (E.w > 0 ? 100 : E.t / D.dur * 100) + '%'); }
  if (G.playing) {   // Countdown-Ticken und Herzschlag beim letzten Leben
    const c = s.phase === 'count' ? Math.ceil(s.count) : 0; if (c !== G.cnt) { if (c > 0 && c < 4) snd('tick'); else if (!c && G.cnt) snd('go'); G.cnt = c; }
    const low = G.solo && s.phase === 'play' && !G.paused && s.pl[G.me].alive && s.pl[G.me].lives === 1; $('vig').hidden = !low; if (low && (G.heart = (G.heart || 0) - dt) < 0) { G.heart = 1.15; snd('heart'); }
  } else $('vig').hidden = true;
  if (G.playing && s.boss) { $('boss').style.setProperty('--hp', s.boss.hp / s.boss.max * 100 + '%'); const t = `Boss ${s.boss.hp}`, l = `Leben ${s.team}`; if ($('bossT').textContent !== t) $('bossT').textContent = t; if ($('teamT').textContent !== l) $('teamT').textContent = l; }
  netT += dt; if (G.playing) evq.push(...ev);
  if (netT > 1 / 30 && G.playing) { netT = 0;
    if (G.mode === 'host') { const st = s.pack(), r = Math.round; for (const o of G.slots) if (o.conn?.open) { const i = G.slots.indexOf(o); o.conn.send({ m: 's', q: ++seq, s: st, e: evq.filter(e => !(e[0] === 'hit' && e[4] === i || e[0] === 'flip' && e[3] === i)).map(e => e.map(v => typeof v === 'number' ? r(v) : v)) }); } }
    evq = []; }
  if (G.mode === 'guest' && G.playing && !isPin() && G.up?.open) { const p = s.pl[G.me]; G.up.send({ m: 'in', x: p.tx, y: p.ty }); }
  if (s.phase === 'over' && !G.playing && $('over').hidden) demo();
  if (!$('sk').hidden) { const p = s.pl[G.me]; $('sk').style.setProperty('--f', (1 - p.cd / p.c.cd) * 100 + '%'); $('sk').classList.toggle('on', (p.cd <= 0 || p.act > 0) && p.alive); const lab = p.act > 0 && !isPin() && [1, 2, 6].includes(p.char) ? 'Triff den Puck!' : p.c.skill; if ($('sk').firstChild.textContent !== lab) $('sk').firstChild.textContent = lab; }
  if ($('hub').hidden && $('setup').hidden && $('choose').hidden && $('rank').hidden && $('join').hidden) draw(G.sim, G.me, dt, !G.playing && !$('home').hidden);
}
// Bilder der Spielauswahl: ein echter Spielstand, einmal gemalt
function posters() {
  Acker.poster($('pAcker'));
  document.fonts.load('20px Pirata').catch(() => { }).then(() => { const c = $('pFlip'), g = c.getContext('2d'); g.save(); g.scale(c.width / 516, c.width / 516); g.translate(0, -530); flipperArt(g); g.restore(); });
  for (const [id, sim] of [['pAir', new Sim([0, 1, 2, 3, 4].map(i => ({ name: '', char: i, bot: 1 })), 5, { demo: true, map: 2 })], ['pPin', new PinSim([0, 1, 2, 0].map(i => ({ name: '', char: i, bot: 1 })), 5, { demo: true })]]) {
    for (let i = 0; i < 900; i++) sim.step(); const c = $(id), w = c.width, h = c.height, S = { ...V }, three = V.three; V.three = false; const W = innerWidth, H = innerHeight; draw(sim, 0, .016, false);
    const A = sim.pin ? 690 * V.k : 860 * V.k, k = Math.max(w, h * 1.25) / (A * 2 * V.dpr); c.getContext('2d').drawImage(cv, V.ox * V.dpr - w / 2 / k, V.oy * V.dpr - h / 2 / k, w / k, h / k, 0, 0, w, h); if (sim.pin) $('pPin2').getContext('2d').drawImage(c, 0, 0); Object.assign(V, S, { key: '', three });
  }
}
const loop = t => { requestAnimationFrame(loop); tick(t); };
// Im Hintergrund hält der Browser die Animation an. Der Gastgeber rechnet dann per Timer weiter, soweit der Browser das zulässt.
setInterval(() => { if (document.hidden && G.mode === 'host' && G.playing) tick(performance.now()); }, 50);
// Lebenszeichen: Wer 8 Sekunden still ist, wird durch einen Bot ersetzt
setInterval(() => { if (G.mode === 'guest' && G.up?.open) G.up.send({ m: 'ping' }); if (G.mode === 'host') for (const c of [...G.conns.values()]) if (Date.now() - c.seen > 8000) { c.gone(); c.close(); } }, 1000);
setGame(G.game); if (Q.get('raum')) home(); else hub(); posters(); Klassik.wire(); Acker.wire(); requestAnimationFrame(loop); document.fonts?.ready.then(() => V.key = '');
if (Q.get('raum') && netOk) { show('join'); $('iCode').value = Q.get('raum').slice(0, 4); join(Q.get('raum')); }
