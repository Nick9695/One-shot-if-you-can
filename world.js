'use strict';
// The floating island (a top and a bottom surface: dig until they meet and there is a hole),
// the sky, the cloud sea, the rain and every particle.
let GX = 176, GZ = 128, NV = (GX + 1) * (GZ + 1); // cells of one metre; the eight-tank modes use a bigger grid
const mapScale = () => GX / 176;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
let vs = 7; // cosmetic randomness only; gameplay reads rng()
const vr = (a = 0, b = 1) => { vs = (Math.imul(vs, 1664525) + 1013904223) | 0; return a + (vs >>> 0) / 4294967296 * (b - a); };

let nseed = 1;
function nhash(x, y) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(nseed, 69069) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi);
  return lerp(lerp(nhash(xi, yi), nhash(xi + 1, yi), u), lerp(nhash(xi, yi + 1), nhash(xi + 1, yi + 1), u), v);
}
function fbm(x, y, o = 4) { let s = 0, a = 0.5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17; y = y * 2.03 + 9; a *= 0.5; } return s / (1 - Math.pow(0.5, o)); }

// ---- Maps: a shape, a palette and the weather each one tends to get ---------------------------------
const MAPS = {
  moor: { name: 'Soggy Moor', mud: [0.155, 0.112, 0.074], cover: [0.135, 0.15, 0.06], rock: [0.175, 0.175, 0.165], dug: [0.115, 0.078, 0.05], lo: 0.38, grass: 0x4c5529, stone: 0x6d6c66, wx: ['rain', 'storm', 'fog', 'clear', 'hail', 'twister'] },
  dunes: { name: 'Dry Biscuit', mud: [0.42, 0.27, 0.13], cover: [0.5, 0.35, 0.18], rock: [0.36, 0.17, 0.09], dug: [0.3, 0.15, 0.08], lo: 0.3, grass: 0, stone: 0x9a6a45, wx: ['sand', 'clear', 'twister', 'sand', 'storm'] },
  frost: { name: 'Cold Shoulder', mud: [0.42, 0.47, 0.52], cover: [0.62, 0.67, 0.72], rock: [0.2, 0.23, 0.27], dug: [0.2, 0.24, 0.3], lo: 0.2, grass: 0, stone: 0x8b98a5, wx: ['snow', 'hail', 'clear', 'snow', 'fog'] },
  kettle: { name: 'Old Kettle', mud: [0.07, 0.062, 0.06], cover: [0.1, 0.085, 0.078], rock: [0.055, 0.05, 0.052], dug: [0.34, 0.09, 0.02], lo: 0.4, grass: 0, stone: 0x37302e, lava: 1, wx: ['storm', 'clear', 'twister', 'fog', 'hail'] },
  twins: { name: 'Two Slices', mud: [0.17, 0.125, 0.07], cover: [0.11, 0.2, 0.05], rock: [0.24, 0.23, 0.2], dug: [0.15, 0.09, 0.05], lo: 0.26, grass: 0x4f7a26, stone: 0x8a877a, wx: ['clear', 'rain', 'storm', 'twister', 'fog'] },
  canyon: { name: 'Long Drop', mud: [0.26, 0.13, 0.065], cover: [0.3, 0.17, 0.04], rock: [0.3, 0.14, 0.08], dug: [0.22, 0.09, 0.045], lo: 0.36, grass: 0x8a5a1c, stone: 0x8d5f48, wx: ['clear', 'rain', 'sand', 'storm', 'hail'] },
};
function mapShape(id, x, z, rx, rz, flatStage) { // r: 0 in the middle to 1 at the rim; top: the ground there; gap: distance past an inner hole
  const wob = (fbm(x * 0.035 + 50, z * 0.035, 4) - 0.5) * 0.42, hill = fbm(x * 0.024 + 9, z * 0.024 + 31, 5), ridge = 1 - Math.abs(fbm(x * 0.03 + 200, z * 0.03, 4) * 2 - 1), fine = fbm(x * 0.17, z * 0.17, 2) * 0.9;
  let r = Math.hypot(x / rx, z / rz) + wob, top = 1 + Math.pow(hill, 1.7) * 21 + Math.pow(ridge, 5) * 6 + fine, gap = 1;
  if (id === 'dunes') { const v = hill * 6, f = Math.floor(v), step = (f + smooth(0.25, 0.75, v - f)) / 6; top = 1 + lerp(hill, step, 0.75) * 22 + Math.pow(Math.abs(Math.sin(x * 0.1 + z * 0.05 + noise(x * 0.04, z * 0.04) * 6)), 1.6) * 1.5; }
  else if (id === 'frost') top = lerp(2.4, 2 + Math.pow(hill, 2) * 24 + fine * 0.5, smooth(0.16, 0.42, r));
  else if (id === 'kettle') { const q = Math.hypot(x / rx, z / rz) + wob * 0.35; top = 2 + Math.exp(-Math.pow((q - 0.4) / 0.15, 2)) * 9 + hill * 6 + fine; if (!flatStage) gap = q - 0.19; }
  else if (id === 'twins') { const e = k => Math.hypot((x - k * rx * 0.52) / (rx * 0.5), z / (rz * 0.92)) + wob, b = Math.abs(x) < rx * 0.55 ? Math.abs(z + Math.sin(x * 0.05) * 5) / 9 : 9; r = Math.min(e(-1), e(1), b); top = lerp(3.5 + fine, 1 + Math.pow(hill, 1.6) * 19 + fine, smooth(0.18, 0.5, Math.abs(x) / rx)); }
  else if (id === 'canyon') top = lerp(1.2 + fine, 9 + Math.pow(hill, 1.5) * 9 + fine, smooth(5, 21, Math.abs(x + Math.sin(z * 0.06) * 9)));
  return { r, top, gap };
}

const terrain = {
  theme: MAPS.moor, rx: 82, rz: 58,
  H: new Float32Array(NV), B: new Float32Array(NV), H0: new Float32Array(NV), burn: new Float32Array(NV),
  alloc(gx, gz) { // (re)build the grid at a size; nothing to do when it already fits
    if (this.top && gx === GX && gz === GZ) return; GX = gx; GZ = gz; NV = (GX + 1) * (GZ + 1); this.rx = GX * 0.466; this.rz = GZ * 0.453; for (const k of ['H', 'B', 'H0', 'burn']) this[k] = new Float32Array(NV);
    const mk = () => { const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(NV * 3), 3)); return g; }, old = [this.top, this.bot]; this.top = mk(); this.bot = mk();
    const uv = new Float32Array(NV * 2); for (let i = 0; i < NV; i++) { uv[i * 2] = (i % (GX + 1)) / 7; uv[i * 2 + 1] = Math.floor(i / (GX + 1)) / 7; }
    this.it = new Uint32Array(GX * GZ * 6); this.ib = new Uint32Array(GX * GZ * 6); for (const [g, ix] of [[this.top, this.it], [this.bot, this.ib]]) { g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    if (this.mTop) { this.mTop.geometry = this.top; this.mBot.geometry = this.bot; } for (const g of old) if (g) g.dispose();
  },
  init(scene, cheap) {
    this.alloc(GX, GZ);
    const [grain, wet] = groundTextures();
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: grain, bumpMap: grain, bumpScale: 2.2, roughnessMap: wet, roughness: 1, metalness: 0, envMapIntensity: 0.7 });
    const mb = new THREE.MeshStandardMaterial({ vertexColors: true, map: grain, bumpMap: grain, bumpScale: 3, roughness: 0.95 });
    this.mTop = new THREE.Mesh(this.top, mat); this.mBot = new THREE.Mesh(this.bot, mb);
    for (const m of [this.mTop, this.mBot]) { m.receiveShadow = true; m.castShadow = m === this.mTop; m.frustumCulled = false; scene.add(m); }
    // grass tufts and boulders
    const tuft = new THREE.BufferGeometry(), tp = [];
    for (let i = 0; i < 7; i++) { const a = i * 0.9, r = 0.16, x = Math.cos(a) * r, z = Math.sin(a) * r; tp.push(x - 0.05, 0, z, x + 0.05, 0, z, x * 2.8, 0.5 + (i % 3) * 0.16, z * 2.8); }
    tuft.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tuft.computeVertexNormals();
    this.grass = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({ color: 0x4c5529, side: THREE.DoubleSide, roughness: 1 }), cheap ? 300 : LITE ? 1300 : 3400);
    const rg = new THREE.IcosahedronGeometry(1, 1), rp = rg.attributes.position;
    for (let i = 0; i < rp.count; i++) { const k = 0.75 + 0.45 * nhash(Math.round(rp.getX(i) * 40), Math.round(rp.getY(i) * 40 + rp.getZ(i) * 170)); rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k * 0.75, rp.getZ(i) * k); }
    rg.computeVertexNormals();
    this.rocks = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: 0x6d6c66, roughness: 0.75, flatShading: true }), 130);
    this.rocks.castShadow = this.rocks.receiveShadow = true;
    this.grass.frustumCulled = this.rocks.frustumCulled = false;
    scene.add(this.grass, this.rocks);
  },
  generate(s, map = 'moor', stage = false) {
    const T = this.theme = MAPS[map]; this.map = map; this.grass.visible = !!T.grass; if (T.grass) this.grass.material.color.set(T.grass); this.rocks.material.color.set(T.stone); skyU.lava.value = T.lava || 0;
    nseed = s | 0; const { H, B, H0, burn } = this; burn.fill(0);
    for (let j = 0, i = 0; j <= GZ; j++) for (let k = 0; k <= GX; k++, i++) {
      const x = k - GX / 2, z = j - GZ / 2;
      const { r, top, gap } = mapShape(map, x, z, this.rx, this.rz, stage);
      const e = -1 + fbm(x * 0.05, z * 0.05 + 80, 2) * 3; // rim height
      if (r >= 1 || gap <= 0) { H[i] = B[i] = e; continue; }
      const t = smooth(0, 0.13, 1 - r) * smooth(0, 0.09, gap);
      const low = -3 - 15 * Math.pow(1 - r, 0.65) - Math.pow(1 - Math.abs(noise(x * 0.09, z * 0.09) * 2 - 1), 2) * 6;
      H[i] = lerp(e, top, t); B[i] = Math.min(H[i], lerp(e, low, smooth(0, 0.3, 1 - r) * smooth(0, 0.14, gap)));
    }
    H0.set(H); this.refresh(); this.scatter();
  },
  scatter() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    this.items = [];
    for (const [mesh, rock] of [[this.grass, 0], [this.rocks, 1]]) for (let i = 0; i < mesh.count; i++) {
      let x, z, n = 0; do { x = vr(-this.rx, this.rx); z = vr(-this.rz, this.rz); n++; } while (n < 30 && (this.thick(x, z) < 1.5 || (!rock && (this.normal(x, z).y < 0.86 || noise(x * 0.09, z * 0.09) < 0.45))));
      const s = this.thick(x, z) < 1 ? 0 : rock ? Math.pow(vr(), 3) * 1.9 + 0.25 : vr(0.6, 1.35);
      const y = this.height(x, z); q.setFromAxisAngle(up, vr(0, 6.28));
      m.compose(p.set(x, y, z), q, sc.set(s, s, s)); mesh.setMatrixAt(i, m); this.items.push({ mesh, i, x, z, y, s });
    }
    this.grass.instanceMatrix.needsUpdate = this.rocks.instanceMatrix.needsUpdate = true;
  },
  at(A, x, z) {
    const u = clamp(x + GX / 2, 0, GX - 0.001), v = clamp(z + GZ / 2, 0, GZ - 0.001), k = u | 0, j = v | 0, i = j * (GX + 1) + k, a = u - k, b = v - j;
    return lerp(lerp(A[i], A[i + 1], a), lerp(A[i + GX + 1], A[i + GX + 2], a), b);
  },
  thick(x, z) { return this.at(this.H, x, z) - this.at(this.B, x, z); },
  height(x, z) { return this.at(this.H, x, z); },
  solid(x, z) { return this.thick(x, z) > 0.25; },
  normal(x, z) { const e = 1.2; return new THREE.Vector3(this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)).normalize(); },
  edit(x, z, r, fn) {
    const k0 = clamp(Math.floor(x - r + GX / 2), 0, GX), k1 = clamp(Math.ceil(x + r + GX / 2), 0, GX), j0 = clamp(Math.floor(z - r + GZ / 2), 0, GZ), j1 = clamp(Math.ceil(z + r + GZ / 2), 0, GZ);
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const i = j * (GX + 1) + k; if (this.H[i] - this.B[i] > 0.01) { this.H[i] = Math.max(this.B[i], fn(i, k - GX / 2, j - GZ / 2, this.H[i])); if (this.H[i] - this.B[i] < 0.35) this.H[i] = this.B[i]; } }
    this.refresh(k0 - 2, k1 + 2, j0 - 2, j1 + 2);
    const m = new THREE.Matrix4();
    for (const it of this.items || []) if (it.s && Math.abs(it.x - x) < r + 1 && Math.abs(it.z - z) < r + 1 && Math.abs(this.height(it.x, it.z) - it.y) > 0.35) { it.s = 0; it.mesh.setMatrixAt(it.i, m.makeScale(0, 0, 0)); it.mesh.instanceMatrix.needsUpdate = true; }
  },
  crater(x, y, z, r) {
    const deep = tune.crater_depth;
    this.edit(x, z, r * 1.5, (i, vx, vz, h) => {
      const d = Math.hypot(vx - x, vz - z) * (1 + (nhash(i, 3) - 0.5) * 0.12);
      if (d < r) { this.burn[i] = Math.max(this.burn[i], 1 - d / r * 0.5); return Math.min(h, y - Math.sqrt(r * r - d * d) * deep); }
      if (d < r * 1.5) { this.burn[i] = Math.max(this.burn[i], (1.5 - d / r) * 0.7); return h + Math.sin((d / r - 1) * 2 * Math.PI) * r * 0.05; }
      return h;
    });
  },
  mound(x, z, r, hgt) { this.edit(x, z, r, (i, vx, vz, h) => { const d = Math.hypot(vx - x, vz - z) / r; return d < 1 ? h + hgt * (1 - smooth(0.25, 1, d)) * (0.88 + nhash(i, 5) * 0.24) : h; }); },
  wall(x, z, ax, az, half, hgt) { // (ax,az) runs along the wall
    this.edit(x, z, half + 3, (i, vx, vz, h) => { const dx = vx - x, dz = vz - z, a = Math.abs(dx * ax + dz * az), c = Math.abs(dx * az - dz * ax); return h + hgt * (1 - smooth(half - 2, half + 1, a)) * (1 - smooth(0.9, 3.1, c)) * (0.88 + nhash(i, 6) * 0.24); });
  },
  pad(x, z, y, r) { this.edit(x, z, r, (i, vx, vz, h) => { const t = 1 - smooth(r * 0.55, r, Math.hypot(vx - x, vz - z)); this.burn[i] = Math.max(this.burn[i], t * 0.25); return lerp(h, y, t); }); },
  refresh(k0 = 0, k1 = GX, j0 = 0, j1 = GZ) {
    k0 = Math.max(0, k0); j0 = Math.max(0, j0); k1 = Math.min(GX, k1); j1 = Math.min(GZ, j1);
    const { H, B, H0, burn } = this, n = GX + 1, T = this.theme, [mr, mg, mb] = T.mud, [cr, cg, cb] = T.cover, [kr, kg, kb] = T.rock, [dr, dg, db] = T.dug;
    const P = this.top.attributes.position.array, N = this.top.attributes.normal.array, C = this.top.attributes.color.array;
    const P2 = this.bot.attributes.position.array, N2 = this.bot.attributes.normal.array, C2 = this.bot.attributes.color.array;
    const nrm = (A, i, k, j, out, s) => {
      const nx = A[k > 0 ? i - 1 : i] - A[k < GX ? i + 1 : i], nz = A[j > 0 ? i - n : i] - A[j < GZ ? i + n : i], l = Math.hypot(nx, 2, nz);
      out[i * 3] = s * nx / l; out[i * 3 + 1] = s * 2 / l; out[i * 3 + 2] = s * nz / l; return 2 / l;
    };
    const put = (A, i, r, g, b) => { A[i * 3] = r; A[i * 3 + 1] = g; A[i * 3 + 2] = b; };
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const i = j * n + k, x = k - GX / 2, z = j - GZ / 2;
      P[i * 3] = P2[i * 3] = x; P[i * 3 + 2] = P2[i * 3 + 2] = z; P[i * 3 + 1] = H[i]; P2[i * 3 + 1] = B[i];
      const ny = nrm(H, i, k, j, N, 1); nrm(B, i, k, j, N2, -1);
      // moss on gentle ground, mud in the wet hollows, rock on steep faces, strata where dug
      const patch = noise(x * 0.09, z * 0.09), fine = nhash(k, j) * 0.12;
      let r = mr, g = mg, b = mb;
      const moss = smooth(T.lo, T.lo + 0.24, patch) * smooth(0.72, 0.9, ny); r = lerp(r, cr, moss); g = lerp(g, cg, moss); b = lerp(b, cb, moss);
      const rock = 1 - smooth(0.6, 0.8, ny); r = lerp(r, kr, rock); g = lerp(g, kg, rock); b = lerp(b, kb, rock);
      const band = 0.5 + 0.5 * Math.sin(H[i] * 1.9 + patch * 5), dug = smooth(0.3, 1.2, Math.abs(H0[i] - H[i]));
      r = lerp(r, dr * (1 + band * 0.48), dug); g = lerp(g, dg * (1 + band * 0.46), dug); b = lerp(b, db * (1 + band * 0.44), dug);
      const sh = (1 - burn[i] * 0.42) * (0.92 + fine); put(C, i, r * sh, g * sh, b * sh);
      const bb = 0.5 + 0.5 * Math.sin(B[i] * 1.3 + patch * 6); put(C2, i, kr * 0.7 + bb * 0.08, kg * 0.56 + bb * 0.055, kb * 0.46 + bb * 0.04);
    }
    let c = 0, q = 0; const { it, ib } = this, sol = i => H[i] - B[i] > 0.01;
    for (let j = 0; j < GZ; j++) for (let k = 0; k < GX; k++) {
      const a = j * n + k, d = a + n;
      if (sol(a) || sol(d) || sol(a + 1)) { it[c++] = a; it[c++] = d; it[c++] = a + 1; ib[q++] = a; ib[q++] = a + 1; ib[q++] = d; }
      if (sol(d) || sol(d + 1) || sol(a + 1)) { it[c++] = d; it[c++] = d + 1; it[c++] = a + 1; ib[q++] = d; ib[q++] = a + 1; ib[q++] = d + 1; }
    }
    this.top.setDrawRange(0, c); this.bot.setDrawRange(0, q);
    for (const g of [this.top, this.bot]) { for (const k of ['position', 'normal', 'color']) g.attributes[k].needsUpdate = true; g.index.needsUpdate = true; }
  },
};

function groundTextures() {
  const S = 512, mk = f => {
    const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), d = x.createImageData(S, S);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = f(i, j), o = (j * S + i) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = v; d.data[o + 3] = 255; }
    x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  };
  const wrap = (i, j, f, o) => { const a = i / S, b = j / S, n = (u, v) => fbm(u * f, v * f, o); return lerp(lerp(n(a, b), n(a - 1, b), a), lerp(n(a, b - 1), n(a - 1, b - 1), a), b); };
  return [mk((i, j) => 120 + wrap(i, j, 14, 4) * 190), mk((i, j) => 135 + smooth(0.36, 0.56, wrap(i, j, 3, 3)) * 118)];
}

// ---- Sky, cloud sea, far islets -----------------------------------------------------------
const FBM = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const skyU = { t: { value: 0 }, flash: { value: 0 }, dark: { value: 0 }, clear: { value: 0 }, lava: { value: 0 }, haze: { value: new THREE.Color(0.55, 0.6, 0.61) }, hk: { value: 0 }, wind: { value: new THREE.Vector2(0.02, 0.01) } };
const FOG = new THREE.Color(0x707d84);
function buildSky(scene) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(700, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,flash,dark,clear,hk;uniform vec3 haze;uniform vec2 wind;varying vec3 d;${FBM}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec2 p=v.xz/(y+.22)*1.5+wind*t;
    float a=fb(p),b=fb(p*1.9+a*1.6+3.);float c=smoothstep(.28,.78,a*.55+b*.5);
    vec3 col=mix(vec3(.16,.20,.245),vec3(.53,.59,.62),c);col*=mix(1.,.62,dark);col=mix(col,mix(vec3(.50,.66,.78),vec3(.13,.30,.56),smoothstep(0.,.6,y))+smoothstep(.55,.85,c)*.32,clear);
    float g=exp(-y*9.);col=mix(col,vec3(.55,.60,.61)*mix(1.,.72,dark),g);
    col+=vec3(.30,.19,.09)*pow(max(dot(v,normalize(vec3(.75,.12,-.6))),0.),7.)*(1.-dark*.7);
    col=mix(col,haze,hk*(1.-.35*y));col+=flash*vec3(.55,.6,.8)*(.35+b);gl_FragColor=vec4(col,1.);}` }));
  sky.renderOrder = -10; scene.add(sky);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(690, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: skyU, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,flash,dark,lava,hk;uniform vec3 haze;varying vec3 w;${FBM}
    void main(){vec2 p=w.xz*.011+t*.012;float a=fb(p+fb(p*2.)*1.2);vec3 c=mix(vec3(.25,.30,.34),vec3(.66,.71,.72),smoothstep(.25,.8,a));
    float r=length(w.xz)/690.;c=mix(c,vec3(.55,.60,.61),smoothstep(.25,.95,r));c*=mix(1.,.72,dark);c=mix(c,mix(vec3(.05,.02,.02),vec3(1.5,.42,.05),smoothstep(.5,.74,a)),lava*(1.-smoothstep(.3,.95,r)));c=mix(c,haze,hk*.85);gl_FragColor=vec4(c+flash*.25,1.);}` }));
  sea.position.y = -52; sea.renderOrder = -9; scene.add(sea);
  const far = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
  for (let i = 0; i < 13; i++) {
    const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, c = [];
    for (let k = 0; k < p.count; k++) { let x = p.getX(k), y = p.getY(k), z = p.getZ(k); const q = 0.75 + 0.6 * noise(x * 2.3 + i * 9 + 40, z * 2.3 + y * 2 + 40); x *= q; z *= q; y = y > 0 ? y * q * 0.42 : y * q * 1.25; p.setXYZ(k, x, y, z); const m = y > 0.05; c.push(m ? 0.095 : 0.12, m ? 0.105 : 0.11, m ? 0.065 : 0.1); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, far), a = i / 13 * 6.28 + 0.2, d = 205 + (i * 53 % 150), s = 15 + (i * 29 % 28); m.position.set(Math.cos(a) * d, -14 + (i * 17 % 34), Math.sin(a) * d); m.scale.set(s * 1.3, s, s); m.rotation.y = i; scene.add(m);
  }
}

// ---- Particles -----------------------------------------------------------------------------
class Puffs {
  constructor(scene, n, additive) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.d = Array.from({ length: n }, () => null);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('pc', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    this.u = { k: { value: 600 }, add: { value: additive ? 1 : 0 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 pc;attribute float size;uniform float k;varying vec4 c;varying float r;void main(){c=pc;r=fract(position.x*.13+size);vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*k/max(.1,-m.z),700.);gl_Position=projectionMatrix*m;}',
      fragmentShader: `varying vec4 c;varying float r;uniform float add;${FBM}void main(){vec2 u=gl_PointCoord-.5;float d=length(u)*2.;float a=smoothstep(1.,.15,d+(add>.5?0.:(n(u*7.+r*30.)-.5)*.75));if(a*c.a<.01)discard;gl_FragColor=vec4(c.rgb*(add>.5?1.:(.72+.5*(.5-u.y))),a*c.a);}` }));
    this.m.frustumCulled = false; this.m.renderOrder = additive ? 6 : 5; scene.add(this.m);
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, col, a = 1, grav = 0, drag = 0, col2 = null) { this.d[this.i] = { x, y, z, vx, vy, vz, t: 0, life, s0, s1, col, a, grav, drag, col2 }; this.i = (this.i + 1) % this.n; }
  step(dt) {
    const { p, c, s } = this;
    for (let i = 0; i < this.n; i++) {
      const o = this.d[i]; if (!o) continue; o.t += dt; if (o.t >= o.life) { this.d[i] = null; c[i * 4 + 3] = 0; s[i] = 0; continue; }
      const f = Math.max(0, 1 - o.drag * dt); o.vx *= f; o.vy = o.vy * f - o.grav * dt; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const k = o.t / o.life, m = o.col2 ? Math.min(1, k * 1.6) : 0; p[i * 3] = o.x; p[i * 3 + 1] = o.y; p[i * 3 + 2] = o.z;
      for (let j = 0; j < 3; j++) c[i * 4 + j] = o.col2 ? lerp(o.col[j], o.col2[j], m) : o.col[j];
      c[i * 4 + 3] = o.a * Math.min(1, k * 12) * (1 - k); s[i] = lerp(o.s0, o.s1, Math.sqrt(k));
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.pc.needsUpdate = this.g.attributes.size.needsUpdate = true;
  }
  clear() { this.d.fill(null); this.c.fill(0); this.s.fill(0); }
}
// what falls or blows past the camera: share of the pool, speed down, share of the wind, colour, alpha, streak length or dot size
const PRECIP = {
  rain: { n: 1, v: 39, w: 0.5, c: 0xc3d2da, a: 0.25, l: 0.04 }, drizzle: { n: 0.4, v: 36, w: 0.5, c: 0xc3d2da, a: 0.22, l: 0.035 }, sand: { n: 1, v: 1.5, w: 2.2, c: 0xe8bd80, a: 0.32, l: 0.05 },
  hail: { n: 0.5, v: 34, w: 0.4, c: 0xf2f8ff, a: 0.95, dot: 0.2 }, snow: { n: 1, v: 5, w: 1.1, c: 0xffffff, a: 0.9, dot: 0.17 },
};
const WX = { // weather: wind range, gusts as a share of it, and what it does to play
  clear: { name: 'Clear skies', wind: [1, 7], gust: 0.12, rain: 0, dark: 0, clear: 1, fog: 0.0022, tip: 'light wind' },
  rain: { name: 'Heavy rain', wind: [5, 14], gust: 0.22, rain: 1, dark: 0.55, fog: 0.0036, fall: 'rain', tip: 'wet ground makes bigger craters' },
  storm: { name: 'Thunderstorm', wind: [9, 20], gust: 0.26, rain: 1, dark: 1, fog: 0.0036, fall: 'rain', bolts: 1, tip: 'lightning hits the pale ring' },
  hail: { name: 'Hailstorm', wind: [4, 12], gust: 0.22, rain: 0.3, dark: 0.6, fog: 0.0034, fall: 'hail', bolts: 3, tip: 'ice lumps hit the pale rings' },
  snow: { name: 'Blizzard', wind: [9, 18], gust: 0.32, rain: 0, dark: 0.1, fog: 0.0095, haze: 0xb9c6d0, hk: 0.8, fall: 'snow', slow: 0.6, tip: 'tanks drive less far' },
  sand: { name: 'Sandstorm', wind: [15, 27], gust: 0.3, rain: 0, dark: 0.1, fog: 0.0085, haze: 0xb98a55, hk: 0.85, fall: 'sand', tip: 'fierce wind, big gusts' },
  fog: { name: 'Thick fog', wind: [0, 4], gust: 0.12, rain: 0.2, dark: 0.1, fog: 0.0145, haze: 0x97a2a6, hk: 0.94, tip: 'hard to see, calm air' },
  twister: { name: 'Twister', wind: [6, 14], gust: 0.22, rain: 0.3, dark: 0.75, fog: 0.0036, fall: 'drizzle', twist: 1, tip: 'it bends shells and throws tanks' },
};
const fx = {
  init(scene, cheap) {
    this.scene = scene; this.fire = new Puffs(scene, 1400, true); this.smoke = new Puffs(scene, 1400, false);
    this.chunks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }), 260); this.chunks.frustumCulled = false; this.chunks.castShadow = true;
    this.cd = Array.from({ length: 260 }, () => null); this.ci = 0; const m = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 260; i++) { this.chunks.setMatrixAt(i, m); this.chunks.setColorAt(i, new THREE.Color(0x4a3322)); } scene.add(this.chunks);
    const N = this.rn = cheap ? 300 : LITE ? 1000 : 2200; this.rp = new Float32Array(N * 6); this.rb = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) this.rb[i] = vr();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.rp, 3)); this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc3d2da, transparent: true, opacity: 0.25, depthWrite: false })); this.rain.frustumCulled = false; scene.add(this.rain);
    this.flakes = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.2, transparent: true, depthWrite: false })); this.flakes.frustumCulled = false; scene.add(this.flakes);
    this.light = new THREE.PointLight(0xffa04a, 0, 70, 1.6); scene.add(this.light);
    this.bolts = []; this.rings = [];
  },
  chunk(x, y, z, vx, vy, vz, s, col) { const i = this.ci; this.cd[i] = { x, y, z, vx, vy, vz, s, t: 0, a: vr(0, 6), b: vr(-9, 9) }; this.chunks.setColorAt(i, new THREE.Color(col)); this.chunks.instanceColor.needsUpdate = true; this.ci = (i + 1) % 260; },
  boom(x, y, z, r, mud = true) {
    const n = Math.min(90, 16 + r * 6);
    for (let i = 0; i < n; i++) { const a = vr(0, 6.28), u = vr(0.1, 1), v = r * vr(0.6, 2.2); this.fire.add(x, y + 0.5, z, Math.cos(a) * v * (1 - u * 0.6), u * v * 1.5, Math.sin(a) * v * (1 - u * 0.6), vr(0.35, 0.95), r * 0.35, r * vr(0.6, 1.1), [1, 0.62, 0.2], 0.5, -2, 3, [0.65, 0.12, 0.02]); }
    for (let i = 0; i < n * 0.7; i++) { const a = vr(0, 6.28), v = r * vr(0.3, 1.5); this.smoke.add(x + vr(-1, 1), y + 0.5, z + vr(-1, 1), Math.cos(a) * v, vr(0.4, 1.8) * r, Math.sin(a) * v, vr(1.2, 3), r * 0.4, r * vr(0.9, 1.5), mud ? [0.27, 0.21, 0.16] : [0.22, 0.22, 0.23], 0.75, -0.5, 1.8, [0.33, 0.33, 0.33]); }
    for (let i = 0; i < 22; i++) { const a = vr(0, 6.28), v = vr(8, 26); this.fire.add(x, y + 0.5, z, Math.cos(a) * v * 0.6, vr(6, 24), Math.sin(a) * v * 0.6, vr(0.5, 1.4), 0.35, 0.1, [1, 0.8, 0.4], 1, 16, 0.4); }
    if (mud) for (let i = 0; i < r * 5; i++) { const a = vr(0, 6.28), v = vr(3, 11); this.chunk(x, y + 0.5, z, Math.cos(a) * v, vr(6, 18), Math.sin(a) * v, vr(0.2, 0.75), [0x4a3322, 0x5b4129, 0x5a5751][i % 3]); }
    this.flash(x, y + 3, z, r * 60, 0xff9a40);
  },
  splash(x, y, z, r) {
    for (let i = 0; i < 70; i++) { const a = vr(0, 6.28), v = vr(5, 13); this.smoke.add(x + Math.cos(a) * r, y + 0.4, z + Math.sin(a) * r, Math.cos(a) * v, vr(2, 11), Math.sin(a) * v, vr(0.9, 2.2), 1, vr(3, 6), [0.3, 0.22, 0.15], 0.8, 7, 1.4, [0.36, 0.33, 0.3]); }
    for (let i = 0; i < 55; i++) { const a = vr(0, 6.28), v = vr(4, 13); this.chunk(x + Math.cos(a) * r, y + 0.3, z + Math.sin(a) * r, Math.cos(a) * v, vr(5, 16), Math.sin(a) * v, vr(0.15, 0.7), i % 3 ? 0x4a3322 : 0x65492e); }
  },
  flash(x, y, z, i, c) { this.light.position.set(x, y, z); this.light.color.set(c); this.light.intensity = i * 3.5; },
  bolt(x, y, z) {
    const pts = []; let px = x + vr(-14, 14), pz = z + vr(-14, 14); const n = 14;
    for (let i = 0; i <= n; i++) { const k = i / n; pts.push(new THREE.Vector3(lerp(px, x, k) + (i < n ? vr(-2.4, 2.4) : 0), lerp(110, y, k), lerp(pz, z, k) + (i < n ? vr(-2.4, 2.4) : 0))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 60, 0.28, 5), new THREE.MeshBasicMaterial({ color: 0xe4ecff, transparent: true, fog: false })); this.scene.add(m); this.bolts.push({ m, t: 0 });
    skyU.flash.value = 1; this.flash(x, y + 4, z, 600, 0xbfd0ff);
    for (let i = 0; i < 30; i++) { const a = vr(0, 6.28), v = vr(4, 16); this.fire.add(x, y + 0.4, z, Math.cos(a) * v, vr(3, 16), Math.sin(a) * v, vr(0.3, 0.8), 0.6, 0.15, [0.7, 0.82, 1], 1, 14, 0.5); }
  },
  ring(x, y, z, r, col) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: col, transparent: true })); m.position.set(x, y + 0.6, z); this.scene.add(m); this.rings.push({ m, t: 0, r }); },
  step(dt, cam, wind, rain) {
    this.fire.step(dt); this.smoke.step(dt); this.light.intensity *= Math.exp(-dt * 7); skyU.flash.value *= Math.exp(-dt * 6);
    const o = new THREE.Object3D(); let any = false;
    for (let i = 0; i < 260; i++) { const c = this.cd[i]; if (!c) continue; any = true; c.t += dt; c.vy -= 18 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; const g = terrain.solid(c.x, c.z) ? terrain.height(c.x, c.z) : -99; if (c.y < g && c.vy < 0 && c.y > g - 3) { c.y = g; c.vy *= -0.25; c.vx *= 0.45; c.vz *= 0.45; c.b *= 0.4; }
      const s = c.s * clamp((3.4 - c.t) * 2, 0, 1); o.position.set(c.x, c.y, c.z); o.rotation.set(c.a + c.b * c.t, c.b * c.t, 0); o.scale.setScalar(s); o.updateMatrix(); this.chunks.setMatrixAt(i, o.matrix); if (s <= 0) this.cd[i] = null; }
    if (any) this.chunks.instanceMatrix.needsUpdate = true;
    this.bolts = this.bolts.filter(b => { b.t += dt; b.m.material.opacity = Math.max(0, 1 - b.t * 3) * (Math.sin(b.t * 90) > -0.4 ? 1 : 0.3); if (b.t > 0.4) { this.scene.remove(b.m); b.m.geometry.dispose(); return false; } return true; });
    this.rings = this.rings.filter(b => { b.t += dt; const k = b.t / 0.6; b.m.scale.setScalar(0.5 + b.r * Math.sqrt(k)); b.m.material.opacity = Math.max(0, 1 - k); if (k > 1) { this.scene.remove(b.m); b.m.geometry.dispose(); return false; } return true; });
    const F = PRECIP[rain.fall], N = F ? Math.floor(this.rn * F.n) : 0, R = F && F.dot ? 20 : 46, P = this.rp, b = this.rb; this.rain.visible = N > 0 && !F.dot; this.flakes.visible = N > 0 && !!F.dot; if (!N) return;
    const vx = wind.x * F.w, vy = -F.v, vz = wind.z * F.w, m = this.flakes.visible ? this.flakes : this.rain; m.material.color.set(F.c); m.material.opacity = F.a; if (F.dot) m.material.size = F.dot;
    const wrap = (v, c) => c + ((((v * R * 2 - c) % (R * 2)) + R * 2) % (R * 2)) - R, go = (i, v) => { b[i] = (b[i] + v * dt / (R * 2)) % 1; if (b[i] < 0) b[i] += 1; };
    for (let i = 0; i < N; i++) { const j = i * 3; go(j, vx + (F.dot ? Math.sin(i + cam.x * 0.01) * 2 : 0)); go(j + 1, vy); go(j + 2, vz); const x = wrap(b[j], cam.x), y = wrap(b[j + 1], cam.y), z = wrap(b[j + 2], cam.z); if (F.dot) { P[j] = x; P[j + 1] = y; P[j + 2] = z; } else { const q = i * 6; P[q] = x; P[q + 1] = y; P[q + 2] = z; P[q + 3] = x - vx * F.l; P[q + 4] = y - vy * F.l; P[q + 5] = z - vz * F.l; } }
    m.geometry.setDrawRange(0, F.dot ? N : N * 2); m.geometry.attributes.position.needsUpdate = true;
  },
  clear() { this.fire.clear(); this.smoke.clear(); for (const b of [...this.bolts, ...this.rings]) this.scene.remove(b.m); this.bolts = []; this.rings = []; this.cd.forEach(c => { if (c) c.t = 9; }); },
};
