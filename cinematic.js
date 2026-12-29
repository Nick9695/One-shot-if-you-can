'use strict';
function titleSequence(root) {
  const part=sel=>root.querySelector(sel);
  root.insertAdjacentHTML('afterbegin',
    '<div class="vista" aria-hidden="true"><div class="afterShot"></div><canvas width="1672" height="941"></canvas></div>'+
    '<div class="introCard" aria-hidden="true"><div class="signature"><div class="wing">★</div><strong>NICK-DEV STUDIOS</strong><small>PRESENTS</small></div></div>'+
    '<div class="introSkip"><button type="button" aria-label="Skip intro">Skip  ››</button></div>'+
    '<span class="tapAudio" hidden>Tap anywhere for sound</span>'+
    '<button id="replayIntro" hidden aria-label="Replay intro" title="Replay intro"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v6h6M4 10a8.3 8.3 0 1 1 1.2 7"/></svg></button>');
  const card=part('.introCard'),signature=part('.signature'),credit=part('.signature small'),main=part('#titleMain'),tag=part('#challenge'),replay=part('#replayIntro'),skip=part('.introSkip'),shot=part('.afterShot'),surface=part('.vista canvas'),ctx=surface.getContext('2d');
  const playButton=part('#playNow'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const impact=2270, launch=1650, done=impact+330;
  let raf=0,elapsed=0,stamp=0,first=true,running=false,shown=false;
  const u=(x,a,b)=>Math.max(0,Math.min(1,(x-a)/(b-a)));
  const out=q=>1-(1-q)**3;
  const shards=Array.from({length:53},(_,i)=>{
    const angle=Math.PI*(.04+.92*((i*.618034)%1)),speed=140+(i*197%340);
    return {vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.42+(i*31%100)*.009,size:2+i%6};
  });
  const prompt=part('.tapAudio');
  const point=t=>[886*(1-t)**3+3*627*t*(1-t)**2+3*605*t*t*(1-t)+753*t**3,
    297*(1-t)**3+3*143*t*(1-t)**2+3*316*t*t*(1-t)+516*t**3];
  function flight(t,trailOnly=false){
    const q=u(t,launch,impact),[x,y]=point(q),[px,py]=point(q-.04);
    ctx.save();ctx.lineCap='round';
    for(let i=0;i<60*q;i++){
      const a=i/60,b=Math.min(q,(i+1)/60);
      ctx.beginPath();ctx.moveTo(...point(a));ctx.lineTo(...point(b));
      ctx.strokeStyle='rgba(255,244,197,'+(.87-(q-a)*.53)+')';
      ctx.lineWidth=4+(q-a)*7+Math.sin(i*17)*2;ctx.stroke();
    }
    const flare=1-u(q,0,.24);
    if(flare>0){
      ctx.save();ctx.translate(886,297);ctx.scale(flare,flare);
      star(0,0,85,11,'#ffb328');star(0,0,59,9,'#fff9b7');ctx.restore();
    }
    if(trailOnly){ctx.restore();return;}
    ctx.translate(x,y);ctx.rotate(Math.atan2(y-py,x-px));
    ctx.beginPath();ctx.moveTo(-54,0);ctx.lineTo(-2,-9);ctx.lineTo(3,8);ctx.closePath();
    ctx.fillStyle='#ff8927';ctx.fill();
    ctx.beginPath();ctx.ellipse(0,0,15,8,0,0,Math.PI*2);ctx.strokeStyle='#5e260a';ctx.lineWidth=3;ctx.fillStyle='#ffd854';ctx.fill();ctx.stroke();
    ctx.fillStyle='#fffade';ctx.fillRect(-8,-5,13,3);ctx.restore();
  }
  function star(x,y,r,count,fill){
    ctx.beginPath();
    for(let i=0;i<2*count;i++){
      const a=Math.PI*i/count,sz=r*(i%2?.34:.76+.24*Math.cos(i*21));
      ctx.lineTo(x+Math.cos(a)*sz,y+Math.sin(a)*sz);
    }
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  }
  function burst(age){
    // Plate coordinates are stable across wide and portrait crops.
    ctx.save();
    const flash=1-u(age,0,.245);
    if(flash>0){
      const size=120+185*out(u(age,0,.175));
      const halo=ctx.createRadialGradient(753,512,0,753,512,size*1.35);
      halo.addColorStop(0,'#fffede');halo.addColorStop(.4,'#ffc347af');halo.addColorStop(1,'#ff711500');
      ctx.globalAlpha=flash;ctx.fillStyle=halo;ctx.fillRect(220,0,1080,941);
      star(753,510,size,17,'#ff9625');star(753,510,size*.8,13,'#fffbd8');
    }
    const ring=u(age,0,.48);
    if(ring<1){
      ctx.globalAlpha=(1-ring)*.85;ctx.strokeStyle='#fff7bd';ctx.lineWidth=7*(1-ring);
      ctx.beginPath();ctx.ellipse(753,518,42+294*out(ring),12+54*out(ring),-.055,0,Math.PI*2);ctx.stroke();
    }
    for(const a of shards){
      if(age>a.life)continue;
      const x=753+a.vx*age,y=516-a.vy*age+228*age*age;
      if(y>533)continue;
      ctx.save();ctx.globalAlpha=1-u(age,a.life*.65,a.life);ctx.translate(x,y);
      ctx.rotate(Math.atan2(-a.vy+456*age,a.vx));
      ctx.fillStyle=a.size>6?'#64342b':a.size<4?'#fff5b0':'#ffb11b';
      ctx.beginPath();ctx.moveTo(-a.size*(5-3*u(age,0,.58)),0);ctx.lineTo(0,-a.size*.61);
      ctx.lineTo(a.size,0);ctx.lineTo(-2,a.size*.61);ctx.fill();ctx.restore();
    }
    for(let i=0;i<20;i++){
      const f=age*.62-i*.097;
      if(f<=0||f>1)continue;
      ctx.globalAlpha=Math.sin(f*Math.PI)*(1-u(age,3.8,4.7));
      ctx.fillStyle=i%2?'#ffbf35':'#fff498';
      ctx.beginPath();ctx.arc(756+Math.sin(i*8)*68+32*f+Math.cos(f*9+i)*8,507-f*(100+i%7*17),2+i%3,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function controls(){
    running=false;root.classList.remove('introRunning');
    skip.hidden=true;prompt.hidden=true;replay.hidden=false;card.hidden=true;
    main.style.cssText=tag.style.cssText='';shot.style.opacity='1';
  }
  function end(){
    cancelAnimationFrame(raf);raf=0;controls();
    ctx.clearRect(0,0,1672,941);surface.hidden=true;
    playButton.style.cssText='';
  }
  function draw(time){
    const previous=elapsed;
    if(stamp)elapsed+=Math.min(72,time-stamp);
    stamp=time;
    const t=elapsed,dt=t-impact;
    prompt.hidden=!!audio||muted||t>launch;
    ctx.clearRect(0,0,1672,941);
    if(t<1350){
      const f=out(u(t,0,370)),wipe=u(t,1030,1340)**2;
      signature.style.opacity=f;signature.style.transform='translateY('+((1-f)*32)+'px) scale('+(.86+.14*f)+')';
      credit.style.opacity=out(u(t,315,565));
      card.style.clipPath='polygon(0 0,'+(123-wipe*124)+'% 0,'+(101-wipe*124)+'% 100%,0 100%)';
    }else card.hidden=true;
    if(t<done){
      const inTitle=out(u(t,1210,1670)), fall=u(t,1830,impact);
      const rebound=dt<0?0:Math.sin(dt*.032)*Math.exp(-dt/76);
      main.style.opacity=inTitle;
      main.style.transform='translateX('+(-440*(1-inTitle))+'px) rotate('+(-12*(1-inTitle))+'deg) translateY('+(rebound*8)+'px)';
      tag.style.opacity=u(fall,0,.24);
      tag.style.transform='translateY('+(-525*(1-fall*fall)-rebound*34)+'px) rotate('+(17*(1-fall))+'deg) scale('+(1+.52*(1-fall))+')';
      shot.style.opacity=out(u(dt,0,129));
      if(t>=launch&&dt<0)flight(t);
      if(dt>=0&&dt<129){ctx.globalAlpha=1-out(dt/129);flight(t,true);ctx.globalAlpha=1}
      if(previous<launch&&t>=launch)Mix.play('cannon',.7,1.08);
      if(previous<impact&&dt>=0){
        Mix.play('dirt',.93,.89);Mix.play('blast',.58,1.1,.035);Mix.play('stones',.39,1.11,.12);
      }
    }
    if(dt>=0)burst(dt/1000);
    if(t>=done&&running)controls();
    if(t>=done && t<done+330){
      const f=out(u(t,done,done+330));
      playButton.style.opacity=f;
      playButton.style.transform='translateY('+(18*(1-f))+'px)';
    }else if(t>=done+330 && playButton.style.opacity)playButton.style.cssText='';
    if(t>impact+4720){end();return}
    raf=requestAnimationFrame(draw);
  }
  function start(){
    end();shown=true;first=false;
    if(reduce.matches)return;
    elapsed=stamp=0;running=true;
    root.classList.add('introRunning');
    surface.hidden=false;skip.hidden=false;replay.hidden=true;card.hidden=false;card.style.clipPath='none';
    signature.style.opacity=main.style.opacity=tag.style.opacity=shot.style.opacity='0';
    raf=requestAnimationFrame(draw);
  }
  skip.querySelector('button').onclick=end;
  replay.onclick=()=>{startAudio();start()};
  addEventListener('keydown',e=>{if(running&&e.code==='Escape'){e.preventDefault();end()}});
  reduce.addEventListener?.('change',()=>{if(shown&&reduce.matches)end()});
  return {enter(){if(first)start();else end()},end};
}
