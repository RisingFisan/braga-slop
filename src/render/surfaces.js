import {surfaceArrays,SURFACE_SPLIT} from './surfaceMipmaps.js';
import {layerUploads} from './context.js';
import * as T from 'three';
import {gunzipSync} from 'fflate';
import {decode} from './scans.js';
import {TAU,rng,choose} from '../core/math.js';
import {groceryTexture,displayTexture} from './groceryTexture.js';
import {makeFinishes} from './finishes.js';
import {makeFoliage} from './foliageTexture.js';
import {outdoorLights,LAMP_GRID_GLSL,lampGridGLSL,updateLampGrid} from './lampGrid.js';

export const S=Object.freeze({
  mirrorGlass:100,leaves:letterLayers+8,sprig:letterLayers+9,
  hexPavers:letterLayers,limestone:letterLayers+1,ceramic:letterLayers+2,
  blind:letterLayers+3,ribbed:letterLayers+4,interlock:letterLayers+5,solar:letterLayers+6,underpass:letterLayers+7,
  kerb:letterLayers+10,woodDeck:letterLayers+11,thinBrick:letterLayers+12,creamBrick:letterLayers+13,
  boardConcrete:letterLayers+14,groceries:letterLayers+15,display:letterLayers+16,
  plain:0, stucco:1, granite:2, roof:3, blue:4, rust:5, window:6, door:7, glass:8, lamp:9,
  asphalt:10, graniteFloor:11, slabs:12, grass:13, earth:14, ashlar:15, shop:16,
  sign:17, clock:18, water:19, crivos:20, darkWindow:21, flag:22, brick:23, calçada:24,
  number:25, plate:26, screen:27, canopy:28, sidewalk:29, marble:30, stone:31, labels:32, labels2:33, labels3:34,
  cafe:35, bakery:36, gallery:37, shopDoor:38, chalk:39, sash:40,
  labels4:41,labels5:42,labels6:43,tunnel:44,bore:45,words:46,words2:47,words3:48,words4:49,words5:50,words6:51,words7:52,words8:53,
});
export const shopNames=[
  'PADARIA','CAFÉ  DO  ARCO','LIVRARIA','MERCEARIA','PASTELARIA','TABERNA','FARMÁCIA','VINHOS',
  'RESTAURANTE','SÉ • BRAGA','MUSEU DA IMAGEM','O MINHOTO','THEATRO CIRCO','A BRASILEIRA','CAFÉ VIANNA','MERCADO',
];
export const labels=[
  'BRAGA','ESTAÇÃO DE BRAGA','ESTÁDIO MUNICIPAL','THEATRO CIRCO','BRAGA PARQUE','UNIVERSIDADE DO MINHO','HOSPITAL DE BRAGA','MERCADO MUNICIPAL',
  'FORUM BRAGA','gnration','PRAÇA','BOM JESUS DO MONTE','ELEVADOR','SAMEIRO','CIRCUITO VASCO SAMEIRO','MERCADO DO CARANDÁ',
  'TERMAS ROMANAS','FONTE DO ÍDOLO','DOMUS','BALNEÁRIO PRÉ-ROMANO','MUSEU D. DIOGO DE SOUSA','MUSEU NOGUEIRA DA SILVA','MUSEU PIO XII','MUSEU DA IMAGEM',
  'MUSEU DO TRAJE','MUSEU DE CORDOFONES','S. MARTINHO DE DUME','ABADES DE PRISCOS','MUSEU DOS BISCAINHOS','MOSTEIRO DE TIBÃES','SETE FONTES','MAMOA DE LAMAS',
  'CAMPO DAS HORTAS','PARQUE DA PONTE','MONTE DO PICOTO','GUALTAR','ESTÁDIO 1.º DE MAIO','SÃO FRUTUOSO','PRADO','AERÓDROMO DE BRAGA',
  'BRAGA  ·  PORTUGAL','ESPAÇO VITA','SEMINÁRIO CONCILIAR','PALÁCIO DO RAIO','CONVERTIDAS','CASTELO DA DONA CHICA','PARQUE DO BOM JESUS','BRACARA AUGUSTA',
  'V I A   D A   L I B E R D A D E','AVENIDA DA LIBERDADE','CIRCULAR NORTE','NOVA ARCADA','IKEA','CONTINENTE','CINEMAS','BRAGAPARQUE',
  'URGÊNCIA','CONSULTAS EXTERNAS','HOSPITAL DE BRAGA','INEM','PEDIATRIA','ENTRADA PRINCIPAL','BIBLIOTECA GERAL','CAMPUS DE GUALTAR',
  'ESCOLA SECUNDÁRIA','SÁ DE MIRANDA','CARLOS AMARANTE','ALBERTO SAMPAIO','DONA MARIA II','MAXIMINOS','COLÉGIO D. DIOGO DE SOUSA','COLÉGIO JOÃO PAULO II',
  'PARQUE DA PONTE','ALTICE FORUM BRAGA','ECOVIA DO RIO ESTE','PONTE PEDRINHA','NASCENTE','POENTE','LABORATÓRIOS','ESCOLA DE MEDICINA',
  'ESTACIONAMENTO','PARQUE NORTE','PARQUE SUL','RESTAURANTES','ENTRADA','SAÍDA','ACESSO','GALERIA',
  'AUDITÓRIO','COMPLEXO PEDAGÓGICO','ESCOLA DE ENGENHARIA','SERVIÇOS ACADÉMICOS','DESPORTO','CAFETARIA','COMPLEXO DESPORTIVO','UNIVERSIDADE DO MINHO',
  'BRAGA','PARQUE','Hospital','de Braga','Universidade do Minho','Campus de Gualtar','University of Minho','ULS',
  'NOVA','ARCADA','GRANDE AUDITÓRIO','PORTARIA','BIBLIOTECA','LICEU NACIONAL','SÃO JOÃO','CONSERVATÓRIO CALOUSTE GULBENKIAN'
];
export const labelLayer=atlas=>atlas<3?S.labels+atlas:S.labels4+atlas-3;
export const SKY_COLOR_GLSL=`
vec3 skyEval(vec3 ray, vec3 sun, float daylight, float amber) {
  float h = clamp(ray.y, 0.0, 1.0);
  vec3 zenithDay = vec3(0.037, 0.143, 0.39);
  vec3 midDay    = vec3(0.155, 0.361, 0.63);
  vec3 horizDay  = vec3(0.61, 0.735, 0.84);
  vec3 daySky = mix(horizDay, midDay, smoothstep(0.0, 0.40, pow(h, 0.58)));
  daySky = mix(daySky, zenithDay, smoothstep(0.16, 0.94, h));

  vec2 rXZ = ray.xz;
  vec2 sXZ = sun.xz;
  float rLen = length(rXZ), sLen = length(sXZ);
  float sunAlign = (rLen > 1e-4 && sLen > 1e-4) ? clamp(dot(rXZ / rLen, sXZ / sLen) * 0.5 + 0.5, 0.0, 1.0) : 0.5;
  vec3 goldHoriz = mix(vec3(0.42, 0.30, 0.48), vec3(1.36, 0.58, 0.20), pow(sunAlign, 1.35));
  vec3 goldMid   = mix(vec3(0.068, 0.145, 0.36), vec3(0.58, 0.32, 0.36), pow(sunAlign, 1.75));
  vec3 twilight  = mix(goldHoriz, goldMid, smoothstep(0.0, 0.46, pow(h, 0.52)));
  twilight = mix(twilight, vec3(0.022, 0.075, 0.25), smoothstep(0.20, 0.92, h));

  vec3 dayCol = mix(daySky, twilight, amber * 0.88);
  vec3 nightSky = mix(vec3(0.020, 0.028, 0.056), vec3(0.004, 0.010, 0.028), pow(h, 0.42));
  vec3 col = mix(nightSky, dayCol, daylight);

  float delta = max(dot(ray, sun), 0.0);
  vec3 mieCol = mix(vec3(1.08, 0.82, 0.48), vec3(1.42, 0.58, 0.19), amber);
  col += mieCol * (pow(delta, 5.5) * (0.14 * daylight + 0.52 * amber) + pow(delta, 40.0) * (0.28 * daylight + 0.62 * amber));
  return col;
}
`;
export const AERIAL_FOG_GLSL=SKY_COLOR_GLSL+`
vec3 applyAerialFog(vec3 col, vec3 worldPos, vec3 camPos, vec3 sun, float daylight, float amber, float fogDensity) {
  vec3 toFrag = worldPos - camPos;
  float dist2 = dot(toFrag, toFrag);
  if(dist2 < 64.0 && fogDensity < 0.002) return col;
  float dist = sqrt(dist2);
  float hFactor = exp(-max(worldPos.y - 30.0, 0.0) * 0.0022);
  float d2 = dist2 * fogDensity * fogDensity * (0.72 + 0.28 * hFactor);
  float fogAmt = 1.0 - exp(-d2);
  float haze = min(0.17, sqrt(max(dist - 22.0, 0.0)) * 0.0038) * (0.40 + 0.60 * daylight);
  fogAmt = clamp(fogAmt + haze * (1.0 - fogAmt), 0.0, 1.0);
  float yAvg = 0.5 * (camPos.y + worldPos.y);
  float lowMist = exp(-max(yAvg - 12.0, 0.0) * 0.011) * (1.0 - exp(-max(dist - 120.0, 0.0) * 0.00055));
  float mistGain = 0.17 * daylight + 0.26 * amber + 0.06 * (1.0 - daylight);
  float valleyMist = clamp(lowMist * mistGain, 0.0, 0.42);
  fogAmt = clamp(fogAmt + valleyMist * (1.0 - fogAmt), 0.0, 1.0);
  if(fogAmt < 0.002) return col;
  vec3 dir = toFrag / max(dist, 0.001);
  vec3 scatterRay = normalize(vec3(dir.x, clamp(dir.y, 0.015, 0.45), dir.z));
  vec3 scatterCol = skyEval(scatterRay, sun, daylight, amber);
  float sunScatter = pow(max(dot(dir, sun), 0.0), 4.0) * (0.08 * daylight + 0.28 * amber);
  scatterCol += mix(vec3(0.95, 0.85, 0.68), vec3(1.25, 0.62, 0.26), amber) * sunScatter;
  return mix(col, scatterCol, fogAmt);
}
`;
export const noiseGLSL=p=>`
float ${p}Hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float ${p}Noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(${p}Hash(i),${p}Hash(i+vec2(1.0,0.0)),f.x),mix(${p}Hash(i+vec2(0.0,1.0)),${p}Hash(i+vec2(1.0,1.0)),f.x),f.y);}
`;
export const CLOUD_SHADOW_GLSL=noiseGLSL('cs')+`
float cloudShadow(vec3 worldPos, vec3 sun, float gameTime, float daylight){
  if(daylight < 0.02 || sun.y < 0.05) return 1.0;
  vec2 cloudXZ = worldPos.xz + sun.xz * ((2600.0 - worldPos.y) / max(sun.y, 0.22));
  vec2 cp = cloudXZ * 0.00055 + vec2(gameTime * 0.0055, -gameTime * 0.0018);
  mat2 rot = mat2(1.63, 1.19, -1.19, 1.63);
  float vapor = 0.65 * csNoise(cp) + 0.35 * csNoise(rot * cp);
  float shade = smoothstep(0.50, 0.75, vapor);
  float sunFade = smoothstep(0.05, 0.25, sun.y) * daylight;
  float wisps=csNoise(cp*4.2+rot*cp*.45);
  return mix(1.0, .66, shade * sunFade * (.68+.32*wisps));
}
`;
export const atmoUniforms=u=>({
  sunDirection:u?.sunDirection||{value:new T.Vector3(-0.6,0.64,0.4)},
  daylight:u?.daylight||{value:1},amber:u?.amber||{value:0},
  gameTime:u?.gameTime||{value:0},outdoor:u?.outdoor||{value:1},
});
export const patchAtmosphere=(frag,prefix='')=>prefix+
  'uniform float daylight;uniform float amber;uniform float gameTime;uniform float outdoor;uniform vec3 sunDirection;\n'+
  AERIAL_FOG_GLSL+CLOUD_SHADOW_GLSL+frag
    .replace('#include <lights_fragment_end>',
      '#include <lights_fragment_end>\nif(outdoor>.5)reflectedLight.directDiffuse*=cloudShadow(vWorldPos,normalize(sunDirection),gameTime,daylight);')
    .replace('#include <tonemapping_fragment>',
      '#if defined(USE_FOG) && defined(FOG_EXP2)\nif(outdoor>.5)gl_FragColor.rgb=applyAerialFog(gl_FragColor.rgb,vWorldPos,cameraPosition,normalize(sunDirection),daylight,amber,fogDensity);\n#endif\n#include <tonemapping_fragment>')
    .replace('#include <fog_fragment>','if(outdoor<=.5){\n#include <fog_fragment>\n}');
export const CELL_PHASE_GLSL='#include <clipping_planes_fragment>\nif(cellPhase!=0.){float _cp=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));if(cellPhase>0.?_cp>=cellPhase:_cp< -cellPhase)discard;}';
export const PUDDLE_GLSL=noiseGLSL('w')+`
float puddleMask(vec2 xz, float wetness){
  if(wetness < 0.03) return 0.0;
  float n = wNoise(xz * 0.095) * 0.62 + wNoise(xz * 0.27 + vec2(4.1, 7.3)) * 0.38;
  return smoothstep(0.58 - wetness * 0.25, 0.73 - wetness * 0.21, n) * smoothstep(0.04, 0.35, wetness);
}
vec2 rainRippleGrad(vec2 xz, float t, float rain){
  if(rain < 0.02) return vec2(0.0);
  vec2 g = vec2(0.0);
  for(int k = 0; k < 2; k++){
    float sc = k == 0 ? 1.35 : 2.25;
    vec2 p = xz * sc + vec2(float(k) * 13.7, float(k) * 7.1);
    vec2 id = floor(p), f = fract(p) - 0.5;
    float h = wHash(id + float(k) * 31.0);
    float phase = fract(t * (0.85 + 0.45 * h) + h * 6.283);
    if(phase < 0.58){
      float p01 = phase / 0.58;
      vec2 c = (vec2(wHash(id + 3.1), wHash(id + 9.7)) - 0.5) * 0.42;
      vec2 d = f - c;
      float dist = length(d);
      float rDist = dist - p01 * 0.42;
      float env = exp(-rDist * rDist * 135.0) * (1.0 - p01) * smoothstep(0.0, 0.14, p01) * smoothstep(0.45, 0.18, dist);
      float ring = sin(rDist * 24.0) * env;
      g += (d / max(dist, 0.005)) * ring;
    }
  }
  return g * rain * 0.18;
}
`;

import {letterLayers,makeAlphabets} from './lettering.js';
const N=512;
const BUMP_CONFIG=[
  [S.granite, 2.35, 1.35], [S.ashlar, 2.25, 1.30], [S.brick, 2.45, 1.45],
  [S.calçada, 2.45, 1.60], [S.graniteFloor, 2.35, 1.55], [S.roof, 2.55, 1.55],
  [S.hexPavers, 2.15, 1.35], [S.interlock, 2.10, 1.35], [S.stone, 1.95, 1.15],
  [S.slabs, 2.05, 1.35], [S.sidewalk, 1.95, 1.30], [S.crivos, 2.20, 1.30],
  [S.boardConcrete, 1.58, 1.03], [S.kerb, 2.20, 1.35], [S.woodDeck, 2.15, 1.30],
  [S.thinBrick, 1.90, 1.55], [S.creamBrick, 2.00, 1.62],
  [S.door, 2.25, 1.30], [S.blind, 2.20, 1.25], [S.ribbed, 2.25, 1.25],
  [S.blue, 1.65, 1.10], [S.rust, 1.65, 1.10], [S.ceramic, 1.65, 1.10],
  [S.limestone, 1.60, 0.95], [S.underpass, 1.60, 1.00], [S.tunnel, 2.05, 1.20],
  [S.bore, 1.65, 1.05], [S.canopy, 1.45, 0.85], [S.stucco, 1.45, 0.75],
  [S.asphalt, 2.05, 1.15], [S.earth, 2.05, 1.25], [S.grass, 1.95, 1.25],
  [S.marble, 1.10, 0.55], [S.solar, 1.40, 0.85],
  [S.window, 1.90, 0.0], [S.darkWindow, 1.90, 0.0], [S.sash, 1.85, 0.0],
  [S.shop, 1.50, 0.90], [S.cafe, 1.50, 0.90], [S.bakery, 1.50, 0.90],
  [S.gallery, 1.50, 0.90], [S.shopDoor, 1.50, 0.90],
];
const bumpSlot=new Map(BUMP_CONFIG.map(([id],i)=>[id,i]));
const slotOf=id=>bumpSlot.get(id)??-1;
function makeTileNoise(seed){
  const R0=rng(seed),perm=new Uint8Array(256);
  for(let i=0;i<256;i++)perm[i]=i;
  for(let i=255;i>0;i--){const j=(R0()*(i+1))|0,t=perm[i];perm[i]=perm[j];perm[j]=t}
  const h=(ix,iy)=>perm[(perm[ix&255]+(iy&255))&255]*(1/255);
  const val=(u,v,per)=>{
    const m=per-1,fx=u*per,fy=v*per,x0=Math.floor(fx),y0=Math.floor(fy);
    const tx=fx-x0,ty=fy-y0,sx=tx*tx*(3-2*tx),sy=ty*ty*(3-2*ty);
    const ix0=x0&m,ix1=(x0+1)&m,iy0=y0&m,iy1=(y0+1)&m;
    const a=h(ix0,iy0),b=h(ix1,iy0),c=h(ix0,iy1),d=h(ix1,iy1);
    return (a+(b-a)*sx)+((c+(d-c)*sx)-(a+(b-a)*sx))*sy;
  };
  const fbm=(u,v,base=4,oct=4)=>{
    let sum=0,amp=.5,norm=0,per=base;
    for(let o=0;o<oct;o++){sum+=val(u,v,per)*amp;norm+=amp;amp*=.5;per=Math.min(256,per*2)}
    return sum/norm;
  };
  return {val,fbm};
}
function generate(software,maxAniso) {
  const count=S.display+1,BN=256,mask=BN-1,cStep=1;
  const data=new Uint8Array(N*N*count*4),can=document.createElement('canvas');
  const hCan=document.createElement('canvas');
  const normalData=software?null:new Uint8Array(BN*BN*BUMP_CONFIG.length*2);
  const hBuf=new Float32Array(BN*BN),tmpBuf=new Float32Array(BN*BN),smoothBuf=new Float32Array(BN*BN);
  const customH=new Float32Array(N*N);
  can.width=N;can.height=N;
  hCan.width=N;hCan.height=N;
  const g=can.getContext('2d',{willReadFrequently:true});
  const hg=hCan.getContext('2d',{willReadFrequently:true});
  hg.fillStyle='#808080';hg.fillRect(0,0,N,N);
  const R=rng(39182);
  function box(x,y,w,h,c,ctx=g){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  function line(a,b,c,d,w,col,ctx=g){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.lineWidth=w;ctx.strokeStyle=col;ctx.stroke()}
  function circle(x,y,r,c,ctx=g){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
  function circleWrap(x,y,r,c,ctx=g){
    ctx.fillStyle=c;
    const xs=x<r+1?[x,x+N]:x>N-r-1?[x,x-N]:[x];
    const ys=y<r+1?[y,y+N]:y>N-r-1?[y,y-N]:[y];
    for(const px of xs)for(const py of ys){ctx.beginPath();ctx.arc(px,py,r,0,TAU);ctx.fill()}
  }
  function wrapDraw(x,y,w,h,fn){
    const xs=x<2?[0,N]:x+w>N-2?[0,-N]:[0];
    const ys=y<2?[0,N]:y+h>N-2?[0,-N]:[0];
    for(const dx of xs)for(const dy of ys)fn(x+dx,y+dy);
  }
  function grad(x,y,w,h,a,b,vertical=true,ctx=g) {
    const s=ctx.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
    s.addColorStop(0,a);s.addColorStop(1,b);box(x,y,w,h,s,ctx);
  }
  function text(s,x,y,size,c,font='Georgia',max=N-28,weight='bold'){
    g.font=weight+' '+size+'px '+font;
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=c;
    g.fillText(s,x,y,max);
  }
  const grey=n=>{const v=n<0?0:n>255?255:n|0;return 'rgb('+v+','+v+','+v+')'};
  function hRoundBox(x,y,w,h,r,cIn,cOut,cRim='#606060'){
    hg.beginPath();hg.roundRect(x,y,w,h,r);hg.fillStyle=cRim;hg.fill();
    if(w>4&&h>4){
      hg.beginPath();hg.roundRect(x+1.5,y+1.5,w-3,h-3,Math.max(1,r-1));
      const gr=hg.createRadialGradient(x+w*.46,y+h*.44,Math.min(w,h)*.06,x+w*.5,y+h*.5,Math.max(w,h)*.68);
      gr.addColorStop(0,cIn);gr.addColorStop(.72,cIn);gr.addColorStop(1,cOut);
      hg.fillStyle=gr;hg.fill();
    }
  }
  function addHeightNoise(buf,basePer,oct,amp,seed,bias=0){
    const tn=makeTileNoise(seed),inv=1/N;
    for(let y=0;y<N;y++){
      const v=y*inv,row=y*N;
      for(let x=0;x<N;x++)buf[row+x]+=bias+(tn.fbm(x*inv,v,basePer,oct)-.5)*amp;
    }
  }
  function captureAlphaMask(drawFn){
    box(0,0,N,N,'#000');
    drawFn();
    const px=g.getImageData(0,0,N,N).data;
    const out=new Uint8Array(N*N);
    for(let i=0;i<out.length;i++)out[i]=px[i*4];
    box(0,0,N,N,'#fff');
    return out;
  }
  function finish(id,grain=0,alphaMask=null,heightSrc=null) {
    const a=g.getImageData(0,0,N,N).data;
    const offset=id*N*N*4,rowBytes=N*4;
    const slot=bumpSlot.get(id);
    const hasBump=slot!==undefined;
    if(grain>0){
      let s=(id*2654435761^0x9e3779b9)>>>0;
      const gScale=grain/32768;
      for(let i=0;i<N;i++){
        const srcRow=i*rowBytes,dstRow=offset+(N-1-i)*rowBytes;
        const hRow=(N-1-i)*BN;
        const writeH=hasBump&&BN===N&&!heightSrc;
        for(let x=0;x<N;x++){
          s^=s<<13;s^=s>>>17;s^=s<<5;
          const d=(((s&0xffff)+((s>>>16)&0xffff))-65535)*gScale;
          const sp=srcRow+x*4,dp=dstRow+x*4;
          let r=a[sp]+d,gr=a[sp+1]+d,bl=a[sp+2]+d;
          r=r<0?0:r>255?255:r;
          gr=gr<0?0:gr>255?255:gr;
          bl=bl<0?0:bl>255?255:bl;
          data[dp]=r;data[dp+1]=gr;data[dp+2]=bl;
          data[dp+3]=alphaMask?alphaMask[i*N+x]:a[sp+3];
          if(writeH)hBuf[hRow+x]=(r*.299+gr*.587+bl*.114)*(1/255);
        }
      }
    }else{
      for(let i=0;i<N;i++){
        const dst=offset+(N-1-i)*rowBytes;
        data.set(a.subarray(i*rowBytes,(i+1)*rowBytes),dst);
        if(alphaMask){
          const row=i*N;
          for(let x=0;x<N;x++)data[dst+x*4+3]=alphaMask[row+x];
        }
      }
      if(hasBump&&BN===N&&!heightSrc){
        const inv=1/255;
        for(let y=0;y<BN;y++){
          const row=y*BN,yOff=offset+row*4;
          for(let x=0;x<BN;x++){
            const p=yOff+x*4;
            hBuf[row+x]=(data[p]*.299+data[p+1]*.587+data[p+2]*.114)*inv;
          }
        }
      }
    }
    if(hasBump){
      const [,strength,cavGain]=BUMP_CONFIG[slot];
      const halfRes=BN!==N;
      if(heightSrc){
        const src=heightSrc==='hcan'?hg.getImageData(0,0,N,N).data:heightSrc;
        const ch=heightSrc==='hcan'?4:1,mul=(heightSrc==='hcan'?1/255:1)*(halfRes?.25:1);
        for(let y=0;y<BN;y++){
          const row=y*BN,r0=(N-1-(halfRes?y*2:y))*N*ch,r1=r0-N*ch;
          for(let x=0;x<BN;x++){
            const sx=(halfRes?x*2:x)*ch;
            const v=(halfRes?src[r0+sx]+src[r0+sx+ch]+src[r1+sx]+src[r1+sx+ch]:src[r0+sx])*mul;
            hBuf[row+x]=v<0?0:v>1?1:v;
          }
        }
      }else if(halfRes){
        const inv=1/(255*4);
        for(let y=0;y<BN;y++){
          const y0=offset+(y*2)*rowBytes,y1=y0+rowBytes,row=y*BN;
          for(let x=0;x<BN;x++){
            const p0=y0+(x*2)*4,p1=p0+4,p2=y1+(x*2)*4,p3=p2+4;
            hBuf[row+x]=((data[p0]+data[p1]+data[p2]+data[p3])*.299+(data[p0+1]+data[p1+1]+data[p2+1]+data[p3+1])*.587+(data[p0+2]+data[p1+2]+data[p2+2]+data[p3+2])*.114)*inv;
          }
        }
      }
      const c2=2*cStep;
      for(let y=0;y<BN;y++){
        const row=y*BN;
        for(let x=0;x<BN;x++){
          tmpBuf[row+x]=(hBuf[row+((x-c2)&mask)]+hBuf[row+((x-cStep)&mask)]+hBuf[row+x]+hBuf[row+((x+cStep)&mask)]+hBuf[row+((x+c2)&mask)])*.2;
        }
      }
      for(let y=0;y<BN;y++){
        const y0=((y-c2)&mask)*BN,y1=((y-cStep)&mask)*BN,y2=y*BN,y3=((y+cStep)&mask)*BN,y4=((y+c2)&mask)*BN;
        for(let x=0;x<BN;x++){
          smoothBuf[y2+x]=(tmpBuf[y0+x]+tmpBuf[y1+x]+tmpBuf[y2+x]+tmpBuf[y3+x]+tmpBuf[y4+x])*.2;
        }
      }
      if(!alphaMask){
        for(let y=0;y<BN;y++){
          const y2=y*BN,r0=offset+(halfRes?y*2:y)*rowBytes,r1=r0+rowBytes;
          for(let x=0;x<BN;x++){
            const t=(hBuf[y2+x]-smoothBuf[y2+x])*cavGain;
            let ao=((0.98+(t<0.02?t:0.02))*255+0.5)|0;
            ao=ao<140?140:ao>255?255:ao;
            if(halfRes){const p0=r0+x*8,p2=r1+x*8;data[p0+3]=data[p0+7]=data[p2+3]=data[p2+7]=ao;}
            else data[r0+x*4+3]=ao;
          }
        }
      }
      if(normalData){
        const nOff=slot*BN*BN*2,scale=-strength*(BN===N?.65:.52);
        for(let y=0;y<BN;y++){
          const ym=((y-1)&mask)*BN,y0=y*BN,yp=((y+1)&mask)*BN;
          const ym2=((y-2)&mask)*BN,yp2=((y+2)&mask)*BN;
          for(let x=0;x<BN;x++){
            const xm=(x-1)&mask,xp=(x+1)&mask;
            const xm2=(x-2)&mask,xp2=(x+2)&mask;
            const fgx=(hBuf[yp+xp]+2*hBuf[y0+xp]+hBuf[ym+xp])-(hBuf[yp+xm]+2*hBuf[y0+xm]+hBuf[ym+xm]);
            const fgy=(hBuf[yp+xm]+2*hBuf[yp+x]+hBuf[yp+xp])-(hBuf[ym+xm]+2*hBuf[ym+x]+hBuf[ym+xp]);
            const mgx=(smoothBuf[yp2+xp2]+2*smoothBuf[y0+xp2]+smoothBuf[ym2+xp2])-(smoothBuf[yp2+xm2]+2*smoothBuf[y0+xm2]+smoothBuf[ym2+xm2]);
            const mgy=(smoothBuf[yp2+xm2]+2*smoothBuf[yp2+x]+smoothBuf[yp2+xp2])-(smoothBuf[ym2+xm2]+2*smoothBuf[ym2+x]+smoothBuf[ym2+xp2]);
            const gx=(fgx*.54+mgx*.23)*scale,gy=(fgy*.54+mgy*.23)*scale;
            const k=nOff+(y0+x)*2;
            const nx=gx<-1?-1:gx>1?1:gx,ny=gy<-1?-1:gy>1?1:gy;
            normalData[k]=(127.5+nx*127.5+0.5)|0;
            normalData[k+1]=(127.5+ny*127.5+0.5)|0;
          }
        }
      }
    }
    box(0,0,N,N,'#ffffff');
    if(heightSrc)box(0,0,N,N,'#808080',hg);
  }
  function fleck(count,radius,light,alpha,ctx=g) {
    const B=4;
    const buckets=Array.from({length:B*2},()=>[]);
    for(let i=0;i<count;i++){
      const isL=R()<light?0:B;
      const bi=Math.min(B-1,(R()*B)|0);
      buckets[isL+bi].push(R()*N,R()*N,(.02+R())*radius);
    }
    const small=radius<=2.4;
    const isH=ctx===hg;
    for(let b=0;b<B*2;b++){
      const pts=buckets[b];
      if(!pts.length)continue;
      const a=((b%B)+0.5)/B*alpha;
      ctx.fillStyle=b<B?'rgba(255,255,255,'+a.toFixed(4)+')':(isH?'rgba(20,20,20,':'rgba(46,27,19,')+a.toFixed(4)+')';
      ctx.beginPath();
      for(let i=0;i<pts.length;i+=3){
        const x=pts[i],y=pts[i+1],r=pts[i+2];
        const x0=x<r+1?x+N:-1,x1=x>N-r-1?x-N:-1;
        const y0=y<r+1?y+N:-1,y1=y>N-r-1?y-N:-1;
        if(small){
          const d=r*2;
          ctx.rect(x-r,y-r,d,d);
          if(x0>=0)ctx.rect(x0-r,y-r,d,d);
          if(x1>=0)ctx.rect(x1-r,y-r,d,d);
          if(y0>=0)ctx.rect(x-r,y0-r,d,d);
          if(y1>=0)ctx.rect(x-r,y1-r,d,d);
        }else{
          ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU);
          if(x0>=0){ctx.moveTo(x0+r,y);ctx.arc(x0,y,r,0,TAU)}
          if(x1>=0){ctx.moveTo(x1+r,y);ctx.arc(x1,y,r,0,TAU)}
          if(y0>=0){ctx.moveTo(x+r,y0);ctx.arc(x,y0,r,0,TAU)}
          if(y1>=0){ctx.moveTo(x+r,y1);ctx.arc(x,y1,r,0,TAU)}
        }
      }
      ctx.fill();
    }
  }
  const rgb=(r,gr,b)=>'rgb('+(r<0?0:r>255?255:r|0)+','+(gr<0?0:gr>255?255:gr|0)+','+(b<0?0:b>255?255:b|0)+')';
  function cloudDot(x,y,r,light,alpha,ctx=g){
    const gr=ctx.createRadialGradient(x,y,0,x,y,r);
    const rgbStr=light?'255,252,245':'46,38,30';
    gr.addColorStop(0,`rgba(${rgbStr},${alpha})`);
    gr.addColorStop(.55,`rgba(${rgbStr},${alpha*.45})`);
    gr.addColorStop(1,`rgba(${rgbStr},0)`);
    circle(x,y,r,gr,ctx);
  }
  function masonry(nx,ny,gap,random,stone,stagger=true,opts={}){
    const bevel=opts.bevel??4.5,kind=opts.kind||(stone?'stone':'granite');
    box(0,0,N,N,stone?'#726e66':'#959187');
    fleck(1800,1.4,.28,.16);
    box(0,0,N,N,'#262626',hg);
    const W=N/nx,H=N/ny;
    for(let j=0;j<ny;j++){
      let offset=j%2&&stagger?-W*.5:0;
      let first=offset;
      for(let i=0;i<nx;i++){
        const right=(i===nx-1?N+first:(i+1+(R()-.5)*random)*W+first);
        const x=offset+gap*.5,y=j*H+gap*.5,w=right-offset-gap,h=H-gap;
        const shade=stone?182+R()*56:212+R()*36;
        const warm=(R()-.15)*13;
        const rad=Math.min(w,h)*.036+R()*1.6;
        const hBias=(R()-.5)*18;
        const hIn=grey(226+hBias),hOut=grey(182+hBias),hRim=grey(110+hBias*.5);
        const r0=shade+warm,g0=shade,b0=shade-warm*.85;
        const cTop=rgb(r0+9,g0+8,b0+6),cBot=rgb(r0-11,g0-11,b0-10);
        const clouds=[];
        if(Math.min(w,h)>=36)for(let k=0;k<4;k++)clouds.push([(.15+R()*.7)*w,(.15+R()*.7)*h,Math.min(w,h)*(.28+R()*.30),R()<.5,(.09+R()*.05).toFixed(3)]);
        const streaks=[];
        for(let k=0;k<5;k++)streaks.push([R()*w,R()*h,14+R()*w*.5,(R()-.5)*3,R()<.5?'rgba(255,252,245,0.06)':'rgba(48,40,34,0.06)']);
        for(let t=0;t<=(offset<0?1:0);t++){
          const xx=x+t*N;
          hRoundBox(xx,y,w,h,rad,hIn,hOut,hRim);
          if(bevel>2.5&&w>bevel*2.5&&h>bevel*2.5){
            hg.beginPath();hg.roundRect(xx+bevel*.45,y+bevel*.45,w-bevel*.9,h-bevel*.9,Math.max(1,rad-1));
            hg.strokeStyle='rgba(255,255,255,0.16)';hg.lineWidth=bevel*.6;hg.stroke();
          }
          g.save();
          g.beginPath();g.roundRect(xx,y,w,h,rad);g.clip();
          grad(xx,y,w,h,cTop,cBot);
          for(const [cx,cy,cr,li,ca] of clouds)cloudDot(xx+cx,y+cy,cr,li,+ca);
          for(const [sx,sy,sl,sd,sc] of streaks)line(xx+sx-sl*.5,y+sy,xx+sx+sl*.5,y+sy+sd,1.4,sc);
          if(kind==='brick')grad(xx,y,w,h*.28,'rgba(44,22,14,0.12)','rgba(44,22,14,0)');
          g.beginPath();g.roundRect(xx+.8,y+.8,w-1.6,h-1.6,Math.max(1,rad-.5));
          g.strokeStyle='rgba(42,34,26,0.28)';g.lineWidth=2.0;g.stroke();
          line(xx+2,y+1.4,xx+w-2,y+1.4,2.0,'rgba(255,252,246,0.34)');
          line(xx+1.4,y+2,xx+1.4,y+h-2,1.6,'rgba(255,252,246,0.22)');
          line(xx+1,y+h-1.4,xx+w-1,y+h-1.4,2.0,'rgba(40,30,22,0.26)');
          line(xx+w-1.4,y+1,xx+w-1.4,y+h-1,1.6,'rgba(32,24,18,0.18)');
          g.restore();
        }
        offset=right;
      }
    }
  }
  function glazedWindow(main,frame,night) {
    const mask=captureAlphaMask(()=>{
      g.fillStyle='#fff';
      for(let j=0;j<2;j++)for(let i=0;i<2;i++)g.fillRect(25+i*236,24+j*234,222,221);
    });
    box(0,0,N,N,'#252328');
    box(0,0,N,N,'#242424',hg);
    grad(16,12,480,490,'#17222a',main);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const x=25+i*236,y=24+j*234;
      grad(x,y,222,221,night?'#131920':'#1b2d38',night?'#23262c':'#354b57');
      grad(x,y,222,42,'#06070cb0','#080a1000');
      grad(x,y,16,221,'#06070c56','#06070c00',false);
    }
    const bars=[[244,10,24,490],[18,246,476,14],[8,4,18,506],[486,4,18,506],[8,4,490,14],[8,494,490,14]];
    for(const [rx,ry,rw,rh] of bars){
      box(rx,ry,rw,rh,frame);
      line(rx+1,ry+1,rx+rw-1,ry+1,1.8,'#ffffff46');
      line(rx+1,ry+1,rx+1,ry+rh-1,1.6,'#ffffff30');
      line(rx+1,ry+rh-1,rx+rw-1,ry+rh-1,1.8,'#00000040');
      box(rx,ry,rw,rh,'#b0b0b0',hg);
      if(rw>6&&rh>6)box(rx+2.5,ry+2.5,rw-5,rh-5,'#dedede',hg);
    }
    grad(0,0,N,78,'#0c090688','#09070c00');
    grad(0,0,44,N,'#0e071444','#0e071400',false);
    return mask;
  }
  box(0,0,N,N,'white');finish(0);
  {
    const tn=makeTileNoise(5011),px=g.createImageData(N,N),inv=1/N;
    for(let y=0;y<N;y++){
      const v=y*inv,row=y*N;
      for(let x=0;x<N;x++){
        const u=x*inv,n=tn.fbm(u,v,4,4),n2=tn.val(u,v,16),n3=tn.val(u,v,64);
        const shade=244+(n-.5)*15+(n2-.5)*7;
        const p=(row+x)*4;
        px.data[p]=Math.min(255,shade+2)|0;px.data[p+1]=Math.min(255,shade)|0;px.data[p+2]=Math.min(255,shade-4)|0;px.data[p+3]=255;
        customH[row+x]=.5+(n-.5)*.56+(n2-.5)*.28+(n3-.5)*.14;
      }
    }
    g.putImageData(px,0,0);
    for(let i=0;i<22;i++)circleWrap(R()*N,R()*N,28+R()*38,R()<.5?'rgba(255,252,245,0.032)':'rgba(98,86,70,0.028)');
    fleck(1400,11,.45,.038);fleck(11000,1.5,.42,.10);
    finish(S.stucco,7,null,customH);
  }
  masonry(3,5,2.6,.52,false,true,{bevel:5.5,kind:'granite'});
  fleck(3600,5.5,.45,.10);fleck(14000,1.8,.33,.28);fleck(3500,2.2,.5,.16,hg);
  finish(S.granite,15,null,'hcan');
  {
    const cols=14,rows=8,cw=N/cols,rh=N/rows,tn=makeTileNoise(6109);
    const tTone=new Float32Array(cols*rows),tOff=new Float32Array(cols*rows);
    for(let k=0;k<cols*rows;k++){tTone[k]=184+R()*38;tOff[k]=(R()-.5)*.06}
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const x=i*cw,y=j*rh,c=tTone[j*cols+i];
      box(x,y,cw+1,rh+1,rgb(c+5,c,c-6));
      grad(x,y,cw*.52,rh,'#22130cb0','#ffffff38',false);
      grad(x+cw*.52,y,cw*.48,rh,'#ffffff4a','#13050068',false);
      line(x,y+1,x+cw,y+1,2.4,'#4214089e');
      grad(x,y+2,cw,13,'#2a0e047e','#35130600');
      line(x+3,y+rh-2,x+cw-3,y+rh-2,2.0,'#ffffff8a');
    }
    fleck(5500,2.2,.36,.14);
    for(let y=0;y<N;y++){
      const j=(y/rh)|0,v=(y-j*rh)/rh,row=y*N;
      const lip=v>.92?1-(v-.92)/.08:1;
      const step=(.18+.82*v)*(.35+.65*lip);
      for(let x=0;x<N;x++){
        const i=(x/cw)|0,u=(x-i*cw)/cw;
        const arch=Math.pow(Math.sin(u*Math.PI),.68);
        const n=tn.val(x/N,y/N,32)-.5;
        customH[row+x]=.12+.58*arch*(.42+.58*step)+.18*step+tOff[j*cols+i]+n*.08;
      }
    }
    finish(S.roof,11,null,customH);
  }
  for(let [surf,base,a,b,c] of [[S.blue,'#e2efe9','#20568f','#4186b4','#91bfd5'],[S.rust,'#f1dfb1','#87331f','#bf5d37','#da9867']]){
    box(0,0,N,N,'#403b35');
    box(0,0,N,N,'#1c1c1c',hg);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=i*64,y=j*64,hOff=(R()-.5)*14;
      hRoundBox(x+1.5,y+1.5,61,61,3.5,grey(234+hOff),grey(180+hOff),'#6e6e6e');
      g.save();
      g.beginPath();g.roundRect(x+1.5,y+1.5,61,61,2.5);g.clip();
      g.translate(x+32,y+32);
      box(-32,-32,64,64,base);
      if(R()<.45)box(-32,-32,64,64,R()<.5?'rgba(255,255,255,0.045)':'rgba(32,26,20,0.04)');
      g.strokeStyle=a;g.lineWidth=1.6;g.strokeRect(-28.5,-28.5,57,57);
      for(let l=0;l<4;l++){
        g.rotate(Math.PI/2);
        g.beginPath();g.moveTo(0,-5);g.bezierCurveTo(22,-19,0,-18,0,-30);
        g.bezierCurveTo(0,-18,-22,-19,0,-5);g.fillStyle=b;g.fill();
        circle(19,19,7,c);circle(18,18,4,a);
        line(6,7,27,27,2,a);circle(0,-16,3,base);
      }
      circle(0,0,7,a);circle(0,0,3,c);
      const gl=g.createRadialGradient(-14,-14,4,0,0,44);
      gl.addColorStop(0,'rgba(255,255,255,0.14)');gl.addColorStop(.65,'rgba(255,255,255,0)');gl.addColorStop(1,'rgba(18,22,28,0.12)');
      box(-32,-32,64,64,gl);
      line(-31,-31,31,-31,2.6,'#ffffff4a');line(-31,-31,-31,31,2.4,'#ffffff32');
      line(-31,31,31,31,2.6,'#151c3068');line(31,-31,31,31,2.4,'#26201848');
      g.restore();
    }
    finish(surf,10,null,'hcan');
  }
  finish(S.window,5,glazedWindow('#2d424e','#ede5cd',false),'hcan');
  {
    // One panelled timber door filling the whole atlas tile, so mounting the
    // tile on a single opening no longer repeats four miniature doors.
    box(0,0,N,N,'#6a4935');
    box(0,0,N,N,'#9a9a9a',hg);
    for(let i=0;i<120;i++){
      const x=(i/120)*N+R()*4,col=R()<.5?'rgba(218,136,68,'+(0.05+R()*0.11).toFixed(3)+')':'rgba(32,16,10,'+(0.06+R()*0.12).toFixed(3)+')';
      line(x,0,x+(R()-.5)*8,N,1.2+R()*2.0,col);
      if(i%3===0)line(x,0,x,N,1.2,R()<.5?'rgba(175,175,175,0.22)':'rgba(125,125,125,0.22)',hg);
    }
    box(0,0,N,44,'#3c261b');box(0,N-58,N,58,'#3c261b');
    box(0,0,44,N,'#3c261b');box(N-44,0,44,N,'#3c261b');
    box(44,44,N-88,N-102,'#583728');
    grad(44,44,N-88,N-102,'#4e3023','#76523c');
    for(const [py,ph] of [[82,174],[276,148]]){
      box(94,py,N-188,ph,'#3a2217');
      grad(100,py+6,N-200,ph-12,'#5f3d2b','#7d5942');
      line(100,py+6,100+N-200,py+6,2.4,'#a27150');
      line(100,py+6,100,py+6+ph-12,2,'#94684a');
      line(100,py+6+ph-12,100+N-200,py+6+ph-12,2.6,'#2e1a12');
    }
    box(58,N-142,N-116,76,'#8d6b3c');
    grad(58,N-142,N-116,76,'#c89c52','#86622f');
    box(404,246,56,94,'#9d773c');
    grad(406,248,52,90,'#cfa255','#8c6a35');
    box(352,274,66,18,'#c79a4c');box(352,274,66,18,'#d8b060',hg);
    circle(432,283,11,'#e2bd70');
    grad(0,0,N,70,'#120c08a4','#100c0a00');
    finish(S.door,8,null,'hcan');
  }
  finish(S.glass);finish(S.lamp);
  function dome(xx,yy,w,h,r,cIn,cOut,hJitter=0){
    g.beginPath();g.roundRect(xx,yy,w,h,r);
    g.save();g.translate(xx+w*.5,yy+h*.5);g.scale(1,h/w);
    const gr=g.createRadialGradient(-w*.06,-w*.06,w*.05,0,0,w*.68);
    gr.addColorStop(0,cIn);gr.addColorStop(.65,cIn);gr.addColorStop(1,cOut);
    g.fillStyle=gr;g.fill();g.restore();
    hg.beginPath();hg.roundRect(xx,yy,w,h,r);
    hg.save();hg.translate(xx+w*.5,yy+h*.5);hg.scale(1,h/w);
    const hgr=hg.createRadialGradient(-w*.05,-w*.05,w*.04,0,0,w*.68);
    hgr.addColorStop(0,grey(236+hJitter));hgr.addColorStop(.55,grey(200+hJitter));hgr.addColorStop(1,grey(96+hJitter*.5));
    hg.fillStyle=hgr;hg.fill();hg.restore();
  }
  function paveCourses(nx,ny,gap,jitter,stagger,drawStone){
    const H=N/ny,W=N/nx;
    for(let j=0;j<ny;j++){
      const raw=[];let sum=0;
      for(let i=0;i<nx;i++){const v=1+(R()-.5)*jitter;raw.push(v);sum+=v}
      let off=j%2&&stagger?-W*.5:0;
      for(let i=0;i<nx;i++){
        const cw=raw[i]/sum*N,x=off+gap*.5,y=j*H+gap*.5,w=cw-gap,h=H-gap;
        wrapDraw(x,y,w,h,(xx,yy)=>drawStone(xx,yy,w,h,i,j));
        off+=cw;
      }
    }
  }
  {
    const tn=makeTileNoise(701);
    box(0,0,N,N,'#d5d4d0');
    box(0,0,N,N,'#808080',hg);
    for(let i=0;i<40;i++){
      const a=R()<.5?'rgba(255,253,248,'+(.024+R()*.022)+')':'rgba(38,40,46,'+(.024+R()*.024)+')';
      circleWrap(R()*N,R()*N,22+R()*34,a);
    }
    for(let v=0;v<6;v++){
      let cx=R()*N,cy=R()*N,ang=R()*TAU;
      for(let s=0;s<28;s++){
        ang+=(R()-.5)*.72;
        const len=7+R()*9,nx=cx+Math.cos(ang)*len,ny=cy+Math.sin(ang)*len;
        for(const dx of [-N,0,N])for(const dy of [-N,0,N]){
          if(Math.max(cx+dx,nx+dx)<-4||Math.min(cx+dx,nx+dx)>N+4||Math.max(cy+dy,ny+dy)<-4||Math.min(cy+dy,ny+dy)>N+4)continue;
          line(cx+dx+.7,cy+dy+.7,nx+dx+.7,ny+dy+.7,2.4,'rgba(235,233,228,0.09)');
          line(cx+dx,cy+dy,nx+dx,ny+dy,1.3,'rgba(52,53,58,0.22)');
          line(cx+dx,cy+dy,nx+dx,ny+dy,1.7,'rgba(24,24,24,0.45)',hg);
        }
        cx=((nx%N)+N)%N;cy=((ny%N)+N)%N;
      }
    }
    const chips=['#b4b2ac','#ebe9e4','#8a8985','#cdcac2'];
    for(let i=0;i<2400;i++){
      const x=R()*N,y=R()*N,rad=1.2+R()*1.4,ang=R()*TAU,ci=(R()*4)|0;
      const pts=[];
      for(let k=0;k<4;k++){
        const a=ang+k*TAU*.25+(R()-.5)*.45,rr=rad*(.72+R()*.55);
        pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);
      }
      wrapDraw(x-rad*1.5,y-rad*1.5,rad*3,rad*3,(ox,oy)=>{
        const bx=ox+rad*1.5,by=oy+rad*1.5;
        g.fillStyle='rgba(42,40,38,0.24)';g.beginPath();
        g.moveTo(bx+pts[0][0]+.7,by+pts[0][1]+.7);
        for(let k=1;k<4;k++)g.lineTo(bx+pts[k][0]+.7,by+pts[k][1]+.7);
        g.fill();
        g.fillStyle=chips[ci];g.beginPath();
        g.moveTo(bx+pts[0][0],by+pts[0][1]);
        for(let k=1;k<4;k++)g.lineTo(bx+pts[k][0],by+pts[k][1]);
        g.fill();
        hg.fillStyle=grey(162+(ci%2?26:12));hg.beginPath();
        hg.moveTo(bx+pts[0][0],by+pts[0][1]);
        for(let k=1;k<4;k++)hg.lineTo(bx+pts[k][0],by+pts[k][1]);
        hg.fill();
      });
    }
    fleck(15000,1.2,.46,.18);
    const ha=hg.getImageData(0,0,N,N).data,inv=1/N;
    for(let y=0;y<N;y++){
      const v=y*inv,row=y*N,rOff=y*N*4;
      for(let x=0;x<N;x++){
        const u=x*inv,mac=tn.fbm(u,v,4,2)-.5,fine=tn.val(u,v,64)-.5;
        customH[row+x]=ha[rOff+x*4]*(1/255)*.62+.19+mac*.34+fine*.18;
      }
    }
    finish(S.asphalt,14,null,customH);
  }
  box(0,0,N,N,'#5e5a52');fleck(2600,1.8,.28,.18);
  box(0,0,N,N,'#1e1e1e',hg);
  paveCourses(12,12,3.4,.36,true,(xx,yy,w,h)=>{
    const dark=R()<.14,luma=(dark?172:192)+R()*42,warm=(R()-.35)*14;
    const j=(R()-.5)*1.8,h0=h+(R()-.5)*1.8;
    dome(xx,yy+j*.5,w,h0,Math.min(w,h0)*.18+R()*1.2,
      rgb(luma+12+warm,luma+12,luma+10-warm),
      rgb(luma-26+warm,luma-27,luma-26-warm),(R()-.5)*18);
  });
  fleck(13000,1.2,.35,.21);fleck(3000,1.5,.5,.16,hg);
  finish(S.graniteFloor,14,null,'hcan');
  box(0,0,N,N,'#68645c');fleck(1800,1.5,.25,.14);
  box(0,0,N,N,'#222222',hg);
  paveCourses(4,7,3.6,.14,true,(xx,yy,w,h)=>{
    const luma=214+R()*26,warm=(R()-.3)*11,r=3.2,hb=(R()-.5)*14;
    hRoundBox(xx,yy,w,h,r,grey(228+hb),grey(186+hb),grey(108+hb*.5));
    g.save();
    g.beginPath();g.roundRect(xx-.6,yy-.6,w+1.2,h+1.2,r);g.fillStyle='#4f4c46';g.fill();
    g.beginPath();g.roundRect(xx,yy,w,h,r);g.clip();
    grad(xx,yy,w,h,rgb(luma+warm+6,luma+6,luma-warm+4),rgb(luma+warm-7,luma-7,luma-warm-7));
    for(let k=0;k<3;k++)cloudDot(xx+(.15+R()*.7)*w,yy+(.15+R()*.7)*h,Math.min(w,h)*(.28+R()*.28),R()<.5,.10);
    g.beginPath();g.roundRect(xx+.8,yy+.8,w-1.6,h-1.6,Math.max(1,r-.5));
    g.strokeStyle='rgba(72,66,58,0.28)';g.lineWidth=2.4;g.stroke();
    line(xx+2,yy+1.6,xx+w-2,yy+1.6,1.8,'rgba(255,252,246,0.26)');
    line(xx+1.6,yy+2,xx+1.6,yy+h-2,1.5,'rgba(255,252,246,0.18)');
    g.restore();
  });
  fleck(10000,1.4,.38,.19);fleck(2600,1.6,.48,.14,hg);
  finish(S.slabs,12,null,'hcan');
  {
    const tn=makeTileNoise(809),px=g.createImageData(N,N),inv=1/N;
    for(let y=0;y<N;y++){
      const v=y*inv,row=y*N;
      for(let x=0;x<N;x++){
        const u=x*inv,m=tn.fbm(u,v,4,3),cl=tn.val(u,v,16),tuft=tn.val(u,v,64);
        const p=(row+x)*4;
        px.data[p]=(122+(m-.5)*34+(cl-.5)*14)|0;
        px.data[p+1]=(148+(m-.5)*32+(cl-.5)*16)|0;
        px.data[p+2]=(96+(m-.5)*24+(cl-.5)*10)|0;
        px.data[p+3]=255;
        customH[row+x]=.44+(cl-.5)*.38+(tuft-.5)*.28+(m-.5)*.20;
      }
    }
    g.putImageData(px,0,0);
    const cols=['#29431d52','#6a8d3c56','#cad47858','#192d1956','#9eb95854'];
    const segs=[[],[],[],[],[]];
    for(let i=0;i<44000;i++){
      const x=R()*N,y=R()*N,v=R(),dx=(R()-.5)*7.5,dy=-(2.5+R()*6.5),cx=x+dx*.35+(R()-.5)*2.5,cy=y+dy*.45;
      const ci=v<.25?0:v<.50?1:v<.72?2:v<.88?3:4;
      segs[ci].push(x,y,cx,cy,x+dx,y+dy);
      const ix=((x+dx*.5)&511),iy=((y+dy*.5)&511);
      customH[iy*N+ix]=Math.min(1,customH[iy*N+ix]+(ci===2?.10:.06));
    }
    g.lineWidth=1.6;
    for(let c=0;c<5;c++){
      const s=segs[c];
      g.strokeStyle=cols[c];g.beginPath();
      for(let i=0;i<s.length;i+=6){g.moveTo(s[i],s[i+1]);g.quadraticCurveTo(s[i+2],s[i+3],s[i+4],s[i+5])}
      g.stroke();
    }
    finish(S.grass,14,null,customH);
  }
  {
    const tn=makeTileNoise(823);
    box(0,0,N,N,'#d7c9b4');
    box(0,0,N,N,'#808080',hg);
    for(let i=0;i<24;i++)circleWrap(R()*N,R()*N,22+R()*32,R()<.5?'rgba(255,248,236,0.065)':'rgba(84,68,48,0.055)');
    fleck(6000,3.0,.56,.22);
    const pebCols=['#ebe2d2','#c2b199','#948069','#d6c7b2'];
    for(let i=0;i<2400;i++){
      const x=R()*N,y=R()*N,rad=.9+R()*2.1,ang=R()*TAU,ci=(R()*4)|0;
      const pts=[];
      for(let k=0;k<4;k++){
        const a=ang+k*TAU*.25+(R()-.5)*.4,rr=rad*(.7+R()*.55);
        pts.push([Math.cos(a)*rr,Math.sin(a)*rr]);
      }
      wrapDraw(x-rad*1.6,y-rad*1.6,rad*3.2,rad*3.2,(ox,oy)=>{
        const bx=ox+rad*1.6,by=oy+rad*1.6;
        g.fillStyle='rgba(36,24,14,0.18)';g.beginPath();
        g.moveTo(bx+pts[0][0]+.6,by+pts[0][1]+.9);
        for(let k=1;k<4;k++)g.lineTo(bx+pts[k][0]+.6,by+pts[k][1]+.9);
        g.fill();
        g.fillStyle=pebCols[ci];g.beginPath();
        g.moveTo(bx+pts[0][0],by+pts[0][1]);
        for(let k=1;k<4;k++)g.lineTo(bx+pts[k][0],by+pts[k][1]);
        g.fill();
        hg.fillStyle=grey(164+ci*12);hg.beginPath();
        hg.moveTo(bx+pts[0][0],by+pts[0][1]);
        for(let k=1;k<4;k++)hg.lineTo(bx+pts[k][0],by+pts[k][1]);
        hg.fill();
      });
    }
    const ha=hg.getImageData(0,0,N,N).data,inv=1/N;
    for(let y=0;y<N;y++){
      const v=y*inv,row=y*N,rOff=y*N*4;
      for(let x=0;x<N;x++){
        const u=x*inv,mac=tn.fbm(u,v,4,3)-.5,grit=tn.val(u,v,64)-.5;
        customH[row+x]=ha[rOff+x*4]*(1/255)*.62+.19+mac*.32+grit*.18;
      }
    }
    finish(S.earth,15,null,customH);
  }
  masonry(4,7,2.8,.62,true,true,{bevel:6.5,kind:'ashlar'});
  fleck(6000,3.2,.31,.16);fleck(15000,1.2,.23,.27);fleck(4200,2.4,.45,.19,hg);
  finish(S.ashlar,17,null,'hcan');
  const display=(id,mid=true)=>{
    grad(0,0,N,N,'#28566d68','#1223366e');
    for(let i=0;i<5;i++){
      const x=-55+i*136,y=[212,182,154,184,197][i];
      box(x,y,137,226,'#8796a423');box(x,y-6,139,8,'#b9ad9645');
      for(let j=0;j<2;j++)box(x+18+j*62,y+25,41,79,'#19304341');
    }
    for(let x of [-281,-212,124,206])line(x,494,x+407,0,x===-281?87:30,'#f0fcff0e');
    grad(0,0,N,78,'#080810ba','#0c0c1000');
    box(0,0,N,N,'#242424',hg);
    for(const x of (mid?[9,256,503]:[9,503])){
      box(x-9,0,18,N,'#21262a');box(x-7,0,14,N,'#2c3339');box(x-8,0,2.5,N,'#6f6154');
      box(x-9,0,18,N,'#9a9a9a',hg);box(x-5,0,10,N,'#dcdcdc',hg);
    }
    box(0,0,N,24,'#25272a');line(0,23,N,23,2,'#504c47');
    box(0,480,N,32,'#25282a');box(0,468,N,12,'#4c443c');line(0,469,N,469,2,'#7c7063');
    box(0,0,N,24,'#d2d2d2',hg);box(0,468,N,44,'#cacaca',hg);
    finish(id,6,null,'hcan');
  };
  grad(0,0,N,N,'#25323e','#5e5248');
  for(let i=0;i<4;i++){
    const y=110+i*86;
    box(18,y-3,476,10,'#3e2c22');line(18,y-3,494,y-3,2,'#82634b');
    for(let j=0;j<13;j++){
      const x=28+j*36,bw=16+R()*12,bh=24+R()*22;
      const col=choose(R,['#c5975e','#5e433a','#aa5e45','#836849','#355662','#b89465','#8b463d']);
      if(j%5===2){
        circle(x+10,y-14,10,col);box(x+5,y-30,10,16,col);
      }else{
        box(x,y-3-bh,bw,bh,col);
        line(x+2,y-bh+2,x+bw-2,y-bh+2,1.5,'#ffffff32');
        line(x+1,y-3-bh,x+1,y-3,1.5,'#00000038');
      }
    }
  }
  for(const x of [140,372]){
    const gl=g.createRadialGradient(x,42,3,x,42,60);
    gl.addColorStop(0,'#ffe19b6e');gl.addColorStop(1,'#ffe19b00');
    circle(x,42,60,gl);circle(x,42,10,'#f6df9e');
  }
  display(S.shop);
  for(let i=0;i<16;i++){
    const y=i*32;
    box(0,y,N,32,'#ffffff');
    g.save();g.translate(256,y+16);g.scale(1,.60);
    text(shopNames[i],0,1,39,'#231e1a','Georgia',480);
    g.restore();
  }
  finish(S.sign);
  for(let atlas=0;atlas<6;atlas++){
    for(let i=0;i<16;i++){
      const y=i*32;
      box(0,y,N,32,'#13232a');
      g.save();g.translate(256,y+16);g.scale(1,.646);
      text(labels[i+16*atlas],0,1,39,'#fff2dc','"Manrope",Arial',466,'800');
      g.restore();
    }
    finish(labelLayer(atlas));
  }
  // Face lettering is separate from the background of the directory signs.
  // Normalise the width of each word so it can be mounted on curved façades.
  for(let atlas=0;atlas<8;atlas++){
    box(0,0,N,N,'#000');
    for(let i=0;i<8;i++){
      const n=48+atlas*8+i;
      g.save();g.font=n===96||n===97?'900 62px "Arial Black",Arial':'800 61px Manrope,Arial';g.fillStyle='white';
      g.textBaseline='middle';g.textAlign='center';
      const text=labels[n];
      g.translate(256,i*64+32);g.scale(488/g.measureText(text).width,.94);
      if(n===96||n===97){g.lineWidth=2;g.strokeStyle='white';g.strokeText(text,0,1.51)}
      g.fillText(text,0,1.51);
      g.restore();
    }
    finish(S.words+atlas);
  }
  circle(256,256,254,'#362e26');circle(256,256,237,'#dfd5ba');circle(256,256,221,'#f4eedc');
  for(let j=0;j<12;j++){
    const a=j*TAU/12;
    text(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][j],256+Math.sin(a)*179,256-Math.cos(a)*179,43,'#382926');
  }
  line(256,256,168,173,16,'#34261b');line(256,256,344,119,10,'#34261b');circle(256,256,20,'#382924');finish(S.clock);
  {
    const tn=makeTileNoise(751),px=g.createImageData(N,N),inv=1/N;
    for(let y=0;y<N;y++){
      const v=y*inv,row=y*N;
      for(let x=0;x<N;x++){
        const u=x*inv;
        const w1=tn.fbm(u+Math.sin(v*TAU)*.08,v*2,4,3);
        const w2=tn.val(u*2+w1*.2,v*4,16);
        const crest=Math.pow(Math.max(0,1-Math.abs(w2-.5)*4.2),2);
        const r=174+w1*24+crest*42,gr=198+w1*22+crest*40,bl=204+w1*20+crest*38;
        const p=(row+x)*4;
        px.data[p]=r>255?255:r|0;px.data[p+1]=gr>255?255:gr|0;px.data[p+2]=bl>255?255:bl|0;px.data[p+3]=255;
      }
    }
    g.putImageData(px,0,0);
    finish(S.water,8);
  }
  {
    box(0,0,N,N,'#352e27');
    box(0,0,N,N,'#141414',hg);
    const step=32,w=9;
    const drawBar=(x0,y0,x1,y1,col,hi,lo)=>{
      line(x0+2,y0+3,x1+2,y1+3,w+3,'rgba(12,8,6,0.45)');
      line(x0,y0,x1,y1,w,col);
      line(x0-1,y0-1,x1-1,y1-1,2,hi);
      line(x0+1,y0+1,x1+1,y1+1,2,lo);
      line(x0,y0,x1,y1,w,'#b8b8b8',hg);
      line(x0-1,y0-1,x1-1,y1-1,w*.45,'#e2e2e2',hg);
    };
    for(let j=-16;j<32;j++)drawBar(j*step,0,j*step+N,N,'#9a7250','#b88c65','#6d4f37');
    for(let j=-16;j<32;j++)drawBar(j*step,0,j*step-N,N,'#ac7f55','#cca073','#77553b');
    for(let k=-16;k<32;k++)for(let m2=0;m2<32;m2++){
      if(m2&1)continue;
      const iy=m2*(step*.5);
      const cx=k*step+iy;
      for(const ox of cx<24?[0,N]:cx>N-24?[0,-N]:[0]){
        drawBar(cx+ox-9,iy-9,cx+ox+9,iy+9,'#9a7250','#b88c65','#6d4f37');
      }
    }
    finish(S.crivos,6,null,'hcan');
  }
  finish(S.darkWindow,5,glazedWindow('#22262c','#3c3330',true),'hcan');
  box(0,0,N,N,'#d5222d');box(0,0,N*.4,N,'#087550');
  circle(205,256,117,'#f1c440');circle(205,256,103,'#b53a2a');circle(205,256,75,'#fff5d5');
  for(const [x,y] of [[0,0],[-45,0],[45,0],[0,-44],[0,44]])circle(205+x,256+y,15,'#17436f');
  finish(S.flag);
  masonry(8,21,3.2,.18,true,true,{bevel:3.0,kind:'brick'});
  fleck(5500,1.6,.35,.15);fleck(2600,1.6,.45,.15,hg);
  finish(S.brick,13,null,'hcan');
  box(0,0,N,N,'#69645b');fleck(2400,1.3,.25,.15);
  box(0,0,N,N,'#1c1c1c',hg);
  {
    const M=22,S2=N/M,gap=2.3;
    for(let j=0;j<M;j++)for(let i=0;i<M;i++){
      const dx=Math.abs(i-11),dy=Math.abs(j-11),m=dx+dy;
      const basalt=i===0||j===0||Math.abs(m-7)<=.55||m<=2.1||(dx===1&&dy===1);
      const jx=(R()-.5)*1.4,jy=(R()-.5)*1.4;
      const w=S2-gap+(R()-.5)*1.2,h=S2-gap+(R()-.5)*1.2;
      const x=i*S2+gap*.5+jx,y=j*S2+gap*.5+jy;
      const luma=basalt?80+R()*16:223+R()*20,warm=basalt?-4:5+R()*6;
      const cIn=rgb(luma+warm+9,luma+8,luma-warm+6),cOut=rgb(luma+warm-22,luma-23,luma-warm-24);
      const hj=(R()-.5)*16;
      wrapDraw(x,y,w,h,(xx,yy)=>dome(xx,yy,w,h,3.2,cIn,cOut,hj));
    }
  }
  fleck(6000,1.1,.35,.14);finish(S.calçada,12,null,'hcan');
  box(0,0,N,N,'#f7f3e5');box(0,0,54,N,'#235691');text('P',26,410,85,'white','Arial',35);
  g.save();g.translate(286,250);g.scale(1,2.2);text('83 • LX • 21',0,0,155,'#19212d','Arial',410);g.restore();finish(S.number);
  box(0,0,N,N,'#eee8d7');g.strokeStyle='#255087';g.lineWidth=14;g.strokeRect(16,16,480,480);
  text('RUA',256,100,77,'#214272');text('D. DIOGO',256,248,112,'#214272','Georgia',442);text('DE SOUSA',256,384,100,'#214272','Georgia',442);finish(S.plate);
  grad(0,0,N,N,'#092937','#124f58');text('BRAGA',256,218,122,'#f4ecda','Arial');text('M U N I C I P A L',256,341,42,'#e4ad43','Arial');finish(S.screen);
  {
    const sw=N/8;
    for(let i=0;i<8;i++){
      const x=i*sw;
      box(x,0,sw,N,i%2?'#f6ebd7':'#c24f35');
      grad(x,0,sw,N,'rgba(36,20,14,0.12)','rgba(255,250,240,0.08)',false);
      line(x+3,0,x+3,N,1.2,'rgba(255,250,240,0.22)');
      line(x+sw-3,0,x+sw-3,N,1.2,'rgba(44,24,18,0.18)');
    }
    for(let k=0;k<N;k+=4){
      line(0,k,N,k,1.0,'rgba(36,24,18,0.045)');
      line(k,0,k,N,1.0,'rgba(255,250,240,0.035)');
    }
    const tn=makeTileNoise(781),inv=1/N;
    for(let y=0;y<N;y++){
      const v=y*inv,row=y*N,weft=Math.sin(y*TAU*.25)*.028;
      for(let x=0;x<N;x++){
        const u=(x%sw)/sw,sag=1-Math.sin(u*Math.PI);
        const warp=Math.sin(x*TAU*.25)*.028;
        const seam=(x%sw<3||x%sw>sw-3)?.06:0;
        const crease=(tn.val(x*inv,v,16)-.5)*.10;
        customH[row+x]=.42+.28*sag+seam+warp+weft+crease;
      }
    }
    finish(S.canopy,6,null,customH);
  }
  box(0,0,N,N,'#535049');fleck(1800,1.4,.28,.12);
  box(0,0,N,N,'#222222',hg);
  paveCourses(4,5,3.6,.06,true,(xx,yy,w,h)=>{
    const luma=208+R()*24,warm=(R()-.35)*9,r=3.6,hb=(R()-.5)*12;
    hRoundBox(xx,yy,w,h,r,grey(224+hb),grey(184+hb),grey(108));
    g.save();
    g.beginPath();g.roundRect(xx-.8,yy-.8,w+1.6,h+1.6,r);g.fillStyle='#6c6860';g.fill();
    g.beginPath();g.roundRect(xx,yy,w,h,r);g.clip();
    grad(xx,yy,w,h,rgb(luma+warm+5,luma+5,luma-warm+4),rgb(luma+warm-6,luma-6,luma-warm-6));
    for(let k=0;k<3;k++)cloudDot(xx+(.15+R()*.7)*w,yy+(.15+R()*.7)*h,Math.min(w,h)*(.28+R()*.28),R()<.5,.09);
    g.beginPath();g.roundRect(xx+.8,yy+.8,w-1.6,h-1.6,Math.max(1,r-.5));
    g.strokeStyle='rgba(64,60,54,0.22)';g.lineWidth=2.4;g.stroke();
    line(xx+2,yy+1.6,xx+w-2,yy+1.6,1.6,'rgba(255,252,246,0.24)');
    g.restore();
  });
  fleck(12000,1.4,.32,.15);fleck(2600,1.6,.48,.14,hg);
  finish(S.sidewalk,12,null,'hcan');
  box(0,0,N,N,'#dcd7cd');
  box(N*.5,0,N*.5,N,'#d5cfc5');
  box(0,0,N,N,'#d4d4d4',hg);
  for(let i=0;i<160;i++){
    const y=R()*N,len=40+R()*160,x=R()*N;
    const c=R()<.5?'rgba(255,252,246,0.06)':'rgba(64,58,50,0.06)';
    line(x,y,x+len,y,1+R()*1.2,c);
    if(x+len>N)line(x-N,y,x+len-N,y,1+R()*1.2,c);
  }
  for(const jx of [0,N*.5]){
    for(const dx of jx===0?[0,N]:[jx]){
      box(dx-2.5,0,5,N,'#59554e');
      box(dx-3,0,6,N,'#363636',hg);
      grad(dx-12,0,9,N,'rgba(255,252,246,0)','rgba(255,252,246,0.22)',false);
      grad(dx+3,0,9,N,'rgba(52,46,40,0.20)','rgba(52,46,40,0)',false);
      grad(dx-10,0,7,N,'#d4d4d4','#9a9a9a',false,hg);
      grad(dx+3,0,7,N,'#9a9a9a','#d4d4d4',false,hg);
    }
  }
  fleck(13000,1.4,.42,.24);fleck(6000,1.8,.48,.22,hg);
  finish(S.kerb,14,null,'hcan');
  box(0,0,N,N,'#3a2d21');
  box(0,0,N,N,'#1c1c1c',hg);
  {
    const rows=8,H=N/rows,gap=3.6;
    for(let j=0;j<rows;j++){
      const split=((j*.37+.19)%1)*N,split2=(split+N*.5)%N;
      const segs=[split,split2].sort((a,b)=>a-b);
      const spans=[[segs[0],segs[1]-segs[0]],[segs[1],N-segs[1]+segs[0]]];
      for(const [sx,sw] of spans){
        const luma=188+R()*32,c=rgb(luma+14,luma+2,luma-16),hb=(R()-.5)*14;
        const y=j*H+gap*.5,h=H-gap;
        wrapDraw(sx+1.5,y,sw-3,h,(xx,yy)=>{
          hRoundBox(xx,yy,sw-3,h,2,grey(220+hb),grey(176+hb),'#686868');
          g.save();
          g.beginPath();g.roundRect(xx,yy,sw-3,h,2);g.clip();
          box(xx,yy,sw-3,h,c);
          for(let k=0;k<20;k++){
            const gy=yy+2+R()*(h-4),amp=(R()-.5)*6;
            g.beginPath();g.moveTo(xx,gy);g.bezierCurveTo(xx+(sw-3)*.33,gy+amp,xx+(sw-3)*.66,gy-amp,xx+sw-3,gy);
            g.lineWidth=.9+R()*1.2;g.strokeStyle=R()<.5?'rgba(62,42,24,0.14)':'rgba(255,244,225,0.09)';g.stroke();
            hg.beginPath();hg.moveTo(xx,gy);hg.bezierCurveTo(xx+(sw-3)*.33,gy+amp,xx+(sw-3)*.66,gy-amp,xx+sw-3,gy);
            hg.lineWidth=1.0;hg.strokeStyle=R()<.5?'rgba(32,32,32,0.16)':'rgba(255,255,255,0.12)';hg.stroke();
          }
          grad(xx,yy,sw-3,6,'rgba(255,248,236,0.14)','rgba(255,248,236,0)');
          grad(xx,yy+h-7,sw-3,7,'rgba(44,30,18,0)','rgba(44,30,18,0.22)');
          for(const nx of [xx+8,xx+sw-11])for(const ny of [yy+11,yy+h-11]){
            circleWrap(nx,ny,2.3,'#42382e');
            circleWrap(nx-.4,ny-.4,1.0,'#887864');
            circleWrap(nx,ny,2.5,'#484848',hg);
          }
          g.restore();
        });
      }
    }
  }
  finish(S.woodDeck,9,null,'hcan');
  {
    const tn=makeTileNoise(904),px=g.createImageData(N,N),inv=1/N;
    for(let y=0;y<N;y++){
      const v=y*inv,row=y*N;
      for(let x=0;x<N;x++){
        const u=x*inv;
        const wx=tn.fbm(u,v,4,3)*0.22,wy=tn.fbm(u+.37,v+.61,4,3)*0.22;
        const cloud=tn.fbm(u,v,4,3);
        const d1=Math.abs(tn.fbm(u+wx,v+wy,2,4)-.5);
        const v1=Math.pow(Math.max(0,1-d1*11),2.8);
        const d2=Math.abs(tn.fbm(u*2-wy*.8,v*2+wx*.8,4,3)-.5);
        const v2=Math.pow(Math.max(0,1-d2*14),3.0)*.55;
        const vein=Math.min(1,v1+v2);
        const base=243+(cloud-.5)*12;
        const p=(row+x)*4;
        px.data[p]=(base-vein*34)|0;px.data[p+1]=(base-2-vein*38)|0;px.data[p+2]=(base-7-vein*44)|0;px.data[p+3]=255;
        customH[row+x]=.58+(cloud-.5)*.20-vein*.32;
      }
    }
    g.putImageData(px,0,0);
    fleck(3600,6,.4,.06);
    finish(S.marble,7,null,customH);
  }
  masonry(2,4,2.0,.38,false,true,{bevel:4.5,kind:'stone'});
  fleck(6400,4,.4,.11);fleck(13500,1.3,.28,.25);fleck(3000,2.0,.48,.15,hg);
  finish(S.stone,14,null,'hcan');
  // Four distinct shopfronts. The reflections are layered over the displays
  // so the pane still reads as glass at grazing angles.
  const pendant=(x,y)=>{
    line(x,0,x,y,4,'#27211e');
    const light=g.createRadialGradient(x,y,3,x,y,67);
    light.addColorStop(0,'#ffb35a9a');light.addColorStop(1,'#ffb35a00');
    circle(x,y,67,light);circle(x,y,14,'#fff0ab');
    g.beginPath();g.ellipse(x,y-2,33,23,0,Math.PI,0);g.fillStyle='#653e24';g.fill();
    line(x-33,y-2,x+33,y-2,4,'#e1b467');
  };
  const oval=(x,y,w,h,c,angle=0)=>{
    g.beginPath();g.ellipse(x,y,w,h,angle,0,TAU);g.fillStyle=c;g.fill();
  };
  grad(0,0,N,N,'#261e20','#b98451');
  box(0,211,N,268,'#422a1e');
  for(let x=10;x<511;x+=12)line(x,224,x,450,3,'#765840');
  box(0,215,N,12,'#ba8144');
  for(const x of [130,376]){
    box(x-56,76,112,113,'#412f26');box(x-50,81,100,103,'#b6ad8c');
    box(x-42,89,84,86,'#4d6c6d');circle(x+23,114,10,'#ecc997');
    for(let j=0;j<5;j++)box(x-40+j*16,139-R()*15,14,30+17*R(),'#e8c19c');
    pendant(x-51,112);
  }
  for(const x of [133,386]){
    for(const s of [-1,1]){
      const u=x+s*89;
      for(const t of [-1,1])line(u+t*17,357,u+t*23,477,9,'#231d18');
      line(u+17*s,366,u+25*s,295,10,'#31221a');
      box(u-31,354,62,11,'#aa683f');box(u-26,293,56,22,'#73422a');
    }
    box(x-7,309,14,145,'#30241e');box(x-38,447,76,12,'#251d1b');
    oval(x,309,83,12,'#664032');oval(x,300,84,10,'#e4be87');
    oval(x-19,297,23,6,'#fbedd6');box(x-33,280,27,17,'#f4e3cc');
    oval(x-20,280,14,4,'#482b20');
    box(x+19,271,17,28,'#96ac92');
    for(let j=0;j<6;j++)oval(x+27+Math.sin(j)*13,262+Math.cos(j)*9,9,16,j%2?'#638040':'#546c2d',j);
  }
  display(S.cafe);
  grad(0,0,N,N,'#251919','#b88650');
  for(const x of [132,380])pendant(x,86);
  for(const [cx,lbl] of [[132,'PÃO QUENTE'],[380,'PASTELARIA']]){
    box(cx-92,58,184,74,'#2c302e');box(cx-86,63,172,64,'#57392b');
    text(lbl,cx,96,24,'#fce5b5','Georgia',160);
  }
  for(let j=0;j<3;j++){
    const y=241+j*88;
    grad(5,y-76,502,78,'#422820','#cc9451');
    for(let k=0;k<7;k++){
      const x=40+k*72;
      if(j===0){
        oval(x,y-38,16,44,'#e2a04b',.5);
        for(let l=0;l<3;l++)line(x-3+l*10,y-23-l*17,x+10+l*10,y-22-l*17,4,'#ffe1a3');
      }else if(j===1){
        oval(x,y-24,33,22,'#bc7238');oval(x,y-29,29,17,'#e99e54');
        for(const s of [-1,0,1])line(x-5+s*13,y-24,x+4+s*13,y-40,4,'#ffe8b7');
      }else{
        oval(x,y-22,27,20,'#b5773c');oval(x,y-27,24,14,'#f6d881');circle(x+4,y-27,6,'#aa5c30');
      }
    }
    box(0,y-3,N,17,'#452d21');box(0,y,N,5,'#eed3a5');
    for(const u of [118,367])box(u,y-12,32,14,'#fbf2da');
  }
  box(0,433,N,43,'#795338');display(S.bakery);
  grad(0,0,N,N,'#655e53','#c8bc9c');box(0,387,N,125,'#65503f');
  for(let j=0;j<2;j++){
    const x=j*250+34;box(x,102,187,224,'#1d2025');box(x+7,109,173,210,'#eee8df');
    grad(x+20,122,147,163,'#393b42','#d8d8ce');
    for(let i=0;i<8;i++){
      const u=x+20+i*18,v=235-R()*59;
      box(u,v,18,285-v,choose(R,['#847c70','#a1a09a','#494846']));
      for(let k=0;k<3;k++)box(u+5,v+6+k*14,7,10,'#24242a');
    }
    box(x+79,148,29,137,'#c7c3b6');box(x+75,168,38,7,'#ede3d9');circle(x+94,161,8,'#36383a');
    box(x+75,294,39,4,'#636053');
    line(x+84,23,x+84,49,10,'#131413');
    grad(x+26,45,139,151,'#ffdda24e','#ffffff00');
  }
  display(S.gallery);
  grad(0,0,N,N,'#342721','#b5976a');
  for(let i=0;i<2;i++){
    const x=22+i*248;
    box(x,50,213,322,'#2f4246');
    grad(x+6,63,201,300,'#3f505a','#1e2630');
    box(x,379,213,84,'#5c4531');
    box(x+6,385,201,70,'#38291f');
    pendant(x+127,104);
  }
  display(S.shopDoor);
  box(0,0,N,N,'#172f2e');g.strokeStyle='#e2d6ae';g.lineWidth=4;g.strokeRect(16,16,N-32,N-32);
  text('MENU',256,79,67,'#fff0bc','Georgia',460,'400');
  line(90,128,422,128,4,'#c3b994');
  for(const [i,label] of ['Café','Galão','Pastel de nata','Sumo de laranja'].entries()){
    text(label,255,177+i*71,43,'#e1e3cc','Georgia',443,'400');
  }
  for(const u of [230,255,280])circle(u,461,6,'#d7ad73');
  finish(S.chalk,17);
  const curtainHalf=(xOut,dir)=>{
    g.beginPath();
    g.moveTo(xOut,14);
    g.lineTo(xOut+dir*205,14);
    g.bezierCurveTo(xOut+dir*168,145,xOut+dir*96,225,xOut+dir*108,335);
    g.quadraticCurveTo(xOut+dir*122,425,xOut+dir*138,496);
    g.lineTo(xOut,496);
    g.closePath();
  };
  const sashMask=captureAlphaMask(()=>{
    g.fillStyle='#fff';
    for(let j=0;j<2;j++)for(let i=0;i<2;i++)g.fillRect(25+i*236,24+j*234,222,221);
    g.fillStyle='#727272';
    curtainHalf(22,1);g.fill();
    curtainHalf(490,-1);g.fill();
    g.fillStyle='#000';
    for(const x of [6,247,489])g.fillRect(x,0,17,N);
    g.fillRect(0,116,N,12);g.fillRect(0,244,N,14);g.fillRect(0,367,N,13);
    g.fillRect(0,0,N,16);g.fillRect(0,494,N,18);
  });
  glazedWindow('#283c48','#e9dfc6',false);
  for(const [xOut,dir] of [[22,1],[490,-1]]){
    g.save();
    curtainHalf(xOut,dir);
    g.clip();
    grad(0,14,N,482,'#efe7d6de','#d4c7acde');
    for(let k=0;k<36;k++){
      const t=k/36,px=xOut+dir*(t*206);
      const fold=0.5+0.5*Math.sin(t*Math.PI*12.5);
      grad(px-dir*3.5,14,7.5,482,'rgba(112,92,68,'+(0.04+fold*0.14).toFixed(3)+')','rgba(255,250,238,'+(0.10+(1-fold)*0.18).toFixed(3)+')',false);
    }
    for(let y=18;y<492;y+=5)line(0,y,N,y,1,'rgba(255,252,244,0.06)');
    g.strokeStyle='rgba(255,251,242,0.58)';g.lineWidth=3.2;
    g.beginPath();g.moveTo(xOut+dir*205,14);g.bezierCurveTo(xOut+dir*168,145,xOut+dir*96,225,xOut+dir*108,335);
    g.quadraticCurveTo(xOut+dir*122,425,xOut+dir*138,496);g.stroke();
    g.restore();
  }
  for(const x of [6,247,489]){box(x,0,17,N,'#e7d5bb');box(x,0,17,N,'#d8d8d8',hg)}
  for(const [ry,rh] of [[116,12],[244,14],[367,13]]){box(0,ry,N,rh,'#e9d8b8');box(0,ry,N,rh,'#dadada',hg)}
  grad(0,0,N,54,'#04050b90','#05060800');
  finish(S.sash,5,sashMask,'hcan');
  box(0,0,N,N,'#656e73');
  box(0,0,N,N,'#343434',hg);
  for(let y=0;y<16;y++)for(let x=-1;x<8;x++){
    const u=x*64+(y%2?32:0),v=y*32,hb=(R()-.5)*12;
    hRoundBox(u+1.5,v+1.5,61,29,2,grey(208+hb),grey(170+hb),'#707070');
    box(u+1,v+1,62,30,y%3?'#2a323c':'#252e38');
    line(u+2,v+2,u+62,v+2,1.6,'#4b5b6b');
    line(u+2,v+30,u+62,v+30,1.4,'#181d24');
  }
  finish(S.tunnel,5,null,'hcan');
  {
    box(0,0,N,N,'#595a66');
    box(0,0,N,N,'#888888',hg);
    for(let j=0;j<4;j++)for(let i=0;i<2;i++){
      const x=i*256,y=j*128,shade=84+(R()-.5)*12;
      hRoundBox(x+2,y+2,252,124,2,'#c8c8c8','#a8a8a8','#525252');
      box(x+2,y+2,252,124,rgb(shade,shade+1,shade+11));
      line(x+3,y+3,x+253,y+3,1.5,'rgba(255,255,255,0.10)');
      for(const tx of [x+44,x+212])for(const ty of [y+32,y+96]){
        circleWrap(tx,ty,3.5,'#3c3f4a');circleWrap(tx,ty,3.8,'#464646',hg);
      }
    }
    for(let i=0;i<24;i++)circleWrap(R()*N,R()*N,16+R()*26,R()<.5?'rgba(32,34,44,0.08)':'rgba(155,158,175,0.06)');
    fleck(5800,1.6,.42,.22);fleck(2800,1.6,.46,.16,hg);
    finish(S.bore,8,null,'hcan');
  }
  makeAlphabets(g,finish);
  makeFinishes({g,hg,S,box,fleck,grad,line,masonry,paveCourses,finish,R,N,hRoundBox,wrapDraw,grey});
  makeFoliage(g,S,finish);
  groceryTexture(g);finish(S.groceries);
  displayTexture(g);finish(S.display);
  const aniso=software?1:Math.min(16,maxAniso||16);
  const nTex=software
    ?new T.DataArrayTexture(new Uint8Array([128,128]),1,1,1)
    :new T.DataArrayTexture(normalData,BN,BN,BUMP_CONFIG.length);
  nTex.format=T.RGFormat;
  nTex.magFilter=T.LinearFilter;
  nTex.minFilter=software?T.LinearFilter:T.LinearMipmapLinearFilter;
  nTex.wrapS=nTex.wrapT=T.RepeatWrapping;
  nTex.generateMipmaps=!software;
  nTex.anisotropy=software?1:Math.min(8,aniso);
  nTex.needsUpdate=true;
  return {...surfaceArrays(data,N,count,aniso),normals:layerUploads(nTex)};
}

const patchedShadowPars=T.ShaderChunk.shadowmap_pars_fragment.replace(
  [
    '\t\t\t\tshadow = (',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )',
    '\t\t\t\t) * 0.2;',
    '\t\t\t}',
    '\t\t\treturn mix( 1.0, shadow, shadowIntensity );',
    '\t\t}',
  ].join('\n'),
  [
    '\t\t\t\tshadow = 0.0;',
    '\t\t\t\tfor ( int i = 0; i < 8; i ++ ) {',
    '\t\t\t\t\tshadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 8, phi ) * radius, shadowCoord.z ) );',
    '\t\t\t\t}',
    '\t\t\t\tshadow *= 0.125;',
    '\t\t\t}',
    '\t\t\t#if NUM_DIR_LIGHT_SHADOWS < 2',
    '\t\t\tvec2 sEdge = min( shadowCoord.xy, 1.0 - shadowCoord.xy );',
    '\t\t\tshadow = mix( 1.0, shadow, smoothstep( 0.0, 0.12, min( sEdge.x, sEdge.y ) ) );',
    '\t\t\t#endif',
    '\t\t\treturn mix( 1.0, shadow, shadowIntensity );',
    '\t\t}',
    '\t\tfloat getShadowFast( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {',
    '\t\t\tfloat shadow = 1.0;',
    '\t\t\tshadowCoord.xyz /= shadowCoord.w;',
    '\t\t\t#ifdef USE_REVERSED_DEPTH_BUFFER',
    '\t\t\t\tshadowCoord.z -= shadowBias;',
    '\t\t\t#else',
    '\t\t\t\tshadowCoord.z += shadowBias;',
    '\t\t\t#endif',
    '\t\t\tbool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;',
    '\t\t\tif ( inFrustum && shadowCoord.z <= 1.0 ) {',
    '\t\t\t\tvec2 radius = shadowRadius / shadowMapSize;',
    '\t\t\t\tfloat phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;',
    '\t\t\t\tshadow = (',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +',
    '\t\t\t\t\ttexture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )',
    '\t\t\t\t) * 0.2;',
    '\t\t\t}',
    '\t\t\treturn mix( 1.0, shadow, shadowIntensity );',
    '\t\t}',
  ].join('\n')
);

const patchedLightsBegin=T.ShaderChunk.lights_fragment_begin.replace(
  [
    '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',
    '\tDirectionalLight directionalLight;',
    '\t#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0',
    '\tDirectionalLightShadow directionalLightShadow;',
    '\t#endif',
    '\t#pragma unroll_loop_start',
    '\tfor ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {',
    '\t\tdirectionalLight = directionalLights[ i ];',
    '\t\tgetDirectionalLightInfo( directionalLight, directLight );',
    '\t\t#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )',
    '\t\tdirectionalLightShadow = directionalLightShadows[ i ];',
    '\t\tdirectLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
    '\t\t#endif',
    '\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    '\t}',
    '\t#pragma unroll_loop_end',
    '#endif',
  ].join('\n'),
  [
    '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',
    '\tDirectionalLight directionalLight;',
    '\t#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0',
    '\tDirectionalLightShadow directionalLightShadow;',
    '\t#endif',
    '\t#pragma unroll_loop_start',
    '\tfor ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {',
    '\t\t#if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS >= 2 )',
    '\t\t\t#if ( UNROLLED_LOOP_INDEX == 0 )',
    '\t\t\t\tdirectionalLight = directionalLights[ 0 ];',
    '\t\t\t\tgetDirectionalLightInfo( directionalLight, directLight );',
    '\t\t\t\tif ( directLight.visible && receiveShadow ) {',
    '\t\t\t\t\tvec3 _csmC0 = vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w;',
    '\t\t\t\t\tbool _csmIn0 = all( bvec4( _csmC0.x > 0.0, _csmC0.x < 1.0, _csmC0.y > 0.0, _csmC0.y < 1.0 ) ) && _csmC0.z >= 0.0 && _csmC0.z <= 1.0;',
    '\t\t\t\t\tvec2 _csmE0 = min( _csmC0.xy, 1.0 - _csmC0.xy );',
    '\t\t\t\t\tfloat _csmF0 = _csmIn0 ? smoothstep( 0.02, 0.16, min( _csmE0.x, _csmE0.y ) ) : 0.0;',
    '\t\t\t\t\tfloat _csmS0 = ( _csmF0 > 0.001 ) ? getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] ) : 1.0;',
    '\t\t\t\t\tfloat _csmS1 = 1.0;',
    '\t\t\t\t\tif ( _csmF0 < 0.999 ) {',
    '\t\t\t\t\t\tvec3 _csmC1 = vDirectionalShadowCoord[ 1 ].xyz / vDirectionalShadowCoord[ 1 ].w;',
    '\t\t\t\t\t\tbool _csmIn1 = all( bvec4( _csmC1.x > 0.0, _csmC1.x < 1.0, _csmC1.y > 0.0, _csmC1.y < 1.0 ) ) && _csmC1.z >= 0.0 && _csmC1.z <= 1.0;',
    '\t\t\t\t\t\tvec2 _csmE1 = min( _csmC1.xy, 1.0 - _csmC1.xy );',
    '\t\t\t\t\t\tfloat _csmF1 = _csmIn1 ? smoothstep( 0.0, 0.12, min( _csmE1.x, _csmE1.y ) ) : 0.0;',
    '\t\t\t\t\t\tif ( _csmF1 > 0.001 ) {',
    '\t\t\t\t\t\t\t#if defined( SHADOWMAP_TYPE_PCF )',
    '\t\t\t\t\t\t\tfloat _csmRaw1 = getShadowFast( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );',
    '\t\t\t\t\t\t\t#else',
    '\t\t\t\t\t\t\tfloat _csmRaw1 = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );',
    '\t\t\t\t\t\t\t#endif',
    '\t\t\t\t\t\t\t_csmS1 = mix( 1.0, _csmRaw1, _csmF1 );',
    '\t\t\t\t\t\t}',
    '\t\t\t\t\t}',
    '\t\t\t\t\tdirectLight.color *= mix( _csmS1, _csmS0, _csmF0 );',
    '\t\t\t\t}',
    '\t\t\t\tif ( outdoor > 0.5 && economy < 0.5 && weather.x < 0.92 ) directLight.color *= cloudShadow( vSurfacePosition, sunN, gameTime, daylight );',
    '\t\t\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    '\t\t\t#elif ( UNROLLED_LOOP_INDEX != 1 )',
    '\t\t\t\tdirectionalLight = directionalLights[ i ];',
    '\t\t\t\tgetDirectionalLightInfo( directionalLight, directLight );',
    '\t\t\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    '\t\t\t#endif',
    '\t\t#else',
    '\t\t\tdirectionalLight = directionalLights[ i ];',
    '\t\t\tgetDirectionalLightInfo( directionalLight, directLight );',
    '\t\t\t#if ( UNROLLED_LOOP_INDEX == 0 )',
    '\t\t\tif ( outdoor > 0.5 && economy < 0.5 && weather.x < 0.92 ) directLight.color *= cloudShadow( vSurfacePosition, sunN, gameTime, daylight );',
    '\t\t\t#endif',
    '\t\t\t#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )',
    '\t\t\tdirectionalLightShadow = directionalLightShadows[ i ];',
    '\t\t\tdirectLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
    '\t\t\t#endif',
    '\t\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',
    '\t\t#endif',
    '\t}',
    '\t#pragma unroll_loop_end',
    '#endif',
  ].join('\n')
);

const enhancedLambertPars=(isVehicle)=>[
  'varying vec3 vViewPosition;',
  'struct LambertMaterial {',
  '  vec3 diffuseColor;',
  '  float specularStrength;',
  '  float roughness;',
  '  float specStrength;',
  '  float f0;',
  '  float clearcoat;',
  '};',
  'void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {',
  '  float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
  '  vec3 irradiance = dotNL * directLight.color;',
  '  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  '  if ( material.specStrength > 0.001 && dotNL > 0.0 ) {',
  '    vec3 H = normalize( directLight.direction + geometryViewDir );',
  '    float nh = saturate( dot( geometryNormal, H ) );',
  '    float vh = 1.0 - saturate( dot( H, geometryViewDir ) );',
  '    float vh2 = vh * vh;',
  '    float vh5 = vh2 * vh2 * vh;',
  '    float r2 = max( 0.025, material.roughness * material.roughness );',
  '    float a2 = r2 * r2;',
  '    float denom = nh * nh * ( a2 - 1.0 ) + 1.0;',
  '    float D = a2 / ( PI * denom * denom + 1e-5 );',
  '    float fres = material.f0 + ( 1.0 - material.f0 ) * vh5;',
  '    float nv = max(.035,dot(geometryNormal,geometryViewDir));',
  '    float k = r2*.5;',
  '    float vis = .25/max(.045,mix(nv,1.,k)*mix(dotNL,1.,k));',
  '    float spec = min(D*fres*mix(.25,vis,.55), 5.0)*material.specStrength;',
  ...(isVehicle?[
    '    if ( material.clearcoat > 0.01 ) {',
    '      float cA2 = 0.00018;',
    '      float cDen = nh * nh * ( cA2 - 1.0 ) + 1.0;',
    '      float cD = cA2 / ( PI * cDen * cDen + 1e-5 );',
    '      float cFres = 0.04 + 0.96 * vh5;',
    '      spec += min( cD * cFres * 0.22, 8.5 ) * material.clearcoat;',
    '    }',
  ]:[]),
  '    reflectedLight.directDiffuse += directLight.color * dotNL * spec;',
  '  }',
  '}',
  'void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {',
  '  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  '}',
  '#define RE_Direct RE_Direct_Lambert',
  '#define RE_IndirectDiffuse RE_IndirectDiffuse_Lambert',
].join('\n');

const vertexExtra = 'varying vec3 vSurfacePosition;\nvarying vec3 vSurfaceNormal;\n';
const fragHeader = (tiles, follow, extra = []) => [
  ...(tiles ? [
    'uniform highp sampler2DArray tiles, tilesHigh;',
    'vec4 sampleTile(vec3 uv, vec2 dx, vec2 dy){',
    `  if(uv.z<${SURFACE_SPLIT-.5})return textureGrad(tiles,uv,dx,dy);`,
    `  return textureGrad(tilesHigh,vec3(uv.xy,uv.z-${SURFACE_SPLIT}.0),dx,dy);`,
    '}',
  ] : []),
  'uniform float daylight; uniform float amber; uniform float gameTime; uniform float outdoor;',
  'uniform vec3 sunDirection; uniform vec4 weather; uniform vec4 headlights; uniform vec3 travelDir;',
  ...(follow ? ['uniform vec4 followTarget;'] : []),
  LAMP_GRID_GLSL, 'varying vec3 vSurfacePosition;', ...extra, AERIAL_FOG_GLSL, CLOUD_SHADOW_GLSL,
].join('\n') + '\n';
const slimTexFragmentExtra = fragHeader(true, true);
const actorFragmentExtra = 'varying vec3 vSurfaceNormal; varying vec4 actorRest;\n'+fragHeader(false, false);
const cutawayGLSL = [
  'if(kind>=128.0){',
    'kind-=128.0;',
    'vec3 ray=followTarget.xyz-cameraPosition;',
    'vec3 offset=vSurfacePosition-cameraPosition;',
    'float length2=dot(ray,ray);',
    'if(followTarget.w>0.0 && length2<730.0 && length2>.04){',
      'float t=dot(ray,offset)/length2;',
      'if(t>-.06 && t<1.014){',
        'float radius=followTarget.w*mix(.60,1.,smoothstep(.0,.71,t));',
        'float inner=length(offset-ray*t)/radius;',
        'float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));',
        'if(noise>smoothstep(.81,1.34,inner))discard;',
      '}',
    '}',
  '}',
].join('\n');
const leafBarkGLSL = (guard) => [
  'if(kind=='+S.leaves+'.0 && uvv.y < -1.){',
    'matBark=pix.b; pix=mix(vec3(.46,.43,.40),vec3(1.26,1.22,1.14),matBark); matRough=.88; matSpec=.08;',
  '}else'+(guard?' if(kind=='+S.leaves+'.0 || kind=='+S.sprig+'.0)':'')+'{',
    'float blade=pix.r;',
    'float density=kind=='+S.leaves+'.0?blade:blade*clamp(1.47-length(uvv-.5)*2.1,0.,1.);',
    'if(density<.12)discard;',
    '#ifdef ALPHA_TO_COVERAGE',
      'diffuseColor.a=smoothstep(.12,.52,density);',
    '#else',
      'if(density<.149)discard;',
    '#endif',
    'matLeaf=blade;',
    'float leafShade=smoothstep(.16,.986,blade);',
    'pix=mix(vec3(.38,.47,.42),vec3(1.18,1.15,1.12),leafShade);',
    'matRough=.58;matSpec=.14;',
    '#if NUM_DIR_LIGHTS > 0',
      'float direct=max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction));',
      'float backSun=pow(max(0.,dot(-vv,sunN)),2.6);',
      'float rimSun=pow(max(0.,dot(-vv,sunN)),6.0);',
      'vec3 glow=directionalLights[0].color*(.009+.093*direct*direct*direct+(.11*backSun+.12*rimSun)*daylight)*(0.6+0.4*leafShade);',
      'totalEmissiveRadiance+=vColor.rgb*pix*glow*vec3(1.08,1.02,.79);',
    '#endif',
  '}',
].join('\n');
const foliageSample = [
  'float matRough = 0.85, matSpec = 0.08, matF0 = 0.04, matCav = 1.0, matCoat = 0.0, matLeaf = -1.0, matBark = -1.0;',
  'vec3 sunN = normalize(sunDirection); float viewDist = length(vViewPosition);',
  'vec3 vv = normalize(cameraPosition - vSurfacePosition); float kind = floor(vLayer.z + 0.5);',
  cutawayGLSL,
  'vec2 uvv = vLayer.xy; vec3 pix = vec3(1.0);',
  'if(kind=='+S.leaves+'.0 || kind=='+S.sprig+'.0){',
    'pix = sampleTile(vec3(uvv,kind),dFdx(uvv),dFdy(uvv)).rgb;',
    leafBarkGLSL(false),
  '}',
  'diffuseColor.rgb *= pix;',
].join('\n');
const propSample = [
  'float matRough = 0.80, matSpec = 0.10, matF0 = 0.04, matCav = 1.0, matCoat = 0.0;',
  'vec3 sunN = normalize(sunDirection); float viewDist = length(vViewPosition); float kind = floor(vLayer.z + 0.5);',
  cutawayGLSL,
  'vec3 pix = vec3(1.0);',
  'if(kind>0.5){',
    'vec2 uvv = vLayer.xy; vec2 duvX = dFdx(uvv), duvY = dFdy(uvv);',
    'if(kind==19.0)uvv += vec2(gameTime*.021,gameTime*.013);',
    'vec4 texSample = sampleTile(vec3(uvv,kind),duvX,duvY);',
    'pix = texSample.rgb; matCav = texSample.a;',
    'if(kind==2.0){matRough=.52;matSpec=.30;}',
    'else if(kind==9.0){totalEmissiveRadiance+=vColor.rgb*mix(1.9,2.5-daylight*1.9,outdoor);matRough=.2;matSpec=.4;}',
    'else if(kind==19.0){',
      'vec3 w2=sampleTile(vec3(uvv*1.47-vec2(gameTime*.017,gameTime*.023),19.0),duvX*1.47,duvY*1.47).rgb;',
      'pix=mix(pix,w2,.45);totalEmissiveRadiance+=vec3(.04,.12,.16)*daylight;matRough=.14;matSpec=.75;matF0=.03;',
    '}',
  '}else{',
    'vec2 pUV = vec2(vSurfacePosition.x + vSurfacePosition.y * .65, vSurfacePosition.z + vSurfacePosition.y * .77);',
    'float pM = csNoise(pUV * 2.8) * .65 + csNoise(pUV * 11.0) * .35;',
    'float luma = dot(vColor.rgb, vec3(.2126, .7152, .0722));',
    'float sat = max(max(vColor.r, vColor.g), vColor.b) - min(min(vColor.r, vColor.g), vColor.b);',
    'if(luma < .06 && sat < .08){ pix = vec3(.95 + .10 * pM); matRough = clamp(.44 + (pM - .5) * .12, .28, .62); matSpec = .34; matF0 = .07; }',
    'else{ pix = mix(vec3(.955, .95, .94), vec3(1.045, 1.04, 1.03), pM); matRough = clamp(.76 + (pM - .5) * .14, .55, .92); matSpec = .13; }',
  '}',
  'diffuseColor.rgb *= pix * mix(0.68, 1.0, matCav);',
].join('\n');
const actorSample = `
  vec3 restPosition=actorRest.xyz;
  float finishId=-actorRest.w;
  float warmSurface=step(1.5,finishId)*(1.-step(2.5,finishId));
  float matRough=mix(.85,.59,warmSurface), matSpec=mix(.09,.19,warmSurface), matF0=.036, matCav=1., matCoat=0.;
  vec3 sunN=normalize(sunDirection); float viewDist=length(vViewPosition);
  // Keep the weave on the garment in bind pose as the wearer moves.
  float dye=dot(vColor.rgb,vec3(.213,.715,.072));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dye),.13-.08*warmSurface);
  if(economy<.5&&viewDist<8.){
    vec2 weaveUV=restPosition.xy+restPosition.z*vec2(.79,.48);
    float warp=csNoise(weaveUV*vec2(105.,24.))-.5;
    float weft=csNoise(weaveUV*vec2(22.,148.))-.5;
    float cloth=(1.-smoothstep(2.,8.,viewDist))*(1.-step(1.5,finishId));
    diffuseColor.rgb*=1.+(warp+weft)*.145*cloth;
    matRough+=warp*.11*cloth;
    float fold=sin(weaveUV.y*99.+sin(weaveUV.x*32.)*1.4+weft*1.3);
    float seam=pow(max(0.,fold),5.)*smoothstep(.2,.8,csNoise(weaveUV*12.));
    diffuseColor.rgb*=1.-.145*seam*cloth;
    float skinGrain=csNoise(weaveUV*235.)-.5;
    diffuseColor.rgb*=1.+skinGrain*.105*warmSurface;
    if(finishId>3.5){
      vec3 lensRay=reflect(normalize(vSurfacePosition-cameraPosition),normalize(vSurfaceNormal));
      float sky=smoothstep(-.1,.22,lensRay.y);
      totalEmissiveRadiance+=vec3(.065,.098,.135)*sky*daylight;
      matRough=.17; matSpec=.65;
    }else if(finishId>2.5){
      float strand=csNoise(vec2(weaveUV.x*405.,weaveUV.y*47.));
      diffuseColor.rgb*=.71+.62*strand;
      matRough=.53+.18*strand; matSpec=.17;
    }
  }`;
const normalHelpersGLSL = [
  'vec3 safeFaceNormal(vec3 p, vec3 fallback){ vec3 c = cross(dFdx(p), dFdy(p)); float l2 = dot(c, c); return l2 > 1e-12 ? c * inversesqrt(l2) : fallback; }',
  // Interpolated vertex normals stay stable at large world coordinates where
  // dFdx/dFdy of float32 positions produce per-pixel jitter (glass moire).
  'vec3 surfNormal(vec3 p, vec3 fallback){ float l2 = dot(vSurfaceNormal, vSurfaceNormal); return l2 > 1e-6 ? vSurfaceNormal * inversesqrt(l2) : safeFaceNormal(p, fallback); }',
  'vec3 perturbBumpNormal(vec3 eyePos, vec3 surfNorm, vec2 mapN, vec2 st0, vec2 st1){',
  '  vec3 q0 = dFdx(eyePos); vec3 q1 = dFdy(eyePos);',
  '  vec3 q1perp = cross(q1, surfNorm); vec3 q0perp = cross(surfNorm, q0);',
  '  vec3 T = q1perp * st0.x + q0perp * st1.x; vec3 B = q1perp * st0.y + q0perp * st1.y;',
  '  float det = max(dot(T, T), dot(B, B));',
  '  return normalize(surfNorm + (T * mapN.x + B * mapN.y) * (det > 1e-12 ? inversesqrt(det) : 0.0));',
  '}',
].join('\n');
const richHeader = ({follow=false, normals=true, lut=true, puddles=false, bumpHelpers=true, macro=false}={}) => fragHeader(true, follow, [
  ...(normals ? ['uniform highp sampler2DArray normals;'] : []),
  ...(lut ? [
    'uniform highp uvec4 matLut[128];',
    'vec4 materialBytes(highp uint word){',
    '  return vec4((uvec4(word) >> uvec4(0u,8u,16u,24u)) & 255u) / 255.0;',
    '}',
  ] : []),
  'uniform samplerCube envCube; uniform float envStrength; varying vec3 vSurfaceNormal;',
]) + [
  ...(puddles ? [PUDDLE_GLSL] : []),
  ...(macro ? ['float macroNoise(vec2 p){ return csNoise(p); }'] : []),
  ...(bumpHelpers ? [normalHelpersGLSL] : []),
].join('\n') + '\n';
const fragmentExtra = richHeader({follow:true, puddles:true, macro:true});
const solidFragmentExtra = richHeader({puddles:true, macro:true});
const richFragmentExtra = richHeader();
const farFragmentExtra = richHeader({normals:false, bumpHelpers:false, macro:true});
const vehicleFragmentExtra = richHeader({normals:false, lut:false, bumpHelpers:false});

const matLocals = [
  'float matRough = 0.85, matSpec = 0.08, matF0 = 0.04, matBump = 0.0, matCav = 1.0, matPuddle = 0.0, matCoat = 0.0, matLeaf = -1.0, matBark = -1.0, matPlain = 0.0;',
  'int bumpIdx = -1; vec2 bumpUV = vec2(0.0), bumpDx = vec2(0.0), bumpDy = vec2(0.0), plainUV = vec2(0.0), plainDx = vec2(0.0), plainDy = vec2(0.0);',
  'vec3 sunN = normalize(sunDirection);',
  'float viewDist = length(vViewPosition);',
].join('\n');

const MAT_PROPS = [
  [S.stucco,.72,.85,.08],[S.granite,.90,.52,.30],[S.ashlar,.90,.50,.32],[S.roof,.98,.48,.34],
  [S.blue,.84,.18,.68,.06],[S.rust,.84,.20,.64,.06],[S.door,.84,.38,.36],[S.asphalt,.86,.84,.09],
  [S.graniteFloor,.94,.60,.22],[S.slabs,.86,.66,.19],[S.grass,.78,.84,.08],[S.earth,.80,.90,.05],
  [S.crivos,.78,.64,.16],[S.brick,.92,.76,.11],[S.calçada,.94,.54,.26],[S.canopy,.66,.82,.08],
  [S.sidewalk,.80,.70,.16],[S.marble,.56,.28,.50],[S.stone,.80,.50,.30],[S.tunnel,.78,.40,.38],
  [S.bore,.76,.76,.12],[S.hexPavers,.88,.68,.18],[S.limestone,.68,.36,.42],[S.ceramic,.76,.20,.64,.06],
  [S.blind,.82,.36,.40],[S.ribbed,.92,.32,.48,.08],[S.interlock,.88,.72,.16],[S.solar,.58,.14,.78,.075],
  [S.boardConcrete,.72,.81,.13],[S.underpass,.72,.24,.56],[S.kerb,.92,.62,.22],[S.woodDeck,.80,.76,.14],
  [S.thinBrick,.88,.58,.20],[S.creamBrick,.86,.52,.24],
  [S.window,.72],[S.darkWindow,.72],[S.sash,.72],
  [S.shop,.62],[S.cafe,.62],[S.bakery,.62],[S.gallery,.62],[S.shopDoor,.62],
];
// Pack per-surface material, macro-variation, and wetness metadata into a
// four RGBA8 words per surface. A single uniform lookup replaces the
// metadata sampler without changing the original byte quantization.
// Row 0: [bumpIdx+1, matBump, matRough, matSpec]
// Row 1: [matF0*1000, freq1*1000, freq2*1000, flags]
//   flags: 1=isPave, 2=isWetStone, 4=useYAxis, 8=hasMacro, 16=hasRoughDelta, 32=isAsphalt
// Row 2: [loR*200, loG*200, loB*200, w1*255]
// Row 3: [hiR*200, hiG*200, hiB*200, w2*255]
const MACRO_PROPS = [
  [[S.stucco], .075, .023, .60, .40, [.93,.92,.90], [1.05,1.04,1.02], 8|4|16],
  [[S.granite,S.ashlar,S.stone,S.brick,S.limestone], .075, .023, .60, .40, [.92,.91,.89], [1.07,1.05,1.03], 8|4|16],
  [[S.roof], .085, .028, .65, .35, [.83,.72,.65], [1.12,1.02,.88], 8],
  [[S.grass], .065, .017, .65, .35, [.88,.95,.84], [1.12,1.07,.86], 8],
  [[S.asphalt], .022, .085, .50, .33, [.87,.87,.89], [1.10,1.08,1.05], 8|16|32],
  [[S.graniteFloor,S.slabs,S.calçada,S.sidewalk,S.hexPavers,S.interlock,S.kerb], .032, .110, .55, .45, [.92,.91,.89], [1.07,1.06,1.03], 8],
  [[S.woodDeck], .090, .240, .65, .35, [.91,.89,.86], [1.08,1.06,1.03], 8],
  [[S.earth], .065, 0, 1, 0, [.93,.93,.93], [1.07,1.07,1.07], 8],
];
const WET_PAVE = [S.asphalt,S.graniteFloor,S.slabs,S.calçada,S.sidewalk,S.hexPavers,S.interlock,S.kerb];
const WET_STONE = [S.granite,S.roof,S.ashlar,S.stone,S.woodDeck];
function makeMatLut(){
  const W = 128, data = new Uint8Array(W * 4 * 4);
  const put = (row, k, r, g, b, a) => {
    const o = (row * W + k) * 4;
    data[o] = r; data[o+1] = g; data[o+2] = b; data[o+3] = a;
  };
  for (let k = 0; k < W; k++) {
    put(0, k, 0, 0, Math.round(.85 * 255), Math.round(.08 * 255));
    put(1, k, 40, 0, 0, 0);
    put(2, k, 200, 200, 200, 0);
    put(3, k, 200, 200, 200, 0);
  }
  for (const [id, b, r, s, f] of MAT_PROPS) {
    const o0 = id * 4, o1 = (W + id) * 4;
    data[o0] = slotOf(id) + 1;
    data[o0+1] = Math.round(b * 255);
    if (r !== undefined) { data[o0+2] = Math.round(r * 255); data[o0+3] = Math.round(s * 255); }
    if (f !== undefined) data[o1] = Math.round(f * 1000);
  }
  for (const [ids, f1, f2, w1, w2, lo, hi, flags] of MACRO_PROPS) {
    for (const id of ids) {
      const o1 = (W + id) * 4;
      data[o1+1] = Math.round(f1 * 1000);
      data[o1+2] = Math.round(f2 * 1000);
      data[o1+3] |= flags;
      put(2, id, Math.round(lo[0]*200), Math.round(lo[1]*200), Math.round(lo[2]*200), Math.round(w1*255));
      put(3, id, Math.round(hi[0]*200), Math.round(hi[1]*200), Math.round(hi[2]*200), Math.round(w2*255));
    }
  }
  for (const id of WET_PAVE) data[(W + id) * 4 + 3] |= 1;
  for (const id of WET_STONE) data[(W + id) * 4 + 3] |= 2;
  const bytes=new DataView(data.buffer),words=new Uint32Array(W*4);
  for(let k=0;k<W;k++)for(let row=0;row<4;row++){
    words[4*k+row]=bytes.getUint32((row*W+k)*4,true);
  }
  return words;
}
const matLutGLSL = (withBump) => [
  'highp uvec4 _material = matLut[clamp(int(kind), 0, 127)];',
  'vec4 _ml0 = materialBytes(_material.x);',
  'vec4 _ml1 = materialBytes(_material.y);',
  ...(withBump ? ['bumpIdx = int(_ml0.r * 255.0 + 0.5) - 1; matBump = _ml0.g;'] : []),
  'matRough = _ml0.b; matSpec = _ml0.a; matF0 = _ml1.r * 0.255;',
  'int _mf = int(_ml1.a * 255.0 + 0.5);',
].join('\n');
const macroWetGLSL = (withCracks, withPuddles, withBump) => [
  'if(outdoor>.5){',
  '  if((_mf & 8) != 0){',
  '    vec4 _ml2 = materialBytes(_material.z);',
  '    vec4 _ml3 = materialBytes(_material.w);',
  '    vec2 _p1 = vSurfacePosition.xz * (_ml1.g * 0.255);',
  '    vec2 _p2 = vSurfacePosition.xz * (_ml1.b * 0.255);',
  '    if((_mf & 4) != 0){ _p1 += vSurfacePosition.y * .045; _p2 -= vSurfacePosition.y * .019; }',
  '    else if((_mf & 1) != 0 && (_mf & 32) == 0){ _p2 += vec2(3.7); }',
  '    float _mp = macroNoise(_p1) * _ml2.a;',
  '    if(_ml3.a > 0.001) _mp += macroNoise(_p2) * _ml3.a;',
  '    if((_mf & 32) != 0){ _mp += macroNoise(vSurfacePosition.xz * .38) * .17; matSpec += (0.5 - _mp) * 0.04; }',
  '    pix *= mix(_ml2.rgb * 1.275, _ml3.rgb * 1.275, _mp);',
  '    if(economy<.5&&viewDist<48.&&(_mf & 4)!=0){',
  '      vec2 wall=vec2(vSurfacePosition.x+vSurfacePosition.z,vSurfacePosition.y);',
  '      float streak=macroNoise(wall*vec2(2.6,.21))*.72+macroNoise(wall*vec2(10.,.79))*.28;',
  '      float patina=(1.-smoothstep(.15,.55,streak))*(1.-smoothstep(22.,48.,viewDist));',
  '      pix*=1.-vec3(.115,.108,.096)*patina; matRough+=.041*patina;',
  '    }',
  '    if((_mf & 16) != 0) matRough = clamp(matRough + (_mp - 0.5) * ((_mf & 32) != 0 ? 0.12 : 0.10), 0.28, 0.94);',
  ...(withCracks ? [
    '    if((_mf & 32) != 0 && viewDist < 24.0){',
    '      float repair = macroNoise(vSurfacePosition.xz*.79+vec2(5.3,-1.7));',
    '      float asphaltPatch = smoothstep(.72,.78,repair)*(1.-smoothstep(14.,24.,viewDist));',
    '      pix *= 1.-asphaltPatch*.135; matRough=mix(matRough,.72,asphaltPatch);',
    '      float cN = macroNoise(vSurfacePosition.xz * .28 + vec2(macroNoise(vSurfacePosition.xz * .85) * 1.4));',
    '      float seam = 1.0 - smoothstep(0.0, 0.028, abs(cN - 0.5));',
    '      float fade = 1.0 - smoothstep(10.0, 24.0, viewDist);',
    '      pix *= 1.0 - seam * fade * 0.18;',
    '      matRough = mix(matRough, 0.55, seam * fade * 0.5);',
    '    }',
  ] : []),
  '  }',
  '  if(weather.y>.01 && (_mf & 3) != 0){',
  ...(withPuddles ? [
    '    vec3 fN = safeFaceNormal(vSurfacePosition, vec3(0.,0.,1.));',
    '    float isTop = smoothstep(.70,.90,abs(fN.y));',
    '    float wetFac = weather.y * mix(.32,1.0,isTop);',
    '    if((_mf & 1) != 0) matPuddle = isTop * puddleMask(vSurfacePosition.xz, weather.y);',
  ] : [
    '    float wetFac = weather.y * mix(.32,1.0,smoothstep(.70,.90,abs(vSurfaceNormal.y)));',
  ]),
  '    pix *= mix(1.0,.66,wetFac*(.55+.45*matPuddle));',
  '    matRough = mix(matRough,.20,wetFac*.74); matRough = mix(matRough,.035,matPuddle);',
  '    matSpec = mix(matSpec,.78,wetFac*.74); matSpec = mix(matSpec,.98,matPuddle); matF0 = mix(matF0,.058,matPuddle);',
  ...(withBump ? ['    matBump *= (1.0 - matPuddle * .92);'] : []),
  '  }',
  '}',
].join('\n');
const plainSurfaceGLSL = (isVehicle) => [
  'if(kind==0.0){',
  '  pix = vec3(1.0);',
  ...(isVehicle ? [
    '  float luma = dot(vColor.rgb, vec3(.2126, .7152, .0722));',
    '  float sat = max(max(vColor.r, vColor.g), vColor.b) - min(min(vColor.r, vColor.g), vColor.b);',
    '  if(luma < .045){ matRough=.78; matSpec=.09; matF0=.03; }',
    '  else if(luma > .28 && sat < .085){ matRough=.14; matSpec=.94; matF0=.68; matCoat=.35; }',
    '  else{ matRough=.24; matSpec=.54; matF0=.05; matCoat=.88; }',
    '  if(outdoor>.5 && weather.y>.05){ matRough=mix(matRough,.07,weather.y*.55); matSpec=mix(matSpec,.86,weather.y*.45); matCoat=max(matCoat,weather.y*.7); }',
  ] : [
    '  float pM = csNoise(plainUV * 2.6) * .6 + csNoise(plainUV * 11.5) * .4;',
    '  float luma = dot(vColor.rgb, vec3(.2126, .7152, .0722));',
    '  float sat = max(max(vColor.r, vColor.g), vColor.b) - min(min(vColor.r, vColor.g), vColor.b);',
    '  if(luma < .06 && sat < .08){ pix = vec3(.95 + .10 * pM); matRough = clamp(.44 + (pM - .5) * .12, .28, .62); matSpec = .34; matF0 = .07; matPlain = .24; }',
    '  else if(vColor.g > vColor.r * 1.15 && vColor.g > vColor.b * 1.15){ pix = mix(vec3(.88, .92, .85), vec3(1.10, 1.07, .94), pM); matRough = .82; matSpec = .09; matPlain = .52; }',
    '  else{ pix = mix(vec3(.955, .95, .94), vec3(1.045, 1.04, 1.03), pM); matRough = clamp(.76 + (pM - .5) * .14, .55, .92); matSpec = .13; matPlain = .36; }',
  ]),
  '}',
].join('\n');
// Blue solar-control glass with individually mounted sheets, a broad
// sky reflection and intermittent light from the offices behind it.
const mirrorGlassGLSL = [
  'if(kind==100.0){',
  '  vec3 nrm=surfNormal(vSurfacePosition, vec3(0.,0.,1.));',
  '  if(dot(nrm,vv)<0.0)nrm=-nrm;',
  '  vec3 ref=reflect(-vv,nrm);',
  '  vec2 f=fract(uvv),cell=floor(uvv);',
  '  float jitter=csHash(cell);',
  '  float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));',
  '  float fw=clamp(length(fwidth(uvv)),.008,.41);',
  '  float glass=smoothstep(.013-.46*fw,.017+.46*fw,edge);',
  '  float mNdv=1.0-clamp(abs(dot(nrm,vv)),0.,1.);',
  '  float mFres=.08+.32*(mNdv*mNdv*mNdv*mNdv);',
  '  vec3 sky=skyEval(vec3(ref.x,max(ref.y,.01),ref.z),sunN,daylight,amber);',
  '  if(envStrength>0.01){',
  '    vec3 cube=clamp(textureLod(envCube,ref,1.2).rgb,vec3(0.0),vec3(8.0));',
  '    sky=mix(sky,cube,envStrength*(0.50+0.35*outdoor));',
  '  }',
  '  float lit=step(.49,csHash(floor(cell/vec2(3.,3.))+vec2(17.3,5.1)));',
  '  lit*=step(.068,fract(uvv.x/3.))*step(.4,fract(uvv.y/3.))*step(.1,fract(uvv.x*.5));',
  '  vec3 offGlow=mix(vec3(.88,.62,.28),vec3(.65,.82,.95),fract(jitter*4.3));',
  '  totalEmissiveRadiance+=(sky*(mFres*.42+jitter*.03)*(.18+.82*daylight)+lit*offGlow*(1.-daylight)*.88)*glass;',
  '  pix=vec3((.08+.24*glass)*(.94+jitter*.095));',
  '  matRough=.16;matSpec=.44;matF0=.10;',
  '}',
].join('\n');
const windowShopGLSL = (parallax) => [
  'if(kind==8.0||kind==6.0||kind==21.0||kind==40.0||kind==16.0||(kind>=35.0&&kind<=38.0)){',
  '  vec3 nrm = surfNormal(vSurfacePosition, vec3(0.,0.,1.));',
  '  if(dot(nrm,vv)<0.0)nrm=-nrm;',
  '  vec3 ref = reflect(-vv,nrm);',
  '  float isWin = (kind==6.0||kind==21.0||kind==40.0)?1.0:0.0;',
  '  float glassMask = isWin>.5?texSample.a:1.0;',
  '  if(isWin>.5){',
  '    matCav=1.0;',
  '    float paneGlass = kind==40.0 ? smoothstep(.05,.35,glassMask) : glassMask;',
  '    matRough=mix(.72,.24,paneGlass);matSpec=mix(.10,.26,paneGlass);matF0=.035;',
  '  }else if(kind==8.0){',
  '    pix*=.46;matRough=.22;matSpec=.30;matF0=.04;',
  '    vec2 glassUV = uvv + ref.xz*.19;',
  '    float seam = smoothstep(.49,.495,abs(fract(glassUV.x*.51 - ref.x*.169)-.5));',
  '    float band = smoothstep(.814,.833,fract(glassUV.y*.831 + ref.y*.425 + .637));',
  '    pix *= 1.0-seam*.10-band*.06;',
  '  }else{',
  '    vec2 sp = fract(uvv);',
  '    float vMin = kind==38.0 ? .26 : .086;',
  '    float shopGlass = step(.035,sp.x)*step(sp.x,.965)*step(vMin,sp.y)*step(sp.y,.953)*step(.018,abs(sp.x-.5));',
  '    matRough=mix(.60,.24,shopGlass);matSpec=mix(.10,.26,shopGlass);matF0=.035;',
  '  }',
  '  if(isWin>.5){',
  '    float winRand=csHash(floor(vSurfacePosition.xz*.34)+floor(vSurfacePosition.yy*.31));',
  '    float win=step(kind==21.0?.76:.48,winRand);',
  '    vec3 roomCol=vec3(0.0);',
  ...(parallax ? [
    '    if(outdoor>.5&&glassMask>.04&&viewDist<88.0&&abs(nrm.y)<.85){',
    '      vec3 rT=normalize(cross(vec3(0.,1.,0.),nrm));vec3 rB=cross(nrm,rT);',
    '      vec3 rd=vec3(dot(-vv,rT),dot(-vv,rB),min(dot(-vv,nrm),-.05));',
    '      vec3 ro=vec3(fract(uvv),0.0);',
    '      vec3 tB=vec3(abs(rd.x)>1e-4?((rd.x>0.?1.:0.)-ro.x)/rd.x:1e4,abs(rd.y)>1e-4?((rd.y>0.?1.:0.)-ro.y)/rd.y:1e4,(-0.78-ro.z)/rd.z);',
    '      float tHit=max(0.0,min(min(tB.x,tB.y),tB.z));vec3 hit=ro+rd*tHit;hit.z=clamp(hit.z,-1.0,0.0);',
    '      float pal=fract(winRand*13.71);',
    '      vec3 wallBase=pal<.35?vec3(.88,.81,.69):pal<.70?vec3(.74,.79,.76):vec3(.86,.74,.64);',
    '      vec3 surfCol=wallBase;float ceilLamp=0.0;',
    '      if(tB.y<=tB.x&&tB.y<=tB.z){',
    '        if(rd.y<0.)surfCol=vec3(.48,.35,.24);',
    '        else{surfCol=vec3(.94,.91,.85);ceilLamp=1.-smoothstep(.04,.18,length(hit.xz-vec2(.5,-.38)));}',
    '      }else if(tB.z<=tB.x){',
    '        surfCol=wallBase*.90;',
    '        if(abs(hit.x-.5)<.22&&abs(hit.y-.56)<.16)surfCol*=vec3(.58,.50,.42);',
    '        if(hit.y<.24)surfCol*=.64;',
    '      }else{surfCol=wallBase*.76;}',
    '      float blindDrop=step(.62,fract(winRand*5.3))*(.18+.30*fract(winRand*19.1));',
    '      float inBlind=step(1.-blindDrop,ro.y);',
    '      float slat=.88+.12*sin(ro.y*84.);',
    '      roomCol=surfCol*exp(hit.z*1.32)+vec3(1.30,.98,.64)*ceilLamp;',
    '      roomCol=mix(roomCol,vec3(.82,.77,.68)*slat,inBlind*.82);',
    '      vec3 dayRoom=surfCol*exp(hit.z*1.65)*(.14+.12*daylight)+vec3(.32,.26,.18)*ceilLamp*(1.0-daylight*.85);',
    '      dayRoom=mix(dayRoom,vec3(.58,.55,.49)*slat*(.26+.28*daylight),inBlind*.84);',
    '      if(kind==21.0)dayRoom*=.55;',
    '      float roomMix=(kind==40.0?smoothstep(.60,.95,glassMask):glassMask)*.72;',
    '      pix=mix(pix,dayRoom,roomMix);',
    '    }',
  ] : []),
  '    vec3 warmWin=mix(vec3(.90,.45,.12),vec3(1.22,.78,.36),fract(winRand*7.13));',
  '    float gradY=mix(.68,1.18,clamp(fract(uvv.y*2.),0.,1.));',
  '    vec3 nightRoom=length(roomCol)>.01?roomCol*warmWin*1.32:warmWin*gradY;',
  '    totalEmissiveRadiance+=nightRoom*(1.-daylight)*win*glassMask*outdoor;',
  '  }',
  '}',
].join('\n');
const emissiveWaterGLSL = [
  'if(kind==9.0){ totalEmissiveRadiance+=vColor.rgb*mix(1.9,2.5-daylight*1.9,outdoor); matRough=.2; matSpec=.4; }',
  'if(kind==16.0||kind==17.0||(kind>=32.0&&kind<39.0))totalEmissiveRadiance+=vec3(.84,.59,.319)*(1.-daylight)*pix*outdoor;',
  'if(kind==44.0||kind==45.0)totalEmissiveRadiance+=pix*vec3(.385,.402,.475);',
  'if(kind>=41.0&&kind<=43.0)totalEmissiveRadiance+=pix*vec3(.59,.62,.65);',
  'if(kind>=54.0&&kind<60.0){',
  '  float phase = mod(gameTime + (kind>=57.0?10.:0.),20.);',
  '  float light = phase<7.869?2.:phase<9.175?1.:0.;',
  '  float activeLens = step(abs(mod(kind-54.,3.)-light),.1);',
  '  totalEmissiveRadiance+=vColor.rgb*activeLens*2.8;pix=vec3(.11+.84*activeLens);',
  '}',
  'if(kind==19.0){',
  '  vec3 w2=sampleTile(vec3(uvv*1.47-vec2(gameTime*.017,gameTime*.023),19.0),duvX*1.47,duvY*1.47).rgb;',
  '  pix=mix(pix,w2,.45);',
  '  totalEmissiveRadiance+=vec3(.04,.12,.16)*daylight;',
  '  matRough=.14;matSpec=.75;matF0=.03;',
  '}',
].join('\n');
const letteringGLSL = [
  'if(kind>=60.0&&kind<'+letterLayers+'.0){',
  '  if(pix.r<.16)discard;',
  '  #ifdef ALPHA_TO_COVERAGE',
  '    diffuseColor.a=smoothstep(.16,.62,pix.r);',
  '  #else',
  '    if(pix.r<.23)discard;',
  '  #endif',
  '  totalEmissiveRadiance+=vColor.rgb*(.33+.94*(1.-daylight));pix=vec3(1.0);',
  '}',
].join('\n');
const wordsCutoutGLSL = [
  'if(kind>=46.0&&kind<54.0){',
  '  if(pix.r<.18)discard;',
  '  #ifdef ALPHA_TO_COVERAGE',
  '    diffuseColor.a=smoothstep(.18,.64,pix.r);',
  '  #else',
  '    if(pix.r<.255)discard;',
  '  #endif',
  '  totalEmissiveRadiance+=vColor.rgb*(1.37-.96*daylight);pix=vec3(1.0);',
  '}',
].join('\n');

// Discard-free shader for the ~93-100% of world triangles that are opaque
// masonry, roads, roofs, and plain trim (keeps hardware Early-Z/Hi-Z active).
const solidSample = (software) => [
  'float matRough = 0.85, matSpec = 0.08, matF0 = 0.04, matBump = 0.0, matCav = 1.0, matPuddle = 0.0, matCoat = 0.0, matPlain = 0.0;',
  'int bumpIdx = -1; vec2 bumpUV = vec2(0.0), bumpDx = vec2(0.0), bumpDy = vec2(0.0);',
  'vec3 sunN = normalize(sunDirection); float viewDist = length(vViewPosition);',
  'float kind = floor(vLayer.z + 0.5);',
  'vec2 uvv = vLayer.xy; vec2 duvX = dFdx(uvv), duvY = dFdy(uvv);',
  'vec4 texSample = sampleTile(vec3(uvv, kind), duvX, duvY);',
  'vec3 pix = texSample.rgb; matCav = kind == 0.0 ? 1.0 : texSample.a;',
  matLutGLSL(true),
  'bumpUV = uvv; bumpDx = duvX; bumpDy = duvY;',
  'vec2 plainUV = vec2(vSurfacePosition.x + vSurfacePosition.y * .65, vSurfacePosition.z + vSurfacePosition.y * .77);',
  'vec2 plainDx = dFdx(plainUV), plainDy = dFdy(plainUV);',
  plainSurfaceGLSL(false),
  macroWetGLSL(true, !software, true),
  'diffuseColor.rgb *= pix * mix(0.68, 1.0, matCav);',
].join('\n');

// Discard-free shader for opaque specialty surfaces (glazing, parallax windows,
// storefronts, mirror glass, emissive signage, traffic lights, water).
const richSample = (software) => [
  'float matRough = 0.85, matSpec = 0.08, matF0 = 0.04, matBump = 0.0, matCav = 1.0, matCoat = 0.0;',
  'int bumpIdx = -1; vec2 bumpUV = vec2(0.0), bumpDx = vec2(0.0), bumpDy = vec2(0.0);',
  'vec3 sunN = normalize(sunDirection); float viewDist = length(vViewPosition);',
  'vec3 vv = normalize(cameraPosition - vSurfacePosition);',
  'float kind = floor(vLayer.z + 0.5);',
  'vec2 uvv = vLayer.xy; vec2 duvX = dFdx(uvv), duvY = dFdy(uvv);',
  'if(kind==19.0)uvv += vec2(gameTime*.021,gameTime*.013);',
  'vec4 texSample = sampleTile(vec3(uvv, kind==100.0?0.0:kind), duvX, duvY);',
  'vec3 pix = texSample.rgb; matCav = kind==100.0?1.0:texSample.a;',
  matLutGLSL(true),
  'bumpUV = uvv; bumpDx = duvX; bumpDy = duvY;',
  mirrorGlassGLSL,
  windowShopGLSL(!software),
  emissiveWaterGLSL,
  'diffuseColor.rgb *= pix * mix(0.68, 1.0, matCav);',
].join('\n');

// Slim discard-free shader for distant LOD blocks (no bump, parallax, or puddles).
const farSample = [
  'float matRough = 0.85, matSpec = 0.08, matF0 = 0.04, matCav = 1.0, matPuddle = 0.0, matCoat = 0.0;',
  'vec3 sunN = normalize(sunDirection); float viewDist = length(vViewPosition);',
  'float kind = floor(vLayer.z + 0.5);',
  'vec2 uvv = vLayer.xy; vec2 duvX = dFdx(uvv), duvY = dFdy(uvv);',
  'vec4 texSample = sampleTile(vec3(uvv, kind==100.0?0.0:kind), duvX, duvY);',
  'vec3 pix = texSample.rgb; matCav = (kind==0.0||kind==100.0)?1.0:texSample.a;',
  matLutGLSL(false),
  'if(kind==0.0){',
  '  pix = vec3(1.0);',
  '  float luma = dot(vColor.rgb, vec3(.2126, .7152, .0722));',
  '  float sat = max(max(vColor.r, vColor.g), vColor.b) - min(min(vColor.r, vColor.g), vColor.b);',
  '  if(luma < .06 && sat < .08){ matRough=.44; matSpec=.34; matF0=.07; }',
  '  else if(vColor.g > vColor.r * 1.15 && vColor.g > vColor.b * 1.15){ matRough=.82; matSpec=.09; }',
  '  else{ matRough=.76; matSpec=.13; }',
  '}',
  macroWetGLSL(false, false, false),
  'if(kind==100.0){',
  '  pix=vec3(.30); matRough=.16; matSpec=.44; matF0=.10;',
  '  vec2 cell=floor(uvv); float lit=step(.49,csHash(floor(cell/vec2(3.,3.))+vec2(17.3,5.1)));',
  '  totalEmissiveRadiance+=mix(vec3(.88,.62,.28),vec3(.65,.82,.95),fract(csHash(cell)*4.3))*lit*(1.-daylight)*.65;',
  '}else if(kind==6.0||kind==21.0||kind==40.0){',
  '  float glassMask=texSample.a; matCav=1.0;',
  '  matRough=mix(.72,.24,glassMask); matSpec=mix(.10,.26,glassMask); matF0=.035;',
  '  float winRand=csHash(floor(vSurfacePosition.xz*.34)+floor(vSurfacePosition.yy*.31));',
  '  float win=step(kind==21.0?.76:.48,winRand);',
  '  vec3 warmWin=mix(vec3(.90,.45,.12),vec3(1.22,.78,.36),fract(winRand*7.13));',
  '  totalEmissiveRadiance+=warmWin*(1.-daylight)*win*glassMask*outdoor;',
  '}else if(kind==8.0){ pix*=.46; matRough=.22; matSpec=.30; matF0=.04; }',
  'else if(kind==16.0||(kind>=35.0&&kind<=38.0)){ matRough=.34; matSpec=.22; matF0=.035; }',
  emissiveWaterGLSL,
  'diffuseColor.rgb *= pix * mix(0.68, 1.0, matCav);',
].join('\n');

// Vehicles only use plain paint/chrome/rubber, glass, lamps, plates/screens,
// and atlas lettering; skip all architectural/terrain/parallax branches.
const vehicleSample = [
  'float matRough = 0.85, matSpec = 0.08, matF0 = 0.04, matCav = 1.0, matCoat = 0.0;',
  'vec3 sunN = normalize(sunDirection); float viewDist = length(vViewPosition);',
  'float kind = floor(vLayer.z + 0.5);',
  'vec2 uvv = vLayer.xy; vec2 duvX = dFdx(uvv), duvY = dFdy(uvv);',
  'vec3 pix = vec3(1.0);',
  plainSurfaceGLSL(true),
  'else {',
  '  vec4 texSample = sampleTile(vec3(uvv, kind), duvX, duvY);',
  '  pix = texSample.rgb; matCav = texSample.a;',
  '  if(kind==8.0){ pix*=mix(.28,.22,outdoor); matRough=.115; matSpec=.54; matF0=.05;',
  '    vec3 eyeRay=normalize(vSurfacePosition-cameraPosition);',
  '    vec3 windowN=normalize(vSurfaceNormal);',
  '    float facing=abs(dot(eyeRay,windowN));',
  '    vec3 skyRay=reflect(eyeRay,windowN);',
  '    vec3 tintSky=mix(vec3(.045,.062,.075),vec3(.31,.44,.60),smoothstep(-.1,.64,skyRay.y));',
  '    totalEmissiveRadiance+=outdoor*daylight*tintSky*(.19+.57*pow(1.-facing,4.)); }',
  '  else if(kind==9.0){ totalEmissiveRadiance+=vColor.rgb*mix(1.9,2.5-daylight*1.9,outdoor); matRough=.2; matSpec=.4; }',
  '  else ' + letteringGLSL,
  '}',
  'diffuseColor.rgb *= pix * mix(0.68, 1.0, matCav);',
].join('\n');

// Full shader for cutout/cutaway triangles and indoor scenes.
const materialSample = (software) => [
  matLocals,
  'vec3 vv = normalize(cameraPosition - vSurfacePosition);',
  'float kind = floor(vLayer.z + 0.5);',
  // Open the part of a prop between the camera and the subject. Dither
  // only the short fade margin, so the player remains fully readable.
  cutawayGLSL,
  'vec2 uvv = vLayer.xy;',
  'vec2 duvX = dFdx(uvv), duvY = dFdy(uvv);',
  'if(kind==19.0)uvv += vec2(gameTime*.021,gameTime*.013);',
  'vec4 texSample = sampleTile(vec3(uvv,kind==100.0?0.0:kind),duvX,duvY);',
  'vec3 pix = texSample.rgb;',
  'matCav = (kind==0.0||kind==100.0)?1.0:texSample.a;',
  matLutGLSL(true),
  'bumpUV = uvv; bumpDx = duvX; bumpDy = duvY;',
  'plainUV = vec2(vSurfacePosition.x + vSurfacePosition.y * .65, vSurfacePosition.z + vSurfacePosition.y * .77); plainDx = dFdx(plainUV); plainDy = dFdy(plainUV);',
  mirrorGlassGLSL,
  // A leaf and its reverse both pass sunlight. The cutouts remain opaque
  // depth writers, so trees and the scenery behind them need no sorting.
  leafBarkGLSL(true),
  plainSurfaceGLSL(false),
  macroWetGLSL(true, !software, true),
  windowShopGLSL(!software),
  emissiveWaterGLSL,
  letteringGLSL,
  wordsCutoutGLSL,
  'diffuseColor.rgb *= pix * mix(0.68, 1.0, matCav);',
].join('\n');

export const surfaceBucket = (t) =>
  (t >= 128 || t === S.leaves || t === S.sprig || (t >= 46 && t < 54) || (t >= 60 && t < letterLayers)) ? 2
  : (t === 6 || t === 8 || t === 9 || t === 16 || t === 17 || t === 19 || t === 21 ||
     (t >= 32 && t <= 38) || (t >= 40 && t <= 45) || (t >= 54 && t < 60) || t === 100) ? 1 : 0;

const terrainSample = [
  matLocals,
  'vec4 landMask = texture2D(map, vMapUv);',
  'if(landMask.a<.5)discard;',
  'vec3 base = landMask.rgb;',
  'vec2 uvv = vSurfacePosition.xz;',
  'float layer=11.; float scale=1.85;',
  'bumpIdx='+slotOf(S.graniteFloor)+';matBump=.94;matRough=.60;matSpec=.22;',
  'if(base.b > base.r+.16){layer=19.;scale=4.;uvv+=vec2(gameTime*.14,gameTime*.08);bumpIdx=-1;matBump=0.;matRough=.18;matSpec=.65;}',
  'else if(base.g > base.r*1.04){layer=13.;scale=4.35;bumpIdx='+slotOf(S.grass)+';matBump=.78;matRough=.84;matSpec=.08;}',
  'else if(base.b > base.r+.068){layer=24.;scale=2.45;base.rgb=vec3(base.g+.04,base.g+.03,base.g);bumpIdx='+slotOf(S.calçada)+';matBump=.94;matRough=.54;matSpec=.26;}',
  'else if(base.b > base.r+.022){layer=10.;scale=3.2;bumpIdx='+slotOf(S.asphalt)+';matBump=.86;matRough=.84;matSpec=.09;}',
  'else if(base.r>base.g*1.16){layer=14.;scale=3.3;bumpIdx='+slotOf(S.earth)+';matBump=.80;matRough=.90;matSpec=.05;}',
  'else if(base.r>base.g+.042){layer=12.;scale=3.15;bumpIdx='+slotOf(S.slabs)+';matBump=.86;matRough=.66;matSpec=.19;}',
  'else if(base.g>.65){layer=29.;scale=1.85;bumpIdx='+slotOf(S.sidewalk)+';matBump=.80;matRough=.70;matSpec=.16;}',
  'bumpUV = uvv/scale; bumpDx = dFdx(vSurfacePosition.xz)/scale; bumpDy = dFdy(vSurfacePosition.xz)/scale;',
  // Terrain uses layers 10–29, all in the first array.
  'vec4 texSample = textureGrad(tiles,vec3(bumpUV,layer),bumpDx,bumpDy);',
  'vec3 texel = texSample.rgb; matCav = texSample.a;',
  'float mNoise = macroNoise(vSurfacePosition.xz*.065);',
  'vec3 tSurfN = safeFaceNormal(vSurfacePosition, vec3(0.,1.,0.));',
  'vec3 macroTint = vec3(1.0);',
  'if(layer==13.){ float m2 = mNoise*.50 + macroNoise(vSurfacePosition.xz*.017)*.32 + macroNoise(vSurfacePosition.xz*.24)*.18; macroTint = mix(vec3(.72,.60,.77),vec3(1.15,.88,1.18),m2); float slope = smoothstep(.08, .38, 1. - abs(tSurfN.y)); macroTint = mix(macroTint, vec3(.86,.82,.72), slope * .42); }',
  'else if(layer==10.){ float mPatch = macroNoise(vSurfacePosition.xz*.022)*.50+macroNoise(vSurfacePosition.xz*.085)*.33+macroNoise(vSurfacePosition.xz*.38)*.17; macroTint = mix(vec3(.76,.77,.79),vec3(1.19,1.16,1.13),mPatch); matRough = clamp(matRough + (mPatch - 0.5) * 0.12, 0.72, 0.93); matSpec += (0.5 - mPatch) * 0.04; }',
  'else if(layer==11.||layer==12.||layer==24.||layer==29.){ float mStone = macroNoise(vSurfacePosition.xz*.032)*.55+macroNoise(vSurfacePosition.xz*.11+vec2(3.7))*.45; macroTint = mix(vec3(.92,.91,.89),vec3(1.07,1.06,1.03),mStone); }',
  'else if(layer==14.) macroTint = vec3(.91+.18*mNoise);',
  'else if(layer!=19.) macroTint = vec3(.95+.10*mNoise);',
  'float tWet = weather.y * outdoor;',
  'float tPud = (layer==19.||layer==13.||layer==14.) ? 0.0 : puddleMask(vSurfacePosition.xz, tWet);',
  'if(tWet > 0.01 && layer != 19.){',
  '  float gScale = (layer == 13. || layer == 14.) ? 0.25 : 0.75;',
  '  texel *= mix(1.0, layer == 13. ? 0.86 : 0.66, tWet * (0.65 + 0.35 * tPud));',
  '  matRough = mix(matRough, 0.20, tWet * gScale);',
  '  matRough = mix(matRough, 0.035, tPud);',
  '  matSpec = mix(matSpec, 0.76, tWet * gScale);',
  '  matSpec = mix(matSpec, 0.98, tPud);',
  '  matF0 = mix(matF0, 0.058, tPud);',
  '  matBump *= (1.0 - tPud * 0.92);',
  '  matPuddle = tPud;',
  '}',
  'diffuseColor.rgb *= pow(base,vec3(2.16))*texel*macroTint*mix(0.68,1.0,matCav);',
].join('\n');

// The shopping floor shares the outdoor scene, but has its own static fixtures.
// Each fitting stores its throw in the fourth component, capped at one grid cell.
const indoorSpan=7;
const indoorLighting=`
if(kind==${S.ribbed}.0){
  float seam=abs(fract((vLayer.y-gameTime)*2.0)-.5);
  diffuseColor.rgb *= mix(.28,1.,smoothstep(.017,.046,seam));
}
vec3 roomN=inverseTransformDirection(normal,viewMatrix);
float bounce=.57+.12*roomN.y;
float pool=0.,shine=0.;
ivec2 range=lampsNear(vSurfacePosition.xz);
for(int i=range.x;i<range.y;i++){
  vec4 fixture=lampData(i);
  vec3 ray=fixture.xyz-vSurfacePosition;
  float d2=dot(ray,ray);
  if(d2>=fixture.w*fixture.w || ray.y<-.4)continue;
  vec3 L=ray*inversesqrt(max(.001,d2));
  float fall=1.-d2/(fixture.w*fixture.w);
  float weight=fall*fall*smoothstep(-.4,.4,ray.y);
  pool+=weight*(.22+.78*max(0.,dot(roomN,L)));
  if(matSpec>.1)shine+=weight*pow(max(0.,dot(roomN,normalize(L+vv))),mix(96.,12.,matRoughAA));
}
reflectedLight.indirectDiffuse=diffuseColor.rgb*matCav*vec3(1.,.92,.82)*bounce;
reflectedLight.directDiffuse=vec3(1.,.91,.78)*(diffuseColor.rgb*(1.25*pool/(1.+pool)) + matSpec*shine);
// Grazing reflections see luminaires several cells beyond the pool underfoot.
// Look up the reflected ceiling point, then correct for each fitting's height.
if(kind==${S.marble}.0 && roomN.y>.94 && vv.y>.09){
  vec3 R=reflect(-vv,roomN);
  vec2 slope=R.xz/max(.09,R.y);
  ivec2 reflected=lampsNear(vSurfacePosition.xz+4.8*slope);
  float glint=0.;
  for(int i=reflected.x;i<reflected.y;i++){
    vec3 ray=lampAt(i)-vSurfacePosition;
    if(ray.y<2.)continue;
    vec2 delta=ray.xz-ray.y*slope;
    float spread=.19+.022*length(ray);
    float blur=dot(delta,delta)/(spread*spread);
    glint+=1./(1.+blur);
  }
  reflectedLight.directDiffuse+=vec3(.39,.34,.26)*glint*smoothstep(.09,.24,vv.y);
}
`;

const lightsEnd = ({isVehicle=false, slim=false}={}) => [
  '#include <lights_fragment_end>',
  'vec3 worldN = inverseTransformDirection(geometryNormal, viewMatrix);',
  ...(!slim ? ['vec3 worldV = normalize(cameraPosition - vSurfacePosition);'] : []),
  'if(outdoor > 0.5 && daylight > 0.04){',
    'float sunClear = daylight * (1.0 - weather.x * 0.75);',
    'float awaySun = saturate(dot(worldN, -sunN) * 0.55 + 0.45);',
    'float wallMask = 1.0 - abs(worldN.y) * 0.62;',
    // Ray-baked sky visibility attenuates the hemisphere between buildings.
    // Nearby stone redirects some warm sunlight to shaded faces.
    'if(economy<.5 && viewDist<310.){',
      'vec2 lookup=(vSurfacePosition.xz+worldN.xz*1.65)/6144.+.5;',
      'vec2 horizon=textureLod(skyOcclusion,lookup,0.).rg;',
      'float heightFade=1.-smoothstep(2.,16.,vSurfacePosition.y-(510.*horizon.g-160.));',
      'float shade=horizon.r*heightFade*(1.-smoothstep(180.,310.,viewDist));',
      'reflectedLight.indirectDiffuse*=1.-shade*vec3(.39,.45,.48);',
      'reflectedLight.indirectDiffuse+=diffuseColor.rgb*shade*sunClear*awaySun*vec3(.114,.077,.046);',
    '}',
    'vec3 warmBounce = mix(vec3(0.11, 0.072, 0.042), vec3(0.18, 0.075, 0.032), amber) * awaySun * wallMask * sunClear;',
    'vec3 skyFill = mix(vec3(0.032, 0.055, 0.095), vec3(0.065, 0.052, 0.078), amber) * saturate(worldN.y) * sunClear;',
    'reflectedLight.indirectDiffuse += diffuseColor.rgb * (warmBounce + skyFill)' + (slim ? ';' : ' * matCav;'),
  '}',
  ...(!slim ? [
    'if(matSpec > .12'+(isVehicle?' || matCoat > 0.01':'')+'){',
      'vec3 envRef = reflect(-worldV, worldN);',
      'float ndv = 1.0 - saturate(dot(worldN, worldV));',
      'float ndv4 = ndv * ndv * ndv * ndv;',
      'float envFres = matF0 + (1.0 - matF0) * ndv4;',
      'vec3 skyHoriz = mix(vec3(.020,.028,.056), mix(vec3(.50,.74,.94), vec3(.94,.48,.24), amber*.78), daylight);',
      'vec3 skyZen = mix(vec3(.004,.010,.028), mix(vec3(.035,.22,.62), vec3(.14,.16,.36), amber*.7), daylight);',
      'vec3 overSky = mix(vec3(.028,.032,.042), mix(vec3(.42,.46,.52), vec3(.48,.36,.34), amber*.6), daylight);',
      'skyHoriz = mix(skyHoriz, overSky * 1.10, weather.x * .72);',
      'skyZen = mix(skyZen, overSky * 0.88, weather.x * .72);',
      'float hBand = exp(-abs(envRef.y) * 9.0);',
      'float archMod = .88 + .12 * sin(envRef.x * 11.0 + envRef.z * 7.0);',
      'vec3 skyCol = mix(skyHoriz, skyZen, clamp(envRef.y, 0.0, 1.0)) * archMod + vec3(.82,.52,.22)*pow(max(0.,dot(envRef,sunN)),6.)*(.14*daylight+.42*amber);',
      'skyCol += skyHoriz * hBand * .24 * daylight;',
      'vec3 gndCol = mix(vec3(.02,.022,.03), mix(vec3(.20,.16,.12), vec3(.24,.14,.08), amber), daylight);',
      'vec3 envCol = mix(gndCol, skyCol, smoothstep(-0.18, 0.22, envRef.y));',
      'vec3 indoorCol = mix(vec3(.15,.13,.11), vec3(.58,.55,.50), smoothstep(-0.15, 0.45, envRef.y)) + vec3(.95,.86,.72)*smoothstep(.65,.95,envRef.y)*.35;',
      'envCol = mix(indoorCol, envCol, outdoor);',
      ...(isVehicle?['vec3 coatCol = envCol;']:[]),
      'if(envStrength > 0.01){',
        'vec3 cubeCol = clamp(textureLod(envCube, envRef, matRoughAA * 5.2).rgb, vec3(0.0), vec3(8.0));',
        'envCol = mix(envCol, cubeCol, envStrength * mix(0.88, 0.45, matRoughAA));',
        ...(isVehicle?['if(matCoat > 0.01) coatCol = mix(coatCol, clamp(textureLod(envCube, envRef, 0.35).rgb, vec3(0.0), vec3(8.0)), envStrength * 0.90);']:[]),
      '}',
      'reflectedLight.indirectDiffuse += envCol * envFres * matSpec * (1.0 - matRoughAA * .78) * matCav;',
      ...(isVehicle?['if(matCoat > 0.01) reflectedLight.indirectDiffuse += coatCol * (0.04 + 0.96 * ndv4 * ndv) * matCoat * 0.85;']:[]),
    '}',
  ] : []),
  outdoorLights(slim),
].join('\n');
const leafBarkNormalGLSL = [
  'if(matBark >= 0.0 && viewDist < 48.0){',
  '  vec2 bkGrad = clamp(vec2(-dFdx(matBark), -dFdy(matBark)) * 5.0, vec2(-1.0), vec2(1.0)) * (1.0 - smoothstep(18.0, 48.0, viewDist)) * 0.52;',
  '  normal = normalize(normal + vec3(bkGrad.x, bkGrad.y, 0.0));',
  '}else if(matLeaf >= 0.0 && viewDist < 55.0){',
  '  vec2 lGrad = clamp(vec2(dFdx(matLeaf), dFdy(matLeaf)) * 4.5, vec2(-1.0), vec2(1.0)) * (1.0 - smoothstep(22.0, 55.0, viewDist)) * 0.42;',
  '  normal = normalize(normal + vec3(lGrad.x, lGrad.y, 0.0));',
  '}',
].join('\n');

function makeDummyCube(){
  const px=new Uint8Array([0,0,0,255]);
  const imgs=[];
  for(let i=0;i<6;i++)imgs.push(new T.DataTexture(px,1,1,T.RGBAFormat));
  const cube=new T.CubeTexture(imgs);
  cube.format=T.RGBAFormat;
  cube.type=T.UnsignedByteType;
  cube.mapping=T.CubeReflectionMapping;
  cube.minFilter=T.LinearFilter;
  cube.magFilter=T.LinearFilter;
  cube.generateMipmaps=false;
  cube.needsUpdate=true;
  return cube;
}

export function glazingMaterial(baseMat,opts={}){
  const {twoSided=true,rimExp=3.8,skyLo=-.05,skyHi=.42,dayCol='.34,.56,.78',amberCol='.92,.48,.22',
    fallbackCol='.16,.28,.40',envMin=.08,envMul=.92,fbMin=.10,fbMul=.90,rimAlpha=.40,maxAlpha=.76,...matOpts}=opts;
  const u=baseMat?._uniforms;
  const m=new T.MeshPhongMaterial({transparent:true,depthWrite:false,side:twoSided?T.DoubleSide:T.FrontSide,...matOpts});
  m.onBeforeCompile=shader=>{
    const hasEnv=!!u?.envCube;
    if(hasEnv)Object.assign(shader.uniforms,{envCube:u.envCube,envStrength:u.envStrength,daylight:u.daylight,amber:u.amber});
    shader.fragmentShader=(hasEnv?'uniform samplerCube envCube;uniform float envStrength;uniform float daylight;uniform float amber;\n':'')+
      shader.fragmentShader.replace('#include <opaque_fragment>',[
        'vec3 toward=normalize(vViewPosition);',
        twoSided?'vec3 glassN=gl_FrontFacing?normal:-normal;':'vec3 glassN=normal;',
        'vec3 horizon=inverseTransformDirection(reflect(-toward,glassN),viewMatrix);',
        `float rim=pow(1.-clamp(dot(toward,glassN),0.,1.),${rimExp});`,
        `float sky=smoothstep(${skyLo},${skyHi},horizon.y);`,
        ...(hasEnv?[
          `vec3 envCol=mix(vec3(.02,.03,.05),mix(vec3(${dayCol}),vec3(${amberCol}),amber*.75),daylight)*sky;`,
          'if(envStrength>.01)envCol=mix(envCol,textureLod(envCube,horizon,.35).rgb,envStrength*.88);',
          `outgoingLight+=envCol*(${envMin}+${envMul}*rim);`,
        ]:[
          `outgoingLight+=vec3(${fallbackCol})*sky*(${fbMin}+${fbMul}*rim);`,
        ]),
        'float specLum=dot(reflectedLight.directSpecular,vec3(.333));',
        `diffuseColor.a=clamp(diffuseColor.a+${rimAlpha}*rim+min(.38,specLum*.45),0.,${maxAlpha});`,
        '#include <opaque_fragment>'
      ].join('\n'));
  };
  m.customProgramCacheKey=()=>`glazing-${twoSided?2:1}-${!!u?.envCube}-${rimExp}-${skyLo}-${skyHi}-${dayCol}-${amberCol}-${fallbackCol}-${envMin}-${envMul}-${fbMin}-${fbMul}-${rimAlpha}-${maxAlpha}`;
  return m;
}

export function bakedSky(){
  if(typeof BRAGA_LIGHT==='undefined')return null;
  const bytes=decode(BRAGA_LIGHT);
  const map=new T.DataTexture(gunzipSync(bytes),2048,2048,T.RGFormat);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function makeMaterials(software=false,maxAniso=16){
  const {tiles,tilesHigh,normals}=generate(software,maxAniso);
  const matLut=makeMatLut();
  const dummyCube=makeDummyCube();
  const uniforms={
    skyOcclusion:{value:null},
    economy:{value:0},scanned:{value:0},hdTerrain:{value:null},streetScan:{value:null},
    followTarget:{value:new T.Vector4()},
    headlights:{value:new T.Vector4(0,0,0,0)},travelDir:{value:new T.Vector3()},
    lampGrid:{value:null},
    sunDirection:{value:new T.Vector3(-0.6,0.64,0.4)},
    tiles:{value:tiles},tilesHigh:{value:tilesHigh},normals:{value:normals},matLut:{value:matLut},
    envCube:{value:dummyCube},envStrength:{value:0},
    daylight:{value:1},amber:{value:0},gameTime:{value:0},outdoor:{value:1},
    weather:{value:new T.Vector4(0,0,0,0)},
  };
  const bumpGLSL=[
    'if(bumpIdx >= 0 && matBump > 0.0 && viewDist < mix(118.,22.,economy)){',
    '  float bFade = (1.0 - smoothstep(54.0, 118.0, viewDist)) * matBump;',
    '  vec2 mapN = (textureGrad(normals, vec3(bumpUV, float(bumpIdx)), bumpDx, bumpDy).rg * 2.0 - 1.0 - vec2(1.0/255.0)) * bFade;',
    '  normal = perturbBumpNormal(-vViewPosition, normal, mapN, bumpDx, bumpDy);',
    '}',
  ].join('\n');
  const plainBumpGLSL=[
    'else if(matPlain > 0.01 && viewDist < 40.0){',
    '  float pFade = (1.0 - smoothstep(16.0, 40.0, viewDist)) * matPlain * 0.22;',
    '  vec2 pP = plainUV * 9.5; float h0 = csNoise(pP);',
    '  vec2 pGrad = vec2(h0 - csNoise(pP + vec2(0.08, 0.0)), h0 - csNoise(pP + vec2(0.0, 0.08))) * 12.5;',
    '  normal = perturbBumpNormal(-vViewPosition, normal, pGrad * pFade, plainDx, plainDy);',
    '}',
  ].join('\n');
  const roomGrid={value:null};
  function patch(mat,mode){
    const isLand=mode==='land',isVehicle=mode==='vehicle',isActor=mode==='actor',
      isFoliage=mode==='foliage',isProp=mode==='prop',isMain=mode==='main',
      isSolid=mode==='solid',isRich=mode==='rich',isFar=mode==='far',isIndoor=mode==='indoor';
    const hasLayer=!(isLand||isActor);
    const hasFlag=isMain||isSolid||isFar;
    const hasSway=isMain||isFoliage;
    const isSlim=isActor||isFoliage||isProp;
    const hasRipples=!software&&!isSlim&&!isFar&&!isRich&&!isVehicle;
    if(software&&mat.map)mat.map.anisotropy=1;
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      if(isIndoor){
        shader.uniforms.outdoor={value:0};
        shader.uniforms.lampGrid=roomGrid;
      }
      if(isMain)shader.uniforms.cellPhase={value:0};
      shader.vertexShader=vertexExtra+(isActor?'varying vec4 actorRest;\n':'')+(hasLayer?'attribute float surface; varying vec3 vLayer; uniform float gameTime; uniform vec4 weather;\n':'')+
        shader.vertexShader.replace('#include <project_vertex>',[
          isActor?'actorRest=vec4(position,uv.x);':'',
          hasFlag?'if(surface==22.){float gust=1.0+weather.x*.45+weather.z*.85;float wave=sin(gameTime*3.1*gust+uv.x*6.28+uv.y*1.4);transformed.xz+=vec2(.082,-.042)*uv.x*wave*gust;transformed.y+=.036*uv.x*sin(gameTime*3.7*gust+uv.x*4.)*gust;}':'',
          hasSway?'if(surface=='+S.sprig+'.0||surface=='+(128+S.sprig)+'.0||((surface=='+S.leaves+'.0||surface=='+(128+S.leaves)+'.0)&&uv.y>=-1.0)){':'',
          hasSway?'  vec3 leaf=transformed;':'',
          '#ifdef USE_INSTANCING',
          hasSway?'  leaf+=instanceMatrix[3].xyz;':'',
          '#endif',
          hasSway?'  float gust=1.0+weather.x*.55+weather.z*1.1;':'',
          hasSway?'  float wind=sin(gameTime*1.89*gust+dot(leaf,vec3(.679,.424,.97)))+.35*sin(gameTime*3.1*gust+dot(leaf,vec3(.21,.83,-.47)));':'',
          hasSway?'  float amp=(surface=='+S.sprig+'.0||surface=='+(128+S.sprig)+'.0)?uv.y:0.28;':'',
          hasSway?'  transformed+=vec3(.029,.013,.012)*amp*wind*gust;':'',
          hasSway?'}':'',
          '#include <project_vertex>',
          'vec4 surfacePos=vec4(transformed,1.);',
          '#ifdef USE_INSTANCING',
          'surfacePos = instanceMatrix*surfacePos;',
          '#endif',
          'vSurfacePosition = (modelMatrix*surfacePos).xyz;',
          'vec3 _sn=objectNormal;',
          '#ifdef USE_INSTANCING',
          '_sn=mat3(instanceMatrix)*_sn;',
          '#endif',
          'vSurfaceNormal = mat3(modelMatrix)*_sn;',
          hasLayer?'vLayer=vec3(uv,surface);':'',
        ].join('\n'));
      const header=isActor?actorFragmentExtra:(isFoliage||isProp)?slimTexFragmentExtra
        :isSolid?solidFragmentExtra:isRich?richFragmentExtra:isFar?farFragmentExtra
        :isVehicle?vehicleFragmentExtra:fragmentExtra;
      const sample=isActor?actorSample:isFoliage?foliageSample:isProp?propSample
        :isLand?terrainSample:isSolid?solidSample(software):isRich?richSample(software)
        :isFar?farSample:isVehicle?vehicleSample:materialSample(software);
      const normalMaps=(software||isActor||isProp||isFar||isVehicle)?'#include <normal_fragment_maps>'
        :isFoliage?'#include <normal_fragment_maps>\n'+leafBarkNormalGLSL
        :isRich?'#include <normal_fragment_maps>\n'+bumpGLSL
        :isSolid?'#include <normal_fragment_maps>\n'+bumpGLSL+'\n'+plainBumpGLSL
        :'#include <normal_fragment_maps>\n'+bumpGLSL+'\n'+plainBumpGLSL+'\nelse '+leafBarkNormalGLSL;
      const detail=!software&&(isLand||isMain||isSolid||isIndoor||isRich);
      let surfaceSample=sample;
      if(detail){
        // Keep authored joints, wall colour and wetness. Modulate by the
        // linearised albedo relative to the average of each scanned map.
        const layer=isLand?'layer':'kind',colour=isLand?'texel':'pix';
        const marker=isLand?'float tWet =':'bumpUV = uvv; bumpDx = duvX; bumpDy = duvY;';
        const maps=`
          vec2 hdSlope=vec2(0.);
          if(scanned>.5 && viewDist<74.){
            float hdKind=${layer};
            float slot=hdKind==10.?0.:hdKind==13.?2.:hdKind==1.?4.:
              (hdKind==12.||hdKind==29.||hdKind==${S.boardConcrete}.||hdKind==${S.kerb}.||hdKind==44.)?6.:-1.;
            if(slot>=0.){
              float fade=1.-smoothstep(24.,74.,viewDist);
              vec3 albedo=textureGrad(hdTerrain,vec3(bumpUV,slot),bumpDx,bumpDy).rgb;
              vec4 relief=textureGrad(hdTerrain,vec3(bumpUV,slot+1.),bumpDx,bumpDy);
              vec3 meanColor=slot==0.?vec3(.27):slot==2.?vec3(.31,.38,.21):slot==4.?vec3(.85,.835,.824):vec3(.72);
              vec3 grain=albedo/meanColor;
              ${colour}*=mix(vec3(1.),clamp(grain*grain,vec3(.52),vec3(1.55)),fade*(slot==2.?.55:.72));
              matRough=mix(matRough,clamp(relief.a,.32,.96),fade*.65);
              hdSlope=(relief.rg*2.-1.)*fade*(slot==4.?.52:.74);
            }
            float scan=hdKind==24.?0.:hdKind==3.?2.:
              (hdKind==2.||hdKind==11.||hdKind==15.||hdKind==31.||hdKind==29.||hdKind==12.)?4.:
              hdKind==${S.woodDeck}.?8.:hdKind==23.?10.:hdKind==14.?12.:
              hdKind==${S.ribbed}.?14.:-1.;
            if(scan>=0.){
              float fade=1.-smoothstep(27.,74.,viewDist);
              vec4 tex=textureGrad(streetScan,vec3(bumpUV,scan),bumpDx,bumpDy);
              vec2 slope=textureGrad(streetScan,vec3(bumpUV,scan+1.),bumpDx,bumpDy).ag*2.-1.;
              vec3 avg=scan==0.?vec3(.51,.48,.40):scan==2.?vec3(.57,.31,.17):
                scan==4.?vec3(.31):scan==8.?vec3(.5,.44,.40):scan==10.?vec3(.53,.42,.33):
                scan==12.?vec3(.32,.31,.11):vec3(.68,.56,.36);
              vec3 stone=clamp(tex.rgb/avg,vec3(.27),vec3(1.64));
              vec3 grain=mix(vec3(dot(stone,vec3(.255,.62,.125))),stone,.48);
              // Leave the surveyed paving motifs intact. On the plain granite
              // courses fade out the repetitive procedural joint grid.
              if(hdKind==11.||hdKind==29.||hdKind==12.){
                ${colour}=mix(${colour},vec3(.73)*grain*grain,.68*fade);
                matCav=mix(matCav,clamp(grain.g,.58,1.),.47*fade);
              }else ${colour}*=mix(vec3(1.),grain*grain,fade*(scan==4.?.44:.64));
              matRough=mix(matRough,clamp(tex.a,.28,.96),.71*fade);
              hdSlope+=slope*fade*(scan==2.?1.18:.82);
            }
          }
        `;
        surfaceSample=sample.replace(marker,isLand?maps+marker:marker+maps);
      }
      if(!software&&(isFoliage||isProp)){
        const finish=isFoliage?
          'kind=='+S.leaves+'.0&&uvv.y< -1.':'kind=='+S.woodDeck+'.0';
        const end='diffuseColor.rgb *= pix';
        surfaceSample=surfaceSample.replace(end,`
          if(scanned>.5&&viewDist<44.&&${finish}){
            vec2 uv=vLayer.xy;
            vec4 scan=texture(streetScan,vec3(uv,${isFoliage?'6.':'8.'}));
            vec3 tone=clamp(scan.rgb/${isFoliage?'vec3(.34,.28,.24)':'vec3(.5,.44,.40)'},vec3(.38),vec3(1.72));
            float fade=(1.-smoothstep(21.,44.,viewDist))*.8;
            pix=mix(pix,tone*tone,fade);
            matRough=mix(matRough,scan.a,fade);
            ${isFoliage?'matBark=mix(matBark,scan.g,fade);':''}
          }`+end);
      }
      const scanHeader=detail||!software&&(isFoliage||isProp)?'uniform float scanned; uniform highp sampler2DArray streetScan;\n':'';
      shader.fragmentShader='uniform sampler2D skyOcclusion;\n'+scanHeader+'uniform float economy;\n'+(detail?'uniform highp sampler2DArray hdTerrain;\n':'')+header+(hasLayer?'varying vec3 vLayer;\n':'')+(isMain?'uniform float cellPhase;\n':'')+
        shader.fragmentShader
          .replace('#include <clipping_planes_fragment>',isMain?CELL_PHASE_GLSL:'#include <clipping_planes_fragment>')
          .replace('#include <shadowmap_pars_fragment>',patchedShadowPars)
          .replace('#include <lights_lambert_pars_fragment>',enhancedLambertPars(isVehicle))
          .replace('#include <lights_fragment_begin>',isIndoor?'':patchedLightsBegin)
          .replace('#include <lights_fragment_maps>',isIndoor?'':'#include <lights_fragment_maps>')
          .replace('#include <map_fragment>',surfaceSample)
          .replace('#include <normal_fragment_maps>',detail?normalMaps.replace('normal, mapN,','normal, mapN+hdSlope*bFade,'):normalMaps)
          .replace('#include <lights_lambert_fragment>',[
            'vec3 _gDndu = dFdx( normal ), _gDndv = dFdy( normal );',
            'float _gVar = clamp( 0.55 * max( dot( _gDndu, _gDndu ), dot( _gDndv, _gDndv ) ), 0.0, 0.32 );',
            'float matRoughAA = sqrt( clamp( matRough * matRough + _gVar, 0.0025, 1.0 ) );',
            ...(hasRipples?[
              'if(economy<.5 && outdoor > 0.5 && weather.z > 0.02 && viewDist < 42.0 && matPuddle > 0.04){',
              '  if(inverseTransformDirection(normal, viewMatrix).y > 0.86){',
              '    vec2 rg = rainRippleGrad(vSurfacePosition.xz, gameTime, weather.z) * (1.0 - smoothstep(20.0, 42.0, viewDist)) * matPuddle * 0.82;',
              '    normal = normalize(normal + (viewMatrix * vec4(rg.x, 0.0, rg.y, 0.0)).xyz);',
              '  }',
              '}',
            ]:[]),
            'LambertMaterial material;',
            'material.diffuseColor = diffuseColor.rgb; material.specularStrength = specularStrength;',
            'material.roughness = matRoughAA; material.specStrength = matSpec; material.f0 = matF0; material.clearcoat = matCoat;',
          ].join('\n'))
          .replace('#include <lights_fragment_end>',isIndoor?indoorLighting:lightsEnd({isVehicle,slim:isSlim}))
          .replace('#include <tonemapping_fragment>',[
            '#if defined(USE_FOG) && defined(FOG_EXP2)',
            'if(outdoor > 0.5) gl_FragColor.rgb = applyAerialFog(gl_FragColor.rgb, vSurfacePosition, cameraPosition, sunN, daylight, amber, fogDensity);',
            '#endif',
            'gl_FragColor.rgb = clamp(gl_FragColor.rgb, vec3(0.0), vec3(32.0));',
            '#include <tonemapping_fragment>',
          ].join('\n'))
          .replace('#include <fog_fragment>','if(outdoor <= 0.5){\n#include <fog_fragment>\n}');
      if(isIndoor)shader.fragmentShader=shader.fragmentShader.replace(LAMP_GRID_GLSL,lampGridGLSL(indoorSpan));
    };
    mat.customProgramCacheKey=()=>isIndoor?'indoor-v5':(isMain?'surface':mode)+'-v12';
    return mat;
  }
  const lambert=(mode,a2c=false,side=T.DoubleSide)=>patch(new T.MeshLambertMaterial({vertexColors:true,side,shadowSide:side,...(a2c?{alphaToCoverage:!software}:{})}),mode);
  const main=lambert('main',true),indoor=patch(main.clone(),'indoor');
  indoor.fog=false;
  indoor.setFixtures=lights=>updateLampGrid(roomGrid,lights,indoorSpan);
  const solid=lambert('solid'),solidFront=lambert('solid',false,T.FrontSide);
  const rich=lambert('rich'),richFront=lambert('rich',false,T.FrontSide);
  const actor=lambert('actor'),vehicle=lambert('vehicle');
  Object.assign(main,{
    _instanced:lambert('prop'),_foliage:lambert('foliage',true),_far:lambert('far'),
    _actor:actor,_skinned:actor,_uniforms:uniforms,_hasPhase:true,
    _split:{fn:surfaceBucket,mats:[solid,rich,main],front:[solidFront,richFront,main]},
  });
  vehicle._uniforms=uniforms;
  const terrain=map=>patch(new T.MeshLambertMaterial({map}),'land');
  return {main,indoor,vehicle,actor,terrain,uniforms,software,dummyCube};
}

