import assert from 'node:assert/strict'
import test from 'node:test'
import {BufferAttribute,BufferGeometry,Mesh,Raycaster,Vector3} from 'three'
import {loadWorld} from '../../tools/snapshot.mjs'
import {cellBaker} from '../dist/cellBaker.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {world} from '../dist/world.js'
import {outbound} from '../tools/station-drive.mjs'
import {station} from '../sites/station.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

const sites=world.station.exteriors
const roadIds=[139,5327,8753,9408,9409,9412,13579,13993,13994,15984,15985,15986,
  16042,17624,17625,17628,21017,21018]

function fixtures(){
  const city=loadWorld()
  const grid=sampleGrid((x,z)=>city.height(x,z))
  const sources=sites.map(({building:id})=>{
    const building=city.byId.get(id)
    return {id,row:city.allBuildings.indexOf(building),rings:building.rings}
  })
  const roads=roadIds.map(id=>{
    const {p,width}=city.roads[id]
    return {id,p,width}
  })
  return {grid,sources,roads}
}

const {grid,sources,roads}=fixtures()
const build=cellBaker(grid)
const packets=sources.map(build)

// Keep failure diagnostics small even when a whole buffer was detached.
function sameBuffer(actual,expected,label){
  assert.equal(actual.length,expected.length,label)
  assert.ok(actual.every((value,i)=>value===expected[i]),label)
}

function mesh(packet){
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(packet.positions,3))
  geometry.setIndex(new BufferAttribute(packet.indices,1))
  return new Mesh(geometry)
}

test('both station ways replace the generic mesh and remain grounded after transfer and reload',()=>{
  assert.deepEqual(sites.map(s=>s.building).sort(),[267328255,570465035])
  const reload=cellBaker(grid)
  for(const [i,site] of sites.entries()){
    const packet=packets[i],{source}=packet
    assert.ok(source.row>=0)
    const expected=station(site,grade(grid,site.x,site.z))
    assert.deepEqual(packet.walk,expected.blocks)
    sameBuffer(packet.positions,new Float32Array(expected.positions),'Authored positions for '+site.building)
    const near=new Walls(packet.walk,1.4)
    const outline=source.rings[0]
    for(let j=0;j<outline.length;j+=2)
      assert.ok(!near.clear({x:outline[j],z:outline[j+1]}),'Model has drifted off way '+site.building)
    assert.ok(packet.positions.every(Number.isFinite)&&packet.normals.every(Number.isFinite))
    assert.ok(packet.colors.every(v=>v>=0&&v<=1)&&packet.colors.length===packet.positions.length)
    assert.ok(packet.indices.length%3===0&&packet.indices.every(v=>3*v<packet.positions.length))

    // Sample just inside each corner, including the downhill end of the old
    // building. The underside of the actual mesh must meet or cross the grid.
    const model=mesh(packet)
    for(const {rings:[ring]} of packet.walk){
      for(let j=0;j<ring.length;j+=2){
        const x=ring[j]*.99+ring[(j+4)%8]*.01,z=ring[j+1]*.99+ring[(j+5)%8]*.01
        const y=grade(grid,x,z)
        const [hit]=new Raycaster(new Vector3(x,y-10,z),new Vector3(0,1,0)).intersectObject(model)
        assert.ok(hit&&hit.point.y<=y,'Floating foundation on '+site.building)
      }
    }
    model.geometry.dispose()
    const copy=build(source)
    const transfer=[copy.positions,copy.normals,copy.colors,copy.indices,copy.masonry].map(a=>a.buffer)
    for(const result of [structuredClone(copy,{transfer}),build(source),reload(source)]){
      assert.deepEqual(result.walk,packet.walk)
      for(const field of ['positions','normals','colors','indices','masonry'])
        sameBuffer(result[field],packet[field],site.building+' '+field+' changed after transfer')
    }
  }
})

test('stone, timber, ironwork and glazing reach the visible station faces',()=>{
  for(const [i,site] of sites.entries()){
    const packet=packets[i],ray=landmarkRay(packet,site,grade(grid,site.x,site.z))
    assert.ok(packet.masonry.every(id=>id!==Finish.plain))
    assert.ok(landmarkUVScale(packet,()=>true).maxRepeatsPerMetre<1)
    if(site.building===570465035){
      assert.equal(ray(.6,1.6,6),Finish.glass)
      assert.equal(ray(0,1.6,6),Finish.metal)
      assert.equal(ray(6.51,1.6,6),Finish.carved)
      assert.equal(ray(0,2.4,.2,0,1,0),Finish.metal)
    }else{
      // The north door has two leaves. Sight through the centre of one
      // panel, then up into the divided glazing and stone archivolt.
      const north=(h,v=.31)=>ray(-34,h,v,1,0,0)
      assert.equal(north(.75),Finish.timber)
      assert.equal(north(2.82),Finish.glass)
      assert.equal(north(4.44,-.06),Finish.carved)
      assert.equal(north(3,1.4),Finish.plaster)
      assert.equal(ray(-.25,1.6,-8,0,0,1),Finish.timber)
      assert.equal(ray(-.25,2.82,-8,0,0,1),Finish.glass)
      assert.equal(ray(-.25,7,-8,0,0,1),Finish.metal)
      assert.equal(ray(0,20,1,0,-1,0),Finish.roof)
    }
  }
})

test('the globe clears the raised station name when viewed across Largo da Estação',()=>{
  const i=sites.findIndex(s=>s.building===570465035),site=sites[i],p=packets[i].positions
  const c=Math.cos(site.angle),s=Math.sin(site.angle),base=grade(grid,site.x,site.z)
  const x=-742.7,z=89.5,eye=grade(grid,x,z)+1.7
  let nameTop=-Infinity,globeBottom=Infinity
  for(let j=0;j<p.length;j+=3){
    const v=(p[j+2]-site.z)*c-(p[j]-site.x)*s,h=p[j+1]-base
    // Exclude the plane of the upper façade and its vertical mullions.
    if(v<.7) continue
    const depth=(p[j]-x)*s-(p[j+2]-z)*c
    const slope=(p[j+1]-eye)/depth
    if(v>4.8&&h>16.8&&h<18.5) nameTop=Math.max(nameTop,slope)
    if(h>19) globeBottom=Math.min(globeBottom,slope)
  }
  assert.ok(Number.isFinite(nameTop)&&Number.isFinite(globeBottom))
  assert.ok(globeBottom>nameTop,'Globe overlaps the name from the square')
})

test('station columns and sealed glass match collision, with walkable gaps under the lintel',()=>{
  const i=sites.findIndex(s=>s.building===570465035),site=sites[i]
  const model=mesh(packets[i]),walls=new Walls(packets[i].walk,0)
  const c=Math.cos(site.angle),s=Math.sin(site.angle)
  const point=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
  const y=grade(grid,site.x,site.z)+1.7
  for(const u of [-6.5,-4.9,-3.3,0,3.3,4.9,6.5]){
    const start=point(u,7),pier=Math.abs(u)===6.5||Math.abs(u)===3.3
    const [hit]=new Raycaster(new Vector3(start.x,y,start.z),new Vector3(s,0,-c)).intersectObject(model)
    assert.ok(hit)
    const end=walls.move(start,10*s,-10*c,false)
    assert.ok(Math.abs(Math.hypot(end.x-start.x,end.z-start.z)-hit.distance)<.17)
    assert.equal(walls.clear(point(u,4)),!pier)
    assert.equal(walls.clear(point(u,-1)),false)
    assert.ok(pier?hit.distance<3:hit.distance>7)
  }
  model.geometry.dispose()
})

test('station solids leave the full mapped footways and carriageways clear in both directions',()=>{
  const blocks=packets.flatMap(p=>p.walk)
  function sweep(path,radius,label){
    const walls=new Walls(blocks,radius)
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i]
      const end=walls.move({x,z},u-x,v-z,false)
      assert.ok(walls.clear({x,z})&&walls.clear({x:u,z:v})&&Math.hypot(end.x-u,end.z-v)<.001,
        label+' obstructed near '+[x,z,u,v])
    }
  }
  for(const {id,p,width} of roads){
    const path=[]
    for(let j=0;j<p.length;j+=2) path.push([p[j],p[j+1]])
    sweep(path,width/2,id)
    sweep(path.reverse(),width/2,id)
  }
  sweep(world.station.walk,.36,'Station walk')
  sweep([...world.station.walk].reverse(),.36,'Return walk')
  sweep(outbound,.92,'Station drive')
})
