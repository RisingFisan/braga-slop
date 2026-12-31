import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {readFileSync} from 'node:fs'
import {bake} from '../dist/buildings.js'
import {decode,facade,identity} from '../dist/authoring.js'
import {grade} from '../dist/terrain.js'
import {importCity} from './compiled-city.mjs'
import {landmarkKey,world} from '../dist/world.js'
import {Network,along} from '../dist/lanes.js'
import {overlaps} from '../dist/activity.js'
import {furniture} from '../dist/scenery.js'
import {Walls} from '../dist/walk.js'
import {windowAt} from '../dist/cells.js'

test('centre and station paths clear buildings and furniture, pickup walk stays out of opposing traffic',()=>{
  const {chunks,metadata}=importCity()
  const {walk,fromCafe,fromAvenue,loop}=world.centre
  const lines=[walk,fromCafe,fromAvenue,loop,world.station.walk,[...world.station.walk].reverse()]
  const keys=new Set(lines.flat().flatMap(([x,z])=>windowAt(x,z)))
  const tiles=[...keys].map(k=>chunks.get(k))
  const buildings=new Map(tiles.flatMap(t=>t.buildings).map(b=>[b.row,b]))
  const shapes=[...[...buildings.values()].flatMap(b=>landmarkKey(b)!==undefined?bake(b,metadata.grid).walk:[b]),
    ...[...keys].flatMap(k=>furniture(metadata.grid,chunks.get(k).props,k).blocks)]
  for(const path of lines){
    const walls=new Walls(shapes,path===loop?.92:.36)
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i]
      const end=walls.move({x,z},u-x,v-z,false)
      assert.ok(walls.clear({x,z})&&Math.hypot(end.x-u,end.z-v)<.001,'Blocked path at '+[x,z,u,v])
    }
  }
  const lanes=new Network(tiles).lanes.filter(l=>l.road===9973&&!l.foot)
  assert.ok(lanes.length)
  // Along Rua Dom Frei Caetano Brandão, check both vehicle lanes between
  // junctions. At intersections the player still needs to wait for a gap.
  const [[x,z],[u,v]]=fromCafe.slice(1)
  for(let i=1;i<10;i++){
    const p={x:x+(u-x)*i/10,z:z+(v-z)*i/10,foot:true,a:0}
    for(const lane of lanes) for(let j=0;j<=100;j++)
      assert.ok(!overlaps(p,{...along(lane,j/100),a:lane.heading,foot:false}))
  }
})

test('Porta Nova streams once with solid piers and an open passage from either side',async()=>{
  const {BufferGeometry,BufferAttribute,Mesh,Raycaster,Vector3}=await import('three')
  const {sampleGrid}=await import('../dist/terrain.js')
  const grid=sampleGrid(()=>0)
  const {x,z,angle}=world.portaNova
  const [owner,...nearby]=windowAt(x,z)
  const bake=key=>furniture(grid,[],key)
  for(const key of nearby) assert.ok(new Walls(bake(key).blocks).clear({x:x+2.83*Math.cos(angle),z:z+2.83*Math.sin(angle)}))
  const arch=bake(owner)
  const piers=arch.blocks.filter(b=>b.rings[0].some((n,i,p)=>i%2===0&&Math.hypot(n-x,p[i+1]-z)<4))
  assert.equal(piers.length,2)
  assert.deepEqual(bake(owner),arch)
  const walls=new Walls(arch.blocks)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(arch.positions,3))
  geometry.setIndex(new BufferAttribute(arch.indices,1))
  const mesh=new Mesh(geometry)
  const ceiling=new Raycaster(new Vector3(x,0,z),new Vector3(0,1,0)).intersectObject(mesh)
  assert.ok(ceiling[0]?.distance>6.6&&ceiling[0].distance<6.8)
  for(const side of [-1,1]){
    const c=side*Math.cos(angle),s=side*Math.sin(angle)
    assert.ok(!walls.clear({x:x+c*2.83,z:z+s*2.83}))
    for(let i=0;i<40;i++) assert.ok(walls.clear({x:x-s*i/10,z:z+c*i/10}))
    const hits=h=>new Raycaster(new Vector3(x-s*5,h,z+c*5),new Vector3(s,0,-c)).intersectObject(mesh)
    assert.equal(hits(1.7).length,0)
    assert.ok(hits(7.1).some(hit=>hit.distance<4))
  }
})


test('decorative door leaves clear the street across the imported district',t=>{
  const {chunks,metadata:{grid}}=importCity()
  const edits=decode(readFileSync(new URL('../world/authored/city.json',import.meta.url),'utf8'))
  const seen=new Set()
  const plain=new Color(0x57453b),green=new Color(0x24574c),arched=new Color(0x532e2b)
  let checked=0,gate=false
  for(const tile of chunks.values()) for(const source of tile.buildings){
    if(seen.has(source.row)) continue
    seen.add(source.row)
    const edit=edits.get(identity(source))
    const b=edit?facade(source,edit):source
    const leaf=!b.finish?plain:b.finish.startsWith('Arched')?arched:green
    const {positions:p,colors:c,indices}=bake(b,grid)
    // Each face owns its vertices. Check the horizontal base of a door
    // panel, excluding shutters and narrow mouldings in the same colour.
    for(let k=0;k<indices.length;k+=3){
      if(indices[k]!==indices[k+3]) continue
      const i=indices[k]*3
      if(Math.abs(c[i]-leaf.r)>1e-6||Math.abs(c[i+1]-leaf.g)>1e-6||Math.abs(c[i+2]-leaf.b)>1e-6) continue
      const x=p[i],y=p[i+1],z=p[i+2]
      const other=p[i+4]===y?i+3:i+9
      const dx=p[other]-x,dz=p[other+2]-z
      if(p[other+1]!==y||p[i+7]-y<1||Math.hypot(dx,dz)<(leaf===arched?.13:1)) continue
      for(let j=0;j<=16;j++){
        const floor=grade(grid,x+dx*j/16,z+dz*j/16)
        assert.ok(y-floor>.055,'Buried door on '+identity(b)+' at '+[x,z])
      }
      checked++
      if(b.id===446995765&&Math.abs(z+30)<.25) gate=true
    }
  }
  assert.ok(gate&&checked>seen.size,JSON.stringify([gate,checked,seen.size]))
  t.diagnostic(checked+' door panel bases checked across '+seen.size+' buildings')
})

test('Sé keeps one detailed exterior, solid gates and a clear street across the skyline handoff',async()=>{
  const {Scene}=await import('three')
  const {backdrop}=await import('../dist/backdrop.js')
  const {project}=await import('../dist/preview.js')
  const {chunks,metadata:{grid,skyline}}=importCity()
  const {x,z,angle,building}=world.cathedral
  const scene=new Scene()
  const distant=Object.entries(skyline).filter(([,tile])=>tile.blocks.some(b=>b[11]===building))
  assert.equal(distant.length,1)
  const update=backdrop(scene,Object.fromEntries(distant),grid)
  const towers=scene.children.find(m=>m.userData.landmark===building)
  assert.ok(towers.geometry.attributes.position.count>0)
  const local=(u,v)=>({x:x+u*Math.cos(angle)-v*Math.sin(angle),z:z+u*Math.sin(angle)+v*Math.cos(angle)})
  let active=new Map()
  for(const [a,b,visible] of [[...world.centre.walk[3],true],[x,z,true],[...world.station.walk.at(-1),false],[x,z,true]]){
    const tiles=windowAt(a,b).map(key=>({roads:[],packets:chunks.get(key).buildings
      .filter(source=>source.id===building).map(source=>bake(source,grid))}))
    active=project(tiles,new Map(),active,grid).active
    update(new Map(windowAt(a,b).map(k=>[k,true])),new Set([...active.values()].map(b=>b.source.id)))
    assert.equal(towers.visible,!visible)
    assert.equal(active.size,Number(visible))
    if(!visible) continue
    const [se]=active.values()
    assert.ok(se.normals.every(Number.isFinite)&&se.positions.every(Number.isFinite))
    assert.ok(se.indices.every(i=>i<se.positions.length/3))
    const walls=new Walls(se.walk)
    for(const u of [-6.807,0,6.807]){
      assert.ok(walls.clear(local(u,5)))
      assert.ok(!walls.clear(local(u,2.16)))
      assert.ok(!walls.clear(local(u,-3)))
    }
    for(const u of [-9.778,-3.867,3.867,9.778]) assert.ok(!walls.clear(local(u,3)))
    for(let i=-100;i<=100;i++){
      assert.ok(!walls.clear(local(i/10,2.16)))
      assert.ok(walls.clear(local(i/10,3.8)))
    }
    for(const u of [-7,7]){
      const p=local(u,-3)
      assert.ok(se.positions.some((n,i)=>i%3===1&&n>grade(grid,x,z)+26&&
        Math.hypot(se.positions[i-1]-p.x,se.positions[i+1]-p.z)<4))
    }
  }
})

test('both fountains stream with a solid basin, clear perimeter and consistent return geometry',async()=>{
  const {sampleGrid}=await import('../dist/terrain.js')
  const grid=sampleGrid(()=>0)
  for(const [site,radius] of [[world.hortas,3.46],[world.republica,9.59]]){
    const {x,z}=site,[owner,...others]=windowAt(x,z)
    const mesh=furniture(grid,[],owner)
    assert.ok(mesh.positions.length>0&&mesh.positions.every(Number.isFinite))
    assert.equal(mesh.positions.length,mesh.colors.length)
    assert.ok(mesh.indices.every(n=>n<mesh.positions.length/3))
    assert.equal(mesh.blocks.length,1)
    const walls=new Walls(mesh.blocks)
    assert.ok(!walls.clear(site))
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,point=r=>({x:x+r*Math.sin(a),z:z+r*Math.cos(a)})
      assert.ok(walls.clear(point(radius+1)))
      assert.ok(!walls.clear(point(radius-.4)))
    }
    for(const key of others) assert.ok(new Walls(furniture(grid,[],key).blocks).clear(site))
    assert.deepEqual(furniture(grid,[],owner),mesh)
  }
})
