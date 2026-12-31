import * as T from 'three';
import {Batch} from '../render/geometry.js';

// The instance lists are refreshed in world units. The camera, in contrast,
// can move or turn every frame. Reserve enough overlap for the chase camera
// and another streaming step before dropping a fully faded instance.
const high={tree:[360,420],detail:[95,130]};
const light={tree:[101,132],detail:[22,36]};
const compact={tree:[79,107],detail:[22,37]};
const overlap=23;
export function foliageRanges(low,software){
  return software?compact:low?light:high;
}
function fadeMaterial(main,prop=false){
  const base=(prop?main?._instanced:main?._foliage)||main;
  const mat=base.clone(),range={value:new T.Vector2()};
  base._trackCoverage?.(mat);
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-fade';
  mat.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer);
    shader.uniforms.leafDistances=range;
    shader.vertexShader='uniform vec2 leafDistances; varying float treeCoverage;\n'+
      shader.vertexShader.replace('#include <project_vertex>',[
        '#include <project_vertex>',
        'float dTree=distance(cameraPosition.xz,instanceMatrix[3].xz);',
        'treeCoverage=1.-smoothstep(leafDistances.x,leafDistances.y,dTree);',
        'if(treeCoverage<=0.)gl_Position=vec4(0.,0.,2.,1.);'
      ].join('\n'));
    shader.fragmentShader='varying float treeCoverage;\n'+
      shader.fragmentShader.replace('#include <clipping_planes_fragment>',[
        '#include <clipping_planes_fragment>',
        'if(treeCoverage<.999){',
        '  float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));',
        '  if(noise>=treeCoverage)discard;',
        '}'
      ].join('\n'));
  };
  return {mat,range:range.value};
}
export function foliageMaterials(main){
  const core=fadeMaterial(main),detail=fadeMaterial(main),grass=fadeMaterial(main,true);
  grass.range.set(9.5,14.8);
  return {
    core:core.mat,detail:detail.mat,grass:grass.mat,
    grassRange(extent){
      const end=Math.max(4,extent-9.2);
      grass.range.set(Math.max(2,end-5.2),end);
    },
    limits(low,software){
      const bands=foliageRanges(low,software);
      core.range.set(...bands.tree);detail.range.set(...bands.detail);
      return {radius:bands.tree[1]+overlap,near:bands.detail[1]+overlap};
    }
  };
}
export function treeInstance(fn){
  const b=new Batch(),d=new Batch();
  fn(b,d);b.cutaway();d.cutaway();
  const geo=b.build(),detail=d.build();
  // One matrix per tree in the flight obstacle index, representing the
  // full silhouette even when only the outer-distance model is required.
  geo.computeBoundingBox();detail.computeBoundingBox();
  geo.boundingBox.union(detail.boundingBox);
  return {geo,instances:[],mesh:null,detail:{geo:detail,instances:[],mesh:null}};
}
function syncMesh(scene,mesh,geo,mat,list,castShadow,fine){
  const n=list.length;
  if(!n){
    if(mesh){mesh.visible=false;mesh.count=0;}
    return mesh;
  }
  if(!mesh||mesh.instanceMatrix.count<n){
    if(mesh){scene.remove(mesh);mesh.dispose();}
    mesh=new T.InstancedMesh(geo,mat,Math.max(4,n*2));
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.receiveShadow=true;
    mesh.renderOrder=fine?1:0;
    mesh.matrixAutoUpdate=false;
    mesh.matrixWorldAutoUpdate=false;
    scene.add(mesh);
  }
  mesh.castShadow=castShadow;
  mesh.count=n;mesh.visible=true;
  for(let i=0;i<n;i++)mesh.setMatrixAt(i,list[i]);
  mesh.instanceMatrix.needsUpdate=true;
  mesh.computeBoundingSphere();
  return mesh;
}
function hideMesh(mesh){if(mesh){mesh.visible=false;mesh.count=0;}}
// Partition shadow-casting instances around the streaming centre so giant
// 300–550 m bounding spheres do not pull every distant tree or lamp into the
// 34 m near shadow cascade. Keeps `t.instances` intact for lights and flight.
export function uploadInstances(scene,t,material,fine=false,opts=null){
  const mat=material?._instanced||material;
  const cast=opts?.castShadow??!fine;
  const center=(cast||t.farGeo)&&opts?.center;
  const nearR=opts?.nearR||0,farR=opts?.farR||0;
  if(!center||!nearR){
    t.mesh=syncMesh(scene,t.mesh,t.geo,mat,t.instances,cast,fine);
    hideMesh(t.farMesh);
    if(t.quadMeshes)for(const q of t.quadMeshes)hideMesh(q);
    return;
  }
  const {x:cx,z:cz}=center,near2=nearR*nearR,far2=farR>nearR?farR*farR:near2;
  const near=[],far=[],quads=farR>nearR?[[],[],[],[]]:null;
  for(const matrix of t.instances){
    const e=matrix.elements,dx=e[12]-cx,dz=e[14]-cz,d2=dx*dx+dz*dz;
    if(d2<=near2)near.push(matrix);
    else if(quads&&d2<=far2)quads[(dx>=0?1:0)|(dz>=0?2:0)].push(matrix);
    else far.push(matrix);
  }
  t.mesh=syncMesh(scene,t.mesh,t.geo,mat,near,cast,fine);
  // The distant furniture templates use closed boxes, beams and capped
  // cylinders. Trees, grass and the mixed nearby props retain both sides.
  const farMat=t.farGeo&&material._propFront||mat;
  t.farMesh=syncMesh(scene,t.farMesh,t.farGeo||t.geo,farMat,far,false,fine);
  if(quads){
    const qm=t.quadMeshes??=[null,null,null,null];
    for(let i=0;i<4;i++)qm[i]=syncMesh(scene,qm[i],t.geo,mat,quads[i],true,fine);
  }else if(t.quadMeshes){
    for(const q of t.quadMeshes)hideMesh(q);
  }
}
