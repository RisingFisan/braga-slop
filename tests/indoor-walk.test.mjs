import test from 'node:test';
import assert from 'node:assert/strict';
import {indoorWalk,snapCell} from '../src/world/sites/indoorWalk.js';

// Two 4 × 3 floors. Only the listed cells are open.
function route(open,start,end,links=new Map()){
  const walls=new Uint8Array(24).fill(1);
  for(const i of open)walls[i]=0;
  const position=i=>({i,level:Math.floor(i/12)});
  const router={lineClear:()=>false,unblock:()=>null};
  return indoorWalk(router,position(start),position(end),{walls,links},4,12,position,p=>p.i);
}

test('indoor searches cannot wrap between rows or walk off one floor onto another',()=>{
  for(const [a,b] of [[3,4],[9,13],[11,12]]){
    assert.equal(route([a,b],a,b),null);
    assert.equal(route([a,b],b,a),null);
  }
});

test('indoor routes respect directed landings and blocked exits',()=>{
  const links=new Map([[5,17]]);
  assert.deepEqual(route([4,5,17,18],4,18,links).map(p=>p.i).filter((v,i,a)=>v!==a[i-1]),[4,5,17,18]);
  assert.equal(route([4,5,17,18],18,4,links),null);
  assert.equal(route([4,5,18],4,18,links),null);
});

test('cell zero is a valid corner and can be visited in both directions',()=>{
  assert.ok(route([0,1,4],1,4));
  assert.ok(route([0,1,4],4,1));
});

test('endpoint snapping stays on its floor and within three columns',()=>{
  const walls=new Uint8Array(48);
  for(const origin of [0,7,16,23,24,31,40,47]){
    const visited=new Set();
    snapCell(origin,walls,8,24,i=>{visited.add(i);return false});
    assert.equal(visited.size,12);
    for(const i of visited){
      assert.equal(Math.floor(i/24),Math.floor(origin/24));
      assert.ok(Math.abs(i%8-origin%8)<=3);
    }
  }
});

test('out-of-grid endpoints fall back to the router',()=>{
  assert.equal(route([1],1,24),null);
  assert.equal(route([1],-1,1),null);
});
