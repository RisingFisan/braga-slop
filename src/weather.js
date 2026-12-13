import * as T from 'three';
import {clamp,damp,rng,smoothstep} from './math.js';

export const WEATHER_ORDER=['clear','overcast','wet','rain','storm','auto'];
export const WEATHER_LABELS={
  clear:'Clear',
  overcast:'Overcast',
  wet:'After rain',
  rain:'Rain',
  storm:'Storm',
  auto:'Dynamic',
};

const PROFILES={
  clear:{cloudCover:0,wetness:0,rain:0,fogBoost:0,storm:0},
  overcast:{cloudCover:.82,wetness:.03,rain:0,fogBoost:.42,storm:0},
  wet:{cloudCover:.30,wetness:.92,rain:0,fogBoost:.14,storm:0},
  rain:{cloudCover:.90,wetness:.96,rain:.68,fogBoost:.62,storm:0},
  storm:{cloudCover:1,wetness:1,rain:1,fogBoost:.92,storm:1},
};

const MAX_DROPS=1400,LOW_DROPS=500;

function makeRainMesh(uniforms,low){
  const pos=new Float32Array(MAX_DROPS*4*3);
  const uv=new Float32Array(MAX_DROPS*4*2);
  const seed=new Float32Array(MAX_DROPS*4*4);
  const index=new Uint16Array(MAX_DROPS*6);
  const r=rng(94821);
  const corners=[[-1,-.5],[1,-.5],[1,.5],[-1,.5]];
  for(let i=0;i<MAX_DROPS;i++){
    const x=(r()-.5)*34,y=(r()-.5)*22,z=(r()-.5)*34;
    const s0=.7+r()*.6,s1=.7+r()*.6,s2=r(),s3=r()*6.283;
    const base=i*4;
    for(let c=0;c<4;c++){
      const v=base+c;
      pos[v*3]=x;pos[v*3+1]=y;pos[v*3+2]=z;
      uv[v*2]=corners[c][0];uv[v*2+1]=corners[c][1];
      seed[v*4]=s0;seed[v*4+1]=s1;seed[v*4+2]=s2;seed[v*4+3]=s3;
    }
    const ix=i*6;
    index[ix]=base;index[ix+1]=base+1;index[ix+2]=base+2;
    index[ix+3]=base;index[ix+4]=base+2;index[ix+5]=base+3;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  geo.setAttribute('seed',new T.BufferAttribute(seed,4));
  geo.setIndex(new T.BufferAttribute(index,1));
  geo.setDrawRange(0,(low?LOW_DROPS:MAX_DROPS)*6);

  const mat=new T.ShaderMaterial({
    uniforms:{
      gameTime:uniforms.gameTime,
      daylight:uniforms.daylight,
      amber:uniforms.amber,
      weather:uniforms.weather,
    },
    transparent:true,
    depthWrite:false,
    side:T.DoubleSide,
    toneMapped:true,
    vertexShader:[
      'uniform float gameTime; uniform vec4 weather;',
      'attribute vec4 seed;',
      'varying vec2 vQuad; varying float vAlpha;',
      'void main(){',
      '  vQuad = uv;',
      '  vec3 box = vec3(34.0, 22.0, 34.0);',
      '  float fallSpeed = (16.5 + seed.x * 5.0) * (0.85 + 0.35 * weather.z);',
      '  float windX = -0.14 - 0.16 * weather.z - 0.06 * sin(gameTime * 0.43 + seed.w);',
      '  float windZ = 0.06 + 0.06 * weather.z;',
      '  vec3 p = position + vec3(windX, -1.0, windZ) * (gameTime * fallSpeed);',
      '  vec3 rel = mod(p - cameraPosition + box * 0.5, box) - box * 0.5;',
      '  vec3 worldPos = cameraPosition + rel;',
      '  float camDist = length(rel);',
      '  vec3 fallDir = normalize(vec3(windX, -1.0, windZ));',
      '  vec3 toCam = (cameraPosition - worldPos) / max(camDist, 1e-4);',
      '  vec3 side = cross(fallDir, toCam);',
      '  float sLen = length(side);',
      '  vec3 right = sLen > 1e-4 ? side / sLen : vec3(1.0, 0.0, 0.0);',
      '  float w = (0.0052 + 0.0026 * seed.z) * clamp(camDist * 0.085, 0.65, 1.85);',
      '  float h = (0.48 + 0.36 * seed.y) * (0.78 + 0.42 * weather.z);',
      '  worldPos += right * (uv.x * w) + fallDir * (uv.y * h);',
      '  float edgeFade = 1.0 - smoothstep(10.0, 16.5, max(abs(rel.x), abs(rel.z)));',
      '  float nearFade = smoothstep(2.0, 4.8, camDist);',
      '  float topFade = 1.0 - smoothstep(6.0, 10.5, abs(rel.y));',
      '  vAlpha = nearFade * edgeFade * topFade * (0.55 + 0.45 * seed.z);',
      '  gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader:[
      'uniform float daylight; uniform float amber; uniform vec4 weather;',
      'varying vec2 vQuad; varying float vAlpha;',
      'void main(){',
      '  float shape = pow(max(0.0, 1.0 - abs(vQuad.x)), 1.4) * max(0.0, 1.0 - abs(vQuad.y * 2.0));',
      '  float alpha = shape * vAlpha * weather.z * 0.32;',
      '  if(alpha < 0.005) discard;',
      '  vec3 col = mix(vec3(0.24, 0.30, 0.40), vec3(0.84, 0.89, 0.95), daylight);',
      '  col = mix(col, vec3(0.95, 0.65, 0.45), amber * 0.45 * daylight);',
      '  col += vec3(0.65, 0.78, 1.0) * weather.w * 0.55;',
      '  gl_FragColor = vec4(col, alpha);',
      '  #include <tonemapping_fragment>',
      '  #include <colorspace_fragment>',
      '}',
    ].join('\n'),
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  mesh.renderOrder=85;
  mesh.visible=false;
  return mesh;
}

function autoSample(t){
  const u=((t%420)+420)%420/420;
  // Smooth cycle across clear -> overcast -> rain -> after-rain wet -> clear.
  const keys=[
    [0,PROFILES.clear],
    [.22,PROFILES.clear],
    [.36,PROFILES.overcast],
    [.54,PROFILES.rain],
    [.72,PROFILES.wet],
    [.90,PROFILES.clear],
    [1,PROFILES.clear],
  ];
  for(let i=0;i<keys.length-1;i++){
    const [t0,a]=keys[i],[t1,b]=keys[i+1];
    if(u<=t1){
      const s=smoothstep(t0,t1,u);
      return {
        cloudCover:a.cloudCover+(b.cloudCover-a.cloudCover)*s,
        wetness:a.wetness+(b.wetness-a.wetness)*s,
        rain:a.rain+(b.rain-a.rain)*s,
        fogBoost:a.fogBoost+(b.fogBoost-a.fogBoost)*s,
        storm:a.storm+(b.storm-a.storm)*s,
      };
    }
  }
  return PROFILES.clear;
}

export class Weather{
  constructor(scene,materials,software,low){
    this.materials=materials;
    this.software=!!software;
    this.low=!!low;
    this.mode='clear';
    this.cloudCover=0;
    this.wetness=0;
    this.rain=0;
    this.fogBoost=0;
    this.storm=0;
    this.lightning=0;
    this.rainMesh=software?null:makeRainMesh(materials.uniforms,low);
    if(this.rainMesh)scene.add(this.rainMesh);
  }
  setMode(mode,instant=false,t=0){
    this.mode=WEATHER_ORDER.includes(mode)?mode:'clear';
    if(instant){
      const p=this.mode==='auto'?autoSample(t):PROFILES[this.mode];
      this.cloudCover=p.cloudCover;
      this.wetness=p.wetness;
      this.rain=p.rain;
      this.fogBoost=p.fogBoost;
      this.storm=p.storm;
      this.lightning=0;
      this.sync(false);
    }
  }
  quality(low){
    this.low=!!low;
    if(this.rainMesh)this.rainMesh.geometry.setDrawRange(0,(low?LOW_DROPS:MAX_DROPS)*6);
  }
  sync(indoor){
    const u=this.materials?.uniforms;
    if(u?.weather)u.weather.value.set(this.cloudCover,this.wetness,this.rain,this.lightning);
    if(this.rainMesh)this.rainMesh.visible=!this.software&&!indoor&&this.rain>.02;
  }
  update(game,dt){
    const t=game.t||0;
    const target=this.mode==='auto'?autoSample(t):PROFILES[this.mode];
    const rate=1.6;
    this.cloudCover=damp(this.cloudCover,target.cloudCover,rate,dt);
    this.wetness=damp(this.wetness,target.wetness,rate,dt);
    this.rain=damp(this.rain,target.rain,rate,dt);
    this.fogBoost=damp(this.fogBoost,target.fogBoost,rate,dt);
    this.storm=damp(this.storm,target.storm,rate,dt);
    if(this.storm>.4&&t>=1){
      const cycle=t%12.7;
      const x1=(cycle-3.1)/.085,x2=(cycle-3.32)/.11;
      const p1=Math.exp(-x1*x1),p2=Math.exp(-x2*x2)*.78;
      this.lightning=clamp((p1+p2)*this.storm,0,1);
    }else{
      this.lightning=0;
    }
    this.sync(!!game.visits?.active);
  }
  dispose(){
    if(!this.rainMesh)return;
    this.rainMesh.removeFromParent();
    this.rainMesh.geometry.dispose();
    this.rainMesh.material.dispose();
    this.rainMesh=null;
  }
}
