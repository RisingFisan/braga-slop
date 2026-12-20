import * as T from 'three';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadPeople} from '../src/render/people.js';

export async function setupPeople(t){
  const raw=readFileSync('assets/people.bin.gz');
  const globals={Image:class{async decode(){}},BRAGA_PEOPLE:raw.toString('base64'),BRAGA_PEOPLE_MAP:'',
    document:{createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})}};
  for(const [key,value] of Object.entries(globals)){
    const old=globalThis[key];
    t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old});
    globalThis[key]=value;
  }
  await loadPeople();
}

// A part has one range in the stitched vertex buffer. Keep only the
// triangles actually drawn, including garment-specific coverage masks.
function layer(mesh,meshes,name,points){
  const g=mesh.geometry,ids=g.index.array,{position,skinIndex}=g.attributes;
  const hands=name==='hands',part=hands?'body':name;
  let start=0;
  for(const n of g.userData.styles){
    if(n===part)break;
    start+=meshes[n].U;
  }
  const end=start+meshes[part].U,faces=[];
  for(let i=0;i<ids.length;i+=3){
    const j=ids[i];
    if(j<start||j>=end||position.getY(j)>(hands?.906:1.11))continue;
    if([6,7,11,12].includes(skinIndex.getX(j))!==hands)continue;
    const vertices=[j,ids[i+1],ids[i+2]].map(k=>{
      if(!points.has(k))points.set(k,new T.Vector3().fromBufferAttribute(position,k));
      return points.get(k);
    });
    faces.push({vertices,box:new T.Box3().setFromPoints(vertices)});
  }
  assert.ok(faces.length,name);
  return tree(faces);
}

// Partition once in bind space. Refitting boxes after each pose is far
// cheaper than comparing every pair of triangles in a full animation.
function tree(faces){
  if(faces.length===1)return faces[0];
  const box=new T.Box3();
  for(const f of faces)box.union(f.box);
  const size=box.getSize(new T.Vector3());
  const key=size.x>size.y&&size.x>size.z?'x':size.y>size.z?'y':'z';
  faces.sort((a,b)=>a.box.min[key]-b.box.min[key]);
  const mid=faces.length>>1;
  return {box,left:tree(faces.slice(0,mid)),right:tree(faces.slice(mid))};
}
function refit(node){
  if(node.vertices)return node.box.setFromPoints(node.vertices);
  return node.box.copy(refit(node.left)).union(refit(node.right));
}
const ray=new T.Ray(),hit=new T.Vector3();
function crosses(a,b){
  for(let i=0;i<3;i++){
    ray.origin.copy(a[i]);ray.direction.subVectors(a[(i+1)%3],a[i]);
    if(ray.intersectTriangle(b[0],b[1],b[2],false,hit)&&ray.origin.distanceToSquared(hit)<ray.direction.lengthSq())return true;
  }
  return false;
}
function intersects(a,b){
  if(!a.box.intersectsBox(b.box))return false;
  if(a.left)return intersects(b,a.left)||intersects(b,a.right);
  if(b.left)return intersects(a,b.left)||intersects(a,b.right);
  return crosses(a.vertices,b.vertices)||crosses(b.vertices,a.vertices);
}

export function layerCheck(actor,meshes,pairs){
  const mesh=actor.torso,points=new Map(),layers=new Map();
  for(const name of new Set(pairs.flat()))layers.set(name,layer(mesh,meshes,name,points));
  return ()=>{
    actor.root.updateMatrixWorld(true);
    for(const [index,v] of points)mesh.getVertexPosition(index,v);
    for(const root of layers.values())refit(root);
    for(const [a,b] of pairs)if(intersects(layers.get(a),layers.get(b)))return a+' crossed '+b;
    return null;
  };
}
