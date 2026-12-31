import test from 'node:test'
import assert from 'node:assert/strict'
import {world} from '../dist/world.js'
import {grade} from '../dist/terrain.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {termas} from '../sites/termas.mjs'
import {caranda} from '../sites/caranda.mjs'
import {santiago} from '../sites/santiago.mjs'
import {importCity} from './compiled-city.mjs'
import {elevationProbe,edgeSamples} from './landmark-elevation.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const {metadata:{grid},chunks}=importCity()
const terrain=(x,z)=>grade(grid,x,z),support=elevationProbe(grid,chunks)
const slope=(x,z)=>.075*x-.065*z
function local(site,floor){
  const {x,z,angle}=site,c=Math.cos(angle),s=Math.sin(angle)
  return (u,v)=>floor(x+u*c-v*s,z+u*s+v*c)-floor(x,z)
}

test('Santiago joins the oratory to the vault and both lower sashes clear the plinth',()=>{
  const site=world.santiago,{x,z,angle}=site
  const base=terrain(x+14*Math.sin(angle),z-14*Math.cos(angle))
  const mesh=santiago(site,{},terrain),ray=landmarkRay(mesh,site,base)
  for(const sign of [-1,1]){
    const face=(u,y)=>ray.hit(u,y,-10.397+sign*5,0,0,-sign)
    for(const u of [5.86,6.12,6.49])for(const y of [4.6,5.9,9.3]){
      const joint=face(u,y)
      assert.equal(joint?.finish,Finish.ashlar)
      assert.ok(Math.abs(joint.distance-(5-5.071/2))<.001)
    }
    for(const u of [14.32,15.08]){
      assert.equal(face(u,1.51)?.finish,Finish.ashlar)
      for(const y of [1.73,2.1,2.75]) assert.equal(face(u,y)?.finish,Finish.glass)
    }
    for(const u of [7.14,9.14,11.14]) assert.equal(face(u,2),undefined)
  }
})

for(const [name,floor] of [['compiled terrain',terrain],['inclined plane',slope]]){
  test('Carandá seats every surviving beam and steps all 17 glazed bays on '+name,()=>{
    const site=world.caranda,base=floor(site.x,site.z)
    const mesh=caranda(site,{rings:[]},floor),walls=new Walls(mesh.blocks,.36)
    const row={x:782,z:425,angle:Math.atan2(4.14,5.268)},pitch=Math.hypot(4.14,5.268)
    const beam=landmarkRay(mesh,row,0)
    for(let i=0;i<11;i++){
      const x=782+4.14*(i+.5),z=425-5.268*(i+.5),eye=floor(x,z)+1.7
      assert.ok(walls.clear({x,z}))
      const mid=beam.hit(0,eye,-pitch*(i+.5),0,1,0)
      if(i%3===0){
        assert.equal(mid,undefined)
        continue
      }
      assert.equal(mid?.finish,Finish.carved)
      for(const end of [0,1]){
        const v=-pitch*(i+end)
        const cap=beam.hit(.26,mid.y+1,v,0,-1,0)
        const soffit=beam.hit(0,eye,v+(end?1:-1)*.7,0,1,0)
        assert.equal(cap?.finish,Finish.carved)
        assert.equal(soffit?.finish,Finish.carved)
        assert.ok(Math.abs(cap.y-soffit.y)<.001)
      }
    }
    const ray=landmarkRay(mesh,site,base),bay=23.708/17
    const ground=local(site,floor===terrain?(x,z)=>support(x,z).y:floor)
    for(let i=-8;i<=8;i++)for(const offset of [-.56,.56]){
      const u=i*bay+offset
      const sill=ray.hit(u,1.8,.235,0,-1,0)
      assert.equal(sill?.finish,Finish.metal)
      assert.ok(sill.y-ground(u,.255)>.11)
      assert.equal(ray(u,sill.y-.06,1),Finish.metal)
      assert.equal(ray(u,sill.y+.04,1),Finish.glass)
    }
  })

  test('Termas keeps both rails, perimeter masonry, stairs and all rooms above '+name,()=>{
    const site=world.termas,base=floor(site.x,site.z)
    const mesh=termas(site,{},floor),ray=landmarkRay(mesh,site,base)
    const ground=local(site,floor)
    const surface=local(site,floor===terrain?(x,z)=>support(x,z).y:floor)
    for(const sign of [-1,1]){
      for(const side of [true,false]){
        const point=(u,d)=>side?[sign*d,u]:[u,sign*d]
        const half=side?14.772:11.87,rail=side?11.87:14.772,wall=side?12.766:15.577
        const [dx,dz]=point(0,-1)
        for(let i=0;i<12;i++){
          const u=half*((i+.5)/6-1)
          const [x,z]=point(u,rail),[a,b]=point(u,rail+.09)
          const top=ray.hit(x,3.2,z,0,-1,0)
          const stone=ray.hit(a,3.2,b,0,-1,0)
          assert.equal(top?.finish,Finish.metal)
          assert.equal(stone?.finish,Finish.carved)
          assert.ok(top.y-surface(x,z)>1)
          const lower=ray.hit(x,top.y-.12,z,0,-1,0)
          assert.equal(lower?.finish,Finish.metal)
          assert.ok(Math.abs(top.y-lower.y-.575)<.005)
          assert.ok(lower.y-stone.y>.39)
        }
        const length=side?15.57:12.76
        for(const [x,z] of edgeSamples(point(-length,wall),point(length,wall),.45)){
          if(!side&&sign>0&&Math.abs(x)<10.93) continue // projecting stair
          const hit=ray.hit(x-dx*.2,surface(x,z)+.02,z-dz*.2,dx,0,dz)
          assert.equal(hit?.finish,Finish.ashlar)
          assert.ok(Math.abs(hit.distance-.2)<.001)
        }
      }
    }
    for(const x of [-10.91,0,10.91]){
      const treads=[15.71,15.976,16.242].map(z=>ray.hit(x,3,z,0,-1,0))
      for(const [i,t] of treads.entries()){
        assert.equal(t?.finish,Finish.carved)
        assert.ok(t.y>surface(t.x,t.z))
        assert.ok(Math.abs(treads[0].y-t.y-.14*i)<.001)
      }
      assert.equal(ray(x,surface(x,16.375)+.02,17),Finish.carved)
    }
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      const x=(i-1.5)*5.4,z=(j-1.5)*6.556
      const bed=ray.hit(x,3.5,z,0,-1,0)
      assert.equal(bed?.finish,Finish.carved)
      for(const u of [-2.7,0,2.7])for(const v of [-3.278,0,3.278])
        assert.ok(bed.y>ground(x+u,z+v))
    }
  })
}
