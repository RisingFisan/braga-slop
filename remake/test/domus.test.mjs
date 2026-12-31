import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {Walls,radius} from '../dist/walk.js'
import {domus} from '../sites/domus.mjs'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

// This fixture comes from the street edge of the snapshot, independently of
// the landmark manifest and capture presets.
const snapshot=loadWorld(),source=snapshot.byId.get(207757484)
const site={x:-300.15,z:148.6,angle:Math.atan2(-11,25.5)}
const c=Math.cos(site.angle),s=Math.sin(site.angle)
const point=(u,d)=>({x:site.x+u*c-d*s,z:site.z+u*s+d*c})
const floor=(x,z)=>snapshot.height(x,z),base=floor(site.x,site.z)
const mesh=domus(site,source,floor)
const {positions,indices,colors,masonry,blocks}=mesh
const ray=landmarkRay(mesh,site,base)

test('Domus keeps the snapshot courtyard, angled corner and hipped roof on rebake',()=>{
  assert.deepEqual(blocks[0].rings,source.rings)
  assert.ok(masonry instanceof Uint8Array)
  assert.equal(positions.length,3*masonry.length)
  assert.equal(positions.length,colors.length)
  assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
  assert.ok(indices.length>0&&indices.length<12000*3&&indices.length%3===0)
  assert.ok(indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
  assert.deepEqual(new Set(masonry),new Set([Finish.plain,Finish.carved,Finish.ashlar,Finish.plaster,
    Finish.timber,Finish.board,Finish.roof,Finish.glass]))
  const roof=(x,z)=>ray.hit(x,12,z,0,-1,0)
  assert.ok(roof(-6,-4.5).y>8)
  assert.equal(roof(-6,-4.5).finish,Finish.roof)
  assert.equal(ray(2.17,5.45),Finish.plaster)
  assert.ok(roof(7,-6).y>8.6)
  assert.ok(roof(15,-9).y>6)
  assert.ok(roof(4,-11).y>6)
  assert.equal(roof(-6,-11),undefined)
  assert.equal(roof(16,-2),undefined)
  assert.deepEqual(domus(site,structuredClone(source),floor),mesh)
})

test('six recessed arched sashes have stone jambs, soffits and projecting keystones',()=>{
  for(const bay of [-3,-2,0,1,2,3]){
    const x=bay*3.764
    const pane=ray.hit(x+.18,1.32,1),sash=ray.hit(x,1.32,1),fanlight=ray.hit(x+.33,3.39,1)
    assert.equal(pane.finish,Finish.glass)
    assert.equal(fanlight.finish,Finish.glass)
    assert.equal(sash.finish,Finish.timber)
    assert.equal(ray(x+.18,1.53,1),Finish.board)
    assert.ok(pane.z<-.2&&fanlight.z<-.2)
    assert.ok(sash.z>pane.z+.06&&sash.z<0)
    const jamb=ray.hit(x+.62,2.42,-.07,1,0,0),soffit=ray.hit(x+.32,3.21,-.06,0,1,0)
    assert.ok(jamb.finish===Finish.carved&&Math.abs(jamb.x-x-.8365)<.001)
    assert.ok(soffit.finish===Finish.carved&&soffit.y>3.74&&soffit.y<3.79)
    const voussoir=ray.hit(x+.7,3.6,1),key=ray.hit(x,3.98,1)
    assert.equal(voussoir.finish,Finish.carved)
    assert.equal(key.finish,Finish.carved)
    assert.ok(voussoir.z>.12&&key.z>voussoir.z+.03)
  }
})

test('closed Domus door clears the slope and walking stops at each visible projection',()=>{
  const nearby=snapshot.allBuildings.filter(b=>b!==source&&Math.hypot(b.x-site.x,b.z-site.z)<36)
  const walls=new Walls([...nearby,...blocks])
  const walk=(a,b)=>walls.move(a,b.x-a.x,b.z-a.z,false)
  const door=-3.764,step=ray.hit(door,1,.7,0,-1,0)
  assert.equal(step.finish,Finish.carved)
  for(const s of [-1,1]){
    const {x,z}=point(door+s*1.42,.75)
    assert.ok(base+step.y>floor(x,z)+.156)
    const leaf=ray.hit(door+s*.43,step.y+.5,1),pull=ray.hit(door+s*.112,step.y+1.168,1)
    assert.equal(leaf.finish,Finish.timber)
    assert.equal(pull.finish,Finish.plain)
    assert.equal(ray(door+s*1.12,step.y+1.4,1),Finish.carved)
    assert.ok(leaf.z<-.1&&pull.z>leaf.z+.06)
  }
  for(const [u,h] of [[door,step.y-.05],[1.88,.69],...[-3,-2,0,1,2,3].map(i=>[i*3.764,.94])]){
    const face=ray.hit(u,h,1)
    assert.ok(face.finish===Finish.carved&&face.z>0)
    const stop=walk(point(u,3),point(u,-2)),expected=point(u,face.z+radius)
    assert.ok(Math.hypot(stop.x-expected.x,stop.z-expected.z)<.001)
    assert.ok(walls.clear(stop))
  }
  // The return along Rua Dom Frei Caetano Brandão is oblique to the front.
  const [ax,az,bx,bz]=source.rings[0].slice(-4),length=Math.hypot(bx-ax,bz-az)
  const side=d=>({x:(ax+bx)/2+d*(bz-az)/length,z:(az+bz)/2-d*(bx-ax)/length})
  const contact=walk(side(2),side(-1)),plinth=side(.145+radius)
  assert.ok(Math.hypot(contact.x-plinth.x,contact.z-plinth.z)<.001)
  assert.ok(walls.clear(point(-6,-11)))
  assert.ok(!walls.clear(point(15,-9)))
  const view={x:-291.6,z:161.85}
  assert.ok(walls.clear(view))
  for(const [a,b] of [[view,point(2.6,2.1)],[point(-13.6,1.26),point(14.5,1.26)],
    [point(2.6,2.1),point(15.2,2.1)],[point(15.2,2.1),point(18.9,-10.7)]]){
    const end=walk(a,b)
    assert.ok(Math.hypot(end.x-b.x,end.z-b.z)<.001)
  }
})
