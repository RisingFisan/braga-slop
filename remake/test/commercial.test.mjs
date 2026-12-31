import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame} from '../shared/core/math.js'
import {commercial} from '../sites/commercial.mjs'
import {Finish} from '../sites/finishes.mjs'
import {districtSamples,filteredSurvey,readSurvey} from '../compiler/terrainSurvey.mjs'
import {cellBaker} from '../dist/cellBaker.js'
import {computeNormals,grade} from '../dist/terrain.js'
import {radius,Walls} from '../dist/walk.js'
import {landmarkKey,world} from '../dist/world.js'
import {edgeSamples,footingRange} from './landmark-elevation.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

const snapshot=loadWorld(),sheet=filteredSurvey(readSurvey(undefined,snapshot)),grid=districtSamples(sheet)
const floor=(x,z)=>grade(grid,x,z)
const ring=id=>snapshot.byId.get(id).rings[0]
const sites=world.commercial,bake=cellBaker(grid)

test('Commercial replacements keep the unrelated Forum polygon and their surveyed auxiliary outlines',()=>{
  assert.deepEqual(sites.map(s=>s.id).sort(),Object.keys(approaches).sort())
  const forum=sites.find(s=>s.id==='forum')
  const candidates=snapshot.allBuildings.filter(h=>h.id===forum.building)
  assert.equal(candidates.length,2)
  assert.deepEqual(candidates.filter(h=>landmarkKey(h)===forum.building).map(h=>h.seed),[731678882])
  const nova=sites.find(s=>s.id==='nova'),cegid=sites.find(s=>s.id==='cegid')
  assert.deepEqual(nova.wing,ring(nova.replace[0]))
  assert.deepEqual(nova.crown,ring(nova.replace[1]))
  assert.deepEqual(cegid.podium,ring(cegid.replace[0]))
})

// Recover each full-height wall from actual vertices at both ends of a
// footprint edge. At a stepped roof, include the upper return at that edge.
function fit(mesh,ground,site){
  const {positions:p}=mesh
  const key=(x,z)=>[x.toFixed(5),z.toFixed(5)].join(',')
  const levels=new Map()
  for(let i=0;i<p.length;i+=3){
    const id=key(p[i],p[i+2]),y=p[i+1]
    if(!levels.has(id)) levels.set(id,new Set())
    levels.get(id).add(+y.toFixed(5))
  }
  // The mall's walking walls follow the inside face of the room. Sample
  // its actual foundation and the free-standing canopy supports instead.
  let perimeter=mesh.mall?.ring
  if(site.id==='bragaparque'){
    // At the annex step the facing panels meet at an extra pair of
    // roof corners, absent from the continuous walking outline.
    const at=frame(site.x,site.z,site.angle)
    perimeter=[...perimeter.slice(0,48),...at(-72.7,-89),...perimeter.slice(46,74),
      ...at(81.28,-89),...perimeter.slice(74)]
  }
  const contacts=mesh.mall?[{rings:[perimeter]},...mesh.blocks.filter(b=>!mesh.mall.floors[0].includes(b))]:mesh.blocks
  for(const {rings:[r]} of contacts){
    const corners=[]
    for(let i=0;i<r.length;i+=2){
      const x=r[i],z=r[i+1],heights=levels.get(key(x,z))
      assert.ok(heights,'Missing footing at '+[x,z])
      corners.push({x,z,heights})
    }
    for(let i=0;i<corners.length;i++){
      const a=corners[i],d=corners[(i+1)%corners.length]
      const shared=[...a.heights].filter(y=>d.heights.has(y))
      const low=Math.min(...shared),top=Math.max(...shared)
      for(const [x,z] of edgeSamples([a.x,a.z],[d.x,d.z],.75)){
        const g=ground(x,z)
        assert.ok(low<g,'Exposed underside at '+[x,z,low])
        // A tapered post has just the bottom rim at this radius.
        if(shared.length>1) assert.ok(top>g,'Buried edge at '+[x,z,top])
      }
    }
    // A flat granite threshold is the only low rectangular projection.
    if(r.length===8){
      const high=Math.max(...corners[0].heights)
      if(high-ground(r[0],r[1])<.9){
        const result=footingRange(r,(x,z)=>({y:ground(x,z)}),Math.min(...corners[0].heights),high)
        assert.ok(result.gap<0&&result.reveal>0,JSON.stringify(result))
      }
    }
  }
}

const approaches={
  forum:[.5,.7],ipca:[-2,.255],bragashopping:[2.83,0],bragaparque:[.5,-5.6],
  nova:[.5,0],minho:[.5,0],cegid:[-3,17.284]
}

for(const site of sites){
  const {id,x,z,angle}=site,host=snapshot.byId.get(site.building),xy=frame(x,z,angle)
  const point=(u,v)=>{const [x,z]=xy(u,v);return {x,z}}
  const base=floor(x,z),mesh=commercial(site,host,floor)
  const walls=new Walls(mesh.blocks),ray=landmarkRay(mesh,site,base)
  test(id+' has stable world-space buffers and grounded foundations on the survey and a crossfall',()=>{
    const {positions,indices,colors,masonry}=mesh
    assert.ok(positions.length===colors.length&&positions.length===3*masonry.length)
    assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
    const budget=mesh.mall?(id==='nova'?185000:110000):90000
    assert.ok(indices.length%3===0&&indices.length>3000&&indices.length<budget)
    assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
    assert.ok(!masonry.includes(Finish.plain))
    for(const f of [Finish.carved,Finish.glass,Finish.metal,Finish.ashlar]) assert.ok(masonry.includes(f))
    const p=Float32Array.from(positions),i=Uint32Array.from(indices)
    const uv=landmarkUVScale({positions:p,indices:i,masonry,normals:computeNormals(p,i)},()=>true)
    assert.ok(uv.edges===indices.length&&uv.maxRepeatsPerMetre<1.1,JSON.stringify(uv))
    assert.deepEqual(commercial(site,host,floor),mesh)
    const source={...host,base,row:snapshot.allBuildings.indexOf(host)}
    const packet=bake(source)
    assert.deepEqual(packet.walk,mesh.blocks)
    assert.deepEqual(packet.positions,p)
    assert.deepEqual(packet.masonry,masonry)
    assert.deepEqual(packet.indices,i)
    if(mesh.mall) assert.deepEqual(packet.mall,mesh.mall)
    else assert.deepEqual(mesh.blocks[0].rings,host.rings)
    fit(mesh,floor,site)
    const slope=(u,v)=>2.41-.037*(u-x)+.026*(v-z)
    fit(commercial(site,host,slope),slope,site)
  })

  test(id+(mesh.mall?' approach walks through the open portal':' approach reaches closed glass doors and stops at the sill'),()=>{
    const [u,depth]=approaches[id]
    const pane=ray.hit(u,1.66,30)
    if(mesh.mall){
      assert.ok(!pane||pane.z<depth-3)
      for(let d=depth-3;d<30;d+=.25) assert.ok(walls.clear(point(u,d)),'Blocked at '+d)
    }else{
      assert.equal(pane.finish,Finish.glass)
      assert.ok(Math.abs(pane.z-depth)<.02)
      assert.ok(!walls.clear(point(u,pane.z)))
      for(let d=pane.z+.84;d<30;d+=.25) assert.ok(walls.clear(point(u,d)),'Blocked at '+d)
      const start=point(u,30),end=point(u,pane.z-.2)
      const stop=walls.move(start,end.x-start.x,end.z-start.z)
      const distance=30-Math.hypot(start.x-stop.x,start.z-stop.z)-pane.z
      // The sill projects 25 cm past the glass. The curved lobby slides
      // the player along its tangent when approached obliquely.
      assert.ok(Math.abs(distance-radius-.25)<(id==='cegid'?.08:.002))
    }
    const roof=ray.hit(.6,60,-4,0,-1,0)
    assert.ok(roof.y>10&&[Finish.carved,Finish.glass,Finish.plaster].includes(roof.finish))
    if(id==='forum'){
      assert.equal(ray(1.11,8,30),Finish.timber)
      assert.equal(ray(1.11,1.6,8,0,1,0),Finish.carved)
    }else if(id==='ipca'){
      for(const h of [5.72,9.57]) assert.equal(ray(1.11,h),Finish.glass)
      assert.equal(ray(1.11,1.6,1.3,0,1,0),Finish.carved)
      assert.ok(!walls.clear(point(0,2.818)))
    }else if(id==='bragashopping'){
      for(const s of [-1,1]){
        const pull=ray.hit(s*5.03,1.39)
        assert.equal(pull.finish,Finish.metal)
        assert.ok(pull.z>.4&&pull.z<.43)
        const lamp=ray.hit(s*1.84,1.6,.93,0,1,0)
        assert.equal(lamp.finish,Finish.glass)
        assert.ok(Math.abs(lamp.y-3.59)<.01)
      }
      assert.equal(ray(1.11,4.7),Finish.carved)
      assert.equal(ray(1.11,6),Finish.glass)
      assert.ok(!walls.clear(point(0,.52)))
    }else if(id==='bragaparque'){
      const soffit=ray.hit(1.11,1.6,-2,0,1,0)
      assert.equal(soffit.finish,Finish.metal)
      assert.ok(Math.abs(soffit.y-10.62)<.01)
      assert.ok(!walls.clear(point(12,-2)))
    }else if(id==='nova'){
      assert.equal(ray(.6,1.6,15,0,1,0),Finish.metal)
      assert.equal(ray(.6,24,30),Finish.glass)
      assert.ok(walls.clear(point(100,-30)))
    }else if(id==='minho'){
      // Roof rack over the midpoint of the curved facade, behind its lip.
      const rack=ray.hit(57.16,13.3,30)
      assert.equal(rack.finish,Finish.metal)
      assert.ok(rack.z>11.5&&rack.z<12.15)
      for(const u of [35.1,54.5]){
        assert.equal(ray(u,2.4,22),Finish.glass)
        assert.equal(ray(u,4.91,22),Finish.metal)
      }
      for(const [x,z] of [[0,0],[117.46,1.254]]){
        assert.equal(ray(x+.6,1.6,z+8,0,1,0),Finish.metal)
        assert.ok(!walls.clear(point(x+7.675,z+2.822)))
        assert.ok(walls.clear(point(x,z+3)))
      }
    }else if(id==='cegid'){
      assert.equal(ray(1.11,24,30),Finish.glass)
      assert.equal(ray(1.11,3,19,0,1,0),Finish.carved)
      assert.ok(!walls.clear(point(-50,0)))
    }
  })
}
