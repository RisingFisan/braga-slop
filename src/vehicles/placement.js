import {atNova,inNova,point as novaPoint} from '../world/sites/nova.js';
import {onSteps} from '../world/sites/hills.js';
import {inParque,parkingAt,parkingBays,A as parqueAngle,point as parquePoint} from '../world/sites/bragaParque.js';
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
function obbOf(car,x=car.x,z=car.z,a=car.a){
  const ca=Math.cos(a),sa=Math.sin(a);
  return {
    x,z,
    rx:ca,rz:sa,
    fx:sa,fz:-ca,
    hw:car.spec.w*.49,
    hl:car.spec.len*.5,
  };
}
function supportEdge(box,dx,dz){
  const dr=box.rx*dx+box.rz*dz,df=box.fx*dx+box.fz*dz;
  if(Math.abs(dr)>=Math.abs(df)){
    const s=dr>=0?1:-1;
    const cx=box.x+box.rx*box.hw*s,cz=box.z+box.rz*box.hw*s;
    return [
      {x:cx-box.fx*box.hl,z:cz-box.fz*box.hl},
      {x:cx+box.fx*box.hl,z:cz+box.fz*box.hl},
    ];
  }
  const s=df>=0?1:-1;
  const cx=box.x+box.fx*box.hl*s,cz=box.z+box.fz*box.hl*s;
  return [
    {x:cx-box.rx*box.hw,z:cz-box.rz*box.hw},
    {x:cx+box.rx*box.hw,z:cz+box.rz*box.hw},
  ];
}
function clipSegment(p0,p1,originX,originZ,tx,tz,limit){
  const s0=(p0.x-originX)*tx+(p0.z-originZ)*tz;
  const s1=(p1.x-originX)*tx+(p1.z-originZ)*tz;
  const clip=(a,b,sa,sb,bound,keepHigh)=>{
    const inA=keepHigh?sa>=bound:sa<=bound;
    const inB=keepHigh?sb>=bound:sb<=bound;
    if(inA&&inB)return [a,b,sa,sb];
    if(!inA&&!inB)return null;
    const t=(bound-sa)/(sb-sa||1);
    const hit={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
    return inA?[a,hit,sa,bound]:[hit,b,bound,sb];
  };
  let seg=clip(p0,p1,s0,s1,0,true);
  if(!seg)return null;
  seg=clip(seg[0],seg[1],seg[2],seg[3],limit,false);
  return seg?[seg[0],seg[1]]:null;
}
function obbContact(A,B,va,vb){
  const dx=B.x-A.x,dz=B.z-A.z;
  const rvx=va.x-vb.x,rvz=va.z-vb.z;
  const axes=[
    [A.rx,A.rz,0],[A.fx,A.fz,1],
    [B.rx,B.rz,2],[B.fx,B.fz,3],
  ];
  let best=null,bestClosing=null;
  for(const [ux,uz,id] of axes){
    const extA=A.hw*Math.abs(A.rx*ux+A.rz*uz)+A.hl*Math.abs(A.fx*ux+A.fz*uz);
    const extB=B.hw*Math.abs(B.rx*ux+B.rz*uz)+B.hl*Math.abs(B.fx*ux+B.fz*uz);
    const dist=dx*ux+dz*uz;
    const depth=extA+extB-Math.abs(dist);
    if(depth<=0)return null;
    let nx=ux,nz=uz;
    if(dist<0||(Math.abs(dist)<1e-9&&(rvx*ux+rvz*uz)<0)){nx=-ux;nz=-uz}
    const closing=rvx*nx+rvz*nz;
    const cand={nx,nz,depth,closing,id};
    if(!best||depth<best.depth)best=cand;
    if(closing>.01&&(!bestClosing||depth<bestClosing.depth))bestClosing=cand;
  }
  // When two vehicles are deeply interpenetrated (for instance a fast step or a
  // synthetic overlap test), prefer an axis along which they are actually closing.
  const win=(best.closing<=.01&&best.depth>=Math.min(A.hw,B.hw)&&bestClosing)?bestClosing:best;
  const refIsA=win.id<2;
  const ref=refIsA?A:B,inc=refIsA?B:A;
  const refNx=refIsA?win.nx:-win.nx,refNz=refIsA?win.nz:-win.nz;
  const [r0,r1]=supportEdge(ref,refNx,refNz);
  const [i0,i1]=supportEdge(inc,-refNx,-refNz);
  const rLen=Math.hypot(r1.x-r0.x,r1.z-r0.z)||1;
  const tx=(r1.x-r0.x)/rLen,tz=(r1.z-r0.z)/rLen;
  const clipped=clipSegment(i0,i1,r0.x,r0.z,tx,tz,rLen);
  let cx=(A.x+B.x)*.5,cz=(A.z+B.z)*.5;
  if(clipped){
    const d0=(clipped[0].x-r0.x)*refNx+(clipped[0].z-r0.z)*refNz;
    const d1=(clipped[1].x-r0.x)*refNx+(clipped[1].z-r0.z)*refNz;
    const keep0=d0<=1e-4,keep1=d1<=1e-4;
    if(keep0&&keep1){cx=(clipped[0].x+clipped[1].x)*.5;cz=(clipped[0].z+clipped[1].z)*.5}
    else if(keep0){cx=clipped[0].x;cz=clipped[0].z}
    else if(keep1){cx=clipped[1].x;cz=clipped[1].z}
    else if(d0<=d1){cx=clipped[0].x;cz=clipped[0].z}
    else{cx=clipped[1].x;cz=clipped[1].z}
  }
  return {nx:win.nx,nz:win.nz,overlap:win.depth,cx,cz,incIsB:refIsA};
}
function velocity(v){
  return {x:Math.sin(v.a)*(v.speed||0)+(v.kx||0),z:-Math.cos(v.a)*(v.speed||0)+(v.kz||0)};
}
function setWorldVelocity(v,vx,vz){
  const fx=Math.sin(v.a),fz=-Math.cos(v.a);
  const along=vx*fx+vz*fz;
  v.speed=along;
  v.kx=vx-along*fx;
  v.kz=vz-along*fz;
}
function impulse(v,ix,iz){
  const fx=Math.sin(v.a),fz=-Math.cos(v.a);
  const along=ix*fx+iz*fz;
  v.speed=(v.speed||0)+along;
  v.kx=(v.kx||0)+(ix-along*fx);
  v.kz=(v.kz||0)+(iz-along*fz);
}
// Keep a vehicle displaced by a contact solver outside buildings, kerbs, water
// and stairs, stripping only the velocity component pointing into the barrier.
export function constrainVehicle(w,v,prevX,prevZ){
  if(!w||!w.pushOut||!w.infra)return false;
  const x=v.x,z=v.z;
  if(v.level===undefined)v.level=w.infra.spawn(prevX,prevZ);
  const layer=w.infra.move({x:prevX,z:prevZ,level:v.level},x,z,v.spec.w*.49,gentleRide(v.spec)?undefined:v.a);
  const res=impacts(w,v,layer.x,layer.z,v.a,[],false,layer);
  if(layer.level===null&&(w.water?.(res.x,res.z)||onSteps(res.x,res.z,1.3))){
    const dx=x-prevX,dz=z-prevZ,dl=Math.hypot(dx,dz);
    v.x=prevX;v.z=prevZ;
    if(dl>1e-5){
      const ux=dx/dl,uz=dz/dl,vel=velocity(v);
      const into=vel.x*ux+vel.z*uz;
      if(into>0)setWorldVelocity(v,vel.x-into*ux,vel.z-into*uz);
    }
    return true;
  }
  const hit=!!(layer.wall||res.hit);
  v.x=res.x;v.z=res.z;v.level=layer.level;
  w.keepInBounds?.(v,2.5);
  if(hit){
    const wx=v.x-x,wz=v.z-z,wl=Math.hypot(wx,wz);
    if(wl>1e-5){
      const ux=wx/wl,uz=wz/wl,vel=velocity(v);
      const into=vel.x*ux+vel.z*uz;
      if(into<0)setWorldVelocity(v,vel.x-1.08*into*ux,vel.z-1.08*into*uz);
    }
  }
  return hit;
}
// Resolve overlapping vehicle OBBs once for both bodies. Positional separation
// and rigid-body impulses follow inverse mass and rotational inertia, so a bus
// shoulders a hatchback aside and off-centre hits spin both vehicles naturally.
export function collideVehicles(a,b){
  if(!a||!b||a===b)return null;
  if(a.root?.visible===false||b.root?.visible===false)return null;
  if((a.spec.flight&&a.airborne)||(b.spec.flight&&b.airborne))return null;
  if(Math.abs((a.y||0)-(b.y||0))>2.58)return null;
  const reach=a.spec.len*.5+b.spec.len*.5+2;
  if(dist2(a.x,a.z,b.x,b.z)>reach*reach)return null;
  const va=velocity(a),vb=velocity(b);
  const contact=obbContact(obbOf(a),obbOf(b),va,vb);
  if(!contact)return null;
  const {nx,nz,overlap,incIsB}=contact;
  const ma=vehicleMass(a),mb=vehicleMass(b),sum=ma+mb;
  const shareA=mb/sum,shareB=ma/sum;
  const push=overlap+1e-6;
  a.x-=nx*push*shareA;a.z-=nz*push*shareA;
  b.x+=nx*push*shareB;b.z+=nz*push*shareB;
  const shift=incIsB?push*shareB:-push*shareA;
  const contactX=contact.cx+nx*shift,contactZ=contact.cz+nz*shift;
  const rxA=contactX-a.x,rzA=contactZ-a.z;
  const rxB=contactX-b.x,rzB=contactZ-b.z;
  const wA=a.spin||0,wB=b.spin||0;
  // Heading `a` increases clockwise from north (-Z), so a point at (rx, rz)
  // rotates with velocity (-spin * rz, +spin * rx).
  const rvx=(va.x-wA*rzA)-(vb.x-wB*rzB);
  const rvz=(va.z+wA*rxA)-(vb.z+wB*rxB);
  const closing=rvx*nx+rvz*nz;
  let impact=0;
  if(closing>0){
    impact=closing;
    const iA=ma*(a.spec.len*a.spec.len+a.spec.w*a.spec.w)/12;
    const iB=mb*(b.spec.len*b.spec.len+b.spec.w*b.spec.w)/12;
    const invMass=1/ma+1/mb;
    const rnA=rxA*nz-rzA*nx,rnB=rxB*nz-rzB*nx;
    const denomN=invMass+(rnA*rnA)/iA+(rnB*rnB)/iB;
    const restitution=closing<.8?0:.14;
    const j=(1+restitution)*closing/denomN;
    const tx=-nz,tz=nx;
    const rtA=rxA*tz-rzA*tx,rtB=rxB*tz-rzB*tx;
    const denomT=invMass+(rtA*rtA)/iA+(rtB*rtB)/iB;
    const vt=rvx*tx+rvz*tz;
    const jt=clamp(vt/denomT,-.16*j,.16*j);
    const jx=j*nx+jt*tx,jz=j*nz+jt*tz;
    impulse(a,-jx/ma,-jz/ma);
    impulse(b,jx/mb,jz/mb);
    a.spin=clamp(wA-(rxA*jz-rzA*jx)/iA,-4.5,4.5);
    b.spin=clamp(wB+(rxB*jz-rzB*jx)/iB,-4.5,4.5);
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
      if(v===car||!v.root?.visible||Math.abs((layer?.y??car.y)-v.y)>2.58)continue;
      const limit=v.spec.len*.5+r+v.spec.w*.5+.5;
      if(dist2(v.x,v.z,p.x,p.z)>limit*limit)continue;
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
  if(inNova(w,x,z)||inParque(w,x,z)&&!(level===GARAGE&&parkingAt(x,z,level)))return false;
  if(spec.flight)return flightSurface(w,x,z,a,vehicles).landable;
  const y=vehicles.length?w.floor(x,z,level):undefined;
  return !onSteps(x,z,2)&&!impacts(w,{spec,level,y},x,z,a,vehicles,true)&&!w.water(x,z);
}
export function findParking(w,pos,spec=MODELS[0],vehicles=[],offRoad=false,clearView=false) {
  if(atNova(w,pos))pos=novaPoint(8,27);
  if(pos.level===GARAGE&&parkingAt(pos.x,pos.z,pos.level)&&!spec.flight&&spec.len<=5.2){
    const a=parqueAngle+Math.PI/2;
    const slots=parkingBays.map(([u,v])=>({...parquePoint(u,v,GARAGE),a}));
    const spot=slots.sort((p,q)=>distance(pos,p)-distance(pos,q)).find(p=>fits(w,spec,p.x,p.z,a,vehicles,GARAGE));
    if(spot)return spot;
  }
  if(inParque(w,pos.x,pos.z))pos=parquePoint(-19,12);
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
