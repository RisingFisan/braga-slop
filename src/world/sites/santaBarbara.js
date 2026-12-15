import {frame,inside} from '../../core/math.js';

// The Praceta is reached through two covered passages. The café is in the
// older north range, not in the glass commercial centre over the west one.
export const north=167119697,west=167119699,east=167119688,south=167119683,lanchonete=1257535509;
export const landing=10.05;
export const treads=[1.11,1.46,1.81,2.16];
export const stepY=i=>landing-.17*i;
export const pavingY=x=>9.33+.016*(x-20);

export function santaBarbara(w){
  const h=w.byId.get(north);
  if(!h)return;
  const edge=10,r=h.rings[0],x0=r[edge],z0=r[edge+1];
  const dx=r[edge-2]-x0,dz=r[edge-1]-z0,width=Math.hypot(dx,dz);
  const a=Math.atan2(dz,dx),at=frame(x0,z0,a);
  // Narrow unarched entrance, then seven arches. SAGA's display occupies
  // the first; the interactive door is under the balcony in the second.
  const start=3.55,pitch=(width-start)/7,door=start+1.5*pitch;
  const [tx,tz]=at(door,0),[x,z]=at(door,2.76);
  const cafe={id:'shop-saga',name:'SAGA Cookies',kind:'cafe',cuisine:'cookies coffee culture',
    street:'Praceta de Santa Bárbara, 3, Loja 3',building:north,bIndex:w.allBuildings.indexOf(h),
    edge,tx,tz,x,z,a,width:pitch*1.93,osmX:tx,osmZ:tz};
  w.businesses=w.businesses.concat(cafe);
  const court=w.areas.query(x,z,1).find(q=>q.kind===0&&inside(x,z,q.rings));
  return {cafe,court,x0,z0,a,width,start,pitch,cs:dx/width,sn:dz/width};
}

export function pracetaFloor(site,x,z,base){
  const {x0,z0,cs,sn,width,court}=site;
  const u=(x-x0)*cs+(z-z0)*sn,v=(z-z0)*cs-(x-x0)*sn;
  if(u>=0&&u<=width&&v>=0){
    for(let i=0;i<treads.length;i++)if(v<=treads[i])return stepY(i);
  }
  return court&&inside(x,z,court.rings)?Math.max(base,pavingY(x)):base;
}
