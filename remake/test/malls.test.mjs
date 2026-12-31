import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {cityMeshes} from '../dist/cityMeshes.js'
import {Finish} from '../sites/finishes.mjs'
import {furniture} from '../dist/scenery.js'
import {frame,pointInRing} from '../../src/core/math.js'
import {distribute,spatialIndex} from '../world-compiler.mjs'
import {reconcile} from '../compiler/reconcile.mjs'
import {decode,encode,History,identity} from '../dist/authoring.js'
import {cellBaker} from '../dist/cellBaker.js'
import {cellSize} from '../dist/cells.js'
import {bounds} from '../dist/district.js'
import {cutGallery} from '../dist/mallGround.js'
import {bakeStore,floorName,shopDisplays,shopFinishes,cellStores,galleryAt,galleryHeight,mallFloors,malls,units} from '../dist/malls.js'
import {project} from '../dist/preview.js'
import {grade,groundMesh} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {importCity} from './compiled-city.mjs'
import {elevationProbe} from './landmark-elevation.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const {chunks,metadata:{grid}}=importCity()
const bake=cellBaker(grid),support=elevationProbe(grid,chunks)
const point=([x,z])=>({x,z})
const tenant={name:'Loja da Praça',category:'Gifts',tint:0x418572}
const add={kind:'store',tenant},remove={kind:'store',tenant:null}

test('store overrides retain stable identities, reject missing units and validate each tenant',()=>{
  const key='store/nova/0-ikea'
  const roundtrip=(store,edit)=>decode(encode(new Map([[store,edit]])))
  assert.deepEqual(roundtrip(key,add).get(key),add)
  assert.deepEqual(roundtrip(key,remove).get(key),remove)
  const custom={kind:'store',tenant:{...tenant,frontage:'Window',stock:'Full'}}
  assert.deepEqual(roundtrip(key,custom).get(key),custom)
  assert.throws(()=>roundtrip('store/nova/unknown',add))
  for(const invalid of [{name:''},{name:'  '},{name:'A\nB'},{name:'a'.repeat(53)},
    {category:'unknown'},{finish:'brick'},{display:null},{stock:'deep'},{frontage:null},{tint:0x1000000},{tint:-1},{tint:1.5}]){
    assert.throws(()=>roundtrip(key,{kind:'store',tenant:{...tenant,...invalid}}))
  }
})

test('published store floors agree with the directory and minimap labels',()=>{
  for(const [id,label] of [['bragashopping/1-anchor',0],['bragaparque/0-primark',1],['bragaparque/1-trincas',2],
    ['nova/0-worten',0],['nova/1-stradivarius',1],['nova/2-h3',2],['minho/0-pluricosmetica',0]]){
    const q=units.get('store/'+id)
    assert.equal(floorName(q.mall,q.level),'Floor '+label)
  }
})

test('photographed shop lettering disappears when a tenant changes',()=>{
  for(const key of ['bragaparque/1-zara-man','bragaparque/1-trincas','nova/0-ikea']){
    const unit=units.get('store/'+key)
    const shop=bakeStore(unit,0,unit.tenant)
    const changed=bakeStore(unit,0,{...unit.tenant,name:'Novo'})
    assert.notDeepEqual(shop.positions,changed.positions)
    assert.deepEqual(shop.walk,changed.walk)
  }
})

test('custom materials and displays survive a draft round trip across all kinds of shop',()=>{
  for(const id of ['bragaparque/1-zara-man','nova/2-oakberry','minho/0-a-ritinha']){
    const q=units.get('store/'+id)
    for(const display of shopDisplays){
      let last
      for(const finish of shopFinishes){
        const tenant={...q.tenant,finish,display}
        const edits=new Map([[q.key,{kind:'store',tenant}]])
        assert.deepEqual(decode(encode(edits)),edits)
        const p=bakeStore(q,0,tenant)
        assert.ok(!p.masonry.includes(0)&&p.positions.every(Number.isFinite))
        if(last) assert.deepEqual(p.walk,last.walk)
        last=p
      }
    }
  }
})

for(const [id,{site,plan,name}] of malls){
  const cells=[...chunks].filter(([,chunk])=>chunk.buildings.some(b=>b.id===id)).map(([key])=>key)
  const host=chunks.get(cells[0]).buildings.find(b=>b.id===id)
  const building=bake(host),g=building.mall
  const ray=landmarkRay(building,{x:0,z:0,angle:0},0)
  const tiles=cells.map(key=>({roads:[],packets:[building,...cellStores(key,grid)]}))
  const initial=project(tiles,new Map(),new Map(),grid).active
  const city=mallFloors([...initial.values()]),ground=new Walls(city.ground)
  const walls=(p,y)=>city.walls(p,y)??ground
  const shops=[...units.values()].filter(q=>q.building===id)

  if(site.id==='minho') test('Minho reading lamps sit on the east lounge ends and leave both aisles open',()=>{
    const at=frame(site.x,site.z,site.angle)
    const local=landmarkRay(building,site,g.base)
    for(const u of [90.795,107.795]){
      assert.ok(Math.abs(local.hit(u,2,-16,0,-1,0).y-1.5865)<.01)
      assert.equal(ground.clear(point(at(u,-16))),false)
      for(const z of [-17,-15]) assert.ok(ground.clear(point(at(u,z))))
    }
  })

  test(name+' uses its polished floor finish only on supported interior decks',()=>{
    const expected={bragaparque:Finish.limestoneTile,nova:Finish.graphiteTile,minho:Finish.travertineTile,bragashopping:Finish.limestoneTile}[site.id]
    const levels=new Set()
    for(let i=0;i<building.masonry.length;i++){
      if(building.masonry[i]!==expected) continue
      const level=(building.positions[3*i+1]-g.base)/g.rise
      assert.ok(Math.abs(level-Math.round(level))<.001)
      levels.add(Math.round(level))
    }
    assert.deepEqual(levels,new Set(g.floors.keys()))
  })

  test(name+' cuts the full gallery out of the survey across its cell seams',()=>{
    let area=0
    const r=g.ring
    for(let i=0,j=r.length-2;i<r.length;j=i,i+=2) area+=r[j]*r[i+1]-r[i]*r[j+1]
    let removed=cells.length*cellSize*cellSize
    for(const key of cells){
      const {positions,indices}=groundMesh(grid,bounds(key))
      const p=cutGallery(grid,positions,indices,r)
      for(let j=0;j<p.length;j+=9){
        const [x,y,z,u,,v,a,,b]=p.slice(j,j+9)
        assert.ok(Math.abs(y-grade(grid,x,z))<.001)
        removed-=Math.abs((u-x)*(b-z)-(a-x)*(v-z))/2
      }
    }
    assert.ok(Math.abs(removed-Math.abs(area)/2)<.01,'Terrain cut area '+removed+' vs '+area/2)
  })

  test(name+' has two-way street access and a supported, clear approach to each tenant',()=>{
    const at=frame(site.x,site.z,site.angle)
    const entries=site.id==='bragashopping'?[[-2.83,0],[2.83,0]]:site.id==='minho'?[[0,0],[117.46,1.254]]:[[0,site.id==='bragaparque'?-5.6:0]]
    for(const [u,v] of entries) for(const side of [-1.4,0,1.4]){
      const outside=point(at(u+side,v+3)),inside=point(at(u+side,v-3))
      assert.equal(galleryAt(city.galleries,outside.x,outside.z),undefined)
      assert.equal(galleryAt(city.galleries,inside.x,inside.z),g)
      for(const [a,b] of [[outside,inside],[inside,outside]]){
        const stop=ground.move(a,b.x-a.x,b.z-a.z)
        assert.ok(Math.hypot(stop.x-b.x,stop.z-b.z)<.001)
      }
      const street=support(...at(u+side,v+.12)).y
      assert.ok(Math.abs(street-g.base)<.2,'Unsupported threshold at '+[u+side,v])
      const hit=ray.hit(inside.x,g.base+1.7,inside.z,0,-1,0)
      assert.ok(Math.abs(hit.y-g.base)<.02)
    }
    assert.equal(initial.size,shops.length+1)
    for(const q of shops){
      const packet=initial.get(q.row),at=frame(q.x,q.z,q.angle)
      assert.equal(identity(packet.source),q.key)
      const y=packet.source.base
      assert.equal(y,g.base+q.level*g.rise)
      assert.equal(packet.positions.length,3*packet.emission.length)
      assert.ok(packet.positions.every(Number.isFinite)&&packet.normals.every(Number.isFinite))
      if(!q.tenant) continue
      assert.ok(!packet.masonry.includes(0),q.key)
      assert.ok(packet.indices.length&&packet.indices.every(i=>i<packet.positions.length/3))
      const approach=point(at(0,.6))
      assert.ok(walls(approach,y).clear(approach),q.key)
      if(!q.kiosk&&q.tenant.category!=='Dining'){
        const inside=point(at(0,-1))
        const next=walls(approach,y).move(approach,inside.x-approach.x,inside.z-approach.z)
        assert.ok(Math.hypot(inside.x-next.x,inside.z-next.z)<.001,q.key)
        assert.equal(city.label(g,inside,y),q.tenant.name,q.key)
      }
    }
  })

  if(plan.levels>1) test(name+' changes collision floors continuously over visible treads in both directions',()=>{
    assert.equal(g.floors.length,plan.levels)
    assert.equal(new Set(g.stairs.map(([level])=>level)).size,plan.levels-1)
    for(const [l,x,z,u,v] of g.stairs){
      const bottom=g.base+l*g.rise,top=bottom+g.rise
      const at=t=>({x:x+t*(u-x),z:z+t*(v-z)})
      for(const reverse of [false,true]){
        let y=reverse?top:bottom
        for(let i=-1;i<=38;i++){
          const p=at(((reverse?37-i:i)+.5)/38)
          assert.ok(walls(p,y).clear(p))
          const h=galleryHeight(g,p.x,p.z,y)
          assert.ok(Math.abs(h-y)<.18)
          if(!reverse&&[4,18,31].includes(i)){
            const hit=ray.hit(p.x,top+.5,p.z,0,-1,0)
            assert.ok(Math.abs(hit.y-h)<.005,'Blocked stair opening at '+[p.x,p.z,l])
          }
          y=h
        }
        assert.ok(Math.abs(y-(reverse?bottom:top))<.001)
      }
    }
  })

  if(site.id==='bragashopping') test('BragaShopping leases follow the stepped host without crossing other shops',()=>{
    // Sample whole edges because the host turns inward at the west court
    // and again on the east wall near Rua de Santo André.
    const leases=shops.map(q=>({q,ring:initial.get(q.row).rings[0]}))
    for(const {q,ring} of leases){
      const neighbours=leases.filter(p=>p.q!==q&&p.q.level===q.level)
      for(let i=0;i<ring.length;i+=2){
        const j=(i+2)%ring.length,dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1]
        const n=Math.ceil(Math.hypot(dx,dz)*4)
        for(let k=0;k<=n;k++){
          const x=ring[i]+dx*k/n,z=ring[i+1]+dz*k/n
          assert.ok(pointInRing(x,z,host.rings[0]),q.key)
          for(const other of neighbours){
            // Adjacent shops may share a wall.
            if(!pointInRing(x,z,other.ring)) continue
            assert.ok([-.01,.01].some(a=>[-.01,.01].some(b=>!pointInRing(x+a,z+b,other.ring))),
              q.key+' crosses '+other.q.key)
          }
        }
      }
    }
  })

  if(site.id==='bragashopping') test('Avenida Central reaches the rear market and both western arcades',()=>{
    const at=frame(site.x,site.z,site.angle)
    // Owner floor 0 identifies the large Santo André end unit as Pingo Doce.
    // Preserve its edit key even though the old inferred floor was incorrect.
    const market=units.get('store/bragashopping/1-anchor')
    assert.equal(market.level,0)
    assert.equal(city.label(g,point(at(-23,-159)),g.base),'Pingo Doce')
    assert.equal(g.holes[1].length-g.stairs.length,3)
    assert.equal(g.stairs.length,4)
    function check(level,points){
      const y=g.base+level*g.rise,route=points.map(([u,v])=>point(at(u,v)))
      for(const path of [route,[...route].reverse()]){
        let p=path[0]
        for(const q of path.slice(1)){
          p=walls(p,y).move(p,q.x-p.x,q.z-p.z)
          assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.001,'Blocked before '+JSON.stringify(q))
          assert.equal(galleryHeight(g,p.x,p.z,y),y)
        }
      }
    }
    check(0,[[2.83,1],[2.83,-35],[-1.6,-35],[-1.6,-68],[-4.8,-68],[-4.8,-86],
      [-5,-86],[-5,-128],[-23,-128],[-23,-136]])
    check(0,[[-5,-86],[-51,-86],[-51,-77],[-48,-77],[-48,-59],[-51,-59]])
    check(1,[[-2.83,-32],[-1.6,-32],[-1.6,-68],[-4.8,-68],[-4.8,-85.5],[-51,-85.5],[-51,-79]])
    check(1,[[-4.8,-85.5],[-5,-85.5],[-5,-131],[-8,-131],[-8,-150],[-5,-150]])
  })

  test(name+' reviewed and local edits follow one unit through undo, eviction and rebaking',()=>{
    const shared=shops.find(q=>q.tenant&&!q.kiosk&&q.tenant.category!=='Dining'&&
      tiles.filter(t=>t.packets.some(p=>p.row===q.row)).length>1)
    const vacant=shops.find(q=>!q.tenant)
    const bay=shops.find(q=>!q.tenant&&!q.kiosk)
    assert.ok(shared&&vacant&&bay)
    const open=project(tiles,new Map([[bay.key,add]]),initial,grid).active
    const doorway=point(frame(bay.x,bay.z,bay.angle)(0,-1))
    const bayY=g.base+bay.level*g.rise
    const reopened=mallFloors([...open.values()])
    assert.ok(!walls(doorway,bayY).clear(doorway))
    assert.ok((reopened.walls(doorway,bayY)??new Walls(reopened.ground)).clear(doorway))
    assert.equal(open.get(shared.row),initial.get(shared.row))
    // The compiler indexes shared source objects before JSON cloning.
    const index=spatialIndex(new Map(cells.map(key=>[key,{buildings:[host],roads:[]}])))
    const reviewed=new Map([[shared.key,remove],[vacant.key,add]])
    assert.deepEqual(reconcile(index,reviewed).proposal,reviewed)
    const byCell=distribute(index,cells,reviewed)
    for(const key of cells) assert.deepEqual(new Map(Object.entries(byCell.get(key))),reviewed)
    let active=initial
    const apply=edits=>{active=project(tiles,new Map([...reviewed,...edits]),active,grid).active}
    const history=new History(new Map(),apply)
    const blocked=(q,depth)=>!new Walls(active.get(q.row).walk).clear(point(frame(q.x,q.z,q.angle)(0,depth)))
    assert.ok(!blocked(shared,0)&&!blocked(vacant,-1))
    apply(history.edits)
    assert.equal(active.size,initial.size)
    assert.ok(blocked(shared,0)&&blocked(vacant,-1))
    assert.ok(blocked(shared,-1),'A shuttered shop cannot trap the player behind its entrance')
    const edited=mallFloors([...active.values()])
    const draw=(city,l)=>{
      const paths=[]
      const canvas=new Proxy({}, {get:(_,key)=>(...args)=>paths.push([key,...args])})
      city.map(g,g.base+l*g.rise)(canvas,x=>x,z=>z)
      return paths
    }
    assert.notDeepEqual(draw(edited,vacant.level),draw(city,vacant.level))
    if(plan.levels>1) assert.notDeepEqual(draw(city,0),draw(city,1))
    history.set(shared.key,add)
    assert.deepEqual(active.get(shared.row).tenant,tenant)
    assert.ok(!blocked(shared,0))
    assert.notDeepEqual(active.get(shared.row).colors,initial.get(shared.row).colors)
    history.undo()
    assert.ok(blocked(shared,0))
    history.redo()
    assert.ok(!blocked(shared,0))
    history.set(vacant.key,remove)
    assert.ok(!blocked(vacant,-1))
    assert.equal(active.get(vacant.row).positions.length,0)
    const saved=decode(encode(history.edits))
    const empty=project([],saved,active,grid).active
    assert.equal(empty.size,0)
    const reloaded=cells.map(key=>({roads:[],packets:[bake(host),...cellStores(key,grid)]}))
    const fresh=project(reloaded,new Map([...reviewed,...saved]),empty,grid).active
    assert.equal(fresh.size,initial.size)
    for(const q of [shared,vacant]){
      assert.deepEqual(fresh.get(q.row).walk,active.get(q.row).walk)
      assert.deepEqual(fresh.get(q.row).colors,active.get(q.row).colors)
    }
  })
}

test('evicting tiles fully covered by a mall leaves shared surfaces alive',()=>{
  const city=cityMeshes(new Scene(),null,grid)
  const tile={layers:[new Float32Array()],indices:new Uint16Array(),pixels:new Uint8Array(),roads:[],
    scenery:furniture(grid,[],'16,-9')}
  const other={...tile,layers:[...tile.layers,new Float32Array(),new Float32Array(9)]}
  city.publishSurfaces(new Map([['16,-9',tile],['16,-8',other]]),new Map())
  assert.equal(city.surfaces.get('16,-9').length,0)
  const mesh=city.surfaces.get('16,-8')[0]
  let released=false
  mesh.material.addEventListener('dispose',()=>assert.fail('shared surface released'))
  mesh.geometry.addEventListener('dispose',()=>released=true)
  city.publishSurfaces(new Map(),new Map())
  assert.equal(city.surfaces.size,0)
  assert.ok(released)
})
