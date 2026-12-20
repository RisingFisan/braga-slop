import assert from 'node:assert/strict';
import {loadWorld} from '../tools/snapshot.mjs';
import {placesFor} from '../src/world/places.js';
import {profile,save} from '../src/progress/profile.js';
import {Jobs} from '../src/jobs/jobs.js';

// Explicit-state refinement check. Explore to a fixed point, keeping one
// representative per (job, stage, waypoint). A step means the interaction
// succeeded; physics, timers and the amount paid are outside this model.
const world=loadWorld(),places=placesFor(world);
const initial=profile();
const catalogue=new Jobs(world,places,initial,{}).list;
const jobs=new Map(catalogue.map(job=>[job.id,job]));
const takeaway=jobs.get('takeaway');
const waypoint={x:world.bounds[0],z:world.bounds[1]};
const restricted=new Set(['Taxi','Time trial','Circuit','Cycle trail','Flight','Line 43','Line 7','Line 95']);
const roam={id:null,stage:0,pinned:false};
const select=id=>({...roam,id});
const locked=state=>state.stage>0&&restricted.has(jobs.get(state.id).type);

// The specification is independent of the controller's imperative updates.
function* transitions(state){
  const {id,stage,pinned}=state;
  for(const next of [null,...jobs.keys()]){
    yield {action:`start ${next}`,run:j=>j.start(next),
      to:next===id?{...state,pinned:false}:select(next)};
  }
  yield {action:'route',run:j=>j.route(waypoint),to:{...state,pinned:!locked(state)}};
  yield {action:'clear',run:j=>j.route(null),to:{...state,pinned:false}};
  yield {action:'order',run:j=>{
    const [from,to]=takeaway.steps;
    assert.equal(j.order(from.place,to.place),stage===0);
  },to:stage===0?{id:'takeaway',stage:1,pinned:false}:state};
  if(!pinned){
    const last=id!==null&&stage+1===jobs.get(id).steps.length;
    yield {action:'advance',run:j=>j.advance(),finish:last,
      to:last||id===null?roam:{...state,stage:stage+1}};
  }
  yield {action:'reload',run:j=>{
    let raw;
    const store={setItem:(_,value)=>raw=value,getItem:()=>raw};
    assert.ok(save(j.data,store));
    return new Jobs(world,places,profile(store),j.events);
  },to:{...state,pinned:false}};
}

function checkState(controller,state){
  const {data,active,step,locked:lock,pin}=controller;
  assert.equal(active?.id??null,state.id);
  assert.equal(data.active,state.id);
  assert.equal(data.stage,state.stage);
  assert.equal(step,active?.steps[state.stage]??null);
  assert.equal(lock,locked(state));
  assert.equal(pin,state.pinned?waypoint:null);
  assert.equal(controller.target,pin??step?.point??null);
  if(!state.stage)assert.deepEqual([data.elapsed,data.lapDistance],[0,0]);
}

const start=select(initial.active);
const queue=[start],seen=new Set([JSON.stringify(start)]);
let edges=0;
for(const state of queue){
  for(const {action,run,to,finish=false} of transitions(state)){
    try{
      const data={...profile(),active:state.id,stage:state.stage};
      const receipts=[];
      const controller=new Jobs(world,places,data,{
        finish(job,paid){
          checkState(controller,roam);
          receipts.push([job.id,paid]);
        }
      });
      if(state.pinned)controller.route(waypoint);
      checkState(controller,state);
      const result=run(controller)??controller;
      checkState(result,to);
      assert.deepEqual(result.data.done,finish?{[state.id]:1}:{});
      assert.deepEqual(receipts,finish?[[state.id,result.data.cash]]:[]);
      if(!finish)assert.equal(result.data.cash,0);
      const key=JSON.stringify(to);
      if(!seen.has(key)){seen.add(key);queue.push(to)}
      edges++;
    }catch(error){
      throw new Error(`${JSON.stringify(state)} --${action}--> ${JSON.stringify(to)}`,{cause:error});
    }
  }
}
// Ensure every stage, including the final one, was actually reachable.
for(const job of catalogue)for(const [stage] of job.steps.entries()){
  assert.ok(seen.has(JSON.stringify({id:job.id,stage,pinned:false})),`Unreachable ${job.id}:${stage}`);
}
console.log(`Checked ${seen.size} job states and ${edges} transitions across ${jobs.size} jobs.`);
