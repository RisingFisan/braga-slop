import {routes} from '../src/jobs/busRoutes.js';
import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {world as w,places} from './world.mjs';
import {Jobs} from '../src/jobs/jobs.js';
import {profile} from '../src/progress/profile.js';
import {moveCar} from '../src/game/drive.js';
import {fits} from '../src/vehicles/placement.js';
import {BUS} from '../src/vehicles/models.js';
import {poseBus} from '../src/vehicles/bus.js';
import {line43,busRoutes} from '../src/jobs/transit.js';
import {distance,heading,clamp,angDif} from '../src/core/math.js';

const route=line43(w);
test('43 uses the eight outbound TUB platforms and stops on the right',()=>{
  assert.deepEqual(route.stops.map(q=>q.platform.stop.ref),['1722','0042','0226','0228','0049','1399','0054','0370']);
  for(let [i,p] of route.stops.entries()){
    if(i)assert.ok(route.stops[i-1].s<p.s);
    assert.ok(fits(w,BUS,p.x,p.z,p.a),p.name);
    const side=(p.tx-p.x)*Math.cos(p.a)+(p.tz-p.z)*Math.sin(p.a);
    assert.ok(side>1.85&&side<9.5,p.name);
    assert.equal(p.level,null,p.name);
  }
  assert.ok(route.stops.at(-1).s>4200);
  assert.ok(!route.path.some(p=>[54,212].includes(p.level)));
});

function service(t,route){
  const data=profile(null),mat=new T.MeshLambertMaterial(),car=new Vehicle(mat,9,0x3377cc,false);
  t.after(()=>{disposeVehicle(car);mat.dispose()});
  const driver={car,driving:true,position:car};
  const calls=[];
  const jobs=new Jobs(w,places,data,{
    dispatch:p=>car.set(p.x,p.z,p.a,w),
    doors:site=>calls.push(site.name)
  });
  jobs.start('line'+route.key);
  const first=jobs.target;
  car.set(first.x,first.z,first.a,w);
  assert.equal(jobs.canAct(driver).action,'Begin service');
  assert.ok(jobs.interact(driver));
  return {jobs,driver,car,calls,data};
}
for(const route of busRoutes(w))test('drive line '+route.key+' and board at every stop',t=>{
  const {jobs,driver,car,calls,data}=service(t,route);
  const path=route.path;
  let index=route.stops[0].index;
  const levels=new Set();
  for(let f=0;f<60*2400&&jobs.active;f++){
    const to=jobs.target.index;
    const d=distance(car,jobs.target);
    if(d<3.86&&Math.abs(car.speed)<.66&&!car.boardTime){
      assert.ok(jobs.interact(driver),jobs.target?.name);
      if(!jobs.active)break;
    }
    while(index+1<path.length&&distance(car,path[index+1])<distance(car,path[index]))index++;
    const at=m=>{
      let j=index;
      while(j+1<path.length&&path[j].s<path[index].s+m)j++;
      return path[j];
    };
    const v=car.speed,p=at(2.85+.28*v),bend=Math.abs(angDif(at(1).a,at(10+v*.78).a));
    const a=angDif(car.a,heading(p.x-car.x,p.z-car.z));
    const target=Math.min(17.5,17/(1+bend*3.1),15/(1+Math.abs(a)*2.12),
      Math.sqrt(11*Math.max(0,d-1.6)));
    const input={forward:v<target?1:0,back:v>target+.65?1:0,brake:d<2.78?1:0,turn:clamp(a*3.33,-1,1)};
    const closed=car.doorProgress<.021;
    moveCar(w,car,input,[],1/60);
    if(!closed)assert.equal(car.speed,0);
    poseBus(car,1/60);
    jobs.update(1/60,driver);
    if(Number.isInteger(car.level))levels.add(car.level);
  }
  assert.equal(jobs.active,null,'Stopped near '+car.x.toFixed(2)+', '+car.z.toFixed(2)+' / '+data.stage+' / '+index+' / '+[...levels].join(','));
  if(route.line==='43'){
    assert.ok(levels.has(208)&&levels.has(210));
    assert.ok(!levels.has(212));
  }
  assert.equal(car.busLoad,0);
  assert.equal(data.done['line'+route.key],1);
  assert.deepEqual(calls,route.stops.map(p=>p.name));
});


import * as T from 'three';
import {Vehicle} from '../src/vehicles/vehicles.js';
import {Traffic} from '../src/vehicles/traffic.js';
import {startBus} from '../src/vehicles/citybus.js';
import {disposeVehicle} from '../src/game/drive.js';

for(const route of busRoutes(w))test('ambient '+route.key+' serves every platform and yields to pedestrians',t=>{
  const mat=new T.MeshLambertMaterial(),v=new Vehicle(mat,9,0x3377cc,false);
  t.after(()=>{disposeVehicle(v);mat.dispose()});
  const player={...route.stops[0],y:0};
  const driver={car:{x:200,z:1200,y:0,spec:{}},driving:false,jump:0};
  const game={t:0};
  const traffic={w,driver,game,cars:[v],people:[]};
  const served=new Set(),levels=new Set();
  const frame=()=>{
    game.t+=1/24;
    Traffic.prototype.drive.call(traffic,v,player,1/24);
    if(v.doorProgress>.96){
      assert.ok(v.speed===0);
      assert.ok(distance(v,route.stops[v.service.to])<.03);
      served.add(v.service.to);
    }
    if(v.level!==null)levels.add(v.level);
  };
  assert.ok(startBus(w,v,player,true,()=>true));
  assert.equal(v.service.to,0);
  assert.equal(v.busLine,route.line);
  assert.equal(v.busDestination,route.destination);
  assert.equal(v.driver.visible,true);
  player.x=v.x+Math.sin(v.a)*7.3;player.z=v.z-Math.cos(v.a)*7.3;player.y=v.y;
  for(let i=0;i<24*18;i++)frame();
  assert.ok(distance(player,v)>5.18);
  player.z=1333;player.x=1121;
  for(let i=0;i<24*2400&&v.service.to<route.stops.length;i++)frame();
  assert.deepEqual([...served],route.stops.map((_,i)=>i));
  if(route.line==='43'){
    assert.ok(levels.has(208)&&levels.has(210));
    assert.ok(!levels.has(212));
  }
  assert.equal(v.busLoad,0);
  assert.equal(v.busSeated,0);
});


test('7 and 95 follow continuous directed roads and serve the intended platforms',()=>{
  const [,seven,ninetyFive,back7,back95]=busRoutes(w);
  assert.deepEqual(back7.stops.map(s=>s.platform.stop.ref).filter((_,i)=>[0,46].includes(i)),['0492','0479']);
  assert.equal(back7.stops.length,47);
  assert.equal(back95.stops.length,28);
  assert.equal(back95.stops[0].platform,ninetyFive.stops.at(-1).platform);
  assert.equal(back95.stops.at(-1).platform,ninetyFive.stops[0].platform);
  assert.equal(back95.stops[17].name,'Biscainhos');
  assert.equal(back7.stops[23].name,'Júlio Fragata IV');
  assert.equal(seven.stops.length,44);
  assert.equal(ninetyFive.stops.length,32);
  assert.equal(seven.stops[10].road.index,13678);
  assert.equal(ninetyFive.stops[4].name,'Porfírio Silva');
  assert.equal(ninetyFive.stops[16].name,'Costa Gomes I');
  for(const service of [seven,ninetyFive,back7,back95]){
    const seen=new Set();
    let end;
    for(const [id,start,finish] of routes[service.key].runs){
      const road=w.roads[id],p=road.p;
      if(end)assert.deepEqual([p[start],p[start+1]],end);
      if(road.flags&1)assert.ok(start<finish);
      for(let j=start;j!==finish;j+=start<finish?2:-2){
        const key=p[j]+','+p[j+1];
        assert.ok(!seen.has(key),'Backtracking at '+key);
        seen.add(key);
      }
      end=[p[finish],p[finish+1]];
    }
    for(const [i,p] of service.stops.entries()){
      assert.ok(!i||service.stops[i-1].index<p.index,p.name);
      assert.ok(distance(p,p.platform)<12,p.name);
      assert.ok(fits(w,BUS,p.x,p.z,p.a,[],p.level),p.name);
    }
  }
});
