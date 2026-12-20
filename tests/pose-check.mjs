import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {readPeople} from '../src/render/people.js';
import {Walker} from '../src/game/actors.js';
import {choices} from '../src/game/looks.js';
import {layerCheck,setupPeople} from './layer-check.mjs';
import {sequences} from './people-poses.mjs';

// Each hem and trouser cut, then the extra layers most prone to crossing
// at the waist. Hosiery shares the leg surface, including its coverage mask.
const outfits=[
  ...[1,2,3,4,5].map(dress=>({dress})),
  ...[0,1,2,3,4,5,6,7,8].map(legwear=>({dress:0,jacket:3,legwear})),
  ...[1,2,5,7,8].map(legwear=>({dress:0,jacket:11,legwear})),
  {dress:0,jacket:0,legwear:8}
];

test('moving legs stay inside garments and underlayers stay inside jackets',async t=>{
  await setupPeople(t);
  const data=readPeople(gunzipSync(readFileSync('assets/people.bin.gz')));
  const frames=sequences(),mat=new T.MeshLambertMaterial();
  const failures=[],motions=new Set();
  let samples=0;
  for(const full of [true,false])for(const shape of [0,1,2]){
    const meshes=full?data.meshes:data.compact;
    for(const [index,style] of outfits.entries()){
      const actor=new Walker(mat,full,8,{...style,shape,frame:0,socks:index%choices.socks[1].length,footwear:6});
      const names=actor.torso.geometry.userData.styles;
      const hem=names.find(n=>['dress','bottom','skirt'].includes(meshes[n].kind));
      const jacket=names.find(n=>n==='pullover'||n==='coat');
      const pairs=[['body',hem],['hands',hem]];
      if(jacket)pairs.push([hem,jacket],['body',jacket],['hands',jacket]);
      const check=layerCheck(actor,meshes,pairs),seen=new Set();
      let step=0;
      for(const motion of frames(actor,24)){
        motions.add(motion);step++;samples++;
        const error=check();
        if(!error||seen.has(motion))continue;
        seen.add(motion);
        failures.push([full?'full':'compact',shape,hem,jacket,motion,step,error].join(' '));
      }
    }
  }
  t.diagnostic(samples+' frames across '+motions.size+' motions and transitions, '+outfits.length+' outfits, three shapes and both detail levels');
  assert.deepEqual(failures,[]);
});
