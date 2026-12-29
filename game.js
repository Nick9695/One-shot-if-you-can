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
// Full-colour ordnance illustrations, shared by loadout and live hotbar.
const ordnanceArt=(()=>{
  const k='#091f2c',g='#ffb917',l='#fff5cd',r='#fa4820',m='#6493ad',b='#40caff',p='#e065fb',a='#65e8ac';
  const d=(c,path,w=2.3)=>'<path fill="'+c+'" stroke-width="'+w+'" d="'+path+'"/>',
    o=(c,x,y,s,w=2.2)=>'<circle fill="'+c+'" cx="'+x+'" cy="'+y+'" r="'+s+'" stroke-width="'+w+'"/>',
    pen=(path)=>d('none',path),glint=path=>'<path stroke="#fff9de" stroke-width="2.4" d="'+path+'"/>',
    turn=(ang,s)=>'<g transform="rotate('+ang+' 24 24)">'+s+'</g>',
    star=d(g,'M23 3L29 16L45 14L34 26L44 41L26 35L14 45L15 31L3 25L16 20Z'),
    rocket=d(r,'M17 25L9 31V41L20 36H28L39 41V31L31 25Z')+d(m,'M16 33V17Q16 10 24 3Q32 9 32 17V33Z')+d(r,'M16 17Q16 10 24 3Q32 10 32 17Z')+d(g,'M15 29H33V35H15Z')+glint('M20 20V26'),
    repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join(''),
    scaled=(s,x,y,art)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+art+'</g>',
    rock=(x,y)=>'<g transform="translate('+x+' '+y+')">'+d('#c98852','M0 10L4 2L13 0L19 6L20 12L4 14Z')+d('#ffe096','M4 3L13 1L8 7L1 10Z',1)+'</g>';
  return {
    thumper:turn(38,d(g,'M17 33L24 45L31 33Z')+rocket),
    trident:repeat(3,i=>turn(i*39-39,scaled(.61,9.3,1,rocket))),
    mole:turn(45,d('#809aad','M13 18H35L32 27L24 45L16 27Z')+d(g,'M11 7H37V18H11Z')+pen('M15 24L34 19M18 31L32 26M21 37L28 34M17 8V16M31 8V16')),
    rampart:d('#9caf48','M2 42L7 29L15 21L31 20L44 32L46 42Z')+rock(4,29)+rock(22,27)+d(a,'M18 21V14H11L24 2L37 14H30V21Z'),
    palisade:d('#c5753f','M3 42V10H12V17H19V10H29V17H36V10H45V42Z')+pen('M3 24H45M3 33H45M14 24V33M34 24V33M24 33V42M24 18V24')+glint('M6 20H15M18 27H30M7 36H18'),
    ember:d(r,'M26 2Q27 14 35 19L37 11Q54 41 25 45Q0 45 9 17L15 24Q22 17 26 2Z')+d(g,'M23 19Q28 29 32 25Q39 39 25 43Q13 42 17 28L21 33Z',1.5)+d(l,'M23 41L25 31L29 39Z',0),
    pebble:pen('M3 25Q10 1 19 34Q25 13 34 32')+d(g,'M4 33L14 35L19 30L23 37L33 33L24 43H12Z')+o(m,34,19,10)+glint('M28 18L32 13'),
    caller:o(m,14,16,10)+o(m,25,11,9)+o(m,36,16,9)+d(m,'M10 19L22 9L35 13L39 22L10 22Z',0)+d(g,'M22 13H36L26 26H34L12 46L19 31H11Z'),
    drum:d(r,'M7 21H41V38Q24 47 7 38Z')+pen('M9 26L16 39L23 26L30 39L38 26')+'<ellipse cx="24" cy="21" rx="18" ry="6" fill="'+l+'"/>'+pen('M7 3L20 19M41 3L28 19')+o(g,20,19,3)+o(g,28,19,3),
    lode:turn(32,d(r,'M6 6H17V25C17 35 31 35 31 25V6H42V26C42 49 6 49 6 26Z')+d(l,'M6 6H17V16H6ZM31 6H42V16H31Z')+glint('M10 21L10 27')),
    umbrella:pen('M24 4V38Q24 47 16 42L15 38')+d(a,'M3 25Q6 6 24 6Q42 6 45 25Q38 20 33 25Q24 20 15 25Q8 20 3 25Z')+d(l,'M15 25Q14 12 24 6Q34 12 33 25Q24 20 15 25Z'),
    regret:star+o('#273745',24,25,16)+o(g,24,25,11)+repeat(3,i=>turn(120*i,d(k,'M23 24L18 17Q23 13 29 16L25 24Z',1)))+o(k,24,25,2),
    pin:turn(43,d('#b9763d','M21 3H27V45H21Z')+d('#ffbc62','M15 10Q24 7 33 10V38Q24 41 15 38Z')+glint('M19 13V34')),
    march:d(g,'M10 34V11L39 4V32H33V15L16 20V34Z')+o(r,10,35,7)+o(r,33,32,7),
    mail:d(r,'M3 20Q5 3 24 3Q43 3 45 20Z')+d(l,'M15 20Q15 7 24 3Q34 7 33 20Z')+pen('M4 20L16 30M44 20L32 30M24 20V30')+d(l,'M10 28H38V44H10Z')+pen('M10 28L24 38L38 28'),
    toot:d(g,'M4 22H19L35 10V40L19 29H4Z')+d(r,'M35 10Q49 22 35 40Z')+pen('M9 23V33H21V29M13 16V21M18 16V21')+glint('M22 25L30 20'),
    piano:turn(-14,d('#334557','M4 10Q14 1 29 10L44 12V39H4Z')+d(l,'M5 22H43V38H5Z')+repeat(5,i=>d(k,'M'+(10+i*7)+' 22h2v9h-2Z',1))),
    plug:o(p,24,24,20)+o('#443884',24,24,13)+o(k,24,24,6)+d(l,'M3 20L10 14L15 22H11Q11 38 31 40Q8 46 6 22ZM45 29L38 35L32 27H37Q36 11 17 9Q41 2 42 27Z',1.6),
    cold:repeat(6,i=>turn(i*60,d('#89efff','M21 25V17L14 11L17 8L21 11V3H27V11L31 8L34 11L27 17V25Z',1.8)))+o(l,24,24,5),
    hop:turn(-19,d(a,'M3 13H45V21Q39 24 45 27V36H3V27Q9 24 3 21Z')+pen('M34 14V35M12 30Q17 14 27 25M27 19V26H20')),
    tea:d(l,'M31 19Q49 15 43 29L33 34ZM5 18H36Q37 43 21 43Q4 43 5 18Z')+d('#ae6533','M5 18Q20 11 36 18Q20 26 5 18Z')+pen('M14 11Q19 9 14 4M24 10Q28 8 24 3')+d(a,'M18 24H24V29H29V34H24V39H18V34H13V29H18Z',1.3),
    ruler:turn(42,d(g,'M15 2H33V46H15Z')+repeat(7,i=>pen('M16 '+(6+i*5)+'h'+(i%2?5:9)))),
    hive:d(g,'M11 15Q13 5 24 5Q35 5 37 15Q44 19 40 25Q46 33 39 36Q36 44 24 44Q12 44 9 36Q2 33 8 25Q4 19 11 15Z')+pen('M11 15H37M8 25H40M9 36H39')+o(k,27,34,6),
    grumble:rock(2,27)+rock(25,27)+d(r,'M2 19H12L18 4L24 26L30 11L36 19H46V25H33L31 22L24 41L17 18L15 25H2Z'),
    thief:turn(33,d('#a4c9d7','M19 29V21Q7 11 20 3V13H28V3Q41 11 29 21V29L36 34L32 44H16L12 34Z')+o(k,24,37,3)),
    trap:d(m,'M4 30H44V43H4Z')+d(k,'M10 34H38V40H10Z')+d(r,'M18 4H30V17H40L24 36L8 17H18Z'),
    popper:d(p,'M4 44L13 14Q27 19 34 35Z')+d(g,'M9 30L12 22L24 38L16 40Z')+scaled(.52,22,0,star)+o(b,18,8,4)+o(r,40,28,4),
    dog:o('#48586c',24,28,16)+d('#bc734a','M17 16Q2 2 3 23L6 32ZM31 16Q46 2 45 23L42 32Z')+pen('M12 26L19 27M29 27L36 26')+o(r,24,34,4)+d(g,'M17 12V6H31V12Z'),
    jar:d(b,'M4 5H44L41 15L12 20L38 19L33 29L18 31L30 32L21 45L12 25L6 20L29 13L7 15Z')+glint('M11 9H35M17 25L31 23')
  };
})();
const comicIcon=k=>'<svg class="ic" aria-hidden="true" viewBox="0 0 48 48" stroke="#091f2c" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round">'+ordnanceArt[k]+'</svg>';

const SPECIALS = Object.keys(WEAPONS).slice(1), PICKS = 7, icon = comicIcon;
const MODES = { cpu: ['1 vs computer', 'You against one rival'], duel: ['1 vs 1', 'Two players, one keyboard'], team: ['4 vs 4', 'Wreck them or take their flag'], royale: ['Battle royale', 'Eight tanks, closing storm'] };
const HEX = c => '#' + new THREE.Color(c).getHexString();

// ---- Saved between matches: driver experience and the last setup --------------------------------
let mastery = {}, setup = { mode: 'cpu', goal: 'wreck', map: 'random', level: 4, humans: 1, picks: [] };
try { mastery = JSON.parse(localStorage.getItem('oneshot_mastery') || localStorage.getItem('mudfall_mastery')) || {}; setup = { ...setup, ...JSON.parse(localStorage.getItem('oneshot_setup') || localStorage.getItem('mudfall_setup')) }; } catch (e) { /* storage off: play without it */ }
if (!MAPS[setup.map]) setup.map = 'random';
const save = () => { try { localStorage.setItem('oneshot_mastery', JSON.stringify(mastery)); localStorage.setItem('oneshot_setup', JSON.stringify(setup)); } catch (e) { /* same */ } };
const xpOf = (d, t) => (mastery[d] && mastery[d][t]) || 0, levelOf = xp => { let n = 0; while (n < 5 && xp >= (n + 1) * (n + 2) / 2 * tune.xp_level) n++; return n; };
const humansIn = () => setup.mode === 'cpu' ? 1 : setup.mode === 'duel' ? 2 : clamp(setup.humans, 1, 8);
// Individual paints and team paints are independent saved preferences.
const validPaint = n => Number.isInteger(n) && !!PAINTS[n];
const defaultPaint = i => [0,2,1,3][i%4];
if (!Array.isArray(setup.teamPaint) || setup.teamPaint.length !== 2 ||
    !setup.teamPaint.every(validPaint) || setup.teamPaint[0] === setup.teamPaint[1]) setup.teamPaint = [0,2];
const teamPaint = i => PAINTS[setup.teamPaint[i%2]];
const paintFor = i => {
  if(setup.mode === 'team') return teamPaint(i);
  const choice = setup.picks[i]?.paint;
  return PAINTS[validPaint(choice) ? choice : defaultPaint(i)];
};
function matchPaint(i, humans, tanks) {
  if (setup.mode === 'team' || i < humans) return paintFor(i).hex;
  // Give computer opponents the least-used finishes first.
  const options = PAINTS.map(({hex}) => ({hex,used:tanks.filter(t=>t.color===hex).length}));
  return options.sort((a,b)=>a.used-b.used)[0].hex;
}
function choosePaint(value) {
  const n=Number(value);
  if (scene!=='loadout' || !validPaint(n)) return;
  if (setup.mode === 'team') {
    if (picking>1 || (picking===1 && setup.teamPaint[0]===n)) return;
    if (picking===0 && setup.teamPaint[1]===n) setup.teamPaint[1]=setup.teamPaint[0];
    setup.teamPaint[picking]=n;
  } else setup.picks[picking].paint=n;
  restage(); stageFig.userData.showTank=true; ui();
}
function paintPicker(team,leader) {
  const choice=paintFor(picking);
  if (!leader) return `<div class="paintLocked"><i style="--finish:${HEX(choice.hex)}"></i>${choice.name} team · Chosen by P${picking%2+1}</div>`;
  return `<div class="paintPicker" role="group" aria-label="${team?'Team color':'Tank color'}">${PAINTS.map((p,i)=>{
    const taken=team && picking===1 && i===setup.teamPaint[0];
    return `<button data-a="paint" data-v="${i}" style="--finish:${HEX(p.hex)}" aria-pressed="${p===choice}" ${taken?'disabled title="Other team" aria-label="'+p.name+' already taken by Team 1"':''}><i aria-hidden="true">${taken?'×':p===choice?'✓':''}</i>${p.name}</button>`;
  }).join('')}</div>`;
}

const newPick = i => ({ driver: Object.keys(DRIVERS)[i % 4], tank: Object.keys(TANKS)[i % 4], weps: ['trident', 'mole', 'rampart', 'ember', 'lode', 'march', 'piano'] });

// ---- Stage ---------------------------------------------------------------------------------------
let renderer, world, cam, sun, hemi, zoneWall, strikeMarks, dots, shotMark, aimMark, plane, scene, state, stageFig = null;
const look = { pos: V3(0, 40, 90), at: V3(), yaw: 0, pitch: 0.36, dist: 25, off: 0, view: 'tank', pan: V3(), shake: 0 };
function initStage() {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !CHEAP && !(LITE && devicePixelRatio >= 2), powerPreference: 'high-performance' }); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.shadowMap.enabled = !CHEAP; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  world = new THREE.Scene(); world.fog = new THREE.FogExp2(FOG, 0.0032); cam = new THREE.PerspectiveCamera(50, 1, 0.3, 1500); buildSky(world);
  if (!CHEAP) { const pm = new THREE.PMREMGenerator(renderer); world.environment = pm.fromScene(world, 0, 1, 1000).texture; world.environmentIntensity = 0.55; }
  hemi = new THREE.HemisphereLight(0xdff9ff, 0xb18169, 1.5); sun = new THREE.DirectionalLight(0xffedcd, 3.1); sun.position.set(70, 62, -48); sun.castShadow = true; sun.shadow.mapSize.setScalar(LITE ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -95, right: 95, top: 80, bottom: -80, near: 1, far: 260 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35; world.add(hemi, sun);
  terrain.init(world, CHEAP); fx.init(world, CHEAP); Ink.init(world);
  dots = new THREE.InstancedMesh(ball(0.16, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a8, fog: false }), 120); dots.frustumCulled = false; world.add(dots);
  zoneWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 60, 96, 1, true), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float t;varying vec2 u;${FBM}void main(){float a=fb(vec2(u.x*40.+t*6.,u.y*4.-t));gl_FragColor=vec4(.75,.62,1.,(1.-u.y)*(.12+a*.5));}` })); zoneWall.position.y = 18; world.add(zoneWall);
  const ringM = c => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, depthTest: false, fog: false }); for (const [r, w] of [[3.4, 0.11], [2.2, 0.06]]) { const o = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 40).rotateX(Math.PI / 2), m); o.renderOrder = 4; g.add(o); } for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(box(0.14, 0.1, 1.4), m); o.position.set(Math.sin(i * 1.571) * 3.6, 0, Math.cos(i * 1.571) * 3.6); o.rotation.y = i * 1.571; o.renderOrder = 4; g.add(o); } g.visible = false; world.add(g); return g; };
  strikeMarks = [0, 1, 2].map(() => ringM(0xbfd0ff)); shotMark = ringM(0xffb347); aimMark = buildAim(); world.add(aimMark); plane = buildPlane(); plane.visible = false; world.add(plane);
  const size = window.resizeView = () => { renderer.setPixelRatio(CHEAP ? 0.5 : Math.min(devicePixelRatio || 1, LITE ? 1.25 : 1.6, Math.sqrt(2300000/Math.max(1,innerWidth*innerHeight))) * (window.viewScale || 1)); renderer.setSize(innerWidth, innerHeight); cam.fov = TOUCH && Math.min(innerWidth, innerHeight) <= 540 && innerWidth > innerHeight ? 64 : 50; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); fx.fire.u.k.value = fx.smoke.u.k.value = renderer.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360); };
  addEventListener('resize', size); size();
  const touches = new Map(); let pinch = 0, moved = 0; // one finger or the mouse orbits; two fingers pan and pinch to zoom
  const panBy = (dx, dy) => { const f = dirOf(look.yaw), k = look.dist * 0.0016; look.pan.addScaledVector(f, dy * k); look.pan.add(V3(f.z, 0, -f.x).multiplyScalar(dx * k)); look.pan.clampLength(0, 90); }, spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('pointerdown', e => { if (!touches.size) moved = 0; touches.set(e.pointerId, { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.shiftKey }); if (touches.size === 2) { pinch = spread(); moved = 99; } try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* the finger already left */ } });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { if (!touches.delete(e.pointerId)) return; pinch = 0; if (n === 'pointerup' && TOUCH && !touches.size && moved < 12 && canSkip()) hit.add('Space'); });
  canvas.addEventListener('pointermove', e => { const d = touches.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (touches.size === 2) { const w = spread(); if (pinch > 0 && w > 0) look.dist = clamp(look.dist * pinch / w, 9, 150); pinch = w; panBy(dx / 2, dy / 2); } else if (touches.size === 1) { if (d.pan) panBy(dx, dy); else { look.off -= dx * 0.006; look.pitch = clamp(look.pitch + dy * 0.005, 0.06, 1.45); } } });
  canvas.addEventListener('wheel', e => { e.preventDefault(); look.dist = clamp(look.dist * (1 + Math.sign(e.deltaY) * 0.1), 9, 150); }, { passive: false });
}
function boot(name) { initStage(); scene = scenes[name] ? name : 'title'; if (scene === 'play' || scene === 'over' || scene === 'results' || scene === 'pause') { newMatch(); if (scene === 'play') { /* dropped straight in */ } else scene = 'title'; } if (scene === 'title' || scene === 'loadout') toTitle(); if (scene === 'figures') toFigures(); }

function clearMatch() { releaseSticks(); Mix.resetMatch();
  if (state) { for (const t of state.tanks || []) dropProp(t.esc); for (const m of state.mines || []) world.remove(m.g); for (const t of state.tanks || []) world.remove(t.model.root, t.drv.g, t.bike); for (const c of state.crates || []) {c.canopy?.traverse(o=>{o.geometry?.dispose();o.material?.dispose()}); world.remove(c.g)} for (const o of [...(state.shells || []), ...(state.debris || [])]) world.remove(o.m); for (const f of state.flags || []) world.remove(f.g, f.base); }
  if (stageFig) { world.remove(stageFig); stageFig = null; } fx.clear(); Ink.reset(); plane.visible = zoneWall.visible = shotMark.visible = aimMark.visible = false; for (const m of strikeMarks) m.visible = false; if (funnel) funnel.visible = false; dots.count = 0; tagsEl.innerHTML = ''; tagEls.clear();
}
const freshSeed = () => { seed = Number(params.get('seed')) || (window.GAME_CLOCK || CHEAP || params.get('manual') === '1' ? CONFIG.seed : (Date.now() ^ (performance.now() * 1000)) | 0); };
function setGround(big) { terrain.alloc(big ? 264 : 176, big ? 192 : 128); const k = mapScale(), c = sun.shadow.camera; Object.assign(c, { left: -95 * k, right: 95 * k, top: 80 * k, bottom: -80 * k, near: 1, far: 160 + 100 * k }); c.updateProjectionMatrix(); sun.position.set(70, 62, -48).multiplyScalar(k); }
function toTitle() { clearMatch(); freshSeed(); setGround(false); const map = setup.map === 'random' ? 'moor' : setup.map; terrain.generate(rng() * 1e6, map, true); terrain.pad(0, 0, 9, 40); terrain.burn.fill(0); terrain.H0.set(terrain.H); terrain.scatter(); state = { t: 0, tanks: [], crates: [], shells: [], debris: [], wind: { x: 5, z: 3 }, rain: 0, wx: 'clear' }; scene = 'title'; showStage({ driver: 'pip', tank: 'bulwark' }); ui(); }
function showStage(p, finish = paintFor(0).hex) {
  if (stageFig) world.remove(stageFig); stageFig = new THREE.Group(); const t = buildTank(p.tank,finish), d = buildDriver(p.driver); t.gun.rotation.x = -0.35; t.turret.rotation.y = 0.25; stageFig.add(t.root); d.g.position.set(-1.9, 0, 4.1); d.g.rotation.y = 0.3; d.g.scale.setScalar(1.5); stageFig.add(d.g); stageFig.userData = { t, d };
  if (scene === 'title') {
    d.g.position.set(2.49, 0, 4.18); d.g.rotation.y = -.68;
    t.turret.rotation.y = -.12;
    const key = new THREE.PointLight(0xffead1, 39, 10);
    key.position.set(-1.6, 5.2, 5.6); stageFig.add(key);
  } else if (scene === 'loadout') {
    const fill = new THREE.PointLight(0xffefd7, 18, 7);
    fill.position.copy(d.g.position).add(V3(-1.35, 4.2, 2.95));
    stageFig.add(fill);
  }
  const n = terrain.normal(0, 0); stageFig.position.set(0, terrain.height(0, 0) + 0.1, 0); stageFig.quaternion.setFromUnitVectors(V3(0, 1, 0), n); world.add(stageFig);
}
function toFigures() {
  clearMatch(); setGround(false); terrain.generate(5); terrain.pad(0, 0, 9, 46); state = { t: 0, tanks: [], crates: [], shells: [], debris: [], wind: { x: 2, z: 1 }, rain: 0, wx: 'clear', labels: [] }; const g = stageFig = new THREE.Group(); world.add(g);
  Object.keys(TANKS).forEach((k, i) => { const t = buildTank(k,PAINTS[i].hex); t.root.position.set(-13.5 + i * 9, 9, 0); t.root.rotation.y = 0.75; g.add(t.root); state.labels.push([TANKS[k].name, t.root.position.clone().add(V3(0, -1, 3.4))]); });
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
    const human = i < H, p = human ? setup.picks[i] : { driver: pick(Object.keys(DRIVERS)), tank: pick(Object.keys(TANKS)), weps: cpuW() }, team = setup.mode === 'team' ? i % 2 : i, color = matchPaint(i, H, state.tanks), T = TANKS[p.tank], lv = human ? levelOf(xpOf(p.driver, p.tank)) : 0;
    let sx, sz; if (n === 2) { sx = (i ? 1 : -1) * lerp(32, 46, rng()); sz = lerp(-16, 16, rng()); } else if (setup.mode === 'team') { const k = i >> 1; sx = (team ? 1 : -1) * lerp(26, 48, rng()); sz = -30 + k * 20 + lerp(-3, 3, rng()); } else { const a = i / 8 * TAU + 0.3; sx = Math.cos(a) * 46; sz = Math.sin(a) * 31; } if (n === 8) { sx *= K; sz *= K; } for (let q = 0; q < 90 && !roomy(sx, sz); q++) { sx = lerp(sx, Math.sign(sx) * 44 * K, 0.08) + lerp(-2, 2, rng()); sz = sz * 0.94 + lerp(-2, 2, rng()); }
    const t = { i, human, team, color, driver: p.driver, kind: p.tank, T, lv, name: human ? (H > 1 ? `P${i + 1} ` : '') + DRIVERS[p.driver].name.split(' ')[0] : DRIVERS[p.driver].name.split(' ')[0] + ' CPU' + (n > 2 ? ' ' + (i + 1) : ''), pos: V3(sx, tune.drop_height, sz), vy: 0, kv: V3(), hull: 0, yaw: 0, pitch: 0.8, power: 60, slot: 'thumper', shield: 0, alive: true, dealt: 0, hits: 0, fuel: 0, model: buildTank(p.tank,color), drv: buildDriver(p.driver), bike: buildBike(shade(color, 1.2)), learn: {} };
    t.max = t.hp = T.hp + lv * tune.mastery_hp; if (setup.mode === 'team') { if (!state.pools[team]) { state.pools[team] = { thumper: 999 }; for (const w of p.weps) state.pools[team][w] = tune[w + '_ammo'] * 3; } t.ammo = state.pools[team]; } else { t.ammo = { thumper: 999 }; for (const w of p.weps) t.ammo[w] = tune[w + '_ammo']; }
    const c = buildCrate(color); c.canopy=dropCanopy();c.g.add(c.canopy); c.hp = tune.crate_hp; c.t = t; c.yaw = Math.atan2(-sx, -sz); c.spin = (rng() < 0.5 ? -1 : 1) * lerp(1.1, 2, rng()); c.vx = c.vz = 0; c.wait = 0.9 + (n > 2 ? i * 0.12 : i * 0.35); c.stage = 'fall'; c.st = 0; c.pos = t.pos; c.g.position.copy(t.pos); t.crate = c; state.crates.push(c); world.add(c.g, t.model.root, t.drv.g, t.bike); t.model.root.visible = false; t.model.root.scale.setScalar(0.82); state.tanks.push(t); if (n > 2 || LITE) [c.g, t.model.root, t.bike].forEach(fewerShadows);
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
  weather(false); lateNote(); s.turn = i; s.missedEdge=false; s.lastContact=null; const t = cur(); if (!t.alive) dropBack(t); t.act = null; t.moved = 0; s.phase = 'aim'; s.pt = 0; s.left = tune.turn_time; s.shooter = null; t.fuel = (s.flags ? tune.flag_fuel * (s.flags.some(f => f.by === t) ? tune.flag_carry : 1) : s.mode === 'team' ? tune.team_move : tune.fuel) * (s.mode === 'team' ? Math.sqrt(t.T.fuel) : t.T.fuel) * (WX[s.wx].slow || 1); t.spare = t.fuel * lerp(0.4, 0, (s.level - 1) / 9); t.ai = t.go = null; t.legs = t.drove = 0; roamPlan(t); t.chill = t.frozen > 0; if (t.chill) { t.frozen--; t.fuel = 0; } if (t.stung > 0) { t.stung--; Mix.effect(t.pos,"bees",.175,1.14); hurt(t, tune.hive_sting, t.stungBy, 'bees'); } if (s.twister && flat(s.twister, t.pos) < 7) { t.vy = 11; t.pos.y += 0.1; t.kv.add(V3(t.pos.x - s.twister.x, 0, t.pos.z - s.twister.z).normalize().multiplyScalar(13)); floatNum(t.pos, 'whoosh', '#dfe8ee'); } if (!t.ammo[t.slot]) t.slot = 'thumper'; look.view = 'tank'; look.off = 0; look.pan.set(0, 0, 0); look.pitch = 0.42; look.dist = 22;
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
  const w = t.slot, s = state; if (!(t.ammo[w] > 0)) return; if (t.ammo[w] < 900) t.ammo[w]--; events.push({ type: 'fire', by: t.i, w }); s.phase = 'shot'; s.hold = 0; s.pt = 0; s.last = null; s.missedEdge=false; { const a = rng() * TAU, m = rng() * s.gust * steady(t); s.gv = { x: Math.sin(a) * m, z: Math.cos(a) * m }; }
  Mix.launch(w,t.pos); if(WEAPONS[w].self) Ink.hit(w,t.pos); if (WEAPONS[w].use) { WEAPONS[w].use(t); ui(); return; } if (WEAPONS[w].self) { t.shield = tune.umbrella_hp; fx.ring(t.pos.x, t.pos.y + 1, t.pos.z, 5, 0x90e0c0); ui(); return; }
  const p = muzzle(t), v = shotVel(t); Ink.launch(w,p,v); if (WEAPONS[w].fan) for (const k of [-0.09, 0.09]) shell(p, shotVel(t, t.yaw + k), w, t, 1); shell(p, v, w, t); t.recoil = 1; look.shake = 0.35; const d = v.clone().normalize();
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
  state.lastContact=state.t; const wet = lerp(1, tune.rain_crater, state.rain), R = r * (opt.dig || 1) * wet * (t ? t.T.dig : 1); fx.boom(p.x, p.y, p.z, r, true, WEAPONS[t?.slot]?.c ?? 0x92d8ff);  look.shake = Math.max(look.shake, r * 0.13); state.last = p.clone(); if (opt.crater !== false) terrain.crater(p.x, p.y, p.z, R);
  for (const o of state.tanks) if (o.alive) { const c = o.pos.clone(); c.y += 1.1; const d = Math.max(0, c.distanceTo(p) - 1.4); if (d < r * 1.25) { const k = 1 - d / (r * 1.25), a = dmgOf(t || o, dmg) * Math.min(1, k * 1.35); hurt(o, a, t, 'blast'); const push = (opt.push || dmg * 0.09) * k, q = V3(o.pos.x - p.x, 0, o.pos.z - p.z); if (q.lengthSq() < 0.05) q.set(rng() - 0.5, 0, rng() - 0.5); o.kv.add(q.normalize().multiplyScalar(push)); if (opt.push) o.vy = push * 0.45, o.pos.y += 0.1; } }
  for (const c of state.crates) if (!c.dead && c.pos.distanceTo(p) < r + 3.5) hitCrate(c, dmg);
}
function hitCrate(c, d) { if (c.stage !== 'done') return; c.hp -= d; if (c.hp > 0) return sfx.clang(); c.dead = true; world.remove(c.g); sfx.clang(); c.g.updateMatrixWorld(true); for (const p of c.parts) scrap(p, V3(vr(-7, 7), vr(6, 14), vr(-7, 7))); Ink.hit("crate",c.pos,4); fx.boom(c.pos.x, c.pos.y + 1.5, c.pos.z, 4, false); }
function scrap(obj, v, hot) { world.attach(obj); state.debris.push({ m: obj, v, w: V3(vr(-5, 5), vr(-5, 5), vr(-5, 5)), hot, t: 0, r: 0.4 }); }
function hurt(t, d, by, why) {
  if (!t.alive) return; if (state.flags && state.flags.some(f => f.by === t)) d *= tune.flag_guard; d = Math.round(d); if (d <= 0) return; if (t.shield > 0) { const a = Math.min(t.shield, d); t.shield -= a; d -= a; sfx.clang(); if (d <= 0) return floatNum(t.pos, 'blocked', '#90e0c0'); }
  if (state.mode === 'team' && !state.flags) d = Math.round(d * (1 + tune.late_damage * Math.max(0, state.round - tune.late_round))); t.shaken = true; const real = Math.min(d, t.hp); t.hp -= real; floatNum(t.pos, '-' + d, why === 'fire' || why === 'bees' ? '#ff9a5a' : '#ffd9b0'); if (by && by.team !== t.team) { by.dealt += real; by.hits++; } events.push({ type: 'hurt', who: t.i, d, why }); if (t.hp <= 0) destroy(t, by); ui();
}
function destroy(t, by, fell) {
  t.alive = false; t.hp = 0; t.downAt = state.round; const { model: m, pos: p } = t; events.push({ type: 'destroyed', who: t.i }); state.cine = { t, at: p.clone(), s: 0, yaw: rng() * TAU, fell }; state.slow = 0.22; t.shield = 0;
  if (!fell) { m.root.updateMatrixWorld(true); Ink.hit("wreck",p,6); fx.boom(p.x, p.y + 1.2, p.z, 7, false); sfx.boom(9); look.shake = 1.4; scrap(m.turret, dirOf(t.hull).multiplyScalar(-6).setY(15), true); const parts = m.hull.children.filter(o => o.isMesh && !o.isInstancedMesh); for (let i = 1; i < parts.length; i += 2) scrap(parts[i], V3(vr(-9, 9), vr(5, 15), vr(-9, 9)), i % 3 === 0); m.hull.traverse(o => { if (o.isMesh) o.material = mat(0x1d1a18, 1, 0.1); }); terrain.crater(p.x, p.y + 1.5, p.z, 3); }
  world.add(t.drv.g); t.drv.g.visible = true; t.drv.g.rotation.set(0, t.hull, 0); t.esc = { s: 'air', t: 0, p: p.clone().add(V3(0, 2.5, 0)), v: V3(vr(-3, 3), fell ? 11 : 15, vr(-3, 3)).add(dirOf(t.hull).multiplyScalar(5)) }; primeEjection(t,fell);sfx.yelp();
}
function land(s, n) { // a shell met the ground, a tank or a container
  const p = s.p, t = s.t, w = s.w, S = state; if(w!=="march" && w!=="hop") Mix.impact(s); S.lastContact=S.t; Ink.land(s);
  if (ARSENAL[w]) { if (!ARSENAL[w].land(s, p, t, n)) endShell(s); return; }
  if (w === 'thumper') blast(p, tune.thumper_r, tune.thumper_dmg, t); else if (w === 'trident') blast(p, tune.trident_r, tune.trident_dmg, t);
  else if (w === 'mole') { if (!s.dig) { s.dig = 0.42; s.v.normalize().multiplyScalar(7); fx.splash(p.x, p.y, p.z, 0.6);  return; } blast(p, tune.mole_r, tune.mole_dmg, t, { dig: 1.05 }); }
  else if (w === 'rampart' || w === 'palisade') { if (w === 'rampart') terrain.mound(p.x, p.z, tune.rampart_r, tune.rampart_h); else { const l = Math.hypot(s.v.x, s.v.z) || 1; terrain.wall(p.x, p.z, -s.v.z / l, s.v.x / l, tune.palisade_r, tune.palisade_h); } fx.splash(p.x, p.y + 2, p.z, 4);  look.shake = 0.6; S.last = p.clone(); }
  else if (w === 'ember') { blast(p, tune.ember_r, tune.ember_dmg, t, { dig: 0.6 }); for (let i = 0; i < 8; i++) { const a = i * 0.785 + rng(), r = i ? 2 + rng() * 5 : 0, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (terrain.solid(x, z)) S.fires.push({ x, z, lit:S.t+.16+r*.064, by: t.i, turns: S.rain > 0.6 ? 2 : 3 }); } }
  else if (w === 'pebble') { blast(p, tune.pebble_r, tune.pebble_dmg, t, { dig: 0.7 }); if (++s.bounce < 3) { s.v.reflect(n).multiplyScalar(0.62); s.v.y = Math.max(s.v.y, 7); s.p.y += 0.8; s.safe = 0.12; return; } }
  else if (w === 'caller') { fx.ring(p.x, p.y, p.z, 8, 0xbfd0ff); S.last = p.clone(); const k = S.wx === 'storm' ? 4 : 3; for (let i = 0; i < k; i++) { const x = p.x + (i ? lerp(-4.5, 4.5, rng()) : 0), z = p.z + (i ? lerp(-4.5, 4.5, rng()) : 0); after(0.6 + i * 0.45, () => bolt(x, z, tune.caller_r, tune.caller_dmg, t, i)); } }
  else if (w === 'drum') { blast(p, tune.drum_r, tune.drum_dmg, t, { crater: false, push: tune.drum_push }); fx.ring(p.x, p.y, p.z, tune.drum_r, 0xe0a0ff); } else if (w === 'lode') blast(p, tune.lode_r, tune.lode_dmg, t);
  else { blast(p, tune.regret_r, tune.regret_dmg, t); skyU.flash.value = 1; for (let i = 0; i < 50; i++) { const a = vr(0, TAU); fx.smoke.add(p.x + Math.cos(a) * 2, p.y + vr(0, 14), p.z + Math.sin(a) * 2, Math.cos(a) * 3, vr(9, 15), Math.sin(a) * 3, vr(2.5, 4.5), 4, vr(8, 13), [0.42, 0.27, 0.16], 0.8, -0.5, 1, [0.27, 0.27, 0.28]); } }
  endShell(s);
}
function bolt(x, z, r, d, by, index=0) { const y = terrain.solid(x, z) ? terrain.height(x, z) : -40; fx.bolt(x, y, z); if(y>-40) Ink.hit("caller",V3(x,y,z),r,null,index); Mix.strike(V3(x,y,z),0,null,index); if (y > -40) blast(V3(x, y, z), r, d, by, { dig: 0.7 }); }
// The playfield includes the air over craters, the kettle and both lobes
// of Twins. Never use a shrinking battle-royale safe zone as the map edge.
function beyondIsland(p,v) {
  const x=p.x,z=p.z;
  if(p.y>260 || Math.abs(x)>GX/2 || Math.abs(z)>GZ/2)return true;
  if(terrain.solid(x,z))return false;
  if(p.y < -2 && v.y<=0)return true;
  if(mapShape(terrain.map,x,z,terrain.rx,terrain.rz,false).r<1)return false;
  // A cut-in in the coastline can open onto another playable ledge.
  // Search ahead along the actual direction, including vertical parcel drops.
  const length=Math.hypot(v.x,v.z);
  if(length>.001){
    const dx=v.x/length,dz=v.z/length;
    for(let i=1;i<=GX+GZ;i++){
      const X=x+dx*i,Z=z+dz*i;
      if(Math.abs(X)>GX/2||Math.abs(Z)>GZ/2)break;
      if(terrain.solid(X,Z))return false;
    }
  }
  return true;
}
function retireMiss(s){
  endShell(s);
  state.missedEdge=true;
  events.push({type:'out_of_bounds',w:s.w,by:s.t.i});
}

function stepShells(dt) {
  const W = { x: state.wind.x + state.gv.x, z: state.wind.z + state.gv.z };
  for (const s of state.shells.slice()) {
    s.age += dt; const p = s.p, v = s.v; if (s.roll > 0) { stepRoll(s, dt); if(!s.dead&&beyondIsland(p,v))retireMiss(s); continue; }
    if (s.dig > 0) { p.addScaledVector(v, dt); s.dig -= dt; if (s.dig <= 0) { s.dig = 1; land(s); } continue; }
    fly(p, v, dt, W.x, W.z, s.w); if(beyondIsland(p,v)){retireMiss(s);continue}
    if (s.w === 'trident' && !s.sub && v.y < 0) { for (let i = 0; i < 5; i++) { const a = i * 1.2566; shell(p, v.clone().add(V3(Math.sin(a) * 2.6, 1, Math.cos(a) * 2.6)), 'trident', s.t, 1); } Mix.split(p); Ink.hit("split",p,3); endShell(s); continue; }
    if (s.w === 'lode' && v.y < 0) { let b = null, bd = 24; for (const o of foes(s.t)) { const d = o.pos.distanceTo(p); if (d < bd) bd = d, b = o; } if (b) { const want = b.pos.clone().add(V3(0, 1, 0)).sub(p).normalize().multiplyScalar(v.length()); v.lerp(want, Math.min(1, 3.2 * dt)); } }
    s.m.position.copy(p); s.m.quaternion.setFromUnitVectors(V3(0, 0, 1), v.clone().normalize()); const col = new THREE.Color(WEAPONS[s.w].c), big = s.w === 'regret' ? 2 : s.sub ? 0.6 : 1;
    fx.fire.add(p.x, p.y, p.z, vr(-0.4, 0.4), vr(-0.4, 0.4), vr(-0.4, 0.4), 0.35, 0.65 * big, 0.15, [col.r, col.g, col.b], 0.52, 0, 1, [0.7, 0.2, 0.04]); if (Math.floor(s.age * 60) % 3 === 0) fx.smoke.add(p.x, p.y, p.z, W.x * 0.1, 0.3, W.z * 0.1, 1.8, 0.4 * big, 1.1 * big, [0.6, 0.6, 0.6], 0.15);
    s.safe = (s.safe || 0) - dt; let done = false;
    for (const t of state.tanks) if (t.alive && !(t === s.t && s.age < 0.6) && s.safe <= 0 && Math.hypot(p.x - t.pos.x, p.y - t.pos.y - 1.2, p.z - t.pos.z) < 2.1) { land(s, V3(0, 1, 0)); done = true; break; }
    if (!done && s.safe <= 0) for (const c of state.crates) if (!c.dead && s.age > 0.25 && inCrate(c, p, 0)) { land(s, V3(0, 1, 0)); hitCrate(c, 14); done = true; break; }
    if (done || s.dead) continue; if (p.y < terrain.height(p.x, p.z) && p.y > terrain.at(terrain.B, p.x, p.z) - 1 && terrain.solid(p.x, p.z)) { p.y = terrain.height(p.x, p.z); land(s, terrain.normal(p.x, p.z)); } else if(p.y < -30)retireMiss(s);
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
  if (t.alive) { if (r.userData.drill) r.userData.drill.rotation.z += dt * 2.6; t.recoil = Math.max(0, (t.recoil || 0) - dt * 2.4); m.turret.rotation.y = t.yaw - t.hull; m.gun.rotation.x = -t.pitch; const b = m.gun.userData.z ?? (m.gun.userData.z = m.gun.position.z); m.gun.position.z = b - smooth(0, .14, 1-t.recoil) * smooth(0, .86, t.recoil) * .32; if (t.hp < t.max * 0.4 && vr() < 0.18) fx.smoke.add(t.pos.x, t.pos.y + 2, t.pos.z, vr(-0.3, 0.3), 1.6, vr(-0.3, 0.3), 2, 0.5, 2, [0.14, 0.14, 0.14], 0.55, -0.3); if (t.shield > 0 && !t.dome) { t.dome = new THREE.Mesh(new THREE.IcosahedronGeometry(3.6, 2), new THREE.MeshStandardMaterial({ color: 0x90e0c0, transparent: true, opacity: 0.17, flatShading: true, roughness: 0.2, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide })); t.dome.position.y = 1; r.add(t.dome); } }
  if (t.alive && !!(t.frozen > 0 || t.chill) !== !!t.ice) { if (t.ice) { r.remove(t.ice); t.ice = null; } else { t.ice = new THREE.Mesh(new THREE.IcosahedronGeometry(2.7, 1), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.42, flatShading: true, roughness: 0.1, metalness: 0.2 })); t.ice.scale.set(0.95, 0.75, 1.15); t.ice.position.y = 1; r.add(t.ice); } } if (t.alive && t.stung > 0 && vr() < 0.6) fx.smoke.add(t.pos.x + vr(-2, 2), t.pos.y + vr(1, 4), t.pos.z + vr(-2, 2), vr(-5, 5), vr(-3, 3), vr(-5, 5), 0.5, 0.28, 0.2, vr() < 0.5 ? [1, 0.8, 0.1] : [0.08, 0.06, 0.04], 1);
  if (t.dome) { t.dome.visible = t.shield > 0; if (t.shield <= 0) { r.remove(t.dome); t.dome = null; } else t.dome.rotation.y += dt * 0.4; } if (!t.alive && t.pos.y > -30 && vr() < 0.16) { fx.smoke.add(t.pos.x + vr(-1, 1), t.pos.y + 1.2, t.pos.z + vr(-1, 1), state.wind.x * 0.1, 4, state.wind.z * 0.1, 2.6, 0.5, 2.4, [0.13, 0.13, 0.13], 0.45, -0.4); if (vr() < 0.5) fx.fire.add(t.pos.x + vr(-1, 1), t.pos.y + 0.9, t.pos.z + vr(-1, 1), 0, 2, 0, 0.6, 1, 0.2, [1, 0.6, 0.2], 0.7, -1, 0, [0.6, 0.1, 0]); }
}
function stepDebris(dt) { for (const d of state.debris) { d.t += dt; if (d.rest) continue; d.v.y -= 20 * dt; const p = d.m.position; p.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt; const g = terrain.solid(p.x, p.z) ? terrain.height(p.x, p.z) + d.r : -999; if (p.y < g && d.v.y < 0) { p.y = g; if (d.v.y > -3) d.rest = true; d.v.multiplyScalar(0.45); d.v.y *= -0.7; d.w.multiplyScalar(0.5); sfx.click(); } if (d.hot && d.t < 2.4) fx.smoke.add(p.x, p.y, p.z, 0, 0.5, 0, 1.4, 0.5, 1.6, [0.15, 0.15, 0.15], 0.5); if (p.y < -60) { world.remove(d.m); d.rest = true; } } }

// ---- The container drop --------------------------------------------------------------------------
// The last camera beat and the actor tracks share the same normalized time.
const STAGES=[['dizzy',1.18],['hop',1.22],['doors',1.15],['runin',1.10],['dive',1.56],['roll',1.32]];
function ridePose(c,x,y,z,lean,tilt,turn,pace,dt,squash=0){
  const t=c.t,d=t.drv,b=t.bike;
  b.position.copy(c.g.localToWorld(V3(x,y,z)));
  b.quaternion.copy(c.g.quaternion);b.rotateY(turn);b.rotateX(tilt);b.rotateZ(lean);
  const phase=c.crank=(c.crank||0)+pace*dt;
  for(const w of b.userData.w)w.rotation.x+=dt*pace*1.93;
  b.userData.crank.rotation.x=phase;
  for(const pedal of b.userData.pedals)pedal.rotation.x=-phase;
  d.g.position.copy(b.localToWorld(V3(0,0,-.214)));d.g.quaternion.copy(b.quaternion);
  poseDriver(d,'ride',state.t);
  const scale=d.g.scale.y,pitch=.24+.31*squash+.034*Math.cos(phase*2);
  d.body.rotation.x=pitch;d.body.position.y=(1.017+.027*Math.sin(phase*2)-.08*squash)/scale;
  d.head.rotation.set(-pitch+.09+.12*Math.sin(phase*.5),.33*Math.sin(c.st*3),-lean*.7);
  // Solve the two-link leg against its rotating pedal, using the driver's
  // own thigh length and compensating for the torso lean.
  for(const side of [-1,1]){
    const leg=side===1?d.lL:d.lR,arm=side===1?d.aL:d.aR;
    const dy=(.43+side*.166*Math.cos(phase)+.076)/scale-d.body.position.y;
    const dz=(.214+side*.166*Math.sin(phase)-.053)/scale;
    const Y=dy*Math.cos(pitch)+dz*Math.sin(pitch)-leg.position.y,Z=dz*Math.cos(pitch)-dy*Math.sin(pitch);
    const bend=Math.acos(clamp(Math.hypot(Y,Z)/(-2*leg.userData.k.position.y),0,.999));
    leg.rotation.set(Math.atan2(-Z,-Y)-bend,0,side*.048);
    leg.userData.k.rotation.x=2*bend;
    const reach=1.26/scale-d.body.position.y-arm.position.y*Math.cos(pitch);
    const forward=.65/scale-arm.position.y*Math.sin(pitch);
    const elbow=Math.acos(clamp(Math.hypot(reach,forward)/(-2*arm.userData.k.position.y),0,.995));
    arm.rotation.set(Math.atan2(-forward,-reach)-pitch+elbow,0,side*.032);
    arm.userData.k.rotation.x=-2*elbow;
  }
}
function blendBoard(d,mode,t,k){
  // Cross-fade articulated joints at the stunt boundaries without changing
  // poseDriver's normal locomotion or escape animations.
  const joints=[d.body,d.head,d.aL,d.aR,d.lL,d.lR,d.aL.userData.k,d.aR.userData.k,d.lL.userData.k,d.lR.userData.k];
  const old=joints.map(o=>o.quaternion.clone()),Y=d.body.position.y;
  poseDriver(d,mode,t);
  joints.forEach((j,i)=>j.quaternion.slerp(old[i],1-k));
  d.body.position.y=lerp(Y,d.body.position.y,k);
}
function boardTank(c,dt,quick){
  const s=state,t=c.t,d=t.drv,model=t.model,root=model.root,b=t.bike;
  const i=STAGES.findIndex(q=>q[0]===c.stage),duration=STAGES[i][1],k=clamp(c.st/duration,0,1);
  const at=(x,y,z)=>c.g.localToWorld(V3(x,y,z)),pi=Math.PI;
  const facing=a=>d.g.quaternion.setFromAxisAngle(V3(0,1,0),c.yaw+a);
  const once=(key,fn)=>{if(!c[key]){c[key]=true;fn()}};
  const ink=(kind,x,y,z,R)=>{if(t.human||state.tanks.length===2)Ink.hit(kind,at(x,y,z),R,null,t.human?0:1)};
  const done=s.skip||i===5&&k>=1;
  let roll=0;
  if(done)roll=1;
  else if(i===2)roll=.28*smooth(.28,1,k);
  else if(i===3)roll=.28+.38*smooth(0,.92,k);
  else if(i===4)roll=.66;
  else if(i===5)roll=.66+.34*smooth(0,1,k);
  const rp=at(0,.19*(1-smooth(.26,.65,roll)),lerp(-.9,CL/2+8,roll));
  if(roll>.38)rp.y=Math.max(rp.y,terrain.height(rp.x,rp.z));
  const size=lerp(.74,1,smooth(.21,.64,roll));
  root.visible=i>=2||done;root.position.copy(rp);root.scale.setScalar(size);
  root.rotation.set(0,c.yaw,0);
  model.gun.rotation.x=-.06-.22*smooth(.49,.66,roll)-(t.pitch-.28)*smooth(.66,1,roll);
  model.lid.rotation.x=0;model.lid.position.y=model.hatch.y+.117;model.lid.position.z=model.hatch.z;
  if(i>=2||done){
    const u=i>2||done?1:clamp(k/.49,0,1),open=smooth(0,1,u)+.106*Math.sin(u*pi)*smooth(.38,.8,u);
    c.doors[0].rotation.y=-open*2.15;c.doors[1].rotation.y=open*2.15;
    c.glow.intensity=14+46*(1-smooth(.25,.68,roll));
  }
  if(done){
    c.stage='done';c.st=0;c.pos=c.pos.clone();t.pos.copy(rp);t.pos.y=terrain.height(rp.x,rp.z);
    t.hull=t.yaw=c.yaw;t.out=true;b.visible=false;d.g.visible=false;d.g.scale.setScalar(1.3);
    return;
  }
  const time=dt*quick;
  if(i===0){
    const compress=Math.sin(pi*clamp(k/.23,0,1)),spring=.22*Math.sin(4*pi*k)*Math.exp(-5*k);
    c.g.position.y=c.pos.y+.14*Math.abs(Math.sin(k*12))*Math.exp(-5*k);
    c.g.rotation.z=spring*.3;c.g.rotation.x=-spring*.24;
    const run=smooth(.41,1.31,k);
    ridePose(c,0,CH+.045+Math.max(0,spring),lerp(-.91,3.8,run),-.068*Math.sin(pi*k),-.074*compress,0,2+run*10,time,compress);
    d.stars.visible=k<.55;d.stars.rotation.y=k*8;
    d.head.rotation.z+=.39*Math.sin(14*k)*Math.max(0,1-k*1.9);
    d.eyes.scale.y=k<.26?.13:1;
    if(k>.55)once('kick',()=>ink('skid',0,CH+.25,-1.23,1.8));
  }else if(i===1){
    const launch=smooth(0,.27,k),air=clamp((k-.265)/.57,0,1),land=smooth(.825,1,k);
    const z=lerp(2.51,9.12,1-(1-k)**1.39),x=2.84*smooth(.08,1.17,k);
    const ground=at(x,0,z),base=Math.max(0,terrain.height(ground.x,ground.z)-c.pos.y);
    const y=lerp(CH+.045,base+.035,air*air)+1.18*4*air*(1-air);
    const pitch=-.34*launch*(1-air)+.47*Math.sin(pi*air)*air+.1*Math.sin(pi*land);
    ridePose(c,x,y+.095*Math.sin(pi*land),z,-.29*smooth(.02,.45,k)+.38*land,pitch,.32*smooth(0,.51,k)+.35*land,10-6*land,time,.8*Math.sin(pi*land));
    if(k>.82)once('skid',()=>ink('skid',x,.48,z-.6,2.4));
  }else if(i===2){
    once('pop',()=>{
      sfx.doors();look.shake=Math.max(look.shake,.32);
      ink('gate',0,2.46,CL/2+.24,3.1);
      for(let j=0;j<20;j++){
        const p=at(vr(-1.85,1.85),vr(.4,3.9),CL/2+.31),f=dirOf(c.yaw+vr(-.9,.9));
        fx.fire.add(p.x,p.y,p.z,f.x*vr(4,12),vr(1,7),f.z*vr(4,12),vr(.3,.72),.34,.1,[1,.83,.31],1,14);
        fx.smoke.add(p.x,p.y,p.z,f.x*4,vr(0,2),f.z*4,.94,.87,2.4,[.96,.84,.69],.52,-.4,1.45);
      }
    });
    const u=smooth(.02,.61,k),fly=4*u*(1-u),toss=1-(1-k)**2;
    const X=2.65+3.68*toss,Z=9.12+.94*toss,Y=terrain.height(at(X,0,Z).x,at(X,0,Z).z)-c.pos.y;
    ridePose(c,X,Math.max(0,Y)+.035+.31*smooth(.36,.8,k),Z,.10-1.66*smooth(.31,.82,k),.12*Math.sin(pi*toss),.67+.88*toss,5*(1-k),time);
    const here=at(2.52+.71*fly,.04+1.33*fly,8.94+.28*fly);
    d.g.position.lerp(here,u);facing(.67+u*(pi+.15-.67));
    blendBoard(d,'air',c.st,smooth(.02,.25,k));
    blendBoard(d,'run',0,smooth(.44,.67,k));
    d.body.position.y-=.2*Math.sin(pi*smooth(.55,.79,k));
    d.head.rotation.y+=.36*Math.sin(5*k)*smooth(.59,.8,k);
    if(k>.74)once('park',()=>ink('skid',X,.5,Z,1.95));
  }else if(i===3){
    const u=smooth(0,1,k),stride=k*1.12;
    d.g.position.copy(at(2.52+.49*Math.sin(pi*k)-.32*u,.052,8.94-1.75*u));
    facing(pi+.15+.92*u);
    poseDriver(d,'run',stride);
    blendBoard(d,'air',0,smooth(.76,1,k)*.46);
    d.body.position.y-=.19*smooth(.76,1,k);
    if(k>.17)once('runDust',()=>ink('skid',2.8,.38,9,1.74));
    if(k>.42)once('rollDust',()=>ink('skid',0,.3,4.52,2.6));
  }else if(i===4){
    // Pivot to face forward on the way up, land feet first, then sink
    // through the actual hatch of the chosen tank, even on an offset turret.
    const dest=model.turret.localToWorld(model.hatch.clone());
    const u=smooth(0,.53,k),jump=4*u*(1-u),sink=smooth(.59,.9,k);
    const A=at(2.2,.052,7.19);
    d.g.position.lerpVectors(A,dest,u);d.g.position.y+=1.13*jump+.1*u-2.85*sink;
    facing((pi+1.07)*(1-u)+2*pi*u);
    poseDriver(d,'run',1.12);
    blendBoard(d,'air',c.st,.46+.54*smooth(0,.15,k));
    blendBoard(d,'run',0,smooth(.35,.55,k));
    d.body.position.y-=.19*(1-smooth(0,.16,k))+.16*Math.sin(pi*smooth(.43,.64,k));
    d.body.rotation.x+=.27*jump;d.head.rotation.x+=.33*sink;
    const wave=smooth(.41,.54,k)*(1-smooth(.63,.8,k));
    d.aL.rotation.x-=wave*2.6;d.aL.rotation.z+=wave*(.52+.21*Math.sin(k*37));
    d.g.scale.setScalar(1.15*(1-.46*smooth(.56,.85,k)));
    d.g.visible=k<.85;
    // Hinge on the rear edge so the lid clears the rider.
    const opening=1.99*smooth(0,.28,k)*(1-smooth(.82,.98,k));
    model.lid.rotation.x=-opening;
    model.lid.position.z+=.39*(Math.cos(opening)-1);
    model.lid.position.y+=.39*Math.sin(opening);
    if(k>.94)once('clack',()=>{if(t.human){Ink.hit('latch',dest,1.9);Mix.play('ratchet',.34,1.24)}});
  }else{
    d.g.visible=false;
    root.rotateX(-.058*Math.sin(2*pi*k)*(1-k));
    b.scale.setScalar(1-smooth(.12,.48,k));b.visible=k<.48;
    if(k>.06)once('peel',()=>ink('skid',0,.35,6.53,2.58));
    if(vr()<.52){const p=at(vr(-1.46,1.46),.35,lerp(6,10,k));fx.smoke.add(p.x,p.y,p.z,0,1.25,0,.81,.45,1.35,[.39,.32,.21],.52)}
  }
  if(k>=1){c.st=Math.max(0,c.st-duration);c.stage=STAGES[i+1][0];c.g.position.copy(c.pos);c.g.rotation.set(0,c.yaw,0)}
}

function stepDrop(dt) {
  const s = state, humans = s.tanks.filter(t => t.human); 
  const lead=s.crates[0];
  if(s.pt<.03||!s.flyby)s.flyby={x:lead.pos.x,z:lead.pos.z};
  plane.position.set(s.flyby.x+(s.pt-lead.wait)*34+7, tune.drop_height+7.5+Math.sin(s.pt*2)*.75,s.flyby.z);
  plane.rotation.set(-.04,Math.PI/2,.12*Math.cos(s.pt*2.7),'YXZ');
  plane.visible=s.pt<6;
  plane.userData.props.forEach((p,i)=>p.rotation.z=(i?-1:1)*s.pt*29);
  for(const a of s.crates)if(a.stage==='fall')a.g.visible=a.t.drv.g.visible=a.t.bike.visible=s.pt>=a.wait;
  const quick = s.tanks.length > 2 ? 1.6 : 1; if (!s.skip && s.crates.every(c => c.stage !== 'fall') && (pressed('Enter') || pressed('Space'))) { s.skip = true; hit.clear(); }
  for (const c of s.crates) {
    const t = c.t, d = t.drv; c.st += dt * (c.stage === 'fall' ? 1 : quick);
    if (c.stage === 'fall') {
      if (s.pt < c.wait) { c.pos.y = tune.drop_height; } else {
        const vy = Math.min(tune.drop_speed, (s.pt - c.wait) * 14); c.pos.y -= vy * dt; let ix = 0, iz = 0;
        if (t.human) { const slot = humans.indexOf(t), K = (a, b) => (down.has(a) && slot === 0) || (down.has(b) && (slot === 1 || (slot === 0 && humans.length === 1))); const f = dirOf(look.yaw), u = (Number(K('KeyW','ArrowUp')) - Number(K('KeyS','ArrowDown'))) || stickAxis(slot,'y','steer two'), l = (Number(K('KeyA','ArrowLeft')) - Number(K('KeyD','ArrowRight'))) || -stickAxis(slot,'x','steer two'); ix = f.x * u + f.z * l; iz = f.z * u - f.x * l; } else { ix = Math.sin(s.pt * 0.7 + t.i * 2) * 0.5; iz = Math.cos(s.pt * 0.9 + t.i) * 0.5; }
        c.vx += (ix * tune.drop_steer + s.wind.x * 0.12 - c.vx) * dt * 1.4; c.vz += (iz * tune.drop_steer + s.wind.z * 0.12 - c.vz) * dt * 1.4;
        const nx = c.pos.x + c.vx * dt, nz = c.pos.z + c.vz * dt; if (terrain.thick(nx, nz) > 5 && Math.hypot(nx / (terrain.rx * 0.83), nz / (terrain.rz * 0.8)) < 1 && (roomy(nx, nz) || !roomy(c.pos.x, c.pos.z))) { c.pos.x = nx; c.pos.z = nz; } else c.vx = c.vz = 0;
      }
      const g = terrain.height(c.pos.x, c.pos.z), left = clamp((c.pos.y - g) / 26, 0, 1); c.canopy.userData.spread(s.pt-c.wait,c.pos.y-g); c.g.position.copy(c.pos); c.g.rotation.set(Math.sin(s.pt * 1.9 + t.i) * 0.34 * left, c.yaw + c.spin * (c.pos.y - g) * 0.05 * left, Math.cos(s.pt * 1.5 + t.i) * 0.28 * left);
      if (s.pt >= c.wait && left > 0.02 && vr() < 0.5) { const a = vr(0, TAU); fx.smoke.add(c.pos.x + Math.cos(a) * 5, c.pos.y + vr(0, 5), c.pos.z + Math.sin(a) * 5, -Math.sin(a) * 9, 4, Math.cos(a) * 9, 0.5, 0.4, 1.6, [0.75, 0.8, 0.84], 0.3); }
      if (c.pos.y <= g) { // slam: a real dent, and a level pad so the tank can roll out
        const f = foes(t).sort((a, b) => a.pos.distanceToSquared(t.pos) - b.pos.distanceToSquared(t.pos))[0]; c.yaw = Math.atan2(-c.pos.x, -c.pos.z); if (f && s.tanks.length === 2) c.yaw = Math.atan2(f.pos.x - c.pos.x, f.pos.z - c.pos.z); let m = 0; for (let q = 0; q < 8; q++) m += terrain.height(c.pos.x + Math.sin(q * 0.785) * 9, c.pos.z + Math.cos(q * 0.785) * 9) / 8; const y = Math.max(Math.min(g, m) - 0.8, terrain.at(terrain.B, c.pos.x, c.pos.z) + 3); terrain.pad(c.pos.x + Math.sin(c.yaw) * 5, c.pos.z + Math.cos(c.yaw) * 5, y, 25); c.pos.y = y; c.g.position.copy(c.pos); c.g.rotation.set(0, c.yaw, 0); fx.splash(c.pos.x, y, c.pos.z, 4); look.shake = Math.max(look.shake, 1.1); sfx.slam(); c.stage = 'dizzy'; c.st = 0; if(t.human)Ink.hit("slam",c.pos,3.45); events.push({ type: 'landed', who: t.i });
      }
      ridePose(c,0,CH+.045,-.91,.067*Math.sin(s.pt*4)*left,0,0,7.3+2*Math.cos(s.pt*3),dt,0);
      continue;
    }
    if(c.stage!=='done')boardTank(c,dt,quick);
  }
  if (s.crates.every(c => c.stage === 'done')) { plane.visible = false; hit.clear(); if (s.mode === 'team' && setup.goal === 'flag') placeFlags(); nextTurn(); }
}

// ---- Flag capture --------------------------------------------------------------------------------
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const FLAG_IC = '<svg viewBox="0 0 13 13"><path d="M2 0v13M2 1h10L9 4l3 3H2z" fill="currentColor" stroke="currentColor"/></svg>';
function placeFlags() { // once everyone has landed: a level base on each side, clear of containers and tanks
  const s = state; s.score = [0, 0]; s.flags = [0, 1].map(team => {
    let best = null, bs = -1e9; for (let i = 0; i < 80; i++) { const p = V3((team ? 1 : -1) * (tune.flag_gap + lerp(-3, 3, rng())) * mapScale(), 0, lerp(-18, 18, rng()) * mapScale()); if (terrain.thick(p.x, p.z) < 6) continue; let c = 14; for (const o of [...s.crates, ...s.tanks]) c = Math.min(c, flat(o.pos, p)); const v = c + terrain.normal(p.x, p.z).y * 8; if (v > bs) bs = v, best = p; }
    const home = best || V3(team ? 32 : -32, 0, 0); terrain.pad(home.x, home.z, terrain.height(home.x, home.z), 8); home.y = terrain.height(home.x, home.z);
    const f = { team, home, pos: home.clone(), s: 'home', by: null, since: 0, g: buildFlag(shade(teamPaint(team).hex, 1.3)), base: buildBase(teamPaint(team).hex, tune.flag_reach) }; f.base.position.copy(home); f.g.position.copy(home); world.add(f.g, f.base); return f;
  });
}
function flagTime() { // out of rounds: most flags wins, then most damage
  const s = state, d = [0, 1].map(k => s.tanks.reduce((a, t) => a + (t.team === k ? t.dealt : 0), 0)), k = s.score[0] - s.score[1] || d[0] - d[1]; s.flagWin = true; finish(k ? (k > 0 ? 0 : 1) : undefined);
}
function dropBack(t) { // a fresh tank under a parachute, close to its own base
  const s = state, h = s.flags[t.team].home; let best = null, bs = -1e9; for (let i = 0; i < 60; i++) { const a = rng() * TAU, r = lerp(8, 16, rng()), p = V3(h.x + Math.sin(a) * r, 0, h.z + Math.cos(a) * r); if (terrain.thick(p.x, p.z) < 2) continue; let c = 9; for (const o of [...s.crates.filter(q => !q.dead), ...s.tanks.filter(q => q !== t)]) c = Math.min(c, flat(o.pos, p)); const v = c + terrain.normal(p.x, p.z).y * 6; if (v > bs) bs = v, best = p; } if (!best) best = h.clone();
  world.remove(t.model.root); t.drv.g.visible = false; dropProp(t.esc); t.esc = null; t.dome = t.ice = null; t.frozen = t.stung = 0; t.chill = false; t.model = buildTank(t.kind,t.color); world.add(t.model.root); t.pos.copy(best).setY(terrain.height(best.x, best.z) + 26); Object.assign(t, { alive: true, hp: t.max, vy: 0, top: undefined, shield: 0, recoil: 0, pitch: 0.8, learn: {}, mark: null }); t.kv.set(0, 0, 0); t.hull = t.yaw = Math.atan2(-h.x, -h.z); t.chute = buildChute(shade(t.color, 1.25)); t.model.root.add(t.chute); events.push({ type: 'back', who: t.i });
}
const note = (text, team) => say(text, HEX(shade(teamPaint(team).hex, 1.5)), 2.6);
function sendHome(f, text) { f.s = 'home'; f.by = null; f.pos.copy(f.home); if (text) { note(text, f.team); sfx.clang(); events.push({ type: 'flag_home', team: f.team }); } }
function stepFlags() {
  const s = state, R = tune.flag_reach, up = s.tanks.filter(t => t.alive && t.out);
  for (const f of s.flags) {
    if (!terrain.solid(f.home.x, f.home.z)) { // the base was dug away: set it up again on the nearest firm ground
      find: for (let r = 2; r < 90; r += 2) for (let i = 0; i < 24; i++) { const x = f.home.x + Math.sin(i * 0.262) * r, z = f.home.z + Math.cos(i * 0.262) * r; if (terrain.thick(x, z) > 3) { f.home.set(x, terrain.height(x, z), z); break find; } } if (f.s === 'home') f.pos.copy(f.home); }
    f.home.y = terrain.height(f.home.x, f.home.z); f.base.position.copy(f.home);
    if (f.by && !f.by.alive) { const p = f.by.pos; if (terrain.solid(p.x, p.z)) { f.s = 'down'; f.pos.copy(p); f.by = null; f.since = s.round; note(`${teamPaint(f.team).name} flag dropped`, f.team); events.push({ type: 'flag_drop', team: f.team }); } else sendHome(f, `${teamPaint(f.team).name} flag is back at base`); }
    if (f.s === 'down' && (!terrain.solid(f.pos.x, f.pos.z) || s.round - f.since >= tune.flag_return || up.some(t => t.team === f.team && flat(t.pos, f.pos) < R))) sendHome(f, `${teamPaint(f.team).name} flag is back at base`);
    if (!f.by) { const t = up.filter(o => o.team !== f.team && flat(o.pos, f.pos) < R).sort((a, b) => flat(a.pos, f.pos) - flat(b.pos, f.pos))[0]; if (t) { f.by = t; f.s = 'held'; t.go = null; if (t === cur()) t.fuel = tune.flag_fuel * tune.flag_carry * Math.sqrt(t.T.fuel); note(`${t.name} has the ${teamPaint(f.team).name.toLowerCase()} flag`, t.team); sfx.flag(); events.push({ type: 'flag_take', by: t.i }); } else { f.pos.y = terrain.height(f.pos.x, f.pos.z); f.g.position.copy(f.pos); f.g.scale.setScalar(1); } }
    if (f.by) { const t = f.by, own = s.flags[t.team]; f.pos.copy(t.pos); f.g.scale.setScalar(0.85); f.g.position.copy(t.pos).addScaledVector(dirOf(t.hull), -1.7).add(V3(0, 1.2, 0));
      if (flat(t.pos, own.home) < R) { t.caps = (t.caps || 0) + 1; t.go = null; s.score[t.team]++; sendHome(f); f.g.position.copy(f.pos); note(`${teamPaint(t.team).name} team scores!`, t.team); sfx.win(); fx.ring(own.home.x, own.home.y, own.home.z, 9, teamPaint(t.team).hex); events.push({ type: 'flag_score', team: t.team, by: t.i }); if (s.score[t.team] >= tune.flag_wins) { s.flagWin = true; finish(t.team); return; } } }
    f.g.userData.cloth.rotation.y = Math.atan2(s.wind.x, s.wind.z) - Math.PI / 2; waveFlag(f.g, s.t); f.g.userData.beam.visible = look.pos.distanceTo(f.pos) > 34;
  }
}
function roll(t, go, dt, speed = 5) { // drive along the hull; false when a slope, container or tank is in the way
  if (t.fuel <= 0) return false; const d = speed * dt, n = t.pos.clone().addScaledVector(dirOf(t.hull), go * d); if (terrain.height(n.x, n.z) - t.pos.y >= 1.56 * d || state.crates.some(c => !c.dead && inCrate(c, n, 1.6) && !inCrate(c, t.pos, 1.5)) || state.tanks.some(o => o !== t && o.pos.distanceTo(n) < 3.6 && o.pos.distanceTo(n) < o.pos.distanceTo(t.pos))) return false;
  t.pos.x = n.x; t.pos.z = n.z; t.fuel = Math.max(0, t.fuel - d); t.moved += d; if(d>.0001) Mix.moving(); if (vr() < 0.4) fx.smoke.add(t.pos.x, t.pos.y + 0.3, t.pos.z, 0, 1, 0, 0.8, 0.5, 1.6, [0.35, 0.27, 0.2], 0.4); return true;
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
  const slow = down.has('ShiftLeft') || down.has('ShiftRight') ? 0.2 : 1, ax = (a, b) => (down.has(a) ? 1 : 0) - (down.has(b) ? 1 : 0); t.yaw += (ax('KeyA','KeyD') || -stickAxis(0,'x','aim')) * tune.turret_rate * slow * dt; t.pitch = clamp(t.pitch + (ax('KeyW','KeyS') || stickAxis(0,'y','aim')) * tune.barrel_rate * slow * dt, 0.05, 1.5); t.power = clamp(t.power + ax('KeyE', 'KeyQ') * tune.power_rate * slow * dt, 10, 100);
  const turn = ax('ArrowLeft','ArrowRight') || -stickAxis(1,'x','aim'), go = ax('ArrowUp','ArrowDown') || stickAxis(1,'y','aim'); if (turn) { t.hull += turn * 1.1 * dt; t.yaw += turn * 1.1 * dt; } if (go && roll(t, Math.sign(go), dt*Math.abs(go), moveOnly() ? 7 : 5) && moveOnly() && !t.act && t.moved > 2) { t.act = 'move'; sfx.click(); ui(); }
  const W = weaponsOf(t); for (let i = 0; i < W.length; i++) if (pressed('Digit' + (i + 1))) { t.slot = W[i]; Mix.play("ratchet",.32,1.31); ui(); } if (pressed('Space')) pull(t);
}

// ---- The turn ------------------------------------------------------------------------------------
function stepMatch(real) {
  const s = state; if (s.cine) { s.cine.s += real; if (s.cine.s > 1.2 && (pressed('Space') || pressed('Enter'))) s.cine.s = 99; s.slow = 0.34 + 0.66 * smooth(.56,1.14,s.cine.s); if (s.cine.s > 6.62 || !s.cine.t.esc || s.cine.t.esc.s==="gone") {s.cine = null; if(!s.shells.length&&!s.jobs.length)s.hold=1.2;} } else s.slow = 1; const dt = real * s.slow; s.t += real; s.pt += dt; if (s.note && (s.note.t -= real) <= 0) { s.note = null; ui(); } stepMines(dt); stepTwister(dt);
  if (s.phase === 'drop') stepDrop(dt);
  else {
    const t = cur(); if (s.phase === 'aim' && t.chute) s.pt = 0; else if (s.phase === 'aim') { s.left -= dt; if (t.human) driveHuman(t, dt); else driveAI(t, dt); if (s.phase === 'aim' && !t.alive) { s.phase = 'settle'; s.hold = 0; ui(); } if (s.phase === 'aim' && s.left <= 0) { s.phase = 'shot'; s.hold = 0; s.pt = 0; ui(); } }
    for (const j of s.jobs) j.t -= dt; const due = s.jobs.filter(j => j.t <= 0); s.jobs = s.jobs.filter(j => j.t > 0); for (const j of due) j.fn();
    stepShells(dt); for (const o of s.tanks) { stepTank(o, dt); stepEscape(o, dt); } if (s.flags) { stepFlags(); if (scene !== 'play') return dt; } for (const c of s.crates) if (!c.dead) { const g = terrain.solid(c.pos.x, c.pos.z) ? terrain.height(c.pos.x, c.pos.z) : -99; if (c.pos.y > g) { c.pos.y = Math.max(g, c.pos.y - 9 * dt); c.g.position.copy(c.pos); c.t.bike.position.y = c.pos.y + CH; if (c.pos.y < -60) { c.dead = true; world.remove(c.g); } } else if (c.pos.y < g) { c.pos.y = g; c.g.position.y = g; c.t.bike.position.y = g + CH; } } else if (c.t.bike.visible) { const b = c.t.bike, g = terrain.solid(b.position.x, b.position.z) ? terrain.height(b.position.x, b.position.z) : -99; b.position.y = Math.max(g, b.position.y - 12 * dt); if (b.position.y < -60) b.visible = false; }
    if (s.phase === 'shot' || s.phase === 'settle') {
      const quiet = !s.shells.length && !s.jobs.length && !s.cine && !s.tanks.some(o => o.alive && o.busy); s.hold = quiet ? s.hold + dt : 0;
      if (s.hold > 1.2 || (quiet && s.missedEdge && (!s.last || s.t-(s.lastContact??0)>.55))) { s.missedEdge=false; const sides = new Set(s.tanks.filter(o => o.alive).map(o => o.team)); if (s.phase === 'shot' && s.strikes.length && (s.flags || sides.size > 1)) { const L = s.strikes; s.strikes = []; s.hold = 0; s.shooter = null; L.forEach((k, i) => { if (s.wx === 'hail') after(i * 0.35, () => { const y = terrain.solid(k.x, k.z) ? terrain.height(k.x, k.z) : -40; if (y > -40) { Ink.hit("cold",V3(k.x,y,k.z),3.4); poof(V3(k.x, y, k.z), [0.8, 0.92, 1]); Mix.effect(V3(k.x,y,k.z),"ice",.46,1.15); blast(V3(k.x, y, k.z), 3.4, tune.hail_damage, null, { dig: 0.7 }); } }); else bolt(k.x, k.z, 4.6, tune.lightning_damage, null); }); } else if (!s.flags && sides.size <= 1) finish([...sides][0]); else nextTurn(); }
    }
    for (const f of s.fires) if (s.t >= f.lit && vr() < 0.55 && terrain.solid(f.x, f.z)) { const y = terrain.height(f.x, f.z); fx.fire.add(f.x + vr(-1, 1), y + 0.2, f.z + vr(-1, 1), s.wind.x * 0.06, vr(1.5, 4), s.wind.z * 0.06, vr(0.4, 0.8), vr(0.9, 1.6), 0.2, [1, 0.62, 0.18], 0.75, -1, 0, [0.7, 0.12, 0.01]); }
  }
  for (const t of s.tanks) poseTank(t, dt); stepDebris(dt); if (state.wx === 'storm' && vr() < 0.0025) { skyU.flash.value = 0.7; sfx.thunder(); } return dt;
}
function finish(team) {
  const s = state; s.winner = team === undefined ? null : team; s.xp = []; for (const t of s.tanks) if (t.human) { const won = t.team === team, xp = Math.round(tune.xp_match + (won ? tune.xp_win : 0) + t.dealt * tune.xp_damage + (t.caps || 0) * tune.xp_flag), a = xpOf(t.driver, t.kind); (mastery[t.driver] || (mastery[t.driver] = {}))[t.kind] = a + xp; s.xp.push({ t, xp, up: levelOf(a + xp) > levelOf(a), lv: levelOf(a + xp) }); } save(); const mine = s.tanks.some(t => t.human && t.team === team); s.gained = team === undefined ? 'Everybody lost' : s.mode === 'team' ? `${teamPaint(team).name} team wins` : `${s.tanks.find(t => t.team === team).name} wins`; if (mine) sfx.win(); events.push({ type: 'end', team }); if (team !== undefined) startParty(team); scene = mine ? 'results' : 'over'; look.view = 'wide'; ui();
}

// ---- Cameras: steady, orbitable, or sent to the target ------------------------------------------
function camera(dt) {
  if(cam.view?.enabled && !((scene==='results'||scene==='over')&&state.party))cam.clearViewOffset();
  const s = state, want = V3(), at = V3(), orbit = (c, yaw, pitch, dist, up = 2.4) => { at.copy(c); at.y += up; const f = dirOf(yaw); want.copy(at).addScaledVector(f, -Math.cos(pitch) * dist); want.y += Math.sin(pitch) * dist; look.yaw = yaw; }; let ease = 4, frac = clamp(look.pitch, 0.06, 1.45);
  if (scene === 'title') { const g = stageFig.position; orbit(g.clone().add(V3(-4.6, 0, 0)), Math.PI - 0.5 + Math.sin(s.t * 0.12) * 0.12, 0.13, Math.max(13.5, 20/cam.aspect), 2.2); }
  else if (scene === 'loadout') {
    // Frame the live driver in the opening between the two loadout panels.
    const u = stageFig.userData;
    if (u.w !== innerWidth || u.h !== innerHeight) {
      u.w = innerWidth; u.h = innerHeight;
      const panels = document.querySelectorAll('.load > .panel');
      const left = panels[0]?.getBoundingClientRect().right ?? 0;
      const right = panels[1]?.getBoundingClientRect().left ?? 0;
      const width = right - left;
      u.distance = width > 90 ? clamp(innerHeight * 2.3 / width, 6.9, 17) : 18;
      if (u.showTank) { u.d.g.visible = false; u.distance *= 3.35; }
      u.offset = width > 90 ? (innerWidth - left - right) * .4663 * u.distance / innerHeight : 0;
    }
    const yaw = Math.PI + (u.showTank ? .71 : -.14) + Math.sin(s.t*.32)*.11 + look.off;
    const target = u.showTank ? stageFig.position.clone() : stageFig.localToWorld(u.d.g.position.clone());
    target.addScaledVector(V3(-Math.cos(yaw), 0, Math.sin(yaw)), u.offset);
    orbit(target, yaw, u.showTank ? .25 : .085, u.distance, 1.81);
  }
  else if (scene === 'figures') { at.set(0, 10.2, 3); want.set(0, 14.5, 23); ease = 99; }
  else if (s.phase === 'drop') {
    const hs = s.crates.filter(c => c.t.human), c = hs[0], c2 = hs.length === 2 ? hs[1] : null;
    if (s.pt < 1.9) { 
      const u=smooth(.68,1.9,s.pt),a=.21+s.pt*.55,d=35+Math.max(0,1.65-cam.aspect)*17;
      at.copy(plane.position).add(V3(0,2.1,0)).lerp(c.pos.clone().add(V3(0,7.7,0)),u);
      want.copy(plane.position).add(V3(d*Math.cos(a),-3+3*s.pt,d*Math.sin(a))).lerp(c.pos.clone().add(V3(-10,12,43)),u);
      ease=s.pt<.05?999:10; }
    else if (hs.some(q => q.stage === 'fall')) { const m = c.pos.clone(); if (c2) m.lerp(c2.pos, 0.5); const g = terrain.height(m.x, m.z), h = m.y - g, y0 = c2 ? 0 : c.yaw; orbit(m, y0, c2 ? 0.42 : lerp(0.2, 0.44, smooth(8, 50, h)), c2 ? 34 + c.pos.distanceTo(c2.pos) * 0.75 : lerp(16,39,smooth(0,26,h)), c2 ? 5 : lerp(3.76,7.8,smooth(4,15,h))); }
else {
      const q=c2&&(c.stage==='dive'||c.stage==='roll'||c.stage==='done')?c2:c;
      const i=STAGES.findIndex(a=>a[0]===q.stage);
      // Framing keys: side angle, distance, elevation, focus height, along, across.
      const keys=[[.8,14,.18,4,0,0],[1.05,10,.12,5.25,2.4,.15],
        [.96,13.3,.24,2.1,7.6,1.35],[.47,12,.19,1.93,6,1.3],
        [.93,10,.29,2.09,7,.91],[.54,10,.31,3.21,7,.48],[.94,15,.24,1.83,11,0]];
      const j=i<0?5:i,u=i<0?1:smooth(0,1,q.st/STAGES[j][1]);
      const D=keys[j].map((v,n)=>lerp(v,keys[j+1][n],u));
      if(i===1)D[3]+=1.04*Math.sin(u*Math.PI);
      if(i===4)D[3]+=.86*Math.sin(u*Math.PI);
      orbit(q.g.localToWorld(V3(D[5],0,D[4])),q.yaw+Math.PI+D[0],D[2],D[1],D[3]);
      ease=10;
      if(look.cut!==q.t.i+s.t0){look.cut=q.t.i+s.t0;ease=999}
    }

} else if (s.cine?.t.esc && scene === 'play') {
    const c=s.cine,e=c.t.esc,zoom=smooth(.3,1.08,c.s),late=e.how?smooth(0,.82,e.t):0;
    const k=e.face+Math.PI,front=(e.a??e.face)+Math.PI+.51;
    const yaw=k+angDiff(front,k)*late+.12*Math.sin(c.s*1.72);
    const tall=['balloons','umbrella'].includes(e.how),fast=e.up||e.how==='surf';
    const center=c.at.clone().lerp(e.p,smooth(0,.57,c.s));
    const landing=e.s==="bonk"?1:e.how?1-late:smooth(1.69,2.1,e.t);
    const dist=lerp(18,6.65,zoom)+landing*1.35+(tall?5.3:fast?6:2.26)*late;
    orbit(center,yaw,lerp(.27,.055,zoom)+.13*late,dist,lerp(3.12,1.49,zoom)+.37*landing+(tall?1.38:.46)*late);
    ease=fast?23:14;
  }

  else if (scene === 'play' && s.phase !== 'aim' && s.shells.length) { const p = s.shells[Math.min(2, s.shells.length - 1)], v = p.v; orbit(p.p, Math.atan2(v.x, v.z) + 0.55 + look.off, 0.42 - 0.22 * smooth(-6,6,v.y), 21 + clamp(p.p.y - terrain.height(p.p.x, p.p.z), 0, 25) * 0.35, 0); ease = 4.5; }
  else if (scene === 'play' && s.phase !== 'aim' && s.last && s.pt > 0.2) orbit(s.last, look.yaw, 0.42, 29, 1);
else if ((scene === 'results' || scene === 'over') && s.party) {
    const q=s.party,n=q.d.length,k=q.yaw+Math.PI+(n>1?.04:.15)*Math.sin(q.t*.78);
    if(q.width!==innerWidth||q.height!==innerHeight){
      q.width=innerWidth;q.height=innerHeight;
      q.panel=(document.querySelector('.mid.end')?.getBoundingClientRect().right||0)/innerWidth;
    }
    const f=Math.min(.59,q.panel),tan=Math.tan(cam.fov*Math.PI/360);
    const dist=Math.max(n>1?13.38:7.87,(n>1?5.12:2.21)/((1-f)*cam.aspect*tan))+.32*Math.cos(q.t*2.35);
    // Shift the lens so the results panel leaves a straight-on shot of the crew.
    cam.setViewOffset(innerWidth,innerHeight,-f*innerWidth/2,0,innerWidth,innerHeight);
    const jump=Math.max(0,1-Math.abs(q.t%56-7.02)/.67);
    const up=n>1?(q.onTank?2.71:1.88):q.d[0].drv.g.position.y-q.c.y+1.67+.78*jump;
    orbit(q.c,k,n>1?.16:.093,dist,up);ease=q.cut?6:999;q.cut=1;
  }

  else if (scene === 'results' || scene === 'over' || look.view === 'wide') orbit(V3(0, 0, 0).add(look.pan), (s.turn >= 0 && scene === 'play' ? cur().hull : s.t * 0.05) + look.off, Math.max(frac, 0.55) + 0.25, (scene === 'play' ? 118 : 92) * mapScale());
  else { const t = cur(), F = foes(t); if (look.view === 'flag' && s.flags) { const f = s.flags[look.fl]; orbit(f.pos.clone().add(look.pan), (flat(f.pos, t.pos) > 3 ? Math.atan2(f.pos.x - t.pos.x, f.pos.z - t.pos.z) : t.yaw) + look.off, frac + 0.25, look.dist * 1.35); } else if (look.view === 'target' && F.length) { const f = F[(look.tgt || 0) % F.length]; orbit(f.pos.clone().add(look.pan), Math.atan2(f.pos.x - t.pos.x, f.pos.z - t.pos.z) + look.off, frac + 0.35, look.dist * 1.35); } else orbit(t.pos.clone().add(look.pan).add(dirOf(t.yaw).multiplyScalar(TOUCH ? 2 : 3.8)), t.yaw + look.off, frac, look.dist, TOUCH ? 1.6 : 2.45); }
  if (!(scene === 'play' && s.phase === 'drop' && s.pt < 6)) for (const u of [0.35, 0.55, 0.75, 0.9]) { const x = lerp(at.x, want.x, u), z = lerp(at.z, want.z, u), box3 = scene === 'play' && s.phase !== 'drop' && s.phase !== 'aim' && s.crates.find(c => !c.dead && inCrate(c, V3(x, c.pos.y + 1, z), 0.8)), d = box3 ? box3.pos.y + CH + 0.8 - lerp(at.y, want.y, u) : terrain.solid(x, z) ? terrain.height(x, z) + 0.8 - lerp(at.y, want.y, u) : 0; if (d > 0) want.y += d / u; }
  if (terrain.solid(want.x, want.z)) want.y = Math.max(want.y, terrain.height(want.x, want.z) + 1.6); const k = 1 - Math.exp(-ease * dt); look.pos.lerp(want, k); look.at.lerp(at, Math.min(1, k * 1.35)); if (terrain.solid(look.pos.x, look.pos.z)) look.pos.y = Math.max(look.pos.y, terrain.height(look.pos.x, look.pos.z) + 1.2); look.shake *= Math.exp(-dt * 4);
  cam.position.copy(look.pos).add(V3(Math.sin(s.t*51), Math.sin(s.t*63), Math.cos(s.t*39)).multiplyScalar(Math.min(1.4,look.shake) * .26)); cam.lookAt(look.at);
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
    for (; T < tune.preview_time; T += 1 / 30) { fly(p, v, 1 / 30, s.wind.x, s.wind.z, t.slot); if (T > 0.2 && (s.tanks.some(q => q !== t && q.alive && Math.hypot(p.x - q.pos.x, p.y - q.pos.y - 1.2, p.z - q.pos.z) < 2.1) || s.crates.some(c => !c.dead && inCrate(c, p, 0)))) { hit = p.clone(); break; } if (terrain.solid(p.x, p.z) && p.y < terrain.height(p.x, p.z) && p.y > terrain.at(terrain.B, p.x, p.z) - 1) { hit = p.clone().setY(terrain.height(p.x, p.z)); break; } if(p.y < -30 || beyondIsland(p,v))break; P.push(p.clone()); }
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
    ${setup.mode === 'team' ? `<div class="goals">${[['wreck', 'Wreck the team'], ['flag', 'Flag capture']].map(([k, n]) => `<button data-a="goal" data-v="${k}" class="${setup.goal === k ? 'on' : ''}">${n}</button>`).join('')}</div>` : ''}<div class="row maps"><span>Map</span><button data-a="map" data-v="-1" aria-label="Previous map">&lt;</button><b>${setup.map === 'random' ? 'Surprise me' : MAPS[setup.map].name}</b><button data-a="map" data-v="1" aria-label="Next map">&gt;</button></div><button class="go" data-a="start">Choose driver and tank</button><div style="display:flex;gap:8px"><button data-a="home">‹ Home</button><button data-a="mixer">Sound settings</button></div>${TOUCH ? '<p class="keys">Left stick aims. Right stick drives and turns. Drag the field to look around.</p>' : `<p class="keys">A D turret, W S barrel, Q E power (Shift: fine)<br>1 to 8 weapon, Space fire, arrows drive<br>C target view, B whole island, V back${setup.mode === 'team' && setup.goal === 'flag' ? ', F flags' : ''}<br>Drag to orbit, right-drag to pan, wheel to zoom<br>P pause, M mute</p>`}</div></div>`;
  else if (scene === 'loadout') { const p = setup.picks[picking], H = humansIn(), team = setup.mode === 'team', leader = !team || picking < 2; h = `<div class="load"><div class="panel"><h2 style="--pilot-color:${HEX(shade(paintFor(picking).hex, 1.65))}">Player ${picking + 1}${team ? ', ' + teamPaint(picking).name + ' team' : ''}</h2><h3>Driver</h3><div class="cards">${Object.entries(DRIVERS).map(([k, d]) => `<button class="card ${p.driver === k ? 'on' : ''}" data-a="driver" data-v="${k}"><i class="portrait face-${k}" aria-hidden="true"></i><span>${d.name}${pips(levelOf(xpOf(k, p.tank)))}<small>${d.line}</small></span></button>`).join('')}</div><div class="paintHead"><h3>Tank${team && leader ? " · Team color" : ""}</h3>${paintPicker(team,leader)}</div><div class="cards">${Object.entries(TANKS).map(([k, d]) => `<button class="card ${p.tank === k ? 'on' : ''}" data-a="tank" data-v="${k}"><i class="machine model-${k}-${paintFor(picking).name.toLowerCase()}" aria-hidden="true"></i><span>${d.name}${pips(levelOf(xpOf(p.driver, k)))}<small>${d.line}</small></span></button>`).join('')}</div><p class="keys" style="margin-top:10px">Diamonds show how well this driver knows each tank. They fill as you play it: more damage, armour and aim.</p></div>
    <div class="panel arms"><h2>${team ? 'Team weapons' : 'Weapons'}${leader ? '<button class="dice" data-a="dice">Surprise me</button>' : ''}</h2><h3>${leader ? `Pick ${PICKS}: ${p.weps.length} chosen` : `Player ${picking % 2 + 1} picks for your team`}</h3><div class="cards two"><button class="card wep on" disabled style="opacity:1">${icon('thumper')}<span><strong>Thumper</strong><small>${WEAPONS.thumper.line}</small></span><span>free</span></button>${SPECIALS.map(k => { const on = (leader ? p : setup.picks[picking % 2]).weps.includes(k); return `<button aria-pressed="${on}" class="card wep ${on ? 'on' : ''}" data-a="wep" data-v="${k}" ${leader ? '' : 'disabled'}>${icon(k)}<span><strong>${WEAPONS[k].name}</strong><small>${WEAPONS[k].line}</small></span><span>${CONFIG[k + '_ammo'].value * (team ? 3 : 1)} shot${CONFIG[k + '_ammo'].value * (team ? 3 : 1) > 1 ? 's' : ''}</span></button>`; }).join('')}</div></div></div><div class="foot"><button data-a="back">Back</button><button class="go" data-a="ready" ${p.weps.length === PICKS ? '' : 'disabled'}>${picking + 1 < H ? 'Next player' : 'Board the plane'}</button></div>`; }
  else if (scene === 'play' || scene === 'pause') {
    const t = s.turn >= 0 ? cur() : null, drop = s.phase === 'drop', c = t ? HEX(t.color) : HEX(paintFor(0).hex);
    h = `<div class="panel roster ${s.tanks.length>2?"squad":""}">${s.tanks.map(o => `<div class="rost ${o===t?"current":""} ${o.hp/o.max<.26?"critical":""} ${o.alive ? '' : 'dead'}" style="--c:${HEX(shade(o.color, 1.15))}"><i class="portrait face-${o.driver}" aria-hidden="true"></i><div class="life"><b>${esc(o.name)}</b> ${s.flags && s.flags.some(f => f.by === o) ? FLAG_IC : ''}<span class="hp">${o.shield>0?"<em>+"+Math.ceil(o.shield)+"</em>":""}${Math.ceil(o.hp)}</span></div><div class="bar" role="meter" aria-label="${esc(o.name)} health" aria-valuenow="${Math.ceil(o.hp)}" aria-valuemin="0" aria-valuemax="${Math.ceil(o.max)}"><i style="width:${o.hp / o.max * 100}%"></i></div></div>`).join('')}</div><div class="panel top ${drop?"airborne":""}" style="--c:${c}">${drop ? "" : `<i class="portrait face-${t.driver}" aria-hidden="true"></i>`}<b>${drop ? 'Dropping in' : esc(t.name) + (s.phase !== 'aim' ? ' fires' : t.human ? ', your turn' : ' is aiming')}</b><div class="sub">Round ${s.round}${s.flags ? ` of ${tune.flag_rounds}` : ''}, ${WX[s.wx].name.toLowerCase()}${s.zone ? `, safe ground ${Math.round(s.zone)} m` : ''}</div>${s.flags ? `<div>Flags: ${teamPaint(0).name} ${s.score[0]}, ${teamPaint(1).name} ${s.score[1]} <span class="sub">(first to ${tune.flag_wins})</span></div>` : ''}<div class="clock"><i id="ck"></i></div></div><div class="panel wind"><svg viewBox="-40 -40 80 80"><circle r="36" fill="none" stroke="#ffeebc" stroke-width="2.6"/><path d="M0-36v6M0 36v-6M36 0h-6M-36 0h6" stroke="#ffca30" stroke-width="4"/><g id="wa"><path d="M0-30 15 3L0-3L-15 3z" fill="#ffb51e" stroke="#101c29" stroke-width="2"/><path d="M-11 6L0 28L11 6L0 1Z" fill="#fff1cd"/></g></svg><b>Wind ${Math.round(s.wind.v || 0)}</b><small>${s.gust > 0.4 ? 'gusts of ' + Math.round(s.gust) : 'steady'}</small></div>`;
    if (s.phase === 'aim' && t.human) h += `<div class="panel console">${TOUCH || t.act==="move" ? "" : `<div class="weaponReadout" role="status"><b>${WEAPONS[t.slot].name}</b><small>${WEAPONS[t.slot].type}</small>${WEAPONS[t.slot].line}</div>`}<div class="gauges"><div>Barrel <b id="ga"></b></div><div>Power <b id="gp"></b><div class="bar" style="--c:#ffb347"><i id="gb"></i></div></div><div>Fuel <b id="gf"></b></div></div><div class="slots ${t.act === 'move' ? 'off' : ''}">${weaponsOf(t).map((k, i) => `<button data-a="slot" aria-label="${WEAPONS[k].name}. ${WEAPONS[k].line}" aria-pressed="${t.slot===k}" data-v="${k}" class="${t.slot === k ? 'on' : ''}"><b class="kn">${i + 1}</b>${icon(k)}<div>${WEAPONS[k].name}</div><small>${t.ammo[k] > 900 ? (TOUCH ? '&#8734;' : 'Unlimited') : t.ammo[k] + ' left'}</small></button>`).join('')}</div><button class="go fire" data-a="fire">${t.act === 'move' ? 'End<br>move' : WEAPONS[t.slot].use ? 'Use' : WEAPONS[t.slot].self ? 'Raise' : 'Fire'}</button></div>`;
    const hint = drop ? (s.crates.some(q => q.t.human && q.stage === 'fall') ? (s.tanks.filter(q => q.human).length > 1 ? TOUCH ? 'P1 steers on the left, P2 on the right' : 'P1 steers with W A S D, P2 with the arrows' : TOUCH ? 'Steer your container with the left stick' : 'Steer your container: W A S D or arrows') : TOUCH ? 'Tap to skip' : 'Space to skip') : s.phase === 'aim' && t.human ? (t.act === 'move' ? 'Moving this turn, so no shooting. ' + (TOUCH ? 'Tap End move when you are there.' : 'Space ends the move.') : t.chill ? 'Frozen solid: no driving, weak shots' : (s.flags && flagHint(t)) || (moveOnly() && s.round === 1 ? 'Move or attack: ' + (TOUCH ? 'drive with the right stick' : 'drive with the arrows') + ', or fire. Not both.' : s.round === 1 ? 'The target shows where it lands. Gusts can push it inside the ring.' : `${WX[s.wx].name}: ${WX[s.wx].tip}`)) : ''; if (hint) h += `<div class="hint" style="${drop ? 'bottom:40px' : ''}">${hint}</div>`; if (s.note && scene === 'play') h += `<div class="big" style="color:${s.note.c}">${esc(s.note.text)}</div>`; if (scene === 'pause') h += `<div class="panel mid"><h2>Paused</h2><button class="go" data-a="resume">Back to it</button><button data-a="mixer">Sound settings</button><button data-a="mute">${muted ? 'Turn sound on' : 'Turn sound off'}</button><button data-a="menu">Leave the match</button></div>`;
  } else if (scene === 'over' || scene === 'results') h = `<div class="panel mid end"><h2>${esc(s.gained)}</h2><p>${s.flagWin ? (scene === 'results' ? s.score[0] === s.score[1] ? 'Flags level. Damage decided it.' : `Flags home ${s.score[s.winner]} to ${s.score[1 - s.winner]}. Hang them up.` : s.winner === null ? 'Dead level, flags and damage. Go again.' : s.score[0] === s.score[1] ? 'Flags level. They did more damage.' : 'They got your flag home. Awkward.') : scene === 'results' ? 'Last tank standing. The others are walking home.' : 'Your driver got away. The tank did not.'}</p><table><tr><th>Driver</th><th>Tank</th><th>Damage</th><th>Hits</th>${s.flags ? '<th>Flags</th>' : ''}</tr>${s.tanks.slice().sort((a, b) => b.dealt - a.dealt).slice(0, 8).map(t => `<tr><td>${esc(t.name)}</td><td>${t.T.name}</td><td>${Math.round(t.dealt)}</td><td>${t.hits}</td>${s.flags ? `<td>${t.caps || 0}</td>` : ''}</tr>`).join('')}</table>${s.xp.map(x => `<p>${DRIVERS[x.t.driver].name.split(' ')[0]} learned the ${x.t.T.name}: +${x.xp} experience ${pips(x.lv)}${x.up ? ' <b style="color:var(--hot)">New level!</b>' : ''}</p>`).join('')}<div class="row"><button class="go" data-a="again">Rematch</button><button data-a="menu">Change setup</button></div></div>`;
  const y = [...uiEl.querySelectorAll('.panel')].map(e => e.scrollTop), was = uiEl.dataset.s; uiEl.dataset.s = scene + picking; uiEl.innerHTML = h; if (was === uiEl.dataset.s) uiEl.querySelectorAll('.panel').forEach((e, k) => { if (y[k]) e.scrollTop = y[k]; });
}
const flagHint = t => { const own = state.flags[t.team], foe = state.flags[1 - t.team]; return foe.by === t ? 'You have their flag. Drive it back to your base.' : own.by ? `${esc(own.by.name)} has your flag. Stop them!` : own.s === 'down' ? 'Your flag is on the ground. Touch it to send it home.' : state.round === 1 ? 'Move or attack, not both. Drive to grab their flag; ' + (TOUCH ? 'the flag button' : 'F') + ' looks at it.' : ''; };
const fillPicks = () => { for (const p of setup.picks) { p.weps = p.weps.filter(w => WEAPONS[w]); for (const w of SPECIALS) if (p.weps.length < PICKS && !p.weps.includes(w)) p.weps.push(w); } };
const goLoad = () => { while (setup.picks.length < humansIn()) setup.picks.push(newPick(setup.picks.length)); fillPicks(); picking = 0; scene = 'loadout'; look.off = 0; restage(); ui(); }, restage = () => showStage(setup.picks[picking], paintFor(picking).hex);
const ready = () => { if (setup.picks[picking].weps.length !== PICKS) return; if (picking + 1 < humansIn()) { picking++; restage(); ui(); } else newMatch(); };
const act = {
  home(){Lobby.home();}, mixer(){Lobby.show();},
  mode(v) { setup.mode = v; ui(); }, goal(v) { setup.goal = v; ui(); }, start() { goWide(); goLoad(); }, mute() { setMuted(!muted); ui(); }, back() { if (picking) { picking--; restage(); ui(); } else { scene = 'title'; restage(); ui(); } }, paint: choosePaint, driver(v) { setup.picks[picking].driver = v; restage(); ui(); }, tank(v) { setup.picks[picking].tank = v; restage(); stageFig.userData.showTank = true; ui(); }, ready,
  map(v) { const L = ['random', ...Object.keys(MAPS)], i = L.indexOf(setup.map); setup.map = L[(i + +v + L.length) % L.length]; save(); toTitle(); }, dice() { const a = SPECIALS.slice(), w = []; while (w.length < PICKS) w.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); setup.picks[picking].weps = w; ui(); },
  wep(v) { const w = setup.picks[picking].weps, i = w.indexOf(v); if (i >= 0) w.splice(i, 1); else { if (w.length >= PICKS) w.shift(); w.push(v); } ui(); }, slot(v) { if (state.phase === 'aim' && cur().human) { cur().slot = v; ui(); } }, fire() { if (state.phase === 'aim' && cur().human) pull(cur()); }, resume() { scene = 'play'; ui(); }, menu: toTitle, again: newMatch,
};
uiEl.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { if(b.dataset.a==="slot")Mix.play("ratchet",.32,1.31);else if(b.dataset.a!=="fire")sfx.click(); act[b.dataset.a](b.dataset.v); if (document.activeElement) document.activeElement.blur(); } });
uiEl.addEventListener('input', e => { const k = e.target.dataset.r; if (k) { setup[k] = +e.target.value; document.getElementById(k === 'level' ? 'lv' : 'hv').textContent = setup[k]; } });
function project(p, e, low = -1e4) { // low: keep the label at least this far down the screen
  const v = p.clone().project(cam); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { e.style.display = 'none'; return; } e.style.display = ''; e.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px,${Math.max(low, (0.5 - v.y * 0.5) * innerHeight)}px) translate(-50%,-100%)`; }
function hud() {
  document.body.classList.toggle('cutaway',scene==='play'&&!!state.cine);
  drawPad();
  const s = state, $ = id => document.getElementById(id); if (scene === 'play' && s.turn >= 0) { const t = cur(); if ($('ck')) $('ck').style.width = (s.phase === 'aim' ? clamp(s.left / tune.turn_time, 0, 1) * 100 : 0) + '%'; if ($('ga')) { const a = Math.round(t.pitch*57.3)+'°', power = String(Math.round(t.power)); if ($('ga').textContent !== a) $('ga').textContent=a; if ($('gp').textContent !== power) $('gp').textContent=power; $('gb').style.width = t.power + '%'; $('gf').textContent = Math.round(t.fuel) + ' m'; } } if ($('wa')) $('wa').setAttribute('transform', `rotate(${-angDiff(Math.atan2(s.wind.x, s.wind.z), look.yaw) * 57.3})`);
  const list = scene === 'figures' ? s.labels.map((l, i) => ({ k: 'f' + i, h: l[0], p: l[1] })) : scene === 'play' && s.phase !== 'drop' ? s.tanks.filter(t => t.alive).map(t => ({ k: 't' + t.i, h: `${esc(t.name)}<div class="bar" style="--c:${HEX(shade(t.color, 1.2))}"><i style="width:${t.hp / t.max * 100}%"></i></div>`, p: t.pos.clone().add(V3(0, 5.2, 0)) })) : [];
  if (s.flags && scene === 'play') for (const f of s.flags) if (!f.by) list.push({ k: 'g' + f.team, h: `<b style="color:${HEX(shade(teamPaint(f.team).hex, 1.5))}">${teamPaint(f.team).name} flag</b>`, p: f.pos.clone().add(V3(0, 6.2, 0)) });
  if (s.aim && scene === 'play') list.push({ k: 'aim', h: `<b style="color:${s.aim.c}">${s.aim.h}</b>`, p: s.aim.p.clone() }); if (scene !== 'title') for (const t of s.tanks) if (t.esc && t.esc.sayT > 0 && scene==='play' && state.cine?.t===t && t.esc.s !== 'gone') list.push({ k: 's' + t.i, h: `<span class="say">${esc(t.esc.say)}</span>`, p: t.esc.p.clone().add(V3(0,['balloons','umbrella'].includes(t.esc.how)?6.38:3.72,0)) });
  for (const [k, e] of tagEls) if (!list.some(l => l.k === k)) { e.remove(); tagEls.delete(k); } for (const l of list) { let e = tagEls.get(l.k); if (!e) { e = document.createElement('div'); e.className = l.k[0]==="t"?"tag tankTag":"tag"; tagsEl.append(e); tagEls.set(l.k, e); } if (e.dataset.h !== l.h) { e.innerHTML = l.h; e.dataset.h = l.h; } project(l.p, e, l.k === 'aim' ? (document.body.classList.contains('phone') ? 72 : 125) : undefined); if (l.k === 'aim') e.style.marginTop = '54px'; } nums = nums.filter(n => { if (n.t > 1.5) { n.e.remove(); return false; } project(n.p, n.e); n.e.style.opacity = clamp((1.5 - n.t) * 2, 0, 1); return true; });
}

// ---- Scenes --------------------------------------------------------------------------------------
const hazeC = new THREE.Color();
function ambient(dt, cameraDt=dt) {
  const W = WX[state.wx], k = Math.min(1, dt * 0.8), u = skyU, to = (o, v) => { o.value = lerp(o.value, v, state.t < 0.1 ? 1 : k); }; u.t.value += dt; to(u.dark, W.dark); to(u.clear, W.clear || 0); to(u.hk, W.hk || 0); if (W.haze) u.haze.value.lerp(hazeC.set(W.haze), state.t < 0.1 ? 1 : k * 2); const h = u.hk.value, c = u.clear.value, d = u.dark.value;
  world.fog.density = lerp(world.fog.density, W.fog, state.t < 0.1 ? 1 : k); world.fog.color.copy(FOG).lerp(hazeC.set(0xa6dadb), .87 - d*.58).lerp(u.haze.value, h); sun.intensity = lerp(3.1, 1.5, d) * (1 - h * 0.45) + c * 0.7 + u.flash.value * 3; hemi.intensity = lerp(1.67, 1.52, d) + h * 0.35 + u.flash.value * 2; 
  for (const n of nums) { n.t += dt; n.p.y += dt * 2; } Ink.step(dt); fx.step(dt, look.pos, state.wind, W); camera(cameraDt);
}
let lastPhase = '';
const scenes = {
  title: { update(dt) { state.t += dt; const u = stageFig.userData; poseDriver(u.d, 'idle', state.t); if (pressed('Enter')) goLoad(); ambient(dt); } },
  loadout: { update(dt) { state.t += dt; const u = stageFig.userData; poseDriver(u.d, 'idle', state.t); if (u.t.root.userData.drill) u.t.root.userData.drill.rotation.z += dt; if (pressed('Escape')) act.back(); else if (pressed('Enter')) ready(); if (scene === 'loadout') ambient(dt); } },
  figures: { update(dt) { state.t += dt; ambient(dt); } },
  play: { update(dt) {
    if (pressed('KeyP') || pressed('Escape')) { scene = 'pause'; ui(); return; } if (pressed('KeyC') || pressed('Tab')) { if (look.view === 'target') look.tgt = (look.tgt || 0) + 1; const n = state.turn >= 0 ? foes(cur()).length || 1 : 1; if (look.view === 'target' && look.tgt % n === 0) look.view = 'tank'; else { if (look.view !== 'target') look.tgt = 0; look.view = 'target'; } look.off = 0; look.pan.set(0, 0, 0); } if (pressed('KeyB')) { look.view = look.view === 'wide' ? 'tank' : 'wide'; look.off = 0; look.pan.set(0, 0, 0); } if (pressed('KeyF') && state.flags) { const foe = 1 - cur().team; if (look.view !== 'flag') { look.view = 'flag'; look.fl = foe; } else if (look.fl === foe) look.fl = 1 - foe; else look.view = 'tank'; look.off = 0; look.pan.set(0, 0, 0); } if (pressed('KeyV')) { look.view = 'tank'; look.off = 0; look.pitch = 0.42; look.dist = 22; look.pan.set(0, 0, 0); }
    const d = stepMatch(dt); const k = state.phase + (state.phase === 'drop' ? state.crates.some(c => c.t.human && c.stage === 'fall') : ''); if (k !== lastPhase && scene === 'play') { lastPhase = k; ui(); } ambient(state.cine ? d : dt, state.cine ? dt*.92 : dt);
  } },
  pause: { update(dt) { if (pressed('KeyP') || pressed('Escape')) { scene = 'play'; ui(); } camera(dt); } },
  over: { update(dt) { ends(dt); } }, results: { update(dt) { ends(dt); } },
};
function ends(dt) { state.t += dt; stepParty(dt); for (const t of state.tanks) { stepEscape(t, dt); poseTank(t, dt); } stepDebris(dt); if (pressed('KeyR') || pressed('Enter')) { newMatch(); return; } ambient(dt); }
function drawFrame() { guides(); hud(); const time = clock.now(); renderer.shadowMap.autoUpdate = false; if (drawFrame.prev !== state || time >= drawFrame.next || params.get('manual')==='1') { renderer.shadowMap.needsUpdate = true; drawFrame.prev = state; drawFrame.next = time + (LITE ? .048 : .031); } terrain.sight(cam,state.tanks); Ink.draw(cam,state); renderer.render(world, cam); }
