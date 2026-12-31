import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {collections} from '../sites/collections.mjs'
import {station} from '../sites/station.mjs'
import {amarante} from '../sites/amarante.mjs'
import {portaNova} from '../sites/portaNova.mjs'
import {Finish} from '../sites/finishes.mjs'
import {world,heritageHost} from '../dist/world.js'
import {Walls} from '../dist/walk.js'
import {computeNormals,grade} from '../dist/terrain.js'
import {districtSamples,filteredSurvey,readSurvey} from '../compiler/terrainSurvey.mjs'
import {footingRange} from './landmark-elevation.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

const snapshot=loadWorld(),grid=districtSamples(filteredSurvey(readSurvey(undefined,snapshot)))
const terrain=(x,z)=>grade(grid,x,z)
const sites=new Map(world.collections.map(site=>[site.id,site]))
const point=({x,z,angle:a},u,v)=>({x:x+u*Math.cos(a)-v*Math.sin(a),z:z+u*Math.sin(a)+v*Math.cos(a)})
function model(id,floor=terrain){
  const site=sites.get(id),base=floor(site.x,site.z),source=snapshot.byId.get(site.building)
  const mesh=collections(site,source,floor)
  return {site,source,mesh,base,ray:landmarkRay(mesh,site,base),walls:new Walls(mesh.blocks)}
}

test('Collections keep tagged, finite geometry, metre-scale UVs and repeatable world solids',()=>{
  for(const id of ['balneario','imagem','brickstore','muzeu','cordofones','priscos','dume']){
    const {mesh,source}=model(id)
    const {positions:p,colors,masonry,indices:i,blocks}=mesh
    assert.ok(p.length&&p.length===colors.length&&p.length===3*masonry.length,id)
    assert.ok(p.every(Number.isFinite)&&colors.every(Number.isFinite),id)
    assert.ok(masonry instanceof Uint8Array&&masonry.every(tag=>tag!==Finish.plain),id)
    assert.ok(i.length%3===0&&i.length>0&&i.length<19000*3,id)
    assert.ok(i.every(k=>Number.isInteger(k)&&k>=0&&k<masonry.length),id)
    const positions=Float32Array.from(p),indices=Uint32Array.from(i)
    const normals=computeNormals(positions,indices)
    const uv=landmarkUVScale({positions,indices,normals,masonry},()=>true)
    assert.ok(uv.edges===indices.length&&uv.maxRepeatsPerMetre<1.1,id)
    if(source) assert.deepEqual(blocks[0].rings,source.rings,id)
    assert.deepEqual(model(id).mesh,mesh,id)
  }
})

test('Station relief and the framed studies at Porta Nova preserve both approaches',()=>{
  const bath=model('balneario'),hall=world.station.exteriors[0]
  assert.equal(bath.ray(0,1.5),Finish.carved)
  assert.equal(bath.ray(.4,2.44),Finish.metal)
  const stationWalls=new Walls([...station(hall,terrain(hall.x,hall.z)).blocks,...bath.mesh.blocks])
  // Diagonal snapshot footway, then the open colonnade.
  for(const [u,v] of [[16.1,1.6],[18.6,2.34],[0,2],[0,.1]]) assert.ok(stationWalls.clear(point(hall,u,v)))
  assert.ok(!stationWalls.clear(point(bath.site,0,.49)))
  const photo=model('imagem'),gate=world.portaNova,house=snapshot.byId.get(104692153)
  const gateWalls=new Walls([house,...portaNova(gate,terrain(gate.x,gate.z)).blocks,...photo.mesh.blocks])
  for(const s of [-1,1]) assert.equal(photo.ray(s*1.53,1.5),Finish.glass)
  assert.equal(photo.ray(0,1.5),undefined)
  assert.ok(gateWalls.clear(point(photo.site,0,.43)))
  for(let v=-3;v<=10;v+=.25) assert.ok(gateWalls.clear(point(gate,0,v)))
})

test('Brick Store keeps the two display ranks under the awning and stops at the passage',()=>{
  const {site,mesh,ray}=model('brickstore')
  const host=snapshot.byId.get(167119699),walls=new Walls([host,...mesh.blocks])
  assert.equal(ray(-1.93,1.1),Finish.metal)
  assert.equal(ray(-2.27,1.5),Finish.glass)
  assert.equal(ray(1.9,1.5),Finish.glass)
  assert.equal(ray(.75,.49),Finish.plaster)
  assert.equal(ray(.75,1.29),Finish.plaster)
  assert.ok(ray.hit(.75,.49).z>ray.hit(.75,1.29).z+.14)
  assert.equal(ray(.8,2,.8,0,1,0),Finish.plaster)
  assert.ok(!walls.clear(point(site,1,.82)))
  for(const u of [-2,0,2,3.55]) assert.ok(walls.clear(point(site,u,1)))
})

test('MUZEU replaces only the seven original lots and opens onto both squares',()=>{
  const {site,mesh,ray,base}=model('muzeu')
  assert.equal(site.replaceSeeds.length,7)
  for(const [i,seed] of site.replaceSeeds.entries()){
    const source=snapshot.allBuildings.find(h=>h.id===0&&h.seed===seed)
    assert.deepEqual(site.replaceRings[i],source.rings[0])
    assert.equal(heritageHost(source),undefined)
    assert.ok(heritageHost({...source,rings:[[0,0,1,0,0,1]]}))
  }
  // The return behind the copper crown abuts a separate building. Its
  // innermost corner used to sit just inside the reconstructed east wall.
  const perimeter=new Walls(mesh.blocks,0)
  for(const id of [473734213,473734216]){
    const r=snapshot.byId.get(id).rings[0]
    for(let i=0;i<r.length;i+=2) assert.ok(perimeter.clear({x:r[i],z:r[i+1]}))
  }
  assert.equal(ray(2,1.8),Finish.timber)
  const rear=point(site,-8.87,-46.08),south=terrain(rear.x,rear.z)-base
  const top=Math.max(13.71,south+12)
  assert.equal(ray(-8.57,south+1.5,-50,0,0,1),Finish.glass)
  assert.equal(ray(-11,top+2.6),Finish.metal)
  assert.equal(ray(1,top+5.73,-25,0,0,1),Finish.glass)
  const roof=v=>ray.hit(-8.47,30,v,0,-1,0)
  assert.equal(roof(-4).finish,Finish.metal)
  assert.ok(roof(-14).y>roof(-4).y+1.95&&roof(-19).y>roof(-41).y+.8)
  const populo=world.populo
  const walls=new Walls([...mesh.blocks,...amarante(populo,terrain(populo.x,populo.z)).blocks])
  assert.ok(!walls.clear(point(site,2,.65)))
  for(let v=1;v<22;v+=.25) assert.ok(walls.clear(point(site,2,v)))
  for(let v=-47;v>-53;v-=.25) assert.ok(walls.clear(point(site,-8.87,v)))
})

test('Stone beds at Dume sit on independent footings and leave the way to the door open',()=>{
  for(const floor of [terrain,(x,z)=>12+.044*(x+890)-.069*(z+1911)]){
    const {site,mesh,ray,walls}=model('dume',floor)
    assert.equal(ray(.31,1.7),Finish.timber)
    assert.equal(ray(3.71,2.1),Finish.glass)
    assert.equal(ray(0,9,-3,0,-1,0),Finish.carved)
    for(let v=.9;v<9;v+=.2) assert.ok(walls.clear(point(site,0,v)))
    assert.ok(!walls.clear(point(site,0,.82)))
    for(const s of [-1,1]){
      const x=s*9.43,ring=mesh.blocks[s<0?2:3].rings[0],ys=[]
      const p=mesh.positions
      for(let j=0;j<p.length;j+=3) if(Math.hypot(p[j]-ring[0],p[j+2]-ring[1])<.0001) ys.push(p[j+1])
      const fit=footingRange(ring,(x,z)=>({y:floor(x,z)}),Math.min(...ys),Math.max(...ys))
      assert.ok(fit.gap<0&&fit.reveal>.23,JSON.stringify(fit))
      for(let j=-2;j<=2;j++){
        const u=x+j*1.768
        assert.equal(ray(u,6,2.882,0,-1,0),Finish.earth)
        assert.equal(ray(u+.457,6,2.882,0,-1,0),Finish.carved)
        assert.ok(!walls.clear(point(site,u,2.882)))
      }
    }
  }
})

test('Tebosa instruments and Priscos church are distinct from their surrounding windows and roof',()=>{
  const music=model('cordofones')
  for(const s of [-1,1]){
    assert.equal(music.ray(s*1.736,2.1),Finish.metal)
    assert.equal(music.ray(s*1.88,1.45),Finish.timber)
    assert.equal(music.ray(s*2.7,1.6),Finish.glass)
  }
  assert.equal(music.ray(0,12,-4,0,-1,0),Finish.roof)
  for(const id of ['cordofones','priscos']){
    const {site,walls,ray,mesh}=model(id)
    assert.equal(ray(.31,1.6),Finish.timber)
    assert.ok(!walls.clear(point(site,0,.82)))
    assert.ok(walls.clear(point(site,0,.91)))
    if(id==='priscos'){
      const c=site.church,chapel=landmarkRay(mesh,c,terrain(c.x,c.z))
      assert.deepEqual(c.ring,snapshot.byId.get(site.replace[0]).rings[0])
      assert.ok(mesh.blocks.some(({rings})=>rings[0]===c.ring))
      assert.equal(chapel(.3,1.6),Finish.timber)
      assert.ok(chapel.hit(-5.232,28,-.4,0,-1,0).y>23)
      assert.ok(!walls.clear(point(c,-5.231,2)))
      assert.ok(walls.clear(point(c,0,2.1)))
    }
  }
})
