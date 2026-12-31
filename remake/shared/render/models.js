import {gunzipSync} from 'fflate';
import {decode} from './scans.js';

// Static, indexed Blender exports. Bind each part into the game's existing
// batches and skeletons. No per-object material, GLTF scene or texture loader.
let models=new Map();
export function readStreetModels(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const u=i=>view.getUint32(i,true);
  if(u(0)!==0x46546c67||u(4)!==2||u(8)!==bytes.length||u(16)!==0x4e4f534a)throw Error('Invalid street GLB');
  const end=20+u(12),start=end+8;
  const doc=JSON.parse(new TextDecoder().decode(bytes.subarray(20,end)));
  if(u(end+4)!==0x004e4942||start+u(end)!==bytes.length||doc.buffers.length!==1||
    doc.buffers[0].uri||doc.extensionsRequired?.length)throw Error('Expected self-contained Blender GLB');
  const part=(n,vec)=>{
    const a=doc.accessors[n],v=doc.bufferViews[a.bufferView];
    const Type=vec?Float32Array:a.componentType===5123?Uint16Array:Uint32Array;
    const count=a.count*(vec?3:1),off=a.byteOffset||0;
    if(v.buffer!==0||v.byteStride||a.sparse||a.type!==(vec?'VEC3':'SCALAR')||
      (vec?a.componentType!==5126:![5123,5125].includes(a.componentType))||
      off+count*Type.BYTES_PER_ELEMENT>v.byteLength)throw Error('Unsupported street accessor');
    return new Type(bytes.buffer,bytes.byteOffset+start+(v.byteOffset||0)+off,count);
  };
  const assets=new Map();
  for(const node of doc.nodes){
    const mesh=doc.meshes[node.mesh],p=mesh?.primitives[0];
    if(!p||mesh.primitives.length!==1||node.translation||node.rotation||node.matrix||node.scale||
      !node.name||assets.has(node.name)||(p.mode??4)!==4)throw Error('Apply transforms and use one palette per part');
    const pos=part(p.attributes.POSITION,true),norm=part(p.attributes.NORMAL,true),index=part(p.indices,false);
    if(pos.length!==norm.length||!index.length||index.length%3||index.some(i=>i>=pos.length/3)||
      !pos.every(Number.isFinite)||!norm.every(Number.isFinite))throw Error('Invalid geometry '+node.name);
    assets.set(node.name,{pos,norm,index});
  }
  return assets;
}
export async function loadStreetModels(raw){
  if(!raw){
    if(typeof BRAGA_MODELS==='undefined')return;
    const packed=decode(BRAGA_MODELS);
    // Stream inflation can overlap city data preparation. Older WebGL 2
    // browsers can use the JS inflater already shipped for the map.
    raw=typeof DecompressionStream==='function'?
      new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):
      gunzipSync(packed);
  }
  const next=readStreetModels(raw);
  for(const name of ['portrait','hand','seat','rest','back','casting','hood','basket','clay','corbel',
    'corbel_small','clay_small','basket_small','shell0','shell1','shell2','shell3','shell4']){
    if(!next.has(name)||(/^(portrait|hand|shell)/.test(name)&&!next.has(name+'_small')))throw Error('Missing '+name);
  }
  models=next;
}
export function hasModel(name){return models.has(name)}
export function stamp(b,name,colour,layer=0,sx=1,sy=1,sz=1){
  const model=models.get(name);
  if(!model)return false;
  const {pos,norm,index}=model,start=b.tex.length;
  const flip=sx*sy*sz<0;
  for(let i=0;i<pos.length;i+=3){
    const x=pos[i]*sx,y=pos[i+1]*sy,z=pos[i+2]*sz;
    const u=norm[i]/sx,v=norm[i+1]/sy,w=norm[i+2]/sz;
    const length=1/Math.hypot(u,v,w);
    const c=typeof colour==='function'?colour(x,y,z):colour;
    b.vert(x,y,z,u*length,v*length,w*length,c,x*.68,(y+z)*3,layer);
  }
  for(let i=0;i<index.length;i+=3){
    b.index.push(start+index[i],start+index[i+(flip?2:1)],start+index[i+(flip?1:2)]);
  }
  return true;
}
