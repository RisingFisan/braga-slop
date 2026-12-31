import {BufferAttribute,BufferGeometry,DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {History,identity,ownerKey,profile,encode,decode,canEdge} from '../dist/authoring.js'
import {project,roadAt} from '../dist/preview.js'
import {Network} from '../dist/lanes.js'
import {Walls} from '../dist/walk.js'
import {bake} from '../dist/buildings.js'
import {locateCafe,point,access,walkingHeight} from '../dist/cafe.js'
import {frontage} from '../dist/shopfront.js'
import {site} from '../dist/crossing.js'

const road={id:1,kind:2,x:80,z:10,u:116,v:10,width:6,activity:{flags:0,lanes:2,limit:40,info:0,sides:0}}
const edit={kind:'kerb',side:1,inset:.65}
const rings=[[-6,-14,0,-15,6,-14,6,0,-6,0]]
const cafe=locateCafe(rings[0],()=>0)
const building={rings,venue:cafe,id:33,row:2,floors:2,base:0,low:0,roof:false,height:7}
const facade={kind:'facade',tint:0xd9c215,door:1.2}
test('saved edits survive a reindex and reject invalid units, versions, widths and colours',()=>{
  const text=encode(new Map([[identity(road),edit],[identity(building),facade]]))
  const changes=decode(text)
  assert.deepEqual(changes.get(identity({...road,id:4432})),edit)
  assert.deepEqual(changes.get(identity({...building,row:4})),facade)
  assert.equal(changes.get(identity({...road,x:81})),undefined)
  for(const [a,b] of [['metres','feet'],['"version": 1','"version": 2'],['0.65','-1'],['1.2','10'],[String(facade.tint),'999999999']])
    assert.throws(()=>decode(text.replace(a,b)))
})
test('failed edits leave undo history and published overrides untouched',()=>{
  let blocked=false
  const history=new History(new Map(),()=>{if(blocked) throw Error('occupied')})
  history.set(road,edit)
  blocked=true
  assert.throws(()=>history.undo())
  assert.throws(()=>history.set(building,facade))
  assert.equal(history.edits.size,1)
  assert.ok(history.canUndo&&!history.canRedo)
  blocked=false
  history.undo()
  assert.equal(history.edits.size,0)
  history.redo()
  assert.deepEqual(history.edits.get(identity(road)),edit)
})
test('one kerb spanning two cells drives picked segment, geometry, collision and lane positions',()=>{
  const tiles=[0,1].map(()=>({roads:[road],packets:[]}))
  assert.equal(roadAt([road],97,11,false),road)
  assert.ok(!roadAt([road],97,14,false))
  const {network,kerbs}=project(tiles,new Map([[identity(road),edit]]),new Map())
  assert.equal(kerbs.size,1)
  const [{pieces:[block]}]=kerbs.values()
  assert.deepEqual(block.from,[[82,12.35],[82,13]])
  assert.deepEqual(block.to,[[114,12.35],[114,13]])
  for(const radius of [.36,1]){
    const walls=new Walls([block],radius)
    const p=walls.move({x:96,z:10},0,6)
    assert.ok(Math.abs(p.z-12.35+radius)<.001)
  }
  const old=new Network(tiles).lanes,lanes=new Network(network).lanes
  assert.equal(lanes.length,2)
  lanes.forEach((lane,i)=>{
    assert.equal(lane.from,old[i].from)
    assert.ok(lane.start.z<old[i].start.z)
  })
  assert.equal(road.edge,undefined)
  assert.ok(!canEdge({...road,width:2}))
  const a=site(-32,0),b=site(-24,0)
  assert.ok(!profile({...road,...a,u:b.x,v:b.z},edit))
})
test('door edits rebake one shared host, preserve neighbouring packets and undo cleanly',()=>{
  const original=bake(building)
  const other=bake({...building,id:52,row:3,venue:undefined})
  const tiles=[{roads:[],packets:[original,other]},{roads:[],packets:[original]}]
  const edits=new Map([[identity(building),facade]])
  const {active}=project(tiles,edits,new Map())
  const changed=active.get(2)
  assert.equal(active.size,2)
  assert.equal(active.get(3),other)
  assert.notDeepEqual(changed.colors,original.colors)
  const near=point(cafe,.5,0)
  assert.ok(new Walls(original.walk).clear(near))
  assert.ok(!new Walls(changed.walk).clear(near))
  assert.ok(new Walls(changed.walk).clear(point(cafe,0,0)))
  assert.equal(project(tiles,edits,active).active.get(2),changed)
  assert.equal(project(tiles,new Map(),active).active.get(2),original)
})

test('entrance layout, walk surface and counter route agree for both sides and all stair counts',()=>{
  const base=bake(building)
  let previous=new Map()
  for(const steps of [0,1,2]) for(const offset of [-.6,.6]){
    const edits=decode(encode(new Map([[identity(building),{...facade,steps,offset}]])))
    const {active}=project([{packets:[base],roads:[]}],edits,previous)
    const packet=active.get(building.row),c=packet.source.venue
    const walls=new Walls(packet.walk)
    assert.equal(c.offset,offset)
    assert.equal(c.steps,steps)
    assert.equal(frontage(c,4).right-frontage(c,4).left,1.2)
    assert(!walls.clear(point(c,0,0)))
    const path=access(c)
    const street={...road,x:-5,u:5,z:3,v:3,kind:6,width:3}
    const network=new Network([{roads:[street]}])
    assert.deepEqual(network.approach(path,walls).slice(1),Object.values(path))
    assert.equal(network.approach(path,new Walls([building])),undefined)
    for(let i=0;i<steps;i++){
      const p=point(c,offset,-(i+.5)*.34)
      assert.equal(walkingHeight(c,p.x,p.z,0),c.y-i*.14)
    }
    assert.equal(walkingHeight(c,path.inside.x,path.inside.z,0),c.y)
    previous=active
  }
  for(const invalid of [{steps:3},{steps:.5},{offset:-.7},{offset:null}]){
    assert.throws(()=>decode(encode(new Map([[identity(building),{...facade,...invalid}]]))))
  }
})

test('one offset edit moves visible jambs, collision and the entry path together',()=>{
  const base=bake(building)
  const tiles=[{packets:[base],roads:[]}]
  const shifted={...facade,offset:.6}
  const move=value=>new Map([[identity(building),value]])
  const street={...road,x:-5,u:5,z:3,v:3,kind:6,width:3}
  const network=new Network([{roads:[street]}])
  const history=new History(move(facade),refresh)
  let previous=new Map()
  function refresh(edits){
    previous=project(tiles,edits,previous).active
    const packet=previous.get(building.row),c=packet.source.venue
    const walls=new Walls(packet.walk)
    const geometry=new BufferGeometry()
    geometry.setAttribute('position',new BufferAttribute(packet.positions,3))
    geometry.setIndex(new BufferAttribute(packet.indices,1))
    const material=new MeshBasicMaterial({side:DoubleSide})
    const mesh=new Mesh(geometry,material)
    const path=network.approach(access(c),walls)
    const expected=edits.get(identity(building)).offset??0
    assert.deepEqual(path[2],point(cafe,expected,0))
    for(const u of [-.09,.69]){
      const p=point(cafe,u,-1)
      const ray=new Raycaster(new Vector3(p.x,cafe.y+1.7,p.z),new Vector3(cafe.sin,0,-cafe.cos),0,1.3)
      assert.equal(ray.intersectObject(mesh).length===0,Math.abs(u-expected)<.2)
      assert.equal(walls.clear(point(cafe,u,0)),Math.abs(u-expected)<.2)
    }
    geometry.dispose()
    material.dispose()
  }
  refresh(history.edits)
  history.set(building,shifted)
  history.undo()
  history.redo()
  previous.clear()
  refresh(decode(encode(history.edits)))
})

test('all 226 authored city records still decode unchanged (house kit golden test)',()=>{
  const text=readFileSync(new URL('../world/authored/city.json',import.meta.url),'utf8')
  const raw=JSON.parse(text)
  const edits=decode(text)
  assert.equal(Object.keys(raw.edits).length,226)
  assert.equal(edits.size,226)
  // March 2024 owner views looking east and north across Robert Smith.
  const fronts=[178313003,178313016].map(id=>edits.get('building/'+id))
  assert.deepEqual(fronts.map(f=>f.storeys),[4,9])
  assert.ok(fronts.every(f=>f.roofFinish==='Flat terrace'))
  // Decoding preserves every record's JSON content exactly. decode may add
  // undefined optional fields, which JSON drops again on encode.
  for(const [key,value] of Object.entries(raw.edits))
    assert.equal(JSON.stringify(edits.get(key)),JSON.stringify(value),key)
  assert.deepEqual([...decode(encode(edits))],[...edits])
})

test('house records round-trip with catalogue-validated overrides only',()=>{
  const full={kind:'house',archetype:'modern-flat',front:{angleRad:0,edge:'auto'},
    massing:{homes:2,eaves:8.321,floors:3},facade:{tint:13355200,finish:'limestone'},
    roof:{type:'flat',solar:'pv'},openings:{door:'auto',garage:true},
    garden:{gateAlignment:-7.189,wallType:'stucco',wallHeight:1.39},entrances:[-1,1]}
  const ring='house/ring:-1483.11,2691.52,-1472.57,2681.61,-1463.82,2690.87,-1474.54,2700.79'
  const minimal={kind:'house',archetype:'garden-shed'}
  const directed={kind:'house',archetype:'corner-villa',front:{angleRad:1.5708,edge:[0,0,10,0]}}
  const matched={kind:'house',archetype:'terrace-bold',massing:{homes:2},entrances:[1,-1]}
  const variant={kind:'house',archetype:'modern-flat',variant:'quarry',facade:{tint:13355200}}
  const text=encode(new Map([['house/1354968119',full],[ring,minimal],
    ['house/1288991567',directed],['house/1354968101',matched],['house/159151909',variant]]))
  const edits=decode(text)
  assert.deepEqual(edits.get('house/1354968119'),full)
  assert.deepEqual(edits.get(ring),minimal)
  assert.deepEqual(edits.get('house/1288991567'),directed)
  assert.deepEqual(edits.get('house/1354968101'),matched)
  assert.deepEqual(edits.get('house/159151909'),variant)
  assert.deepEqual([...decode(encode(edits))],[...edits])
  assert.equal(ownerKey('house/1354968119'),'building/1354968119')
  assert.equal(ownerKey(ring),'building/-1483.11,2691.52,-1472.57,2681.61,-1463.82,2690.87,-1474.54,2700.79')
  assert.equal(ownerKey('building/5'),'building/5')
  assert.equal(ownerKey('road/1,2,3,4,5,6'),'road/1,2,3,4,5,6')
})

test('house records reject malformed keys, unknown archetypes and fields, and out-of-range overrides',()=>{
  const house=(key,edit)=>decode(encode(new Map([[key,edit]])))
  const valid={kind:'house',archetype:'modern-flat'}
  for(const key of ['house/abc','house/','house/12a','house/ring:','house/ring:1,2,3','house/ring:1,2,3,4,5',
    'house/ring:1,2,3,4,5,x','xhouse/123','house/123/extra','House/123','building/123','road/1,2,3,4,5,6'])
    assert.throws(()=>house(key,valid),/house/i,key)
  const bad=[
    [{...valid,archetype:'ribbon'},/Unknown house archetype/],
    [{...valid,archetype:'modern'},/Unknown house archetype/],
    [{...valid,archetype:42},/Unknown house archetype/],
    [{...valid,variant:'cream'},/Unknown house variant/],
    [{...valid,variant:42},/Unknown house variant/],
    [{...valid,surprise:1},/Unknown house field/],
    [{...valid,front:{angleRad:0,surprise:1}},/Unknown house front field/],
    [{...valid,front:{angleRad:7}},/front angle/],
    [{...valid,front:{angleRad:'0'}},/front angle/],
    [{...valid,front:{edge:[0,0,10]}},/front edge/],
    [{...valid,front:{edge:[0,0,null,0]}},/front edge/],
    [{...valid,front:{edge:'left'}},/front edge/],
    [{...valid,front:'auto'},/Invalid house front/],
    [{...valid,massing:{homes:0}},/massing.homes/],
    [{...valid,massing:{homes:9}},/massing.homes/],
    [{...valid,massing:{homes:1.5}},/massing.homes/],
    [{...valid,massing:{floors:0}},/massing.floors/],
    [{...valid,massing:{floors:5}},/massing.floors/],
    [{...valid,massing:{eaves:2.3}},/massing.eaves/],
    [{...valid,massing:{eaves:12.1}},/massing.eaves/],
    [{...valid,massing:[]},/Invalid house massing/],
    [{...valid,facade:{tint:0x1000000}},/facade.tint/],
    [{...valid,facade:{tint:-1}},/facade.tint/],
    [{...valid,facade:{finish:'wood'}},/facade.finish/],
    [{...valid,facade:{trim:'gold'}},/facade.trim/],
    [{...valid,facade:{base:2.6}},/facade.base/],
    [{...valid,facade:{surprise:1}},/unknown house field facade.surprise/],
    [{...valid,roof:{type:'pitched'}},/roof.type/],
    [{...valid,roof:{rise:2.6}},/roof.rise/],
    [{...valid,roof:{overhangFront:1.7}},/roof.overhangFront/],
    [{...valid,roof:{solar:'thermal'}},/roof.solar/],
    [{...valid,roof:{parapet:1}},/roof.parapet/],
    [{...valid,openings:{door:'middle'}},/openings.door/],
    [{...valid,openings:{windowStyle:'round'}},/openings.windowStyle/],
    [{...valid,openings:{windowSpacing:4.6}},/openings.windowSpacing/],
    [{...valid,openings:{balcony:'open'}},/openings.balcony/],
    [{...valid,openings:{garage:'yes'}},/openings.garage/],
    [{...valid,garden:{wallHeight:2.3}},/garden.wallHeight/],
    [{...valid,garden:{wallColour:0x1000000}},/garden.wallColour/],
    [{...valid,garden:{wallType:'stone'}},/garden.wallType/],
    [{...valid,garden:{gateType:'swing'}},/garden.gateType/],
    [{...valid,garden:{gateAlignment:null}},/garden.gateAlignment/],
    [{...valid,garden:{planting:'cactus'}},/garden.planting/],
    [{...valid,garden:{driveway:1}},/garden.driveway/],
    [{...valid,entrances:[1,1]},/entrances/],
    [{...valid,entrances:[0]},/entrances/],
    [{...valid,entrances:'left'},/entrances/],
    [{...valid,massing:{homes:2},entrances:[1]},/entrances/],
    [{...valid,massing:{homes:2},entrances:[1,-1,1]},/entrances/],
  ]
  for(const [edit,expected] of bad) assert.throws(()=>house('house/1354968119',edit),expected)
})
