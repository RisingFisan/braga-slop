import test from 'node:test'
import assert from 'node:assert/strict'
import {cycleCrossings,sidewalkPlan} from '../compiler/sidewalk-plan.mjs'
import {sidewalkHeight,sidewalkMesh} from '../dist/sidewalk.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {importCity} from './compiled-city.mjs'

const rect=(x,z,u,v)=>[x,z,u,z,u,v,x,v]
const grid=sampleGrid((x,z)=>.01*x+.02*z)
const ramp={x:96,z:4,dir:0,half:2,length:1,road:{kind:3}}
const close=(a,b)=>assert.ok(Math.abs(a-b)<.0001,a+' != '+b)

function plans(entries,ramps=[]){
  const chunks=new Map(entries)
  for(const [key,tile] of chunks) tile.sidewalk=sidewalkPlan(tile,ramps,key)
  cycleCrossings(chunks)
  return chunks
}
// A worker only gets the serialized plan for this tile, with no neighbour
// objects or previous bake available after eviction.
const bake=(chunks,key,terrain=grid)=>sidewalkMesh(terrain,key,
  JSON.parse(JSON.stringify(chunks.get(key).sidewalk??null))).map(a=>Float32Array.from(a))
function walls(mesh,axis,line){
  const out=[],p=mesh[3]
  for(let i=0;i<p.length;i+=18){
    if(p[i+axis]!==line||p[i+axis+3]!==line) continue
    const a=p[i+2-axis],b=p[i+5-axis]
    out.push({lo:Math.min(a,b),hi:Math.max(a,b),quad:p.slice(i,i+18)})
  }
  return out.sort((a,b)=>a.lo-b.lo)
}

test('only the exposed owner closes a partial seam, following the draped ramp and the ground',()=>{
  const chunks=plans([
    ['0,0',{ground:[[13,[rect(91,1,96,11)]]]}],
    ['1,0',{ground:[[13,[rect(96,3.3,101,6.37)]],[21,[rect(96,6.37,101,6.58)]],
      [15,[rect(96,6.58,101,8.125)]],[13,[rect(96,10.31,101,12)]]]}]
  ],[ramp])
  const a=bake(chunks,'0,0'),b=bake(chunks,'1,0')
  const check=(mesh,spans)=>{
    const quads=walls(mesh,0,96)
    let k=0
    for(let [from,to] of spans){
      while(from<to-.00001){
        const {lo,hi,quad:q}=quads[k++]
        close(lo,from)
        assert.ok(hi>lo&&hi<=to+.00001)
        for(const [i,foot] of [[0,15],[3,6]]){
          const x=q[i],z=q[i+2]
          close(q[i+1],sidewalkHeight(mesh,x,z))
          close(q[foot+1],grade(grid,x,z))
          assert.ok(q[i+1]>q[foot+1])
        }
        from=hi
      }
      close(from,to)
    }
    assert.equal(k,quads.length)
  }
  check(a,[[1,3.3],[8.125,10.31]])
  check(b,[[11,12]])
  for(const z of [3.4,4,6.4,7,10.5]) close(sidewalkHeight(a,96,z),sidewalkHeight(b,96,z))
  close(sidewalkHeight(a,96,4)-grade(grid,96,4),.042)
  close(sidewalkHeight(a,96,1)-grade(grid,96,1),.156)
  assert.deepEqual(bake(chunks,'1,0'),b)
  assert.deepEqual(bake(chunks,'0,0'),a)
})

test('a clipped path tip, spanning island and packed kerb survive import without changing source records',()=>{
  const west={ground:[[14,[[94,3,96,3.8,96,4.2,94,5]]],[13,[rect(94,8,98,10)]],
    [21,[rect(94,12,96,12.21)]]]}
  const east={ground:[[18,[rect(96,11,101,15)]],[21,[rect(96,12,100,12.21)]]],
    buildings:[{rings:[rect(97,8,98,10)]}]}
  const before=structuredClone([west.ground,east.ground])
  const chunks=plans([['0,0',west],['1,0',east]],[ramp])
  assert.deepEqual([west.ground,east.ground],before)
  const a=bake(chunks,'0,0'),b=bake(chunks,'1,0')
  for(const z of [4,9,12.1]) close(sidewalkHeight(a,96,z),sidewalkHeight(b,96,z))
  close(sidewalkHeight(b,96.3,4)-grade(grid,96.3,4),.042)
  assert.equal(sidewalkHeight(b,96.6,4),undefined)
  assert.ok(Number.isFinite(sidewalkHeight(b,96.8,9)))
  assert.equal(sidewalkHeight(b,97.5,9),undefined)
  assert.ok(Number.isFinite(sidewalkHeight([b[1]],97,12.1)))
  assert.equal(sidewalkHeight(b,97,13),undefined)
  assert.deepEqual([...walls(a,0,96),...walls(b,0,96)],[])
})

test('a missing corner joins both recorded endpoints without extending either flank',()=>{
  const entries=[['-1,0',{ground:[[13,[rect(-1,0,0,.4)]]]}],
    ['0,-1',{ground:[[13,[rect(0,-1,.8,0)]]]}],['0,0',{ground:[]}]]
  for(const order of [entries,[...entries].reverse()]){
    const chunks=plans(structuredClone(order)),mesh=bake(chunks,'0,0')
    for(const [key,x,z] of [['-1,0',0,.3],['0,-1',.7,0]])
      close(sidewalkHeight(mesh,x,z),sidewalkHeight(bake(chunks,key),x,z))
    assert.equal(sidewalkHeight(mesh,.7,.3),undefined)
    assert.deepEqual([...walls(mesh,0,0),...walls(mesh,2,0)],[])
  }
})

test('a diagonal clipped at the origin leaves no interior wall or break in the walking surface',()=>{
  const ground=[[13,[rect(-.21,1,.23,6.23)]]]
  const chunks=plans([['-1,0',{ground}],['0,0',{ground}]])
  for(const key of chunks.keys()){
    const mesh=bake(chunks,key)
    for(const z of [1.01,3.8,5.9,6.22]) close(sidewalkHeight(mesh,0,z),grade(grid,0,z)+.156)
    const p=mesh[3]
    for(let i=0;i<p.length;i+=18) assert.ok(Math.abs(p[i])>1e-8||Math.abs(p[i+3])>1e-8)
  }
})

test('overlapping materials share one face and upload rounding cannot create a second wall',()=>{
  const plan={flags:[],kerbs:[[rect(94,2,96,6)]],cycleTracks:[[rect(94,4,96,7)]],
    exposed:[[1,2,7]],ramps:[]}
  const mesh=sidewalkMesh(grid,'0,0',plan)
  let end=2
  for(const {lo,hi} of walls(mesh,0,96)){
    close(lo,end)
    end=hi
  }
  close(end,7)
  assert.deepEqual(plan.exposed,[[1,2,7]])

  // This narrow sliver disappears when the worker transfers its mesh.
  const x=2304.00005
  const sliver=sidewalkMesh(grid,'24,0',{flags:[[rect(x,3,2306,7)]],kerbs:[],cycleTracks:[],ramps:[]})
  assert.ok(sliver[0].includes(x))
  assert.deepEqual(walls(sliver.map(p=>Float32Array.from(p)),0,2304),[])
})

test('Campo das Hortas follows its garden and court boundaries independently of the kiosk ID',()=>{
  const key='-5,-1'
  const ground=[[3,[rect(-415,-7,-413,-5)]]]
  for(const [type,x] of [[12,-460],[17,-452],[19,-444]])
    ground.push([type,[rect(x,-30,x+3,-2)]])
  const make=id=>sidewalkPlan({ground,buildings:[{id,rings:[rect(-409,-6,-406,-3)]}]},[],key)
  const plan=make(552449978)
  assert.deepEqual(make(42),plan)
  const mesh=sidewalkMesh(grid,key,plan)
  for(const x of [-459,-451,-443]){
    close(sidewalkHeight(mesh,x,-10)-grade(grid,x,-10),.156)
    assert.equal(sidewalkHeight(mesh,x,-12),undefined)
  }
  assert.equal(sidewalkHeight(mesh,-414,-5.5),undefined)
  assert.equal(sidewalkHeight(mesh,-408,-5.5),undefined)
  close(sidewalkHeight(mesh,-404,-5.5)-grade(grid,-404,-5.5),.156)
})

test('only source edges remain as substantial steps across the imported pavement',()=>{
  const {chunks,metadata:{grid}}=importCity()
  const exposed=[]
  for(const [key,{sidewalk}] of chunks) for(const [side,lo,hi] of sidewalk?.exposed??[])
    if(hi-lo>.1) exposed.push([key,side,lo,hi])
  // The mapped footway edge on Rua do Matadouro and the transition to
  // the square near Rua Lopes Gonçalves happen to lie on grid lines.
  assert.deepEqual(exposed.sort(),[['-4,2',0,263.6,264.9],['-9,6',2,-822.31,-816.08]])
  for(const [key,axis,line,from,to] of [['-4,2',0,-384,263.6,264.9],['-9,6',2,576,-822.31,-816.08]]){
    const wall=walls(bake(chunks,key,grid),axis,line).filter(q=>q.hi>from+.0001&&q.lo<to-.0001)
    let end=from
    for(const {lo,hi} of wall){
      close(lo,end)
      end=hi
    }
    close(end,to)
  }
  // Sample the worker's actual triangles in both independently baked cells.
  const probes=[
    // Roundabout 2078 now covers the old chord kerb. Sample the
    // carriageway and the remaining flags on both sides of the seam.
    ['-9,-34','-9,-35',-802.71,-3264,-1],
    ['-9,-34','-9,-35',-803.1,-3264,0], // EN 101 beside Variante do Cávado
    ['29,-52','29,-51',2784.13,-4896,0], // Rua do Pinhal
    ['43,-54','42,-54',4128,-5183.45,1], // Avenida 1º de Maio
    ['-5,-1','-5,-2',-451.115,-96,-1], // gravel beyond Campo das Hortas
    ['-5,0','-4,0',-384,45.44,-1],     // plaza outside the court
    ['-6,0','-5,0',-480,2.528,0],      // shared garden walk
    ['-6,-1','-6,0',-484.33,0,0],      // short garden steps
    ['18,8','18,9',1814.13,864,0],     // Rua Irmãos Sousa
    ['19,8','19,9',1830.22,864,0],     // pedestrian island
    ['20,8','20,9',1951.305,864,0],    // Rua Doutor Egídio Guimarães
    ['-8,-7','-8,-6',-676.419,-576,1], // Rua Inácio José Peixoto
    ['14,-9','15,-9',1440,-777.34,1],  // car park below stone edging
    ['-6,-10','-6,-9',-520.855,-864,1], // straight kerb ending at the gutter
    ['22,8','22,9',2201.7835,864,-1], // realigned cycle kerb folded across itself
    ['-12,-5','-11,-5',-1056,-444.2025,1],
    ['-9,10','-8,10',-768,1055.44,0]
  ]
  for(const [a,b,x,z,material] of probes){
    const first=bake(chunks,a,grid),second=bake(chunks,b,grid)
    for(const mesh of [first,second]){
      if(material<0) assert.equal(sidewalkHeight(mesh,x,z),undefined)
      else close(sidewalkHeight([mesh[material]],x,z),sidewalkHeight(first,x,z))
    }
    assert.deepEqual(bake(chunks,a,grid),first)
  }
  // On Rua da Feira and Rua Doutor Felicíssimo Campos the uncut paths
  // end about two millimetres beyond the line. A 1 cm probe crosses the
  // actual kerb. It must close just inside its own tile.
  for(const [key,x,z,sign] of [['-11,-5',-1056,-444.2025,1],['-9,10',-768,1055.44,-1]]){
    const mesh=bake(chunks,key,grid),p=mesh[3],hits=[]
    assert.ok(Number.isFinite(sidewalkHeight(mesh,x+sign*.001,z)))
    assert.equal(sidewalkHeight(mesh,x+sign*.01,z),undefined)
    for(let i=0;i<p.length;i+=18){
      const a=p[i+2],b=p[i+5]
      if(a===b||z<Math.min(a,b)||z>Math.max(a,b)) continue
      const d=sign*(p[i]+(p[i+3]-p[i])*(z-a)/(b-a)-x)
      if(Math.abs(d)<.01) hits.push(d)
    }
    assert.equal(hits.length,1)
    assert.ok(hits[0]>.001&&hits[0]<.003)
  }
})
