import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,readPlan,create,resize,rotate,rotateSelection,snap,handles,pivot,
  stroke,onStroke,radians,orientation,selectionFrame} from '../tools/office-plan/plan.js';
import {bounds} from '../tools/office-plan/draw.js';
import {criticalFrame,entranceDoors,flights,longRooms,yardHedges} from '../src/world/sites/critical.js';
import {officeWalls,lowerWalls,lowerBanks,officeParts} from '../src/world/sites/criticalOffice.js';
import {blocks} from '../src/world/sites/tecmaia.js';
import {layouts,populate,reference,symbol,wings,wingAngle} from '../tools/office-plan/layout.js';

test('drag previews always use the starting geometry and rotate mixed items rigidly',()=>{
  const start=[{...create('desk',{x:0,z:0}),angle:3},create('note',{x:7,z:3}),
    stroke([{x:1,z:2},{x:1,z:4},{x:5,z:4}])];
  const items=structuredClone(start),ids=[0,1,2],centre=selectionFrame(start,ids);
  const delta=32.75*radians;
  for(const a of [-1,1.3,delta])rotateSelection(items,ids,a,start,centre);
  for(const [i,p] of start.entries()){
    const expected=pivot({...centre,angle:delta},p);
    assert.ok(Math.hypot(items[i].x-expected.x,items[i].z-expected.z)<1e-8);
  }
  assert.ok(Math.abs(orientation(items[0])-(3+delta-2*Math.PI))<1e-10);
  assert.equal(items[1].angle,undefined);
  assert.equal(items[2].angle,delta);
  assert.deepEqual(items[2].points,start[2].points);
  const draft=blank();
  draft.floors[0].items=items;
  assert.deepEqual(readPlan(JSON.stringify(draft)),draft);
});

test('pen hit testing follows the stroke through resizing and quarter turns, including taps',()=>{
  const p=stroke([{x:0,z:0},{x:0,z:4},{x:8,z:4}]);
  assert.ok(onStroke(p,{x:0,z:2},.01));
  assert.ok(!onStroke(p,{x:4,z:2},.01));
  p.w=10;
  rotate(p);
  assert.ok(onStroke(p,{x:4,z:-3},.01));
  assert.ok(!onStroke(p,{x:4,z:2},.01));
  assert.ok(onStroke(stroke([{x:1,z:3}]),{x:1,z:3},.01));
  const draft=blank();
  for(const points of [[],[[1,0]],[[.1,null]],undefined]){
    draft.floors[0].items=[{...p,points}];
    assert.throws(()=>readPlan(JSON.stringify(draft)));
  }
});

test('group rotation uses one pivot, keeps pins upright and leaves other objects alone',()=>{
  const items=[create('room',{x:0,z:0},{x:4,z:2}),create('desk',{x:9,z:9}),
    create('door',{x:5,z:1},{x:6,z:1}),create('note',{x:2,z:3.75})];
  const before=structuredClone(items);
  rotateSelection(items,[0,2,3]);
  // The bounding box spans (0,0) to (6,4), with its centre at (3,2).
  assert.deepEqual(items[0],{...before[0],x:4,z:1,w:2,d:4,turn:1});
  assert.deepEqual(items[1],before[1]);
  assert.deepEqual(items[2],{...before[2],x:4,z:4.5,w:.2,d:1,turn:1});
  assert.deepEqual(items[3],{...before[3],x:1.25,z:1});
  for(let n=0;n<3;n++)rotateSelection(items,[3,2,0]);
  assert.deepEqual(items,before);
});

test('four turns of an angled sketch and game furniture restore the exact reference',()=>{
  const draft=populate(blank()),items=draft.floors[0].items;
  const room=items.push({...create('room',{x:-3.437,z:6.25}),angle:wingAngle})-1;
  const desk=items.findIndex(i=>symbol(i)==='work');
  const saved=structuredClone(reference(draft));
  for(let n=0;n<4;n++)rotateSelection(items,[room,desk]);
  assert.deepEqual(reference(draft),saved);
  for(const delta of [Math.PI/2,-Math.PI/2])rotateSelection(items,[room,desk],delta);
  assert.deepEqual(reference(draft),saved);
});

test('angled rooms resize around the opposite corner and stay within the fitted plan',()=>{
  const room={...create('room',{x:10,z:-22}),angle:wingAngle};
  const corner=item=>pivot(item,{x:item.x-item.w/2,z:item.z-item.d/2});
  const anchor=corner(room),p=pivot(room,{x:16,z:-19});
  const changed=resize(room,{x:1,z:1},p);
  const fixed=corner(changed);
  assert.ok(Math.hypot(fixed.x-anchor.x,fixed.z-anchor.z)<.001);
  const [l,t,r,b]=bounds(0,false,[changed]);
  assert.ok(l<=fixed.x+.001&&t<=fixed.z&&r>=p.x-.001&&b>=p.z);
  const draft=populate(blank());
  const desk=draft.floors[0].items.find(i=>symbol(i)==='work');
  desk.angle=wingAngle;
  assert.deepEqual(readPlan(JSON.stringify(reference(draft))).floors[0].items,[desk]);
});

test('the large patio and surrounding wings use hall coordinates including oblique corners',()=>{
  const [l,t,r,b]=bounds(0,true,[],'all');
  for(const name of ['rearWing','labReturn','link','dispatch','expeditors','southLink','loading','labs','workshops','genesis']){
    const {points}=wings.find(w=>w.id===name);
    const {ring}=blocks.find(w=>w.id===name);
    points.forEach(([x,z],i)=>{
      assert.ok(x>=l&&x<=r&&z>=t&&z<=b);
      const [u,v]=criticalFrame(x,z);
      assert.ok(Math.hypot(u-ring[i*2],v-ring[i*2+1])<1e-8);
    });
  }
  const originals=[...layouts[0].values()];
  assert.deepEqual(originals.filter(p=>symbol(p)==='parasol').map(p=>[p.x,p.z]),[[11,-18],[15,-18],[11,-22],[15,-22]]);
  assert.equal(originals.filter(p=>symbol(p)==='hedge').length,yardHedges.length);
  assert.equal(originals.filter(p=>symbol(p)==='work').length,officeParts.filter(p=>p.kind==='work').length);
  assert.equal([...layouts[1].values()].filter(p=>symbol(p)==='work').length,lowerBanks.length);
});

test('old drafts retain overlays and each moved or deleted original is applied exactly once',()=>{
  const old=blank();
  for(const f of old.floors)delete f.removed;
  old.floors[0].items.push(create('room',{x:0,z:0}));
  const plan=populate(readPlan(JSON.stringify(old)));
  assert.equal(reference(plan).floors[0].items.length,1);
  const upstairs=plan.floors[0],downstairs=plan.floors[1];
  const desk=upstairs.items.find(p=>symbol(p)==='work');
  desk.x+=3;
  const deleted=downstairs.items.pop().source;
  downstairs.removed.push(deleted);
  const saved=reference(plan);
  assert.equal(saved.floors[0].items.length,2);
  assert.equal(saved.floors[1].items.length,0);
  const loaded=populate(readPlan(JSON.stringify(saved)));
  assert.deepEqual(loaded.floors[0].items.filter(p=>p.source===desk.source),[desk]);
  assert.ok(!loaded.floors[1].items.some(p=>p.source===deleted));
  assert.deepEqual(reference(loaded),saved);
  saved.floors[0].removed.push(desk.source);
  assert.throws(()=>readPlan(JSON.stringify(saved)));
});

test('a first-edition sketch retains its original desks and only the recorded changes',()=>{
  const plan=blank();
  delete plan.guide;
  plan.floors[0].removed=['work@18.72,-2.68'];
  const loaded=populate(readPlan(JSON.stringify(plan)));
  assert.equal(loaded.floors[0].items.length,195);
  assert.ok(!loaded.floors[0].items.some(p=>p.source==='work@13.97,-3.18'));
  assert.equal(reference(loaded).floors[0].items.length,0);
  populate(blank());
});

test('the game guides frame the hall coordinates on each floor',()=>{
  for(const [level,walls] of [officeWalls,lowerWalls].entries()){
    const [l,t,r,b]=bounds(level,true,[]);
    for(const [x,z] of walls)assert.ok(x>=l&&x<=r&&z>=t&&z<=b);
  }
  const [l,t,r,b]=bounds(1,true,[]);
  assert.ok(l<=longRooms.left&&t<longRooms.back&&r>=flights.start&&b>=flights.front);
  for(const floor of layouts.slice(0,2))assert.ok([...floor.values()].some(p=>symbol(p)==='linkStair'));
  for(const i of [0,2]){
    const items=[...layouts[i].values()];
    assert.ok(items.some(p=>symbol(p)==='meetingStair'));
    assert.equal(items.filter(p=>symbol(p)==='meeting').length,2);
  }
  assert.ok([...layouts[0].values()].some(p=>symbol(p)==='bathLeaf'&&p.kind==='door'));
  assert.ok(bounds(2,true,[])[2]<30);
  const {x,z}=entranceDoors[1];
  assert.ok(blank().coordinates.includes('('+x+', '+z+')'));
  assert.deepEqual(bounds(0,false,[create('room',{x:10,z:12},{x:2,z:5})]),[2,5,10,12]);
});

test('draw in reverse, snap, resize around a fixed corner and rotate without drift',()=>{
  const room=create('room',{x:4,z:5},{x:-2,z:1});
  assert.deepEqual([room.x,room.z,room.w,room.d],[1,3,6,4]);
  const changed=resize(room,{x:-1,z:1},{x:snap(-3.17,true),z:snap(9.16,true)});
  assert.deepEqual(bounds(0,false,[changed]),[-3.25,1,4,9.25]);
  const copy={...changed};
  for(let i=0;i<4;i++)rotate(copy);
  assert.deepEqual(copy,changed);
  const door=create('door',{x:3,z:4},{x:3.2,z:2});
  assert.deepEqual([door.x,door.z,door.w,door.d,door.turn],[3,3,.2,2,3]);
  assert.deepEqual(handles(door),[{x:0,z:-1},{x:0,z:1}]);
  rotate(door);
  assert.deepEqual([door.w,door.d,door.turn],[2,.2,0]);
});

test('references preserve memory notes and confidence separately from game geometry',()=>{
  const draft=blank();
  draft.floors[0].notes='Turn left from the waiting area';
  draft.floors[1].items.push({...create('note',{x:-12,z:17}),label:'Storage?',approx:true,notes:'Maybe shelving'});
  assert.deepEqual(readPlan(JSON.stringify(draft)),draft);
  for(const bad of [{kind:'__proto__'},{w:-1},{z:null},{label:3},{turn:4}]){
    const copy=structuredClone(draft);
    Object.assign(copy.floors[1].items[0],bad);
    assert.throws(()=>readPlan(JSON.stringify(copy)));
  }
  assert.throws(()=>readPlan('{}'));
});
