import * as T from 'three'
import {resolution} from './scenery.js'
import {bounds} from './district.js'
import {cellSize} from './cells.js'
import type {Packet,Tile} from './worker.js'

// World-space UVs keep paving seams aligned across segment boundaries.
function paving(){
  const tile=document.createElement('canvas')
  tile.width=tile.height=512
  const ctx=tile.getContext('2d')!
  ctx.fillStyle='#857e70'
  ctx.fillRect(0,0,512,512)
  for(let i=0;i<16;i++) for(let j=-1;j<8;j++){
    const c=185+Math.floor(30*(.5+.5*Math.sin(i*31+j*101)))
    ctx.fillStyle='rgb('+c+','+(c-6)+','+(c-18)+')'
    ctx.fillRect(j*64+(i%2)*32,i*32,62,30)
  }
  const texture=new T.CanvasTexture(tile)
  texture.colorSpace=T.SRGBColorSpace
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.anisotropy=4
  return texture
}
function asphalt(){
  const data=new Uint8Array(512*512*4)
  let seed=87
  for(let i=0;i<data.length;i+=4){
    seed=Math.imul(seed,1664525)+1013904223>>>0
    const n=89+(seed>>>27)
    data.set([n,n+4,n+8,255],i)
  }
  const texture=new T.DataTexture(data,512,512)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.colorSpace=T.SRGBColorSpace
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}
export function cityMeshes(scene:T.Scene,glass:T.Material){
  const materials=[0xffffff,0x897e70,0xffffff,0xaaa59a,0xffffff,0xf4f1dc,0xf1bc37].map((color,i)=>
    new T.MeshStandardMaterial({color,map:i===2?paving():i===4?asphalt():null}))
  const propMaterial=new T.MeshStandardMaterial({vertexColors:true})
  const surfaces=new Map<string,T.Mesh[]>()
  function publishSurfaces(resident:ReadonlyMap<string,Tile>){
    for(const [key,meshes] of surfaces) if(!resident.has(key)){
      const ground=meshes[0]!.material as T.MeshStandardMaterial
      ground.map!.dispose()
      ground.dispose()
      for(const mesh of meshes){scene.remove(mesh);mesh.geometry.dispose()}
      surfaces.delete(key)
    }
    for(const [key,{layers,indices,pixels,scenery}] of resident){
      if(surfaces.has(key)) continue
      const meshes:T.Mesh[]=[]
      layers.forEach((positions,i)=>{
        if(!positions.length) return
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(positions,3))
        if(i===0&&indices.length) geometry.setIndex(new T.BufferAttribute(indices,1))
        let material=materials[i]!
        if(i===0){
          const map=new T.DataTexture(pixels,resolution,resolution)
          map.colorSpace=T.SRGBColorSpace
          map.magFilter=map.minFilter=T.LinearFilter
          map.needsUpdate=true
          material=new T.MeshStandardMaterial({map})
          const {left,top}=bounds(key),uv:number[]=[]
          for(let j=0;j<positions.length;j+=3) uv.push((positions[j]!-left)/cellSize,(positions[j+2]!-top)/cellSize)
          geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        }else if(i===2||i===4){
          const uv:number[]=[]
          for(let j=0;j<positions.length;j+=3) uv.push(positions[j]!/4,positions[j+2]!/4)
          geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        }
        geometry.computeVertexNormals()
        const mesh=new T.Mesh(geometry,material)
        if(i<=4) mesh.userData={layer:i,key}
        mesh.position.y=i*.009
        mesh.receiveShadow=true
        scene.add(mesh)
        meshes.push(mesh)
      })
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
      surfaces.set(key,meshes)
    }
  }

  const walls=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
  walls.shadowSide=T.BackSide
  const buildings=new Map<number,T.Mesh>()
  function publishBuildings(active:Map<number,Packet>,current:Map<number,Packet>){
    for(const [row,mesh] of buildings) if(!active.has(row)||active.get(row)?.source.tint!==current.get(row)?.source.tint||
        active.get(row)?.source.cafe?.door!==current.get(row)?.source.cafe?.door){
      scene.remove(mesh)
      mesh.geometry.dispose()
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
  return {buildings,surfaces,publishSurfaces,publishBuildings}
}
