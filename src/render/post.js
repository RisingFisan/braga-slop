import * as T from 'three';
import { PUDDLE_GLSL } from './surfaces.js';

const fullVert = 'varying vec2 vUv;\nvoid main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const IGN_GLSL = 'float ignNoise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
const LINZ_GLSL = 'float fastLinZ(float d){ float zn = d * 2.0 - 1.0; return -(invProj[2][2] * zn + invProj[3][2]) / (invProj[2][3] * zn + invProj[3][3]); }';
const VIEW_POS_GLSL = 'vec3 viewPosFromDepth(vec2 uv, float d){ vec2 n = uv * 2.0 - 1.0; float zn = d * 2.0 - 1.0; float invW = 1.0 / (invProj[2][3] * zn + invProj[3][3]); return vec3(invProj[0][0] * n.x + invProj[3][0], invProj[1][1] * n.y + invProj[3][1], invProj[2][2] * zn + invProj[3][2]) * invW; }';
const depthNormalGLSL = (sample, miss) => [
  `  float dR = ${sample('vUv + vec2(depthTexel.x, 0.0)')};`,
  `  float dL = ${sample('vUv - vec2(depthTexel.x, 0.0)')};`,
  `  float dU = ${sample('vUv + vec2(0.0, depthTexel.y)')};`,
  `  float dD = ${sample('vUv - vec2(0.0, depthTexel.y)')};`,
  '  vec3 dx = abs(dR - d) < abs(dL - d) ? viewPosFromDepth(vUv + vec2(depthTexel.x, 0.0), dR) - p : p - viewPosFromDepth(vUv - vec2(depthTexel.x, 0.0), dL);',
  '  vec3 dy = abs(dU - d) < abs(dD - d) ? viewPosFromDepth(vUv + vec2(0.0, depthTexel.y), dU) - p : p - viewPosFromDepth(vUv - vec2(0.0, depthTexel.y), dD);',
  '  vec3 cN = cross(dx, dy);',
  '  float cL2 = dot(cN, cN);',
  `  if(cL2 <= 1e-12){ gl_FragColor = vec4(${miss}); return; }`,
  '  vec3 n = cN * inversesqrt(cL2);',
  '  if(dot(n, -p) < 0.0) n = -n;',
].join('\n');
const contactMarch = (steps, off, maxLen, thick, minDiff) => [
  `    vec3 rayPos = p + n * (${off});`,
  `    float stepLen = (${maxLen}) / ${steps}.0, jitter = fract(ign + 0.381966), thickness = ${thick}, cShadow = 0.0;`,
  `    for(int i = 0; i < ${steps}; i++){`,
  '      vec3 sPos = rayPos + sunViewDir * ((float(i) + jitter) * stepLen);',
  '      float scW = proj[2][3] * sPos.z + proj[3][3];',
  '      vec2 suv = (vec2(proj[0][0] * sPos.x + proj[2][0] * sPos.z + proj[3][0], proj[1][1] * sPos.y + proj[2][1] * sPos.z + proj[3][1]) / scW) * 0.5 + 0.5;',
  '      if(suv.x > 0.002 && suv.x < 0.998 && suv.y > 0.002 && suv.y < 0.998){',
  '        float sd = textureLod(tDepth, suv, 0.0).r;',
  '        if(sd < 0.99995){',
  '          float depthDiff = (-sPos.z) - fastLinZ(sd);',
  `          if(depthDiff > ${minDiff} && depthDiff < thickness){`,
  '            float edgeFade = smoothstep(0.0, 0.04, min(min(suv.x, 1.0 - suv.x), min(suv.y, 1.0 - suv.y)));',
  '            cShadow = max(cShadow, edgeFade * smoothstep(thickness, thickness * 0.25, depthDiff));',
  '            if(cShadow > 0.96) break;',
  '          }',
  '        }',
  '      }',
  '    }',
].join('\n');

const aoFrag = [
  'uniform sampler2D tDepth; uniform mat4 invProj; uniform mat4 proj;',
  'uniform sampler2D tScene; uniform float fine; uniform vec3 sunViewDir; uniform vec2 depthTexel; uniform float outdoor; uniform float sunPower;',
  'varying vec2 vUv;',
  IGN_GLSL, LINZ_GLSL, VIEW_POS_GLSL,
  'void main(){',
  '  float d = texture2D(tDepth, vUv).r;',
  '  if(d >= 0.99995){ gl_FragColor = fine>.5?vec4(1.,0.,0.,0.):vec4(1.); return; }',
  '  vec3 p = viewPosFromDepth(vUv, d);',
  '  float dist = -p.z;',
  depthNormalGLSL(uv => `texture2D(tDepth, ${uv}).r`, 'fine>.5?vec4(1.,0.,0.,0.):vec4(1.)'),
  '  float ign = ignNoise(gl_FragCoord.xy);',
  '  float phi = ign * 6.2831853;',
  '  float ao = 1.0;',
  '  vec3 bounce=vec3(0.); float total=0.;',
  '  if(dist < 260.0){',
  '    float radius = outdoor > 0.5 ? clamp(dist * 0.032, 0.24, 2.2) : clamp(dist * 0.045, 0.18, 0.72);',
  '    vec2 uvScale = clamp(vec2(proj[0][0], proj[1][1]) * (0.5 * radius / max(dist, 0.1)), depthTexel * 2.5, vec2(0.075));',
  '    float bias = 0.048 + dist * 0.0018;',
  '    float occBlend=0.;',
  // Fine mode integrates only the highest visible elevation on each ray.
  // Several samples from the same wall should never double its occlusion.
  // Four IGN-rotated orthogonal rays with one best-hit HDR bounce read preserve
  // the exact occlusion/bounce integral while cutting 4K texture bandwidth.
  '    if(fine>0.5){',
  '      float bestH=0.; vec2 bestHit=vUv;',
  '      for(int i=0;i<4;i++){',
  '        float a=phi+float(i)*1.57079633;',
  '        vec2 dir=vec2(cos(a),sin(a))*uvScale;',
  '        float horizon=0.; vec2 hit=vUv;',
  '        for(int j=0;j<3;j++){',
  '          float t=(float(j)+.7+.3*ign)/3.;',
  '          vec2 uv=vUv+dir*(.08+t*t*1.35);',
  '          if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;',
  '          float z=textureLod(tDepth,uv,0.).r;',
  '          vec3 delta=viewPosFromDepth(uv,z)-p;',
  '          float len=length(delta);',
  '          float angle=dot(n,delta)/max(.001,len)-bias;',
  '          float fade=(1.-smoothstep(radius*.12,radius*1.95,len))*smoothstep(.009,.05,len);',
  '          if(angle*fade>horizon){horizon=angle*fade;hit=uv;}',
  '        }',
  '        occBlend+=horizon*.162;',
  '        if(horizon>.015){',
  '          total+=horizon;',
  '          if(horizon>bestH){bestH=horizon;bestHit=hit;}',
  '        }',
  '      }',
  '      if(dist<45. && bestH>.015){',
  '        bounce=min(textureLod(tScene,bestHit,0.).rgb,vec3(1.6))*total;',
  '      }',
  '    }else{',
  '    float occTight = 0.0;',
  '    float occWide = 0.0;',
  '    for(int i = 0; i < 8; i++){',
  '      float ang = float(i) * 2.3999632 + phi;',
  '      vec2 dir = vec2(cos(ang), sin(ang));',
  '      bool tight = (i < 4);',
  '      float fi = (float(tight ? i : i - 4) + 0.5) * 0.25;',
  '      float rMul = tight ? (0.12 + 0.36 * fi) : (0.34 + 0.86 * fi);',
  '      vec2 suv = clamp(vUv + dir * rMul * uvScale, vec2(0.001), vec2(0.999));',
  '      float sd = textureLod(tDepth, suv, 0.0).r;',
  '      if(sd < 0.99995){',
  '        vec3 diff = viewPosFromDepth(suv, sd) - p;',
  '        float len = length(diff);',
  '        float rMax = tight ? radius * 0.90 : radius * 2.15;',
  '        float occ = max(0.0, dot(n, diff / max(len, 1e-4)) - bias)',
  '          * smoothstep(rMax, rMax * 0.08, len)',
  '          * smoothstep(0.012, 0.055, len);',
  '        if(tight) occTight += occ;',
  '        else occWide += occ;',
  '      }',
  '    }',
  '    occBlend = occTight * (0.25 * 0.58) + occWide * (0.25 * 0.42);',
  '    }',
  '    float distFade = outdoor > 0.5 ? (1.0 - smoothstep(130.0, 260.0, dist)) : 1.0;',
  '    ao = clamp(1.0 - occBlend * (outdoor > 0.5 ? 1.72 : 1.88) * distFade, 0.14, 1.0);',
  '  }',
  '  float contact = 1.0;',
  '  float sunAlign = dot(n, sunViewDir);',
  '  if(outdoor > 0.5 && sunPower > 0.05 && dist < 88.0 && sunAlign > -0.02){',
  contactMarch(6, '0.016 + dist * 0.0016', 'clamp(dist * 0.015, 0.14, 0.90)', 'max(0.16, dist * 0.014)', '0.012'),
  '    contact = 1.0 - cShadow * (1.0 - smoothstep(55.0, 88.0, dist)) * sunPower * smoothstep(-0.02, 0.16, sunAlign);',
  '  }else if(outdoor <= 0.5 && dist < 24.0 && sunAlign > -0.05){',
  contactMarch(5, '0.012 + dist * 0.0015', 'clamp(dist * 0.025, 0.12, 0.42)', 'max(0.14, dist * 0.022)', '0.010'),
  '    contact = 1.0 - cShadow * 0.48 * (1.0 - smoothstep(14.0, 24.0, dist)) * smoothstep(-0.05, 0.25, sunAlign);',
  '  }',
  '  bounce*=(1.-smoothstep(24.,45.,dist))/max(1.6,total);',
  '  gl_FragColor=fine>.5?vec4(ao*mix(.52,1.,contact),bounce):vec4(ao,contact,0.,1.);',
  '}',
].join('\n');

const blurFrag = [
  'uniform sampler2D tInput; uniform sampler2D tDepth; uniform vec2 stepUV; uniform mat4 invProj;',
  'varying vec2 vUv;',
  LINZ_GLSL,
  'void main(){',
  '  float d0 = texture2D(tDepth, vUv).r;',
  '  vec4 c0 = texture2D(tInput, vUv);',
  '  if(d0 >= 0.99995){ gl_FragColor = c0; return; }',
  '  float z0 = fastLinZ(d0);',
  '  float wInv = 1.44269504 / max(0.12, z0 * 0.025);',
  '  vec4 sum = c0 * 0.32;',
  '  float wSum = 0.32;',
  '  float weights[4]; weights[0] = 0.22; weights[1] = 0.22; weights[2] = 0.12; weights[3] = 0.12;',
  '  float offs[4]; offs[0] = -1.0; offs[1] = 1.0; offs[2] = -2.0; offs[3] = 2.0;',
  '  for(int i = 0; i < 4; i++){',
  '    vec2 suv = clamp(vUv + stepUV * offs[i], vec2(0.001), vec2(0.999));',
  '    float ds = textureLod(tDepth, suv, 0.0).r;',
  '    float zs = fastLinZ(ds);',
  '    float w = weights[i] * (ds >= 0.99995 ? 0.0 : exp2(-abs(zs - z0) * wInv));',
  '    sum += textureLod(tInput, suv, 0.0) * w;',
  '    wSum += w;',
  '  }',
  '  gl_FragColor = sum / max(wSum, 1e-4);',
  '}',
].join('\n');

const bloomPrefilterFrag = [
  'uniform sampler2D tDiffuse;',
  'uniform vec2 texelSize;',
  'uniform float threshold;',
  'varying vec2 vUv;',
  'float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',
  'vec3 karisSample(vec2 uv){',
  '  vec3 c = min(max(texture2D(tDiffuse, uv).rgb, vec3(0.0)), vec3(64.0));',
  '  return c;',
  '}',
  'void main(){',
  '  vec2 o = texelSize * 0.5;',
  '  vec3 c0 = karisSample(vUv + vec2(-o.x, -o.y));',
  '  vec3 c1 = karisSample(vUv + vec2( o.x, -o.y));',
  '  vec3 c2 = karisSample(vUv + vec2(-o.x,  o.y));',
  '  vec3 c3 = karisSample(vUv + vec2( o.x,  o.y));',
  '  float w0 = 1.0 / (1.0 + luma(c0));',
  '  float w1 = 1.0 / (1.0 + luma(c1));',
  '  float w2 = 1.0 / (1.0 + luma(c2));',
  '  float w3 = 1.0 / (1.0 + luma(c3));',
  '  vec3 c = (c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3) / (w0 + w1 + w2 + w3);',
  '  float br = max(c.r, max(c.g, c.b));',
  '  float knee = threshold * 0.55;',
  '  float soft = clamp(br - threshold + knee, 0.0, 2.0 * knee);',
  '  soft = (soft * soft) / (4.0 * knee + 1e-5);',
  '  float contrib = max(soft, br - threshold) / max(br, 1e-5);',
  '  gl_FragColor = vec4(c * max(contrib, 0.0), 1.0);',
  '}',
].join('\n');

const bloomDownFrag = [
  'uniform sampler2D tDiffuse;',
  'uniform vec2 texelSize;',
  'varying vec2 vUv;',
  'void main(){',
  '  vec2 t = texelSize;',
  '  vec3 a = texture2D(tDiffuse, vUv + vec2(-2.0, -2.0) * t).rgb;',
  '  vec3 b = texture2D(tDiffuse, vUv + vec2( 0.0, -2.0) * t).rgb;',
  '  vec3 c = texture2D(tDiffuse, vUv + vec2( 2.0, -2.0) * t).rgb;',
  '  vec3 d = texture2D(tDiffuse, vUv + vec2(-1.0, -1.0) * t).rgb;',
  '  vec3 e = texture2D(tDiffuse, vUv).rgb;',
  '  vec3 f = texture2D(tDiffuse, vUv + vec2( 1.0, -1.0) * t).rgb;',
  '  vec3 g = texture2D(tDiffuse, vUv + vec2(-2.0,  0.0) * t).rgb;',
  '  vec3 h = texture2D(tDiffuse, vUv + vec2( 2.0,  0.0) * t).rgb;',
  '  vec3 i = texture2D(tDiffuse, vUv + vec2(-1.0,  1.0) * t).rgb;',
  '  vec3 j = texture2D(tDiffuse, vUv + vec2( 1.0,  1.0) * t).rgb;',
  '  vec3 k = texture2D(tDiffuse, vUv + vec2(-2.0,  2.0) * t).rgb;',
  '  vec3 l = texture2D(tDiffuse, vUv + vec2( 0.0,  2.0) * t).rgb;',
  '  vec3 m = texture2D(tDiffuse, vUv + vec2( 2.0,  2.0) * t).rgb;',
  '  vec3 outCol = e * 0.125;',
  '  outCol += (a + c + k + m) * 0.03125;',
  '  outCol += (b + g + h + l) * 0.0625;',
  '  outCol += (d + f + i + j) * 0.125;',
  '  gl_FragColor = vec4(max(outCol, vec3(0.0)), 1.0);',
  '}',
].join('\n');

const bloomUpFrag = [
  'uniform sampler2D tDiffuse;',
  'uniform vec2 texelSize;',
  'varying vec2 vUv;',
  'void main(){',
  '  vec2 d = texelSize * 1.25;',
  '  vec3 acc = texture2D(tDiffuse, vUv + vec2(-d.x, -d.y)).rgb;',
  '  acc += texture2D(tDiffuse, vUv + vec2(0.0, -d.y)).rgb * 2.0;',
  '  acc += texture2D(tDiffuse, vUv + vec2(d.x, -d.y)).rgb;',
  '  acc += texture2D(tDiffuse, vUv + vec2(-d.x, 0.0)).rgb * 2.0;',
  '  acc += texture2D(tDiffuse, vUv).rgb * 4.0;',
  '  acc += texture2D(tDiffuse, vUv + vec2(d.x, 0.0)).rgb * 2.0;',
  '  acc += texture2D(tDiffuse, vUv + vec2(-d.x, d.y)).rgb;',
  '  acc += texture2D(tDiffuse, vUv + vec2(0.0, d.y)).rgb * 2.0;',
  '  acc += texture2D(tDiffuse, vUv + vec2(d.x, d.y)).rgb;',
  '  gl_FragColor = vec4(acc * (1.0 / 16.0), 1.0);',
  '}',
].join('\n');

const shaftFrag = [
  'uniform mat4 invProj; uniform mat4 invView; uniform float mist;',
  VIEW_POS_GLSL,
  'uniform sampler2D tDepth; uniform vec4 sunScreen; uniform float aspect; uniform float daylight; uniform float amber;',
  'varying vec2 vUv;',
  IGN_GLSL,
  'void main(){',
  '  vec2 sunUV = sunScreen.xy;',
  '  vec2 deltaUV = sunUV - vUv;',
  '  float lenUV = length(deltaUV);',
  '  vec2 stepUV = (deltaUV / max(lenUV, 1e-4)) * (min(lenUV, 0.90) / 24.0);',
  '  float ign = ignNoise(gl_FragCoord.xy);',
  '  float decay = 0.942;',
  '  float illum = 1.0;',
  '  float acc = 0.0;',
  '  for(int i = 0; i < 24; i++){',
  '    vec2 suv = clamp(vUv + stepUV * (float(i) + ign), vec2(0.002), vec2(0.998));',
  '    float sd = textureLod(tDepth, suv, 0.0).r;',
  '    float skyOpen = step(0.9996, sd);',
  '    acc += skyOpen * illum;',
  '    illum *= decay;',
  '  }',
  '  acc *= (1.0 / 24.0);',
  // Stop scattering at the first visible surface. Integrate the vertical
  // density profile over the ray in eight strata, shadowed by the sun mask.
  '  vec3 ray=viewPosFromDepth(vUv,textureLod(tDepth,vUv,0.).r);',
  '  float segment=min(length(ray),240.)*.125;',
  '  float dy=(mat3(invView)*normalize(ray)).y;',
  '  float transmittance=1.;',
  '  for(int j=0;j<8;j++){',
  '    float h=max(-20.,invView[3].y+dy*(float(j)+.5)*segment);',
  '    float density=exp(-h*.018)*mist;',
  '    transmittance*=exp(-segment*density);',
  '  }',
  '  acc*=.19+1.55*(1.-transmittance);',
  '  float sunDist = length((vUv - sunUV) * vec2(aspect, 1.0));',
  '  float radial = exp(-sunDist * 2.2) * (0.45 + 0.55 * sunScreen.z);',
  '  vec3 tint = mix(vec3(1.0, 0.88, 0.66), vec3(1.22, 0.54, 0.20), amber);',
  '  gl_FragColor = vec4(tint * acc * radial * sunScreen.z * sunScreen.w * daylight, 1.0);',
  '}',
].join('\n');

const ssrFrag = [
  'uniform sampler2D tScene; uniform sampler2D tDepth; uniform mat4 invProj; uniform mat4 proj;',
  'uniform mat4 invView; uniform mat4 viewMat; uniform vec2 depthTexel;',
  'uniform float outdoor; uniform float wetness; uniform float rain; uniform float gameTime;',
  'varying vec2 vUv;',
  PUDDLE_GLSL, IGN_GLSL, LINZ_GLSL, VIEW_POS_GLSL,
  'void main(){',
  '  float d = textureLod(tDepth, vUv, 0.0).r;',
  '  if(d >= 0.99995){ gl_FragColor = vec4(0.0); return; }',
  '  vec3 p = viewPosFromDepth(vUv, d);',
  '  float dist = -p.z;',
  '  if(dist > (outdoor > 0.5 ? 85.0 : 24.0)){ gl_FragColor = vec4(0.0); return; }',
  depthNormalGLSL(uv => `textureLod(tDepth, ${uv}, 0.0).r`, '0.0'),
  '  vec3 worldPos = (invView * vec4(p, 1.0)).xyz;',
  '  vec3 worldN = normalize(mat3(invView) * n);',
  '  float reflWeight = 0.0;',
  '  vec3 nRefl = n;',
  '  if(outdoor > 0.5){',
  '    if(worldN.y < 0.85 || wetness < 0.04){ gl_FragColor = vec4(0.0); return; }',
  '    vec3 scCol = max(textureLod(tScene, vUv, 0.0).rgb, vec3(0.0));',
  '    float maxC = max(scCol.r, max(scCol.g, scCol.b));',
  '    float relGreen = (scCol.g - max(scCol.r, scCol.b)) / (maxC + 0.015);',
  '    float relRed = (scCol.r - max(scCol.g, scCol.b)) / (maxC + 0.02);',
  '    float relBlue = (scCol.b - max(scCol.r, scCol.g)) / (maxC + 0.02);',
  '    float surfKeep = (1.0 - smoothstep(0.06, 0.24, relGreen))',
  '      * (1.0 - smoothstep(0.56, 0.78, relRed))',
  '      * (1.0 - smoothstep(0.56, 0.78, relBlue));',
  '    float pud = puddleMask(worldPos.xz, wetness);',
  '    reflWeight = (wetness * 0.30 + pud * 0.62) * surfKeep * (1.0 - smoothstep(45.0, 85.0, dist));',
  '    vec2 surfGrad = vec2(sin(worldPos.x * 5.2 + worldPos.z * 2.1), cos(worldPos.z * 5.2 - worldPos.x * 2.4)) * (0.015 * (1.0 - pud));',
  '    if(rain > 0.02 && pud > 0.05){',
  '      surfGrad += rainRippleGrad(worldPos.xz, gameTime, rain) * 0.68 * pud;',
  '    }',
  '    vec3 wPert = normalize(worldN + vec3(surfGrad.x, 0.0, surfGrad.y));',
  '    nRefl = normalize(mat3(viewMat) * wPert);',
  '  }else{',
  '    if(worldN.y < 0.94 || abs(worldPos.y) > 0.25){ gl_FragColor = vec4(0.0); return; }',
  '    reflWeight = 0.28 * (1.0 - smoothstep(14.0, 24.0, dist));',
  '  }',
  '  if(reflWeight < 0.015){ gl_FragColor = vec4(0.0); return; }',
  '  vec3 viewDir = normalize(p);',
  '  vec3 rDir = normalize(reflect(viewDir, nRefl));',
  '  if(rDir.z > 0.15){ gl_FragColor = vec4(0.0); return; }',
  '  vec3 rayOrigin = p + nRefl * (0.02 + dist * 0.0025);',
  '  float maxDist = outdoor > 0.5 ? min(52.0, 14.0 + dist * 0.75) : 14.0;',
  '  float ign = ignNoise(gl_FragCoord.xy);',
  '  float prevT = 0.0;',
  '  float hitT = -1.0;',
  '  vec2 coarseUv = vec2(0.0);',
  '  for(int i = 0; i < 20; i++){',
  '    float f = (float(i) + ign) / 20.0;',
  '    float t = 0.15 + maxDist * f * f;',
  '    vec3 sPos = rayOrigin + rDir * t;',
  '    vec4 sc = proj * vec4(sPos, 1.0);',
  '    if(sc.w <= 0.0) break;',
  '    vec2 suv = (sc.xy / sc.w) * 0.5 + 0.5;',
  '    if(suv.x < 0.002 || suv.x > 0.998 || suv.y < 0.002 || suv.y > 0.998) break;',
  '    float sd = textureLod(tDepth, suv, 0.0).r;',
  '    if(sd < 0.99995){',
  '      float depthDiff = (-sPos.z) - fastLinZ(sd);',
  '      float stepSize = max(0.25, t - prevT);',
  '      float thickness = max(0.35, stepSize * 1.45 + dist * 0.02);',
  '      if(depthDiff > 0.012 && depthDiff < thickness){',
  '        hitT = t;',
  '        coarseUv = suv;',
  '        break;',
  '      }',
  '    }',
  '    prevT = t;',
  '  }',
  '  if(hitT < 0.0){ gl_FragColor = vec4(0.0); return; }',
  '  float lo = prevT, hi = hitT;',
  '  vec2 bestUv = coarseUv;',
  '  for(int b = 0; b < 4; b++){',
  '    float mid = 0.5 * (lo + hi);',
  '    vec3 sPos = rayOrigin + rDir * mid;',
  '    vec4 sc = proj * vec4(sPos, 1.0);',
  '    vec2 suv = clamp((sc.xy / sc.w) * 0.5 + 0.5, vec2(0.002), vec2(0.998));',
  '    float sd = textureLod(tDepth, suv, 0.0).r;',
  '    float zHit = sd < 0.99995 ? fastLinZ(sd) : 1e6;',
  '    if((-sPos.z) - zHit > 0.0){ hi = mid; bestUv = suv; }',
  '    else { lo = mid; }',
  '  }',
  '  vec3 rawHit = textureLod(tScene, clamp(bestUv, vec2(0.002), vec2(0.998)), 0.0).rgb;',
  '  if(!(rawHit.r >= 0.0 && rawHit.g >= 0.0 && rawHit.b >= 0.0) || any(isinf(rawHit))){ gl_FragColor = vec4(0.0); return; }',
  '  vec3 hitColor = min(max(rawHit, vec3(0.0)), vec3(6.5));',
  '  float edge = min(min(bestUv.x, 1.0 - bestUv.x), min(bestUv.y, 1.0 - bestUv.y));',
  '  float confidence = smoothstep(0.0, 0.12, edge) * (1.0 - smoothstep(maxDist * 0.65, maxDist, hi)) * smoothstep(0.15, -0.15, rDir.z);',
  '  float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(nRefl, -viewDir), 0.0, 1.0), 4.0);',
  '  float alpha = clamp(confidence * (0.28 + 0.72 * fres) * reflWeight, 0.0, 0.72);',
  '  gl_FragColor = vec4(hitColor * alpha, alpha);',
  '}',
].join('\n');

const compositeFrag = [
  'uniform float useAO; uniform sampler2D tScene; uniform sampler2D tAO; uniform sampler2D tBloom; uniform sampler2D tShaft; uniform sampler2D tSSR; uniform sampler2D tDepth;',
  'uniform mat4 invProj; uniform vec2 sceneTexel; uniform vec2 shaftTexel; uniform vec2 ssrTexel; uniform vec4 sunScreen;',
  'uniform float aspect; uniform float outdoor; uniform float daylight; uniform float amber; uniform float sunPower; uniform float shaftPower; uniform float ssrPower; uniform float exposure;',
  'varying vec2 vUv;',
  LINZ_GLSL,
  'vec3 neutralToneMap(vec3 color, float expScale){',
  '  const float StartCompression = 0.76;',
  '  const float Desaturation = 0.15;',
  '  color *= expScale;',
  '  float x = min(color.r, min(color.g, color.b));',
  '  float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;',
  '  color -= offset;',
  '  float peak = max(color.r, max(color.g, color.b));',
  '  if(peak >= StartCompression){',
  '    float d = 1.0 - StartCompression;',
  '    float newPeak = 1.0 - d * d / (peak + d - StartCompression);',
  '    color *= newPeak / peak;',
  '    float g = 1.0 - 1.0 / (Desaturation * (peak - newPeak) + 1.0);',
  '    color = mix(color, vec3(newPeak), g);',
  '  }',
  '  return clamp(color, 0.0, 1.0);',
  '}',
  'vec3 linearToSRGB(vec3 c){',
  '  vec3 lo = c * 12.92;',
  '  vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;',
  '  return clamp(mix(lo, hi, step(vec3(0.0031308), c)), 0.0, 1.0);',
  '}',
  'void main(){',
  '  vec3 col = texture2D(tScene, vUv).rgb;',
  '  float depth = texture2D(tDepth, vUv).r;',
  '  if(depth < 0.99995){',
  '    vec3 u = texture2D(tScene, vUv + vec2(0.0, sceneTexel.y)).rgb;',
  '    vec3 d = texture2D(tScene, vUv - vec2(0.0, sceneTexel.y)).rgb;',
  '    vec3 l = texture2D(tScene, vUv - vec2(sceneTexel.x, 0.0)).rgb;',
  '    vec3 r = texture2D(tScene, vUv + vec2(sceneTexel.x, 0.0)).rgb;',
  '    vec3 mn = min(col, min(min(u, d), min(l, r)));',
  '    vec3 mx = max(col, max(max(u, d), max(l, r)));',
  '    vec3 amp = clamp(min(mn, max(2.0 - mx, 0.0)) / max(mx, vec3(1e-4)), 0.0, 1.0);',
  '    vec3 w = sqrt(amp) * (-0.090);',
  '    col = clamp((col + (u + d + l + r) * w) / (1.0 + 4.0 * w), mn * 0.92, mx * 1.08);',
  '    if(useAO >= 0.5 || ssrPower > 0.01){',
  '      float z0 = fastLinZ(depth);',
  '      vec2 halfPos = vUv / ssrTexel - 0.5;',
  '      vec2 baseIdx = floor(halfPos);',
  '      vec2 ff = clamp(halfPos - baseIdx, 0.0, 1.0);',
  '      vec2 uvMin = ssrTexel * 0.5;',
  '      vec2 uvMax = 1.0 - uvMin;',
  '      vec2 u00 = clamp((baseIdx + vec2(0.5, 0.5)) * ssrTexel, uvMin, uvMax);',
  '      vec2 u10 = clamp((baseIdx + vec2(1.5, 0.5)) * ssrTexel, uvMin, uvMax);',
  '      vec2 u01 = clamp((baseIdx + vec2(0.5, 1.5)) * ssrTexel, uvMin, uvMax);',
  '      vec2 u11 = clamp((baseIdx + vec2(1.5, 1.5)) * ssrTexel, uvMin, uvMax);',
  '      float d00 = textureLod(tDepth, u00, 0.0).r;',
  '      float d10 = textureLod(tDepth, u10, 0.0).r;',
  '      float d01 = textureLod(tDepth, u01, 0.0).r;',
  '      float d11 = textureLod(tDepth, u11, 0.0).r;',
  '      float dz00 = d00 < 0.99995 ? abs(fastLinZ(d00) - z0) : 1e5;',
  '      float dz10 = d10 < 0.99995 ? abs(fastLinZ(d10) - z0) : 1e5;',
  '      float dz01 = d01 < 0.99995 ? abs(fastLinZ(d01) - z0) : 1e5;',
  '      float dz11 = d11 < 0.99995 ? abs(fastLinZ(d11) - z0) : 1e5;',
  '      float wInv = 1.44269504 / max(0.08, z0 * 0.025);',
  '      float bw00 = (1.0 - ff.x) * (1.0 - ff.y) * exp2(-dz00 * wInv);',
  '      float bw10 = ff.x * (1.0 - ff.y) * exp2(-dz10 * wInv);',
  '      float bw01 = (1.0 - ff.x) * ff.y * exp2(-dz01 * wInv);',
  '      float bw11 = ff.x * ff.y * exp2(-dz11 * wInv);',
  '      float bwSum = bw00 + bw10 + bw01 + bw11;',
  '      vec4 aoData = vec4(1.0);',
  '      if(bwSum > 1e-4){',
  '        float invB = 1.0 / bwSum;',
  '        bw00 *= invB; bw10 *= invB; bw01 *= invB; bw11 *= invB;',
  '        if(useAO >= 0.5){',
  '          aoData = textureLod(tAO, u00, 0.0) * bw00',
  '            + textureLod(tAO, u10, 0.0) * bw10',
  '            + textureLod(tAO, u01, 0.0) * bw01',
  '            + textureLod(tAO, u11, 0.0) * bw11;',
  '        }',
  '      }else{',
  '        int bestI = 0; vec2 bestU = u00; float bestDz = dz00;',
  '        if(dz10 < bestDz){ bestDz = dz10; bestU = u10; bestI = 1; }',
  '        if(dz01 < bestDz){ bestDz = dz01; bestU = u01; bestI = 2; }',
  '        if(dz11 < bestDz){ bestU = u11; bestI = 3; }',
  '        if(useAO >= 0.5) aoData = textureLod(tAO, bestU, 0.0);',
  '        bw00 = bestI == 0 ? 1.0 : 0.0; bw10 = bestI == 1 ? 1.0 : 0.0;',
  '        bw01 = bestI == 2 ? 1.0 : 0.0; bw11 = bestI == 3 ? 1.0 : 0.0;',
  '      }',
  '      if(useAO >= 0.5){',
  '        float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
  '        float emissiveKeep = clamp(luma * 0.42, 0.0, 0.88);',
  // The fine pass combines contact and horizon visibility in R and
  // filters RGB irradiance with the same depth-aware weights in GBA.
  '        if(useAO>1.5){',
  '          col+=sqrt(max(col,vec3(0.)))*aoData.gba*.24;',
  '          aoData.g=1.;',
  '        }',
  '        float aoFloor = outdoor > 0.5 ? 0.34 : 0.26;',
  '        col *= mix(mix(aoFloor, 1.0, aoData.r), 1.0, emissiveKeep);',
  '        if(outdoor > 0.5 && sunPower > 0.05){',
  '          col *= mix(mix(0.60, 1.0, aoData.g), 1.0, clamp(luma * 0.28, 0.0, 0.70));',
  '        }else if(outdoor <= 0.5){',
  '          col *= mix(0.68, 1.0, aoData.g);',
  '        }',
  '      }',
  '      if(ssrPower > 0.01){',
  '        vec4 ssr = textureLod(tSSR, u00, 0.0) * bw00',
  '          + textureLod(tSSR, u10, 0.0) * bw10',
  '          + textureLod(tSSR, u01, 0.0) * bw01',
  '          + textureLod(tSSR, u11, 0.0) * bw11;',
  '        float blendA = clamp(ssr.a * ssrPower, 0.0, 0.72);',
  '        col = col * (1.0 - blendA) + ssr.rgb * ssrPower;',
  '      }',
  '    }',
  '  }',
  '  if(outdoor > 0.5 && sunScreen.z > 0.01 && sunScreen.w > 0.01){',
  '    vec2 sc = sunScreen.xy;',
  '    float sd = length((vUv - sc) * vec2(aspect, 1.0));',
  '    if(sd < 1.35 && sc.x > -0.15 && sc.x < 1.15 && sc.y > -0.15 && sc.y < 1.15){',
  '      float skyVis = step(0.9998, texture2D(tDepth, clamp(sc, vec2(0.002), vec2(0.998))).r);',
  '      skyVis += step(0.9998, texture2D(tDepth, clamp(sc + vec2( 0.012,  0.0), vec2(0.002), vec2(0.998))).r);',
  '      skyVis += step(0.9998, texture2D(tDepth, clamp(sc + vec2(-0.012,  0.0), vec2(0.002), vec2(0.998))).r);',
  '      skyVis += step(0.9998, texture2D(tDepth, clamp(sc + vec2( 0.0,  0.016), vec2(0.002), vec2(0.998))).r);',
  '      skyVis += step(0.9998, texture2D(tDepth, clamp(sc + vec2( 0.0, -0.016), vec2(0.002), vec2(0.998))).r);',
  '      skyVis *= 0.2;',
  '      if(skyVis > 0.01){',
  '        vec3 sunGlare = mix(vec3(1.0, 0.86, 0.62), vec3(1.15, 0.52, 0.20), amber);',
  '        col += sunGlare * skyVis * sunScreen.z * sunScreen.w * (exp(-sd * 3.8) * 0.13 + exp(-sd * 16.0) * 0.22);',
  '      }',
  '    }',
  '  }',
  '  if(shaftPower > 0.01){',
  '    vec2 o = shaftTexel * 0.5;',
  '    vec3 shaft = (',
  '      texture2D(tShaft, vUv + vec2(-o.x, -o.y)).rgb +',
  '      texture2D(tShaft, vUv + vec2( o.x, -o.y)).rgb +',
  '      texture2D(tShaft, vUv + vec2(-o.x,  o.y)).rgb +',
  '      texture2D(tShaft, vUv + vec2( o.x,  o.y)).rgb',
  '    ) * 0.25;',
  '    col += shaft * (0.20 * daylight + 0.36 * amber) * shaftPower;',
  '  }',
  '  vec3 bloom = texture2D(tBloom, vUv).rgb;',
  '  float bloomGain = outdoor > 0.5 ? (mix(0.30, 0.15, daylight) + amber * 0.09) : 0.20;',
  '  col += bloom * bloomGain;',
  '  float mxC = max(col.r, max(col.g, col.b)), mnC = min(col.r, min(col.g, col.b));',
  '  float sat = mxC > 1e-4 ? (mxC - mnC) / mxC : 0.0;',
  '  float lumaC = dot(col, vec3(0.2126, 0.7152, 0.0722));',
  '  col = mix(vec3(lumaC), col, .982 - .048*sat*sat);',
  '  if(outdoor > 0.5){',
  '    col *= mix(vec3(0.95, 0.98, 1.05), vec3(1.0), mix(1.0, smoothstep(0.01, 0.20, lumaC), 1.0 - daylight));',
  '    col *= 1.0 + vec3(0.035, 0.012, -0.022) * amber * smoothstep(0.22, 0.90, lumaC);',
  '  }',
  '  vec2 vig = vUv * 2.0 - 1.0;',
  '  col *= 1.0 - 0.032 * dot(vig, vig);',
  '  col+=vec3(.002,.003,.0045)*daylight*(1.-smoothstep(.0,.14,lumaC));',
  '  vec3 srgb = linearToSRGB(neutralToneMap(max(col, vec3(0.0)), exposure));',
  '  float outLuma = dot(srgb, vec3(0.299, 0.587, 0.114));',
  '  gl_FragColor = vec4(srgb, outLuma);',
  '}',
].join('\n');

const fxaaFrag = [
  'uniform sampler2D tDiffuse; uniform vec2 texelSize;',
  'varying vec2 vUv;',
  IGN_GLSL,
  'void main(){',
  '  vec4 cM = texture2D(tDiffuse, vUv);',
  '  vec3 rgbM = cM.rgb;',
  '  float lumaM = cM.a;',
  '  float lumaN = texture2D(tDiffuse, vUv + vec2(0.0,  texelSize.y)).a;',
  '  float lumaS = texture2D(tDiffuse, vUv + vec2(0.0, -texelSize.y)).a;',
  '  float lumaW = texture2D(tDiffuse, vUv + vec2(-texelSize.x, 0.0)).a;',
  '  float lumaE = texture2D(tDiffuse, vUv + vec2( texelSize.x, 0.0)).a;',
  '  float lumaMin = min(lumaM, min(min(lumaN, lumaS), min(lumaW, lumaE)));',
  '  float lumaMax = max(lumaM, max(max(lumaN, lumaS), max(lumaW, lumaE)));',
  '  float lumaRange = lumaMax - lumaMin;',
  '  if(lumaRange < max(0.0312, lumaMax * 0.125)){',
  '    vec3 dithered = rgbM + (ignNoise(gl_FragCoord.xy) - 0.5) / 255.0;',
  '    gl_FragColor = vec4(clamp(dithered, 0.0, 1.0), 1.0);',
  '    return;',
  '  }',
  '  float lumaNW = texture2D(tDiffuse, vUv + vec2(-texelSize.x,  texelSize.y)).a;',
  '  float lumaNE = texture2D(tDiffuse, vUv + vec2( texelSize.x,  texelSize.y)).a;',
  '  float lumaSW = texture2D(tDiffuse, vUv + vec2(-texelSize.x, -texelSize.y)).a;',
  '  float lumaSE = texture2D(tDiffuse, vUv + vec2( texelSize.x, -texelSize.y)).a;',
  '  float lumaDownUp = lumaN + lumaS;',
  '  float lumaLeftRight = lumaW + lumaE;',
  '  float lumaLeftCorners = lumaNW + lumaSW;',
  '  float lumaRightCorners = lumaNE + lumaSE;',
  '  float lumaUpCorners = lumaNW + lumaNE;',
  '  float lumaDownCorners = lumaSW + lumaSE;',
  '  float edgeHorz = abs(-2.0 * lumaW + lumaLeftCorners) + abs(-2.0 * lumaM + lumaDownUp) * 2.0 + abs(-2.0 * lumaE + lumaRightCorners);',
  '  float edgeVert = abs(-2.0 * lumaN + lumaUpCorners) + abs(-2.0 * lumaM + lumaLeftRight) * 2.0 + abs(-2.0 * lumaS + lumaDownCorners);',
  '  bool isHorizontal = (edgeHorz >= edgeVert);',
  '  float luma1 = isHorizontal ? lumaS : lumaW;',
  '  float luma2 = isHorizontal ? lumaN : lumaE;',
  '  float gradient1 = luma1 - lumaM;',
  '  float gradient2 = luma2 - lumaM;',
  '  bool is1Steepest = abs(gradient1) >= abs(gradient2);',
  '  float gradientScaled = 0.25 * max(abs(gradient1), abs(gradient2));',
  '  float stepLength = isHorizontal ? texelSize.y : texelSize.x;',
  '  float lumaLocalAverage = 0.0;',
  '  if(is1Steepest){',
  '    stepLength = -stepLength;',
  '    lumaLocalAverage = 0.5 * (luma1 + lumaM);',
  '  }else{',
  '    lumaLocalAverage = 0.5 * (luma2 + lumaM);',
  '  }',
  '  vec2 currentUv = vUv;',
  '  if(isHorizontal) currentUv.y += stepLength * 0.5;',
  '  else currentUv.x += stepLength * 0.5;',
  '  vec2 offset = isHorizontal ? vec2(texelSize.x, 0.0) : vec2(0.0, texelSize.y);',
  '  vec2 uv1 = currentUv - offset;',
  '  vec2 uv2 = currentUv + offset;',
  '  float lumaEnd1 = textureLod(tDiffuse, uv1, 0.0).a - lumaLocalAverage;',
  '  float lumaEnd2 = textureLod(tDiffuse, uv2, 0.0).a - lumaLocalAverage;',
  '  bool reached1 = abs(lumaEnd1) >= gradientScaled;',
  '  bool reached2 = abs(lumaEnd2) >= gradientScaled;',
  '  bool reachedBoth = reached1 && reached2;',
  '  if(!reached1) uv1 -= offset;',
  '  if(!reached2) uv2 += offset;',
  '  if(!reachedBoth){',
  '    for(int i = 2; i < 8; i++){',
  '      float stepQ = i < 4 ? 1.5 : (i < 6 ? 2.0 : 4.0);',
  '      if(!reached1){',
  '        lumaEnd1 = textureLod(tDiffuse, uv1, 0.0).a - lumaLocalAverage;',
  '        reached1 = abs(lumaEnd1) >= gradientScaled;',
  '        if(!reached1) uv1 -= offset * stepQ;',
  '      }',
  '      if(!reached2){',
  '        lumaEnd2 = textureLod(tDiffuse, uv2, 0.0).a - lumaLocalAverage;',
  '        reached2 = abs(lumaEnd2) >= gradientScaled;',
  '        if(!reached2) uv2 += offset * stepQ;',
  '      }',
  '      if(reached1 && reached2) break;',
  '    }',
  '  }',
  '  float dist1 = isHorizontal ? (vUv.x - uv1.x) : (vUv.y - uv1.y);',
  '  float dist2 = isHorizontal ? (uv2.x - vUv.x) : (uv2.y - vUv.y);',
  '  bool isDir1 = dist1 < dist2;',
  '  float distMin = min(dist1, dist2);',
  '  float edgeLen = dist1 + dist2;',
  '  float pixelOffset = -distMin / max(edgeLen, 1e-6) + 0.5;',
  '  bool isLumaCenterSmaller = lumaM < lumaLocalAverage;',
  '  bool correctVariation = ((isDir1 ? lumaEnd1 : lumaEnd2) < 0.0) != isLumaCenterSmaller;',
  '  float finalOffset = correctVariation ? pixelOffset : 0.0;',
  '  float lumaAvg = (1.0 / 12.0) * (2.0 * (lumaDownUp + lumaLeftRight) + lumaLeftCorners + lumaRightCorners);',
  '  float subpixOffset1 = clamp(abs(lumaAvg - lumaM) / lumaRange, 0.0, 1.0);',
  '  float subpixOffset2 = (-2.0 * subpixOffset1 + 3.0) * subpixOffset1 * subpixOffset1;',
  '  float subpixOffsetFinal = subpixOffset2 * subpixOffset2 * 0.65;',
  '  finalOffset = max(finalOffset, subpixOffsetFinal);',
  '  vec2 finalUv = vUv;',
  '  if(isHorizontal) finalUv.y += finalOffset * stepLength;',
  '  else finalUv.x += finalOffset * stepLength;',
  '  vec3 aaCol = texture2D(tDiffuse, clamp(finalUv, vec2(0.0), vec2(1.0))).rgb;',
  '  aaCol += (ignNoise(gl_FragCoord.xy) - 0.5) / 255.0;',
  '  gl_FragColor = vec4(clamp(aaCol, 0.0, 1.0), 1.0);',
  '}',
].join('\n');

function makeFullscreenGeo() {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  return g;
}

function passMat(fragmentShader, uniforms, extra) {
  return new T.ShaderMaterial({
    uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])),
    vertexShader: fullVert, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false, ...extra,
  });
}

// Reproject the last resolved frame into the jittered camera. Alpha holds
// log view distance, so newly revealed surfaces can reject stale colour.
const temporalFrag=`
varying vec2 vUv;
uniform sampler2D currentFrame,history,tDepth;
uniform mat4 previousFromClip;
uniform vec2 pixel;
uniform float historyWeight;
void main(){
  vec3 c=texture2D(currentFrame,vUv).rgb;
  float d=texture2D(tDepth,vUv).r;
  vec4 old=previousFromClip*vec4(vUv*2.-1.,d*2.-1.,1.);
  vec2 uv=old.xy/max(old.w,.00001)*.5+.5;
  float depth=log2(max(1.-d,1e-7));
  if(historyWeight>0. && old.w>0. && all(greaterThan(uv,vec2(0.))) && all(lessThan(uv,vec2(1.)))){
    vec4 prev=texture2D(history,uv);
    float expected=log2(max(.5-.5*old.z/old.w,1e-7));
    vec3 lo=c,hi=c;
    for(int i=0;i<4;i++){
      vec2 axis=i<2?vec2(pixel.x,0.):vec2(0.,pixel.y);
      vec3 s=texture2D(currentFrame,vUv+axis*(i%2==0?1.:-1.)).rgb;
      lo=min(lo,s);hi=max(hi,s);
    }
    float confidence=1.-smoothstep(.035,.22,abs(expected-prev.a));
    confidence*=1.-smoothstep(.1,.45,length(c-prev.rgb));
    c=mix(c,clamp(prev.rgb,lo,hi),historyWeight*confidence);
  }
  gl_FragColor=vec4(c,depth);
}`;
const jitter=[[-.375,.125],[.125,.375],[.375,-.125],[-.125,-.375]];
const TARGET_KEYS = ['history','resolved','sceneTarget', 'aoTargetA', 'aoTargetB', 'shaftTarget', 'ssrTarget', 'ldrTarget'];
const RT_BASE = {
  minFilter: T.LinearFilter, magFilter: T.LinearFilter,
  wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping,
  depthBuffer: false, stencilBuffer: false,
};
const makeRT = (w, h, type, extra) => new T.WebGLRenderTarget(w, h, { ...RT_BASE, type, ...extra });

export class PostFX {
  constructor(renderer, mat) {
    this.renderer = renderer;
    this.mat = mat;
    const gl = renderer.getContext();
    this.supported = !!(
      renderer.capabilities?.isWebGL2 &&
      (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
    );
    // Full-res FXAA 3.11 runs after tonemapping; avoid stacking 4x MSAA HDR
    // and multisampled 32-bit float depth resolve on top of it.
    this.maxSamples = 0;
    this.enabled = false; this.w = 0; this.h = 0;
    for (const k of TARGET_KEYS) this[k] = null;
    this.bloomTargets = [];

    this._size = new T.Vector2();
    this._invProj = new T.Matrix4(); this._invView = new T.Matrix4(); this._viewMat = new T.Matrix4();
    this._sunViewDir = new T.Vector3(); this._sunWorldPos = new T.Vector3();

    this._cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._scene = new T.Scene();
    this._geo = makeFullscreenGeo();

    this.aoMat = passMat(aoFrag, {
      tDepth: null, invProj: this._invProj, proj: new T.Matrix4(),
      fine:0, tScene:null, sunViewDir: this._sunViewDir, depthTexel: new T.Vector2(), outdoor: 1, sunPower: 1,
    });
    this.blurMat = passMat(blurFrag, { tInput: null, tDepth: null, stepUV: new T.Vector2(), invProj: this._invProj });
    this.bloomPrefilterMat = passMat(bloomPrefilterFrag, { tDiffuse: null, texelSize: new T.Vector2(), threshold: 1.05 });
    this.bloomDownMat = passMat(bloomDownFrag, { tDiffuse: null, texelSize: new T.Vector2() });
    this.bloomUpMat = passMat(bloomUpFrag, { tDiffuse: null, texelSize: new T.Vector2() }, { transparent: true, blending: T.AdditiveBlending });
    this.shaftMat = passMat(shaftFrag, { invProj:this._invProj,invView:this._invView,mist:.004,tDepth: null, sunScreen: new T.Vector4(), aspect: 1.6, daylight: 1, amber: 0 });
    this.ssrMat = passMat(ssrFrag, {
      tScene: null, tDepth: null, invProj: this._invProj, proj: new T.Matrix4(),
      invView: this._invView, viewMat: this._viewMat, depthTexel: new T.Vector2(),
      outdoor: 1, wetness: 0, rain: 0, gameTime: 0,
    });
    this.compositeMat = passMat(compositeFrag, {
      useAO:1, tScene: null, tAO: null, tBloom: null, tShaft: null, tSSR: null, tDepth: null,
      invProj: this._invProj, sceneTexel: new T.Vector2(), shaftTexel: new T.Vector2(), ssrTexel: new T.Vector2(),
      sunScreen: new T.Vector4(), aspect: 1.6, outdoor: 1, daylight: 1, amber: 0,
      sunPower: 1, shaftPower: 0, ssrPower: 0, exposure: 1.02,
    });
    this.fxaaMat = passMat(fxaaFrag, { tDiffuse: null, texelSize: new T.Vector2() });
    this.presentMat=passMat('uniform sampler2D frame; varying vec2 vUv; void main(){gl_FragColor=vec4(texture2D(frame,vUv).rgb,1.);}',{frame:null});
    this.temporalMat=passMat(temporalFrag,{currentFrame:null,history:null,tDepth:null,
      pixel:new T.Vector2(),previousFromClip:new T.Matrix4(),historyWeight:0});
    this.previousVP=new T.Matrix4();
    this.smoothing=1;this.occlusion=1;this.reflections=true;
    this._mats = [this.presentMat,this.temporalMat,this.aoMat, this.blurMat, this.bloomPrefilterMat, this.bloomDownMat, this.bloomUpMat, this.shaftMat, this.ssrMat, this.compositeMat, this.fxaaMat];

    this._quad = new T.Mesh(this._geo, this.compositeMat);
    this._quad.frustumCulled = false;
    this._scene.add(this._quad);
  }

  configure(s){
    if(this.occlusion!==s.occlusion||this.smoothing!==s.smoothing)this.disposeTargets();
    this.occlusion=s.occlusion;this.smoothing=s.smoothing;this.reflections=s.reflections;
  }

  setEnabled(flag) {
    if(!flag&&this.enabled)this.disposeTargets();
    this.enabled = !!(flag && this.supported);
  }

  disposeTargets() {
    this.previousScene=null;this.phase=0;
    this.sceneTarget?.depthTexture?.dispose();
    for (const k of TARGET_KEYS) { this[k]?.dispose(); this[k] = null; }
    for (const rt of this.bloomTargets) rt.dispose();
    this.bloomTargets.length = 0;
    this.w = 0; this.h = 0;
  }

  reset() {
    this.disposeTargets();
  }

  ensureOutput(width,height){
    const scale=this.inputScale||1;
    this.ensureTargets(Math.max(1,Math.floor(width*scale)),Math.max(1,Math.floor(height*scale)),width,height);
  }

  ensureTargets(w,h,width=w,height=h){
    if(w===this.w&&h===this.h&&this.sceneTarget&&width===this.outW&&height===this.outH)return;
    this.outW=width;this.outH=height;
    this.disposeTargets();
    this.w = w; this.h = h;

    this.sceneTarget = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType, samples: this.maxSamples, depthBuffer: true, stencilBuffer: false,
      depthTexture: new T.DepthTexture(w, h, T.FloatType),
      ...(this.maxSamples > 0 ? { resolveDepthBuffer: true, storeMultisampledDepthBuffer: true } : {}),
      minFilter: T.LinearFilter, magFilter: T.LinearFilter,
    });

    const scale=this.occlusion===2?Math.min(.75,1920/Math.max(w,h)):.5;
    const aoW=Math.max(1,Math.floor(w*scale)),aoH=Math.max(1,Math.floor(h*scale));
    if(this.smoothing===2){
      this.history=makeRT(width,height,T.HalfFloatType);
      this.resolved=makeRT(width,height,T.HalfFloatType);
    }
    const rgba = { format: T.RGBAFormat };
    this.aoTargetA = makeRT(aoW, aoH, T.UnsignedByteType, rgba);
    this.aoTargetB = makeRT(aoW, aoH, T.UnsignedByteType, rgba);
    this.shaftTarget = makeRT(Math.max(1, w >> 2), Math.max(1, h >> 2), T.HalfFloatType);
    this.ssrTarget = makeRT(aoW, aoH, T.HalfFloatType);
    this.ldrTarget = makeRT(w, h, T.UnsignedByteType, rgba);

    for (let i = 0, bw = w, bh = h; i < 5; i++) {
      bw = Math.max(1, bw >> 1); bh = Math.max(1, bh >> 1);
      this.bloomTargets.push(makeRT(bw, bh, T.HalfFloatType));
    }
  }

  pass(material, target, clear = true) {
    this._quad.material = material;
    this.renderer.autoClear = clear;
    this.renderer.setRenderTarget(target);
    this.renderer.render(this._scene, this._cam);
  }

  render(scene, camera, env) {
    const r = this.renderer;
    if (!this.enabled || !this.supported) {
      r.setRenderTarget(null);
      r.render(scene, camera);
      return;
    }

    r.getDrawingBufferSize(this._size);
    if (this._size.x < 1 || this._size.y < 1) {
      r.setRenderTarget(null);
      r.render(scene, camera);
      return;
    }

    this.ensureOutput(this._size.x,this._size.y);
    const {w,h}=this;

    const outdoor = env?.outdoor ? 1 : 0;
    const daylight = env?.daylight ?? 1;
    const amber = env?.amber ?? 0;
    const sunDir = env?.sunDirection;
    const lightDir = env?.lightDirection || sunDir;
    const cloudCover = env?.weather?.cloudCover ?? 0;
    const wetness = env?.weather?.wetness ?? 0;
    const rain = env?.weather?.rain ?? 0;
    const gameTime = env?.gameTime ?? 0;
    const sunY = sunDir ? sunDir.y : 0.6;
    const elevFactor = Math.max(0, Math.min(1, (sunY + 0.04) / 0.12));
    const sunPower = outdoor && daylight > 0.02 ? daylight * elevFactor * (1 - cloudCover * 0.85) : 0;

    const proj=camera.projectionMatrix,px=proj.elements[8],py=proj.elements[9];
    const temporal=this.smoothing===2&&camera.isPerspectiveCamera;
    if(temporal){
      const offset=jitter[this.phase++%jitter.length];
      proj.elements[8]+=2*offset[0]/w;proj.elements[9]+=2*offset[1]/h;
      camera.projectionMatrixInverse.copy(proj).invert();
    }
    this._invProj.copy(camera.projectionMatrixInverse);
    this._invView.copy(camera.matrixWorld);
    this._viewMat.copy(camera.matrixWorldInverse);
    if (!outdoor) {
      this._sunViewDir.set(0, 1, 0).transformDirection(camera.matrixWorldInverse).normalize();
    } else if (lightDir) {
      this._sunViewDir.copy(lightDir).transformDirection(camera.matrixWorldInverse).normalize();
    } else {
      this._sunViewDir.set(0, 0.7, 0.7).normalize();
    }

    const prevAutoReset = r.info.autoReset;
    const prevAutoClear = r.autoClear;
    const prevShadow = r.shadowMap.enabled;
    r.info.autoReset = false;
    r.info.reset();

    try {
      // 1. Main linear HDR scene render (32-bit float depth texture for SSAO/SSR)
      r.autoClear = true;
      r.setRenderTarget(this.sceneTarget);
      r.render(scene, camera);
      // Skip shadow-map entry across the fullscreen post-processing quad passes.
      r.shadowMap.enabled = false;

      // 2. Half-res SSAO + screen-space sun contact shadows
      if(this.occlusion){
        const aoU = this.aoMat.uniforms;
        aoU.tDepth.value = this.sceneTarget.depthTexture;
        aoU.fine.value=this.occlusion===2?1:0;
        aoU.tScene.value=this.sceneTarget.texture;
        aoU.proj.value.copy(camera.projectionMatrix);
        aoU.depthTexel.value.set(1 / w, 1 / h);
        aoU.outdoor.value = outdoor;
        aoU.sunPower.value = sunPower;
        this.pass(this.aoMat, this.aoTargetA, true);

        // 3. Depth-aware separable bilateral blur (H then V)
        const aoW = this.aoTargetA.width;
        const aoH = this.aoTargetA.height;
        const blurU = this.blurMat.uniforms;
        blurU.tDepth.value = this.sceneTarget.depthTexture;
        blurU.tInput.value = this.aoTargetA.texture;
        blurU.stepUV.value.set(1 / aoW, 0);
        this.pass(this.blurMat, this.aoTargetB, true);

        blurU.tInput.value = this.aoTargetB.texture;
        blurU.stepUV.value.set(0, 1 / aoH);
        this.pass(this.blurMat, this.aoTargetA, true);

      }
      // 4. 5-level Dual-Filter HDR Bloom (Karis prefilter -> downsample -> additive tent upsample)
      const preU = this.bloomPrefilterMat.uniforms;
      preU.tDiffuse.value = this.sceneTarget.texture;
      preU.texelSize.value.set(1 / w, 1 / h);
      preU.threshold.value = outdoor ? (0.88 + 0.27 * daylight) : 0.95;
      this.pass(this.bloomPrefilterMat, this.bloomTargets[0], true);

      const downU = this.bloomDownMat.uniforms;
      for (let i = 0; i < 4; i++) {
        const src = this.bloomTargets[i];
        const dst = this.bloomTargets[i + 1];
        downU.tDiffuse.value = src.texture;
        downU.texelSize.value.set(1 / src.width, 1 / src.height);
        this.pass(this.bloomDownMat, dst, true);
      }

      const upU = this.bloomUpMat.uniforms;
      for (let i = 4; i > 0; i--) {
        const src = this.bloomTargets[i];
        const dst = this.bloomTargets[i - 1];
        upU.tDiffuse.value = src.texture;
        upU.texelSize.value.set(1 / src.width, 1 / src.height);
        this.pass(this.bloomUpMat, dst, false);
      }

      // 5. Compute sun screen position + optional quarter-res volumetric sun shafts
      const compU = this.compositeMat.uniforms;
      let shaftActive = false;
      if (outdoor && sunDir && elevFactor > 0.01) {
        this._sunViewDir.copy(sunDir).transformDirection(camera.matrixWorldInverse).normalize();
        const frontW = Math.max(0, Math.min(1, (-this._sunViewDir.z - 0.01) / 0.28));
        if (frontW > 0.01) {
          this._sunWorldPos.copy(camera.position).addScaledVector(sunDir, 4000).project(camera);
          compU.sunScreen.value.set(
            this._sunWorldPos.x * 0.5 + 0.5,
            this._sunWorldPos.y * 0.5 + 0.5,
            frontW,
            elevFactor
          );
          if (daylight > 0.02 && cloudCover < 0.88) {
            const shU = this.shaftMat.uniforms;
            shU.tDepth.value = this.sceneTarget.depthTexture;
            shU.sunScreen.value.copy(compU.sunScreen.value);
            shU.aspect.value = w / h;
            shU.daylight.value = daylight;
            shU.amber.value = amber;
            shU.mist.value=.004+.003*amber+.006*wetness;
            this.pass(this.shaftMat, this.shaftTarget, true);
            shaftActive = true;
          }
        } else {
          compU.sunScreen.value.set(0, 0, 0, 0);
        }
      } else {
        compU.sunScreen.value.set(0, 0, 0, 0);
      }

      // 5b. Half-res screen-space reflections (wet streets outdoors, floors indoors)
      let ssrActive = false;
      if (this.reflections && ((outdoor && wetness > 0.04) || !outdoor)) {
        const ssrU = this.ssrMat.uniforms;
        ssrU.tScene.value = this.sceneTarget.texture;
        ssrU.tDepth.value = this.sceneTarget.depthTexture;
        ssrU.proj.value.copy(camera.projectionMatrix);
        ssrU.depthTexel.value.set(1 / w, 1 / h);
        ssrU.outdoor.value = outdoor;
        ssrU.wetness.value = wetness;
        ssrU.rain.value = rain;
        ssrU.gameTime.value = gameTime;
        this.pass(this.ssrMat, this.ssrTarget, true);
        ssrActive = true;
      }

      // 6. Composite (CAS sharpen + AO/contact shadows + SSR + sun glare + shafts + bloom + NeutralToneMapping)
      compU.tScene.value = this.sceneTarget.texture;
      compU.useAO.value=this.occlusion;
      compU.tAO.value = this.aoTargetA.texture;
      compU.tBloom.value = this.bloomTargets[0].texture;
      compU.tShaft.value = this.shaftTarget.texture;
      compU.tSSR.value = this.ssrTarget.texture;
      compU.tDepth.value = this.sceneTarget.depthTexture;
      compU.sceneTexel.value.set(1 / w, 1 / h);
      compU.shaftTexel.value.set(1 / this.shaftTarget.width, 1 / this.shaftTarget.height);
      compU.ssrTexel.value.set(1 / this.ssrTarget.width, 1 / this.ssrTarget.height);
      compU.aspect.value = w / h;
      compU.outdoor.value = outdoor;
      compU.daylight.value = daylight;
      compU.amber.value = amber;
      compU.sunPower.value = sunPower;
      compU.shaftPower.value = shaftActive ? (1 - cloudCover * 0.85) : 0;
      compU.ssrPower.value = ssrActive ? 1 : 0;
      compU.exposure.value = r.toneMappingExposure ?? 1.02;

      this.pass(this.compositeMat, this.smoothing?this.ldrTarget:null, true);
      if(!this.smoothing)return;
      if(temporal){
        const u=this.temporalMat.uniforms;
        u.currentFrame.value=this.ldrTarget.texture;
        u.history.value=this.previousScene?this.history.texture:this.ldrTarget.texture;
        u.tDepth.value=this.sceneTarget.depthTexture;
        u.pixel.value.set(1/w,1/h);
        u.previousFromClip.value.copy(this.previousVP).multiply(camera.matrixWorld).multiply(this._invProj);
        u.historyWeight.value=this.previousScene===scene&&this.previousCamera===camera ? .78 : 0;
        this.pass(this.temporalMat,this.resolved,true);
        this.previousVP.multiplyMatrices(proj,camera.matrixWorldInverse);
        this.previousScene=scene;this.previousCamera=camera;
        [this.history,this.resolved]=[this.resolved,this.history];
        this.presentMat.uniforms.frame.value=this.history.texture;
        this.pass(this.presentMat,null,true);
        return;
      }

      // 7. Post-tonemap FXAA 3.11 Quality + 8-bit IGN dither
      const fxU = this.fxaaMat.uniforms;
      fxU.tDiffuse.value = this.ldrTarget.texture;
      fxU.texelSize.value.set(1 / w, 1 / h);
      this.pass(this.fxaaMat, null, true);
    } finally {
      if(temporal){
        proj.elements[8]=px;proj.elements[9]=py;
        camera.projectionMatrixInverse.copy(proj).invert();
      }
      r.shadowMap.enabled = prevShadow;
      r.autoClear = prevAutoClear;
      r.info.autoReset = prevAutoReset;
    }
  }

  dispose() {
    this.disposeTargets();
    for (const m of this._mats) m.dispose();
    this._geo.dispose();
  }
}
