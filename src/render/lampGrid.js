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
