import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferAttribute,BufferGeometry,DataTexture,MeshStandardMaterial,Scene} from 'three'
import {readSnapshot} from '../../tools/snapshot.mjs'
import {historicPaving,historicCrossings} from '../dist/historicPaving.js'
import {cityMeshes} from '../dist/cityMeshes.js'
import {identity} from '../dist/authoring.js'
import {project} from '../dist/preview.js'
import {bounds} from '../dist/district.js'
import {drape,roadMesh,sampleGrid} from '../dist/terrain.js'
import {bar,stripes} from '../dist/markings.js'

// Rows are test fixtures only. Runtime selection follows the directed source.
const paths=[21005,21004,6693,17691,17690,9974,9975,307,9980,1448]
const streets=[16607,476,3715,18901,2540,15784]
const outside=[17689,16754,16753,308,7203,9405,1442,934]
const selected=new Set([...paths,...streets,...outside])
// Unpack only the selected lines. Building a full simulation world in a
// second test process would retain unrelated building and routing indexes.
function fixtures(){
  const {city}=readSnapshot()
  return new Map([...selected].map(id=>{
    const [kind,width,,,name,points]=city.roads[id]
    const list=[]
    for(let i=2;i<points.length;i+=2){
      const [x,z,u,v]=points.slice(i-2,i+2).map(n=>n/10)
      list.push({x,z,u,v,id,name:city.names[name],kind,width:width*.1})
    }
    return [id,list]
  }))
}
const segments=fixtures()
const area={left:-768,right:96,top:-288,bottom:96}
const grid=sampleGrid((x,z)=>.03*x+.05*z+Math.sin(z*.7))
const map=new DataTexture()
const base=new MeshStandardMaterial({map,bumpMap:map})
const paving=historicPaving(base),cobbles=historicPaving(base,true)
function geometry(positions){
  const g=new BufferGeometry()
  g.setAttribute('position',new BufferAttribute(new Float32Array(positions),3))
  return g
}

test('only the surveyed source segments receive the stone atlas, including both sides of the arch',()=>{
  assert.equal(segments.size,selected.size)
  for(const [ids,apply] of [[paths,paving],[streets,cobbles]]){
    const wanted=ids.flatMap(id=>segments.get(id))
    const other=outside.flatMap(id=>segments.get(id)).filter(r=>(r.kind<6)===(apply===cobbles))
    const roads=[...other,...wanted.map(r=>({...r,id:123456}))]
    const positions=roadMesh(grid,roads,0,area)
    const g=geometry(positions)
    const material=apply(g,roads,grid,area)
    assert.ok(material.isMeshStandardNodeMaterial)
    // Keep diagnostics scalar even if an entire district layer regresses.
    const baked=g.attributes.position.array
    assert.equal(baked.length,positions.length)
    assert.equal(baked.findIndex((value,i)=>value!==Math.fround(positions[i])),-1,'changed vertex component')
    const attr=g.attributes.historicPaving
    const first=roadMesh(grid,other,0,area).length/3
    assert.ok(first>0&&first<attr.count)
    for(let i=0;i<attr.count;i++){
      assert.equal(attr.getZ(i),i<first?0:1)
      assert.ok(Number.isFinite(attr.getX(i))&&Number.isFinite(attr.getY(i)))
    }
    const r=wanted[0]
    for(const changed of [{...r,way:55},{...r,name:'Other'},{...r,x:r.x+.1},...other]){
      const plain=geometry(roadMesh(grid,[changed],0,area))
      assert.ok(apply(plain,[changed],grid,area)===base)
      assert.ok(!plain.hasAttribute('historicPaving'))
    }
  }
})

test('one continuous course crosses the gateway, the street-name change and the Souto square',()=>{
  const route=paths.filter(id=>id!==1448).flatMap(id=>segments.get(id))
  const g=geometry(roadMesh(grid,route,0,area))
  paving(g,route,grid,area)
  const phase=new Map()
  const {position,historicPaving:uv}=g.attributes
  for(let i=0;i<uv.count;i++){
    const point=[position.getX(i),position.getZ(i)].join(',')
    // Both sides of the square sample the same strip at the fractional V.
    const u=uv.getX(i),v=uv.getY(i)%1
    if(phase.has(point)){
      const [x,y]=phase.get(point)
      assert.ok(Math.abs(u-x)<1e-6&&Math.abs(v-y)<1e-6,'Paving seam at '+point)
    }
    phase.set(point,[u,v])
    assert.equal(uv.getZ(i),1)
  }
})

test('a width preview, undo, eviction and reload preserve the Andrade Corvo seam and draw count',t=>{
  globalThis.document={createElement:()=>({getContext:()=>({fillRect(){}})})}
  t.after(()=>{delete globalThis.document})
  const road=segments.get(15784)[0]
  const scene=new Scene()
  const {surfaces,publishSurfaces}=cityMeshes(scene,null,grid)
  const keys=['-7,0','-6,0']
  const tiles=()=>new Map(keys.map(key=>{
    const layers=Array.from({length:7},()=>new Float32Array())
    layers[0]=new Float32Array([0,0,0,0,0,1,1,0,0])
    layers[4]=new Float32Array(roadMesh(grid,[road],0,bounds(key)))
    return [key,{roads:[road],layers,packets:[],pixels:new Uint8Array(),indices:[],scenery:{positions:[],glass:[]}}]
  }))
  const mesh=key=>surfaces.get(key).find(m=>m.userData.layer===4)
  const collect=key=>{
    const {position,historicPaving:uv}=mesh(key).geometry.attributes
    const values=new Set()
    for(let i=0;i<position.count;i++) if(position.getX(i)===-576){
      assert.equal(uv.getZ(i),1)
      values.add([position.getZ(i),uv.getX(i),uv.getY(i)].join(','))
    }
    assert.ok(values.size>1)
    return [...values].sort()
  }
  function publish(resident,edits=new Map()){
    const {profiles}=project([...resident.values()],edits,new Map())
    publishSurfaces(resident,profiles)
    assert.equal(scene.children.length,resident.size*(edits.size?3:2))
    if(!resident.size) return
    assert.ok(mesh(keys[0]).material===mesh(keys[1]).material)
    assert.deepEqual(collect(keys[0]),collect(keys[1]))
    return collect(keys[0])
  }
  const resident=tiles()
  const original=publish(resident)
  const before=mesh(keys[0]).material
  const edit=new Map([[identity(road),{kind:'pavement',pavement:1.2}]])
  assert.notDeepEqual(publish(resident,edit),original)
  assert.deepEqual(publish(resident),original)
  let retired=0
  for(const key of keys) mesh(key).geometry.addEventListener('dispose',()=>retired++)
  publish(new Map())
  assert.equal(retired,2)
  assert.deepEqual(publish(tiles()),original)
  assert.ok(mesh(keys[0]).material===before)
})

test('light stone follows the photographed zebra bars, leaving adjacent white markings alone',()=>{
  const apply=historicCrossings(new MeshStandardMaterial())
  for(const [id,x,z,dir] of [[3715,-359.3,62.7,-1.8614],[18901,-450.6,57.8,.721],
    [18901,-399.9,8.4,.7942],[2540,-550.8,-.9,1.437],[2540,-412.5,-19.6,1.4372]]){
    const r=segments.get(id).find(q=>q.x===x||q.u===x)
    const crossing={x,z,dir,length:3.016,half:r.width/2}
    const road={...r,crossings:[crossing]}
    const bars=stripes({...r,lanes:1},[crossing])
    const extra=bar(x+8,z,dir,.3,2)
    const positions=drape(grid,[...bars,extra],area)
    const g=geometry(positions)
    assert.ok(apply(g,[road,road]).isMeshStandardNodeMaterial)
    const uv=g.attributes.historicPaving
    const end=drape(grid,bars,area).length/3
    assert.ok(end>0&&end<uv.count)
    for(let i=0;i<uv.count;i++) assert.equal(uv.getZ(i),i<end?1:0)
    const other=geometry(positions)
    apply(other,[{...road,way:23}])
    assert.ok(!other.hasAttribute('historicPaving'))
  }
})

test('warm crossing highlights saturate without cyan flecks or unfilled atlas pixels',()=>{
  const road=segments.get(3715)[0]
  const g=geometry(roadMesh(grid,[road],0,area))
  const material=cobbles(g,[road],grid,area)
  let atlas
  material.colorNode.traverse(node=>{
    if(node.isTextureNode&&node.value!==map) atlas=node.value.image
  })
  assert.ok(atlas?.data instanceof Uint8Array)
  let worst=0,holes=0,highlights=0
  for(let i=0;i<atlas.data.length;i+=4){
    const r=atlas.data[i],g=atlas.data[i+1],b=atlas.data[i+2]
    worst=Math.max(worst,Math.abs(r-g),Math.abs(g-b))
    if(!atlas.data[i+3]) holes++
    if(r===255) highlights++
  }
  assert.ok(highlights>0)
  assert.equal(holes,0)
  assert.ok(worst<40,'Unexpected colour cast in a stone texel')
})
