import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3,MeshBasicMaterial,PerspectiveCamera,Frustum,Sphere,Matrix4,StaticDrawUsage,
  WebGPUCoordinateSystem,WebGLCoordinateSystem} from 'three'
import {localSpecies,pineLocations} from '../compiler/planting.mjs'
import {propKey} from '../shared/world/objects.js'
import {Finish} from '../sites/finishes.mjs'
import {foliageMap} from '../dist/foliage.js'
import {grassRoots} from '../dist/grass.js'
import {outdoorFloor} from '../dist/outdoors.js'
import {meadowTufts} from '../dist/tufts.js'
import {sampleGrid,grade} from '../dist/terrain.js'
import {cityMeshes} from '../dist/cityMeshes.js'
import {furniture} from '../dist/scenery.js'
import {world} from '../dist/world.js'
import {Batch} from '../shared/render/geometry.js'
import {clump} from '../sites/shrub.mjs'
import {masonry} from '../sites/masonry.mjs'
import {leafSprigs,sprigMap,sprigSites} from '../dist/sprigs.js'

const grid=sampleGrid((x,z)=>3+.13*x-.09*z)
const road=name=>[{x:100,z:20,u:110,v:30,name}]

test('green paint under a deck, station or stair never generates a grass blade through its walking surface',()=>{
  const size=256,pixels=new Uint8Array(size*size*4)
  for(let i=0;i<pixels.length;i+=4) pixels.set([153,181,104,255],i)
  const ground=(x,z)=>grade(grid,x,z)
  for(const [x,z] of [[908,1408],[3932,-544],[3857,-503],[3934,-516]]){
    const roots=grassRoots(grid,pixels,size,Math.floor(x/96)*96,Math.floor(z/96)*96,[])
    assert.ok(roots.length>0)
    for(let i=0;i<roots.length;i+=6) assert.equal(outdoorFloor(roots[i],roots[i+2],ground),undefined)
  }
})

test('Merelim keeps grass off both sand banks and retains meadow beside the access gap',()=>{
  const shore=world.cavado.find(s=>s.part==='shore')
  const size=256,pixels=new Uint8Array(size*size*4)
  for(let i=0;i<pixels.length;i+=4) pixels.set([105,144,84,255],i)
  const c=Math.cos(shore.angle),s=Math.sin(shore.angle)
  let gap=0,behind=0
  for(const left of [-3456,-3360,-3264]) for(const top of [-4992,-4896,-4800]){
    const roots=grassRoots(grid,pixels,size,left,top,[])
    for(let i=0;i<roots.length;i+=6){
      const x=roots[i]-shore.x,z=roots[i+2]-shore.z,u=c*x+s*z,v=c*z-s*x
      const reach=.21*roots[i+4]
      if(v<4.22-reach||v>11.22+reach){
        if(v>12&&v<15&&Math.abs(u)<30) behind++
        continue
      }
      if(u>0&&u<6) gap++
      assert.ok(u< -33.42-reach||u>32.42+reach||(u>-.58+reach&&u<6.58-reach))
    }
  }
  assert.ok(gap>0&&behind>0)
})

test('the leaf cutout has a transparent margin, shaded leaf veins and deterministic mipmapped coverage',()=>{
  const a=sprigMap(),b=sprigMap(),{width:n,data}=a.image
  assert.ok(a.generateMipmaps)
  assert.deepEqual(data,b.image.data)
  const greens=new Set()
  let filled=0
  for(let i=0;i<data.length;i+=4){
    if(data[i+3]===0) continue
    const x=i/4%n,y=Math.floor(i/4/n)
    assert.ok(x>0&&x<n-1&&y>0&&y<n-1)
    greens.add(data[i+1])
    filled++
  }
  assert.ok(greens.size>100)
  // The final mip is the mean alpha. A smaller value clips an entire
  // distant spray at once, even with alpha-to-coverage enabled.
  assert.ok(filled>.38*n*n&&filled<.75*n*n)
  a.dispose();b.dispose()
})

test('clipped shrubs share the seam and poles, have outward winding and spawn only from leafy faces',()=>{
  const b=new Batch(),n=7,m=4
  clump(b,0,4,0,1.1,1,1.2,0x538535,47,n,m)
  assert.equal(b.tex.length,n*(m-1)+2)
  assert.equal(b.index.length/3,2*n*(m-1))
  const point=i=>new Vector3().fromArray(b.p,3*i).sub(new Vector3(0,4,0))
  const edges=new Map()
  for(let i=0;i<b.index.length;i+=3){
    const face=b.index.slice(i,i+3)
    const [a,c,d]=face.map(point)
    assert.ok(c.sub(a).cross(d.sub(a)).dot(a)>0)
    for(let j=0;j<3;j++){
      const u=face[j],v=face[(j+1)%3]
      if(!edges.delete(v+','+u)) edges.set(u+','+v,true)
    }
  }
  assert.equal(edges.size,0)
  const mesh={positions:new Float32Array(b.p),colors:new Float32Array(b.c),
    indices:new Uint16Array(b.index),masonry:masonry(b)}
  const sites=sprigSites(mesh,grid)
  assert.ok(sites.length>400&&sites.length%10===0&&sites.every(Number.isFinite))
  assert.deepEqual(sites,sprigSites(mesh,grid))
  for(let i=0;i<sites.length;i+=10){
    const root=new Vector3().fromArray(sites,i).sub(new Vector3(0,4,0))
    const normal=new Vector3().fromArray(sites,i+3)
    assert.ok(Math.abs(normal.length()-1)<1e-6&&root.dot(normal)>0)
  }
  mesh.masonry.fill(Finish.bark)
  assert.equal(sprigSites(mesh,grid),undefined)
})

test('only closed crowns can hide whole sprays, and a buried root can still have exposed tips',()=>{
  function sites(outer,inner,open=false){
    const b=new Batch()
    if(outer) clump(b,0,4,0,outer,outer,outer,0x538535,47,7,4)
    if(open) b.index.splice(0,3)
    if(inner) clump(b,0,4,0,inner,inner,inner,0x538535,47,7,4)
    return sprigSites({positions:new Float32Array(b.p),colors:new Float32Array(b.c),
      indices:new Uint16Array(b.index),masonry:masonry(b)},grid)
  }
  const outside=sites(3,0)
  assert.deepEqual(sites(3,1),outside)
  assert.equal(sites(3,1,true).length,sites(3,0,true).length+sites(0,1).length)
  assert.ok(sites(1.05,1).length>sites(1.05,0).length)
})

const plant=(x,z=0)=>({masonry:new Uint8Array([Finish.foliage]),
  sprigs:new Float32Array([x,4,z,0,1,0,.4,.12,.43,.09])})

test('cells, buildings and editor plants share one leaf pass and retire cleanly on handover',()=>{
  const scene=new Scene(),leaves=leafSprigs(scene,grid),eye=new PerspectiveCamera(65,1,.05,480)
  eye.position.set(0,4,7)
  const bush=plant(1),tree=plant(2),hedge=plant(3)
  leaves.reset('cells',[bush])
  leaves.reset('buildings',[hedge])
  leaves.reset('editor',[tree])
  leaves.update(eye)
  const [mesh]=scene.children
  assert.ok(mesh.isInstancedMesh&&mesh.count===3&&!mesh.castShadow)
  assert.ok(mesh.material.alphaTest>0&&mesh.material.alphaTest<.38&&mesh.material.depthWrite&&!mesh.material.transparent)
  assert.equal(mesh.instanceMatrix.usage,StaticDrawUsage)
  assert.equal(mesh.instanceColor.usage,StaticDrawUsage)
  assert.equal(mesh.geometry.index.count,6)
  const transform=mesh.instanceMatrix.array.slice(0,48),version=mesh.instanceMatrix.version
  leaves.update(eye)
  assert.equal(mesh.instanceMatrix.version,version)
  // An unchanged visible set needs no GPU writes, even after moving.
  eye.position.z+=.1
  leaves.update(eye)
  assert.equal(mesh.instanceMatrix.version,version)
  eye.rotation.y=Math.PI
  leaves.update(eye)
  assert.equal(scene.children.length,0)
  eye.rotation.y=0
  leaves.update(eye)
  assert.deepEqual(mesh.instanceMatrix.array.slice(0,48),transform)
  leaves.reset('buildings',[])
  leaves.reset('editor',[])
  leaves.update(eye)
  assert.equal(mesh.count,1)
  let disposed=false
  mesh.addEventListener('dispose',()=>{disposed=true})
  leaves.reset('cells',[])
  assert.equal(scene.children.length,0)
  assert.ok(disposed)
  leaves.reset('cells',[bush])
  leaves.update(eye)
  assert.deepEqual(scene.children[0].instanceMatrix.array.slice(0,16),transform.slice(0,16))
})

test('a dense distant grove keeps all visible sprays, reuses the pool and uploads only changed pages',()=>{
  const scene=new Scene(),leaves=leafSprigs(scene,grid),eye=new PerspectiveCamera(60,1,.1,480)
  eye.position.y=4
  const grove=plant(0),n=6100
  grove.sprigs=new Float32Array(n*10)
  for(let i=0;i<n;i++) grove.sprigs.set(plant(i%100*.25-12,-70-Math.floor(i/100)*.3).sprigs,i*10)
  const nearby=plant(0,-2)
  leaves.reset('cells',[nearby])
  leaves.update(eye)
  let disposed=false
  scene.children[0].addEventListener('dispose',()=>{disposed=true})
  leaves.reset('cells',[nearby,grove])
  leaves.update(eye)
  const [mesh]=scene.children
  assert.ok(disposed)
  assert.equal(scene.children.length,1)
  assert.equal(mesh.count,n+1)
  assert.ok(mesh.instanceMatrix.count>=n+1&&mesh.instanceMatrix.count<2*(n+1))
  const tail=mesh.instanceMatrix.array.slice(n*16,(n+1)*16)
  for(const a of [mesh.instanceMatrix,mesh.instanceColor]) a.clearUpdateRanges()
  leaves.reset('cells',[grove])
  leaves.update(eye)
  assert.equal(mesh.count,n)
  assert.deepEqual(mesh.instanceMatrix.array.slice(0,16),tail)
  for(const a of [mesh.instanceMatrix,mesh.instanceColor]){
    assert.equal(a.updateRanges.length,1)
    assert.ok(a.updateRanges[0].count<=256*a.itemSize)
  }
  eye.far=50
  eye.updateProjectionMatrix()
  leaves.update(eye)
  assert.equal(scene.children.length,0)
  eye.far=480
  eye.updateProjectionMatrix()
  leaves.update(eye)
  assert.equal(scene.children[0],mesh)
  assert.equal(mesh.count,n)
})

test('turning, moving and changing FOV match unbinned spray bounds on both clip-space conventions',()=>{
  const scene=new Scene(),leaves=leafSprigs(scene,grid)
  const grove=plant(0),data=new Float32Array(10*500),frustum=new Frustum(),sphere=new Sphere()
  for(let i=0;i<500;i++){
    const a=2.4*i,r=2+i%130
    data.set([Math.cos(a)*r,3+i%11,Math.sin(a)*r,0,1,0,.4+i%6*.1,i/512,.2,.3],10*i)
  }
  grove.sprigs=data
  leaves.reset('cells',[grove])
  for(const system of [WebGPUCoordinateSystem,WebGLCoordinateSystem]) for(const reversed of [true,false]){
    class Camera extends PerspectiveCamera {get reversedDepth(){return reversed}}
    const eye=new Camera(57,16/9,.15,220)
    eye.coordinateSystem=system
    for(let k=0;k<24;k++){
      eye.position.set(k%3*.45,4,0)
      eye.rotation.y=k*.31
      eye.fov=k%4===0?78:57
      eye.updateProjectionMatrix()
      leaves.update(eye)
      const [mesh]=scene.children
      frustum.setFromProjectionMatrix(new Matrix4().multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse),
        system,eye.reversedDepth)
      const expected=[],actual=[]
      for(let i=0;i<data.length;i+=10){
        sphere.center.fromArray(data,i)
        sphere.radius=Math.hypot(.5,.74)*data[i+6]+.001
        if(frustum.intersectsSphere(sphere)) expected.push(data[i+7])
      }
      for(let i=0;i<mesh.count;i++){
        const key=mesh.instanceColor.array[i*3]
        assert.equal(mesh.instanceMatrix.array[i*16+12],data[key*512*10])
        actual.push(key)
      }
      assert.deepEqual(actual.sort((a,b)=>a-b),expected)
    }
  }
})

test('mapped pines survive relocation, and the municipal planting groups take precedence over the generic mix',()=>{
  const records=points=>({cells:new Map([['1,0',points]])})
  const pines=pineLocations({points:records([{kind:1,x:50,z:-100,display:{x:52,z:-101}},
    {kind:1,x:53,z:-100,display:false},{kind:0,x:54,z:-100}]),furniture:records([{kind:'pine',x:81,z:75}])})
  assert.deepEqual(pines,new Set([propKey('tree',52,-101),propKey('tree',81,75)]))
  assert.equal(localSpecies(104,24,road('Avenida Central'),true),'pine')
  for(const [name,type] of Object.entries({'Avenida Central':'linden','Avenida da Liberdade':'elm',
    'Largo da Senhora-a-Branca':'orange','Rua Gonçalves Braga':'stonePine'}))
    assert.equal(localSpecies(104,24,road(name)),type)
  assert.equal(localSpecies(world.ponte.x,world.ponte.z,[]),'plane')
  assert.equal(localSpecies(104,24,[]),undefined)
})

test('bark and leaf texture channels have deterministic, independently varying relief and tone',()=>{
  const a=foliageMap(),b=foliageMap()
  assert.deepEqual(a.image.data,b.image.data)
  assert.ok(a.generateMipmaps)
  for(let i=0;i<4;i++){
    const values=new Set()
    for(let j=i;j<a.image.data.length;j+=4) values.add(a.image.data[j])
    assert.ok(values.size>96,values.size+' channel '+i)
  }
  a.dispose();b.dispose()
})

test('nearby grass is seated on triangles, leaves pitches and roads open, and shares one bounded instance pool',()=>{
  const size=512,pixels=new Uint8Array(size*size*4)
  for(let i=0;i<pixels.length;i+=4) pixels.set((i/4)%size<256?[153,181,104,255]:[127,170,107,255],i)
  const roads=[{x:0,z:30,u:96,v:30,width:6}]
  const roots=grassRoots(grid,pixels,size,0,0,roads)
  assert.deepEqual(roots,grassRoots(grid,pixels,size,0,0,roads))
  assert.ok(roots.length>9000)
  for(let i=0;i<roots.length;i+=6){
    const [x,y,z]=roots.subarray(i,i+3)
    assert.ok(x<48&&Math.abs(z-30)>3.4)
    assert.ok(Math.abs(y-grade(grid,x,z))<.00001)
  }
  const scene=new Scene(),tufts=meadowTufts(scene),camera=new Vector3(12,4,30)
  assert.equal(scene.children.length,0)
  tufts.reset([{grass:roots}])
  tufts.update(camera)
  const [mesh]=scene.children
  assert.ok(mesh.isInstancedMesh&&mesh.count>100&&mesh.count<=2100)
  const tag=mesh.instanceMatrix.version
  tufts.update(camera)
  assert.equal(mesh.instanceMatrix.version,tag)
  tufts.update(new Vector3(700,200,300))
  assert.equal(mesh.visible,false)
  assert.equal(scene.children.length,0)
  tufts.reset([{grass:roots}])
  tufts.update(camera)
  assert.equal(mesh.visible,true)
  assert.deepEqual(scene.children,[mesh])
  tufts.reset([])
  assert.equal(mesh.visible,false)
  assert.equal(scene.children.length,0)
})

test('small and dense batches select safe indices and editor props retain surface IDs across retirement',()=>{
  const tree={x:7,z:5,kind:'tree',a:.3,scale:1,species:'oak'}
  const crowded=furniture(grid,Array.from({length:250},(_,i)=>({...tree,x:i})))
  assert.ok(crowded.indices instanceof Uint32Array&&crowded.indices.some(i=>i>65535))
  const scene=new Scene(),model=cityMeshes(scene,new MeshBasicMaterial(),grid)
  for(const kind of ['tree','bench']){
    const mesh=furniture(grid,[{...tree,kind}]),set=new Map([['id',{mesh}]])
    assert.ok(mesh.indices instanceof Uint16Array)
    const expected=kind==='tree'?[Finish.bark,Finish.foliage]:[Finish.board]
    for(let i=0;i<2;i++){
      model.publishProps(set,new Map())
      const [m]=model.placedMeshes.get('id')
      const a=m.geometry.getAttribute('ceramic')
      assert.equal(a.count,mesh.positions.length/3)
      for(const finish of expected) assert.ok(a.array.some((v,i)=>i%3===2&&v===-finish))
      let disposed=false
      m.geometry.addEventListener('dispose',()=>{disposed=true})
      model.publishProps(new Map(),set)
      assert.ok(disposed)
    }
  }
})

test('all eight flared roots stay in steep terrain without tilting or lowering the crown',()=>{
  const hill=sampleGrid((x,z)=>3+.79*x-.58*z)
  for(const a of [0,.9,2.4]){
    const prop={x:0,z:0,a,scale:1.75,kind:'tree',woodland:true,species:'oak'}
    const p=furniture(hill,[prop]).positions,q=furniture(grid,[prop]).positions
    for(let i=0;i<24;i+=3){
      assert.ok(p[i+1]<=grade(hill,p[i],p[i+2])-.079)
      assert.equal(p[i],q[i])
      assert.equal(p[i+2],q[i+2])
    }
    assert.deepEqual(p.subarray(24),q.subarray(24))
  }
})
