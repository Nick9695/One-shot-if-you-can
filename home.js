'use strict';
const Lobby = (() => {
  const section = document.createElement('section'), sheet = document.createElement('dialog');
  section.id='landing'; sheet.id='locker';
  const sound = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';
  // Hand-drawn block lettering, using the same silhouette for the keyline and offset shadow.
  section.innerHTML = '<div class="studio"><b>★</b> NICK-DEV STUDIOS</div>'+
    '<button id="mixOpen" aria-label="Sound settings">'+sound+'</button>'+
    '<div class="launch"><h1 aria-label="One Shot If You Can"><svg viewBox="0 0 460 338" aria-hidden="true">'+
    '<defs><linearGradient id="paper" x2="0" y2="100%"><stop stop-color="#fffef0"/><stop offset="1" stop-color="#ffe2a3"/></linearGradient>'+
    '<g id="letters" fill-rule="evenodd">'+
    '<path d="M74 8H146L164 25V115L147 132H74L57 115V25ZM93 38V102H128V38Z M177 8H214L250 72V8H284V132H248L211 68V132H177Z M298 8H389V38H334V55H381V83H334V102H390V132H298Z"/>'+
    '<path d="M40 143H113V175H54V188L101 203L115 218V257L98 274H18V241H78V228L30 213L17 198V160Z M127 143H165V190H194V143H232V274H194V224H165V274H127Z M263 143H333L350 160V257L333 274H263L246 257V160ZM282 175V242H314V175Z M359 143H450V177H423V274H386V177H359Z"/>'+
    '</g></defs><g id="titleMain"><g transform="translate(24 17) rotate(-5 222 140) skewX(-5) scale(.96 .94)" stroke-linejoin="round">'+
    '<use href="#letters" y="12" stroke="#09212c" stroke-width="15" fill="#09212c"/><use href="#letters" stroke="#09212c" stroke-width="15"/>'+
    '<use href="#letters" y="6" fill="#e45b24"/><use href="#letters" fill="url(#paper)"/>'+
    '<g fill="#ffb531" stroke="#09212c" stroke-width="5"><path d="M14 54L21 72L41 73L25 86L31 106L14 95L-3 106L2 86L-13 73L7 72Z" transform="translate(9 -1)"/><path d="M425 54L432 72L452 73L436 86L442 106L425 95L408 106L413 86L398 73L418 72Z"/></g></g>'+
    '</g><g id="challenge"><g transform="rotate(-5 230 290)"><path d="M83 267H394L376 327H65Z" fill="#ffb223" stroke="#09212c" stroke-width="8"/>'+
    '<text x="231" y="311" text-anchor="middle" fill="#09212c" font-family="Arial Black,Arial,sans-serif" font-weight="1000" font-size="41" letter-spacing="3" textLength="250" lengthAdjust="spacingAndGlyphs" stroke="#09212c" stroke-width="1.5">IF YOU CAN</text></g></g></svg></h1>'+
    '<button id="playNow"><span>▶</span> PLAY</button></div>';
  sheet.innerHTML = '<header><h2 id="sheetTitle"></h2><button aria-label="Close" id="shut">×</button></header>'+
    '<div id="mixPane"><p id="musicStatus"></p>'+Object.keys(Mix.prefs).map(k=>'<label>'+k+'<input type="range" min="0" max="100" id="gain-'+k+'"><output></output></label>').join('')+'<button id="masterBtn"></button></div>';
  sheet.setAttribute('aria-labelledby','sheetTitle');
  document.body.append(section,sheet);
  const sequence=titleSequence(section);
  const el=id=>document.getElementById(id);
  const active=()=>!section.hidden || sheet.open;
  const clear=()=>{hit.clear();down.clear();};
  let waiting=false;
  function sync() {
    el('masterBtn').textContent=muted?'Enable sound':'Mute all';
    el('mixOpen').classList.toggle('silent',muted);
    for(const k in Mix.prefs){
      const f=el('gain-'+k); f.value=Mix.prefs[k]; f.nextElementSibling.textContent=f.value+'%';
    }
  }
  function show() {
    sequence.end();clear();sync();
    el('sheetTitle').textContent='Sound settings';
    sheet.showModal(); sheet.scrollTop=0;
  }
  el('shut').onclick=()=>sheet.close();
  sheet.onclose=()=>{Mix.stopPreview();clear(); if(scene==='title'||scene==='pause')ui();};
  el('mixOpen').onclick=show;
  el('masterBtn').onclick=()=>{setMuted(!muted);sync();sfx.click();};
  for(const k in Mix.prefs){
    el('gain-'+k).oninput=e=>{startAudio(); Mix.prefs[k]=+e.target.value; setMuted(false); sync();};
  }
  el('gain-effects').onchange=()=>Mix.play("gun",.62);
  function hide(){sequence.end();clear();section.hidden=true;uiEl.inert=false;}
  function home(){clear();sync();uiEl.inert=true;section.hidden=false;Mix.scene('home');sequence.enter();}
  function play(){
    if(waiting)return; sequence.end();
    startAudio(); sfx.click(); waiting=true;
    const b=el('playNow'), label=b.innerHTML;
    b.textContent='LOADING…';
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      try{beginGame();hide();b.innerHTML=label;}
      catch(e){b.textContent='WebGL unavailable';console.error(e);}
      finally{waiting=false;}
    }));
  }
  el('playNow').onclick=play;
  addEventListener('keydown',e=>{
    if(!active())return;
    if(e.code==='KeyM'&&!e.repeat){startAudio();setMuted(!muted);sync();}
    if(!sheet.open && ['Space','Enter'].includes(e.code) && e.target.tagName!=='BUTTON'){
      e.preventDefault(); if(!e.repeat)play();
    }
  });
  return {active,home,hide,show};
})();
