'use strict';
// Interpolate visuals only. Never feed an interpolated pose back into hit tests or aiming.
const Motion = (() => {
  const pool = [];
  let count = 0, priorScene, priorState;
  function track(obj) {
    if (!obj || !obj.visible || !obj.isObject3D) return;
    let r = pool[count++];
    if(!r) pool.push(r = {p:V3(),q:new THREE.Quaternion(),now:V3(),rot:new THREE.Quaternion()});
    r.obj=obj; r.p.copy(obj.position);r.q.copy(obj.quaternion);
  }
  function capture() {
    count=0; priorScene=scene; priorState=state;
    track(cam);track(stageFig);track(plane);
    for(const t of state.tanks){
      track(t.model.root);track(t.model.gun);track(t.model.turret);track(t.drv?.g);track(t.esc?.g);
    }
    for(const c of state.crates)track(c.g);
    for(const s of state.shells)track(s.m);
    for(const d of state.debris)track(d.m);
    if(pool.length>count)pool.length=count;
  }
  function draw(alpha) {
    if(scene!==priorScene || state!==priorState || count===0)return drawFrame();
    for(let i=0;i<count;i++){
      const r=pool[i], o=r.obj;
      r.now.copy(o.position); r.rot.copy(o.quaternion);
      if(r.p.distanceToSquared(r.now)<36){
        o.position.lerp(r.p,1-alpha);o.quaternion.slerp(r.q,1-alpha);
      }
    }
    try{cam.updateMatrixWorld();drawFrame();}
    finally{
      for(let i=0;i<count;i++){
        const r=pool[i];r.obj.position.copy(r.now);r.obj.quaternion.copy(r.rot);
      }
      cam.updateMatrixWorld();
    }
  }
  return {capture,draw,reset(){count=0;priorState=null;pool.length=0;}};
})();
let last, acc=0, lastFrame=0, firstBoot=true, slow=0, fast=0;
window.viewScale=1;
function resetTiming(){
  last=clock.now();lastFrame=acc=slow=fast=0; Motion.reset();hit.clear();down.clear();
}
document.addEventListener('visibilitychange',resetTiming);
function frame(now) {
  requestAnimationFrame(frame);
  if(document.hidden || Lobby.active()){lastFrame=0;return;}
  if(!lastFrame){last=clock.now();acc=0;Motion.reset();}
  const gap = now-lastFrame;lastFrame=now;
  if(gap>0 && gap<150 && !CHEAP){
    slow=gap>22?slow+1:Math.max(0,slow-2);
    fast=gap<17.8?fast+1:Math.max(0,fast-8);
    if(slow>=26 || fast>=240){
      const target=Math.min(1,Math.max(LITE?.55:.6,viewScale+(slow>=26?-.1:.05)));
      if(Math.abs(viewScale-target)>.001){window.viewScale=target;resizeView();}
      slow=fast=0;
    }
  }
  const time=clock.now();
  acc=Math.min(5*STEP,acc+Math.max(0,time-last));last=time;
  if(sideways()){acc=0;Motion.reset();drawPad();return;}
  while(acc>=STEP){
    if(acc<2*STEP)Motion.capture();
    step();acc-=STEP;
  }
  Mix.scene(scene);Mix.tick();Motion.draw(acc/STEP);
}
function beginGame(){
  if(!firstBoot){resetTiming();return;}
  boot(params.get('scene')||'title');
  drawFrame();resetTiming();firstBoot=false;
  if(params.get('manual')!=='1')requestAnimationFrame(frame);
}
