import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {dSegment2,inside} from '../../src/core/math.js'
import {Walls} from '../dist/walk.js'
import {lakeFloor,ponteLake} from '../sites/ponteLake.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'
import {stoneCoords} from '../dist/granite.js'
import {computeNormals} from '../dist/terrain.js'

// Resolve the water and paths from the original independently of the
// district extent, the streamed host record and the manifest.
const world=loadWorld()
const pond=world.areas.query(418,1005,34).find(p=>p.kind===1&&p.rings.length===2&&inside(401,1011,p.rings))
const floor=(x,z)=>world.height(x,z)
function crossing(x,z,landing,rise){
  const {p,width}=world.roads.find(r=>r.kind===8&&(r.flags&2)&&r.p[0]===x&&r.p[1]===z)
  return {path:p,width,landing,rise}
}
const site={
  x:401,z:1011,angle:0,inferred:true,rings:pond.rings,level:-15.386,
  bridges:[crossing(358.1,1056.7,[-15.211,-15.36],.43),crossing(373.2,1061.2,[-15.36,-15.066],.44)],
  jets:[[419,987.7],[385.82,1032.71]],boats:[[430,997,.529],[408,999,1.43],[425,971,-1.9]],
  trees:[[375.316,1056.088,2134],[368.846,1054.557,133]],bench:[375.112,1053.595,-.731]
}
const mesh=ponteLake(site,pond,floor),walls=new Walls(mesh.blocks)

// Sample the rendered faces independently of the walking profile.
function top(x,z){
  const {positions:p,indices:f}=mesh
  let height=-Infinity
  for(let i=0;i<f.length;i+=3){
    const a=3*f[i],b=3*f[i+1],c=3*f[i+2]
    if(x<Math.min(p[a],p[b],p[c])||x>Math.max(p[a],p[b],p[c])) continue
    const dx=p[b]-p[a],dz=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+2]-p[a+2],det=dx*v-dz*u
    if(Math.abs(det)<1e-10) continue
    const s=((x-p[a])*v-(z-p[a+2])*u)/det,t=(dx*(z-p[a+2])-dz*(x-p[a]))/det
    if(s>=-1e-7&&t>=-1e-7&&s+t<=1.0000001)
      height=Math.max(height,(1-s-t)*p[a+1]+s*p[b+1]+t*p[c+1])
  }
  return height
}

test('Parque da Ponte water covers the exact snapshot area, leaving the island dry',()=>{
  const {positions:p,indices:f,colors,masonry}=mesh
  assert.equal(p.length,colors.length)
  assert.ok(p.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array&&masonry.length===p.length/3)
  assert.ok(masonry.includes(1)&&masonry.includes(2))
  assert.ok(p.length/3<65536&&f.every(i=>Number.isSafeInteger(i)&&i>=0&&i<p.length/3))
  let surface=0,expected=0
  for(const ring of pond.rings) for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
    expected+=(ring[j]*ring[i+1]-ring[i]*ring[j+1])/2
  for(let i=0;i<f.length;i+=3){
    const a=3*f[i],b=3*f[i+1],c=3*f[i+2]
    if(p[a+1]!==site.level||p[b+1]!==site.level||p[c+1]!==site.level) continue
    const area=((p[b+2]-p[a+2])*(p[c]-p[a])-(p[b]-p[a])*(p[c+2]-p[a+2]))/2
    assert.ok(area>0)
    assert.ok(inside((p[a]+p[b]+p[c])/3,(p[a+2]+p[b+2]+p[c+2])/3,pond.rings))
    surface+=area
  }
  assert.ok(Math.abs(expected-surface)<.001)
  for(const [x,z] of site.jets) assert.ok(top(x,z)>site.level+3)
  for(const [x,z] of site.boats) assert.ok(top(x,z)>site.level+.03)
  for(const [x,z] of [[363,1062],[372,1068],[373,1069]]) assert.ok(top(x,z)>floor(x,z))
})

test('both bridges expose real timber across the deck, along the bevelled handrails and painted iron on the newels',()=>{
  const positions=Float32Array.from(mesh.positions),indices=Uint16Array.from(mesh.indices)
  const packet={...mesh,positions,indices,normals:computeNormals(positions,indices)}
  const uv=new Float32Array(positions.length)
  assert.ok(stoneCoords(uv,0,packet))
  for(const {path,width} of site.bridges){
    const [x,z]=path,dx=path.at(-2)-x,dz=path.at(-1)-z,length=Math.hypot(dx,dz)
    const angle=Math.atan2(dz,dx),ray=landmarkRay(packet,{x,z,angle},site.level)
    function board(u,v,along){
      const hit=ray.hit(u,2,v,0,-1,0)
      assert.equal(hit?.finish,Finish.board,'plain plank or rail at '+[u,v])
      const {a,b,c}=hit.face
      // Grain is V in the atlas. Check its direction on every edge
      // on each top face, including bridges rotated away from world axes.
      for(const [j,k] of [[a,b],[b,c],[c,a]]){
        const i=j*3,m=k*3
        assert.equal(uv[i+2],-Finish.board)
        const X=positions[i]-positions[m],Z=positions[i+2]-positions[m+2]
        const run=along?(X*dx+Z*dz)/length:(Z*dx-X*dz)/length
        assert.ok(Math.abs(Math.abs(uv[i+1]-uv[m+1])-Math.abs(run)/2.8)<.001,'grain misaligned at '+[u,v])
      }
    }
    for(let i=0;i<36;i++) board((i+.5)*length/36,0,false)
    for(const sign of [-1,1]){
      const side=sign*(width/2+.1)
      for(let i=0;i<6;i++) board(.36+(length-.72)*(i+.5)/6,side,true)
      for(let i=0;i<=6;i++) assert.equal(ray(.36+(length-.72)*i/6,2,side,0,-1,0),Finish.metal)
    }
  }
})

test('both footbridges join the island walkway in either direction, including the sharp western turn',()=>{
  const route=[[351.3,1065.1],[355.2,1061.4],[358.1,1056.7],[366.6,1057.2],[370.5,1057.6],
    [373.2,1061.2],[374,1070.5],[373.9,1076.5],[368.3,1082.7]]
  for(const blocked of [walls,new Walls(mesh.blocks,.56)]){
    for(const points of [route,route.toReversed()]) for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i]
      assert.ok(blocked.clear({x,z}))
      const end=blocked.move({x,z},u-x,v-z,false)
      assert.ok(Math.hypot(end.x-u,end.z-v)<1e-6,'blocked near '+points[i])
    }
  }
  // Soft planting has no collider. Check the visible approaches too.
  const p=mesh.positions
  for(let i=1;i<route.length;i++){
    const [x,z]=route[i-1],[u,v]=route[i]
    if(lakeFloor(site,(x+u)/2,(z+v)/2)!==undefined) continue
    for(let k=0;k<p.length;k+=3){
      if(dSegment2(p[k],p[k+2],x,z,u,v)>.56**2) continue
      if(lakeFloor(site,p[k],p[k+2])!==undefined) continue
      const height=p[k+1]-floor(p[k],p[k+2])
      assert.ok(height<.19||height>2.1,'obstructed path near '+route[i])
    }
  }
  for(const [x,z] of [[445.5,982.7],[353.7,1059.2],[371.3,1056.35]]) assert.ok(walls.clear({x,z}))
  for(const [x,z] of [...site.trees,site.bench,...site.jets,...site.boats]) assert.ok(!walls.clear({x,z}))
})

test('deck heights follow the rendered planks and both rails stop sideways movement',()=>{
  for(const {path,width} of site.bridges){
    for(let i=0;i<path.length;i+=2){
      const x=path[i],z=path[i+1],h=lakeFloor(site,x,z)
      assert.ok(Number.isFinite(h)&&walls.clear({x,z}))
      if(i===0||i===path.length-2) assert.ok(Math.abs(h-floor(x,z)-.156)<.08)
    }
    const [x,z]=path,dx=path.at(-2)-x,dz=path.at(-1)-z,len=Math.hypot(dx,dz)
    for(let j=1;j<20;j++){
      const u=x+dx*j/20,v=z+dz*j/20
      assert.ok(Math.abs(top(u,v)-lakeFloor(site,u,v))<.00001)
      for(const sign of [-1,1]){
        const tx=-sign*dz/len,tz=sign*dx/len
        assert.ok(walls.clear({x:u+.31*tx,z:v+.31*tz}))
        assert.equal(lakeFloor(site,u+tx,v+tz),undefined)
        const end=walls.move({x:u,z:v},tx,tz,false)
        assert.ok(Math.abs(Math.hypot(end.x-u,end.z-v)-(width/2-.36))<.001)
      }
    }
  }
})

test('water collision covers both sides of the island except the deck corridors after rebaking',()=>{
  const again=ponteLake(structuredClone(site),pond,floor)
  assert.deepEqual(again.blocks,mesh.blocks)
  assert.deepEqual(again.positions,mesh.positions)
  assert.deepEqual(again.colors,mesh.colors)
  const water=new Walls(again.blocks,0)
  for(let z=953.17;z<1070;z+=.49) for(let x=357.67;x<445;x+=.49){
    if(!inside(x,z,pond.rings)) continue
    assert.equal(water.clear({x,z}),lakeFloor(site,x,z)!==undefined,'wet point '+x+','+z)
  }
})
