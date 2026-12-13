import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {world as w,places,router,simulatedCar} from './world.mjs';
import {Jobs} from '../src/jobs/jobs.js';
import {profile} from '../src/progress/profile.js';
import {moveCar} from '../src/game/drive.js';
import {MODELS} from '../src/vehicles/models.js';
import {distance,mix,heading,clamp,angDif} from '../src/core/math.js';

// Resample a job's route to steer a simulated driver. Keep momentum across
// checkpoints and use the same commands, collision response, timer and gate
// tests as a human player. No teleports and no reorienting at turns.
function course(job){
  const stops=job.steps.map(step=>step.point),points=[];
  let length=0;
  for(let i=1;i<stops.length;i++){
    const path=router.route(stops[i-1],stops[i],job.id!=='este');
    for(let n=1;n<path.length;n++){
      const p=path[n-1],q=path[n],d=distance(p,q);
      if(d<.1)continue;
      const a=heading(q.x-p.x,q.z-p.z),count=Math.ceil(d);
      for(let j=0;j<count;j++){
        points.push({x:mix(p.x,q.x,j/count),z:mix(p.z,q.z,j/count),a,s:length+j/count*d});
      }
      length+=d;
    }
  }
  points.push({...stops.at(-1),a:points.at(-1).a,s:length});
  return points;
}

function steer(points,car,from){
  let best=Infinity,index=from;
  for(let i=from;i<Math.min(points.length,from+14);i++){
    const d=distance(car,points[i]);
    if(d<best){best=d;index=i}
  }
  const at=d=>{
    let n=index,s=points[index].s+d;
    while(n<points.length-1&&points[n].s<s)n++;
    return points[n];
  };
  const v=car.speed,p=at(2.4+v*.34),f=at(1.7),g=at(5+v*.9),h=at(10+v*1.35);
  const angle=angDif(car.a,heading(p.x-car.x,p.z-car.z));
  const bend=Math.abs(angDif(f.a,g.a)),bend2=Math.abs(angDif(f.a,h.a));
  const target=Math.min(22,21/(1+Math.abs(angle)*2.5),23/(1+bend*3),26/(1+bend2*2));
  return {index,input:{forward:v<target?1:0,back:v>target+1?1:0,
    brake:v>4&&Math.abs(angle)>.52?1:0,turn:clamp(angle*4.3,-1,1)}};
}

for(const id of ['sprint','ridge'])test(id+' can be driven within the time bonus with the starter car',()=>{
  const data=profile(null);
  let result;
  const jobs=new Jobs(w,places,data,{finish:(job,pay,time,bonus)=>{result={pay,time,bonus}}});
  jobs.start(id);
  const start=jobs.step.point,job=jobs.active,points=course(job);
  const car=simulatedCar(MODELS[0]);
  car.set(start.x,start.z,start.a);
  const driver={car,driving:true,position:car};
  assert.ok(jobs.interact(driver));
  let index=0;
  for(let frame=0;frame<60*job.par&&jobs.active;frame++){
    const control=steer(points,car,index);
    index=control.index;
    moveCar(w,car,control.input,[],1/60,{});
    jobs.update(1/60,driver);
  }
  assert.equal(jobs.active,null,job.name+' stopped near '+Math.round(car.x)+', '+Math.round(car.z)+' on leg '+data.stage);
  assert.equal(result.bonus,80);
  assert.ok(result.time>0&&result.time<job.par);
  assert.equal(result.pay,job.pay+80);
});

for(const model of [6,7])test(MODELS[model].kind+' follows the Este route over two bridges and under the avenue',()=>{
  const data=profile(null),car=simulatedCar(MODELS[model]);
  const driver={car,driving:true,position:car};
  const jobs=new Jobs(w,places,data,{dispatch:q=>{
    assert.equal(q.model,model);
    car.set(q.x,q.z,q.a);
  }});
  jobs.start('este');
  const start=jobs.step.point,job=jobs.active,points=course(job);
  car.set(start.x,start.z,0);
  assert.ok(jobs.interact(driver));
  let index=0,levels=new Set();
  for(let frame=0;frame<60*job.par&&jobs.active;frame++){
    const control=steer(points,car,index);
    index=control.index;
    moveCar(w,car,control.input,[],1/60,{});
    if(Number.isInteger(car.level))levels.add(car.level);
    jobs.update(1/60,driver);
  }
  assert.equal(jobs.active,null,job.name+' stopped near '+car.x.toFixed(2)+', '+car.z.toFixed(2)+' on leg '+data.stage+' at '+index);
  for(const id of [281,282,289])assert.ok(levels.has(id),'missed deck '+id);
  assert.ok(data.best.este<job.par);
});

