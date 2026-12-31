import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {inside} from '../../src/core/math.js'
import {localHill} from '../../src/world/sites/hills.js'
import {world as city} from '../dist/world.js'
import {grade} from '../dist/terrain.js'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {cell,windowAt} from '../dist/cells.js'
import {compileScenery} from '../compiler/scenery.mjs'
import {mapLandcover} from '../compiler/map-footprints.mjs'
import {parkHeight,replacedPool} from '../compiler/parkTerrain.mjs'
import {escadaria} from '../sites/escadaria.mjs'
import {Finish} from '../sites/finishes.mjs'
import {edgeSamples} from './landmark-elevation.mjs'
import {landmarkRay} from './landmark-ray.mjs'
import {pondBank} from '../sites/pond.mjs'
import {Walls} from '../dist/walk.js'
import {outdoorMeshes} from '../dist/outdoors.js'

const original=loadWorld(),height=parkHeight(original),{grid}=districtTerrain(original)

test('both rows of sanctuary hedges are seated on the full slope, including the downhill shoulders',()=>{
  const {positions:p,masonry:tags}=escadaria(city.escadaria,null,(x,z)=>grade(grid,x,z))
  let hedges=0,pots=0,roofBeds=0
  for(let i=0;i<tags.length;i++){
    if(tags[i]!==Finish.foliage||tags[i-1]===Finish.foliage) continue
    const {u,v}=localHill(p[i*3],p[i*3+2])
    if(v>66.5){
      // The final pair of flights meets two garden roofs. Both the
      // clipped boxwood and the lower flowering bush grow from this soil.
      assert.ok(Math.abs(u)>9.53&&Math.abs(u)<16.2)
      const soil=city.bom.court.lower+.1165
      for(const row of [i,i+42]){
        assert.ok(tags[row]===Finish.foliage&&p[3*row+1]<soil)
        assert.ok(p[3*row+1]>soil-.5)
      }
      roofBeds++
      continue
    }
    // Both rows of free-standing planters on the middle terrace use a
    // single clump. They sit above the terrain on a stone pedestal.
    if(tags[i+23]!==Finish.foliage){
      for(let j=i+1;j<=i+7;j++) assert.ok(p[3*j+1]>179.12+21+.7375)
      pots++
      continue
    }
    // Each outer shrub begins with its lower pole and a seven-point skirt.
    // The smaller plant behind the garden wall rests on a raised bed.
    for(let j=i;j<=i+7;j++){
      assert.equal(tags[j],Finish.foliage)
      const [x,y,z]=p.slice(3*j,3*j+3)
      assert.ok(y<=grade(grid,x,z)-.06,JSON.stringify({hedges,x,y,z}))
    }
    hedges++
  }
  assert.equal(hedges,36) // the final four sit on the two chapel roofs
  assert.equal(roofBeds,4)
  assert.equal(pots,4)
})

test('Parque da Ponte has a continuous south bank without the original elevated circular pad',()=>{
  const lake=city.ponteLake,[x,z]=lake.retiredPad
  assert.ok(original.height(x,z)>lake.level+6)
  assert.ok(height(x,z)<lake.sourceLevel+2.2)
  // The perimeter walk is above the island. DGT gives 169.52 m here.
  assert.ok(Math.abs(grade(grid,x,z)+185-169.52)<1)
  // Both ends of the lake path, including the cell boundary, must follow
  // the existing bank. No short facet may pitch steeper than one in five.
  const path=[[368.3,1082.7],[377.7,1080.8],[381.1,1078.4],[392.4,1071.2],[399,1057.7]]
  for(let i=1;i<path.length;i++){
    const samples=edgeSamples(path[i-1],path[i])
    for(let k=1;k<samples.length;k++){
      const [x,z]=samples[k-1],[u,v]=samples[k]
      assert.ok(Math.abs(grade(grid,u,v)-grade(grid,x,z))<=.2*Math.hypot(u-x,v-z)+1e-7)
    }
  }
  for(const {path,landing} of lake.bridges) for(const t of [0,1]){
    const [u,v]=t?path.slice(-2):path
    assert.ok(Math.abs(grade(grid,u,v)+.156-landing[t])<.08)
  }
  assert.equal(height(408,1009),original.height(408,1009))
  assert.equal(height(367,1237),original.height(367,1237))
  assert.ok(Math.abs(grade(grid,408,1009)-height(408,1009)+3.9)<.001)
  assert.ok(Math.abs(lake.level+185-165.7)<.1)
})

test('only the modelled Bom Jesus fountain holds water on the lower landing',()=>{
  const s=city.escadaria,p=s.replacedPool
  const patch=original.areas.query(...p,3).filter(replacedPool)
  assert.equal(patch.length,1)
  const chunks=new Map(windowAt(...p).map(key=>[key,{}]))
  compileScenery(original,chunks)
  const tile=chunks.get(cell(...p).join(','))
  assert.ok(!tile.ground.some(([id,rings])=>id===1&&inside(...p,rings)))
  const {water}=mapLandcover(original,chunks)
  for(let i=0;i<water.length;){
    const length=Math.abs(water[i++])
    assert.ok(!inside(...p,[water.slice(i,i+length).map(k=>k/10)]))
    i+=length
  }
  const mesh=escadaria(s,null,(x,z)=>grade(grid,x,z))
  assert.ok(mesh.masonry.some((id,i)=>id===Finish.water&&
    Math.hypot(mesh.positions[3*i]-s.x,mesh.positions[3*i+2]-s.z)<5&&
    mesh.positions[3*i+1]>grade(grid,...p)+.4))
  const pond=original.areas.query(401,1011,5).find(a=>a.kind===1&&a.rings.length===2)
  assert.ok(pond&&!replacedPool(pond))
})

test('all mapped ponds above Bom Jesus are level along the entire bank and across terrain seams',()=>{
  const {bom}=city
  const found=new Set()
  for(const {x,z,level} of bom.ponds){
    const area=original.areas.query(x,z,1).find(p=>p.kind===1&&inside(x,z,p.rings))
    assert.ok(area&&!replacedPool(area))
    found.add(area)
    for(const ring of area.rings) for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      for(const [a,b] of edgeSamples([ring[j],ring[j+1]],[ring[i],ring[i+1]]))
        assert.ok(Math.abs(grade(grid,a,b)-level)<.001,JSON.stringify({x,z,a,b}))
    }
    for(let a=Math.ceil(area.minX);a<=area.maxX;a++)
      for(let b=Math.ceil(area.minZ);b<=area.maxZ;b++) if(inside(a,b,area.rings))
        assert.ok(Math.abs(grade(grid,a,b)-level)<.001)
  }
  assert.equal(found.size,3)
  assert.deepEqual(bom.ponds.slice(1).map(p=>Math.round((p.level+185)*100)),[42991,44703])
  // Both hosts share the level upper court, including all terrain edges.
  const hosts=original.allBuildings.filter(b=>b.id===bom.building||b.id===737049056)
  assert.equal(hosts.length,2)
  for(const host of hosts){
    const base=bom.court.upper
    assert.equal(height(host.x,host.z),base)
    for(const ring of host.rings)
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
        for(const [x,z] of edgeSamples([ring[j],ring[j+1]],[ring[i],ring[i+1]])){
          assert.ok(Math.abs(height(x,z)-base)<.001)
          assert.ok(Math.abs(grade(grid,x,z)-base)<.001)
        }
  }
  assert.equal(height(bom.x,bom.z),bom.court.upper)
})

test('garden pond water, collision and map agree on both crossings after rebuilding the owner',()=>{
  const {ponds}=city.bom
  const chunks=new Map(ponds.flatMap(p=>windowAt(p.x,p.z)).map(k=>[k,{}]))
  compileScenery(original,chunks)
  const packed=mapLandcover(original,chunks,grid)
  function unpack(data){
    const blocks=[]
    for(let i=0;i<data.length;){
      const length=data[i++]
      if(length>0) blocks.push({rings:[]})
      blocks.at(-1).rings.push(data.slice(i,i+Math.abs(length)).map(x=>x/10))
      i+=Math.abs(length)
    }
    return blocks
  }
  const map=new Walls(unpack(packed.water),.22)
  for(const p of ponds){
    const key=cell(p.x,p.z).join(',')
    const [item]=chunks.get(key).ponds
    const mesh=pondBank(item)
    assert.deepEqual(pondBank({...item,level:item.level+1}).indices,mesh.indices)
    assert.ok(mesh.positions.every(Number.isFinite)&&mesh.indices.length<3*16000)
    for(let i=1;i<mesh.positions.length;i+=3)
      assert.ok(mesh.positions[i]>=p.level-.32&&mesh.positions[i]<=p.level+1.05)
    assert.ok(mesh.indices.every(i=>i>=0&&i<mesh.masonry.length))
    assert.ok(mesh.masonry.includes(Finish.carved)&&mesh.masonry.includes(Finish.water))
    assert.ok(!new Walls(mesh.blocks,.22).clear(p)&&!map.clear(p))
    const ray=landmarkRay(mesh,{x:p.x,z:p.z,angle:0},p.level)
    const surface=ray.hit(0,.026,0,0,-1,0)
    assert.ok(surface&&Math.abs(surface.y-.019)<.001)
    // Validate the actual generated record after an isolated owner reload.
    const single=new Map([[key,{}]])
    compileScenery(original,single)
    assert.deepEqual(single.get(key).ponds,[item])
    assert.deepEqual(pondBank(single.get(key).ponds[0]),mesh)
    if(item.parts.length===1) continue
    assert.equal(item.parts.length,3)
    const walls=new Walls(mesh.blocks,.28)
    for(const [a,b] of [[[4107.1,-584.8],[4105.3,-568.1]],[[4112.9,-504.3],[4115.8,-498.4]]]){
      const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)
      // The path is 1.8 m wide. A narrow uncovered gap here would expose
      // the blue ground texture between the path and both edge stones.
      for(const sign of [-1,1]){
        const x=(a[0]+b[0])/2+sign*.9*dz/length,z=(a[1]+b[1])/2-sign*.9*dx/length
        assert.equal(ray(x-p.x,1,z-p.z,0,-1,0),Finish.carved)
      }
      for(const [x,z] of edgeSamples(a,b)){
        assert.ok(map.clear({x,z})&&walls.clear({x,z}))
        assert.ok(Math.abs(grade(grid,x,z)-p.level)<.001)
      }
    }
  }
  assert.equal(chunks.get(cell(ponds[1].x,ponds[1].z).join(',')).ponds[0].parts.length,3)
})

test('the park plans use the same ground solids as the scene and leave the lake blue',()=>{
  const sites=[city.escadaria,city.picoto,city.ponteLake,city.ponteGarden,...city.rodovia.filter(s=>!s.building)]
  const chunks=new Map(sites.map(p=>[cell(p.x,p.z).join(','),{props:[]}]))
  const {landmarks}=mapLandcover(original,chunks,grid)
  let count=0
  for(let i=0;i<landmarks.length;){
    const n=Math.abs(landmarks[i++])
    const ring=landmarks.slice(i,i+n).map(c=>c/10)
    assert.ok(!inside(401,1011,[ring]))
    count++
    i+=n
  }
  const bodies=[...chunks.keys()].flatMap(k=>outdoorMeshes(grid,k)).flatMap(mesh=>mesh.blocks)
  assert.equal(bodies.filter(b=>b.water).length,2)
  assert.equal(count,bodies.filter(b=>!b.water).flatMap(b=>b.rings).length)
  assert.ok(count>60)
})
