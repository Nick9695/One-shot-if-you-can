'use strict';
// The second shelf of weapons. Each entry says what happens when its shell lands: land(shell, point,
// tank, normal) returns true to keep the shell going. self: used on yourself. flat: no gravity or wind.
const near = (p, r, skip) => state.tanks.filter(o => o.alive && o !== skip && o.pos.distanceTo(p) < r);
const small = (p, w, t, opt) => {
  if(w==="march"||w==="dog"||w==="plug") Ink.hit(w,p,tune[w+"_r"]);
  if(w==="march") Mix.hit(w,p);
  if(w==="dog"||w==="plug") Mix.effect(p,"dirt",.95,w==="dog"?.94:1.28);
  blast(p, tune[w + "_r"], tune[w + "_dmg"], t, opt);
};
const skyShell = (x, y, z, w, t) => { Mix.effect(V3(x,y-30,z),"fly",w==="piano"?.63:.22,w==="piano"?.71:1.34,.84);shell(V3(x, y, z), V3(0, -14, 0), w, t, 1); };
const ARSENAL = {
  pin: { name: 'Rolling Pin', line: 'Rolls downhill until it finds somebody.', c: 0xe0b070, ic: '<path d="M8 22 22 8M4 26l4-4M22 8l4-4M7 17l6 6L23 13l-6-6z"/>',
    land(s, p) { if (s.rolled) { small(p, 'pin', s.t); return; } s.rolled = true; s.roll = 4.5; s.v.y = 0; s.v.multiplyScalar(0.55); return true; } },
  march: { name: 'Marching Band', line: 'Six blasts stomp forward in a row.', c: 0xff8f6a, ic: '<circle cx="5" cy="23" r="2"/><circle cx="13" cy="17" r="3"/><circle cx="23" cy="9" r="4.5"/>',
    land(s, p, t) { const d = V3(s.v.x, 0, s.v.z).normalize(), a = p.clone(); for (let i = 0; i < 6; i++) after(i * 0.24, () => { const x = a.x + d.x * i * 4.2, z = a.z + d.z * i * 4.2; if (terrain.solid(x, z)) small(V3(x, terrain.height(x, z), z), 'march', t, { dig: 0.8 }); }); } },
  mail: { name: 'Mail Drop', line: 'Seven parcels fall where it lands.', c: 0xf0d8a0, ic: '<path d="M4 9h22v15H4zM4 9l11 9L26 9M15 1v5"/>',
    land(s, p, t) { if (s.sub) { small(p, 'mail', t); return; } fx.ring(p.x, p.y, p.z, 8, 0xf0d8a0); state.last = p.clone(); for (let i = 0; i < 7; i++) { const x = p.x + (i ? lerp(-7, 7, rng()) : 0), z = p.z + (i ? lerp(-7, 7, rng()) : 0); after(0.5 + i * 0.22, () => skyShell(x, p.y + 42, z, 'mail', t)); } } },
  toot: { name: 'Triple Toot', line: 'Three shells in a fan.', c: 0xffd070, fan: 3, ic: '<path d="M15 27 6 6M15 27V3M15 27l9-21"/>', land(s, p, t) { small(p, 'toot', t); } },
  piano: { name: 'Moving Day', line: 'Somebody drops a piano. Mind the pedals.', c: 0x5a4030, ic: '<path d="M4 6h22v12H4zM4 13h22M9 13v5M14 13v5M20 13v5M6 18v8M24 18v8"/>',
    land(s, p, t) { if (s.sub) { small(p, 'piano', t);  return; } fx.ring(p.x, p.y, p.z, 5, 0xffe0b0); state.last = p.clone();  after(0.7, () => skyShell(p.x, p.y + 44, p.z, 'piano', t)); },
    model(m) { m.clear(); const b = mat(0x1c1512, 0.25, 0.1), w = mat(0xf2ead9, 0.5, 0); add(m, box(2.6, 1.5, 1), b); add(m, box(2.6, 0.16, 0.6), b, 0, -0.1, 0.75); add(m, box(2.3, 0.06, 0.4), w, 0, 0.01, 0.8); for (let i = 0; i < 9; i++) add(m, box(0.09, 0.08, 0.24), b, -1 + i * 0.25, 0.06, 0.74); for (const x of [-1.15, 1.15]) add(m, box(0.16, 0.9, 0.16), b, x, -0.75, 0.9); m.scale.setScalar(1.5); } },
  plug: { name: 'Plughole', line: 'Sucks every tank nearby together, then pops.', c: 0x7060ff, ic: '<path d="M15 15a3 3 0 1 1 3 3 7 7 0 1 1-7-7 11 11 0 1 1 11 11"/>',
    land(s, p, t) { state.last = p.clone(); for (let i = 0; i < 3; i++) after(i * 0.28, () => { fx.ring(p.x, p.y, p.z, 16 - i * 4, 0x8f80ff);  for (const o of near(p, tune.plug_pull)) { const d = V3(p.x - o.pos.x, 0, p.z - o.pos.z), l = d.length(); if (l > 1.5) o.kv.add(d.multiplyScalar(Math.min(9, l * 0.9) / l)); } }); after(1.5, () => small(V3(p.x, terrain.height(p.x, p.z), p.z), 'plug', t)); } },
  cold: { name: 'Cold Snap', line: 'Freezes tanks: no driving, weak shots, two turns.', c: 0xa8e8ff, ic: '<path d="M15 2v26M4 8l22 14M26 8 4 22M15 7l-3-3M15 7l3-3M15 23l-3 3M15 23l3 3"/>',
    land(s, p, t) { small(p, 'cold', t, { crater: false }); fx.ring(p.x, p.y, p.z, 8, 0xc8f2ff); for (const o of near(p, tune.cold_r)) { o.frozen = 2; floatNum(o.pos, 'frozen', '#bfeeff'); events.push({ type: 'frozen', who: o.i }); } } },
  hop: { name: 'Hop Ticket', line: 'You land where the shell lands.', c: 0x8affc0, ic: '<path d="M4 24c2-14 18-14 21-3M25 21l1-8M25 21l-7-3M4 24v3"/>',
    land(s, p, t) { if (!t.alive || !terrain.solid(p.x, p.z)) return; for (const f of state.flags || []) if (f.by === t) { f.by = null; f.s = 'down'; f.pos.copy(t.pos); f.since = state.round; } Ink.hit("hop",t.pos); poof(t.pos, [0.5, 1, 0.75]); t.pos.set(p.x, p.y + 2.2, p.z); t.vy = 0; t.top = undefined; t.kv.set(0, 0, 0); Ink.hit("hop",t.pos); poof(t.pos, [0.5, 1, 0.75]); state.last = p.clone(); Mix.hit("hop",p); } },
  tea: { name: 'Tea Break', line: 'Skip the shooting, mend the tank.', c: 0xffc0a0, self: 1, ic: '<path d="M5 11h16v8a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM21 13h3a3 3 0 0 1 0 6h-3M10 3c2 2-2 3 0 5M15 3c2 2-2 3 0 5"/>',
    use(t) { const a = Math.min(tune.tea_hp, t.max - t.hp); t.hp += a; floatNum(t.pos, '+' + Math.round(a), '#a8f0a0'); for (let i = 0; i < 30; i++) fx.smoke.add(t.pos.x + vr(-1, 1), t.pos.y + 2, t.pos.z + vr(-1, 1), 0, vr(1, 4), 0, 1.6, 0.5, 1.8, [0.95, 0.95, 0.92], 0.5);  } },
  ruler: { name: 'Long Ruler', line: 'Flies dead straight. No drop, no wind.', c: 0xff7090, flat: 1, ic: '<path d="M2 19 24 7l4 4L6 23zM9 16l2 3M14 13l2 3M19 10l2 3"/>', land(s, p, t) { small(p, 'ruler', t); } },
  hive: { name: 'Angry Hive', line: 'Bees. They stay for three turns.', c: 0xffc820, ic: '<path d="M15 3c7 0 10 5 10 12s-4 12-10 12S5 22 5 15 8 3 15 3zM6 11h18M5 17h20M8 23h14"/>',
    land(s, p, t) { small(p, 'hive', t, { dig: 0.5 }); for (const o of near(p, tune.hive_r + 3)) { o.stung = 3; o.stungBy = t; floatNum(o.pos, 'bees!', '#ffd84a'); } } },
  grumble: { name: 'Grumble', line: 'An earthquake. Shakes every tank for yards around.', c: 0xb08a60, ic: '<path d="M2 15h5l3-9 5 18 4-13 3 6h6"/>',
    land(s, p, t) { state.last = p.clone();  look.shake = 1.6; for (let i = 0; i < 3; i++) fx.ring(p.x, p.y, p.z, tune.grumble_r * (0.5 + i * 0.25), 0xc8a070); for (let i = 0; i < 60; i++) { const a = vr(0, TAU), r = vr(2, tune.grumble_r), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; if (terrain.solid(x, z)) fx.chunk(x, terrain.height(x, z), z, vr(-2, 2), vr(5, 11), vr(-2, 2), vr(0.2, 0.6), 0x5b4129); } for (const o of near(p, tune.grumble_r)) { o.vy = 6; o.pos.y += 0.1; hurt(o, dmgOf(t, tune.grumble_dmg) * (1 - 0.6 * o.pos.distanceTo(p) / tune.grumble_r), t, 'quake'); } } },
  thief: { name: 'Borrowed Bolts', line: 'What it takes off them, it bolts onto you.', c: 0x70ff90, ic: '<path d="M9 4a6 6 0 0 0 5 9l9 13 4-3-10-12a6 6 0 0 0-4-8v5l-4 1z"/>',
    land(s, p, t) { const sum = () => foes(t).reduce((a, o) => a + o.hp, 0), was = state.tanks.filter(o => o.team !== t.team).reduce((a, o) => a + o.hp, 0); small(p, 'thief', t); const got = Math.max(0, was - sum()); if (got > 0 && t.alive) { Ink.link(p,t.pos); Mix.effect(t.pos,"ratchet",.81,1.07,.35); const a = Math.min(got, t.max - t.hp); t.hp += a; floatNum(t.pos, '+' + Math.round(a), '#a8f0a0'); ui(); } } },
  trap: { name: 'Trapdoor', line: 'Opens a deep shaft. Thin ground opens right through.', c: 0x404040, ic: '<path d="M3 9h7v17h10V9h7M15 1v14M11 11l4 4 4-4"/>',
    land(s, p) { state.last = p.clone(); const R = tune.trap_r; terrain.edit(p.x, p.z, R + 1, (i, x, z, h) => Math.hypot(x - p.x, z - p.z) < R ? h - tune.trap_deep : h); fx.splash(p.x, p.y, p.z, R);  look.shake = 0.7; } },
  popper: { name: 'Party Popper', line: 'Bursts, then the bits burst too.', c: 0xff70d0, ic: '<path d="M4 27 11 9l10 10zM18 7l2-5M22 11l6-3M21 15h6M14 5l-1-3"/>',
    land(s, p, t) { small(p, 'popper', t, { dig: 0.6 }); if (s.sub) return; for (let i = 0; i < 8; i++) { const a = i * 0.785 + rng(), v = lerp(3, 7, rng()); shell(p.clone().add(V3(0, 0.8, 0)), V3(Math.sin(a) * v, lerp(8, 13, rng()), Math.cos(a) * v), 'popper', t, 1); state.shells[state.shells.length - 1].safe = 0.3; } } },
  dog: { name: 'Sleeping Dog', line: 'A mine. Naps until a rival drives too close.', c: 0xc09070, ic: '<circle cx="14" cy="18" r="8"/><path d="M14 10V6M20 3h6l-6 6h6"/>',
    land(s, p, t) { state.last = p.clone(); const g = new THREE.Group(); add(g, ball(0.7, 14), mat(0x2a2624, 0.4, 0.4), 0, 0.4, 0); for (const x of [-1, 1]) add(g, pill(0.16, 0.35), mat(0x7a4a2c, 0.9, 0), x * 0.6, 0.75, 0.1, 0, 0, x * 0.5); add(g, ball(0.14, 8), mat(0xff5030, 0.4, 0, { emissive: 0xff3010, emissiveIntensity: 1.5 }), 0, 1.1, 0); g.position.copy(p); world.add(g); state.mines.push({ g, p: p.clone(), t, team: t.team, arm: 1.2, until: state.round + 6 });  } },
  jar: { name: 'Twister Jar', line: 'Lets a twister out where it breaks. Three turns.', c: 0xbfd0d8, ic: '<path d="M5 5h20M7 10h15M10 15h11M12 20h6M14 25h3"/>', land(s, p) { state.last = p.clone(); state.jar = 4; state.twister = { x: p.x, z: p.z, tx: p.x, tz: p.z };  } },
};
function poof(p, c) { for (let i = 0; i < 34; i++) { const a = vr(0, 6.28), v = vr(1, 6); fx.smoke.add(p.x, p.y + 1, p.z, Math.cos(a) * v, vr(-1, 5), Math.sin(a) * v, vr(0.6, 1.4), 0.8, vr(1.6, 3), c, 0.75, -0.4, 2.2); } }
function stepRoll(s, dt) { // a shell trundling over the ground
  const p = s.p, v = s.v; s.roll -= dt; if (!terrain.solid(p.x, p.z)) { s.roll = 0; s.rolled = true; return; }
  const n = terrain.normal(p.x, p.z); v.x += n.x * 17 * dt; v.z += n.z * 17 * dt; const f = Math.max(0, 1 - 0.3 * dt); v.x *= f; v.z *= f; v.y = 0; p.x += v.x * dt; p.z += v.z * dt; p.y = terrain.height(p.x, p.z) + 0.3; s.m.position.copy(p); s.m.rotation.x += v.length() * dt; if (vr() < 0.5) fx.smoke.add(p.x, p.y, p.z, 0, 1, 0, 0.6, 0.3, 1, [0.4, 0.33, 0.25], 0.5);
  if (s.roll <= 0 || (s.roll < 3.8 && v.length() < 0.8) || near(p, 2.6, s.age < 1 ? s.t : null).length) { s.roll = 0; land(s, n); }
}
function stepMines(dt) {
  for (const m of state.mines) { const prev=m.arm; m.arm -= dt; if(prev>0 && m.arm<=0) Mix.effect(m.p,"pin",1,.87); const ok = terrain.solid(m.p.x, m.p.z); m.p.y = ok ? terrain.height(m.p.x, m.p.z) : m.p.y - 12 * dt; m.g.position.copy(m.p); if (vr() < 0.02) fx.smoke.add(m.p.x, m.p.y + 1.4, m.p.z, 0.3, 0.9, 0, 1.8, 0.2, 0.5, [0.95, 0.95, 1], 0.7);
    if (ok && m.arm <= 0 && state.tanks.some(o => o.alive && o.out && !o.chute && o.team !== m.team && o.pos.distanceTo(m.p) < tune.dog_wake)) { m.gone = true; small(m.p.clone(), 'dog', m.t); } if (!ok && m.p.y < -50 || state.round > m.until) m.gone = true; if (m.gone) world.remove(m.g); }
  state.mines = state.mines.filter(m => !m.gone);
}
let funnel = null;
function stepTwister(dt) { // glides to its next spot; fly() bends shells round it
  const T = state.twister; if (!funnel) { funnel = new THREE.Mesh(new THREE.CylinderGeometry(9, 1.4, 38, 28, 12, true), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: skyU, vertexShader: 'uniform float t;varying vec2 u;void main(){u=uv;vec3 q=position;q.x+=sin(q.y*.16+t*2.)*2.*uv.y;q.z+=cos(q.y*.13+t*1.7)*2.*uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}', fragmentShader: `uniform float t;varying vec2 u;${FBM}void main(){float a=fb(vec2(u.x*9.+t*2.6+u.y*3.,u.y*7.-t*1.2));gl_FragColor=vec4(vec3(.34,.33,.31)+a*.25,smoothstep(.2,.75,a)*(1.-u.y*.75)*.9);}` })); funnel.renderOrder = 3; world.add(funnel); }
  funnel.visible = !!T; if (!T) return; const d = Math.hypot(T.tx - T.x, T.tz - T.z), k = Math.min(1, 14 * dt / Math.max(d, 0.01)); T.x += (T.tx - T.x) * k; T.z += (T.tz - T.z) * k; const y = terrain.solid(T.x, T.z) ? terrain.height(T.x, T.z) : -6; funnel.position.set(T.x, y + 18.5, T.z);
  for (let i = 0; i < 3; i++) { const a = vr(0, 6.28), r = vr(1, 4); fx.smoke.add(T.x + Math.cos(a) * r, y + vr(0, 3), T.z + Math.sin(a) * r, -Math.sin(a) * 11, vr(2, 9), Math.cos(a) * 11, 0.7, 0.8, 2.4, [0.36, 0.31, 0.26], 0.5); } if (vr() < 0.12) fx.chunk(T.x, y + 1, T.z, vr(-6, 6), vr(8, 18), vr(-6, 6), vr(0.2, 0.6), 0x4a3322);
}
