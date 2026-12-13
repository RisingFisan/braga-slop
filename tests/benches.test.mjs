import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {world} from './world.mjs';
import {Driver} from '../src/game/drive.js';
import {Batch} from '../src/render/geometry.js';
import {bench} from '../src/scenery/props.js';

test('a rotated bench stops a sprint, faces the sitter forward and releases them on the approach side',()=>{
  const b=new Batch(),x=-378.65,z=-16.24,a=2.745;
  b.in(x,world.height(x,z),z,a-.5,()=>bench(b,0,0,0,.5));
  const w=Object.assign(Object.create(world),{benches:b.benches});
  const s=Math.sin(a),c=Math.cos(a);
  for(const side of [1,-1]){
    const p={x:x-s*side*1.6,z:z+c*side*1.6,a,level:null};
    p.y=w.floor(p.x,p.z);
    const d=Object.assign(Object.create(Driver.prototype),{
      p,w,walker:{place(){},pose(){},sit(){}},car:{root:{visible:false}},external:[],events:{},
      vx:0,vz:0,vy:0,jump:0,walked:0,step:0
    });
    const step=input=>d.foot(1/60,input,a);
    const depth=()=>(p.z-z)*c-(p.x-x)*s;
    for(let i=0;i<60;i++)step({forward:side,sprint:true});
    assert.ok(side*depth()>.6&&side*depth()<.65);
    const before=depth();
    assert.ok(d.sit());
    step({forward:side});
    step({});
    assert.ok(Math.abs(depth())<.1);
    assert.ok(Math.cos(p.a-a)<-.999);
    if(side===1)d.stand();
    else step({forward:1});
    assert.ok(!d.seated);
    assert.ok(Math.abs(depth()-before)<.05);
    p.y+=4;
    assert.equal(d.sit(),false);
  }
});
