import test from 'node:test'
import assert from 'node:assert/strict'
import {BufferAttribute,BufferGeometry,FrontSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {loadWorld} from '../../tools/snapshot.mjs'
import {bake} from '../dist/buildings.js'
import {cafeSite,ceiling,depth,halfWidth,inVenue as inCafe,locateCafe,point,reveal,roomShell,walkingHeight} from '../dist/cafe.js'
import {chase,reach} from '../dist/chase.js'
import {grade,sampleGrid} from '../dist/terrain.js'
import {Walls,radius} from '../dist/walk.js'

const world=loadWorld(),grid=sampleGrid((x,z)=>world.height(x,z))
const row=world.allBuildings.findIndex(b=>b.id===cafeSite)
const host=world.allBuildings[row],ground=(x,z)=>grade(grid,x,z)
const cafe=locateCafe(host.rings[0],ground)
const at=(u,v)=>point(cafe,u,v)
const packet=bake({...host,row,base:cafe.y,low:cafe.y-.1,venue:cafe})
const feet=new Walls(packet.walk),solid=new Walls([packet])
const close=(a,b,tol=.001)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
function sweep(walls,u,v,end){
  const start=at(u,v),p=at(u,end)
  const hit=walls.move(start,p.x-start.x,p.z-start.z)
  assert.ok(walls.clear(hit))
  return (hit.x-cafe.x)*cafe.sin-(hit.z-cafe.z)*cafe.cos
}

test('the actual host contains the level floor above terrain, with a continuous approach',()=>{
  const shell=new Walls([roomShell(cafe,host.rings)],.001)
  const building=new Walls([packet],0)
  for(let i=-20;i<=20;i++) for(let j=1;j<=36;j++){
    const u=i/20*halfWidth,v=j/36*depth,p=at(u,v)
    assert.ok(!building.clear(p))
    if(Math.abs(u)<halfWidth&&v>reveal&&v<depth)
      assert.ok(shell.clear(p)&&inCafe(cafe,p.x,p.z))
    assert.ok(ground(p.x,p.z)+.018<cafe.y)
    close(walkingHeight(cafe,p.x,p.z,ground(p.x,p.z)),cafe.y)
  }
  let last=cafe.y
  for(let i=0;i<60;i++){
    const {x,z}=at(0,-i/100),y=walkingHeight(cafe,x,z,ground(x,z))
    close(y,last,.002)
    last=y
  }
  close(last,cafe.y-.04)
})

test('only the door admits walkers, with collision at chairs, tables, counter and windows',()=>{
  for(const u of [-.6,0,.6]){
    close(sweep(feet,u,-3,9),5.01-radius)
    close(sweep(feet,u,4.5,-3),-3)
  }
  for(const sign of [-1,1]){
    close(sweep(feet,sign*2,-2,3),-radius)
    for(const u of [2.07,2.85,3.64]) assert.ok(!feet.clear(at(sign*u,1.52)))
  }
  close(sweep(solid,0,-2,5),-radius)
  close(sweep(new Walls([packet],1),0,-2,5),-1)
  assert.ok(!feet.clear(at(0,5.48)))
  assert.ok(!feet.clear(at(0,depth+1)))
})

test('rendered doorway stays open at eye height and the room has a ceiling and back wall',()=>{
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(packet.positions,3))
  geometry.setIndex(new BufferAttribute(packet.indices,1))
  const mesh=new Mesh(geometry,new MeshBasicMaterial({side:FrontSide}))
  function ray(v,y,direction){
    const p=at(0,v)
    return new Raycaster(new Vector3(p.x,cafe.y+y,p.z),direction).intersectObject(mesh)[0].distance
  }
  const forward=new Vector3(cafe.sin,0,-cafe.cos)
  close(ray(-2,1.85,forward),depth+2)
  close(ray(-2,.85,forward),7.0125)
  close(ray(2,1.7,new Vector3(0,1,0)),ceiling-1.7)
  close(ray(2,1.7,new Vector3(0,-1,0)),1.7,.005)
  assert.equal(packet.positions.length,packet.colors.length)
  assert.ok(packet.colors.every(Number.isFinite))
})

test('tilting the chase camera cannot put it through the doorway lintel from either direction',()=>{
  const yaw=Math.atan2(cafe.sin,cafe.cos)
  const maxY=cafe.y+2.26
  for(const [v,a] of [[.5,yaw],[-1.8,yaw+Math.PI]]){
    const view=chase(feet,()=>cafe.y,at(0,v),a,-.9,reach,.016,reach,
      (x,z)=>inCafe(cafe,x,z)?maxY:Infinity)
    close(view.y,maxY)
    assert.ok(view.visible&&feet.clear(view))
  }
})
