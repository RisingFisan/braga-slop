import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls,radius} from '../dist/walk.js'
import {sete} from '../sites/sete.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

// Original fontes positions and colours, with entrances inferred from the
// snapshot footways. Exercise the adapter independently of the district grid.
const sites=[
  [1589963367,1710.92,-2186.398,.545,0xd34f32],
  [1589963366,1811.814,-2219.481,-.378,0xcf5737],
  [1589952400,1919.7,-2262,.72,0xd66c39],
  [1590294759,1740.786,-2134.082,-.045,0xbd5030],
  [1590294760,1745.687,-2074.622,.865,0xe0a377],
  [1590294761,1743.206,-2080.941,-2.083,0xbbb2a4],
  [1354762317,1647.228,-2190.566,-1.445,0xd66c39]
].map(([building,x,z,angle,tint])=>({building,x,z,angle,tint,inferred:true}))

function checkHouse(site,mesh,floor,walls){
  const {positions,colors,masonry,indices,blocks}=mesh
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array&&masonry.length===positions.length/3)
  assert.ok(indices.length>0&&indices.length<4500*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
  const {x,z,angle}=site,y=floor(x,z),c=Math.cos(angle),s=Math.sin(angle)
  const point=(u,d)=>({x:x+c*u-s*d,z:z+s*u+c*d})
  const key=(a,b)=>a.toFixed(5)+','+b.toFixed(5)
  const footings=new Map()
  let peak=-Infinity
  for(let i=0;i<positions.length;i+=3){
    const k=key(positions[i],positions[i+2])
    peak=Math.max(peak,positions[i+1]-y)
    footings.set(k,Math.min(footings.get(k)??Infinity,positions[i+1]))
  }
  assert.ok(peak>4.7&&peak<4.8)
  for(const {rings:[ring]} of blocks) for(let j=0;j<ring.length;j+=2){
    const a=ring[j],b=ring[j+1]
    assert.ok(footings.get(key(a,b))<floor(a,b))
  }
  const ray=landmarkRay(mesh,site,y)
  // The individual planks carry wood grain, the iron straps and lock stay bare.
  for(let i=-3;i<=3;i++) assert.equal(ray(i*.143,1.08,6),Finish.timber)
  assert.equal(ray(.143,1.55,6),Finish.plain)
  assert.equal(ray(.287,.926,6),Finish.plain)
  const plaster=ray.hit(1.17,1.02,6),index=plaster.face.b*3
  assert.equal(plaster.finish,Finish.plaster)
  assert.deepEqual(colors.slice(index,index+3),new Color(site.tint).multiplyScalar(.68).toArray())
  assert.equal(ray(.55,.75,6),Finish.ashlar)
  assert.equal(ray(.651,1.18,6),Finish.carved)
  assert.equal(ray(0,2.685,6),Finish.carved)
  assert.equal(ray(.75,3.55,6),Finish.carved)

  // The closed step stops a walker exactly one radius before its face.
  const view=point(0,6),stop=walls.move(view,x-view.x,z-view.z,false)
  assert.ok(walls.clear(view)&&!walls.clear(site))
  const distance=Math.hypot(stop.x-x,stop.z-z)-radius,p=point(0,distance)
  const toe=ray.hit(0,floor(p.x,p.z)-y+.07,6)
  assert.equal(toe.finish,Finish.ashlar)
  assert.ok(Math.abs(toe.distance+distance-6)<.002)
  const loop=[1589952400,1590294759,1590294760].includes(site.building)
  for(const d of [-2.65,-4.41,-7.21]){
    const q=point(0,d),cap=ray.hit(0,2,d,0,-1,0)
    const crossing=loop&&d> -3
    assert.equal(walls.clear(q),crossing)
    assert.equal(cap.finish,crossing?Finish.ashlar:Finish.carved)
    const rise=y+2-cap.distance-floor(q.x,q.z)
    assert.ok(Math.abs(rise-(crossing ? .047 : .487))<.015)
  }
  for(const f of [-1,1]){
    assert.ok(!walls.clear(point(f*1.04,-6)))
    assert.ok(walls.clear(point(f*1.12,-6)))
  }
  assert.ok(!walls.clear(point(0,-8.4))&&walls.clear(point(0,-8.5)))
}

function canWalk(walls,x,z,u,v){
  const end=walls.move({x,z},u-x,v-z,false)
  return walls.clear({x,z})&&Math.hypot(end.x-u,end.z-v)<1e-6
}

test('Sete Fontes keeps seven distinct water houses, grounded conduits and both branches of the walk',()=>{
  const city=loadWorld(),floor=(x,z)=>city.height(x,z)
  const hosts=sites.map(site=>city.byId.get(site.building))
  assert.equal(new Set(hosts).size,7)
  const meshes=sites.map((site,i)=>sete(site,hosts[i],floor))
  const before=new Walls(hosts),walls=new Walls(meshes.flatMap(m=>m.blocks))
  for(const [i,site] of sites.entries()){
    assert.deepEqual(meshes[i].blocks[0].rings,hosts[i].rings)
    checkHouse(site,meshes[i],floor,walls)
  }
  // Preserve every walkable part of the original path, including the fork,
  // without assuming that all of its centreline clears the source buildings.
  let checked=0
  for(const {p,kind,underground} of city.roads){
    if(kind!==8||underground) continue
    for(let i=2;i<p.length;i+=2){
      const [x,z,u,v]=p.slice(i-2,i+2)
      if(!sites.some(a=>Math.hypot(x-a.x,z-a.z)<10||Math.hypot(u-a.x,v-a.z)<10)) continue
      if(!canWalk(before,x,z,u,v)) continue
      assert.ok(canWalk(walls,x,z,u,v)&&canWalk(walls,u,v,x,z))
      checked++
    }
  }
  assert.ok(checked>30)
  // Skirt the pinched southern bend and stop before the western doorstep.
  for(const path of [
    [[1739.6,-2069.43],[1743.05,-2072.95],[1743,-2075.6],[1743.9,-2076.4],[1746,-2077.2],[1745.35,-2082.15]],
    [[1681.8,-2185.8],[1655.2,-2189.56]]
  ]) for(let i=1;i<path.length;i++){
    assert.ok(canWalk(walls,...path[i-1],...path[i]))
    assert.ok(canWalk(walls,...path[i],...path[i-1]))
  }
})
