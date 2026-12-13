import {extents,frame,hash,inside} from '../../core/math.js';

// Distances along the first long alignment of Rua do Sol Nascente, starting
// at Rua da Corredoura. Cross-street distances are positive to the southeast.
// The road and the Travessa keep their full OSM polylines, including the bend.
const X=-1475.6,Z=2717.8;
export const bearing=Math.atan2(2572.4-Z,-1317.3-X);
export const metres=frame(X,Z,bearing);
const C=Math.cos(bearing),S=Math.sin(bearing),pi=Math.PI;
export const grid=(x,z)=>[(x-X)*C+(z-Z)*S,-(x-X)*S+(z-Z)*C];

// OSM building, treatment, front angle from the alignment, homes sharing
// its outline, height to eaves, masonry colour and garden gate alignment.
// Multiple homes share a mapped outline. Floors step with the gradient.
const stone=0xe6d7bf,bone=0xf5ebd6,white=0xf4f3ec;
const models=[
  [1354968119,'quarry',0,1,8.321,0xcbc8c0,-7.189],
  [1354968120,'quarry',-pi/2,1,6.835,0xcac9c4,31.617],
  [159151909,'cube',pi/2,1,7.743,0xe2d6c6,43.866],
  [1354968111,'cream',-pi/2,3,7.591,0xf4e1c4,94.712],
  [1354968114,'cube',pi/2,3,7.875,0xe6d8c6,106.597],
  [1354968115,'glass',-pi/2,3,8.087,0xd4c0ac,157.621],
  [1354968116,'shell',pi/2,3,7.916,0xeee8da,170.122],
  [1354968110,'cream',pi,2,6.486,bone,-37.175],
  [1354968101,'terrace',pi,3,8.142,0xdcaa84,5.811],
  [1354968100,'oxide',pi,3,8.321,0xae5143,6.031],
  [340340880,'brickpanel',pi,1,8.25,0xede4d0,6.044],
  [1354968104,'cream',pi,2,7.763,0xeee1c8,6.078],
  [1354968105,'ochre',pi,4,7.936,0xe7d2af,6.068],
  [1354968108,'white',pi,4,8.241,white,5.97],
  [1354968109,'ribbon',pi/2,1,10.437,0xe7e3da],
  // End of Rua Planalto de Quintela in the direct sightline of the bend.
  [1304886877,'brick',0,7,7.978,0xc1906c,3.116],
  [159151907,'villa',0,1,6.81,bone,3.895],
  [1354968113,'brick',0,5,8.052,0xc5a07c,3.175],
  [1354968112,'brick',0,6,8.054,0xcda384,3.246],
  [1288991567,'corredoura',pi,1,6.829,0xf3da9f],
  [1288991566,'corredoura',pi,1,6.829,0xecd095],
  [1354968102,'villa',pi/2,1,5.958,0xe1ccad],
  [1354968106,'shed',0,1,2.837,stone],
  [1354968107,'shed',0,1,2.599,0xc7c0b4],
];
// Two groups absent in the original building layer. The north-up DGT
// Orto 2025 shows the adjoining flat roofs, party walls and entrances.
// https://geo.dgterritorio.gov.pt/wms/ortos2025
const infill=[
  [[12.244,-24.432,26.714,-24.608,26.893,-11.864,12.292,-11.812],
    'quarry',0,2,8.262,0xdbcdbb,-7.481],
  [[47.762,-35.845,62.502,-35.812,62.543,-19.793,47.954,-20.127],
    'aqua',pi/2,2,7.157,0xf1eddd,43.872],
];
// Mirrored entrance pairs leave the street trees and public lamp posts
// in the gaps between the car gates. Positive is right when viewed head on.
const entrances={
  1354968101:[-1,1,1],1354968100:[-1,1,-1],340340880:[1],
  1354968104:[-1,1],1354968105:[-1,1,1,1],1354968108:[1,-1,1,-1],
};
function footprint(w,flat){
  const ring=[];
  for(let i=0;i<flat.length;i+=2)ring.push(...metres(flat[i],flat[i+1]));
  const b=extents(ring),{x,z}=b;
  const found=w.buildings.query(x,z,2).find(h=>inside(x,z,h.rings));
  if(found)return found;
  Object.assign(b,{id:0,type:1,rings:[ring],seed:hash(x*11,z*11),centre:false,
    size:Math.sqrt((b.maxX-b.minX)*(b.maxZ-b.minZ)),ground:w.height(x,z),special:false});
  w.buildings.add(b,b.minX,b.minZ,b.maxX,b.maxZ);
  w.allBuildings.push(b);
  w.collider(b.rings,8.31);
  return b;
}

function analyse(w,h,style,face,count,H,paint,gate){
  const ring=h.rings[0],dir=bearing+face;
  let front,best=-Infinity;
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1];
    const W=Math.hypot(dx,dz);
    const score=(dx*Math.cos(dir)+dz*Math.sin(dir))/W*100+W*.314;
    if(score>best){
      best=score;front={x:ring[i]+dx*.5,z:ring[i+1]+dz*.5,a:Math.atan2(dz,dx),W};
    }
  }
  const {x,z,a,W}=front,at=frame(x,z,a);
  const c=Math.cos(a),s=Math.sin(a);
  const local=(X,Z)=>[(X-x)*c+(Z-z)*s,-(X-x)*s+(Z-z)*c];
  let D=0;
  for(let i=0;i<ring.length;i+=2)D=Math.max(D,-local(ring[i],ring[i+1])[1]);
  const lot=W/count;
  const base=(u,v)=>w.height(...at(u,v));
  const depth=u=>{
    if(gate===undefined)return 0;
    if(Math.abs(gate)<5)return gate;
    const axis=Math.abs(Math.sin(face))>.5?0:1;
    const n=grid(...at(u,0))[axis],d=grid(...at(u,1))[axis]-n;
    return Math.max(.988,(gate-n)/d);
  };
  const datum=Array.from({length:count},(_,i)=>base((i+.5)*lot-W*.5,.663)+.104);
  const peak=Math.max(...datum)+H;
  if(style==='ribbon'&&h.parts?.[0][0].length===34){
    // Retain the full upper floor while recessing the pier at the corner
    // of the arcade on Rua José Vidal da Costa. The through walk, steps and
    // access lane pass under the slab. The long café wall stays in place.
    const wall=h.parts[0][0];
    const point=(i,x,z)=>wall.splice(i*2,2,...at(x,z));
    point(2,-33.916,-13.968);
    point(3,-33.436,-14.116);
    point(4,-32.914,-14.124);
    point(5,-32.297,-14.17);
    point(8,-2.433,-14.63);
    point(9,-2.178,-14.821);
    point(10,-2.112,-15.006);
    point(11,-1.362,-15.018);
    point(12,-.686,-15.013);
    point(13,-.639,-14.834);
    point(14,-.502,-14.758);
  }
  h.style={...h.style,color:paint,shop:-1};
  h.height=peak-h.ground;
  h.floors=style==='shed'?1:H>=7.4?3:2;
  h.roof=!['ribbon','quarry','aqua'].includes(style);
  // Collider heights are copied by the city loader, so update them along
  // with the visual profile. The bakery's recessed ground polygon survives.
  const rings=h.parts||[h.rings];
  for(const entry of w.colliders.query(h.x,h.z,h.size+1)){
    if(rings.includes(entry.rings))entry.height=h.height;
  }
  return h.sun={...front,at,local,style,count,H,paint,depth,base,datum,lot,D,gate,face,doors:entrances[h.id]};
}

// Shared boundary segments between the perpendicular rows of villas.
// Corners are cut back for the actual paths, lamps and parking recesses.
export const walls=[
  [1.681,-10.844,4.322,-7.189,1.321,'cream'],
  [26.776,-7.481,30.023,-7.848,1.285,'cream'],
  [30.023,-7.848,31.624,-10.27,1.327,'cream'],
  [31.624,-10.27,31.624,-32.573,1.278,'cream'],
  [43.866,-11.72,45.702,-8.245,1.54,'white'],
  [45.702,-8.245,64.12,-8.732,1.54,'white'],
  [64.12,-8.732,76.522,-8.361,1.441,'vine'],
  [76.522,-8.361,92.371,-8.198,1.383,'white'],
  [92.371,-8.198,94.712,-11.687,1.38,'white'],
  [106.597,-11.4,109.06,-8.432,1.43,'white'],
  [109.06,-8.432,125.468,-8.29,1.437,'white'],
  [125.468,-8.29,139.346,-8.69,1.311,'vine'],
  [139.346,-8.69,155.211,-8.723,1.449,'cream'],
  [155.211,-8.723,157.621,-10.983,1.432,'cream'],
  [170.122,-11.891,173.21,-8.717,1.421,'white'],
  [173.21,-8.717,188.444,-8.102,1.481,'white'],
  [188.444,-8.102,199.874,-7.971,1.404,'vine'],
  [17.849,15.51,20.226,8.768,1.856,'vine'],
  [20.226,8.768,24.738,5.811,1.715,'cream'],
  [51.748,5.811,58.556,6.031,1.587,'cream'],
  [85.179,6.031,93.551,6.044,1.416,'cream'],
  [102.564,6.044,110.583,6.078,1.444,'vine'],
  [126.97,6.078,135.346,6.068,1.418,'cream'],
  [168.669,6.068,177.731,5.97,1.556,'vine'],
  [210.679,5.97,219.689,5.481,1.44,'white'],
  [219.689,5.481,218.69,23.78,1.46,'vine'],
  // The ochre villas and metal gate behind the zebra at the southwest end.
  [-9.824,7.238,-3.64,11.947,1.432,'rail'],
  [-3.64,11.947,.991,15.181,1.377,'rail'],
  [.991,15.181,3.051,17.119,1.416,'rail'],
  [3.051,17.119,6.574,20.696,1.389,'portal'],
  [6.574,20.696,10.43,26.262,1.414,'rail'],
  // Glass-topped enclosure opposite the granite villas at the entrance.
  [-25.984,-8.697,-10.731,-6.76,1.587,'screen'],
  [-10.731,-6.76,-8.217,-7.773,1.583,'screen'],
  [-8.217,-7.773,-18.589,-24.648,1.564,'screen'],
];
// Rear walls and garden annexes that remain visible from a roof or
// helicopter. Keep service paths clear of every private enclosure.
const walled={
  1354968101:26.131,1354968100:30.391,340340880:30.733,
  1354968104:31.796,1354968105:33.135,1354968108:34.629,
};
// Width and depth in metres. A zero depth denotes a circular liner.
export const pools=[
  [-1.829,-25.464,6.835,2.369,-.177],
  [63.778,-10.345,6.122,2.325,-.027],
  [137.58,-10.993,3.728,0,0],
  [95.708,27.522,3.384,0,0],
  [199.432,28.429,2.799,0,-.013],
];
export const sheds=[
  [129.09,-32.902,6.941,7.352,.011],
  [129.077,-25.036,6.956,7.531,.011],
  [129.129,-17.017,6.952,7.897,.011],
  [91.271,29.011,3.364,3.684,-.042],
  [121.682,30.294,4.619,2.502,.033],
  [199.653,32.997,6.868,2.596,.058],
];
function courtBounds(w,plots){
  for(const h of plots){
    const p=h.sun,back=walled[h.id];
    if(!back)continue;
    const wall=[];
    for(let i=0;i<=p.count;i++){
      const u=p.lot*i-p.W*.5;
      const front=grid(...p.at(u,-p.D));
      const rear=[front[0],back];
      const segment=[...front,...rear];
      wall.push(segment);
      if(i)wall.push([wall.at(-2)[2],back,...rear]);
    }
    p.rear=wall;
    for(const [x,z,u,v] of wall){
      w.solid(...metres((x+u)*.5,(z+v)*.5),Math.hypot(u-x,v-z),.132,bearing+Math.atan2(v-z,u-x),1.133);
    }
  }
  for(const [u,v,width,depth,angle] of sheds){
    w.solid(...metres(u,v),width,depth,bearing+angle,2.451);
  }
  for(const [u,v,width,depth,angle] of pools){
    if(depth)w.solid(...metres(u,v),width,depth,bearing+angle,.744);
    else{
      const ring=[];
      for(let j=0;j<14;j++){
        const a=j*Math.PI/7;
        ring.push(...metres(u+Math.cos(a)*width*.5,v+Math.sin(a)*width*.5));
      }
      w.collider([ring],.822);
    }
  }
}
const storage=new WeakMap();
export function solNascenteBounds(w){
  if(storage.has(w))return storage.get(w);
  if(!w.byId.get(1354968109))return [];
  const plots=[];
  const register=(h,...spec)=>{
    if(!h||h.special||h.sun)return;
    const p=analyse(w,h,...spec);
    plots.push(h);
    if(p.gate!==undefined){
      const U=p.W*.499;
      const wall=(k,offset)=>p.at(k,p.depth(k)+offset);
      w.collider([[...wall(-U,-.087),...wall(U,-.087),...wall(U,.087),...wall(-U,.087)]],1.389);
    }
  };
  for(const [id,...spec] of models)register(w.byId.get(id),...spec);
  for(const [outline,...spec] of infill)register(footprint(w,outline),...spec);
  for(const [x,z,u,v,height] of walls){
    w.solid(...metres((x+u)*.5,(z+v)*.5),Math.hypot(u-x,v-z),.187,
      bearing+Math.atan2(v-z,u-x),height);
  }
  courtBounds(w,plots);
  storage.set(w,plots);
  return plots;
}
