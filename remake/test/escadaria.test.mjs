import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferGeometry,Float32BufferAttribute,Mesh,Raycaster,Vector3} from 'three'
import {hillPoint,localHill,terraceHeight} from '../shared/world/sites/hills.js'
import {escadaria,stairFloor,stairGrade,stairPath} from '../sites/escadaria.mjs'
import {Finish} from '../sites/finishes.mjs'
import {Walls,radius} from '../dist/walk.js'

const site={x:3858,z:-504,angle:1.4222,inferred:true}
const point=(u,v)=>{
  const [x,z]=hillPoint(u,v)
  return {x,z}
}
const height=(u,v)=>stairFloor(site,...hillPoint(u,v))
const starts=Array.from({length:16},(_,i)=>3.75*i+(i>=10?14:0))

// Original hill profile and remake grid diagonal, independent of which
// district or landmark records the active manifest includes.
function corner(x,z){
  const {v}=localHill(x,z)
  const original=179+.56*(Math.min(37.5,Math.max(0,v))+Math.min(22.5,Math.max(0,v-51.5)))+.16*Math.max(0,v-74)
  return Math.round(1000*stairGrade(site,x,z,original))/1000
}
function terrain(x,z){
  const left=3*Math.floor(x/3),top=3*Math.floor(z/3),a=(x-left)/3,b=(z-top)/3
  return corner(left,top)*(1-Math.max(a,b))+corner(left+3,top+3)*Math.min(a,b)
    +(a>b?corner(left+3,top)*(a-b):corner(left,top+3)*(b-a))
}
const mesh=escadaria(site,{rings:[]},terrain)

test('Bom Jesus has 480 upward-facing stone treads with the original rises on the extended walk',()=>{
  const {positions,colors,masonry,indices}=mesh
  assert.ok(positions.length===colors.length&&positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array&&masonry.length===positions.length/3)
  assert.ok(masonry.includes(Finish.plaster))
  assert.ok(indices.length>0&&indices.length<45000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3))
  geometry.setIndex(indices)
  const model=new Mesh(geometry)
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,2)
  for(const s of [-1,1]) for(const v of starts) for(let j=0;j<15;j++){
    const [x,z]=hillPoint(s*(1.6+(j+.5)*6.7/15),v+1.875)
    const y=stairFloor(site,x,z)
    const leg=starts.indexOf(v)
    const source=hillPoint(s*(1.6+(j+.5)*6.7/15),3.5*leg+(leg>=10?14:0)+1.75)
    assert.ok(Math.abs(y-terraceHeight(...source))<1e-8)
    ray.ray.origin.set(x,y+1.7,z)
    const [hit]=ray.intersectObject(model)
    // At the midpoint of a tread the smooth ramp lies half a riser below its top.
    assert.ok(hit&&Math.abs(hit.point.y-y-.07)<.001)
    assert.ok(hit.face.normal.y>.999&&masonry[hit.face.a]===Finish.carved)
  }
  for(const u of [-8.7,-8.4,0,8.4,8.7]){
    const [x,z]=hillPoint(u,42)
    ray.ray.origin.set(x,201.82,z)
    const [hit]=ray.intersectObject(model)
    assert.ok(hit&&Math.abs(hit.point.y-height(u,42))<.001)
    assert.equal(masonry[hit.face.a],Finish.calcada)
  }
  for(let i=1;i<16;i+=2){
    const [x,z]=hillPoint(.27,starts[i]-.99)
    const y=stairFloor(site,x,z)
    ray.ray.origin.set(x,y+1.6,z)
    const [hit]=ray.intersectObject(model)
    assert.ok(hit&&Math.abs(hit.point.y-y-.58)<.001)
    assert.equal(masonry[hit.face.a],Finish.water)
  }
  // The cut stone behind each niche has visible returns on both sides.
  for(const s of [-1,1]){
    const [x,z]=hillPoint(s*1.4,3.75-.54)
    ray.ray.origin.set(x,179.12+2.7,z)
    ray.ray.direction.set(-s*Math.cos(site.angle),0,-s*Math.sin(site.angle))
    const [hit]=ray.intersectObject(model)
    assert.ok(hit&&hit.distance<.4&&masonry[hit.face.a]===Finish.carved)
  }
})

test('both routes ascend and descend every turn with spare clearance and open thresholds',()=>{
  for(const s of [-1,1]){
    const path=stairPath(site,s)
    assert.equal(path.length,34)
    assert.deepEqual(path[0],hillPoint(0,0))
    assert.deepEqual(path.at(-1),hillPoint(0,74))
    for(const direction of [1,-1]){
      const points=[hillPoint(0,-1),...path,hillPoint(0,75)]
      if(direction<0) points.reverse()
      for(const radius of [undefined,.5]){
        const walls=new Walls(mesh.blocks,radius)
        let previous
        for(let i=1;i<points.length;i++){
          const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z
          assert.ok(walls.clear({x,z})&&walls.clear({x:u,z:v}))
          const end=walls.move({x,z},dx,dz)
          assert.ok(Math.hypot(end.x-u,end.z-v)<1e-6)
          if(i===1||i===points.length-1) continue
          const n=Math.ceil(Math.hypot(dx,dz)*10)
          for(let j=0;j<=n;j++){
            const y=stairFloor(site,x+j*dx/n,z+j*dz/n)
            assert.ok(Number.isFinite(y))
            if(previous!==undefined){
              assert.ok((y-previous)*direction>=-1e-8)
              assert.ok(Math.abs(y-previous)<.032)
            }
            previous=y
          }
        }
      }
    }
  }
})

test('rebaking reproduces the same mesh and keeps shrubs behind the coping',()=>{
  assert.deepEqual(escadaria(site,{rings:[]},terrain),mesh)
  const walls=new Walls(mesh.blocks,.08)
  for(let i=0;i<mesh.positions.length;i+=3){
    const x=mesh.positions[i],y=mesh.positions[i+1],z=mesh.positions[i+2]
    const h=y-stairFloor(site,x,z)
    if(h>.16&&h<2.1) assert.ok(!walls.clear({x,z}))
    // Narrow outer turns must stay clear right up to the coping.
    const {u,v}=localHill(x,z)
    if(Math.abs(u)<8.4||Math.abs(u)>=9.35||starts.every(t=>v-t<.5||v-t>3.25)) continue
    assert.ok(h<=.01)
  }
})

test('parapets, sculpture plinths, fountain bowls and terrace furniture prevent shortcuts',()=>{
  const walls=new Walls(mesh.blocks)
  for(const v of [...starts,37.5,74]){
    const outerTurn=starts.indexOf(v)%2===1
    assert.equal(walls.clear(point(0,v)),!outerTurn)
    if(outerTurn){
      assert.ok(!walls.clear(point(0,v-1.3)))
      assert.ok(walls.clear(point(0,v-1.9)))
    }
    for(const s of [-1,1]){
      assert.equal(walls.clear(point(s*8.83,v)),outerTurn)
      for(let j=0;j<=95;j++){
        const u=s*j/10
        if(outerTurn?j<=83:j>=16) assert.ok(!walls.clear(point(u,v)))
      }
      for(const direction of [1,-1]){
        const from=point(s*4,v-direction),to=point(s*4,v+direction)
        assert.ok(walls.clear(from)&&walls.clear(to))
        const end=walls.move(from,to.x-from.x,to.z-from.z)
        assert.ok((localHill(end.x,end.z).v-v)*direction<-.5)
      }
    }
  }
  for(const s of [-1,1]){
    for(let v=0;v<=74;v+=.25){
      assert.ok(!walls.clear(point(s*9.53,v)))
      assert.ok(!walls.clear(point(s*11,v)))
      // The final landing has a chapel embedded in each bank. Both
      // chambers must be solid, but the path outside their walls is free.
      assert.equal(walls.clear(point(s*12.6,v)),v<66.5-radius)
      assert.ok(walls.clear(point(s*16.8,v)))
    }
    for(const v of [38.95,50.05]){
      assert.ok(!walls.clear(point(s*5.312,v)))
      assert.ok(!walls.clear(point(s*6.775,v)))
    }
  }
})

test('the three-metre ground grid clears the treads including both lips of each flight',()=>{
  assert.equal(height(0,0),179.12)
  assert.equal(height(0,74),212.72)
  assert.equal(height(8,42),200.12)
  for(const [u,v] of [[0,-.01],[0,74.01],[-9.54,10],[9.54,60]]) assert.equal(height(u,v),undefined)
  for(const [u,v] of [[0,-1],[0,78],[-13.1,10],[13.1,60]]) assert.equal(stairGrade(site,...hillPoint(u,v),241),241)
  for(const v of [0,74]) for(const u of [-1,0,1]){
    const step=height(u,v)-terrain(...hillPoint(u,v))
    assert.ok(step>.02&&step<.121)
  }
  for(const start of [...starts,37.5,41.25,45,47.75]) for(let i=0;i<=38;i++){
    const v=start+(i===38?3.74999:i*.1)
    for(let j=-95;j<=95;j++){
      const u=j/10
      assert.ok(terrain(...hillPoint(u,v))<height(u,v)-.03)
    }
  }
})
