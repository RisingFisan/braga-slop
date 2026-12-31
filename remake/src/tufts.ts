import * as T from 'three'

// A tuft is fourteen tapered, splayed blades. Root colour darkens where
// it meets the meadow. The same geometry serves every nearby patch.
function tuft(){
  const p:number[]=[],colors:number[]=[],normals:number[]=[]
  const color=new T.Color()
  function vertex(x:number,y:number,z:number,hex:number){
    p.push(x,y,z)
    color.setHex(hex)
    colors.push(color.r,color.g,color.b)
    normals.push(0,1,0)
  }
  for(let i=0;i<14;i++){
    const a=2.4*i,c=Math.cos(a),s=Math.sin(a),r=.012+.086*(i%5)/4
    const w=.009+.007*(i%3)/2,h=.076+.133*((i*7)%13)/13
    const reach=r+.05+(.19-h)*.54
    vertex(c*r-s*w,-.037,s*r+c*w,0x537335)
    vertex(c*r+s*w,-.037,s*r-c*w,0x43652d)
    vertex(c*reach,h,s*reach,i%4?0xaac562:0xd9ce81)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return geo
}

// One bounded instance pool for the whole window. No per-cell GPU objects,
// no shadow pass and no attachment to collision. Refill after two metres
// or a handover so a stationary camera never re-uploads matrices.
export function meadowTufts(scene:T.Scene){
  const limit=2100
  let reach=32,maxCount=limit
  const mesh=new T.InstancedMesh(tuft(),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),limit)
  mesh.count=0
  mesh.visible=false
  mesh.receiveShadow=true
  // The Three.js common renderer re-uploads dynamic buffers on every
  // frame. Publish only the range changed by a move or a cell handover.
  const matrix=new T.Matrix4(),scale=new T.Vector3(),color=new T.Color()
  let cx=Infinity,cz=Infinity,cy=Infinity,fields:Float32Array[]=[]
  function reset(tiles:Iterable<{grass?:Float32Array}>){
    fields=[]
    for(const t of tiles) if(t.grass?.length) fields.push(t.grass)
    mesh.visible=false
    if(!fields.length) mesh.removeFromParent()
    cx=Infinity
  }
  function update({x,y,z}:T.Vector3){
    if(!fields.length||(x-cx)**2+(z-cz)**2+(y-cy)**2<4) return
    cx=x;cy=y;cz=z
    let count=0
    for(const data of fields) for(let i=0;i<data.length&&count<maxCount;i+=6){
      const u=data[i]!,h=data[i+1]!,v=data[i+2]!,d=(x-u)**2+(y-h)**2+(z-v)**2
      if(d>=reach*reach) continue
      const size=data[i+4]!*Math.min(1,(reach*reach-d)/600)
      matrix.makeRotationY(data[i+3]!).scale(scale.setScalar(size)).setPosition(u,h,v)
      mesh.setMatrixAt(count,matrix)
      mesh.setColorAt(count,color.setScalar(data[i+5]!))
      count++
    }
    mesh.count=count
    mesh.visible=count>0
    if(!count){
      mesh.removeFromParent()
      return
    }
    if(!mesh.parent) scene.add(mesh)
    mesh.boundingSphere??=new T.Sphere()
    mesh.boundingSphere.set(new T.Vector3(x,y,z),reach+1)
    mesh.instanceMatrix.clearUpdateRanges()
    mesh.instanceMatrix.addUpdateRange(0,count*16)
    mesh.instanceMatrix.needsUpdate=true
    mesh.instanceColor!.clearUpdateRanges()
    mesh.instanceColor!.addUpdateRange(0,count*3)
    mesh.instanceColor!.needsUpdate=true
  }
  function setQuality(nextReach:number,nextLimit:number){
    reach=nextReach
    maxCount=Math.min(limit,nextLimit)
    cx=Infinity
  }
  return {reset,update,setQuality}
}
