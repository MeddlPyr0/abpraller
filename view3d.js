// 3D-Ansicht. Liest nur den Spielstand, Physik und Regeln bleiben in sim.js.
// Maße wie in der Simulation: x und y liegen auf dem Tisch, z ist die Höhe.
const View3D = (() => {
  let floorMesh, T, R, S, cam, world, table = null, dyn, ray, plane, state = {}, ready = null, spot, fire, points, trails, hd = 1, slow = 0, okT = 0;
  const canvas = document.getElementById('c3'), over = document.getElementById('o'), touch = matchMedia('(pointer:coarse)').matches;
  const RAIL = 58, TOP = 40, MAXP = 420, MAXT = 90;

  function load() {
    return ready ||= new Promise(res => {
      const s = document.createElement('script'); s.src = 'lib/three-teil.min.js'; s.onerror = () => res(false);
      s.onload = () => { try { init(); res(true); } catch (e) { console.warn('3D:', e.message); res(false); } }; document.head.append(s);
    });
  }
  const tex = (w, h, f, color = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  function init() {
    T = THREE; R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1;
    S = new T.Scene(); S.background = new T.Color('#0a1012'); const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new T.RoomEnvironment(), .04).texture; S.environmentIntensity = .3;
    cam = new T.PerspectiveCamera(34, 1, 50, 12000); ray = new T.Raycaster(); plane = new T.Plane(new T.Vector3(0, 1, 0), -16);
    world = new T.Group(); S.add(world);
    // Lampe über dem Tisch
    spot = new T.SpotLight('#fff1dc', 2.3, 0, .66, .8, 0); spot.position.set(-1250, 2300, -1050); spot.castShadow = true; spot.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); spot.shadow.camera.near = 1200; spot.shadow.camera.far = 4200; spot.shadow.bias = -.0004; spot.shadow.normalBias = 2; spot.shadow.radius = 5; S.add(spot, spot.target);
    const fill = new T.DirectionalLight('#8fc4ff', .35); fill.position.set(900, 900, 900); S.add(fill);
    // Holzboden
    const wood = tex(1024, 1024, (g, w, h) => { for (let y = 0; y < 8; y++) for (let x = -1; x < 3; x++) { const v = 34 + Math.random() * 16, X = x * 512 + (y % 2) * 256, Y = y * 128; g.fillStyle = `rgb(${v + 22},${v + 4},${v - 10})`; g.fillRect(X, Y, 509, 125); for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(0,0,0,${Math.random() * .16})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const yy = Y + Math.random() * 125; g.moveTo(X, yy); g.bezierCurveTo(X + 170, yy + 6 * Math.random(), X + 340, yy - 6 * Math.random(), X + 509, yy); g.stroke(); } } });
    wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(9, 9);
    const floor = new T.Mesh(new T.PlaneGeometry(14000, 14000), new T.MeshStandardMaterial({ map: wood, roughness: .55, metalness: 0 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -760; floor.receiveShadow = true; S.add(floor); floorMesh = floor;
    const dotT = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.45, '#fffc'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const pg = new T.BufferGeometry(); for (const n of ['position', 'color']) { const a = new T.BufferAttribute(new Float32Array(MAXP * 3), 3); a.setUsage(T.DynamicDrawUsage); pg.setAttribute(n, a); }
    points = new T.Points(pg, new T.PointsMaterial({ size: 20, map: dotT, vertexColors: true, transparent: true, depthWrite: false })); points.frustumCulled = false; world.add(points);
    trails = new T.InstancedMesh(new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: .3, depthWrite: false }), MAXT); trails.frustumCulled = false; world.add(trails);
    fire = new T.PointLight('#ff7a1a', 0, 700, 1); world.add(fire);
    state.dotT = dotT;
  }

  // Vierkant-Profil mit eigener Grundfläche, wird für Banden wiederverwendet und bei Torbreiten-Änderung neu gefüllt
  function prism(geo, p, y0, y1) {
    const v = [], f = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d), lo = p.map(q => [q.x, y0, q.y]), hi = p.map(q => [q.x, y1, q.y]);
    const area = p.reduce((s, q, i) => { const n = p[(i + 1) % 4]; return s + q.x * n.y - n.x * q.y; }, 0); if (area > 0) { lo.reverse(); hi.reverse(); }
    f(hi[0], hi[1], hi[2], hi[3]); for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; f(lo[i], lo[n], hi[n], hi[i]); }
    let a = geo.getAttribute('position'); if (!a) { a = new T.BufferAttribute(new Float32Array(v), 3); geo.setAttribute('position', a); } else { a.array.set(v); a.needsUpdate = true; }
    geo.computeVertexNormals(); geo.computeBoundingSphere(); return geo;
  }
  const at = (e, s, d) => ({ x: e.mid.x + e.t.x * s - e.n.x * d, y: e.mid.y + e.t.y * s - e.n.y * d });   // s entlang der Seite, d nach außen
  const mesh = (g, m, cast = true, rec = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = rec; return o; };

  function surface(sim) {
    const W = touch ? 1024 : 2048, ext = Math.max(...sim.arena.pts.map(p => Math.max(Math.abs(p.x), Math.abs(p.y)))) + 10, k = W / 2 / ext;
    const TH = THEME[sim.opts.map] || THEME[0], t = tex(W, W, g => {
      g.translate(W / 2, W / 2); g.scale(k, k); g.fillStyle = TH.ice3; g.fillRect(-ext, -ext, 2 * ext, 2 * ext);
      sim.arena.sides.forEach((e, i) => { if (!sim.pl[i].alive) return; const q = g.createRadialGradient(e.mid.x, e.mid.y, 0, e.mid.x, e.mid.y, 520 * sim.size); q.addColorStop(0, COL[i] + 'b0'); q.addColorStop(1, COL[i] + '00'); g.fillStyle = q; g.fillRect(-ext, -ext, 2 * ext, 2 * ext); });
      g.lineWidth = 9; g.strokeStyle = TH.l1; g.beginPath(); g.arc(0, 0, 105, 0, 7); g.stroke(); g.fillStyle = TH.l1; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill();
      g.strokeStyle = TH.l2; for (const z of sim.areas()) if (z) { g.beginPath(); g.moveTo(105 * Math.cos(z.lo), 105 * Math.sin(z.lo)); g.lineTo(1500 * Math.cos(z.lo), 1500 * Math.sin(z.lo)); g.stroke(); }
      sim.arena.sides.forEach((e, i) => { if (!sim.pl[i].alive) return; g.strokeStyle = shade(COL[i], .75); g.lineWidth = 8; g.beginPath(); g.arc(e.mid.x, e.mid.y, sim.arena.goal + 45, 0, 7); g.stroke(); });
      g.fillStyle = TH.dots; for (let x = -Math.ceil(ext / 34) * 34; x < ext; x += 34) for (let y = -Math.ceil(ext / 34) * 34; y < ext; y += 34) { g.beginPath(); g.arc(x, y, 2.3, 0, 7); g.fill(); }
    });
    return { t, ext };
  }
  // Boden passend zum Tisch
  const floors = {};
  function floorOf(m) {
    if (floors[m]) return floors[m]; if (!m) return floors[0] = floorMesh.material;
    const t = tex(1024, 1024, (g, w, h) => {
      g.fillStyle = [0, '#a9cfe0', '#0d0518', '#d9ae68', '#05060f'][m]; g.fillRect(0, 0, w, h);
      if (m === 1) for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(255,255,255,${.1 + Math.random() * .25})`; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 40 + Math.random() * 220, Math.random() * 6, Math.random() * 6 + .7); g.stroke(); }
      if (m === 2) { for (const [c, l] of [['#ff3fd0', 5], ['#ffb8f0', 1.5]]) { g.strokeStyle = c; g.lineWidth = l; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); g.strokeRect(w / 2, 0, w / 2, h / 2); g.strokeRect(0, h / 2, w / 2, h / 2); } }
      if (m === 3) { for (let i = 0; i < 26000; i++) { const v = Math.random(); g.fillStyle = v < .5 ? 'rgba(120,75,25,.22)' : 'rgba(255,244,214,.3)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.lineWidth = 9; for (let y = 0; y < h; y += 64) { g.strokeStyle = 'rgba(120,75,25,.13)'; g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * 12.566 + y) * 12); g.stroke(); } }
      if (m === 4) for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < .15 ? '#ffd9a0' : '#fff'; g.globalAlpha = Math.random(); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, Math.random() ** 3 * 3.2 + .4, 0, 7); g.fill(); }
    }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(m === 4 ? 5 : 8, m === 4 ? 5 : 8);
    return floors[m] = m === 2 || m === 4 ? new T.MeshBasicMaterial({ map: t }) : new T.MeshStandardMaterial({ map: t, roughness: m === 1 ? .25 : .95 });
  }
  function build(sim) {
    const TH = THEME[sim.opts.map] || THEME[0]; floorMesh.material = floorOf(sim.opts.map || 0); spot.color.set(TH.lamp); S.background.set(TH.bg[1]);
    if (table) { world.remove(table); table.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); }
    table = new T.Group(); world.add(table); const A = sim.arena, out = d => A.edges.map(e => { const p = A.edges[(A.edges.indexOf(e) + A.edges.length - 1) % A.edges.length], n = { x: e.n.x + p.n.x, y: e.n.y + p.n.y }, l = d / (1 + e.n.x * p.n.x + e.n.y * p.n.y); return { x: e.a.x - n.x * l, y: e.a.y - n.y * l }; });
    const shape = P => { const s = new T.Shape(); P.forEach((p, i) => i ? s.lineTo(p.x, -p.y) : s.moveTo(p.x, -p.y)); s.closePath(); return s; };
    const slab = (s, h, y, m, bevel) => { const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: !!bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); const o = mesh(g, m); o.position.y = y; table.add(o); return o; };
    // Spielfläche
    const { t, ext } = surface(sim), plate = new T.ExtrudeGeometry(shape(out(RAIL)), { depth: 1, bevelEnabled: false }), uv = plate.getAttribute('uv'), po = plate.getAttribute('position');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, po.getX(i) / 2 / ext + .5, po.getY(i) / 2 / ext + .5); plate.rotateX(-Math.PI / 2);
    dyn = { ice: new T.MeshPhysicalMaterial({ map: t, roughness: .4, clearcoat: .25, clearcoatRoughness: .14, envMapIntensity: .8 }), rails: [], lamps: [], goals: [], mallets: [], pucks: [], pegs: [], h: [] };
    const pl = mesh(plate, dyn.ice, false); pl.position.y = -1; table.add(pl);
    // Korpus und Rahmen
    const body = new T.MeshPhysicalMaterial({ color: TH.frame, roughness: .38, clearcoat: .8, clearcoatRoughness: .2 }), alu = new T.MeshStandardMaterial({ color: '#aeb9bd', metalness: .92, roughness: .3 });
    slab(shape(out(RAIL + 44)), 190, -196, body, 4); const ring = shape(out(RAIL + 46)); ring.holes.push(shape(out(RAIL))); slab(ring, TOP - 6, 0, body, 5);
    const trim = shape(out(RAIL + 53)); trim.holes.push(shape(out(RAIL + 44))); slab(trim, 16, -30, alu, 1);
    out(RAIL - 40).forEach((p, i) => { if (A.n > 3 && i % 2) return; const l = mesh(new T.CylinderGeometry(34, 26, 560, 20), alu); l.position.set(p.x * .86, -480, p.y * .86); table.add(l); });
    // Banden: feste Stücke an den Ecken, bewegliche links und rechts vom Tor
    const inP = out(0), outP = out(RAIL), wood = new T.MeshPhysicalMaterial({ color: TH.rail, roughness: .3, clearcoat: 1, clearcoatRoughness: .1 }), dark = new T.MeshStandardMaterial({ color: '#030506', roughness: .9 });
    A.edges.forEach((e, i) => {
      const n = (i + 1) % A.edges.length, col = e.owner >= 0 ? COL[e.owner] : '#d7e6e6', led = () => new T.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: e.owner >= 0 ? .5 : .05, roughness: .4 });
      if (e.owner < 0) { table.add(mesh(prism(new T.BufferGeometry(), [inP[i], inP[n], outP[n], outP[i]], 0, TOP), wood)); const a = at(e, -e.len / 2, 0), b = at(e, e.len / 2, 0); table.add(mesh(prism(new T.BufferGeometry(), [a, b, at(e, e.len / 2, 7), at(e, -e.len / 2, 7)], TOP, TOP + 2.5), led(), false)); return; }
      const g = { e, i, n, sides: [-1, 1].map(() => ({ rail: mesh(new T.BufferGeometry(), wood), led: mesh(new T.BufferGeometry(), led(), false), post: mesh(new T.CylinderGeometry(8, 8, TOP + 8, 20), new T.MeshStandardMaterial({ color: '#f4f6f6', metalness: .5, roughness: .25 })) })), h: -1, inP, outP };
      g.slot = mesh(prism(new T.BufferGeometry(), [at(e, -e.len / 2, 1), at(e, e.len / 2, 1), at(e, e.len / 2, RAIL), at(e, -e.len / 2, RAIL)], .2, 1.2), dark, false); table.add(g.slot);
      for (const s of g.sides) { s.post.position.y = (TOP + 8) / 2; table.add(s.rail, s.led, s.post); } dyn.goals[e.owner] = g;
      dyn.lamps[e.owner] = Array.from({ length: sim.lives + 3 }, (_, k) => { const o = mesh(new T.SphereGeometry(11, 20, 14), new T.MeshStandardMaterial({ color: col, emissive: col, roughness: .3 }), false), p = at(e, e.len / 2 - 14 - k * 31, RAIL + 22); o.position.set(p.x, TOP + 4, p.y); table.add(o); return o; });
    });
    for (let i = 0; i < 3; i++) { const o = new T.Group(), m = mesh(new T.CylinderGeometry(40, 40, 34, 36), new T.MeshPhysicalMaterial({ color: '#ff3d7a', emissive: '#ff3d7a', emissiveIntensity: .35, roughness: .25, clearcoat: 1 })), c = mesh(new T.CylinderGeometry(24, 40, 12, 36), alu); m.position.y = 17; c.position.y = 40; o.add(m, c); table.add(o); dyn.pegs.push(o); }
    dyn.swirl = new T.Group(); for (let i = 0; i < 4; i++) { const w = new T.Mesh(new T.RingGeometry(130 + i * 95, 142 + i * 95, 60, 1, i * 1.3, 4.2), new T.MeshBasicMaterial({ color: '#2f9fe0', transparent: true, opacity: .5, side: T.DoubleSide, depthWrite: false })); w.rotation.x = -Math.PI / 2; w.position.y = 1.2 + i * .1; dyn.swirl.add(w); } table.add(dyn.swirl);
    // Schläger
    sim.pl.forEach((p, i) => dyn.mallets.push(mallet(p, i)));
  }
  function mallet(p, i) {
    const g = new T.Group(), prof = [[0, 0], [.93, 0], [1, .06], [1, .2], [.95, .27], [.84, .28], [.7, .18], [.5, .17], [.42, .24], [.38, .45], [.37, .62], [.4, .72], [.36, .8], [.24, .85], [0, .86]].map(q => new T.Vector2(...q));
    const m = mesh(new T.LatheGeometry(prof, 56), new T.MeshPhysicalMaterial({ color: new T.Color(COL[i]).offsetHSL(0, .1, -.13), roughness: .28, clearcoat: 1, clearcoatRoughness: .08 })); g.add(m);
    const top = mesh(new T.CircleGeometry(.25, 32), new T.MeshStandardMaterial({ roughness: .5, map: tex(128, 128, c => { c.fillStyle = '#fbf7ea'; c.fillRect(0, 0, 128, 128); c.translate(64, 64); c.scale(40, 40); symbol(c, p.char); }) }), false); top.rotation.x = -Math.PI / 2; top.position.y = .875; g.add(top); g.top = top;
    const L = p.look.m, white = o => new T.MeshStandardMaterial({ color: '#fff', roughness: .35, ...o }), tor = (r, w, mat, a = 6.2832, rot = 0) => { const o = mesh(new T.TorusGeometry(r, w, 10, 48, a), mat); o.rotation.set(-Math.PI / 2, 0, rot); o.position.y = .27; return o; };
    g.deco = new T.Group(); g.add(g.deco);
    if (L === 1) g.deco.add(tor(.95, .03, white()), tor(.83, .03, white()));
    if (L === 2) for (let k = 0; k < 12; k++) { const s = mesh(new T.SphereGeometry(.07, 14, 10), white({ metalness: .3, roughness: .15 })); s.position.set(Math.cos(k * .5236) * .89, .29, Math.sin(k * .5236) * .89); g.deco.add(s); }
    if (L === 3) for (let k = 0; k < 10; k++) g.deco.add(tor(.9, .06, k % 2 ? white({ color: '#17191a' }) : white({ metalness: .8, roughness: .3 }), .5, k * .6283));
    if (L === 4) g.deco.add(tor(.89, .085, white({ color: '#ffc02e', metalness: 1, roughness: .18 })));
    if (L === 5) RAIN.forEach((c, k) => g.deco.add(tor(.89, .075, white({ color: c, emissive: c, emissiveIntensity: .5 }), 1.05, k * 1.0472)));
    g.halo = new T.Mesh(new T.RingGeometry(1.1, 1.3, 56), new T.MeshBasicMaterial({ color: '#fff', transparent: true, depthWrite: false })); g.halo.rotation.x = -Math.PI / 2; g.halo.position.y = .02; g.add(g.halo); table.add(g); return g;
  }
  function puck() {
    const g = new T.Group(), prof = [[0, 0], [.94, 0], [1, .05], [1, .24], [.94, .3], [.8, .3], [.76, .27], [0, .27]].map(q => new T.Vector2(...q)), mat = new T.MeshPhysicalMaterial({ color: '#c8161d', roughness: .24, clearcoat: 1, clearcoatRoughness: .06, emissive: '#ff5a10', emissiveIntensity: 0, transparent: true });
    g.add(mesh(new T.LatheGeometry(prof, 48), mat)); const mark = new T.Mesh(new T.RingGeometry(.42, .55, 32, 1, 0, 4.6), new T.MeshBasicMaterial({ color: '#fff', transparent: true })); mark.rotation.x = -Math.PI / 2; mark.position.y = .285; g.add(mark); g.mat = mat; g.mark = mark; table.add(g); return g;
  }

  // Kamera: so nah wie möglich, aber der ganze Tisch bleibt im Bild
  function frame(sim, me, menu) {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2) * hd, key = [w, h, d, sim.n, sim.size, me, menu].join(); if (key === state.view) return; state.view = key;
    R.setPixelRatio(d); R.setSize(w, h, false); const od = Math.min(devicePixelRatio || 1, 2); over.width = w * od; over.height = h * od; state.od = od;
    V.rot = -me * 2 * Math.PI / sim.n; world.rotation.y = -V.rot; const c = Math.cos(V.rot), s = Math.sin(V.rot);
    const top = menu ? 0 : 58, H = menu ? Math.max(200, document.querySelector('#home>div').getBoundingClientRect().top) : h - top - 6, tilt = w / H < .9 ? 1.16 : 1.0;
    const pts = sim.arena.pts.flatMap(p => { const f = 1 + (RAIL + 60) / Math.hypot(p.x, p.y), x = (p.x * c - p.y * s) * f, z = (p.x * s + p.y * c) * f; return [new T.Vector3(x, TOP, z), new T.Vector3(x, -60, z)]; });
    cam.clearViewOffset(); cam.aspect = w / h; let lo = 600, hi = 9000, box;
    const probe = dist => { cam.position.set(0, Math.sin(tilt) * dist, Math.cos(tilt) * dist); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix(); const q = pts.map(p => p.clone().project(cam)), X = q.map(p => (p.x + 1) / 2 * w), Y = q.map(p => (1 - p.y) / 2 * h); return box = { x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) }; };
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, b = probe(m); if (b.x1 - b.x0 > w - 8 || b.y1 - b.y0 > H - 8 || b.y1 - b.y0 < 0) lo = m; else hi = m; }
    probe(hi); state.off = [(box.x0 + box.x1) / 2 - w / 2, (box.y0 + box.y1) / 2 - (top + H / 2)]; cam.setViewOffset(w, h, state.off[0], state.off[1], w, h); cam.updateProjectionMatrix();
  }
  const ndc = new Float32Array(2);
  function toWorld(x, y) {
    if (!state.view) return { x: 0, y: 0 }; const v = new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), o = new T.Vector3(); ray.setFromCamera(v, cam); if (!ray.ray.intersectPlane(plane, o)) return { x: 0, y: -1400 };
    const c = Math.cos(-V.rot), s = Math.sin(-V.rot); return { x: o.x * c - o.z * s, y: o.x * s + o.z * c };
  }
  function px(x, y, h = 0) { const v = new T.Vector3(x, h, y).applyMatrix4(world.matrixWorld).project(cam); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }

  function draw(sim, me, dt, menu) {
    // Zu langsam? Dann schrittweise mit weniger Pixeln rechnen
    if (dt > .026 && !document.hidden) { if (++slow > 45 && hd > .5) { hd -= .15; slow = 0; } } else slow = Math.max(0, slow - .5);
    const key = [sim.n, sim.size, sim.lives, sim.opts.map].join() + sim.pl.map(p => p.char + '' + p.look.m).join(); if (state.key !== key) { build(sim); state.key = key; state.alive = sim.pl.map(p => +p.alive).join(); if (state.alive.includes('0')) reskin(sim); } state.sim = sim;
    const alive = sim.pl.map(p => +p.alive).join(); if (alive !== state.alive) { state.alive = alive; reskin(sim); }
    frame(sim, me, menu); world.updateMatrixWorld();
    const ease = Math.exp(-14 * dt), now = sim.t, cold = sim.pl.some(p => p.alive && p.c.id === 'frost' && p.act > 0), ghost = sim.fx('geist') ? .04 + .96 * Math.max(0, Math.sin(now * 3.2)) : 1;
    V.shake *= Math.exp(-9 * dt); const sh = calm || menu ? 0 : V.shake * .6; cam.setViewOffset(innerWidth, innerHeight, state.off[0] + (Math.random() - .5) * sh, state.off[1] + (Math.random() - .5) * sh, innerWidth, innerHeight);
    dyn.ice.color.set(sim.fx('eis') || cold ? '#b9e4ff' : '#fff'); dyn.ice.roughness = sim.fx('eis') ? .06 : .32;
    dyn.swirl.visible = sim.fx('strudel'); dyn.swirl.children.forEach((o, i) => o.rotation.z = -now * (3 - i * .4));
    const pegs = sim.bumpers(); dyn.pegs.forEach((o, i) => { o.visible = !!pegs[i]; if (pegs[i]) o.position.set(pegs[i].x, 0, pegs[i].y); });
    // Tore
    dyn.goals.forEach((g, i) => {
      const on = sim.pl[i].alive, h = on ? sim.goalHalf(i) : 0, e = g.e, L = e.len / 2; g.slot.visible = on;
      if (Math.abs(h - g.h) > .4) { g.h = h; g.sides.forEach((s, k) => { const d = k ? 1 : -1, inner = [at(e, d * h, 0), k ? g.inP[g.n] : g.inP[g.i], k ? g.outP[g.n] : g.outP[g.i], at(e, d * h, RAIL)]; prism(s.rail.geometry, inner, 0, TOP); prism(s.led.geometry, [at(e, d * h, 0), at(e, d * L, 0), at(e, d * L, 8), at(e, d * h, 8)], TOP, TOP + 2.5); const q = at(e, d * h, 6); s.post.position.x = q.x; s.post.position.z = q.y; s.post.visible = on; }); }
      const f = V.flash.find(f => f.i === i); g.sides.forEach(s => s.led.material.emissiveIntensity = on ? .5 + (f ? f.l * 3 : 0) : .03);
      dyn.lamps[i].forEach((o, k) => { const lit = k < sim.pl[i].lives; o.material.emissiveIntensity = lit ? .75 : 0; o.material.color.set(lit ? COL[i] : '#1a2224'); o.visible = lit || k < sim.lives; });
    });
    V.flash = V.flash.filter(f => (f.l -= dt * 1.4) > 0);
    // Schläger
    sim.pl.forEach((p, i) => {
      const g = dyn.mallets[i]; g.visible = p.alive; if (!p.alive) return; p.ox = (p.ox || 0) * ease; p.oy = (p.oy || 0) * ease; g.position.set(p.x + p.ox, 1, p.y + p.oy); g.scale.setScalar(p.r); g.top.rotation.z = V.rot; if (p.look.m === 5) g.deco.rotation.y = calm ? 0 : TT();
      const act = p.act > 0, hot = act && (p.char === 1 || p.char === 2 || p.char === 6), blue = act && p.char === 0; g.halo.visible = act || p.cd <= 0; g.halo.material.color.set(hot ? '#ff6a10' : blue ? '#38c8ff' : act ? '#ffffff' : COL[i]); g.halo.scale.setScalar(act && p.char === 5 ? 1 + (TT() * 1.6 % 1) * 2.2 : 1); g.halo.material.opacity = act ? .75 + .25 * Math.sin(TT() * 14) : .4;
    });
    // Pucks und Spuren
    while (dyn.pucks.length < sim.pucks.length) dyn.pucks.push(puck()); let n = 0, burning = null; const M = new T.Matrix4(), C = new T.Color();
    dyn.pucks.forEach((g, i) => {
      const q = sim.pucks[i]; g.visible = !!q; if (!q) return; q.ox = (q.ox || 0) * ease; q.oy = (q.oy || 0) * ease; const x = q.x + q.ox, y = q.y + q.oy, hot = q.fire > 0, zap = q.zap > 0; if (hot || zap) burning = { x, y, zap };
      g.position.set(x, 1.5, y); g.rotation.y = -q.a; g.scale.setScalar(q.r); g.mat.opacity = ghost; g.mark.material.opacity = ghost; g.children[0].castShadow = ghost > .4; g.mat.emissive.set(zap ? '#2fb8ff' : '#ff5a10'); g.mat.emissiveIntensity = hot ? 2.4 : zap ? 1.5 : 0; g.mat.color.set(cold ? '#7fc6ee' : PUCKCOL[sim.opts.puck || 0]);
      q.trail = q.trail || []; q.trail.push(x, y); if (q.trail.length > 40) q.trail.splice(0, 2); const t = q.trail, st = hot ? 9 : zap ? 8 : sim.pl[q.last]?.look.t || 0, c = q.last >= 0 ? q.last : 5, v = Math.hypot(q.vx, q.vy);
      if (ghost > .5 && v > 250) trailParts(q, x, y, c, st);
      if (v > 350 && ghost > .3) for (let k = 2; k < t.length - 4 && n < MAXT; k += 2) { const f = k / t.length, r = q.r * .85 * f; M.makeScale(r, 1, r); M.setPosition(t[k], .8 + f * .3, t[k + 1]); trails.setMatrixAt(n, M); C.set(hot ? '#ff7a1a' : zap ? '#5fd4ff' : st === 3 ? RAIN[(k >> 1) % 6] : COL[c] || '#8fb6c4'); trails.setColorAt(n++, C); }
    });
    trails.count = n; trails.instanceMatrix.needsUpdate = true; if (trails.instanceColor) trails.instanceColor.needsUpdate = true;
    fire.intensity = burning ? 900 : 0; if (burning) fire.color.set(burning.zap ? '#38b8ff' : '#ff7a1a'); if (burning) fire.position.set(burning.x, 60, burning.y);
    // Funken mit Schwerkraft
    V.later = V.later.filter(w => { if ((w.t -= dt) > 0) return true; burst(w.x, w.y, w.c, 34, 700); return false; });
    const P = points.geometry.getAttribute('position'), K = points.geometry.getAttribute('color'); let m = 0;
    V.parts = V.parts.filter(p => { if ((p.l -= dt * 1.7) <= 0) return false; if (p.h === undefined) { p.h = 14; p.vh = Math.random() * Math.min(500, 60 + Math.hypot(p.vx, p.vy) * .7); } p.vh -= 1100 * dt; p.h += p.vh * dt; if (p.h < 5) { p.h = 5; p.vh *= -.45; } const f = Math.exp(-2.2 * dt); p.vx *= f; p.vy *= f; p.x += p.vx * dt; p.y += p.vy * dt; if (m < MAXP) { P.setXYZ(m, p.x, p.h, p.y); C.set(p.c).multiplyScalar(.95); K.setXYZ(m++, C.r, C.g, C.b); } return true; });
    points.geometry.setDrawRange(0, m); P.needsUpdate = K.needsUpdate = true;
    R.render(S, cam); if (sh) { cam.setViewOffset(innerWidth, innerHeight, state.off[0], state.off[1], innerWidth, innerHeight); }   // Maus trifft auch beim Wackeln genau
    overlay(sim, me, dt, menu);
  }
  function reskin(sim) { dyn.ice.map.dispose(); dyn.ice.map = surface(sim).t; dyn.ice.needsUpdate = true; }

  // Schrift liegt flach über dem Bild
  function overlay(sim, me, dt, menu) {
    const g = over.getContext('2d'); g.setTransform(state.od, 0, 0, state.od, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); if (menu) { V.pop = []; V.waves = []; V.floats = []; return; }
    const a = px(-300, 0), b = px(300, 0), u = Math.hypot(b.x - a.x, b.y - a.y) / 600, write = (s, p, size, col) => { g.font = `italic 800 ${size}px Exo,system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = Math.max(3, size * .16); g.strokeStyle = '#06262bcc'; g.strokeText(s, p.x, p.y); g.fillStyle = col; g.fillText(s, p.x, p.y); };
    sim.pl.forEach((p, i) => { const e = sim.arena.sides[i], q = at(e, 0, RAIL + 24); if (p.alive) write(p.name, px(q.x, q.y, TOP), Math.max(11, 30 * u), COL[i]); });
    V.waves = V.waves.filter(w => { w.l -= dt * 1.3; if (w.l <= 0) return false; if (w.l < 1) { g.globalAlpha = w.l * .8; g.strokeStyle = '#fff'; g.lineWidth = 22 * w.l * u; g.beginPath(); for (let k = 0; k <= 40; k++) { const q = px(w.x + Math.cos(k * .15708) * (1 - w.l) * 750, w.y + Math.sin(k * .15708) * (1 - w.l) * 750, 4); k ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y); } g.stroke(); g.globalAlpha = 1; } return true; });
    const mid = px(0, 0), z = sim.size * u;
    if (sim.evt?.w > 0) { write(EVENTS[sim.evt.i].name, mid, 74 * z, '#fff'); write('in ' + Math.ceil(sim.evt.w), { x: mid.x, y: mid.y + 74 * z }, 58 * z, '#ffd93b'); }
    V.pop = V.pop.filter(p => { if ((p.l -= dt) <= 0) return false; g.globalAlpha = Math.min(1, p.l * 2); write(p.s, { x: mid.x, y: mid.y - (130 + (1.4 - p.l) * 60) * z }, popSize(p) * z, '#ffd93b'); g.globalAlpha = 1; return true; });
    if (sim.phase === 'count') write(String(Math.max(1, Math.ceil(sim.count))), mid, (150 + 90 * (sim.count % 1)) * z, '#fff');
    V.floats = V.floats.filter(f => { if ((f.l -= dt) <= 0) return false; const q = px(f.x, f.y, 30); g.globalAlpha = Math.min(1, f.l * 2); write(f.s, { x: q.x, y: q.y - (30 + (1.1 - f.l) * 90) * u }, Math.max(16, 44 * z), f.c); g.globalAlpha = 1; return true; });
  }
  return { load, draw, toWorld, px, info: () => ({ hd, calls: R?.info.render.calls, tris: R?.info.render.triangles }) };
})();
