import test from 'node:test';
import assert from 'node:assert/strict';
import {Line3,Vector3} from 'three';
import {Batch} from '../src/render/geometry.js';
import {flag} from '../src/scenery/houses.js';
import {S} from '../src/render/surfaces.js';

test('the stationary edge of a hanging flag follows the angled pole below its finial',({mock})=>{
  for(const scale of [.747,1,1.321]){
    const b=new Batch(),beam=mock.method(b,'beam');
    b.in(-281,170,-111,-1.722,()=>{
      flag(b,1.6,5.8,.45,scale);
      const [base,tip]=beam.mock.calls[0].arguments;
      const pole=new Line3(new Vector3(...b.xyz(...base)),new Vector3(...b.xyz(...tip)));
      const hoist=new Map(),fly=new Set();
      for(let i=0;i<b.tex.length;i++){
        if(b.tex[i]!==S.flag)continue;
        const u=b.uv[i*2],v=b.uv[i*2+1];
        const p=new Vector3().fromArray(b.p,i*3);
        const t=pole.closestPointToPointParameter(p,true);
        const distance=p.distanceTo(pole.at(t,new Vector3()));
        // The wind shader multiplies displacement by u, pinning u=0.
        if(u===0){
          assert.ok(t>0&&t<1&&distance<1e-6,'both hoist corners must lie on the shaft');
          hoist.set(v,t);
        }else if(u===1){
          assert.ok(distance>scale,'the fly must extend clear of the pole');
          fly.add(v);
        }
      }
      assert.ok(hoist.get(1)>hoist.get(0),'the hoist must span the pole with the top toward the tip');
      assert.deepEqual(fly,new Set([0,1]));
    });
  }
});
