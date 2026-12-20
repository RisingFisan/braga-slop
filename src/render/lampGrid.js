import * as T from 'three';

// Each 16 m cell lists the lamps in it and its eight neighbours. A lamp
// reaches 15 m, so a surface needs only its own list. Distant cells can
// share a slot: the shader still checks the exact world-space distance.
const span=16,size=32,slots=size*size;
export const lampGridGLSL=(cellSize=span)=>`
uniform highp sampler2D lampGrid;
ivec2 lampsNear(vec2 world){
  ivec2 cell=ivec2(floor(world/${cellSize}.0)) & ${size-1};
  return ivec2(texelFetch(lampGrid,cell,0).xy);
}
vec4 lampData(int i){
  return texelFetch(lampGrid,ivec2(i%${size},i/${size}),0);
}
vec3 lampAt(int i){return lampData(i).xyz;}
`;
export const LAMP_GRID_GLSL=lampGridGLSL();

// One texture holds the cell ranges, one position per halo, then the
// contiguous position lists for shading the street, buildings and vehicles.
export function updateLampGrid(grid,lights,cellSize=span){
  const cells=new Array(slots);
  for(const light of lights){
    const x=Math.floor(light[0]/cellSize),z=Math.floor(light[2]/cellSize);
    for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
      const key=(i&(size-1))+(j&(size-1))*size;
      (cells[key]??=[]).push(light);
    }
  }
  const rows=Math.ceil((slots+10*lights.length)/size);
  if(!grid.value||grid.value.image.height<rows){
    grid.value?.dispose();
    const height=T.MathUtils.ceilPowerOfTwo(rows);
    grid.value=new T.DataTexture(new Float32Array(size*height*4),size,height,T.RGBAFormat,T.FloatType);
  }
  const data=grid.value.image.data;
  data.fill(0,0,slots*4);
  let next=slots;
  for(const light of lights)data.set(light,4*next++);
  cells.forEach((list,key)=>{
    data[key*4]=next;
    for(const light of list)data.set(light,4*next++);
    data[key*4+1]=next;
  });
  grid.value.needsUpdate=true;
}

// Draw all the camera-facing glows in one call, with the original sprite
// dimensions and depth test even when the camera is close to a lantern.
export function lampHalos(grid,texture){
  const geo=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(4.55,4.55));
  geo.instanceCount=0;
  const mat=new T.MeshBasicMaterial({map:texture,color:0xffce86,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  mat.customProgramCacheKey=()=>'lamp-halos-v1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.lampGrid=grid;
    shader.vertexShader=LAMP_GRID_GLSL+shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*vec4(lampAt(${slots}+gl_InstanceID),1.);
      mvPosition.xy+=position.xy;
      gl_Position=projectionMatrix*mvPosition;
    `);
  };
  const mesh=new T.Mesh(geo,mat);
  mesh.frustumCulled=false;
  return mesh;
}

// Shared by scenery, vehicles and dressed pedestrians.
export const outdoorLights=slim=>[
  'if(outdoor > .5){',
    'if(daylight < .998){',
      'vec3 lampDiff = vec3(0.0);',
      ...(!slim ? ['vec3 lampSpecAcc = vec3(0.0); float specP = mix(12.0, 96.0, 1.0 - matRoughAA), doSpec = step(0.12, matSpec);'] : []),
      'ivec2 lamps = lampsNear(vSurfacePosition.xz);',
      'for(int j=lamps.x;j<lamps.y;j++){',
        'vec3 toL = lampAt(j) - vSurfacePosition; float d2 = dot(toL, toL);',
        'if(d2 < 225.0){',
          'vec3 lDir = toL * inversesqrt(max(d2, 0.05));',
          'float down = mix(0.18, 1.0, smoothstep(-0.30, 0.38, lDir.y));',
          'float ndl = max(0.0, dot(worldN, lDir) * 0.72 + 0.28);',
          'lampDiff += diffuseColor.rgb * ndl * (1.0 - smoothstep(49.0, 225.0, d2)) * 46.0 / (d2 + 28.0) * down;',
          ...(!slim ? ['if(doSpec > 0.5) lampSpecAcc += vec3(pow(max(0.0, dot(worldN, normalize(lDir + worldV))), specP) * 2.6 / (d2 + 4.0) * down);'] : []),
        '}',
      '}',
      'reflectedLight.directDiffuse += lampDiff * vec3(1.0, 0.76, 0.48) * (1.0 - daylight);',
      ...(!slim ? ['reflectedLight.directDiffuse += lampSpecAcc * matSpec * vec3(1.0, 0.68, 0.32) * (1.0 - daylight) * (1.0 + weather.y * 0.85);'] : []),
    '}',
    ...(!slim ? [
      'if(headlights.w < 0.0){',
        'vec3 ray = vSurfacePosition - headlights.xyz; float drop = -ray.y;',
        'if(drop > 0.0 && drop < 118.0){',
          'float q = length(ray.xz - travelDir.xz * (.59 + drop * .334)) / (1.11 + .244 * drop);',
          'float edge = (1.0 - smoothstep(.38, 1.0, q)) * (1.0 - smoothstep(19.0, 118.0, drop));',
          'reflectedLight.directDiffuse -= headlights.w * edge * (diffuseColor.rgb + .074) * vec3(.854, .915, 1.0);',
        '}',
      '}else ',
    ] : []),
    'if(headlights.w > 0.0){',
      'vec3 ray = vSurfacePosition - headlights.xyz;',
      'float f = dot(ray.xz, travelDir.xz), u = abs(dot(ray.xz, vec2(-travelDir.z, travelDir.x)));',
      'float heightAbove = ray.y - f * travelDir.y;',
      'if(f > 0.0 && f < 40.0 && u < 13.0){',
        'float side = abs(u - .62 - f * .063) / (.53 + .257 * f), vertical = abs(heightAbove + f * .092) / (.83 + .151 * f);',
        'float lit = (1.0 - smoothstep(.24, 1.0, side)) * (1.0 - smoothstep(.51, 1.22, vertical));',
        'float falloff = smoothstep(.01, .324, f) * (1.0 - smoothstep(8.0, 40.0, f));',
        'reflectedLight.directDiffuse += vec3(1.0, .915, .66) * lit * falloff * headlights.w * (diffuseColor.rgb + .015);',
      ...(!slim ? [
        '}else if(f < -4.1 && f > -7.9 && u < 2.1){',
          'reflectedLight.directDiffuse.r += .084 * (1.0 - daylight) * (1.0 - smoothstep(.06, 1.79, abs(u - .61))) * (1.0 - smoothstep(4.4, 7.9, -f));',
      ] : []),
      '}',
    '}',
  '}',
].join('\n');
