import * as T from 'three'
import {MeshStandardNodeMaterial,type LightsNode} from 'three/webgpu'
import {skyOcclusionNode,type SkyAO} from './skyOcclusion.js'

export interface TreeStand {
  x:number
  y:number
  z:number
  height:number
  radius:number
  tint:number
  pine:boolean
}

// 512x256 RGBA atlas: left half is a leafy broadleaf silhouette, right half is
// a layered conifer/pine. Neutral-bright leaf texels multiply cleanly with
// per-instance species tint. Transparent texels carry mean leaf RGB so mipmaps
// never bleed dark outlines.
function impostorAtlas(){
  const w=512,h=256,rgba=new Uint8ClampedArray(w*h*4)
  let seed=4177
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<rgba.length;i+=4) rgba.set([186,196,174,0],i)
  function dot(ox:number,cx:number,cy:number,rx:number,ry:number,shade:number,bark=false){
    const x0=Math.max(0,Math.floor(cx-rx)),x1=Math.min(255,Math.ceil(cx+rx))
    const y0=Math.max(0,Math.floor(cy-ry)),y1=Math.min(255,Math.ceil(cy+ry))
    for(let y=y0;y<=y1;y++){
      const dy=(y-cy)/ry
      for(let x=x0;x<=x1;x++){
        const dx=(x-cx)/rx
        const d=dx*dx+dy*dy
        if(d>1) continue
        const j=4*(y*w+ox+x)
        const n=.88+.24*rand()
        const top=.82+.34*(y/255)
        const s=shade*n*top*(1-.14*d)
        if(bark){
          rgba[j]=Math.min(255,148*s)
          rgba[j+1]=Math.min(255,116*s)
          rgba[j+2]=Math.min(255,92*s)
        }else{
          rgba[j]=Math.min(255,212*s)
          rgba[j+1]=Math.min(255,232*s)
          rgba[j+2]=Math.min(255,196*s)
        }
        rgba[j+3]=255
      }
    }
  }
  // Broadleaf (ox = 0, flipped so y=0 is bottom in DataTexture with flipY=false?
  // Wait: DataTexture default flipY=false means row 0 is v=0 (ground/trunk bottom).
  for(let y=0;y<118;y++){
    const half=Math.max(4,9-y*.045)
    for(let x=Math.floor(128-half);x<=Math.ceil(128+half);x++){
      const j=4*(y*w+x),n=.85+.25*rand()
      rgba[j]=122*n;rgba[j+1]=92*n;rgba[j+2]=70*n;rgba[j+3]=255
    }
  }
  // Overlapping outer/inner leaf lobes for an organic crown silhouette.
  const lobes:[number,number,number,number,number][]=[
    [128,150,76,58,.74],[84,132,48,42,.80],[172,134,50,42,.82],
    [70,162,40,36,.88],[186,160,42,38,.90],[102,190,46,38,.96],
    [154,188,48,38,.98],[128,208,46,36,1.08],[128,162,56,44,.94],
  ]
  for(const [cx,cy,rx,ry,shade] of lobes){
    dot(0,cx,cy,rx,ry,shade)
    for(let k=0;k<9;k++){
      const a=rand()*Math.PI*2,r=.45+.45*rand()
      dot(0,cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r,14+14*rand(),12+12*rand(),shade*(.85+.3*rand()))
    }
  }
  // Conifer/pine (ox = 256): bark stem + tiered down-swept whorls.
  for(let y=0;y<160;y++){
    const half=Math.max(3,8-y*.035)
    for(let x=Math.floor(128-half);x<=Math.ceil(128+half);x++){
      const j=4*(y*w+256+x),n=.85+.25*rand()
      rgba[j]=116*n;rgba[j+1]=82*n;rgba[j+2]=64*n;rgba[j+3]=255
    }
  }
  for(let tier=0;tier<8;tier++){
    const t=tier/7,cy=78+t*148,rx=94*(1-t*.76),ry=24-t*6
    dot(256,128,cy,rx,ry,.74+.32*t)
    for(let k=-4;k<=4;k++){
      const fx=128+k*(rx/4.4)
      dot(256,fx,cy-Math.abs(k)*1.8,14+10*(1-t),10+6*(1-t),.72+.35*t+(k%2?.08:-.06))
    }
  }
  dot(256,128,236,16,18,1.12)
  const map=new T.DataTexture(new Uint8Array(rgba.buffer),w,h)
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

function impostorGeometry(pine:boolean){
  const u0=pine?.5:0,u1=u0+.5
  const positions:number[]=[],uvs:number[]=[],normals:number[]=[],indices:number[]=[]
  const addQuad=(a:[number,number,number],b:[number,number,number],c:[number,number,number],d:[number,number,number],
    ua:number,va:number,ub:number,vb:number)=>{
    const base=positions.length/3
    const pts=[a,b,c,d],tc=[[ua,va],[ub,va],[ub,vb],[ua,vb]] as const
    for(let i=0;i<4;i++){
      const [x,y,z]=pts[i]!
      positions.push(x,y,z)
      uvs.push(tc[i]![0],tc[i]![1])
      // Smooth outward spherical normal biased upward for sunlit distant hills.
      const nx=x,ny=(y-.45)*1.4+.55,nz=z
      const l=Math.hypot(nx,ny,nz)||1
      normals.push(nx/l,ny/l,nz/l)
    }
    indices.push(base,base+1,base+2,base,base+2,base+3)
  }
  // 3 vertical intersecting cards (0°, 60°, 120°).
  for(const deg of [0,60,120]){
    const rad=deg*Math.PI/180,cx=Math.cos(rad),sz=Math.sin(rad)
    addQuad([-cx,0,-sz],[cx,0,sz],[cx,1,sz],[-cx,1,-sz],u0,0,u1,1)
  }
  // Angled top-crown card so aerial/flight views look full instead of thin crosses.
  const topY=pine?.64:.72,topR=pine?.78:.92
  addQuad([-topR,topY-.06,-topR],[topR,topY+.06,-topR],[topR,topY+.06,topR],[-topR,topY-.06,topR],
    u0+.08,.36,u1-.08,.96)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setIndex(indices)
  return geo
}

// Two shared InstancedMesh pools (broadleaf + pine) render thousands of
// distant wooded stands across hills and parks in just 2 draw calls.
export function createTreeImpostors(scene:T.Scene,skyAO?:SkyAO,outdoorLights?:LightsNode){
  const map=impostorAtlas()
  const material=new MeshStandardNodeMaterial({
    map,alphaTest:.45,side:T.DoubleSide,roughness:.9
  })
  if(skyAO) material.aoNode=skyOcclusionNode(skyAO,{offset:0,strength:.45})
  if(outdoorLights) material.lightsNode=outdoorLights
  const broadGeo=impostorGeometry(false),pineGeo=impostorGeometry(true)
  const tiles=new Map<string,{stands:TreeStand[];visible:boolean}>()
  let dirty=false
  const makePool=(geo:T.BufferGeometry,capacity:number):T.InstancedMesh=>{
    const mesh=new T.InstancedMesh(geo,material,capacity)
    mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
    mesh.frustumCulled=false
    mesh.castShadow=false
    mesh.receiveShadow=false
    mesh.count=0
    return mesh
  }
  let broadMesh=makePool(broadGeo,0),pineMesh=makePool(pineGeo,0)
  const matrix=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color()
  const ensure=(mesh:T.InstancedMesh,geo:T.BufferGeometry,needed:number)=>{
    if(needed===0){
      if(mesh.parent) mesh.removeFromParent()
      if(mesh.instanceMatrix.count){mesh.dispose();return makePool(geo,0)}
      mesh.count=0
      return mesh
    }
    if(needed>mesh.instanceMatrix.count){
      const next=makePool(geo,T.MathUtils.ceilPowerOfTwo(Math.max(64,needed)))
      if(mesh.parent) mesh.removeFromParent()
      mesh.dispose()
      return next
    }
    return mesh
  }
  function setTile(key:string,stands:TreeStand[],visible=true){
    tiles.set(key,{stands,visible})
    dirty=true
  }
  function setVisible(key:string,visible:boolean){
    const entry=tiles.get(key)
    if(!entry||entry.visible===visible) return
    entry.visible=visible
    dirty=true
  }
  function removeTile(key:string){
    if(tiles.delete(key)) dirty=true
  }
  function flush(){
    if(!dirty) return
    dirty=false
    let bCount=0,pCount=0
    for(const entry of tiles.values()){
      if(!entry.visible) continue
      for(const s of entry.stands){
        if(s.pine) pCount++
        else bCount++
      }
    }
    broadMesh=ensure(broadMesh,broadGeo,bCount)
    pineMesh=ensure(pineMesh,pineGeo,pCount)
    let bi=0,pi=0
    for(const entry of tiles.values()){
      if(!entry.visible) continue
      for(const s of entry.stands){
        const seed=Math.abs(Math.round(31*s.x+47*s.z))
        matrix.makeRotationY((seed%360)*Math.PI/180).scale(scale.set(s.radius,s.height,s.radius)).setPosition(s.x,s.y-.2,s.z)
        color.setHex(s.tint)
        if(s.pine){
          pineMesh.setMatrixAt(pi,matrix)
          pineMesh.setColorAt(pi,color)
          pi++
        }else{
          broadMesh.setMatrixAt(bi,matrix)
          broadMesh.setColorAt(bi,color)
          bi++
        }
      }
    }
    for(const [mesh,count] of [[broadMesh,bi],[pineMesh,pi]] as const){
      mesh.count=count
      if(!count) continue
      if(!mesh.parent) scene.add(mesh)
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,count*16)
      mesh.instanceMatrix.needsUpdate=true
      mesh.instanceColor!.clearUpdateRanges()
      mesh.instanceColor!.addUpdateRange(0,count*3)
      mesh.instanceColor!.needsUpdate=true
    }
  }
  function dispose(){
    tiles.clear()
    for(const m of [broadMesh,pineMesh]){m.removeFromParent();m.dispose()}
    broadGeo.dispose();pineGeo.dispose();material.dispose();map.dispose()
  }
  return {setTile,setVisible,removeTile,flush,dispose,get counts(){return {broad:broadMesh.count,pine:pineMesh.count}}}
}
