import * as T from 'three';
import {Batch} from '../render/geometry.js';

// The instance lists are refreshed in world units. The camera, in contrast,
// can move or turn every frame. Reserve enough overlap for the chase camera
// and another streaming step before dropping a fully faded instance.
const high={tree:[360,420],detail:[95,130]};
const light={tree:[128,167],detail:[32,51]};
const compact={tree:[79,107],detail:[22,37]};
const overlap=23;
export function foliageRanges(low,software){
  return software?compact:low?light:high;
}
function fadeMaterial(main){
  const base=main?._foliage||main;
  const mat=base.clone(),range={value:new T.Vector2()};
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
  const core=fadeMaterial(main),detail=fadeMaterial(main);
  return {
    core:core.mat,detail:detail.mat,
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
export function uploadInstances(scene,t,material,fine=false){
  const n=t.instances.length;
  let m=t.mesh;
  if(!n){
    if(m){m.visible=false;m.count=0}
    return;
  }
  if(!m||m.instanceMatrix.count<n){
    if(m){scene.remove(m);m.dispose()}
    t.mesh=m=new T.InstancedMesh(t.geo,material?._instanced||material,Math.max(4,n*2));
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // The core casts the silhouette. Fine sprays receive shade but never
    // cast the rectangular boundaries of their masks onto the pavement.
    m.castShadow=!fine;m.receiveShadow=true;
    m.renderOrder=fine?1:0;
    scene.add(m);
  }
  m.count=n;m.visible=true;
  for(let i=0;i<n;i++)m.setMatrixAt(i,t.instances[i]);
  m.instanceMatrix.needsUpdate=true;
  m.computeBoundingSphere();
}
