import {bakeRoof,farRoof,ridge} from '../dist/roof.js'
import {batch} from '../dist/backdrop.js'
import {bake} from '../dist/buildings.js'
import {project} from '../dist/preview.js'
import {Walls} from '../dist/walk.js'
import {MeshLambertMaterial,ShapeUtils,Vector2} from 'three'
import {test} from 'node:test'
import assert from 'node:assert/strict'

test('hip ridge follows long axis in either winding and avoids concave footprints',()=>{
  const corners=[[0,0],[20,0],[20,8],[0,8]].map(p=>new Vector2(...p))
  for(const loop of [corners,[...corners].reverse()]){
    const {left,right,rise}=ridge(loop)
    assert.equal(left.y,4)
    assert.equal(right.y,4)
    assert.ok(left.distanceTo(right)>10 && rise>0)
  }
  assert.equal(ridge([...corners.slice(0,2),new Vector2(1,1),corners[3]]),undefined)
})

const h=10
const rectangle=[[0,0],[20,0],[20,8],[0,8]]
const elbow=[[0,0],[20,0],[20,6],[6,6],[6,18],[0,18]]
const court=[[[0,0],[20,0],[20,18],[0,18]],[[6,6],[6,12],[14,12],[14,6]]]
const plan=rings=>rings.map(r=>r.map(([x,z])=>new Vector2(x,z)))
function roof(rings,options={}){
  const loops=plan(rings),source={id:311,roof:true,height:h,...options}
  const before=JSON.stringify({loops,source}),triangles=[]
  bakeRoof(source,loops,(color,a,b,c,d)=>{
    triangles.push({color,a,b,c})
    if(d) triangles.push({color,a,b:c,c:d})
  })
  assert.equal(JSON.stringify({loops,source}),before)
  return triangles
}
const area=({a,b,c})=>((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]))/2
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} vs ${b}`)
const heights=tris=>tris.flatMap(({a,b,c})=>[a[1],b[1],c[1]])
const highest=tris=>Math.max(...heights(tris))

// Check every facet covering this point, including both sides of a
// subdivision. Disagreeing heights would expose daylight along a crease.
function sample(tris,x,z){
  const p=[x,0,z]
  let y
  for(const t of tris){
    const s=area(t)
    if(s<=1e-10) continue
    const u=area({...t,a:p})/s,v=area({...t,b:p})/s,w=1-u-v
    if(Math.min(u,v,w)<-1e-8) continue
    const height=u*t.a[1]+v*t.b[1]+w*t.c[1]
    if(y!==undefined) close(height,y)
    y=height
  }
  return y
}
function check(tris,rings){
  const footprint=plan(rings).reduce((s,r,i)=>s+(i?-1:1)*Math.abs(ShapeUtils.area(r)),0)
  close(tris.reduce((s,t)=>s+area(t),0),footprint)
  assert.ok(highest(tris)>h&&highest(tris)<=h+3+1e-8)
  for(const t of tris){
    for(const p of [t.a,t.b,t.c]) assert.ok(p.every(Number.isFinite)&&p[1]>=h-1e-8)
    assert.ok(area(t)>=-1e-8)
    if(area(t)>1e-8){
      for(const [a,b] of [[t.a,t.b],[t.b,t.c],[t.c,t.a]])
        close(sample(tris,(a[0]+b[0])/2,(a[2]+b[2])/2),(a[1]+b[1])/2)
    }
  }
}

test('pitches reach the eaves on both wings and leave the courtyard and recesses open',()=>{
  const u=[[0,0],[20,0],[20,18],[14,18],[14,6],[6,6],[6,18],[0,18]]
  for(const rings of [[elbow],[u],court,[...court].map(r=>r.toReversed()),[u.toReversed()]]){
    const tris=roof(rings)
    check(tris,rings)
    for(const ring of rings) for(const [x,z] of ring) close(sample(tris,x,z),h)
    for(const [x,z] of [[3,9],[3,3],[10,3]]) close(sample(tris,x,z),h+1.44)
    assert.equal(sample(tris,10,9),undefined)
    assert.equal(sample(tris,-.1,3),undefined)
    if(rings[0]!==elbow) close(sample(tris,17,9),h+1.44)
  }
})

test('irregular corners, repeated endpoints and the five-sided café keep a closed roof',()=>{
  // Source 446995813 on Rua Dom Diogo de Sousa, immediately east of Arco.
  const cafe=[[-361,-52.6],[-358.3,-52.6],[-351.6,-51.5],[-350.9,-31.7],[-362.1,-30]]
  for(const ring of [cafe,[[0,0],[9,0],[2,2],[0,9]],[[0,0],[6,0],[2,5]],
    [[0,0],[4,0],[8,0],[8,0],[8,8],[0,8],[0,0]]]){
    const tris=roof([ring])
    check(tris,[ring])
    for(const [x,z] of ring) close(sample(tris,x,z),h)
    assert.ok(JSON.stringify(roof([ring]))===JSON.stringify(tris))
  }
  assert.equal(roof([[[1,1],[1,1],[2,2]]]).length,0)
})

test('a flat tag beats a procedural pitch and colours stay independent of shape and façade material',()=>{
  for(const options of [
    {roof:false},{roofFinish:'Flat terrace'},{exterior:{shape:'flat'}},
    {roof:false,exterior:{roof:0xe96b39,material:'tiles'}},
    {roofFinish:'Red tile',exterior:{shape:'flat'}},
    {roofFinish:'Flat terrace',exterior:{shape:'gabled',roof:0xe96b39}}
  ]) close(highest(roof([elbow],options)),h)
  for(const shape of ['flat','hipped','pyramidal']){
    const tris=roof([rectangle],{roof:false,exterior:{shape,roof:0x808080,colour:0xaabbcc,material:'concrete'}})
    assert.ok(tris.every(t=>t.color===0x808080))
    assert.equal(highest(tris)>h,shape!=='flat')
  }
  for(const [roofFinish,color] of [['Red tile',0xc46b49],['Weathered tile',0xa7553e]]){
    const tris=roof([elbow],{roof:false,roofFinish,exterior:{roof:0x808080}})
    check(tris,[elbow])
    assert.ok(tris.every(t=>t.color===color))
  }
  for(const id of [0,311]) assert.ok(JSON.stringify(roof([elbow],{row:7,id}))===JSON.stringify(roof([elbow],{row:8,id})))
})

test('one packed skyline ridge follows the long axis in either orientation and flat lids stay level',()=>{
  const c=Math.cos(.73),s=Math.sin(.73)
  for(const [width,length] of [[8,20],[20,8],[6,6]]){
    const ring=[[0,0],[0,width],[length,width],[length,0]].map(([x,z])=>[x*c-z*s+128,x*s+z*c-55])
    for(const pitch of [0,1]){
      const block=Object.freeze([...ring.flat(),h,-6,pitch,22746378])
      const tris=[],ends=new Set()
      let faces=0
      farRoof(block,(color,a,b,c,d)=>{
        faces++
        assert.equal(color,0x808080)
        tris.push({a,b,c})
        if(d) tris.push({a,b:c,c:d})
        for(const p of [a,b,c,d]) if(p&&p[1]>h) ends.add(p)
      },0x808080)
      assert.equal(faces,pitch?4:1)
      assert.equal(tris.length,pitch?6:2)
      assert.equal(ends.size,pitch?2:0)
      assert.ok(tris.every(t=>area(t)>0))
      close(tris.reduce((n,t)=>n+area(t),0),width*length)
      if(pitch){
        const detail=roof([ring])
        check(tris,[ring])
        for(const [x,y,z] of ends) close(sample(detail,x,z),y)
      }else close(highest(tris),h)
    }
  }
})

test('flat and pitched skyline blocks share one batch with distinct upward face normals',()=>{
  const material=new MeshLambertMaterial({vertexColors:true})
  const mesh=batch(material,face=>{
    farRoof([0,0,0,8,20,8,20,0,h,-5,1],face)
    farRoof([20,0,20,8,40,8,40,0,h,-5,0],face)
  })
  const {geometry}=mesh
  try{
    assert.ok(mesh.material===material)
    assert.equal(geometry.groups.length,0)
    assert.equal(geometry.index.count,24)
    const {position,normal,color}=geometry.attributes
    assert.equal(position.count,18)
    assert.equal(position.count,color.count)
    const directions=new Set()
    for(let i=0;i<normal.count;i++){
      assert.ok(normal.getY(i)>0)
      directions.add([normal.getX(i),normal.getZ(i)].map(n=>Math.round(n*1000)).join(','))
    }
    assert.equal(directions.size,5)
  }finally{
    geometry.dispose()
    material.dispose()
    mesh.dispose()
  }
})

test('roof edits, undo and a fresh bake preserve the source, seams and collision footprint',()=>{
  const source={id:311,row:2,height:h,base:3,low:2,floors:3,roof:true,
    rings:court.map(r=>r.flat()),exterior:{shape:'hipped',roof:0xe96b39}}
  const base=bake(source),tiles=[{roads:[],packets:[base]},{roads:[],packets:[base]}]
  const edits=new Map([['building/311',{kind:'facade',tint:0xffe6bd,roofFinish:'Flat terrace'}]])
  const peak=p=>p.positions.reduce((top,v,i)=>i%3===1?Math.max(top,v):top,-Infinity)
  const {active}=project(tiles,edits,new Map())
  assert.equal(active.size,1)
  const flat=active.get(2)
  assert.ok(peak(base)>source.base+h)
  close(peak(flat),source.base+h)
  assert.ok(flat.rings===base.rings)
  assert.ok(project(tiles,new Map(),active).active.get(2)===base)
  assert.equal(project([],edits,active).active.size,0)
  const fresh=bake(structuredClone(source))
  const restored=project([{roads:[],packets:[fresh]}],edits,new Map()).active.get(2)
  for(const packet of [base,flat,fresh,restored]){
    const walls=new Walls([packet])
    assert.ok(walls.clear({x:10,z:9})&&!walls.clear({x:3,z:9}))
    const stop=walls.move({x:10,z:9},10,0)
    assert.ok(walls.clear(stop)&&stop.x<14)
  }
  for(const [a,b] of [[base,fresh],[flat,restored]]) for(const key of ['positions','normals','colors','indices']){
    assert.equal(a[key].length,b[key].length)
    assert.ok(a[key].every((v,i)=>Number.isFinite(v)&&v===b[key][i]),key)
  }
  assert.equal(source.exterior.roof,0xe96b39)
  assert.equal(source.roofFinish,undefined)
})

test('mapped roof profiles close the walls and keep mapped colours on the slopes',()=>{
  const mapped=(rings,shape)=>roof(rings,{roof:false,tint:0xabc123,exterior:{shape,roof:0x808080}})
  for(const shape of ['gabled','skillion','round']){
    const tris=mapped([rectangle],shape)
    check(tris,[rectangle])
    const peak=highest(tris)
    assert.ok(tris.some(t=>t.color===0xabc123))
    for(const t of tris) assert.equal(t.color,area(t)>1e-8?0x808080:0xabc123)
    const north=sample(tris,10,0),south=sample(tris,10,8)
    if(shape==='skillion'){
      close(Math.min(north,south),h)
      close(Math.max(north,south),peak)
      close(sample(tris,10,4),(h+peak)/2)
      const cycled=rectangle.slice(2).concat(rectangle.slice(0,2))
      close(sample(mapped([cycled],shape),10,0),north)
    }else{
      close(north,h)
      close(south,h)
      close(sample(tris,2,4),peak)
      close(sample(tris,20,4),peak)
      if(shape==='round') assert.ok(sample(tris,10,2)>(h+peak)/2)
    }
    const withCourt=mapped(court,shape)
    check(withCourt,court)
    assert.equal(sample(withCourt,10,9),undefined)
  }
  for(const shape of ['pyramidal','dome']){
    const tris=mapped([rectangle],shape)
    check(tris,[rectangle])
    close(sample(tris,10,4),highest(tris))
    close(sample(tris,0,4),h)
    assert.ok(sample(tris,5,4)<highest(tris))
  }
})
