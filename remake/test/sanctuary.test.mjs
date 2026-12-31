import test from 'node:test'
import assert from 'node:assert/strict'
import {frame} from '../shared/core/math.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {world} from '../dist/world.js'
import {windowAt} from '../dist/cells.js'
import {below,lowered,retaining} from '../dist/crossing.js'
import {grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {approach,approachFloor} from '../sites/sanctuaryApproach.mjs'
import {escadaria} from '../sites/escadaria.mjs'
import {gardenPath,pelicano,pelicanoFloor} from '../sites/pelicano.mjs'
import {INCLINE as I,carEnd,carStart,passengerEye,railOffset,railXY,railY,stationFloor} from '../sites/elevador.mjs'
import {guadalupe} from '../sites/guadalupe.mjs'
import {compileScenery} from '../compiler/scenery.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'
import {edgeSamples,elevationProbe} from './landmark-elevation.mjs'
import {presets} from '../tools/capture-options.mjs'

const source=loadWorld(),{grid}=districtTerrain(source),terrain=(x,z)=>grade(grid,x,z)
const {bom,escadaria:steps,guadalupe:chapel}=world
const upper=frame(bom.x,bom.z,bom.angle),lower=frame(steps.x,steps.z,steps.angle)
const court=pelicano(bom),bridge=approach(steps),walls=new Walls([...bridge.blocks,...court.blocks])
const courtRay=landmarkRay(court,bom,0),bridgeRay=landmarkRay(bridge,steps,0)
const L=I.length

test('the sanctuary views stand clear of the parterre, the parapets and the bridge abutments',()=>{
  const solids=new Walls([...bridge.blocks,...court.blocks,...retaining])
  for(const key of ['bom-adro','bom-largo','bom-virtudes','bom-estrada','bom-estrada-norte','escadaria']){
    const [x,z]=presets[key]
    assert.ok(solids.clear({x,z}),key)
    if(key==='bom-adro') assert.ok(Math.abs(pelicanoFloor(bom,x,z)-bom.court.upper)<.03)
    if(key==='bom-largo') assert.equal(pelicanoFloor(bom,x,z),bom.court.lower)
  }
})

test('the serpent columns stand at the edge of the circular court and leave the bridge clear',()=>{
  const {square,bridge:deck}=steps.approach
  for(const s of [-1,1]){
    const x=s*3.05,z=49.85
    for(const dy of [.88,2.51,4.2,4.72,5.17]){
      const hit=bridgeRay.hit(x,square+dy,59.72,0,0,-1)
      assert.equal(hit?.finish,Finish.carved)
      assert.ok(hit.z>z&&hit.z<z+.79)
    }
    const [a,d]=lower(x,z)
    assert.ok(!walls.clear({x:a,z:d}))
    const footing=bridgeRay.hit(s*3.89,square-.032,52,0,0,-1)
    assert.ok(footing&&footing.z>z&&footing.z<z+.96)
    assert.ok(terrain(...lower(s*3.89,z))>square-.40)
    const tip=bridgeRay.hit(x,square+9,z,0,-1,0)
    assert.ok(tip.y-square>5.3&&tip.y-square<5.5,'oversized finial')
    const centre=bridgeRay.hit(x,square+.67,52,0,0,-1)
    const edge=bridgeRay.hit(x+.5,square+.67,52,0,0,-1)
    assert.ok(centre.z-edge.z>.165,'square-sided plinth')
    const overhead=bridgeRay.hit(s*3.26,deck+3.9,34,0,0,-1)
    assert.ok(!overhead||overhead.z<22,'column over the road')
    for(let d=46;d<56;d+=.15){
      const [x,z]=lower(s*1.63,d)
      assert.ok(walls.clear({x,z})&&approachFloor(steps,x,z)>terrain(x,z))
    }
  }
  assert.equal(bridgeRay.hit(.2,square+.993,59.72,0,0,1)?.finish,Finish.metal)
})

test('both sides of the Estrada crossing have continuous limewash and coping, with no stepped planters',()=>{
  for(const s of [-1,1]){
    for(const v of [15.5,17.4,19.5,22,25,29,33,37,40,44.5,47]){
      const y=approachFloor(steps,...lower(0,v))
      for(const [dy,finish] of [[.33,Finish.plaster],[.79,Finish.carved]]){
        const face=bridgeRay.hit(s*8,y+dy,v,-s,0,0)
        assert.equal(face?.finish,finish)
        assert.ok(face.x*s>2.82&&face.x*s<2.9)
      }
      if(v<20){
        for(const u of [3.92,5.75]){
          const [x,z]=lower(s*u,v)
          assert.ok(walls.clear({x,z}),'invisible planter beside the bridge')
          assert.equal(bridgeRay.hit(s*u,185,v,0,-1,0),undefined)
        }
      }
    }
  }
})

test('the south bank rises gently to the chapel retaining wall and stays below its coping',()=>{
  for(let u=3;u<=18;u+=.5){
    const ground=v=>terrain(...lower(u,v))
    for(let v=15.25;v<=23;v+=.25){
      assert.ok(Math.abs(ground(v)-ground(v-.25))<.25,'vertical cut below chapel at '+[u,v])
    }
    const atFace=ground(15)
    const support=bridgeRay.hit(u,atFace+.25,17,0,0,-1)
    assert.ok(support&&support.z>=13&&support.z<=15,'daylight beneath terrace at '+u)
  }
})

test('both grottoes face onto the last landing with recessed figures, grilles and a covered roof',()=>{
  const mesh=escadaria(steps,{},terrain),ray=landmarkRay(mesh,steps,0)
  const solid=new Walls(mesh.blocks)
  for(const s of [-1,1]){
    const through=t=>ray.hit(8.7*s,211.76,-70.25+t,s,0,0)
    const grille=through(0),figure=through(.21)
    assert.equal(grille.finish,Finish.metal)
    assert.equal(figure.finish,Finish.carved)
    assert.ok(figure.distance-grille.distance>.8)
    assert.equal(through(.94).finish,Finish.carved)
    assert.equal(through(2.1).finish,Finish.ashlar)
    const [x,z]=lower(s*8.83,-70.25)
    assert.ok(solid.clear({x,z}))
    assert.equal(ray(s*12,217,-68.41,0,-1,0),Finish.foliage)
  }
})

test('Casa dos Capelães has a supported arcade, level roof walk and clear connection to the north chapel',()=>{
  const {lookout,upper:level}=bom.court
  for(let i=8;i<lookout.length;i+=2){
    const j=(i+2)%lookout.length
    for(const [x,z] of edgeSamples(upper(lookout[i],lookout[i+1]),upper(lookout[j],lookout[j+1]))){
      assert.ok(terrain(x,z)>level-18.75,'exposed foot of arcade')
      assert.ok(!walls.clear({x,z}),'unguarded terrace edge')
    }
  }
  const path=[upper(-35.6,38),upper(-41.5,38),upper(-42,58)]
  for(let i=1;i<path.length;i++) for(const [x,z] of edgeSamples(path[i-1],path[i],.16)){
    assert.ok(walls.clear({x,z}))
    assert.equal(pelicanoFloor(bom,x,z),level+.024)
    assert.ok(terrain(x,z)<=level)
  }
  assert.equal(courtRay(-39,211.9,77),Finish.glass)
  const rail=courtRay.hit(-37,215.18,77),window=courtRay.hit(-37,216.76,77)
  assert.equal(rail.finish,Finish.metal)
  assert.equal(window.finish,Finish.glass)
  assert.ok(window.distance>rail.distance+.75)
  assert.equal(courtRay(-42,221,58,0,-1,0),Finish.slabs)
})

test('the terraced gardens and neighbouring buildings remain seated above the surveyed slopes',()=>{
  for(const {level,hosts} of bom.terraces) for(const id of hosts){
    for(const p of source.byId.get(id).rings) for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      for(const [x,z] of edgeSamples([p[j],p[j+1]],[p[i],p[i+1]],.41))
        assert.ok(Math.abs(terrain(x,z)-level)<.002,'uneven foundation '+id)
    }
  }
  for(const [v,z,level] of [[41.66,57.4,213.938],[57.4,64.4,210.58]]){
    for(let d=v;d<=z;d+=.22) for(let u=15.9;u<33.6;u+=.22){
      const [x,y]=upper(u,d),g=terrain(x,y)
      assert.ok(g<level-.05&&g>level-11,'exposed or buried parterre at '+[u,d,g])
      assert.ok(!walls.clear({x,z:y}))
    }
  }
  assert.equal(courtRay(24.75,220,49.53,0,-1,0),Finish.foliage)
  assert.equal(courtRay(28.55,220,49.53,0,-1,0),Finish.grass)
  for(const u of [40,44,48,51,54]) for(const v of [-10,-2,7,18,31]){
    assert.ok(Math.abs(terrain(...upper(u,v))-bom.court.upper)<.002,'raised paving in front of the hotel')
  }
})

test('neither rail abutment nor the hairpin lifts either lane of the Estrada',()=>{
  let count=0
  for(const {road,ax,az,bx,bz} of source.segments.query(steps.x,steps.z,90)){
    if(road.name!=='Estrada de Bom Jesus'||road.kind>2) continue
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz)
    for(const side of [-.43,0,.43]){
      const x=-dz*side*road.width/len,z=dx*side*road.width/len
      let prev
      for(const [a,b] of edgeSamples([ax+x,az+z],[bx+x,bz+z],.35)){
        const u=(a-steps.x)*Math.cos(steps.angle)+(b-steps.z)*Math.sin(steps.angle)
        const v=(b-steps.z)*Math.cos(steps.angle)-(a-steps.x)*Math.sin(steps.angle)
        if(u< -63||u>36||v< -16||v>38) continue
        const h=terrain(a,b)
        if(prev){
          const run=Math.hypot(prev.a-a,prev.b-b)
          assert.ok(Math.abs(prev.h-h)<run*.157+.001,'road kink at '+[u,v])
          count++
        }
        prev={a,b,h}
      }
    }
  }
  assert.ok(count>800)
})

test('the 91% passenger sightline reaches a closed retaining wall from both tracks, with a continuous projecting coping',()=>{
  const ray=landmarkRay(court,{x:I.x,z:I.z,angle:I.a},0)
  const t=.910001,u=carStart+(carEnd-carStart)*t*t*(3-2*t)
  const [dx,dy]=passengerEye(true),x=u+dx,y=railY(u)+dy
  for(const s of [-1,1]){
    for(let v=-3;v<=5;v+=.5) for(const h of [213,214.42,215.16,216.22,217.2]){
      const hit=ray.hit(x,y,s*railOffset,L+8.5-x,h-y,v-s*railOffset)
      assert.ok(hit&&hit.x<=L+9,'open wall at '+[s,v,h])
      assert.ok([Finish.ashlar,Finish.carved,Finish.foliage,Finish.plaster].includes(hit.finish))
    }
    // An upward ray through either overhang used to see sky even after
    // the pier was extended downward. Check each of the three runs.
    for(const [x,n] of [[17.7,5.5],[22.5,16.5],[27.45,28]]){
      const y=bom.court.lower+(bom.court.upper+.024-bom.court.lower)*n/34
      for(const [overhang,h] of [[.19,.68],[.219,.744]]){
        const hit=courtRay.hit(s*x,y+.16,38.2+3.22+.172+overhang,0,1,0)
        assert.equal(hit?.finish,Finish.carved)
        assert.ok(Math.abs(hit.y-y-h)<.002)
      }
    }
  }
})

test('the public station approach has level landings and 26 supported steps in both directions',()=>{
  for(const u of [-36.36,-35.6,-34.84]){
    const stairs=edgeSamples(upper(u,48.73),upper(u,38.81),.088)
    for(const path of [stairs,stairs.slice().reverse()]){
      let previous
      for(const [x,z] of path){
        const h=pelicanoFloor(bom,x,z)
        assert.ok(walls.clear({x,z})&&h>terrain(x,z))
        if(previous!==undefined) assert.ok(Math.abs(h-previous)<.063)
        previous=h
      }
    }
  }
  const short=stationFloor(...railXY(L+2,0)),rise=(bom.court.upper+.024-short)/26
  for(let i=0;i<26;i++){
    const v=47.57-(i+.5)*8/26
    const hit=courtRay.hit(-35.6,220,v,0,-1,0)
    assert.equal(hit?.finish,Finish.carved)
    assert.ok(Math.abs(hit.y-short-(i+1)*rise)<.001)
  }
  for(const s of [-1,1]){
    const path=gardenPath(bom,s)
    for(let j=1;j<path.length;j++) for(const [x,z] of edgeSamples(path[j-1],path[j],.12)){
      assert.ok(walls.clear({x,z}))
      assert.ok(pelicanoFloor(bom,x,z)>terrain(x,z),'hill above curved walk')
    }
  }
  const route=world.centre.sights.find(s=>s.id==='elevador-topo').walk
  for(let j=1;j<route.length;j++) for(const [x,z] of edgeSamples(route[j-1],route[j],.05)){
    const y=stationFloor(x,z)??pelicanoFloor(bom,x,z)
    assert.ok(walls.clear({x,z})&&y>terrain(x,z),'blocked entrance to Largo do Pelicano')
  }
})

test('Estrada de Bom Jesus crosses under the vaulted stair in either direction without changing levels',()=>{
  const sides=new Walls(retaining,1.08)
  for(const direction of [-1,1]) for(const lane of [-1.6,0,1.6]){
    let tunnel=false
    for(let j=-38;j<=38;j++){
      const u=j*.25*direction,v=27.1+.51*u+lane,[x,z]=lower(u,v)
      tunnel=below(x,z,tunnel)
      assert.equal(tunnel,Math.abs(u)<8.18)
      assert.equal(lowered(x,z),0)
      assert.ok(sides.clear({x,z}))
      if(Math.abs(u)>2.8) continue
      assert.equal(below(x,z,false),false,'walking along the bridge must not drop to the road')
      const road=terrain(x,z),deck=approachFloor(steps,x,z)
      const hit=bridgeRay.hit(u,road+.08,v,0,1,0)
      assert.equal(hit?.finish,Finish.ashlar)
      assert.ok(hit.y-road>4.45&&deck>hit.y,'no vehicle clearance or missing stair deck')
    }
  }
  for(let v=1;v<69;v+=.123){
    const [x,z]=lower(0,v)
    assert.ok(approachFloor(steps,x,z)>terrain(x,z))
    assert.ok(!below(x,z,false)&&walls.clear({x,z}))
  }
})

test('Guadalupe paving meets the middle and both corners of the first step and rejoins the source path',()=>{
  const at=frame(chapel.x,chapel.z,chapel.angle),base=terrain(chapel.x,chapel.z)
  const chunks=new Map(windowAt(chapel.x,chapel.z).map(key=>[key,{}]))
  compileScenery(source,chunks)
  const support=elevationProbe(grid,chunks)
  const original=source.byId.get(chapel.building)
  const mesh=guadalupe(chapel,original,terrain),ray=landmarkRay(mesh,chapel,base)
  for(const u of [-1.43,0,1.43]){
    for(const [x,z] of edgeSamples(at(u,1.319),at(u,2.49),.12)){
      const plane=support(x,z)
      assert.ok(Math.abs(plane.paving-base-.156)<.002)
    }
    const first=ray.hit(u,1.5,1.116,0,-1,0)
    assert.equal(first?.finish,Finish.carved)
    assert.ok(Math.abs(first.y-.262)<.002)
  }
  const second=ray.hit(0,1.5,.783,0,-1,0)
  assert.ok(Math.abs(second.y-.367)<.002)
  const {path,source:prior}=chapel.approach
  assert.deepEqual(path.slice(-2),prior.slice(-2))
  const clear=new Walls(mesh.blocks)
  for(let i=2;i<path.length;i+=2){
    for(const [x,z] of edgeSamples(path.slice(i-2,i),path.slice(i,i+2),.12)){
      assert.ok(clear.clear({x,z}))
      assert.ok(support(x,z).paving!==undefined,'missing paved link to the original path')
    }
  }
})
