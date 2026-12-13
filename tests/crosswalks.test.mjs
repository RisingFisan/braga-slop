import {test} from 'node:test';
import assert from 'node:assert/strict';
import {world as w,router,obstruction,place} from './world.mjs';
import {passable,otherEnd} from '../src/world/navigation.js';
import {distance,mix} from '../src/core/math.js';
import {keyFor} from '../src/world/spatial.js';
import {HOME} from '../src/game/drive.js';
import {findParking} from '../src/vehicles/placement.js';

const node=(x,z)=>w.nodes.get(keyFor(x,z));

test('mapped crossings join existing nodes in the walking graph and stay out of vehicle routes',()=>{
  assert.ok(w.crosswalks.length>1450);
  assert.ok(!w.roads.some(r=>r.crossing));
  const seen=new Set();
  for(const road of w.crosswalks){
    assert.equal(road.kind,8);
    assert.ok(road.crossing&&road.p.length>=4&&road.p.length%2===0);
    for(let i=2;i<road.p.length;i+=2){
      const a=node(road.p[i-2],road.p[i-1]),b=node(road.p[i],road.p[i+1]);
      assert.ok(a&&b&&a!==b&&a.footLink&&b.footLink);
      assert.ok(a.edges.some(e=>!e.road.crossing)&&b.edges.some(e=>!e.road.crossing));
      const edges=a.edges.filter(e=>otherEnd(e,a)===b);
      assert.equal(edges.length,1);
      const e=edges[0];
      assert.equal(e.road,road);
      assert.ok(!e.ramps?.length,'A bridge approach extended into a crossing');
      assert.ok(b.edges.includes(e)&&!seen.has(e));
      seen.add(e);
      assert.ok(passable(e,false,true));
      assert.ok(!passable(e,true,true)&&!passable(e,true,false));
      assert.ok(Math.abs(e.len-distance(a,b))<1e-6);
    }
  }
  assert.ok(seen.size>2600);
  for(const cell of w.segments.cells.values())assert.ok(!cell.some(e=>e.road.crossing));
});

function traverse(a,b){
  const n=Math.ceil(distance(a,b)/.18);
  let p={x:a.x,z:a.z,level:null};
  let y=w.floor(a.x,a.z,null);
  for(let i=0;i<=n;i++){
    const x=mix(a.x,b.x,i/n),z=mix(a.z,b.z,i/n);
    p=w.infra.move(p,x,z,.36);
    const floor=w.floor(x,z,p.level);
    if(p.wall||Math.abs(p.delta||0)>.38||!Number.isFinite(floor)||Math.abs(y-floor)>.42||
       w.blocked(x,z,.38)||w.water(x,z)||w.infra.openCut(x,z)){
      assert.fail('Crossing obstructed or changes level near '+x+', '+z);
    }
    y=floor;
  }
}

test('every crossing can be walked in both directions without climbing a wall or changing decks',()=>{
  for(const r of w.crosswalks)for(let i=2;i<r.p.length;i+=2){
    const a=node(r.p[i-2],r.p[i-1]),b=node(r.p[i],r.p[i+1]);
    traverse(a,b);
    traverse(b,a);
  }
});

test('pedestrian streets on both sides of crossings connect to the city',()=>{
  const seed=w.nearestRoad(25,-30,{maxKind:3,limit:185}).segment.a;
  const before=new Set([seed]);
  for(const n of before)for(const e of n.edges){
    if(passable(e,false,true)&&!e.road.crossing)before.add(otherEnd(e,n));
  }
  let added=0;
  for(const n of w.nodesList){
    if(n.footLink&&!before.has(n))added++;
  }
  assert.ok(added>5000);
  const local=node(146.2,-487.9);
  assert.ok(local.footLink&&!before.has(local));
  for(const id of ['n10254125615','n10254125616']){
    const shop=w.businesses.find(s=>s.id===id);
    const [near]=router.nearestLinks(shop,false,true);
    assert.equal(near.edge.road.name,'Rua de São Vicente');
    assert.ok(near.length<6);
    const path=router.route(HOME,shop,false);
    assert.equal(obstruction(path,false,.16),null);
    assert.ok(path.some(p=>distance(p,local)<.2));
    assert.ok(path.some((p,i)=>{
      if(!i)return false;
      const prev=path[i-1],a=node(prev.x,prev.z),b=node(p.x,p.z);
      return a?.edges.some(e=>e.road.crossing&&otherEnd(e,a)===b);
    }));
  }
});

test('the approach to Termas parking keeps car clearance beside the connected footway',()=>{
  const a=findParking(w,place('se')),b=findParking(w,place('termas'));
  const path=router.route(a,b,true);
  assert.ok(path.length>2);
  assert.equal(obstruction(path,true,.16),null);
});
