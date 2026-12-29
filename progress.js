// Fortschritt: Level, Tagesaufgaben, Meisterschaft und Freischaltungen. Liegt nur im Browser.
const LOOKS = {
  m: { name: 'Schläger', list: [['Klassisch', 1], ['Ringe', 2], ['Perlen', 5], ['Zahnrad', 9], ['Gold', 14], ['Prisma', 20]] },
  t: { name: 'Spur', list: [['Licht', 1], ['Funken', 3], ['Blasen', 6], ['Regenbogen', 11], ['Glut', 17]] },
  g: { name: 'Torjubel', list: [['Funken', 1], ['Konfetti', 4], ['Schockwelle', 8], ['Feuerwerk', 13]] }
};
const TASKS = [
  { id: 'tore', n: 12, xp: 80, t: n => `Schieße ${n} Tore` },
  { id: 'siege', n: 2, xp: 90, t: n => `Gewinne ${n} Runden` },
  { id: 'spiele', n: 4, xp: 70, t: n => `Spiele ${n} Runden` },
  { id: 'party', n: 2, xp: 70, t: n => `Spiele ${n} Party-Runden` },
  { id: 'bande', n: 5, xp: 90, t: n => `Schieße ${n} Tore über die Bande` },
  { id: 'spezial', n: 10, xp: 70, t: n => `Setze ${n}-mal deine Spezialfähigkeit ein` },
  { id: 'schwer', n: 1, xp: 110, t: () => 'Gewinne eine Runde gegen schwere Bots' },
  { id: 'fuenf', n: 2, xp: 80, t: n => `Spiele ${n} Runden mit mindestens 5 am Tisch` },
  { id: 'dicht', n: 1, xp: 100, t: () => 'Beende eine Runde mit höchstens 1 Gegentor' },
  { id: 'wechsel', n: 2, xp: 80, t: n => `Spiele Runden mit ${n} verschiedenen Charakteren` }
];
const need = l => 100 + 35 * (l - 1);
const levelOf = xp => { let l = 1; while (xp >= need(l)) xp -= need(l++); return { l, have: xp, need: need(l) }; };
const mastery = p => 1 + [60, 180, 400, 800].filter(x => p >= x).length;
function progress() {
  const d = new Date(), day = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`, p = Object.assign({ xp: 0, look: { m: 0, t: 0, g: 0 }, ch: [0, 0, 0, 0, 0], day: '', tasks: [], used: [] }, store.get('weg', {}));
  while (p.ch.length < 24) p.ch.push(0);   // 0 bis 9 Airhockey, ab 10 Pinball
  if (p.day !== day) {            // drei neue Aufgaben, für alle am selben Tag gleich
    let s = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(); const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, pool = [...TASKS];
    p.day = day; p.used = []; p.tasks = [0, 1, 2].map(() => ({ id: pool.splice(Math.floor(rnd() * pool.length), 1)[0].id, p: 0 })); store.set('weg', p);
  }
  return p;
}
const okLook = l => { const o = {}; for (const k in LOOKS) o[k] = clamp((l?.[k] ?? 0) | 0, 0, LOOKS[k].list.length - 1); return o; };
// Nach jeder Runde: XP gutschreiben, Aufgaben prüfen
function earn(r) {
  const p = progress(), before = levelOf(p.xp).l, lines = [], add = (t, v) => { v = Math.round(v); if (v > 0) { p.xp += v; lines.push([t, v]); } };
  add('Runde gespielt', 20); for (const [t, v] of r.extra || []) add(t, v); add('Schaden am Boss', (r.dmg || 0) / 8); add(`Jackpots (${r.jack})`, (r.jack || 0) * 15); add('Gegner hinter dir', r.beaten * 12 * r.hard); add(`Tore (${r.goals})`, r.goals * 5); add(`Bandentore (${r.banks})`, r.banks * 5); add(`Paraden (${r.saves})`, r.saves * 2); add(`Beste Serie: ${r.best} Tore`, r.best > 1 ? r.best * 6 : 0); if (r.win) add('Sieg', 20 * r.hard); if (r.online) add('Online-Bonus', 20);
  if (!p.used.includes(r.char)) p.used.push(r.char);
  const mb = mastery(p.ch[r.char]); p.ch[r.char] += 15 + r.goals * 3 + (r.win ? 15 : 0); if (mastery(p.ch[r.char]) > mb) add(`${r.charName}: Meisterschaft ${mastery(p.ch[r.char])}`, 60);
  const got = { tore: r.goals, siege: +r.win, spiele: 1, party: +r.party, bande: r.banks, spezial: r.skills, schwer: +(r.win && r.hardBots), fuenf: +(r.n >= 5), dicht: +(r.against <= 1 && r.survived), wechsel: 0 };
  for (const t of p.tasks) { const T = TASKS.find(x => x.id === t.id); if (!T || t.p >= T.n) continue; t.p = Math.min(T.n, t.id === 'wechsel' ? p.used.length : t.p + got[t.id]); if (t.p >= T.n) add('Aufgabe geschafft: ' + T.t(T.n), T.xp); }
  store.set('weg', p); const after = levelOf(p.xp), fresh = [];
  for (const k in LOOKS) for (const [n, l] of LOOKS[k].list) if (l > before && l <= after.l) fresh.push(`${LOOKS[k].name} „${n}“`);
  return { lines, sum: lines.reduce((a, l) => a + l[1], 0), up: after.l > before, after, fresh };
}
