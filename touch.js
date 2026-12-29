'use strict';
// Independent analog sticks for aim, driving and steering the drop.
const TOUCH = params.get('touch') === '1' || (params.get('touch') !== '0' && matchMedia('(pointer: coarse)').matches);
const LITE = TOUCH && !CHEAP; // fewer blades of grass, softer shadows
const padEl = document.getElementById('pad');
const line = d => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const joystick=(id,label)=>`<div class="stick" role="group" aria-label="${label}" id="${id}"><span>${label}</span><div class="knob">${id==="pl"?line("M12 2v5M12 17v5M2 12h5M17 12h5M12 4a8 8 0 1 1 0 16a8 8 0 0 1 0-16M11 12h2").replace("ln","ln sight"):""}${line("M5 11l7-6 7 6M5 18l7-6 7 6").replace("ln","ln driveMark")}</div></div>`;
padEl.innerHTML = joystick("pl","Aim")+joystick("pr","Drive")+`<button class="go" id="pf">Fire</button>
  <div id="pm"><div><b id="pn"></b><span id="ps"></span></div><span id="effectText" aria-live="polite"></span><label><span>Power</span><input id="pp" type="range" min="10" max="100" step="0.5" aria-label="Power"><b id="pv"></b></label></div>
  <div id="pc">${[['KeyC', 'Look at the target', line('M12 3v5M12 16v5M3 12h5M16 12h5M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z')], ['KeyB', 'See the whole island', line('M3 9l9-5 9 5-9 5zM5 13l7 7 7-7')], ['KeyV', 'Back to your tank', line('M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 11h-3')], ['KeyF', 'Look at the flags', line('M6 21V4h12l-3 4 3 4H6')], ['KeyP', 'Pause', line('M8 5v14M16 5v14')]].map(([k, n, i]) => `<button data-tap="${k}" aria-label="${n}">${i}</button>`).join('')}</div>`;
const $p = Object.fromEntries(['pl', 'pr', 'pf', 'pm', 'pn', 'ps', 'pp', 'pv', 'pc'].map(id => [id, document.getElementById(id)])), flagBtn = padEl.querySelector('[data-tap=KeyF]');
let padMode = '', sliding = false;
const sticks = [$p.pl, $p.pr].map(el => ({
  el, knob:el.querySelector('.knob'), owner:null, x:0, y:0, cx:0, cy:0, radius:0
}));
function releaseStick(s) {
  const pointer = s.owner;
  s.owner = null;
  s.x = s.y = 0;
  s.el.classList.remove('dragging');
  s.knob.style.transform = '';
  if (pointer !== null && s.el.hasPointerCapture(pointer)) s.el.releasePointerCapture(pointer);
}
function releaseSticks(){
  for (const s of sticks) if(s.owner!==null)releaseStick(s);
  sliding=false;
}
function dragStick(s,e){
  if(e.pointerId!==s.owner)return;
  const dx=e.clientX-s.cx, dy=e.clientY-s.cy;
  const dist=Math.hypot(dx,dy), reach=Math.min(dist,s.radius);
  const x=dx/(dist||1), y=dy/(dist||1);
  s.knob.style.transform='translate3d('+(x*reach)+'px,'+(y*reach)+'px,0)';
  // A quiet center, a shallow fine-aim curve, and a narrow axis lock for straight motion.
  const amount=Math.max(0,(reach/s.radius-.115)/.885);
  const strength=s===sticks[0]&&padMode==='aim' ? amount*(.27+.73*amount) : amount;
  s.x=Math.abs(x)<.14 ? 0 : x*strength;
  s.y=Math.abs(y)<.14 ? 0 : -y*strength;
}
for(const s of sticks) {
  const el=s.el;
  el.addEventListener('pointerdown', e=>{
    if(s.owner!==null || e.button!==0 || el.classList.contains('off') || scene!=='play' || sideways())return;
    e.preventDefault();
    const rect=el.getBoundingClientRect();
    s.cx=rect.x+rect.width/2;s.cy=rect.y+rect.height/2;
    s.radius=Math.max(1,(rect.width-s.knob.offsetWidth)/2-3);
    try {el.setPointerCapture(e.pointerId)}catch{return}
    s.owner=e.pointerId;el.classList.add('dragging');dragStick(s,e);
  });
  el.addEventListener('pointermove', e=>dragStick(s,e));
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    el.addEventListener(name,e=>{if(e.pointerId===s.owner)releaseStick(s)});
  }
}
function stickAxis(index,key,phase){
  if(!TOUCH || !padMode || !phase.includes(padMode) || scene!=='play')return 0;
  const s=sticks[index];
  return s?.owner!=null?s[key]:0;
}
function enableStick(s,enabled){
  if(!enabled && s.owner!==null)releaseStick(s);
  s.el.classList.toggle('off',!enabled);
}
for(const name of ['blur','resize','pagehide','orientationchange'])addEventListener(name,releaseSticks);
// A secondary touch on Fire does not always produce a click while another thumb is aiming.
$p.pf.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch' && !e.isPrimary && padMode==='aim' && scene==='play'){
    e.preventDefault();
    act.fire();
  }
});
padEl.addEventListener('pointerdown',e=>{
  const button=e.target.closest('[data-tap]');
  if(!button)return;
  e.preventDefault();
  hit.add(button.dataset.tap);sfx.click();
});

$p.pf.addEventListener('click', () => act.fire());
$p.pp.addEventListener('input', () => { if (state.phase === 'aim' && cur().human) cur().power = +$p.pp.value; });
$p.pp.addEventListener('pointerdown', () => { sliding = true; }); for (const n of ['pointerup', 'pointercancel', 'change']) $p.pp.addEventListener(n, () => { sliding = false; });
document.addEventListener('contextmenu', e => { if (TOUCH) e.preventDefault(); });
const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const canSkip = () => scene === 'play' && ((state.phase === 'drop' && !state.crates.some(q => q.stage === 'fall')) || (state.cine && state.cine.s > 1.2));
const sideways = () => TOUCH && document.body.classList.contains('phone') && innerHeight > innerWidth && scene === 'play'; // held upright mid-match: wait
function drawPad() { // once a frame: show what this moment needs
  if (!TOUCH) return; const s = state, playing = scene === 'play', t = playing && s.turn >= 0 ? cur() : null, falling = playing && s.phase === 'drop' && s.crates.some(q => q.t.human && q.stage === 'fall'), m = !playing ? '' : falling ? (s.tanks.filter(q => q.human).length > 1 ? 'two' : 'steer') : s.phase === 'aim' && t.human && !t.chute ? 'aim' : 'watch';
  if (m !== padMode) { releaseSticks(); padMode = m; padEl.className = m; put($p.pl.firstChild, m === 'aim' ? 'Aim' : m === 'two' ? 'P1 steer' : 'Steer'); put($p.pr.firstChild, m === 'two' ? 'P2 steer' : 'Drive'); for(const s of sticks)s.el.setAttribute("aria-label",s.el.firstChild.textContent+" joystick"); sliding = false; }
  if(sideways())releaseSticks();
  document.body.classList.toggle('sideways', sideways()); flagBtn.hidden = !s.flags; if (m !== 'aim') return;
  const w = WEAPONS[t.slot]; put($p.pf, t.act === 'move' ? 'End move' : w.use ? 'Use' : w.self ? 'Raise' : 'Fire'); put($p.pn, w.name);put(document.getElementById("effectText"),w.line); put($p.ps, `Barrel ${Math.round(t.pitch * 57.3)}°, fuel ${Math.round(t.fuel)} m`); put($p.pv, String(Math.round(t.power))); if (!sliding) $p.pp.value = t.power; enableStick(sticks[0],t.act!=='move'); $p.pm.classList.toggle('off', t.act === 'move'); enableStick(sticks[1],t.fuel>0);
}
function goWide() { // Android can fill the screen and turn itself; iPhones ignore this and show the "turn me" note
  const d = document.documentElement; if (!TOUCH || !document.body.classList.contains('phone') || !d.requestFullscreen || document.fullscreenElement) return;
  d.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
}
function sizeClass() { document.body.classList.toggle('touch', TOUCH); document.body.classList.toggle('phone', Math.min(innerWidth, innerHeight) <= 540); }
addEventListener('resize', sizeClass); sizeClass();
document.addEventListener('visibilitychange', () => { down.clear(); releaseSticks(); if (audio) document.hidden ? audio.ac.suspend() : audio.ac.resume(); });
