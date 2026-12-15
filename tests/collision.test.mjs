import test from 'node:test';
import assert from 'node:assert/strict';
import {carOutline,collideVehicles,strikeProps,vehicleMass} from '../src/vehicles/placement.js';
import {MODELS,CARS,BUS} from '../src/vehicles/models.js';
import {moveCar} from '../src/game/drive.js';
import {Traffic} from '../src/vehicles/traffic.js';
import {clamp,rng,TAU} from '../src/core/math.js';

const fake=(spec,x,z,a=0,speed=0)=>({spec,root:{visible:true},x,z,a,speed,kx:0,kz:0,spin:0,y:0});
const velocity=v=>({
  x:Math.sin(v.a)*(v.speed||0)+(v.kx||0),
  z:-Math.cos(v.a)*(v.speed||0)+(v.kz||0),
});
const momentum=v=>{
  const q=velocity(v),m=vehicleMass(v);
  return {x:q.x*m,z:q.z*m};
};
const energy=v=>{
  const q=velocity(v);
  return .5*vehicleMass(v)*(q.x*q.x+q.z*q.z);
};

// Closest point between the two capsule axes, used to inspect the solver's
// residual penetration independently of its own correction.
function closest(ax,az,bx,bz,cx,cz,dx,dz){
  const ux=bx-ax,uz=bz-az,vx=dx-cx,vz=dz-cz,wx=ax-cx,wz=az-cz;
  const A=ux*ux+uz*uz,B=ux*vx+uz*vz,C=vx*vx+vz*vz,D=ux*wx+uz*wz,E=vx*wx+vz*wz;
  const den=A*C-B*B,best=[];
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
function overlap(a,b){
  const A=carOutline(a),B=carOutline(b);
  const q=closest(A.x,A.z,A.X,A.Z,B.x,B.z,B.X,B.Z);
  return A.r+B.r-Math.hypot(q.X-q.x,q.Z-q.z);
}
function integrate(v,dt){
  const q=velocity(v);
  v.x+=q.x*dt;v.z+=q.z*dt;
}
function headOn(specA,specB,speed=12){
  const a=fake(specA,0,0,0,speed);
  const b=fake(specB,0,-(specA.len+specB.len)*.5*.8,Math.PI,0);
  const va0=velocity(a),vb0=velocity(b);
  const hit=collideVehicles(a,b);
  const dA=Math.hypot(velocity(a).x-va0.x,velocity(a).z-va0.z);
  const dB=Math.hypot(velocity(b).x-vb0.x,velocity(b).z-vb0.z);
  return {a,b,hit,dA,dB};
}

test('impulse contacts remove penetration, conserve momentum and never add energy',()=>{
  const r=rng(9182);
  let hits=0;
  for(let i=0;i<420;i++){
    const a=fake(MODELS[i%8],0,0,r()*TAU,(r()-.5)*40);
    const b=fake(MODELS[(i*3+5)%10],0,0,r()*TAU,(r()-.5)*34);
    const angle=r()*TAU,d=(a.spec.len+b.spec.len)*.5*(.34+.28*r());
    b.x=Math.cos(angle)*d;b.z=Math.sin(angle)*d;
    if(overlap(a,b)<=0)continue;
    const p0=momentum(a),q0=momentum(b),e0=energy(a)+energy(b);
    const hit=collideVehicles(a,b);
    assert.ok(hit,'overlapping bodies must be reported');
    hits++;
    const after=overlap(a,b);
    assert.ok(after<=2e-6,'residual overlap '+after+' for '+a.spec.name+' and '+b.spec.name);
    for(const v of [a,b]){
      assert.ok([v.x,v.z,v.a,v.speed,v.kx,v.kz,v.spin].every(Number.isFinite),v.spec.name+' produced a non-finite state');
    }
    const p1=momentum(a),q1=momentum(b);
    const scale=1+Math.abs(p0.x)+Math.abs(q0.x)+Math.abs(p0.z)+Math.abs(q0.z);
    assert.ok(Math.abs(p0.x+q0.x-p1.x-q1.x)<1e-7*scale,'longitudinal momentum');
    assert.ok(Math.abs(p0.z+q0.z-p1.z-q1.z)<1e-7*scale,'lateral momentum');
    assert.ok(energy(a)+energy(b)<=e0+1e-7*(1+e0),'collision added energy');
  }
  assert.ok(hits>120,'the property run needs a useful number of contacts');
});

test('the impulse split follows mass, so the lighter body always changes speed more',()=>{
  const specs=[CARS[1],CARS[2],CARS[3],CARS[4],BUS];
  for(let i=0;i<specs.length;i++)for(let j=i+1;j<specs.length;j++){
    const {a,b,hit,dA,dB}=headOn(specs[i],specs[j]);
    assert.ok(hit&&hit.impact>0,specs[i].name+' into '+specs[j].name);
    const mA=vehicleMass(a),mB=vehicleMass(b);
    assert.ok(Math.abs(dA*mA-dB*mB)<1e-6*(1+dA*mA),'equal and opposite momentum');
    assert.ok(Math.abs(dA/Math.max(dB,1e-9)-mB/mA)<1e-6,'speed change is inverse to mass');
    if(mA<mB)assert.ok(dA>dB,specs[i].name+' must be deflected more than '+specs[j].name);
    else if(mB<mA)assert.ok(dB>dA,specs[j].name+' must be deflected more than '+specs[i].name);
  }
});

test('the same contact leaves the same velocities at every frame rate',()=>{
  const results=[];
  for(const fps of [15,30,60,144]){
    const a=fake(MODELS[0],0,0,0,20);
    const b=fake(MODELS[2],0,-22,Math.PI,0);
    const dt=1/fps,p0=momentum(a),q0=momentum(b),e0=energy(a)+energy(b);
    let collided=false;
    for(let t=0;t<3.1;t+=dt){
      integrate(a,dt);integrate(b,dt);
      const hit=collideVehicles(a,b);
      if(hit?.impact>0)collided=true;
    }
    assert.ok(collided,fps+' fps missed the head-on contact');
    assert.ok(overlap(a,b)<=1e-6,'residual overlap at '+fps+' fps');
    const p1=momentum(a),q1=momentum(b);
    assert.ok(Math.abs(p0.x+q0.x-p1.x-q1.x)<1e-6,'longitudinal momentum at '+fps+' fps');
    assert.ok(Math.abs(p0.z+q0.z-p1.z-q1.z)<1e-6,'lateral momentum at '+fps+' fps');
    assert.ok(energy(a)+energy(b)<=e0+1e-6,'energy at '+fps+' fps');
    results.push({fps,a:a.speed,b:b.speed});
  }
  for(const key of ['a','b']){
    const values=results.map(r=>r[key]);
    assert.ok(Math.max(...values)-Math.min(...values)<1e-6,key+' velocity varies with frame rate: '+values);
  }
});

function hitProp(spec,speed,strength){
  let destroyed=false,loss=1;
  const obj={kind:'bin',key:'bin@0,0',x:0,y:0,z:0,a:0,radius:.21,
    active:true,destroyed:false,destructible:true,strength,mass:16};
  const w={objects:{query:()=>[obj]},destroyProp(o){destroyed=true;o.active=false;o.destroyed=true;return true;}};
  const car=fake(spec,0,1.0,0,speed);
  const out=strikeProps(w,car,speed,0,1.0,0);
  loss=out.loss;
  return {destroyed,loss};
}

test('destruction is monotonic in momentum and independent of frame rate',()=>{
  for(const spec of [CARS[0],CARS[1],CARS[3],BUS]){
    const mass=spec.mass;
    for(const strength of [180,575,900,1300,1900]){
      const boundary=Math.max(.051,strength/mass);
      let seen=false;
      for(const factor of [.95,1,1.05,1.2]){
        const speed=boundary*factor;
        const {destroyed,loss}=hitProp(spec,speed,strength);
        const expected=speed>.05&&speed*mass>=strength;
        assert.equal(destroyed,expected,spec.name+' at '+speed.toFixed(3)+' m/s, strength '+strength);
        if(destroyed){
          seen=true;
          assert.ok(loss<1&&loss>=.76,'momentum loss stays bounded');
        }else if(seen)assert.fail('destruction became non-monotonic');
      }
    }
  }
});

function flatWorld(wallX=Infinity){
  return {
    floor:()=>0,
    pushOut(p,r,alt=0,early=false){
      if(p.x+r>wallX){
        if(early)return true;
        p.x=wallX-r;
        return 1;
      }
      return 0;
    },
    blocked(x,z,r){return x+r>wallX},
    water:()=>false,keepInBounds(){},
    nearestRoad:()=>({dist:0,road:{width:8,kind:2}}),
    infra:{spawn:()=>null,move:(_,x,z)=>({x,z,level:null,delta:0})},
    objects:{query:()=>[]},segments:{query:()=>[]},points:{cells:new Map()},roads:[],
  };
}
function simCar(model,x,z,a=0,speed=0,parked=false){
  return {
    spec:MODELS[model],model,root:{visible:true},x,z,y:0,a,speed,
    steer:0,slide:0,kx:0,kz:0,spin:0,mileage:0,level:null,
    parked,wait:0,stuck:0,cruise:1,knocked:0,
    segment:{road:{kind:2,width:8}},
    to:{x:x+Math.sin(a)*120,z:z-Math.cos(a)*120,edges:[]},
    target:{x:x+Math.sin(a)*120,z:z-Math.cos(a)*120},
    pose(){},r:()=>.5,
  };
}
function runScene(world,player,cars,frames,input={forward:0,back:0,turn:0,brake:0},fps=60){
  const traffic=Object.assign(Object.create(Traffic.prototype),{
    w:world,game:{t:0},driver:{car:player,driving:true,position:player,events:{},jump:0},
    cars,people:[],activity:1,cooldown:10,impactCooldown:0,last:{x:0,z:0},
    crowd:{update(){}},
  });
  const dt=1/fps;
  for(let f=0;f<frames;f++){
    const spd=Math.abs(player.speed||0)+Math.hypot(player.kx||0,player.kz||0);
    const n=clamp(Math.ceil(dt*Math.max(90,spd*4.5)),1,12);
    const stepDt=dt/n;
    for(let i=0;i<n;i++){
      moveCar(world,player,input,cars,stepDt,{});
      traffic.stepVehicles(player,stepDt);
    }
  }
}

test('off-centre impacts spin stationary vehicles in the physically correct direction',()=>{
  // Pushing the front-left of a north-facing car eastward must spin its nose clockwise (+spin).
  const frontHit=fake(MODELS[0],-2.7,-1.2,Math.PI/2,15);
  const targetA=fake(MODELS[1],0,0,0,0);
  const hitFront=collideVehicles(frontHit,targetA);
  assert.ok(hitFront&&hitFront.impact>10);
  assert.ok(targetA.spin>1,'front-left hit must spin clockwise, got '+targetA.spin);
  assert.ok(velocity(targetA).x>4,'target must be pushed eastward');

  // Pushing the rear-left of a north-facing car eastward must spin its nose counter-clockwise (-spin).
  const rearHit=fake(MODELS[0],-2.7,1.2,Math.PI/2,15);
  const targetB=fake(MODELS[1],0,0,0,0);
  const hitRear=collideVehicles(rearHit,targetB);
  assert.ok(hitRear&&hitRear.impact>10);
  assert.ok(targetB.spin<-1,'rear-left hit must spin counter-clockwise, got '+targetB.spin);

  // An offset hit on the right side of a flat rear bumper pushes straight forward (north) and spins CCW.
  const rearEnd=fake(MODELS[0],.8,0,0,15);
  const targetC=fake(MODELS[1],0,-3.9,0,0);
  const hitOffset=collideVehicles(rearEnd,targetC);
  assert.ok(hitOffset&&hitOffset.impact>10);
  assert.ok(velocity(targetC).z<-6,'rear-end hit launches target forward');
  assert.ok(Math.abs(velocity(targetC).x)<1.5,'flat bumper does not kick target sharply sideways');
  assert.ok(targetC.spin<-.5,'pushing right rear corner forward spins CCW, got '+targetC.spin);
});

test('moving traffic vehicles actually move and spin when struck instead of freezing in place',()=>{
  // Head-on: heavier faster player car blasts a lighter oncoming traffic car backwards.
  const w=flatWorld();
  const pHead=simCar(0,0,0,0,15,false);
  const oHead=simCar(1,0,-5,Math.PI,8,false);
  runScene(w,pHead,[oHead],60);
  assert.ok(oHead.z<-8.5,'oncoming car must be knocked backwards, ended at z='+oHead.z);
  assert.ok(oHead.speed<0,'oncoming car must be reversing after head-on impact');

  // Rear-end: faster player car launches a slower moving traffic car forward.
  const pRear=simCar(0,0,0,0,15,false);
  const oRear=simCar(1,0,-5,0,5,false);
  runScene(w,pRear,[oRear],60);
  assert.ok(oRear.z<-12,'rear-ended moving car must surge forward, ended at z='+oRear.z);
  assert.ok(oRear.speed>6,'rear-ended moving car must carry the forward impulse');

  // T-bone: player car crossing north spins and shoves an eastbound traffic car off course.
  const pSide=simCar(0,0,0,0,15,false);
  const oSide=simCar(1,-1.2,-4,Math.PI/2,6,false);
  runScene(w,pSide,[oSide],45);
  assert.ok(oSide.z<-7.5,'T-boned moving car must be shoved northward, ended at z='+oSide.z);
  assert.ok(Math.abs(oSide.a-Math.PI/2)>.25,'T-boned moving car must rotate from off-centre hit');
});

test('stationary parked cars scrub harder sideways than rolling forward and never clip walls',()=>{
  const w=flatWorld();
  const pRoll=simCar(0,0,0,0,15,false);
  const rollCar=simCar(1,0,-5,0,0,true);
  runScene(w,pRoll,[rollCar],180);
  const rollDist=Math.abs(rollCar.z-(-5));

  const pSkid=simCar(0,-3.5,0,Math.PI/2,15,false);
  const skidCar=simCar(1,0,0,0,0,true);
  runScene(w,pSkid,[skidCar],180);
  const skidDist=Math.abs(skidCar.x);
  assert.ok(rollDist>6&&skidDist>2,'both rear-end and T-bone impacts move parked cars substantially');
  assert.ok(rollDist>skidDist*1.3,'rolling forward travels further than skidding sideways across tyres');

  // A parked car pressed against a building wall must stay flush without penetrating the wall.
  const wall=flatWorld(1.5);
  const pWall=simCar(0,-3.2,0,Math.PI/2,15,false);
  const pinned=simCar(1,.5,0,0,0,true);
  runScene(wall,pWall,[pinned],60,{forward:1,back:0,turn:0,brake:0});
  assert.ok(pinned.x+pinned.spec.w*.487<=1.505,'pinned car clipped into wall: edge='+(pinned.x+pinned.spec.w*.487));
  assert.ok(overlap(pWall,pinned)<=1e-3,'player car overlapped pinned car');
});

test('domino chains and high-speed narrow-vehicle hits resolve without tunneling',()=>{
  // 3-car parked row hit by a delivery van.
  const w=flatWorld();
  const van=simCar(3,0,0,0,22,false);
  const row=[simCar(1,0,-4.6,0,0,true),simCar(1,0,-8.5,0,0,true),simCar(1,0,-12.4,0,0,true)];
  runScene(w,van,row,60);
  assert.ok(row[2].z<-16,'momentum must propagate through all three parked cars');
  for(const [a,b] of [[van,row[0]],[row[0],row[1]],[row[1],row[2]]]){
    assert.ok(overlap(a,b)<=1e-3,'cars remained overlapping after chain collision');
  }

  // High-speed supercar at 30 fps hitting a narrow perpendicular scooter must not tunnel through.
  const supercar=simCar(4,0,0,0,55,false);
  const scooter=simCar(7,0,-6,Math.PI/2,0,true);
  runScene(w,supercar,[scooter],20,{forward:0,back:0,turn:0,brake:0},30);
  assert.ok(scooter.z<supercar.z-2,'scooter must be knocked ahead of the supercar, not tunneled behind');
});
