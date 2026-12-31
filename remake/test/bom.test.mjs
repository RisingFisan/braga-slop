import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {loadWorld} from '../../tools/snapshot.mjs'
import {bom} from '../sites/bom.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'
import {bake} from '../dist/buildings.js'
import {Walls} from '../dist/walk.js'

// Use the original site and ground independently of the remake district grid.
const city=loadWorld(),site={building:146373021,x:3983.8,z:-523.1,angle:1.422,inferred:true}
const source=city.byId.get(site.building),floor=(x,z)=>city.height(x,z)
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,v)=>({x:site.x+u*c-v*s,z:site.z+u*s+v*c})
const local=(x,z)=>[(x-site.x)*c+(z-site.z)*s,(z-site.z)*c-(x-site.x)*s]
const mesh=bom(site,source,floor),walls=new Walls(mesh.blocks)
const base=floor(site.x,site.z),packet=bake({...source,base})
// One half of the open semicircle, from the tower towards the garden.
const arc=[0,19,38,57].map(degrees=>{
  const a=degrees*Math.PI/180
  return [13.2*Math.cos(a),6.95+13.2*Math.sin(a)]
})
const benches=[9.62,13.63,16.75],lamps=[4.33,18.92]

function peak(positions,u,v,r){
  const {x,z}=point(u,v)
  let high=-Infinity
  for(let i=0;i<positions.length;i+=3){
    if((positions[i]-x)**2+(positions[i+2]-z)**2<r*r) high=Math.max(high,positions[i+1])
  }
  return high
}

test('Bom Jesus keeps the crossing dome, both bell towers and the three-bay portico',()=>{
  const {positions:p,colors,indices,masonry}=mesh
  assert.equal(p.length,colors.length)
  assert.ok(p.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.length>0&&indices.length<60000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,p.length/3)
  assert.ok(masonry.includes(Finish.carved)&&masonry.includes(Finish.ashlar))
  const vertices=Float32Array.from(p),a=new Vector3(),b=new Vector3(),d=new Vector3()
  for(let i=0;i<indices.length;i+=3){
    a.fromArray(vertices,indices[i]*3)
    b.fromArray(vertices,indices[i+1]*3).sub(a)
    d.fromArray(vertices,indices[i+2]*3).sub(a)
    assert.ok(b.cross(d).lengthSq()>0,'collapsed triangle '+i/3)
  }
  const y=floor(site.x,site.z)
  assert.ok(Math.abs(peak(p,0,-30,1)-y-28.34)<.01)
  assert.ok(Math.abs(peak(p,0,1.399,.5)-y-22.766)<.01)
  for(const sign of [-1,1]){
    const h=peak(p,sign*9.336,-2.216,1)-y
    assert.ok(h>27.5&&h<28)
  }
})

test('Bom Jesus keeps a metre-scale tile projection around the packed crossing dome',()=>{
  const dome=landmarkUVScale(packet,(finish,y)=>finish===Finish.roof&&y>base+20.1)
  // The roof map repeats every four metres. Allow foreshortening and seams
  // while rejecting both a flat fill and world-sized jumps on short edges.
  assert.ok(dome.edges>1000)
  assert.ok(dome.maxRepeatsPerMetre>.1&&dome.maxRepeatsPerMetre<1,JSON.stringify(dome))
})

test('Bom Jesus keeps the forecourt plank grain at the same scale through bevels',()=>{
  // Exclude the two bell headstocks. Both rows of benches have seven slats
  // with vertices shared between the flat centre and its chamfered edges.
  const slats=landmarkUVScale(packet,(finish,y)=>finish===Finish.board&&y<base+4)
  assert.ok(slats.edges>1000)
  assert.ok(slats.maxRepeatsPerMetre>.3&&slats.maxRepeatsPerMetre<1,JSON.stringify(slats))
})

test('the approach sees the bells, clappers, dials and oak doors clear of the masonry',()=>{
  const ray=landmarkRay(mesh,site,floor(site.x,site.z))
  const first=(x,y,z,finish=Finish.plain,[u,h,v]=[0,1.7,28])=>{
    const hit=ray.hit(u,h,v,x-u,y-h,z-v)
    assert.equal(hit.finish,finish)
    const i=hit.face.a
    return {u:hit.x,v:hit.z,red:mesh.colors[i*3],blue:mesh.colors[i*3+2]}
  }
  for(const sign of [-1,1]){
    const clapper=first(sign*9.585,19.63,-1.599)
    const bell=first(sign*9.585,20.61,-1.599)
    assert.ok(clapper.v< -1.4&&clapper.v> -1.6&&clapper.red>bell.red)
    assert.ok(bell.v< -.8&&bell.v> -1.2&&bell.red>bell.blue)
    const hub=first(sign*9.336,13.42,.6),dial=first(sign*9.336,14,.6)
    assert.ok(hub.v>dial.v+.09)
    // At this height the nave cornice used to cross the tower glazing.
    const pane=first(sign*11,13.86,-2.46,Finish.glass,[sign*16,13.86,-2.46])
    assert.ok(Math.abs(pane.u*sign-12.063)<.005&&pane.blue>pane.red)
    for(const v of benches) assert.equal(ray(sign*14.351,2,v,0,-1,0),Finish.board)
  }
  for(const u of [-4.02,0,4.02]){
    const oak=first(u+.394,u?2.87:3.52,.61,Finish.timber)
    assert.ok(oak.v>.56&&oak.v<.65&&oak.red>oak.blue)
  }
  assert.equal(ray(1.436,2.72),Finish.carved)
  assert.equal(ray(.15,3,.77,0,1,0),Finish.carved)
  assert.equal(ray(.4,8.52),Finish.glass)
  assert.equal(ray(.5,30,-15,0,-1,0),Finish.roof)
  assert.equal(ray(3,30,-28,0,-1,0),Finish.roof)
})

test('the closed nave, splayed transept, choir, doorsteps and plinths agree with walking',()=>{
  assert.deepEqual(mesh.blocks[0].rings,source.rings)
  const {positions:p}=mesh,solids=new Walls(mesh.blocks,.0005)
  for(let i=0;i<p.length;i+=3){
    const x=p[i],z=p[i+2],h=p[i+1]-floor(x,z)
    if(h>=0&&h<=1.8) assert.ok(!solids.clear({x,z}),'unblocked ground detail at '+local(x,z))
  }
  for(const sign of [-1,1]){
    for(const [u,v] of [[9.336,1.42],[11,-12],[12.72,-16.253],[15,-30],[6,-48],[4,-55]]){
      assert.ok(!walls.clear(point(sign*u,v)))
    }
    for(const [u,v] of [[9.336,1.53],[12.81,-12],[13.2,-16.253],[18.6,-30],[8.1,-43],[7.4,-54]]){
      assert.ok(walls.clear(point(sign*u,v)))
    }
  }
  // Only the two principal transept faces have doorsteps. All four bevels
  // must allow passing a little beyond their continuous stone base.
  const ring=source.rings[0]
  let corners=0
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const [a,b]=local(ring[j],ring[j+1]),[x,z]=local(ring[i],ring[i+1])
    const u=(x+a)/2,v=(z+b)/2
    if(Math.abs(u)<14||Math.abs(x-a)<1||Math.abs(z-b)<1) continue
    const d=.65/Math.hypot(x-a,z-b),out=Math.sign((z-b)*u)
    assert.ok(walls.clear(point(u+out*(z-b)*d,v-out*(x-a)*d)))
    corners++
  }
  assert.equal(corners,4)
})

test('the forecourt keeps a continuous centre approach up to the lowest riser',()=>{
  for(const u of [-5.4,-4.75,0,4.75,5.4]){
    const start=point(u,20),end=point(u,3.58)
    assert.ok(walls.clear(start))
    const arrived=walls.move(start,end.x-start.x,end.z-start.z,false)
    assert.ok(Math.hypot(arrived.x-end.x,arrived.z-end.z)<1e-6)
    if(Math.abs(u)<=4.75) assert.ok(!walls.clear(point(u,3.55)))
  }
  assert.ok(walls.clear(point(0,17.7)))
  for(const sign of [-1,1]){
    for(const [u,v] of arc) assert.ok(!walls.clear(point(sign*u,v)))
    for(const v of benches){
      assert.ok(!walls.clear(point(sign*14.54,v+.96)))
      assert.ok(walls.clear(point(sign*13.8,v)))
    }
    for(const v of lamps) assert.ok(!walls.clear(point(sign*14.5,v)))
    // The vanished connecting parapets must not seal the gaps between plinths.
    for(const degrees of [9.5,28.5,47.5]){
      const a=degrees*Math.PI/180,start=point(0,6.95),end=point(sign*14*Math.cos(a),6.95+14*Math.sin(a))
      const arrived=walls.move(start,end.x-start.x,end.z-start.z,false)
      assert.ok(Math.hypot(arrived.x-end.x,arrived.z-end.z)<1e-6)
    }
  }
})

test('all eight upper court statues, seats and lamps stop before the garden steps',()=>{
  const inside=(x,z)=>{
    const [u,v]=local(x,z)
    if(v<=3.8) return false
    assert.ok(Math.abs(u)>5.4&&Math.abs(u)<15&&v<19.5,'forecourt extent '+[u,v])
    return true
  }
  for(let i=0;i<mesh.positions.length;i+=3) inside(mesh.positions[i],mesh.positions[i+2])
  const blocks=mesh.blocks.filter(({rings:[r]})=>inside(r[0],r[1]))
  assert.equal(blocks.length,8+6+4)
  for(const {rings:[r]} of blocks) for(let i=0;i<r.length;i+=2) assert.ok(inside(r[i],r[i+1]))
})

test('every bench, lamp and statue follows its own ground when the site is rebaked',()=>{
  const grade=(x,z)=>180+(x-site.x)*.036+(z-site.z)*.015
  const changed=bom(site,source,grade)
  assert.deepEqual(changed.blocks,mesh.blocks)
  assert.deepEqual(changed.masonry,mesh.masonry)
  const check=(u,v)=>{
    const {x,z}=point(u,v)
    const before=peak(mesh.positions,u,v,.91)-floor(x,z)
    const after=peak(changed.positions,u,v,.91)-grade(x,z)
    assert.ok(Number.isFinite(before)&&Math.abs(before-after)<1e-6)
    return before
  }
  for(const sign of [-1,1]){
    for(const [u,v] of arc) assert.ok(check(sign*u,v)>4.8)
    for(const v of benches){
      const seat=check(sign*14.54,v)
      assert.ok(seat>.9&&seat<1.2)
    }
    for(const v of lamps) assert.ok(check(sign*14.5,v)>4.8)
  }
})
