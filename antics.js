'use strict';
// The silly half: how a beaten driver leaves the island, and how the winners dance about it.
const LINES = { jetpack: ['I read the manual once!', 'It is meant to smoke like that.'], wings: ['One wing is plenty!', 'Pedal faster, pedal faster!'], dig: ['Nobody home!', 'I live here now.'], vanish: ['And for my last trick...', 'You saw nothing.'], bye: ['Bye bye, loser!', 'You were driving, not me!', 'I am telling everyone about that shot.'], balloons: ['Up, up and... oh no.', 'Best birthday ever!'], hook: ['That is my ride!', 'Not the belt! NOT THE BELT!'], surf: ['Surf is up!', 'Coming through, no brakes!'], umbrella: ['Mind the gap!', 'Lovely weather for it.'], cannon: ['Is this thing load...', 'Tell my bicycle I love it!'] };
const EXITS = Object.keys(LINES), FLYERS = ['jetpack', 'wings', 'balloons', 'umbrella']; let lastExit = '';
const choose = a => a[Math.min(a.length - 1, Math.floor(vr() * a.length))];
// Shared stunt props. Clone transforms only so rematches reuse the GPU resources.
const stuntProps = {};
function stuntProp(name, build) {
  if (!stuntProps[name]) {
    const g = new THREE.Group();
    build(g);
    stuntProps[name] = g;
  }
  return stuntProps[name].clone();
}
function panicSign() {
  return stuntProp('sign',g=>{
    const paper=document.createElement('canvas'); paper.width=512; paper.height=240;
    const c=paper.getContext('2d');
    c.fillStyle='#101d27'; c.fillRect(0,0,512,240);
    c.fillStyle='#fff4c9'; c.fillRect(14,14,484,205);
    c.fillStyle='#ffae19'; c.fillRect(14,199,484,20);
    c.font='italic 1000 151px Arial Black, Arial'; c.textAlign='center';
    c.strokeStyle='#101d27'; c.lineWidth=15; c.lineJoin='round';
    c.strokeText('OOPS!',256,176,434); c.fillStyle='#fd4d25'; c.fillText('OOPS!',256,169,434);
    const map=new THREE.CanvasTexture(paper); map.colorSpace=THREE.SRGBColorSpace;
    add(g,box(.064,.63,.055),mat(0x9a4e21),0,.23,0);
    add(g,new THREE.PlaneGeometry(1.42,.67),new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}),0,.72,.05);
  });
}
function primeEjection(t,fell) {
  const e=t.esc,d=t.drv;
  e.face=Math.atan2(e.v.x,e.v.z)+1.16;
  d.g.scale.setScalar(1.3); d.g.position.copy(e.p);
  e.sign=panicSign(); e.sign.visible=false; d.body.add(e.sign);
  if(fell)return;
  const seat=e.seat=stuntProp('seat',g=>{
    const helix=Array.from({length:97},(_,i)=>V3(.31*Math.sin(i*Math.PI/8),-i/96,.31*Math.cos(i*Math.PI/8)));
    add(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helix),96,.055,7,false),STEEL(),0,-.15,0);
    add(g,cyl(.68,.61,.22,24),DARK(),0,0,0);
    add(g,cyl(.59,.66,.13,24),mat(0xd52b1a),0,.16,0);
    for(let i=0;i<10;i++){
      const a=i*TAU/10;
      add(g,box(.21,.21,.045),mat(0xffbf22),.65*Math.sin(a),.02,.65*Math.cos(a),0,a,-.34);
    }
  });
  world.add(seat); seat.position.copy(e.p); seat.visible=false;
  Ink.hit('spring',e.p,4);
}
function ejectStep(t,e,dt) {
  const d=t.drv,G=d.g,p=e.p,u=e.t;
  G.rotation.set(0,e.face,0,'YXZ');
  if(e.s==='bonk'){
    const squash=Math.exp(-9*u)*Math.cos(22*u),recover=smooth(.23,.53,u);
    poseDriver(d,'dizzy',u*2);
    d.body.position.y=d.by+.28*(1-recover);
    d.stars.rotation.y=u*10;
    G.scale.set(1.3+.36*squash,1.3-.67*squash,1.3+.36*squash);
    G.position.copy(p); G.position.y+=.32*Math.sin(Math.PI*clamp(u/.36,0,1));
    if(u>=.54){
      G.scale.setScalar(1.3); startExit(t,e,false); e.how=e.s;
    }
    return;
  }
  // Pause near the apex just long enough for the driver to read the situation.
  const hang=smooth(.67,.85,u)*(1-smooth(1.13,1.36,u)),h=dt*(1-.94*hang);
  e.v.y-=18*h; p.addScaledVector(e.v,h); G.position.copy(p);
  poseDriver(d,'air',u);
  const show=smooth(.55,.7,u)*(1-smooth(1.23,1.39,u));
  d.body.rotation.x=-TAU*smooth(.16,.62,u);
  d.body.rotation.z=.12*Math.sin(u*11);
  d.head.rotation.y=show*(.65-.95*smooth(.78,1,u));
  d.head.rotation.x=.45*smooth(1.06,1.3,u);
  d.eyes.scale.y=1+.32*show;
  if(e.seat){
    const seat=e.seat,k=Math.max(0,u-.22);
    seat.visible=true; seat.position.copy(p).addScaledVector(dirOf(e.face-Math.PI/2),k*6);
    seat.position.y+=.42-12*k*k;seat.rotation.set(0,e.face,k*7,'YXZ');
    seat.children[0].scale.y=.4+smooth(0,.24,u)*3.5*(1-smooth(.24,.48,u));
    seat.scale.setScalar(1-smooth(.57,.84,u));
    if(u>.84){seat.removeFromParent();e.seat=null;}
  }
  e.sign.visible=show>0;
  if(show){
    d.aL.rotation.set(-.22,0,1.39);d.aL.userData.k.rotation.set(0,0,.27);
    e.sign.position.set(1.02,.34,.19); e.sign.rotation.z=-.13+.055*Math.sin(u*24);
    e.sign.scale.setScalar(show*(1+.14*Math.sin(Math.PI*show)));
    d.aR.rotation.set(-.4,0,-2.16+.68*Math.sin(30*u));
  }
  if(u>=.6&&u-dt<.6)Mix.play('ratchet',.23,1.5);
  const on=terrain.solid(p.x,p.z),floor=on?terrain.height(p.x,p.z):-8;
  if(e.v.y<=0&&p.y<=floor){
    e.sign.removeFromParent(); e.sign=null; e.seat?.removeFromParent(); e.seat=null;
    if(!on){startExit(t,e,true);e.how=e.s;return;}
    p.y=floor; G.position.copy(p); e.s='bonk';e.t=0;
    Ink.hit('bonk',p,2.1);Mix.play('box',.38,1.35);
  }
}
const exitGags={
  jetpack:[2,'Out of gas?!'], wings:[1.37,'Where are the brakes?'],
  dig:[1.16,'New address.'], vanish:[1.69,'Keep the hat!'],
  bye:[1.83,'Wait, what?!'], balloons:[2.15,'Four is plenty!'],
  hook:[1.39,'My pants!'], surf:[1.23,'I can\'t swim!'],
  cannon:[1.51,'Wrong end!'], umbrella:[1.14,'Taxi!']
};
function escapeAccent(t,e,u,dt){
  if(e.s==='gone')return;
  const d=t.drv,[beat,line]=exitGags[e.how],v=u-beat;
  const pop=Math.sin(Math.PI*clamp(v/.49,0,1));
  if(v>=0&&v<dt){
    e.say=line;e.sayT=1.36;
    Ink.hit('oops',e.p.clone().add(V3(0,e.how==='balloons'?3.95:.8,0)),1.6);
  }
  if(e.how==='wings'){
    const b=e.prop.userData.b.userData;
    if(b.crank)b.crank.rotation.x=u*14;
    d.head.rotation.z+=.18*Math.sin(u*15);
  }
  if(e.how==='dig'){d.lL.rotation.x+=Math.sin(u*21);d.lR.rotation.x-=Math.sin(u*21);}
  if(e.how==='balloons'||e.how==='umbrella'){
    d.body.rotation.z=.16*Math.sin(u*4)+.38*pop;
    d.head.rotation.x=-.48*pop;
    if(e.how==='umbrella')d.um.scale.setScalar(.05+.95*smooth(0,.42,u)+.16*Math.sin(Math.PI*clamp(u/.54,0,1)));
  }
  if(e.how==='hook')d.head.rotation.x=-.75*smooth(.18,.83,u)*(1-smooth(1.25,1.5,u));
  if(e.how==='surf'||e.how==='jetpack')d.body.rotation.z+=pop*.47;
  if(e.how==='bye'||e.how==='cannon'){d.eyes.scale.y+=pop*.45;d.head.rotation.y+=pop*.8;}
  const squash=.2*pop*(e.how==='hook'?-1:1);
  d.g.scale.set(1.3+squash*.6,1.3-squash,1.3+squash*.6);
}

function dropProp(e) { e?.seat?.removeFromParent();e?.sign?.removeFromParent(); if (e && e.prop) { e.prop.removeFromParent(); e.prop = null; } }
function startExit(t, e, fell) {
  let k; const list = fell ? FLYERS : EXITS; do k = choose(list); while (k === lastExit); k = state.nextExit || k; lastExit = k; e.s = k; e.t = 0; e.at = e.p.clone(); e.v.set(0, 0, 0); e.say = choose(LINES[k]); e.sayT = 2.6; events.push({ type: 'exit', who: t.i, how: k });
  let bd = 1e9; e.a = vr(0, TAU); for (let i = 0; i < 24; i++) { const y = i / 24 * TAU; for (let d = 4; d < 170; d += 3) if (!terrain.solid(e.p.x + Math.sin(y) * d, e.p.z + Math.cos(y) * d)) { if (d < bd) bd = d, e.a = y; break; } }
  const d = t.drv, g = new THREE.Group(); e.prop = g;
  if (k === 'jetpack') { for (const x of [-0.17, 0.17]) { add(g, pill(0.14, 0.42), mat(0xc8402a, 0.35, 0.5), x, 0, 0); add(g, new THREE.ConeGeometry(0.13, 0.2, 10, 1, true), STEEL(), x, -0.4, 0); } add(g, box(0.5, 0.08, 0.1), DARK(), 0, 0.1, 0.1); g.position.set(0, 0.42, -0.4); d.body.add(g); }
  else if (k === 'wings') { const b = buildBike(0x3f8f5a), W = mat(0xe8dcc0, 0.9, 0, { side: THREE.DoubleSide }); g.add(b); g.userData.b = b; g.userData.w = [1, -1].map(x => { const w = new THREE.Group(); w.position.set(x * 0.15, 1.05, -0.1); b.add(w); for (let i = 0; i < 4; i++) add(w, box(x > 0 ? 0.62 : 0.34, 0.05, 0.8 - i * 0.13), W, x * (0.35 + i * (x > 0 ? 0.55 : 0.3)), 0, 0); add(w, cyl(0.03, 0.03, x > 0 ? 2.4 : 1.2, 6), DARK(), x * (x > 0 ? 1.2 : 0.6), 0.04, 0.3, 0, 0, Math.PI / 2); return w; }); world.add(g); }
  else if (k === 'balloons') { [0xd8432e, 0x2f7fd0, 0xf0b82a, 0x58b04a, 0xb060c0].forEach((c, i) => { const a = i * 1.257, b = add(g, ball(0.42, 14), mat(c, 0.25, 0), Math.sin(a) * 0.55, 2.7 + (i % 2) * 0.5, Math.cos(a) * 0.55); b.scale.y = 1.2; const s = add(g, cyl(0.012, 0.012, 1.5, 4), DARK(), Math.sin(a) * 0.28, 1.65, Math.cos(a) * 0.28); s.rotation.set(Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3); }); g.scale.setScalar(0.01); d.body.add(g); }
  else if (k === 'hook') { add(g, cyl(0.035, 0.035, 60, 6), DARK(), 0, 31, 0); add(g, new THREE.TorusGeometry(0.28, 0.06, 8, 16, 4.4), STEEL(), 0, 0.75, 0, 0, 0, 2.6); world.add(g); }
  else if (k === 'surf') { const b = add(g, cyl(0.75, 0.75, 0.12, 20), mat(shade(t.color, 0.8), 0.4, 0.5), 0, 0.06, 0); b.scale.z = 1.5; add(g, new THREE.TorusGeometry(0.2, 0.04, 6, 12), STEEL(), 0, 0.14, 0.6, Math.PI / 2); world.add(g); }
  else if (k === 'vanish') { const h = mat(0x17141a, 0.4, 0.1); add(g, cyl(0.3, 0.27, 0.5, 18), h, 0, 0.27, 0); add(g, cyl(0.52, 0.52, 0.05, 20), h, 0, 0.02, 0); add(g, cyl(0.305, 0.29, 0.1, 18), mat(0xb03050, 0.6, 0), 0, 0.12, 0); g.position.set(0, d.head.userData.top || 0.5, 0); d.head.add(g); }
  else if (k === 'dig') { add(g, new THREE.ConeGeometry(1.1, 0.75, 9), mat(shade(new THREE.Color(...terrain.theme.mud).getHex(), 1), 1, 0), 0, 0.2, 0); add(g, box(0.09, 1.5, 0.09), mat(0x7a5634, 0.9, 0), 0, 1, 0); const s = add(g, box(1.1, 0.5, 0.07), mat(0xb98d56, 0.9, 0), 0, 1.65, 0.05, 0, 0, 0.08); for (const x of [-0.25, 0.25]) for (const r of [0.8, -0.8]) add(s, box(0.05, 0.3, 0.03), DARK(), x, 0, 0.05, 0, 0, r); g.visible = false; g.position.copy(e.p); world.add(g); }
  else if (k === 'cannon') { add(g, cyl(0.5, 0.62, 2.3, 18), DARK(), 0, 0.6, 0); add(g, new THREE.TorusGeometry(0.52, 0.09, 8, 20), mat(0xd0a040, 0.4, 0.6), 0, 1.75, 0, Math.PI / 2); for (const x of [-0.65, 0.65]) add(g, cyl(0.5, 0.5, 0.16, 14), mat(0x7a4a2c, 0.8, 0), x, 0.1, 0, 0, 0, Math.PI / 2); g.position.copy(e.p); g.rotation.set(0.5, e.a, 0, 'YXZ'); world.add(g); }
}
function stepEscape(t, dt) { // thrown clear, a bounce, then one of ten ways off the island
  const e = t.esc; if (!e || e.s === 'gone') return; e.t += dt; e.sayT = Math.max(0, (e.sayT || 0) - dt); const p = e.p, d = t.drv, G = d.g, u = e.t, on = terrain.solid(p.x, p.z), g = on ? terrain.height(p.x, p.z) : -999, turn = y => G.rotation.set(0, y, 0), flame = () => { const q = G.position; for (let i = 0; i < 2; i++) fx.fire.add(q.x + vr(-0.2, 0.2), q.y + 0.6, q.z + vr(-0.2, 0.2), vr(-1, 1), -9, vr(-1, 1), 0.35, 0.6, 0.15, [1, 0.7, 0.25], 0.9, 0, 0, [0.7, 0.15, 0.02]); fx.smoke.add(q.x, q.y + 0.2, q.z, vr(-1, 1), -4, vr(-1, 1), 1.3, 0.4, 1.8, [0.3, 0.3, 0.3], 0.5); }, done = () => { e.s = 'gone'; G.visible = false; if (!['dig', 'vanish', 'cannon'].includes(e.how)) dropProp(e); }, fall = () => { e.v.y -= 18 * dt; p.addScaledVector(e.v, dt); if (p.y < -56) done(); };
  if(e.s==='air'||e.s==='bonk'){ ejectStep(t,e,dt);return; }
  else if (e.s === 'jetpack') { if (u < 0.8) poseDriver(d, 'panic', u); else { const cough = u > 2 && u < 2.7, k = u - 0.8; e.v.y = cough ? -5 : Math.min(17, 3 + k * k * 1.6); const s = 3 + k * 1.6; p.x += Math.sin(e.a + k * 3.4) * s * dt; p.z += Math.cos(e.a + k * 3.4) * s * dt; p.y = Math.max(p.y + e.v.y * dt, g + 0.1); if (!cough || vr() < 0.3) flame(); if (Math.floor(u * 9) !== Math.floor((u - dt) * 9)) Mix.play(cough?"sand":"flame",.086,1.6); poseDriver(d, 'air', u); d.body.rotation.z = Math.sin(u * 11) * 0.35; } turn(e.a + u * 2); if (u > 7.5) done(); }
  else if (e.s === 'wings') { const k = Math.max(0, u - 0.7); poseDriver(d, 'ride', u * (k ? 1.6 : 0.4)); p.x += Math.sin(e.a) * Math.min(9, k * 5) * dt; p.z += Math.cos(e.a) * Math.min(9, k * 5) * dt; if (k > 0.7) p.y += (2.6 + Math.sin(u * 3.1) * 3.4) * dt; if (on) p.y = Math.max(p.y, g); G.rotation.set(-0.12, e.a, k > 0.7 ? -0.35 + Math.sin(u * 3.7) * 0.28 : 0, 'YXZ'); const q = e.prop; q.position.copy(p); q.rotation.copy(G.rotation); q.scale.setScalar(1.3); q.userData.w[0].rotation.z = Math.sin(u * 15) * 0.55; q.userData.w[1].rotation.z = 0.9 + Math.sin(u * 23) * 0.25; for (const w of q.userData.b.userData.w) w.rotation.x += dt * 14; if (k && vr() < 0.12) fx.smoke.add(p.x, p.y + 1, p.z, vr(-1, 1), 0.5, vr(-1, 1), 1.6, 0.25, 0.3, [0.95, 0.9, 0.8], 0.9, 1); if (u > 9.5) done(); }
  else if (e.s === 'dig') { const k = smooth(0.4, 2.3, u); poseDriver(d, 'panic', u * 1.5); d.body.rotation.x = Math.PI * 0.92 * smooth(0, 0.5, u); G.rotation.set(0, e.a + Math.sin(u * 20) * 0.1, 0); p.copy(e.at); p.y = g + 0.5 * smooth(0, 0.5, u) - k * 3; if (u > 0.3 && u < 2.4) for (let i = 0; i < 2; i++) { const a = vr(0, 6.28); fx.chunk(e.at.x, g + 0.3, e.at.z, Math.sin(a) * vr(1, 5), vr(4, 11), Math.cos(a) * vr(1, 5), vr(0.12, 0.4), new THREE.Color(...terrain.theme.mud).getHex()); } if (Math.floor(u * 7) !== Math.floor((u - dt) * 7) && u < 2.3) Mix.play("grit",.18,1.36); e.prop.visible = u > 2.1; e.prop.position.set(e.at.x, g - 0.6 * (1 - smooth(2.1, 2.5, u)), e.at.z); e.prop.rotation.y = look.yaw + Math.PI; if (u > 2.7) { p.y = g; done(); } }
  else if (e.s === 'vanish') { turn(look.yaw + Math.PI); if (on) p.y = g; poseDriver(d, 'idle', u); if (u < 1.7) { d.aL.rotation.set(-0.4, 0, 0.6 + smooth(0.2, 1.3, u) * 2.1 + Math.sin(u * 16) * 0.12); d.aR.rotation.set(-0.4, 0, -d.aL.rotation.z); d.body.rotation.x = Math.sin(u * 3.6) * 0.15; const a = u * 9; fx.fire.add(p.x + Math.cos(a) * 1.3, p.y + u * 1.4, p.z + Math.sin(a) * 1.3, 0, 0.8, 0, 0.7, 0.4, 0.1, [0.85, 0.45, 1], 1); } else if (G.visible) { poof(p, [0.72, 0.5, 0.9]); fx.flash(p.x, p.y + 2, p.z, 160, 0xc080ff); Mix.play("arc",.49,.9); G.visible = false; world.attach(e.prop); e.hv = 5; } if (u > 1.7) { const h = e.prop; e.hv -= 16 * dt; h.position.y = Math.max(g + 0.05, h.position.y + e.hv * dt); if (h.position.y <= g + 0.06) h.rotation.set(0, h.rotation.y, 0); else h.rotation.z += dt * 7; if (u > 3.4 || !on) e.s = 'gone'; } }
  else if (e.s === 'bye') { turn(look.yaw + Math.PI); if (u < 2.2) { if (on) p.y = g; poseDriver(d, 'idle', u); d.aL.rotation.set(0, 0, 2.6 + Math.sin(u * 13) * 0.45); d.body.rotation.z = Math.sin(u * 6.5) * 0.12; } else { if (!e.up) { e.up = 1; e.v.set(Math.sin(e.a) * 24, 25, Math.cos(e.a) * 24); fx.splash(p.x, p.y, p.z, 1); sfx.yelp(); } poseDriver(d, 'air', u); d.body.rotation.x = u * 9; turn(e.a); fall(); } }
  else if (e.s === 'balloons') { const k = smooth(0, 1.1, u); if (e.prop) e.prop.scale.setScalar(Math.max(0.01, k)); poseDriver(d, 'umbrella', u); d.um.visible = false; const pop = u > 2.15; if (pop && !e.pop) { e.pop = 1; const b = e.prop.children[0]; poof(p.clone().add(V3(0, 3, 0)), [0.9, 0.3, 0.25]); b.visible = e.prop.children[1].visible = false; Mix.play("canvas",.52,1.5); } if (u > 1) { p.y += (pop && u < 2.64 ? -4 : pop ? 2.2 : 3.6) * dt; p.x += (Math.sin(u * 1.7) * 1.2 + state.wind.x * 0.18) * dt; p.z += (Math.cos(u * 1.3) * 1.2 + state.wind.z * 0.18) * dt; } if (on) p.y = Math.max(p.y, g); turn(e.a + Math.sin(u) * 0.8); if (u > 11) done(); }
  else if (e.s === 'hook') { const k = smooth(0.2, 1.1, u), q = e.prop; turn(look.yaw + Math.PI); if (u < 1.5) { if (on) p.y = g; poseDriver(d, u < 0.9 ? 'idle' : 'panic', u); q.position.set(p.x, p.y + lerp(32, 1.1, k), p.z); } else { if (!e.up) { e.up = 1; sfx.yelp(); Mix.play("slide",.49,1.09); } p.y += (4 + (u - 1.5) * 16) * dt; p.x += Math.sin(e.a) * (u - 1.5) * 7 * dt; p.z += Math.cos(e.a) * (u - 1.5) * 7 * dt; poseDriver(d, 'air', u); d.body.rotation.x = 1.1; q.position.set(p.x, p.y + 1.1, p.z); } if (u > 5) done(); }
  else if (e.s === 'surf') { const k = Math.min(17, u * 9), s = e.a + Math.sin(u * 2.2) * 0.35; poseDriver(d, 'idle', u); d.body.position.y = d.by - 0.12; d.body.rotation.z = Math.sin(u * 5) * 0.2; d.aL.rotation.set(0, 0, 1.6 + Math.sin(u * 7) * 0.3); d.aR.rotation.set(0, 0, -1.6 + Math.sin(u * 7) * 0.3); d.lL.rotation.set(-0.35, 0, 0.35); d.lR.rotation.set(0.35, 0, -0.35); if (!e.off) { p.x += Math.sin(s) * k * dt; p.z += Math.cos(s) * k * dt; const h = terrain.solid(p.x, p.z) ? terrain.height(p.x, p.z) : -999; if (h < -900) { e.off = 1; e.v.set(Math.sin(s) * 15, 10, Math.cos(s) * 15); sfx.yelp(); } else { e.vy = (e.vy || 0) - 20 * dt; p.y += e.vy * dt; if (p.y < h) { e.vy = Math.max(0, (h - p.y) / dt * 0.25); e.vy = Math.min(e.vy, 6); p.y = h; } } fx.smoke.add(p.x, p.y + 0.1, p.z, -Math.sin(s) * 3, 2, -Math.cos(s) * 3, 0.9, 0.4, 1.8, [0.42, 0.35, 0.27], 0.6); } else { fall(); d.body.rotation.y = u * 6; } G.rotation.set(0, s + 1.2, 0); if (e.prop) { e.prop.position.copy(p); e.prop.rotation.set(0, s, Math.sin(u * 5) * 0.12); } p.y += 0; if (u > 9) done(); }
  else if (e.s === 'cannon') { const m = e.prop, f = V3(Math.sin(e.a) * 0.48, 0.88, Math.cos(e.a) * 0.48); if (u < 0.9) { p.copy(e.at).addScaledVector(f, 2.6 - 0.7 * smooth(0.3, 0.9, u)); poseDriver(d, 'panic', u); G.rotation.set(0.5, e.a, 0, 'YXZ'); } else if (u < 1.9) { p.copy(e.at).addScaledVector(f, 0.75); poseDriver(d, 'panic', u); fx.fire.add(e.at.x, e.at.y + 0.4, e.at.z, vr(-2, 2), vr(1, 4), vr(-2, 2), 0.3, 0.2, 0.05, [1, 0.8, 0.4], 1); m.scale.setScalar(1 + Math.sin(u * 40) * 0.03); } else { if (!e.up) { e.up = 1; p.copy(e.at).addScaledVector(f, 2.6); e.v.copy(f).multiplyScalar(38); fx.boom(p.x, p.y, p.z, 3, false); sfx.fire(); look.shake = 0.8; } poseDriver(d, 'air', u); d.body.rotation.x = 1.5; G.rotation.set(0, e.a, u * 8, 'YXZ'); fall(); } }
  else { const k = Math.max(0, u - 0.5); poseDriver(d, 'umbrella', u); p.y += (on ? 3.4 + Math.sin(u * 2) * 1.5 : k > 5 ? -2 : 2.4) * (k ? 1 : 0) * dt; p.x += (Math.sin(e.a) * 4 * Math.min(1, k) + state.wind.x * 0.2) * dt; p.z += (Math.cos(e.a) * 4 * Math.min(1, k) + state.wind.z * 0.2) * dt; turn(e.a + Math.sin(u) * 0.5); if (u > 11) done(); }
  escapeAccent(t,e,u,dt); G.position.copy(p); if (e.s === 'surf') G.position.y += 0.12;
}

// ---- Winner dances -------------------------------------------------------------------------------
const DANCES = ['victory', 'tomb', 'noodle', 'chopper', 'stomp', 'jelly'], BEAT = 0.5;
function poseDance(d, id, t) {
  poseDriver(d, 'idle', 0); const b = t / BEAT, n = Math.floor(b), f = smooth(0, 0.35, b - n), arm = (o, z, kz, x = 0) => { o.rotation.set(x, 0, z); o.userData.k.rotation.set(0, 0, kz); }, leg = (o, z, kz, x = 0, kx = 0) => { o.rotation.set(x, 0, z); o.userData.k.rotation.set(kx, 0, kz); }, B = d.body, H = d.head;
  const squat = (k, lean = 0) => { B.position.y = d.by * (1 - 0.3 * k); B.position.x = lean * 0.2; leg(d.lL, (0.75 + lean * 0.25) * k, -0.85 * k); leg(d.lR, (-0.75 + lean * 0.25) * k, 0.85 * k); }; B.position.x = 0;
  if (id === 'victory') { // on the tank roof: cheer, folded-arm kicks, lookout, high kick, spin, jazz hands, thumbs-up lunge
    const m = n % 16, w = b * Math.PI, hop = Math.abs(Math.sin(w)), s = Math.sin(w);
    if (m < 2) { arm(d.aL, 2.5 + s * 0.3, 0.4); arm(d.aR, -2.5 - s * 0.3, -0.4); B.position.y = d.by + hop * 0.35; leg(d.lL, 0.3, 0); leg(d.lR, -0.3, 0); }
    else if (m < 6) { d.aL.rotation.set(-1.25, 0, -0.35); d.aL.userData.k.rotation.set(0, 0, -1.5); d.aR.rotation.set(-1.1, 0, 0.35); d.aR.userData.k.rotation.set(0, 0, 1.5); B.position.y = d.by - 0.1 + hop * 0.14; const L = m % 2; leg(L ? d.lL : d.lR, L ? 0.25 : -0.25, 0, -1.25 * hop, 0.3); leg(L ? d.lR : d.lL, 0, 0, -0.2, 0.5); }
    else if (m < 9) { arm(d.aL, 1.75, 2.3, -0.35); d.aR.rotation.set(-1.1, 0, 0.35); d.aR.userData.k.rotation.set(0, 0, 1.5); H.rotation.y = [-0.8, 0.8, 0][m - 6] * f; B.rotation.y = H.rotation.y * 0.4; if (m === 7) leg(d.lL, 0.2, 0, -1.2 * hop, 1.2); }
    else if (m < 11) { arm(d.aL, 2.6, 0.3); arm(d.aR, -0.8, -0.5); leg(d.lL, 0.3, 0, -1.5 * hop, 0.8); B.rotation.z = 0.15 * s; B.position.y = d.by + hop * 0.1; }
    else if (m < 12) { arm(d.aL, 2.2, 0.8); arm(d.aR, -1.0, -0.6); B.rotation.y = (b - n) * TAU; B.position.y = d.by + hop * 0.2; }
    else if (m < 13) { arm(d.aL, 1.7 + Math.sin(w * 6) * 0.12, 0.7); arm(d.aR, -1.7 + Math.sin(w * 6) * 0.12, -0.7); squat(0.5); }
    else { arm(d.aL, 1.35, 1.35); d.aR.rotation.set(0.2, 0, -0.9); d.aR.userData.k.rotation.set(0, 0, 1.6); squat(0.9, 0.7); B.rotation.z = -0.18; H.rotation.z = Math.sin(w * 2) * 0.1; }
  } else if (id === 'tomb') { // wall-painting angles: freeze high and low, swap sides, press the palms, throw the arms wide
    const m = n % 16, prev = (n + 15) % 16, P = q => q < 1 ? [1.15, 0.9, -1.15, -0.9, 0.25, 0] : q < 5 ? [1.75, 1.35, -0.8, 1.0, 0.9, 1] : q < 6 ? [1.0, -0.6, -1.0, 0.6, 0.6, 0] : q < 10 ? [0.8, -1.0, -1.75, -1.35, 0.9, -1] : q < 14 ? [0.95, -2.15, -0.95, 2.15, q % 2 ? 1.25 : 0.95, 0] : [1.3, 0.35, -1.3, -0.35, 0.7, 0], a = P(prev), c = P(m), v = a.map((x, i) => lerp(x, c[i], f)), hold = m > 1 && m < 5 || m > 6 && m < 10; arm(d.aL, v[0], v[1]); arm(d.aR, v[2], v[3]); squat(v[4] + Math.sin(b * Math.PI * 2) * 0.05, v[5]); H.rotation.y = hold ? 0 : Math.sin(b * 3) * 0.2; H.position.x = hold ? Math.sin(b * Math.PI * 2) * 0.09 : 0; B.rotation.z = -v[5] * 0.1;
  } else if (id === 'noodle') { const w = b * Math.PI; arm(d.aL, 1.5 + Math.sin(w) * 0.6, Math.sin(w - 1.1) * 0.9); arm(d.aR, -1.5 + Math.sin(w) * 0.6, Math.sin(w - 1.1) * 0.9); squat(0.35 + Math.abs(Math.sin(w)) * 0.3, Math.sin(w)); B.rotation.z = Math.sin(w) * 0.25; H.rotation.z = -Math.sin(w) * 0.4;
  } else if (id === 'chopper') { const w = b * Math.PI; arm(d.aL, 2.9, Math.sin(w * 4) * 0.5); arm(d.aR, -1.1, -1.7); d.aL.rotation.y = w * 3; B.rotation.y = n % 8 > 5 ? (b % 2) * Math.PI : Math.sin(w) * 0.5; B.position.y = d.by + Math.abs(Math.sin(w)) * 0.28; leg(d.lL, 0.2, 0, -Math.max(0, Math.sin(w)) * 1.2, 1); leg(d.lR, -0.2, 0, Math.min(0, Math.sin(w)) * 1.2, 1);
  } else if (id === 'stomp') { const w = b * Math.PI, s = Math.sin(w); leg(d.lL, 0.25, 0, -Math.max(0, s) * 1.7, Math.max(0, s) * 1.8); leg(d.lR, -0.25, 0, -Math.max(0, -s) * 1.7, Math.max(0, -s) * 1.8); arm(d.aL, 1.2 + Math.abs(s) * 0.7, -2.2); arm(d.aR, -1.2 - Math.abs(s) * 0.7, 2.2); H.position.z = Math.sin(w * 2) * 0.12; H.rotation.x = Math.sin(w * 2) * 0.25; B.rotation.z = s * 0.15;
  } else { const w = b * Math.PI * 2; squat(0.6 + Math.sin(w) * 0.25); arm(d.aL, 2.5 + Math.sin(w * 1.5) * 0.4, 0.4); arm(d.aR, -2.5 + Math.sin(w * 1.5) * 0.4, -0.4); B.rotation.y = Math.sin(w * 0.5) * 0.9; B.rotation.z = Math.sin(w) * 0.12; H.rotation.y = -Math.sin(w * 0.5) * 0.9; }
}
function danceFloor(lead, team) { // the nearest level, sunny ground with sky behind it: nobody can see a dance at the bottom of a crater
  const s = state, sunYaw = Math.atan2(sun.position.x, sun.position.z), up = sun.position.y / Math.hypot(sun.position.x, sun.position.z), H = (x, z) => terrain.solid(x, z) ? terrain.height(x, z) : -20; let best = null;
  for (let i = 0; i < 260; i++) {
    const a = i * 2.4, r = i ? 2 + i * 0.27 : 0, x = lead.pos.x + Math.sin(a) * r, z = lead.pos.z + Math.cos(a) * r; let base = r * 0.05, ok = true; const y = H(x, z);
    for (let k = 0; k < 8 && ok; k++) for (const d of [3, 6]) { const X = x + Math.sin(k * 0.785) * d, Z = z + Math.cos(k * 0.785) * d; if (terrain.thick(X, Z) < 2) { ok = false; break; } base += Math.abs(H(X, Z) - y) * 0.12; } if (!ok || terrain.thick(x, z) < 3) continue;
    for (const b of s.crates) if (!b.dead) base += Math.max(0, 13 - Math.hypot(b.pos.x - x, b.pos.z - z)) * 1.2; for (const o of s.tanks) if (o !== lead && terrain.solid(o.pos.x, o.pos.z)) base += Math.max(0, 9 - Math.hypot(o.pos.x - x, o.pos.z - z));
    for (let d = 4; d < 44; d += 4) if (H(x + Math.sin(sunYaw) * d, z + Math.cos(sunYaw) * d) > y + 2 + d * up) { base += 5; break; }
    if (best && base > best.v) continue;
    for (let k = 0; k < 16; k++) { const w = k / 16 * TAU; let v = base + (1 - Math.cos(w - sunYaw)) * 1.2; for (const d of [4, 7, 10, 13, 16]) v += Math.max(0, H(x + Math.sin(w) * d, z + Math.cos(w) * d) - y - 0.6) * 1.5; for (const d of [6, 10, 15, 22, 30, 40]) v += Math.max(0, (H(x - Math.sin(w) * d, z - Math.cos(w) * d) - y - 2) / d) * 6; if (!best || v < best.v) best = { v, yaw: w, p: V3(x, y, z) }; }
  }
  if (!best) { const p = lead.pos.clone(); for (let k = 0.95; k > 0 && !terrain.solid(p.x, p.z); k -= 0.05) { p.x = lead.pos.x * k; p.z = lead.pos.z * k; } p.y = H(p.x, p.z); best = { p, yaw: lead.hull }; } return best;
}
function startParty(team) { // the best winner dances on their own tank, the rest of the team on the ground in front of it
  const s = state, W = s.tanks.filter(t => t.team === team); if (!W.length) return; const lead = W.find(t => t.alive && t.human) || W.find(t => t.alive) || W[0], onTank = lead.alive;
  const { p: c, yaw } = danceFloor(lead, W); if (onTank) { lead.pos.copy(c); lead.vy = 0; lead.top = undefined; lead.kv.set(0, 0, 0); lead.hull = lead.yaw = yaw; lead.pitch = 0.05; }
  const q = s.party = { c, yaw, onTank, d: [lead, ...W.filter(t => t !== lead)].slice(0, 4), t: 0, boom: 0.6 }; for (const t of q.d) { dropProp(t.esc); t.esc = null; t.drv.g.visible = true; t.drv.g.scale.setScalar(1.3); world.add(t.drv.g); }
}
function firework(q) { // a burst in the sky behind the dancers
  const a = q.yaw + Math.PI + vr(-0.75, 0.75), r = vr(20, 34), x = q.c.x + Math.sin(a) * r, y = q.c.y + vr(9, 19), z = q.c.z + Math.cos(a) * r, c = choose([[1, 0.3, 0.25], [0.3, 0.7, 1], [1, 0.8, 0.3], [0.4, 1, 0.45], [0.8, 0.4, 1]]);
  for (let i = 0; i < 90; i++) { const u = vr(-1, 1), b = vr(0, TAU), k = Math.sqrt(1 - u * u), v = vr(7, 9); fx.fire.add(x, y, z, Math.cos(b) * k * v, u * v, Math.sin(b) * k * v, vr(1.1, 1.9), 0.55, 0.12, c, 1, 2.5, 0.8); } Mix.play("dirt",.23,vr(1.2,1.7));
}


function stuntCrown(){
  return stuntProp('crown',g=>{
    const gold=new THREE.MeshBasicMaterial({color:0xffba12,side:THREE.DoubleSide}),
      glint=new THREE.MeshBasicMaterial({color:0xffef75}),rim=new THREE.MeshBasicMaterial({color:0x301b20});
    add(g,cyl(.385,.36,.15,18),rim,0,.06,0);
    add(g,cyl(.398,.37,.09,18),gold,0,.071,0);
    const pts=[];
    for(let i=0;i<9;i++){
      const a=i*TAU/9,b=a-Math.PI/9,c=a+Math.PI/9,h=i%3?.38:.47;
      pts.push(.38*Math.sin(b),.105,.38*Math.cos(b),.49*Math.sin(a),h,.49*Math.cos(a),.38*Math.sin(c),.105,.38*Math.cos(c));
      add(g,ball(.047,7),glint,.49*Math.sin(a),h,.49*Math.cos(a));
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    add(g,geo,gold,0,0,0);
    add(g,ball(.098,8),rim,0,.11,.39);
    add(g,ball(.077,8),new THREE.MeshBasicMaterial({color:0xff3426}),0,.11,.417);
  });
}
// Sixteen beats: shuffle, mirror kicks, two dabs, wind-up and flying star.
function showboat(d,u,mirror){
  const b=u/BEAT,w=b*Math.PI,s=Math.sin(w),bounce=s*s,B=d.body,H=d.head;
  poseDriver(d,'idle',u);
  const limb=(o,x,z,kx,kz=0)=>{o.rotation.set(x,0,z);o.userData.k.rotation.set(kx,0,kz);};
  B.position.x=.17*s;B.position.y=d.by-.1+.17*bounce;
  B.rotation.z=-s*.18;H.rotation.x=.15*Math.cos(2*w);H.rotation.z=.14*s;
  for(const sign of [1,-1]){
    const L=sign>0?d.lL:d.lR,A=sign>0?d.aL:d.aR,lift=Math.max(0,sign*s);
    limb(L,-.24-.6*lift,sign*(.24+.32*lift),.48+.38*lift);
    limb(A,-.36,sign*(.84+.6*sign*s),-1.42);
    if(b>=4&&b<8){
      limb(L,-.18-1.6*lift,sign*.26,.4+.5*Math.sin(Math.PI*lift)-.37*lift);
      limb(A,-.45,sign*(2.45-.95*lift),-.31,-sign*.43);
    }
    if(b>=8&&b<12){
      const side=(b<10?1:-1)*mirror;
      const dab=smooth(0,.35,b%2)*(1-smooth(1.47,2,b%2));
      B.rotation.z=-side*.43*dab; B.position.x=.24*side*dab;
      H.rotation.x=.58*dab;H.rotation.y=-.43*side*dab;
      limb(L,-.28,sign*.62,.58,-sign*.56);
      if(sign===side)limb(A,-.2,sign*(.6+1.94*dab),-.15);
      else limb(A,-.35-1.22*dab,sign*.3,-1.05,-sign*1.65*dab);
    }
    if(b>=12){
      const load=smooth(12,13.3,b)*(1-smooth(13.3,14,b)),
        jump=clamp((b-13.45)/1.63,0,1),high=4*jump*(1-jump),
        land=Math.sin(Math.PI*clamp((b-15.06)/.76,0,1));
      B.position.y=d.by-.24*load+1.07*high-.19*land;B.position.x=0;
      B.rotation.y=mirror*TAU*smooth(12,13.61,b);B.rotation.z=.12*high;
      limb(A,.67*load,sign*(.28+2.07*high+1.07*smooth(15,16,b)),-.25);
      limb(L,-.63*load,sign*(.16+.96*high+.52*land),1.24*load+.28*high+.78*land);
    }
  }
}
function danceTrack(d,u,dt,i){
  const parts=d.track||(d.track=[d.body,d.head,d.aL,d.aR,d.lL,d.lR,...[d.aL,d.aR,d.lL,d.lR].map(o=>o.userData.k)].map(o=>({o,old:new THREE.Quaternion()})));
  const last=d.lastPos||(d.lastPos=V3());last.copy(d.body.position);
  for(const {o,old} of parts)old.copy(o.quaternion);
  d.head.position.z=0;
  d.lL.userData.k.rotation.z=d.lR.userData.k.rotation.z=0;
  const n=Math.floor(u/8)%(DANCES.length+1);
  if(!n)showboat(d,u%8,i%2?-1:1);
  else poseDance(d,DANCES[n-1],u%8);
  const keep=Math.exp(-21*dt);
  for(const {o,old} of parts)o.quaternion.slerp(old,keep);
  d.body.position.lerp(last,keep);
}
function stepParty(dt) {
  const q=state.party;if(!q)return;
  q.t+=dt;
  const lead=q.d[0],side=V3(Math.cos(q.yaw),0,-Math.sin(q.yaw)),n=q.d.length;
  if((q.boom-=dt)<=0){firework(q);q.boom=vr(.47,.86);}
  if(q.onTank)poseTank(lead,dt);
  q.d.forEach((t,i)=>{
    const d=t.drv,u=Math.max(0,q.t-.064*i);
    let p;
    if(!i&&q.onTank){
      lead.model.root.updateMatrixWorld(true);
      p=lead.model.turret.localToWorld(V3(0,lead.model.hatch.y+.14,lead.model.hatch.z));
    }else{
      const k=q.onTank?(n===4?[0,3.21,-3.21,0][i]:i===1?2.95:-2.95):(i-(n-1)/2)*2.65;
      p=q.c.clone().addScaledVector(side,k);
      if(q.onTank)p.addScaledVector(dirOf(q.yaw),i===3?3.48:1.04);
      p.y=terrain.solid(p.x,p.z)?terrain.height(p.x,p.z):q.c.y;
    }
    d.g.position.copy(p); d.g.rotation.set(0,q.yaw,0);
    danceTrack(d,u,dt,i);
    if(!i){
      if(!q.crown){q.crown=stuntCrown();d.head.add(q.crown);}
      const crown=q.crown,slip=smooth(1.75,2,u)*(1-smooth(2.23,2.52,u));
      crown.scale.setScalar(.001+smooth(.31,.67,u));
      crown.position.set(0,d.head.userData.top-.14+1.6*(1-smooth(.3,.72,u))+.06*Math.sin(u*12)-.33*slip,.09+.22*slip);
      crown.rotation.set(.16+.48*slip,0,-.17+.08*Math.sin(u*8));
      if(slip)d.eyes.scale.y=1-.93*slip;
    }
    const phase=u%56;
    for(const beat of [.74,4.24,5.24,7.02,7.55]){
      if(phase>=beat&&phase-dt<beat){
        const big=beat===7.02;
        Ink.hit(big?'hooray':'jig',p.clone().add(V3(0,big?1.7:beat===.74?2.22:.12,0)),big?2.7:1.5);
      }
    }
  });
}

