import * as T from 'three';

const fullVert = [
  'varying vec2 vUv;',
  'void main(){',
  '  vUv = uv;',
  '  gl_Position = vec4(position.xy, 0.0, 1.0);',
  '}',
].join('\n');

const aoFrag = [
  'uniform sampler2D tDepth;',
  'uniform mat4 invProj;',
  'uniform mat4 proj;',
  'uniform vec3 sunViewDir;',
  'uniform vec2 depthTexel;',
  'uniform float outdoor;',
  'uniform float sunPower;',
  'varying vec2 vUv;',
  'float ignNoise(vec2 p){',
  '  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));',
  '}',
  'vec3 viewPosFromDepth(vec2 uv, float d){',
  '  vec4 clip = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);',
  '  vec4 v = invProj * clip;',
  '  return v.xyz / v.w;',
  '}',
  'void main(){',
  '  float d = texture2D(tDepth, vUv).r;',
  '  if(d >= 0.99995){ gl_FragColor = vec4(1.0); return; }',
  '  vec3 p = viewPosFromDepth(vUv, d);',
  '  float dist = -p.z;',
  '  float dR = texture2D(tDepth, vUv + vec2(depthTexel.x, 0.0)).r;',
  '  float dL = texture2D(tDepth, vUv - vec2(depthTexel.x, 0.0)).r;',
  '  float dU = texture2D(tDepth, vUv + vec2(0.0, depthTexel.y)).r;',
  '  float dD = texture2D(tDepth, vUv - vec2(0.0, depthTexel.y)).r;',
  '  vec3 dx = abs(dR - d) < abs(dL - d)',
  '    ? viewPosFromDepth(vUv + vec2(depthTexel.x, 0.0), dR) - p',
  '    : p - viewPosFromDepth(vUv - vec2(depthTexel.x, 0.0), dL);',
  '  vec3 dy = abs(dU - d) < abs(dD - d)',
  '    ? viewPosFromDepth(vUv + vec2(0.0, depthTexel.y), dU) - p',
  '    : p - viewPosFromDepth(vUv - vec2(0.0, depthTexel.y), dD);',
  '  vec3 n = normalize(cross(dx, dy));',
  '  if(dot(n, -p) < 0.0) n = -n;',
  '  float ign = ignNoise(gl_FragCoord.xy);',
  '  float phi = ign * 6.2831853;',
  '  float ao = 1.0;',
  '  if(dist < 260.0){',
  '    float radius = outdoor > 0.5 ? clamp(dist * 0.032, 0.24, 2.2) : clamp(dist * 0.045, 0.18, 0.72);',
  '    vec2 uvScale = clamp(vec2(proj[0][0], proj[1][1]) * (0.5 * radius / max(dist, 0.1)), depthTexel * 2.5, vec2(0.075));',
  '    float bias = 0.055 + dist * 0.002;',
  '    float occSum = 0.0;',
  '    for(int i = 0; i < 8; i++){',
  '      float fi = (float(i) + 0.5) * 0.125;',
  '      float ang = float(i) * 2.3999632 + phi;',
  '      vec2 suv = clamp(vUv + vec2(cos(ang), sin(ang)) * (0.15 + 0.85 * fi) * uvScale, vec2(0.001), vec2(0.999));',
  '      float sd = texture2D(tDepth, suv).r;',
  '      if(sd < 0.99995){',
  '        vec3 diff = viewPosFromDepth(suv, sd) - p;',
  '        float len = length(diff);',
  '        float occ = max(0.0, dot(n, diff / max(len, 1e-4)) - bias)',
  '          * smoothstep(radius * 1.9, radius * 0.12, len)',
  '          * smoothstep(0.015, 0.06, len);',
  '        occSum += occ;',
  '      }',
  '    }',
  '    float distFade = outdoor > 0.5 ? (1.0 - smoothstep(130.0, 260.0, dist)) : 1.0;',
  '    ao = clamp(1.0 - (occSum * 0.125) * (outdoor > 0.5 ? 1.60 : 1.80) * distFade, 0.15, 1.0);',
  '  }',
  '  float contact = 1.0;',
  '  float sunAlign = dot(n, sunViewDir);',
  '  if(outdoor > 0.5 && sunPower > 0.05 && dist < 88.0 && sunAlign > -0.02){',
  '    vec3 rayPos = p + n * (0.018 + dist * 0.0018);',
  '    float maxLen = clamp(dist * 0.016, 0.18, 0.85);',
  '    float stepLen = maxLen / 6.0;',
  '    float jitter = fract(ign + 0.381966);',
  '    float thickness = max(0.22, dist * 0.016);',
  '    float cShadow = 0.0;',
  '    for(int i = 0; i < 6; i++){',
  '      vec3 sPos = rayPos + sunViewDir * ((float(i) + jitter) * stepLen);',
  '      vec4 sc = proj * vec4(sPos, 1.0);',
  '      vec2 suv = (sc.xy / sc.w) * 0.5 + 0.5;',
  '      if(suv.x > 0.002 && suv.x < 0.998 && suv.y > 0.002 && suv.y < 0.998){',
  '        float sd = texture2D(tDepth, suv).r;',
  '        if(sd < 0.99995){',
  '          vec3 hitPos = viewPosFromDepth(suv, sd);',
  '          float depthDiff = (-sPos.z) - (-hitPos.z);',
  '          if(depthDiff > 0.014 && depthDiff < thickness){',
  '            float edgeFade = smoothstep(0.0, 0.04, min(min(suv.x, 1.0 - suv.x), min(suv.y, 1.0 - suv.y)));',
  '            cShadow = max(cShadow, edgeFade * smoothstep(thickness, thickness * 0.25, depthDiff));',
  '          }',
  '        }',
  '      }',
  '    }',
  '    contact = 1.0 - cShadow * (1.0 - smoothstep(55.0, 88.0, dist)) * sunPower * smoothstep(-0.02, 0.16, sunAlign);',
  '  }',
  '  gl_FragColor = vec4(ao, contact, 0.0, 1.0);',
  '}',
].join('\n');

const blurFrag = [
  'uniform sampler2D tInput;',
  'uniform sampler2D tDepth;',
  'uniform vec2 stepUV;',
  'uniform mat4 invProj;',
  'varying vec2 vUv;',
  'float fastLinZ(vec2 uv, float d){',
  '  vec4 v = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);',
  '  return -v.z / v.w;',
  '}',
  'void main(){',
  '  float d0 = texture2D(tDepth, vUv).r;',
  '  vec2 c0 = texture2D(tInput, vUv).rg;',
  '  if(d0 >= 0.99995){ gl_FragColor = vec4(c0, 0.0, 1.0); return; }',
  '  float z0 = fastLinZ(vUv, d0);',
  '  float wInv = 1.0 / max(0.14, z0 * 0.028);',
  '  vec2 sum = c0 * 0.32;',
  '  float wSum = 0.32;',
  '  float weights[4]; weights[0] = 0.22; weights[1] = 0.22; weights[2] = 0.12; weights[3] = 0.12;',
  '  float offs[4]; offs[0] = -1.0; offs[1] = 1.0; offs[2] = -2.0; offs[3] = 2.0;',
  '  for(int i = 0; i < 4; i++){',
  '    vec2 suv = clamp(vUv + stepUV * offs[i], vec2(0.001), vec2(0.999));',
  '    float ds = texture2D(tDepth, suv).r;',
  '    float zs = fastLinZ(suv, ds);',
  '    float w = weights[i] * (ds >= 0.99995 ? 0.0 : exp(-abs(zs - z0) * wInv));',
  '    sum += texture2D(tInput, suv).rg * w;',
  '    wSum += w;',
  '  }',
  '  gl_FragColor = vec4(sum / max(wSum, 1e-4), 0.0, 1.0);',
  '}',
].join('\n');

const bloomPrefilterFrag = [
  'uniform sampler2D tDiffuse;',
  'uniform vec2 texelSize;',
  'uniform float threshold;',
  'varying vec2 vUv;',
  'float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',
  'vec3 karisSample(vec2 uv){',
  '  vec3 c = max(texture2D(tDiffuse, uv).rgb, vec3(0.0));',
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

const compositeFrag = [
  'uniform sampler2D tScene;',
  'uniform sampler2D tAO;',
  'uniform sampler2D tBloom;',
  'uniform sampler2D tDepth;',
  'uniform vec2 sceneTexel;',
  'uniform vec4 sunScreen;',
  'uniform float aspect;',
  'uniform float outdoor;',
  'uniform float daylight;',
  'uniform float amber;',
  'uniform float sunPower;',
  'varying vec2 vUv;',
  'float ignNoise(vec2 p){',
  '  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));',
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
  '    vec3 w = sqrt(amp) * (-0.082);',
  '    col = clamp((col + (u + d + l + r) * w) / (1.0 + 4.0 * w), mn * 0.92, mx * 1.08);',
  '    vec2 aoData = texture2D(tAO, vUv).rg;',
  '    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));',
  '    float emissiveKeep = clamp(luma * 0.42, 0.0, 0.88);',
  '    float aoFloor = outdoor > 0.5 ? 0.36 : 0.28;',
  '    col *= mix(mix(aoFloor, 1.0, aoData.r), 1.0, emissiveKeep);',
  '    if(outdoor > 0.5 && sunPower > 0.05){',
  '      col *= mix(mix(0.62, 1.0, aoData.g), 1.0, clamp(luma * 0.28, 0.0, 0.70));',
  '    }',
  '  }',
  '  if(outdoor > 0.5 && sunScreen.z > 0.01 && sunScreen.w > 0.01){',
  '    vec2 sc = sunScreen.xy;',
  '    if(sc.x > -0.15 && sc.x < 1.15 && sc.y > -0.15 && sc.y < 1.15){',
  '      float skyVis = step(0.9998, texture2D(tDepth, clamp(sc, vec2(0.002), vec2(0.998))).r);',
  '      skyVis += step(0.9998, texture2D(tDepth, clamp(sc + vec2( 0.012,  0.0), vec2(0.002), vec2(0.998))).r);',
  '      skyVis += step(0.9998, texture2D(tDepth, clamp(sc + vec2(-0.012,  0.0), vec2(0.002), vec2(0.998))).r);',
  '      skyVis += step(0.9998, texture2D(tDepth, clamp(sc + vec2( 0.0,  0.016), vec2(0.002), vec2(0.998))).r);',
  '      skyVis += step(0.9998, texture2D(tDepth, clamp(sc + vec2( 0.0, -0.016), vec2(0.002), vec2(0.998))).r);',
  '      skyVis *= 0.2;',
  '      if(skyVis > 0.01){',
  '        float sd = length((vUv - sc) * vec2(aspect, 1.0));',
  '        vec3 sunGlare = mix(vec3(1.0, 0.86, 0.62), vec3(1.15, 0.52, 0.20), amber);',
  '        col += sunGlare * skyVis * sunScreen.z * sunScreen.w * (exp(-sd * 3.8) * 0.13 + exp(-sd * 16.0) * 0.22);',
  '      }',
  '    }',
  '  }',
  '  vec3 bloom = texture2D(tBloom, vUv).rgb;',
  '  float bloomGain = outdoor > 0.5 ? (mix(0.30, 0.15, daylight) + amber * 0.09) : 0.20;',
  '  col += bloom * bloomGain;',
  '  float mxC = max(col.r, max(col.g, col.b)), mnC = min(col.r, min(col.g, col.b));',
  '  float sat = mxC > 1e-4 ? (mxC - mnC) / mxC : 0.0;',
  '  float lumaC = dot(col, vec3(0.2126, 0.7152, 0.0722));',
  '  col = mix(vec3(lumaC), col, 1.0 + 0.045 * (1.0 - sat * sat));',
  '  vec2 vig = vUv * 2.0 - 1.0;',
  '  col *= 1.0 - 0.065 * dot(vig, vig);',
  '  gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);',
  '  #include <tonemapping_fragment>',
  '  #include <colorspace_fragment>',
  '  gl_FragColor.rgb += (ignNoise(gl_FragCoord.xy) - 0.5) / 255.0;',
  '}',
].join('\n');

function makeFullscreenGeo() {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  return g;
}

export class PostFX {
  constructor(renderer, mat) {
    this.renderer = renderer;
    this.mat = mat;
    const gl = renderer.getContext();
    this.supported = !!(
      renderer.capabilities?.isWebGL2 &&
      (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))
    );
    this.maxSamples = Math.min(4, renderer.capabilities?.maxSamples || 0);
    this.enabled = false;
    this.w = 0;
    this.h = 0;
    this.sceneTarget = null;
    this.aoTargetA = null;
    this.aoTargetB = null;
    this.bloomTargets = [];

    this._size = new T.Vector2();
    this._invProj = new T.Matrix4();
    this._sunViewDir = new T.Vector3();
    this._sunWorldPos = new T.Vector3();

    this._cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this._scene = new T.Scene();
    this._geo = makeFullscreenGeo();

    this.aoMat = new T.ShaderMaterial({
      uniforms: {
        tDepth: { value: null },
        invProj: { value: this._invProj },
        proj: { value: new T.Matrix4() },
        sunViewDir: { value: this._sunViewDir },
        depthTexel: { value: new T.Vector2() },
        outdoor: { value: 1 },
        sunPower: { value: 1 },
      },
      vertexShader: fullVert,
      fragmentShader: aoFrag,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.blurMat = new T.ShaderMaterial({
      uniforms: {
        tInput: { value: null },
        tDepth: { value: null },
        stepUV: { value: new T.Vector2() },
        invProj: { value: this._invProj },
      },
      vertexShader: fullVert,
      fragmentShader: blurFrag,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.bloomPrefilterMat = new T.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        texelSize: { value: new T.Vector2() },
        threshold: { value: 1.05 },
      },
      vertexShader: fullVert,
      fragmentShader: bloomPrefilterFrag,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.bloomDownMat = new T.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        texelSize: { value: new T.Vector2() },
      },
      vertexShader: fullVert,
      fragmentShader: bloomDownFrag,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.bloomUpMat = new T.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        texelSize: { value: new T.Vector2() },
      },
      vertexShader: fullVert,
      fragmentShader: bloomUpFrag,
      transparent: true,
      blending: T.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });

    this.compositeMat = new T.ShaderMaterial({
      uniforms: {
        tScene: { value: null },
        tAO: { value: null },
        tBloom: { value: null },
        tDepth: { value: null },
        sceneTexel: { value: new T.Vector2() },
        sunScreen: { value: new T.Vector4() },
        aspect: { value: 1.6 },
        outdoor: { value: 1 },
        daylight: { value: 1 },
        amber: { value: 0 },
        sunPower: { value: 1 },
      },
      vertexShader: fullVert,
      fragmentShader: compositeFrag,
      depthTest: false,
      depthWrite: false,
      toneMapped: true,
    });

    this._quad = new T.Mesh(this._geo, this.compositeMat);
    this._quad.frustumCulled = false;
    this._scene.add(this._quad);
  }

  setEnabled(flag) {
    this.enabled = !!(flag && this.supported);
  }

  disposeTargets() {
    if (this.sceneTarget) {
      this.sceneTarget.depthTexture?.dispose();
      this.sceneTarget.dispose();
      this.sceneTarget = null;
    }
    if (this.aoTargetA) {
      this.aoTargetA.dispose();
      this.aoTargetA = null;
    }
    if (this.aoTargetB) {
      this.aoTargetB.dispose();
      this.aoTargetB = null;
    }
    for (const rt of this.bloomTargets) rt.dispose();
    this.bloomTargets.length = 0;
    this.w = 0;
    this.h = 0;
  }

  reset() {
    this.disposeTargets();
  }

  ensureTargets(w, h) {
    if (w === this.w && h === this.h && this.sceneTarget) return;
    this.disposeTargets();
    this.w = w;
    this.h = h;

    const depthTex = new T.DepthTexture(w, h, T.FloatType);
    this.sceneTarget = new T.WebGLRenderTarget(w, h, {
      type: T.HalfFloatType,
      samples: this.maxSamples,
      depthBuffer: true,
      stencilBuffer: false,
      depthTexture: depthTex,
      resolveDepthBuffer: true,
      storeMultisampledDepthBuffer: true,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    });

    const aoW = Math.max(1, w >> 1);
    const aoH = Math.max(1, h >> 1);
    const aoOpts = {
      type: T.UnsignedByteType,
      format: T.RGBAFormat,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      wrapS: T.ClampToEdgeWrapping,
      wrapT: T.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };
    this.aoTargetA = new T.WebGLRenderTarget(aoW, aoH, aoOpts);
    this.aoTargetB = new T.WebGLRenderTarget(aoW, aoH, aoOpts);

    let bw = w;
    let bh = h;
    for (let i = 0; i < 5; i++) {
      bw = Math.max(1, bw >> 1);
      bh = Math.max(1, bh >> 1);
      this.bloomTargets.push(new T.WebGLRenderTarget(bw, bh, {
        type: T.HalfFloatType,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
        wrapS: T.ClampToEdgeWrapping,
        wrapT: T.ClampToEdgeWrapping,
        depthBuffer: false,
        stencilBuffer: false,
      }));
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
    const w = this._size.x | 0;
    const h = this._size.y | 0;
    if (w <= 0 || h <= 0) {
      r.setRenderTarget(null);
      r.render(scene, camera);
      return;
    }

    this.ensureTargets(w, h);

    const outdoor = env?.outdoor ? 1 : 0;
    const daylight = env?.daylight ?? 1;
    const amber = env?.amber ?? 0;
    const sunDir = env?.sunDirection;
    const lightDir = env?.lightDirection || sunDir;
    const sunY = sunDir ? sunDir.y : 0.6;
    const elevFactor = Math.max(0, Math.min(1, (sunY + 0.04) / 0.12));
    const sunPower = outdoor && daylight > 0.02 ? daylight * elevFactor : 0;

    this._invProj.copy(camera.projectionMatrixInverse);
    if (lightDir) {
      this._sunViewDir.copy(lightDir).transformDirection(camera.matrixWorldInverse).normalize();
    } else {
      this._sunViewDir.set(0, 0.7, 0.7).normalize();
    }

    const prevAutoReset = r.info.autoReset;
    const prevAutoClear = r.autoClear;
    r.info.autoReset = false;
    r.info.reset();

    try {
      // 1. Main linear HDR scene render (with 4x MSAA + 32-bit float depth resolve)
      r.autoClear = true;
      r.setRenderTarget(this.sceneTarget);
      r.render(scene, camera);

      // 2. Half-res SSAO + screen-space sun contact shadows
      const aoU = this.aoMat.uniforms;
      aoU.tDepth.value = this.sceneTarget.depthTexture;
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

      // 5. Final composite (CAS sharpen + AO/contact shadows + sun glare + bloom + tone map + dither)
      const compU = this.compositeMat.uniforms;
      compU.tScene.value = this.sceneTarget.texture;
      compU.tAO.value = this.aoTargetA.texture;
      compU.tBloom.value = this.bloomTargets[0].texture;
      compU.tDepth.value = this.sceneTarget.depthTexture;
      compU.sceneTexel.value.set(1 / w, 1 / h);
      compU.aspect.value = w / h;
      compU.outdoor.value = outdoor;
      compU.daylight.value = daylight;
      compU.amber.value = amber;
      compU.sunPower.value = sunPower;

      if (outdoor && sunDir && elevFactor > 0.01) {
        this._sunViewDir.copy(sunDir).transformDirection(camera.matrixWorldInverse).normalize();
        const frontW = Math.max(0, Math.min(1, (-this._sunViewDir.z - 0.05) / 0.30));
        if (frontW > 0.01) {
          this._sunWorldPos.copy(camera.position).addScaledVector(sunDir, 4000).project(camera);
          compU.sunScreen.value.set(
            this._sunWorldPos.x * 0.5 + 0.5,
            this._sunWorldPos.y * 0.5 + 0.5,
            frontW,
            elevFactor
          );
        } else {
          compU.sunScreen.value.set(0, 0, 0, 0);
        }
      } else {
        compU.sunScreen.value.set(0, 0, 0, 0);
      }

      this.pass(this.compositeMat, null, true);
    } finally {
      r.autoClear = prevAutoClear;
      r.info.autoReset = prevAutoReset;
    }
  }

  dispose() {
    this.disposeTargets();
    this.aoMat.dispose();
    this.blurMat.dispose();
    this.bloomPrefilterMat.dispose();
    this.bloomDownMat.dispose();
    this.bloomUpMat.dispose();
    this.compositeMat.dispose();
    this._geo.dispose();
  }
}
