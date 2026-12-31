import test from 'node:test'
import {localSpecies} from '../compiler/planting.mjs'
import assert from 'node:assert/strict'
import {dist2,dSegment2,extents,frame,inside,rect} from '../shared/core/math.js'
import {inClearing} from '../shared/world/sites/parque.js'
import {hillPoint,localHill,onSteps} from '../shared/world/sites/hills.js'
import {INCLINE,railLocal} from '../shared/world/sites/incline.js'
import {inCentre,Spatial} from '../shared/world/spatial.js'
import {World} from '../shared/world/world.js'
import {loadWorld} from '../../tools/snapshot.mjs'
import {cell,windowAt} from '../dist/cells.js'
import {columns,grade,north,step,west} from '../dist/terrain.js'
import {tree} from '../dist/tree.js'
import {world as city} from '../dist/world.js'
import {Finish} from '../sites/finishes.mjs'
import {parkHeight} from '../compiler/parkTerrain.mjs'
import {summitWoods} from '../compiler/sidewalk-plan.mjs'
import {compileScenery} from '../compiler/scenery.mjs'
import {stairClearance,woodland} from '../compiler/woodland.mjs'

test('forest and meadow densities vary across clearings and repeat exactly across seams',()=>{
  const world=new World()
  world.paving={typeAt:()=>-1,cell:()=>({parts:[],ramps:[]})}
  world.streetParking=new Spatial()
  const {x,z}=city.sete[0]
  const chunks=new Map(windowAt(x,z).map(key=>[key,{props:[]}]))
  const rings=[rect(x,z,500,500,0),rect(x+70,z+51,35,90,0)]
  const plot={...extents(rings[0]),kind:2,rings}
  world.areas.add(plot,plot.minX,plot.minZ,plot.maxX,plot.maxZ)
  const build=tiles=>{
    const trees=[]
    woodland(world,tiles,t=>trees.push(t))
    return trees
  }
  const forest=build(chunks)
  assert.ok(forest.length/chunks.size>40&&forest.length/chunks.size<95)
  for(const [key,tile] of chunks){
    const expected=forest.filter(t=>cell(t.x,t.z).join(',')===key)
    assert.deepEqual(build(new Map([[key,tile]])),expected)
  }
  for(const [i,t] of forest.entries()){
    assert.ok(inside(t.x,t.z,rings))
    for(const n of [t.x,t.z,t.a,t.scale]) assert.equal(n,Math.round(n*100)/100)
    for(let j=0;j<i;j++) assert.ok(dist2(t.x,t.z,forest[j].x,forest[j].z)>=4.8**2)
  }
  for(const kind of [3,4]){
    plot.kind=kind
    const meadow=build(chunks)
    assert.ok(meadow.length/chunks.size>12&&meadow.length/chunks.size<28)
    assert.ok(meadow.every(t=>forest.some(p=>p.x===t.x&&p.z===t.z)))
  }
})

test('Bom Jesus reserves the landings, flights and rose garden across both shoulders',()=>{
  for(const [v,width] of [[-36,14],[0,21],[3,14],[63,14],[64,35],[77,35],[80,35],[127,35]]){
    for(const side of [-1,1]){
      // The knot garden and its lower parterre extend past the old lawn.
      const radius=side>0&&v>=59&&v<90?39:width
      assert.ok(stairClearance(...hillPoint(side*(radius-.1),v)))
      if(side<0&&v>=64&&v<=80) continue // overlaps the upper station
      assert.ok(!stairClearance(...hillPoint(side*(radius+.1),v)))
    }
  }
  for(const [u,v] of city.escadaria.approach.centres) assert.ok(stairClearance(...hillPoint(u,-v)))
})

// Project the leaf triangles onto a metre grid. A shared set counts overlapping
// crowns only once, even when a group of trees has several layers of foliage.
function shade(cover,{u:a,v:b},{u:c,v:d},{u:e,v:f}){
  for(let u=Math.ceil(Math.min(a,c,e));u<=Math.max(a,c,e);u++){
    for(let v=Math.ceil(Math.min(b,d,f));v<=Math.max(b,d,f);v++){
      const p=(c-a)*(v-b)-(d-b)*(u-a),q=(e-c)*(v-d)-(f-d)*(u-c),r=(a-e)*(v-f)-(b-f)*(u-e)
      if((p>=0&&q>=0&&r>=0)||(p<=0&&q<=0&&r<=0)) cover.add(u+','+v)
    }
  }
}

function checkStairBanks(world,props){
  const trees=props.filter(p=>p.kind==='tree').map(t=>({...t,...localHill(t.x,t.z)}))
  assert.ok(trees.every(t=>!stairClearance(t.x,t.z)),'a mapped or inferred trunk occupies the terraces')
  const banks=trees.filter(t=>t.woodland&&Math.abs(t.u)<82&&t.v>=-140&&t.v<64)
  for(const side of [-1,1]){
    const flank=banks.filter(t=>Math.sign(t.u)===side&&Math.abs(t.u)<27)
    for(let v=0;v<=58;v++) assert.ok(flank.some(t=>Math.abs(t.v-v)<4),'gap on bank '+side+' at '+v)
    assert.ok(flank.some(t=>t.species==='pine'&&t.scale>=1.95))
  }
  assert.ok(banks.filter(t=>['chestnut','plane','oak'].includes(t.species)).length>=.75*banks.length)
  assert.ok(banks.filter(t=>t.species==='oak'&&t.scale>=2).length>=20)
  // Sample the compiled height grid only where a branch actually overhangs
  // a road or footpath. The ground mesh uses the same triangle diagonal.
  const height=parkHeight(world),cover=new Set()
  const grid=new Proxy([],{
    get:(values,i)=>values[i]??=Math.round(height(west+i%columns*step,north+Math.floor(i/columns)*step)*1000)/1000
  })
  let triangles=0
  for(const trunk of trees){
    const {x,z,a,scale,species}=trunk
    const rail=railLocal(x,z),bank=banks.includes(trunk)
    const nearRail=rail.u>=-25&&rail.u<=INCLINE.length+25&&Math.abs(rail.v)<=24
    const nearSteps=Math.abs(trunk.u)<44&&trunk.v>=-80&&trunk.v<137
    if(!bank&&!nearRail&&!nearSteps) continue
    if(bank) assert.ok(trees.every(t=>t===trunk||dist2(x,z,t.x,t.z)>=4.8**2))
    // Include crown overhang in the clearance check, using the worker transform.
    const mesh=tree(Math.abs(Math.round(31*x+47*z)),false,!!trunk.woodland,species),at=frame(x,z,a)
    const points=[],base=grade(grid,x,z)+.02
    const roads=world.segments.query(x,z,20).filter(({road,ax,az,bx,bz})=>
      !road.underground&&road.kind!==11&&dSegment2(x,z,ax,az,bx,bz)<(road.width/2+9)**2)
    for(let i=0;i<mesh.positions.length;i+=3){
      const [X,Z]=at(scale*mesh.positions[i],scale*mesh.positions[i+2]),track=railLocal(X,Z)
      if(track.u>=0&&track.u<=INCLINE.length) assert.ok(Math.abs(track.v)>4.22)
      if(track.u>=-9&&track.u<=14) assert.ok(Math.abs(track.v)>10.5)
      if(track.u>=INCLINE.length-12&&track.u<=INCLINE.length+5) assert.ok(Math.abs(track.v)>5.2)
      const {u,v}=localHill(X,Z)
      if(v>=64&&v<=127) assert.ok(Math.abs(u)>35)
      if(v>=0&&v<64) assert.ok(Math.abs(u)>9.53)
      if(v>=-49&&v<=-20) assert.ok(Math.abs(u)>5)
      assert.ok(Math.hypot(u,v+59.72)>10.63)
      assert.ok(city.escadaria.approach.centres.every(([a,b])=>Math.hypot(u-a,v+b)>3.5))
      if(!bank) continue
      points.push({u,v})
      for(const {road,ax,az,bx,bz} of roads){
        if(dSegment2(X,Z,ax,az,bx,bz)>(road.width/2+.1)**2) continue
        assert.ok(base+mesh.positions[i+1]*scale-grade(grid,X,Z)>(road.kind<6?4.5:2.5))
      }
    }
    if(!bank) continue
    triangles+=mesh.indices.length/3
    for(let j=0;j<mesh.indices.length;j+=3){
      const i=mesh.indices[j]
      if(mesh.masonry[i]===Finish.foliage) shade(cover,points[i],points[mesh.indices[j+1]],points[mesh.indices[j+2]])
    }
  }
  assert.ok(triangles<160000,'base triangles across the wooded approach '+triangles)
  for(const [area,left,bottom,right,top,min] of [
    ['plaza',-24,-90,15,-74,.75],['bend',-27,-70,-18,-30,.75],
    ['funicular',-65,-60,-46,47,.70],['south',25,-23,54,51,.75],
    ['city approach',15,-95,40,-60,.60],['downhill',-60,-130,60,-100,.50]
  ]){
    let shaded=0
    for(let u=left;u<=right;u++) for(let v=bottom;v<=top;v++) if(cover.has(u+','+v)) shaded++
    assert.ok(shaded>min*(right-left+1)*(top-bottom+1),'insufficient cover at '+area)
  }
}

test('compiled woodland respects mapped surfaces, the water houses, views and walking routes',()=>{
  const world=loadWorld()
  const sites=[...city.sete,city.picoto,city.escadaria,INCLINE,city.bom,...city.bom.ponds,city.sameiro,city.ponteGarden,...city.rodovia,city.spawn]
  const chunks=new Map(sites.flatMap(({x,z})=>windowAt(x,z)).map(k=>[k,{}]))
  compileScenery(world,chunks)
  const props=[...chunks.values()].flatMap(t=>t.props),trees=props.filter(p=>p.woodland)
  checkStairBanks(world,props)
  const existing=props.filter(p=>!p.woodland)
  const upper=city.bom.ponds[1]
  const grove=trees.filter(t=>dist2(t.x,t.z,upper.x,upper.z)<97**2)
  assert.ok(grove.length>=45,'woodland around the upper lake: '+grove.length)
  for(const [key,tile] of chunks){
    const rebuilt=[]
    woodland(world,new Map([[key,{props:tile.props.filter(p=>!p.woodland)}]]),p=>rebuilt.push(p))
    for(const tree of rebuilt){
      const species=localSpecies(tree.x,tree.z,[])
      if(species) tree.species=species
    }
    assert.deepEqual(rebuilt,tile.props.filter(p=>p.woodland),key)
  }
  const {links,sights}=city.centre,lines=[city.picoto.boardwalk,...links,...sights.map(s=>s.walk)]
  for(const {x,z} of [city.sete[0],city.picoto,city.escadaria,city.sameiro,city.ponteGarden,city.rodovia[0]]){
    assert.ok(trees.some(t=>dist2(x,z,t.x,t.z)<180**2))
  }
  for(const {kind,x,z} of trees){
    assert.equal(kind,'tree')
    assert.ok(!inCentre(x,z)&&!onSteps(x,z,6)&&!inClearing(x,z))
    assert.ok(!world.blocked(x,z,2)&&!world.hydro.at(x,z)&&world.paving.typeAt(x,z)<0)
    assert.ok(!world.buildings.query(x,z,0).some(b=>inside(x,z,b.rings)))
    assert.ok(existing.every(p=>dist2(x,z,p.x,p.z)>=(p.kind==='parked'||p.kind==='tree'?5:3)**2))
    const layers=world.areas.query(x,z,0).filter(p=>inside(x,z,p.rings))
    const {u,v}=localHill(x,z)
    const inferred=(u> -23&&u< -16&&v>39&&v<60)||(Math.abs(u)<28&&v< -16&&v>=-78)||(u>28&&u<52&&v>19&&v<56)
    assert.ok(layers.length||inferred||summitWoods.some(p=>inside(x,z,p.rings)),
      'outside mapped lawns and the inferred banks')
    assert.ok(layers.every(p=>[2,3,4].includes(p.kind)))
    for(const {road,ax,az,bx,bz} of world.segments.query(x,z,20)){
      if(!road.underground) assert.ok(dSegment2(x,z,ax,az,bx,bz)>=(road.width/2+2)**2)
    }
    assert.ok(dist2(x,z,city.picoto.x,city.picoto.z)>=28**2)
    assert.ok(city.sete.every(p=>dist2(x,z,p.x,p.z)>=11**2))
    for(const path of lines) for(let i=1;i<path.length;i++){
      assert.ok(dSegment2(x,z,...path[i-1],...path[i])>=3**2)
    }
    for(const {walk,lookAt} of sights) if(lookAt) assert.ok(dSegment2(x,z,...walk.at(-1),...lookAt)>=5**2)
  }
})
