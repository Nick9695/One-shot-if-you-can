'use strict';
// Rules, turns, weapons, the container drop, computer players, cameras and screens.
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), dirOf = y => V3(Math.sin(y), 0, Math.cos(y)), TAU = Math.PI * 2;
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const pick = a => a[Math.floor(rng() * a.length)], esc = s => String(s).replace(/</g, '&lt;');

const WEAPONS = {
  thumper: { name: 'Thumper', line: 'Plain shell. Never runs out.', c: 0xffb050, ic: '<path d="M5 25 17 13M13 9l8 8 6-13z"/>' },
  trident: { name: 'Trident Rain', line: 'Splits into five at the top of its arc.', c: 0xffe070, ic: '<path d="M15 4v7M15 11 5 22M15 11l-5 14M15 11v15M15 11l5 14M15 11l10 11"/>' },
  mole: { name: 'Mole Charge', line: 'Burrows in, then blows a deep pit.', c: 0xd08a50, ic: '<path d="M3 12h8M19 12h8M11 12l4 13 4-13M15 3v9"/>' },
  rampart: { name: 'Rampart', line: 'Raises a hill where it lands.', c: 0xb9d070, build: 1, ic: '<path d="M2 25h26M4 25c5 0 6-14 11-14s6 14 11 14M15 8V2M12 5l3-3 3 3"/>' },
  palisade: { name: 'Palisade', line: 'Throws up a long earth wall across its path.', c: 0xb9d070, build: 1, ic: '<path d="M2 25V11h5V7h5v4h6V7h5v4h5v14zM2 18h26"/>' },
  ember: { name: 'Ember Sack', line: 'Scatters fires that burn for turns. Rain shortens them.', c: 0xff6a2a, ic: '<path d="M15 27c-6 0-9-4-8-9 1-4 5-5 5-13 5 3 5 7 5 9 1-1 2-2 2-4 3 3 5 6 4 10-1 5-4 7-8 7z"/>' },
  pebble: { name: 'Pebblejack', line: 'Bounces three times, bursting on each.', c: 0x9fd8ff, ic: '<path d="M2 22c3-14 9-14 11 0 2-10 7-10 9 0 1-6 4-6 6 0M2 26h26"/>' },
  caller: { name: 'Storm Caller', line: 'Calls lightning. One extra bolt in a thunderstorm.', c: 0xc4d2ff, ic: '<path d="M17 2 7 17h7l-3 11 12-16h-7z"/>' },
  drum: { name: 'Shockdrum', line: 'Little damage, enormous shove.', c: 0xe0a0ff, ic: '<path d="M11 15h8M15 11v8M5 8c-4 5-4 9 0 14M25 8c4 5 4 9 0 14"/>' },
  lode: { name: 'Lodestone', line: 'Bends toward a tank on the way down.', c: 0xff8080, ic: '<path d="M6 4v12a9 9 0 0 0 18 0V4h-6v12a3 3 0 0 1-6 0V4zM6 9h6M18 9h6"/>' },
  umbrella: { name: 'Tin Umbrella', line: 'Shield yourself instead of shooting.', c: 0x90e0c0, self: 1, ic: '<path d="M3 16a12 12 0 0 1 24 0zM15 16v8a3 3 0 0 1-6 0M15 4V2"/>' },
  regret: { name: 'Big Regret', line: 'One enormous bang. Stand well back.', c: 0xffd050, ic: '<path d="M10 27h10M13 27c1-5-1-8-1-10M17 27c-1-5 1-8 1-10M6 17a5 5 0 0 1 1-9 8 8 0 0 1 16 0 5 5 0 0 1 1 9z"/>' },
  ...ARSENAL,
};
const SPECIALS = Object.keys(WEAPONS).slice(1), PICKS = 7, icon = k => `<svg class="ic" viewBox="0 0 30 30">${WEAPONS[k].ic}</svg>`;
const MODES = { cpu: ['1 vs computer', 'You against one rival'], duel: ['1 vs 1', 'Two players, one keyboard'], team: ['4 vs 4', 'Wreck them or take their flag'], royale: ['Battle royale', 'Eight tanks, closing storm'] };
const COLORS = [0xc33f2b, 0x2d6fc0, 0xd49a22, 0x4d9a4a, 0x8a55b8, 0x2aa59a, 0xd9722a, 0xc9c4b6], HEX = c => '#' + new THREE.Color(c).getHexString();

// ---- Saved between matches: driver experience and the last setup --------------------------------
let mastery = {}, setup = { mode: 'cpu', goal: 'wreck', map: 'random', level: 4, humans: 1, picks: [] };
try { mastery = JSON.parse(localStorage.getItem('oneshot_mastery') || localStorage.getItem('mudfall_mastery')) || {}; setup = { ...setup, ...JSON.parse(localStorage.getItem('oneshot_setup') || localStorage.getItem('mudfall_setup')) }; } catch (e) { /* storage off: play without it */ }
if (!MAPS[setup.map]) setup.map = 'random';
const save = () => { try { localStorage.setItem('oneshot_mastery', JSON.stringify(mastery)); localStorage.setItem('oneshot_setup', JSON.stringify(setup)); } catch (e) { /* same */ } };
const xpOf = (d, t) => (mastery[d] && mastery[d][t]) || 0, levelOf = xp => { let n = 0; while (n < 5 && xp >= (n + 1) * (n + 2) / 2 * tune.xp_level) n++; return n; };
const humansIn = () => setup.mode === 'cpu' ? 1 : setup.mode === 'duel' ? 2 : clamp(setup.humans, 1, 8);
const newPick = i => ({ driver: Object.keys(DRIVERS)[i % 4], tank: Object.keys(TANKS)[i % 4], weps: ['trident', 'mole', 'rampart', 'ember', 'lode', 'march', 'piano'] });

// ---- Stage ---------------------------------------------------------------------------------------
let renderer, world, cam, sun, hemi, zoneWall, strikeMarks, dots, shotMark, aimMark, plane, scene, state, stageFig = null;
const look = { pos: V3(0, 40, 90), at: V3(), yaw: 0, pitch: 0.36, dist: 25, off: 0, view: 'tank', pan: V3(), shake: 0 };
function initStage() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !CHEAP && !(LITE && devicePixelRatio >= 2), powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = !CHEAP; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  world = new THREE.Scene(); world.fog = new THREE.FogExp2(FOG, 0.0032); cam = new THREE.PerspectiveCamera(50, 1, 0.3, 1500); buildSky(world);
  if (!CHEAP) { const pm = new THREE.PMREMGenerator(renderer); world.environment = pm.fromScene(world, 0, 1, 1000).texture; world.environmentIntensity = 0.55; }
  hemi = new THREE.HemisphereLight(0xb4c6d2, 0x4a3a2a, 1.5); sun = new THREE.DirectionalLight(0xffe6c4, 3.1); sun.position.set(70, 62, -48); sun.castShadow = true; sun.shadow.mapSize.setScalar(LITE ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 80, bottom: -80, near: 1, far: 260 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; world.add(hemi, sun);
  terrain.init(world, CHEAP); fx.init(world, CHEAP);
  dots = new THREE.InstancedMesh(ball(0.16, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8, fog: false }), 120); dots.frustumCulled = false; world.add(dots);
  zoneWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 60, 96, 1, true), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 u;${FBM}void main(){float a=fb(vec2(u.x*40.+t*6.,u.y*4.-t));gl_FragColor=vec4(.75,.62,1.,(1.-u.y)*(.12+a*.5));}` })); zoneWall.position.y = 18; world.add(zoneWall);
  const ringM = c => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthTest: false, fog: false }); for (const [r, w] of [[3.4, 0.11], [2.2, 0.06]]) { const o = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 40).rotateX(Math.PI / 2), m); o.renderOrder = 4; g.add(o); } for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(box(0.14, 0.1, 1.4), m); o.position.set(Math.sin(i * 1.571) * 3.6, 0, Math.cos(i * 1.571) * 3.6); o.rotation.y = i * 1.571; o.renderOrder = 4; g.add(o); } g.visible = false; world.add(g); return g; };
  strikeMarks = [0, 1, 2].map(() => ringM(0xbfd0ff)); shotMark = ringM(0xffb347); aimMark = buildAim(); world.add(aimMark); plane = buildPlane(); plane.visible = false; world.add(plane);
  const size = window.resizeView = () => { renderer.setPixelRatio(CHEAP ? 0.5 : Math.min(devicePixelRatio || 1, LITE ? 1.5 : 2) * (window.viewScale || 1)); renderer.setSize(innerWidth, innerHeight); cam.fov = TOUCH && Math.min(innerWidth, innerHeight) <= 540 && innerWidth > innerHeight ? 64 : 50; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); fx.fire.u.k.value = fx.smoke.u.k.value = renderer.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360); };
  addEventListener('resize', size); size();
  const touches = new Map(); let pinch = 0, moved = 0; // one finger or the mouse orbits; two fingers pan and pinch to zoom
  const panBy = (dx, dy) => { const f = dirOf(look.yaw), k = look.dist * 0.0016; look.pan.addScaledVector(f, dy * k); look.pan.add(V3(f.z, 0, -f.x).multiplyScalar(dx * k)); look.pan.clampLength(0, 90); }, spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('pointerdown', e => { if (!touches.size) moved = 0; touches.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }); if (touches.size === 2) { pinch = spread(); moved = 99; } try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* the finger already left */ } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (!touches.delete(e.pointerId)) return; pinch = 0; if (n === 'pointerup' && TOUCH && !touches.size && moved < 12 && canSkip()) hit.add('Space'); });
  canvas.addEventListener('pointermove', e => { const d = touches.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (touches.size === 2) { const w = spread(); if (pinch > 0 && w > 0) look.dist = clamp(look.dist * pinch / w, 9, 150); pinch = w; panBy(dx / 2, dy / 2); } else if (touches.size === 1) { if (d.pan) panBy(dx, dy); else { look.off -= dx * 0.006; look.pitch = clamp(look.pitch + dy * 0.005, 0.06, 1.45); } } });
  canvas.addEventListener('wheel', e => { e.preventDefault(); look.dist = clamp(look.dist * (1 + Math.sign(e.deltaY) * 0.1), 9, 150); }, { passive: false });
}
function boot(name) { initStage(); scene = scenes[name] ? name : 'title'; if (scene === 'play' || scene === 'over' || scene === 'results' || scene === 'pause') { newMatch(); if (scene === 'play') { /* dropped straight in */ } else scene = 'title'; } if (scene === 'title' || scene === 'loadout') toTitle(); if (scene === 'figures') toFigures(); }

function clearMatch() {
  if (state) { for (const t of state.tanks || []) dropProp(t.esc); for (const m of state.mines || []) world.remove(m.g); for (const t of state.tanks || []) world.remove(t.model.root, t.drv.g, t.bike); for (const c of state.crates || []) world.remove(c.g); for (const o of [...(state.shells || []), ...(state.debris || [])]) world.remove(o.m); for (const f of state.flags || []) world.remove(f.g, f.base); }
  if (stageFig) { world.remove(stageFig); stageFig = null; } fx.clear(); plane.visible = zoneWall.visible = shotMark.visible = aimMark.visible = false; for (const m of strikeMarks) m.visible = false; if (funnel) funnel.visible = false; dots.count = 0; tagsEl.innerHTML = ''; tagEls.clear();
}
const freshSeed = () => { seed = Number(params.get('seed')) || (window.GAME_CLOCK || CHEAP || params.get('manual') === '1' ? CONFIG.seed : (Date.now() ^ (performance.now() * 1000)) | 0); };
function setGround(big) { terrain.alloc(big ? 264 : 176, big ? 192 : 128); const k = mapScale(), c = sun.shadow.camera; Object.assign(c, { left: -95 * k, right: 95 * k, top: 80 * k, bottom: -80 * k, near: 1, far: 160 + 100 * k }); c.updateProjectionMatrix(); sun.position.set(70, 62, -48).multiplyScalar(k); }
function toTitle() { clearMatch(); freshSeed(); setGround(false); const map = setup.map === 'random' ? 'moor' : setup.map; terrain.generate(rng() * 1e6, map, true); terrain.pad(0, 0, 9, 40); terrain.burn.fill(0); terrain.H0.set(terrain.H); terrain.refresh(); terrain.scatter(); state = { t: 0, tanks: [], crates: [], shells: [], debris: [], wind: { x: 5, z: 3 }, rain: 0, wx: MAPS[map].wx[0] }; scene = 'title'; showStage({ driver: 'pip', tank: 'bulwark' }, COLORS[0]); ui(); }
function showStage(p, color) {
  if (stageFig) world.remove(stageFig); stageFig = new THREE.Group(); const t = buildTank(p.tank, color), d = buildDriver(p.driver); t.gun.rotation.x = -0.35; t.turret.rotation.y = 0.25; stageFig.add(t.root); d.g.position.set(-1.9, 0, 4.1); d.g.rotation.y = 0.3; d.g.scale.setScalar(1.5); stageFig.add(d.g); stageFig.userData = { t, d };
  const n = terrain.normal(0, 0); stageFig.position.set(0, terrain.height(0, 0) + 0.1, 0); stageFig.quaternion.setFromUnitVectors(V3(0, 1, 0), n); world.add(stageFig);
}
function toFigures() {
  clearMatch(); setGround(false); terrain.generate(5); terrain.pad(0, 0, 9, 46); state = { t: 0, tanks: [], crates: [], shells: [], debris: [], wind: { x: 2, z: 1 }, rain: 0, wx: 'clear', labels: [] }; const g = stageFig = new THREE.Group(); world.add(g);
  Object.keys(TANKS).forEach((k, i) => { const t = buildTank(k, COLORS[i]); t.root.position.set(-13.5 + i * 9, 9, 0); t.root.rotation.y = 0.75; g.add(t.root); state.labels.push([TANKS[k].name, t.root.position.clone().add(V3(0, -1, 3.4))]); });
  Object.keys(DRIVERS).forEach((k, i) => { const d = buildDriver(k); d.g.position.set(-6 + i * 4, 9, 7.5); d.g.rotation.y = 0.2; poseDriver(d, 'idle', i); g.add(d.g); state.labels.push([DRIVERS[k].name, d.g.position.clone().add(V3(0, -0.5, 1))]); });
}

// ---- A match ------------------------------------------------------------------------------------
const fewerShadows = o => o.traverse(m => { if (!m.isMesh) return; const G = m.geometry; if (!G.boundingSphere) G.computeBoundingSphere(); if (G.boundingSphere.radius < 0.62) m.castShadow = false; }); // rivets and bolts: too small to see, slow to draw
const roomy = (x, z) => { for (let i = 0; i < 9; i++) { const a = i * 0.785, r = i ? 16 : 0; if (terrain.thick(x + Math.sin(a) * r, z + Math.cos(a) * r) < 5) return false; } return true; }; // safe to land a container here and roll out of it
function newMatch() {
  const H = humansIn(), n = setup.mode === 'team' || setup.mode === 'royale' ? 8 : 2; while (setup.picks.length < H) setup.picks.push(newPick(setup.picks.length)); fillPicks();
  clearMatch(); freshSeed(); const ground = rng() * 1e6, map = setup.map === 'random' ? pick(Object.keys(MAPS)) : setup.map; setGround(n === 8); terrain.generate(ground, map); const K = mapScale();
  state = { t: 0, t0: seed % 1e6 * 10, mode: setup.mode, level: setup.level, phase: 'drop', pt: 0, round: 1, turn: -1, order: [], tanks: [], crates: [], shells: [], debris: [], fires: [], jobs: [], pools: {}, wind: { x: 0, z: 0 }, rain: 0, map, wx: '', wxLeft: 0, gust: 0, gv: { x: 0, z: 0 }, twister: null, jar: 0, mines: [], strikes: [], party: null, zone: setup.mode === 'royale' ? 74 * K : 0, hold: 0, cine: null, slow: 1, skip: false, winner: null, gained: '', flags: null, note: null, flagWin: false };
  const cpuW = () => { const a = ['trident', 'mole', 'ember', 'pebble', 'caller', 'drum', 'lode', 'umbrella', 'regret', 'pin', 'march', 'mail', 'toot', 'piano', 'plug', 'cold', 'tea', 'hive', 'grumble', 'thief', 'popper', 'jar'], o = []; while (o.length < PICKS) { const w = pick(a); if (!o.includes(w)) o.push(w); } return o; };
  for (let i = 0; i < n; i++) {
    const human = i < H, p = human ? setup.picks[i] : { driver: pick(Object.keys(DRIVERS)), tank: pick(Object.keys(TANKS)), weps: cpuW() }, team = setup.mode === 'team' ? i % 2 : i, color = setup.mode === 'team' ? COLORS[team] : COLORS[i], T = TANKS[p.tank], lv = human ? levelOf(xpOf(p.driver, p.tank)) : 0;
    let sx, sz; if (n === 2) { sx = (i ? 1 : -1) * lerp(32, 46, rng()); sz = lerp(-16, 16, rng()); } else if (setup.mode === 'team') { const k = i >> 1; sx = (team ? 1 : -1) * lerp(26, 48, rng()); sz = -30 + k * 20 + lerp(-3, 3, rng()); } else { const a = i / 8 * TAU + 0.3; sx = Math.cos(a) * 46; sz = Math.sin(a) * 31; } if (n === 8) { sx *= K; sz *= K; } for (let q = 0; q < 90 && !roomy(sx, sz); q++) { sx = lerp(sx, Math.sign(sx) * 44 * K, 0.08) + lerp(-2, 2, rng()); sz = sz * 0.94 + lerp(-2, 2, rng()); }
    const t = { i, human, team, color, driver: p.driver, kind: p.tank, T, lv, name: human ? (H > 1 ? `P${i + 1} ` : '') + DRIVERS[p.driver].name.split(' ')[0] : DRIVERS[p.driver].name.split(' ')[0] + ' CPU' + (n > 2 ? ' ' + (i + 1) : ''), pos: V3(sx, tune.drop_height, sz), vy: 0, kv: V3(), hull: 0, yaw: 0, pitch: 0.8, power: 60, slot: 'thumper', shield: 0, alive: true, dealt: 0, hits: 0, fuel: 0, model: buildTank(p.tank, color), drv: buildDriver(p.driver), bike: buildBike(shade(color, 1.2)), learn: {} };
    t.max = t.hp = T.hp + lv * tune.mastery_hp; if (setup.mode === 'team') { if (!state.pools[team]) { state.pools[team] = { thumper: 999 }; for (const w of p.weps) state.pools[team][w] = tune[w + '_ammo'] * 3; } t.ammo = state.pools[team]; } else { t.ammo = { thumper: 999 }; for (const w of p.weps) t.ammo[w] = tune[w + '_ammo']; }
    const c = buildCrate(color); c.hp = tune.crate_hp; c.t = t; c.yaw = Math.atan2(-sx, -sz); c.spin = (rng() < 0.5 ? -1 : 1) * lerp(1.1, 2, rng()); c.vx = c.vz = 0; c.wait = 0.9 + (n > 2 ? i * 0.12 : i * 0.35); c.stage = 'fall'; c.st = 0; c.pos = t.pos; c.g.position.copy(t.pos); t.crate = c; state.crates.push(c); world.add(c.g, t.model.root, t.drv.g, t.bike); t.model.root.visible = false; t.model.root.scale.setScalar(0.82); state.tanks.push(t); if (n > 2 || LITE) [c.g, t.model.root, t.bike].forEach(fewerShadows);
  }
  state.order = state.tanks.map(t => t.i); weather(true); plane.visible = true; look.view = 'tank'; look.pitch = 0.42; look.dist = 22; look.off = 0; look.pan.set(0, 0, 0); save(); scene = 'play'; ui();
}
const cur = () => state.tanks[state.turn], foes = t => state.tanks.filter(o => o.alive && o.team !== t.team), weaponsOf = t => Object.keys(t.ammo).filter(k => t.ammo[k] > 0);
const after = (s, fn) => state.jobs.push({ t: s, fn });
function lateNote() { if (state.mode === 'team' && !state.flags && !state.frayed && state.round > tune.late_round) { state.frayed = true; say('Tempers are fraying: hits hurt more each round', '#ffb347', 3.5); } }
function weather(first) { // a new kind of weather every few turns, picked from the ones this map gets
  const s = state; let turned = first; if (first || --s.wxLeft < 0) { const L = MAPS[s.map].wx; let k; do k = pick(L); while (k === s.wx); s.wx = k; s.wxLeft = s.tanks.length > 2 ? 4 + Math.floor(rng() * 4) : 2 + Math.floor(rng() * 3); turned = true; if (!first) { say(WX[k].name, '#e8eef2'); if (WX[k].dark > 0.7) sfx.thunder(); } }
  const W = WX[s.wx], a = turned ? rng() * TAU : Math.atan2(s.wind.x, s.wind.z) + (rng() - 0.5) * 1.1, w = lerp(W.wind[0], W.wind[1], rng()); s.wind = { x: Math.sin(a) * w, z: Math.cos(a) * w, v: w }; s.rain = W.rain; s.gust = W.gust * w * tune.gust_power;
  if (s.jar > 0) s.jar--; if (W.twist || s.jar > 0) { const K = mapScale(), q = V3(lerp(-50, 50, rng()) * K, 0, lerp(-34, 34, rng()) * K); if (!s.twister) s.twister = { x: q.x, z: q.z }; s.twister.tx = lerp(s.twister.x, q.x, 0.45); s.twister.tz = lerp(s.twister.z, q.z, 0.45); } else s.twister = null;
}
const say = (text, c, t = 2.4) => { state.note = { text, t, c }; ui(); };
function nextTurn() {
  const s = state, n = s.tanks.length; let i = s.turn, wrapped = 0; const back = t => s.flags && s.round + wrapped - t.downAt >= tune.flag_respawn; do { i++; if (i >= n) { i = 0; wrapped++; } } while (!s.tanks[i].alive && !back(s.tanks[i]));
  if (wrapped && s.turn >= 0) { s.round += wrapped; if (s.flags && s.round > tune.flag_rounds) { s.round = tune.flag_rounds; return flagTime(); } s.fires = s.fires.filter(f => --f.turns > 0); if (s.zone) s.zone = Math.max(20, s.zone - tune.zone_shrink * mapScale()); }
  weather(false); lateNote(); s.turn = i; const t = cur(); if (!t.alive) dropBack(t); t.act = null; t.moved = 0; s.phase = 'aim'; s.pt = 0; s.left = tune.turn_time; s.shooter = null; t.fuel = (s.flags ? tune.flag_fuel * (s.flags.some(f => f.by === t) ? tune.flag_carry : 1) : s.mode === 'team' ? tune.team_move : tune.fuel) * (s.mode === 'team' ? Math.sqrt(t.T.fuel) : t.T.fuel) * (WX[s.wx].slow || 1); t.spare = t.fuel * lerp(0.4, 0, (s.level - 1) / 9); t.ai = t.go = null; t.legs = t.drove = 0; roamPlan(t); t.chill = t.frozen > 0; if (t.chill) { t.frozen--; t.fuel = 0; } if (t.stung > 0) { t.stung--; hurt(t, tune.hive_sting, t.stungBy, 'bees'); } if (s.twister && flat(s.twister, t.pos) < 7) { t.vy = 11; t.pos.y += 0.1; t.kv.add(V3(t.pos.x - s.twister.x, 0, t.pos.z - s.twister.z).normalize().multiplyScalar(13)); floatNum(t.pos, 'whoosh', '#dfe8ee'); } if (!t.ammo[t.slot]) t.slot = 'thumper'; look.view = 'tank'; look.off = 0; look.pan.set(0, 0, 0); look.pitch = 0.42; look.dist = 22;
  if (s.zone && Math.hypot(t.pos.x, t.pos.z) > s.zone) hurt(t, tune.zone_damage, null, 'storm'); for (const f of s.fires) if (Math.hypot(f.x - t.pos.x, f.z - t.pos.z) < 3.4) { hurt(t, tune.ember_dmg, s.tanks[f.by], 'fire'); break; }
  s.strikes = []; const K = mapScale(); for (let i = 0; i < (WX[s.wx].bolts || 0); i++) { const c = rng() < 0.6 ? pick(s.tanks.filter(o => o.alive)).pos : V3(lerp(-55, 55, rng()) * K, 0, lerp(-35, 35, rng()) * K), x = c.x + lerp(-9, 9, rng()), z = c.z + lerp(-9, 9, rng()); if (terrain.solid(x, z)) s.strikes.push({ x, z }); }
  if (s.cine || !t.alive) { s.phase = 'settle'; s.hold = 0; } ui();
}

// ---- Shooting -----------------------------------------------------------------------------------
const muzzle = (t, yaw = t.yaw, pitch = t.pitch) => V3(t.pos.x, t.pos.y + 2.2, t.pos.z).add(dirOf(yaw).multiplyScalar(Math.cos(pitch) * 3)).add(V3(0, Math.sin(pitch) * 3, 0));
const shotVel = (t, yaw = t.yaw, pitch = t.pitch, power = t.power) => dirOf(yaw).multiplyScalar(Math.cos(pitch)).setY(Math.sin(pitch)).multiplyScalar(Math.min(power, t.chill ? 60 : 100) / 100 * tune.shell_speed * t.T.speed);
function fly(p, v, dt, wx, wz, w) {
  if (w && WEAPONS[w].flat) { p.addScaledVector(v, dt * 1.2); return; } v.y -= tune.gravity * dt; v.x += wx * tune.wind_push * dt; v.z += wz * tune.wind_push * dt;
  const T = state.twister; if (T) { const x = p.x - T.x, z = p.z - T.z, d = Math.hypot(x, z); if (d < 16 && d > 0.1) { const k = (1 - d / 16) * tune.twister_pull * dt / d; v.x += (-z - x * 0.5) * k; v.z += (x - z * 0.5) * k; v.y += d * 0.3 * k; } } p.addScaledVector(v, dt);
}
function fire(t) {
  const w = t.slot, s = state; if (!(t.ammo[w] > 0)) return; if (t.ammo[w] < 900) t.ammo[w]--; events.push({ type: 'fire', by: t.i, w }); s.phase = 'shot'; s.hold = 0; s.pt = 0; s.last = null; { const a = rng() * TAU, m = rng() * s.gust * steady(t); s.gv = { x: Math.sin(a) * m, z: Math.cos(a) * m }; }
  if (WEAPONS[w].use) { WEAPONS[w].use(t); ui(); return; } if (WEAPONS[w].self) { t.shield = tune.umbrella_hp; sfx.clang(); fx.ring(t.pos.x, t.pos.y + 1, t.pos.z, 5, 0x90e0c0); ui(); return; }
  const p = muzzle(t), v = shotVel(t); if (WEAPONS[w].fan) for (const k of [-0.09, 0.09]) shell(p, shotVel(t, t.yaw + k), w, t, 1); shell(p, v, w, t); t.recoil = 1; sfx.fire(); look.shake = 0.35; const d = v.clone().normalize();
  for (let i = 0; i < 16; i++) fx.fire.add(p.x, p.y, p.z, d.x * vr(4, 20) + vr(-2, 2), d.y * vr(4, 20) + vr(-2, 2), d.z * vr(4, 20) + vr(-2, 2), vr(0.12, 0.35), 0.7, vr(1.4, 2.6), [1, 0.75, 0.35], 0.9, 0, 4, [0.8, 0.2, 0.03]); for (let i = 0; i < 14; i++) fx.smoke.add(p.x, p.y, p.z, d.x * vr(2, 9) + vr(-1, 1), d.y * vr(2, 9) + vr(-1, 1), d.z * vr(2, 9) + vr(-1, 1), vr(0.8, 2), 0.8, vr(2, 4), [0.3, 0.3, 0.3], 0.55, -0.6, 1.5); fx.flash(p.x, p.y, p.z, 220, 0xffb060); ui();
}
function shell(p, v, w, t, sub = 0) {
  const m = new THREE.Group(), c = WEAPONS[w].c, k = w === 'regret' ? 1.9 : sub ? 0.6 : 1; add(m, cyl(0.2, 0.22, 0.75, 12), mat(0x7b6a45, 0.35, 0.7), 0, 0, 0, Math.PI / 2); add(m, new THREE.ConeGeometry(0.2, 0.45, 12), mat(c, 0.4, 0.3, { emissive: c, emissiveIntensity: 0.35 }), 0, 0, 0.6, Math.PI / 2); for (let i = 0; i < 4; i++) add(m, box(0.04, 0.3, 0.3), DARK(), Math.cos(i * 1.571) * 0.22, Math.sin(i * 1.571) * 0.22, -0.32, 0, 0, i * 1.571 - 1.571); m.scale.setScalar(k * 1.25); if (sub && WEAPONS[w].model) WEAPONS[w].model(m); m.position.copy(p); world.add(m);
  state.shells.push({ p: p.clone(), v: v.clone(), w, t, sub, age: 0, m, bounce: 0, dig: 0, fuse: 0 });
}
const steady = t => Math.max(0, 1 - t.lv * tune.mastery_steady); // a practised driver reads the gusts
function endShell(s) { s.dead = true; world.remove(s.m); }
const dmgOf = (t, base) => base * t.T.dmg * (1 + t.lv * tune.mastery_damage);
function blast(p, r, dmg, t, opt = {}) {
  const wet = lerp(1, tune.rain_crater, state.rain), R = r * (opt.dig || 1) * wet * (t ? t.T.dig : 1); fx.boom(p.x, p.y, p.z, r); sfx.boom(r); look.shake = Math.max(look.shake, r * 0.13); state.last = p.clone(); if (opt.crater !== false) terrain.crater(p.x, p.y, p.z, R);
  for (const o of state.tanks) if (o.alive) { const c = o.pos.clone(); c.y += 1.1; const d = Math.max(0, c.distanceTo(p) - 1.4); if (d < r * 1.25) { const k = 1 - d / (r * 1.25), a = dmgOf(t || o, dmg) * Math.min(1, k * 1.35); hurt(o, a, t, 'blast'); const push = (opt.push || dmg * 0.09) * k, q = V3(o.pos.x - p.x, 0, o.pos.z - p.z); if (q.lengthSq() < 0.05) q.set(rng() - 0.5, 0, rng() - 0.5); o.kv.add(q.normalize().multiplyScalar(push)); if (opt.push) o.vy = push * 0.45, o.pos.y += 0.1; } }
  for (const c of state.crates) if (!c.dead && c.pos.distanceTo(p) < r + 3.5) hitCrate(c, dmg);
}
function hitCrate(c, d) { if (c.stage !== 'done') return; c.hp -= d; if (c.hp > 0) return sfx.clang(); c.dead = true; world.remove(c.g); sfx.clang(); c.g.updateMatrixWorld(true); for (const p of c.parts) scrap(p, V3(vr(-7, 7), vr(6, 14), vr(-7, 7))); fx.boom(c.pos.x, c.pos.y + 1.5, c.pos.z, 4, false); }
function scrap(obj, v, hot) { world.attach(obj); state.debris.push({ m: obj, v, w: V3(vr(-5, 5), vr(-5, 5), vr(-5, 5)), hot, t: 0, r: 0.4 }); }
function hurt(t, d, by, why) {
  if (!t.alive) return; if (state.flags && state.flags.some(f => f.by === t)) d *= tune.flag_guard; d = Math.round(d); if (d <= 0) return; if (t.shield > 0) { const a = Math.min(t.shield, d); t.shield -= a; d -= a; sfx.clang(); if (d <= 0) return floatNum(t.pos, 'blocked', '#90e0c0'); }
  if (state.mode === 'team' && !state.flags) d = Math.round(d * (1 + tune.late_damage * Math.max(0, state.round - tune.late_round))); t.shaken = true; const real = Math.min(d, t.hp); t.hp -= real; floatNum(t.pos, '-' + d, why === 'fire' || why === 'bees' ? '#ff9a5a' : '#ffd9b0'); if (by && by.team !== t.team) { by.dealt += real; by.hits++; } events.push({ type: 'hurt', who: t.i, d, why }); if (t.hp <= 0) destroy(t, by); ui();
}
function destroy(t, by, fell) {
  t.alive = false; t.hp = 0; t.downAt = state.round; const { model: m, pos: p } = t; events.push({ type: 'destroyed', who: t.i }); state.cine = { t, at: p.clone(), s: 0, yaw: rng() * TAU, fell }; state.slow = 0.22; t.shield = 0;
  if (!fell) { m.root.updateMatrixWorld(true); fx.boom(p.x, p.y + 1.2, p.z, 7, false); sfx.boom(9); look.shake = 1.4; scrap(m.turret, V3(vr(-3, 3), 19, vr(-3, 3)), true); const parts = m.hull.children.filter(o => o.isMesh && !o.isInstancedMesh); for (let i = 1; i < parts.length; i += 2) scrap(parts[i], V3(vr(-9, 9), vr(5, 15), vr(-9, 9)), i % 3 === 0); m.hull.traverse(o => { if (o.isMesh) o.material = mat(0x1d1a18, 1, 0.1); }); terrain.crater(p.x, p.y + 1.5, p.z, 3); }
  world.add(t.drv.g); t.drv.g.visible = true; t.drv.g.rotation.set(0, t.hull, 0); t.esc = { s: 'air', t: 0, p: p.clone().add(V3(0, 2.5, 0)), v: V3(vr(-3, 3), fell ? 11 : 15, vr(-3, 3)).add(dirOf(t.hull).multiplyScalar(5)) }; sfx.yelp();
}
function land(s, n) { // a shell met the ground, a tank or a container
  const p = s.p, t = s.t, w = s.w, S = state;
  if (ARSENAL[w]) { if (!ARSENAL[w].land(s, p, t, n)) endShell(s); return; }
  if (w === 'thumper') blast(p, tune.thumper_r, tune.thumper_dmg, t); else if (w === 'trident') blast(p, tune.trident_r, tune.trident_dmg, t);
  else if (w === 'mole') { if (!s.dig) { s.dig = 0.42; s.v.normalize().multiplyScalar(7); fx.splash(p.x, p.y, p.z, 0.6); sfx.build(); return; } blast(p, tune.mole_r, tune.mole_dmg, t, { dig: 1.05 }); }
  else if (w === 'rampart' || w === 'palisade') { if (w === 'rampart') terrain.mound(p.x, p.z, tune.rampart_r, tune.rampart_h); else { const l = Math.hypot(s.v.x, s.v.z) || 1; terrain.wall(p.x, p.z, -s.v.z / l, s.v.x / l, tune.palisade_r, tune.palisade_h); } fx.splash(p.x, p.y + 2, p.z, 4); sfx.build(); look.shake = 0.6; S.last = p.clone(); }
  else if (w === 'ember') { blast(p, tune.ember_r, tune.ember_dmg, t, { dig: 0.6 }); for (let i = 0; i < 8; i++) { const a = i * 0.785 + rng(), r = i ? 2 + rng() * 5 : 0, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (terrain.solid(x, z)) S.fires.push({ x, z, by: t.i, turns: S.rain > 0.6 ? 2 : 3 }); } }
  else if (w === 'pebble') { blast(p, tune.pebble_r, tune.pebble_dmg, t, { dig: 0.7 }); if (++s.bounce < 3) { s.v.reflect(n).multiplyScalar(0.62); s.v.y = Math.max(s.v.y, 7); s.p.y += 0.8; s.safe = 0.12; return; } }
  else if (w === 'caller') { fx.ring(p.x, p.y, p.z, 8, 0xbfd0ff); S.last = p.clone(); const k = S.wx === 'storm' ? 4 : 3; for (let i = 0; i < k; i++) { const x = p.x + (i ? lerp(-4.5, 4.5, rng()) : 0), z = p.z + (i ? lerp(-4.5, 4.5, rng()) : 0); after(0.6 + i * 0.45, () => bolt(x, z, tune.caller_r, tune.caller_dmg, t)); } }
  else if (w === 'drum') { blast(p, tune.drum_r, tune.drum_dmg, t, { crater: false, push: tune.drum_push }); fx.ring(p.x, p.y, p.z, tune.drum_r, 0xe0a0ff); } else if (w === 'lode') blast(p, tune.lode_r, tune.lode_dmg, t);
  else { blast(p, tune.regret_r, tune.regret_dmg, t); skyU.flash.value = 1; for (let i = 0; i < 50; i++) { const a = vr(0, TAU); fx.smoke.add(p.x + Math.cos(a) * 2, p.y + vr(0, 14), p.z + Math.sin(a) * 2, Math.cos(a) * 3, vr(9, 15), Math.sin(a) * 3, vr(2.5, 4.5), 4, vr(8, 13), [0.42, 0.27, 0.16], 0.8, -0.5, 1, [0.27, 0.27, 0.28]); } }
  endShell(s);
}
function bolt(x, z, r, d, by) { const y = terrain.solid(x, z) ? terrain.height(x, z) : -40; fx.bolt(x, y, z); sfx.thunder(); if (y > -40) blast(V3(x, y, z), r, d, by, { dig: 0.7 }); }
function stepShells(dt) {
  const W = { x: state.wind.x + state.gv.x, z: state.wind.z + state.gv.z };
  for (const s of state.shells.slice()) {
    s.age += dt; const p = s.p, v = s.v; if (s.roll > 0) { stepRoll(s, dt); continue; }
    if (s.dig > 0) { p.addScaledVector(v, dt); s.dig -= dt; if (s.dig <= 0) { s.dig = 1; land(s); } continue; }
    fly(p, v, dt, W.x, W.z, s.w);
    if (s.w === 'trident' && !s.sub && v.y < 0) { for (let i = 0; i < 5; i++) { const a = i * 1.2566; shell(p, v.clone().add(V3(Math.sin(a) * 2.6, 1, Math.cos(a) * 2.6)), 'trident', s.t, 1); } tone(900, 0.15, 'triangle', 0.2, 500); endShell(s); continue; }
    if (s.w === 'lode' && v.y < 0) { let b = null, bd = 24; for (const o of foes(s.t)) { const d = o.pos.distanceTo(p); if (d < bd) bd = d, b = o; } if (b) { const want = b.pos.clone().add(V3(0, 1, 0)).sub(p).normalize().multiplyScalar(v.length()); v.lerp(want, Math.min(1, 3.2 * dt)); } }
    s.m.position.copy(p); s.m.quaternion.setFromUnitVectors(V3(0, 0, 1), v.clone().normalize()); const col = new THREE.Color(WEAPONS[s.w].c), big = s.w === 'regret' ? 2 : s.sub ? 0.6 : 1;
    fx.fire.add(p.x, p.y, p.z, vr(-0.4, 0.4), vr(-0.4, 0.4), vr(-0.4, 0.4), 0.7, 0.85 * big, 0.15, [col.r, col.g, col.b], 0.85, 0, 1, [0.7, 0.2, 0.04]); if (Math.floor(s.age * 60) % 3 === 0) fx.smoke.add(p.x, p.y, p.z, W.x * 0.1, 0.3, W.z * 0.1, 1.8, 0.4 * big, 1.5 * big, [0.6, 0.6, 0.6], 0.3);
    s.safe = (s.safe || 0) - dt; let done = false;
    for (const t of state.tanks) if (t.alive && !(t === s.t && s.age < 0.6) && s.safe <= 0 && Math.hypot(p.x - t.pos.x, p.y - t.pos.y - 1.2, p.z - t.pos.z) < 2.1) { land(s, V3(0, 1, 0)); done = true; break; }
    if (!done && s.safe <= 0) for (const c of state.crates) if (!c.dead && s.age > 0.25 && inCrate(c, p, 0)) { land(s, V3(0, 1, 0)); hitCrate(c, 14); done = true; break; }
    if (done || s.dead) continue; if (p.y < terrain.height(p.x, p.z) && p.y > terrain.at(terrain.B, p.x, p.z) - 1 && terrain.solid(p.x, p.z)) { p.y = terrain.height(p.x, p.z); land(s, terrain.normal(p.x, p.z)); } else if (p.y < -50 || p.y > 260 || Math.abs(p.x) > 340 || Math.abs(p.z) > 340) endShell(s);
  }
  state.shells = state.shells.filter(s => !s.dead);
}
function inCrate(c, p, m) { const d = V3(p.x - c.pos.x, 0, p.z - c.pos.z), f = dirOf(c.yaw), a = d.dot(f), b = d.x * f.z - d.z * f.x; return Math.abs(a) < CL / 2 + m && Math.abs(b) < CW / 2 + m && p.y > c.pos.y - 1 && p.y < c.pos.y + CH; }

// ---- Tanks on the ground -------------------------------------------------------------------------
function stepTank(t, dt) {
  if (!t.alive || !t.out) return; const p = t.pos, k = t.kv; let busy = false;
  if (k.lengthSq() > 0.05) { p.x += k.x * dt; p.z += k.z * dt; if (p.y - terrain.height(p.x, p.z) < 0.3) k.multiplyScalar(Math.max(0, 1 - 3.2 * dt)); busy = true; } else k.set(0, 0, 0);
  const on = terrain.solid(p.x, p.z), g = on ? terrain.height(p.x, p.z) : -999;
  if (t.chute) { p.y -= 9 * dt; if (p.y <= g || !on) { if (on) { p.y = g; fx.splash(p.x, g, p.z, 1.6); sfx.slam(); } t.model.root.remove(t.chute); t.chute = null; t.top = undefined; } t.busy = true; return; }
  if (p.y > g + 0.02) { if (t.top === undefined) t.top = p.y; t.top = Math.max(t.top, p.y); t.vy -= 20 * dt; p.y += t.vy * dt; busy = true; if (p.y <= g) { const f = t.top - g; p.y = g; t.vy = 0; if (f > 1.2) { fx.splash(p.x, g, p.z, 1.2); look.shake = Math.max(look.shake, 0.3); } if (f > tune.fall_safe) hurt(t, (f - tune.fall_safe) * tune.fall_damage, state.shooter, 'fall'); t.top = undefined; } if (p.y < -26) { destroy(t, state.shooter, true); return; } }
  else { p.y = g; t.vy = 0; t.top = undefined; const n = terrain.normal(p.x, p.z); if (n.y < 0.66 && state.phase === 'shot' && state.pt < 14) { p.x += n.x * 5 * dt; p.z += n.z * 5 * dt; busy = true; } }
  t.busy = busy;
}
function poseTank(t, dt) {
  const m = t.model, r = m.root; if (!t.out) return; r.position.copy(t.pos); const n = t.alive || terrain.solid(t.pos.x, t.pos.z) ? terrain.normal(t.pos.x, t.pos.z) : V3(0, 1, 0); n.lerp(V3(0, 1, 0), 0.35).normalize(); const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), n).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), t.hull)); r.quaternion.slerp(q, Math.min(1, dt * 9));
  if (t.alive) { t.recoil = Math.max(0, (t.recoil || 0) - dt * 2.4); m.turret.rotation.y = t.yaw - t.hull; m.gun.rotation.x = -t.pitch; const b = m.gun.userData.z ?? (m.gun.userData.z = m.gun.position.z); m.gun.position.z = b - Math.sin(t.recoil * Math.PI) * 0.35 * t.recoil; if (t.hp < t.max * 0.4 && vr() < 0.18) fx.smoke.add(t.pos.x, t.pos.y + 2, t.pos.z, vr(-0.3, 0.3), 1.6, vr(-0.3, 0.3), 2, 0.5, 2, [0.14, 0.14, 0.14], 0.55, -0.3); if (t.shield > 0 && !t.dome) { t.dome = new THREE.Mesh(new THREE.IcosahedronGeometry(3.6, 2), new THREE.MeshStandardMaterial({ color: 0x90e0c0, transparent: true, opacity: 0.17, flatShading: true, roughness: 0.2, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide })); t.dome.position.y = 1; r.add(t.dome); } }
  if (t.alive && !!(t.frozen > 0 || t.chill) !== !!t.ice) { if (t.ice) { r.remove(t.ice); t.ice = null; } else { t.ice = new THREE.Mesh(new THREE.IcosahedronGeometry(2.7, 1), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.42, flatShading: true, roughness: 0.1, metalness: 0.2 })); t.ice.scale.set(0.95, 0.75, 1.15); t.ice.position.y = 1; r.add(t.ice); } } if (t.alive && t.stung > 0 && vr() < 0.6) fx.smoke.add(t.pos.x + vr(-2, 2), t.pos.y + vr(1, 4), t.pos.z + vr(-2, 2), vr(-5, 5), vr(-3, 3), vr(-5, 5), 0.5, 0.28, 0.2, vr() < 0.5 ? [1, 0.8, 0.1] : [0.08, 0.06, 0.04], 1);
  if (t.dome) { t.dome.visible = t.shield > 0; if (t.shield <= 0) { r.remove(t.dome); t.dome = null; } else t.dome.rotation.y += dt * 0.4; } if (!t.alive && t.pos.y > -30 && vr() < 0.16) { fx.smoke.add(t.pos.x + vr(-1, 1), t.pos.y + 1.2, t.pos.z + vr(-1, 1), state.wind.x * 0.1, 4, state.wind.z * 0.1, 2.6, 0.5, 2.4, [0.13, 0.13, 0.13], 0.45, -0.4); if (vr() < 0.5) fx.fire.add(t.pos.x + vr(-1, 1), t.pos.y + 0.9, t.pos.z + vr(-1, 1), 0, 2, 0, 0.6, 1, 0.2, [1, 0.6, 0.2], 0.7, -1, 0, [0.6, 0.1, 0]); }
}
function stepDebris(dt) { for (const d of state.debris) { d.t += dt; if (d.rest) continue; d.v.y -= 20 * dt; const p = d.m.position; p.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt; const g = terrain.solid(p.x, p.z) ? terrain.height(p.x, p.z) + d.r : -999; if (p.y < g && d.v.y < 0) { p.y = g; if (d.v.y > -3) d.rest = true; d.v.multiplyScalar(0.45); d.v.y *= -0.7; d.w.multiplyScalar(0.5); sfx.click(); } if (d.hot && d.t < 2.4) fx.smoke.add(p.x, p.y, p.z, 0, 0.5, 0, 1.4, 0.5, 1.6, [0.15, 0.15, 0.15], 0.5); if (p.y < -60) { world.remove(d.m); d.rest = true; } } }

// ---- The container drop --------------------------------------------------------------------------
const STAGES = [['dizzy', 1.4], ['hop', 0.9], ['doors', 1.0], ['runin', 1.3], ['dive', 1.4], ['roll', 1.9]];
function stepDrop(dt) {
  const s = state, humans = s.tanks.filter(t => t.human); plane.position.set((-95 + s.pt * 34) * mapScale(), tune.drop_height + 6, 0); plane.rotation.y = Math.PI / 2; plane.visible = s.pt < 9; for (const p of plane.userData.props) p.rotation.z = s.pt * 40;
  const quick = s.tanks.length > 2 ? 1.6 : 1; if (!s.skip && s.crates.every(c => c.stage !== 'fall') && (pressed('Enter') || pressed('Space'))) { s.skip = true; hit.clear(); }
  for (const c of s.crates) {
    const t = c.t, d = t.drv; c.st += dt * (c.stage === 'fall' ? 1 : quick);
    if (c.stage === 'fall') {
      if (s.pt < c.wait) { c.pos.y = tune.drop_height; } else {
        const vy = Math.min(tune.drop_speed, (s.pt - c.wait) * 14); c.pos.y -= vy * dt; let ix = 0, iz = 0;
        if (t.human) { const slot = humans.indexOf(t), K = (a, b) => (down.has(a) && slot === 0) || (down.has(b) && (slot === 1 || (slot === 0 && humans.length === 1))); const f = dirOf(look.yaw), u = (K('KeyW', 'ArrowUp') ? 1 : 0) - (K('KeyS', 'ArrowDown') ? 1 : 0), l = (K('KeyA', 'ArrowLeft') ? 1 : 0) - (K('KeyD', 'ArrowRight') ? 1 : 0); ix = f.x * u + f.z * l; iz = f.z * u - f.x * l; } else { ix = Math.sin(s.pt * 0.7 + t.i * 2) * 0.5; iz = Math.cos(s.pt * 0.9 + t.i) * 0.5; }
        c.vx += (ix * tune.drop_steer + s.wind.x * 0.12 - c.vx) * dt * 1.4; c.vz += (iz * tune.drop_steer + s.wind.z * 0.12 - c.vz) * dt * 1.4;
        const nx = c.pos.x + c.vx * dt, nz = c.pos.z + c.vz * dt; if (terrain.thick(nx, nz) > 5 && Math.hypot(nx / (terrain.rx * 0.83), nz / (terrain.rz * 0.8)) < 1 && (roomy(nx, nz) || !roomy(c.pos.x, c.pos.z))) { c.pos.x = nx; c.pos.z = nz; } else c.vx = c.vz = 0;
      }
      const g = terrain.height(c.pos.x, c.pos.z), left = clamp((c.pos.y - g) / 26, 0, 1); c.g.position.copy(c.pos); c.g.rotation.set(Math.sin(s.pt * 1.9 + t.i) * 0.34 * left, c.yaw + c.spin * (c.pos.y - g) * 0.05 * left, Math.cos(s.pt * 1.5 + t.i) * 0.28 * left);
      if (left > 0.02 && vr() < 0.5) { const a = vr(0, TAU); fx.smoke.add(c.pos.x + Math.cos(a) * 5, c.pos.y + vr(0, 5), c.pos.z + Math.sin(a) * 5, -Math.sin(a) * 9, 4, Math.cos(a) * 9, 0.5, 0.4, 1.6, [0.75, 0.8, 0.84], 0.3); }
      if (c.pos.y <= g) { // slam: a real dent, and a level pad so the tank can roll out
        const f = foes(t).sort((a, b) => a.pos.distanceToSquared(t.pos) - b.pos.distanceToSquared(t.pos))[0]; c.yaw = Math.atan2(-c.pos.x, -c.pos.z); if (f && s.tanks.length === 2) c.yaw = Math.atan2(f.pos.x - c.pos.x, f.pos.z - c.pos.z); let m = 0; for (let q = 0; q < 8; q++) m += terrain.height(c.pos.x + Math.sin(q * 0.785) * 9, c.pos.z + Math.cos(q * 0.785) * 9) / 8; const y = Math.max(Math.min(g, m) - 0.8, terrain.at(terrain.B, c.pos.x, c.pos.z) + 3); terrain.pad(c.pos.x + Math.sin(c.yaw) * 5, c.pos.z + Math.cos(c.yaw) * 5, y, 25); c.pos.y = y; c.g.position.copy(c.pos); c.g.rotation.set(0, c.yaw, 0); fx.splash(c.pos.x, y, c.pos.z, 4); look.shake = Math.max(look.shake, 1.1); sfx.slam(); c.stage = 'dizzy'; c.st = 0; events.push({ type: 'landed', who: t.i });
      }
      c.g.updateMatrixWorld(true); d.g.position.copy(c.g.localToWorld(V3(0, CH + 0.05, 0.2))); d.g.quaternion.copy(c.g.quaternion); t.bike.position.copy(c.g.localToWorld(V3(0, CH + 0.02, 0.15))); t.bike.quaternion.copy(c.g.quaternion); for (const w of t.bike.userData.w) w.rotation.x += dt * 11; poseDriver(d, 'ride', s.pt); continue;
    }
    if (c.stage === 'done') continue; const at = (x, y, z) => c.g.localToWorld(V3(x, y, z)), i = STAGES.findIndex(q => q[0] === c.stage), k = clamp(c.st / STAGES[i][1], 0, 1), face = a => { d.g.quaternion.setFromAxisAngle(V3(0, 1, 0), c.yaw + a); }, root = t.model.root; let fin = c.st >= STAGES[i][1];
    if (s.skip) { c.stage = 'roll'; c.st = 9; fin = true; }
    if (c.stage === 'dizzy') { poseDriver(d, 'dizzy', c.st); d.g.position.copy(at(0, CH + 0.05, 0.2)); face(0); }
    else if (c.stage === 'hop') { d.g.position.copy(at(-1.3 * k, lerp(CH, 0.05, k) + Math.sin(k * Math.PI) * 2.2, lerp(0.2, CL / 2 + 3.4, k))); poseDriver(d, 'air', c.st); face(0); }
    else if (c.stage === 'doors') { root.visible = true; if (!c.pop) { c.pop = 1; sfx.doors(); look.shake = Math.max(look.shake, 0.5); for (let j = 0; j < 26; j++) { const p = at(vr(-2, 2), vr(0.5, 3.5), CL / 2 + 0.3), f = dirOf(c.yaw + vr(-0.9, 0.9)); fx.fire.add(p.x, p.y, p.z, f.x * vr(4, 12), vr(1, 7), f.z * vr(4, 12), vr(0.3, 0.9), 0.35, 0.1, [1, 0.8, 0.4], 1, 14); fx.smoke.add(p.x, p.y, p.z, f.x * 5, vr(0, 2), f.z * 5, 1.4, 1, 3, [0.85, 0.87, 0.88], 0.5, -0.4, 1.6); } } d.g.position.copy(at(-1.3 - k * 0.8, 0.05, CL / 2 + 3.4 + k * 0.7)); poseDriver(d, 'panic', c.st); face(Math.PI + 0.3); }
    else if (c.stage === 'runin') { d.g.position.copy(at(lerp(-2.1, 0.9, smooth(0, 0.6, k)), 0.15, lerp(CL / 2 + 4.1, 2.6, k))); face(Math.PI - 0.35 * (1 - k)); poseDriver(d, 'run', c.st); }
    else if (c.stage === 'dive') { const h = t.model.turret.localToWorld(t.model.hatch.clone()), a = at(0.9, 0.15, 2.6), q = smooth(0, 0.55, k); d.g.position.lerpVectors(a, h, q); d.g.position.y += Math.sin(q * Math.PI) * 1.1 + 1.9 * smooth(0.3, 0.6, k) - 2.4 * smooth(0.72, 1, k); poseDriver(d, 'air', c.st); face(Math.PI); d.g.rotateX(Math.PI * smooth(0.25, 0.6, k)); t.model.lid.rotation.x = -1.7 * smooth(0.1, 0.4, k) * (1 - smooth(0.93, 1, k)); }
    if (i >= 2) { const o = i > 2 ? 1 : 1 - Math.pow(1 - Math.min(1, k * 1.7), 3); c.doors[0].rotation.y = -o * 2.15; c.doors[1].rotation.y = o * 2.15; c.glow.intensity = 60 * o; }
    const roll = c.stage === 'roll' ? smooth(0, 1, k) : 0, rp = at(0, 0.2 * (1 - roll), lerp(-0.9, CL / 2 + 8, roll)); if (c.stage === 'roll') { root.visible = true; d.g.visible = false; rp.y = Math.max(rp.y, terrain.height(rp.x, rp.z)); if (vr() < 0.6) { const b = at(vr(-1.4, 1.4), 0.4, lerp(-3, CL / 2 + 2, roll)); fx.smoke.add(b.x, b.y, b.z, 0, 1.2, 0, 1, 0.5, 1.8, [0.28, 0.25, 0.22], 0.5); } }
    root.position.copy(rp); root.scale.setScalar(lerp(0.74, 1, roll)); root.quaternion.setFromAxisAngle(V3(0, 1, 0), c.yaw); t.model.gun.rotation.x = -0.06 - roll * 0.5;
    if (fin) { c.st = 0; if (c.stage === 'roll') { c.stage = 'done'; c.pos = c.pos.clone(); t.pos.copy(rp); t.pos.y = terrain.height(rp.x, rp.z); root.scale.setScalar(1); t.hull = t.yaw = c.yaw; t.out = true; c.glow.intensity = 14; d.g.visible = false; d.g.scale.setScalar(1.3); } else c.stage = STAGES[i + 1][0]; }
  }
  if (s.crates.every(c => c.stage === 'done')) { plane.visible = false; hit.clear(); if (s.mode === 'team' && setup.goal === 'flag') placeFlags(); nextTurn(); }
}

// ---- Flag capture --------------------------------------------------------------------------------
const TEAM = ['Red', 'Blue'], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FLAG_IC = '<svg viewBox="0 0 13 13"><path d="M2 0v13M2 1h10L9 4l3 3H2z" fill="currentColor" stroke="currentColor"/></svg>';
function placeFlags() { // once everyone has landed: a level base on each side, clear of containers and tanks
  const s = state; s.score = [0, 0]; s.flags = [0, 1].map(team => {
    let best = null, bs = -1e9; for (let i = 0; i < 80; i++) { const p = V3((team ? 1 : -1) * (tune.flag_gap + lerp(-3, 3, rng())) * mapScale(), 0, lerp(-18, 18, rng()) * mapScale()); if (terrain.thick(p.x, p.z) < 6) continue; let c = 14; for (const o of [...s.crates, ...s.tanks]) c = Math.min(c, flat(o.pos, p)); const v = c + terrain.normal(p.x, p.z).y * 8; if (v > bs) bs = v, best = p; }
    const home = best || V3(team ? 32 : -32, 0, 0); terrain.pad(home.x, home.z, terrain.height(home.x, home.z), 8); home.y = terrain.height(home.x, home.z);
    const f = { team, home, pos: home.clone(), s: 'home', by: null, since: 0, g: buildFlag(shade(COLORS[team], 1.3)), base: buildBase(COLORS[team], tune.flag_reach) }; f.base.position.copy(home); f.g.position.copy(home); world.add(f.g, f.base); return f;
  });
}
function flagTime() { // out of rounds: most flags wins, then most damage
  const s = state, d = [0, 1].map(k => s.tanks.reduce((a, t) => a + (t.team === k ? t.dealt : 0), 0)), k = s.score[0] - s.score[1] || d[0] - d[1]; s.flagWin = true; finish(k ? (k > 0 ? 0 : 1) : undefined);
}
function dropBack(t) { // a fresh tank under a parachute, close to its own base
  const s = state, h = s.flags[t.team].home; let best = null, bs = -1e9; for (let i = 0; i < 60; i++) { const a = rng() * TAU, r = lerp(8, 16, rng()), p = V3(h.x + Math.sin(a) * r, 0, h.z + Math.cos(a) * r); if (terrain.thick(p.x, p.z) < 2) continue; let c = 9; for (const o of [...s.crates.filter(q => !q.dead), ...s.tanks.filter(q => q !== t)]) c = Math.min(c, flat(o.pos, p)); const v = c + terrain.normal(p.x, p.z).y * 6; if (v > bs) bs = v, best = p; } if (!best) best = h.clone();
  world.remove(t.model.root); t.drv.g.visible = false; dropProp(t.esc); t.esc = null; t.dome = t.ice = null; t.frozen = t.stung = 0; t.chill = false; t.model = buildTank(t.kind, t.color); world.add(t.model.root); t.pos.copy(best).setY(terrain.height(best.x, best.z) + 26); Object.assign(t, { alive: true, hp: t.max, vy: 0, top: undefined, shield: 0, recoil: 0, pitch: 0.8, learn: {}, mark: null }); t.kv.set(0, 0, 0); t.hull = t.yaw = Math.atan2(-h.x, -h.z); t.chute = buildChute(shade(t.color, 1.25)); t.model.root.add(t.chute); events.push({ type: 'back', who: t.i });
}
const note = (text, team) => say(text, HEX(shade(COLORS[team], 1.5)), 2.6);
function sendHome(f, text) { f.s = 'home'; f.by = null; f.pos.copy(f.home); if (text) { note(text, f.team); sfx.clang(); events.push({ type: 'flag_home', team: f.team }); } }
function stepFlags() {
  const s = state, R = tune.flag_reach, up = s.tanks.filter(t => t.alive && t.out);
  for (const f of s.flags) {
    if (!terrain.solid(f.home.x, f.home.z)) { // the base was dug away: set it up again on the nearest firm ground
      find: for (let r = 2; r < 90; r += 2) for (let i = 0; i < 24; i++) { const x = f.home.x + Math.sin(i * 0.262) * r, z = f.home.z + Math.cos(i * 0.262) * r; if (terrain.thick(x, z) > 3) { f.home.set(x, terrain.height(x, z), z); break find; } } if (f.s === 'home') f.pos.copy(f.home); }
    f.home.y = terrain.height(f.home.x, f.home.z); f.base.position.copy(f.home);
    if (f.by && !f.by.alive) { const p = f.by.pos; if (terrain.solid(p.x, p.z)) { f.s = 'down'; f.pos.copy(p); f.by = null; f.since = s.round; note(`${TEAM[f.team]} flag dropped`, f.team); events.push({ type: 'flag_drop', team: f.team }); } else sendHome(f, `${TEAM[f.team]} flag is back at base`); }
    if (f.s === 'down' && (!terrain.solid(f.pos.x, f.pos.z) || s.round - f.since >= tune.flag_return || up.some(t => t.team === f.team && flat(t.pos, f.pos) < R))) sendHome(f, `${TEAM[f.team]} flag is back at base`);
    if (!f.by) { const t = up.filter(o => o.team !== f.team && flat(o.pos, f.pos) < R).sort((a, b) => flat(a.pos, f.pos) - flat(b.pos, f.pos))[0]; if (t) { f.by = t; f.s = 'held'; t.go = null; if (t === cur()) t.fuel = tune.flag_fuel * tune.flag_carry * Math.sqrt(t.T.fuel); note(`${t.name} has the ${TEAM[f.team].toLowerCase()} flag`, t.team); sfx.flag(); events.push({ type: 'flag_take', by: t.i }); } else { f.pos.y = terrain.height(f.pos.x, f.pos.z); f.g.position.copy(f.pos); f.g.scale.setScalar(1); } }
    if (f.by) { const t = f.by, own = s.flags[t.team]; f.pos.copy(t.pos); f.g.scale.setScalar(0.85); f.g.position.copy(t.pos).addScaledVector(dirOf(t.hull), -1.7).add(V3(0, 1.2, 0));
      if (flat(t.pos, own.home) < R) { t.caps = (t.caps || 0) + 1; t.go = null; s.score[t.team]++; sendHome(f); f.g.position.copy(f.pos); note(`${TEAM[t.team]} team scores!`, t.team); sfx.win(); fx.ring(own.home.x, own.home.y, own.home.z, 9, COLORS[t.team]); events.push({ type: 'flag_score', team: t.team, by: t.i }); if (s.score[t.team] >= tune.flag_wins) { s.flagWin = true; finish(t.team); return; } } }
    f.g.userData.cloth.rotation.y = Math.atan2(s.wind.x, s.wind.z) - Math.PI / 2; waveFlag(f.g, s.t); f.g.userData.beam.visible = look.pos.distanceTo(f.pos) > 34;
  }
}
function roll(t, go, dt, speed = 5) { // drive along the hull; false when a slope, container or tank is in the way
  if (t.fuel <= 0) return false; const d = speed * dt, n = t.pos.clone().addScaledVector(dirOf(t.hull), go * d); if (terrain.height(n.x, n.z) - t.pos.y >= 1.56 * d || state.crates.some(c => !c.dead && inCrate(c, n, 1.6) && !inCrate(c, t.pos, 1.5)) || state.tanks.some(o => o !== t && o.pos.distanceTo(n) < 3.6 && o.pos.distanceTo(n) < o.pos.distanceTo(t.pos))) return false;
  t.pos.x = n.x; t.pos.z = n.z; t.fuel = Math.max(0, t.fuel - d); t.moved += d; if (vr() < 0.4) fx.smoke.add(t.pos.x, t.pos.y + 0.3, t.pos.z, 0, 1, 0, 0.8, 0.5, 1.6, [0.35, 0.27, 0.2], 0.4); return true;
}
function route(t, goal) { // the cheapest drivable way over a 2 m grid, or as near as it can get
  const W = GX / 2, D = GZ / 2, N = W * D, X = i => (i % W) * 2 - GX / 2 + 1, Z = i => Math.floor(i / W) * 2 - GZ / 2 + 1, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), ok = new Int8Array(N), q = [], away = i => Math.hypot(X(i) - goal.x, Z(i) - goal.z);
  const free = i => { if (!ok[i]) { const x = X(i), z = Z(i), p = V3(x, 0, z); ok[i] = terrain.thick(x, z) > 1.2 && !state.tanks.some(o => o !== t && flat(o.pos, p) < 4.2) && !state.crates.some(c => !c.dead && inCrate(c, p.setY(c.pos.y + 1), 2.2)) ? 1 : -1; } return ok[i] > 0; };
  const start = clamp(Math.round((t.pos.x + GX / 2 - 1) / 2), 0, W - 1) + W * clamp(Math.round((t.pos.z + GZ / 2 - 1) / 2), 0, D - 1); let end = start; cost[start] = 0; q[0] = [start];
  scan: for (let b = 0; b < q.length; b++) for (const i of q[b] || []) {
    if (Math.round(cost[i] * 4) !== b) continue; if (away(i) < away(end)) end = i; if (away(i) < tune.flag_reach - 1) break scan;
    for (let k = 0; k < 9; k++) { const dx = k % 3 - 1, dz = (k / 3 | 0) - 1, x = i % W + dx, j = i + dx + dz * W; if (k === 4 || x < 0 || x >= W || j < 0 || j >= N || !free(j)) continue; const l = Math.hypot(dx, dz), h = terrain.height(X(i), Z(i)), m = terrain.height(X(i) + dx, Z(i) + dz), e = terrain.height(X(j), Z(j)); if (Math.max(Math.abs(m - h), Math.abs(e - m)) > 1.15 * l) continue; const c = cost[i] + l * 2 + Math.abs(e - h) * 0.6; if (c < cost[j] - 0.01) { cost[j] = c; from[j] = i; const n = Math.round(c * 4); (q[n] || (q[n] = [])).push(j); } }
  }
  const out = []; if (end !== start && away(end) < flat(t.pos, goal) - 1) for (let i = end; i !== start; i = from[i]) out.unshift(V3(X(i), 0, Z(i))); return out;
}
function flagGoal(t) { // where a computer tank wants to be: home with the flag, at its own dropped flag, or at theirs
  const own = state.flags[t.team], foe = state.flags[1 - t.team], rank = p => state.tanks.filter(o => o.alive && !o.human && o.team === t.team).sort((a, b) => flat(a.pos, p) - flat(b.pos, p)).indexOf(t);
  if (foe.by === t) return own.home; if (own.s === 'down' && rank(own.pos) === 0) return own.pos; return !foe.by && rank(foe.pos) < tune.flag_runners ? foe.pos : null;
}
function roamPlan(t) { // team battles: a computer tank that was just hit may give up its shot to move somewhere else
  t.roam = null; if (state.mode !== 'team' || t.human) return; if (state.round <= tune.late_round && rng() < (t.shaken ? 0.22 : 0.08)) for (let i = 0; i < 20; i++) { const a = rng() * TAU, r = lerp(16, 34, rng()), p = V3(t.pos.x + Math.sin(a) * r, 0, t.pos.z + Math.cos(a) * r); if (terrain.thick(p.x, p.z) > 4) { t.roam = p; break; } } t.shaken = false;
}
const aiGoal = t => (state.flags && flagGoal(t)) || (t.roam && flat(t.roam, t.pos) > tune.flag_reach ? t.roam : null);
const moveOnly = () => state.mode === 'team'; // team battles: a turn is a move or an attack, never both
function endMove() { state.phase = 'settle'; state.hold = 0.7; state.pt = 0; state.last = null; ui(); }
function rollAI(t, dt) { // true while it is still driving
  if (t.legs > 3 || t.fuel <= t.spare || (t.drove += dt) > 14) return false;
  if (!t.go) { const g = aiGoal(t); t.legs++; t.go = g ? route(t, g) : []; if (!t.go.length) { t.legs = 9; return false; } }
  const n = t.go[0], a = angDiff(Math.atan2(n.x - t.pos.x, n.z - t.pos.z), t.hull), k = clamp(a, -2.2 * dt, 2.2 * dt); t.hull += k; t.yaw += clamp(angDiff(t.hull, t.yaw), -2.2 * dt, 2.2 * dt); if (Math.abs(a) < 0.5 && !roll(t, 1, dt, 9)) { t.legs = 9; return false; }
  if (flat(n, t.pos) < 1.2) { t.go.shift(); if (!t.go.length) t.go = null; } return true;
}

// ---- Computer players ----------------------------------------------------------------------------
function trace(t, yaw, pitch, power, wx, wz, tx, stopY) { // where a shot comes down; ty: also stop at the target's height
  const p = muzzle(t, yaw, pitch), v = shotVel(t, yaw, pitch, power), dt = 1 / 20; for (let i = 0; i < 260; i++) { fly(p, v, dt, wx, wz); if (stopY !== null) { if (v.y < 0 && p.y <= stopY) break; } else if (p.y < -30 || (i > 4 && terrain.solid(p.x, p.z) && p.y < terrain.height(p.x, p.z) && p.y > terrain.at(terrain.B, p.x, p.z))) break; } return p;
}
function plan(t) {
  const L = (state.level - 1) / 9, F = foes(t); if (!F.length) F.push({ pos: state.flags[1 - t.team].home, hp: 0, i: -1 }); let tgt = F[0], bs = 1e9; for (const f of F) { const sc = f.pos.distanceTo(t.pos) + f.hp * 0.35 - (t.lastT === f.i ? 25 : 0) + rng() * 20 + (state.flags ? (state.flags[t.team].by === f ? -70 : 0) + (f.pos.distanceTo(t.pos) < 9 ? 30 : 0) + (state.tanks.some(o => o !== t && o.alive && o.team === t.team && flat(o.pos, f.pos) < 8) ? 35 : 0) : 0); if (sc < bs) bs = sc, tgt = f; } t.lastT = tgt.i;
  const know = lerp(0.2, 0.97, L), wx = state.wind.x * know, wz = state.wind.z * know, goal = tgt.pos.clone().add(V3(0, 1, 0)); let best = null;
  for (const pitch of [0.62, 0.82, 1.02, 1.2]) { const aim = goal.clone(); let yaw = 0, power = 50; for (let i = 0; i < 6; i++) { const dx = aim.x - t.pos.x, dz = aim.z - t.pos.z, d = Math.max(3, Math.hypot(dx, dz) - 2), h = goal.y - t.pos.y - 3, den = 2 * Math.cos(pitch) ** 2 * (d * Math.tan(pitch) - h); yaw = Math.atan2(dx, dz); power = den > 0 ? clamp(Math.sqrt(tune.gravity * d * d / den) / (tune.shell_speed * t.T.speed) * 100, 10, 100) : 100; const p = trace(t, yaw, pitch, power, wx, wz, null, goal.y); aim.x += goal.x - p.x; aim.z += goal.z - p.z; } const miss = trace(t, yaw, pitch, power, wx, wz, null, null).distanceTo(goal); if (!best || miss < best.miss) best = { yaw, pitch, power, miss }; }
  const n = t.learn[tgt.i] || 0; t.learn[tgt.i] = n + 1; const err = lerp(tune.ai_error_1, tune.ai_error_10, Math.pow(L, 0.7)) * Math.pow(lerp(tune.ai_learn_1, tune.ai_learn_10, L), n), g = () => (rng() + rng() + rng() - 1.5) / 1.5 * 1.7;
  const d = goal.distanceTo(t.pos), W = weaponsOf(t).filter(w => !WEAPONS[w].build && !WEAPONS[w].self && !['hop', 'trap', 'dog', 'ruler'].includes(w) && !(w === 'regret' && d < 26)); let slot = rng() < 0.55 + L * 0.2 && W.length > 1 ? pick(W.slice(1)) : 'thumper'; if (t.ammo.umbrella > 0 && t.hp < t.max * 0.5 && t.shield <= 0 && rng() < 0.5) slot = 'umbrella'; if (t.ammo.tea > 0 && t.hp < t.max * 0.55 && rng() < 0.5) slot = 'tea'; if (best.miss > 14 && t.ammo.mole > 0) slot = 'mole';
  t.ai = { yaw: best.yaw + g() * err * 0.45, pitch: best.pitch, power: clamp(best.power * (1 + g() * err), 10, 100), wait: 0.7 }; t.slot = slot; ui();
}
function driveAI(t, dt) { if (!t.ai) { if (state.pt > 0.7 && !(moveOnly() && rollAI(t, dt))) { if (moveOnly() && t.moved > 3) endMove(); else plan(t); } return; } const a = t.ai, dy = angDiff(a.yaw, t.yaw), m = 1.7 * dt; t.yaw += clamp(dy, -m, m); t.pitch += clamp(a.pitch - t.pitch, -m * 0.6, m * 0.6); t.power += clamp(a.power - t.power, -60 * dt, 60 * dt); if (Math.abs(dy) < 0.002 && Math.abs(a.pitch - t.pitch) < 0.002 && Math.abs(a.power - t.power) < 0.05 && (a.wait -= dt) <= 0) { state.shooter = t; fire(t); } }

const pull = t => { if (t.act === 'move') endMove(); else { state.shooter = t; fire(t); } };
function driveHuman(t, dt) {
  const slow = down.has('ShiftLeft') || down.has('ShiftRight') ? 0.2 : 1, ax = (a, b) => (down.has(a) ? 1 : 0) - (down.has(b) ? 1 : 0); t.yaw += ax('KeyA', 'KeyD') * tune.turret_rate * slow * dt; t.pitch = clamp(t.pitch + ax('KeyW', 'KeyS') * tune.barrel_rate * slow * dt, 0.05, 1.5); t.power = clamp(t.power + ax('KeyE', 'KeyQ') * tune.power_rate * slow * dt, 10, 100);
  const turn = ax('ArrowLeft', 'ArrowRight'), go = ax('ArrowUp', 'ArrowDown'); if (turn) { t.hull += turn * 1.1 * dt; t.yaw += turn * 1.1 * dt; } if (go && roll(t, go, dt, moveOnly() ? 7 : 5) && moveOnly() && !t.act && t.moved > 2) { t.act = 'move'; sfx.click(); ui(); }
  const W = weaponsOf(t); for (let i = 0; i < W.length; i++) if (pressed('Digit' + (i + 1))) { t.slot = W[i]; sfx.click(); ui(); } if (pressed('Space')) pull(t);
}

// ---- The turn ------------------------------------------------------------------------------------
function stepMatch(real) {
  const s = state; if (s.cine) { s.cine.s += real; if (s.cine.s > 1.2 && (pressed('Space') || pressed('Enter'))) s.cine.s = 99; s.slow = s.cine.s < 1.7 ? 0.22 : 1; if (s.cine.s > (s.tanks.length > 2 ? 6 : 8)) s.cine = null; } else s.slow = 1; const dt = real * s.slow; s.t += real; s.pt += dt; if (s.note && (s.note.t -= real) <= 0) { s.note = null; ui(); } stepMines(dt); stepTwister(dt);
  if (s.phase === 'drop') stepDrop(dt);
  else {
    const t = cur(); if (s.phase === 'aim' && t.chute) s.pt = 0; else if (s.phase === 'aim') { s.left -= dt; if (t.human) driveHuman(t, dt); else driveAI(t, dt); if (s.phase === 'aim' && !t.alive) { s.phase = 'settle'; s.hold = 0; ui(); } if (s.phase === 'aim' && s.left <= 0) { s.phase = 'shot'; s.hold = 0; s.pt = 0; ui(); } }
    for (const j of s.jobs) j.t -= dt; const due = s.jobs.filter(j => j.t <= 0); s.jobs = s.jobs.filter(j => j.t > 0); for (const j of due) j.fn();
    stepShells(dt); for (const o of s.tanks) { stepTank(o, dt); stepEscape(o, dt); } if (s.flags) { stepFlags(); if (scene !== 'play') return dt; } for (const c of s.crates) if (!c.dead) { const g = terrain.solid(c.pos.x, c.pos.z) ? terrain.height(c.pos.x, c.pos.z) : -99; if (c.pos.y > g) { c.pos.y = Math.max(g, c.pos.y - 9 * dt); c.g.position.copy(c.pos); c.t.bike.position.y = c.pos.y + CH; if (c.pos.y < -60) { c.dead = true; world.remove(c.g); } } else if (c.pos.y < g) { c.pos.y = g; c.g.position.y = g; c.t.bike.position.y = g + CH; } } else if (c.t.bike.visible) { const b = c.t.bike, g = terrain.solid(b.position.x, b.position.z) ? terrain.height(b.position.x, b.position.z) : -99; b.position.y = Math.max(g, b.position.y - 12 * dt); if (b.position.y < -60) b.visible = false; }
    if (s.phase === 'shot' || s.phase === 'settle') {
      const quiet = !s.shells.length && !s.jobs.length && !s.cine && !s.tanks.some(o => o.alive && o.busy); s.hold = quiet ? s.hold + dt : 0;
      if (s.hold > 1.2) { const sides = new Set(s.tanks.filter(o => o.alive).map(o => o.team)); if (s.phase === 'shot' && s.strikes.length && (s.flags || sides.size > 1)) { const L = s.strikes; s.strikes = []; s.hold = 0; s.shooter = null; L.forEach((k, i) => { if (s.wx === 'hail') after(i * 0.35, () => { const y = terrain.solid(k.x, k.z) ? terrain.height(k.x, k.z) : -40; if (y > -40) { poof(V3(k.x, y, k.z), [0.8, 0.92, 1]); blast(V3(k.x, y, k.z), 3.4, tune.hail_damage, null, { dig: 0.7 }); } }); else bolt(k.x, k.z, 4.6, tune.lightning_damage, null); }); } else if (!s.flags && sides.size <= 1) finish([...sides][0]); else nextTurn(); }
    }
    for (const f of s.fires) if (vr() < 0.55 && terrain.solid(f.x, f.z)) { const y = terrain.height(f.x, f.z); fx.fire.add(f.x + vr(-1, 1), y + 0.2, f.z + vr(-1, 1), s.wind.x * 0.06, vr(1.5, 4), s.wind.z * 0.06, vr(0.4, 0.8), vr(0.9, 1.6), 0.2, [1, 0.62, 0.18], 0.75, -1, 0, [0.7, 0.12, 0.01]); }
  }
  for (const t of s.tanks) poseTank(t, dt); stepDebris(dt); if (state.wx === 'storm' && vr() < 0.0025) { skyU.flash.value = 0.7; sfx.thunder(); } return dt;
}
function finish(team) {
  const s = state; s.winner = team === undefined ? null : team; s.xp = []; for (const t of s.tanks) if (t.human) { const won = t.team === team, xp = Math.round(tune.xp_match + (won ? tune.xp_win : 0) + t.dealt * tune.xp_damage + (t.caps || 0) * tune.xp_flag), a = xpOf(t.driver, t.kind); (mastery[t.driver] || (mastery[t.driver] = {}))[t.kind] = a + xp; s.xp.push({ t, xp, up: levelOf(a + xp) > levelOf(a), lv: levelOf(a + xp) }); } save(); const mine = s.tanks.some(t => t.human && t.team === team); s.gained = team === undefined ? 'Everybody lost' : s.mode === 'team' ? `${team ? 'Blue' : 'Red'} team wins` : `${s.tanks.find(t => t.team === team).name} wins`; if (mine) sfx.win(); events.push({ type: 'end', team }); if (team !== undefined) startParty(team); scene = mine ? 'results' : 'over'; look.view = 'wide'; ui();
}

// ---- Cameras: steady, orbitable, or sent to the target ------------------------------------------
function camera(dt) {
  const s = state, want = V3(), at = V3(), orbit = (c, yaw, pitch, dist, up = 2.4) => { at.copy(c); at.y += up; const f = dirOf(yaw); want.copy(at).addScaledVector(f, -Math.cos(pitch) * dist); want.y += Math.sin(pitch) * dist; look.yaw = yaw; }; let ease = 4, frac = clamp(look.pitch, 0.06, 1.45);
  if (scene === 'title') { const g = stageFig.position; orbit(g.clone().add(V3(-4.6, 0, 0)), Math.PI - 0.5 + Math.sin(s.t * 0.12) * 0.12, 0.13, 13.5, 2.2); }
  else if (scene === 'loadout') orbit(stageFig.position, Math.PI - 0.35 + Math.sin(s.t * 0.25) * 0.12 + look.off, 0.16, 21, 1.8);
  else if (scene === 'figures') { at.set(0, 10.2, 3); want.set(0, 14.5, 23); ease = 99; }
  else if (s.phase === 'drop') {
    const hs = s.crates.filter(c => c.t.human), c = hs[0], c2 = hs.length === 2 ? hs[1] : null;
    if (s.pt < 1.9) { at.copy(plane.position).lerp(c.pos, smooth(0.8, 1.9, s.pt)); want.copy(c.pos).add(V3(-10, 5, 46)); ease = s.pt < 0.05 ? 999 : 5; }
    else if (hs.some(q => q.stage === 'fall')) { const m = c.pos.clone(); if (c2) m.lerp(c2.pos, 0.5); const g = terrain.height(m.x, m.z), h = m.y - g, y0 = c2 ? 0 : c.yaw; orbit(m, y0, c2 ? 0.42 : lerp(0.2, 0.72, smooth(8, 50, h)), c2 ? 34 + c.pos.distanceTo(c2.pos) * 0.75 : 25, c2 ? -4 : lerp(1.5, -5, smooth(8, 50, h))); }
    else { const q = c2 && (c.stage === 'dive' || c.stage === 'roll') ? c2 : c, k = STAGES.findIndex(z => z[0] === q.stage), D = [[0.5, 19, 0.16, 3], [0.6, 17, 0.12, 2.6], [0.28, 16, 0.12, 2.3], [0.2, 13.5, 0.14, 2.3], [0.3, 10.5, 0.3, 2.6], [0.75, 19, 0.24, 1.6]][Math.max(0, k)]; orbit(q.pos.clone().add(dirOf(q.yaw).multiplyScalar(k >= 5 || k < 0 ? 6 : 2.5)), q.yaw + Math.PI + D[0], D[2], D[1], D[3]); if (look.cut !== q.t.i + s.t0) { look.cut = q.t.i + s.t0; ease = 999; } }
  } else if (s.cine && scene === 'play') { const c = s.cine, e = c.t.esc, late = c.s > 1.9 && e && e.s !== 'gone'; orbit(late ? e.p : c.at, late ? (e.a ?? c.yaw) + 2.5 : c.yaw + c.s * 0.22, late ? 0.3 : 0.4, late ? 11 : 20, late ? 1.4 : 3); ease = late ? 6 : 3.5; }
  else if (scene === 'play' && s.phase !== 'aim' && s.shells.length) { const p = s.shells[Math.min(2, s.shells.length - 1)], v = p.v; orbit(p.p, Math.atan2(v.x, v.z) + 0.55 + look.off, v.y < 0 ? 0.42 : 0.2, 21 + clamp(p.p.y - terrain.height(p.p.x, p.p.z), 0, 25) * 0.35, 0); ease = 4.5; }
  else if (scene === 'play' && s.phase !== 'aim' && s.last && s.pt > 0.2) orbit(s.last, look.yaw, 0.42, 29, 1);
  else if ((scene === 'results' || scene === 'over') && s.party) { const q = s.party, n = q.d.length, c = q.c.clone().setY(q.c.y + (q.onTank ? 2.4 : 0.4)), k = q.yaw + Math.PI + Math.sin(q.t * 0.35) * 0.3 + look.off; orbit(c.addScaledVector(V3(Math.cos(k), 0, -Math.sin(k)), 1.9 + n * 0.55), k, 0.13, 8.5 + n * 1.7, 1.5); ease = q.cut ? 2.6 : 999; q.cut = 1; }
  else if (scene === 'results' || scene === 'over' || look.view === 'wide') orbit(V3(0, 0, 0).add(look.pan), (s.turn >= 0 && scene === 'play' ? cur().hull : s.t * 0.05) + look.off, Math.max(frac, 0.55) + 0.25, (scene === 'play' ? 118 : 92) * mapScale());
  else { const t = cur(), F = foes(t); if (look.view === 'flag' && s.flags) { const f = s.flags[look.fl]; orbit(f.pos.clone().add(look.pan), (flat(f.pos, t.pos) > 3 ? Math.atan2(f.pos.x - t.pos.x, f.pos.z - t.pos.z) : t.yaw) + look.off, frac + 0.25, look.dist * 1.35); } else if (look.view === 'target' && F.length) { const f = F[(look.tgt || 0) % F.length]; orbit(f.pos.clone().add(look.pan), Math.atan2(f.pos.x - t.pos.x, f.pos.z - t.pos.z) + look.off, frac + 0.35, look.dist * 1.35); } else orbit(t.pos.clone().add(look.pan).add(dirOf(t.yaw).multiplyScalar(5)), t.yaw + look.off, frac, look.dist, 3.2); }
  if (!(scene === 'play' && s.phase === 'drop' && s.pt < 6)) for (const u of [0.35, 0.55, 0.75, 0.9]) { const x = lerp(at.x, want.x, u), z = lerp(at.z, want.z, u), box3 = scene === 'play' && s.phase !== 'drop' && s.phase !== 'aim' && s.crates.find(c => !c.dead && inCrate(c, V3(x, c.pos.y + 1, z), 0.8)), d = box3 ? box3.pos.y + CH + 0.8 - lerp(at.y, want.y, u) : terrain.solid(x, z) ? terrain.height(x, z) + 0.8 - lerp(at.y, want.y, u) : 0; if (d > 0) want.y += d / u; }
  if (terrain.solid(want.x, want.z)) want.y = Math.max(want.y, terrain.height(want.x, want.z) + 1.6); const k = 1 - Math.exp(-ease * dt); look.pos.lerp(want, k); look.at.lerp(at, Math.min(1, k * 1.35)); if (terrain.solid(look.pos.x, look.pos.z)) look.pos.y = Math.max(look.pos.y, terrain.height(look.pos.x, look.pos.z) + 1.2); look.shake *= Math.exp(-dt * 4);
  cam.position.copy(look.pos).add(V3(vr(-1, 1), vr(-1, 1), vr(-1, 1)).multiplyScalar(look.shake * 0.45)); cam.lookAt(look.at);
}
function buildAim() { // the live target: a crosshair where the shell lands, and a ring as wide as the gusts can push it
  const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthTest: false, fog: false }), put = (geo, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.renderOrder = 7; g.add(o); return o; };
  g.userData = { m, ring: put(new THREE.TorusGeometry(1, 0.045, 6, 56).rotateX(Math.PI / 2)), pin: put(new THREE.ConeGeometry(0.7, 1.5, 4).rotateX(Math.PI), 0, 3.4, 0) }; put(ball(0.42, 10)); for (let i = 0; i < 4; i++) put(i % 2 ? box(1.5, 0.12, 0.24) : box(0.24, 0.12, 1.5), Math.sin(i * 1.571) * 1.55, 0, Math.cos(i * 1.571) * 1.55); g.visible = false; return g;
}
const reachOf = w => (CONFIG[w + '_r'] ? tune[w + '_r'] : 5) * 1.25;
function guides() { // the whole arc with the steady wind in it, the live target, the lightning marks
  const s = state, live = scene === 'play' || scene === 'pause', aim = scene === 'play' && s.phase === 'aim'; let n = 0; aimMark.visible = shotMark.visible = false; s.aim = null;
  strikeMarks.forEach((m, i) => { const k = (s.strikes || [])[i]; m.visible = !!k && live; if (k) { m.position.set(k.x, terrain.height(k.x, k.z) + 0.6, k.z); m.rotation.y = s.t; } });
  if (aim && cur().human && !cur().chute && cur().act !== 'move' && !WEAPONS[cur().slot].self) {
    const t = cur(), p = muzzle(t), v = shotVel(t), o = new THREE.Object3D(), P = [p.clone()]; let hit = null, T = 0;
    for (; T < tune.preview_time; T += 1 / 30) { fly(p, v, 1 / 30, s.wind.x, s.wind.z, t.slot); if (T > 0.2 && (s.tanks.some(q => q !== t && q.alive && Math.hypot(p.x - q.pos.x, p.y - q.pos.y - 1.2, p.z - q.pos.z) < 2.1) || s.crates.some(c => !c.dead && inCrate(c, p, 0)))) { hit = p.clone(); break; } if (terrain.solid(p.x, p.z) && p.y < terrain.height(p.x, p.z) && p.y > terrain.at(terrain.B, p.x, p.z) - 1) { hit = p.clone().setY(terrain.height(p.x, p.z)); break; } if (p.y < -30 || Math.abs(p.x) > 340 || Math.abs(p.z) > 340) break; P.push(p.clone()); }
    let len = 0; for (let i = 1; i < P.length; i++) len += P[i].distanceTo(P[i - 1]); const gap = Math.max(1.6, len / 118), slide = (s.t * 5) % gap; let run = gap - slide; for (let i = 1; i < P.length && n < 120; i++) { const l = P[i].distanceTo(P[i - 1]); run += l; if (run >= gap) { run -= gap; o.position.copy(P[i]).lerp(P[i - 1], Math.min(1, run / l)); o.scale.setScalar(clamp(o.position.distanceTo(cam.position) * 0.028, 0.6, 3)); o.updateMatrix(); dots.setMatrixAt(n++, o.matrix); } }
    dots.instanceMatrix.needsUpdate = true;
    if (hit) { const F = s.tanks.filter(q => q.alive && q !== t && q.pos.distanceTo(hit) < reachOf(t.slot) + 1.4), foe = F.find(q => q.team !== t.team), pal = F.find(q => q.team === t.team), self = t.pos.distanceTo(hit) < reachOf(t.slot) + 1, col = self || (pal && !foe) ? 0xff4d6a : foe ? 0x7dff6a : 0xfff0c0, z = clamp(hit.distanceTo(cam.position) * 0.026, 0.8, 4), spread = WEAPONS[t.slot].flat ? 0 : 0.5 * tune.wind_push * s.gust * steady(t) * T * T, u = aimMark.userData; u.m.color.set(col); aimMark.visible = true; aimMark.position.copy(hit).setY(hit.y + 0.4); aimMark.scale.setScalar(z); u.ring.scale.setScalar(Math.max(2.6, spread / z)); u.pin.position.y = 3.6 + Math.sin(s.t * 5) * 0.4; u.pin.rotation.y = s.t * 2; s.aim = { p: hit, h: self ? 'Too close to you!' : foe ? `On target: ${esc(foe.name)}` : pal ? `Careful: ${esc(pal.name)}` : `${Math.round(flat(hit, t.pos))} m`, c: '#' + u.m.color.getHexString() }; }
  }
  if (aim && n && !s.aim) s.aim = { p: cur().pos.clone().add(V3(0, 5, 0)), h: 'This shot misses the island', c: '#ff8a70' };
  dots.count = n; zoneWall.visible = !!s.zone; if (s.zone) { const r = lerp(zoneWall.scale.x, s.zone, 0.03); zoneWall.scale.set(r, 1, r); }
  if (scene === 'play' && s.phase === 'drop' && s.pt > 1.6) { const c = s.crates.find(q => q.t.human && q.stage === 'fall'); if (c) { shotMark.visible = true; const f = Math.max(0, c.pos.y - terrain.height(c.pos.x, c.pos.z)) / tune.drop_speed; const x = c.pos.x + c.vx * f, z = c.pos.z + c.vz * f; shotMark.position.set(x, terrain.height(x, z) + 0.7, z); } }
}

// ---- Screens -------------------------------------------------------------------------------------
const uiEl = document.getElementById('ui'), tagsEl = document.getElementById('tags'), tagEls = new Map(); let nums = [];
const pips = n => `<span class="pips" title="Mastery ${n} of 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < n ? 'f' : ''}"></i>`).join('')}</span>`;
function floatNum(p, s, c) { const e = document.createElement('div'); e.className = 'num'; e.textContent = s; e.style.color = c; tagsEl.append(e); nums.push({ e, p: p.clone().add(V3(0, 4, 0)), t: 0 }); }
let picking = 0;
function ui() {
  const s = state; let h = '';
  if (scene === 'title') h = `<div class="title"><h1>One Shot<span>If You Can</span></h1><p>Fall from the sky. Shell each other. Mind the hole.</p><div class="panel"><div class="modes">${Object.entries(MODES).map(([k, m]) => `<button data-a="mode" data-v="${k}" class="${setup.mode === k ? 'on' : ''}">${m[0]}<small>${TOUCH ? m[1].replace('one keyboard', 'one screen') : m[1]}</small></button>`).join('')}</div>
    ${setup.mode !== 'duel' ? `<label class="row">Computer level <input type="range" min="1" max="10" value="${setup.level}" data-r="level"><b id="lv">${setup.level}</b></label>` : ''}${setup.mode === 'team' || setup.mode === 'royale' ? `<label class="row">Players here <input type="range" min="1" max="8" value="${setup.humans}" data-r="humans"><b id="hv">${setup.humans}</b></label>` : ''}
    ${setup.mode === 'team' ? `<div class="goals">${[['wreck', 'Wreck the team'], ['flag', 'Flag capture']].map(([k, n]) => `<button data-a="goal" data-v="${k}" class="${setup.goal === k ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}<div class="row maps"><span>Map</span><button data-a="map" data-v="-1" aria-label="Previous map">&lt;</button><b>${setup.map === 'random' ? 'Surprise me' : MAPS[setup.map].name}</b><button data-a="map" data-v="1" aria-label="Next map">&gt;</button></div><button class="go" data-a="start">Choose driver and tank</button>${TOUCH ? '<p class="keys">Thumb pads aim, drive and fire. Drag to look around, pinch to zoom.</p>' : `<p class="keys">A D turret, W S barrel, Q E power (Shift: fine)<br>1 to 8 weapon, Space fire, arrows drive<br>C target view, B whole island, V back${setup.mode === 'team' && setup.goal === 'flag' ? ', F flags' : ''}<br>Drag to orbit, right-drag to pan, wheel to zoom<br>P pause, M mute</p>`}</div></div>`;
  else if (scene === 'loadout') { const p = setup.picks[picking], H = humansIn(), team = setup.mode === 'team', leader = !team || picking < 2; h = `<div class="load"><div class="panel"><h2 style="color:${HEX(shade(team ? COLORS[picking % 2] : COLORS[picking], 1.35))}">Player ${picking + 1}${team ? (picking % 2 ? ', blue team' : ', red team') : ''}</h2><h3>Driver</h3><div class="cards">${Object.entries(DRIVERS).map(([k, d]) => `<button class="card ${p.driver === k ? 'on' : ''}" data-a="driver" data-v="${k}">${d.name}${pips(levelOf(xpOf(k, p.tank)))}<small>${d.line}</small></button>`).join('')}</div><h3>Tank</h3><div class="cards">${Object.entries(TANKS).map(([k, d]) => `<button class="card ${p.tank === k ? 'on' : ''}" data-a="tank" data-v="${k}">${d.name}${pips(levelOf(xpOf(p.driver, k)))}<small>${d.line}</small></button>`).join('')}</div><p class="keys" style="margin-top:10px">Diamonds show how well this driver knows each tank. They fill as you play it: more damage, armour and aim.</p></div>
    <div class="panel arms"><h2>${team ? 'Team weapons' : 'Weapons'}${leader ? '<button class="dice" data-a="dice">Surprise me</button>' : ''}</h2><h3>${leader ? `Pick ${PICKS}: ${p.weps.length} chosen` : `Player ${picking % 2 + 1} picks for your team`}</h3><div class="cards two"><button class="card wep on" disabled style="opacity:1">${icon('thumper')}<span>Thumper<small>${WEAPONS.thumper.line}</small></span><span>free</span></button>${SPECIALS.map(k => { const on = (leader ? p : setup.picks[picking % 2]).weps.includes(k); return `<button class="card wep ${on ? 'on' : ''}" data-a="wep" data-v="${k}" ${leader ? '' : 'disabled'}>${icon(k)}<span>${WEAPONS[k].name}<small>${WEAPONS[k].line}</small></span><span>${CONFIG[k + '_ammo'].value * (team ? 3 : 1)} shot${CONFIG[k + '_ammo'].value * (team ? 3 : 1) > 1 ? 's' : ''}</span></button>`; }).join('')}</div></div></div><div class="foot"><button data-a="back">Back</button><button class="go" data-a="ready" ${p.weps.length === PICKS ? '' : 'disabled'}>${picking + 1 < H ? 'Next player' : 'Board the plane'}</button></div>`; }
  else if (scene === 'play' || scene === 'pause') {
    const t = s.turn >= 0 ? cur() : null, drop = s.phase === 'drop', c = t ? HEX(t.color) : HEX(COLORS[0]);
    h = `<div class="panel roster">${s.tanks.map(o => `<div class="rost ${o.alive ? '' : 'dead'}" style="--c:${HEX(shade(o.color, 1.15))}">${esc(o.name)} ${s.flags && s.flags.some(f => f.by === o) ? FLAG_IC : ''}<span style="float:right">${Math.ceil(o.hp)}</span><div class="bar"><i style="width:${o.hp / o.max * 100}%"></i></div></div>`).join('')}</div><div class="panel top" style="--c:${c}"><b>${drop ? 'Dropping in' : esc(t.name) + (s.phase !== 'aim' ? ' fires' : t.human ? ', your turn' : ' is aiming')}</b><div class="sub">Round ${s.round}${s.flags ? ` of ${tune.flag_rounds}` : ''}, ${WX[s.wx].name.toLowerCase()}${s.zone ? `, safe ground ${Math.round(s.zone)} m` : ''}</div>${s.flags ? `<div>Flags: red ${s.score[0]}, blue ${s.score[1]} <span class="sub">(first to ${tune.flag_wins})</span></div>` : ''}<div class="clock"><i id="ck"></i></div></div><div class="panel wind"><svg viewBox="-40 -40 80 80"><circle r="36" fill="none" stroke="#6b5a44" stroke-width="2"/><g id="wa"><path d="M0-28 13 0H5v24H-5V0h-8z" fill="#ffb347"/></g></svg><b>Wind ${Math.round(s.wind.v || 0)}</b><small>${s.gust > 0.4 ? 'gusts of ' + Math.round(s.gust) : 'steady'}</small></div>`;
    if (s.phase === 'aim' && t.human) h += `<div class="panel console"><div class="gauges"><div>Barrel <b id="ga"></b></div><div>Power <b id="gp"></b><div class="bar" style="--c:#ffb347"><i id="gb"></i></div></div><div>Fuel <b id="gf"></b></div></div><div class="slots ${t.act === 'move' ? 'off' : ''}">${weaponsOf(t).map((k, i) => `<button data-a="slot" data-v="${k}" class="${t.slot === k ? 'on' : ''}"><b class="kn">${i + 1}</b>${icon(k)}<div>${WEAPONS[k].name}</div><small>${t.ammo[k] > 900 ? 'no limit' : t.ammo[k] + ' left'}</small></button>`).join('')}</div><button class="go fire" data-a="fire">${t.act === 'move' ? 'End<br>move' : WEAPONS[t.slot].use ? 'Use' : WEAPONS[t.slot].self ? 'Raise' : 'Fire'}</button></div>`;
    const hint = drop ? (s.crates.some(q => q.t.human && q.stage === 'fall') ? (s.tanks.filter(q => q.human).length > 1 ? TOUCH ? 'P1 steers on the left, P2 on the right' : 'P1 steers with W A S D, P2 with the arrows' : TOUCH ? 'Steer your container with the pad' : 'Steer your container: W A S D or arrows') : TOUCH ? 'Tap to skip' : 'Space to skip') : s.phase === 'aim' && t.human ? (t.act === 'move' ? 'Moving this turn, so no shooting. ' + (TOUCH ? 'Tap End move when you are there.' : 'Space ends the move.') : t.chill ? 'Frozen solid: no driving, weak shots' : (s.flags && flagHint(t)) || (moveOnly() && s.round === 1 ? 'Move or attack: ' + (TOUCH ? 'drive with the right pad' : 'drive with the arrows') + ', or fire. Not both.' : s.round === 1 ? 'The target shows where it lands. Gusts can push it inside the ring.' : `${WX[s.wx].name}: ${WX[s.wx].tip}`)) : ''; if (hint) h += `<div class="hint" style="${drop ? 'bottom:40px' : ''}">${hint}</div>`; if (s.note && scene === 'play') h += `<div class="big" style="color:${s.note.c}">${esc(s.note.text)}</div>`; if (scene === 'pause') h += `<div class="panel mid"><h2>Paused</h2><button class="go" data-a="resume">Back to it</button><button data-a="mute">${muted ? 'Turn sound on' : 'Turn sound off'}</button><button data-a="menu">Leave the match</button></div>`;
  } else if (scene === 'over' || scene === 'results') h = `<div class="panel mid end"><h2>${esc(s.gained)}</h2><p>${s.flagWin ? (scene === 'results' ? s.score[0] === s.score[1] ? 'Flags level. Damage decided it.' : `Flags home ${s.score[s.winner]} to ${s.score[1 - s.winner]}. Hang them up.` : s.winner === null ? 'Dead level, flags and damage. Go again.' : s.score[0] === s.score[1] ? 'Flags level. They did more damage.' : 'They got your flag home. Awkward.') : scene === 'results' ? 'Last tank standing. The others are walking home.' : 'Your driver got away. The tank did not.'}</p><table><tr><th>Driver</th><th>Tank</th><th>Damage</th><th>Hits</th>${s.flags ? '<th>Flags</th>' : ''}</tr>${s.tanks.slice().sort((a, b) => b.dealt - a.dealt).slice(0, 8).map(t => `<tr><td>${esc(t.name)}</td><td>${t.T.name}</td><td>${Math.round(t.dealt)}</td><td>${t.hits}</td>${s.flags ? `<td>${t.caps || 0}</td>` : ''}</tr>`).join('')}</table>${s.xp.map(x => `<p>${DRIVERS[x.t.driver].name.split(' ')[0]} learned the ${x.t.T.name}: +${x.xp} experience ${pips(x.lv)}${x.up ? ' <b style="color:var(--hot)">New level!</b>' : ''}</p>`).join('')}<div class="row"><button class="go" data-a="again">Rematch</button><button data-a="menu">Change setup</button></div></div>`;
  const y = [...uiEl.querySelectorAll('.panel')].map(e => e.scrollTop), was = uiEl.dataset.s; uiEl.dataset.s = scene + picking; uiEl.innerHTML = h; if (was === uiEl.dataset.s) uiEl.querySelectorAll('.panel').forEach((e, k) => { if (y[k]) e.scrollTop = y[k]; });
}
const flagHint = t => { const own = state.flags[t.team], foe = state.flags[1 - t.team]; return foe.by === t ? 'You have their flag. Drive it back to your base.' : own.by ? `${esc(own.by.name)} has your flag. Stop them!` : own.s === 'down' ? 'Your flag is on the ground. Touch it to send it home.' : state.round === 1 ? 'Move or attack, not both. Drive to grab their flag; ' + (TOUCH ? 'the flag button' : 'F') + ' looks at it.' : ''; };
const fillPicks = () => { for (const p of setup.picks) { p.weps = p.weps.filter(w => WEAPONS[w]); for (const w of SPECIALS) if (p.weps.length < PICKS && !p.weps.includes(w)) p.weps.push(w); } };
const goLoad = () => { while (setup.picks.length < humansIn()) setup.picks.push(newPick(setup.picks.length)); fillPicks(); picking = 0; scene = 'loadout'; look.off = 0; restage(); ui(); }, restage = () => showStage(setup.picks[picking], setup.mode === 'team' ? COLORS[picking % 2] : COLORS[picking]);
const ready = () => { if (setup.picks[picking].weps.length !== PICKS) return; if (picking + 1 < humansIn()) { picking++; restage(); ui(); } else newMatch(); };
const act = {
  mode(v) { setup.mode = v; ui(); }, goal(v) { setup.goal = v; ui(); }, start() { goWide(); goLoad(); }, mute() { setMuted(!muted); ui(); }, back() { if (picking) { picking--; restage(); ui(); } else { scene = 'title'; ui(); } }, driver(v) { setup.picks[picking].driver = v; restage(); ui(); }, tank(v) { setup.picks[picking].tank = v; restage(); ui(); }, ready,
  map(v) { const L = ['random', ...Object.keys(MAPS)], i = L.indexOf(setup.map); setup.map = L[(i + +v + L.length) % L.length]; save(); toTitle(); }, dice() { const a = SPECIALS.slice(), w = []; while (w.length < PICKS) w.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); setup.picks[picking].weps = w; ui(); },
  wep(v) { const w = setup.picks[picking].weps, i = w.indexOf(v); if (i >= 0) w.splice(i, 1); else { if (w.length >= PICKS) w.shift(); w.push(v); } ui(); }, slot(v) { if (state.phase === 'aim' && cur().human) { cur().slot = v; ui(); } }, fire() { if (state.phase === 'aim' && cur().human) pull(cur()); }, resume() { scene = 'play'; ui(); }, menu: toTitle, again: newMatch,
};
uiEl.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { sfx.click(); act[b.dataset.a](b.dataset.v); if (document.activeElement) document.activeElement.blur(); } });
uiEl.addEventListener('input', e => { const k = e.target.dataset.r; if (k) { setup[k] = +e.target.value; document.getElementById(k === 'level' ? 'lv' : 'hv').textContent = setup[k]; } });
function project(p, e, low = -1e4) { // low: keep the label at least this far down the screen
  const v = p.clone().project(cam); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { e.style.display = 'none'; return; } e.style.display = ''; e.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${Math.max(low, (0.5 - v.y * 0.5) * innerHeight)}px) translate(-50%,-100%)`; }
function hud() {
  drawPad();
  const s = state, $ = id => document.getElementById(id); if (scene === 'play' && s.turn >= 0) { const t = cur(); if ($('ck')) $('ck').style.width = (s.phase === 'aim' ? clamp(s.left / tune.turn_time, 0, 1) * 100 : 0) + '%'; if ($('ga')) { $('ga').textContent = Math.round(t.pitch * 57.3) + '°'; $('gp').textContent = Math.round(t.power); $('gb').style.width = t.power + '%'; $('gf').textContent = Math.round(t.fuel) + ' m'; } } if ($('wa')) $('wa').setAttribute('transform', `rotate(${-angDiff(Math.atan2(s.wind.x, s.wind.z), look.yaw) * 57.3})`);
  const list = scene === 'figures' ? s.labels.map((l, i) => ({ k: 'f' + i, h: l[0], p: l[1] })) : scene === 'play' && s.phase !== 'drop' ? s.tanks.filter(t => t.alive).map(t => ({ k: 't' + t.i, h: `${esc(t.name)}<div class="bar" style="--c:${HEX(shade(t.color, 1.2))}"><i style="width:${t.hp / t.max * 100}%"></i></div>`, p: t.pos.clone().add(V3(0, 5.2, 0)) })) : [];
  if (s.flags && scene === 'play') for (const f of s.flags) if (!f.by) list.push({ k: 'g' + f.team, h: `<b style="color:${HEX(shade(COLORS[f.team], 1.5))}">${TEAM[f.team]} flag</b>`, p: f.pos.clone().add(V3(0, 6.2, 0)) });
  if (s.aim && scene === 'play') list.push({ k: 'aim', h: `<b style="color:${s.aim.c}">${s.aim.h}</b>`, p: s.aim.p.clone() }); if (scene !== 'title') for (const t of s.tanks) if (t.esc && t.esc.sayT > 0 && t.esc.s !== 'air') list.push({ k: 's' + t.i, h: `<span class="say">${esc(t.esc.say)}</span>`, p: t.esc.p.clone().add(V3(0, 3.6, 0)) });
  for (const [k, e] of tagEls) if (!list.some(l => l.k === k)) { e.remove(); tagEls.delete(k); } for (const l of list) { let e = tagEls.get(l.k); if (!e) { e = document.createElement('div'); e.className = 'tag'; tagsEl.append(e); tagEls.set(l.k, e); } if (e.dataset.h !== l.h) { e.innerHTML = l.h; e.dataset.h = l.h; } project(l.p, e, l.k === 'aim' ? (document.body.classList.contains('phone') ? 72 : 125) : undefined); if (l.k === 'aim') e.style.marginTop = '54px'; } nums = nums.filter(n => { if (n.t > 1.5) { n.e.remove(); return false; } project(n.p, n.e); n.e.style.opacity = clamp((1.5 - n.t) * 2, 0, 1); return true; });
}

// ---- Scenes --------------------------------------------------------------------------------------
const hazeC = new THREE.Color();
function ambient(dt) {
  const W = WX[state.wx], k = Math.min(1, dt * 0.8), u = skyU, to = (o, v) => { o.value = lerp(o.value, v, state.t < 0.1 ? 1 : k); }; u.t.value += dt; to(u.dark, W.dark); to(u.clear, W.clear || 0); to(u.hk, W.hk || 0); if (W.haze) u.haze.value.lerp(hazeC.set(W.haze), state.t < 0.1 ? 1 : k * 2); const h = u.hk.value, c = u.clear.value, d = u.dark.value;
  world.fog.density = lerp(world.fog.density, W.fog, state.t < 0.1 ? 1 : k); world.fog.color.copy(FOG).lerp(hazeC.set(0x9fb8c9), c * 0.7).lerp(u.haze.value, h); sun.intensity = lerp(3.1, 1.5, d) * (1 - h * 0.45) + c * 0.7 + u.flash.value * 3; hemi.intensity = lerp(1.5, 1.2, d) + h * 0.35 + u.flash.value * 2; if (rainGain) rainGain.gain.value = 0.02 + (W.fall === 'rain' ? 0.1 : W.fall === 'hail' ? 0.12 : 0) + (state.wind.v || 0) * 0.0022;
  for (const n of nums) { n.t += dt; n.p.y += dt * 2; } fx.step(dt, look.pos, state.wind, W); camera(dt);
}
let lastPhase = '';
const scenes = {
  title: { update(dt) { state.t += dt; const u = stageFig.userData; poseDriver(u.d, 'idle', state.t); if (pressed('Enter')) goLoad(); ambient(dt); } },
  loadout: { update(dt) { state.t += dt; const u = stageFig.userData; poseDriver(u.d, 'idle', state.t); if (u.t.root.userData.drill) u.t.root.userData.drill.rotation.z += dt; if (pressed('Escape')) act.back(); else if (pressed('Enter')) ready(); if (scene === 'loadout') ambient(dt); } },
  figures: { update(dt) { state.t += dt; ambient(dt); } },
  play: { update(dt) {
    if (pressed('KeyP') || pressed('Escape')) { scene = 'pause'; ui(); return; } if (pressed('KeyC') || pressed('Tab')) { if (look.view === 'target') look.tgt = (look.tgt || 0) + 1; const n = state.turn >= 0 ? foes(cur()).length || 1 : 1; if (look.view === 'target' && look.tgt % n === 0) look.view = 'tank'; else { if (look.view !== 'target') look.tgt = 0; look.view = 'target'; } look.off = 0; look.pan.set(0, 0, 0); } if (pressed('KeyB')) { look.view = look.view === 'wide' ? 'tank' : 'wide'; look.off = 0; look.pan.set(0, 0, 0); } if (pressed('KeyF') && state.flags) { const foe = 1 - cur().team; if (look.view !== 'flag') { look.view = 'flag'; look.fl = foe; } else if (look.fl === foe) look.fl = 1 - foe; else look.view = 'tank'; look.off = 0; look.pan.set(0, 0, 0); } if (pressed('KeyV')) { look.view = 'tank'; look.off = 0; look.pitch = 0.42; look.dist = 22; look.pan.set(0, 0, 0); }
    const d = stepMatch(dt); const k = state.phase + (state.phase === 'drop' ? state.crates.some(c => c.t.human && c.stage === 'fall') : ''); if (k !== lastPhase && scene === 'play') { lastPhase = k; ui(); } ambient(state.cine ? d : dt); if (state.cine) camera(dt * 0.7);
  } },
  pause: { update(dt) { if (pressed('KeyP') || pressed('Escape')) { scene = 'play'; ui(); } camera(dt); } },
  over: { update(dt) { ends(dt); } }, results: { update(dt) { ends(dt); } },
};
function ends(dt) { state.t += dt; stepParty(dt); for (const t of state.tanks) { stepEscape(t, dt); poseTank(t, dt); } stepDebris(dt); if (pressed('KeyR') || pressed('Enter')) { newMatch(); return; } ambient(dt); }
function drawFrame() { guides(); hud(); renderer.shadowMap.autoUpdate = !LITE && !(state.tanks && state.tanks.length > 2); renderer.shadowMap.needsUpdate = (window.drawCount = (window.drawCount || 0) + 1) % 2 === 0; renderer.render(world, cam); }
