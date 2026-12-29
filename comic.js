'use strict';
// A single hand-drawn atlas for the action layer. Every cell has its own
// silhouette. Only the lettering uses fonts, so no remote assets are needed.
function printAtlas(){
  const cell=LITE?144:224,canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  canvas.width=canvas.height=cell*8;
  const cells={},ink='#20182b',cream='#fff4bf',white='#ffffff',gold='#ffbc18',red='#ff481b',blue='#41caff';
  function tile(id,fn){
    const i=Object.keys(cells).length;
    if(i>=64)throw Error('Effect sheet overflow');
    cells[id]=[i%8/8,1-(1+(i>>3))/8];
    g.save();g.translate((i%8+.5)*cell,((i>>3)+.5)*cell);g.scale(cell/208,cell/208);
    g.beginPath();g.rect(-101,-101,202,202);g.clip();g.lineJoin='round';g.lineCap='round';fn();g.restore();
  }
  function draw(p,c,b=ink,l=7){
    const path=new Path2D(p);
    if(b){g.strokeStyle=b;g.lineWidth=l;g.stroke(path)}
    if(c){g.fillStyle=c;g.fill(path)}
  }
  function circle(x,y,r,c,b,l=6){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(c){g.fillStyle=c;g.fill()}
    if(b){g.strokeStyle=b;g.lineWidth=l;g.stroke()}
  }
  function dots(color){
    g.fillStyle=color;
    for(let i=0;i<17;i++)for(let j=0;j<14;j++){
      g.beginPath();g.arc(i*12-98+j%2*6,j*12-53,Math.min(4.4,.15+j*.38),0,Math.PI*2);g.fill();
    }
  }
  const flare=(n,r,h,spin=0)=>Array.from({length:2*n},(_,i)=>{
    const a=spin+Math.PI*i/n,k=(i%2?h:r)*(.86+.13*Math.cos(i*13.72));
    return (i?'L':'M')+Math.sin(a)*k+' '+Math.cos(a)*k;
  }).join('')+'Z';
  tile('plain',()=>{g.fillStyle=white;g.fillRect(-101,-101,202,202)});
  tile('flash',()=>{draw(flare(13,100,34),white,null);});
  tile('spark',()=>{draw('M0 -95Q5 -9 72 0Q5 6 0 95Q-6 7 -72 0Q-5 -8 0 -95Z',white,null)});
  tile('star',()=>{draw(flare(5,95,44,Math.PI),gold,ink,11);draw('M-51 -23L-18 -26L0 -66',null,cream,8)});
  tile('burst',()=>{g.lineJoin='miter';g.miterLimit=3;draw(flare(12,91,39,.2),red,ink,11);draw(flare(12,76,33,.2),gold,null);draw(flare(9,65,21),cream,null)});
  tile('dots',()=>{g.beginPath();g.arc(0,0,96,0,Math.PI*2);g.clip();dots(white)});
  for(const [id,bottom,top,rim] of [
    ['hot','#be221c','#ff6015','#ffbd20'],['fire','#fa5315','#ffb612','#ffef73'],
    ['ash','#39304a','#67546a','#ad7972'],['dust','#844025','#d1803b','#ffc768'],
    ['steam','#88b5cc','#e2f5ff',white],['magic','#732693','#de4eba','#ffc7f4']
  ])tile(id,()=>{
    const s='M-81 19Q-100 -14 -69 -38Q-66 -74 -31 -71Q3 -103 30 -69Q74 -78 75 -32Q110 -7 75 29Q75 67 35 68Q5 100 -29 74Q-80 80 -81 19Z';
    draw(s,bottom,ink,10);g.save();g.clip(new Path2D(s));dots('#240f284f');
    draw('M-92 26Q-78 3 -48 14Q-41 47 -7 36Q8 17 25 25Q49 52 79 5L99 -94L-94 -96Z',top,null);
    draw('M-74 -15Q-75 -49 -33 -52Q-11 -98 23 -56Q-4 -65 -21 -33Q-61 -46 -74 -15M18 -47Q60 -74 61 -26Q47 -50 18 -47',rim,null);g.restore();
  });
  const symbol=(name,...layers)=>tile(name,()=>layers.forEach(([p,c,b,l])=>draw(p,c,b,l)));
  symbol('flame',['M0 89Q-91 70 -53 -15L-35 22Q-24 0 -22 -23Q-19 -72 17 -96Q2 -58 33 -21L43 -44Q102 53 0 89Z',red,ink,9],
    ['M-7 81Q-57 71 -47 23L-26 44Q5 10 5 -51Q63 39 34 63Q23 77 -7 81',gold,null],
    ['M0 74Q-28 66 8 12Q37 58 0 74',cream,null]);
  symbol('shard',['M-28 77L-48 -20L-5 -94L44 -36L23 80L-5 94Z','#45caff',ink,9],['M-28 68L-39 -17L-6 -83L-13 3Z',white,null],['M-12 2L38 -33L15 69Z','#2664d3',null]);
  tile('snow',()=>{for(let i=0;i<6;i++){g.rotate(Math.PI/3);draw('M0 0V-81M-23 -60L0 -34L23 -60',null,'#1962bc',17);draw('M0 0V-81M-23 -60L0 -34L23 -60',null,white,8)}});
  symbol('stone',['M-70 -37L-17 -77L54 -52L80 6L23 74L-58 45Z','#82452c',ink,10],['M-64 -34L-18 -68L46 -48L12 -8Z','#ebb564',null],['M12 -8L46 -48L72 4L24 65Z','#532d2a',null]);
  symbol('bolt',['M6 -90L-63 13L-13 8L-35 92L68 -24L15 -18L50 -90Z','#ffde14',ink,11],['M20 -75L-42 1L-3 -5L-9 24L42 -15L4 -11Z',cream,null]);
  tile('target',()=>{circle(0,0,58,null,ink,19);circle(0,0,58,null,white,9);for(let i=0;i<4;i++){g.rotate(Math.PI/2);draw('M0 -92V-38',null,ink,16);draw('M0 -92V-38',null,red,9)}circle(0,0,11,red,ink,5)});
  symbol('note',['M-41 45V-52L55 -81V14C61 46 2 65 0 35Q-5 11 39 8V-42L-24 -22V52C-31 93 -84 84 -84 62Q-82 41 -41 45Z',cream,ink,12]);
  symbol('key',['M-23 -88H25V88H-23Z',white,ink,9],['M-20 -87H4V12H-20Z',ink,null]);
  symbol('envelope',['M-83 -54H83V51H-83Z','#ffe7a4',ink,10],['M-80 48L0 -16L80 48',cream,ink,5],['M-81 -50L0 14L81 -50Z',white,ink,9],['M35 -42H66V-17H35Z',red,null]);
  tile('bee',()=>{circle(-21,-37,28,'#ccf6ff',ink);circle(22,-45,28,white,ink);
    draw('M-59 8L-92 16L-52 27Z',ink);draw('M-68 20C-64 -48 67 -49 67 20C64 85 -62 79 -68 20Z',gold,ink,10);
    draw('M-42 -12Q-28 13 -40 47M-5 -19Q9 11 0 58',null,ink,16);circle(44,11,9,ink);draw('M23 -11L53 0',null,ink,7)});
  symbol('plus',['M-24 -73H24V-23H73V24H24V73H-24V24H-73V-23H-24Z','#6aff92',ink,10],['M-14 -59H8M-60 -12H-32',null,white,9]);
  symbol('shield',['M0 -86L68 -55Q64 48 0 85Q-66 48 -68 -55Z','#199eac',ink,10],['M0 -70L51 -44Q46 27 0 65Z','#8affec',null],['M-37 -2L-10 26L39 -28',null,white,14]);
  symbol('cup',['M26 -16C102 -49 91 47 28 38Z','#f1eee0',ink,9],['M-70 -19H43Q41 71 -14 70Q-65 67 -70 -19Z','#fffaed',ink,9],['M-67 -15Q-20 1 43 -15Q-16 -46 -67 -15Z','#a55020'],['M-38 -41Q-17 -51 -33 -76M-2 -42Q16 -54 0 -81',null,white,9]);
  tile('nut',()=>{draw(flare(3,87,87),'#8fabc2',ink,12);circle(0,0,32,ink,white,6);draw('M-56 -26L-8 -64L49 -31',null,white,9)});
  symbol('splinter',['M-32 84L-39 -74L-14 -53L14 -96L38 -74L22 63L4 41Z','#f1b056',ink,9],['M-19 62L-29 -48L-13 -21Z',cream,null]);
  symbol('arrow',['M-24 80V-6H-60L0 -85L60 -6H24V80Z',white,ink,10]);
  symbol('speed',['M-10 96L-22 -57L0 -97L22 -57L10 96Z',white,null]);
  symbol('petal',['M0 92Q-80 45 -44 -33L0 -91L44 -33Q76 40 0 92Z',white,ink,10]);
  symbol('zig',['M-66 -65H67L-23 42H63V71H-67L17 -38H-66Z',white,ink,11]);
  tile('paw',()=>{for(let i=0;i<4;i++)circle(-62+i*41,i===1||i===2?-49:-17,17,gold,ink);draw('M-48 38Q0 -47 48 38Q64 84 1 64Q-66 87 -48 38',gold,ink,9)});
  for(const [word,c] of [['BOOM!',gold],['KRAK!',blue],['WHAM!',cream],['KABOOM!',gold],['POW!',red],['CLANG!',cream],['BONK!',gold],['THUD!',gold],['CLICK!',cream],['BANG!',gold]]){
    tile(word,()=>{
      g.font='italic 1000 65px Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';
      g.scale(175/g.measureText(word).width,1.43);
      for(const [y,n,col] of [[7,14,ink],[0,13,ink],[0,3,cream]]){
        g.strokeStyle=col;g.lineWidth=n;g.strokeText(word,0,y);
      }
      const grad=g.createLinearGradient(0,-29,0,25);grad.addColorStop(0,white);grad.addColorStop(.4,c);grad.addColorStop(1,word==='KRAK!'?'#38baff':'#ff6119');
      g.fillStyle=grad;g.fillText(word,0,0);
    });
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.minFilter=THREE.LinearMipmapLinearFilter;return {tex,cells};
}

// Comic plates, drawn as a single transparent batch in world space.
// This layer has its own clock and does not consume any simulation randomness.
const Ink=(()=>{
  const PI=Math.PI,T=2*PI,{sin,cos,min,max}=Math,dark=0x20172e,white=0xfffce8,
    rainbow=[0xff3951,0xffcb13,0x68ffcf,0xff65e9,0x70caff,0xff7629],
    clip=x=>max(0,min(1,x)),out=t=>1-(1-clip(t))**3,noise=i=>.5+.5*sin(i*234.37+3.16*sin(i*8.15));
  const style={
    thumper:[0xff9132,'spark'],trident:[0x38caff,'speed'],mole:[0xe99242,'stone'],rampart:[0x9dfa6d,'arrow'],
    palisade:[0xffd57a,'stone'],ember:[0xff5d1b,'flame'],pebble:[0x95ffe5,'star'],caller:[0x559dff,'bolt'],
    drum:[0xec87ff,'spark'],lode:[0xff3146,'target'],umbrella:[0x69ffdf,'shield'],regret:[0xff401e,'ash'],
    pin:[0xffc566,'dust'],march:[0xff6047,'note'],mail:[0xffcb57,'envelope'],toot:[0xffac20,'note'],
    piano:[0xfff5df,'key'],plug:[0xac70ff,'magic'],cold:[0x80eaff,'snow'],hop:[0x5affb7,'spark'],
    tea:[0x78ff87,'plus'],ruler:[0xff3775,'speed'],hive:[0xffce22,'bee'],grumble:[0xff9545,'stone'],
    thief:[0x58ff96,'nut'],trap:[0xd8aeff,'arrow'],popper:[0xff66e8,'star'],dog:[0xffb77d,'paw'],jar:[0x87edff,'steam']
  };
  const lettering={slam:'THUD!',gate:'CLANG!',latch:'CLICK!',thumper:'BOOM!',caller:'KRAK!',piano:'WHAM!',regret:'KABOOM!',wreck:'BANG!',popper:'POW!',pin:'CLANG!'};
  const shots=[],history=new WeakMap();
  let mesh,geo,P,U,C,basis,cells,n,limit,quiet=0;
  function init(world){
    limit=LITE?1800:3000;
    const sheet=printAtlas();cells=sheet.cells;
    geo=new THREE.BufferGeometry();
    function buffer(name,size){
      const a=new THREE.BufferAttribute(new Float32Array(limit*4*size),size);
      geo.setAttribute(name,a.setUsage(THREE.DynamicDrawUsage));return a.array;
    }
    P=buffer('position',3);U=buffer('uv',2);C=buffer('tint',4);
    const idx=new Uint16Array(limit*6);
    for(let i=0;i<limit;i++){const j=4*i;idx.set([j,j+1,j+2,j,j+2,j+3],6*i)}
    geo.setIndex(new THREE.BufferAttribute(idx,1));
    const mat=new THREE.ShaderMaterial({
      uniforms:{sheet:{value:sheet.tex}},
      vertexShader:'attribute vec4 tint;varying vec4 col;varying vec2 tile;void main(){tile=uv;col=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform sampler2D sheet;varying vec2 tile;varying vec4 col;void main(){vec4 c=texture2D(sheet,tile)*col;if(c.a<0.025) discard;gl_FragColor=c;}',
      transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false
    });
    mat.forceSinglePass=true; mesh=new THREE.Mesh(geo,mat);mesh.frustumCulled=false;mesh.visible=false;
    mesh.renderOrder=8;world.add(mesh);
  }
  function vertex(x,y,z,u,v,c,a){
    const j=n*3,k=n*4;
    P[j]=x;P[j+1]=y;P[j+2]=z;U[n*2]=u;U[n*2+1]=v;
    C[k]=(c>>16&255)/255;C[k+1]=(c>>8&255)/255;C[k+2]=(c&255)/255;C[k+3]=a;n++;
  }
  function stamp(id,x,y,z,w,h=w,angle=0,alpha=1,c=0xffffff){
    if(n>=limit*4||alpha<.025||w<=0||h<=0)return;
    const m=basis,ca=.5*cos(angle),sa=.5*sin(angle),uv=cells[id],u=uv[0]+.002,v=uv[1]+.002;
    const ax=(ca*m[0]+sa*m[4])*w,ay=(ca*m[1]+sa*m[5])*w,az=(ca*m[2]+sa*m[6])*w;
    const bx=(ca*m[4]-sa*m[0])*h,by=(ca*m[5]-sa*m[1])*h,bz=(ca*m[6]-sa*m[2])*h;
    vertex(x-ax-bx,y-ay-by,z-az-bz,u,v,c,alpha);
    vertex(x+ax-bx,y+ay-by,z+az-bz,u+.121,v,c,alpha);
    vertex(x+ax+bx,y+ay+by,z+az+bz,u+.121,v+.121,c,alpha);
    vertex(x-ax+bx,y-ay+by,z-az+bz,u,v+.121,c,alpha);
  }
  function line(x,y,z,X,Y,Z,w,c,a,b=w){
    if(n>=limit*4||a<.025)return;
    const m=basis,dx=X-x,dy=Y-y,dz=Z-z;
    const h=dx*m[0]+dy*m[1]+dz*m[2],v=dx*m[4]+dy*m[5]+dz*m[6],s=.5/(Math.hypot(h,v)||1);
    const i=(h*m[4]-v*m[0])*s,j=(h*m[5]-v*m[1])*s,k=(h*m[6]-v*m[2])*s;
    vertex(x-i*w,y-j*w,z-k*w,.0625,.9375,c,a);vertex(X-i*b,Y-j*b,Z-k*b,.0625,.9375,c,a);
    vertex(X+i*b,Y+j*b,Z+k*b,.0625,.9375,c,a);vertex(x+i*w,y+j*w,z+k*w,.0625,.9375,c,a);
  }
  // Also used for helical wind ribbons and spiral inlets.
  function arc(x,y,z,r,w,c,a,start=0,len=T,h=0,end=r,steps=24){
    if(a<=.025)return;
    let X=x+cos(start)*r,Y=y,Z=z+sin(start)*r;
    for(let i=1;i<=steps;i++){
      const q=i/steps,u=start+q*len,R=r+(end-r)*q,A=x+cos(u)*R,B=y+h*q,D=z+sin(u)*R;
      line(X,Y,Z,A,B,D,w,c,a,len===T?w:w*(1-.88*q));X=A;Y=B;Z=D;
    }
  }
  function hit(w,p,r=4,dir,sub=0){
    const e={w,x:p.x,y:p.y,z:p.z,r:min(12,max(2.4,r||4)),age:0,sub,
      life:({spring:.72,bonk:.58,jig:.51,hooray:.76,oops:.44,skid:.46,gate:.52,latch:.46,slam:.62,muzzle:.23,drill:.42,mark:.6,split:.46,roll:.48,plant:.63,vortex:1.5,regret:1.9,caller:.69,tea:1.35,umbrella:1.2,link:1.05,mailmark:1.3,pianomark:1.53})[w]||.98};
    if(dir){const d=Math.hypot(dir.x,dir.z)||1;e.dx=dir.x/d;e.dz=dir.z/d}
    if(quiet<=0&&lettering[w]&&!sub){e.word=lettering[w];quiet=.78}
    if(shots.length>=48)shots.shift();
    shots.push(e);return e;
  }
  function land(s){
    const w=s.w,p=s.p;
    if(w==='hop'||w==='march')return;
    if(w==='caller')return hit('mark',p);
    if(w==='plug')return hit('vortex',p,tune.plug_pull);
    if(w==='dog')return hit('plant',p);
    if(w==='pin'&&!s.rolled)return hit('roll',p);
    if((w==='mail'||w==='piano')&&!s.sub)return hit(w+'mark',p);
    if(w==='mole'&&!s.dig)return hit('drill',p);
    const e=hit(w,p,w==='jar'?4:tune[w+'_r'],s.v,s.sub);
    if(w==='mole')e.y=max(e.y,terrain.height(e.x,e.z));
    if(w==='pebble')e.index=s.bounce;
  }
  function launch(w,p,v){
    const e=hit('muzzle',p),d=v.length()||1;
    e.dx=v.x/d;e.dy=v.y/d;e.dz=v.z/d;e.c=style[w][0];
  }
  function link(p,to){const e=hit('link',p);e.to=to.clone()}
  function step(dt){
    quiet-=dt;
    for(let i=shots.length-1;i>=0;i--)if((shots[i].age+=dt)>=shots[i].life)shots.splice(i,1);
    for(const s of state.shells||[]){
      let h=history.get(s);
      if(!h){h={a:new Float32Array(54),k:0,count:0};history.set(s,h)}
      const k=h.k;h.a[k]=s.p.x;h.a[k+1]=s.p.y;h.a[k+2]=s.p.z;
      h.k=(k+3)%54;h.count=min(h.count+1,18);
    }
  }
  function trail(s){
    const h=history.get(s);if(!h||s.dig)return;
    const [c,id]=style[s.w],a=h.a,w=s.w==='regret'?.67:s.sub?.24:.39;
    for(let j=h.count-1;j>0;j--){
      const k=(h.k+54-3*(j+1))%54,b=(k+3)%54,q=1-j/h.count;
      const x=a[k],y=a[k+1],z=a[k+2],X=a[b],Y=a[b+1],Z=a[b+2],d=w*q;
      if(s.rolled){
        if(j%4===0)stamp('dust',x,y+.16,z,1.5-q,1.2-q,s.age*j,q);continue;
      }
      line(x,y,z,X,Y,Z,d*1.6,dark,q);
      line(x,y,z,X,Y,Z,d*1.2,s.w==='popper'?rainbow[j%6]:c,.95);
      line(x,y,z,X,Y,Z,d*.46,white,.95);
      if(s.w==='ruler'&&j%2===0)line(x,y,z,x,y+(j%6?.38:.73),z,.09,white,q);
      if(j===9||j===15)stamp(id,x,y+.31,z,w*2.35,w*2.35,s.w==='trap'?PI:.27*sin(j+s.age*5),q+.24);
    }
    if(s.sub&&s.w==='mail')stamp('envelope',s.p.x,s.p.y,s.p.z,1.75,1.75,s.age*3);
  }

  // Ground-following cracked ink lines. Sample the live heightfield so the
  // faults are visible across a slope, but never span holes in the island.
  function faults(x,y,z,f,a){
    for(let i=0;i<9;i++){
      let X=x,Y=y+.16,Z=z;
      for(let j=1;j<=10;j++){
        const d=i*T/9+.20*sin(i*38+j*58),r=f*j*tune.grumble_r/10;
        const A=x+r*cos(d),D=z+r*sin(d);if(!terrain.solid(A,D))break;
        const B=terrain.height(A,D)+.18,w=.6-j*.048;
        line(X,Y,Z,A,B,D,w,dark,a);line(X,Y+.02,Z,A,B+.02,D,w*.36,0xffac31,a);
        if(j===5||j===7)stamp('dust',A,B+.8,D,2,2,d,a);
        X=A;Y=B;Z=D;
      }
    }
  }
  function lightning(x,y,z,t){
    const f=clip(1.4-t*3.1),seed=Math.floor(t*13);
    for(let layer=0;layer<3;layer++){
      const c=[dark,0x32b4ff,0xfffffd][layer],w=[1.06,.82,.39][layer]*f;
      let X=x,Y=y,Z=z;
      for(let j=1;j<=13;j++){
        const A=x+sin(j*3.12+seed*.8)*.9+cos(j*17.82+seed)*1.44,B=y+j*2.35,D=z+.9*sin(j*9+seed);
        line(X,Y,Z,A,B,D,w,c,f,w*1.04);
        if(j===3||j===5||j===8){
          const k=(j===5?-1:1)*2.1;
          line(X,Y,Z,X+k,Y-1.6,Z,w*.58,c,f,w*.38);
          line(X+k,Y-1.6,Z,X+k*.79,Y-2.1,Z,w*.38,c,f,w*.35);
          line(X+k*.79,Y-2.1,Z,X+k*2.2,Y-4.8,Z,w*.35,c,f,.03);
        }
        X=A;Y=B;Z=D;
      }
    }
  }
  function animate(e){
    const {w,x,y,z,r,age:t}=e,q=t/e.life,f=out(q*1.65),fade=clip((1-q)*4),a=clip((1-q)*2.4),
      c=style[w]?.[0]||0xffbf32,m=basis;
    const at=(id,u,v,d,k=0,b=fade,col=0xffffff,h=d)=>stamp(id,x+m[0]*u,y+v,z+m[2]*u,d,h,k,b,col);
    function ripple(R,col=c,h=.42,width=.18,alpha=a){
      arc(x,y+h,z,R,width*2,dark,alpha*.68);
      arc(x,y+h+.02,z,R,width,col,alpha);
    }
    function flash(size,col=c,up=.35,angle=.1){
      const d=size*(.35+.65*out(q*7))*(1-.45*q),b=clip(2.4-q*4.8);
      at('flash',0,r*up,d,angle,b,dark);at('flash',0,r*up,d*.88,angle,b,col);
      at('flash',0,r*up,d*.62,angle+.18,b,white);
    }
    function spokes(count,R,col=c){
      const k=out(q*3.5);
      for(let i=0;i<count;i++){
        const u=(i+.13)*T/count,h=R*(.68+noise(i)*.56)*k,dx=cos(u)*h,dy=sin(u)*h;
        const v=clip(q*1.65+.16),H=y+r*.36,b=clip(1.7-q*3.6),W=.12+r*.04;
        const X=x+m[0]*dx,Y=H+m[5]*dy,Z=z+m[2]*dx+m[6]*dy;
        const A=x+(X-x)*v,B=H+(Y-H)*v,D=z+(Z-z)*v;
        line(A,B,D,X,Y,Z,W*1.8,dark,b,.01);line(A,B,D,X,Y,Z,W,i%3?col:white,b,.01);
      }
    }
    function scatter(id,count,travel,size,lift=1,spin=5){
      for(let i=0;i<count;i++){
        const u=i*2.4+.41,k=clip((q-noise(i)*.1)*1.15),d=(.52+noise(i+2)*.7)*travel*k*(1.73-.73*k),
          H=(.39+.76*noise(i+12))*travel*lift*4*k*(1-k),s=size*(.64+.57*noise(i+20))*out(k*12);
        const X=x+d*cos(u),Y=y+.6+H,Z=z+d*sin(u);
        stamp(id,X,Y,Z,s,s,(noise(i+1)-.5)*(.8+spin*k*3),fade,id==='petal'?rainbow[i%6]:0xffffff);
      }
    }
    function cloud(id,count,R,size,lift=1){
      for(let i=0;i<count;i++){
        const u=i*2.4+.45,dt=clip(q*1.25-noise(i)*.14),d=R*out(dt*1.9),
          H=lift*r*(.1+(.35+noise(i+5)*.8)*dt),s=size*(.67+.55*noise(i+3))*out(dt*6)*(1-.55*dt*dt);
        stamp(id,x+d*cos(u),y+H,z+d*sin(u),s,s,.27*sin(u+dt*6),clip((1-dt)*3)*fade);
      }
    }
    switch(w){
      
      case 'skid':cloud('dust',5,1.3,1.24,.41);scatter('spark',4,2.8,.56,.45);break;
      case 'slam':ripple(6*f,0xffcb43,.27,.15);cloud('dust',10,4.76,2.97,.56);scatter('stone',8,6,.86,.54);break;
      case 'gate':spokes(10,4.42,0xffdb55);scatter('spark',5,4.77,1.14,.6);break;
      case 'latch':scatter('star',4,2.22,.67,.67);break;
case 'spring':
        spokes(14,6,0xffdb51);scatter('nut',9,5.6,.81,1.1);scatter('spark',9,5,.72,1.45);
        break;
      case 'bonk':
        ripple(2.42*f,0xffd75a,.09,.08);
        cloud('dust',7,1.67,1.16,.41);scatter('star',6,2.1,.55,.82);
        at('BONK!',-1.6,2.06+q,2.75*out(q*7),.19,fade);break;
      case 'oops':
        spokes(8,2.84,0xffee8f);scatter('star',5,2,.61,.8);break;
      case 'jig':
        scatter('star',5,1.95,.49,.67);scatter('petal',8,2.53,.39,.66);break;
      case 'hooray':
        spokes(13,3.8,0xffbb29);scatter('star',8,3,.75,.91);scatter('petal',12,3.2,.59,.9);break;

      case 'muzzle':{
        const D=f*2.75,X=x+D*e.dx,Y=y+D*e.dy,Z=z+D*e.dz;
        line(x,y,z,X,Y,Z,1.42*(1-q),dark,a,.03);line(x,y,z,X,Y,Z,1.12*(1-q),e.c,a,.03);
        const d=3.8*(1-q);stamp('flash',X,Y,Z,d,d,.1,a,dark);stamp('flash',X,Y,Z,.87*d,.87*d,.1,a,e.c);
        stamp('flash',X,Y,Z,.65*d,.65*d,.25,a,white);break;
      }
      case 'thumper':case 'wreck':case 'crate':case 'regret':{
        const big=w==='regret',k=big?min(1,q*2):q;
        ripple(r*out(k*2),0xffde55,.42,.26,clip(1-k*1.5));
        at('dots',0,.43*r,r*2.45*f,.12,a*.62,0x9a1f26);
        spokes(big?23:15,r*1.52,0xffc728);
        cloud('ash',8,r*.74,r*.89,1.6);cloud('hot',8,r*.55,r*.87,1.2);
        cloud('fire',6,r*.35,r*.61,.95);
        const D=r*(.37+1.66*out(k*6))*(1-.42*k);
        at('burst',0,r*(.42+.2*k),D,.2-k*.3,clip(2.5-k*4.8));
        if(big){
          for(let j=0;j<7;j++)at(j<3?'hot':'fire',.45*sin(j),j*2.25*f,r*(.5+.09*sin(j*5))*f,.1);
          for(let j=-4;j<=4;j++)at(j%2?'hot':'ash',j*r*.23*f,(1.6-.027*j*j)*r*f,r*.84*f,j*.1);
          for(let j=-3;j<=3;j++)at('fire',j*r*.23*f,(1.34-.031*j*j)*r*f,r*.55*f,j*.1);
          arc(x,y+1.03*r*f,z,r*f,.4,white,a);
        }
        scatter(w==='wreck'?'nut':'star',5,r*1.88,r*.29,.8);scatter('spark',9,r*2.14,r*.31,.75);break;
      }
      case 'split':case 'trident':
        for(let i=0;i<5;i++){
          const u=T*i/5,d=f*(w==='split'?5:2.5),X=x+d*cos(u),Z=z+d*sin(u);
          line(x,y+.3,z,X,y+d*.96,Z,.45,0x2274e8,a,.06);
          line(x,y+.3,z,X,y+d*.96,Z,.22,white,a,.02);
          stamp('spark',X,y+d*.96,Z,1.4,1.4,u,a);
        }
        flash(r*1.78,0x5bddff);scatter('spark',6,5,1.3);break;
      case 'drill':case 'mole':
        if(w==='drill')arc(x,y+2*(1-q),z,2*(1-q),.23,0xffb33e,a,q*8,3*T,-1.7,.1,44);
        else{spokes(12,r,0xffab29);cloud('dust',9,r*.46,r*.77,2.4);flash(9,0xff6e14);scatter('stone',16,r*1.3,1.95,1.28)}
        break;
      case 'rampart':case 'palisade':{
        const wall=w==='palisade';
        for(let i=-5;i<=5;i++){
          const u=i*.19*r,X=x+(wall?-e.dz:cos(i*2.4))*u,Z=z+(wall?e.dx:sin(i*2.4))*u,
            Y=terrain.solid(X,Z)?terrain.height(X,Z):y,k=clip(q*1.42-.069*Math.abs(i)),H=4*k*(1-k);
          stamp('dust',X,Y+H,Z,3*H,3*H,i*.24,fade);
          stamp('stone',X,Y+4.4*H,Z,1.8*H,1.8*H,i+q*7,fade);
          if(!(i%2))stamp('arrow',X,Y+2*H,Z,1.55,2.3,.03,a,c);
        }
        if(!wall)arc(x,y+1,z,r*.9,.27,0xd4ff79,a,t*5,T*2,tune.rampart_h+2,.2,48);
        break;
      }
      case 'ember':
        ripple(5*f,0xff7322);cloud('hot',5,1.5,2.3,.7);
        flash(6,0xff5d14);scatter('flame',12,7.8,2.2,.69,.5);
        for(let i=-2;i<=2;i++)at('flame',i*f*1.07,1.3+f,2.75,-i*.18,fade,0xffffff,5.6-Math.abs(i));break;
      case 'pebble':
        ripple(r*f,0x83ffcc);flash(5,0x93f6cd);scatter('stone',5,5,1.24);
        for(let i=0;i<=(e.index||0);i++)at('star',1.45*(i-(e.index||0)/2),2+q*3,1.66,q*3);break;
      case 'mark':case 'mailmark':case 'pianomark':
        ripple(4-q*1.8,white,.4,.15);
        at(w==='mark'?'bolt':w==='mailmark'?'envelope':'key',0,2.7+.5*sin(q*9),2.65,.18*sin(q*8));
        at('arrow',0,1.05,1.5,PI,a,0xff5e35);break;
      case 'caller':
        lightning(x,y,z,t);spokes(11,6.6,0x65eaff);flash(8,0x38afff);
        ripple(r*f,0x6beaff);scatter('bolt',5,6.6,1.66,.85,1);break;
      case 'drum':case 'toot':
        for(let j=0;j<3;j++){
          const k=clip(1.5*q-j*.2);
          if(k>0)ripple(r*out(k),j===1?white:c,.6+j*.61,.22,(1-k)*.98);
        }
        if(w==='toot')scatter('note',3,5,2,.75,1);
        else{spokes(13,10);cloud('magic',6,3,3,.65)}
        flash(6,c);break;
      case 'lode':
        spokes(8,6);flash(6,c);
        for(let i=-1;i<=1;i+=2)arc(x,y+1.2,z,5*(1-q),.29,i>0?c:white,a,q*6+i*PI*.5,2.69);
        at('target',0,2,7-4*f,t*2);break;
      case 'tea':case 'umbrella':case 'hop':{
        const jump=w==='hop',tea=w==='tea';
        for(let j=0;j<3;j++){
          const k=(q+j/3)%1;
          arc(x,y+k*4,z,tea?2:3.4*Math.sqrt(1-k*k),.16,c,sin(k*PI)*fade,q*4,T,0,undefined,jump?24:6);
        }
        if(jump){
          for(let i=0;i<14;i++){
            const X=x+cos(i*2.4)*2.9,Z=z+sin(i*2.4)*2.9;
            line(X,y,Z,X,y+(3+noise(i)*6)*f,Z,.21,i%2?white:c,a,.01);
          }
          scatter('spark',8,3,1.6,1.8);
        }else{
          if(tea){cloud('steam',4,.94,1.7,1.45);scatter('plus',6,4.2,1.5,1.23,.3)}
          else scatter('spark',8,4,1.42);
          at(tea?'cup':'shield',0,3.8+1.4*f,3.28*out(q*7),.12*sin(q*6));
        }break;
      }
      case 'roll':case 'pin':
        cloud('dust',7,r*.73,r*.67);if(w==='pin'){flash(8);spokes(9,6);scatter('splinter',10,7,1.38);scatter('stone',5,6,1.42)}break;
      case 'march':
        ripple(r*f,0xff6242);at('burst',0,1,6*f,.1,a);
        at('note',0,1+3.4*f,3,.34*sin(t*9));break;
      case 'mail':
        cloud('dust',3,1.6,2.1);flash(6);scatter('envelope',4,5.6,1.9,.85,2);break;
      case 'piano':
        cloud('ash',7,3.5,3.7);spokes(14,8,white);flash(11,0xf5c29d);
        scatter('key',15,10,2.6,.84);scatter('note',5,8,2.35,.96,2);break;
      case 'vortex':
        for(let j=0;j<4;j++)arc(x,y+.4,z,r*(.7+.15*sin(t*9)),.34,j%2?0xa580ff:dark,fade,j*PI/2+t*6,T,1.2,.24);
        at('magic',0,1,4,t*4);at('flash',0,1,3,-t*3,a,dark);break;
      case 'plug':
        cloud('magic',9,3,3.8);flash(10,0x9a68ff);scatter('spark',10,8,1.54);break;
      case 'cold':
        ripple(r*f,0x48ceff);cloud('steam',6,3,3.9,.58);
        for(let i=-4;i<=4;i++){
          const h=(6.3-Math.abs(i)*.69+noise(i)*1.28)*out(q*6)*(1-.55*q*q);
          at('shard',i*1.04*f,h*.44,2.88,-i*.22,fade,0xffffff,h);
        }
        scatter('snow',8,8.5,2.15,.88,2);at('spark',-.9,3,3.4,q*3);break;
      case 'ruler':
        for(let i=-1;i<=1;i+=2){
          const X=x+m[0]*i*8*f,Z=z+m[2]*i*8*f,Y=y+1+i*3;
          line(x,y+1,z,X,Y,Z,.92,dark,a,.01);line(x,y+1,z,X,Y,Z,.7,c,a,.01);
          line(x,y+1,z,X,Y,Z,.36,white,a,.01);
        }
        at('spark',0,1,5.6,.35,a,white,9);scatter('spark',6,6,1.2);break;
      case 'hive':
        for(let j=0;j<3;j++)arc(x,y+j+.4,z,3*f,.21,0xffc216,a,0,T,0,3*f,6);
        flash(6,c);scatter('bee',10,7,1.95,.7,.62);break;
      case 'grumble':faults(x,y,z,f,fade);scatter('stone',22,19,1.87,.34);break;
      case 'thief':flash(7,c);scatter('nut',9,6.6,1.77);break;
      case 'link':
        for(let i=0;i<5;i++){
          const k=clip(q*1.4-i*.1),X=x+(e.to.x-x)*k,Y=y+(e.to.y-y)*k+1+8*sin(k*PI),Z=z+(e.to.z-z)*k;
          stamp(k>.85?'plus':'nut',X,Y,Z,1.75,1.75,k>.85?0:7*k,fade);
        }break;
      case 'trap':
        ripple(r+.2,0xff803c);
        for(let j=0;j<9;j++){
          const X=x+cos(2.4*j)*r*.76,Z=z+sin(2.4*j)*r*.76;
          stamp(j%3?'stone':'arrow',X,y+2+noise(j)*3-12*q*q,Z,1.86,2.35,j%3?t*6:PI,fade,0xffb763);
        }break;
      case 'popper':
        for(let j=0;j<6;j++){
          let A=x,B=y,D=z;
          for(let i=1;i<=9;i++){
            const v=i/9,d=v*f*(e.sub?3.5:7),u=j*T/6+.065*sin(i*3+q*4),
              X=x+d*cos(u),Z=z+d*sin(u),Y=y+f*(7*v-4*v*v)*(e.sub?.69:1)+sin(i*2)*.32-3*q*q;
            line(A,B,D,X,Y,Z,.17,rainbow[j],fade);A=X;B=Y;D=Z;
          }
        }
        flash(6,c);scatter('petal',e.sub?8:23,8,1.33,.79);break;
      case 'plant':cloud('dust',4,1.5,1.65,.38);at('zig',.56,2+q,1.5,.24);break;
      case 'dog':cloud('hot',6,3,4);flash(10);scatter('paw',6,9,2.9,.73,1);break;
      case 'jar':
        for(let i=0;i<4;i++)arc(x,y+i*1.6,z,1+i*.7,.42,i%2?white:0x50caff,fade,t*10+i*PI,T*1.23,4,3+i*.8);
        scatter('stone',8,6,1.3,1.26);break;
    }
    if(e.word){
      const s=min(r,6),width=(s+2.9)*out(t*10)*(1+.12*sin(t*20)*clip(1-t*2));
      if(w==='latch'||w==='gate'||w==='slam'){const D=width*(w==='latch'?.51:w==='slam'?.61:.82),F=w==='slam'?5.15:1.52,U=w==='slam'?-2.54:-2.07;stamp(e.word,x+m[8]*F+m[0]*U,y+(w==='slam'?3.14:1.45+t)+m[9]*F,z+m[10]*F+m[2]*U,D,D*.64,.21,fade)}else at(e.word,-s*.44,s*(w==='regret'?1.5:1.04)+1.2+t*2,width,.17,clip((.78-t)*4),0xffffff,width*.74);
    }
  }

  function draw(cam,s){
    if(!mesh)return;
    n=0;cam.updateMatrixWorld();basis=cam.matrixWorld.elements;
    const t=s.t||0;
    for(const f of s.fires||[]){
      if(t<f.lit||!terrain.solid(f.x,f.z))continue;
      const d=(2.65+.54*sin(t*9+f.x))*out((t-f.lit)*8);
      stamp('flame',f.x,terrain.height(f.x,f.z)+.37*d,f.z,d*.8,d,.17*sin(f.z+7*t));
    }
    for(const o of s.tanks||[])if(o.alive&&o.stung>0){
      const p=o.pos;
      for(let j=0;j<3;j++){
        const a=t*3+j*T/3;
        stamp('bee',p.x+cos(a)*2.1,p.y+2.6+.5*sin(a*4),p.z+sin(a)*2.1,1.05,1.05,sin(a)*.47);
      }
    }
    for(const mine of s.mines||[]){
      const p=mine.p;
      for(let j=0;j<2;j++){
        const u=(t*.63+j*.5)%1;
        stamp('zig',p.x+.45*sin(u*5),p.y+1.4+u*1.65,p.z,.68+u,.68+u,.25,sin(u*PI));
      }
    }
    if(s.twister&&s.jar){
      const {x,z}=s.twister;
      if(terrain.solid(x,z))arc(x,terrain.height(x,z)+1,z,1.25,.25,white,.7,t*7,T*3,9,5,50);
    }
    for(const shell of s.shells||[])trail(shell);
if(s.party){
      const team=s.party,t=team.t,o=team.c,span=team.d.length>1?5:3.4;
      for(let i=0;i<62;i++){
        const a=t*(.39+noise(i)*.27)+i*.437,k=a%1,
          u=(i%2?-1:1)*(.78+noise(i+9)*span)+.39*sin(t*4+i),
          d=(.12+noise(i+3)*.15)*clip(k*7)*clip((1-k)*7),
          x=o.x+basis[0]*u-1.3*basis[8],z=o.z+basis[2]*u-1.3*basis[10];
        stamp('petal',x,o.y+7.64-7.58*k,z,d,(.28+Math.abs(cos(i+t*6)))*d,i+t*4,.98,rainbow[i%6]);
      }
    }

    for(const e of shots)animate(e);
    mesh.visible=n>0;
    if(n){
      geo.setDrawRange(0,n*1.5);
      for(const attr of Object.values(geo.attributes)){
        if(attr.clearUpdateRanges){attr.clearUpdateRanges();attr.addUpdateRange(0,n*attr.itemSize)}
        attr.needsUpdate=true;
      }
    }
  }
  function reset(){shots.length=0;quiet=0;if(mesh)mesh.visible=false}
  return {init,reset,step,draw,launch,land,hit,link};
})();
