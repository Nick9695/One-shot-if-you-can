'use strict';
// Phones and tablets: thumb pads, a power slider, camera buttons and lighter graphics. The pads press the
// same keys a keyboard does, so the rules never need to know which one is in use.
const TOUCH = params.get('touch') === '1' || (params.get('touch') !== '0' && matchMedia('(pointer: coarse)').matches);
const LITE = TOUCH && !CHEAP; // fewer blades of grass, softer shadows
const padEl = document.getElementById('pad'), held = new Map(); // pointer id -> key
const PIC = { up: 'M12 5 20 17H4z', down: 'M12 19 4 7h16z', left: 'M5 12 17 4v16z', right: 'M19 12 7 4v16z' };
const pic = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`, line = d => `<svg class="ln" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const cross = (id, name, k) => `<div class="cross" id="${id}"><span>${name}</span>${[['up', k[0], 'up'], ['left', k[1], 'left'], ['down', k[2], 'down'], ['right', k[3], 'right']].map(([c, code, w]) => `<button class="${c}" data-k="${code}" aria-label="${name} ${w}">${pic(PIC[c])}</button>`).join('')}</div>`;
padEl.innerHTML = cross('pl', 'Aim', ['KeyW', 'KeyA', 'KeyS', 'KeyD']) + cross('pr', 'Drive', ['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']) + `<button class="go" id="pf">Fire</button>
  <div id="pm"><div><b id="pn"></b><span id="ps"></span></div><label><span>Power</span><input id="pp" type="range" min="10" max="100" step="0.5" aria-label="Power"><b id="pv"></b></label></div>
  <div id="pc">${[['KeyC', 'Look at the target', line('M12 3v5M12 16v5M3 12h5M16 12h5M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z')], ['KeyB', 'See the whole island', line('M3 9l9-5 9 5-9 5zM5 13l7 7 7-7')], ['KeyV', 'Back to your tank', line('M8 5 3 10l5 5M3 10h11a6 6 0 0 1 0 11h-3')], ['KeyF', 'Look at the flags', line('M6 21V4h12l-3 4 3 4H6')], ['KeyP', 'Pause', line('M8 5v14M16 5v14')]].map(([k, n, i]) => `<button data-tap="${k}" aria-label="${n}">${i}</button>`).join('')}</div>`;
const $p = Object.fromEntries(['pl', 'pr', 'pf', 'pm', 'pn', 'ps', 'pp', 'pv', 'pc'].map(id => [id, document.getElementById(id)])), flagBtn = padEl.querySelector('[data-tap=KeyF]');
let padMode = '', sliding = false;
function letGo(id) { const h = held.get(id); if (!h) return; held.delete(id); h.b.classList.remove('dn'); if (![...held.values()].some(o => o.k === h.k)) down.delete(h.k); if (![...held.values()].some(o => o.k.startsWith('Key'))) down.delete('ShiftLeft'); }
padEl.addEventListener('pointerdown', e => {
  const b = e.target.closest('button'); if (!b) return; e.preventDefault(); if (b.dataset.tap) { hit.add(b.dataset.tap); sfx.click(); } if (!b.dataset.k) return;
  const k = b.dataset.k; held.set(e.pointerId, { k, b }); down.add(k); b.classList.add('dn'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* the finger already left */ }
  if (padMode === 'aim' && k.startsWith('Key')) { down.add('ShiftLeft'); setTimeout(() => down.delete('ShiftLeft'), 380); } // a tap nudges, a hold sweeps
});
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) padEl.addEventListener(n, e => letGo(e.pointerId));
$p.pf.addEventListener('click', () => act.fire());
$p.pp.addEventListener('input', () => { if (state.phase === 'aim' && cur().human) cur().power = +$p.pp.value; });
$p.pp.addEventListener('pointerdown', () => { sliding = true; }); for (const n of ['pointerup', 'pointercancel', 'change']) $p.pp.addEventListener(n, () => { sliding = false; });
document.addEventListener('contextmenu', e => { if (TOUCH) e.preventDefault(); });
const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const canSkip = () => scene === 'play' && ((state.phase === 'drop' && !state.crates.some(q => q.stage === 'fall')) || (state.cine && state.cine.s > 1.2));
const sideways = () => TOUCH && document.body.classList.contains('phone') && innerHeight > innerWidth && scene === 'play'; // held upright mid-match: wait
function drawPad() { // once a frame: show what this moment needs
  if (!TOUCH) return; const s = state, playing = scene === 'play', t = playing && s.turn >= 0 ? cur() : null, falling = playing && s.phase === 'drop' && s.crates.some(q => q.t.human && q.stage === 'fall'), m = !playing ? '' : falling ? (s.tanks.filter(q => q.human).length > 1 ? 'two' : 'steer') : s.phase === 'aim' && t.human && !t.chute ? 'aim' : 'watch';
  if (m !== padMode) { for (const id of [...held.keys()]) letGo(id); padMode = m; padEl.className = m; put($p.pl.firstChild, m === 'aim' ? 'Aim' : m === 'two' ? 'P1 steer' : 'Steer'); put($p.pr.firstChild, m === 'two' ? 'P2 steer' : 'Drive'); sliding = false; }
  document.body.classList.toggle('sideways', sideways()); flagBtn.hidden = !s.flags; if (m !== 'aim') return;
  const w = WEAPONS[t.slot]; put($p.pf, t.act === 'move' ? 'End move' : w.use ? 'Use' : w.self ? 'Raise' : 'Fire'); put($p.pn, w.name); put($p.ps, `Barrel ${Math.round(t.pitch * 57.3)}°, fuel ${Math.round(t.fuel)} m`); put($p.pv, String(Math.round(t.power))); if (!sliding) $p.pp.value = t.power; $p.pl.classList.toggle('off', t.act === 'move'); $p.pm.classList.toggle('off', t.act === 'move'); $p.pr.classList.toggle('off', t.fuel <= 0);
}
function goWide() { // Android can fill the screen and turn itself; iPhones ignore this and show the "turn me" note
  const d = document.documentElement; if (!TOUCH || !document.body.classList.contains('phone') || !d.requestFullscreen || document.fullscreenElement) return;
  d.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {});
}
function sizeClass() { document.body.classList.toggle('touch', TOUCH); document.body.classList.toggle('phone', Math.min(innerWidth, innerHeight) <= 540); }
addEventListener('resize', sizeClass); sizeClass();
document.addEventListener('visibilitychange', () => { down.clear(); for (const id of [...held.keys()]) letGo(id); if (audio) document.hidden ? audio.ac.suspend() : audio.ac.resume(); });
