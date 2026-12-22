import type {Placed} from './placements.js'
import * as T from 'three'
import {MeshStandardNodeMaterial} from 'three/webgpu'
import {cameraPosition,float,positionWorld,sin,smoothstep,vertexColor} from 'three/tsl'
import {resolution} from './scenery.js'
import {roadMesh,type Road} from './terrain.js'
import {boundsOverlap,openings} from './crossing.js'
import {bounds} from './district.js'
import {cellSize} from './cells.js'
import type {Packet,Tile} from './worker.js'

// World-space UVs keep paving seams aligned across segment boundaries.
function paving(){
  const albedo=document.createElement('canvas')
  const bump=document.createElement('canvas')
  const rough=document.createElement('canvas')
  for(const c of [albedo,bump,rough]) c.width=c.height=512
  const ctx=albedo.getContext('2d')!,bCtx=bump.getContext('2d')!,rCtx=rough.getContext('2d')!
  ctx.fillStyle='#857e70';ctx.fillRect(0,0,512,512)
  bCtx.fillStyle='#242424';bCtx.fillRect(0,0,512,512)
  rCtx.fillStyle='#f0f0f0';rCtx.fillRect(0,0,512,512)
  for(let i=0;i<16;i++) for(let j=-1;j<8;j++){
    const v=.5+.5*Math.sin(i*31+j*101)
    const c=185+Math.floor(30*v),x=j*64+(i%2)*32,y=i*32
    ctx.fillStyle='rgb('+c+','+(c-6)+','+(c-18)+')'
    ctx.fillRect(x,y,62,30)
    const h=196+Math.floor(44*v),r=164+Math.floor(28*(1-v))
    bCtx.fillStyle='rgb('+h+','+h+','+h+')'
    bCtx.fillRect(x+1,y+1,60,28)
    rCtx.fillStyle='rgb('+r+','+r+','+r+')'
    rCtx.fillRect(x+1,y+1,60,28)
  }
  const wrap=(canvas:HTMLCanvasElement,srgb:boolean)=>{
    const texture=new T.CanvasTexture(canvas)
    if(srgb) texture.colorSpace=T.SRGBColorSpace
    texture.wrapS=texture.wrapT=T.RepeatWrapping
    texture.anisotropy=4
    return texture
  }
  return {map:wrap(albedo,true),bumpMap:wrap(bump,false),roughnessMap:wrap(rough,false)}
}
function asphalt(){
  const data=new Uint8Array(512*512*4),bumpData=new Uint8Array(512*512*4)
  let seed=87
  for(let i=0;i<data.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223>>>0
    const grain=seed>>>27,n=89+grain,b=100+grain*5
    data.set([n,n+4,n+8,255],i)
    bumpData.set([b,b,b,255],i)
  }
  const make=(pixels:Uint8Array,srgb:boolean)=>{
    const texture=new T.DataTexture(pixels,512,512)
    texture.wrapS=texture.wrapT=T.RepeatWrapping
    if(srgb) texture.colorSpace=T.SRGBColorSpace
    texture.magFilter=T.LinearFilter
    texture.minFilter=T.LinearMipmapLinearFilter
    texture.anisotropy=4
    texture.generateMipmaps=true
    texture.needsUpdate=true
    return texture
  }
  return {map:make(data,true),bumpMap:make(bumpData,false)}
}
export function cityMeshes(scene:T.Scene,glass:T.Material,grid:number[]){
  const stone=paving(),tarmac=asphalt()
  const roughness=[.94,.88,1,.88,.84,.65,.65]
  const materials=[0xffffff,0x897e70,0xffffff,0xaaa59a,0xffffff,0xf4f1dc,0xf1bc37].map((color,i)=>
    new T.MeshStandardMaterial({
      color,roughness:roughness[i],
      ...(i===2?{...stone,bumpScale:.045}:i===4?{...tarmac,bumpScale:.028}:{})
    }))
  const propMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.82})
  const surfaces=new Map<string,T.Mesh[]>()
  const signatures=new Map<string,string>()
  function publishSurfaces(resident:ReadonlyMap<string,Tile>,profiles:ReadonlyMap<Tile,Road[]>){
    for(const [key,meshes] of surfaces) if(!resident.has(key)){
      const ground=meshes[0]!.material as T.MeshStandardMaterial
      ground.map!.dispose()
      ground.dispose()
      for(const mesh of meshes){scene.remove(mesh);mesh.geometry.dispose();mesh.dispose()}
      surfaces.delete(key)
      signatures.delete(key)
    }
    for(const [key,tile] of resident){
      const {layers,indices,pixels,scenery,roads}=tile
      const adjusted=profiles.get(tile)
      const signature=adjusted?.map(r=>r.pavement??0).join(',')??''
      const existing=surfaces.get(key)
      if(existing&&signatures.get(key)===signature) continue
      // Replace only the asphalt and its paving. The original worker layer
      // stays available for undo, including any underpass cuts.
      const meshes=existing?.filter(mesh=>{
        if(mesh.userData.layer!==4&&mesh.userData.layer!==7) return true
        scene.remove(mesh)
        mesh.geometry.dispose()
        mesh.dispose()
        return false
      })??[]
      const next=layers.slice()
      if(adjusted){
        const area=bounds(key)
        const surface=(list:Road[])=>{
          const p=roadMesh(grid,list,0,area)
          return new Float32Array(boundsOverlap(area)?openings(grid,p):p)
        }
        next[4]=surface(adjusted.filter(r=>r.kind<6))
        next[7]=surface(roads.filter((_,i)=>adjusted[i]!.pavement))
      }
      signatures.set(key,signature)
      next.forEach((positions,i)=>{
        if(existing&&i!==4&&i!==7) return
        if(!positions.length) return
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(positions,3))
        if(i===0&&indices.length) geometry.setIndex(new T.BufferAttribute(indices,1))
        let material=materials[i===7?2:i]!
        if(i===0){
          const map=new T.DataTexture(pixels,resolution,resolution)
          map.colorSpace=T.SRGBColorSpace
          map.magFilter=map.minFilter=T.LinearFilter
          map.anisotropy=4
          map.needsUpdate=true
          material=new T.MeshStandardMaterial({map,roughness:.94})
          const {left,top}=bounds(key),uv:number[]=[]
          for(let j=0;j<positions.length;j+=3) uv.push((positions[j]!-left)/cellSize,(positions[j+2]!-top)/cellSize)
          geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        }else if(i===2||i===4||i===7){
          const uv:number[]=[]
          for(let j=0;j<positions.length;j+=3) uv.push(positions[j]!/4,positions[j+2]!/4)
          geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        }
        geometry.computeVertexNormals()
        const mesh=new T.Mesh(geometry,material)
        if(i<=4||i===7) mesh.userData={layer:i,key}
        // Paving covers the original edge band but stays beneath asphalt at junctions.
        mesh.position.y=i===7 ? .031 : i*.009
        mesh.receiveShadow=true
        scene.add(mesh)
        meshes.push(mesh)
      })
      surfaces.set(key,meshes)
      if(existing) continue
      if(scenery.positions.length){
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(scenery.positions,3))
        geometry.setAttribute('color',new T.BufferAttribute(scenery.colors,3))
        geometry.computeVertexNormals()
        const mesh=new T.Mesh(geometry,propMaterial)
        mesh.castShadow=mesh.receiveShadow=true
        scene.add(mesh)
        meshes.push(mesh)
      }
      if(scenery.glass.length){
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(scenery.glass,3))
        geometry.computeVertexNormals()
        const mesh=new T.Mesh(geometry,glass)
        scene.add(mesh)
        meshes.push(mesh)
      }
    }
  }

  const walls=new MeshStandardNodeMaterial({vertexColors:false,side:T.DoubleSide,roughness:.88})
  walls.shadowSide=T.BackSide
  // Subtle world-space plaster variation that fades out before aliasing at range.
  const worldPos=positionWorld
  const macro=sin(worldPos.x.mul(1.7).add(worldPos.z.mul(1.3))).mul(sin(worldPos.y.mul(2.1).sub(worldPos.x.mul(.9))))
  const micro=sin(worldPos.x.mul(11.3).add(worldPos.y.mul(9.7))).mul(sin(worldPos.z.mul(10.7).sub(worldPos.y.mul(8.3))))
  const fade=smoothstep(65,12,cameraPosition.sub(worldPos).length())
  const grain=macro.mul(.016).add(micro.mul(.012)).mul(fade)
  walls.colorNode=vertexColor().mul(float(1).add(grain))
  walls.roughnessNode=float(.88).sub(grain.mul(1.6))
  const buildings=new Map<number,T.Mesh>()
  function publishBuildings(active:Map<number,Packet>,current:Map<number,Packet>){
    for(const [row,mesh] of buildings) if(active.get(row)!==current.get(row)){
      scene.remove(mesh)
      mesh.geometry.dispose()
      mesh.dispose()
      buildings.delete(row)
    }
    for(const record of active.values()){
      const {row,positions,colors}=record
      if(buildings.has(row)) continue
      const geometry=new T.BufferGeometry()
      geometry.setAttribute('position',new T.BufferAttribute(positions,3))
      geometry.setAttribute('color',new T.BufferAttribute(colors,3))
      geometry.computeVertexNormals()
      const mesh=new T.Mesh(geometry,walls)
      mesh.userData.source=record.source
      mesh.castShadow=mesh.receiveShadow=true
      buildings.set(row,mesh)
      scene.add(mesh)
    }
  }
  const placedMeshes=new Map<string,T.Mesh[]>()
  function publishProps(active:Map<string,Placed>,previous:Map<string,Placed>){
    for(const [id,meshes] of placedMeshes) if(active.get(id)!==previous.get(id)){
      for(const mesh of meshes){scene.remove(mesh);mesh.geometry.dispose();mesh.dispose()}
      placedMeshes.delete(id)
    }
    for(const [id,{mesh:data}] of active){
      if(placedMeshes.has(id)) continue
      const meshes:T.Mesh[]=[]
      for(const positions of [data.positions,data.glass]){
        if(!positions.length) continue
        const lit=positions===data.glass
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(positions,3))
        if(!lit) geometry.setAttribute('color',new T.BufferAttribute(data.colors,3))
        geometry.computeVertexNormals()
        const mesh=new T.Mesh(geometry,lit?glass:propMaterial)
        mesh.userData.prop=id
        mesh.castShadow=mesh.receiveShadow=!lit
        scene.add(mesh)
        meshes.push(mesh)
      }
      placedMeshes.set(id,meshes)
    }
  }
  return {buildings,surfaces,publishSurfaces,publishBuildings,placedMeshes,publishProps}
}
