import * as T from 'three'
import {bounds} from './district.js'
import {cellSize} from './cells.js'
import {crossingMesh} from './crossing.js'

export interface SkylineTile {
  ground:number[]
  blocks:number[][]
}
type Vertex=[number,number,number]
export function batch(material:T.Material,draw:(face:(tint:number,a:Vertex,b:Vertex,c:Vertex,d:Vertex)=>void)=>void){
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[],color=new T.Color()
  draw((tint,a,b,c,d)=>{
    const n=vertices.length/3
    vertices.push(...a,...b,...c,...d)
    indices.push(n,n+1,n+2,n,n+2,n+3)
    color.setHex(tint)
    for(let i=0;i<4;i++) colors.push(color.r,color.g,color.b)
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return new T.Mesh(geometry,material)
}

// Only the coarse silhouettes are permanent. A detailed tile takes over its
// cell in the same frame as the new collision window, including on return.
export function backdrop(scene:T.Scene,skyline:Record<string,SkylineTile>,grid:number[]){
  const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const crossing=batch(surface,face=>crossingMesh(grid,face))
  crossing.receiveShadow=crossing.castShadow=true
  scene.add(crossing)
  const tiles=new Map<string,T.Mesh>()
  for(const [key,{ground,blocks}] of Object.entries(skyline)){
    const {left,top}=bounds(key)
    const mesh=batch(surface,face=>{
      const n=Math.sqrt(ground.length)-1
      const at=(i:number,j:number):Vertex=>[left+i*cellSize/n,ground[j*(n+1)+i]!,top+j*cellSize/n]
      for(let j=0;j<n;j++) for(let i=0;i<n;i++)
        face(0xbbb799,at(i,j),at(i,j+1),at(i+1,j+1),at(i+1,j))
      for(const block of blocks){
        const h=block[8]!,base=block[9]!,roof=block[10]!
        const corner=(i:number,y:number):Vertex=>[block[i*2]!,y,block[i*2+1]!]
        for(let i=0;i<4;i++){
          const j=(i+1)%4
          face(0xe4cba7,corner(i,base),corner(j,base),corner(j,h),corner(i,h))
        }
        face(roof?0xb96c51:0xc2b6a1,corner(0,h),corner(1,h),corner(2,h),corner(3,h))
      }
    })
    scene.add(mesh)
    tiles.set(key,mesh)
  }
  return (window:ReadonlyMap<string,unknown>)=>{
    crossing.visible=window.has('8,1')||window.has('8,0')||window.has('7,1')
    for(const [key,tile] of tiles) tile.visible=!window.has(key)
  }
}
