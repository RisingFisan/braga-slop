import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls} from '../dist/walk.js'
import {imaculada} from '../sites/imaculada.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const site={x:905.72,z:-637.462,angle:1.249}
const world=loadWorld(),host=world.byId.get(3766474)
const floor=(x,z)=>world.height(x,z),base=floor(site.x,site.z)
const mesh=imaculada(site,host,floor),walls=new Walls(mesh.blocks)
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})

test('Espaço Vita keeps the seminary, granite façade and cross within the eastern district',()=>{
  const {positions:p,colors,indices,masonry}=mesh
  assert.equal(p.length,colors.length)
  assert.ok(p.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(masonry.length,p.length/3)
  assert.deepEqual(new Set(masonry),new Set([Finish.plain,Finish.carved,Finish.ashlar,Finish.plaster,
    Finish.timber,Finish.board,Finish.roof,Finish.glass]))
  assert.ok(indices.length>0&&indices.length<18000*3)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3))
  let east=-Infinity,peak=-Infinity
  for(let i=0;i<p.length;i+=3){
    east=Math.max(east,p[i])
    peak=Math.max(peak,p[i+1]-base)
  }
  assert.ok(east>=host.maxX&&east<1056)
  assert.ok(peak>20.4&&peak<20.5)
  assert.deepEqual(mesh.blocks[0].rings,host.rings)
})

test('Espaço Vita has a glazed fanlight, inset lancets and painted timber seminary sashes',()=>{
  const ray=landmarkRay(mesh,site,base)
  assert.equal(ray(.9,1.15),Finish.timber)
  assert.equal(ray(.9,4.493),Finish.board)
  assert.equal(ray(.3,5.21),Finish.glass)
  assert.equal(ray(1.95,2),Finish.ashlar)
  const glass=ray.hit(.2,8.12),jamb=ray.hit(.57,8.12)
  assert.equal(glass.finish,Finish.glass)
  assert.equal(jamb.finish,Finish.carved)
  assert.ok(jamb.z-glass.z>.14)
  assert.equal(ray(6.45,7.44),Finish.glass)
  assert.equal(ray(6.22,7.44),Finish.timber)
  assert.equal(ray(6.45,7.65),Finish.board)
  assert.equal(ray(4.8,4),Finish.plaster)
  assert.equal(ray(15.2,12.35),Finish.plaster)
  assert.equal(ray(.35,26,-2,0,-1,0),Finish.roof)
  assert.equal(ray(18,26,-6,0,-1,0),Finish.roof)
})

// Downward rays test the pitched wings as well as the triangulated roof deck.
function covered({x,z}){
  const {positions:p,indices}=mesh
  const side=(a,b)=>(p[b]-p[a])*(z-p[a+2])-(p[b+2]-p[a+2])*(x-p[a])
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
    if(Math.min(p[a+1],p[b+1],p[c+1])<base+13.1) continue
    const ab=side(a,b),bc=side(b,c),ca=side(c,a)
    if(Math.abs(ab+bc+ca)<1e-8) continue
    if(Math.min(ab,bc,ca)>=0||Math.max(ab,bc,ca)<=0) return true
  }
  return false
}

test('the enclosed court, north recess and south setback remain open in the roof and collision',()=>{
  for(const [u,d] of [[-2,-61],[-1,-72],[10,-66],[22,-59.5],[23,-71],[-16,-39],[-20,-72],[49,-25],[61,-14.1]]){
    const p=point(u,d)
    assert.ok(walls.clear(p))
    assert.equal(covered(p),false)
  }
  for(const [u,d] of [[-8,-66],[10,-54],[10,-78],[32,-66],[0,-24],[54,-7]]){
    const p=point(u,d)
    assert.ok(!walls.clear(p))
    assert.equal(covered(p),true)
  }
  // Immediately outside the walls, only the shallow cornice may project.
  // The long south roof can cross the setback even if all four corners fit.
  const footprint=new Walls([host],0)
  for(const p of [point(61,-13.65),point(-28.43,-79.85),point(49.75,-76.8)]){
    assert.ok(footprint.clear(p))
    assert.equal(covered(p),false)
  }
})

test('the closed chapel, piers and sashes leave a walking line along Rua de São Domingos',()=>{
  assert.ok(walls.clear({x:882.95,z:-629.87}))
  for(let u=-12;u<=12;u+=.25) assert.ok(walls.clear(point(u,1.9)))
  for(const [u,depth] of [[0,1.39],[1.77,1.39],[3,.777],[4.18,.941],[6.22,.16],[9.48,.16]]){
    for(const sign of [-1,1]){
      const start=point(sign*u,8),stop=walls.move(start,10*s,-10*c,false)
      const expected=point(sign*u,depth+.36)
      assert.ok(Math.hypot(stop.x-expected.x,stop.z-expected.z)<.001)
      assert.ok(!walls.clear(point(sign*u,depth+.34)))
      assert.ok(walls.clear(point(sign*u,depth+.38)))
    }
  }
})
