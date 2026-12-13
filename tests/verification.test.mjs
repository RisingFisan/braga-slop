import test from 'node:test';
import assert from 'node:assert/strict';
import {init,killThreads} from 'z3-solver';
import {translate} from '../verification/integers.mjs';
import {validateSnapshot} from '../verification/snapshot.mjs';
import {climbKind} from '../src/game/parkour.js';
import {topHeight} from '../src/world/world.js';
import {edgeFraction} from '../src/world/infrastructure/structures.js';

test('the verified climb and open-cut boundaries match production',()=>{
  assert.equal(climbKind(109,80),0);
  assert.equal(climbKind(110,80),1);
  assert.equal(climbKind(250,80),1);
  assert.equal(climbKind(250,81),2);
  assert.equal(climbKind(251,80),0);
  assert.equal(topHeight(0),0);
  assert.equal(topHeight(1),1);
  assert.equal(topHeight(250),1);
  assert.equal(topHeight(251),0);
  assert.ok(edgeFraction(.05,4.35)<=.18);
  assert.equal(edgeFraction(0,0),0);
});

test('the proof translator catches unsafe intermediates even if the result cancels out',async()=>{
  const {Context,em}=await init();
  try{
    const ctx=new Context('test');
    const x=ctx.Int.val(Number.MAX_SAFE_INTEGER);
    const overflow=translate(ctx,n=>n+1-1,[x]);
    const guarded=translate(ctx,n=>n>0?n:n+1,[x]);
    assert.ok(ctx.isFalse(await ctx.simplify(overflow.safe)));
    assert.ok(ctx.isTrue(await ctx.simplify(guarded.safe)));
    assert.throws(()=>translate(ctx,n=>Math.floor(n/2),[x]),/Unsupported expression/);
  }finally{
    await killThreads(em);
  }
});

test('reject broken cross-references and out-of-domain coordinates before unpacking',()=>{
  const line=[0,0,1,1],outline=[[0,0,10,0,0,10]];
  const entry={id:'a',x:0,z:0,tx:0,tz:0,a:0};
  const city={
    bounds:[-1,-1,1,1],names:[''],roads:[[1,10,0,0,0,line]],crosswalks:[line],
    buildings:[[0,1,1,0,outline]],areas:[[0,outline]],levelEstimates:'1',points:[1,0,0],
    streetscape:{stops:[]},transit:{ways:[0],platforms:[],stops:[]},businesses:[entry],services:[entry]
  };
  const check=overrides=>validateSnapshot({city:{...city,...overrides},elevation:new Int16Array(769*769)});
  check({});
  assert.throws(()=>check({crosswalks:[[0,0,2,2]]}),/missing road node/);
  assert.throws(()=>check({points:[1,0,100000]}),/outside verified domain/);
  assert.throws(()=>check({roads:[[1,10,0,0,1,line]]}),/unknown street name/);
  assert.throws(()=>check({buildings:[[0,1,1,0,[[0,0,10,0,0]]]]}),/coordinate pairs/);
});
