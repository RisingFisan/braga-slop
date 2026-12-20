import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {RenderContext} from '../src/render/context.js';

// Exhaust the product of boot/play and driver/event delivery. A queued
// frame and a complete frame can arrive at any boundary. The browser test
// separately checks that Three.js actually draws after restoration.
const phases=['live','lost','notified','restoring'];
const states=[[]],seen=new Set(['live,false']);
let transitions=0;
for(const path of states){
  for(const action of ['queued','complete','advance']){
    const canvas=new EventTarget(),notifications=[];
    let phase=0,started=false;
    const gl={isContextLost:()=>phase===1||phase===2};
    const context=new RenderContext(canvas,gl,
      playing=>notifications.push(playing?'pause':'boot'),()=>notifications.push('restore'));
    for(const step of [...path,action]){
      let expected=[];
      if(step==='advance'){
        phase=(phase+1)%phases.length;
        if(phase===2){
          const loss=new Event('webglcontextlost',{cancelable:true});
          canvas.dispatchEvent(loss);
          assert.ok(loss.defaultPrevented,'browser restoration must remain enabled');
          expected=[started?'pause':'boot'];
        }else if(phase===0){
          canvas.dispatchEvent(new Event('webglcontextrestored'));
          expected=['restore'];
        }
      }else{
        context.presented(step==='queued'?102:0);
        if(step==='complete'&&phase===0)started=true;
      }
      assert.deepEqual(notifications.splice(0),expected);
      assert.equal(context.lost,phase!==0);
      assert.equal(context.started,started);
    }
    const key=[phases[phase],started].join(',');
    if(!seen.has(key)){seen.add(key);states.push([...path,action])}
    // At every reachable boundary, a waiting loader must stay blocked
    // until the browser has delivered restoration, then make progress.
    let ready=false;
    context.available().then(()=>{ready=true});
    await setImmediate();
    assert.equal(ready,phase===0,key);
    if(phase!==0){
      if(phase===1)canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
      phase=3;
      await setImmediate();
      assert.equal(ready,false,key);
      phase=0;
      canvas.dispatchEvent(new Event('webglcontextrestored'));
      await setImmediate();
      assert.equal(ready,true,key);
    }
    transitions++;
  }
}
assert.equal(states.length,8);
console.log(`Checked ${states.length} WebGL lifecycle states and ${transitions} transitions.`);
