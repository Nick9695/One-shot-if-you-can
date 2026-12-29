'use strict';
const Mix = (() => {
  const prefs = {music: 57, effects: 85};
  try {
    const saved = JSON.parse(localStorage.getItem('oneShotAudio'));
    if (saved) {
      for (const k in prefs) if (Number.isFinite(saved[k])) prefs[k] = Math.min(100, Math.max(0, saved[k]));
      muted = saved.muted === true;
    }
  } catch {}
  let master, score, lastScene;
  function refresh(save = false) {
    if (save) try {localStorage.setItem('oneShotAudio', JSON.stringify({...prefs, muted}));} catch {}
    if (!master) return;
    const t = audio.ac.currentTime;
    master.gain.setTargetAtTime(muted || document.hidden ? 0 : tune.volume, t, .018);
    audio.out.gain.setTargetAtTime(prefs.effects / 100, t, .018);
    score.gain.cancelScheduledValues(t);
    score.gain.setTargetAtTime(prefs.music / 100 * (lastScene === 'pause' ? .21 : lastScene === 'play' ? .43 : .72), t, .28);
  }
  function init() {
    const {ac, out} = audio, limit = ac.createDynamicsCompressor();
    master = ac.createGain(); score = ac.createGain();
    limit.threshold.value = -9; limit.ratio.value = 6; limit.knee.value = 6;
    master.gain.value = score.gain.value = 0;
    out.connect(master); score.connect(master); master.connect(limit).connect(ac.destination);
    refresh();
    decode(ac);
    const bytes = Uint8Array.from(atob(TANK_SCORE), c => c.charCodeAt(0));
    ac.decodeAudioData(bytes.buffer).then(buffer => {
      const song = ac.createBufferSource();
      song.buffer = buffer; song.loop = true; song.connect(score); song.start();
    }).catch(() => {document.getElementById('musicStatus').textContent = 'Music unavailable on this device';});
  }
// Each cue is a cut of the shared foley reel. Delay and pitch are in seconds and ratios.
  let buffer, ready, previewBus, duckUntil=0, generation=0, fireBorn=-1, drove=-1, priorMatch;
  const live=new Set(), beds=new Map(), cooldown=new Map();
  function decode(ac){
    ready=ac.decodeAudioData(Uint8Array.from(atob(FOLEY),x=>x.charCodeAt(0)).buffer).then(b=>buffer=b);
    ready.catch(()=>{document.getElementById('musicStatus').textContent='Effects unavailable on this device';});
  }
  function dip(delay=0){
    if(!audio||!score||muted||!prefs.effects)return;
    const t=audio.ac.currentTime+delay;
    if(t<duckUntil-.07)return;
    const g=score.gain,base=prefs.music/100*(lastScene==='play'?.43:.72);
    g.cancelScheduledValues(t);g.setTargetAtTime(base*.42,t,.042);
    g.setTargetAtTime(base,t+.38,.25);duckUntil=t+.32;
  }
  function locate(p){
    if(!p||!cam)return [1,0];
    const x=p.x-cam.position.x,y=p.y-cam.position.y,z=p.z-cam.position.z,r=Math.hypot(x,y,z),m=cam.matrixWorld.elements;
    return [Math.max(.42,Math.min(1,37/(r+5))),Math.max(-.76,Math.min(.76,(x*m[0]+y*m[1]+z*m[2])/Math.max(14,r)))];
  }
  function play(name,volume=1,pitch=1,delay=0,pan=0,bus=null,loop=false){
    if(!audio||!buffer||muted||!prefs.effects||document.hidden||live.size>36)return;
    const {ac,out}=audio,[offset,len]=CUES[name],at=ac.currentTime+delay;
    const node=ac.createBufferSource(), gain=ac.createGain();
    node.buffer=buffer;
    node.playbackRate.value=pitch*(loop?1:.977+Math.random()*.046);
    node.connect(gain);gain.gain.value=volume;
    let stereo;
    if(ac.createStereoPanner && (pan||loop)){
      stereo=ac.createStereoPanner();stereo.pan.value=Math.max(-1,Math.min(1,pan));
      gain.connect(stereo).connect(bus||out);
    }else gain.connect(bus||out);
    const rec={node,gain,stereo,bus};
    live.add(rec);
    node.onended=()=>{live.delete(rec);node.disconnect();gain.disconnect();stereo?.disconnect()};
    if(loop){
      node.loop=true;node.loopStart=offset;node.loopEnd=offset+len;
      node.start(at,offset);
    }else node.start(at,offset,len);
    return rec;
  }
  function cue(p,delay=0,bus=null){
    const [gain,pan]=locate(p);
    return (n,v=1,speed=1,d=0,side=0)=>play(n,v*gain,speed,d+delay,pan+side,bus);
  }
  const launcher={
    thumper:'cannon',trident:'field',mole:'gun',rampart:'tube',palisade:'tube',ember:'tube',pebble:'gun',caller:'field',drum:'gun',lode:'field',regret:'cannon',pin:'tube',march:'gun',mail:'tube',toot:'field',piano:'tube',plug:'field',cold:'gun',hop:'tube',ruler:'cannon',hive:'tube',grumble:'gun',thief:'field',trap:'tube',popper:'tube',dog:'tube',jar:'tube'
  };
  function launch(w,p,bus){
    const a=cue(p,0,bus);
    if(w==='tea'){a('cup',1.14);return;}
    if(w==='umbrella'){a('slide',.66,1.22);a('ratchet',.64,1.2,.09);a('plate',.38,1.08,.38);return;}
    const heavy=w==='regret'||w==='grumble';
    a(launcher[w],bus?.52:.87,heavy?.76:w==='ruler'?1.2:1);
    a('slide',.26,heavy?.82:1.04,.04);
    if(w==='toot'){a('gun',.48,1.1,.048,-.4);a('gun',.49,.94,.096,.4);}
    if(w==='ruler')a('fly',.68,1.34,.04);
    if(w==='lode'||w==='caller')a('snap',.27,1.23,.08);
    if(w==='ember'||w==='hive')a('canvas',.32,1.16,.06);
    if(w==='regret')a('drum',.49,.79);
    if(w==='thief'||w==='dog')a('pin',.43,1.25,.12);
    if(!bus)dip();
  }
  function strike(p,delay=0,bus=null,idx=0){
    const a=cue(p,delay,bus);
    a('arc',.40,1.32+idx*.085);
    a('thunder',idx===0?1.04:.56,idx===0?.97:1.06+idx*.075,.028);
    if(!bus)dip();
  }
  // The live hooks for secondary effects are invoked by the simulation, never by wall-clock timers.
  function hit(w,p,sub=false,stage=0,delay=0,bus=null){
    const a=cue(p,delay,bus);
    if(!bus)dip();
    switch(w){
      case 'thumper': a('dirt',1);a('stones',.58,.95,.085);break;
      case 'trident': a('dirt',.42,1.32);a('grit',.31,1.13,.08);break;
      case 'mole':
        if(stage){a('blast',.97,.78);a('quake',.42,1.34,.062)}
        else{a('dirt',.52,1.21);a('roll',.47,1.82,.032)}break;
      case 'rampart': a('quake',.89,1.35);a('stones',.6,.93,.19);break;
      case 'palisade': for(let i=0;i<4;i++)a('dirt',.57,.79+i*.12,i*.131,-.48+i*.32);a('roll',.52,1.5,.1);break;
      case 'ember':
        a('sack',1.18,.92);a('sand',.58,1.22);a('ignition',.94,1,.194);
        a('flame',.32,.81,.38,-.55);a('flame',.3,1.14,.55,.55);
        if(!bus)fireBorn=audio.ac.currentTime;
        break;
      case 'pebble': a('stones',.68,1.27+stage*.18);a('dirt',.73-stage*.11,1.07+stage*.18);if(stage<2)a('fly',.26,1.76,.04);break;
      case 'caller': a('pin',.57);a('snap',.42,.74,.1);break;
      case 'drum': a('drum',1.21,.86);a('fly',.58,.67,.06);a('dirt',.32,.82);break;
      case 'lode': a('plate',.83,.8);a('arc',.51,.91,.04);a('bolts',.63,1.25,.14);break;
      case 'regret': a('blast',1.08,.84);a('cannon',.88,.75,.026);a('quake',.7,.81,.19);a('stones',.54,.9,.42);break;
      case 'pin': if(stage){a('dirt',.92);a('box',.54,.8)}else a('box',.69,1.17);break;
      case 'march': a('dirt',.56,1.24);a('drum',.41,1.28);break;
      case 'mail': if(sub){const scale=1+Math.random()*.38;a('box',.52,scale);a('sack',.51,scale+.13);a('grit',.31,scale,.05)}else a('canvas',.83,.88);break;
      case 'toot': a('gun',.4,1.34);a('stones',.34,1.42,.076);break;
      case 'piano': if(sub){a('piano',1.23);a('box',.48,.89,.02)}else a('pin',.57,.88);break;
      case 'plug': a('drain',.68,1.22);a('gust',.18,2.4);break;
      case 'cold': a('ice',1.2,.88);a('glass',.54,1.35,.105,.38);a('glass',.43,1.14,.23,-.27);break;
      case 'hop': a('fly',.83,.79);a('sand',.78,.89,.28);a('slide',.42,1.1,.31);break;
      case 'ruler': a('plate',.63,1.49);a('dirt',.74,1.47,.014);a('bolts',.42,1.35,.067);break;
      case 'hive': a('box',.75,1.28);a('bees',.54,1,.116);break;
      case 'grumble': a('quake',1.06,.81);a('roll',.47,.78,.2);a('stones',.43,.93,.52);break;
      case 'thief': a('plate',.49,1.26);a('bolts',.93,1.15,.04);break;
      case 'trap': a('gate',.97,1.3);a('stones',.74,.81,.25);a('sand',.52,.62,.65);break;
      case 'popper': if(sub){a('pin',.47,1.35);a('sand',.42,1.84)}else{a('tube',.82,1.52);a('canvas',.63,1.45,.04)}break;
      case 'dog': a('sand',.8,.93);a('ratchet',.73,1.13,.07);break;
      case 'jar': a('glass',1.02,.92);a('ice',.58,1.31,.04);a('gust',.68,1.28,.12);break;
    }
  }

  function stopPreview(){
    generation++;
    if(!previewBus || !audio)return;
    const t=audio.ac.currentTime;
    previewBus.gain.setTargetAtTime(0,t,.01);
    for(const rec of live)if(rec.bus===previewBus){rec.node.stop(t+.04);live.delete(rec)}
    previewBus=null;
  }
  async function audition(w){
    stopPreview();
    if(!ready||muted||!prefs.effects)return;
    const ticket=generation;
    try{await ready;}catch{return;}
    if(ticket!==generation)return;
    const bus=previewBus=audio.ac.createGain();
    bus.connect(audio.out);
    launch(w,null,bus);dip();
    if(!launcher[w])return;
    const impact=.72;
    const a=cue(null,impact,bus);
    if(w==='trident')play('bolts',.64,1.43,.34,0,bus);
    if(w==='march'||w==='trident'||w==='toot'){
      const [n,d]=w==='march'?[6,.24]:w==='trident'?[5,.084]:[3,.072];
      for(let i=0;i<n;i++)hit(w,null,true,0,impact+d*i,bus);
      return;
    }
    hit(w,null,false,0,impact,bus);
    if(w==='caller')for(let i=0;i<3;i++)strike(null,impact+.6+.45*i,bus,i);
    if(w==='mole')hit(w,null,false,1,impact+.42,bus);
    if(w==='pin'){a('roll',.72,1.3);hit(w,null,false,1,impact+1.68,bus);}
    if(w==='piano'){a('fly',.5,.69,.66);hit(w,null,true,0,impact+1.34,bus);}
    if(w==='dog'){a('pin',.95,.87,1.2);a('dirt',.95,.94,1.86)}
    if(w==='plug')a('dirt',.9,1.28,1.5);
    if(w==='thief')a('ratchet',.64,.92,.44);
    if(w==='pebble'){hit(w,null,false,1,impact+.48,bus);hit(w,null,false,2,impact+.82,bus)}
    if(w==='mail'||w==='popper')for(let i=0;i<(w==='mail'?7:8);i++)hit(w,null,true,0,impact+(w==='mail'?.69+i*.22:.41+i*.067),bus);
  }
  function bed(key,vol,rate=1,pan=0){
    let r=beds.get(key);
    if(vol<.001 || muted || !prefs.effects || document.hidden){
      if(r){const t=audio.ac.currentTime;r.gain.gain.setTargetAtTime(0,t,.052);r.node.stop(t+.25);beds.delete(key)}
      return;
    }
    if(!r){
      r=play(key,0,rate,0,pan,null,true);if(!r)return;
      beds.set(key,r);
    }
    const now=audio.ac.currentTime;
    r.gain.gain.setTargetAtTime(vol,now,.095);
    r.stereo?.pan.setTargetAtTime(pan,now,.1);
    r.node.playbackRate.setTargetAtTime(rate,now,.13);
  }
  let nextUpdate=0;
  function tick(){
    if(!audio||!buffer)return;
    const t=audio.ac.currentTime;
    if(t<nextUpdate)return;
    nextUpdate=t+.08;
    if(priorMatch!==state){priorMatch=state;fireBorn=drove=-1}
    const ingame=scene==='play'&&!sideways(),W=WX[state.wx];
    const roller=ingame&&state.shells.find(s=>s.roll>0);
    bed('roll',roller?.41:0,roller?Math.min(1.38,.67+roller.v.length()*.038):1,roller?locate(roller.p)[1]:0);
    bed('engine',ingame&&t-drove<.16?.37:0);
    bed('rain',ingame&&(W?.fall==='rain'||W?.fall==='hail')?.138:0);
    const tw=ingame&&state.twister;
    bed('gust',tw?Math.min(.26,7/(12+Math.hypot(cam.position.x-tw.x,cam.position.z-tw.z))):0);
    let closest=Infinity,pan=0;
    if(ingame)for(const f of state.fires){
      const d=Math.hypot(f.x-cam.position.x,f.z-cam.position.z);
      if(d<closest){closest=d;pan=locate({x:f.x,y:cam.position.y,z:f.z})[1]}
    }
    bed('burn',t-fireBorn>.98?Math.max(0,1-closest/64)*.26:0,1,pan);
  }
  function resetMatch(){
    cooldown.clear();beds.clear();fireBorn=drove=-1;nextUpdate=0;duckUntil=0;
    if(!audio)return;
    const t=audio.ac.currentTime;
    for(const rec of live){
      rec.gain.gain.setTargetAtTime(0,t,.018); rec.node.stop(t+.075);
    }
    live.clear();
  }
  function sceneMix(s){
    if(lastScene!==s){
      lastScene=s;refresh();
      if(s!=='play')for(const k of beds.keys())bed(k,0);
    }
  }
  function impact(s){
    if(!audio)return;
    const key=s.w, t=audio.ac.currentTime;
    let delay=0;
    if(s.sub && key!=='piano'){
      // Separate a simultaneous cluster just enough to hear the individual fragments.
      delay=Math.max(0,(cooldown.get(key)||0)-t);
      if(delay>.19)return;
      cooldown.set(key,t+delay+.027);
    }
    hit(key,s.p,s.sub,s.bounce||s.dig||s.rolled||0,delay);
  }
  document.addEventListener('visibilitychange',()=>{refresh();if(document.hidden)stopPreview()});
  return {prefs,init,refresh,resetMatch,launch,impact,hit,strike,play,audition,stopPreview,scene:sceneMix,tick,
    moving(){if(audio)drove=audio.ac.currentTime},
    split(p){cue(p)('bolts',.81,1.42);cue(p)('fly',.5,1.31,.04)},
    effect(p,n,v,r,d){cue(p)(n,v,r,d)}
  };
})();
const sfx={
 click(){Mix.play('pin',.21,1.43)},
 boom(){Mix.play('blast',.77,.93);Mix.play('bolts',.5,.81,.21)},
 fire(){Mix.play('cannon',.83)},
 slam(){Mix.play('box',.85,.88);Mix.play('plate',.39,.68,.02)},
 doors(){Mix.play('gate',.89,1.22)},
 thunder(){Mix.play('thunder',.38,.76)},
 flag(){Mix.play('canvas',.59,1.3)},
 yelp(){Mix.play('fly',.45,1.29)},
 win(){Mix.play('canvas',.62);Mix.play('drum',.53,.85,.05)},
 clang(){Mix.play('plate',.54,1.06)}
};
