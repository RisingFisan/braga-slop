import {byTracks} from '../world/sites/incline.js';
import * as T from 'three';
import {rng,hash,TAU,choose,dist2,inside} from '../core/math.js';
import {S} from '../render/surfaces.js';
import {stamp,hasModel} from '../render/models.js';
import {Batch,tint} from '../render/geometry.js';
import {inCentre} from '../world/spatial.js';
import {canonicalProp,propKey,hasPropGround,pointTree,treeAllowed} from '../world/objects.js';
import {clearGround} from './addresses.js';
import {blossom,boughs,broadleaf,clump,conifer,sprays,stem} from './foliage.js';
import {foliageMaterials,treeInstance,uploadInstances} from './foliageScene.js';

const iron=0x293736;
const gold=0xb99b62;
const ivory=0xf5ebce;
export function tree(b,seed,low=false){
  const first=b.tex.length;
  if(b.prop?.('tree',0,0,0)===false)return;
  broadleaf(b,seed,false,low?null:b);
  b.cutaway(first);
}
export function cypress(b){
  const first=b.tex.length;
  if(b.prop?.('tree',0,0,0)===false)return;
  conifer(b);
  b.cutaway(first);
}
export function planter(b,x,y,z,seed=1,size=.7){
  let r=rng(seed);
  if(b.prop?.('planter',x,y,z,{scale:size})===false)return;
  if(hasModel('clay')){
    b.in(x,y,z,0,()=>stamp(b,'clay_small',0xb86c50,0,size*1.28,size*1.28,size*1.28));
  }else{
    b.cyl(x,y+size*.38,z,size*.49,size*.34,size*.76,0xb05a3b,18);
    b.cyl(x,y+size*.777,z,size*.544,size*.54,size*.145,0xd4794e,18);
  }
  b.cyl(x,y+size*.855,z,size*.456,size*.456,size*.018,0x463026,16);
  for(let i=0;i<7;i++){
    let a=i*TAU/7,u=x+Math.sin(a)*size*.3,v=z+Math.cos(a)*size*.3;
    clump(b,u,y+size,v,size*.26,size*.305,size*.26,i%2?0x668634:0x426e2d,seed+i,7,4);
    const colour=choose(r,[0xd73448,0xf65562,0xffeded,0xda3053]);
    for(let j=0;j<3;j++)blossom(b,u+size*.095*Math.cos(a+j*2.1),y+size*(1.281+.023*j),
      v+size*.095*Math.sin(a+j*2.1),size*.089,colour,a+j);
  }
}
export function orangeTree(b,x,y,z,seed=1,size=1,planted=false) {
  const r=rng(seed),first=b.tex.length;
  if(b.prop?.('tree',x,y,z,{scale:size})===false)return;
  b.in(x,y,z,0,()=>{
    if(!planted){
      if(!stamp(b,'clay',(x,y)=>y<.56*size?0xb06043:0xd08b5f,0,1.27*size,1.14*size,1.27*size)){
        b.cyl(0,.35*size,0,.478*size,.331*size,.7*size,0xb9613e,22);
        b.cyl(0,.673*size,0,.536*size,.526*size,.147*size,0xdd8851,22);
      }
      b.cyl(0,.754*size,0,.448*size,.448*size,.016,0x4c3826,18);
    }
    const root=planted?-.27:.693,H=planted?2.395:2.308;
    stem(b,[0,root*size,0],[.062*size,1.94*size,0],.094*size,.049*size,0x745031,7);
    boughs(b,0,(H+.198)*size,0,.894*size,.916*size,.925*size,0x607a35,seed,24);
    for(let i=0;i<6;i++){
      const a=i*TAU/6,s=Math.sin(a),c=Math.cos(a);
      const u=s*size*.618,v=c*size*.618;
      const h=(H-.273+r()*.431)*size;
      const tone=i%2?0x68852c:0x537d34;
      stem(b,[0,1.391*size,0],[u,h,v],.047*size,.018*size,0x6d4d37,4);
      boughs(b,u,h,v,.544*size,.542*size,.558*size,tone,seed+i,12);
      sprays(b,u,h,v,.62*size,.64*size,.642*size,tone,seed*29+i,5);
      const R=(.071+r()*.034)*size;
      b.ell(u*1.692,h-.232*size,v*1.692,R,R*.96,R,0xf8a038,10,6);
      if(i%2===0)b.ell(u*1.692+c*.196*size,h+.13*size,v*1.692-s*.196*size,R,R,R,0xf99825,10,6);
    }
  });
  b.cutaway(first);
}
// A wall bracket for pedestrian streets and narrow historic lanes. The
// bracket projects along local +Z, so the placement angle is the outward
// wall normal rather than the road heading.
export function wallLantern(b){
  // Bracket at first-floor height. Builder Y is the centre of each part.
  b.box(0,3.42,.022,.22,.52,.05,0x263336);
  b.beam([0,3.42,.04],[0,3.42,.49],.038,.038,0x263336);
  b.cyl(0,3.27,.51,.031,.031,.3,0x263336,7);
  b.cyl(0,3.11,.51,.115,.145,.045,gold,8);
  b.cyl(0,2.96,.51,.142,.10,.238,0xffe7b0,8,S.lamp);
  b.cyl(0,2.79,.51,.10,.13,.055,gold,8);
  b.ell(0,2.73,.51,.062,.035,.062,0x263336,8,4);
  (b.lights??=[]).push(b.xyz(0,2.96,.51));
}
export function bin(b){
  if(b.prop?.('bin',0,0,0)===false)return;
  if(stamp(b,'basket_small',iron)){
    stamp(b,'hood',0x34433d);
    b.cyl(0,.72,0,.139,.137,.012,0x101915,24);
    for(let i=0;i<18;i++){
      const a=i*TAU/18;
      b.beam([.151*Math.sin(a),.2,.151*Math.cos(a)],[.17*Math.sin(a),.694,.17*Math.cos(a)],.014,.016,0x475748);
    }
    for(const s of [-1,1])b.cyl(s*.155,.802,0,.011,.014,.147,iron,8);
    return;
  }
  b.cyl(0,.081,0,.087,.119,.162,iron,12);
  b.cyl(0,.45,0,.17,.145,.59,0x39504a,18);
  for(const height of [.186,.69])b.cyl(0,height,0,.174,.17,.026,iron,18);
  b.cyl(0,.753,0,.18,.169,.049,0x253933,18);
  b.cyl(0,.782,0,.148,.156,.014,0x191d1b,18);
  for(const side of [-1,1])b.cyl(.156*side,.834,0,.012,.014,.124,iron,8);
  b.ell(0,.902,0,.198,.047,.198,0x304941,16,6);
}
export function recycling(b){
  // OSM maps individual containers. One compact unit per node keeps the
  // footprint inside the pavement instead of a 3.4 m cluster per point.
  if(b.prop?.('recycling',0,0,0)===false)return;
  b.box(0,.026,0,.94,.2,1.02,0x99978c,S.granite);
  b.box(0,.56,0,.76,.88,.8,0x757b73);
  b.box(0,.99,0,.84,.15,.86,0x398863);
  b.box(0,1.16,0,.72,.3,.58,0x398863);
  b.panel(0,.63,.41,.62,.35,0x398863);
  b.panel(0,1.16,.305,.51,.12,0x1b2b31);
}
export function postBox(b){
  if(b.prop?.('postBox',0,0,0)===false)return;
  b.cyl(0,.05,0,.27,.29,.1,0x6b6e6b,12);
  b.cyl(0,.69,0,.23,.24,1.3,0xb6222f,14);
  b.cyl(0,1.34,0,.18,.28,.17,0xcf2937,14);
  b.panel(0,1.04,.248,.32,.07,0x1b1b1b);
  b.panel(0,.82,.235,.22,.14,0xffffff);
  b.panel(0,.58,.235,.2,.05,0xe7e3d5);
}
export function atm(b){
  if(b.prop?.('atm',0,0,0)===false)return;
  b.box(0,.62,0,.62,1.22,.34,0x3d4748);
  b.box(0,1.25,0,.7,.12,.4,0x2d3536);
  b.panel(0,.93,.184,.48,.32,0x8da5a8,S.lamp);
  b.panel(0,.58,.184,.42,.1,0x1d2425);
  for(let i=0;i<4;i++)b.panel(0,.76+i*.07,.19,.31,.026,0xc7d0cc);
  b.box(0,.08,0,.7,.1,.45,0x666b68);
}
export function charger(b){
  if(b.prop?.('charger',0,0,0)===false)return;
  b.box(0,.04,0,.58,.08,.42,0x8f928d);
  b.box(0,.86,0,.5,1.62,.3,0xf1efe6);
  b.box(0,.8,.01,.39,1.65,.33,0x242a2a);
  b.box(0,1.68,.015,.54,.13,.36,0x7ab534);
  b.panel(0,1.23,.19,.25,.21,0x468f94,S.lamp);
  for(const s of [-1,1]){
    b.box(s*.28,.94,.16,.1,.23,.15,0x5b6463);
    b.box(s*.36,1.01,.18,.04,.13,.16,0xafd056);
  }
}
export function classicLamp(b,x=0,y=0,z=0) {
  if(b.prop?.('classicLamp',x,y,z)===false)return;
  (b.lights??=[]).push(b.xyz(x,y+4.092,z));
  b.in(x,y,z,0,()=>{
    b.cyl(0,.05,0,.29,.32,.12,0x8f897d,8,S.granite);
    b.cyl(0,.15,0,.23,.27,.12,iron,8);
    b.lathe(0,0,0,[[-.14,.28],[.15,.28],[.22,.21],[.75,.16],[.88,.117],[.92,.1],[3.36,.063],[3.54,.12],[3.68,.084]],iron,8);
    for(let v of [.25,.84,3.25,3.56])b.cyl(0,v,0,v<1?.189:.097,v<1?.189:.097,.041,gold,9);
    b.cyl(0,3.63,0,.135,.105,.07,gold,9);
    b.cyl(0,3.72,0,.246,.115,.21,iron,6);
    b.cyl(0,4.092,0,.34,.218,.574,0xffe6af,6,S.lamp);
    for(let i=0;i<4;i++){
      const a=i*TAU/4,sa=Math.sin(a),ca=Math.cos(a);
      b.beam([sa*.09,3.55,ca*.09],[sa*.23,3.74,ca*.23],.028,.028,iron);
    }
    for(let i=0;i<6;i++){
      const s=Math.sin(i*TAU/6+Math.PI/6),c=Math.cos(i*TAU/6+Math.PI/6);
      b.beam([s*.22,3.8,c*.22],[s*.34,4.403,c*.34],.048,.04,iron);
    }
    b.cyl(0,4.42,0,.394,.387,.096,iron,6);
    b.cyl(0,4.569,0,.082,.395,.224,iron,6);
    b.ell(0,4.765,0,.076,.135,.076,iron,7,4);
  });
}
export function lampAngle(w,x,z){
  const road=w.nearestRoad(x,z,{maxKind:4,limit:23});
  return road?Math.atan2(x-road.x,road.z-z):0;
}
function lamp(b){
  if(b.prop?.('lamp',0,0,0)===false)return;
  const bulb=[0,7.52,2.06];
  b.lights=[bulb];
  b.cyl(0,.06,0,.185,.205,.14,0x454d4d,8);
  b.cyl(0,.48,0,.112,.148,.86,0x525a5a,8);
  b.cyl(0,.93,0,.102,.118,.07,0x3b4242,8);
  b.box(0,.48,-.126,.088,.32,.03,0x3c4343);
  b.cyl(0,2.75,0,.078,.098,3.66,0x6a726e,8);
  b.cyl(0,4.58,0,.085,.085,.06,0x495150,8);
  b.cyl(0,5.95,0,.056,.074,2.72,0x717976,8);
  b.cyl(0,6.72,0,.076,.076,.16,0x495150,8);
  b.beam([0,6.72,0],[0,7.22,.62],.074,.084,0x5f6766);
  b.beam([0,7.22,.62],[0,7.59,1.56],.068,.076,0x676f6e);
  b.box(0,7.62,1.98,.44,.11,.96,0x768181);
  b.box(0,7.68,1.88,.32,.05,.64,0x596263);
  b.box(0,7.56,2.04,.50,.07,1.04,0x4b5355);
  b.box(...bulb,.42,.06,.86,ivory,S.lamp);
}
export function bench(b,x,y,z,angle=0){
  b.in(x,y,z,angle,()=>{
    if(b.prop?.('bench',0,0,0)===false)return;
    (b.benches??=[]).push({x:b.oX,y:b.oY,z:b.oZ,c:b.cs,s:b.sn});
    const slats=[0x945135,0x9c5739,0x8d4c32,0x975437];
    if(hasModel('seat')){
      for(let i=0;i<4;i++)b.in(0,0,.189-i*.124,0,()=>stamp(b,'seat',slats[i],S.woodDeck));
      for(let i=0;i<3;i++)b.in(0,.62+i*.142,-.19-.028*i,0,()=>stamp(b,'back',slats[i],S.woodDeck));
      for(const s of [-1,1])b.in(s*.744,0,0,0,()=>{
        stamp(b,'casting',iron);
        stamp(b,'rest',iron);
        for(let i=0;i<4;i++)b.ell(0,.536,.189-i*.124,.01,.004,.01,0x797769,6,3);
      });
      return;
    }
    for(let i=0;i<4;i++)b.moulding(0,.497,.189-i*.124,1.94,.075,.106,slats[i]);
    for(let i=0;i<3;i++)b.moulding(0,.679+i*.143,-.246,1.94,.11,.08,slats[i]);
    for(let u of [-.744,.744]){
      for(let v of [-.207,.207]){
        b.box(u,.224,v,.085,.54,.08,iron);
        b.box(u,.02,v,.13,.04,.14,iron);
      }
      b.beam([u,.16,.19],[u,.42,-.19],.038,.04,iron);
      b.box(u,.724,-.243,.053,.637,.067,iron);
      b.box(u,.446,0,.103,.08,.62,iron);
    }
    for(let u of [-.88,.88]){
      b.moulding(u,.63,-.02,.058,.045,.42,iron);
      b.box(u,.54,.16,.048,.18,.055,iron);
      b.box(u,.63,-.22,.048,.055,.11,iron);
    }
  });
}
export function parasol(b,x,y,z,color=0xe6d6b6,radius=1.82,cafe=true) {
  if(b.prop?.('parasol',x,y,z)===false)return;
  b.in(x,y,z,0,()=>{
    b.cyl(0,1.287,0,.037,.047,2.764,iron,8);
    b.cyl(0,.075,0,.3,.38,.15,0x746e64,8);
    if(cafe)b.lathe(0,.82,0,[[-.045,.653],[-.032,.679],[.027,.679],[.039,.665]],0xe5ddd0,32);
    for(let i=0;i<8;i++){
      let a=i*TAU/8,s=Math.sin(a),c=Math.cos(a),u=Math.sin(a+TAU/8),v=Math.cos(a+TAU/8);
      let col=tint(color,i%2?.94:1);
      const p=[radius*s,2.27,radius*c],q=[radius*u,2.27,radius*v];
      // A stretched fabric panel sags between the ribs and scallops at the hem.
      const cloth=(t,k)=>[(p[0]*(1-t)+q[0]*t)*k,
        2.92-.65*k+.094*Math.sin(Math.PI*k)-.069*Math.sin(Math.PI*t)*k,
        (p[2]*(1-t)+q[2]*t)*k];
      for(let j=0;j<4;j++){
        const a=j/4,d=(j+1)/4,A=cloth(a,.55),D=cloth(d,.55),P=cloth(a,1),Q=cloth(d,1);
        b.tri(A,[0,2.92,0],D,col);
        b.face(P,A,D,Q,col);
        b.face(P,Q,[Q[0],Q[1]-.16,Q[2]],[P[0],P[1]-.16,P[2]],tint(col,.91));
      }
      b.tube([[0,2.9,0],cloth(0,.55),p],.013,0xbca887,5);
    }
    b.ell(0,2.954,0,.067,.072,.067,0xc0ad8e,6,3);
    if(!cafe)return;
    for(let i=0;i<4;i++){
      let a=i*TAU/4+.14;
      b.in(Math.sin(a)*.96,0,Math.cos(a)*.96,-a,()=>{
        let col=i%2?0x715031:0x755137;
        b.moulding(0,.45,0,.44,.069,.44,col,.017);
        for(let j=0;j<3;j++)b.moulding(0,.683+j*.086,.206+j*.006,.44,.073,.047,col);
        for(let u of [-.166,.166]){
          b.tube([[u,.012,.236],[u,.382,.196],[u,.49,.195],[u,.67,.204],[u,.89,.241]],.017,iron,6);
          b.tube([[u,.01,-.202],[u,.363,-.173],[u,.4,-.127],[u,.409,.202]],.017,iron,6);
        }
      });
    }
  });
}
export function bollard(b,x,y,z) {
  if(b.prop?.('bollard',x,y,z)===false)return;
  b.cyl(x,y+.025,z,.126,.142,.056,0x344241,8);
  b.cyl(x,y+.16,z,.108,.118,.22,0x24302f,8);
  b.cyl(x,y+.352,z,.083,.101,.836,iron,8);
  b.cyl(x,y+.58,z,.092,.092,.04,0xddcd9d,8);
  b.cyl(x,y+.66,z,.092,.092,.04,0xddcd9d,8);
  b.ell(x,y+.766,z,.086,.084,.085,iron,8,4);
}
function stoneFountain(b){
  if(b.prop?.('fountain',0,0,0)===false)return;
  b.cyl(0,.244,0,1.55,1.7,.56,0xafa08b,12,S.granite);
  b.cyl(0,.538,0,1.43,1.43,.04,0x80b1bb,12,S.water);
  b.lathe(0,.42,0,[[0,.44],[.65,.18],[.79,.65],[.887,.75],[1.14,.112],[1.48,.117],[1.61,.039]],0xd0c1a8,9);
}
const FURNITURE_KINDS=new Set(['wallLamp','bench','bin','recycling','postBox','charger','atm','bollard']);
const NO_SHADOW_PROPS=new Set(['wallLamp','bollard','bin','postBox','charger','atm']);

// The near models keep every bevel and fastener. At range, share simple
// profiles with the same seat height, lamp emitter and ground contacts.
// Only the render geometry changes. Object IDs and instance transforms stay
// in the same list for breakage, lighting, sitting and flight collision.
const distantFurniture={
  bench(b){
    for(let i=0;i<4;i++)b.box(0,.497,.189-i*.124,1.94,.075,.106,0x945135);
    for(let i=0;i<3;i++)b.box(0,.62+i*.142,-.19-.028*i,1.94,.106,.064,0x945135);
    for(const x of [-.744,.744]){
      b.box(x,.45,0,.088,.068,.59,iron);
      b.box(x,.242,.193,.079,.49,.073,iron);
      b.beam([x,0,-.165],[x,.935,-.282],.075,.074,iron);
      b.box(x,.665,0,.058,.048,.464,iron);
      b.box(x,.56,.183,.041,.201,.044,iron);
    }
  },
  bin(b){
    b.cyl(0,.11,0,.134,.112,.22,iron,7);
    b.cyl(0,.461,0,.17,.146,.551,0x39504a,8);
    b.cyl(0,.884,0,.14,.198,.087,iron,8);
    for(const x of [-.15,.15])b.box(x,.786,0,.024,.185,.028,iron);
  },
  classic(b){
    b.cyl(0,.415,0,.139,.273,.83,iron,6);
    b.cyl(0,2.214,0,.073,.12,2.898,iron,6);
    b.cyl(0,3.719,0,.235,.093,.198,iron,6);
    b.cyl(0,4.092,0,.34,.218,.574,0xffe6af,6,S.lamp);
    b.cyl(0,4.531,0,.043,.402,.304,iron,6);
    b.cyl(0,4.765,0,.025,.071,.21,iron,5);
  },
  lamp(b){
    b.cyl(0,.45,0,.12,.166,.9,0x525a5a,6);
    b.cyl(0,4.114,0,.058,.101,6.448,0x6a726e,6);
    b.beam([0,6.72,0],[0,7.22,.62],.074,.084,0x5f6766);
    b.beam([0,7.22,.62],[0,7.59,1.56],.068,.076,0x676f6e);
    b.box(0,7.606,2.04,.5,.136,1.04,0x596263);
    b.box(0,7.52,2.06,.42,.06,.86,ivory,S.lamp);
  }
};

export class Scenery {
  constructor(scene,world,mat){
    this.world=world;this.types={};this.scene=scene;this.mat=mat;this.last=null;
    this.tmp=new T.Object3D();
    this.foliage=foliageMaterials(mat.main);
    this.found=new Set();
    this.clearings=new Map();
    for(let i=0;i<6;i++){
      this.types['tree'+i]=treeInstance((b,d)=>broadleaf(b,i,false,d));
      this.types['treeStreet'+i]=treeInstance((b,d)=>broadleaf(b,i,true,d));
    }
    this.types.pine=treeInstance(conifer);
    // Reuse a single grass patch for unpaved meadow and woodland clearings.
    const grass=new Batch(),random=rng(731);
    for(let i=0;i<38;i++){
      const a=random()*TAU,x=random()*1.34-.67,z=random()*1.34-.67;
      const dx=.019*Math.sin(a),dz=.019*Math.cos(a),height=.075+random()*.116;
      const hue=tint(0xa6a96a,.81+random()*.34);
      grass.face([x-dx,-.03,z-dz],[x+dx,-.03,z+dz],[x+dx*.63+dz,height*.68,z+dz*.63-dx],
        [x-dx*.63+dz,height*.68,z-dz*.63-dx],[0x45472a,0x404826,0x748143,0x787c3e]);
      grass.tri([x-dx*.63+dz,height*.68,z-dz*.63-dx],[x+dx*.63+dz,height*.68,z+dz*.63-dx],
        [x+3.46*dz,height,z-3.46*dx],[0x787c3e,0x748143,hue]);
      if(i%5===0)grass.face([x-.056,.01,z],[x,.018,z-.028],[x+.074,.009,z+.012],
        [x,.013,z+.028],i%2?0x927342:0x897645);
    }
    this.grass={geo:grass.build(),instances:[]};
    // Rotation about the patch origin can swing any blade towards the kerb.
    this.grass.radius=0;
    for(let i=0;i<grass.p.length;i+=3)
      this.grass.radius=Math.max(this.grass.radius,Math.hypot(grass.p[i],grass.p[i+2]));
    for(const [name,fn] of [
      ['lamp',lamp],['classic',classicLamp],['wallLamp',wallLantern],['bench',b=>bench(b,0,0,0)],
      ['bin',bin],['recycling',recycling],['postBox',postBox],['charger',charger],
      ['atm',atm],['bollard',b=>bollard(b,0,0,0)],['fountain',stoneFountain],
    ])this.template(name,fn);
  }
  template(name,fn){
    let b=new Batch();fn(b);
    if(name!=='fountain'&&name!=='bench')b.cutaway();
    const t=this.types[name]={geo:b.build(),lights:b.lights,instances:[],mesh:null};
    if(distantFurniture[name]){
      const far=new Batch();
      distantFurniture[name](far);
      if(name!=='bench')far.cutaway();
      t.farGeo=far.build();
    }
  }
  add(name,x,z,scale=1,a=0,crownScale=scale){
    const t=this.tmp,group=this.types[name];
    if(group.detail){
      // A stand of trees can lie inside more than one land-cover polygon.
      const id=Math.round(x*100)*2000000+Math.round(z*100);
      if(this.found.has(id))return;
      this.found.add(id);
      if(!treeAllowed(this.world,x,z,scale))return;
    }
    if(!hasPropGround(this.world,x,z))return;
    const floor=group.detail?this.world.height(x,z):this.world.floor(x,z,null);
    const kind=canonicalProp(name);
    const key=kind?propKey(kind,x,z):null;
    if(key&&this.world.propDestroyed?.(kind,x,z))return;
    this.world.addPropObject?.(name,x,floor,z,{a,scale});
    if(name==='bench')this.benches.push({x,y:floor,z,c:Math.cos(a),s:Math.sin(a),key});
    t.position.set(x,floor,z);
    t.rotation.y=-a;t.scale.set(crownScale,scale,crownScale);t.updateMatrix();
    const matrix=t.matrix.clone();
    group.instances.push(matrix);
    (group.keys??=[]).push(key);
    if(group.detail&&!this.highAir&&dist2(x,z,this.last.x,this.last.z)<this.nearSquared)group.detail.instances.push(matrix);
  }
  uploadType(name,t){
    const isTree=!!t.detail;
    const opts=isTree
      ?{castShadow:true,center:this.last,nearR:64,farR:this.low||this.flying?64:185}
      :{castShadow:!this.flying&&!NO_SHADOW_PROPS.has(name),center:this.last,nearR:t.farGeo&&(this.low||this.flying)?28:64,farR:0};
    uploadInstances(this.scene,t,isTree?this.foliage.core:this.mat.main,false,opts);
    if(isTree)uploadInstances(this.scene,t.detail,this.foliage.detail,true);
  }
  destroy(key){
    if(!key)return;
    let changed=false;
    for(const [name,t] of Object.entries(this.types)){
      const keys=t.keys;
      if(!keys?.length||!keys.includes(key))continue;
      let n=0;
      for(let i=0;i<keys.length;i++){
        if(keys[i]===key)continue;
        t.instances[n]=t.instances[i];keys[n]=keys[i];n++;
      }
      t.instances.length=n;keys.length=n;changed=true;
      this.uploadType(name,t);
    }
    this.benches=this.benches.filter(b=>b.key!==key);
    return changed;
  }
  update(x,z,low=false,forced=false,compact=false,agl=0){
    const flying=agl>22,highAir=agl>48,step=flying?18:9;
    if(!forced&&this.last&&this.low===low&&this.compact===compact&&this.flying===flying&&this.highAir===highAir&&dist2(x,z,this.last.x,this.last.z)<step*step)return;
    this.last={x,z};this.low=low;this.compact=compact;this.flying=flying;this.highAir=highAir;
    const w=this.world,{radius,near}=this.foliage.limits(this.density==null?low:this.density<2,compact||this.density===0);
    this.nearSquared=near*near;
    this.grass.instances.length=0;
    if(!low&&!compact&&!flying&&this.density!==0&&w.paving){
      const extent=this.density===2?24:16;
      this.foliage.grassRange(extent);
      const samples=new Set();
      for(const area of w.areas.query(x,z,extent)){
        if(area.kind<2||area.kind>4)continue;
        for(let i=Math.floor(Math.max(x-extent,area.minX)/1.6);i*1.6<Math.min(x+extent,area.maxX);i++){
          for(let j=Math.floor(Math.max(z-extent,area.minZ)/1.6);j*1.6<Math.min(z+extent,area.maxZ);j++){
            const id=hash(i,j),random=rng(id);
            const u=(i+random())*1.6,v=(j+random())*1.6;
            if(samples.has(id)||!inside(u,v,area.rings)||w.paving.typeAt(u,v)!==-1||!hasPropGround(w,u,v))continue;
            if(this.grassAllowed&&!this.grassAllowed(u,v,this.grass.radius))continue;
            const road=w.nearestRoad(u,v,{maxKind:11,limit:8});
            if(road&&road.dist<road.road.width/2+.92||w.blocked(u,v,.72))continue;
            samples.add(id);
            this.tmp.position.set(u,w.height(u,v),v);
            this.tmp.rotation.y=random()*TAU;this.tmp.scale.set(1,area.kind===3?.62:1,1);
            this.tmp.updateMatrix();this.grass.instances.push(this.tmp.matrix.clone());
          }
        }
      }
    }
    uploadInstances(this.scene,this.grass,this.foliage.grass,true);
    this.found.clear();
    this.benches=[];
    for(const t of Object.values(this.types)){
      t.instances.length=0;
      if(t.keys)t.keys.length=0;
      if(t.detail)t.detail.instances.length=0;
    }
    for(let p of w.points.query(x,z,radius)){
      let d=dist2(x,z,p.x,p.z);
      if(d>radius*radius)continue;
      if(p.kind>1&&d>225*225)continue;
      if(p.display===false)continue;
      const {x:X,z:Z}=p.display||p;
      if(p.kind===0||p.kind===1) {
        const tree=pointTree(p);
        if(tree)this.add(tree.name,X,Z,tree.scale,tree.a,p.crownScale);
      }else if(p.kind===2){
        this.add(inCentre(X,Z)?'classic':'lamp',X,Z,1,lampAngle(w,X,Z));
      }else if(p.kind===7){
        const near=w.nearestRoad(X,Z,{maxKind:4,limit:32});
        const a=near?near.segment.dir:0;
        this.add('bench',X,Z,1,a);
      }else if(p.kind===8&&dist2(X,Z,406,1011)>67*67&&!inCentre(X,Z)&&Math.abs(X-3900)>85)this.add('fountain',X,Z);
    }
    for(let o of w.furniture?.query(x,z,radius)||[]){
      const d=dist2(x,z,o.x,o.z);
      if(d>radius*radius)continue;
      if(o.kind==='pine'){
        this.add('pine',o.x,o.z,o.scale,o.a);
      }else if(o.kind==='tree'){
        const seed=hash(o.x*93,o.z*7)>>>0;
        const key='treeStreet'+(seed%6);
        this.add(key,o.x,o.z,o.scale,(seed%90)*TAU/90);
      }else if(o.kind==='lamp'||o.kind==='classic'){
        if(d>280**2)continue;
        this.add(o.kind,o.x,o.z,o.ref?.id==='circular'?1.215:1,o.a);
      }else if(FURNITURE_KINDS.has(o.kind)){
        if(d>280**2)continue;
        this.add(o.kind,o.x,o.z,1,o.a);
      }
    }
    // Sample land cover deterministically, testing roads before placing woodland.
    const spacing=12;
    let woods=w.areas.query(x,z,radius).filter(a=>a.kind===2||a.kind===3);
    for(let a of woods){
      const pitch=a.kind===2?spacing:19;
      let x0=Math.floor(Math.max(x-radius,a.minX)/pitch),x1=Math.ceil(Math.min(x+radius,a.maxX)/pitch);
      let z0=Math.floor(Math.max(z-radius,a.minZ)/pitch),z1=Math.ceil(Math.min(z+radius,a.maxZ)/pitch);
      for(let i=x0;i<x1;i++)for(let j=z0;j<z1;j++){
        let r=rng(hash(i,j)),u=(i+r())*pitch,v=(j+r())*pitch,d=dist2(x,z,u,v);
        if(d>radius*radius||inCentre(u,v)||!inside(u,v,a.rings))continue;
        if(Math.abs(u+3326)<48&&Math.abs(v+4881)<27)continue;
          if(dist2(u,v,900,1347)<32*32)continue;
          if(byTracks(u,v,19))continue;
        if(Math.abs(u+205)<16&&Math.abs(v-412)<9)continue;
          if(Math.abs(u+406)<126&&Math.abs(v+1388)<125)continue;
        if(u>3815&&u<4040&&v>-553&&v<-480)continue;

        const id=(i+1024)*4096+(j+1024)*2+(a.kind-2);
        let allowed=this.clearings.get(id);
        if(allowed===undefined){
          const road=w.nearestRoad(u,v,{maxKind:11,limit:9});
          allowed=!w.blocked(u,v,1.6)&&(!road||road.dist>=road.road.width/2+1.15)&&clearGround(w,u,v,.325);
          if(this.clearings.size>=8192)this.clearings.clear();
          this.clearings.set(id,allowed);
        }
        if(allowed)this.add('tree'+Math.floor(r()*4),u,v,.98+r()*.85,r()*TAU);
      }
    }
    for(const [name,t] of Object.entries(this.types))this.uploadType(name,t);
  }
}

