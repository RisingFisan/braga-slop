// Optional artist pipeline. The normal offline build reads only the resulting
// three assets. Keep source archives, fitting helpers and full precision data local.
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {basename} from 'node:path';
import {MeshoptSimplifier} from 'three/addons/libs/meshopt_simplifier.module.js';
import {readPeople} from '../src/render/people.js';
import manifest from './people-sources.json' with {type:'json'};

const cache='.cache/people/';
mkdirSync(cache,{recursive:true});
mkdirSync('.cache/realism',{recursive:true});
function source(file,url,digest){
  if(!existsSync(file))execFileSync('curl',['-fsSL','--retry','2',url,'-o',file]);
  const hash=createHash('sha256').update(readFileSync(file)).digest('hex');
  if(hash!==digest)throw Error('Asset changed. Review '+url);
}
const raw='https://raw.githubusercontent.com/makehumancommunity/';
source('.cache/realism/base.obj',raw+'makehuman/master/makehuman/data/3dobjs/base.obj',
  '8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c');
for(const [id,digest] of Object.entries(manifest.packs)){
  source(cache+id+'.zip','https://files.makehumancommunity.org/asset_packs/'+id+'/'+id+'_cc0.zip',digest);
}
for(const [path,digest] of Object.entries(manifest.data)){
  source(cache+basename(path),raw+'mpfb2/'+manifest.revision+'/src/mpfb/data/'+path,digest);
}
execFileSync(process.env.BLENDER||'blender',['-b','--factory-startup','--python-exit-code','1',
  '--python','tools/tailor.py'],{stdio:'inherit'});
execFileSync(process.env.PYTHON||'python',['tools/fit-people.py'],{stdio:'inherit'});

// Compact citizens use the same positions, skin weights and atlas. Collapse
// edges once at authoring time. Map coverage back onto the compact body by
// majority vote so there is no need to store every outfit combination.
await MeshoptSimplifier.ready;
const fitted=readFileSync(cache+'fitted.bin'),n=fitted.readUInt32LE();
const header=JSON.parse(fitted.subarray(4,n+4));
const {meshes}=readPeople(fitted);
const streams=[fitted.subarray(4+n)];
let length=streams[0].length;
function append(a){
  const at=length;
  const bytes=Buffer.from(a.buffer,a.byteOffset,a.byteLength);
  streams.push(bytes);length+=bytes.length;
  if(length%2){streams.push(Buffer.alloc(1));length++}
  return at;
}
const coarse={};
for(const [name,p] of Object.entries(meshes)){
  const positions=new Float32Array(p.U*3);
  for(let i=0;i<positions.length;i++){
    const j=p.I[Math.floor(i/3)]*3+i%3;
    positions[i]=(p.P[j]+p.D[j]*.5)/16000;
  }
  const ratio=p.kind==='skin'?.16:p.kind==='hair'?.44:.3;
  const target=Math.floor(p.F*ratio)*3;
  const panel=p.kind==='dress'||p.kind==='skirt'||name==='coat';
  let triangles;
  if(p.kind==='skin'){
    // Keep a ring of vertices at the leg mask. A single simplified
    // triangle spanning the cut can poke through a skirt on a high step.
    const lock=new Uint8Array(p.U);
    for(let i=0;i<p.U;i++)lock[i]=Math.abs(positions[i*3+1]-.785)<.036?1:0;
    [triangles]=MeshoptSimplifier.simplifyWithAttributes(p.T,positions,3,positions,3,[0,0,0],lock,target,.02);
  }else if(panel||p.kind==='bottom'){
    // Flat fabric is cheap to collapse in the rest pose. Preserve the
    // folds at the centreline, hip and knee where it bends in motion.
    const bends=new Float32Array(p.U*3),lock=new Uint8Array(p.U);
    for(let i=0;i<positions.length;i+=3){
      const y=positions[i+1];
      bends[i]=Math.min(1,Math.abs(positions[i])/.103);
      bends[i+1]=Math.min(1,Math.max(0,(.972-y)*6));
      bends[i+2]=Math.min(1,Math.max(0,(.637-y)*3.9));
      if(Math.abs(y-.717)<.023||p.kind==='bottom'&&y<.138)lock[i/3]=1;
    }
    [triangles]=MeshoptSimplifier.simplifyWithAttributes(p.T,positions,3,bends,3,[.18,.18,.18],lock,target,.02);
  }else [triangles]=MeshoptSimplifier.simplify(p.T,positions,3,target,.02);
  coarse[name]=triangles;
  Object.assign(header.meshes[name],{L:append(triangles),LF:triangles.length/3});
}
const body=meshes.body,F=coarse.body.length/3;
const visible=new Uint16Array(body.N),covered=new Uint16Array(body.N);
for(const [name,p] of Object.entries(meshes)){
  if(!p.H)continue;
  visible.fill(0);covered.fill(0);
  for(let i=0;i<body.F;i++){
    const bins=p.H[i>>3]&(1<<(i&7))?covered:visible;
    for(let k=0;k<3;k++)bins[body.I[body.T[i*3+k]]]++;
  }
  const mask=new Uint8Array(Math.ceil(F/8));
  for(let i=0;i<F;i++){
    let votes=0,underWaist=true;
    for(let k=0;k<3;k++){
      const v=body.I[coarse.body[i*3+k]];
      if(covered[v]>visible[v])votes++;
      if(body.P[v*3+1]<.767*16000||body.P[v*3+1]>.93*16000||[6,7,11,12].includes(body.B[v*4]))underWaist=false;
    }
    if(votes>=2||underWaist&&['dress','skirt'].includes(p.kind))mask[i>>3]|=1<<(i&7);
  }
  header.meshes[name].LH=append(mask);
}
let json=JSON.stringify(header);
if(Buffer.byteLength(json)%2)json+=' ';
const size=Buffer.alloc(4);
size.writeUInt32LE(Buffer.byteLength(json));
const packed=gzipSync(Buffer.concat([size,Buffer.from(json),...streams]),{level:8});
await import('./people-textures.mjs');
writeFileSync('assets/people.bin.gz',packed);
console.log('Character pack',packed.length,'bytes. Body triangles',body.F,'→',F);
