import * as T from 'three';
import {buildBus,poseBus} from './bus.js';
import {buildCycle,poseCycle,rollingHeight} from './cycles.js';
import {buildHelicopter,poseHelicopter} from './helicopter.js';
import {setFlight} from './flight.js';
import {stamp} from '../render/models.js';
import {Batch,tint} from '../render/geometry.js';
import {S,glazingMaterial} from '../render/surfaces.js';
import {shadowBlob} from '../game/actors.js';
import {hash,mix,clamp,smoothstep,rng,choose,dist2,damp,angDif,angDamp,TAU} from '../core/math.js';
import {MODELS} from './models.js';

const tire=0x1d1e23,black=0x192129,trim=0x293540,alloy=0xc4c6c6,glass=0x234151;

// Each ring repeats the same landmarks in order. Share normals across the
// grid so paint, glass and trim can change without splitting a curve.
function skin(b,rings,finish,wrap=true){
  const normals=rings.map(row=>row.map(()=>new T.Vector3()));
  const u=new T.Vector3(),v=new T.Vector3();
  const start=b.n.length,n=rings[0].length,edges=wrap?n:n-1;
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],d=rings[j];
    for(let i=0;i<edges;i++){
      const k=(i+1)%n;
      b.face(a[i],d[i],d[k],a[k],...finish(i,j));
      u.fromArray(d[k]).sub(v.fromArray(a[i]));
      v.set(a[k][0]-d[i][0],a[k][1]-d[i][1],a[k][2]-d[i][2]);
      u.cross(v).normalize();
      normals[j-1][i].add(u);normals[j][i].add(u);
      normals[j][k].add(u);normals[j-1][k].add(u);
    }
  }
  for(const row of normals)for(const normal of row)normal.setLength(127);
  let offset=start;
  for(let j=1;j<rings.length;j++)for(let i=0;i<edges;i++){
    const k=(i+1)%n;
    for(const normal of [normals[j-1][i],normals[j][i],normals[j][k],normals[j-1][k]]){
      normal.toArray(b.n,offset);offset+=3;
    }
  }
}
function cap(b,ring,centre,c,reverse=false,tex=0){
  for(let i=0;i<ring.length;i++){
    const a=ring[i],d=ring[(i+1)%ring.length];
    if(reverse)b.tri(centre,d,a,c,tex);
    else b.tri(centre,a,d,c,tex);
  }
}

// Rounded rectangular lenses and bumper inserts, with a bevel on both ends.
function insert(b,x,y,z,w,h,d,c,tex=0){
  const r=Math.min(w*.17,h*.4),rim=Math.min(.012,d*.27,r*.6);
  const rings=[[-d/2,rim],[0,0],[d/2,rim]].map(([depth,inset])=>{
    const ring=[];
    for(let i=0;i<4;i++)for(let j=0;j<=3;j++){
      const a=(i+j/3)*Math.PI/2;
      ring.push([x+(i<2?1:-1)*(w/2-r)+Math.sin(a)*(r-inset),
        y+(i===0||i===3?1:-1)*(h/2-r)+Math.cos(a)*(r-inset),z+depth]);
    }
    return ring;
  });
  skin(b,rings,()=>[c,tex]);
  cap(b,rings[0],[x,y,z-d/2],c,false,tex);
  cap(b,rings[2],[x,y,z+d/2],c,true,tex);
}

function wheel(b,R,s,detail){
  const n=detail?48:16;
  const point=(r,x,a)=>[s*x,s*Math.sin(a)*r,Math.cos(a)*r];
  const profile=[[.91,-.104],[1,-.078],[1,.078],[.976,.105],[.918,.119],[.69,.122],[.622,.126],[.586,.096]];
  const rings=profile.map(([r,x])=>Array.from({length:n},(_,i)=>point(r*R,x,i*TAU/n)));
  const colours=[null,tire,0x1c2024,tire,tire,0x27292c,alloy,0x888a88];
  skin(b,rings,(_,j)=>[colours[j]]);
  cap(b,rings[0],[-s*.104,0,0],tire);
  cap(b,rings.at(-1),[s*.096,0,0],detail?0x5d5a58:trim,true);
  for(let i=0;i<5;i++){
    const a=i*TAU/5;
    b.beam(point(.026,.13,a),point(R*.65,.12,a+.08),.035,.035,0xdbdbd7);
    if(detail)b.beam(point(.04,.126,a),point(R*.639,.12,a-.18),.018,.018,0x8d9599);
  }
  b.ell(s*.128,0,0,.022,.055,.055,0x9fa3a8,7,4);
  if(detail){
    b.ell(s*.153,0,0,.005,.028,.028,0x333a42,12,6);
    for(let i=0;i<5;i++){
      const p=point(.041,.15,i*TAU/5+.42);
      b.ell(...p,.008,.007,.007,0x484742,8,4);
    }
    for(let i=0;i<24;i++){
      const p=point(.498*R,.099,i*TAU/24);
      b.ell(...p,.0025,.005,.005,0x242527,6,3);
    }
    insert(b,s*.106,-.011,R*.457,.017,.131,.052,0x973b2e);
  }
}
function wheelArch(b,s,x,z,R,c){
  // Roll the outer lip back into the shoulder and tuck its dark inner
  // edge behind the tyre. Both ends close just below axle height.
  const profile=[[.035,.035],[.031,.051],[.014,.065],[-.045,.076],
    [-.093,.037],[-.092,-.005],[.009,.008],[.029,.017]];
  if(s<0)profile.reverse();
  const segments=32;
  const sections=Array.from({length:segments+1},(_,i)=>{
    const a=Math.PI*i/segments;
    return profile.map(([dx,dr])=>[s*(x+dx),R-.02+Math.sin(a)*(R+dr),z+Math.cos(a)*(R+dr)]);
  });
  skin(b,sections,i=>[profile[i][1]+profile[(i+1)%profile.length][1]<.04?tire:c]);
  cap(b,sections[0],[s*x,R-.02,z+R+.035],c);
  cap(b,sections.at(-1),[s*x,R-.02,z-R-.035],c,true);
}
// The glass and roof geometry doubles as the walkable top of the vehicle.
export const PROFILES=MODELS.map((spec,model)=>{
  if(spec.bus)return {baseFront:-3.715,baseRear:3.707,roofFront:-3.457,roofRear:3.607,belt:2.384};
  if(spec.flight)return {baseFront:-2.53,baseRear:2.46,roofFront:-1.2,roofRear:1.18,belt:1.54};
  const van=model===3,hatch=model===1,rs=model===4,B=spec.len*.5;
  return {baseFront:van?-1.749:rs?-1.485:-1.19,
    baseRear:van?B-.069:hatch?B-.108:rs?1.95:1.532,
    roofFront:van?-1.15:rs?-.495:-.493,
    roofRear:van?B-.115:hatch?1.348:rs?.57:model===0?.698:1.044,
    belt:spec.hood+(van?.16:.048)};
});
// A single perimeter links both windscreens to the door glass. The lowest
// ring sits inside the shoulder, including where the bonnet falls away.
function cabin(b,c,model,divider){
  const {w,roof}=MODELS[model],van=model===3,gt=model===0,rs=model===4;
  const {baseFront,baseRear,roofFront,roofRear,belt}=PROFILES[model];
  const side=w/2-.059,top=side-(van?.05:.133);
  const across=[-1,-.925,-.6,0,.6,.925,1];
  const depth=6,bow=van?.026:.074;
  const sections=[[-.14,0,-.045],[0,0,0],[.022,.035,.005],
    [(roof-belt)*.5,.46,.022],[roof-belt-.096,.91,.012],
    [roof-belt-.064,1,0],[roof-belt-.048,1,-.018,.024],[roof-belt-.041,1,-.049,.061]];
  const rings=sections.map(([height,t,bulge,inset=0])=>{
    const x=mix(side,top,t)+bulge,y=belt+height;
    const f=mix(baseFront,roofFront,t)+inset,r=mix(baseRear,roofRear,t)-inset;
    const end=(u,rear)=>[x*u,y+.019*(1-u*u),rear?r+bow*.62*(1-u*u):f-bow*(1-u*u)];
    const edge=(s,z)=>[s*(x+.013*Math.sin(Math.PI*(z-f)/(r-f))),y,z];
    const split=mix(divider,rs?.18:divider+.017,t);
    const quarter=rs?mix(split,r,.72):van?mix(split,r,.68):mix(gt?.845:1.19,gt?.545:.89,t);
    const zs=[mix(f,split,.28),mix(f,split,.62),split-.038,split+.038,quarter];
    const right=zs.map(z=>edge(1,z));
    const left=zs.reverse().map(z=>edge(-1,z));
    return [...across.map(u=>end(u,false)),...right,...across.map(u=>end(-u,true)),...left];
  });
  const last=rings.at(-1),width=across.length-1,half=width+depth;
  skin(b,rings,(i,j)=>{
    if(j===1||j>=5)return [c];
    if(j===2)return [trim];
    const rear=i>=half,k=i%half;
    if(k<width)return k===0||k===width-1||(rear&&van)?[c]:[glass,S.glass];
    const panel=rear?half-1-k:k-width;
    if(panel===3)return [trim];
    return panel===5||van&&panel===4?[c]:[0x203946,S.glass];
  });
  cap(b,rings[0],[0,belt-.14,0],c);
  // Use the actual window edges as the roof boundary, including the bows.
  const roofRows=Array.from({length:depth+1},(_,j)=>across.map((u,i)=>{
    if(!j)return last[i];
    if(j===depth)return last[half+width-i];
    const edge=last[width+j];
    const t=(edge[2]-last[0][2])/(last[half][2]-last[0][2]);
    if(!i)return last[last.length-j];
    if(i===width)return edge;
    return [edge[0]*u,edge[1]+(1-u*u)*(.019+.022*Math.sin(t*Math.PI)),
      edge[2]+mix(-1,.62,t)*bow*(1-u*u)];
  }));
  skin(b,roofRows,(i,j)=>(gt||rs)&&(i===2||i===3)&&j>1&&j<=4?[0x213341,S.glass]:[c],false);
}
// Keep the opaque frame and windscreens on the same closed shell. Only
// the player car needs a second draw for the glass and a furnished cabin.
const windscreens=new WeakMap();
function playerBody(batch,mat,model){
  let panes=windscreens.get(mat);
  if(!panes){
    panes=glazingMaterial(mat,{color:0x455b67,opacity:.32,shininess:185,specular:0xbed0d5});
    windscreens.set(mat,panes);
  }
  const {w,roof}=MODELS[model],{belt,baseFront}=PROFILES[model];
  const seatZ=model===3?-.63:.12;
  const seatHeight=roof-belt;
  const interior=0x343338;
  insert(batch,0,belt+.054,baseFront+.265,w-.306,.123,.338,0x26282a);
  for(const s of [-1,1]){
    const x=s*w*.217;
    insert(batch,x,belt+seatHeight*.32,seatZ,.432,seatHeight*.54,.131,interior);
    insert(batch,x,belt+seatHeight*.68,seatZ+.025,.253,.158,.136,0x242529);
    for(const k of [-1,1])batch.box(x+k*.064,belt+seatHeight*.56,seatZ,.021,.12,.02,alloy);
  }
  // The wheel and console sit behind the windscreen, below the driver's sightline.
  insert(batch,0,belt+.044,baseFront+.448,.28,.168,.104,0x15191c);
  insert(batch,0,belt+.059,baseFront+.504,.236,.102,.008,0x30414b);
  for(const side of [-1,1]){
    const x=side*w*.217;
    for(const k of [-1,1]){
      batch.ell(x+k*.181,belt+seatHeight*.29,seatZ-.064,.051,seatHeight*.237,.075,0x414044,10,6);
      batch.cyl(x+k*.105,belt+.124,baseFront+.387,.037,.037,.012,alloy,12);
    }
    for(let i=0;i<5;i++)batch.moulding(x,belt+seatHeight*(.14+i*.077),seatZ-.066,
      .276,seatHeight*.069,.026,0x39393b,.008);
  }
  const wheelX=-w*.217;
  batch.ell(wheelX,belt+.108,baseFront+.481,.074,.053,.041,0x212324,14,7);
  for(const angle of [0,Math.PI,Math.PI*1.5]){
    const u=Math.cos(angle),v=Math.sin(angle);
    batch.beam([wheelX+u*.036,belt+.108+v*.035,baseFront+.481+v*.012],[wheelX+u*.16,belt+.108+v*.13,baseFront+.481+v*.06],.027,.023,trim);
  }
  for(let i=0;i<14;i++){
    const rim=a=>[wheelX+.161*Math.cos(a),belt+.108+.13*Math.sin(a),baseFront+.481+.06*Math.sin(a)];
    batch.beam(rim(i*TAU/14),rim((i+1)*TAU/14),.022,.022,0x191a1b);
  }
  return batch.mesh({_split:{mats:[mat,panes,mat],fn:id=>id===S.glass?1:0}});
}
function shell(b,color,model,detail) {
  const {w,len,hood:h,front,rear,tyre:R}=MODELS[model];
  const W=w*.5,L=len*.5,van=model===3,gt=model===0,rs=model===4;
  const c=color,chrome=gt?0xaaaeb0:0xe2dfcf,sideColor=tint(c,.89);
  const F=-L,B=L,{baseFront,belt}=PROFILES[model];
  const side=W-.059,divider=gt?.429:rs?.535:van?-.275:.125;
  // The collision roof and navigation dimensions remain model-specific.
  // Bake the colour into the batch along with reflected light under the sill.
  const graphite=tint(c,.62),shadow=tint(c,.84),highlight=tint(c,1.055);
  const paint=(x,y)=>y<.237?graphite:y<.34?shadow:y>belt-.108&&y<belt-.067?highlight:c;
  if(!stamp(b,'shell'+model+(detail?'':'_small'),paint)){
  // Cross sections along the sill, shoulder and bonnet.
  const stations=[
    [F+.012,h-.116,W-.135],[F+.05,h-.077,W-.079],[F+.172,h-.04,W-.026],
    [-front-.23,van?belt-.069:h-.009,W-.009],[-front,van?belt-.035:rs?belt-.005:h,W],
    [baseFront+.08,van?belt-.056:h+.041,W-.008],[.21,belt,W-.013],
    [rear-.32,belt+.012,W-.005],[rear,belt+.024,W],[rear+.28,belt+.017,W-.006],
    [B-.19,belt-.002,W-.013],[B-.055,belt-.026,W-.033],[B,belt-.058,W-.09],
  ].sort((a,b)=>a[0]-b[0]);
  // Blend the shoulder through a rounded section between design stations.
  if(detail){
    for(let i=stations.length-2;i>=0;i--){
      const a=stations[i],b=stations[i+1];
      if(b[0]-a[0]<.07)continue;
      const before=stations[i-1]||a,after=stations[i+2]||b;
      stations.splice(i+1,0,a.map((v,k)=>k===0?(v+b[k])*.5:
        clamp((9*(v+b[k])-before[k]-after[k])/16,Math.min(v,b[k])-.004,Math.max(v,b[k])+.004)));
    }
  }
  const hull=stations.map(([z,y,x])=>{
    const half=[[x-.124,.176],[x-.064,.193],[x-.026,.258],[x-.008,.359],
      [x,y-.149],[x-.008,y-.085],[x-.033,y-.034],[x-.079,y],[x*.69,y+.022]];
    return [...half.map(([u,v])=>[-u,v,z]),[0,y+.035,z],...half.reverse().map(([u,v])=>[u,v,z])];
  });
  skin(b,hull,i=>[i===hull[0].length-1?black:c]);
  cap(b,hull[0],[0,.4,stations[0][0]],c);
  cap(b,hull.at(-1),[0,.4,B],c,true);
  }
  cabin(b,c,model,divider);
  for(let s of [-1,1]){
    if(van){
      b.box(s*(side+.022),1.348,1,.037,.27,2.485,0xe66b43);
    }
    // Rocker, door seams and machined door handles.
    b.box(s*(W-.009),.207,-.016,.093,.106,(rear+front)-R*2-.147,gt?trim:tint(c,.76));
    if(detail) {
      const x=(W-.013)*s;
      b.beam([x,.335,-front+.446],[x,.337,rear-.444],.026,.03,tint(c,.69));
      b.beam([x,.276,divider],[x,belt-.065,divider+.074],.012,.013,tint(c,.47));
      b.box(x,belt-.147,divider-.107,.035,.038,.171,chrome);
      if(!gt&&!van&&!rs)b.box(x,belt-.13,rear-.21,.044,.035,.175,chrome);
      b.beam([s*side,belt+.084,baseFront+.269],[s*(W+.104),belt+.14,baseFront+.332],.057,.05,black);
      insert(b,s*(W+.12),belt+.154,baseFront+.332,.191,.104,.167,c);
      insert(b,s*(W+.122),belt+.158,baseFront+.416,.155,.076,.015,0x80939b);
      for(let z of [-front,rear])wheelArch(b,s,W-.012,z,R,c);
      const rearEdge=PROFILES[model].baseRear;
      b.beam([s*side,belt+.015,baseFront+.019],[s*side,belt+.015,rearEdge-.035],.021,.021,chrome);
      for(const z of [baseFront+.14,divider+.069,rearEdge-.128]){
        if(z< -front+.29||z>rear-.27)continue;
        b.beam([s*(W-.014),belt-.034,z],[s*(W-.014),.365,z-.074],.01,.016,graphite);
      }
    }
  }
  // Bodywork over front and rear wheel wells.
  for(let s of [-1,1]){
    for(let z of [-front,rear]){
      let X=W-.017;
      b.ell(s*X,R,z,.019,R+.041,R+.047,tire,12,8);
      b.box(s*(W-.112),.264,z,.162,.213,R*1.81,black);
    }
  }
  // Rear fascia and lights.
  insert(b,0,belt-.252,B-.033,w-.155,.38,.106,c);
  insert(b,0,belt-.18,B+.031,w-.237,.202,.061,gt?black:tint(c,.844));
  insert(b,0,.286,B-.024,w-.104,.103,.155,black);
  b.box(0,belt-.432,B+.041,.546,.166,.075,black);
  // Keep the unit UVs and apply the plate only to the outward (+Z) face.
  const plate=b.tex.length;
  b.box(0,belt-.432,B+.08,.491,.122,.006,0xffffff);
  b.tex.fill(S.number,plate,plate+4);
  b.box(0,belt-.18,B+.064,.192,.03,.021,chrome);
  for(let s of [-1,1]){
    let lampW=van?.17:rs?.518:.48,X=s*(W-(van?.195:.38));
    insert(b,X,belt-.17,B+.069,lampW,van?.36:rs?.098:.148,.066,0x8f161e);
    insert(b,X,belt-.174,B+.109,lampW-.027,rs?.026:.048,.025,0xf73726,S.lamp);
    if(!rs&&!van)b.box(X+s*.179,belt-.17,B+.119,.081,.099,.009,0xff9838,S.lamp);
    if(gt)for(let i=0;i<3;i++)b.box(X-.105+i*.104,belt-.17,B+.122,.021,.129,.024,0x5d1518);
    if(s===-1||gt||rs){
      b.box(s*(W-.32),.198,B+.017,.154,.092,.154,chrome);
      b.box(s*(W-.32),.194,B+.093,.126,.069,.006,0x141519);
    }
  }
  if(gt||rs){
    for(let s of [-1,1])b.box(s*.532,belt+.085,B-.192,.067,.235,.135,black);
    insert(b,0,belt+.192,B-.185,w-.164,.059,.236,rs?black:c);
    b.box(0,belt+.16,B-.079,w-.174,.029,.031,black);
  }
  if(van){
    b.box(0,1.49,B-.062,.031,1.23,.075,trim);
    b.box(0,1.11,B-.05,.239,.047,.058,trim);
  }
  // Front fascia, deep air dam and headlights.
  insert(b,0,h-.312,F+.065,w-.251,.374,.112,c);
  insert(b,0,h-.213,F-.006,w-.248,.183,.042,black);
  insert(b,0,.279,F+.018,w-.318,.088,.122,black);
  if(detail){
    for(let i=0;i<5;i++)b.moulding(0,h-.275+i*.03,F-.033,w*.41,.012,.024,i===4?alloy:trim,.004);
    for(let i=-5;i<=5;i++)b.box(i*w*.033,h-.214,F-.026,.009,.15,.014,trim);
  }
  b.moulding(0,.406,F-.007,.472,.11,.052,ivoryColor(),.007);
  for(let s of [-1,1]){
    const lx=s*(W-.379);
    insert(b,lx,h-.203,F-.04,.462,.137,.067,trim);
    insert(b,lx,h-.173,F-.079,.415,.018,.016,0xe6eee8,S.lamp);
    if(detail){
      // Projector bezels and wraparound marker at the outside corner.
      for(let j=0;j<4;j++)insert(b,lx+s*(.163+j*.013),h-.207,F-.081,.009,.041,.015,0xf2bd67);
      b.beam([lx+s*.194,h-.165,F-.077],[s*(W-.051),h-.111,F+.128],.018,.027,chrome);
    }
    for(const k of [-1,1]){
      const x=lx+k*.097;
      b.ell(x,h-.217,F-.076,.073,.044,.024,alloy,detail?14:8,4);
      b.ell(x,h-.217,F-.091,.048,.036,.023,0xd3e0e6,detail?12:7,4);
    }
    if(detail)for(let i=0;i<4;i++)b.box(s*.296,.25+i*.021,F-.049,.58,.008,.021,trim);
    if(!detail){
      b.beam([s*side,belt+.08,baseFront+.26],[s*(W+.09),belt+.14,baseFront+.32],.042,.042,trim);
      insert(b,s*(W+.10),belt+.15,baseFront+.33,.17,.093,.15,c);
    }
    insert(b,s*(W-.205),h-.297,F-.03,.094,.051,.055,0xe7a637);
    if(gt||rs)b.beam([s*.557,h+.007,F+.26],[s*.496,h+.078,baseFront+.05],.022,.025,tint(c,.86));
  }
  if(gt){
    b.box(0,h+.033,-1.62,.39,.035,.247,sideColor);
    b.box(0,h+.045,-1.74,.292,.028,.022,black);
  }
}
function ivoryColor(){return 0xf3eddd}

// Build and cache a shared paint-masked ambient car geometry per model (0..3).
// Vertices whose colour depends on the body paint carry the high bit (128) in
// `surface` so the vehicle shader tints only painted body panels via
// `instanceColor`, keeping tires, trim, glass, plates and lamps unchanged.
const ambientCarCache=new Map();
export function ambientCarGeometry(model){
  let geo=ambientCarCache.get(model);
  if(geo)return geo;
  const spec=MODELS[model];
  const build=col=>{
    const b=new Batch();
    shell(b,col,model,false);
    for(const s of [-1,1])for(const front of [true,false]){
      const x=s*(spec.w/2-.078),y=spec.tyre,z=front?-spec.front:spec.rear;
      b.in(x,y,z,0,()=>wheel(b,y,s,false));
    }
    return b;
  };
  const base=build(0xffffff),ref=build(0x000000);
  const c0=base.c,c1=ref.c,n=base.tex.length;
  for(let i=0;i<n;i++){
    const o=i*3;
    if(c0[o]!==c1[o]||c0[o+1]!==c1[o+1]||c0[o+2]!==c1[o+2]){
      base.tex[i]|=128;
    }
  }
  geo=base.build();
  const cAttr=geo.attributes.color;
  if(cAttr?.itemSize===3&&cAttr.array instanceof Float32Array){
    const src=cAttr.array,out=new Uint8Array(src.length);
    for(let i=0;i<out.length;i++)out[i]=Math.min(255,src[i]*255+.5);
    geo.setAttribute('color',new T.BufferAttribute(out,3,true));
  }
  geo.computeBoundingSphere();
  ambientCarCache.set(model,geo);
  return geo;
}

export class Vehicle {
  constructor(mat,model=0,color=0xe83225,detail=true,instanced=false) {
    this.root=new T.Group();
    this.body=new T.Group();
    this.root.add(this.body);
    this.model=model;this.spec=MODELS[model];this.color=color;
    this.wheels=[];this.steer=0;this.speed=0;this.roll=0;this.slide=0;this.mileage=0;
    this.kx=0;this.kz=0;this.spin=0;this.rolling=false;
    this.x=this.z=this.y=this.a=0;
    if(this.spec.bus){buildBus(this,mat,detail);return}
    if(this.spec.flight){buildHelicopter(this,mat,detail);return}
    if(this.spec.bike){buildCycle(this,mat,detail);return}
    if(instanced&&!detail){
      this.instancedCar=true;
      this.shadow=shadowBlob(this.spec.w*1.76,this.spec.len*1.39,.94);
      this.root.add(this.shadow);
      return;
    }
    const b=new Batch();shell(b,color,model,detail);
    for(let s of [-1,1])for(let front of [true,false]){
      const x=s*(this.spec.w/2-.078),y=this.spec.tyre,z=front?-this.spec.front:this.spec.rear;
      if(detail){
        const p=new Batch();wheel(p,y,s,true);
        const m=p.mesh(mat);
        m.rotation.order='YXZ';this.root.add(m);m.position.set(x,y,z);
        this.wheels.push({front,m});
      }else b.in(x,y,z,0,()=>wheel(b,y,s,false));
    }
    this.body.add(detail?playerBody(b,mat,model):b.mesh(mat));
    this.shadow=shadowBlob(this.spec.w*1.76,this.spec.len*1.39,.94);this.root.add(this.shadow);
    if(detail){
      this.brakes=new T.Group();
      for(let s of [-1,1]){
        const mesh=new T.Mesh(new T.BoxGeometry(.265,.055,.02),new T.MeshBasicMaterial({color:0xff6047}));
        mesh.position.set(s*(this.spec.w*.5-.38),this.spec.hood-(model===3?.021:.13),this.spec.len*.5+.131);
        this.brakes.add(mesh);
      }
      this.body.add(this.brakes);
      this.brakes.visible=false;
    }
  }
  set(x,z,a,world,level,altitude){
    if(this.spec.flight){
      setFlight(this,world,x,z,a,altitude);this.pose(world,0);return this;
    }
    this.level=world.infra.spawn(x,z,level);
    this.x=x;this.z=z;this.a=a;this.speed=0;this.steer=0;this.slide=0;this.roll=0;
    this.kx=this.kz=this.spin=0;
    this.pose(world,1);return this;
  }
  pose(world,dt,braking=false) {
    if(this.spec.flight)return poseHelicopter(this,world,dt);
    if(this.spec.bike)return poseCycle(this,world,dt,braking);
    const {x,z,a,speed,spec}=this;
    const dx=Math.sin(a),dz=-Math.cos(a),half=spec.w*.5-.078;
    // Rolling tyres start climbing a raised kerb before the axle reaches the
    // lip, so a pavement entry eases the body up instead of snapping to the
    // new surface height. Ambient cars stay on the carriageway and keep the
    // cheaper single-point samples.
    const support=(f,r)=>{
      const X=x+dx*f-dz*r,Z=z+dz*f+dx*r;
      return this.rolling&&this.level===null?rollingHeight(spec,world,X,Z,null,dx,dz):world.floor(X,Z,this.level);
    };
    const fl=support(spec.front,-half),fr=support(spec.front,half);
    const rl=support(-spec.rear,-half),rr=support(-spec.rear,half);
    const f=(fl+fr)*.5,r=(rl+rr)*.5,left=(fl+rl)*.5,right=(fr+rr)*.5;
    const targetY=(f+r)*.5;
    const targetPitch=clamp(Math.atan2(f-r,spec.rear+spec.front),-.48,.48);
    const targetRoll=clamp(Math.atan2(right-left,half*2),-.39,.39);
    // The body settles on its springs instead of following every contact step
    // immediately, so a kerb hit is absorbed over a few frames. Heavier
    // vehicles ride softer; a teleport (set, exit) still snaps to the ground.
    const snap=dt>=.5,ride=clamp(15-spec.mass/420,8.5,12.5);
    this.y=snap?targetY:damp(this.y,targetY,ride+4,dt);
    const pitch=snap?targetPitch:damp(this.root.rotation.x,targetPitch,ride,dt);
    const roll=snap?targetRoll:damp(this.root.rotation.z,targetRoll,ride,dt);
    this.root.position.set(x,this.y+.021,z);
    this.root.rotation.order='YXZ';
    this.root.rotation.set(pitch,-a,roll);
    this.body.rotation.z=damp(this.body.rotation.z,this.steer*clamp(Math.abs(speed)*.0056,0,.082),9,dt);
    this.body.rotation.x=damp(this.body.rotation.x,braking?-.042:Math.abs(speed)>.2?.009:0,10,dt);
    for(let {front,m} of this.wheels){
      m.rotation.x-=speed/spec.tyre*dt;
      if(front)m.rotation.y=-this.steer*.5;
    }
    if(this.brakes)this.brakes.visible=braking||!!this.doorsOpen;
    if(this.spec.bus)poseBus(this,dt);
  }
}
