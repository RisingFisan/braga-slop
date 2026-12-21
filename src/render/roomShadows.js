import * as T from 'three';
import {IndoorView} from './indoorView.js';

// A floor-local depth map provides soft shadows from overhead light, even
// where walls, a roof or another floor block the outdoor shadow cascades.
// Shear a vertical orthographic projection so its near plane stays below
// the ceiling everywhere, including at the edges of a large shopping floor.
const halfSpan=16,layer=4;
export function roomShadowUniforms(){
  return {
    roomDepth:{value:null},
    roomProjection:{value:new T.Matrix4()},
    roomStrength:{value:0}
  };
}

export const ROOM_SHADOW_GLSL=`
uniform highp sampler2DShadow roomDepth;
uniform mat4 roomProjection;
uniform float roomStrength;
float roomShadow(vec3 world,vec3 n){
  float facing=dot(n,vec3(.26,1.,.19));
  if(roomStrength<=0. || facing<=0.)return 1.;
  vec3 p=(roomProjection*vec4(world+n*(.064*(1.-n.y)),1.)).xyz*.5+.5;
  float edge=max(abs(p.x-.5),abs(p.y-.5));
  if(edge>=.5||p.z<=0.||p.z>=1.)return 1.;
  float fade=(1.-smoothstep(.36,.5,edge))*smoothstep(0.,.18,p.z);
  // Keep the footprint of a ceiling panel soft without washing out the
  // shadow immediately beneath a chair leg. Fade at the map boundary.
  float d=p.z-.012;
  vec2 stepUV=vec2(.064,.037)/${halfSpan*2}.;
  float lit=texture(roomDepth,vec3(p.xy,d))*.24;
  for(int i=0;i<4;i++){
    lit+=texture(roomDepth,vec3(p.xy+stepUV,d))*.12;
    lit+=texture(roomDepth,vec3(p.xy+stepUV.yx*2.,d))*.07;
    stepUV=vec2(-stepUV.y,stepUV.x);
  }
  return 1.-(1.-lit)*fade*roomStrength*smoothstep(0.,.51,facing);
}
`;

// Hotels and shops use a separate canvas-backed floor instead of a Batch.
export function roomFloorMaterial(material,uniforms){
  if(!uniforms?.roomDepth)return material;
  material.onBeforeCompile=shader=>{
    for(const key of ['roomDepth','roomProjection','roomStrength'])shader.uniforms[key]=uniforms[key];
    const header='varying vec3 roomPosition;\n';
    shader.vertexShader=header+shader.vertexShader.replace('#include <project_vertex>',`
      roomPosition=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`);
    shader.fragmentShader=header+ROOM_SHADOW_GLSL+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=roomShadow(roomPosition,vec3(0.,1.,0.));
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'room-floor-v1';
  return material;
}

export class RoomShadows{
  constructor(uniforms){
    this.uniforms=uniforms;
    const camera=this.camera=new T.OrthographicCamera(-halfSpan,halfSpan,halfSpan,-halfSpan,0,2.4);
    camera.rotation.x=-Math.PI/2;
    camera.layers.set(layer);
    camera.projectionMatrix.elements[8]=-.26/halfSpan;
    camera.projectionMatrix.elements[9]=.19/halfSpan;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    this.depth=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false});
    this.casters=[];
    this.view=new IndoorView();
  }
  reset(){
    this.target?.dispose();
    this.target=this.last=null;
    this.uniforms.roomDepth.value=null;
    this.uniforms.roomStrength.value=0;
  }
  update(game,scene,inside){
    const {renderer,visits,driver,city,data,t}=game,U=this.uniforms;
    U.roomStrength.value=0;
    if(!inside){this.last=null;return}
    const room=visits.active?visits.room:null,p=room?visits.player:driver.position;
    const y=room?0:game.w.floor(p.x,p.z,p.level);
    const dynamic=data.shadows&&!game.software;
    const size=dynamic?(data.shadowTier===2?1536:1024):512;
    if(this.target?.width!==size){
      this.reset();
      const depthTexture=new T.DepthTexture(size,size);
      depthTexture.compareFunction=T.LessEqualCompare;
      depthTexture.minFilter=depthTexture.magFilter=T.LinearFilter;
      this.target=new T.WebGLRenderTarget(size,size,{depthTexture});
      U.roomDepth.value=depthTexture;
    }
    // On low settings cache static contact shading. Keep moving actors out
    // of that map so they cannot leave silhouettes behind after walking.
    const last=this.last,actor=dynamic&&driver.walker.root.visible;
    U.roomStrength.value=dynamic?.54:.38;
    if(last&&last.scene===scene&&last.actor===actor&&Math.abs(last.y-y)<.125&&Math.abs(last.x-p.x)<3&&Math.abs(last.z-p.z)<3&&
       t-last.t<(dynamic?.066:1))return;
    const camera=this.camera;
    camera.position.set(Math.round(p.x),y+1.91,Math.round(p.z));
    camera.updateMatrixWorld();
    U.roomProjection.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const target=renderer.getRenderTarget(),override=scene.overrideMaterial,shadows=renderer.shadowMap.enabled;
    const casters=this.casters;
    const view=this.view;
    view.begin(camera);
    function include(mesh){
      if(!mesh.isMesh||mesh.material.transparent||mesh.isSkinnedMesh&&!dynamic||mesh.layers.isEnabled(layer))return;
      if(mesh.userData.roomCopies)view.select(mesh);
      mesh.layers.enable(layer);
      casters.push(mesh);
    }
    try{
      if(room)room.root.traverseVisible(include);
      else for(const site of city.sites)if(site.indoor)site.mesh?.traverseVisible(include);
      if(actor)driver.walker.root.traverseVisible(include);
      renderer.shadowMap.enabled=false;
      scene.overrideMaterial=this.depth;
      renderer.setRenderTarget(this.target);
      renderer.render(scene,camera);
      this.last={x:p.x,z:p.z,y,t,scene,actor};
    }finally{
      view.restore();
      for(const mesh of casters)mesh.layers.disable(layer);
      casters.length=0;
      scene.overrideMaterial=override;
      renderer.setRenderTarget(target);
      renderer.shadowMap.enabled=shadows;
    }
  }
}
