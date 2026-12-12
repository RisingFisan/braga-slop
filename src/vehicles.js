import * as T from 'three';
import {BUS,buildBus,poseBus} from './bus.js';
import {CYCLES,buildCycle,poseCycle} from './cycles.js';
import {HELICOPTER,buildHelicopter,poseHelicopter} from './helicopter.js';
import {setFlight} from './flight.js';
import {Batch,tint} from './geometry.js';
import {S} from './surfaces.js';
import {shadowBlob} from './actors.js';
import {hash,mix,clamp,smoothstep,rng,choose,dist2,damp,angDif,angDamp,TAU} from './math.js';

export const CARS=[
  {name:'Falcão GT',w:1.824,len:4.29,roof:1.334,hood:.773,front:1.33,rear:1.313,tyre:.322,top:45.5,accel:10.45,grip:7.6,price:0,tag:'Sports coupé'},
  {name:'Ria 1.4',w:1.702,len:3.74,roof:1.491,hood:.801,front:1.221,rear:1.171,tyre:.305,top:34.2,accel:7.7,grip:9.55,price:130,tag:'City hatchback'},
  {name:'Douro LX',w:1.874,len:4.65,roof:1.495,hood:.867,front:1.44,rear:1.413,tyre:.334,top:41.5,accel:9.3,grip:8.6,price:190,tag:'Touring saloon'},
  {name:'Minho Cargo',w:1.98,len:4.81,roof:2.164,hood:1.02,front:1.49,rear:1.511,tyre:.36,top:31.8,accel:6.25,grip:7.15,price:245,tag:'Delivery van'},
  {name:'Viana RS',w:1.9,len:4.52,roof:1.226,hood:.68,front:1.363,rear:1.367,tyre:.329,top:55.6,accel:13.05,grip:8.99,price:520,tag:'Supercar'},
];
export const MODELS=[...CARS,...CYCLES,HELICOPTER,BUS];
export const gentleRide=spec=>spec.kind==='bicycle'||spec.kind==='scooter';
export const PAINTS=[
  {name:'Poppy',color:0xe83225},{name:'Atlantic',color:0x168893},{name:'Porcelain',color:0xf0ede1},
  {name:'Graphite',color:0x343b47},{name:'Citrus',color:0xfbc041},{name:'Cobalt',color:0x2d61b6},
  {name:'Lavender',color:0x8e73ac},{name:'Sage',color:0x86a385}
];
const tire=0x1d1e23,black=0x192129,trim=0x293540,alloy=0xc4c6c6,glass=0x234151;
function wheel(b,R,s,detail){
  const n=detail?22:12;
  const ring=(r,x,i)=>[s*x,Math.sin(i*TAU/n)*r,Math.cos(i*TAU/n)*r];
  for(let i=0;i<n;i++){
    let j=i+1;
    const face=(r1,x1,r2,x2,c)=>b.face(ring(r1,x1,i),ring(r1,x1,j),ring(r2,x2,j),ring(r2,x2,i),c);
    face(R,-.094,R,.092,0x1c2024);
    face(R,.09,R*.918,.119,tire);
    face(R*.918,.119,R*.69,.121,0x27292c);
    face(R*.69,.12,R*.622,.126,alloy);
    face(R*.62,.126,R*.586,.096,0x888a88);
    b.tri(ring(R*.599,.098,i),ring(R*.599,.098,j),[s*.098,0,0],trim);
    if(detail)b.tri(ring(R*.56,.104,i),ring(R*.56,.104,j),[s*.104,0,0],0x5d5a58);
    if(!detail)continue;
    b.tri(ring(R,-.096,i),ring(R,-.096,j),[s*-.096,0,0],tire);
  }
  for(let i=0;i<5;i++){
    const a=i/5*n;
    b.face(ring(.034,.135,a-1.6),ring(R*.651,.123,a-.45),ring(R*.651,.123,a+.61),ring(.038,.136,a+1.6),0xdbdbd7);
    if(detail)b.face(ring(.049,.139,a-.45),ring(R*.637,.128,a-.35),ring(R*.637,.128,a),ring(.049,.139,a+.25),0x8d9599);
  }
  b.ell(s*.128,0,0,.022,.055,.055,0x9fa3a8,7,4);
  if(detail)b.ell(s*.153,0,0,.005,.028,.028,0x333a42,7,4);
}
function wheelArch(b,s,x,z,R,c){
  const r=R+.032,y=R-.012;
  for(let i=0;i<11;i++){
    let a=Math.PI*i/11,f=Math.PI*(i+1)/11;
    let v=[x*s,y+Math.sin(a)*r,z+Math.cos(a)*r],
        w=[x*s,y+Math.sin(f)*r,z+Math.cos(f)*r],
        p=[(x+.033)*s,y+Math.sin(a)*(r+.049),z+Math.cos(a)*(r+.049)],
        q=[(x+.033)*s,y+Math.sin(f)*(r+.049),z+Math.cos(f)*(r+.049)];
    b.face(v,w,q,p,tint(c,.87));b.face([v[0]-s*.16,v[1],v[2]],[w[0]-s*.16,w[1],w[2]],w,v,tire);
  }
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
function shell(b,color,model,detail) {
  const {w,len,roof,hood:h,front,rear,tyre:R}=MODELS[model];
  const W=w*.5,L=len*.5,van=model===3,hatch=model===1,gt=model===0,rs=model===4;
  const c=color,chrome=gt?0xaaaeb0:0xe2dfcf,sideColor=tint(c,.89);
  const F=-L,B=L,{baseFront,baseRear,roofFront,roofRear,belt}=PROFILES[model];
  const side=W-.059,top=side-(van?.05:.133);
  // Cross sections along the sill, shoulder and bonnet.
  const stations=[
    [F+.012,h-.116,W-.135],[F+.172,h-.04,W-.026],[-front,h,W-.015],
    [baseFront+.08,h+.041,W-.008],[.21,belt,W],[rear,belt+.024,W-.011],[B-.129,belt-.014,W-.019],[B,belt-.058,W-.066],
  ].sort((a,b)=>a[0]-b[0]);
  let prev;
  for(let [z,y,x] of stations){
    const row=[[-x+.058,.195,z],[-x,.378,z],[-x,y-.069,z],[-x+.068,y,z],[0,y+.031,z],
      [x-.068,y,z],[x,y-.069,z],[x,.378,z],[x-.058,.195,z]];
    if(prev)for(let i=0;i<8;i++){
      const n=i+1,f=i===0||i===7?.64:i===1||i===6?.95:i===2||i===5?1.17:1.03;
      b.face(prev[i],prev[n],row[n],row[i],tint(c,f));
    }
    prev=row;
  }
  b.box(0,.198,0,w-.203,.078,len-.22,black);
  b.box(0,.351,B-.067,w-.145,.341,.13,sideColor);
  b.box(0,.35,F+.095,w-.196,.309,.137,sideColor);
  // Glasshouse with sloping A-pillars, separate rear quarter windows and roof lip.
  const frontGlass=[[-side,belt,baseFront],[side,belt,baseFront],[top,roof-.053,roofFront],[-top,roof-.053,roofFront]];
  const backGlass=[[-side,belt+.021,baseRear],[side,belt+.021,baseRear],[top,roof-.048,roofRear],[-top,roof-.048,roofRear]];
  b.face(...frontGlass,glass,S.glass);
  b.face(...backGlass,van?c:glass,van?0:S.glass);
  b.face(frontGlass[3],frontGlass[2],backGlass[2],backGlass[3],c);
  b.box(0,roof-.036,(roofFront+roofRear)/2,top*2+.016,.066,roofRear-roofFront+.038,c);
  if(gt||rs){
    b.face([-.448,roof-.001,roofFront+.166],[.448,roof-.001,roofFront+.166],[.451,roof-.001,roofRear-.21],[-.451,roof-.001,roofRear-.21],0x213341,S.glass);
  }
  for(let s of [-1,1]){
    let k=s<0?0:1,u=s<0?3:2;
    const p=frontGlass[k],q=frontGlass[u],a=backGlass[u],d=backGlass[k];
    b.face(p,q,a,d,0x203946,S.glass);
    b.beam(p,q,.076,.085,c);b.beam(a,d,van?.157:gt?.156:.099,.122,c);
    b.beam(q,a,.074,.073,c);
    b.beam(p,d,.043,.045,trim);
    const divider=gt?.429:rs?.535:van?-.275:.125;
    b.beam([s*side,belt,divider],[s*top,roof-.052,divider+.017],.071,.078,trim);
    if(van){
      b.face([s*(side+.006),belt,divider],[s*(top+.006),roof-.048,divider+.03],
        [s*(top+.008),roof-.051,roofRear],[s*(side+.009),belt+.02,baseRear],c);
      b.box(s*(side+.014),1.348,1,.028,.27,2.485,0xe66b43);
    }else if(!rs){
      let qz=gt?.845:1.19;
      b.face([s*(side+.01),belt+.021,qz],[s*(top+.012),roof-.054,qz-.3],
        [s*(top+.015),roof-.044,roofRear],[s*(side+.015),belt+.025,baseRear],c);
    }
    // Rocker, door seams and machined door handles.
    b.box(s*(W-.009),.207,-.016,.093,.106,(rear+front)-R*2-.147,gt?trim:tint(c,.76));
    if(detail) {
      let x=W*s;
      b.beam([x,.335,-front+.446],[x,.337,rear-.444],.026,.03,tint(c,.69));
      b.beam([x,.276,divider],[x,belt-.065,divider+.074],.012,.013,tint(c,.47));
      b.box(x,belt-.147,divider-.107,.035,.038,.171,chrome);
      if(!gt&&!van&&!rs)b.box(x,belt-.13,rear-.21,.044,.035,.175,chrome);
      b.beam([s*side,belt+.084,baseFront+.269],[s*(W+.104),belt+.14,baseFront+.332],.057,.05,black);
      b.box(s*(W+.12),belt+.154,baseFront+.332,.191,.104,.167,c);
      b.box(s*(W+.122),belt+.158,baseFront+.422,.155,.076,.015,0x80939b);
      for(let z of [-front,rear])wheelArch(b,s,W-.012,z,R,c);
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
  b.box(0,belt-.238,B-.033,w-.143,.38,.106,c);
  b.box(0,belt-.18,B+.039,w-.237,.202,.045,gt?black:tint(c,.844));
  b.box(0,.286,B-.024,w-.104,.103,.155,black);
  b.box(0,belt-.432,B+.064,.546,.166,.029,black);
  b.panel(0,belt-.432,B+.083,.491,.122,0xffffff,S.number);
  b.box(0,belt-.18,B+.064,.192,.03,.021,chrome);
  for(let s of [-1,1]){
    let lampW=van?.17:rs?.518:.48,X=s*(W-(van?.195:.38));
    b.box(X,belt-.17,B+.069,lampW,van?.36:rs?.098:.148,.066,0x8f161e);
    b.box(X,belt-.174,B+.109,lampW-.027,rs?.026:.048,.025,0xf73726,S.lamp);
    if(!rs&&!van)b.box(X+s*.179,belt-.17,B+.119,.081,.099,.009,0xff9838,S.lamp);
    if(gt)for(let i=0;i<3;i++)b.box(X-.105+i*.104,belt-.17,B+.122,.021,.129,.024,0x5d1518);
    if(s===-1||gt||rs){
      b.box(s*(W-.32),.198,B+.017,.154,.092,.154,chrome);
      b.panel(s*(W-.32),.194,B+.096,.126,.069,0x141519);
    }
  }
  if(gt||rs){
    for(let s of [-1,1])b.box(s*.532,belt+.102,B-.192,.067,.201,.135,black);
    b.box(0,belt+.192,B-.185,w-.164,.059,.236,rs?black:c);
    b.box(0,belt+.16,B-.079,w-.174,.029,.031,black);
  }
  if(van){
    b.box(0,1.49,B-.062,.031,1.23,.075,trim);
    b.box(0,1.11,B-.05,.239,.047,.058,trim);
  }
  // Front fascia, deep air dam and headlights.
  b.box(0,h-.3,F+.065,w-.251,.374,.112,c);
  b.box(0,h-.213,F-.006,w-.248,.183,.042,black);
  b.box(0,.279,F+.018,w-.318,.088,.122,black);
  b.box(0,.406,F-.021,.472,.11,.016,ivoryColor());
  for(let s of [-1,1]){
    b.box(s*(W-.379),h-.203,F-.04,.452,.122,.066,0xe3e9d8,S.lamp);
    b.box(s*(W-.205),h-.297,F-.037,.094,.051,.041,0xe7a637);
    if(gt||rs)b.beam([s*.557,h+.007,F+.26],[s*.496,h+.078,baseFront+.05],.022,.025,tint(c,.86));
  }
  if(gt){
    b.box(0,h+.033,-1.62,.39,.035,.247,sideColor);
    b.box(0,h+.045,-1.74,.292,.028,.022,black);
  }
}
function ivoryColor(){return 0xf3eddd}

export class Vehicle {
  constructor(mat,model=0,color=0xe83225,detail=true) {
    this.root=new T.Group();
    this.body=new T.Group();
    this.root.add(this.body);
    this.model=model;this.spec=MODELS[model];this.color=color;
    this.wheels=[];this.steer=0;this.speed=0;this.roll=0;this.slide=0;this.mileage=0;
    this.x=this.z=this.y=this.a=0;
    if(this.spec.bus){buildBus(this,mat,detail);return}
    if(this.spec.flight){buildHelicopter(this,mat,detail);return}
    if(this.spec.bike){buildCycle(this,mat,detail);return}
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
    this.body.add(b.mesh(mat));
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
    this.pose(world,1);return this;
  }
  pose(world,dt,braking=false) {
    if(this.spec.flight)return poseHelicopter(this,world,dt);
    if(this.spec.bike)return poseCycle(this,world,dt,braking);
    const {x,z,a,speed,spec}=this;
    const dx=Math.sin(a),dz=-Math.cos(a);
    const h=world.floor(x,z,this.level);
    const f=world.floor(x+dx*spec.front,z+dz*spec.front,this.level);
    const r=world.floor(x-dx*spec.rear,z-dz*spec.rear,this.level);
    const left=world.floor(x+.77*dz,z-.77*dx,this.level),right=world.floor(x-.77*dz,z+.77*dx,this.level);
    this.y=Math.max(h,(f+r)*.5);
    this.root.position.set(x,this.y+.021,z);
    this.root.rotation.order='YXZ';
    this.root.rotation.set(clamp(Math.atan2(f-r,spec.rear+spec.front),-.48,.48),-a,clamp(Math.atan2(right-left,1.54),-.39,.39));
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

