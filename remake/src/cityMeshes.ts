import type {LargeMesh} from './outdoors.js'
import {coaches} from './funicular.js'
import type {Placed} from './placements.js'
import * as T from 'three'
import {MeshStandardNodeMaterial,type LightsNode,type Node} from 'three/webgpu'
import {attribute,cos,float,normalWorldGeometry,positionWorld,sin,smoothstep,texture,uniform,vec3,vertexColor} from 'three/tsl'
import {addLampLight,lampLightNode,type LampGrid} from './lampGrid.js'
import {meadowTufts} from './tufts.js'
import {leafSprigs} from './sprigs.js'
import {instancedScenery} from './instancedScenery.js'
import {resolution} from './scenery.js'
import {historicCrossings,historicPaving} from './historicPaving.js'
import {stoneCoords} from './granite.js'
import {tileCoords} from './azulejos.js'
import {paving} from './paving.js'
import {cityFinishes,relief} from './materials.js'
import {Finish} from '../sites/finishes.mjs'
import {galleryFinish} from './galleryFinish.js'
import {plazaBounceNode,skyOcclusionNode,type SkyAO} from './skyOcclusion.js'
import {computeNormals,roadLayer,roadMesh,type HeightGrid,type Road} from './terrain.js'
import {kerbUV} from './sidewalk.js'
import {cutRings,ringOverlaps} from './mallGround.js'
import {frontageRing} from '../sites/minhoLot.mjs'
import {boundsOverlap,openings} from './crossing.js'
import {bounds} from './district.js'
import {cellSize} from './cells.js'
import type {Packet,Tile} from './worker.js'

import {asphalt} from './asphalt.js'
import type {QualityPreset} from './quality.js'

export function cityMeshes(scene:T.Scene,glass:T.Material,grid:HeightGrid,lampGain=uniform(0),skyAO?:SkyAO,lampLight?:Node<'vec3'>,outdoorLights?:LightsNode,lampGrid?:LampGrid,deferDispose=false){
  const stone=paving(),calcada=paving(true),tarmac=asphalt(),track=asphalt(true)
  const finishes=cityFinishes(stone,calcada,tarmac.map,{skyAO,lampGain,lampLight,lampGrid,outdoorLights})
  const roadLamp=lampGrid&&skyAO
    ?lampLightNode(lampGrid,lampGain,{skyAO,offset:0,plazaStrength:.24,uplightStrength:.24})
    :(()=>{
      const groundBounce=skyAO?plazaBounceNode(skyAO,lampGain,{offset:0,plazaStrength:.24,uplightStrength:.24}):undefined
      return groundBounce?(lampLight?lampLight.add(groundBounce):groundBounce):lampLight
    })()
  const roughness=[.94,.88,1,.88,.84,.65,.65]
  const materials=[0xffffff,0xb96c61,0xffffff,0xaaa59a,0xffffff,0xf4f1dc,0xf1bc37,0xffffff,0xffffff,0xc0b9ab,0xffffff,0x897f71].map((color,i)=>{
    const tex=i===2?stone:i===8?calcada:i===4?tarmac:i===10?track:undefined
    const bumpScale=i===2?.018:i===8?.014:i===4?.028:i===10?.026:0
    const mat=new MeshStandardNodeMaterial({
      color,roughness:roughness[i]??.92,
      ...(tex?{...tex,bumpScale}:{})
    })
    if(tex){
      const macro=sin(positionWorld.x.mul(.11).add(positionWorld.z.mul(.07))).mul(cos(positionWorld.z.mul(.13).sub(positionWorld.x.mul(.05))))
      const macro2=sin(positionWorld.x.mul(.047).sub(positionWorld.z.mul(.061))).mul(.5)
      const patch=macro.mul(.7).add(macro2.mul(.3))
      mat.colorNode=texture(tex.map).rgb.mul(patch.mul(.06).add(1))
      mat.roughnessNode=texture(tex.roughnessMap).g.add(patch.mul(.05)).clamp(.45,.98)
      mat.normalNode=relief(texture(tex.bumpMap).r.mul(uniform(bumpScale)))
    }
    if(skyAO&&i!==0) mat.aoNode=skyOcclusionNode(skyAO,{offset:0,strength:.48})
    if(outdoorLights) mat.lightsNode=outdoorLights
    if(i!==0&&i!==1&&i!==7&&i!==11) addLampLight(mat,roadLamp)
    return mat
  })
  const historic=historicPaving(materials[2]!,false,finishes.terrain,skyAO,roadLamp,outdoorLights),cobbles=historicPaving(materials[4]!,true,finishes.terrain,skyAO,roadLamp,outdoorLights)
  const crossings=historicCrossings(materials[5]!,skyAO,roadLamp,outdoorLights)
  const propMaterial=new MeshStandardNodeMaterial({vertexColors:false,roughness:.82})
  propMaterial.colorNode=vertexColor().rgb
  if(outdoorLights) propMaterial.lightsNode=outdoorLights
  addLampLight(propMaterial,lampLight)
  const tufts=meadowTufts(scene)
  const sprigs=leafSprigs(scene,grid,85,outdoorLights)
  const surfaces=new Map<string,T.Mesh[]>()
  const signatures=new Map<string,string>()
  const retiredMeshes:T.Mesh[]=[]
  const retiredGrounds:(T.Material&{map?:T.Texture})[]=[]
  function retireMesh(mesh:T.Mesh){
    scene.remove(mesh)
    if(deferDispose) retiredMeshes.push(mesh)
    else{mesh.geometry.dispose();mesh.dispose()}
  }
  function flushRetired(){
    for(const ground of retiredGrounds){
      ground.map?.dispose()
      ground.dispose()
    }
    retiredGrounds.length=0
    for(const mesh of retiredMeshes){
      mesh.geometry.dispose()
      mesh.dispose()
    }
    retiredMeshes.length=0
  }
  function addScenery(scenery:Pick<Tile['scenery'],'positions'|'colors'|'indices'|'normals'|'masonry'|'outdoors'|'ceramic'>){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(scenery.positions,3))
    geometry.setAttribute('color',new T.BufferAttribute(scenery.colors,3))
    if(scenery.indices?.length) geometry.setIndex(new T.BufferAttribute(scenery.indices,1))
    if(scenery.normals&&scenery.normals.length===scenery.positions.length)
      geometry.setAttribute('normal',new T.BufferAttribute(scenery.normals,3))
    else geometry.computeVertexNormals()
    if(scenery.ceramic&&scenery.ceramic.length===scenery.positions.length){
      geometry.setAttribute('ceramic',new T.BufferAttribute(scenery.ceramic,3))
    }else if(scenery.masonry){
      const uv=new Float32Array(scenery.positions.length)
      stoneCoords(uv,0,scenery)
      geometry.setAttribute('ceramic',new T.BufferAttribute(uv,3))
    }
    const mesh=new T.Mesh(geometry,scenery.masonry||scenery.ceramic?(scenery.outdoors?ceramic:streetProps):propMaterial)
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
    return mesh
  }
  function publishLandmarks(meshes:LargeMesh[]){
    for(const part of meshes) addScenery(part).userData.largeLandmark=part.id
  }
  function publishSurfaces(resident:ReadonlyMap<string,Tile>,profiles:ReadonlyMap<Tile,Road[]>){
    tufts.reset(resident.values())
    sprigs.reset('cells',Array.from(resident.values(),t=>t.scenery))
    instanced.reset(resident.values())
    for(const [key,meshes] of surfaces) if(!resident.has(key)){
      // A gallery can replace an entire terrain tile. Other layers use shared materials.
      const ground=meshes.find(mesh=>mesh.userData.layer===0)?.material as (T.Material&{map?:T.Texture})|undefined
      if(ground){
        if(deferDispose) retiredGrounds.push(ground)
        else{ground.map?.dispose();ground.dispose()}
      }
      for(const mesh of meshes) retireMesh(mesh)
      surfaces.delete(key)
      signatures.delete(key)
    }
    for(const [key,tile] of resident){
      const {layers,layerNormals,indices,pixels,scenery,roads}=tile
      const adjusted=profiles.get(tile)
      const signature=adjusted?.map(r=>r.pavement??0).join(',')??''
      const existing=surfaces.get(key)
      if(existing&&signatures.get(key)===signature) continue
      // Replace only the asphalt and its paving. The original worker layer
      // stays available for undo, including any underpass cuts.
      const meshes=existing?.filter(mesh=>{
        if(mesh.userData.layer!==4&&mesh.userData.layer!==7) return true
        retireMesh(mesh)
        return false
      })??[]
      const next=layers.slice()
      let streetRuns=tile.runs?.streets
      if(adjusted){
        const area=bounds(key)
        const cut=boundsOverlap(area)?(p:number[])=>openings(grid,p):
          ringOverlaps(frontageRing,area)?(p:number[])=>cutRings(p,undefined,[frontageRing]):undefined
        const drive=roadLayer(grid,adjusted.filter(r=>r.kind<6),area,cut)
        const strip=roadMesh(grid,roads.filter((_,i)=>adjusted[i]!.pavement),0,area)
        streetRuns=drive.ends
        next[4]=new Float32Array(drive.positions)
        next[7]=new Float32Array(cut?cut(strip):strip)
      }
      signatures.set(key,signature)
      next.forEach((positions,i)=>{
        if(existing&&i!==4&&i!==7) return
        if(!positions.length) return
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(positions,3))
        if(i===0&&indices.length) geometry.setIndex(new T.BufferAttribute(indices,1))
        let material:T.Material=materials[i===7?2:i]!
        if(i===0){
          const map=new T.DataTexture(pixels,resolution,resolution)
          map.colorSpace=T.SRGBColorSpace
          map.magFilter=map.minFilter=T.LinearFilter
          map.anisotropy=4
          map.needsUpdate=true
          material=finishes.ground(map)
          const {left,top}=bounds(key),uv:number[]=[]
          for(let j=0;j<positions.length;j+=3) uv.push((positions[j]!-left)/cellSize,(positions[j+2]!-top)/cellSize)
          geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
        }else if(i===1||i===2||i===4||i===7||i===8||i===10){
          const uv:number[]=[]
          for(let j=0;j<positions.length;j+=3) uv.push(positions[j]!/4,positions[j+2]!/4)
          geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
          if(i===2) material=historic(geometry,roads,grid,bounds(key),tile.runs?.paths)
          if(i===4) material=cobbles(geometry,adjusted??roads,grid,bounds(key),streetRuns)
        }
        if(i===5) material=crossings(geometry,roads)
        if(i===11){
          geometry.setAttribute('uv',new T.BufferAttribute(kerbUV(positions),2))
          material=finishes.kerb
        }
        const normals=adjusted&&(i===4||i===7)?undefined:layerNormals?.[i]
        if(normals&&normals.length===positions.length) geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
        else geometry.computeVertexNormals()
        const mesh=new T.Mesh(geometry,material)
        if(i<=4||i===7||i===8||i===10) mesh.userData={layer:i,key}
        // Paving covers the original edge band but stays beneath asphalt at junctions.
        mesh.position.y=i>=8 ? 0 : i===7 ? .031 : i*.009
        mesh.receiveShadow=true
        scene.add(mesh)
        meshes.push(mesh)
      })
      surfaces.set(key,meshes)
      if(existing) continue
      if(scenery.positions.length){
        meshes.push(addScenery(scenery))
      }
      if(scenery.glass.length){
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(scenery.glass,3))
        if(scenery.glassIndices?.length) geometry.setIndex(new T.BufferAttribute(scenery.glassIndices,1))
        if(scenery.glassNormals&&scenery.glassNormals.length===scenery.glass.length)
          geometry.setAttribute('normal',new T.BufferAttribute(scenery.glassNormals,3))
        else geometry.computeVertexNormals()
        const mesh=new T.Mesh(geometry,glass)
        scene.add(mesh)
        meshes.push(mesh)
      }
    }
  }

  const walls=new MeshStandardNodeMaterial({vertexColors:false,side:T.FrontSide,roughness:.88})
  walls.colorNode=vertexColor().rgb
  const em=attribute('lampEmission','float')
  const isBulb=smoothstep(float(1.2),float(1.8),em)
  const furnished=walls.clone()
  furnished.emissiveNode=vertexColor().rgb.mul(vec3(1,.76,.48)).mul(em.mul(lampGain.mul(.48).add(.08)).add(isBulb.mul(em.mul(.55))))
  const indoor=walls.clone()
  indoor.emissiveNode=vertexColor().rgb.mul(vec3(1,.88,.74)).mul(em.mul(lampGain.mul(.22).add(.14)).add(isBulb.mul(em.mul(.52))))
  const indoorAO=normalWorldGeometry.y.mul(.22).add(.78).clamp(.56,1).mul(smoothstep(float(.18),float(.65),em).mul(.24).add(.76))
  const indoorFinish=finishes.surface(indoor,'all',false)
  indoorFinish.aoNode=indoorAO
  const pane=new T.MeshBasicMaterial({color:0xb1dce8,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide})
  pane.forceSinglePass=true
  const galleries=finishes.surface(indoor,'all',false)
  galleries.aoNode=indoorAO
  galleryFinish(galleries,lampGain,grid)
  const streetProps=finishes.surface(walls,'street')
  const instanced=instancedScenery(scene,streetProps,glass)
  const facade=finishes.surface(walls,'building'),litFacade=finishes.surface(furnished,'building')
  const ceramic=finishes.surface(walls)
  const outdoorWalls=walls.clone(),outdoorFurnished=furnished.clone()
  if(outdoorLights) outdoorWalls.lightsNode=outdoorLights
  addLampLight(outdoorWalls,lampLight)
  addLampLight(outdoorFurnished,lampLight)
  // Batch static buildings per cell to cut draw calls while preserving per-cell
  // frustum culling, incremental handover and inspector faceIndex picking.
  const buildings=new Map<string,T.Mesh>()
  const buildingBuckets=new Map<string,Packet[]>()
  function publishBuildings(active:Map<number,Packet>,_current?:Map<number,Packet>){
    sprigs.reset('buildings',active.values())
    const grouped=new Map<string,Packet[]>()
    for(const record of active.values()){
      if(!record.positions.length) continue
      const key=(record.source.store?'stores/':record.mall?'malls/':record.source.venue?'venues/':'')+Math.floor(record.rings[0]![0]!/cellSize)+','+Math.floor(record.rings[0]![1]!/cellSize)
      let list=grouped.get(key)
      if(!list) grouped.set(key,list=[])
      list.push(record)
    }
    for(const [key,mesh] of buildings){
      const next=grouped.get(key),prev=buildingBuckets.get(key)
      if(next&&prev&&prev.length===next.length&&prev.every((p,i)=>p===next[i])) continue
      retireMesh(mesh)
      buildings.delete(key)
      buildingBuckets.delete(key)
    }
    for(const [key,list] of grouped){
      if(buildings.has(key)) continue
      let totalFloats=0,totalIndices=0
      for(const record of list){
        totalFloats+=record.positions.length
        totalIndices+=record.indices?.length??record.positions.length/3
      }
      const totalVerts=totalFloats/3
      const positions=new Float32Array(totalFloats)
      const normals=new Float32Array(totalFloats)
      const colors=new Float32Array(totalFloats)
      const emission=list.some(p=>p.emission)?new Float32Array(totalVerts):undefined
      const tileUV=list.some(p=>p.ceramic||p.tiles?.length||p.masonry)?new Float32Array(totalFloats):undefined
      const indices=totalVerts<=65535?new Uint16Array(totalIndices):new Uint32Array(totalIndices)
      const geometry=new T.BufferGeometry()
      const ranges:{end:number;source:Packet['source']}[]=[]
      let floatOffset=0,indexOffset=0,outdoors=false
      for(const record of list){
        const baseVertex=floatOffset/3
        positions.set(record.positions,floatOffset)
        normals.set(record.normals&&record.normals.length===record.positions.length?record.normals:computeNormals(record.positions,record.indices),floatOffset)
        colors.set(record.colors,floatOffset)
        if(record.emission) emission!.set(record.emission,baseVertex)
        if(record.ceramic&&record.ceramic.length===record.positions.length){
          tileUV!.set(record.ceramic,floatOffset)
          if(record.outdoors) outdoors=true
        }else{
          if(record.masonry&&stoneCoords(tileUV!,floatOffset,record)) outdoors=true
          if(record.tiles) tileCoords(tileUV!,floatOffset,record)
        }
        floatOffset+=record.positions.length
        if(record.indices){
          const src=record.indices
          // Keep the triangle range of each editable record intact. Only
          // gallery records contain clear glass. Draw it after opaque surfaces.
          if(record.mall&&record.masonry?.includes(Finish.clearPane)){
            let solid=indexOffset,glass=indexOffset+src.length
            for(let i=0;i<src.length;i+=3){
              const transparent=record.masonry[src[i]!]===Finish.clearPane
              if(transparent) glass-=3
              const offset=transparent?glass:solid
              for(let j=0;j<3;j++) indices[offset+j]=src[i+j]!+baseVertex
              if(!transparent) solid+=3
            }
            geometry.addGroup(indexOffset,solid-indexOffset,0)
            geometry.addGroup(glass,indexOffset+src.length-glass,1)
          }else{
            for(let i=0;i<src.length;i++) indices[indexOffset+i]=src[i]!+baseVertex
            if(record.mall) geometry.addGroup(indexOffset,src.length,0)
          }
          indexOffset+=src.length
        }else{
          const count=record.positions.length/3
          for(let i=0;i<count;i++) indices[indexOffset+i]=baseVertex+i
          indexOffset+=count
        }
        ranges.push({end:indexOffset/3,source:record.source})
      }
      geometry.setAttribute('position',new T.BufferAttribute(positions,3))
      geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
      geometry.setAttribute('color',new T.BufferAttribute(colors,3))
      geometry.setIndex(new T.BufferAttribute(indices,1))
      if(emission) geometry.setAttribute('lampEmission',new T.BufferAttribute(emission,1))
      if(tileUV) geometry.setAttribute('ceramic',new T.BufferAttribute(tileUV,3))
      const finish=list[0]?.mall?galleries:list[0]?.source.store?indoorFinish:list[0]?.source.venue?litFacade:outdoors?ceramic:facade
      const mesh=new T.Mesh(geometry,geometry.groups.length?[finish,pane]:tileUV?finish:(emission?outdoorFurnished:outdoorWalls))
      mesh.userData.buildings=ranges
      mesh.castShadow=mesh.receiveShadow=true
      buildings.set(key,mesh)
      buildingBuckets.set(key,list)
      scene.add(mesh)
    }
  }
  const placedMeshes=new Map<string,T.Mesh[]>()
  function publishProps(active:Map<string,Placed>,previous:Map<string,Placed>){
    sprigs.reset('editor',Array.from(active.values(),prop=>prop.mesh))
    for(const [id,meshes] of placedMeshes) if(active.get(id)!==previous.get(id)){
      for(const mesh of meshes) retireMesh(mesh)
      placedMeshes.delete(id)
    }
    for(const [id,{mesh:data}] of active){
      if(placedMeshes.has(id)) continue
      const meshes:T.Mesh[]=[]
      for(const [positions,idx] of [[data.positions,data.indices],[data.glass,data.glassIndices]] as const){
        if(!positions.length) continue
        const lit=positions===data.glass
        const geometry=new T.BufferGeometry()
        geometry.setAttribute('position',new T.BufferAttribute(positions,3))
        if(!lit) geometry.setAttribute('color',new T.BufferAttribute(data.colors,3))
        if(idx?.length) geometry.setIndex(new T.BufferAttribute(idx,1))
        const normals=computeNormals(positions,idx)
        geometry.setAttribute('normal',new T.BufferAttribute(normals,3))
        if(!lit&&data.masonry){
          const uv=new Float32Array(positions.length)
          stoneCoords(uv,0,{...data,normals})
          geometry.setAttribute('ceramic',new T.BufferAttribute(uv,3))
        }
        const mesh=new T.Mesh(geometry,lit?glass:data.masonry?streetProps:propMaterial)
        mesh.userData.prop=id
        mesh.castShadow=mesh.receiveShadow=!lit
        scene.add(mesh)
        meshes.push(mesh)
      }
      placedMeshes.set(id,meshes)
    }
  }
  function updateVegetation(camera:T.PerspectiveCamera){
    tufts.update(camera.position)
    sprigs.update(camera)
    instanced.update(camera.position)
  }
  function setQuality(preset:QualityPreset){
    instanced.setQuality({treeLod0Enter:preset.treeLod0Enter,treeLod0Exit:preset.treeLod0Exit,propScale:preset.propScale})
    sprigs.setMaxDistance(preset.sprigMaxDistance)
    tufts.setQuality(preset.grassReach,preset.grassLimit)
  }
  return {buildings,surfaces,publishLandmarks,publishSurfaces,publishBuildings,placedMeshes,publishProps,updateVegetation,setQuality,flushRetired,
    train:coaches(scene,ceramic)}
}
