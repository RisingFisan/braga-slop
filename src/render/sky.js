import * as T from 'three';
import {TAU,clamp,smoothstep,mix} from '../core/math.js';
import {SKY_COLOR_GLSL,noiseGLSL} from './surfaces.js';

const skyVertex = [
  'varying vec3 dir;',
  'void main(){',
  ' dir=position;',
  ' vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);',
  ' gl_Position=p.xyww;',
  '}',
].join('\n');

const skyFrag=software=>[
  'varying vec3 dir;',
  'uniform float daylight; uniform float gameTime; uniform float amber;',
  'uniform vec3 sunDirection; uniform vec4 weather; uniform float cloudDetail; uniform float economy;',
  SKY_COLOR_GLSL,
  noiseGLSL('s'),
  'float hash(vec2 p){ return sHash(p); }',
  'float noise(vec2 p){ return sNoise(p); }',
  'float fbm2(vec2 p){',
  ' mat2 rot=mat2(1.63,1.19,-1.19,1.63);',
  ' return .67*noise(p)+.33*noise(rot*p);',
  '}',
  'float fbm(vec2 p){',
  ' mat2 rot=mat2(1.63,1.19,-1.19,1.63); float f=.5*noise(p);',
  ' p=rot*p; f+=.25*noise(p); p=rot*p; f+=.125*noise(p);',
  ' p=rot*p; f+=.0625*noise(p); return f;',
  '}',
  'void main(){',
  ' vec3 ray=normalize(dir); float h=max(.0,ray.y);',
  ' vec3 sun=normalize(sunDirection);',
  ' vec3 sky=skyEval(vec3(ray.x,h,ray.z),sun,daylight,amber);',
  ' float cover=weather.x, lightning=weather.w;',
  ' vec3 overTint=mix(vec3(.025,.030,.044),mix(vec3(.42,.47,.54),vec3(.48,.36,.34),amber*.6),daylight);',
  ' sky=mix(sky,overTint,cover*.78);',
  ' float delta=max(dot(ray,sun),0.);',
  ' float moon=max(dot(ray,-sun),0.);',
  // Warm city horizon glow at night, Belt-of-Venus anti-solar glow, and HDR sun + cratered moon discs
  ' sky+=vec3(.048,.032,.018)*(1.-daylight)*exp(-h*10.)*(1.-cover*.65);',
  ' float antiSun=max(-dot(normalize(ray.xz+vec2(1e-5)),normalize(sun.xz+vec2(1e-5))),0.);',
  ' sky+=vec3(.42,.20,.34)*pow(antiSun,2.)*exp(-h*8.5)*amber*.55*daylight*(1.-cover*.85);',
  ' float sunMask=smoothstep(.99968,.99987,delta);',
  ' vec3 sunDisk=mix(vec3(6.8,5.4,3.6),vec3(6.2,2.2,.65),amber);',
  ' sky+=sunDisk*sunMask*smoothstep(-.05,.04,sun.y)*(1.-cover*.92);',
  ' float moonMask=smoothstep(.99962,.99976,moon);',
  ' float maria=.76+.24*noise(ray.xz*95.+ray.y*70.);',
  ' sky+=vec3(.45,.56,.75)*(.08*pow(moon,80.)+1.65*moonMask*maria)*(1.-daylight*.85)*(1.-cover*.92);',
  ' if(h>.012){',
  // Twinkling multi-layer starfield + subtle Milky Way at night
  '   if(daylight<.35 && cover<.88){',
  '     vec2 co=ray.xz/(h+.14)*165.;',
  '     float r1=hash(floor(co));',
  '     float star=step(.9972,r1)*(1.-smoothstep(.05,.26,length(fract(co)-.5)));',
  '     float twinkle=.65+.35*sin(gameTime*(1.8+r1*4.)+r1*62.8);',
  '     vec3 starCol=mix(vec3(1.,.86,.72),vec3(.75,.88,1.),fract(r1*31.7));',
  '     float band=exp(-pow((ray.x*.6-ray.z*.8+.18),2.)*7.)*fbm(ray.xz*3.2+1.7);',
  '     sky+=(starCol*star*twinkle*1.65+vec3(.018,.024,.045)*band)*smoothstep(.35,.05,daylight)*smoothstep(.06,.38,h)*(1.-cover*.92);',
  '   }',
  '   float tShell=sqrt(6371.*6371.*h*h+2.*6371.*2.6+6.76)-6371.*h;',
  '   vec2 p=ray.xz*(tShell*.55); p+=vec2(gameTime*.0055,-gameTime*.0018);',
  '   float cLo=mix(.569,.14,cover), cHi=mix(.792,.40,cover);',
  ...(software?[
    '   float vapor=noise(p)*.72+.28*noise(p*2.15);',
    '   float cloud=smoothstep(cLo,cHi,vapor)*smoothstep(.012,.14,h);',
    '   float lit=.55+.45*vapor;',
  ]:[
    '   float cloud,lit,powder=1.,cirrus=0.;',
    '   if(economy>.5){',
    '     float v=.86*fbm2(p)+.14*noise(p*5.7);',
    '     cloud=smoothstep(cLo-.012,cHi+.03,v)*smoothstep(.012,.14,h);lit=.48+.35*v+.12*noise(p*3.+sun.xz*.16);',
    '   }else{',
    '   vec2 warp=vec2(fbm2(p*.85),fbm2(p*.85+vec2(5.2,1.3)));',
    '   float base=fbm(p+warp*.44);',
    '   float billow=1.-abs(noise(p*5.8+warp*1.1)*2.-1.);',
    '   float fineEdge=noise(p*11.5-warp*.8)*0.047;',
    '   if(cloudDetail>.5)fineEdge+=(fbm2(p*21.6+warp*3.1)-.5)*.084;',
    '   float vapor=base+(billow*.105+fineEdge)*smoothstep(.30,.66,base);',
    // Accumulate optical thickness through several wind-sheared cloud layers.
    '   cloud=smoothstep(cLo,cHi,vapor)*smoothstep(.010,.13,h);',
    '   if(cloudDetail>.5 && vapor>cLo-.115){',
    '     float extinction=0.,transmission=1.,scattered=0.;',
    '     for(int i=0;i<5;i++){',
    '       float height=float(i)*.25;',
    '       vec2 q=p*(.94+.12*height)+warp*.42+vec2(.17,-.09)*height;',
    '       float density=fbm(q)+.085*noise(q*8.)-.24*pow(abs(height-.5)*2.,2.);',
    '       float mass=smoothstep(cLo-.06,cHi,density);',
    '       float shadow=smoothstep(cLo-.08,cHi,fbm2(q+sun.xz*(.09+.18*height)));',
    '       float opacity=1.-exp(-.88*mass);',
    '       scattered+=transmission*opacity*exp(-shadow*(1.15-.79*height));',
    '       transmission*=1.-opacity; extinction+=mass;',
    '     }',
    '     powder=mix(1.,.51+.65*scattered/max(.001,1.-transmission),smoothstep(.1,1.3,extinction));',
    '     cloud=mix(cloud,1.-transmission,.65*smoothstep(cLo-.115,cLo+.018,vapor))*smoothstep(.015,.16,h);',
    '   }',
    '   lit=.72;',
    '   if(cloud>.01){',
    '     float s1=fbm2(p+warp*.38+sun.xz*.12);',
    '     float s2=fbm2(p+warp*.36+sun.xz*.30);',
    '     float optical=(s1*.62+s2*.38)-vapor;',
    '     float thickness=smoothstep(.43,.88,vapor);',
    '     optical+=.085*thickness-.042*(1.-thickness)*pow(delta,4.);',
    '     lit=clamp(.55-optical*3.8,0.08,1.);',
    '     powder*=mix(0.76,1.16,smoothstep(.15,.72,1.-cloud*.55));',
    '   }',
    '   vec2 cp=mat2(.82,-.57,.57,.82)*p*vec2(.52,1.42)+warp*.48;',
    '   cirrus=cloud<.95?smoothstep(.59,.85,fbm2(cp+vec2(3.1,gameTime*.002)))*smoothstep(.08,.35,h)*.22:0.;',
    '   }',
  ]),
  '   vec3 dayTop=vec3(1.12,1.10,1.06), dayBase=vec3(.43,.50,.61);',
  '   vec3 goldTop=vec3(1.78,.80,.30), goldBase=vec3(.44,.25,.38);',
  '   vec3 cTop=mix(dayTop,goldTop,amber*.88);',
  '   vec3 cBase=mix(dayBase,goldBase,amber*.85);',
  '   cTop=mix(cTop,vec3(.50,.54,.60),cover*.65);',
  '   cBase=mix(cBase,vec3(.13,.16,.22),cover*.65);',
  ...(software?[
    '   vec3 cotton=mix(cBase,cTop,lit);',
  ]:[
    '   vec3 cotton=mix(cBase,cTop,lit)*powder;',
  ]),
  '   float hg=0.22/pow(max(0.08,1.52-1.44*delta),1.5);',
  '   cotton+=mix(vec3(.65,.58,.46),vec3(1.18,.54,.20),amber)*(hg*.14+pow(delta,10.)*.36+pow(delta,44.)*.52)*(1.-cloud*.52)*(1.-cover*.82);',
  '   cotton+=vec3(1.05,.42,.18)*amber*smoothstep(.05,.45,cloud)*(1.-lit*.65)*.28*(1.-cover*.7);',
  '   vec3 nightCloud=mix(vec3(.011,.017,.034),vec3(.052,.068,.115),lit);',
  '   nightCloud=mix(nightCloud,vec3(.020,.027,.040),cover*.55);',
  '   vec3 finalCloud=mix(nightCloud,cotton,daylight);',
  ...(software?[]:[
    '   sky=mix(sky,mix(vec3(.03,.04,.07),mix(vec3(.95,.96,1.),vec3(1.12,.72,.45),amber),daylight),cirrus*(1.-cloud));',
  ]),
  '   sky=mix(sky,finalCloud,cloud*.94);',
  '   sky+=vec3(.75,.85,1.)*lightning*(.35+.65*cloud);',
  ' }',
  ' gl_FragColor=vec4(sky,1.);',
  ' #include <tonemapping_fragment>',
  ' #include <colorspace_fragment>',
  '}',
].join('\n');

// Invalidate the near shadow cascade immediately on noticeable movement,
// camera turn or sun progression, and keep a smooth cadence floor (~36 Hz on
// ground high/ultra) so moving pedestrians and cars cast fluid shadows without
// re-rendering a 1M-triangle depth pass 200+ times per second at uncapped FPS.
export function shouldUpdateNearShadow(last,{x,z,fx,fz,minutes,t,low,flight,air=0}){
  if(!last)return true;
  const move=low?1.87:flight?mix(3.2,8.5,air):.45;
  const period=low?.187:flight?.038:.028;
  const sunStep=low?1:flight?.5:.25;
  if(Math.abs(last.m-minutes)>sunStep)return true;
  if(Math.hypot(last.x-x,last.z-z)>move)return true;
  if(!low&&!flight&&Math.abs((last.fx??fx)-fx)+Math.abs((last.fz??fz)-fz)>.08)return true;
  return t-last.t>=period;
}

export class Atmosphere {
  constructor(scene,renderer,material,low){
    this.scene=scene;
    scene.background=new T.Color(0x8bbde8);
    scene.fog=new T.FogExp2(0xbccfe6,.00105);
    this.low=!!low;
    this.hemi=new T.HemisphereLight(0xbcd1e6,0xd3c2ab,1.15);
    this.sun=new T.DirectionalLight(0xfff3de,3.35);
    this.sunFar=new T.DirectionalLight(0x000000,0);
    this.rim=new T.DirectionalLight(0x9ecaff,.36);
    this.rim.position.set(1,.55,-1);
    scene.add(this.hemi,this.sun,this.sun.target,this.sunFar,this.sunFar.target,this.rim);
    this.maxTex=renderer.capabilities?.maxTextureSize||2048;
    this.software=!!material.software;
    this.renderer=renderer;
    this.sun.castShadow=true;
    const csm=!this.low&&!this.software;
    this.sunFar.castShadow=csm;
    const sh=this.sun.shadow;
    sh.autoUpdate=false;sh.needsUpdate=true;
    const side=low?1024:(!this.software&&this.maxTex>=2048?2048:1024);
    sh.mapSize.set(side,side);
    this.shadowExtent=csm?34:54;
    Object.assign(sh.camera,{left:-this.shadowExtent,right:this.shadowExtent,top:this.shadowExtent,bottom:-this.shadowExtent,near:.5,far:csm?200:245});
    sh.camera.updateProjectionMatrix();
    sh.bias=csm?-.00018:-.00020;sh.normalBias=csm?.018:.022;sh.radius=csm?2.2:2.4;
    const shFar=this.sunFar.shadow;
    shFar.autoUpdate=false;shFar.needsUpdate=csm;
    const farSide=!this.software&&this.maxTex>=2048?1536:1024;
    shFar.mapSize.set(farSide,farSide);
    this.farShadowExtent=155;
    Object.assign(shFar.camera,{left:-155,right:155,top:155,bottom:-155,near:.5,far:400});
    shFar.camera.updateProjectionMatrix();
    shFar.bias=-.00055;shFar.normalBias=.11;shFar.radius=2.4;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    this.uniforms=material.uniforms;
    this.uniforms.cloudDetail={value:0};
    this.sky=new T.Mesh(new T.SphereGeometry(7600,34,16),new T.ShaderMaterial({
      vertexShader:skyVertex,
      fragmentShader:skyFrag(material.software),
      depthWrite:false,depthTest:true,toneMapped:true,
      uniforms:this.uniforms,side:T.BackSide,
    }));
    this.sky.frustumCulled=false;
    this.sky.renderOrder=90;
    scene.add(this.sky);
    this.tmp=new T.Color();
    this.tempSun=new T.Vector3();
    this.tempFwd=new T.Vector3();
    this.tempRight=new T.Vector3();
    this.tempUp=new T.Vector3();
    this.tempFocus=new T.Vector3();
    this.worldUp=new T.Vector3(0,1,0);
  }
  setShadows(on){
    const enabled=!!on&&!this.software;
    this.sun.castShadow=enabled;
    this.sunFar.castShadow=enabled&&!this.low;
    this.renderer.shadowMap.enabled=enabled;
    if(!enabled){
      for(const light of [this.sun,this.sunFar]){
        light.shadow.map?.dispose();light.shadow.map=null;
      }
    }
    this.shadowAt=null;this.farShadowAt=null;
    if(enabled){
      this.sun.shadow.needsUpdate=true;
      if(this.sunFar.castShadow)this.sunFar.shadow.needsUpdate=true;
      this.renderer.shadowMap.needsUpdate=true;
    }
  }
  quality(low,fine=false){
    this.low=!!low;
    const sh=this.sun.shadow,res=fine&&this.maxTex>=2560?2560:low?1024:(!this.software&&this.maxTex>=2048?2048:1024);
    sh.autoUpdate=false;this.shadowAt=null;this.farShadowAt=null;
    const csm=!low&&!this.software&&this.renderer.shadowMap.enabled;
    if(this.sunFar.castShadow!==csm){
      this.sunFar.castShadow=csm;
      if(!csm){this.sunFar.shadow.map?.dispose();this.sunFar.shadow.map=null;}
    }
    const shFar=this.sunFar.shadow,farRes=!this.software&&this.maxTex>=2048?1536:1024;
    if(shFar.mapSize.x!==farRes){
      shFar.mapSize.set(farRes,farRes);
      shFar.map?.dispose();shFar.map=null;
    }
    if(csm)shFar.needsUpdate=true;
    if(sh.mapSize.x===res)return;
    sh.mapSize.set(res,res);
    sh.map?.dispose();sh.map=null;sh.needsUpdate=true;
  }
  update(camera,player,minutes,t,weather=null){
    const phi=(minutes/60-6)/24*TAU;
    const sunH=Math.sin(phi)*.81+.084;
    const day=smoothstep(-.16,.16,sunH);
    const amber=smoothstep(-.18,.03,sunH)*(1-smoothstep(.08,.50,sunH));
    const cover=weather?.cloudCover??0,fogBoost=weather?.fogBoost??0,lightning=weather?.lightning??0;
    this.daylight=day;
    this.sky.position.copy(camera.position);
    this.uniforms.gameTime.value=t;
    this.uniforms.daylight.value=day;
    this.uniforms.amber.value=amber;
    this.uniforms.sunDirection.value.set(Math.cos(phi),sunH,Math.sin(phi)*.51+.23).normalize();
    const dir=this.tempSun.copy(this.uniforms.sunDirection.value);
    const sunFactor=smoothstep(-.08,.15,sunH);
    const moonFactor=1-smoothstep(-.11,-.07,sunH);
    const color=this.tmp;
    if(sunH<=-.07){
      dir.negate();
      dir.y=Math.max(.36,dir.y);
      dir.normalize();
      this.sun.intensity=.42*moonFactor*(1-cover*.55)+lightning*1.4;
      this.sun.color.setHex(0x6890dc).lerp(color.setHex(0xc8dcff),lightning*.75);
    }else{
      dir.y=Math.max(.33,dir.y);
      dir.normalize();
      this.sun.intensity=3.08*sunFactor*(1-cover*.84)+lightning*1.8;
      this.sun.color.setHex(0xfff3de).lerp(color.setHex(0xff9842),amber).lerp(color.setHex(0xd4dde6),cover*.48);
    }
    this.hemi.color.setHex(0x1b2b52).lerp(color.setHex(0xbcd1e6),day).lerp(color.setHex(0x788ac8),amber*.65).lerp(color.setHex(0x7e8d9e),cover*.58*day);
    this.hemi.groundColor.setHex(0x201a22).lerp(color.setHex(0xd3c2ab),day).lerp(color.setHex(0xd48252),amber*.7).lerp(color.setHex(0x666d74),cover*.52*day);
    this.hemi.intensity=mix(.38,1.80,day)*(1-cover*.12)+lightning*.9;
    this.rim.position.set(-dir.x,.55,-dir.z).normalize();
    this.rim.color.setHex(0x3a5688).lerp(color.setHex(0x9ecaff),day).lerp(color.setHex(0xc68ab6),amber*.7).lerp(color.setHex(0x8896a6),cover*.5*day);
    this.rim.intensity=mix(.12,.36,day)*(1-cover*.45);
    this.scene.fog.color.setHex(0x22293e).lerp(color.setHex(0xbccfe6),day).lerp(color.setHex(0xf2a46f),amber*.65).lerp(color.setHex(0x7e8a96),cover*.65*day);
    this.scene.fog.density=mix(.00105,.00024,smoothstep(26,107,player.y))*(1+.22*(1-day))*(1+fogBoost*.72);
    const agl=player.agl||0;
    const csm=this.sunFar.castShadow;
    const air=smoothstep(14,115,agl);
    const flightCache=csm&&agl>24;
    const sh=this.sun.shadow;
    camera.getWorldDirection(this.tempFwd);
    this.tempFwd.y=0;
    const fLen=this.tempFwd.length();
    if(fLen>1e-4)this.tempFwd.multiplyScalar(1/fLen);
    else this.tempFwd.set(0,0,-1);
    if(flightCache!==!!this.flightShadow){
      this.flightShadow=flightCache;
      this.shadowAt=null;
      sh.needsUpdate=true;
    }
    let updateNear=sh.autoUpdate;
    if(!sh.autoUpdate){
      if(shouldUpdateNearShadow(this.shadowAt,{
        x:player.x,z:player.z,fx:this.tempFwd.x,fz:this.tempFwd.z,
        minutes,t,low:this.low,flight:flightCache,air
      })){
        sh.needsUpdate=true;
        this.shadowAt={x:player.x,z:player.z,fx:this.tempFwd.x,fz:this.tempFwd.z,m:minutes,t};
        updateNear=true;
      }
    }
    const extent=csm?mix(34,100,air):mix(54,155,air);
    if(Math.abs(extent-this.shadowExtent)>.75){
      this.shadowExtent=extent;
      Object.assign(sh.camera,{left:-extent,right:extent,top:extent,bottom:-extent,far:csm?mix(200,350,air):mix(245,420,air)});
      sh.camera.updateProjectionMatrix();
      sh.needsUpdate=true;
      updateNear=true;
    }
    sh.bias=csm?mix(-.00018,-.00034,air):mix(-.00020,-.00044,air);
    sh.normalBias=csm?mix(.018,.055,air):mix(.022,.085,air);
    this.tempRight.crossVectors(this.worldUp,dir).normalize();
    this.tempUp.crossVectors(dir,this.tempRight);
    if(updateNear){
      const ahead=csm?mix(13,22,air):mix(18,28,air);
      this.tempFocus.set(player.x+this.tempFwd.x*ahead,player.y+3,player.z+this.tempFwd.z*ahead);
      const step=(this.shadowExtent*2)/sh.mapSize.x;
      const tx=Math.round(this.tempRight.dot(this.tempFocus)/step)*step;
      const ty=Math.round(this.tempUp.dot(this.tempFocus)/step)*step;
      const tz=dir.dot(this.tempFocus);
      this.sun.target.position.set(0,0,0)
        .addScaledVector(this.tempRight,tx)
        .addScaledVector(this.tempUp,ty)
        .addScaledVector(dir,tz);
      this.sun.position.copy(this.sun.target.position).addScaledVector(dir,csm?mix(110,175,air):mix(128,215,air));
    }
    if(csm){
      const shFar=this.sunFar.shadow;
      const farExtent=mix(155,285,air);
      if(Math.abs(farExtent-this.farShadowExtent)>2.5){
        this.farShadowExtent=farExtent;
        Object.assign(shFar.camera,{left:-farExtent,right:farExtent,top:farExtent,bottom:-farExtent,far:mix(400,540,air)});
        shFar.camera.updateProjectionMatrix();
      }
      shFar.bias=mix(-.00055,-.0009,air);
      shFar.normalBias=mix(.11,.18,air);
      const farAhead=mix(52,78,air);
      const fx=player.x+this.tempFwd.x*farAhead,fz=player.z+this.tempFwd.z*farAhead;
      const fLast=this.farShadowAt;
      const farMove=mix(12,28,air),farPeriod=mix(.55,.95,air);
      if(!fLast||Math.hypot(fLast.x-fx,fLast.z-fz)>farMove||Math.abs(fLast.m-minutes)>.6||Math.abs(fLast.e-farExtent)>3||t-fLast.t>farPeriod){
        this.tempFocus.set(fx,player.y+3,fz);
        const stepF=(this.farShadowExtent*2)/shFar.mapSize.x;
        const ftx=Math.round(this.tempRight.dot(this.tempFocus)/stepF)*stepF;
        const fty=Math.round(this.tempUp.dot(this.tempFocus)/stepF)*stepF;
        const ftz=dir.dot(this.tempFocus);
        this.sunFar.target.position.set(0,0,0)
          .addScaledVector(this.tempRight,ftx)
          .addScaledVector(this.tempUp,fty)
          .addScaledVector(dir,ftz);
        this.sunFar.position.copy(this.sunFar.target.position).addScaledVector(dir,mix(220,290,air));
        shFar.needsUpdate=true;
        this.farShadowAt={x:fx,z:fz,m:minutes,e:farExtent,t};
      }
    }
  }
}
