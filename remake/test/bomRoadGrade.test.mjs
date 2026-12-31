import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {INCLINE,railLocal,railY} from '../shared/world/sites/incline.js'
import {hillPoint,localHill} from '../shared/world/sites/hills.js'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {world as city} from '../dist/world.js'
import {edgeSamples,footingRange} from './landmark-elevation.mjs'

const world=loadWorld(),{height}=districtTerrain(world)

// Snapshot rows identify the fixtures only. Split the centre and each
// road edge at every terrain facet, including the cell diagonals.
function checkRoad(id,limit,crossfall,from=0,to=Infinity){
  const {p,width}=world.roads[id]
  let distance=0,count=0
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,len=Math.hypot(dx,dz)
    const start=Math.max(0,from-distance),end=Math.min(len,to-distance)
    distance+=len
    if(end<=start) continue
    const at=(s,d)=>[x+(s*dx-d*dz)/len,z+(s*dz+d*dx)/len]
    for(const d of [-width/2,0,width/2]){
      const points=edgeSamples(at(start,d),at(end,d))
      for(let j=1;j<points.length;j++){
        const [a,b]=points[j-1],[u,v]=points[j],run=Math.hypot(u-a,v-b)
        const rise=Math.abs(height(u,v)-height(a,b))
        assert.ok(rise<=run*(d===0?limit:.25)+1e-8,JSON.stringify({id,a,b,d,rise,run}))
        const s=((u-x)*dx+(v-z)*dz)/len
        const tilt=Math.abs(height(...at(s,width/2))-height(...at(s,-width/2)))/width
        assert.ok(tilt<crossfall,JSON.stringify({id,u,v,tilt}))
        count++
      }
    }
  }
  assert.ok(count>0)
}

test('Estrada de Bom Jesus climbs under both decks without following their tops',()=>{
  checkRoad(13270,.09,.02)
  checkRoad(18173,.065,.02)
  const {p,width}=world.roads[13270]
  let rail=Infinity,stairs=Infinity
  for(let i=2;i<p.length;i+=2){
    const dx=p[i]-p[i-2],dz=p[i+1]-p[i-1],len=Math.hypot(dx,dz)
    for(const [a,b] of edgeSamples(p.slice(i-2,i),p.slice(i,i+2))){
      for(let j=-10;j<=10;j++){
        const x=a-dz*width*j/(20*len),z=b+dx*width*j/(20*len),y=height(x,z)
        const {u,v}=railLocal(x,z)
        if(Math.abs(v)<4.1) rail=Math.min(rail,railY(u)-.413-y)
        if(Math.abs(localHill(x,z).u)<6) stairs=Math.min(stairs,city.escadaria.approach.bridge-y)
      }
    }
  }
  assert.ok(rail>5.3&&rail<6)
  assert.ok(stairs>5.5&&stairs<6.2)
  // Lower edge of each black and yellow panel on the skew arch piers.
  for(const u of [-2.915,2.915]) for(const d of [-5.29,5.29])
    assert.ok(height(...hillPoint(u,-(27.1+.51*u+d)))<167.3-.65)
  // Exposed DGT stations on opposite sides of the metal bridge.
  assert.ok(Math.abs(height(3847.1,-527.8)-168.4)<.2)
  assert.ok(Math.abs(height(3855,-543.8)-169.2)<.2)
})

test('the station paths share the apron and meet the surveyed southern junction',()=>{
  for(const id of [18899,16538,396,232,18172]) checkRoad(id,.18,.08)
  assert.equal(height(3672.9,-519.2),INCLINE.base)
  assert.ok(Math.abs(height(3642.1,-466.6)-99.8)<.2)
})

test('both branches of the switchback and the basilica ramp retain level footings',()=>{
  checkRoad(485,.16,.06,0,380)
  checkRoad(12306,.15,.06,562)
  checkRoad(486,.17,.05)
  for(const {level,hosts} of city.bom.terraces) for(const id of hosts)
    for(const ring of world.byId.get(id).rings){
      const {gap,reveal}=footingRange(ring,(x,z)=>({y:height(x,z)}),level,level)
      assert.ok(gap<.001&&reveal>-.001,JSON.stringify({id,gap,reveal}))
    }
})
