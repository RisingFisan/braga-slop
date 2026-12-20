import * as T from 'three';
import {Batch} from '../render/geometry.js';
import {LAMP_GRID_GLSL,outdoorLights} from '../render/lampGrid.js';
import {TAU} from '../core/math.js';

// Distant pedestrians stay simulated by the same walker object, while their
// articulated skeleton and shadow pause beyond the proxy distance. Four shared
// instanced silhouettes (separates/skirt x compact/long hair) pack each
// walker's exact 24-bit dyes, cut flags, optional backpack, stride animation
// and horizon dither fade into three vec4 instance attributes (11 vertex
// attribute slots total, safely inside WebGL2's 16-slot floor).
const sides=[-1,1];
const dummy=new T.Object3D();
const LONG_CUTS=new Set([1,4,5,7,8,9,11,12]);
const VARIANTS=[
  {dress:false,longHair:false},
  {dress:false,longHair:true},
  {dress:true,longHair:false},
  {dress:true,longHair:true},
];
const FRAME_WIDTH=[1,.93,1.07];

// Part IDs packed in limb.w:
// 0 skin, 1 upper cloth/dress, 2 lower sleeve, 3 pelvis/thigh/skirt,
// 4 lower leg, 5 hair/hat, 6 shoe, 7 contact shadow, 8 optional backpack, 9 upper arm.
function buildSilhouette({dress,longHair}){
  const b=new Batch();
  const limbs=[];
  const mark=(fn,part,pivotY=0,side=0,kind=0)=>{
    const start=b.tex.length;
    fn();
    for(let i=start;i<b.tex.length;i++)limbs.push(pivotY,side,kind,part);
  };
  const W=0xffffff,M=0xebebeb,D=0xd4d4d4;
  // Soft contact shadow ellipse at foot level.
  mark(()=>b.ell(0,.012,0,.26,.005,.165,W,10,3),7,0,0,0);
  // Legs and shoes. Pivot around the hip (y = 0.90) in the vertex shader.
  for(const s of sides){
    if(!dress){
      mark(()=>b.tube([[s*.082,.905,0],[s*.085,.70,.003],[s*.086,.50,.005]],[.082,.072,.058],M,8),3,.90,s,1);
    }
    mark(()=>b.tube([[s*.086,.52,.005],[s*.087,.30,.008],[s*.086,.09,.004]],[.056,.048,.038],W,8),4,.90,s,1);
    mark(()=>{
      b.ell(s*.086,.048,-.034,.048,.044,.11,W,8,4);
      b.ell(s*.086,.016,-.036,.05,.012,.114,D,8,3);
    },6,.90,s,1);
    // Arms hanging naturally beside the torso, pivoting at the shoulder (y = 1.38).
    mark(()=>{
      b.ell(s*.174,1.365,0,.05,.048,.052,W,8,5);
      b.tube([[s*.18,1.365,0],[s*.192,1.14,.005]],[.048,.040],M,8);
    },9,1.38,s,2);
    mark(()=>b.tube([[s*.192,1.14,.005],[s*.202,.87,-.012]],[.039,.031],W,7),2,1.38,s,2);
    mark(()=>b.ell(s*.203,.815,-.018,.024,.052,.029,M,6,4),0,1.38,s,2);
  }
  // Torso matching people.js proportions (pelvis ~0.90, shoulders ~1.38, collar ~1.47).
  mark(()=>b.loft([
    [.88,.168,.108,.004,D],[.98,.158,.103,.005,M],[1.14,.172,.114,.008,W],
    [1.31,.184,.114,.008,W],[1.39,.176,.106,.009,W],[1.45,.106,.080,.009,M],[1.47,.062,.062,.009,D]
  ],W,12,.86),1,.92,0,0);
  if(dress){
    mark(()=>b.loft([
      [.45,.226,.162,.002,D],[.66,.202,.144,.003,M],[.86,.178,.120,.004,W],[.98,.160,.105,.005,W]
    ],W,12,.88),3,.92,0,3);
  }else{
    mark(()=>b.ell(0,.89,.004,.166,.095,.104,D,10,5),3,.92,0,0);
  }
  // Neck and head (total height ~1.74 m matching people.bin.gz).
  mark(()=>{
    b.cyl(0,1.505,.004,.044,.049,.092,D,8);
    b.ell(0,1.615,-.003,.086,.106,.094,W,10,6);
  },0,.92,0,0);
  // Hair or headwear silhouette.
  mark(()=>{
    b.ell(0,1.648,.006,.094,.095,.102,W,10,6);
    if(longHair){
      b.ell(0,1.495,.054,.106,.168,.076,M,10,5);
    }
  },5,.92,0,0);
  // Optional backpack collapsed to zero in the vertex shader when bit 5 is clear.
  mark(()=>{
    b.ell(0,1.19,.145,.118,.156,.068,W,8,5);
    b.ell(0,1.13,.192,.094,.082,.024,M,7,4);
  },8,.92,0,0);

  const geo=b.build();
  geo.deleteAttribute('uv');
  geo.deleteAttribute('surface');
  geo.setAttribute('limb',new T.Float32BufferAttribute(limbs,4));
  return geo;
}

function crowdMaterial(lights){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0,fog:true});
  m.onBeforeCompile=shader=>{
    const vertAttrs=[
      'attribute vec4 limb, iDyeA, iDyeB, iAnim;',
      'varying float vFade;',
      'vec3 crowdLin(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));}',
      'vec3 crowdHex(float h){',
      '  float r=floor(h/65536.);',
      '  float g=floor((h-r*65536.)/256.);',
      '  float b=h-r*65536.-g*256.;',
      '  return crowdLin(vec3(r,g,b)/255.);',
      '}',
      'float crowdBit(float f,float n){return mod(floor(f/n),2.);}',
    ].join('\n')+'\n';
    shader.vertexShader=vertAttrs+shader.vertexShader
      .replace('#include <color_vertex>',`#include <color_vertex>
        vFade=iAnim.z;
        float _f=iDyeB.w;
        float _short=crowdBit(_f,1.),_bare=crowdBit(_f,2.),_dress=crowdBit(_f,4.);
        float _hat=crowdBit(_f,8.),_socks=crowdBit(_f,16.),_bag=crowdBit(_f,32.),_bareArm=crowdBit(_f,64.);
        vec3 dye=vec3(1.);
        float id=floor(limb.w+.5);
        if(id<.5)dye=crowdHex(iDyeA.x)*.72;
        else if(id<1.5)dye=crowdHex(iDyeA.y)*(_dress>.5?.45:.42);
        else if(id<2.5)dye=_short>.5?crowdHex(iDyeA.x)*.72:crowdHex(iDyeA.y)*.42;
        else if(id<3.5)dye=_dress>.5?crowdHex(iDyeA.y)*.45:crowdHex(iDyeA.z)*.44;
        else if(id<4.5)dye=_bare>.5?(crowdHex(iDyeA.w)*(_socks>.5?.58:.72)):crowdHex(iDyeA.z)*.44;
        else if(id<5.5)dye=crowdHex(iDyeB.x)*(_hat>.5?.72:.38);
        else if(id<6.5)dye=crowdHex(iDyeB.y)*.52;
        else if(id<7.5)dye=vec3(.018,.020,.024);
        else if(id<8.5)dye=crowdHex(iDyeB.z)*.72;
        else dye=_bareArm>.5?crowdHex(iDyeA.x)*.72:crowdHex(iDyeA.y)*.42;
        vColor.rgb*=dye;`)
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        float _k=floor(limb.z+.5),_ph=iAnim.x,_amp=iAnim.y;
        float _ang=_k==1.?limb.y*sin(_ph)*_amp:_k==2.?-limb.y*sin(_ph)*_amp*.85:0.;
        if(_ang!=0.){
          float _ca=cos(_ang),_sa=sin(_ang);
          objectNormal.yz=vec2(objectNormal.y*_ca-objectNormal.z*_sa,objectNormal.y*_sa+objectNormal.z*_ca);
        }`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        if(id>7.5&&id<8.5&&_bag<.5)transformed=vec3(0.,1.15,0.);
        else{
          if(_ang!=0.){
            float _ca=cos(_ang),_sa=sin(_ang),_dy=transformed.y-limb.x,_dz=transformed.z;
            transformed.y=limb.x+_dy*_ca-_dz*_sa;
            transformed.z=_dy*_sa+_dz*_ca;
          }else if(_k==3.){
            float _sw=max(0.,.92-transformed.y)*abs(sin(_ph))*_amp*.28;
            transformed.z+=(transformed.z<0.?-_sw:_sw);
          }
          if(limb.x>.05)transformed.y+=abs(cos(_ph))*iAnim.w;
        }`);
    shader.fragmentShader='varying float vFade;\n'+shader.fragmentShader
      .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
        if(vFade<.999){
          float _cf=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(_cf>=vFade)discard;
        }`);
    if(lights){
      Object.assign(shader.uniforms,{
        lampGrid:lights.lampGrid,daylight:lights.daylight,outdoor:lights.outdoor,
        headlights:lights.headlights,travelDir:lights.travelDir,
      });
      const position='varying vec3 vSurfacePosition;\n';
      shader.vertexShader=position+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 _sp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        _sp=instanceMatrix*_sp;
        #endif
        vSurfacePosition=(modelMatrix*_sp).xyz;
        #include <project_vertex>`);
      shader.fragmentShader=position+LAMP_GRID_GLSL+`
        uniform float daylight,outdoor;
        uniform vec4 headlights;
        uniform vec3 travelDir;
      `+shader.fragmentShader.replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        vec3 worldN=inverseTransformDirection(normal,viewMatrix);
        ${outdoorLights(true)}`);
    }
  };
  m.customProgramCacheKey=()=>lights?'crowd-street-v3':'crowd-plain-v3';
  return m;
}

export class Crowd{
  constructor(material,capacity=160){
    this.capacity=Math.max(1,capacity);
    this.group=new T.Group();
    this.group.name='crowd-proxies';
    this.group.visible=false;
    this.meshes=[];
    const lights=material?._uniforms?.lampGrid?material._uniforms:null;
    this.material=crowdMaterial(lights);
    for(const spec of VARIANTS){
      const geo=buildSilhouette(spec);
      const attrs={
        iDyeA:new T.InstancedBufferAttribute(new Float32Array(this.capacity*4),4),
        iDyeB:new T.InstancedBufferAttribute(new Float32Array(this.capacity*4),4),
        iAnim:new T.InstancedBufferAttribute(new Float32Array(this.capacity*4),4),
      };
      for(const [name,attr] of Object.entries(attrs)){
        attr.setUsage(T.DynamicDrawUsage);
        geo.setAttribute(name,attr);
      }
      const mesh=new T.InstancedMesh(geo,this.material,this.capacity);
      mesh.userData.attrs=attrs;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;
      mesh.castShadow=false;
      mesh.receiveShadow=false;
      mesh.count=0;
      mesh.visible=false;
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
  }
  variant(walker){
    const c=walker?.colors;
    const dress=!!(c?.dress||c?.skirt);
    const longHair=!!(c&&LONG_CUTS.has(c.cut)&&c.hat==null);
    return (dress?2:0)+(longHair?1:0);
  }
  update(people){
    for(const mesh of this.meshes)mesh.count=0;
    let any=false;
    for(const p of people){
      if(!p.root.visible||!p.far||p.proxyVariant===undefined)continue;
      const mesh=this.meshes[p.proxyVariant];
      if(!mesh||mesh.count>=this.capacity)continue;
      const slot=mesh.count++;
      const body=p.body,c=body?.colors||{};
      const scale=body?.root?.scale?.x??1;
      const width=FRAME_WIDTH[c.frame??0]??1;
      dummy.position.set(p.x,p.proxyY||0,p.z);
      dummy.rotation.set(0,-p.a,0);
      dummy.scale.set(scale*width,scale,scale*(1+(width-1)*.75));
      dummy.updateMatrix();
      mesh.setMatrixAt(slot,dummy.matrix);
      const {iDyeA,iDyeB,iAnim}=mesh.userData.attrs;
      const skin=(c.skin??0xe0a47c)&0xffffff;
      const shirt=(c.shirt??0x3e7791)&0xffffff;
      const pants=(c.pants??0x45556a)&0xffffff;
      const hair=(c.hat??c.hair??0x382520)&0xffffff;
      const shoe=(c.shoe??0x342e2b)&0xffffff;
      const bareLegs=!!(c.dress||c.skirt||c.shorts);
      const leg=(c.socks??skin)&0xffffff;
      const hasBag=c.bag!=null;
      const flags=(c.short?1:0)|(bareLegs?2:0)|(c.dress?4:0)|(c.hat!=null?8:0)|(c.socks!=null?16:0)|(hasBag?32:0)|(c.bare||c.dress?64:0);
      const k=slot*4;
      iDyeA.array[k]=skin;
      iDyeA.array[k+1]=shirt;
      iDyeA.array[k+2]=pants;
      iDyeA.array[k+3]=leg;
      iDyeB.array[k]=hair;
      iDyeB.array[k+1]=shoe;
      iDyeB.array[k+2]=hasBag?(c.bag&0xffffff):0;
      iDyeB.array[k+3]=flags;
      const blend=p.stationary?0:(body?.blend??(p.speed>.05?1:0));
      const phase=(body?.phase??0)*TAU;
      const stride=blend*Math.min(.48,.22+(p.speed||0)*.14);
      const fade=p.fade??1;
      iAnim.array[k]=phase;
      iAnim.array[k+1]=stride;
      iAnim.array[k+2]=fade;
      iAnim.array[k+3]=blend*.018;
      any=true;
    }
    for(const mesh of this.meshes){
      mesh.visible=mesh.count>0;
      if(mesh.visible){
        mesh.instanceMatrix.needsUpdate=true;
        for(const attr of Object.values(mesh.userData.attrs))attr.needsUpdate=true;
      }
    }
    this.group.visible=any;
  }
  clear(){
    for(const mesh of this.meshes){mesh.count=0;mesh.visible=false}
    this.group.visible=false;
  }
}
