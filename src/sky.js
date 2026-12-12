import * as T from 'three';
import {TAU,clamp,smoothstep,mix,rng} from './math.js';

const skyVertex = [
  'varying vec3 dir;',
  'void main(){',
  ' dir=position;',
  ' vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);',
  ' gl_Position=p.xyww;',
  '}',
].join('\n');

const skyFragment = [
  'varying vec3 dir;',
  'uniform float daylight; uniform float gameTime; uniform float amber;',
  'uniform vec3 sunDirection;',
  'float hash(vec2 p){',
  ' vec3 p3=fract(vec3(p.xyx)*.1031);',
  ' p3+=dot(p3,p3.yzx+33.33);',
  ' return fract((p3.x+p3.y)*p3.z);',
  '}',
  'float noise(vec2 p){',
  ' vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);',
  ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);',
  '}',
  'float fbm(vec2 p){',
  ' mat2 rot=mat2(1.63,1.19,-1.19,1.63); float f=.5*noise(p);',
  ' p=rot*p; f+=.25*noise(p); p=rot*p;f+=.125*noise(p);',
  ' p=rot*p; f+=.0625*noise(p); p=rot*p; f+=.03125*noise(p); return f;',
  '}',
  'void main(){',
  ' vec3 ray=normalize(dir);float h=max(.0,ray.y);',
  ' vec3 horizon=mix(vec3(.86,.95,1.),vec3(1.,.72,.46),amber);',
  ' vec3 day=mix(horizon,vec3(.245,.625,.89),smoothstep(.0,.48,pow(h,.67)));',
  ' day=mix(day,vec3(.08,.38,.72),smoothstep(.18,1.,h));',
  ' vec3 night=mix(vec3(.17,.21,.35),vec3(.025,.056,.133),pow(h,.38));',
  ' vec3 sky=mix(night,day,daylight);',
  ' vec3 sun=normalize(sunDirection); float delta=max(dot(ray,sun),0.);',
  ' float moon=max(dot(ray,-sun),0.);',
  ' sky+=vec3(.9,.6,.34)*pow(delta,8.)*(.44*amber+.14);',
  ' sky+=vec3(.9,.8,.54)*(pow(delta,230.)*.48+smoothstep(.99968,.99987,delta));',
  ' sky+=vec3(.73,.83,.94)*(.12*pow(moon,80.)+.9*smoothstep(.9996,.99976,moon));',
  ' if(h>.012){',
  '   vec2 p=ray.xz/(h+.08)*2.25; p.x+=gameTime*.006;',
  '   float vapor=fbm(p+fbm(p*1.35)*.45);',
  '   float cloud=smoothstep(.50,.685,vapor)*smoothstep(.0,.17,h);',
  '   float glow=fbm(p*.84+vec2(.1,.2));',
  '   vec3 cotton=mix(vec3(.73,.83,.9),vec3(1.,1.,.99),clamp(glow*1.6-.13,0.,1.));',
  '   cotton=mix(cotton,vec3(1.,.77,.57),amber*.65);',
  '   sky=mix(sky,cotton*(.25+.75*daylight),cloud*.94);',
  '   vec2 co=ray.xz/(h+.01)*200.;',
  '   float star=step(.998,hash(floor(co)))*(1.-smoothstep(.08,.32,length(fract(co)-.5)));',
  '   sky+=star*(1.-daylight)*smoothstep(.1,.43,h);',
  ' }',
  ' gl_FragColor=vec4(sky,1.);',
  '}',
].join('\n');

export class Atmosphere {
  constructor(scene,renderer,material,low){
    this.scene=scene;
    scene.background=new T.Color(0xbde2ff);
    scene.fog=new T.FogExp2(0xc4e0fa,.00158);
    this.hemi=new T.HemisphereLight(0xfffcf4,0xe2c9b8,2);
    this.sun=new T.DirectionalLight(0xffedd6,2.50);
    this.rim=new T.DirectionalLight(0xc9e7ff,.45);
    this.rim.position.set(1,1,-1);
    scene.add(this.hemi,this.sun,this.sun.target,this.rim);
    this.sun.castShadow=true;
    const sh=this.sun.shadow;
    sh.autoUpdate=!low;sh.needsUpdate=true;
    const side=low?1024:2048;
    sh.mapSize.set(side,side);
    Object.assign(sh.camera,{left:-40,right:40,top:40,bottom:-40,near:.5,far:215});
    sh.camera.updateProjectionMatrix();
    sh.bias=-.00016;sh.normalBias=.026;sh.radius=1.6;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    this.uniforms={...material.uniforms,sunDirection:{value:new T.Vector3(-.6,.64,.4)},amber:{value:0}};
    this.sky=new T.Mesh(new T.SphereGeometry(5540,34,16),new T.ShaderMaterial({
      vertexShader:skyVertex,
      fragmentShader:material.software?skyFragment
        .replace('fbm(p+fbm(p*1.35)*.45)','noise(p)*.75+.25*noise(p*2.15)')
        .replace('fbm(p*.84+vec2(.1,.2))','vapor'):skyFragment,
      depthWrite:false,depthTest:true,
      uniforms:this.uniforms,side:T.BackSide,
    }));
    this.sky.frustumCulled=false;
    this.sky.renderOrder=90;
    scene.add(this.sky);
    this.tmp=new T.Color();
    this.tempSun=new T.Vector3();
  }
  quality(low){
    const sh=this.sun.shadow,res=low?1024:2048;
    sh.autoUpdate=!low;this.shadowAt=null;
    if(sh.mapSize.x===res)return;
    sh.mapSize.set(res,res);
    sh.map?.dispose();sh.map=null;sh.needsUpdate=true;
  }
  update(camera,player,minutes,t){
    const phi=(minutes/60-6)/24*TAU;
    const sunH=Math.sin(phi)*.81+.084;
    const day=smoothstep(-.19,.23,sunH);
    const amber=smoothstep(-.25,.04,sunH)*(1-smoothstep(.1,.61,sunH));
    this.daylight=day;
    this.sky.position.copy(camera.position);
    this.uniforms.gameTime.value=t;
    this.uniforms.daylight.value=day;
    this.uniforms.amber.value=amber;
    this.uniforms.sunDirection.value.set(Math.cos(phi),sunH,Math.sin(phi)*.51+.23).normalize();
    const dir=this.tempSun.copy(this.uniforms.sunDirection.value);
    dir.y=Math.max(.33,dir.y);
    dir.normalize();
    const color=this.tmp;
    this.hemi.color.set(0x99b5f9).lerp(color.set(0xdcecff),day);
    this.hemi.groundColor.set(0x8c7c97).lerp(color.set(0xffdbbd),day);
    this.hemi.intensity=mix(1.06,1.89,day);
    this.sun.intensity=2.83*smoothstep(-.06,.40,sunH);
    this.sun.color.set(0xffeed4).lerp(color.set(0xffaf68),amber);
    this.rim.intensity=.22+.12*day;
    this.scene.fog.color.set(0x253252).lerp(color.set(0xc5deed),day).lerp(color.set(0xffc7a2),amber*.7);
    this.scene.fog.density=mix(.00126,.000255,smoothstep(26,107,player.y))*(1+.275*(1-day));
    const sh=this.sun.shadow;
    // In the lighter preset the baked contact shadows and moving actor
    // shadows are combined with a less frequent sun shadow pass.
    if(!sh.autoUpdate){
      const last=this.shadowAt;
      if(!last||Math.abs(last.m-minutes)>1||Math.hypot(last.x-player.x,last.z-player.z)>1.87||t-last.t>.187){
        sh.needsUpdate=true;
        this.shadowAt={x:player.x,z:player.z,m:minutes,t};
      }
    }
    const step=80/sh.mapSize.x;
    const target=this.sun.target.position;
    target.set(Math.round(player.x/step)*step,Math.round((player.y+3)/step)*step,Math.round(player.z/step)*step);
    this.sun.position.copy(target).addScaledVector(dir,108);
  }
}
