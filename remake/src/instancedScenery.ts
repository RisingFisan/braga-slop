import * as T from 'three'
import {Finish} from '../sites/finishes.mjs'
import {stoneCoords} from './granite.js'
import {computeNormals} from './terrain.js'
import {isPineVariant,treeByVariant} from './tree.js'

const box=new T.BoxGeometry()
const cylinder=new T.CylinderGeometry(.5,.5,1,8)
const taper=new T.CylinderGeometry(.29,.5,1,7)
const iron=0x304049
const up=new T.Vector3(0,1,0)

function buildLocal(draw:(shape:(geo:T.BufferGeometry,tint:number,x:number,y:number,z:number,w:number,h:number,d:number,lit?:boolean)=>void)=>void){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],tags:number[]=[]
  const glassPos:number[]=[],glassIdx:number[]=[]
  const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),c=new T.Color()
  const shape=(geo:T.BufferGeometry,tint:number,x:number,y:number,z:number,w:number,h:number,d:number,lit=false)=>{
    m.compose(v.set(x,y,z),q.identity(),s.set(w,h,d))
    const attr=geo.getAttribute('position')
    c.setHex(tint)
    const base=(lit?glassPos.length:positions.length)/3
    const finish=tint===0xa46036||tint===0x925332?Finish.board:0
    for(let i=0;i<attr.count;i++){
      v.fromBufferAttribute(attr,i).applyMatrix4(m)
      if(lit) glassPos.push(v.x,v.y,v.z)
      else{positions.push(v.x,v.y,v.z);colors.push(c.r,c.g,c.b);tags.push(finish)}
    }
    const target=lit?glassIdx:indices
    if(geo.index) for(let i=0;i<geo.index.count;i++) target.push(base+geo.index.getX(i))
    else for(let i=0;i<attr.count;i++) target.push(base+i)
  }
  draw(shape)
  const makeGeo=(pos:number[],idx:number[],col?:number[],masonry?:number[])=>{
    const g=new T.BufferGeometry()
    const pa=new Float32Array(pos),ia=new Uint16Array(idx)
    const na=computeNormals(pa,ia)
    g.setAttribute('position',new T.BufferAttribute(pa,3))
    g.setAttribute('normal',new T.BufferAttribute(na,3))
    g.setIndex(new T.BufferAttribute(ia,1))
    if(col){
      g.setAttribute('color',new T.BufferAttribute(new Float32Array(col),3))
      const uv=new Float32Array(pa.length)
      stoneCoords(uv,0,{positions:pa,normals:na,indices:ia,masonry:new Uint8Array(masonry!)})
      g.setAttribute('ceramic',new T.BufferAttribute(uv,3))
    }
    return g
  }
  return {
    solid:makeGeo(positions,indices,colors,tags),
    glass:glassPos.length?makeGeo(glassPos,glassIdx):undefined
  }
}

function lowPolyTreeGeometry(pine:boolean){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[],tags:number[]=[]
  const c=new T.Color()
  const vert=(x:number,y:number,z:number,hex:number,finish:number,shade=1)=>{
    c.setHex(hex)
    positions.push(x,y,z)
    colors.push(c.r*shade,c.g*shade,c.b*shade)
    return tags.push(finish)-1
  }
  const bark=pine?0x795340:0x76604d
  const leaf=pine?0x45684b:0x638246
  // Rooted 5-sided trunk extended underground for sloped hills.
  const b0=tags.length,trunkTop=pine?7.4:3.9
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5
    vert(.24*Math.cos(a),-.8,.24*Math.sin(a),bark,Finish.bark,.72)
    vert(.15*Math.cos(a),trunkTop,.15*Math.sin(a),bark,Finish.bark,1)
  }
  for(let i=0;i<5;i++){
    const j=(i+1)%5
    indices.push(b0+j*2,b0+i*2,b0+i*2+1,b0+j*2,b0+i*2+1,b0+j*2+1)
  }
  const dome=(ox:number,cy:number,oz:number,rx:number,ry:number,rz:number,shade:number)=>{
    const sides=7
    const bot=vert(ox,cy-.88*ry,oz,leaf,Finish.foliage,shade*.68)
    const top=vert(ox,cy+.88*ry,oz,leaf,Finish.foliage,shade*1.22)
    const rings:[number,number,number][]=[
      [cy-.55*ry,.74,.80],
      [cy,1.0,.98],
      [cy+.52*ry,.70,1.14],
    ]
    const base=tags.length
    for(let t=0;t<rings.length;t++){
      const [yy,rr,rs]=rings[t]!
      for(let i=0;i<sides;i++){
        const a=i*Math.PI*2/sides+t*.32
        vert(ox+rx*rr*Math.cos(a),yy,oz+rz*rr*Math.sin(a),leaf,Finish.foliage,shade*rs)
      }
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides
      indices.push(bot,base+i,base+j)
      for(let t=0;t<rings.length-1;t++){
        const p=base+t*sides+i,q=base+t*sides+j
        indices.push(q,p,p+sides,q,p+sides,q+sides)
      }
      const upper=base+(rings.length-1)*sides
      indices.push(upper+j,upper+i,top)
    }
  }
  const whorl=(cy:number,rBot:number,rMid:number,h:number,shade:number)=>{
    const sides=8
    const bot=vert(0,cy+.08*h,0,leaf,Finish.foliage,shade*.58)
    const top=vert(0,cy+h,0,leaf,Finish.foliage,shade*1.24)
    const base=tags.length
    for(let i=0;i<sides;i++){
      const a=i*Math.PI*2/sides
      const rr=rBot*(i%2?.86:1.0)
      vert(rr*Math.cos(a),cy,rr*Math.sin(a),leaf,Finish.foliage,shade*.78)
    }
    for(let i=0;i<sides;i++){
      const a=i*Math.PI*2/sides+.26
      vert(rMid*Math.cos(a),cy+.45*h,rMid*Math.sin(a),leaf,Finish.foliage,shade*1.0)
    }
    for(let i=0;i<sides;i++){
      const a=i*Math.PI*2/sides+.52
      const rr=rBot*.28
      vert(rr*Math.cos(a),cy+.80*h,rr*Math.sin(a),leaf,Finish.foliage,shade*1.16)
    }
    for(let i=0;i<sides;i++){
      const j=(i+1)%sides
      indices.push(bot,base+i,base+j)
      for(let t=0;t<2;t++){
        const p=base+t*sides+i,q=base+t*sides+j
        indices.push(q,p,p+sides,q,p+sides,q+sides)
      }
      const upper=base+2*sides
      indices.push(upper+j,upper+i,top)
    }
  }
  if(pine){
    whorl(3.4,2.35,1.55,2.35,.88)
    whorl(5.0,1.95,1.28,2.20,.96)
    whorl(6.5,1.45,.92,2.00,1.04)
    whorl(7.8,.95,.56,1.75,1.12)
  }else{
    dome(0,5.6,0,2.55,2.15,2.55,1.0)
    dome(1.25,5.1,.7,1.65,1.5,1.65,.94)
    dome(-1.15,5.35,-.85,1.7,1.55,1.7,1.04)
  }
  const pa=new Float32Array(positions),ia=new Uint16Array(indices)
  const na=computeNormals(pa,ia)
  const uv=new Float32Array(pa.length)
  stoneCoords(uv,0,{positions:pa,normals:na,indices:ia,masonry:new Uint8Array(tags)})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pa,3))
  g.setAttribute('normal',new T.BufferAttribute(na,3))
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(colors),3))
  g.setAttribute('ceramic',new T.BufferAttribute(uv,3))
  g.setIndex(new T.BufferAttribute(ia,1))
  return g
}

function buildTreeGeo(variantId:number){
  const mesh=treeByVariant(variantId)
  const pa=new Float32Array(mesh.positions)
  // Extend buried root vertices downward so sloped hills never expose floating trunks.
  for(let i=1;i<pa.length;i+=3) if(pa[i]!<0) pa[i]=pa[i]!-.55
  const ia=new Uint16Array(mesh.indices)
  const na=computeNormals(pa,ia)
  const uv=new Float32Array(pa.length)
  stoneCoords(uv,0,{positions:pa,normals:na,indices:ia,masonry:mesh.masonry})
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pa,3))
  g.setAttribute('normal',new T.BufferAttribute(na,3))
  g.setAttribute('color',new T.BufferAttribute(new Float32Array(mesh.colors),3))
  g.setAttribute('ceramic',new T.BufferAttribute(uv,3))
  g.setIndex(new T.BufferAttribute(ia,1))
  return g
}

type Pool={mesh:T.InstancedMesh;geo:T.BufferGeometry;mat:T.Material;castShadow:boolean;receiveShadow:boolean;count:number}

function createPool(scene:T.Scene,geo:T.BufferGeometry,mat:T.Material,castShadow:boolean,receiveShadow:boolean){
  let mesh:T.InstancedMesh|undefined
  const make=(cap:number)=>{
    const m=new T.InstancedMesh(geo,mat,cap)
    m.frustumCulled=false
    m.castShadow=castShadow
    m.receiveShadow=receiveShadow
    m.count=0
    return m
  }
  const pool:Pool&{write:(matrices:number[])=>void;dispose:()=>void}={
    get mesh(){return mesh!},geo,mat,castShadow,receiveShadow,count:0,
    write(matrices:number[]){
      const n=matrices.length/16
      pool.count=n
      if(n===0){
        if(mesh){mesh.removeFromParent();mesh.dispose();mesh=undefined}
        return
      }
      if(!mesh||n>mesh.instanceMatrix.count){
        if(mesh){mesh.removeFromParent();mesh.dispose()}
        mesh=make(T.MathUtils.ceilPowerOfTwo(Math.max(16,n)))
      }
      if(!mesh.parent) scene.add(mesh)
      ;(mesh.instanceMatrix.array as Float32Array).set(matrices)
      mesh.count=n
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,n*16)
      mesh.instanceMatrix.needsUpdate=true
    },
    dispose(){
      if(mesh){mesh.removeFromParent();mesh.dispose();mesh=undefined}
      pool.count=0
    }
  }
  return pool
}

const PROP_MAX_DIST=[110,75,75,190,190] as const
const PROP_SHADOW=[true,false,false,true,true] as const

export function instancedScenery(scene:T.Scene,streetPropsMat:T.Material,glassMat:T.Material){
  const propSpecs=[
    buildLocal(s=>{
      for(const side of [-.69,.69]) s(box,iron,side,.21,0,.1,.56,.52)
      for(let j=0;j<4;j++) s(box,0xa46036,0,.49,j*.15-.22,1.94,.075,.13)
      for(let j=0;j<2;j++) s(box,0x925332,0,.67+j*.17,.26,1.94,.15,.075)
      for(const side of [-.69,.69]) s(box,iron,side,.62,.31,.06,.55,.06)
    }),
    buildLocal(s=>{
      const d=.48
      s(cylinder,iron,0,.4,0,d,.93,d)
      s(cylinder,0x141d23,0,.78,0,d+.014,.085,d+.014)
      s(cylinder,0x536165,0,.89,0,d+.025,.07,d+.025)
    }),
    buildLocal(s=>{
      const d=.26
      s(cylinder,iron,0,.4,0,d,.93,d)
      s(cylinder,0xc2bdb0,0,.78,0,d+.014,.085,d+.014)
      s(cylinder,0x536165,0,.89,0,d+.025,.07,d+.025)
    }),
    buildLocal(s=>{
      const steel=0x727d80,h=7
      s(taper,steel,0,h/2-.05,0,.18,h+.2,.18)
      s(taper,steel,0,.29,0,.26,.76,.26)
      s(box,steel,0,7,.68,.105,.1,1.52)
      s(box,iron,0,7,1.55,.44,.17,1.01)
      s(box,0xffefd0,0,6.9,1.55,.37,.075,.89,true)
    }),
    buildLocal(s=>{
      const h=3.7
      s(taper,iron,0,h/2-.05,0,.18,h+.2,.18)
      s(taper,iron,0,.29,0,.4,.76,.4)
      s(cylinder,iron,0,3.54,0,.27,.11,.27)
      s(box,0xffedb5,0,3.89,0,.43,.57,.43,true)
      for(const u of [-.22,.22]) for(const t of [-.22,.22]) s(box,iron,u,3.89,t,.038,.6,.038)
      s(taper,iron,0,4.27,0,.88,.25,.88)
      s(cylinder,iron,0,4.45,0,.09,.19,.09)
    }),
  ]
  const propPools=propSpecs.map((spec,i)=>createPool(scene,spec.solid,streetPropsMat,PROP_SHADOW[i]!,true))
  const lampGlassPool=createPool(scene,propSpecs[3]!.glass!,glassMat,false,false)
  const classicGlassPool=createPool(scene,propSpecs[4]!.glass!,glassMat,false,false)
  const broadLod1Geo=lowPolyTreeGeometry(false),pineLod1Geo=lowPolyTreeGeometry(true)
  const broadLod1Pool=createPool(scene,broadLod1Geo,streetPropsMat,false,true)
  const pineLod1Pool=createPool(scene,pineLod1Geo,streetPropsMat,false,true)
  const treeLod0Pools=new Map<number,ReturnType<typeof createPool>>()
  const treeLod0State=new Set<string>()
  let treeFields:Float32Array[]=[],propFields:Float32Array[]=[]
  let treeLod0Enter=90,treeLod0Exit=105,propScale=1
  let cx=Infinity,cy=Infinity,cz=Infinity,dirty=false
  const m=new T.Matrix4(),q=new T.Quaternion(),euler=new T.Euler(),s=new T.Vector3(),pos=new T.Vector3()
  function reset(tiles:Iterable<{scenery:{treeInstances?:Float32Array;propInstances?:Float32Array}}>){
    treeFields=[];propFields=[]
    for(const t of tiles){
      if(t.scenery.treeInstances?.length) treeFields.push(t.scenery.treeInstances)
      if(t.scenery.propInstances?.length) propFields.push(t.scenery.propInstances)
    }
    cx=Infinity
    dirty=true
    if(!treeFields.length){
      treeLod0State.clear()
      for(const pool of treeLod0Pools.values()) pool.dispose()
      broadLod1Pool.write([])
      pineLod1Pool.write([])
    }
    if(!propFields.length){
      for(const p of propPools) p.write([])
      lampGlassPool.write([])
      classicGlassPool.write([])
    }
  }
  function pushMatrix(out:number[],x:number,y:number,z:number,angle:number,scale:number){
    euler.set(0,angle,0)
    m.compose(pos.set(x,y,z),q.setFromEuler(euler),s.setScalar(scale))
    for(let k=0;k<16;k++) out.push(m.elements[k]!)
  }
  function update(cameraPos:T.Vector3){
    const {x:ex,y:ey,z:ez}=cameraPos
    if(!dirty&&(ex-cx)**2+(ey-cy)**2+(ez-cz)**2<4) return
    dirty=false;cx=ex;cy=ey;cz=ez
    const lod0Lists=new Map<number,number[]>()
    const broadList:number[]=[],pineList:number[]=[]
    const nextState=new Set<string>()
    for(const data of treeFields) for(let i=0;i<data.length;i+=6){
      const x=data[i]!,y=data[i+1]!,z=data[i+2]!,angle=data[i+3]!,scale=data[i+4]!,variant=data[i+5]!
      const d=Math.hypot(x-ex,y-ey,z-ez)
      const key=`${Math.round(x*10)},${Math.round(z*10)}`
      const wasLod0=treeLod0State.has(key)
      const isLod0=d<(wasLod0?treeLod0Exit:treeLod0Enter)
      if(isLod0){
        nextState.add(key)
        let list=lod0Lists.get(variant)
        if(!list) lod0Lists.set(variant,list=[])
        pushMatrix(list,x,y,z,angle,scale)
      }else{
        pushMatrix(isPineVariant(variant)?pineList:broadList,x,y,z,angle,scale)
      }
    }
    treeLod0State.clear()
    for(const k of nextState) treeLod0State.add(k)
    for(const [variant,pool] of treeLod0Pools){
      const list=lod0Lists.get(variant)
      if(!list){pool.write([]);pool.geo.dispose();treeLod0Pools.delete(variant)}
    }
    for(const [variant,list] of lod0Lists){
      let pool=treeLod0Pools.get(variant)
      if(!pool){
        pool=createPool(scene,buildTreeGeo(variant),streetPropsMat,true,true)
        treeLod0Pools.set(variant,pool)
      }
      pool.write(list)
    }
    broadLod1Pool.write(broadList)
    pineLod1Pool.write(pineList)
    const propLists:number[][]=[[],[],[],[],[]]
    for(const data of propFields) for(let i=0;i<data.length;i+=6){
      const x=data[i]!,y=data[i+1]!,z=data[i+2]!,angle=data[i+3]!,scale=data[i+4]!,kind=data[i+5]!
      const maxD=kind>=3?Math.max(PROP_MAX_DIST[kind]!,PROP_MAX_DIST[kind]!*propScale):PROP_MAX_DIST[kind]!*propScale
      const dx=x-ex,dy=y-ey,dz=z-ez
      if(dx*dx+dy*dy+dz*dz>maxD*maxD) continue
      pushMatrix(propLists[kind]!,x,y,z,angle,scale)
    }
    for(let i=0;i<propPools.length;i++) propPools[i]!.write(propLists[i]!)
    lampGlassPool.write(propLists[3]!)
    classicGlassPool.write(propLists[4]!)
  }
  function dispose(){
    for(const pool of treeLod0Pools.values()){pool.dispose();pool.geo.dispose()}
    treeLod0Pools.clear()
    broadLod1Pool.dispose();broadLod1Geo.dispose()
    pineLod1Pool.dispose();pineLod1Geo.dispose()
    for(let i=0;i<propPools.length;i++){propPools[i]!.dispose();propSpecs[i]!.solid.dispose()}
    lampGlassPool.dispose();propSpecs[3]!.glass!.dispose()
    classicGlassPool.dispose();propSpecs[4]!.glass!.dispose()
    void up
  }
  function setQuality(cfg:{treeLod0Enter:number;treeLod0Exit:number;propScale:number}){
    treeLod0Enter=cfg.treeLod0Enter
    treeLod0Exit=cfg.treeLod0Exit
    propScale=cfg.propScale
    dirty=true
    cx=Infinity
  }
  return {reset,update,dispose,setQuality}
}
