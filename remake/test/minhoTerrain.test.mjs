import test from 'node:test'
import assert from 'node:assert/strict'
import {pointInRing,rect} from '../../src/core/math.js'
import {walkRings} from '../sites/minhoLot.mjs'
import {cutRings,cutKerbs,ringOverlaps} from '../dist/mallGround.js'
import {kerbUV} from '../dist/sidewalk.js'
import {bounds} from '../dist/district.js'
import {columns,grade,groundMesh,rows,sampleGrid} from '../dist/terrain.js'
import {cellSize} from '../dist/cells.js'

test('garage and escalator cuts preserve sloping kerb quads for UV packing',()=>{
  const wall=[0,2,1, 6,5,1, 6,4.8,1, 0,2,1, 6,4.8,1, 0,1.8,1]
  const cut=new Float32Array(cutKerbs(wall,[[2,0,4,0,4,2,2,2]]))
  assert.equal(cut.length,36)
  assert.deepEqual([...cut.slice(3,6)],[2,3,1])
  assert.deepEqual([...cut.slice(18,21)],[4,4,1])
  const uv=kerbUV(cut)
  assert.ok(uv.every(Number.isFinite))
  assert.ok(Math.abs(uv[5]-.2)<1e-6&&Math.abs(uv[23]-.2)<1e-6)
})
const area=points=>{
  let total=0
  for(let i=0;i<points.length;i+=9){
    const x=points[i],z=points[i+2],u=points[i+3],v=points[i+5],s=points[i+6],t=points[i+8]
    total+=Math.abs((u-x)*(t-z)-(s-x)*(v-z))/2
  }
  return total
}
const ringArea=ring=>{
  let total=0
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
    total+=ring[j]*ring[i+1]-ring[i]*ring[j+1]
  return Math.abs(total)/2
}
const covered=(points,x,z)=>{
  for(let i=0;i<points.length;i+=9){
    const ax=points[i],az=points[i+2],bx=points[i+3],bz=points[i+5],cx=points[i+6],cz=points[i+8]
    const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
    if(!d) continue
    const a=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d
    const b=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d
    if(a>=-1e-7&&b>=-1e-7&&a+b<=1+1e-7) return true
  }
  return false
}

test('cutRings cuts several footprints across a cell seam and keeps raised heights',()=>{
  const grid=sampleGrid((x,z)=>.01*x+.02*z)
  const left={left:0,top:0,right:3,bottom:6},right={left:3,top:0,right:6,bottom:6}
  const rings=[rect(3,3,2,4,0),rect(1,5,1,1,0)]
  assert.ok(ringOverlaps(rings[0],left)&&ringOverlaps(rings[0],right))
  assert.ok(ringOverlaps(rings[1],left)&&!ringOverlaps(rings[1],right))
  const a=groundMesh(grid,left),b=groundMesh(grid,right)
  const ca=cutRings(a.positions,a.indices,rings),cb=cutRings(b.positions,b.indices,rings)
  const removed=18-area(ca)+18-area(cb),expected=rings.reduce((sum,ring)=>sum+ringArea(ring),0)
  assert.ok(Math.abs(removed-expected)<1e-6,removed+' != '+expected)
  for(const out of [ca,cb]) for(let i=0;i<out.length;i+=3)
    assert.ok(Math.abs(out[i+1]-grade(grid,out[i],out[i+2]))<1e-5)
  for(let z=.25;z<6;z+=.25){
    const a=covered(ca,3,z),b=covered(cb,3,z)
    assert.equal(a,b,'Seam gap at '+z)
    assert.equal(a,z<=1||z>=5,'Cut coverage at '+z)
  }

  const positions=[],indices=[]
  for(let z=0;z<=6;z+=3) for(let x=0;x<=6;x+=3) positions.push(x,10+grade(grid,x,z)+.156,z)
  for(let z=0;z<2;z++) for(let x=0;x<2;x++){
    const k=z*3+x
    indices.push(k,k+3,k+4,k,k+4,k+1)
  }
  const raised=cutRings(positions,indices,rings)
  assert.ok(Math.abs(36-area(raised)-expected)<1e-6)
  for(let i=0;i<raised.length;i+=3)
    assert.ok(Math.abs(raised[i+1]-10-grade(grid,raised[i],raised[i+2])-.156)<1e-5)
})

test('Minho exterior escalator rings cut every overlapping terrain cell seamlessly',()=>{
  assert.ok(walkRings.length>0)
  const grid=new Array(columns*rows).fill(0),cells=new Map()
  for(const ring of walkRings){
    const xs=ring.filter((_,i)=>i%2===0),zs=ring.filter((_,i)=>i%2===1)
    const left=Math.floor(Math.min(...xs)/cellSize),right=Math.floor((Math.max(...xs)-1e-9)/cellSize)
    const top=Math.floor(Math.min(...zs)/cellSize),bottom=Math.floor((Math.max(...zs)-1e-9)/cellSize)
    for(let i=left;i<=right;i++) for(let j=top;j<=bottom;j++){
      const key=i+','+j
      if(ringOverlaps(ring,bounds(key))){
        if(!cells.has(key)) cells.set(key,[])
        cells.get(key).push(ring)
      }
    }
  }
  assert.ok(cells.size>1)
  let removed=0
  const outputs=new Map()
  for(const [key,rings] of cells){
    const {positions,indices}=groundMesh(grid,bounds(key))
    const out=cutRings(positions,indices,rings)
    outputs.set(key,out)
    removed+=cellSize*cellSize-area(out)
    for(let i=0;i<out.length;i+=3) assert.equal(out[i+1],0)
    for(let i=0;i<out.length;i+=9){
      const x=(out[i]+out[i+3]+out[i+6])/3,z=(out[i+2]+out[i+5]+out[i+8])/3
      for(const ring of rings) assert.ok(!pointInRing(x,z,ring))
    }
  }
  assert.ok(Math.abs(removed-walkRings.reduce((sum,ring)=>sum+ringArea(ring),0))<.01)
  for(const [key,out] of outputs){
    const [i,j]=key.split(',').map(Number)
    for(const [di,dj] of [[1,0],[0,1]]){
      const other=outputs.get((i+di)+','+(j+dj))
      if(!other) continue
      for(let t=.5;t<cellSize;t+=1.5){
        const x=di?(i+1)*cellSize:i*cellSize+t,z=dj?(j+1)*cellSize:j*cellSize+t
        assert.equal(covered(out,x,z),covered(other,x,z),'Seam gap '+key+' at '+t)
      }
    }
  }
})

test('ringOverlaps keeps distant cells untouched',()=>{
  const ring=rect(3,3,2,4,0)
  assert.equal(ringOverlaps(ring,{left:3,top:0,right:6,bottom:6}),true)
  assert.equal(ringOverlaps(ring,{left:4,top:0,right:7,bottom:6}),false)
  assert.equal(ringOverlaps(ring,{left:0,top:5,right:6,bottom:8}),false)
})
