import * as T from 'three';
import {TAU,rng,choose} from '../core/math.js';
import {makeFinishes} from './finishes.js';
import {makeFoliage} from './foliageTexture.js';
import {LAMP_GRID_GLSL} from './lampGrid.js';

export const S=Object.freeze({
  mirrorGlass:100,leaves:letterLayers+8,sprig:letterLayers+9,
  hexPavers:letterLayers,limestone:letterLayers+1,ceramic:letterLayers+2,
  blind:letterLayers+3,ribbed:letterLayers+4,interlock:letterLayers+5,solar:letterLayers+6,underpass:letterLayers+7,
  kerb:letterLayers+10,woodDeck:letterLayers+11,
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
  vec3 zenithDay = vec3(0.014, 0.128, 0.54);
  vec3 midDay    = vec3(0.070, 0.345, 0.79);
  vec3 horizDay  = vec3(0.50, 0.74, 0.94);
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
export const CLOUD_SHADOW_GLSL=`
float csHash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*0.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float csNoise(vec2 p){
  vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(csHash(i),csHash(i+vec2(1.0,0.0)),f.x),
             mix(csHash(i+vec2(0.0,1.0)),csHash(i+vec2(1.0,1.0)),f.x),f.y);
}
float cloudShadow(vec3 worldPos, vec3 sun, float gameTime, float daylight){
  if(daylight < 0.02 || sun.y < 0.05) return 1.0;
  vec2 cloudXZ = worldPos.xz + sun.xz * ((2600.0 - worldPos.y) / max(sun.y, 0.22));
  vec2 cp = cloudXZ * 0.00055 + vec2(gameTime * 0.0055, -gameTime * 0.0018);
  mat2 rot = mat2(1.63, 1.19, -1.19, 1.63);
  float vapor = 0.65 * csNoise(cp) + 0.35 * csNoise(rot * cp);
  float shade = smoothstep(0.50, 0.75, vapor);
  float sunFade = smoothstep(0.05, 0.25, sun.y) * daylight;
  return mix(1.0, 0.70, shade * sunFade);
}
`;
export const PUDDLE_GLSL=`
float wHash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*0.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float wNoise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(wHash(i), wHash(i+vec2(1.0,0.0)), f.x),
             mix(wHash(i+vec2(0.0,1.0)), wHash(i+vec2(1.0,1.0)), f.x), f.y);
}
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
  [S.granite, 2.2, 1.3], [S.ashlar, 2.1, 1.2], [S.brick, 2.4, 1.4],
  [S.calçada, 2.45, 1.60], [S.graniteFloor, 2.35, 1.55], [S.roof, 2.2, 1.3],
  [S.hexPavers, 2.1, 1.3], [S.interlock, 2.0, 1.3], [S.stone, 1.8, 1.1],
  [S.slabs, 1.95, 1.30], [S.sidewalk, 1.85, 1.25], [S.crivos, 2.0, 1.2],
  [S.kerb, 2.1, 1.35], [S.woodDeck, 1.9, 1.2],
  [S.door, 1.9, 1.1], [S.blind, 2.1, 1.2], [S.ribbed, 2.0, 1.1],
  [S.blue, 1.5, 1.0], [S.rust, 1.5, 1.0], [S.ceramic, 1.4, 0.9],
  [S.limestone, 1.4, 0.9], [S.underpass, 1.4, 0.9], [S.tunnel, 1.8, 1.1],
  [S.bore, 1.0, 0.6], [S.canopy, 1.0, 0.6], [S.stucco, 0.65, 0.45],
  [S.asphalt, 1.35, 0.85], [S.earth, 1.1, 0.7], [S.grass, 1.0, 0.75],
  [S.marble, 0.65, 0.45], [S.solar, 1.3, 0.8],
];
const bumpSlot=new Map(BUMP_CONFIG.map(([id],i)=>[id,i]));
const slotOf=id=>bumpSlot.get(id)??-1;
function generate(software,maxAniso) {
  const count=S.woodDeck+1,BN=software?256:512,mask=BN-1,cStep=BN===N?2:1;
  const data=new Uint8Array(N*N*count*4),can=document.createElement('canvas');
  const normalData=software?null:new Uint8Array(BN*BN*BUMP_CONFIG.length*2);
  const hBuf=new Float32Array(BN*BN),tmpBuf=new Float32Array(BN*BN);
  can.width=N;can.height=N;
  const g=can.getContext('2d',{willReadFrequently:true});
  const R=rng(39182);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function line(a,b,c,d,w,col){g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineWidth=w;g.strokeStyle=col;g.stroke()}
  function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
  function circleWrap(x,y,r,c){
    g.fillStyle=c;
    const xs=x<r+1?[x,x+N]:x>N-r-1?[x,x-N]:[x];
    const ys=y<r+1?[y,y+N]:y>N-r-1?[y,y-N]:[y];
    for(const px of xs)for(const py of ys){g.beginPath();g.arc(px,py,r,0,TAU);g.fill()}
  }
  function wrapDraw(x,y,w,h,fn){
    const xs=x<2?[0,N]:x+w>N-2?[0,-N]:[0];
    const ys=y<2?[0,N]:y+h>N-2?[0,-N]:[0];
    for(const dx of xs)for(const dy of ys)fn(x+dx,y+dy);
  }
  function grad(x,y,w,h,a,b,vertical=true) {
    const s=g.createLinearGradient(x,y,x+(vertical?0:w),y+(vertical?h:0));
    s.addColorStop(0,a);s.addColorStop(1,b);box(x,y,w,h,s);
  }
  function text(s,x,y,size,c,font='Georgia',max=N-28,weight='bold'){
    g.font=weight+' '+size+'px '+font;
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=c;
    g.fillText(s,x,y,max);
  }
  const grey=n=>'rgb('+n+','+n+','+n+')';
  function captureAlphaMask(drawFn){
    box(0,0,N,N,'#000');
    drawFn();
    const px=g.getImageData(0,0,N,N).data;
    const out=new Uint8Array(N*N);
    for(let i=0;i<out.length;i++)out[i]=px[i*4];
    box(0,0,N,N,'#fff');
    return out;
  }
  function finish(id,grain=0,alphaMask=null) {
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
        const writeH=hasBump&&BN===N;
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
      if(hasBump&&BN===N){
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
      if(BN!==N){
        const inv=1/(255*4);
        for(let y=0;y<BN;y++){
          const y0=offset+(y*2)*rowBytes,y1=y0+rowBytes,row=y*BN;
          for(let x=0;x<BN;x++){
            const p0=y0+(x*2)*4,p1=p0+4,p2=y1+(x*2)*4,p3=p2+4;
            const r=data[p0]+data[p1]+data[p2]+data[p3];
            const gr=data[p0+1]+data[p1+1]+data[p2+1]+data[p3+1];
            const bl=data[p0+2]+data[p1+2]+data[p2+2]+data[p3+2];
            hBuf[row+x]=(r*.299+gr*.587+bl*.114)*inv;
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
      if(BN===N){
        for(let y=0;y<BN;y++){
          const y0=((y-c2)&mask)*BN,y1=((y-cStep)&mask)*BN,y2=y*BN,y3=((y+cStep)&mask)*BN,y4=((y+c2)&mask)*BN;
          const yOff=offset+y2*4;
          for(let x=0;x<BN;x++){
            const c=hBuf[y2+x]-(tmpBuf[y0+x]+tmpBuf[y1+x]+tmpBuf[y2+x]+tmpBuf[y3+x]+tmpBuf[y4+x])*.2;
            const t=c*cavGain;
            let ao=((0.98+(t<0.02?t:0.02))*255+0.5)|0;
            data[yOff+x*4+3]=ao<145?145:ao>255?255:ao;
          }
        }
      }else{
        for(let y=0;y<BN;y++){
          const y0=((y-c2)&mask)*BN,y1=((y-cStep)&mask)*BN,y2=y*BN,y3=((y+cStep)&mask)*BN,y4=((y+c2)&mask)*BN;
          const r0=offset+(y*2)*rowBytes,r1=r0+rowBytes;
          for(let x=0;x<BN;x++){
            const c=hBuf[y2+x]-(tmpBuf[y0+x]+tmpBuf[y1+x]+tmpBuf[y2+x]+tmpBuf[y3+x]+tmpBuf[y4+x])*.2;
            const t=c*cavGain;
            let ao=((0.98+(t<0.02?t:0.02))*255+0.5)|0;
            ao=ao<145?145:ao>255?255:ao;
            const p0=r0+(x*2)*4,p2=r1+(x*2)*4;
            data[p0+3]=data[p0+7]=data[p2+3]=data[p2+7]=ao;
          }
        }
      }
      if(normalData){
        const nOff=slot*BN*BN*2,scale=-strength*(BN===N?.62:.5);
        for(let y=0;y<BN;y++){
          const ym=((y-1)&mask)*BN,y0=y*BN,yp=((y+1)&mask)*BN;
          for(let x=0;x<BN;x++){
            const xm=(x-1)&mask,xp=(x+1)&mask;
            const gx=((hBuf[yp+xp]+2*hBuf[y0+xp]+hBuf[ym+xp])-(hBuf[yp+xm]+2*hBuf[y0+xm]+hBuf[ym+xm]))*scale;
            const gy=((hBuf[yp+xm]+2*hBuf[yp+x]+hBuf[yp+xp])-(hBuf[ym+xm]+2*hBuf[ym+x]+hBuf[ym+xp]))*scale;
            const k=nOff+(y0+x)*2;
            const nx=gx<-1?-1:gx>1?1:gx,ny=gy<-1?-1:gy>1?1:gy;
            normalData[k]=(127.5+nx*127.5+0.5)|0;
            normalData[k+1]=(127.5+ny*127.5+0.5)|0;
          }
        }
      }
    }
    box(0,0,N,N,'#ffffff');
  }
  function fleck(count,radius,light,alpha) {
    const B=4;
    const buckets=Array.from({length:B*2},()=>[]);
    for(let i=0;i<count;i++){
      const isL=R()<light?0:B;
      const bi=Math.min(B-1,(R()*B)|0);
      buckets[isL+bi].push(R()*N,R()*N,(.02+R())*radius);
    }
    const small=radius<=2.4;
    for(let b=0;b<B*2;b++){
      const pts=buckets[b];
      if(!pts.length)continue;
      const a=((b%B)+0.5)/B*alpha;
      g.fillStyle=b<B?'rgba(255,255,255,'+a.toFixed(4)+')':'rgba(46,27,19,'+a.toFixed(4)+')';
      g.beginPath();
      for(let i=0;i<pts.length;i+=3){
        const x=pts[i],y=pts[i+1],r=pts[i+2];
        const x0=x<r+1?x+N:-1,x1=x>N-r-1?x-N:-1;
        const y0=y<r+1?y+N:-1,y1=y>N-r-1?y-N:-1;
        if(small){
          const d=r*2;
          g.rect(x-r,y-r,d,d);
          if(x0>=0)g.rect(x0-r,y-r,d,d);
          if(x1>=0)g.rect(x1-r,y-r,d,d);
          if(y0>=0)g.rect(x-r,y0-r,d,d);
          if(y1>=0)g.rect(x-r,y1-r,d,d);
        }else{
          g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);
          if(x0>=0){g.moveTo(x0+r,y);g.arc(x0,y,r,0,TAU)}
          if(x1>=0){g.moveTo(x1+r,y);g.arc(x1,y,r,0,TAU)}
          if(y0>=0){g.moveTo(x+r,y0);g.arc(x,y0,r,0,TAU)}
          if(y1>=0){g.moveTo(x+r,y1);g.arc(x,y1,r,0,TAU)}
        }
      }
      g.fill();
    }
  }
  function masonry(nx,ny,gap,random,stone,stagger=true){
    box(0,0,N,N,stone?'#77766f':'#9a968c');
    const W=N/nx,H=N/ny;
    for(let j=0;j<ny;j++){
      let offset=j%2&&stagger?-W*.5:0;
      let first=offset;
      for(let i=0;i<nx;i++){
        const right=(i===nx-1?N+first:(i+1+(R()-.5)*random)*W+first);
        const x=offset+gap*.5,y=j*H+gap*.5,w=right-offset-gap,h=H-gap;
        const shade=stone?181+R()*62:213+R()*39;
        const warm=R()*13;
        const c='rgb('+(shade+warm)+','+shade+','+(shade-warm)+')';
        for(let t=0;t<=(offset<0?1:0);t++){
          let xx=x+t*N;
          g.beginPath();g.roundRect(xx,y,w,h,Math.min(w,h)*.026+R()*1.8);g.fillStyle=c;g.fill();
          line(xx+1,y+1,xx+w-1,y+1,1.8,'#ffffffa6');line(xx+1,y+1,xx+1,y+h-1,1.5,'#ffffff6a');
          line(xx,y+h-1,xx+w,y+h-1,1.8,'#43372944');
          line(xx+w-1,y+1,xx+w-1,y+h-1,1.4,'#221b151f');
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
    grad(16,12,480,490,'#1e2c36',main);
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      let x=25+i*236,y=24+j*234;
      grad(x,y,222,221,night?'#1d2630':'#284658',night?'#343238':'#5c7884');
      grad(x,y,222,34,'#08081092','#0c0c1000');
      box(x,y,5,222,'#00000044');
      line(x+24,y+219,x+199,y+28,28,'#ffffff0a');
    }
    const bars=[[244,10,24,490],[18,246,476,14],[8,4,18,506],[486,4,18,506],[8,4,490,14],[8,494,490,14]];
    for(const [rx,ry,rw,rh] of bars){
      box(rx,ry,rw,rh,frame);
      line(rx+1,ry+1,rx+rw-1,ry+1,1.6,'#ffffff3e');
      line(rx+1,ry+1,rx+1,ry+rh-1,1.4,'#ffffff28');
      line(rx+1,ry+rh-1,rx+rw-1,ry+rh-1,1.6,'#00000038');
    }
    grad(0,0,N,78,'#0c090688','#09070c00');
    grad(0,0,44,N,'#0e071444','#0e071400',false);
    return mask;
  }
  box(0,0,N,N,'white');finish(0);
  box(0,0,N,N,'#f8f6f1');fleck(1300,13,.4,.037);fleck(12000,1.5,.4,.12);finish(S.stucco,8);
  masonry(3,5,2,.52,false);fleck(3200,5,.45,.09);fleck(14000,1.8,.33,.31);finish(S.granite,26);
  for(let j=0;j<8;j++)for(let i=0;i<14;i++){
    const x=i*N/14,w=N/14,y=j*64;
    let c=R()*42+176;
    box(x,y,w+1,65,grey(c));
    grad(x,y,w*.52,64,'#21130cb8','#ffffff30',false);
    grad(x+w*.52,y,w*.48,64,'#ffffff48','#13050068',false);
    line(x,y,x+w,y,2.2,'#4615089c');
    grad(x,y+2,w,11,'#2f10057a','#35130600');
    line(x+3,y+62,x+w-3,y+62,1.8,'#ffffff94');
  }
  finish(S.roof,16);
  for(let [surf,base,a,b,c] of [[S.blue,'#e2efe9','#20568f','#4186b4','#91bfd5'],[S.rust,'#f1dfb1','#87331f','#bf5d37','#da9867']]){
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      g.save();g.translate(i*64+32,j*64+32);
      box(-32,-32,64,64,base);
      g.strokeStyle=a;g.lineWidth=1.6;g.strokeRect(-29,-29,58,58);
      for(let l=0;l<4;l++){
        g.rotate(Math.PI/2);
        g.beginPath();g.moveTo(0,-5);g.bezierCurveTo(22,-19,0,-18,0,-30);
        g.bezierCurveTo(0,-18,-22,-19,0,-5);g.fillStyle=b;g.fill();
        circle(19,19,7,c);circle(18,18,4,a);
        line(6,7,27,27,2,a);circle(0,-16,3,base);
      }
      circle(0,0,7,a);circle(0,0,3,c);
      line(-32,-32,32,-32,3,'#151c3080');line(-32,-32,-32,32,3,'#42382a60');
      g.restore();
    }
    finish(surf,21);
  }
  finish(S.window,6,glazedWindow('#4a5f69','#ede5cd',false));
  box(0,0,N,N,'#50342c');
  for(let i=0;i<88;i++)box(i*6,0,3,N,'rgba(217,133,66,'+R()*.16+')');
  for(let i=0;i<2;i++)for(let j=0;j<2;j++){
    const x=20+i*256,y=22+j*241;
    box(x,y,210,212,'#2c1e19');box(x+8,y+7,200,198,'#896041');box(x+14,y+11,188,183,'#613c2c');
    grad(x+20,y+19,174,174,'#4d3023','#73513a');
  }
  line(256,0,256,N,6,'#261813');circle(224,280,12,'#dcac5c');circle(220,276,4,'#f4db88');
  grad(0,0,N,60,'#120c08a4','#100c0a00');finish(S.door,10);
  finish(S.glass);finish(S.lamp);
  const rgb=(r,gr,b)=>'rgb('+(r|0)+','+(gr|0)+','+(b|0)+')';
  function dome(xx,yy,w,h,r,cIn,cOut){
    g.beginPath();g.roundRect(xx,yy,w,h,r);
    g.save();g.translate(xx+w*.5,yy+h*.5);g.scale(1,h/w);
    const gr=g.createRadialGradient(-w*.06,-w*.06,w*.05,0,0,w*.68);
    gr.addColorStop(0,cIn);gr.addColorStop(.65,cIn);gr.addColorStop(1,cOut);
    g.fillStyle=gr;g.fill();g.restore();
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
  box(0,0,N,N,'#dad9d5');
  for(let i=0;i<36;i++){
    const a=R()<.5?'rgba(255,253,248,'+(.022+R()*.022)+')':'rgba(38,40,46,'+(.022+R()*.024)+')';
    circleWrap(R()*N,R()*N,22+R()*30,a);
  }
  for(let v=0;v<5;v++){
    let cx=R()*N,cy=R()*N,ang=R()*TAU;
    const steps=26;
    for(let s=0;s<steps;s++){
      ang+=(R()-.5)*.72;
      const len=7+R()*9,nx=cx+Math.cos(ang)*len,ny=cy+Math.sin(ang)*len;
      for(const dx of [-N,0,N])for(const dy of [-N,0,N]){
        if(Math.max(cx+dx,nx+dx)<-4||Math.min(cx+dx,nx+dx)>N+4||Math.max(cy+dy,ny+dy)<-4||Math.min(cy+dy,ny+dy)>N+4)continue;
        line(cx+dx+.7,cy+dy+.7,nx+dx+.7,ny+dy+.7,2.4,'rgba(235,233,228,0.08)');
        line(cx+dx,cy+dy,nx+dx,ny+dy,1.3,'rgba(52,53,58,0.20)');
      }
      cx=((nx%N)+N)%N;cy=((ny%N)+N)%N;
    }
  }
  const chips=['#b4b2ac','#ebe9e4','#8e8d89','#cdcac2'];
  const chipBuckets=[[],[],[],[]],chipShad=[];
  for(let i=0;i<3000;i++){
    const x=R()*N,y=R()*N,rad=1.0+R()*.9,ci=(R()*4)|0;
    chipShad.push(x+.8,y+.8,rad);
    chipBuckets[ci].push(x,y,rad);
  }
  const fillDots=(pts,col)=>{
    g.fillStyle=col;g.beginPath();
    for(let i=0;i<pts.length;i+=3){
      const x=pts[i],y=pts[i+1],r=pts[i+2];
      g.moveTo(x+r,y);g.arc(x,y,r,0,TAU);
      if(x<r+1){g.moveTo(x+N+r,y);g.arc(x+N,y,r,0,TAU)}
      else if(x>N-r-1){g.moveTo(x-N+r,y);g.arc(x-N,y,r,0,TAU)}
      if(y<r+1){g.moveTo(x+r,y+N);g.arc(x,y+N,r,0,TAU)}
      else if(y>N-r-1){g.moveTo(x+r,y-N);g.arc(x,y-N,r,0,TAU)}
    }
    g.fill();
  };
  fillDots(chipShad,'rgba(42,40,38,0.24)');
  for(let ci=0;ci<4;ci++)fillDots(chipBuckets[ci],chips[ci]);
  fleck(16000,1.25,.46,.19);
  finish(S.asphalt,24);
  box(0,0,N,N,'#5e5a52');fleck(2600,1.8,.28,.18);
  paveCourses(12,12,3.2,.36,true,(xx,yy,w,h)=>{
    const dark=R()<.14,luma=(dark?172:192)+R()*42,warm=(R()-.35)*14;
    const j=(R()-.5)*1.8,h0=h+(R()-.5)*1.8;
    dome(xx,yy+j*.5,w,h0,Math.min(w,h0)*.16+R()*1.2,
      rgb(luma+12+warm,luma+12,luma+10-warm),
      rgb(luma-26+warm,luma-27,luma-26-warm));
  });
  fleck(14000,1.2,.35,.22);finish(S.graniteFloor,22);
  box(0,0,N,N,'#68645c');fleck(1800,1.5,.25,.14);
  paveCourses(4,7,3.4,.14,true,(xx,yy,w,h)=>{
    const luma=214+R()*26,warm=(R()-.3)*11,r=2.5;
    g.beginPath();g.roundRect(xx-.7,yy-.7,w+1.4,h+1.4,r);g.fillStyle='#4f4c46';g.fill();
    g.beginPath();g.roundRect(xx,yy,w,h,r);
    g.fillStyle=rgb(luma+warm,luma,luma-warm);g.fill();
    g.strokeStyle='rgba(72,66,58,0.28)';g.lineWidth=2.2;g.stroke();
    g.beginPath();g.roundRect(xx+1.8,yy+1.8,w-3.6,h-3.6,1.6);
    g.strokeStyle='rgba(255,252,245,0.18)';g.lineWidth=1.4;g.stroke();
  });
  fleck(10000,1.4,.38,.20);finish(S.slabs,15);
  box(0,0,N,N,'#8fa372');fleck(1800,15,.46,.18);
  {
    const cols=['#2a421e54','#dfe69262','#172a1858'];
    const segs=[[],[],[]];
    for(let i=0;i<58000;i++){
      const x=R()*N,y=R()*N,v=R(),dx=R()*6-3,dy=-R()*7;R();
      segs[v<.44?0:v<.85?1:2].push(x,y,x+dx,y+dy);
    }
    g.lineWidth=1.7;
    for(let c=0;c<3;c++){
      const s=segs[c];
      g.strokeStyle=cols[c];g.beginPath();
      for(let i=0;i<s.length;i+=4){g.moveTo(s[i],s[i+1]);g.lineTo(s[i+2],s[i+3])}
      g.stroke();
    }
  }
  finish(S.grass,26);
  box(0,0,N,N,'#d8cab5');fleck(900,18,.52,.11);fleck(6500,3.2,.56,.26);
  {
    const pebCols=['#ebe2d2','#b9a890','#8f7b65'];
    const sh=[],peb=[[],[],[]];
    for(let i=0;i<2600;i++){
      const x=R()*N,y=R()*N,rad=.7+R()*1.8,warm=R();
      sh.push(x,y+1,rad*1.05);
      peb[warm<.38?0:warm<.72?1:2].push(x,y,rad);
    }
    const drawPeb=(pts,col)=>{
      g.fillStyle=col;g.beginPath();
      for(let i=0;i<pts.length;i+=3){g.moveTo(pts[i]+pts[i+2],pts[i+1]);g.arc(pts[i],pts[i+1],pts[i+2],0,TAU)}
      g.fill();
    };
    drawPeb(sh,'rgba(36,24,14,0.16)');
    for(let c=0;c<3;c++)drawPeb(peb[c],pebCols[c]);
  }
  finish(S.earth,23);
  masonry(4,7,2.4,.62,true);fleck(6000,3,.31,.16);fleck(16000,1.1,.23,.29);finish(S.ashlar,25);
  grad(0,0,N,N,'#25323e','#64574c');
  for(let i=0;i<4;i++){
    let y=110+i*86;
    line(22,y,490,y,9,'#29222a');
    for(let j=0;j<14;j++){
      let x=29+j*33;
      box(x,y-18-R()*36,18+R()*11,22+R()*18,choose(R,['#c5975e','#523c34','#aa5e45','#836849','#33505a','#b89465']));
    }
  }
  for(let x of [140,372])circle(x,42,10,'#f1d89b');
  grad(0,0,N,N,'#366175a1','#18223365');
  line(50,472,314,0,80,'#f0fcff0d');
  for(let x of [12,260,500])box(x-8,0,16,N,'#21242b');
  box(0,0,N,68,'#23252b');box(0,433,N,80,'#313130');finish(S.shop,7);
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
    let a=j*TAU/12;
    text(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][j],256+Math.sin(a)*179,256-Math.cos(a)*179,43,'#382926');
  }
  line(256,256,168,173,16,'#34261b');line(256,256,344,119,10,'#34261b');circle(256,256,20,'#382924');finish(S.clock);
  box(0,0,N,N,'#bad0d4');
  {
    const s0=[],s1=[];
    for(let i=0;i<3300;i++){
      const x=R()*N,y=R()*N,x2=x+R()*44-22,y2=y+R()*8-4;R();
      (R()>.4?s0:s1).push(x,y,x2,y2);
    }
    g.lineWidth=1.6;
    for(const [pts,col] of [[s0,'#5c86904d'],[s1,'#ffffffae']]){
      g.strokeStyle=col;g.beginPath();
      for(let i=0;i<pts.length;i+=4){g.moveTo(pts[i],pts[i+1]);g.lineTo(pts[i+2],pts[i+3])}
      g.stroke();
    }
  }
  finish(S.water,12);
  box(0,0,N,N,'#37302a');
  for(let i=-16;i<32;i++){
    line(i*32,0,i*32+512,512,9,'#987150');line(i*32,0,i*32-512,512,9,'#af8257');
  }
  finish(S.crivos,6);
  finish(S.darkWindow,5,glazedWindow('#383c42','#3c3330',true));
  box(0,0,N,N,'#d5222d');box(0,0,N*.4,N,'#087550');
  circle(205,256,117,'#f1c440');circle(205,256,103,'#b53a2a');circle(205,256,75,'#fff5d5');
  for(let [x,y] of [[0,0],[-45,0],[45,0],[0,-44],[0,44]])circle(205+x,256+y,15,'#17436f');
  finish(S.flag);
  masonry(8,21,3,.18,true);finish(S.brick,16);
  box(0,0,N,N,'#69645b');fleck(2400,1.3,.25,.15);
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
      wrapDraw(x,y,w,h,(xx,yy)=>dome(xx,yy,w,h,3.2,cIn,cOut));
    }
  }
  fleck(6000,1.1,.35,.14);finish(S.calçada,18);
  box(0,0,N,N,'#f7f3e5');box(0,0,54,N,'#235691');text('P',26,410,85,'white','Arial',35);
  g.save();g.translate(286,250);g.scale(1,2.2);text('83 • LX • 21',0,0,155,'#19212d','Arial',410);g.restore();finish(S.number);
  box(0,0,N,N,'#eee8d7');g.strokeStyle='#255087';g.lineWidth=14;g.strokeRect(16,16,480,480);
  text('RUA',256,100,77,'#214272');text('D. DIOGO',256,248,112,'#214272','Georgia',442);text('DE SOUSA',256,384,100,'#214272','Georgia',442);finish(S.plate);
  grad(0,0,N,N,'#092937','#124f58');text('BRAGA',256,218,122,'#f4ecda','Arial');text('M U N I C I P A L',256,341,42,'#e4ad43','Arial');finish(S.screen);
  for(let i=0;i<8;i++)box(i*64,0,64,N,i%2?'#f8edda':'#c35136');
  finish(S.canopy,9);
  box(0,0,N,N,'#535049');fleck(1800,1.4,.28,.12);
  paveCourses(4,5,3.4,.06,true,(xx,yy,w,h)=>{
    const luma=208+R()*24,warm=(R()-.35)*9,r=3;
    g.beginPath();g.roundRect(xx-1,yy-1,w+2,h+2,r);g.fillStyle='#6e6a62';g.fill();
    g.beginPath();g.roundRect(xx,yy,w,h,r);
    g.fillStyle=rgb(luma+warm,luma,luma-warm);g.fill();
    g.strokeStyle='rgba(64,60,54,0.22)';g.lineWidth=2.4;g.stroke();
    g.beginPath();g.roundRect(xx+2,yy+2,w-4,h-4,2);
    g.strokeStyle='rgba(255,252,246,0.16)';g.lineWidth=1.4;g.stroke();
  });
  fleck(12000,1.4,.32,.15);finish(S.sidewalk,14);
  box(0,0,N,N,'#dcd7cd');
  box(N*.5,0,N*.5,N,'#d5cfc5');
  for(let i=0;i<160;i++){
    const y=R()*N,len=40+R()*160,x=R()*N;
    const c=R()<.5?'rgba(255,252,246,0.05)':'rgba(64,58,50,0.05)';
    line(x,y,x+len,y,1+R()*1.2,c);
    if(x+len>N)line(x-N,y,x+len-N,y,1+R()*1.2,c);
  }
  for(const jx of [0,N*.5]){
    for(const dx of jx===0?[0,N]:[jx]){
      box(dx-2.5,0,5,N,'#59554e');
      line(dx-4,0,dx-4,N,2.4,'rgba(62,56,48,0.24)');
      line(dx+4,0,dx+4,N,2.4,'rgba(62,56,48,0.24)');
      line(dx-6.5,0,dx-6.5,N,1.6,'rgba(255,252,246,0.22)');
      line(dx+6.5,0,dx+6.5,N,1.6,'rgba(255,252,246,0.22)');
    }
  }
  fleck(13000,1.3,.42,.24);finish(S.kerb,20);
  box(0,0,N,N,'#3d3024');
  {
    const rows=8,H=N/rows,gap=3.5;
    for(let j=0;j<rows;j++){
      const split=((j*.37+.19)%1)*N,split2=(split+N*.5)%N;
      const segs=[split,split2].sort((a,b)=>a-b);
      const spans=[[segs[0],segs[1]-segs[0]],[segs[1],N-segs[1]+segs[0]]];
      for(const [sx,sw] of spans){
        const luma=188+R()*34,c=rgb(luma+14,luma+2,luma-16);
        const y=j*H+gap*.5,h=H-gap;
        wrapDraw(sx+1.5,y,sw-3,h,(xx,yy)=>{
          box(xx,yy,sw-3,h,c);
          for(let k=0;k<18;k++){
            const gy=yy+2+R()*(h-4);
            line(xx,gy,xx+sw-3,gy,.8+R()*1.1,R()<.5?'rgba(66,46,28,0.12)':'rgba(255,244,225,0.08)');
          }
          grad(xx,yy,sw-3,6,'rgba(44,30,18,0.18)','rgba(44,30,18,0)');
          grad(xx,yy+h-6,sw-3,6,'rgba(44,30,18,0)','rgba(44,30,18,0.18)');
          for(const nx of [xx+7,xx+sw-10])for(const ny of [yy+10,yy+h-10]){
            circleWrap(nx,ny,2.1,'#42382e');
            circleWrap(nx-.4,ny-.4,.9,'#7e6f5d');
          }
        });
      }
    }
  }
  finish(S.woodDeck,12);
  box(0,0,N,N,'#f5f3ed');fleck(4300,9,.4,.075);finish(S.marble,18);
  masonry(2,4,1.4,.38,false);fleck(6800,4,.4,.12);fleck(14800,1.3,.28,.28);finish(S.stone,30);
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
  const display=(id,mid=true)=>{
    grad(0,0,N,N,'#28566d68','#1223366e');
    for(let i=0;i<5;i++){
      const x=-55+i*136,y=[212,182,154,184,197][i];
      box(x,y,137,226,'#8796a423');box(x,y-6,139,8,'#b9ad9645');
      for(let j=0;j<2;j++)box(x+18+j*62,y+25,41,79,'#19304341');
    }
    for(let x of [-281,-212,124,206])line(x,494,x+407,0,x===-281?87:30,'#f0fcff0e');
    grad(0,0,N,78,'#080810ba','#0c0c1000');
    for(let x of (mid?[9,256,503]:[9,503])){
      box(x-8,0,16,N,'#242a2c');box(x-9,0,3,N,'#655549');
    }
    box(0,0,N,24,'#25272a');box(0,480,N,32,'#25282a');
    box(0,469,N,10,'#4c443c');
    finish(id,6);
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
    for(let s of [-1,1]){
      const u=x+s*89;
      for(let t of [-1,1])line(u+t*17,357,u+t*23,477,9,'#231d18');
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
  for(let x of [79,421])pendant(x,86);
  box(149,57,214,85,'#2c302e');box(155,62,202,73,'#57392b');
  text('PÃO QUENTE',256,100,27,'#fce5b5');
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
        for(let s of [-1,0,1])line(x-5+s*13,y-24,x+4+s*13,y-40,4,'#ffe8b7');
      }else{
        oval(x,y-22,27,20,'#b5773c');oval(x,y-27,24,14,'#f6d881');circle(x+4,y-27,6,'#aa5c30');
      }
    }
    box(0,y-3,N,17,'#452d21');box(0,y,N,5,'#eed3a5');
    for(let u of [118,367])box(u,y-12,32,14,'#fbf2da');
  }
  box(0,433,N,43,'#795338');display(S.bakery);
  grad(0,0,N,N,'#655e53','#c8bc9c');box(0,387,N,125,'#65503f');
  for(let j=0;j<2;j++){
    let x=j*250+34;box(x,102,187,224,'#1d2025');box(x+7,109,173,210,'#eee8df');
    grad(x+20,122,147,163,'#393b42','#d8d8ce');
    for(let i=0;i<8;i++){
      let u=x+20+i*18,v=235-R()*59;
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
    let x=22+i*248;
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
  for(let [i,label] of ['Café','Galão','Pastel de nata','Sumo de laranja'].entries()){
    text(label,255,177+i*71,43,'#e1e3cc','Georgia',443,'400');
  }
  for(const u of [230,255,280])circle(u,461,6,'#d7ad73');
  finish(S.chalk,17);
  const curtainHalf=(xOut,dir)=>{
    g.beginPath();
    g.moveTo(xOut,14);
    g.lineTo(xOut+dir*188,14);
    g.quadraticCurveTo(xOut+dir*68,242,xOut+dir*118,496);
    g.lineTo(xOut,496);
    g.closePath();
  };
  const sashMask=captureAlphaMask(()=>{
    g.fillStyle='#fff';
    for(let j=0;j<2;j++)for(let i=0;i<2;i++)g.fillRect(25+i*236,24+j*234,222,221);
    g.fillStyle='#7d7d7d';
    curtainHalf(22,1);g.fill();
    curtainHalf(490,-1);g.fill();
    g.fillStyle='#000';
    for(let x of [6,247,489])g.fillRect(x,0,17,N);
    g.fillRect(0,116,N,12);g.fillRect(0,244,N,14);g.fillRect(0,367,N,13);
    g.fillRect(0,0,N,16);g.fillRect(0,494,N,18);
  });
  glazedWindow('#425e6d','#e9dfc6',false);
  for(const [xOut,dir] of [[22,1],[490,-1]]){
    g.save();
    curtainHalf(xOut,dir);
    g.clip();
    grad(0,14,N,482,'#efe6d4cc','#d5c8adcc');
    for(let k=0;k<28;k++){
      const t=k/28,px=xOut+dir*(t*192);
      const fold=0.5+0.5*Math.sin(t*Math.PI*11.0);
      grad(px-dir*4,14,9,482,'rgba(115,96,72,'+(0.05+fold*0.14).toFixed(3)+')','rgba(255,249,236,'+(0.12+(1-fold)*0.18).toFixed(3)+')',false);
    }
    g.strokeStyle='rgba(255,250,240,0.65)';g.lineWidth=3.5;
    g.beginPath();g.moveTo(xOut+dir*188,14);g.quadraticCurveTo(xOut+dir*68,242,xOut+dir*118,496);g.stroke();
    g.restore();
  }
  for(let x of [6,247,489])box(x,0,17,N,'#e7d5bb');
  box(0,116,N,12,'#e9d8b8');box(0,244,N,14,'#e9d8b8');box(0,367,N,13,'#e9d8b8');
  grad(0,0,N,54,'#04050b90','#05060800');finish(S.sash,6,sashMask);
  box(0,0,N,N,'#677075');
  for(let y=0;y<16;y++)for(let x=-1;x<8;x++){
    let u=x*64+(y%2?32:0),v=y*32;
    box(u+1,v+1,62,30,y%3?'#29303a':'#242d37');
    box(u+2,v+2,61,1,'#42505e');
  }
  finish(S.tunnel,4);
  box(0,0,N,N,'#595968');
  for(let i=0;i<5800;i++)box((i*351.562)%512,(i*18.31)%511,1.8,1.5,i%2?'#475165':'#777682');
  finish(S.bore,7);
  makeAlphabets(g,finish);
  makeFinishes({g,S,box,fleck,grad,line,masonry,paveCourses,finish,R,N});
  makeFoliage(g,S,finish);
  const aniso=software?1:Math.min(16,maxAniso||16);
  const a=new T.DataArrayTexture(data,N,N,count);
  a.format=T.RGBAFormat;
  a.magFilter=T.LinearFilter;a.minFilter=T.LinearMipmapLinearFilter;
  a.wrapS=a.wrapT=T.RepeatWrapping;
  a.generateMipmaps=true;
  a.colorSpace=T.SRGBColorSpace;
  a.anisotropy=aniso;
  a.needsUpdate=true;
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
  return {tiles:a,normals:nTex};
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
    '\t\t\t\tif ( outdoor > 0.5 && weather.x < 0.92 ) directLight.color *= cloudShadow( vSurfacePosition, sunN, gameTime, daylight );',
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
    '\t\t\tif ( outdoor > 0.5 && weather.x < 0.92 ) directLight.color *= cloudShadow( vSurfacePosition, sunN, gameTime, daylight );',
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
  '    float spec = min( D * fres * 0.25, 7.0 ) * material.specStrength;',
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

const vertexExtra = 'varying vec3 vSurfacePosition;\n';
const slimTexFragmentExtra = [
  'uniform highp sampler2DArray tiles;',
  'uniform float daylight; uniform float amber; uniform float gameTime; uniform float outdoor;',
  'uniform vec3 sunDirection;',
  'uniform vec4 weather;',
  'uniform vec4 headlights; uniform vec3 travelDir; uniform vec4 followTarget;',
  LAMP_GRID_GLSL,
  'varying vec3 vSurfacePosition;',
  AERIAL_FOG_GLSL,
  CLOUD_SHADOW_GLSL,
].join('\n')+'\n';
const cutawayGLSL = [
  'if(kind>=128.0){',
    'kind-=128.0;',
    'vec3 ray=followTarget.xyz-cameraPosition;',
    'vec3 offset=vSurfacePosition-cameraPosition;',
    'float length2=dot(ray,ray);',
    'if(followTarget.w>0.0 && length2<730.0 && length2>.04){',
      'float t=dot(ray,offset)/length2;',
      'if(t>0.0 && t<1.014){',
        'float radius=followTarget.w*mix(.32,1.,smoothstep(.0,.71,t));',
        'float inner=length(offset-ray*t)/radius;',
        'float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));',
        'if(noise>smoothstep(.81,1.34,inner))discard;',
      '}',
    '}',
  '}',
].join('\n');
const foliageSample = [
  'float matRough = 0.85, matSpec = 0.08, matF0 = 0.04, matCav = 1.0, matCoat = 0.0, matLeaf = -1.0;',
  'vec3 sunN = normalize(sunDirection);',
  'float viewDist = length(vViewPosition);',
  'vec3 vv = normalize(cameraPosition - vSurfacePosition);',
  'float kind = floor(vLayer.z + 0.5);',
  cutawayGLSL,
  'vec2 uvv = vLayer.xy;',
  'vec3 pix = vec3(1.0);',
  'if(kind=='+S.leaves+'.0 || kind=='+S.sprig+'.0){',
    'vec4 texSample = textureGrad(tiles,vec3(uvv,kind),dFdx(uvv),dFdy(uvv));',
    'pix = texSample.rgb;',
    'if(kind=='+S.leaves+'.0 && uvv.y < -1.){',
      'pix=vec3(.497+.875*pix.b);matRough=.90;matSpec=.06;',
    '}else{',
      'float blade=pix.r;',
      'float density=kind=='+S.leaves+'.0?blade:blade*clamp(1.47-length(uvv-.5)*2.1,0.,1.);',
      'if(density<.12)discard;',
      '#ifdef ALPHA_TO_COVERAGE',
        'diffuseColor.a=smoothstep(.12,.52,density);',
      '#else',
        'if(density<.149)discard;',
      '#endif',
      'matLeaf=blade;',
      'float leafShade=smoothstep(.122,.951,blade);',
      'pix=mix(vec3(.38,.47,.42),vec3(1.38,1.34,1.08),leafShade);',
      'matRough=.58;matSpec=.14;',
      '#if NUM_DIR_LIGHTS > 0',
        'float direct=max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction));',
        'float backSun=pow(max(0.,dot(-vv,sunN)),2.6);',
        'float rimSun=pow(max(0.,dot(-vv,sunN)),6.0);',
        'vec3 glow=directionalLights[0].color*(.022+.18*direct*direct*direct+(.17*backSun+.18*rimSun)*daylight)*(0.6+0.4*leafShade);',
        'totalEmissiveRadiance+=vColor.rgb*pix*glow*vec3(1.22,1.06,.52);',
      '#endif',
    '}',
  '}',
  'diffuseColor.rgb *= pix;',
].join('\n');
const propSample = [
  'float matRough = 0.80, matSpec = 0.10, matF0 = 0.04, matCav = 1.0, matCoat = 0.0;',
  'vec3 sunN = normalize(sunDirection);',
  'float viewDist = length(vViewPosition);',
  'float kind = floor(vLayer.z + 0.5);',
  cutawayGLSL,
  'vec3 pix = vec3(1.0);',
  'if(kind>0.5){',
    'vec2 uvv = vLayer.xy;',
    'vec2 duvX = dFdx(uvv), duvY = dFdy(uvv);',
    'if(kind==19.0)uvv += vec2(gameTime*.021,gameTime*.013);',
    'vec4 texSample = textureGrad(tiles,vec3(uvv,kind),duvX,duvY);',
    'pix = texSample.rgb; matCav = texSample.a;',
    'if(kind==2.0){matRough=.52;matSpec=.30;}',
    'else if(kind==9.0){totalEmissiveRadiance+=vColor.rgb*mix(1.9,2.5-daylight*1.9,outdoor);matRough=.2;matSpec=.4;}',
    'else if(kind==19.0){',
      'vec3 w2=textureGrad(tiles,vec3(uvv*1.47-vec2(gameTime*.017,gameTime*.023),19.0),duvX*1.47,duvY*1.47).rgb;',
      'pix=mix(pix,w2,.45);totalEmissiveRadiance+=vec3(.04,.12,.16)*daylight;matRough=.14;matSpec=.75;matF0=.03;',
    '}',
  '}',
  'diffuseColor.rgb *= pix * mix(0.76, 1.0, matCav);',
].join('\n');
const actorFragmentExtra = [
  'uniform float daylight; uniform float amber; uniform float gameTime; uniform float outdoor;',
  'uniform vec3 sunDirection;',
  'uniform vec4 weather;',
  'uniform vec4 headlights; uniform vec3 travelDir;',
  LAMP_GRID_GLSL,
  'varying vec3 vSurfacePosition;',
  AERIAL_FOG_GLSL,
  CLOUD_SHADOW_GLSL,
].join('\n')+'\n';
const actorSample = [
  'float matRough = 0.80, matSpec = 0.08, matF0 = 0.04, matCav = 1.0, matCoat = 0.0;',
  'vec3 sunN = normalize(sunDirection);',
  'float viewDist = length(vViewPosition);',
].join('\n');
const actorLightsEnd = [
  '#include <lights_fragment_end>',
  'vec3 worldN = inverseTransformDirection(geometryNormal, viewMatrix);',
  'if(outdoor > 0.5 && daylight > 0.04){',
    'float sunClear = daylight * (1.0 - weather.x * 0.75);',
    'float awaySun = saturate(dot(worldN, -sunN) * 0.55 + 0.45);',
    'float wallMask = 1.0 - abs(worldN.y) * 0.62;',
    'vec3 warmBounce = mix(vec3(0.11, 0.072, 0.042), vec3(0.18, 0.075, 0.032), amber) * awaySun * wallMask * sunClear;',
    'vec3 skyFill = mix(vec3(0.032, 0.055, 0.095), vec3(0.065, 0.052, 0.078), amber) * saturate(worldN.y) * sunClear;',
    'reflectedLight.indirectDiffuse += diffuseColor.rgb * (warmBounce + skyFill);',
  '}',
  'if(outdoor > .5){',
    'if(daylight < .998){',
      'vec3 lampDiff = vec3(0.0);',
      'ivec2 lamps = lampsNear(vSurfacePosition.xz);',
      'for(int j=lamps.x;j<lamps.y;j++){',
        'vec3 toL = lampAt(j) - vSurfacePosition;',
        'float d2 = dot(toL, toL);',
        'if(d2 < 225.0){',
          'vec3 lDir = toL * inversesqrt(max(d2, 0.05));',
          'float down = mix(0.18, 1.0, smoothstep(-0.30, 0.38, lDir.y));',
          'float ndl = max(0.0, dot(worldN, lDir) * 0.72 + 0.28);',
          'float att = max(0.0, 1.0 - d2 * 0.0045) * 11.0 / (d2 + 5.5) * down;',
          'lampDiff += diffuseColor.rgb * ndl * att;',
        '}',
      '}',
      'reflectedLight.directDiffuse += lampDiff * vec3(1.0, 0.62, 0.27) * (1.0 - daylight);',
    '}',
    'if(headlights.w > 0.0){',
      'vec3 ray = vSurfacePosition - headlights.xyz;',
      'float f = dot(ray.xz, travelDir.xz);',
      'float u = abs(dot(ray.xz, vec2(-travelDir.z, travelDir.x)));',
      'float heightAbove = ray.y - f * travelDir.y;',
      'if(f > 0.0 && f < 40.0 && u < 13.0){',
        'float side = abs(u - .62 - f * .063) / (.53 + .257 * f);',
        'float vertical = abs(heightAbove + f * .092) / (.83 + .151 * f);',
        'float lit = (1.0 - smoothstep(.24, 1.0, side)) * (1.0 - smoothstep(.51, 1.22, vertical));',
        'float falloff = smoothstep(.01, .324, f) * (1.0 - smoothstep(8.0, 40.0, f));',
        'reflectedLight.directDiffuse += vec3(1.0, .915, .66) * lit * falloff * headlights.w * (diffuseColor.rgb + .015);',
      '}',
    '}',
  '}',
].join('\n');
const fragmentExtra = [
  'uniform highp sampler2DArray tiles;',
  'uniform highp sampler2DArray normals;',
  'uniform samplerCube envCube;',
  'uniform float envStrength;',
  'uniform float daylight; uniform float amber; uniform float gameTime; uniform float outdoor;',
  'uniform vec3 sunDirection;',
  'uniform vec4 weather;',
  'uniform vec4 headlights; uniform vec3 travelDir; uniform vec4 followTarget;',
  LAMP_GRID_GLSL,
  'varying vec3 vSurfacePosition;',
  AERIAL_FOG_GLSL,
  CLOUD_SHADOW_GLSL,
  PUDDLE_GLSL,
  'float macroNoise(vec2 p){ return csNoise(p); }',
  'vec3 perturbBumpNormal(vec3 eyePos, vec3 surfNorm, vec2 mapN, vec2 st0, vec2 st1){',
  '  vec3 q0 = dFdx(eyePos); vec3 q1 = dFdy(eyePos);',
  '  vec3 q1perp = cross(q1, surfNorm); vec3 q0perp = cross(surfNorm, q0);',
  '  vec3 T = q1perp * st0.x + q0perp * st1.x;',
  '  vec3 B = q1perp * st0.y + q0perp * st1.y;',
  '  float det = max(dot(T, T), dot(B, B));',
  '  float sc = det > 1e-12 ? inversesqrt(det) : 0.0;',
  '  return normalize(surfNorm + (T * mapN.x + B * mapN.y) * sc);',
  '}',
].join('\n')+'\n';

const matLocals = [
  'float matRough = 0.85, matSpec = 0.08, matF0 = 0.04, matBump = 0.0, matCav = 1.0, matPuddle = 0.0, matCoat = 0.0, matLeaf = -1.0;',
  'int bumpIdx = -1; vec2 bumpUV = vec2(0.0), bumpDx = vec2(0.0), bumpDy = vec2(0.0);',
  'vec3 sunN = normalize(sunDirection);',
  'float viewDist = length(vViewPosition);',
].join('\n');

const materialSample=(isVehicle,software)=>[
  matLocals,
  'vec3 vv = normalize(cameraPosition - vSurfacePosition);',
  'float kind = floor(vLayer.z + 0.5);',
  // Open the part of a prop between the camera and the subject. Dither
  // only the short fade margin, so the player remains fully readable.
  'if(kind>=128.0){',
    'kind-=128.0;',
    'vec3 ray=followTarget.xyz-cameraPosition;',
    'vec3 offset=vSurfacePosition-cameraPosition;',
    'float length2=dot(ray,ray);',
    'if(followTarget.w>0.0 && length2<730.0 && length2>.04){',
      'float t=dot(ray,offset)/length2;',
      'if(t>0.0 && t<1.014){',
        'float radius=followTarget.w*mix(.32,1.,smoothstep(.0,.71,t));',
        'float inner=length(offset-ray*t)/radius;',
        'float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));',
        'if(noise>smoothstep(.81,1.34,inner))discard;',
      '}',
    '}',
  '}',
  'vec2 uvv = vLayer.xy;',
  'vec2 duvX = dFdx(uvv), duvY = dFdy(uvv);',
  'if(kind==19.0)uvv += vec2(gameTime*.021,gameTime*.013);',
  'vec4 texSample = textureGrad(tiles,vec3(uvv,kind==100.0?0.0:kind),duvX,duvY);',
  'vec3 pix = texSample.rgb;',
  'matCav = (kind==0.0||kind==100.0)?1.0:texSample.a;',
  'if(kind==1.0){bumpIdx='+slotOf(S.stucco)+';matBump=.48;matRough=.85;matSpec=.08;}',
  'else if(kind==2.0){bumpIdx='+slotOf(S.granite)+';matBump=.90;matRough=.52;matSpec=.30;}',
  'else if(kind==15.0){bumpIdx='+slotOf(S.ashlar)+';matBump=.90;matRough=.50;matSpec=.32;}',
  'else if(kind==3.0){bumpIdx='+slotOf(S.roof)+';matBump=.94;matRough=.48;matSpec=.34;}',
  'else if(kind==4.0){bumpIdx='+slotOf(S.blue)+';matBump=.84;matRough=.18;matSpec=.68;matF0=.06;}',
  'else if(kind==5.0){bumpIdx='+slotOf(S.rust)+';matBump=.84;matRough=.20;matSpec=.64;matF0=.06;}',
  'else if(kind==7.0){bumpIdx='+slotOf(S.door)+';matBump=.78;matRough=.38;matSpec=.36;}',
  'else if(kind==10.0){bumpIdx='+slotOf(S.asphalt)+';matBump=.66;matRough=.84;matSpec=.09;}',
  'else if(kind==11.0){bumpIdx='+slotOf(S.graniteFloor)+';matBump=.94;matRough=.60;matSpec=.22;}',
  'else if(kind==12.0){bumpIdx='+slotOf(S.slabs)+';matBump=.86;matRough=.66;matSpec=.19;}',
  'else if(kind==13.0){bumpIdx='+slotOf(S.grass)+';matBump=.40;matRough=.84;matSpec=.08;}',
  'else if(kind==14.0){bumpIdx='+slotOf(S.earth)+';matBump=.48;matRough=.90;matSpec=.05;}',
  'else if(kind==20.0){bumpIdx='+slotOf(S.crivos)+';matBump=.78;matRough=.64;matSpec=.16;}',
  'else if(kind==23.0){bumpIdx='+slotOf(S.brick)+';matBump=.92;matRough=.76;matSpec=.11;}',
  'else if(kind==24.0){bumpIdx='+slotOf(S.calçada)+';matBump=.94;matRough=.54;matSpec=.26;}',
  'else if(kind==28.0){bumpIdx='+slotOf(S.canopy)+';matBump=.38;matRough=.82;matSpec=.08;}',
  'else if(kind==29.0){bumpIdx='+slotOf(S.sidewalk)+';matBump=.80;matRough=.70;matSpec=.16;}',
  'else if(kind==30.0){bumpIdx='+slotOf(S.marble)+';matBump=.42;matRough=.28;matSpec=.50;}',
  'else if(kind==31.0){bumpIdx='+slotOf(S.stone)+';matBump=.80;matRough=.50;matSpec=.30;}',
  'else if(kind==44.0){bumpIdx='+slotOf(S.tunnel)+';matBump=.78;matRough=.40;matSpec=.38;}',
  'else if(kind==45.0){bumpIdx='+slotOf(S.bore)+';matBump=.48;matRough=.76;matSpec=.12;}',
  'else if(kind=='+S.hexPavers+'.0){bumpIdx='+slotOf(S.hexPavers)+';matBump=.88;matRough=.68;matSpec=.18;}',
  'else if(kind=='+S.limestone+'.0){bumpIdx='+slotOf(S.limestone)+';matBump=.68;matRough=.36;matSpec=.42;}',
  'else if(kind=='+S.ceramic+'.0){bumpIdx='+slotOf(S.ceramic)+';matBump=.76;matRough=.20;matSpec=.64;matF0=.06;}',
  'else if(kind=='+S.blind+'.0){bumpIdx='+slotOf(S.blind)+';matBump=.82;matRough=.36;matSpec=.40;}',
  'else if(kind=='+S.ribbed+'.0){bumpIdx='+slotOf(S.ribbed)+';matBump=.82;matRough=.32;matSpec=.48;matF0=.08;}',
  'else if(kind=='+S.interlock+'.0){bumpIdx='+slotOf(S.interlock)+';matBump=.88;matRough=.72;matSpec=.16;}',
  'else if(kind=='+S.solar+'.0){bumpIdx='+slotOf(S.solar)+';matBump=.58;matRough=.14;matSpec=.78;matF0=.075;}',
  'else if(kind=='+S.underpass+'.0){bumpIdx='+slotOf(S.underpass)+';matBump=.72;matRough=.24;matSpec=.56;}',
  'else if(kind=='+S.kerb+'.0){bumpIdx='+slotOf(S.kerb)+';matBump=.92;matRough=.62;matSpec=.22;}',
  'else if(kind=='+S.woodDeck+'.0){bumpIdx='+slotOf(S.woodDeck)+';matBump=.80;matRough=.76;matSpec=.14;}',
  'bumpUV = uvv; bumpDx = duvX; bumpDy = duvY;',
  // Blue solar-control glass with individually mounted sheets, a broad
  // sky reflection and intermittent light from the offices behind it.
  'if(kind==100.0){',
    'vec3 nrm=normalize(cross(dFdx(vSurfacePosition),dFdy(vSurfacePosition)));',
    'if(dot(nrm,vv)<0.0)nrm=-nrm;',
    'vec3 ref=reflect(-vv,nrm);',
    'vec2 f=fract(uvv),cell=floor(uvv);',
    'float jitter=csHash(cell);',
    'float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));',
    'float fw=clamp(length(fwidth(uvv)),.008,.41);',
    'float glass=smoothstep(.013-.46*fw,.017+.46*fw,edge);',
    'vec3 sky=skyEval(vec3(ref.x,max(ref.y,.01),ref.z),sunN,daylight,amber);',
    'if(envStrength>0.01){',
      'vec3 cube=textureLod(envCube,ref,1.0).rgb;',
      'sky=mix(sky,cube,envStrength*(0.50+0.35*outdoor));',
    '}',
    'float glint=pow(max(0.,dot(ref,sunN)),56.);',
    'float lit=step(.49,csHash(floor(cell/vec2(3.,3.))+vec2(17.3,5.1)));',
    'lit*=step(.068,fract(uvv.x/3.))*step(.4,fract(uvv.y/3.))*step(.1,fract(uvv.x*.5));',
    'vec3 offGlow=mix(vec3(.88,.62,.28),vec3(.65,.82,.95),fract(jitter*4.3));',
    'totalEmissiveRadiance+=((sky*(.48+jitter*.12)*(.22+.78*daylight)+vec3(1.,.86,.65)*glint*1.25*daylight)+lit*offGlow*(1.-daylight)*.88)*glass;',
    'pix=vec3((.09+.38*glass)*(.94+jitter*.095));',
    'matRough=.09;matSpec=.88;matF0=.065;',
  '}',
  // A leaf and its reverse both pass sunlight. The cutouts remain opaque
  // depth writers, so trees and the scenery behind them need no sorting.
  'if(kind=='+S.leaves+'.0 && uvv.y < -1.){',
    'pix=vec3(.497+.875*pix.b);',
    'matRough=.90;matSpec=.06;',
  '}else if(kind=='+S.leaves+'.0 || kind=='+S.sprig+'.0){',
    'float blade=pix.r;',
    'float density=kind=='+S.leaves+'.0?blade:blade*clamp(1.47-length(uvv-.5)*2.1,0.,1.);',
    'if(density<.12)discard;',
    '#ifdef ALPHA_TO_COVERAGE',
      'diffuseColor.a=smoothstep(.12,.52,density);',
    '#else',
      'if(density<.149)discard;',
    '#endif',
    'matLeaf=blade;',
    'float leafShade=smoothstep(.122,.951,blade);',
    'pix=mix(vec3(.38,.47,.42),vec3(1.38,1.34,1.08),leafShade);',
    'matRough=.58;matSpec=.14;',
    '#if NUM_DIR_LIGHTS > 0',
      'float direct=max(0.,-dot(normalize(vViewPosition),directionalLights[0].direction));',
      'float backSun=pow(max(0.,dot(-vv,sunN)),2.6);',
      'float rimSun=pow(max(0.,dot(-vv,sunN)),6.0);',
      'vec3 glow=directionalLights[0].color*(.022+.18*direct*direct*direct+(.17*backSun+.18*rimSun)*daylight)*(0.6+0.4*leafShade);',
      'totalEmissiveRadiance+=vColor.rgb*pix*glow*vec3(1.22,1.06,.52);',
    '#endif',
  '}',
  'if(kind==0.0){',
    'pix = vec3(1.0);',
    ...(isVehicle?[
      'float luma = dot(vColor.rgb, vec3(.2126, .7152, .0722));',
      'float sat = max(max(vColor.r, vColor.g), vColor.b) - min(min(vColor.r, vColor.g), vColor.b);',
      'if(luma < .045){ matRough=.78; matSpec=.09; matF0=.03; }',
      'else if(luma > .28 && sat < .085){ matRough=.14; matSpec=.94; matF0=.68; matCoat=.35; }',
      'else{ matRough=.24; matSpec=.54; matF0=.05; matCoat=.88; }',
      'if(outdoor>.5 && weather.y>.05){ matRough=mix(matRough,.07,weather.y*.55); matSpec=mix(matSpec,.86,weather.y*.45); matCoat=max(matCoat,weather.y*.7); }',
    ]:[]),
  '}',
  ...(!isVehicle?[
    'if(outdoor>.5){',
    '  if(kind==1.0){',
    '    float mp=macroNoise(vSurfacePosition.xz*.075+vSurfacePosition.y*.045)*.6+macroNoise(vSurfacePosition.xz*.023-vSurfacePosition.y*.019)*.4;',
    '    pix*=mix(vec3(.93,.92,.90),vec3(1.05,1.04,1.02),mp);',
    '  }else if(kind==2.0||kind==15.0||kind==31.0||kind==23.0||kind=='+S.limestone+'.0){',
    '    float mp=macroNoise(vSurfacePosition.xz*.075+vSurfacePosition.y*.045)*.6+macroNoise(vSurfacePosition.xz*.023-vSurfacePosition.y*.019)*.4;',
    '    pix*=mix(vec3(.92,.91,.89),vec3(1.07,1.05,1.03),mp);',
    '  }else if(kind==3.0){',
    '    float rv=macroNoise(vSurfacePosition.xz*.085)*.65+macroNoise(vSurfacePosition.xz*.028)*.35;',
    '    pix*=mix(vec3(.83,.72,.65),vec3(1.12,1.02,.88),rv);',
    '  }else if(kind==13.0){',
    '    float gm=macroNoise(vSurfacePosition.xz*.065)*.65+macroNoise(vSurfacePosition.xz*.017)*.35;',
    '    pix*=mix(vec3(.88,.95,.84),vec3(1.12,1.07,.86),gm);',
    '  }else if(kind==10.0){',
    '    float mPatch=macroNoise(vSurfacePosition.xz*.022)*.50+macroNoise(vSurfacePosition.xz*.085)*.33+macroNoise(vSurfacePosition.xz*.38)*.17;',
    '    pix*=mix(vec3(.87,.87,.89),vec3(1.10,1.08,1.05),mPatch);',
    '    matRough=clamp(matRough+(mPatch-0.5)*0.12,0.72,0.93);',
    '    matSpec+= (0.5-mPatch)*0.04;',
    '    if(viewDist<24.0){',
    '      float cN=macroNoise(vSurfacePosition.xz*.28+vec2(macroNoise(vSurfacePosition.xz*.85)*1.4));',
    '      float seam=1.0-smoothstep(0.0,0.028,abs(cN-0.5));',
    '      float fade=1.0-smoothstep(10.0,24.0,viewDist);',
    '      pix*=1.0-seam*fade*0.18;',
    '      matRough=mix(matRough,0.55,seam*fade*0.5);',
    '    }',
    '  }else if(kind==11.0||kind==12.0||kind==24.0||kind==29.0||kind=='+S.hexPavers+'.0||kind=='+S.interlock+'.0||kind=='+S.kerb+'.0){',
    '    float mStone=macroNoise(vSurfacePosition.xz*.032)*.55+macroNoise(vSurfacePosition.xz*.11+vec2(3.7))*.45;',
    '    pix*=mix(vec3(.92,.91,.89),vec3(1.07,1.06,1.03),mStone);',
    '  }else if(kind=='+S.woodDeck+'.0){',
    '    float mW=macroNoise(vSurfacePosition.xz*.09)*.65+macroNoise(vSurfacePosition.xz*.24)*.35;',
    '    pix*=mix(vec3(.91,.89,.86),vec3(1.08,1.06,1.03),mW);',
    '  }else if(kind==14.0){',
    '    float m1=macroNoise(vSurfacePosition.xz*.065);',
    '    pix*=vec3(.93+.14*m1);',
    '  }',
    '  if(weather.y>.01){',
    '    bool isPave=(kind==10.0||kind==11.0||kind==12.0||kind==24.0||kind==29.0||kind=='+S.hexPavers+'.0||kind=='+S.interlock+'.0||kind=='+S.kerb+'.0);',
    '    bool isWetStone=(kind==2.0||kind==3.0||kind==15.0||kind==31.0||kind=='+S.woodDeck+'.0);',
    '    if(isPave||isWetStone){',
    '      vec3 fN=normalize(cross(dFdx(vSurfacePosition),dFdy(vSurfacePosition)));',
    '      float isTop=smoothstep(.70,.90,abs(fN.y));',
    '      float wetFac=weather.y*mix(.32,1.0,isTop);',
    '      if(isPave)matPuddle=isTop*puddleMask(vSurfacePosition.xz,weather.y);',
    '      pix*=mix(1.0,.66,wetFac*(.55+.45*matPuddle));',
    '      matRough=mix(matRough,.20,wetFac*.74);matRough=mix(matRough,.035,matPuddle);',
    '      matSpec=mix(matSpec,.78,wetFac*.74);matSpec=mix(matSpec,.98,matPuddle);matF0=mix(matF0,.058,matPuddle);',
    '      matBump*=(1.0-matPuddle*.92);',
    '    }',
    '  }',
    '}',
  ]:[]),
  'if(kind==8.0||kind==6.0||kind==21.0||kind==40.0||(kind>=35.0&&kind<=38.0)){',
    'vec3 nrm = normalize(cross(dFdx(vSurfacePosition),dFdy(vSurfacePosition)));',
    'if(dot(nrm,vv)<0.0)nrm=-nrm;',
    'vec3 ref = reflect(-vv,nrm);',
    'float fresnel = pow(1.0-clamp(abs(dot(nrm,vv)),0.,1.),3.2);',
    'vec3 envSky = skyEval(vec3(ref.x,max(ref.y,.01),ref.z),sunN,daylight,amber);',
    'if(envStrength>0.01){',
      'vec3 cubeGlass=textureLod(envCube,ref,'+(isVehicle?'0.35':'0.85')+').rgb;',
      'envSky=mix(envSky,cubeGlass,envStrength*'+(isVehicle?'0.85':'0.70')+');',
    '}',
    'float sunGlint = pow(max(0.,dot(ref,sunN)),110.)*daylight;',
    'float isWin = (kind==6.0||kind==21.0||kind==40.0)?1.0:0.0;',
    'float glassMask = isWin>.5?texSample.a:1.0;',
    'if(isWin>.5)matCav=1.0;',
    ...(isVehicle?[
      'if(kind!=8.0)totalEmissiveRadiance += (envSky*(.14+.38*fresnel)+vec3(1.,.9,.7)*sunGlint*.68)*(.18+.82*outdoor);',
      'else totalEmissiveRadiance += (envSky*(.10+.78*fresnel)*(.28+.72*outdoor)+vec3(1.,.9,.7)*sunGlint*.95*(.25+.75*outdoor));',
    ]:[
      'totalEmissiveRadiance += (envSky*(.08+.36*fresnel)+vec3(1.,.9,.7)*sunGlint*.68)*(.18+.82*outdoor)*glassMask;',
    ]),
    'matRough=isWin>.5?mix(.68,.10,glassMask):.12;matSpec=isWin>.5?mix(.14,.56,glassMask):.48;matF0=.05;',
    'if(kind==8.0){',
    ...(isVehicle?['pix*=mix(.24,.15,outdoor);matRough=.045;matSpec=.95;matF0=.075;']:['pix*=.70;matRough=.10;matSpec=.60;matF0=.055;']),
    'vec2 glassUV = uvv + ref.xz*.19;',
    'float seam = smoothstep(.49,.495,abs(fract(glassUV.x*.51 - ref.x*.169)-.5));',
    'float band = smoothstep(.814,.833,fract(glassUV.y*.831 + ref.y*.425 + .637));',
    'float flare = smoothstep(.916,.991,fract(dot(glassUV,vec2(.719,.383))));',
    'pix *= 1.0-seam*.146-band*.117;',
    'totalEmissiveRadiance+=vec3(.076,.097,.14)*flare*daylight;',
    '}',
    'if(isWin>.5){',
      'float winRand=csHash(floor(vSurfacePosition.xz*.34)+floor(vSurfacePosition.yy*.31));',
      'float win=step(kind==21.0?.76:.48,winRand);',
      'vec3 roomCol=vec3(0.0);',
      ...(!software&&!isVehicle?[
        'if(outdoor>.5&&glassMask>.04&&viewDist<88.0&&abs(nrm.y)<.85){',
          'vec3 rT=normalize(cross(vec3(0.,1.,0.),nrm));vec3 rB=cross(nrm,rT);',
          'vec3 rd=vec3(dot(-vv,rT),dot(-vv,rB),min(dot(-vv,nrm),-.05));',
          'vec3 ro=vec3(fract(uvv),0.0);',
          'vec3 tB=vec3(((rd.x>0.?1.:0.)-ro.x)/(abs(rd.x)>1e-4?rd.x:1e-4),((rd.y>0.?1.:0.)-ro.y)/(abs(rd.y)>1e-4?rd.y:1e-4),(-0.78-ro.z)/rd.z);',
          'float tHit=min(min(tB.x,tB.y),tB.z);vec3 hit=ro+rd*tHit;',
          'float pal=fract(winRand*13.71);',
          'vec3 wallBase=pal<.35?vec3(.88,.81,.69):pal<.70?vec3(.74,.79,.76):vec3(.86,.74,.64);',
          'vec3 surfCol=wallBase;float ceilLamp=0.0;',
          'if(tB.y<=tB.x&&tB.y<=tB.z){',
            'if(rd.y<0.)surfCol=vec3(.48,.35,.24);',
            'else{surfCol=vec3(.94,.91,.85);ceilLamp=1.-smoothstep(.04,.18,length(hit.xz-vec2(.5,-.38)));}',
          '}else if(tB.z<=tB.x){',
            'surfCol=wallBase*.90;',
            'if(abs(hit.x-.5)<.22&&abs(hit.y-.56)<.16)surfCol*=vec3(.58,.50,.42);',
            'if(hit.y<.24)surfCol*=.64;',
          '}else{surfCol=wallBase*.76;}',
          'float blindDrop=step(.62,fract(winRand*5.3))*(.18+.30*fract(winRand*19.1));',
          'float inBlind=step(1.-blindDrop,ro.y);',
          'float slat=.88+.12*sin(ro.y*84.);',
          'roomCol=surfCol*exp(hit.z*1.32)+vec3(1.30,.98,.64)*ceilLamp;',
          'roomCol=mix(roomCol,vec3(.82,.77,.68)*slat,inBlind*.82);',
          'pix=mix(pix,roomCol*(.34+.28*daylight),glassMask*.76);',
        '}',
      ]:[]),
      'vec3 warmWin=mix(vec3(.90,.45,.12),vec3(1.22,.78,.36),fract(winRand*7.13));',
      'float gradY=mix(.68,1.18,clamp(fract(uvv.y*2.),0.,1.));',
      'vec3 nightRoom=length(roomCol)>.01?roomCol*warmWin*1.32:warmWin*gradY;',
      'totalEmissiveRadiance+=nightRoom*(1.-daylight)*win*glassMask*outdoor;',
    '}',
  '}',
  'if(kind==9.0){ totalEmissiveRadiance+=vColor.rgb*mix(1.9,2.5-daylight*1.9,outdoor); matRough=.2; matSpec=.4; }',
  'if(kind==16.0||kind==17.0||(kind>=32.0&&kind<39.0))totalEmissiveRadiance+=vec3(.84,.59,.319)*(1.-daylight)*pix*outdoor;',
  'if(kind==44.0||kind==45.0)totalEmissiveRadiance+=pix*vec3(.385,.402,.475);',
  'if(kind>=41.0&&kind<=43.0)totalEmissiveRadiance+=pix*vec3(.59,.62,.65);',
  'if(kind>=60.0&&kind<'+letterLayers+'.0){',
    'if(pix.r<.16)discard;',
    '#ifdef ALPHA_TO_COVERAGE',
      'diffuseColor.a=smoothstep(.16,.62,pix.r);',
    '#else',
      'if(pix.r<.23)discard;',
    '#endif',
    'totalEmissiveRadiance+=vColor.rgb*(.33+.94*(1.-daylight));pix=vec3(1.0);',
  '}',
  'if(kind>=54.0&&kind<60.0){',
    'float phase = mod(gameTime + (kind>=57.0?10.:0.),20.);',
    'float light = phase<7.869?2.:phase<9.175?1.:0.;',
    'float activeLens = step(abs(mod(kind-54.,3.)-light),.1);',
    'totalEmissiveRadiance+=vColor.rgb*activeLens*2.8;pix=vec3(.11+.84*activeLens);',
  '}',
  'if(kind>=46.0&&kind<54.0){',
    'if(pix.r<.18)discard;',
    '#ifdef ALPHA_TO_COVERAGE',
      'diffuseColor.a=smoothstep(.18,.64,pix.r);',
    '#else',
      'if(pix.r<.255)discard;',
    '#endif',
    'totalEmissiveRadiance+=vColor.rgb*(1.37-.96*daylight);pix=vec3(1.0);',
  '}',
  'if(kind==19.0){',
    'vec3 w2=textureGrad(tiles,vec3(uvv*1.47-vec2(gameTime*.017,gameTime*.023),19.0),duvX*1.47,duvY*1.47).rgb;',
    'pix=mix(pix,w2,.45);',
    'totalEmissiveRadiance+=vec3(.04,.12,.16)*daylight;',
    'matRough=.14;matSpec=.75;matF0=.03;',
  '}',
  'diffuseColor.rgb *= pix * mix(0.76, 1.0, matCav);',
].join('\n');

const terrainSample = [
  matLocals,
  'vec4 landMask = texture2D(map, vMapUv);',
  'if(landMask.a<.5)discard;',
  'vec3 base = landMask.rgb;',
  'vec2 uvv = vSurfacePosition.xz;',
  'float layer=11.; float scale=1.85;',
  'bumpIdx='+slotOf(S.graniteFloor)+';matBump=.94;matRough=.60;matSpec=.22;',
  'if(base.b > base.r+.16){layer=19.;scale=4.;uvv+=vec2(gameTime*.14,gameTime*.08);bumpIdx=-1;matBump=0.;matRough=.18;matSpec=.65;}',
  'else if(base.g > base.r*1.04){layer=13.;scale=4.35;bumpIdx='+slotOf(S.grass)+';matBump=.40;matRough=.84;matSpec=.08;}',
  'else if(base.b > base.r+.068){layer=24.;scale=2.45;base.rgb=vec3(base.g+.04,base.g+.03,base.g);bumpIdx='+slotOf(S.calçada)+';matBump=.94;matRough=.54;matSpec=.26;}',
  'else if(base.b > base.r+.022){layer=10.;scale=3.2;bumpIdx='+slotOf(S.asphalt)+';matBump=.66;matRough=.84;matSpec=.09;}',
  'else if(base.r>base.g*1.16){layer=14.;scale=3.3;bumpIdx='+slotOf(S.earth)+';matBump=.48;matRough=.90;matSpec=.05;}',
  'else if(base.r>base.g+.042){layer=12.;scale=3.15;bumpIdx='+slotOf(S.slabs)+';matBump=.86;matRough=.66;matSpec=.19;}',
  'else if(base.g>.65){layer=29.;scale=1.85;bumpIdx='+slotOf(S.sidewalk)+';matBump=.80;matRough=.70;matSpec=.16;}',
  'bumpUV = uvv/scale; bumpDx = dFdx(vSurfacePosition.xz)/scale; bumpDy = dFdy(vSurfacePosition.xz)/scale;',
  'vec4 texSample = textureGrad(tiles,vec3(bumpUV,layer),bumpDx,bumpDy);',
  'vec3 texel = texSample.rgb; matCav = texSample.a;',
  'float mNoise = macroNoise(vSurfacePosition.xz*.065);',
  'vec3 macroTint = vec3(1.0);',
  'if(layer==13.){ float m2 = mNoise*.65 + macroNoise(vSurfacePosition.xz*.017)*.35; macroTint = mix(vec3(.88,.95,.84),vec3(1.12,1.07,.86),m2); }',
  'else if(layer==10.){ float mPatch = macroNoise(vSurfacePosition.xz*.022)*.50+macroNoise(vSurfacePosition.xz*.085)*.33+macroNoise(vSurfacePosition.xz*.38)*.17; macroTint = mix(vec3(.87,.87,.89),vec3(1.10,1.08,1.05),mPatch); }',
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
  'diffuseColor.rgb *= pow(base,vec3(2.16))*texel*macroTint*mix(0.74,1.0,matCav);',
].join('\n');

const envReflectAndNightSpec = (isVehicle) => [
  '#include <lights_fragment_end>',
  'vec3 worldN = inverseTransformDirection(geometryNormal, viewMatrix);',
  'vec3 worldV = normalize(cameraPosition - vSurfacePosition);',
  'if(outdoor > 0.5 && daylight > 0.04){',
    'float sunClear = daylight * (1.0 - weather.x * 0.75);',
    'float awaySun = saturate(dot(worldN, -sunN) * 0.55 + 0.45);',
    'float wallMask = 1.0 - abs(worldN.y) * 0.62;',
    'vec3 warmBounce = mix(vec3(0.11, 0.072, 0.042), vec3(0.18, 0.075, 0.032), amber) * awaySun * wallMask * sunClear;',
    'vec3 skyFill = mix(vec3(0.032, 0.055, 0.095), vec3(0.065, 0.052, 0.078), amber) * saturate(worldN.y) * sunClear;',
    'reflectedLight.indirectDiffuse += diffuseColor.rgb * (warmBounce + skyFill) * matCav;',
  '}',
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
      'vec3 cubeCol = textureLod(envCube, envRef, matRoughAA * 5.2).rgb;',
      'envCol = mix(envCol, cubeCol, envStrength * mix(0.88, 0.45, matRoughAA));',
      ...(isVehicle?[
        'if(matCoat > 0.01){',
          'coatCol = mix(coatCol, textureLod(envCube, envRef, 0.35).rgb, envStrength * 0.90);',
        '}',
      ]:[]),
    '}',
    'reflectedLight.indirectDiffuse += envCol * envFres * matSpec * (1.0 - matRoughAA * .78) * matCav;',
    ...(isVehicle?[
      'if(matCoat > 0.01){',
        'float coatFres = 0.04 + 0.96 * ndv4 * ndv;',
        'reflectedLight.indirectDiffuse += coatCol * coatFres * matCoat * 0.85;',
      '}',
    ]:[]),
  '}',
  'if(outdoor > .5){',
    'if(daylight < .998){',
      'vec3 lampDiff = vec3(0.0);',
      'vec3 lampSpecAcc = vec3(0.0);',
      'float specP = mix(12.0, 96.0, 1.0 - matRoughAA);',
      'float doSpec = step(0.12, matSpec);',
      'ivec2 lamps = lampsNear(vSurfacePosition.xz);',
      'for(int j=lamps.x;j<lamps.y;j++){',
        'vec3 toL = lampAt(j) - vSurfacePosition;',
        'float d2 = dot(toL, toL);',
        'if(d2 < 225.0){',
          'vec3 lDir = toL * inversesqrt(max(d2, 0.05));',
          'float down = mix(0.18, 1.0, smoothstep(-0.30, 0.38, lDir.y));',
          'float ndl = max(0.0, dot(worldN, lDir) * 0.72 + 0.28);',
          'float att = max(0.0, 1.0 - d2 * 0.0045) * 11.0 / (d2 + 5.5) * down;',
          'lampDiff += diffuseColor.rgb * ndl * att;',
          'if(doSpec > 0.5){',
            'vec3 H = normalize(lDir + worldV);',
            'float nh = max(0.0, dot(worldN, H));',
            'lampSpecAcc += vec3(pow(nh, specP) * 2.6 / (d2 + 4.0) * down);',
          '}',
        '}',
      '}',
      'reflectedLight.directDiffuse += lampDiff * vec3(1.0, 0.62, 0.27) * (1.0 - daylight);',
      'reflectedLight.directDiffuse += lampSpecAcc * matSpec * vec3(1.0, 0.68, 0.32) * (1.0 - daylight) * (1.0 + weather.y * 0.85);',
    '}',
    'if(headlights.w < 0.0){',
      'vec3 ray = vSurfacePosition - headlights.xyz;',
      'float drop = -ray.y;',
      'if(drop > 0.0 && drop < 118.0){',
        'vec2 offset = ray.xz - travelDir.xz * (.59 + drop * .334);',
        'float q = length(offset) / (1.11 + .244 * drop);',
        'float edge = (1.0 - smoothstep(.38, 1.0, q)) * (1.0 - smoothstep(19.0, 118.0, drop));',
        'reflectedLight.directDiffuse -= headlights.w * edge * (diffuseColor.rgb + .074) * vec3(.854, .915, 1.0);',
      '}',
    '}else if(headlights.w > 0.0){',
      'vec3 ray = vSurfacePosition - headlights.xyz;',
      'float f = dot(ray.xz, travelDir.xz);',
      'float u = abs(dot(ray.xz, vec2(-travelDir.z, travelDir.x)));',
      'float heightAbove = ray.y - f * travelDir.y;',
      'if(f > 0.0 && f < 40.0 && u < 13.0){',
        'float side = abs(u - .62 - f * .063) / (.53 + .257 * f);',
        'float vertical = abs(heightAbove + f * .092) / (.83 + .151 * f);',
        'float lit = (1.0 - smoothstep(.24, 1.0, side)) * (1.0 - smoothstep(.51, 1.22, vertical));',
        'float falloff = smoothstep(.01, .324, f) * (1.0 - smoothstep(8.0, 40.0, f));',
        'reflectedLight.directDiffuse += vec3(1.0, .915, .66) * lit * falloff * headlights.w * (diffuseColor.rgb + .015);',
      '}else if(f < -4.1 && f > -7.9 && u < 2.1){',
        'reflectedLight.directDiffuse.r += .084 * (1.0 - daylight) * (1.0 - smoothstep(.06, 1.79, abs(u - .61))) * (1.0 - smoothstep(4.4, 7.9, -f));',
      '}',
    '}',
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

export function makeMaterials(software=false,maxAniso=16){
  const {tiles,normals}=generate(software,maxAniso);
  const dummyCube=makeDummyCube();
  const uniforms={
    followTarget:{value:new T.Vector4()},
    headlights:{value:new T.Vector4(0,0,0,0)},travelDir:{value:new T.Vector3()},
    lampGrid:{value:null},
    sunDirection:{value:new T.Vector3(-0.6,0.64,0.4)},
    tiles:{value:tiles},normals:{value:normals},
    envCube:{value:dummyCube},envStrength:{value:0},
    daylight:{value:1},amber:{value:0},gameTime:{value:0},outdoor:{value:1},
    weather:{value:new T.Vector4(0,0,0,0)},
  };
  function patch(mat,mode){
    const isLand=mode==='land',isVehicle=mode==='vehicle',isActor=mode==='actor',
      isFoliage=mode==='foliage',isProp=mode==='prop',isMain=mode==='main',isFar=mode==='far';
    const hasLayer=!(isLand||isActor);
    const hasSway=isMain||isFar||isFoliage;
    const isSlim=isActor||isFoliage||isProp;
    if(software&&mat.map)mat.map.anisotropy=1;
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      if(mode==='indoor')shader.uniforms.outdoor={value:0};
      if(isMain||isFar)shader.uniforms.cellPhase={value:0};
      shader.vertexShader=vertexExtra+(hasLayer?'attribute float surface; varying vec3 vLayer; uniform float gameTime; uniform vec4 weather;\n':'')+
        shader.vertexShader.replace('#include <project_vertex>',[
          (isMain||isFar)?'if(surface==22.){float gust=1.0+weather.x*.45+weather.z*.85;float wave=sin(gameTime*3.1*gust+uv.x*6.28+uv.y*1.4);transformed.xz+=vec2(.082,-.042)*uv.x*wave*gust;transformed.y+=.036*uv.x*sin(gameTime*3.7*gust+uv.x*4.)*gust;}':'',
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
          hasLayer?'vLayer=vec3(uv,surface);':'',
        ].join('\n'));
      shader.fragmentShader=(isActor?actorFragmentExtra:(isFoliage||isProp)?slimTexFragmentExtra:fragmentExtra)+(hasLayer?'varying vec3 vLayer;\n':'')+((isMain||isFar)?'uniform float cellPhase;\n':'')+
        shader.fragmentShader
          .replace('#include <clipping_planes_fragment>',(isMain||isFar)?[
            '#include <clipping_planes_fragment>',
            'if(cellPhase!=0.){',
            '  float _cp=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));',
            '  if(cellPhase>0.?_cp>=cellPhase:_cp< -cellPhase)discard;',
            '}',
          ].join('\n'):'#include <clipping_planes_fragment>')
          .replace('#include <shadowmap_pars_fragment>',patchedShadowPars)
          .replace('#include <lights_lambert_pars_fragment>',enhancedLambertPars(isVehicle))
          .replace('#include <lights_fragment_begin>',patchedLightsBegin)
          .replace('#include <map_fragment>',isActor?actorSample:isFoliage?foliageSample:isProp?propSample:isLand?terrainSample:materialSample(isVehicle,software||isFar))
          .replace('#include <normal_fragment_maps>',(software||isActor||isProp||isFar)?'#include <normal_fragment_maps>':isFoliage?[
            '#include <normal_fragment_maps>',
            'if(matLeaf >= 0.0 && viewDist < 55.0){',
            '  float lFade = (1.0 - smoothstep(22.0, 55.0, viewDist)) * 0.42;',
            '  vec2 lGrad = clamp(vec2(dFdx(matLeaf), dFdy(matLeaf)) * 4.5, vec2(-1.0), vec2(1.0)) * lFade;',
            '  normal = normalize(normal + vec3(lGrad.x, lGrad.y, 0.0));',
            '}',
          ].join('\n'):[
            '#include <normal_fragment_maps>',
            'if(bumpIdx >= 0 && matBump > 0.0 && viewDist < 96.0){',
            '  float bFade = (1.0 - smoothstep(42.0, 96.0, viewDist)) * matBump;',
            '  vec2 mapN = (textureGrad(normals, vec3(bumpUV, float(bumpIdx)), bumpDx, bumpDy).rg * 2.0 - 1.0 - vec2(1.0/255.0)) * bFade;',
            '  normal = perturbBumpNormal(-vViewPosition, normal, mapN, bumpDx, bumpDy);',
            '}else if(matLeaf >= 0.0 && viewDist < 55.0){',
            '  float lFade = (1.0 - smoothstep(22.0, 55.0, viewDist)) * 0.42;',
            '  vec2 lGrad = clamp(vec2(dFdx(matLeaf), dFdy(matLeaf)) * 4.5, vec2(-1.0), vec2(1.0)) * lFade;',
            '  normal = normalize(normal + vec3(lGrad.x, lGrad.y, 0.0));',
            '}',
          ].join('\n'))
          .replace('#include <lights_lambert_fragment>',[
            'vec3 _gDndu = dFdx( normal );',
            'vec3 _gDndv = dFdy( normal );',
            'float _gVar = clamp( 0.55 * max( dot( _gDndu, _gDndu ), dot( _gDndv, _gDndv ) ), 0.0, 0.32 );',
            'float matRoughAA = sqrt( clamp( matRough * matRough + _gVar, 0.0025, 1.0 ) );',
            ...((software||isSlim||isFar)?[]:[
              'if(outdoor > 0.5 && weather.z > 0.02 && viewDist < 42.0 && matPuddle > 0.04){',
              '  vec3 wNrm = inverseTransformDirection(normal, viewMatrix);',
              '  if(wNrm.y > 0.86){',
              '    float ripFade = (1.0 - smoothstep(20.0, 42.0, viewDist)) * matPuddle;',
              '    vec2 rg = rainRippleGrad(vSurfacePosition.xz, gameTime, weather.z) * ripFade * 0.82;',
              '    normal = normalize(normal + (viewMatrix * vec4(rg.x, 0.0, rg.y, 0.0)).xyz);',
              '  }',
              '}',
            ]),
            'LambertMaterial material;',
            'material.diffuseColor = diffuseColor.rgb;',
            'material.specularStrength = specularStrength;',
            'material.roughness = matRoughAA;',
            'material.specStrength = matSpec;',
            'material.f0 = matF0;',
            'material.clearcoat = matCoat;',
          ].join('\n'))
          .replace('#include <lights_fragment_end>',mode==='indoor'?[
            envReflectAndNightSpec(false),
            // Moving tread joints on the inclined supermarket walkways.
            'if(kind=='+S.ribbed+'.0){',
            '  float seam=abs(fract((vLayer.y-gameTime)*2.0)-.5);',
            '  diffuseColor.rgb *= mix(.28,1.,smoothstep(.017,.046,seam));',
            '}',
            // Diffuse bounce from the overhead fittings, even at night.
            'reflectedLight.directDiffuse *= .13;',
            'reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * .25 + diffuseColor.rgb * vec3(.90,.86,.81) * (.95 + .19 * worldN.y + .075 * worldN.x) * matCav;'
          ].join('\n'):isSlim?actorLightsEnd:envReflectAndNightSpec(isVehicle))
          .replace('#include <tonemapping_fragment>',[
            '#if defined(USE_FOG) && defined(FOG_EXP2)',
            'if(outdoor > 0.5){',
            '  gl_FragColor.rgb = applyAerialFog(gl_FragColor.rgb, vSurfacePosition, cameraPosition, sunN, daylight, amber, fogDensity);',
            '}',
            '#endif',
            '#include <tonemapping_fragment>',
          ].join('\n'))
          .replace('#include <fog_fragment>',[
            'if(outdoor <= 0.5){',
            '#include <fog_fragment>',
            '}',
          ].join('\n'));
    };
    mat.customProgramCacheKey=()=>mode==='indoor'?'indoor-v1':isActor?'actor-v9':isFoliage?'foliage-v9':isProp?'prop-v9':isFar?'far-v9':isLand?'land-v9':isVehicle?'vehicle-v9':'surface-v9';
    return mat;
  }
  const main=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide,alphaToCoverage:!software}),'main');
  const indoor=patch(main.clone(),'indoor');
  const mainInstanced=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide}),'prop');
  const foliage=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide,alphaToCoverage:!software}),'foliage');
  const farBase=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide}),'far');
  const actor=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide}),'actor');
  const vehicle=patch(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide}),'vehicle');
  main._instanced=mainInstanced;
  main._foliage=foliage;
  main._far=farBase;
  main._skinned=actor;
  main._uniforms=uniforms;
  vehicle._uniforms=uniforms;
  const terrain=map=>patch(new T.MeshLambertMaterial({map}),'land');
  return {main,indoor,vehicle,actor,terrain,uniforms,software,dummyCube};
}

