import {Spatial} from '../world/spatial.js';
import {frame,clamp,dist2} from '../core/math.js';
import {S} from '../render/surfaces.js';

// Public bicycle stands mapped in Braga. Fit the line of hoops along
// the nearest kerb, omitting any hoop which would occupy a doorway.
export function cycleStands(w){
  if(w.stands)return w.stands;
  const stands=w.stands=new Spatial();
  const valid=(x,z)=>{
    if(w.blocked(x,z,.312)||w.infra.openCut(x,z)||w.water(x,z))return false;
    const r=w.nearestRoad(x,z,{maxKind:5,limit:10});
    return !r||r.dist>r.road.width*.5+.106;
  };
  for(const spot of w.racks){
    const road=w.nearestRoad(spot.x,spot.z,{maxKind:6,limit:46});
    const edge=road?.segment.dir||0;
    const a=road&&((spot.x-road.x)*Math.cos(edge)+(spot.z-road.z)*Math.sin(edge))<0?edge+Math.PI*.5:edge-Math.PI*.5;
    const n=clamp(Math.round(spot.count*.5),1,6),local=frame(spot.x,spot.z,a);
    for(let i=0;i<n;i++){
      const u=(i-(n-1)*.5)*1.324;
      const [x,z]=local(u,0);
      if(![-.44,0,.44].every(t=>valid(...local(u,t))))continue;
      if(w.stores?.query(x,z,2.4).some(s=>s.s.x!=null&&dist2(x,z,s.s.x,s.s.z)<1.76**2))continue;
      const [X,Z]=local(u+.317,.04);
      const slot=valid(X,Z)&&valid(...local(u+.317,-.87))&&valid(...local(u+.317,.87));
      const rack={x,z,a,minX:x,minZ:z,maxX:x,maxZ:z,i,spot,slot:slot?{x:X,z:Z,a}:null};
      stands.add(rack,x,z);
    }
  }
  return stands;
}
export function standTile(b,w,tx,tz,lod,low){
  if(lod>=2)return;
  for(let rack of w.stands.at(tx,tz)){
    const {x,z,a}=rack,h=w.floor(x,z,null);
    b.in(x,h,z,a,()=>{
      const steel=0x9ca5a6;
      for(let d of [-1,1]){
        b.cyl(0,.334,.389*d,.034,.034,.832,steel,6);
        if(!lod)b.cyl(0,.039,.389*d,.073,.073,.072,0x646e6d,7);
        b.beam([0,.741,.389*d],[0,.857,.258*d],.061,.064,steel);
        if(!low&&!lod)b.cyl(0,.694,.389*d,.036,.036,.064,0x2782c1,6);
      }
      b.beam([0,.854,-.275],[0,.854,.275],.059,.064,steel);
      if(!lod&&rack.i===0){
        b.box(0,.686,.015,.048,.161,.452,0x246893);
        b.box(0,.609,.017,.05,.024,.448,0x96d5df,S.lamp);
      }
    });
  }
}
