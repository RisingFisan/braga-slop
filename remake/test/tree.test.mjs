import test from 'node:test'
import assert from 'node:assert/strict'
import {tree} from '../dist/tree.js'
import {foliageMap} from '../dist/foliage.js'
import {Finish} from '../sites/finishes.mjs'

const kinds=['plane','elm','linden','oak','chestnut','horseChestnut','pine','stonePine','willow','orange']
const variants=kind=>new Set(Array.from({length:256},(_,seed)=>
  kind==='pollard'?tree(seed,true,false):tree(seed,false,false,kind)))
const library=new Map([...kinds,'pollard'].map(kind=>[kind,variants(kind)]))

function vertices(mesh,finish){
  const points=[]
  mesh.masonry.forEach((tag,i)=>{
    if(tag!==finish) return
    const [x,y,z]=mesh.positions.slice(i*3,i*3+3)
    points.push({y,r:Math.hypot(x,z),green:mesh.colors[i*3+1]})
  })
  return points
}

test('trees keep a clear walk, a rooted trunk and a graded canopy across all forms',()=>{
  for(const [kind,meshes] of library) for(const mesh of meshes){
    const wood=vertices(mesh,Finish.bark),leaves=vertices(mesh,Finish.foliage)
    assert.ok(wood.some(p=>p.y<0&&p.r>.35)&&wood.some(p=>p.y>3&&p.r>.6),kind)
    assert.ok(wood.filter(p=>p.y>.5&&p.y<2.8).every(p=>p.r<.29),kind)
    const low=Math.min(...leaves.map(p=>p.y)),high=Math.max(...leaves.map(p=>p.y))
    const radius=Math.max(...leaves.map(p=>p.r))
    assert.ok(low*.78>=2.8&&radius<=3.8,kind)
    if(kind==='pollard') assert.ok(radius<2.1&&low>4,kind)
    else if(kind==='pine') assert.ok(high>9&&radius<2.6,kind)
    else if(kind==='orange') assert.ok(high<7&&vertices(mesh,Finish.plain).length>0,kind)
    else assert.ok(radius>2.1&&high>=7.5&&high<=9,kind)
    if(kind==='stonePine') assert.ok(low>5.5&&radius>3,kind)
    if(kind==='willow') assert.ok(leaves.filter(p=>p.y<4).length>5,kind)
    const mean=(list,key)=>list.reduce((sum,p)=>sum+p[key],0)/list.length
    const lower=leaves.filter(p=>p.y<low+(high-low)*.25)
    const upper=leaves.filter(p=>p.y>high-(high-low)*.25)
    assert.ok(mean(upper,'green')>mean(lower,'green')*1.2,kind)
    // At avenue scale, the elm's upper branches spread wider than the
    // tapering linden's. Check silhouettes independently of colour.
    const base=leaves.filter(p=>p.y<low+(high-low)*.4)
    const top=leaves.filter(p=>p.y>high-(high-low)*.4)
    const taper=mean(top,'r')/mean(base,'r')
    if(kind==='elm') assert.ok(taper>.85)
    if(kind==='linden') assert.ok(taper<.75)
  }
})

test('indexed tree triangles stay nondegenerate with a single finish per face after float32 placement',()=>{
  for(const [kind,meshes] of library) for(const {positions,colors,indices,masonry} of meshes){
    assert.equal(colors.length,positions.length)
    assert.equal(masonry.length*3,positions.length)
    assert.ok(colors.every(c=>c>=0&&c<=1))
    assert.equal(indices.length%3,0)
    assert.equal(new Set(indices).size,masonry.length)
    const p=Float32Array.from(positions,(v,i)=>.78*v+[4680,322,-5300][i%3])
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2]
      assert.equal(masonry[a],masonry[b])
      assert.equal(masonry[b],masonry[c])
      const x=p[b*3]-p[a*3],y=p[b*3+1]-p[a*3+1],z=p[b*3+2]-p[a*3+2]
      const u=p[c*3]-p[a*3],v=p[c*3+1]-p[a*3+1],w=p[c*3+2]-p[a*3+2]
      assert.ok(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)>1e-5,kind)
    }
  }
})

test('only trailing willow branches have open edges in the crown',()=>{
  for(const [kind,meshes] of library) for(const {masonry,indices} of meshes){
    const open=new Set(),n=masonry.length
    for(let i=0;i<indices.length;i+=3){
      if(masonry[indices[i]]!==Finish.foliage) continue
      for(let j=0;j<3;j++){
        const a=indices[i+j],b=indices[i+(j+1)%3]
        if(!open.delete(b*n+a)) open.add(a*n+b)
      }
    }
    assert.equal(open.size>0,kind==='willow',kind)
  }
})

test('leaf clusters retain contrast at middle distances without broad dark gaps or fine speckle',()=>{
  const map=foliageMap(),{data,width:n}=map.image
  // Average 8 x 8 texels as in the third mip level. One sample now spans
  // almost 5 cm of crown, so shaded leaves should still have visible edges.
  const side=n/8,light=new Float32Array(side*side)
  let fine=0,detail=0,dark=0
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const value=data[4*(y*n+x)+1]
    light[Math.floor(y/8)*side+Math.floor(x/8)]+=value/64
    fine+=Math.abs(value-data[4*(y*n+(x+1)%n)+1])
  }
  for(let y=0;y<side;y++) for(let x=0;x<side;x++){
    const value=light[y*side+x]
    detail+=Math.abs(value-light[y*side+(x+1)%side])
    if(value<80) dark++
  }
  assert.ok(dark<.08*light.length)
  assert.ok(detail/light.length>18&&detail/light.length>1.5*fine/(n*n))
  map.dispose()
})

test('local species vary independently of the placement transform and respect pruning',()=>{
  for(const meshes of library.values()) assert.ok(meshes.size>=4&&meshes.size<=8)
  const examples=kinds.map(k=>tree(76,false,false,k))
  assert.equal(new Set(examples.map(m=>m.positions.join(','))).size,kinds.length)
  assert.equal(new Set(examples.map(m=>m.colors.join(','))).size,kinds.length)
  for(const k of kinds){
    assert.equal(tree(91,true,true,k),tree(91,true,false))
    assert.equal(tree(91,false,true,k),tree(91,false,false,k))
  }
})

test('a dense nine-cell window reuses bounded models and stays under the tree mesh budget',()=>{
  const trees=Array.from({length:700},(_,i)=>tree(i,false,true))
  assert.ok(new Set(trees).size<=32)
  assert.ok(trees.some(m=>library.get('pine').has(m)))
  assert.ok(trees.some(m=>library.get('oak').has(m)))
  assert.ok(trees.every((_,i)=>!library.get('pine').has(tree(i,false,false))))
  for(const [kind,meshes] of library) for(const m of meshes){
    const budget=kind==='pine'?550:kind==='willow'?675:655
    assert.ok(m.indices.length<=3*budget,kind)
    const bytes=m.positions.length*8+m.masonry.length+m.indices.length*4
    assert.ok(bytes<24*1024)
  }
})
