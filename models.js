'use strict';
// Every figure in the game, modelled in code: four tanks, four drivers, the bicycle, the
// shipping container and the cargo plane. Forward is +Z.
const matCache = {};
function mat(color, rough = 0.6, metal = 0.1, extra) { const k = `${color}|${rough}|${metal}|${extra ? JSON.stringify(extra) : ''}`; return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra })); }
const STEEL = () => mat(0x4b4e50, 0.45, 0.6), DARK = () => mat(0x23211f, 0.8, 0.2), RUBBER = () => mat(0x1c1b1a, 0.95, 0);
function add(parent, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 14) => new THREE.SphereGeometry(r, n, n * 0.75 | 0);
const pill = (r, h) => new THREE.CapsuleGeometry(r, h, 4, 10);
function prof(pts, width, bevel = 0.07) { // a side outline [z,y]..., pulled out sideways with chamfered edges
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }); g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g;
}
const shade = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); o.r = Math.min(1, o.r); o.g = Math.min(1, o.g); o.b = Math.min(1, o.b); return o.getHex(); };

function track(g, x, len, h, w, wheels) {
  const r = h / 2, l = len / 2 - r, pts = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; pts.push([l + Math.cos(a) * r, r + Math.sin(a) * r]); } for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + i / 8 * Math.PI; pts.push([-l + Math.cos(a) * r * 0.95, r + Math.sin(a) * r]); }
  add(g, prof(pts, w, 0.04), RUBBER(), x);
  const n = Math.round((l * 4 + Math.PI * h) / 0.26), im = new THREE.InstancedMesh(box(w + 0.08, 0.07, 0.15), mat(0x3a3733, 0.7, 0.5), n), o = new THREE.Object3D(), P = l * 4 + 2 * Math.PI * r;
  for (let i = 0; i < n; i++) { let d = i / n * P; if (d < 2 * l) o.position.set(x, 0, -l + d), o.rotation.set(0, 0, 0); else if ((d -= 2 * l) < Math.PI * r) { const a = -Math.PI / 2 + d / r; o.position.set(x, r + Math.sin(a) * r, l + Math.cos(a) * r); o.rotation.set(-a - Math.PI / 2, 0, 0); } else if ((d -= Math.PI * r) < 2 * l) o.position.set(x, h, l - d), o.rotation.set(0, 0, 0); else { d -= 2 * l; const a = Math.PI / 2 + d / r; o.position.set(x, r + Math.sin(a) * r, -l + Math.cos(a) * r); o.rotation.set(-a - Math.PI / 2, 0, 0); } o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.castShadow = true; g.add(im);
  const sx = x + Math.sign(x) * (w / 2);
  for (let i = 0; i < wheels; i++) { const z = lerp(-l, l, i / (wheels - 1)); add(g, cyl(r * 0.72, r * 0.72, 0.16, 14), STEEL(), sx, r, z, 0, 0, Math.PI / 2); add(g, cyl(r * 0.25, r * 0.25, 0.26, 8), DARK(), sx, r, z, 0, 0, Math.PI / 2); }
}
function lamp(g, x, y, z) { add(g, cyl(0.15, 0.12, 0.16, 12), STEEL(), x, y, z, Math.PI / 2); add(g, cyl(0.12, 0.12, 0.03, 12), mat(0xfff0c8, 0.3, 0, { emissive: 0xffd890, emissiveIntensity: 1.6 }), x, y, z + 0.09, Math.PI / 2); }
function rivets(g, m, list) { const im = new THREE.InstancedMesh(ball(0.05, 6), m, list.length), o = new THREE.Object3D(); list.forEach((p, i) => { o.position.set(...p); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); g.add(im); }

const TANKS = {
  bulwark: { name: 'Bulwark', line: 'Slab-sided bruiser. Most armour, least fuel.', hp: 120, speed: 1, dmg: 1, dig: 1, fuel: 0.6 },
  magpie: { name: 'Magpie', line: 'Six-wheeled scout. Thin skin, double fuel.', hp: 86, speed: 1, dmg: 1, dig: 1, fuel: 2 },
  longneck: { name: 'Longneck', line: 'Rear-gun sniper. Shoots further and harder.', hp: 92, speed: 1.12, dmg: 1.1, dig: 1, fuel: 0.9 },
  burrower: { name: 'Burrower', line: 'Drill-nosed digger. Blows bigger holes.', hp: 104, speed: 0.98, dmg: 0.97, dig: 1.22, fuel: 1 },
};
function buildTank(kind, color) {
  const root = new THREE.Group(), hull = new THREE.Group(), turret = new THREE.Group(), gun = new THREE.Group(); root.add(hull, turret); turret.add(gun);
  const P = mat(color, 0.42, 0.25), D = mat(shade(color, 0.6), 0.55, 0.25), L = mat(shade(color, 1.22), 0.42, 0.2), S = STEEL(), K = DARK(); let hatch;
  const barrel = (len, r, y = 0, x = 0) => { add(gun, cyl(r * 0.85, r, len, 16), S, x, y, len / 2, Math.PI / 2); add(gun, cyl(r * 1.5, r * 1.5, 0.45, 14), P, x, y, 0.35, Math.PI / 2); add(gun, cyl(r * 0.62, r * 0.62, 0.02, 14), mat(0x050505, 1, 0), x, y, len + 0.012, Math.PI / 2); };
  if (kind === 'bulwark') {
    for (const s of [-1, 1]) { track(hull, s * 1.45, 5.2, 1.15, 0.7, 6); add(hull, prof([[-2.5, 1.0], [2.3, 1.0], [2.7, 1.3], [2.3, 1.62], [-2.5, 1.62]], 0.16), D, s * 1.86); for (let i = 0; i < 4; i++) add(hull, box(0.05, 0.5, 0.95), P, s * 1.96, 1.3, -1.8 + i * 1.12); }
    add(hull, prof([[-2.6, 0.55], [2.2, 0.5], [2.75, 0.95], [1.75, 1.75], [-2.4, 1.75], [-2.8, 1.2]], 2.5), P);
    add(hull, box(1.5, 0.34, 0.12), K, 0, 1.23, 2.42, -0.68); for (let i = 0; i < 5; i++) add(hull, box(0.1, 0.05, 1.1), K, -0.8 + i * 0.4, 1.8, -1.7);
    turret.position.set(0, 1.78, -0.15); hatch = [0.45, 1.05, -0.55];
    add(turret, prof([[-1.6, 0], [1.1, 0], [1.5, 0.4], [1.0, 1.0], [-1.3, 1.0], [-1.8, 0.55]], 2.45, 0.12), P);
    for (const s of [-1, 1]) add(turret, prof([[-1.1, 0.1], [0.9, 0.1], [0.75, 0.85], [-1, 0.85]], 0.14), L, s * 1.38);
    add(turret, box(1.7, 0.5, 0.6), D, 0, 0.45, -1.95); gun.position.set(0, 0.48, 1.15); barrel(2.3, 0.27); add(gun, box(1.15, 0.8, 0.4), D, 0, 0, 0.05); add(gun, cyl(0.36, 0.36, 0.4, 14), S, 0, 0, 2.2, Math.PI / 2);
    lamp(hull, -1.0, 1.72, 2.0); lamp(hull, 1.0, 1.72, 2.0);
  } else if (kind === 'magpie') {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const z = -1.65 + i * 1.65; add(hull, cyl(0.62, 0.62, 0.46, 20), RUBBER(), s * 1.28, 0.62, z, 0, 0, Math.PI / 2); add(hull, cyl(0.33, 0.36, 0.5, 8), P, s * 1.3, 0.62, z, 0, 0, Math.PI / 2); add(hull, prof([[z - 0.75, 1.2], [z - 0.45, 1.45], [z + 0.45, 1.45], [z + 0.75, 1.2]], 0.52, 0.03), D, s * 1.28); }
    add(hull, prof([[-2.3, 0.75], [1.7, 0.6], [2.75, 1.0], [1.0, 1.62], [-1.9, 1.7], [-2.5, 1.25]], 1.9), P); add(hull, prof([[-2.2, 1.7], [-1.0, 1.65], [-2.1, 2.55], [-2.45, 2.5]], 0.12), L, 0.7); add(hull, prof([[-2.2, 1.7], [-1.0, 1.65], [-2.1, 2.55], [-2.45, 2.5]], 0.12), L, -0.7);
    turret.position.set(0, 1.66, 0); hatch = [0, 0.75, -0.25];
    add(turret, cyl(0.62, 0.92, 0.7, 8), P, 0, 0.33); add(turret, cyl(0.4, 0.45, 0.12, 12), D, 0, 0.73, -0.2); add(turret, box(0.3, 0.42, 0.95), D, 0.88, 0.32, -0.1); for (let i = 0; i < 3; i++) add(turret, cyl(0.08, 0.08, 1, 8), S, 0.88, 0.18 + i * 0.15, 0, Math.PI / 2);
    gun.position.set(0, 0.36, 0.7); barrel(2.5, 0.13); lamp(hull, 0, 1.33, 2.1);
  } else if (kind === 'longneck') {
    for (const s of [-1, 1]) { track(hull, s * 1.2, 5.6, 0.85, 0.55, 7); add(hull, prof([[-2.8, 0.95], [2.6, 0.95], [2.9, 1.05], [-2.8, 1.08]], 0.75, 0.03), D, s * 1.2); add(hull, box(0.24, 0.24, 1.0), S, s * 0.95, 0.65, -3.1, 0.55); add(hull, box(0.6, 0.55, 0.1), D, s * 0.95, 0.38, -3.5, 0.2); }
    add(hull, prof([[-2.7, 0.45], [2.5, 0.4], [3.0, 0.75], [2.2, 1.2], [-2.7, 1.25]], 1.95), P); add(hull, prof([[0.4, 1.2], [2.0, 1.15], [1.5, 1.65], [0.5, 1.7]], 1.2), P, 0.1); add(hull, box(0.9, 0.2, 0.06), K, 0.1, 1.42, 1.79, -0.75);
    turret.position.set(0, 1.25, -1.35); hatch = [0.55, 1.35, -0.6];
    for (const s of [-1, 1]) add(turret, prof([[-1.3, 0], [0.75, 0], [0.75, 1.35], [0.2, 1.55], [-1.3, 0.75]], 0.14), P, s * 1.02); add(turret, prof([[0.6, 0], [0.95, 0], [0.75, 1.5], [0.5, 1.5]], 2.0), L); add(turret, box(1.9, 0.12, 2), D, 0, 0.06, -0.3); add(turret, box(0.8, 0.5, 0.9), K, 0, 0.6, -0.5);
    gun.position.set(0, 0.85, 0.7); barrel(4.5, 0.16); add(gun, box(0.62, 0.34, 0.26), S, 0, 0, 4.15); add(gun, box(0.62, 0.34, 0.26), S, 0, 0, 4.55); add(gun, cyl(0.09, 0.09, 2.3, 10), P, 0, 0.26, 1.2, Math.PI / 2); lamp(hull, -0.75, 1.3, 2.3); lamp(hull, 0.75, 1.3, 2.3);
  } else {
    for (const s of [-1, 1]) { track(hull, s * 1.3, 4.5, 1.35, 0.75, 4); add(hull, cyl(0.15, 0.2, 1.5, 10), S, s * 0.85, 2.05, -2.0, -0.2); add(hull, cyl(0.21, 0.21, 0.16, 10), K, s * 0.85, 2.75, -2.14, -0.2); }
    add(hull, prof([[-2.3, 0.6], [1.6, 0.5], [2.1, 1.0], [1.5, 1.65], [-1.9, 1.75], [-2.5, 1.2]], 1.95), P);
    const dr = new THREE.Group(); dr.position.set(0, 0.98, 2.0); hull.add(dr); add(dr, cyl(0.85, 0.95, 0.35, 14), D, 0, 0, 0.1, Math.PI / 2); add(dr, new THREE.ConeGeometry(0.78, 1.7, 14), S, 0, 0, 1.05, Math.PI / 2);
    for (let i = 0; i < 22; i++) { const k = i / 22, a = k * 15, r = 0.8 * (1 - k); add(dr, box(0.3, 0.12, 0.16), mat(0xc9a13a, 0.4, 0.6), Math.cos(a) * r, Math.sin(a) * r, 0.25 + k * 1.6, 0, 0, a); } root.userData.drill = dr;
    turret.position.set(0, 1.72, -0.35); hatch = [0, 0.95, -0.3];
    const dome = new THREE.SphereGeometry(1.12, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2); add(turret, dome, P).scale.y = 0.88; add(turret, cyl(1.18, 1.18, 0.18, 18), D, 0, 0.06); gun.position.set(0, 0.45, 0.65); barrel(1.7, 0.36); add(gun, new THREE.TorusGeometry(0.36, 0.09, 8, 18), D, 0, 0, 1.68); lamp(turret, -0.75, 0.8, 0.5);
  }
  add(turret, cyl(0.42, 0.46, 0.14, 14), D, ...hatch); const lid = add(turret, cyl(0.38, 0.38, 0.07, 14), L, hatch[0], hatch[1] + 0.1, hatch[2]);
  add(turret, cyl(0.012, 0.03, 2.4, 5), K, -0.7, hatch[1] + 0.9, -0.75, -0.08);
  if (kind !== 'longneck') rivets(hull, L, [-1, -0.5, 0, 0.5, 1].flatMap(x => [[x * 0.8, 1.72, -1.0], [x * 0.8, 1.7, 0.95]]));
  return { root, hull, turret, gun, lid, hatch: new THREE.Vector3(...hatch), kind };
}

const DRIVERS = {
  pip: { name: 'Pip Marrow', line: 'Paper-round pilot. Panics early, aims late.', coat: 0x5a7a4a, skin: 0xd9a078, leg: 0x34465c },
  oda: { name: 'Oda Brick', line: 'Shipyard welder. Never lifts the visor.', coat: 0xb8742a, skin: 0x8a5a3c, leg: 0x3f3a36 },
  fenn: { name: 'Fenn Tully', line: 'Storm chaser. Owns one very long scarf.', coat: 0x3f6f86, skin: 0xe8b993, leg: 0x4a3c55 },
  gus: { name: 'Gus Halloway', line: 'Retired baker. Wears the stock pot.', coat: 0xd8d0bc, skin: 0xc98a66, leg: 0x6b3530 },
};
function buildDriver(id) {
  const d = DRIVERS[id], g = new THREE.Group(), C = mat(d.coat, 0.85, 0), S = mat(d.skin, 0.6, 0), T = mat(d.leg, 0.9, 0), K = mat(0x33241a, 0.8, 0), fat = id === 'oda' ? 1.35 : id === 'gus' ? 1.25 : 0.95, tall = id === 'fenn' ? 1.15 : id === 'oda' ? 0.86 : 1;
  const body = new THREE.Group(); body.position.y = 0.72 * tall; g.add(body);
  add(body, pill(0.27 * fat, 0.32 * tall), C, 0, 0.36 * tall, 0).scale.z = 0.85; add(body, cyl(0.285 * fat, 0.3 * fat, 0.09, 14), K, 0, 0.14, 0).scale.z = 0.88; add(body, box(0.12, 0.09, 0.05), mat(0xc9a13a, 0.4, 0.6), 0, 0.14, 0.25 * fat);
  const head = new THREE.Group(); head.position.y = 0.82 * tall + 0.12; body.add(head);
  add(head, ball(0.3, 18), S, 0, 0.16, 0).scale.set(0.92, 1.12, 0.95);
  const eye = mat(0xffffff, 0.3, 0), pup = mat(0x111111, 0.3, 0); head.userData.pupils = [];
  if (id !== 'oda') { for (const s of [-1, 1]) { add(head, ball(0.105, 12), eye, s * 0.11, 0.24, 0.23); head.userData.pupils.push(add(head, ball(0.036, 8), pup, s * 0.1, 0.24, 0.33)); add(head, box(0.15, 0.035, 0.05), K, s * 0.12, 0.4, 0.26, 0, 0, s * -0.35); } add(head, pill(0.065, 0.09), mat(shade(d.skin, 0.86), 0.6, 0), 0, 0.12, 0.34, Math.PI / 2 - 0.3); }
  const mouth = add(head, ball(0.085, 10), mat(0x3a1010, 0.8, 0), 0, -0.03, 0.26); mouth.scale.set(1.1, 0.8, 0.5); add(head, box(0.12, 0.03, 0.03), eye, 0, 0.0, 0.3); if (id === 'oda') mouth.visible = false;
  if (id === 'pip') { const cap = mat(0x6b4526, 0.8, 0); add(head, new THREE.SphereGeometry(0.33, 16, 10, 0, 6.29, 0, 1.6), cap, 0, 0.22, -0.03); for (const s of [-1, 1]) { add(head, pill(0.075, 0.16), cap, s * 0.29, 0.06, 0); add(head, new THREE.TorusGeometry(0.095, 0.03, 8, 16), mat(0xb08a3a, 0.35, 0.7), s * 0.12, 0.45, 0.2, -0.5); } }
  if (id === 'oda') { const m = mat(0x474b4e, 0.5, 0.5); add(head, prof([[-0.05, -0.18], [0.3, -0.12], [0.36, 0.2], [0.24, 0.5], [-0.1, 0.52]], 0.56, 0.05), m); add(head, box(0.36, 0.15, 0.03), mat(0x1d3b2a, 0.15, 0.3, { emissive: 0x2c7a4a, emissiveIntensity: 0.5 }), 0, 0.25, 0.4); add(head, new THREE.TorusGeometry(0.08, 0.05, 8, 12), mat(0xc4472e, 0.9, 0), 0, 0.56, -0.12, 1.4); }
  if (id === 'fenn') { const k = mat(0xd05a3a, 0.95, 0); add(head, new THREE.SphereGeometry(0.33, 16, 10, 0, 6.29, 0, 1.45), mat(0x2f4a5a, 0.95, 0), 0, 0.24, -0.02); add(head, new THREE.IcosahedronGeometry(0.11, 1), k, 0, 0.62, -0.02); add(body, new THREE.TorusGeometry(0.2, 0.085, 8, 16), k, 0, 0.75 * tall, 0.02, Math.PI / 2); const s = new THREE.Group(); s.position.set(0.1, 0.75 * tall, -0.2); body.add(s); add(s, box(0.17, 0.05, 1.1), k, 0, 0, -0.55); g.userData.scarf = s; }
  if (id === 'gus') { add(head, cyl(0.33, 0.33, 0.34, 18), mat(0x9aa0a3, 0.3, 0.8), 0, 0.5, -0.02); add(head, new THREE.TorusGeometry(0.33, 0.03, 6, 20), mat(0x9aa0a3, 0.3, 0.8), 0, 0.34, -0.02, Math.PI / 2); for (const s of [-1, 1]) { add(head, box(0.12, 0.05, 0.05), STEEL(), s * 0.38, 0.52, 0); add(head, pill(0.05, 0.16), mat(0xe8e4dc, 0.9, 0), s * 0.1, 0.05, 0.31, 0, 0, s * 1.15); } add(body, box(0.42, 0.5, 0.05), mat(0xc4472e, 0.9, 0), 0, 0.25, 0.27); }
  const limb = (x, y, len, m, end, foot) => { const a = new THREE.Group(); a.position.set(x, y, 0); add(a, pill(0.085, len / 2 - 0.08), m, 0, -len / 4, 0); const b = new THREE.Group(); b.position.y = -len / 2; a.add(b); add(b, pill(0.075, len / 2 - 0.08), m, 0, -len / 4, 0); if (foot) add(b, box(0.17, 0.13, 0.32), end, 0, -len / 2 + 0.02, 0.07); else add(b, ball(0.105, 8), end, 0, -len / 2, 0); a.userData.k = b; return a; };
  const aL = limb(0.31 * fat, 0.62 * tall, 0.66 * tall, C, K), aR = limb(-0.31 * fat, 0.62 * tall, 0.66 * tall, C, K), lL = limb(0.14 * fat, 0.02, 0.72 * tall, T, K, 1), lR = limb(-0.14 * fat, 0.02, 0.72 * tall, T, K, 1); body.add(aL, aR, lL, lR);
  const um = new THREE.Group(); um.visible = false; um.position.y = 1.2; body.add(um); add(um, cyl(0.02, 0.02, 1.5, 6), K, 0, 0.2); add(um, new THREE.SphereGeometry(1.1, 12, 6, 0, 6.29, 0, 1.15), mat(0xc4472e, 0.8, 0, { side: THREE.DoubleSide, flatShading: true }), 0, -0.1);
  const stars = new THREE.Group(); stars.visible = false; stars.position.y = 0.72; head.add(stars); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, r = i % 2 ? 0.045 : 0.11; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(r, 0); } for (let i = 0; i < 4; i++) add(stars, new THREE.ExtrudeGeometry(st, { depth: 0.03, bevelEnabled: false }), mat(0xffd34a, 0.4, 0, { emissive: 0xffb020, emissiveIntensity: 0.8 }), Math.cos(i * 1.57) * 0.42, 0, Math.sin(i * 1.57) * 0.42);
  g.scale.setScalar(1.15); return { g, body, head, aL, aR, lL, lR, um, stars, by: 0.72 * tall };
}
function poseDriver(d, mode, t) {
  const r = (o, x, z = 0, k = 0) => { o.rotation.set(x, 0, z); o.userData.k.rotation.x = k; }; d.um.visible = mode === 'umbrella'; d.stars.visible = mode === 'dizzy'; d.body.rotation.set(0, 0, 0); d.body.position.y = d.by; d.head.rotation.set(0, 0, 0);
  if (mode === 'ride') { d.body.rotation.x = 0.35; d.body.position.y = d.by + 0.32; const p = t * 14; r(d.lL, -1.15 + Math.sin(p) * 0.45, 0, 1.25 - Math.sin(p) * 0.4); r(d.lR, -1.15 - Math.sin(p) * 0.45, 0, 1.25 + Math.sin(p) * 0.4); r(d.aL, -1.5, 0.1, -0.2); r(d.aR, -1.5, -0.1, -0.2); d.head.rotation.set(-0.3, Math.sin(t * 7) * 0.6, 0); }
  else if (mode === 'dizzy') { d.body.rotation.x = 0.35; d.body.position.y = d.by + 0.32; r(d.lL, -1.1, 0, 1.2); r(d.lR, -1.1, 0, 1.2); r(d.aL, -1.4, 0.1); r(d.aR, -1.4, -0.1); d.head.rotation.set(Math.sin(t * 5) * 0.25, 0, Math.cos(t * 5) * 0.35); d.stars.rotation.y = t * 5; }
  else if (mode === 'run' || mode === 'panic') { const p = t * 15, s = Math.sin(p); d.body.rotation.x = 0.22; d.body.position.y = d.by + Math.abs(Math.cos(p)) * 0.12; r(d.lL, -s * 1.05, 0, 0.5 + Math.max(0, s) * 0.9); r(d.lR, s * 1.05, 0, 0.5 + Math.max(0, -s) * 0.9); if (mode === 'run') { r(d.aL, s, 0.12, -1.2); r(d.aR, -s, -0.12, -1.2); } else { r(d.aL, -2.8 + Math.sin(t * 23) * 0.5, 0.45); r(d.aR, -2.8 + Math.cos(t * 21) * 0.5, -0.45); d.head.rotation.y = Math.sin(t * 9) * 0.7; } }
  else if (mode === 'air') { r(d.lL, -0.6 + Math.sin(t * 18) * 0.7, 0.2, 0.7); r(d.lR, -0.6 - Math.sin(t * 18) * 0.7, -0.2, 0.7); r(d.aL, -2.4 + Math.sin(t * 25) * 0.6, 0.5); r(d.aR, -2.4 - Math.sin(t * 25) * 0.6, -0.5); }
  else if (mode === 'umbrella') { d.aL.rotation.set(-3.0, 0, -0.35); d.aR.rotation.set(-3.0, 0, 0.35); d.aL.userData.k.rotation.x = d.aR.userData.k.rotation.x = 0; r(d.lL, Math.sin(t * 3) * 0.3, 0, 0.3); r(d.lR, -Math.sin(t * 3) * 0.3, 0, 0.3); d.body.rotation.z = Math.sin(t * 2) * 0.15; }
  else { d.body.position.y = d.by + Math.sin(t * 2.2) * 0.012; r(d.lL, 0, 0.05); r(d.lR, 0, -0.05); r(d.aL, -0.1, 0.14, -0.35); r(d.aR, -0.1, -0.14, -0.35); d.head.rotation.y = Math.sin(t * 0.8) * 0.3; }
  const s = d.g.userData.scarf; if (s) s.rotation.set(0.25 + Math.sin(t * 8) * 0.18, 0, Math.sin(t * 5) * 0.12);
}
function buildBike(color) {
  const g = new THREE.Group(), m = mat(color, 0.4, 0.4), K = RUBBER(), S = STEEL(), tube = (a, b, r = 0.035) => { const A = new THREE.Vector3(0, ...a), B = new THREE.Vector3(0, ...b), d = B.clone().sub(A), o = add(g, cyl(r, r, d.length(), 7), m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  g.userData.w = []; for (const z of [-0.68, 0.72]) { const w = new THREE.Group(); w.position.set(0, 0.42, z); g.add(w); g.userData.w.push(w); add(w, new THREE.TorusGeometry(0.38, 0.045, 8, 24), K, 0, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 4; i++) add(w, cyl(0.008, 0.008, 0.76, 4), S, 0, 0, 0, i * 0.785); }
  tube([0.42, -0.68], [0.95, -0.3]); tube([0.42, -0.68], [0.36, -0.02]); tube([0.36, -0.02], [0.95, -0.3]); tube([0.95, -0.3], [1.0, 0.5]); tube([0.36, -0.02], [0.92, 0.5]); tube([0.42, 0.72], [1.22, 0.46]); add(g, box(0.18, 0.07, 0.32), K, 0, 1.0, -0.32); add(g, cyl(0.025, 0.025, 0.62, 6), S, 0, 1.24, 0.46, 0, 0, Math.PI / 2); return g;
}

const CW = 4.7, CH = 4.3, CL = 8.6; // container size
function buildCrate(color) {
  const g = new THREE.Group(), P = mat(color, 0.7, 0.25), D = mat(shade(color, 0.62), 0.75, 0.25), IN = mat(0x7d6a4c, 0.9, 0), S = STEEL(), parts = [];
  const wall = (x) => { const w = new THREE.Group(), o = new THREE.Object3D(); add(w, box(0.1, CH - 0.3, CL - 0.3), P); const im = new THREE.InstancedMesh(box(0.16, CH - 0.5, 0.24), D, 17); for (let i = 0; i < 17; i++) { o.position.set(Math.sign(x) * 0.06, 0, -CL / 2 + 0.55 + i * 0.47); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.castShadow = true; w.add(im); add(w, box(0.04, CH - 0.4, CL - 0.4), IN, -Math.sign(x) * 0.08); w.position.set(x, CH / 2, 0); g.add(w); parts.push(w); };
  wall(CW / 2 - 0.1); wall(-CW / 2 + 0.1); parts.push(add(g, box(CW, 0.16, CL), P, 0, CH - 0.08, 0), add(g, box(CW - 0.2, 0.18, CL - 0.1), DARK(), 0, 0.09, 0), add(g, box(CW - 0.2, CH - 0.2, 0.14), P, 0, CH / 2, -CL / 2 + 0.1));
  for (const x of [-1, 1]) for (const z of [-1, 1]) { add(g, box(0.28, CH, 0.28), D, x * (CW / 2 - 0.12), CH / 2, z * (CL / 2 - 0.12)); for (const y of [0.14, CH - 0.14]) add(g, box(0.36, 0.3, 0.36), S, x * (CW / 2 - 0.12), y, z * (CL / 2 - 0.12)); }
  for (const y of [0.13, CH - 0.13]) for (const x of [-1, 1]) add(g, box(0.22, 0.24, CL), D, x * (CW / 2 - 0.1), y, 0);
  const doors = [-1, 1].map(s => { const p = new THREE.Group(); p.position.set(s * (CW / 2 - 0.16), 0, CL / 2); g.add(p); const w = CW / 2 - 0.2; add(p, box(w, CH - 0.35, 0.12), P, -s * w / 2, CH / 2, 0); for (let i = 0; i < 4; i++) add(p, box(w - 0.2, 0.22, 0.07), D, -s * w / 2, 0.75 + i * 0.93, 0.08); for (const k of [0.32, 0.72]) add(p, cyl(0.045, 0.045, CH - 0.5, 7), S, -s * w * k, CH / 2, 0.15); add(p, box(0.42, 0.08, 0.1), S, -s * w * 0.52, 1.7, 0.2); return p; });
  const lampM = mat(0xfff2d0, 0.4, 0, { emissive: 0xffdf9a, emissiveIntensity: 2.2 }); add(g, box(0.9, 0.07, 0.2), lampM, 0, CH - 0.22, 0.6);
  const glow = new THREE.PointLight(0xffd08a, 0, 13, 1.4); glow.position.set(0, CH - 0.8, 1); g.add(glow); parts.push(...doors); return { g, doors, glow, parts };
}
function buildPlane() {
  const g = new THREE.Group(), P = mat(0x5a635f, 0.65, 0.3), D = mat(0x3c4340, 0.7, 0.3), S = STEEL();
  add(g, prof([[-13, 2.8], [-7, 0], [8, -0.6], [12, 0.6], [13, 2.0], [10.5, 3.8], [8.5, 4.4], [-8, 4.4], [-13, 4.3]], 4.8, 0.7), P); add(g, box(2.9, 0.8, 0.2), mat(0x18242c, 0.2, 0.4), 0, 3.6, 11.4, -0.7);
  add(g, prof([[-2, 0], [2, 0], [1.6, 0.5], [-1.8, 0.5]], 34, 0.15), D, 0, 4.4, 2); add(g, prof([[-1.4, 0], [1.4, 0], [1, 0.35], [-1.2, 0.35]], 13, 0.1), D, 0, 4.4, -12); for (const s of [-1, 1]) add(g, prof([[-1.8, 0], [1.4, 0], [-0.4, 3.8], [-1.9, 3.8]], 0.4, 0.08), P, s * 5.5, 4.5, -12);
  g.userData.props = []; for (const x of [-11, -6, 6, 11]) { add(g, pill(0.75, 2.6), P, x, 4.3, 3.6, Math.PI / 2); const p = new THREE.Group(); p.position.set(x, 4.3, 5.9); for (let i = 0; i < 3; i++) add(p, box(0.28, 4.2, 0.07), S, 0, 0, 0, 0, 0, i * 1.047); g.add(p); g.userData.props.push(p); }
  return g;
}

function buildFlag(color) { // pole, swallow-tailed cloth and a soft beam to find it by; the cloth waves in waveFlag()
  const g = new THREE.Group(); add(g, cyl(0.07, 0.09, 5.4, 10), STEEL(), 0, 2.7, 0); add(g, ball(0.19, 10), mat(0xd9b24a, 0.3, 0.8), 0, 5.5, 0);
  const geo = new THREE.PlaneGeometry(2.7, 1.5, 12, 4), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getX(i) + 1.35) / 2.7, y = p.getY(i); p.setX(i, k * 2.7 - (k > 0.7 ? (1 - Math.abs(y) / 0.75) * (k - 0.7) * 2.6 : 0)); } geo.userData.x = Float32Array.from(p.array);
  g.userData.cloth = add(g, geo, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8, emissive: color, emissiveIntensity: 0.25 }), 0.08, 4.55, 0);
  const beam = g.userData.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 34, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); beam.position.y = 17; g.add(beam); return g;
}
function waveFlag(g, t) { const geo = g.userData.cloth.geometry, p = geo.attributes.position, o = geo.userData.x; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(o[i * 3] * 2.6 - t * 6) * 0.13 * o[i * 3]); p.needsUpdate = true; geo.computeVertexNormals(); }
function buildBase(color, r) { // a ring of sandbags with four gaps to drive through, and a painted line
  const g = new THREE.Group(), bag = mat(0x7d6b4a, 0.95, 0); for (let i = 0; i < 24; i++) { if (i % 6 > 2) continue; const a = i / 24 * Math.PI * 2; for (let k = 0; k < (i % 6 === 1 ? 2 : 1); k++) add(g, pill(0.2, 0.55), bag, Math.sin(a) * r, 0.16 + k * 0.33, Math.cos(a) * r, 0, a, Math.PI / 2); }
  add(g, new THREE.TorusGeometry(r - 0.7, 0.09, 6, 48).rotateX(Math.PI / 2), mat(color, 0.6, 0, { emissive: color, emissiveIntensity: 0.7 }), 0, 0.1, 0); return g;
}
function buildChute(color) { // canopy and cords for a tank dropped back in
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.9, flatShading: true }), c = add(g, new THREE.SphereGeometry(4.6, 12, 5, 0, Math.PI * 2, 0, Math.PI * 0.42), m, 0, 5, 0); c.scale.y = 0.8;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, from = new THREE.Vector3(Math.sin(a) * 1.1, 1.6, Math.cos(a) * 1.1), to = new THREE.Vector3(Math.sin(a) * 4.4, 5.9, Math.cos(a) * 4.4), o = add(g, cyl(0.03, 0.03, from.distanceTo(to), 5), DARK()); o.position.lerpVectors(from, to, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); }
  return g;
}
