import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Scene} from 'three'
import {uniform} from 'three/tsl'
import {createSkyAO} from '../dist/skyOcclusion.js'
import {bakeSkyAO} from '../compiler/sky-ao.mjs'
import {extents,frame,inside,rect} from '../../src/core/math.js'
import {Spatial} from '../../src/world/spatial.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {backdrop} from '../dist/backdrop.js'
import {bake} from '../dist/buildings.js'
import {cellSize,windowAt} from '../dist/cells.js'
import {bounds,districtKeys} from '../dist/district.js'
import {grade,sampleGrid,step} from '../dist/terrain.js'
import {tree as treeModel} from '../dist/tree.js'
import {landmarkIds,world} from '../dist/world.js'
import {stairGrade} from '../sites/escadaria.mjs'
import {skyline} from '../compiler/skyline.mjs'

const snapshot=loadWorld()
const grid=sampleGrid((x,z)=>stairGrade(world.escadaria,x,z,snapshot.height(x,z)))
const resident=(x,z)=>new Map(windowAt(x,z).map(key=>[key,true]))
const tiles=scene=>scene.children.filter(m=>m.userData.skyline)
const maximum=p=>{
  let high=-Infinity
  for(let i=1;i<p.length;i+=3) high=Math.max(high,p[i])
  return high
}

test('expanded skyline keeps landmark profiles, open courts and one handoff per source',()=>{
  const city=skyline(snapshot,new Map(districtKeys().map(key=>[key,{props:[]}])),grid)
  const scene=new Scene(),publish=backdrop(scene,city,grid)
  // Both independent polygon queries must give identical colours, even
  // where several woodland, lawn and water polygons meet on a boundary.
  for(const [key,tile] of Object.entries(city)){
    const [i,j]=key.split(',').map(Number)
    for(const [dx,dz] of [[1,0],[0,1]]){
      const neighbor=city[(i+dx)+','+(j+dz)]
      if(!neighbor) continue
      for(let k=0;k<=8;k++){
        const index=k*(dx?9:1)
        assert.equal(tile.cover?.[index+(dx?8:72)]??'0',neighbor.cover?.[index]??'0',key)
      }
    }
  }
  const landmarks=scene.children.filter(m=>m.userData.landmark!==undefined)
  const mesh=id=>landmarks.find(m=>m.userData.landmark===id)
  for(const id of landmarkIds) assert.equal(landmarks.filter(m=>m.userData.landmark===id).length,1,String(id))
  assert.equal(tiles(scene).length,0)
  const pavilion=world.rodovia.find(site=>site.part==='pavilion')
  const sites=[world.bom,world.sameiro,world.ponte,pavilion,...world.sete,world.seminary,world.imaculada]
  for(const site of sites){
    const source=snapshot.byId.get(site.building),far=mesh(site.building).geometry
    const detail=bake(source,grid),p=far.attributes.position.array
    assert.ok(p.every(Number.isFinite)&&far.attributes.normal.array.every(Number.isFinite))
    assert.ok(far.index.array.every(i=>i<p.length/3))
    // The thin solar racks above Rodovia's flat lid are omitted in the distance.
    assert.ok(Math.abs(maximum(p)-maximum(detail.positions))<(site===pavilion?1:.11),String(site.building))
    for(const ring of source.rings.slice(1)){
      const {x,z}=extents(ring),ray=new Raycaster()
      ray.ray.origin.set(x,maximum(p)+1,z)
      ray.ray.direction.set(0,-1,0)
      assert.equal(ray.intersectObject(mesh(site.building)).length,0,'Roof over a seminary court')
    }
  }
  for(const [site,u,v,rise] of [[world.bom,9.34,-2.22,27.78],[world.sameiro,7.65,-1.91,25.86]]){
    const {x,z,angle,building}=site,local=frame(x,z,angle),base=grade(grid,x,z)
    for(const sign of [-1,1]){
      const [a,b]=local(sign*u,v),ray=new Raycaster()
      ray.ray.origin.set(a,base+60,b)
      ray.ray.direction.set(0,-1,0)
      const [hit]=ray.intersectObject(mesh(building))
      assert.ok(hit&&Math.abs(hit.point.y-base-rise)<.12,'Missing bell tower')
      if(site===world.bom){
        // From the lower flights the outline alone looked like solid blocks.
        // Probe the visible fronts, not just the presence of the extra faces.
        for(const [across,y,depth] of [[sign*u,19.84,.655],[sign*(u+.55),12.45,.72],[0,20.91,.25]]){
          const [px,pz]=local(across,35)
          ray.ray.origin.set(px,base+y,pz)
          ray.ray.direction.set(Math.sin(angle),0,-Math.cos(angle))
          const [front]=ray.intersectObject(mesh(building))
          assert.ok(front&&Math.abs(35-front.distance-depth)<.002,'Occluded bell, clock or cross at '+[across,y])
        }
      }
    }
    for(const detailed of [true,false,true]){
      publish(resident(x+(detailed?0:cellSize*4),z),new Set(detailed?[building]:[]))
      assert.equal(mesh(building).visible,!detailed)
      assert.ok(tiles(scene).length<=13*13)
    }
  }
})

test('mapped cover, actual stand anchors and three-metre seam samples survive eviction and return',()=>{
  const areas=new Spatial()
  function plot(kind,...rings){
    const box=extents(rings[0])
    areas.add({kind,rings,...box},box.minX,box.minZ,box.maxX,box.maxZ)
  }
  plot(2,rect(0,48,300,120,0),rect(-24,48,18,18,0))
  plot(1,rect(24,48,18,18,0))
  const apron=districtKeys()[0],{left:x,top:z}=bounds(apron)
  const outside=windowAt(x-cellSize,z)[0]
  const forest=[rect(x-43,z+48,128,124,0),rect(x-72,z+25,34,32,0)]
  const pond=[rect(x-26,z+72,24,31,0)]
  plot(2,...forest)
  plot(9,...pond)
  const tree=(x,z,scale,species)=>({kind:'tree',x,z,scale,species,woodland:true})
  const chunks=new Map([
    [apron,{props:[]}],
    ['-1,0',{props:[tree(-8.14,6,1,'oak'),tree(-2.01,8,1.7,'oak')]}],
    ['0,0',{props:[tree(.23,18,1.4,'pine'),{kind:'lamp',x:4,z:16}]}]
  ])
  const city=skyline({areas,height:()=>0,allBuildings:[]},chunks,grid)
  const left=city['-1,0'],right=city['0,0']
  assert.equal(left.ground,undefined)
  assert.equal(left.cover[4*9+6],'0')
  assert.equal(right.cover[4*9+2],'1')
  assert.equal(left.crowns.length,5)
  assert.equal(right.crowns.length,5)
  assert.deepEqual(left.crowns.slice(0,2),[9399,800])
  assert.deepEqual(right.crowns.slice(0,2),[23,1800])
  assert.ok(left.crowns[2]>0&&right.crowns[2]<0)
  const scene=new Scene(),publish=backdrop(scene,city,grid)
  const move=(i,j)=>publish(resident(i*cellSize,j*cellSize),new Set())
  const find=key=>tiles(scene).find(m=>m.userData.skyline===key)
  function edge(key,seam=0){
    const {position:p,color}=find(key).geometry.attributes
    const points=[]
    for(let i=0;i<p.count;i++) if(p.getX(i)===seam){
      const z=p.getZ(i)
      assert.equal(p.getY(i),Math.fround(grade(grid,seam,z)))
      assert.ok(color.getY(i)>color.getX(i))
      points.push([z,p.getY(i),color.getX(i),color.getY(i),color.getZ(i)])
    }
    assert.equal(points.length,cellSize/step+1)
    return points.sort((a,b)=>a[0]-b[0])
  }
  move(0,3)
  const first=edge('-1,0'),original=find('0,0').geometry.attributes.position.array.slice()
  assert.deepEqual(first,edge('0,0'))
  for(const [key,owner] of [['-1,0',1],['0,0',0]]){
    const {x,z,scale,species}=chunks.get(key).props[owner]
    const model=treeModel(Math.abs(Math.round(31*x+47*z)),false,true,species)
    const y=grade(grid,x,z)+maximum(model.positions)*scale
    const {position:p,normal}=find(key).geometry.attributes
    assert.ok(p.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
    assert.ok(p.array.some((v,i)=>i%3===0&&Math.abs(v-x)<.001&&
      Math.abs(p.array[i+1]-y)<.051&&Math.abs(p.array[i+2]-z)<.001))
  }
  for(const [i,coarse,near] of [[-2,'0,0','-1,0'],[1,'-1,0','0,0']]){
    move(i,0)
    assert.ok(find(coarse).visible&&!find(near).visible)
    assert.deepEqual(edge(coarse),first)
  }
  move(25,-12)
  assert.ok(!find('0,0')&&!find('-1,0'))
  move(0,3)
  assert.deepEqual(find('0,0').geometry.attributes.position.array,original)
  assert.deepEqual(edge('-1,0'),edge('0,0'))
  assert.equal(city[apron].ground,undefined)
  assert.equal(city[outside].ground.length,81)
  assert.ok(city[outside].wood.length>20&&city[outside].wood.length<64)
  for(const index of city[outside].wood){
    const a=x-cellSize+index%cellSize,b=z+Math.floor(index/cellSize)
    assert.ok(inside(a,b,forest)&&!inside(a,b,pond))
  }
  move(x/cellSize+2,z/cellSize+3)
  assert.deepEqual(edge(apron,x),edge(outside,x))
})

test('skyline packs building styles, window floors only on ordinary buildings, and attaches farWall/aoNode/emissiveNode',()=>{
  const house={id:101,type:0,floors:4,height:12,roof:true,minX:10,maxX:20,minZ:10,maxZ:20,
    rings:[[10,10,20,10,20,20,10,20]],exterior:{colour:0xccbbaa,roof:0xaa5533}}
  const shed={id:102,type:4,floors:1,height:3.2,roof:false,minX:30,maxX:36,minZ:10,maxZ:16,
    rings:[[30,10,36,10,36,16,30,16]]}
  const landmark={id:world.keep.building,type:0,floors:5,height:28,roof:false,minX:50,maxX:60,minZ:10,maxZ:20,
    rings:[[50,10,60,10,60,20,50,20]]}
  const city=skyline({areas:{query:()=>[]},height:()=>0,allBuildings:[house,shed,landmark]},new Map(),grid)
  const tile=city['0,0']
  assert.equal(tile.styles.length,tile.blocks.length*3)
  const houseIdx=tile.blocks.findIndex(b=>b[11]===undefined&&b[0]>=10&&b[0]<=20&&b[1]>=10&&b[1]<=20)
  const shedIdx=tile.blocks.findIndex(b=>b[11]===undefined&&b[0]>=30&&b[0]<=36&&b[1]>=10&&b[1]<=16)
  assert.ok(houseIdx>=0&&shedIdx>=0)
  assert.equal(tile.styles[houseIdx*3],0xccbbaa)
  assert.equal(tile.styles[houseIdx*3+1],0xaa5533)
  assert.ok((tile.styles[houseIdx*3+2]>>>12)>0,'ordinary multi-storey building should encode floors')
  assert.equal(tile.styles[shedIdx*3+2]>>>12,0,'shed (type 4) should omit procedural windows')
  for(let i=0;i<tile.blocks.length;i++){
    if(tile.blocks[i][11]!==undefined) assert.equal(tile.styles[i*3+2]>>>12,0,'landmark should omit procedural windows')
  }
  const spec=bakeSkyAO({allBuildings:[],height:()=>0},null,{width:8,height:8})
  const skyAO=createSkyAO(spec)
  const scene=new Scene()
  const publish=backdrop(scene,city,grid,{lampGain:uniform(0),skyAO})
  publish(resident(cellSize*4,cellSize*4),new Set())
  const mesh=tiles(scene).find(m=>m.userData.skyline==='0,0')
  assert.ok(mesh)
  assert.equal(mesh.geometry.attributes.farWall.count,mesh.geometry.attributes.position.count)
  assert.ok(mesh.material.isMeshStandardNodeMaterial)
  assert.ok(mesh.material.aoNode)
  assert.ok(mesh.material.emissiveNode)
  skyAO.texture.dispose()
})

test('skyline preserves L-shaped buildings, open courtyard holes and non-model landmark profiles',()=>{
  const lShape={id:201,type:0,floors:3,height:10,roof:true,minX:10,maxX:34,minZ:10,maxZ:34,
    rings:[[10,10,34,10,34,20,20,20,20,34,10,34]]}
  const courtyard={id:202,type:0,floors:3,height:11,roof:false,minX:40,maxX:70,minZ:10,maxZ:40,
    rings:[[40,10,70,10,70,40,40,40],[48,18,48,32,62,32,62,18]]}
  const flatGrid=sampleGrid(()=>0)
  const city=skyline({areas:{query:()=>[]},height:()=>0,allBuildings:[lShape,courtyard]},new Map(),flatGrid)
  const tile=city['0,0']
  assert.equal(tile.polys.length,2,'L-shape and courtyard building must emit into tile.polys')
  const scene=new Scene(),publish=backdrop(scene,city,flatGrid)
  publish(resident(cellSize*4,cellSize*4),new Set())
  const mesh=tiles(scene).find(m=>m.userData.skyline==='0,0')
  assert.ok(mesh)
  const ray=new Raycaster(),down=(x,z)=>{
    ray.ray.origin.set(x,40,z)
    ray.ray.direction.set(0,-1,0)
    return ray.intersectObject(mesh)
  }
  // L-shape wing hits roof; concave notch misses building (hits only ground at y=0).
  const wingHits=down(15,28)
  assert.ok(wingHits.some(h=>h.point.y>=9.9),'L-shape wing roof missing')
  const notchHits=down(28,28)
  assert.ok(notchHits.every(h=>h.point.y<1),'L-shape concave notch must remain open')
  // Courtyard wing hits roof; central courtyard hole hits only ground at y=0.
  const wallHits=down(44,25)
  assert.ok(wallHits.some(h=>Math.abs(h.point.y-11)<.2),'courtyard wing roof missing')
  const holeHits=down(55,25)
  assert.ok(holeHits.every(h=>h.point.y<1),'courtyard hole must remain open')

  // Real Braga landmark outside `models`: BragaShopping keeps polygonal footprint and elevated height.
  const shopping=world.commercial.find(s=>s.id==='bragashopping')
  const bsSource=snapshot.byId.get(shopping.building)
  const bsCity=skyline({areas:{query:()=>[]},height:()=>0,allBuildings:[bsSource]},new Map(),grid)
  const bsPoly=Object.values(bsCity).flatMap(t=>t.polys??[]).find(p=>p[7]===shopping.building)
  assert.ok(bsPoly,'BragaShopping should emit as a distant polygon landmark')
  const bsHeight=(bsPoly[6]&4095)/10
  assert.ok(bsHeight>bsSource.height+1,`expected elevated BragaShopping skyline height > ${bsSource.height+1}, got ${bsHeight}`)
})
