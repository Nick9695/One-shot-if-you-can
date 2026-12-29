'use strict';
// Every figure in the game, modelled in code: four tanks, four drivers, the bicycle, the
// shipping container and the cargo plane. Forward is +Z.
const matCache = {};
function mat(color, rough = 0.6, metal = 0.1, extra) { const k = `${color}|${rough}|${metal}|${extra ? JSON.stringify(extra) : ''}`; return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra })); }
const STEEL = () => mat(0x4b4e50, 0.45, 0.6), DARK = () => mat(0x23211f, 0.8, 0.2), RUBBER = () => mat(0x1c1b1a, 0.95, 0);
function add(parent, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 14) => new THREE.SphereGeometry(r, n, n * 0.75 | 0);
const pill = (r, h) => new THREE.CapsuleGeometry(r, h, 4, 10);
function prof(pts, width, bevel = 0.07) { // a side outline [z,y]..., pulled out sideways with chamfered edges
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => i ? s.lineTo(z, y) : s.moveTo(z, y)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }); g.translate(0, 0, -(width - bevel * 2) / 2); g.rotateY(-Math.PI / 2); return g;
}
const shade = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); o.r = Math.min(1, o.r); o.g = Math.min(1, o.g); o.b = Math.min(1, o.b); return o.getHex(); };

const PAINTS = [
  {name:'Red', hex:0xd73d23}, {name:'Teal', hex:0x18918d},
  {name:'Blue', hex:0x287ac5}, {name:'Gold', hex:0xe68c14}
];
const TANKS = {
  bulwark: { name: 'Bulwark', line: 'Heavy bruiser. Most armour, least fuel.', hp: 120, speed: 1, dmg: 1, dig: 1, fuel: 0.6 },
  magpie: { name: 'Magpie', line: 'Six-wheeled scout. Thin skin, double fuel.', hp: 86, speed: 1, dmg: 1, dig: 1, fuel: 2 },
  longneck: { name: 'Longneck', line: 'Rear-gun sniper. Shoots further and harder.', hp: 92, speed: 1.12, dmg: 1.1, dig: 1, fuel: 0.9 },
  burrower: { name: 'Burrower', line: 'Drill-nosed digger. Blows bigger holes.', hp: 104, speed: 0.98, dmg: 0.97, dig: 1.22, fuel: 1 },
};
// Cast armour, running gear and fittings. Local +Z is forward.
// A single shared geometry per detachable part, tank type and finish.
const buildTank = (() => {
  const cache = new Map(), paint = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .48, metalness: .14
  });
  const lampGlass = mat(0xffdb70,.28,.05,{emissive:0xff9f22,emissiveIntensity:1.75});
  const pi = Math.PI, half = pi/2, sides = [-1,1];
  const soot=0x181a24, tyre=0x282630, iron=0x4c4947, alloy=0x807970, lip=0xc6b7a0;
  const gold=0xffaa29, cream=0xffe6aa, glass=0x104157, sky=0x72e0e6;
  // Negative colours are linear intensities of the tank's signature colour.
  const enamel=-1.24, edge=-1.82, shadow=-.48, seam=-.24;

  function batch(parent,key,paintHex,draw) {
    if(!cache.has(key)){
      const pos=[],norm=[],rgb=[],index=[],basePaint=new THREE.Color(paintHex);
      const put=(geo,c,x,y,z,rx=0,ry=0,rz=0)=>{
        if(rx)geo.rotateX(rx);
        if(ry)geo.rotateY(ry);
        if(rz)geo.rotateZ(rz);
        const p=geo.attributes.position,n=geo.attributes.normal,base=pos.length/3;
        const col=c<0?basePaint.clone().multiplyScalar(-c):new THREE.Color(c);
        for(let i=0;i<p.count;i++){
          pos.push(x+p.getX(i),y+p.getY(i),z+p.getZ(i));
          norm.push(n.getX(i),n.getY(i),n.getZ(i));
          const value=.84+.16*n.getY(i);
          rgb.push(col.r*value,col.g*value,col.b*value);
        }
        if(geo.index)for(const i of geo.index.array)index.push(i+base);
        else for(let i=0;i<p.count;i++)index.push(i+base);
        geo.dispose();
      };
      // Smooth superelliptical cross sections, also used for hollow turned parts.
      const shell=(c,rows,power=1,n=28,x=0,y=0,z=0,rx=0,ry=0)=>{
        const verts=[],faces=[],pow=v=>Math.sign(v)*Math.pow(Math.abs(v),power);
        rows.forEach(([h,w,d=w,offset=0],j)=>{
          for(let i=0;i<n;i++){
            const a=2*pi*i/n;
            verts.push(w*pow(Math.sin(a)),h,offset+d*pow(Math.cos(a)));
            if(j){
              const k=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
              faces.push(k,b,k+n,b,b+n,k+n);
            }
          }
        });
        const geo=new THREE.BufferGeometry();
        geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
        geo.setIndex(faces);geo.computeVertexNormals();put(geo,c,x,y,z,rx,ry);
      };
      const disc=(c,x,y,z,r,h,rx=0,rz=0,n=16,b=r)=>put(cyl(r,b,h,n),c,x,y,z,rx,0,rz);
      const hoop=(c,x,y,z,r,w,rx=0,ry=0,n=20)=>put(new THREE.TorusGeometry(r,w,6,n),c,x,y,z,rx,ry);
      const bead=(c,x,y,z,r)=>put(ball(r,7),c,x,y,z);
      const pipe=(c,w,points,n=8)=>put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v))),n,w,7,false),c,0,0,0);
      // Rounded edges on the fenders, armour plates and engine covers.
      const plate=(c,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0)=>{
        if(!r)return put(box(w,h,d),c,x,y,z,rx,ry,rz);
        r=Math.min(w/2,h/2,d/2,r);
        const geo=new THREE.BoxGeometry(w,h,d,3,3,3);
        const p=geo.attributes.position,no=geo.attributes.normal;
        const normal=new THREE.Vector3(),v=new THREE.Vector3();
        for(let i=0;i<p.count;i++){
          v.fromBufferAttribute(p,i);
          normal.set(Math.abs(v.x)>.4*w?Math.sign(v.x):0,Math.abs(v.y)>.4*h?Math.sign(v.y):0,Math.abs(v.z)>.4*d?Math.sign(v.z):0).normalize();
          p.setXYZ(i,Math.sign(v.x)*(w/2-r)+normal.x*r,Math.sign(v.y)*(h/2-r)+normal.y*r,Math.sign(v.z)*(d/2-r)+normal.z*r);
          no.setXYZ(i,normal.x,normal.y,normal.z);
        }
        put(geo,c,x,y,z,rx,ry,rz);
      };
      draw({put,shell,disc,hoop,bead,pipe,plate});
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
      geo.setIndex(index);
      cache.set(key,geo);
    }
    return add(parent,cache.get(key),paint);
  }

  return function buildTank(kind, color=PAINTS[0].hex){
    const heavy=kind==='bulwark', scout=kind==='magpie', sniper=kind==='longneck', miner=kind==='burrower';
    const root=new THREE.Group(),hull=new THREE.Group(),turret=new THREE.Group(),gun=new THREE.Group();
    root.add(hull,turret);turret.add(gun);
    const part=(parent,name,draw)=>batch(parent,kind+name+":"+color,color,draw);
    const deck=heavy?1.78:scout?1.66:sniper?1.25:1.72;
    const width=heavy?1.46:scout?1.07:sniper?1.08:1.27;
    const length=heavy?2.68:scout?2.52:sniper?2.93:2.16;
    const xTrack=heavy?1.46:scout?1.29:sniper?1.20:1.31;
    const trackWidth=heavy?.84:scout?.58:sniper?.64:.84;
    const radius=heavy?.66:scout?.68:sniper?.486:.71;
    const travel=heavy?1.96:scout?1.63:sniper?2.32:1.53;
    const capY=radius*2+.16;
    turret.position.set(0,deck,heavy?-.15:scout?0:sniper?-1.35:-.35);
    gun.position.set(0,heavy?.48:scout?.36:sniper?.85:.45,heavy?1.15:scout?.7:sniper?.7:.65);

    part(hull,'keel',({shell,plate})=>{
      const w=width,l=length,y=deck;
      shell(shadow,[[.34,0,0],[.38,w*.6,l*.71],[.52,w*.72,l*.86],[y*.65,w*.96,l*.98],[y*.72,w,l],[y*.76,w*.96,l*.98]],.48);
      shell(enamel,[[y*.684,w*.94,l*.97],[y*.72,w,l],[y*.77,w,l],[y*.865,w*.983,l*.96,-.046],[y*.964,w*.89,l*.84,-.14],[y,w*.8,l*.735,-.17],[y+.008,0,0]],.5,36);
      shell(seam,[[y*.69,w*.97,l*.99],[y*.704,w*1.005,l*1.003],[y*.728,w*1.004,l*1.003],[y*.741,w*.998,l*.999]],.5,36);
      const z=sniper?1.4:-length*.64;
      plate(soot,0,y+.021,z,1.4,.09,.75,.04);
      for(let j=0;j<6;j++)plate(iron,0,y+.075,z-.29+j*.115,1.28,.071,.06,0,.32);
    });

    // Build the track shoes along two tangent runs and semicircular ends.
    for(const s of sides){
      const x=s*xTrack,w=trackWidth,r=radius,L=travel;
      part(hull,'gear'+s,({put,disc,plate,hoop})=>{
        const count=scout?3:sniper?7:heavy?5:4;
        const rad=scout?r-.07:Math.min(r*.77,L/(count-1)*.976);
        if(!scout){
          const path=[];
          for(const sign of sides)for(let k=0;k<=12;k++){
            const angle=pi*k/12;
            path.push([sign*(L+(r-.048)*Math.sin(angle)),r+sign*(r-.048)*Math.cos(angle)]);
          }
          put(prof(path,w-.065,.019),tyre,x,0,0);
          const perimeter=4*L+2*pi*r,n=Math.round(perimeter/.327),step=perimeter/n;
          for(let k=0;k<n;k++){
            const d=k*step,sign=d<perimeter/2?1:-1,u=d%(perimeter/2);
            const a=Math.max(0,(u-2*L)/r),z=sign*(Math.min(u,2*L)-L+r*Math.sin(a));
            const at=(c,h,spread,depth)=>plate(c,x,r+sign*h*Math.cos(a),z+sign*(h-r)*Math.sin(a),spread,depth,step*(depth>.05?.84:.295),0,a);
            at(iron,r-.022,w,.095);at(0x736359,r+.041,w*.89,.043);
          }
        }
        for(let i=0;i<count;i++){
          const z=(2*i/(count-1)-1)*L;
          let y=scout?r:rad+.105+((i===0||i===count-1)?(r-rad-.105):0);
          const outer=x+s*w*.5;
          if(scout){
            disc(tyre,x,y,z,rad,w,0,half,24);
            hoop(soot,outer-s*.096,y,z,rad*.805,.113,0,half,24);
            for(let j=0;j<20;j++){
              const a=pi*j/10;
              plate(0x3e3735,x,y+(rad+.018)*Math.cos(a),z+(rad+.018)*Math.sin(a),w*.945,.096,.137,0,a);
            }
          }
          const axle=(c,dx,rr,h,n=16)=>disc(c,outer+s*dx,y,z,rr*rad,h,0,half,n);
          if(!scout)axle(soot,-.011,1,.088);
          axle(alloy,.032,scout?.675:.83,.073);
          axle(shadow,.061,scout?.598:.716,.068);
          axle(enamel,.099,.46,.085,14);
          axle(iron,.14,.29,.066,10);
          axle(gold,.18,.19,.04,6);
          for(let j=0;j<6;j++){
            const a=j*pi/3;
            disc(soot,outer+s*.098,y+rad*.547*Math.sin(a),z+rad*.547*Math.cos(a),rad*.085,.011,0,half,7);
          }
        }
      });
      part(hull,'mudguard'+s,({put,shell,disc,plate,pipe,bead})=>{
        const outside=x+s*(w*.5+.07);
        if(scout){
          for(let j=-1;j<=1;j++){
            plate(shadow,x,r+.649,L*j,w+.164,.134,1.161,.058);
            plate(enamel,x,r+.748,L*j,w+.21,.16,1.08,.078);
            for(const sign of sides)plate(enamel,x,r+.595,L*j+sign*.591,w+.16,.154,.53,.075,sign*.67);
          }
        }else{
          const bottom=capY-.11;
          shell(shadow,[[bottom-.09,w*.44,L+.36],[bottom-.06,w*.559,L+.52],[bottom+.11,w*.575,L+.53],[bottom+.168,w*.52,L+.36],[bottom+.18,0,0]],.43,28,x,0,0);
          shell(enamel,[[bottom,w*.56,L+.55],[bottom+.07,w*.6,L+.566],[bottom+.159,w*.569,L+.533],[bottom+.223,w*.479,L+.428],[bottom+.238,0,0]],.42,32,x,0,0);
          const n=heavy?4:3;
          for(let j=0;j<n;j++){
            const z=(j-(n-1)/2)*(L*2/n),height=sniper?.265:heavy?.48:.35;
            plate(j===1?-1.42:enamel,outside,capY-height*.32,z,.145,height,2*L/n-.048,.069);
            for(const sign of sides)bead(lip,outside+s*.075,capY-.012,z+sign*(L/n-.13),.04);
            if(j===0 || j===n-1){
              for(let k=0;k<2;k++)plate(cream,outside+s*.074,capY-height*.32,z-.074+k*.148,.011,height*.79,.083,0,-.32);
            }else{
              for(let k=0;k<3;k++)plate(shadow,outside+s*.073,capY-height*.36,z-.135+k*.135,.024,height*.494,.069,.011,.31);
            }
          }
        }
        if(!scout){
          for(let j=0;j<4;j++)plate(iron,x,capY+.133,-L+.195+j*.16,w*.706,.038,.084,.016);
          const z=L-.22;
          pipe(alloy,.035,[[x,capY+.119,z-.45],[x,capY+.236,z-.386],[x,capY+.236,z-.065],[x,capY+.119,z]],6);
        }
        const tail=-L-.51;
        plate(soot,x,capY-.037,tail,w*.62,.206,.16,.069);
        plate(0xff3d1a,x,capY-.018,tail-.087,w*.47,.103,.057,.027);
        if(miner){
          disc(iron,x,2.1,-1.79,.139,1.45,-.17);
          disc(soot,x,2.721,-1.9,.197,.16,-.17);
          disc(alloy,x,2.813,-1.92,.17,.047,-.17);
          disc(soot,x,2.842,-1.92,.124,.018,-.17);
          for(let j=0;j<3;j++)disc(gold,x,1.91+j*.125,-1.761-j*.023,.163,.052,-.17);
        }
        if(scout){
          const fin=prof([[-2.25,1.55],[-1.28,1.52],[-2.16,2.12],[-2.42,2.19]],.15,.048);
          fin.computeVertexNormals();
          put(fin,enamel,s*.78,0,0);
          // Swept stabilizers and polished twin exhausts.
          const coords=[[-2.27,1.58],[-1.3,1.55],[-2.145,2.11],[-2.4,2.17]];
          pipe(cream,.03,coords.slice(1).map(([z,y])=>[s*.78,y+.037,z]));
          for(let i=0;i<2;i++){
            const xx=s*(.518+i*.293);
            disc(alloy,xx,1.45,-2.36,.127,.53,half);
            disc(soot,xx,1.45,-2.634,.09,.024,half);
          }
        }
      });
    }

    // Grilled amber lamps, towing eyes and slotted engine panels.
    const lightX=heavy?1.19:scout?.841:sniper?.881:1.209;
    const lightY=heavy?1.767:scout?1.664:sniper?1.357:1.824;
    const lightZ=heavy?2.124:scout?1.919:sniper?2.399:1.73;
    const size=heavy?.244:scout?.174:sniper?.158:.203;
    part(hull,'fittings',({plate,disc,hoop,pipe,bead})=>{
      const y=deck*.54;
      for(const s of sides){
        const x=s*lightX,r=size,z=lightZ;
        disc(iron,x,lightY-.184,z-.066,.082,.351);
        disc(soot,x,lightY,z-.062,r*1.12,r*1.19,half,0,20,r*.74);
        hoop(alloy,x,lightY,z+r*.56,r*.983,r*.128);
        hoop(gold,x,lightY,z+r*.602,r*.839,r*.072);
        for(let i=-1;i<=1;i++)disc(iron,x+i*r*.438,lightY,z+r*.744,r*.044,r*(i?1.59:1.84),0,0,6);
        plate(iron,x,lightY,z+r*.753,r*1.84,r*.077,r*.07);
        if(!miner){
          const X=s*width*.47;
          plate(shadow,X,y,length*.945,.339,.28,.266,.109);
          disc(alloy,X,y,length*.979,.092,.331,0,half);
          hoop(iron,X,y-.116,length*1.016,.138,.049,-.27);
        }
        pipe(alloy,.041,[[s*width*.54,y,-length*.964],[s*width*.47,y+.211,-length-.093],[s*width*.23,y+.211,-length-.092],[s*width*.17,y,-length*.95]]);
      }
      if(!miner){
        plate(seam,0,deck*.854,length*.934,1.172,.28,.185,.082,-.688);
        plate(soot,0,deck*.88,length*.97,1.021,.17,.059,.028,-.688);
        plate(glass,0,deck*.896,length*.977,.879,.093,.05,.024,-.688);
        plate(sky,-.196,deck*.908,length*.972,.393,.021,.053,0,-.688);
      }
      for(let j=0;j<4;j++)plate(iron,0,deck*.49+j*.118,-length*(.941+j*.019),.986,.078,.115,.034);
      for(const s of sides)for(let j=0;j<4;j++)bead(lip,s*width*(.295+j*.097),deck*.726,length*(1.008-.5*Math.pow(.295+j*.097,4)),.033);
    });
    for(const s of sides)add(hull,cyl(size*.86,size*.86,size*.2,20),lampGlass,s*lightX,lightY,lightZ+size*.597,half);

    const w=heavy?1.392:scout?.925:sniper?1.105:1.144;
    const H=heavy?1.134:scout?.805:sniper?1.448:1.058;
    const nose=heavy?1.416:scout?.892:sniper?1.028:1.082;
    const hatch=[heavy?.319:sniper?.249:0,H-.008,heavy?-.416:sniper?-.251:-.19];
    part(turret,'cast',({shell,disc,hoop,plate,put,pipe,bead})=>{
      disc(soot,0,.041,0,w*.928,.158,0,0,28);
      disc(shadow,0,.119,0,w*.94,.092,0,0,28);
      shell(enamel,[[.12,w*.83,nose*.83],[.169,w*.955,nose*.98],[H*.31,w,nose,-.069],
        [H*.53,w*.973,nose*.97,-.103],[H*.736,w*.89,nose*.851,-.141],
        [H*.909,w*.717,nose*.692,-.166],[H*.986,w*.531,nose*.519,-.182],[H,w*.409,nose*.393,-.19],[H,0,0]],
        heavy?.76:sniper?.69:.96,36);
      shell(shadow,[[.131,w*.891,nose*.951],[.174,w*.978,nose*.995],[.211,w*.985,nose*.999]],heavy?.76:sniper?.69:.96,36,0,0,-.02);
      // Raised band around the turret casting and an inset commander's sight.
      shell(shadow,[[H*.312,w*.997,nose*.999,-.07],[H*.333,w*1.006,nose*1.003,-.073],[H*.364,w*1.003,nose*.997,-.078],[H*.374,w*.986,nose*.974,-.08]],heavy?.76:sniper?.69:.96,36);
      const ventZ=-nose-.09;
      plate(shadow,0,H*.471,ventZ,w*1.122,H*.468,.312,.13);
      for(let k=0;k<3;k++)plate(iron,0,H*(.35+k*.112),ventZ-.163,w*.875,H*.053,.065,.022);
      for(const s of sides){
        const Z=sniper?-.149:-.184,Y=H*.566;
        // White five-point star on a raised medallion.
        const R=Math.min(H*.309,.361);
        disc(shadow,s*w*.847,Y,Z,R*1.116,w*.28,0,half,26);
        disc(enamel,s*w*.991,Y,Z,R*1.09,.043,0,half,26);
        hoop(cream,s*w*1.017,Y,Z,R*.92,.012,0,half,26);
        const star=new THREE.Shape();
        for(let i=0;i<10;i++){
          const a=i*pi/5,r=R*(i%2?.376:.811);
          star[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
        }
        star.closePath();
        put(new THREE.ShapeGeometry(star),cream,s*(w*1.017+.011),Y,Z,0,s*half);
        for(const sign of sides){
          const z=sign*.47*nose-.088;
          const rootX=(heavy?.936:sniper?.946:.861)*w;
          disc(seam,s*rootX,H*.423,z,.058,.081,0,half,8);
          bead(alloy,s*(rootX+.037),H*.423,z,.043);
        }
        pipe(alloy,.031,[[s*w*.399,H*.787,-nose*.734],[s*w*.478,H*.899,-nose*.805],[s*w*.709,H*.807,-nose*.671],[s*w*.767,H*.662,-nose*.55]]);
      }
      disc(shadow,hatch[0],H-.046,hatch[2],.453,.212,0,0,28);
      disc(soot,hatch[0],H+.043,hatch[2],.409,.049,0,0,28);
      hoop(edge,hatch[0],H+.064,hatch[2],.411,.038,half);
      const a=-w*.544,b=-nose*.559;
      disc(iron,a,H*.863,b,.087,.266);
      if(heavy || miner){
        plate(shadow,-w*.428,H*.866,nose*.361,.44,.187,.3,.071,-.33);
        plate(soot,-w*.428,H*.887,nose*.361+.149,.36,.125,.076,.033,-.33);
        plate(sky,-w*.428,H*.897,nose*.361+.184,.252,.049,.036,.012,-.33);
      }
      pipe(soot,.019,[[a,H*.865,b],[a-.063,H+.624,b-.1],[a-.132,H+1.187,b-.291]]);
      bead(gold,a-.132,H+1.187,b-.291,.049);
      if(sniper){
        disc(iron,-.684,H*.839,.235,.195,.916,half);
        disc(glass,-.684,H*.839,.707,.152,.036,half);
        hoop(gold,-.684,H*.839,.735,.172,.028);
        bead(sky,-.733,H*.889,.734,.039);
      }
    });
    const lid=part(turret,'lid',({disc,pipe})=>{
      disc(enamel,0,0,0,.381,.083,0,0,26,.395);
      pipe(iron,.034,[[-.141,.036,0],[-.117,.148,0],[.117,.148,0],[.141,.036,0]]);
    });
    lid.position.set(hatch[0],H+.109,hatch[2]);

    // Deep recessed bore, warm muzzle bands and collar around the recoil sleeve.
    const len=heavy?2.49:scout?2.51:sniper?4.5:1.814;
    const bore=heavy?.32:scout?.177:sniper?.208:.374;
    part(gun,'tube',({shell,disc,hoop,plate,put})=>{
      const b=bore,l=len;
      const lathe=(c,rows)=>shell(c,rows,1,24,0,0,0,half);
      const pivot=ball(b*1.613,18);pivot.scale(1.151,1,.95);put(pivot,shadow,0,0,.028);
      lathe(iron,[[-.04,b*1.49],[.233,b*1.54],[.31,b*1.456],[.385,b*1.366],[.412,b]]);
      lathe(enamel,[[.321,b*1.192],[.443,b*1.31],[l*.624,b*1.027],[l*.96,b*1.135]]);
      for(const z of [.419,.526]){
        hoop(z===.419?soot:alloy,0,0,z,b*1.312,.048);
      }
      const c=l*.781;
      disc(cream,0,0,c-.143,b*1.108,.211,half,0,24,b*1.086);
      disc(gold,0,0,c-.011,b*1.147,.072,half,0,24);
      lathe(shadow,[[c,b*1.12],[c+.044,b*1.341],[l-.194,b*1.33],[l-.145,b]]);
      lathe(edge,[[c+.059,b*1.326],[c+.094,b*1.39],[l-.07,b*1.393],[l-.012,b*1.312],[l,b*1.22],[l,b*.849]]);
      lathe(iron,[[l+.002,b*1.114],[l+.014,b*1.044],[l+.014,b*.83],[l-.034,b*.779]]);
      lathe(0x08070b,[[l-.032,b*.794],[l-.156,b*.762],[l-.156,0]]);
      disc(0x060507,0,0,l-.143,b*.813,.026,half,0,24);
      if(sniper){
        disc(iron,0,.329,1.491,.095,2.553,half);
        disc(shadow,0,.329,2.681,.131,.218,half);
        disc(gold,0,.329,2.789,.096,.038,half);
        for(const z of [.794,2.363])plate(iron,0,.253,z,.148,.176,.15,.042);
        for(let j=0;j<3;j++)hoop(soot,0,0,3.719+j*.166,.298,.045);
      }
    });
    if(miner){
      const dr=part(hull,'auger',({shell,hoop,disc,put,bead})=>{
        disc(shadow,0,0,.044,.917,.475,half,0,28);
        hoop(alloy,0,0,.289,.779,.094,0,0,28);
        shell(iron,[[.209,.806],[.317,.764],[1.919,.026]],1,32,0,0,0,half);
        for(const s of sides){
          const path=[];
          for(let j=0;j<=60;j++){
            const t=j/60,a=t*11.74,r=.775*(1-t)+.038;
            path.push(new THREE.Vector3(s*r*Math.sin(a),s*r*Math.cos(a),.292+t*1.556));
          }
          put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),64,.081,7,false),gold,0,0,0);
        }
        for(let j=0;j<10;j++)bead(lip,.838*Math.cos(j*pi/5),.838*Math.sin(j*pi/5),.26,.045);
      });
      dr.position.set(0,.98,2);root.userData.drill=dr;
    }
    return {root,hull,turret,gun,lid,color,hatch:new THREE.Vector3(...hatch),kind};
  };
})();


const DRIVERS = {
  pip: { name: 'Pip Marrow', line: 'Paper-round pilot. Panics early, aims late.', coat: 0x5a7a4a, skin: 0xd9a078, leg: 0x34465c },
  oda: { name: 'Oda Brick', line: 'Shipyard welder. Never lifts the visor.', coat: 0xb8742a, skin: 0x8a5a3c, leg: 0x3f3a36 },
  fenn: { name: 'Fenn Tully', line: 'Storm chaser. Owns one very long scarf.', coat: 0x3f6f86, skin: 0xe8b993, leg: 0x4a3c55 },
  gus: { name: 'Gus Halloway', line: 'Retired baker. Wears the stock pot.', coat: 0xd8d0bc, skin: 0xc98a66, leg: 0x6b3530 },
};
// The drivers share their animation pivots, but each has a different sculpt.
// Bake the small pieces once per rigid bone. Cloned drivers share the vertex buffers.
const CrewArt=(()=>{
 const library=new Map(),paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.035});
 const ink=0x1a1220,leather=0x552f29,brass=0xffad39,steel=0x66869a,light=0xffedc4,white=0xfff9ed;
 const make=(key,draw)=>{
   if(!library.has(key)){
    const pos=[],nor=[],col=[],idx=[];
    const piece=(geo,c,x,y,z,sx=1,sy=1,sz=1,rz=0,rx=0,ry=0)=>{
      const base=pos.length/3,colour=new THREE.Color(c);
      geo.scale(sx,sy,sz);if(rz)geo.rotateZ(rz);if(rx)geo.rotateX(rx);if(ry)geo.rotateY(ry);geo.translate(x,y,z);
      const p=geo.attributes.position,n=geo.attributes.normal;
      for(let i=0;i<p.count;i++){
        pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));
        const ao=.88+.12*n.getY(i);
        col.push(colour.r*ao,colour.g*ao,colour.b*ao);
      }
      if(geo.index)for(const i of geo.index.array)idx.push(i+base);
      else for(let i=0;i<p.count;i++)idx.push(i+base);
      geo.dispose();
    };
    const oval=(c,x,y,z,a,b,d,rz=0,rx=0,ry=0,n=12)=>piece(new THREE.SphereGeometry(1,n,Math.max(6,n*.65|0)),c,x,y,z,a,b,d,rz,rx,ry);
    const line=(c,r,points)=>piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v))),Math.max(6,points.length*2),r,7,false),c,0,0,0);
    const ring=(c,x,y,z,a,b,w,rx=0,ry=0)=>piece(new THREE.TorusGeometry(1,w,7,24),c,x,y,z,a,b,a,0,rx,ry);
    // Horizontal elliptical sections [height,width,depth,forward offset,side offset].
    const form=(c,rows,n=20)=>{
      const pts=[],faces=[];
      rows.forEach(([y,w,d,z=0,x=0],j)=>{
        for(let i=0;i<n;i++){
          let t=i*Math.PI*2/n;
          pts.push(x+Math.sin(t)*w,y,z+Math.cos(t)*d);
          if(!j)continue;
          const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;
          faces.push(a,b,a+n,b,b+n,a+n);
        }
      });
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setIndex(faces);geo.computeVertexNormals();
      piece(geo,c,0,0,0);
    };
    draw(oval,line,ring,form);
    const geo=new THREE.BufferGeometry();
    for(const [k,arr] of Object.entries({position:pos,normal:nor,color:col}))geo.setAttribute(k,new THREE.Float32BufferAttribute(arr,3));
    geo.setIndex(idx);library.set(key,geo);
   }
   const mesh=new THREE.Mesh(library.get(key),paint);mesh.castShadow=true;return mesh;
 };
 return function sculpt(id){
  const pip=id==='pip',oda=id==='oda',gus=id==='gus',fenn=id==='fenn';
  const d=DRIVERS[id],tall=fenn?1.12:oda?.94:1,wide=oda?1.19:gus?1.12:fenn?.94:1;
  const skin=pip?0xffaf73:gus?0xe8a373:fenn?0xffc299:d.skin;
  const coat=pip?0x376354:oda?0xed7819:fenn?0x1d8da5:0xffe6bf;
  const band=pip?0xffba21:fenn?0xf23a2b:oda?0x2d3b49:0xbf2c20;
  const hair=pip?0x512321:fenn?0x892933:0xe9ddd1;
  const pants=pip?0x254058:oda?0x303344:fenn?0x2a3050:0x49303c;
  const group=(parent,x,y,z)=>{const a=new THREE.Group();a.position.set(x,y,z);parent.add(a);return a};
  const g=new THREE.Group(),body=group(g,0,.72*tall,0),head=group(body,0,.82*tall+.12,0);
  g.userData.driver=id;
  const part=(parent,key,draw)=>{const m=make(id+key,draw);parent.add(m);return m};
  part(body,'jacket',(o,l,r,f)=>{
    f(coat,[[.02,0,0],[.045,.24,.195],[.105,.305,.235],[.25,.31,.248],[.39,gus?.321:.287,.244],[.545,.31,.236],[.644,.322,.2],[.71,.221,.162],[.74,0,0]]);
    f(pants,[[-.081,0,0],[-.045,.208,.151],[.06,.286,.2],[.138,.256,.2],[.18,0,0]]);
    f(leather,[[.095,.272,.211],[.11,.314,.244],[.195,.318,.248],[.211,.286,.214]]);
    o(brass,0,.156,.246,.086,.061,.019);o(ink,0,.156,.259,.055,.033,.012);
    o(skin,0,.773,0,.158,.18,.135);
    if(gus||oda) {
      const apron=gus?0xc33821:0x543736;
      f(apron,[[.01,0,0,.15],[.043,.255,.091,.171],[.26,.28,.11,.173],[.58,.204,.082,.165],[.625,.17,.085,.13],[.65,0,0,.105]]);
      for(let s of [-1,1]){
        l(apron,.041,[[s*.132,.52,.201],[s*.165,.673,.155],[s*.188,.702,.01]]);
        o(brass,s*.14,.567,.236,.028,.028,.012);
      }
      l(gus?light:0xb97844,.012,[[-.145,.307,.251],[0,.285,.285],[.145,.307,.251]]);
      if(gus) for(let j=0;j<3;j++)o(light,(j-1)*.059,.436,.26,.025,.073,.02,(1-j)*.46);
      else for(const s of [-1,1])l(0x986047,.019,[[s*.128,.41,.258],[0,.33,.278],[-s*.119,.248,.276]]);
    }else{
      l(0x182439,.018,[[0,.21,.25],[0,.46,.245],[0,.69,.19]]);
      for(let s of [-1,1]){
        l(leather,.038,[[s*.22,.19,.175],[s*.195,.46,.185],[s*.23,.66,.136],[s*.24,.66,-.13]]);
        o(brass,s*.199,.482,.207,.04,.027,.02);
        o(pip?0x234b41:0x155671,s*.115,.33,.22,.077,.081,.031);
        o(coat,s*.114,.364,.24,.084,.032,.02);
        o(brass,s*.116,.355,.261,.013,.013,.009);
      }
    }
    for(let i=0;i<2;i++)o(i?band:shade(band,.64),0,.695+i*.074,0,.313-i*.022,.091,.293,(i?1:-1)*.11);
    if(pip||fenn)o(band,.234,.725,.15,.117,.091,.104);
  }).scale.set(wide,tall,wide);
  part(head,'face',(o,l,r,f)=>{
   if(oda){
     f(0x233141,[[-.165,0,0],[-.136,.206,.193,.054],[-.058,.29,.291,.033],[.278,.37,.354],[.464,.335,.325],[.556,.239,.23],[.59,0,0]],28);
     f(0xff9821,[[.305,.373,.361],[.418,.397,.38],[.53,.357,.333],[.628,.276,.261],[.687,.131,.126],[.695,0,0]],30);
     r(0xf9750d,0,.343,0,.414,.393,.082,Math.PI/2);
     l(0xffbf36,.043,[[0,.41,.374],[0,.616,.281],[0,.702,.018],[0,.62,-.25]]);
     o(ink,0,.192,.301,.348,.169,.103,0,0,0,22);
     o(0x2f8193,0,.195,.32,.32,.131,.105,0,0,0,22);
     o(0x073344,0,.187,.33,.298,.111,.109,0,0,0,24);
     o(0x00c5cb,0,.2,.365,.276,.072,.088,0,0,0,22);
     o(0x9ffff2,-.08,.226,.408,.134,.016,.047,.03);
     for(const s of [-1,1]){
       o(ink,s*.333,.148,-.025,.105,.164,.155);o(steel,s*.393,.148,-.025,.063,.111,.105);
       o(brass,s*.432,.148,-.025,.035,.063,.058);
       o(0x48515a,s*.184,-.014,.297,.095,.102,.069,0,0,s*.45);
       for(let j=0;j<3;j++)o(ink,s*.194,.024-j*.036,.351,.061,.011,.021,0,0,s*.45,8);
     }
     o(0x101a24,0,-.038,.311,.107,.099,.063);
     o(0xf0831b,0,-.04,.362,.068,.066,.015);
     return;
   }
   f(skin,[[-.139,0,0,.062],[-.124,.123,.114,.068],[-.082,.226,.217,.045],[.01,.31,.281,.022],[.112,.352,.318,.006],[.255,.345,.317],[.385,.329,.285],[.466,.263,.236],[.535,.12,.143],[.54,0,0]],30);
   for(const s of [-1,1]){
    o(skin,s*.344,.105,0,.082,.099,.061);o(0xc36850,s*.371,.108,.043,.039,.056,.018);
    o(hair,s*.303,.194,-.075,.061,.15,.197,s*.12);
    
    if(!gus) for(let i=0;i<3;i++)o(0xb35737,s*(.168+.029*i),.066+i%2*.017,.279-i*.019,.009,.009,.009,0,0,0,7);
    l(gus?0xeee1c8:hair,gus?.035:.024,[[s*.054,gus?.297:fenn?.287:.259,.326],[s*.138,fenn?.317:.297,.305],[s*.211,gus?.279:.308,.249],[s*.256,gus?.257:.296,.211]]);
   }
   o(0xe1825b,0,.083,.32,gus?.105:.059,gus?.073:.045,gus?.079:.049);
   o(skin,0,.095,.326,gus?.101:.05,gus?.069:.037,gus?.073:.044);
   // Curved smile, teeth and lower lip.
   if(fenn){
     l(0x702633,.012,[[-.123,.012,.287],[-.074,-.004,.306],[0,-.012,.309],[.081,.002,.303],[.132,.033,.284]]);
     o(0xb95242,0,-.026,.298,.05,.009,.012);
   }else{
   o(0x511d24,0,-.008,.292,.137,.064,.021,.09,-.23);
   o(0xd4564b,.01,-.039,.306,.068,.022,.009,.08,-.24);
   o(white,0,.016,.312,.115,.021,.012,.09,-.17);
   for(const s of [-1,1])l(0x61252a,.012,[[s*.104,.011,.302],[s*.162,.033+.012*s,.271]]);
   }

   if(pip){
     const cap=0x663827;
     o(cap,0,.298,-.055,.387,.346,.368,0,0,0,24);
     for(const s of [-1,1]){
       o(cap,s*.341,.151,-.053,.095,.193,.127);
       o(ink,s*.382,.126,-.035,.079,.13,.121);
       o(0x92613a,s*.419,.126,-.035,.053,.106,.096);
       o(brass,s*.458,.126,-.035,.023,.05,.05);
     }
     r(0x35222a,0,.394,-.038,.386,.36,.078,Math.PI/2);
     l(brass,.022,[[-.073,.484,.366],[0,.515,.374],[.073,.484,.366]]);
     for(let s of [-1,1]){
       o(leather,s*.164,.478,.264,.17,.163,.067,0,-.28,s*.28);
       r(brass,s*.169,.491,.306,.139,.137,.178,-.31,s*.31);
       o(0x13394c,s*.171,.493,.305,.123,.123,.06,0,-.31,s*.31,18);
       o(0x207c92,s*.174,.519,.338,.101,.063,.029,.33,-.26,s*.31);
       o(0xbbf6ff,s*.168-.031,.535,.363,.045,.013,.012,.51);
     }
     for(const [x,y,a,z] of [[-.26,.33,.31,.16],[-.195,.336,-.43,.235],[-.057,.365,-.52,.279],[.094,.352,-.64,.286],[.231,.326,.34,.197]]){
       o(hair,x,y,z,.082,.114,.064,a);
       o(0x80402a,x-.02,y+.023,z+.041,.047,.063,.019,a);
     }
   }
   if(fenn){
     for(const s of [-1,1]){
       o(hair,s*.29,.034,-.107,.11,.286,.22,-s*.2);
       o(0xa73529,s*.32,.171,.098,.058,.197,.09,s*.16);
     }
     o(hair,-.205,.34,.229,.197,.076,.085,.32);
     for(let i=0;i<5;i++)o(hair,.297+i*.027,-.116-i*.081,-.13-i*.065,.113-i*.012,.094,.1,(i%2-.5)*.8);
     o(band,.43,-.445,-.437,.086,.057,.07);
     f(0x19455f,[[.339,.37,.352],[.468,.383,.333],[.542,.351,.322],[.602,.299,.284],[.662,.225,.21],[.699,.151,.133],[.73,0,0]],32);
     r(0x123446,0,.399,0,.351,.322,.18,Math.PI/2);
     r(0x37b8cb,0,.438,0,.399,.375,.046,Math.PI/2);
     o(0xffcc66,0,.4,.369,.057,.062,.025);
     o(0xf53f24,.038,.752,-.019,.129,.125,.122);
     for(let i=0;i<8;i++)o(0xff5b34,.038+Math.sin(i*.785)*.083,.752+Math.cos(i*.785)*.081,.018,.062,.058,.052);
   }
   if(gus){
     for(const s of [-1,1]){
       o(hair,s*.135,.031,.331,.164,.063,.065,-s*.28);
       o(0xfff1de,s*.215,.024,.314,.087,.042,.049,s*.34);
       o(0xe3c7b1,s*.275,.213,-.04,.131,.157,.127);
     }
     f(0x9ab3bf,[[.34,.371,.342],[.408,.378,.359],[.596,.365,.346],[.65,.336,.32],[.676,.304,.301],[.681,0,0]],28);
     r(0xd1e4e6,0,.34,0,.376,.349,.067,Math.PI/2);
     r(0x486074,0,.389,0,.374,.352,.032,Math.PI/2);
     for(const s of [-1,1]){
       l(0x475161,.027,[[s*.34,.464,.067],[s*.463,.481,.071],[s*.505,.503,0],[s*.458,.506,-.086],[s*.326,.481,-.085]]);
       o(0x536e7d,s*.293,.488,.218,.026,.023,.023);
     }
     o(0xd6e7e9,-.173,.502,.309,.021,.086,.016,0,0,-.45);
   }
  });
  const eyes=group(head,0,.171,0);
  if(!oda)part(eyes,'eyes',(o,l)=>{
    for(let s of [-1,1]){
      const x=s*.133;
      o(ink,x,.004,.293,.096,.092,.044,.095*s,0,.35*s,18);
      o(white,x,-.006,.296,.092,.085,.048,.095*s,0,.35*s,18);
      o(fenn?0x075065:0x643124,s*.118,-.004,.339,.051,.067,.018,0,0,.34*s,16);
      o(ink,s*.117,.001,.346,.043,.058,.015,0,0,.33*s,16);
      o(0xffffff,s*.115-.014,.027,.362,.014,.017,.007);
      o(light,s*.111+.013,-.024,.36,.007,.007,.005);
      if(fenn)l(ink,.012,[[s*.184,.048,.293],[s*.248,.059,.236]]);
    }
  });
  if(fenn||pip){
    const scarf=group(body,.161,.733*tall,-.171);
    g.userData.scarf=scarf;
    {
      for(let j=0;j<2;j++){
        const mesh=make(id+'tail'+j,(a,b,c,shape)=>{
          const rows=[];
          for(let i=0;i<=14;i++){
            const t=i/14;
            rows.push([t*(fenn?1.29:.84)*(j?.71:1),i===14?.009:.098-.032*t,.022,.09*Math.sin(t*7+j*.91)+.28*t,.32*t+(j?-.25:.16)*t]);
          }
          shape(band,rows,10);
        });
        mesh.rotation.x=-Math.PI/2;scarf.add(mesh);
      }
    }
  }
  function limb(side,leg){
    const length=(leg?.72:.66)*tall,half=length/2;
    const a=group(body,side*(leg?.148:.317)*wide,leg?.02:.604*tall,0);
    const b=group(a,0,-half,0);a.userData.k=b;
    const cloth=leg?pants:coat,size=(leg?.134:.123)*wide;
    part(a,leg?'thigh':'sleeve',(o,l,r,f)=>{
      f(cloth,[[-half-.055,0,0],[-half,.78*size,.84*size],[-half*.58,.97*size,size],[-.056,size,size],[.033,.94*size,.99*size],[.088,.68*size,.71*size],[.109,0,0]],14);
      if(!leg){
        r(band,0,-.124,0,size*.94,size*.94,.098,Math.PI/2);
        r(shade(coat,.51),0,-half+.046,0,size*.82,size*.82,.113,Math.PI/2);
      }
    });
    part(b,leg?'boot':'glove',(o,l,r,f)=>{
      o(cloth,0,-half*.24,0,size*.79,half*.57,size*.81);
      if(leg){
        o(0x1b2532,0,-.036,.071,.091,.092,.061);
        f(leather,[[-half+.014,0,0],[-half+.046,.113,.124],[-half+.14,.119,.119],[-half+.187,.126,.126],[-half+.211,0,0]],14);
        r(0x996145,0,-half+.162,0,.118,.121,.137,Math.PI/2);
        o(0x291e27,0,-half+.01,.074,.129,.063,.209);
        o(leather,0,-half+.054,.07,.124,.084,.197);
        for(let i=0;i<2;i++)o(0xb28b60,0,-half+.13-i*.026,.109+i*.068,.07,.012,.018);
      }else{
        o(0x38222a,0,-half*.76,.009,.113,half*.52,.109);
        r(leather,0,-half*.58,0,.112,.112,.138,Math.PI/2);
        r(0xbb7243,0,-half*.62,0,.112,.112,.081,Math.PI/2);
        for(let i=-1;i<=1;i++)o(leather,0,-half*1.04,.017+i*.059,.109,.064,.043,0,0,0,10);
      }
    });
    if(!leg)part(b,'thumb'+side,(o)=>o(0x72412d,-side*.079,-half+.025,.081,.054,.083,.061,side*.4));
    return a;
  }
  const aL=limb(1,false),aR=limb(-1,false),lL=limb(1,true),lR=limb(-1,true);
  head.userData.top=fenn?.90:oda?.755:.69;
  return {g,body,head,eyes,aL,aR,lL,lR,tall};
 };
})();
function buildDriver(id) {
  const {g,body,head,eyes,aL,aR,lL,lR,tall}=CrewArt(id),K=mat(0x3c2b21,.76,0);

  const um = new THREE.Group(); um.visible = false; um.position.y = 1.2; body.add(um); add(um, cyl(0.02, 0.02, 1.5, 6), K, 0, 0.2); add(um, new THREE.SphereGeometry(1.1, 12, 6, 0, 6.29, 0, 1.15), mat(0xc4472e, 0.8, 0, { side: THREE.DoubleSide, flatShading: true }), 0, -0.1);
  const stars = new THREE.Group(); stars.visible = false; stars.position.y = head.userData.top + .14; head.add(stars); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, r = i % 2 ? 0.045 : 0.11; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(r, 0); } for (let i = 0; i < 4; i++) add(stars, new THREE.ExtrudeGeometry(st, { depth: 0.03, bevelEnabled: false }), mat(0xffd34a, 0.4, 0, { emissive: 0xffb020, emissiveIntensity: 0.8 }), Math.cos(i * 1.57) * 0.42, 0, Math.sin(i * 1.57) * 0.42);
  g.scale.setScalar(1.15); return { g, body, head, eyes, aL, aR, lL, lR, um, stars, by: 0.72 * tall };
}
function poseDriver(d, mode, t) {
  const r = (o, x, z = 0, k = 0) => { o.rotation.set(x, 0, z); o.userData.k.rotation.x = k; }; d.um.visible = mode === 'umbrella'; d.stars.visible = mode === 'dizzy'; d.body.rotation.set(0, 0, 0); d.body.position.y = d.by; d.head.rotation.set(0, 0, 0);
  d.aR.userData.k.rotation.z = d.aL.userData.k.rotation.z = 0; d.eyes.scale.y = mode === 'dizzy' ? .19 : 1 - .95 * Math.exp(-Math.pow((t % 3.8 - 2.74) / .057, 2));
  if (mode === 'ride') { d.body.rotation.x = 0.35; d.body.position.y = d.by + 0.32; const p = t * 14; r(d.lL, -1.15 + Math.sin(p) * 0.45, 0, 1.25 - Math.sin(p) * 0.4); r(d.lR, -1.15 - Math.sin(p) * 0.45, 0, 1.25 + Math.sin(p) * 0.4); r(d.aL, -1.5, 0.1, -0.2); r(d.aR, -1.5, -0.1, -0.2); d.head.rotation.set(-0.3, Math.sin(t * 7) * 0.6, 0); }
  else if (mode === 'dizzy') { d.body.rotation.x = 0.35; d.body.position.y = d.by + 0.32; r(d.lL, -1.1, 0, 1.2); r(d.lR, -1.1, 0, 1.2); r(d.aL, -1.4, 0.1); r(d.aR, -1.4, -0.1); d.head.rotation.set(Math.sin(t * 5) * 0.25, 0, Math.cos(t * 5) * 0.35); d.stars.rotation.y = t * 5; }
  else if (mode === 'run' || mode === 'panic') { const p = t * 15, s = Math.sin(p); d.body.rotation.x = 0.22; d.body.position.y = d.by + Math.abs(Math.cos(p)) * 0.12; r(d.lL, -s * 1.05, 0, 0.5 + Math.max(0, s) * 0.9); r(d.lR, s * 1.05, 0, 0.5 + Math.max(0, -s) * 0.9); if (mode === 'run') { r(d.aL, s, 0.12, -1.2); r(d.aR, -s, -0.12, -1.2); } else { r(d.aL, -2.8 + Math.sin(t * 23) * 0.5, 0.45); r(d.aR, -2.8 + Math.cos(t * 21) * 0.5, -0.45); d.head.rotation.y = Math.sin(t * 9) * 0.7; } }
  else if (mode === 'air') { r(d.lL, -0.6 + Math.sin(t * 18) * 0.7, 0.2, 0.7); r(d.lR, -0.6 - Math.sin(t * 18) * 0.7, -0.2, 0.7); r(d.aL, -2.4 + Math.sin(t * 25) * 0.6, 0.5); r(d.aR, -2.4 - Math.sin(t * 25) * 0.6, -0.5); }
  else if (mode === 'umbrella') { d.aL.rotation.set(-3.0, 0, -0.35); d.aR.rotation.set(-3.0, 0, 0.35); d.aL.userData.k.rotation.x = d.aR.userData.k.rotation.x = 0; r(d.lL, Math.sin(t * 3) * 0.3, 0, 0.3); r(d.lR, -Math.sin(t * 3) * 0.3, 0, 0.3); d.body.rotation.z = Math.sin(t * 2) * 0.15; }
  else { d.body.position.y = d.by + Math.sin(t * 2.2) * 0.012; r(d.lL, 0, 0.05); r(d.lR, 0, -0.05); r(d.aL, -0.1, 0.14, -0.35); r(d.aR, -0.1, -0.14, -0.35); d.head.rotation.set(.027*Math.sin(t*2.2), Math.sin(t*.8)*.29, .052*Math.sin(t*1.1)); d.aL.rotation.z += .05*Math.sin(t*2.2);
    const who=d.g.userData.driver; if(who==="pip"){r(d.aR,.14,-.38,-1.02);d.head.rotation.z+=.076;}
    if(who==="oda"){r(d.aL,.17,.28,-.45);r(d.aR,.17,-.28,-.45);d.head.rotation.x+=.048;}
    if(who==="fenn"){r(d.aL,.25,.68,-.82);d.aL.userData.k.rotation.z=-1.24;d.head.rotation.z-=.105;}
    if(who==="gus"){r(d.aR,-.31,-.5,-1.28);d.aR.userData.k.rotation.z=.84;d.head.rotation.z+=.06;} }
  const s = d.g.userData.scarf; if (s) s.rotation.set(0.25 + Math.sin(t * 8) * 0.18, 0, Math.sin(t * 5) * 0.12);
}
// Cast-metal components are batched by moving part. Vertex paint keeps the
// eight-player drop light, even with separate rims, hubs, cleats and bolts.
const cargoFinish=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.18});
const cargoMeshes=new Map();
function casting(parent,build,key){
  if(key&&cargoMeshes.has(key))return add(parent,cargoMeshes.get(key),cargoFinish);
  const pos=[],normal=[],rgb=[],M=new THREE.Matrix4(),N=new THREE.Matrix3(),v=new THREE.Vector3();
  function piece(c,geo,x,y,z,rx=0,ry=0,rz=0){
    M.makeRotationFromEuler(new THREE.Euler(rx,ry,rz));M.setPosition(x,y,z);N.getNormalMatrix(M);
    const paint=new THREE.Color(c),a=geo.attributes;
    for(let i=0;i<(geo.index?.count||a.position.count);i++){
      const j=geo.index?geo.index.getX(i):i;
      v.fromBufferAttribute(a.position,j).applyMatrix4(M);pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(a.normal,j).applyMatrix3(N);normal.push(v.x,v.y,v.z);
      rgb.push(paint.r,paint.g,paint.b);
    }
    geo.dispose();
  }
  const block=(c,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>piece(c,box(w,h,d),x,y,z,rx,ry,rz);
  const bead=(c,x,y,z,w,h,d)=>piece(c,ball(1,10).scale(w,h,d),x,y,z);
  function bar(c,A,B,r){
    const a=V3(...A),b=V3(...B),u=b.clone().sub(a),L=u.length();
    const rot=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0,1,0),u.normalize()));
    a.lerp(b,.5);piece(c,cyl(r,r,L,8),a.x,a.y,a.z,rot.x,rot.y,rot.z);
  }
  build(block,piece,bead,bar);
  const geo=new THREE.BufferGeometry();
  for(const [key,data] of [['position',pos],['normal',normal],['color',rgb]])geo.setAttribute(key,new THREE.Float32BufferAttribute(data,3));
  if(key)cargoMeshes.set(key,geo);return add(parent,geo,cargoFinish);
}
function buildBike(color){
  const g=new THREE.Group(),K=0x17202b,S=0xb3cad1,G=0xffb524,P=shade(color,1.42),half=Math.PI/2;
  g.userData.w=[];
  for(const z of [-.68,.74]){
    const hub=new THREE.Group();hub.position.set(0,.44,z);g.add(hub);g.userData.w.push(hub);
    casting(hub,(b,p,o,rod)=>{
      for(const [tone,r,w] of [[K,.377,.067],[0xefe6c0,.346,.041],[P,.302,.026]])p(tone,new THREE.TorusGeometry(r,w,7,30),0,0,0,0,half);
      for(let j=0;j<7;j++){
        const a=j*Math.PI/7,Y=.32*Math.sin(a),Z=.32*Math.cos(a);
        rod(S,[0,-Y,-Z],[0,Y,Z],.011);
      }
      o(G,0,.2,.24,.055,.05,.058);p(K,cyl(.085,.085,.29,10),0,0,0,0,0,half);
      p(S,cyl(.05,.05,.32,10),0,0,0,0,0,half);
    },"rim:"+color);
  }
  casting(g,(b,p,o,rod)=>{
    for(const s of [-1,1]){
      rod(P,[s*.116,.44,-.68],[0,.93,-.26],.039);
      rod(P,[s*.116,.44,-.68],[0,.43,0],.039);
      rod(K,[s*.112,.44,.74],[s*.105,.76,.61],.043);
      rod(G,[s*.105,.76,.61],[0,1.02,.52],.055);
      rod(S,[0,1.18,.5],[s*.32,1.26,.435],.032);
      rod(K,[s*.24,1.26,.45],[s*.42,1.26,.425],.054);
      o(G,s*.42,1.26,.425,.032,.05,.05);
    }
    rod(P,[0,.43,0],[0,.96,-.26],.065);rod(P,[0,.43,0],[0,1,.52],.077);
    rod(P,[0,.94,-.26],[0,1.027,.52],.064);rod(S,[0,1,.52],[0,1.19,.49],.041);
    rod(G,[0,.62,.18],[0,.72,.26],.081);
    rod(K,[.083,.32,0],[.083,.385,-.68],.015);rod(K,[.083,.54,0],[.083,.5,-.68],.015);
    o(K,0,1.02,-.25,.182,.087,.231);o(0x9a5333,0,1.06,-.25,.175,.057,.216);
    o(G,.16,1.29,.49,.081,.083,.086);o(K,0,1.04,.61,.094,.099,.085);o(0xfff1a4,0,1.05,.664,.076,.08,.062);
    p(K,cyl(.144,.144,.16,14),0,.43,0,0,0,half);
    p(G,cyl(.105,.105,.18,14),0,.43,0,0,0,half);
  },"cycle:"+color);
  const crank=g.userData.crank=new THREE.Group();crank.position.y=.43;g.add(crank);
  g.userData.pedals=[];
  for(const side of [-1,1]){
    add(crank,box(.044,.17,.041),STEEL(),.116*side,.083*side,0);
    const pedal=add(crank,box(.155,.047,.12),DARK(),.17*side,.166*side,0);
    g.userData.pedals.push(pedal);
  }
  return g;
}

const CW=4.7,CH=4.3,CL=8.6;
const freightPrints=new Map();
function freightPrint(color,face){
  const key=color+':'+face;
  if(freightPrints.has(key))return freightPrints.get(key);
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d'),
    ink='#10212d',gold='#ffb612',milk='#fff2c8',steel='#9faeb0';
  canvas.width=face==='door'?256:768;canvas.height=384;
  const w=canvas.width,h=canvas.height,css=c=>'#'+c.toString(16).padStart(6,'0');
  function fill(c,x,y,W,H){g.fillStyle=c;g.fillRect(x,y,W,H)}
  function poly(c,pts){
    g.beginPath();for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    g.closePath();g.fillStyle=c;g.fill();
  }
  function disk(c,x,y,r){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill()}
  function bands(x,y,W,H){
    g.save();fill(ink,x-3,y-3,W+6,H+6);g.beginPath();g.rect(x,y,W,H);g.clip();
    for(let i=x-2*H;i<x+W;i+=H*1.72)poly(gold,[i,y+H,i+H*.75,y,i+H*1.54,y,i+H*.79,y+H]);
    g.restore();
  }
  const paint=g.createLinearGradient(0,0,0,h);
  for(const [k,f] of [[0,1.31],[.6,.96],[1,.54]])paint.addColorStop(k,css(shade(color,f)));
  fill(paint,0,0,w,h);
  for(let x=14;x<w-18;x+=face==='door'?58:54){
    fill('#160c204a',x,12,24,h-24);fill('#000e2452',x,12,5,h-24);fill('#fff6b93e',x+24,12,3,h-24);
  }
  for(const y of [0,h-19]){
    fill(ink,0,y,w,19);fill('#526675',0,y+3,w,7);
    for(let x=16;x<w;x+=60)disk(steel,x,y+9,3);
  }
  if(face==='door'){
    bands(9,303,w-18,38);bands(9,36,w-18,21);
    for(const y of [83,264]){fill(ink,0,y,w,20);fill(steel,0,y+2,w,5)}
    for(let i=0;i<2;i++)poly(milk,[63,205-i*50,128,165-i*50,193,205-i*50,193,232-i*50,128,194-i*50,63,232-i*50]);
  }else if(face==='deck'){
    for(const y of [30,h-57])bands(0,y,w,27);
    for(let x=115;x<690;x+=135)poly('#ffefbb98',[x,105,x+35,105,x+90,192,x+35,279,x,279,x+55,192]);
  }else{
    for(const y of [49,302]){
      fill(ink,0,y,w,34);fill(gold,0,y+4,w,23);fill('#ffeeb9',0,y+5,w,5);
    }
    for(const s of [-1,1]){
      g.save();g.translate(w/2,182);g.scale(s,1);
      for(let j=0;j<3;j++){
        const y=-52+j*34,end=241-34*j;
        poly(ink,[55,y,end,y,end-32,y+40,55,y+40]);
        poly(milk,[59,y+6,end-13,y+6,end-30,y+29,59,y+29]);
      }g.restore();
    }
    disk(ink,384,183,111);disk(gold,384,183,101);disk(ink,384,183,89);
    const star=[];for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?34:79;star.push(384+Math.sin(a)*r,183-Math.cos(a)*r)}
    poly(milk,star);
    bands(15,304,168,30);bands(w-183,304,168,30);
    fill(ink,44,106,82,60);fill(milk,48,110,74,52);
    for(let j=0;j<13;j++)fill(ink,53+j*5,115,1+j%4,39);
    for(let i=0;i<3;i++)fill(milk,w-116,224+i*12,68-i*11,5);
  }
  for(let i=1;i<200;i++){
    const x=(i*127.1)%w,y=(i*i*13.8)%h;
    fill(i%2?'#fff5bf42':'#2914204f',x,y,i%11+2,1.55);
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
  const surface=new THREE.MeshStandardMaterial({map:tex,roughness:.74,metalness:.08});
  freightPrints.set(key,surface);return surface;
}
function buildCrate(color){
  const g=new THREE.Group(),parts=[],K=0x122432,S=0x667c89,L=0xcad3ca,G=0xffae14,P=shade(color,.74);
  const panel=(obj,id,w,h,x,y,z,ax,ay,az=0)=>{
    const plane=add(obj,new THREE.PlaneGeometry(w,h),freightPrint(color,id),x,y,z,ax,ay,az);
    plane.castShadow=false;
  };
  function unit(x,y,z){
    const o=new THREE.Group();o.position.set(x,y,z);g.add(o);parts.push(o);return o;
  }
  for(const s of [-1,1]){
    const side=unit(s*(CW/2-.117),CH/2,0);
    casting(side,(b,p,o)=>{
      b(P,0,0,0,.21,CH-.22,CL-.24);
      for(const a of [-1,1]){
        b(K,0,a*2,0,.28,.25,CL);b(S,s*.142,a*2+.05,0,.019,.054,CL-.1);
        b(K,0,0,a*4.12,.36,CH,.34);
        b(S,s*.19,0,a*4.12,.03,CH-.5,.14);
        b(K,s*.155,0,a*2.88,.12,CH,.27);b(G,s*.222,0,a*2.88,.019,CH,.17);
        b(S,s*.21,-.57,a*2.88,.125,.51,.38);b(K,s*.28,-.57,a*2.88,.02,.28,.21);
        for(const y of [-1.89,1.89]){
          b(S,0,y,a*4.12,.52,.56,.52);b(G,s*.27,y,a*4.12,.05,.4,.36);
          o(K,s*.305,y,a*4.12,.027,.093,.092);o(L,s*.325,y+.018,a*4.12,.023,.047,.047);
        }
      }
    },"wall:"+s+":"+color);
    panel(side,'side',8.04,3.98,s*.111,0,0,0,s*Math.PI/2);
  }
  const lid=unit(0,CH-.093,0);
  casting(lid,b=>{
    b(K,0,0,0,CW,.18,CL);
    for(const a of [-1,1]){b(K,0,.022,a*2.88,CW,.19,.27);b(G,0,.125,a*2.88,CW,.022,.17)}
  },"deck");
  panel(lid,'deck',CL-.13,CW-.12,0,.098,0,-Math.PI/2,0,Math.PI/2);
  const base=unit(0,.09,0);casting(base,b=>{b(K,0,0,0,CW-.3,.18,CL);for(const s of [-1,1])b(S,s*1.22,.095,0,.45,.028,CL)},"bed");
  const back=unit(0,CH/2,-CL/2+.11);
  casting(back,b=>{b(P,0,0,0,CW-.25,CH-.25,.2);for(let i=0;i<3;i++)b(S,0,-1.47+1.47*i,-.12,CW-.2,.13,.06)},"rear:"+color);
  panel(back,'door',CW-.38,CH-.32,0,0,-.106,0,Math.PI);
  const doors=[-1,1].map(s=>{
    const door=unit(s*2.18,CH/2,CL/2);
    casting(door,(b,p,o)=>{
      b(K,-s*1.08,0,0,2.16,4.14,.18);
      for(const j of [0,1]){
        const x=-s*(.22+1.66*j);
        p(S,cyl(.078,.078,3.9,10),x,0,.193);
        p(L,cyl(.036,.036,3.9,7),x-.033,0,.255);
        for(const y of [-1.46,1.39]){
          b(K,x,y,.181,.35,.29,.26);b(G,x,y,.318,.29,.16,.032);
          b(S,-s*.07,y,0,.28,.5,.5);
        }
      }
      b(K,-s*1.58,-.54,.21,.76,.19,.2);b(G,-s*1.54,-.54,.326,.56,.1,.07);
      for(let j=0;j<4;j++)b(S,-s*1.06,-1.68+j*1.07,-.12,2.02,.108,.07);
    },"door:"+s);
    panel(door,'door',2.03,4,-s*1.08,0,.096,0,0);
    return door;
  });
  const lamp=mat(0xfff2d0,.4,0,{emissive:0xffdf9a,emissiveIntensity:2});
  add(g,box(1.5,.072,.46),lamp,0,CH-.22,1.6);
  const glow=new THREE.PointLight(0xffd08a,0,13,1.4);glow.position.set(0,CH-.85,2);g.add(glow);
  return {g,doors,glow,parts};
}


function dropCanopy(){
  const rig=new THREE.Group(), top=new THREE.Group(), pi=Math.PI;
  const silk=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.88,vertexColors:true});
  const v=[],colors=[];
  const point=(u,j)=>{
    const a=pi*u/6,b=pi*j/14,flute=Math.sin(pi*(u%1)),r=(5.28+.32*flute)*Math.sin(b);
    return [r*Math.cos(a),3.7*Math.cos(b)+.45*flute*Math.sin(b),r*Math.sin(a)];
  };
  for(let i=0;i<48;i++){
    const col=new THREE.Color([0xffae14,0xffefbf,0xff7322,0xffefbf][Math.floor(i/4)%4]);
    for(let j=0;j<7;j++){
      const a=point(i/4,j),b=point(i/4,j+1),c=point((i+1)/4,j),d=point((i+1)/4,j+1);
      for(const pt of [a,b,c,c,b,d]){v.push(...pt);colors.push(col.r,col.g,col.b)}
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const cloth=add(top,geo,silk);cloth.castShadow=false;rig.add(top);
  const cords=new THREE.BufferGeometry(),lines=new THREE.BufferAttribute(new Float32Array(12*6),3);
  cords.setAttribute('position',lines);
  const bundle=new THREE.LineSegments(cords,new THREE.LineBasicMaterial({color:0x35222a}));
  bundle.frustumCulled=false;rig.add(bundle);
  rig.userData.spread=(t,h)=>{
    const spread=smooth(.45,.99,t)*smooth(2,13,h);
    rig.visible=spread>.01;
    if(!rig.visible)return;
    const rise=2.2+spread*6.9;
    top.position.set(.9*Math.sin(t*2.7),rise,.6*Math.cos(t*2.2));
    top.scale.set(spread,Math.sqrt(spread),spread);
    for(let j=0;j<12;j++){
      const a=j*pi/6,dx=Math.cos(a),dz=Math.sin(a);
      lines.setXYZ(j*2,Math.sign(dx)*CW*.47,0,Math.sign(dz)*CL*.47);
      lines.setXYZ(j*2+1,top.position.x+dx*spread*5.28,rise,top.position.z+dz*spread*5.28);
    }
    lines.needsUpdate=true;
  };
  rig.position.y=CH;rig.visible=false;
  return rig;
}

function buildPlane() {
  // Stations along the +Z centreline. Round the nose, taper the tail, and
  // lift the rear belly for a short cargo ramp.
  const g=new THREE.Group(), hull=new THREE.Group(),pi=Math.PI;g.userData.props=[];
  const cream=0xffedbe,belly=0xb99c7e,ivory=0xfff9d9,navy=0x172b37,
    glass=0x15374b,amber=0xffab13,red=0xe74716,tin=0x677882,rubber=0x19212a;
  const paint=c=>mat(c,.63,.1,{emissive:c,emissiveIntensity:.13,fog:false});
  const piece=(geo,c,x=0,y=0,z=0,rx=0,ry=0,rz=0,parent=hull)=>add(parent,geo,paint(c),x,y,z,rx,ry,rz);
  function oval(c,x,y,z,w,h,d,parent=hull){
    return piece(ball(1,20),c,x,y,z,0,0,0,parent).scale.set(w,h,d);
  }
  function strut(c,a,b,r){
    const u=new THREE.Vector3(...a),v=new THREE.Vector3(...b),dir=v.clone().sub(u);
    u.lerp(v,.5);
    piece(cyl(r,r,dir.length(),8),c,u.x,u.y,u.z).quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  }
  function skin(c,points){
    const geo=new THREE.BufferGeometry(),indices=[];
    for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
    geo.setIndex(indices);geo.computeVertexNormals();
    add(hull,geo,mat(c,.55,.09,{emissive:c,emissiveIntensity:.16,fog:false,side:THREE.DoubleSide}));
  }
  const rings=[[-13.6,4,.09,.12],[-12.6,3.98,.68,.59],[-9.5,3.6,1.42,1.11],[-6,3,2,1.86],[-3,2.4,2.42,2.42],
    [5.8,2.4,2.52,2.52],[7.9,2.45,2.48,2.51],[9.2,2.42,2.39,2.37],[10.5,2.13,2.16,1.93],[11.7,1.97,1.72,1.51],[12.6,1.98,1.13,1.08],[13,2,.52,.57],[13.2,2,.06,.08]];
  const pt=([z,y,w,h],a)=>[Math.cos(a)*w,y+Math.sin(a)*h,z];
  for(let i=1;i<rings.length;i++)for(let j=0;j<28;j++){
    const a=pi*j/14,b=a+pi/14,l=rings[i-1],r=rings[i];
    skin(j<14?(j>2&&j<11?ivory:cream):j===14||j===27?amber:j===15||j===26?red:belly,
      [pt(l,a),pt(l,b),pt(r,b),pt(r,a)]);
  }
  oval(navy,0,2,12.95,.76,.61,.41);
  // A wraparound cockpit with light frames and reflected sky.
  for(const s of [-1,1]){
    const panes=[[[.09,3.1,11.86],[1.45,3.1,11.32],[1.23,4.32,9.73],[.09,4.52,9.86]],
      [[1.45,3.1,11.32],[2.30,3.06,9.32],[1.88,4.25,8.63],[1.23,4.32,9.73]],
      [[2.30,3.06,9.32],[2.49,3.06,7.44],[1.99,4.25,7.45],[1.88,4.25,8.63]]];
    for(const face of panes){
      const ps=face.map(([x,y,z])=>[x*s*1.065,y+.15,z+.22]);
      skin(glass,ps);
      for(let k=0;k<4;k++)strut(cream,ps[k],ps[(k+1)%4],.073);
    }
    strut(0x81d6e5,[s*.3,4.41,10.58],[s*1.05,4.34,10.54],.052);
    for(let j=0;j<6;j++){
      const z=5.96-1.6*j,X=s*(2.49-j*.018);
      oval(navy,X,2.96,z,.105,.39,.48);oval(0x467085,X+s*.065,3.06,z,.069,.203,.32);
    }
    strut(tin,[s*2.35,1.57,6.6],[s*2.35,1.57,-1.7],.047);
    // Light dihedral, rounded tips, amber leading edge.
    const wing=(x0,x1,y0,y1,z0,z1,w0,w1,h0,h1,c)=>{
      const section=(x,y,z,w,h,i)=>[s*x,y+h*Math.sin(i*pi/8),z+w*Math.cos(i*pi/8)];
      for(let i=0;i<16;i++){
        const a=k=>section(x0,y0,z0,w0,h0,k),b=k=>section(x1,y1,z1,w1,h1,k);
        skin(i===15||i===0?amber:i>=9&&c===cream?belly:c,[a(i),a(i+1),b(i+1),b(i)]);
      }
    };
    wing(0,14.4,4.47,5.25,2.14,1.1,3.44,1.77,.57,.29,cream);
    wing(14.4,15.2,5.25,5.32,1.1,1.05,1.77,1.69,.29,.26,red);
    wing(15.2,16.75,5.32,5.51,1.05,.94,1.69,1.36,.26,.23,amber);
    wing(16.75,17.41,5.51,5.6,.94,.9,1.36,.04,.23,.04,red);
    wing(0,6.9,4.01,4.42,-11,-11.8,1.98,.77,.24,.1,cream);
    wing(6.9,7.3,4.42,4.45,-11.8,-11.85,.77,.09,.1,.04,red);
    // Twin radial engines and wheeled undercarriage.
    const X=s*7.28,Y=4.18;
    oval(belly,X,Y,3.44,1.48,1.57,3.94);
    const drum=(col,r,d,z)=>piece(cyl(r,r,d,32),col,X,Y,z,pi/2);
    drum(navy,1.55,1.04,6.15);drum(amber,1.585,.44,6.47);drum(rubber,1.37,.17,6.75);
    for(let j=0;j<12;j++){
      const a=j*pi/6;
      piece(box(.2,.62,.22),tin,X+.91*Math.sin(a),Y+.91*Math.cos(a),6.86,0,0,-a);
    }
    const hub=new THREE.Group();hub.position.set(X,Y,7.38);g.add(hub);g.userData.props.push(hub);
    oval(tin,0,0,.03,.69,.69,.86,hub);oval(amber,0,0,.66,.42,.42,.33,hub);
    for(let j=0;j<3;j++){
      const a=j*2*pi/3;
      oval(navy,-2.14*Math.sin(a),2.14*Math.cos(a),0,.275,1.98,.11,hub);
      oval(amber,-3.78*Math.sin(a),3.78*Math.cos(a),.02,.201,.37,.11,hub);
      hub.children.at(-1).rotation.z=hub.children.at(-2).rotation.z=a;
    }
    for(const [inner,outer,opacity] of [[.5,4.1,.105],[3.92,4.1,.34],[3.1,3.18,.24]]){
      const disc=add(hub,new THREE.RingGeometry(inner,outer,64),new THREE.MeshBasicMaterial({color:ivory,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false,fog:false}));
      disc.castShadow=disc.receiveShadow=false;
    }
    const leg=s*5.96;
    strut(tin,[X,3.4,4.8],[leg,.32,4],.17);strut(navy,[X,3.6,2.1],[leg,.32,4],.115);
    piece(new THREE.TorusGeometry(.61,.29,10,22),rubber,leg,.29,4,0,pi/2);
    piece(cyl(.42,.42,.52,16),tin,leg,.29,4,0,0,pi/2);
  }
  piece(prof([[-13,3.92],[-6.3,4.2],[-8.9,6.03],[-10.86,9.51],[-12.63,9.52],[-13.1,8.53]],.54,.17),amber);
  for(const s of [-1,1]){
    skin(red,[[s*.29,4.48,-12.86],[s*.29,4.5,-11.97],[s*.29,9.45,-11.64],[s*.29,9.36,-12.59]]);
    const star=[];
    for(let i=0;i<10;i++){const a=i*pi/5,r=i%2?.54:1.28;star.push([s*.31,6.38+r*Math.cos(a),-10.59+r*Math.sin(a)])}
    for(let i=0;i<10;i++)skin(cream,[[s*.31,6.38,-10.59],star[i],star[(i+1)%10]]);
  }
  strut(navy,[0,3.76,-11],[0,2.13,-11.56],.13);
  piece(new THREE.TorusGeometry(.43,.2,9,16),rubber,0,2.02,-11.6,0,pi/2);
  // Batch the rigid airframe into one double-sided, vertex-coloured mesh.
  const verts=[],colors=[];
  for(const part of hull.children){
    part.updateMatrix();const geo=part.geometry,attr=geo.attributes.position,p=new THREE.Vector3(),c=part.material.color;
    for(let i=0;i<(geo.index?.count||attr.count);i++){
      p.fromBufferAttribute(attr,geo.index?geo.index.getX(i):i).applyMatrix4(part.matrix);
      verts.push(p.x,p.y,p.z);colors.push(c.r,c.g,c.b);
    }
    geo.dispose();
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  add(g,geo,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.72,fog:false}));
  return g;
}


function buildFlag(color) { // pole, swallow-tailed cloth and a soft beam to find it by; the cloth waves in waveFlag()
  const g = new THREE.Group(); add(g, cyl(0.07, 0.09, 5.4, 10), STEEL(), 0, 2.7, 0); add(g, ball(0.19, 10), mat(0xd9b24a, 0.3, 0.8), 0, 5.5, 0);
  const geo = new THREE.PlaneGeometry(2.7, 1.5, 12, 4), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = (p.getX(i) + 1.35) / 2.7, y = p.getY(i); p.setX(i, k * 2.7 - (k > 0.7 ? (1 - Math.abs(y) / 0.75) * (k - 0.7) * 2.6 : 0)); } geo.userData.x = Float32Array.from(p.array);
  g.userData.cloth = add(g, geo, new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.8, emissive: color, emissiveIntensity: 0.25 }), 0.08, 4.55, 0);
  const beam = g.userData.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 34, 16, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); beam.position.y = 17; g.add(beam); return g;
}
function waveFlag(g, t) { const geo = g.userData.cloth.geometry, p = geo.attributes.position, o = geo.userData.x; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(o[i * 3] * 2.6 - t * 6) * 0.13 * o[i * 3]); p.needsUpdate = true; geo.computeVertexNormals(); }
function buildBase(color, r) { // a ring of sandbags with four gaps to drive through, and a painted line
  const g = new THREE.Group(), bag = mat(0x7d6b4a, 0.95, 0); for (let i = 0; i < 24; i++) { if (i % 6 > 2) continue; const a = i / 24 * Math.PI * 2; for (let k = 0; k < (i % 6 === 1 ? 2 : 1); k++) add(g, pill(0.2, 0.55), bag, Math.sin(a) * r, 0.16 + k * 0.33, Math.cos(a) * r, 0, a, Math.PI / 2); }
  add(g, new THREE.TorusGeometry(r - 0.7, 0.09, 6, 48).rotateX(Math.PI / 2), mat(color, 0.6, 0, { emissive: color, emissiveIntensity: 0.7 }), 0, 0.1, 0); return g;
}
function buildChute(color) { // canopy and cords for a tank dropped back in
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.9, flatShading: true }), c = add(g, new THREE.SphereGeometry(4.6, 12, 5, 0, Math.PI * 2, 0, Math.PI * 0.42), m, 0, 5, 0); c.scale.y = 0.8;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, from = new THREE.Vector3(Math.sin(a) * 1.1, 1.6, Math.cos(a) * 1.1), to = new THREE.Vector3(Math.sin(a) * 4.4, 5.9, Math.cos(a) * 4.4), o = add(g, cyl(0.03, 0.03, from.distanceTo(to), 5), DARK()); o.position.lerpVectors(from, to, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize()); }
  return g;
}
