import * as T from 'three'
import {MeshStandardNodeMaterial,type LightsNode} from 'three/webgpu'
import {normalViewGeometry} from 'three/tsl'
import {Finish} from '../sites/finishes.mjs'
import {grade,type HeightGrid} from './terrain.js'
import {treeByVariant} from './tree.js'
import {binKey,crownCover,offset,sprigFrame} from './sprigCover.js'

// Linear colour and a cutout mask for a small branch. Colour the transparent
// texels too so a mip level never gives the leaves a black outline.
export function sprigMap(){
  const n=256,rgba=new Uint8ClampedArray(n*n*4)
  let seed=7621
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<rgba.length;i+=4) rgba.set([179,195,146,0],i)
  function leaf(x:number,y:number,a:number,length:number,width:number,light:number,stem=false){
    const dx=Math.cos(a),dy=Math.sin(a),X=x+dx*length,Y=y+dy*length
    for(let v=Math.max(0,Math.floor(Math.min(y,Y)-width));v<=Math.min(n-1,Math.max(y,Y)+width);v++)
      for(let u=Math.max(0,Math.floor(Math.min(x,X)-width));u<=Math.min(n-1,Math.max(x,X)+width);u++){
        const t=((u-x)*dx+(v-y)*dy)/length,s=((v-y)*dx-(u-x)*dy)/width
        if(t<0||t>1||Math.abs(s)>(stem?1:Math.sin(t*Math.PI)**.72)) continue
        const i=4*(u+n*v)
        const tone=light*(.67+.4*t+(s>0?.11:-.09)+.09*rand()+.17*Math.max(0,1-12*Math.abs(s)))
        rgba[i]=tone*(stem?229:206)
        rgba[i+1]=tone*(stem?187:229)
        rgba[i+2]=tone*(stem?119:175)
        rgba[i+3]=255
      }
  }
  const vertical=Math.PI/2
  // Broad overlapping pairs on five connected twigs. A tree spray spans
  // about 87 cm, so a 40–57 texel blade reads as a 14–19 cm leaf.
  for(const [x,y,a,l] of [[128,5,vertical,194],[128,39,.63,97],[128,52,2.58,92],
    [128,91,.83,107],[128,103,2.29,103]] as const){
    leaf(x,y,a,l,2,.86,true)
    for(let j=0;j<8;j++){
      const t=l*(.1+j*.116),angle=a+(j===7?0:(j%2?1:-1)*(.62+rand()*.57))
      const size=40+17*rand()
      leaf(x+t*Math.cos(a),y+t*Math.sin(a),angle,size,size*(.24+rand()*.07),.82+rand()*.37)
    }
  }
  const map=new T.DataTexture(new Uint8Array(rgba.buffer),n,n)
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}

type Surface={positions:Float32Array;colors:Float32Array;indices?:Uint16Array|Uint32Array;masonry?:Uint8Array}
const stride=10

// Sample actual leaf faces. The roots stay attached to the same triangles
// after edits, handover or reload. Prioritise shrubs at eye height. Large
// tree crowns already have subsidiary branches and need far fewer sprays.
export function sprigSites({positions:p,colors:c,indices:f,masonry}:Surface,grid:HeightGrid|null){
  if(!f||!masonry?.includes(Finish.foliage)) return
  const buried=crownCover(p,f,masonry)
  const data:number[]=[]
  const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),normal=new T.Vector3()
  for(let i=0;i<f.length;i+=3){
    const j=f[i]!
    if(masonry[j]!==Finish.foliage) continue
    const k=j*3,b=f[i+1]!*3,d=f[i+2]!*3
    A.fromArray(p,k)
    B.fromArray(p,b).sub(A)
    C.fromArray(p,d).sub(A)
    normal.crossVectors(B,C)
    const area=normal.length()*.5
    if(area<.002) continue
    normal.multiplyScalar(.5/area)
    const height=A.y+(B.y+C.y)/3-(grid?grade(grid,A.x+(B.x+C.x)/3,A.z+(B.z+C.z)/3):0)
    const low=height<3.1
    if(low&&normal.y<-.63) continue
    let seed=Math.imul(Math.round(A.x*100),73856093)^Math.imul(Math.round(A.z*100),19349663)^
      Math.imul(Math.round(A.y*100),83492791)^Math.round(B.x*1000)
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const count=Math.floor(Math.min(low?19:4,area*(low?8:.46))+rand())
    // Stratify the triangle so dense patches do not leave bare gaps.
    const phase=rand()
    normal.set(Math.fround(normal.x),Math.fround(normal.y),Math.fround(normal.z))
    for(let m=0;m<count;m++){
      const r=Math.sqrt((m+rand())/count),s=r*((phase+m*.618034)%1),t=r-s
      const size=Math.fround((height<.55?.28:low?.47:.87)*(.88+rand()*.24))
      const light=1.07+rand()*.38
      // Round before testing. The same coordinates seed the branch
      // direction on the far side of the worker's Float32 transfer.
      const x=Math.fround(A.x+B.x*t+C.x*s),y=Math.fround(A.y+B.y*t+C.y*s),z=Math.fround(A.z+B.z*t+C.z*s)
      if(buried(i,x,y,z,normal,size)) continue
      data.push(x,y,z,normal.x,normal.y,normal.z,size)
      for(let channel=0;channel<3;channel++)
        data.push((c[k+channel]!*(1-r)+c[b+channel]!*t+c[d+channel]!*s)*light)
    }
  }
  return data.length?new Float32Array(data):undefined
}

const variantSprigs=new Map<number,Float32Array|undefined>()
export function treeSprigSites(treeInstances:Float32Array|undefined):Float32Array|undefined{
  if(!treeInstances?.length) return
  let total=0
  const templates:(Float32Array|undefined)[]=[]
  for(let i=0;i<treeInstances.length;i+=6){
    const variant=treeInstances[i+5]!
    if(!variantSprigs.has(variant)){
      const mesh=treeByVariant(variant)
      const sites=sprigSites({
        positions:new Float32Array(mesh.positions),
        colors:new Float32Array(mesh.colors),
        indices:new Uint16Array(mesh.indices),
        masonry:mesh.masonry
      },null)
      variantSprigs.set(variant,sites)
    }
    const local=variantSprigs.get(variant)
    templates.push(local)
    if(local) total+=local.length
  }
  if(!total) return
  const out=new Float32Array(total)
  let ptr=0
  for(let t=0,i=0;i<treeInstances.length;i+=6,t++){
    const local=templates[t]
    if(!local) continue
    const tx=treeInstances[i]!,ty=treeInstances[i+1]!,tz=treeInstances[i+2]!
    const angle=treeInstances[i+3]!,scale=treeInstances[i+4]!
    const c=Math.cos(angle),s=Math.sin(angle)
    for(let j=0;j<local.length;j+=stride){
      const lx=local[j]!,ly=local[j+1]!,lz=local[j+2]!
      const nx=local[j+3]!,ny=local[j+4]!,nz=local[j+5]!
      out[ptr++]=tx+(lx*c+lz*s)*scale
      out[ptr++]=ty+ly*scale
      out[ptr++]=tz+(-lx*s+lz*c)*scale
      out[ptr++]=nx*c+nz*s
      out[ptr++]=ny
      out[ptr++]=-nx*s+nz*c
      out[ptr++]=local[j+6]!*scale
      out[ptr++]=local[j+7]!
      out[ptr++]=local[j+8]!
      out[ptr++]=local[j+9]!
    }
  }
  return out
}

type Bin={centre:T.Vector3;half:T.Vector3;sites:number[];state:number}
type Field={data:Float32Array;slots:Int32Array;bins:Bin[]}

// A unit card spans ±.5 across and -.26 to .74 along its stem. An
// anchor-centred sphere contains every orientation without doing any
// trigonometry for a hidden leaf. Include Float32 placement tolerance.
const reach=Math.hypot(.5,.5+offset)
function indexField(data:Float32Array):Field{
  const bins=new Map<number,Bin>()
  const point=new T.Vector3()
  for(let i=0;i<data.length;i+=stride){
    const x=data[i]!,y=data[i+1]!,z=data[i+2]!,r=data[i+6]!*reach+.001
    const key=binKey(x,z,8)
    let bin=bins.get(key)
    if(!bin){
      bin={centre:new T.Vector3(Infinity,Infinity,Infinity),half:new T.Vector3(-Infinity,-Infinity,-Infinity),
        sites:[],state:-1}
      bins.set(key,bin)
    }
    // Accumulate min and max first, then convert in place for plane tests.
    bin.centre.min(point.set(x-r,y-r,z-r))
    bin.half.max(point.set(x+r,y+r,z+r))
    bin.sites.push(i/stride)
  }
  for(const {centre,half} of bins.values()){
    half.sub(centre).multiplyScalar(.5)
    centre.add(half)
  }
  return {data,slots:new Int32Array(data.length/stride),bins:[...bins.values()]}
}

function classify({centre,half}:Bin,frustum:T.Frustum){
  let state=1
  for(const plane of frustum.planes){
    const n=plane.normal,d=plane.distanceToPoint(centre)
    const extent=Math.abs(n.x)*half.x+Math.abs(n.y)*half.y+Math.abs(n.z)*half.z
    if(d < -extent) return -1
    if(d < extent) state=0
  }
  return state
}

// One opaque, depth-tested pass after solid crowns and buildings. The
// underlying crowns supply shadows, so only the viewing camera needs cards.
export function leafSprigs(scene:T.Scene,grid:HeightGrid,maxDistance=Infinity,outdoorLights?:LightsNode){
  let limitDistance=maxDistance
  const geometry=new T.PlaneGeometry(1,1).translate(0,offset,0)
  const normals=geometry.getAttribute('normal')
  for(let i=0;i<normals.count;i++) normals.setXYZ(i,0,1,0)
  const material=new MeshStandardNodeMaterial({map:sprigMap(),alphaTest:.32,
    alphaToCoverage:true,side:T.DoubleSide,roughness:.89})
  material.normalNode=normalViewGeometry
  if(outdoorLights) material.lightsNode=outdoorLights
  function pool(capacity:number){
    const mesh=new T.InstancedMesh(geometry,material,capacity)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3)
    // Keep the default usage. DynamicDrawUsage forces uploads even when
    // attribute versions are unchanged in the shared Three.js renderer.
    mesh.frustumCulled=false
    mesh.renderOrder=1
    mesh.receiveShadow=true
    mesh.count=0
    return mesh
  }
  let mesh=pool(0)
  const matrix=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color()
  const {orient,axis,across,out}=sprigFrame()
  const pv=new T.Matrix4(),last=new T.Matrix4(),frustum=new T.Frustum(),sphere=new T.Sphere()
  const cache=new WeakMap<Surface,Field|undefined>()
  const groups={cells:new Set<Field>(),buildings:new Set<Field>(),editor:new Set<Field>()}
  let active=new Set<Field>(),changed=true
  // Visible slots are dense. A site's slot is stored plus one, zero means
  // hidden. Swap the last card into a vacated slot instead of repacking all.
  const owners:Field[]=[],ids:number[]=[],incoming:Field[]=[],additions:number[]=[]
  const dirty=new Set<number>(),page=256
  function hide(field:Field,id:number){
    const slot=field.slots[id]!-1
    if(slot<0) return
    field.slots[id]=0
    const owner=owners.pop()!,tail=ids.pop()!,end=owners.length
    if(slot===end) return
    owners[slot]=owner
    ids[slot]=tail
    owner.slots[tail]=slot+1
    mesh.instanceMatrix.array.copyWithin(slot*16,end*16,end*16+16)
    mesh.instanceColor!.array.copyWithin(slot*3,end*3,end*3+3)
    dirty.add(Math.floor(slot/page))
  }
  function reset(group:keyof typeof groups,records:Iterable<Surface&{sprigs?:Float32Array}>){
    const fields=groups[group]
    fields.clear()
    for(const record of records){
      if(!record.masonry&&!record.sprigs) continue
      if(!cache.has(record)){
        const data=record.sprigs??sprigSites(record,grid)
        cache.set(record,data?.length?indexField(data):undefined)
      }
      const field=cache.get(record)
      if(field) fields.add(field)
    }
    const next=new Set([...groups.cells,...groups.buildings,...groups.editor])
    for(const field of active) if(!next.has(field)){
      for(const bin of field.bins) if(bin.state!==-1){
        for(const id of bin.sites) hide(field,id)
        bin.state=-1
      }
    }
    active=next
    changed=true
    mesh.count=owners.length
    if(!mesh.count) mesh.removeFromParent()
    // Keep capacity while turning away, release it on final eviction.
    if(!active.size&&mesh.instanceMatrix.count){
      mesh.dispose()
      mesh=pool(0)
      dirty.clear()
    }
  }
  function publish(){
    const count=owners.length+incoming.length
    if(count>mesh.instanceMatrix.count){
      const next=pool(T.MathUtils.ceilPowerOfTwo(Math.max(256,count)))
      next.instanceMatrix.array.set(mesh.instanceMatrix.array)
      next.instanceColor!.array.set(mesh.instanceColor!.array)
      mesh.removeFromParent()
      mesh.dispose()
      mesh=next
    }
    for(let j=0;j<incoming.length;j++){
      const field=incoming[j]!,id=additions[j]!,f=field.data,i=id*stride,slot=owners.length
      const x=f[i]!,y=f[i+1]!,z=f[i+2]!
      orient(x,y,z,f[i+3]!,f[i+4]!,f[i+5]!)
      matrix.makeBasis(across,axis,out).scale(scale.setScalar(f[i+6]!)).setPosition(x,y,z)
      mesh.setMatrixAt(slot,matrix)
      mesh.setColorAt(slot,color.fromArray(f,i+7))
      field.slots[id]=slot+1
      owners.push(field)
      ids.push(id)
      dirty.add(Math.floor(slot/page))
    }
    incoming.length=additions.length=0
    mesh.count=count
    if(!count){mesh.removeFromParent();dirty.clear();return}
    if(!mesh.parent) scene.add(mesh)
    if(!dirty.size) return
    // Include any edits still awaiting a draw, then merge adjacent pages to
    // avoid a GPU write call for each changed leaf.
    for(const {start,count} of mesh.instanceMatrix.updateRanges){
      const step=mesh.instanceMatrix.itemSize*page
      for(let i=Math.floor(start/step);i*step<start+count;i++) dirty.add(i)
    }
    for(const attr of [mesh.instanceMatrix,mesh.instanceColor!]){
      attr.clearUpdateRanges()
      for(let i=0;i*page<count;){
        if(!dirty.has(i)){i++;continue}
        const start=i*page
        do i++;while(dirty.has(i))
        attr.addUpdateRange(start*attr.itemSize,(Math.min(i*page,count)-start)*attr.itemSize)
      }
      attr.needsUpdate=true
    }
    dirty.clear()
  }
  function update(camera:T.PerspectiveCamera){
    camera.updateMatrixWorld()
    pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(!changed&&last.equals(pv)) return
    changed=false
    last.copy(pv)
    frustum.setFromProjectionMatrix(pv,camera.coordinateSystem,camera.reversedDepth)
    const eye=camera.position,limited=Number.isFinite(limitDistance)
    for(const field of active) for(const bin of field.bins){
      if(limited){
        const r=limitDistance+bin.half.length()
        const dx=bin.centre.x-eye.x,dy=bin.centre.y-eye.y,dz=bin.centre.z-eye.z
        if(dx*dx+dy*dy+dz*dz>r*r){
          if(bin.state!==-1){
            for(const id of bin.sites) hide(field,id)
            bin.state=-1
          }
          continue
        }
      }
      const state=classify(bin,frustum)
      if(state!==0&&state===bin.state) continue
      bin.state=state
      for(const id of bin.sites){
        let visible=state===1
        if(state===0){
          const i=id*stride
          sphere.center.fromArray(field.data,i)
          sphere.radius=field.data[i+6]!*reach+.001
          visible=frustum.intersectsSphere(sphere)
        }
        if(visible){
          if(!field.slots[id]){incoming.push(field);additions.push(id)}
        }else if(field.slots[id]) hide(field,id)
      }
    }
    publish()
  }
  function setMaxDistance(d:number){
    limitDistance=d
    changed=true
  }
  return {reset,update,setMaxDistance}
}
