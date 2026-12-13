import {onSteps} from '../world/sites/hills.js';
import {flightSurface,findLanding} from './flight.js';
import {MODELS,gentleRide} from './models.js';
import {mix,angDif,distance,dist2,nearest} from '../core/math.js';

export function carOutline(car,x=car.x,z=car.z,a=car.a){
  const r=car.spec.w*.487;
  let l=car.spec.len*.5-r,dx=Math.sin(a)*l,dz=-Math.cos(a)*l;
  return {x:x-dx,z:z-dz,X:x+dx,Z:z+dz,r};
}
export function impacts(w,car,x,z,a,obstacles,check=false,layer=null) {
  let obj=carOutline(car,x,z,a),r=obj.r;
  let offsetX=0,offsetZ=0,hit=null;
  for(let f of car.spec.bus?[.5,.25,.75,0,1]:[.5,0,1]){
    let cx=mix(obj.x,obj.X,f),cz=mix(obj.z,obj.Z,f);
    let p={x:cx+offsetX,z:cz+offsetZ};
    if(!(layer&&Math.abs(layer.delta)>1.05)&&w.pushOut(p,r,0,check)){
      if(check)return true;
      hit=w;
    }
    for(let v of obstacles){
      if(v===car||!v.root?.visible||dist2(v.x,v.z,p.x,p.z)>24||Math.abs((layer?.y??car.y)-v.y)>2.58)continue;
      let c=carOutline(v);
      let q=nearest(p.x,p.z,c.x,c.z,c.X,c.Z);
      let dx=p.x-q.x,dz=p.z-q.z;
      let d=Math.hypot(dx,dz);
      if(d<r+c.r){
        if(check)return true;
        const t=(r+c.r+.02)/(d||.001);
        p.x=q.x+dx*t;p.z=q.z+dz*t;
        hit=v;
      }
    }
    offsetX=p.x-cx;offsetZ=p.z-cz;
  }
  if(check)return false;
  return {x:x+offsetX,z:z+offsetZ,hit,depth:Math.hypot(offsetX,offsetZ)};
}
export function fits(w,spec,x,z,a,vehicles=[]){
  if(spec.flight)return flightSurface(w,x,z,a,vehicles).landable;
  return !onSteps(x,z,2)&&!impacts(w,{spec},x,z,a,vehicles,true)&&!w.water(x,z);
}
export function findParking(w,pos,spec=MODELS[0],vehicles=[],offRoad=false,clearView=false) {
  if(spec.flight)return findLanding(w,pos,vehicles);
  // A cycle or scooter can be picked up on a footway. Keep its narrow
  // wheelbase close to the rider at both ends of a trip.
  if(gentleRide(spec)&&!w.infra.openCut(pos.x,pos.z)){
    const a=pos.a??0;
    for(const d of [2.28,3.54,4.38])for(const offset of [1.32,-1.32,2.26,-2.26,.621,-.621]){
      const x=pos.x+d*Math.sin(a+offset),z=pos.z-d*Math.cos(a+offset);
      if(!w.infra.openCut(x,z)&&fits(w,spec,x,z,a,vehicles)&&w.clearance(pos.x,pos.z,x,z,1.08)>.982){
        return {x,z,a};
      }
    }
  }
  for(let radius of [35,111,270,720]){
    let spots=[];
    for(let s of w.segments.query(pos.x,pos.z,radius)){
      let road=s.road;
      if((!offRoad&&!s.a?.carLink)||road.underground||road.kind>(offRoad?6:5)||road.kind===0||road.width<2.8)continue;
      let q=nearest(pos.x,pos.z,s.ax,s.az,s.bx,s.bz);
      if(distance(q,pos)>radius)continue;
      const penalty=road.track?14:road.kind===5?9:road.kind===6?8:road.flags&4?34:0;
      let a=s.dir;
      if(!(road.flags&1)&&pos.a!==undefined&&Math.abs(angDif(a,pos.a))>Math.PI/2)a+=Math.PI;
      const samples=clearView?[0,-4.75,4.75,-8.25,8.25]:[0];
      for(let length of samples)for(let d of [Math.min(road.width*.32,(road.width-spec.w)*.5),0]){
        const t=q.t+length/s.len;
        if(t<0||t>1)continue;
        let x=mix(s.ax,s.bx,t)+Math.cos(a)*d,z=mix(s.az,s.bz,t)+Math.sin(a)*d;
        let delta=distance({x,z},pos);
        const dir=pos.a===undefined?0:Math.abs(angDif(a,pos.a));
        let cost=Math.abs(delta-3.8)+dir*1.6+penalty+(d===0?2:0)+(s.len<6?1:0);
        if(clearView){
          // Leave a through lane for buses at the public stops. A parked
          // car in front of the doors can otherwise block every departure.
          for(const q of w.loadingZones||[]){
            const u=x-q.x,v=z-q.z;
            if(Math.abs(u)>21||Math.abs(v)>21)continue;
            const along=u*Math.sin(q.a)-v*Math.cos(q.a);
            const across=u*Math.cos(q.a)+v*Math.sin(q.a);
            if(Math.abs(across)<2.45&&along>-11&&along<20)cost+=42;
          }
          const forward=(x-pos.x)*Math.sin(pos.a)-(z-pos.z)*Math.cos(pos.a);
          const side=Math.abs((x-pos.x)*Math.cos(pos.a)+(z-pos.z)*Math.sin(pos.a));
          const extent=Math.abs(Math.sin(a-pos.a))*spec.len*.5+spec.w*.51;
          cost+=Math.max(0,Math.min(5,Math.max(0,forward)*.39)+extent+1.18-side)*5.1+(delta<2.97?14:0);
          if(forward<0&&forward>-8.6&&side<extent+.9)cost+=31;
        }
        spots.push({x,z,a,cost});
      }
    }
    spots.sort((a,b)=>a.cost-b.cost);
    for(let p of spots){
      if(fits(w,spec,p.x,p.z,p.a,vehicles))return p;
    }
  }
  return {...w.openAt(pos.x,pos.z,2.4),a:pos.a??0};
}
