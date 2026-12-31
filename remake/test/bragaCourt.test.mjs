import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {frame} from '../shared/core/math.js'
import {banks,voids,xy} from '../shared/world/sites/bragaParque.js'
import {commercial} from '../sites/commercial.mjs'
import {world} from '../dist/world.js'
import {bakeStore,galleryHeight,units} from '../dist/malls.js'
import {Walls} from '../dist/walk.js'
import {Finish} from '../sites/finishes.mjs'
import {landmarkRay} from './landmark-ray.mjs'

const site=world.commercial.find(s=>s.id==='bragaparque')
const plan=world.malls.find(p=>p.id===site.id)
const mesh=commercial(site,loadWorld().byId.get(site.building),()=>0)
const angle=site.angle+plan.rotation
const ray=landmarkRay(mesh,{...site,angle},plan.sill+plan.rise)
const roof=(u,v)=>ray.hit(u,1.8,v,0,1,0)
const floor=(u,v)=>ray.hit(u,1.8,v,0,-1,0)
const walls=new Walls(mesh.mall.floors[1]),at=frame(site.x,site.z,angle)
const clear=(u,v)=>{
  const [x,z]=at(u,v)
  return walls.clear({x,z})
}

test('Braga Parque opens the two ceiling wells to the glazed roof, cloth sails and curved food court vault',()=>{
  const window=roof(32,-30),sail=roof(41,-25),pendant=roof(61.3,-160)
  assert.ok(window.y>10&&mesh.emission[window.face.a]>1)
  assert.ok(sail.y>6.9&&sail.y<window.y&&sail.finish===Finish.plaster)
  // Opposite corners rise together and the next shade reverses the twist.
  for(const j of [2,3]){
    const s=j%2?1:-1,z=-56.85+j*10.25
    for(const k of [-1,1]){
      const x=40.4+s*(1.25+k*3)
      assert.ok(roof(x,z+k*3).y>roof(x,z-k*3).y+.8)
    }
  }
  const crown=roof(67,-162),shoulder=roof(56,-162)
  assert.ok(shoulder.y>8&&crown.y>shoulder.y+1&&crown.y<11)
  assert.ok(pendant.y>8&&pendant.y<shoulder.y&&mesh.emission[pendant.face.a]>1)
  assert.ok(Math.abs(roof(32,-66).y-5.85)<.01)
})

test('Braga Parque wraps the dark louvred gallery fascia around both gallery voids',()=>{
  // CC-Braga-Parque-03 and the original atrium edge() wrap the dark
  // balustrade fascia around every side of each upper-floor opening.
  for(const [x,z,w,d] of voids.slice(0,2)){
    for(const s of [-1,1]){
      for(const [du,dv,span] of [[0,s,d/2],[s,0,w/2]]){
        const hit=ray.hit(x,-.34,z,du,0,dv)
        assert.ok(hit,'missing fascia at '+[z,du,dv])
        assert.equal(hit.finish,Finish.metal)
        assert.ok(Math.abs(hit.distance-(span-.0975))<.002)
        const slat=ray.hit(x,-.43,z,du,0,dv)
        assert.ok(slat.distance<hit.distance-.03)
        const top=ray.hit(x+du*(span-.12),.2,z+dv*(span-.12),0,-1,0)
        assert.ok(Math.abs(top.y+.09)<.002)
      }
    }
  }
})

test('Braga Parque tables and balcony trees block the fitted area and preserve both public aisles',()=>{
  for(const [u,v,height] of [[61,-170,.85],[44.08,-30,.98]]){
    assert.ok(!clear(u,v))
    assert.ok(Math.abs(floor(u,v).y-height)<.01)
  }
  for(let z=-173;z<=-155;z+=.25) assert.ok(clear(67,z))
  const [,,v,,,width]=plan.stairs[plan.galleryEscalator]
  for(let z=-48;z<=v-width/2-.5;z+=.25) assert.ok(clear(32.8,z))
  assert.ok(!clear(32.8,v-width/2))
})

test('Braga Parque leaves the whole food court descent clear of the lower shop wall',()=>{
  const shop=units.get('store/bragaparque/0-stradivarius')
  const wall=landmarkRay(bakeStore(shop,plan.sill,shop.tenant),{...site,angle},plan.sill+plan.rise)
  const g=mesh.mall,[,x,z,u,v,width]=g.stairs.find(run=>run[5]>5)
  const ground=new Walls(mesh.blocks)
  assert.ok(width>=8)
  for(const offset of [-3.6,0,3.6]){
    const side=offset/Math.hypot(u-x,v-z)
    for(let i=0;i<38;i++){
      const t=(i+.5)/38,p={x:x+t*(u-x)-(v-z)*side,z:z+t*(v-z)+(u-x)*side}
      const y=galleryHeight(g,p.x,p.z,g.base+g.rise*t)
      assert.ok((t>.5?walls:ground).clear(p))
      const X=(p.x-site.x)*Math.cos(angle)+(p.z-site.z)*Math.sin(angle)
      const Z=(p.z-site.z)*Math.cos(angle)-(p.x-site.x)*Math.sin(angle)
      assert.ok(Math.abs(floor(X,Z).y+plan.sill+plan.rise-y)<.002)
      assert.equal(wall.hit(X,1.8,Z,0,-1,0),undefined)
    }
  }
})

test('Braga Parque preserves the original crossings and splits the Zara bank into two lanes',()=>{
  assert.equal(plan.stairs.length,banks.length)
  assert.equal(plan.galleryEscalator,0)
  const runs=mesh.mall.stairs
  assert.equal(runs.length,banks.length+1)
  for(const [i,bank] of banks.entries()){
    const [l,u,v,x,z]=plan.stairs[i]
    assert.equal(l,0)
    if(bank.stairs){
      // The broad food court steps extend beyond the original for clearance.
      assert.equal(u,bank.u)
      assert.equal(x,bank.u)
      assert.ok(v>=bank.v+bank.length/2&&z<=bank.v-bank.length/2)
      continue
    }
    for(const side of i?[0]:[-1,1]){
      const lane=runs[i?i+1:side<0?0:1]
      if(!i) assert.equal(lane[5],2)
      for(const end of [-1,1]){
        const [X,Z]=xy(...bank.at(end*bank.length/2,side))
        const j=end<0?1:3
        assert.ok(Math.hypot(lane[j]-X,lane[j+1]-Z)<.001)
      }
    }
  }
  const man=units.get('store/bragaparque/1-zara-man'),home=units.get('store/bragaparque/1-zara-home')
  const [,u,v,x,z]=plan.stairs[0]
  assert.ok(man.u<u&&u<x&&x<home.u)
  for(const shop of [man,home]) assert.ok(shop.level===1&&Math.abs(v-shop.v)<shop.w/2)
  assert.equal(v,z)
  for(const offset of [-2,-1,0,1,2]) assert.equal(clear((u+x)/2,v+offset),Math.abs(offset)===1)
})

test('The high end spans a lower aisle without lifting pedestrians onto either lane',()=>{
  const g=mesh.mall,ground=new Walls(g.floors[0])
  for(const s of [-1,1]){
    let p=at(40,-2.8-3*s)
    for(let i=0;i<60;i++){
      const [x,z]=at(40,-2.8+(.1*i-3)*s)
      const next=ground.move({x:p[0],z:p[1]},x-p[0],z-p[1])
      assert.ok(Math.hypot(next.x-x,next.z-z)<.001)
      assert.equal(galleryHeight(g,x,z,g.base),g.base)
      assert.ok(ray.hit(40,1.65-g.rise,-2.8+(.1*i-3)*s,0,1,0).y>2.2-g.rise)
      p=[x,z]
    }
  }
})

test('The original long and short openings stay clear of extra escalators and decks',()=>{
  // Original voids[0..4] define every opening and its guarded edge.
  for(const [x,z,w,d] of voids){
    // Compare the actual cutout. Planters beside the short opening also
    // block walking, so collision alone cannot establish the opening width.
    const corners=[-1,1].flatMap(s=>[-1,1].map(t=>xy(x+s*w/2,z+t*d/2)))
    assert.equal(mesh.mall.holes[1].filter(r=>r.length===8&&corners.every(([X,Z])=>
      [0,2,4,6].some(i=>Math.hypot(r[i]-X,r[i+1]-Z)<.001))).length,1,'missing void '+[x,z,w,d])
    for(const s of [-1,1]){
      assert.ok(!clear(x,z+s*(d/2-.6)))
      assert.ok(clear(x,z+s*(d/2+.6)))
    }
    for(let v=z-d/2+1;v<z+d/2;v+=1) for(const offset of [-1.6,0,1.6]){
      assert.ok(!clear(x+offset,v))
      // The centre has ground-floor planters and benches. Keep both
      // flanks visible down to the floor and the entire upper void open.
      const furnishing=!offset&&[-26,-40].some(z=>Math.abs(v-z)<3.2)
      const limit=furnishing?3.7:.1
      assert.ok(floor(x+offset,v).y< -plan.rise+limit,'obstruction at '+[x+offset,v])
    }
  }
})

test('Braga Parque restores all five original voids with guarded edges clear of stairs, routes and shops',()=>{
  assert.equal(voids.length,5)
  for(const [u,v,w,d] of voids){
    // Original atrium edge() guards surround every opening; the remake
    // gallery frontage supplies the same glass pane and metal top rail.
    for(const [du,dv] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const span=(du?w:d)/2,dist=span+1
      const pane=ray.hit(u+du*dist,.6,v+dv*dist,-du,0,-dv)
      assert.ok(pane,'missing guard '+[u,v,w,d,du,dv])
      assert.equal(pane.finish,Finish.clearPane)
      assert.ok(Math.abs(pane.distance-1)<.002)
      const rail=ray.hit(u+du*dist,1.1,v+dv*dist,-du,0,-dv)
      assert.ok(rail&&rail.finish===Finish.metal)
      assert.ok(Math.abs(rail.distance-.95)<.002)
      assert.ok(!clear(u+du*(span-.4),v+dv*(span-.4)))
    }
    // Keep each opening and its guard clear of the manifest stair runs.
    for(const [l,x,z,X,Z,width=3.1] of plan.stairs){
      const margin=.5,a=[u-w/2-margin,u+w/2+margin,v-d/2-margin,v+d/2+margin]
      const b=[Math.min(x,X)-width/2,Math.max(x,X)+width/2,Math.min(z,Z)-width/2,Math.max(z,Z)+width/2]
      assert.ok(a[1]<b[0]||b[1]<a[0]||a[3]<b[2]||b[3]<a[2],'void overlaps stair '+[u,v,w,d,l])
    }
  }
  const g=mesh.mall,upper=new Walls([...g.floors[1],...[...units.values()]
    .filter(q=>q.mall===site.id&&q.level===1)
    .flatMap(q=>bakeStore(q,g.base+g.rise,q.tenant).walk)])
  const clearUpper=(u,v)=>{const [x,z]=at(u,v);return upper.clear({x,z})}
  const connect=path=>{
    for(let i=0;i<path.length-1;i++){
      const a=path[i],b=path[i+1],steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.1)
      for(let j=0;j<=steps;j++){
        const u=a[0]+(b[0]-a[0])*j/steps,v=a[1]+(b[1]-a[1])*j/steps
        assert.ok(clearUpper(u,v),'blocked route at '+[u,v])
      }
    }
  }
  // Walk the public aisles around the three restored openings. The fifth
  // sits beside the food court tables, leaving its west and north aisles clear.
  connect([[43.8,-90.3],[50.2,-90.3],[50.2,-75.7],[43.8,-75.7],[43.8,-90.3]])
  connect([[40.2,-129.3],[47.8,-129.3],[47.8,-107.7],[40.2,-107.7],[40.2,-129.3]])
  connect([[62.6,-133],[62.6,-104],[72,-104]])
  for(const q of units.values()){
    if(q.mall!==site.id||q.level!==1||!q.tenant) continue
    const door=frame(q.x,q.z,q.angle)(0,.6)
    assert.ok(upper.clear({x:door[0],z:door[1]}),'blocked door '+q.key)
    if(q.kiosk||q.tenant.category==='Dining') continue
    const inside=frame(q.x,q.z,q.angle)(0,-1)
    const next=upper.move({x:door[0],z:door[1]},inside[0]-door[0],inside[1]-door[1])
    assert.ok(Math.hypot(inside[0]-next.x,inside[1]-next.z)<.001,'blocked inside '+q.key)
  }
})

test('Braga Parque keeps both edges of the new runs clear for a metre beyond each landing',()=>{
  const g=mesh.mall
  const layers=g.floors.map((geometry,l)=>new Walls([...geometry,...[...units.values()]
    .filter(q=>q.mall===site.id&&q.level===l)
    .flatMap(q=>bakeStore(q,g.base+g.rise*l,q.tenant).walk)]))
  for(const [,x,z,u,v,width] of g.stairs.filter(run=>run[5]!==3.1)){
    const length=Math.hypot(u-x,v-z),dx=(u-x)/length,dz=(v-z)/length
    for(const direction of [1,-1]) for(const offset of [0,width/2-.48,.48-width/2]){
      const start=direction===1?-1:length+1
      let p={x:x+start*dx-offset*dz,z:z+start*dz+offset*dx}
      let y=direction===1?g.base:g.base+g.rise
      for(let d=0;d<length+2;d+=.08){
        const layer=layers[Math.round((y-g.base)/g.rise)]
        const next=layer.move(p,direction*dx*.08,direction*dz*.08)
        assert.ok(Math.hypot(next.x-p.x,next.z-p.z)>.07999)
        const h=galleryHeight(g,next.x,next.z,y)
        assert.ok(Math.abs(h-y)<.18)
        y=h
        p=next
      }
      assert.equal(y,direction===1?g.base+g.rise:g.base)
    }
  }
})

test('Braga Parque suspends both rows of lettering above the clear entrance and glazed returns',()=>{
  const entry=landmarkRay(mesh,site,0)
  for(const [x,y] of [[-9.6,8.52],[-9.6,7.15],[-3.14,7.26],[-2.15,7.26]]){
    const hit=entry.hit(x,y)
    assert.ok(hit.z>-.25&&hit.z<0)
    assert.equal(hit.finish,Finish.metal)
  }
  for(const x of [-7,7]){
    assert.equal(entry(x,1.83),Finish.clearPane)
    assert.ok(entry.hit(x,1.83,-5.42).z< -6,'wall behind entry glazing')
  }
  assert.ok(entry.hit(-2.8,1.83).z< -8)
})

test('Braga Parque entrance cladding hides both floors of shop partitions',()=>{
  const entry=landmarkRay(mesh,site,0)
  for(const [id,x] of [['0-santa-madalena',12],['1-springfield',-20.1],['1-zara-man',-12]]){
    const shop=units.get('store/bragaparque/'+id),y=plan.sill+shop.level*plan.rise
    const partition=landmarkRay(bakeStore(shop,y,shop.tenant),site,0)
    const wall=entry.hit(x,y+2)
    assert.ok(wall.z>partition.hit(x,y+2).z+.02)
    if(id==='1-zara-man'){
      const jamb=entry.hit(-11.65,y+2)
      assert.equal(jamb.finish,Finish.metal)
      assert.ok(jamb.z>partition.hit(-11.65,y+2).z+.02)
    }
  }
})
