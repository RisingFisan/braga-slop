import test from 'node:test';
import assert from 'node:assert/strict';
import {RenderContext,uploadSceneTextures} from '../src/render/context.js';

function setup(){
  const canvas=new EventTarget(),calls=[];
  let polls=0;
  const gl={
    isContextLost:()=>false,SYNC_GPU_COMMANDS_COMPLETE:1,TIMEOUT_EXPIRED:2,
    fenceSync:()=>({}),flush:()=>calls.push('flush'),
    clientWaitSync(sync,flags,timeout){
      assert.equal(timeout,0);
      calls.push('poll');
      return ++polls%2?gl.TIMEOUT_EXPIRED:3;
    },
    deleteSync:()=>calls.push('release')
  };
  const renderer={getContext:()=>gl,initTexture:tex=>calls.push(tex)};
  const context=new RenderContext(canvas,gl,()=>{},()=>{});
  return {renderer,context,calls,canvas,gl};
}

test('startup uploads wait for GPU completion and read the latest detail level',async()=>{
  const {renderer,context,calls}=setup();
  let scan='preview';
  await uploadSceneTextures(renderer,context,[()=>['people'],()=>[null],()=>['terrain',scan]],async()=>{
    calls.push('frame');
    scan='full';
  });
  const barrier=['flush','frame','poll','frame','poll','release'];
  assert.deepEqual(calls,['people',...barrier,'terrain','full',...barrier]);
});

test('a lost or replaced context never receives calls for the old upload fence',async()=>{
  for(const restore of [false,true]){
    const {renderer,context,calls,canvas}=setup();
    await uploadSceneTextures(renderer,context,[()=>['people'],()=>['terrain']],async()=>{
      canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
      if(restore)canvas.dispatchEvent(new Event('webglcontextrestored'));
    });
    assert.deepEqual(calls,['people','flush']);
  }
});

test('missing fences still yield between batches without blocking startup',async()=>{
  const {renderer,context,calls,gl}=setup();
  gl.fenceSync=()=>null;
  await uploadSceneTextures(renderer,context,[()=>['people'],()=>['terrain']],async()=>calls.push('frame'));
  assert.deepEqual(calls,['people','frame','terrain','frame']);
});
