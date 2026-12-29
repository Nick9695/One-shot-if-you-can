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
// Instanced landscape miniatures. The color ramp is baked along every stem,
// leaf clump and stone so shaded sides keep their painted variation.
const ISLAND = {
  moor:   {soil:0xc38c51,cover:0x79ae30,stone:0xab6843,cut:0x85482c,tip:0xffe569,leaf:0x639f27,trees:['oak','fir']},
  twins:  {soil:0xe9a957,cover:0x71b329,stone:0xb76a3a,cut:0x995031,tip:0xf9d846,leaf:0x429932,trees:['oak','palm']},
  dunes:  {soil:0xffbc5b,cover:0xffdc86,stone:0xcf632e,cut:0xbc5a31,tip:0xffc143,leaf:0x9ca044,trees:['palm','cactus']},
  canyon: {soil:0xe3964c,cover:0xecc448,stone:0xc65935,cut:0x923b28,tip:0xffdb55,leaf:0xb8a63f,trees:['cactus','mesa']},
  frost:  {soil:0x91bdd1,cover:0xe4f6ff,stone:0x627997,cut:0x4c6986,tip:0xc5efff,leaf:0x3e8793,trees:['snow','spire']},
  kettle: {soil:0x754442,cover:0x564653,stone:0x433345,cut:0xff4c12,tip:0xffbf22,leaf:0xd43b13,trees:['spire','ember']}
};
for(const [id,p] of Object.entries(ISLAND)){
  Object.assign(MAPS[id],{mud:new THREE.Color(p.soil).toArray(),cover:new THREE.Color(p.cover).toArray(),
    rock:new THREE.Color(p.stone).toArray(),dug:new THREE.Color(p.cut).toArray(),lo:id==='moor'||id==='twins'?.28:.39});
}

function landscapeShape(id,type){
  const pos=[],col=[],idx=[],P=ISLAND[id],cold=id==='frost',hot=id==='kettle';
  const C=hex=>new THREE.Color(hex);
  const mix=(a,b,t)=>C(a).lerp(C(b),t).getHex();
  let seed=54751;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function point(x,y,z,c,m=1){
    const tint=C(c);pos.push(x,y,z);col.push(tint.r*m,tint.g*m,tint.b*m);
  }
  // Loft offset rings on a subtly irregular footprint. A narrow bright
  // bevel next to a darker seam breaks up the cliffs like an inked contour.
  function loft(x,y,z,rows,n=9,rough=.14,spin=0){
    const base=pos.length/3,shape=Array.from({length:n},()=>1+(rand()-.5)*rough*2);
    rows.forEach(([h,r,d,tint,dx=0,dz=0],j)=>{
      for(let k=0;k<n;k++){
        const a=spin+k*2*Math.PI/n,t=shape[k],b=base+j*n+k,v=base+j*n+(k+1)%n;
        const face=type==='rock'||type==='mesa'||type==='spire'||type==='ember';
        const crack=face?Math.sin(a*3+spin+1)*.056+Math.cos(a+spin)*.097:0;
        point(x+dx+Math.sin(a)*r*t,y+h+crack*r,z+dz+Math.cos(a)*d*t,tint,(.91+.16*rand())*(face?.936+.146*Math.cos(a*2.7):1));
        if(j)idx.push(b-n,v-n,b,v-n,v,b);
      }
    });
  }
  function puff(x,y,z,r,h,d,tint,detail=1){
    const geo=new THREE.IcosahedronGeometry(1,detail),p=geo.attributes.position;
    const c=C(tint),dark=c.clone().multiplyScalar(.42).lerp(C(0x144551),.14),sun=c.clone().lerp(C(cold?0xffffff:0xffed86),cold?.42:.21);
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),f=p.getZ(i);
      const q=1+.09*Math.sin(a*7+b*4+z)*Math.cos(f*8+y);
      const light=.5+.38*b+.116*a-.11*f;
      const paint=light>.74?sun:light>.43?c:dark;
      idx.push(pos.length/3);point(x+r*a*q,y+h*b*q,z+d*f*q,paint,.82+.26*light);
    }
    geo.dispose();
  }
  function stem(x,y,z,u,v,w,r,t,wood=0x743c26){
    const end=mix(wood,0xffcf6c,.22);
    loft(x,y,z,[[0,r,r,wood],[v-y,t,t,end,u-x,w-z],[v-y+.012,0,0,end,u-x,w-z]],7,.075);
  }
  function blade(x,y,z,a,h,r,out,bottom,mid,tip,droop=0){
    const ux=Math.sin(a),uz=Math.cos(a),b=pos.length/3;
    for(const [t,w,v,c] of [[0,r*.26,0,bottom],[.44,r,h*.61,mid],[.82,r*.59,h*.93-droop*.28,mid],[1,0,h-droop,tip]]){
      for(const s of [-1,1])point(x+ux*t*out+uz*w*s,y+v,z+uz*t*out-ux*w*s,c,s===1?1.09:.77);
    }
    for(let i=b;i<b+6;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2);
  }
  if(type==='oak'){
    stem(0,-.32,0,-.15,1.56,0,.47,.283);stem(-.15,1.5,0,.26,3.54,.18,.31,.138);
    for(let k=0;k<5;k++){
      const a=1.257*k,x=1.21*Math.sin(a),z=1.21*Math.cos(a);
      stem(x*.6,-.19,z*.6,-.07,.631,0,.179,.221);
      stem(-.1,1.29+k*.141,0,x,2.77+k*.208,z,.201,.105);
      puff(x,3.16+.43*Math.sin(2*a),z,1.21,.98,1.14,k%2?P.leaf:mix(P.leaf,0x0b5935,.45));
      puff(x*1.41,3.61+.36*Math.sin(2*a),z*1.35,.72,.56,.681,mix(P.leaf,0xe6e735,.29),0);
    }
    puff(.17,4.03,0,1.66,1.31,1.62,P.leaf,1);
    puff(-.32,4.76,.11,1.058,.746,1.021,mix(P.leaf,0xd1df31,.35));
  } else if(type==='fir'||type==='snow'){
    stem(0,-.29,0,.08,4.34,.04,.35,.078);
    for(let k=0;k<5;k++){
      const radius=1.69-k*.258,base=pos.length/3,n=18;
      // Scalloped layers with the snow painted on the same canopy surface.
      const tone=k%2?0x1d7053:0x23795c;
      const rows=[[.02,.04,0x103947],[.216,1,0x124942],[.426,.944,tone],[.492,.941,cold?0x92c9dc:tone],[.713,.823,cold?0xebf9ff:0x27875a],[1.39,.476,cold?0xabdbed:0x459834],[2.377,.004,cold?0xffffff:0x8dbf35]];
      rows.forEach(([y,r,c],j)=>{
        for(let i=0;i<n;i++){
          const a=i*2*Math.PI/n+k*.77,leaf=i%2,angle=.144*Math.sin(a*4.033+k);
          const R=radius*r*(1+leaf*.23+angle);
          const h=1+k*.832+y+(leaf?-.336:0)*r+angle*r;
          const b=base+j*n+i,v=base+j*n+(i+1)%n;
          point(Math.sin(a)*R+.116*(1-r),h,Math.cos(a)*R,c,.899+leaf*.144);
          if(j)idx.push(b-n,v-n,b,v-n,v,b);
        }
      });
    }
  } else if(type==='palm'){
    for(let i=0;i<10;i++){
      const x=Math.sin(i*.22)*.69,r=.282-.01*i;
      loft(x,-.21+i*.425,0,[[0,r,r,0x613524],[.109,r*1.12,r*1.12,0xb97132],[.49,r*.869,r*.869,0xb97e41,Math.sin((i+1)*.22)*.69-x]],7,.037);
    }
    for(let k=0;k<14;k++){
      const a=k*2.3999,l=k%2===0;
      const start=pos.length/3,L=l?2.68:1.94;
      for(let j=0;j<=9;j++){
        const f=j/9,d=L*f,h=3.96+(l?3.29:4.7)*f-(l?4.52:4.16)*f*f;
        const w=Math.sin(Math.PI*f)*.509*(j%3===0?.73:1);
        for(let i=-1;i<=1;i++){
          const c=i===0?(l?0x97cb32:0xd9ed5e):l?0x23864b:0x60b52f;
          point(.56+d*Math.sin(a)+w*i*Math.cos(a),h-Math.abs(i)*w*.51,d*Math.cos(a)-w*i*Math.sin(a),c);
        }
        if(j)for(let i=0;i<2;i++){
          const b=start+3*j+i;idx.push(b-3,b-2,b,b-2,b+1,b);
        }
      }
    }
    for(let i=-1;i<=1;i++)puff(.56+i*.262,3.88,.27,.198,.227,.211,0xb06a28,0);
  } else if(type==='cactus'){
    const pad=(x,h,r,y)=>loft(x,y,0,[[0,r*.344,r*.344,0x195d51],[.23,r,r,0x288365],[h-.3,r,r,0x51aa55],[h-.08,r*.673,r*.673,0x85c95b],[h,.005,.005,0xb9d852]],11,.035);
    pad(0,3.75,.368,-.21);
    for(const s of [-1,1]){
      const y=s===1?1.19:1.79;
      puff(s*.432,y+.131,0,.596,.264,.216,0x298956);
      pad(s*.74,1.36,.231,y-.052);
      puff(s*.74,y+1.36,0,.146,.19,.148,0xff4051,0);
    }
    for(let k=0;k<18;k++)puff(Math.sin(k*2.4)*.36,.41+.16*k,Math.cos(k*2.4)*.36,.046,.071,.047,0xfae690,0);
  } else if(type==='tuft'||type==='flowers'){
    const bright=type==='flowers',leaf=bright?mix(P.leaf,0xe2d72e,.21):P.leaf;
    for(let i=0;i<(bright?7:5);i++){
      const a=i*2.4+rand()*.36;
      blade(Math.sin(a)*.126,-.08,Math.cos(a)*.126,a,.28+rand()*.36,.041+rand()*.03,.204+rand()*.306,mix(leaf,0x14283a,.62),leaf,P.tip);
    }
    if(bright)for(let i=-1;i<=1;i++){
      const y=.562+.136*Math.sin(i*2);
      stem(i*.159,0,0,i*.214,y,.08*i,.016,.018,P.leaf);
      puff(i*.214,y,.08*i,.124,.088,.112,hot?0xff5420:i?P.tip:0xfff9d1,0);
      if(!hot && !cold) puff(i*.214,y+.057,.08*i,.061,.061,.064,0xff8426,0);
    }
  } else if(type==='isle'){
    // A suspended shelf with a jagged stone keel, hanging buttresses and windbreaks.
    const wall=0x9b573d,clay=0xd98b52,soil=0x674137,green=0x8bb33b;
    loft(0,0,0,[[-1.53,.031,.029,soil,-.28],[-1.12,.311,.248,soil,-.122],[-.46,.795,.606,wall],[-.19,.98,.711,clay],[-.07,1.016,.724,soil],[0,1.028,.727,green],[.046,.92,.654,0xb7d855],[.061,0,0,green]],18,.228);
    for(let i=0;i<11;i++){
      const a=i*6.283/11,x=Math.sin(a)*.818,z=Math.cos(a)*.553,r=.141+.142*rand();
      loft(x,0,z,[[-.38-rand()*.715,.019,.026,soil,-x*.245,-z*.24],[-.35,r*.796,r*.768,wall],[-.143,r,r*.893,clay],[-.071,r,r*.93,wall],[-.043,r,r*.85,green],[.041,r*.756,r*.694,green],[.047,0,0,green]],7,.22);
    }
    for(let i=0;i<9;i++){
      const x=rand()*1.34-.72,z=rand()*.76-.337,r=.069+rand()*.103;
      loft(x,0,z,[[.015,r*.305,r*.305,0x694433],[.164,r*.237,r*.237,0x6d432e]],5);
      puff(x,.113+r,z,r,.092+r*.53,r,0x397444,0);
    }
  } else {
    const tall=type==='spire'||type==='mesa';
    const rock=P.stone,shade=mix(rock,0x21182e,.56),top=mix(rock,0xffc176,.34);
    const blocks=tall?4:3;
    for(let i=0;i<blocks;i++){
      const a=i*2.39,h=(i?.292+.398*rand():1)*(tall?4.44:1),r=(i?.312+rand()*.431:1)*(tall?.84:1);
      const x=i?Math.sin(a)*1.066:0,z=i?Math.cos(a)*.919:0;
      const rim=cold?0xe9f9ff:hot?0x786169:top,tilt=(rand()-.5)*(tall?1.38:.64);
      const layers=[[-.51,r*.731,r*.694,shade],[h*.093,r,r*.846,shade],[h*.14,r*.997,r*.83,mix(shade,rock,.36)],[h*.47,r*.944,r*.779,rock,tilt*.61]];
      if(tall)layers.push([h*.623,r*.886,r*.745,hot?0xe82f06:shade,tilt*.66],[h*.658,r*.899,r*.75,hot?0xffb120:top,tilt*.69],[h*.676,r*.949,r*.792,rock,tilt*.71]);
      layers.push([h*.834,r*.84,r*.702,rock,tilt],[h*.878,r*.758,r*.623,mix(rock,rim,.27),tilt],[h*.994,r*.556,r*.437,rim,tilt],[h*1.028,0,0,rim,tilt]);
      loft(x,0,z,layers,8,.198,i);
    }
    if(type==='ember')for(let k=0;k<4;k++)puff(Math.sin(k*1.55),.393,Math.cos(k*1.55),.253,.62,.34,0xef4313,0);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals();
  return geo;
}

// Instanced props stay outside the physics grid. Edits use the same item
// registry as the old grass, including registering trees at their root.
function dressIsland(t,world,cheap){
  const cache=new Map(),layers=[],up=new THREE.Vector3(0,1,0),m=new THREE.Matrix4(),q=new THREE.Quaternion();
  const p=new THREE.Vector3(),scale=new THREE.Vector3(),temp=new THREE.Matrix4();
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.89});
  const shape=(id,key)=>{
    const name=id+key;
    if(!cache.has(name))cache.set(name,landscapeShape(id,key));
    return cache.get(name);
  };
  const quality=cheap?.26:LITE?.49:1;
  for(const n of [1270,79,123,36,29]){
    const count=Math.ceil(n*quality);
    const mesh=new THREE.InstancedMesh(shape('moor','tuft'),material,count);
    mesh.castShadow=n<200&&n!==79&&!cheap;mesh.receiveShadow=true;mesh.frustumCulled=false;
    layers.push(mesh);world.add(mesh);
  }
  t.plant=function(stage){
    this.showcase=stage;
    const def=ISLAND[this.map];
    const keys=['tuft','flowers','rock',...def.trees];
    layers.forEach((g,i)=>{g.geometry=shape(this.map,keys[i]);});
  };
  t.scatter=function(){
    this.items=[];this.large=[];this.groundShade=new Float32Array(this.H.length);
    let seed=nseed|0;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    const green=this.map==='moor'||this.map==='twins';
    layers.forEach((mesh,layer)=>{
      const tall=layer>2,stone=layer===2,small=layer<2;
      const density=small&&!green?(this.map==='canyon'?.71:.29):1;
      const total=Math.round(mesh.instanceMatrix.count*density);
      mesh.count=0;
      const place=(x,z,size)=>{
        const y=this.height(x,z),i=mesh.count++;
        q.setFromAxisAngle(up,random()*6.283);
        const h=size*(tall?.84+random()*.32:stone?.618+random()*.372:1);
        m.compose(p.set(x,y-(tall?.104:.026),z),q,scale.set(size,h,size));
        mesh.setMatrixAt(i,m);
        const item={mesh,i,x,z,y,s:size};
        this.items.push(item);
        if(!small){
          const reach=size*(tall?2.36:1.55);
          for(let row=Math.max(0,Math.floor(z+GZ/2-reach));row<=Math.min(GZ,z+GZ/2+reach);row++){
            for(let col=Math.max(0,Math.floor(x+GX/2-reach));col<=Math.min(GX,x+GX/2+reach);col++){
              const shade=Math.max(0,1-((col-GX/2-x)**2+(row-GZ/2-z)**2)/(reach*reach));
              const index=row*(GX+1)+col;
              this.groundShade[index]=Math.max(this.groundShade[index],shade*shade*(tall?.425:.57));
            }
          }
        }
        if(tall||stone&&size>1.08){
          item.original=m.clone();item.visibility=1;
          item.radius=tall?size*1.94:size*1.06;
          item.height=tall?h*5.25:h;
          this.large.push(item);
        }
      };
      // The setup screen is a clearing with a deliberate tree line behind it.
      if(this.showcase && tall){
        const line=layer===3?[[-12,-5,1.27],[1,-10,1.15],[16,-4,1.26],[-3,-16,1.3],[18,-14,1.11]]:[[-6,-11,1.29],[10,-7,.912],[17,-6,.94],[-17,-9,1.15]];
        for(const [x,z,r] of line)if(this.thick(x,z)>2)place(x,z,r);
      }
      if(this.showcase&&layer===1&&green){
        for(const [x,z,r] of [[-4.62,2.52,1.1],[-4.37,2,.75],[-4.98,2.3,.855],[3,2,1.28],[2.67,1.8,.89],[-3.4,-3.14,1.17],[-2.2,5.28,.97],[1.2,6.17,.943]])place(x,z,r);
      }
      if(this.showcase&&stone)for(const [x,z,r] of [[-5,-3,1.17],[5,-4,1.49],[7,-3,.82],[4,-9,1.41],[-3.9,1,.61],[-5,1,.42]])place(x,z,r);
      for(let j=mesh.count;j<total;j++){
        for(let attempt=0;attempt<17;attempt++){
          const x=(random()*2-1)*this.rx,z=(random()*2-1)*this.rz;
          if(this.thick(x,z)<(tall?3:1.1))continue;
          const radius=Math.hypot(x/this.rx,z/this.rz);
          if(this.showcase && (tall||stone) && x>-18&&x<11&&z>-11&&z<19)continue;
          if(this.showcase && small && Math.abs(x)<4.4 && z>-2 && z<7)continue;
          if(tall && (radius<.51||radius>.938||this.large.some(o=>(o.x-x)**2+(o.z-z)**2<18)))continue;
          const patch=noise(x*.084,z*.084);
          if(small&&patch<(green?.373:.5))continue;
          if(this.normal(x,z).y<(small?.825:tall?.751:.566))continue;
          const size=tall?.7+random()*.708:stone?.184+random()**3*1.43:.49+random()*.834;
          place(x,z,size);break;
        }
      }
      mesh.instanceMatrix.needsUpdate=true;
    });
    this.refresh();
  };
  // Clear a line of sight to any tank behind a decorative tree. Only touch
  // matrices during a change and never restore something destroyed by a hit.
  t.sight=function(cam,tanks){
    if(this.showcase||!this.large)return;
    const eye=cam.position;
    for(const o of this.large){
      if(!o.s)continue;
      const x=o.x-eye.x,y=o.y+o.height*.52-eye.y,z=o.z-eye.z;
      let hide=x*x+z*z<o.radius*o.radius*1.56 && Math.abs(y)<o.height;
      for(const tank of tanks){
        if(hide||!tank.alive)continue;
        const b=tank.pos,dx=b.x-eye.x,dy=b.y+1.49-eye.y,dz=b.z-eye.z;
        const f=clamp((x*dx+y*dy+z*dz)/(dx*dx+dy*dy+dz*dz+.01),0,1);
        const reach=o.radius+1.49;
        if(Math.abs(y-dy*f)<o.height*.56+1.25 && (x-dx*f)**2+(z-dz*f)**2<reach*reach)hide=true;
      }
      const target=hide?0:1;
      if(o.visibility===target)continue;
      o.visibility=hide?0:Math.min(1,o.visibility+.075);
      temp.copy(o.original).scale(scale.setScalar(o.visibility));
      o.mesh.setMatrixAt(o.i,temp);o.mesh.instanceMatrix.needsUpdate=true;
    }
  };
}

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
    const grain=groundTextures();
    const mat=new THREE.MeshStandardMaterial({vertexColors:true,map:grain,roughness:.886});
    const mb=new THREE.MeshStandardMaterial({vertexColors:true,map:grain,roughness:1});
    this.mTop = new THREE.Mesh(this.top, mat); this.mBot = new THREE.Mesh(this.bot, mb);
    for (const m of [this.mTop, this.mBot]) { m.receiveShadow = true; m.castShadow = m === this.mTop; m.frustumCulled = false; scene.add(m); }
    dressIsland(this,scene,cheap);
  },
  generate(s, map = 'moor', stage = false) {
    this.theme=MAPS[map];this.map=map;this.plant(stage);this.items=[];this.large=[];this.groundShade=null;skyU.lava.value=this.theme.lava||0;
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
    H0.set(H); if(!stage)this.scatter();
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
      // Broad, saturated cover broken by warm trails and contour bands.
      const patch=noise(x*.084,z*.084), grain=noise(x*.227+24,z*.227),v=H[i];
      const meadow=patch+.14*(grain-.5);
      const cover=smooth(T.lo-.037,T.lo+.062,meadow)*smooth(.677,.86,ny);
      const rock=1-smooth(.61,.803,ny);
      const ridge=.5+.5*Math.sin(v*1.87+patch*4.43+grain*.91);
      const seam=.723+.174*smooth(.17,.21,ridge)+.143*smooth(.63,.74,ridge);
      const dug=smooth(.259,.874,Math.abs(H0[i]-v));
      const sh=(1-burn[i]*.515)*(.69+grain*.34+.169*smooth(.56,.603,patch));
      const ao=this.groundShade?.[i]||0;
      const base=lerp(sh,seam*sh,rock)*(1-ao*(1-dug));
      let r=lerp(lerp(mr,cr,cover),kr,rock),g=lerp(lerp(mg,cg,cover),kg,rock),b=lerp(lerp(mb,cb,cover),kb,rock);
      const edge=cover*(1-cover)*.32;
      r+=edge;g+=edge*.592;
      put(C,i,lerp(r,dr*seam,dug)*base,lerp(g,dg*seam,dug)*base,lerp(b,db*seam,dug)*base);
      const strata= .48+.26*smooth(.11,.38,Math.sin(B[i]*1.3+patch*5.31));
      put(C2,i,kr*strata,kg*strata,kb*strata+.019);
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

function groundTextures(){
  // Soft painted washes, short strokes, flecks and small broken rock seams.
  // Bake once rather than running noise and bump sampling on every fragment.
  const S=512,c=document.createElement('canvas');c.width=c.height=S;
  const g=c.getContext('2d');g.fillStyle='#eeeae4';g.fillRect(0,0,S,S);
  let seed=2107;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  function dab(x,y,w,h,ang,color){
    for(const i of [0,x<S/2?S:-S])for(const j of [0,y<S/2?S:-S]){
      if(x+i<-w||x+i>S+w||y+j<-w||y+j>S+w)continue;
      g.save();g.translate(x+i,y+j);g.rotate(ang);g.scale(w,h);
      g.beginPath();g.moveTo(-1,0);g.lineTo(-.39,-.75);g.lineTo(.18,-1);
      g.lineTo(1,-.38);g.lineTo(.67,.54);g.lineTo(-.21,.86);g.closePath();
      g.fillStyle=color;g.fill();g.restore();
    }
  }
  for(let i=0;i<1900;i++){
    const x=rand()*S,y=rand()*S,a=.546*Math.sin(y*.05)+rand()*.57-.31;
    const w=i<390?13+rand()*53:1+rand()*13;
    dab(x,y,w,w*(.1+rand()*.32),a,rand()>.5?'#ffffff61':i<390?'#74463126':'#703b2243');
    if(i>390&&i%3===0)dab(x,y-w*.15,w*.771,w*.116,a,'#ffffff95');
  }
  const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.anisotropy=4;
  return tex;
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
    fragmentShader: `uniform float t,flash,dark,clear,hk,lava;uniform vec3 haze;uniform vec2 wind;varying vec3 d;${FBM}
    void main(){
      vec3 v=normalize(d);
      float y=max(v.y,0.);
      vec2 p=v.xz/(y+.32)*1.58+wind*t*.47;
      float a=fb(p),b=fb(p*2.35+a*1.38+3.);
      float tuft=a*.8+b*.29;
      float storm=clamp(dark*.88+(1.-clear)*.09,0.,1.);
      float light=max(dot(v,normalize(vec3(.75,.27,-.6))),0.);
      vec3 high=mix(vec3(.018,.376,.522),vec3(.105,.191,.297),storm);
      vec3 low=mix(vec3(.31,.801,.785),vec3(.399,.579,.631),storm);
      vec3 col=mix(low,high,smoothstep(.0,.59,y));
      col+=vec3(.329,.169,.061)*pow(light,8.)*(1.-storm*.83);
      float field=tuft+storm*.148-.11*y;
      float edge=smoothstep(.563,.582,field);
      vec3 base=mix(vec3(.61,.811,.838),vec3(.217,.303,.42),storm);
      vec3 white=mix(vec3(1.,.992,.861),vec3(.64,.737,.791),storm);
      vec3 clouds=mix(base,white,smoothstep(.572,.712,field+.051*b));
      clouds+=vec3(.181,.133,.066)*smoothstep(.648,.67,field)*(1.-storm*.65);
      clouds=mix(clouds,white,.49*(1.-smoothstep(.571,.599,field)));
      col=mix(col,clouds,edge);
      col=mix(col,mix(vec3(1.,.913,.708),vec3(.565,.647,.704),storm),exp(-y*14.)*.78);
      col=mix(col,vec3(.78,.845,.82)*mix(1.,.61,storm),smoothstep(.0,.091,-v.y));
      col=mix(col,vec3(.75,.314,.142)+col*vec3(.31,.39,.61),lava*.55);
      col=mix(col,haze,hk*(1.-.52*y));col+=flash*vec3(.55,.6,.8)*(.35+b);gl_FragColor=vec4(col,1.);}` }));

  sky.renderOrder = -10; scene.add(sky);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(690, 48).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: skyU, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,flash,dark,lava,hk;uniform vec3 haze;varying vec3 w;${FBM}
    void main(){vec2 p=w.xz*.011+t*.012;float a=fb(p+fb(p*2.)*1.2);vec3 c=mix(vec3(.33,.632,.731),vec3(1.,.945,.799),smoothstep(.34,.675,a));
    float r=length(w.xz)/690.;c=mix(c,vec3(.889,.897,.785),smoothstep(.25,.95,r));c*=mix(1.,.72,dark);c=mix(c,mix(vec3(.05,.02,.02),vec3(1.5,.42,.05),smoothstep(.5,.74,a)),lava*(1.-smoothstep(.3,.95,r)));c=mix(c,haze,hk*.85);gl_FragColor=vec4(c+flash*.25,1.);}` }));
  sea.position.y = -52; sea.renderOrder = -9; scene.add(sea);
  const rock=landscapeShape('twins','isle');
  const far=new THREE.InstancedMesh(rock,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),16);
  const obj=new THREE.Object3D();
  for(let i=0;i<far.count;i++){
    const a=i*2.39996+.21,d=209+i*73%137,s=8+i*19%20;
    obj.position.set(Math.sin(a)*d,-11+i*13%37,Math.cos(a)*d);
    obj.scale.set(s*(1.12+.4*Math.sin(i)),s*(.65+.43*Math.cos(i*3)),s*.85);
    obj.rotation.y=a*.748;obj.updateMatrix();far.setMatrixAt(i,obj.matrix);
  }
  scene.add(far);
  // A low shelf of round cloud banks, well below the firing lanes.
  const cloud=new THREE.IcosahedronGeometry(1,1),points=cloud.getAttribute('position'),colors=[];
  for(let i=0;i<points.count;i++){
    const y=points.getY(i),glow=smooth(-.32,.56,y);
    colors.push(.23+.91*glow,.47+.535*glow,.552+.178*glow);
  }
  cloud.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const banks=new THREE.InstancedMesh(cloud,new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false}),124);
  for(let i=0;i<banks.count;i++){
    const a=i*.051,d=178+i*61%130,s=10+i*13%27;
    obj.position.set(Math.sin(a)*d,-35+i*7%15,Math.cos(a)*d);
    obj.scale.set(s*1.41,s*(.42+.18*Math.sin(i*.88)),s);
    obj.rotation.y=a;obj.updateMatrix();banks.setMatrixAt(i,obj.matrix);
  }
  scene.add(banks);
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
  boom(x, y, z, r, mud = true, color = 0xff9a40) {
    const n = Math.min(44, 9 + r * 3);
    if (!mud) for (let i = 0; i < n; i++) { const a = vr(0, 6.28), u = vr(0.1, 1), v = r * vr(0.6, 2.2); this.fire.add(x, y + 0.5, z, Math.cos(a) * v * (1 - u * 0.6), u * v * 1.5, Math.sin(a) * v * (1 - u * 0.6), vr(0.35, 0.95), r * 0.35, r * vr(0.6, 1.1), [1, 0.62, 0.2], 0.5, -2, 3, [0.65, 0.12, 0.02]); }
    for (let i = 0; i < n * 0.7; i++) { const a = vr(0, 6.28), v = r * vr(0.3, 1.5); this.smoke.add(x + vr(-1, 1), y + 0.5, z + vr(-1, 1), Math.cos(a) * v, vr(0.4, 1.8) * r, Math.sin(a) * v, vr(1.2, 3), r * 0.4, r * vr(0.9, 1.5), mud ? [0.27, 0.21, 0.16] : [0.22, 0.22, 0.23], 0.28, -0.5, 1.8, [0.33, 0.33, 0.33]); }
    for (let i = 0; i < 22; i++) { const a = vr(0, 6.28), v = vr(8, 26); this.fire.add(x, y + 0.5, z, Math.cos(a) * v * 0.6, vr(6, 24), Math.sin(a) * v * 0.6, vr(0.5, 1.4), 0.35, 0.1, [1, 0.8, 0.4], 1, 16, 0.4); }
    if (mud) for (let i = 0; i < r * 5; i++) { const a = vr(0, 6.28), v = vr(3, 11); this.chunk(x, y + 0.5, z, Math.cos(a) * v, vr(6, 18), Math.sin(a) * v, vr(0.2, 0.75), [0x4a3322, 0x5b4129, 0x5a5751][i % 3]); }
    this.flash(x, y + 3, z, r * 60, color);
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
