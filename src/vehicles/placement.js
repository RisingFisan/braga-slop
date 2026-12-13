import {onSteps} from '../world/sites/hills.js';
import {A,xy,local,bays,deckBays,GARAGE,inCentre} from '../world/sites/minhocenter.js';
import {flightSurface,findLanding} from './flight.js';
import {MODELS,gentleRide} from './models.js';
import {mix,clamp,angDif,distance,dist2,nearest} from '../core/math.js';

export function carOutline(car,x=car.x,z=car.z,a=car.a){
  const r=car.spec.w*.487;
  let l=car.spec.len*.5-r,dx=Math.sin(a)*l,dz=-Math.cos(a)*l;
  return {x:x-dx,z:z-dz,X:x+dx,Z:z+dz,r};
}
export function vehicleMass(v){
  return v?.spec?.mass||(v?.spec?.bus?9200:1300);
}
function pointBoxDistance(x,z,obj){
  const c=Math.cos(obj.a),s=Math.sin(obj.a),dx=x-obj.x,dz=z-obj.z;
  const u=dx*c+dz*s,v=dz*c-dx*s;
  const du=Math.abs(u)-obj.halfW,dv=Math.abs(v)-obj.halfD;
  return Math.hypot(Math.max(0,du),Math.max(0,dv));
}
function propDistance(car,obj,x,z,a){
  const c=carOutline(car,x,z,a);
  if(obj.halfW!==undefined){
    let best=Infinity;
    for(const f of [0,.5,1]){
      const px=mix(c.x,c.X,f),pz=mix(c.z,c.Z,f);
      best=Math.min(best,pointBoxDistance(px,pz,obj));
    }
    return best-c.r;
  }
  const q=nearest(obj.x,obj.z,c.x,c.z,c.X,c.Z);
  return Math.hypot(obj.x-q.x,obj.z-q.z)-c.r-obj.radius;
}
// A car meets small street furniture before the wall sweep. A prop with enough
// momentum behind it is knocked apart; otherwise it stays in the solid index
// and the normal collision path stops or deflects the vehicle.
export function strikeProps(w,car,speed,x=car.x,z=car.z,a=car.a){
  const destroyed=[];
  destroyed.loss=1;
  if(!w.objects||speed<=.05)return destroyed;
  const reach=car.spec.len*.5+2.4,mass=vehicleMass(car);
  for(const obj of w.objects.query(x,z,reach)){
    if(obj.active===false||!obj.destructible)continue;
    if(Math.abs((car.y||0)-obj.y)>3.2)continue;
    if(propDistance(car,obj,x,z,a)>=0)continue;
    const momentum=mass*Math.abs(speed);
    if(momentum<obj.strength)continue;
    const context={impact:Math.abs(speed),momentum,mass,vehicle:car};
    if(!w.destroyProp(obj,context))continue;
    destroyed.push(obj);
    destroyed.loss*=1-Math.min(.24,obj.mass/(mass*7));
  }
  return destroyed;
}
function segmentContact(ax,az,bx,bz,cx,cz,dx,dz){
  const ux=bx-ax,uz=bz-az,vx=dx-cx,vz=dz-cz,wx=ax-cx,wz=az-cz;
  const A=ux*ux+uz*uz,B=ux*vx+uz*vz,C=vx*vx+vz*vz,D=ux*wx+uz*wz,E=vx*wx+vz*wz;
  const den=A*C-B*B;
  const best=[];
  if(den>1e-9){
    const s=clamp((B*E-C*D)/den,0,1),t=clamp((A*E-B*D)/den,0,1);
    best.push({x:ax+ux*s,z:az+uz*s,X:cx+vx*t,Z:cz+vz*t});
  }
  const project=(x,z,px,pz,qx,qz)=>{
    const rx=qx-px,rz=qz-pz;
    const t=clamp(((x-px)*rx+(z-pz)*rz)/(rx*rx+rz*rz||1),0,1);
    return {x:px+rx*t,z:pz+rz*t};
  };
  let q=project(ax,az,cx,cz,dx,dz);best.push({x:ax,z:az,X:q.x,Z:q.z});
  q=project(bx,bz,cx,cz,dx,dz);best.push({x:bx,z:bz,X:q.x,Z:q.z});
  q=project(cx,cz,ax,az,bx,bz);best.push({x:q.x,z:q.z,X:cx,Z:cz});
  q=project(dx,dz,ax,az,bx,bz);best.push({x:q.x,z:q.z,X:dx,Z:dz});
  let out=best[0],dist=Infinity;
  for(const p of best){
    const d=(p.X-p.x)**2+(p.Z-p.z)**2;
    if(d<dist){dist=d;out=p}
  }
  return out;
}
function velocity(v){
  return {x:Math.sin(v.a)*(v.speed||0)+(v.kx||0),z:-Math.cos(v.a)*(v.speed||0)+(v.kz||0)};
}
function impulse(v,ix,iz){
  const fx=Math.sin(v.a),fz=-Math.cos(v.a);
  const along=ix*fx+iz*fz;
  v.speed=(v.speed||0)+along;
  v.kx=(v.kx||0)+(ix-along*fx);
  v.kz=(v.kz||0)+(iz-along*fz);
}
// When two capsule axes actually cross, the closest-point distance is zero and
// there is no unique contact normal. Search candidate separating axes for the
// smallest translation that clears the capsules. Prefer an axis along which the
// bodies are actually closing, so a head-on shunt keeps its axial impulse even
// when the bodies have already interpenetrated.
function minimumShift(a,b,rSum,shareA,shareB,va,vb){
  const cx=b.x-a.x,cz=b.z-a.z;
  const rvx=va.x-vb.x,rvz=va.z-vb.z;
  const axes=[[Math.cos(a.a),Math.sin(a.a)],[Math.cos(b.a),Math.sin(b.a)],
    [Math.sin(a.a),-Math.cos(a.a)],[Math.sin(b.a),-Math.cos(b.a)],[cx,cz],[rvx,rvz]];
  const gap=(nx,nz,t)=>{
    const A=carOutline(a,a.x-nx*t*shareA,a.z-nz*t*shareA);
    const B=carOutline(b,b.x+nx*t*shareB,b.z+nz*t*shareB);
    const q=segmentContact(A.x,A.z,A.X,A.Z,B.x,B.z,B.X,B.Z);
    return Math.hypot(q.X-q.x,q.Z-q.z);
  };
  let best=null;
  for(let [nx,nz] of axes){
    const len=Math.hypot(nx,nz);
    if(len<1e-9)continue;
    nx/=len;nz/=len;
    const facing=cx*nx+cz*nz||rvx*nx+rvz*nz;
    if(facing<0){nx=-nx;nz=-nz}
    let hi=Math.max(1,(a.spec.len+b.spec.len)*.5+rSum+2),guard=0;
    while(gap(nx,nz,hi)<rSum&&guard++<6)hi*=2;
    if(gap(nx,nz,hi)<rSum)continue;
    let lo=0;
    for(let k=0;k<26;k++){
      const mid=(lo+hi)*.5;
      if(gap(nx,nz,mid)<rSum-1e-7)lo=mid;
      else hi=mid;
    }
    const closing=rvx*nx+rvz*nz;
    const candidate={nx,nz,depth:hi,closing};
    if(!best)best=candidate;
    else{
      const wasClosing=best.closing>.01,isClosing=closing>.01;
      if(isClosing&&!wasClosing)best=candidate;
      else if(isClosing===wasClosing&&candidate.depth<best.depth)best=candidate;
    }
  }
  if(best)return best;
  const len=Math.hypot(cx,cz)||1;
  return {nx:cx/len,nz:cz/len,depth:rSum,closing:0};
}
// Resolve overlapping car capsules once for both bodies. The split of the
// positional correction and impulse follows the inverse of each mass, so a bus
// shoulders a hatchback aside while barely changing its own course.
export function collideVehicles(a,b){
  if(!a||!b||a===b)return null;
  if(a.root?.visible===false||b.root?.visible===false)return null;
  if(Math.abs((a.y||0)-(b.y||0))>2.58)return null;
  const reach=a.spec.len*.5+b.spec.len*.5+2;
  if(dist2(a.x,a.z,b.x,b.z)>reach*reach)return null;
  const A=carOutline(a),B=carOutline(b);
  const q=segmentContact(A.x,A.z,A.X,A.Z,B.x,B.z,B.X,B.Z);
  let nx=q.X-q.x,nz=q.Z-q.z,d=Math.hypot(nx,nz),overlap=A.r+B.r-d;
  if(overlap<=0)return null;
  const ma=vehicleMass(a),mb=vehicleMass(b),sum=ma+mb;
  const shareA=mb/sum,shareB=ma/sum;
  const va=velocity(a),vb=velocity(b);
  let contactX=(q.x+q.X)*.5,contactZ=(q.z+q.Z)*.5;
  if(d<1e-6){
    const shift=minimumShift(a,b,A.r+B.r,shareA,shareB,va,vb);
    nx=shift.nx;nz=shift.nz;overlap=shift.depth;
    contactX=(a.x+b.x)*.5;contactZ=(a.z+b.z)*.5;
  }else{nx/=d;nz/=d}
  a.x-=nx*overlap*shareA;a.z-=nz*overlap*shareA;
  b.x+=nx*overlap*shareB;b.z+=nz*overlap*shareB;
  const closing=(va.x-vb.x)*nx+(va.z-vb.z)*nz;
  let impact=0;
  if(closing>0){
    impact=closing;
    const j=(1.12)*closing/(1/ma+1/mb);
    impulse(a,-j/ma*nx,-j/ma*nz);
    impulse(b,j/mb*nx,j/mb*nz);
    // Off-centre contact adds a small yaw kick. The moment of inertia follows
    // the usual rectangular body approximation.
    const spin=(body,sign)=>{
      const len=body.spec.len,width=body.spec.w;
      const inertia=vehicleMass(body)*(len*len+width*width)/12;
      const rx=contactX-body.x,rz=contactZ-body.z;
      const torque=sign*(rz*j*nx-rx*j*nz)/inertia;
      body.spin=clamp((body.spin||0)+torque,-1.6,1.6);
    };
    spin(a,-1);spin(b,1);
  }
  return {impact,overlap,nx,nz,x:contactX,z:contactZ};
}
export function impacts(w,car,x,z,a,obstacles,check=false,layer=null) {
  let obj=carOutline(car,x,z,a),r=obj.r;
  let offsetX=0,offsetZ=0,hit=null;
  for(let f of [.5,.25,.75,0,1]){
    let cx=mix(obj.x,obj.X,f),cz=mix(obj.z,obj.Z,f);
    let p={x:cx+offsetX,z:cz+offsetZ,level:layer?layer.level:car.level};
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
        // Vehicle pairs are resolved together by the traffic update, where
        // both masses and both velocity vectors are available.
        if(check)return true;
      }
    }
    offsetX=p.x-cx;offsetZ=p.z-cz;
  }
  if(check)return false;
  return {x:x+offsetX,z:z+offsetZ,hit,depth:Math.hypot(offsetX,offsetZ)};
}
export function fits(w,spec,x,z,a,vehicles=[],level=null){
  if(spec.flight)return flightSurface(w,x,z,a,vehicles).landable;
  const y=vehicles.length?w.floor(x,z,level):undefined;
  return !onSteps(x,z,2)&&!impacts(w,{spec,level,y},x,z,a,vehicles,true)&&!w.water(x,z);
}
export function findParking(w,pos,spec=MODELS[0],vehicles=[],offRoad=false,clearView=false) {
  if(spec.flight)return findLanding(w,pos,vehicles);
  // Recover or exchange a parked car on its own level. Fast travel to a
  // retail counter leaves the car in a marked space outside the nearer door.
  const lower=pos.level===GARAGE;
  const shopping=w.minho&&!lower&&inCentre(w,pos.x,pos.z);
  if((lower||shopping)&&spec.len<=4.85){
    const level=lower?GARAGE:null,[u,v]=local(pos.x,pos.z);
    const lane=shopping?(u<58?0:117.46):u;
    let best=Infinity,spot;
    for(const q of lower?bays:deckBays){
      const score=dist2(lane,shopping?29:v,q.u,q.v);
      if(score>=best)continue;
      const [x,z]=xy(q.u,q.v),a=A+q.hand*Math.PI/2;
      if(!lower&&w.paving.typeAt(x,z)!==8||!fits(w,spec,x,z,a,vehicles,level))continue;
      best=score;spot={x,z,a,level};
    }
    if(spot)return spot;
  }
  // A cycle or scooter can be picked up on a footway. Keep its narrow
  // wheelbase close to the rider at both ends of a trip.
  if(!shopping&&!lower&&gentleRide(spec)&&!w.infra.openCut(pos.x,pos.z)){
    const a=pos.a??0;
    for(const d of [2.28,3.54,4.38])for(const offset of [1.32,-1.32,2.26,-2.26,.621,-.621]){
      const x=pos.x+d*Math.sin(a+offset),z=pos.z-d*Math.cos(a+offset);
      if(!w.infra.openCut(x,z)&&fits(w,spec,x,z,a,vehicles)&&w.clearance(pos.x,pos.z,x,z,1.08)>.982){
        return {x,z,a};
      }
    }
  }
  if(clearView&&w.arrivalBays&&spec.len<=5.2){
    for(const {x,z,a} of w.arrivalBays(pos)){
      if(fits(w,spec,x,z,a,vehicles))return {x,z,a};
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
