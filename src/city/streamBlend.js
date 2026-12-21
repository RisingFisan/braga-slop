import {FrontSide} from 'three';
import {S,CELL_PHASE_GLSL} from '../render/surfaces.js';
import {disposeObject} from '../render/geometry.js';
import {clamp} from '../core/math.js';

// Even when the game cannot afford individual sills at this distance, a
// long street should still have windows. The marker is confined to blank
// opaque house walls. Tile roofs and custom landmark materials are untouched.
export function distantWalls(b,start,h){
  if(h.type===4||h.type===7||h.floors<1||h.height<2.8)return;
  const scale=h.floors/Math.max(1.48,h.height);
  for(let i=start;i<b.tex.length;i++){
    if(b.tex[i]||b.n[i*3+1]!==0)continue;
    const j=i*3;
    b.uv[i*2]=(b.p[j+2]*b.n[j]-b.p[j]*b.n[j+2])*.0026457;
    b.uv[i*2+1]=512+(b.p[j+1]-h.ground)*scale;
  }
}
// Ordinary houses are closed shells. Software rasterizers can omit the
// hidden side of every wall, provided hipped roof faces wind upwards.
// Preserve the undersides of fabric canopies and projecting flags.
export function closeShell(b){
  const indices=b.index;
  for(let i=0,n=indices.length;i<n;i+=3){
    const j=indices[i],tex=b.tex[j];
    if(tex===S.roof&&b.n[j*3+1]<0){
      [indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
    }else if(tex===S.flag||tex===S.canopy){
      indices.push(j,indices[i+2],indices[i+1]);
    }
  }
  for(let j=0;j<b.tex.length;j++)if(b.tex[j]===S.roof&&b.n[j*3+1]<0){
    for(let i=j*3;i<j*3+3;i++)b.n[i]*=-1;
  }
}
export const HANDOVER_STEPS=12;
export const handoverPoolKey=(k,mode)=>k+mode*HANDOVER_STEPS*4;
const steps=HANDOVER_STEPS;
function patchPhase(shader,phase){
  shader.uniforms.cellPhase={value:phase/steps};
  if(!shader.fragmentShader.includes('uniform float cellPhase;')){
    shader.fragmentShader='uniform float cellPhase;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',CELL_PHASE_GLSL);
  }
}
// Keep steady-state opaque materials free of `discard` (preserving hardware
// Early-Z/Hi-Z). Only clones used during an active handover inject `cellPhase`.
function phaseMaterial(base,phase){
  const mat=base.clone();
  base._trackCoverage?.(mat);
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+(base._hasPhase?'':'-phase');
  mat.onBeforeCompile=(shader,renderer)=>{base.onBeforeCompile(shader,renderer);patchPhase(shader,phase);};
  return mat;
}
function farMaterial(main,phase=0,front=false){
  const base=main?._far||main;
  const mat=base.clone();
  if(front){mat.side=FrontSide;mat.shadowSide=FrontSide;}
  mat.customProgramCacheKey=()=>base.customProgramCacheKey()+(phase?'-distant-phase':'-distant');
  mat.onBeforeCompile=(shader,renderer)=>{
    base.onBeforeCompile(shader,renderer);
    if(phase)patchPhase(shader,phase);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',[
      '#include <color_fragment>',
      'if(vLayer.z==0. && vLayer.y>500.){',
      '  vec2 grid=vLayer.xy-vec2(0.,512.);',
      '  vec2 d=abs(fract(grid)-.5);',
      '  vec2 aa=clamp(fwidth(grid)*.61,.045,.36);',
      '  vec2 pane=1.-smoothstep(vec2(.219,.249)-aa,vec2(.219,.249)+aa,d);',
      '  vec2 frameOuter=1.-smoothstep(vec2(.295,.325)-aa,vec2(.295,.325)+aa,d);',
      '  float shade=fract(dot(floor(grid),vec2(.427,.395)));',
      '  float floorMask=smoothstep(.04,.25,grid.y);',
      '  float win=pane.x*pane.y*floorMask;',
      '  float surround=max(0.,frameOuter.x*frameOuter.y-pane.x*pane.y)*floorMask;',
      '  float mullion=(1.-smoothstep(.022,.022+aa.x,d.x))*win;',
      '  float sillBand=(1.-smoothstep(.04,.04+aa.y,abs(fract(grid.y)-.18)))*frameOuter.x*floorMask;',
      '  float stringCourse=(1.-smoothstep(.032,.032+aa.y,abs(fract(grid.y+.5)-.5)))*smoothstep(.35,.85,grid.y);',
      '  float plinth=smoothstep(.95,.25,grid.y);',
      '  float glass=max(0.,win-mullion*.85);',
      '  diffuseColor.rgb*=mix(1.,1.12,surround*(1.-plinth*.5));',
      '  diffuseColor.rgb*=1.-sillBand*.18-stringCourse*.10-plinth*.16;',
      '  diffuseColor.rgb*=1.-glass*(.62+.22*shade);',
      '  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.84,.76),mullion*.45);',
      '  vec3 winSky=mix(vec3(.24,.44,.72),vec3(.95,.54,.28),amber);',
      '  totalEmissiveRadiance+=winSky*glass*(.11+.15*fract(shade*2.3))*daylight;',
      '  vec3 winGlow=mix(vec3(.92,.58,.24),vec3(1.,.78,.42),fract(shade*3.7));',
      '  totalEmissiveRadiance+=winGlow*glass*(1.-daylight)*step(.708,shade)*.58;',
      '}'
    ].join('\n'));
  };
  return mat;
}

// Both versions write opaque depth at complementary pixels. They can share
// one shader and a small pool of uniforms. No transparent sorting, double
// walls, overlay meshes along the ground, or per-frame geometry uploads.
export class Handover{
  constructor(scene,material){
    this.scene=scene;this.main=material;this.far=farMaterial(material);
    this.front=farMaterial(material,0,true);
    this.allowed=new Set([this.main,this.far,this.front]);
    const sp=material?._split;
    if(sp){
      for(const m of sp.mats)this.allowed.add(m);
      if(sp.front)for(const m of sp.front)this.allowed.add(m);
      this.far._split={fn:sp.fn,mats:[this.far,this.far,this.main]};
      this.front._split={fn:sp.fn,mats:[this.front,this.front,this.main]};
    }
    this.pool=new Map();
    this.arrayPool=new WeakMap();
    this.items=new Map();this.cost=0;
  }
  stepMaterial(base,k){
    let byStep=this.pool.get(base);
    if(!byStep){byStep=new Map();this.pool.set(base,byStep);}
    let mat=byStep.get(k);
    if(!mat){
      mat=base===this.far||base===this.front?farMaterial(this.main,k,base===this.front):phaseMaterial(base,k);
      byStep.set(k,mat);
    }
    return mat;
  }
  warmupMaterials(){
    const out=[];
    for(const m of this.allowed)out.push(m,this.stepMaterial(m,1));
    return out;
  }
  finish(m){
    const t=this.items.get(m);
    if(!t)return;
    this.items.delete(m);this.cost-=t.cost;
    m.material=t.material;
    delete m.userData.changing;
    if(t.retire)disposeObject(m);
    else if(t.out)m.visible=false;
    else this.onFinish?.(m);
  }
  paint(m,t){
    const k=clamp(Math.round(t.time*steps),1,steps-1)*(t.out?-1:1);
    const src=t.material;
    if(Array.isArray(src)){
      let byStep=this.arrayPool.get(src);
      if(!byStep){byStep=new Map();this.arrayPool.set(src,byStep);}
      let arr=byStep.get(k);
      if(!arr){arr=src.map(x=>this.stepMaterial(x,k));byStep.set(k,arr);}
      m.material=arr;
    }else m.material=this.stepMaterial(src,k);
  }
  tick(view,dt,snap,compact){
    this.view=view;
    this.enabled=!snap&&view.hasCamera&&view.speed>1&&dt<.111;
    this.limit=compact?31200:112000;
    const seconds=compact?.212:.258;
    let changed=false;
    for(const [m,t] of this.items){
      t.time+=dt/seconds;
      if(snap||t.time>=1||!m.parent||m.parent!==this.scene&&!m.parent.parent){
        changed|=t.out&&!t.retire;
        this.finish(m);
      }else this.paint(m,t);
    }
    return changed;
  }
  change(before,after,remove=true){
    if(!this.enabled||!before.length&&!after.length)return false;
    const moving=before.concat(after);
    let cost=0,seen=false;
    for(const m of moving){
      const ok=mat=>Array.isArray(mat)?mat.every(x=>this.allowed.has(x)):this.allowed.has(mat);
      if(this.items.has(m)||!ok(m.material))return false;
      const {center,radius}=m.geometry.boundingSphere;
      if(this.view.sees(center.x,center.y,center.z,radius))seen=true;
      cost+=m.geometry.index.count/3;
    }
    if(!seen||cost+this.cost>this.limit)return false;
    this.cost+=cost;
    for(let i=0;i<moving.length;i++){
      const m=moving[i],out=i<before.length;
      const t={out,material:m.material,cost:m.geometry.index.count/3,time:1/steps,retire:out&&remove};
      if(t.retire)this.scene.add(m);
      m.visible=true;m.userData.changing=true;
      this.paint(m,t);
      this.items.set(m,t);
    }
    return true;
  }
}

