import test from 'node:test'
import assert from 'node:assert/strict'
import {loadWorld} from '../../tools/snapshot.mjs'
import {inside} from '../shared/core/math.js'
import {platforms} from '../shared/world/sites/rail.js'
import {districtTerrain} from '../compiler/districtTerrain.mjs'
import {cell,windowAt} from '../dist/cells.js'
import {districtKeys} from '../dist/district.js'
import {computeNormals,step} from '../dist/terrain.js'
import {Walls,radius} from '../dist/walk.js'
import {world} from '../dist/world.js'
import {Finish} from '../sites/finishes.mjs'
import {industry} from '../sites/industry.mjs'
import {compileRailway} from '../sites/railway.mjs'
import {edgeSamples,footingRange} from './landmark-elevation.mjs'
import {landmarkRay,landmarkUVScale} from './landmark-ray.mjs'

const sites=world.industry,snapshot=loadWorld()
const {height:floor,grid}=districtTerrain(snapshot)
compileRailway(snapshot,new Map(districtKeys().map(key=>[key,{}])),grid)
const bake=(site,height=floor)=>industry(site,snapshot.byId.get(site.building),height)
const point=({x,z,angle:a},u,d)=>({x:x+u*Math.cos(a)-d*Math.sin(a),z:z+u*Math.sin(a)+d*Math.cos(a)})
const slope=site=>(x,z)=>-34+(x-site.x)*.057-(z-site.z)*.036

test('both Ferreiros platforms keep the ballast grade to their outside edge',()=>{
  const profile=world.station.approachGrade
  for(const ring of platforms) for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    for(const [x,z] of edgeSamples(ring.slice(j,j+2),ring.slice(i,i+2))){
      const k=profile.findIndex(p=>p[0]>=z)
      const [a,y]=profile[k<0?profile.length-2:k-1],[b,h]=profile[k<0?profile.length-1:k]
      const level=y+(h-y)*(z-a)/(b-a)
      assert.ok(Math.abs(floor(x,z)-level)<.055,'Platform edge at '+[x,z])
    }
  }
})

test('Rua Max Grundig and Ferreiros preserve the snapshot hosts, finishes and finite packed geometry',()=>{
  assert.equal(new Set(sites.filter(s=>s.building).map(s=>s.building)).size,17)
  assert.equal(sites.filter(s=>s.id==='ferreiros').length,4)
  for(const s of sites){
    assert.ok(s.inferred)
    for(const id of s.replace??[]) assert.ok(snapshot.byId.get(id).canopy)
    for(const [i,seed] of (s.replaceSeeds??[]).entries()){
      const source=snapshot.allBuildings.find(h=>h.seed===seed)
      assert.ok(source.canopy)
      assert.deepEqual(source.rings[0],s.replaceRings[i])
    }
    const m=bake(s),{masonry,colors,blocks}=m
    const positions=Float32Array.from(m.positions),indices=Uint32Array.from(m.indices)
    assert.ok(positions.length===colors.length&&positions.length===3*masonry.length)
    assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite))
    assert.ok(m.indices.every(i=>Number.isInteger(i)&&i>=0&&i<masonry.length))
    assert.ok(indices.length>0&&indices.length<3*11000)
    assert.ok(!masonry.includes(Finish.plain))
    for(const finish of [Finish.carved,Finish.glass,Finish.metal,s.building?Finish.plaster:Finish.slabs])
      assert.ok(masonry.includes(finish))
    const normals=computeNormals(positions,indices)
    const uv=landmarkUVScale({positions,indices,masonry,normals},()=>true)
    assert.ok(uv.edges>0&&uv.maxRepeatsPerMetre<=1.01,JSON.stringify(uv))
    if(!s.building) continue
    const host=snapshot.byId.get(s.building)
    assert.deepEqual(blocks[0].rings,host.rings)
    let bottom=Infinity,top=-Infinity
    for(let i=0;i<masonry.length;i++) if(masonry[i]===Finish.plaster){
      bottom=Math.min(bottom,positions[i*3+1])
      top=Math.max(top,positions[i*3+1])
    }
    const fit=footingRange(host.rings[0],(x,z)=>({y:floor(x,z)}),bottom,top)
    assert.ok(fit.gap<=0&&fit.reveal>5,JSON.stringify(fit))
    for(let x=Math.ceil(host.minX/step)*step;x<host.maxX;x+=step)
      for(let z=Math.ceil(host.minZ/step)*step;z<host.maxZ;z+=step)
        if(inside(x,z,host.rings)) assert.ok(top>floor(x,z),'Terrain through roof '+host.id)
    // The solar fields on the store and the smaller western works have
    // cutouts. Check every corner of every upward-facing panel.
    for(let i=0;i<masonry.length;i++) if(masonry[i]===Finish.glass&&normals[3*i+1]>.95)
      assert.ok(inside(positions[3*i],positions[3*i+2],host.rings))
  }
})

test('Aptiv and Bosch entrances seat across the slope and stop walking at the closed door tracks',()=>{
  for(const role of ['aptiv','reception']){
    const s=sites.find(s=>s.role===role)
    for(const height of [floor,slope(s)]){
      const mesh=bake(s,height),base=height(s.x,s.z),ray=landmarkRay(mesh,s,base)
      const walls=new Walls(mesh.blocks),start=point(s,0,6),end=point(s,0,-1)
      const stop=walls.move(start,end.x-start.x,end.z-start.z)
      const sill=role==='aptiv'?.593:.725
      assert.ok(Math.abs(Math.hypot(stop.x-s.x,stop.z-s.z)-sill-radius)<.001)
      for(const u of [-.5,.5]){
        assert.equal(ray(u,1.8,5),Finish.glass)
        const canopy=ray.hit(u,1.7,1.6,0,1,0)
        assert.equal(canopy.finish,role==='aptiv'?Finish.carved:Finish.metal)
        assert.ok(canopy.y>3.5&&canopy.y<4.8)
        assert.equal(ray(u,24,-5,0,-1,0),Finish.carved)
        for(let d=1.2;d<=6;d+=.2) assert.ok(walls.clear(point(s,u,d)))
      }
      const contact=mesh.blocks.find(({rings:[r]})=>Math.abs(Math.hypot(r[0]-r[6],r[1]-r[7])-sill)<.001)
      const foot=ray.hit(.5,-.1,2),lip=ray.hit(.5,1,sill-.022,0,-1,0)
      assert.equal(foot.finish,Finish.carved)
      assert.equal(lip.finish,Finish.metal)
      const bottom=Math.min(...Object.values(foot.face).map(i=>mesh.positions[3*i+1]))
      const fit=footingRange(contact.rings[0],(x,z)=>({y:height(x,z)}),bottom,base+lip.y)
      assert.ok(fit.gap<=0&&fit.reveal>0,JSON.stringify(fit))
    }
  }
})

test('Aptiv canopy braces land above both door motors and adjoining window heads',()=>{
  const site=sites.find(s=>s.role==='aptiv'),ring=snapshot.byId.get(site.building).rings[0]
  for(const height of [floor,slope(site)]){
    const mesh=bake(site,height)
    for(const [i,sign] of [[2,-1],[6,1]]){
      // Both runs start at the shared corner, in opposite bay order.
      const dx=ring[i]-ring[0],dz=ring[i+1]-ring[1],length=Math.hypot(dx,dz)
      const span=length/Math.round(length/2.884)
      const frame={x:ring[0]+dx*span/(2*length),z:ring[1]+dz*span/(2*length),
        angle:Math.atan2(sign*dz,sign*dx)}
      const ray=landmarkRay(mesh,frame,height(frame.x,frame.z))
      const motor=ray.hit(.21,2.8,.34,0,1,0)
      assert.equal(motor.finish,Finish.metal)
      const window=point(frame,sign*span,0)
      const heads=[motor.y+.241,height(window.x,window.z)-height(frame.x,frame.z)+3.519]
      for(const [j,head] of heads.entries()){
        const x=sign*j*span,brace=ray.hit(x,head+.01,.32,0,1,0)
        const roof=ray.hit(x+.3,head+.01,.32,0,1,0)
        assert.equal(brace.finish,Finish.metal)
        assert.equal(roof.finish,Finish.carved)
        assert.ok(brace.y>head+.06&&brace.y<roof.y-.08)
        assert.equal(ray(x,head+.045,.51),Finish.plaster)
      }
    }
  }
})

test('Ferreiros keeps both shelter aisles open, seats the columns and drapes platform slabs after rebaking',()=>{
  const shelters=sites.filter(s=>s.id==='ferreiros')
  for(const s of shelters){
    for(const height of [floor,slope(s)]){
      const m=bake(s,height),base=height(s.x,s.z),ray=landmarkRay(m,s,base),walls=new Walls(m.blocks)
      const {positions:p,masonry}=m
      assert.deepEqual(bake(s,height).blocks,m.blocks)
      const resident=windowAt(s.x,s.z)
      for(const {rings:[ring]} of m.blocks) for(let i=0;i<ring.length;i+=2)
        assert.ok(resident.includes(cell(ring[i],ring[i+1]).join(',')))
      assert.equal(ray(1.48,1.68,1),Finish.glass)
      assert.equal(ray(0,2,1),Finish.metal)
      assert.equal(ray(1.48,1.7,1,0,-1,0),Finish.slabs)
      assert.equal(ray(1.48,1.7,1,0,1,0),Finish.metal)
      for(const x of [-4.3965,-1.487,1.487,4.3965]){
        const lamp=ray.hit(x,1.7,.61,0,1,0),soffit=ray.hit(x,1.7,.91,0,1,0)
        assert.equal(lamp.finish,Finish.metal)
        assert.ok(Math.abs(lamp.y+.123-soffit.y)<.001,'Light housing must meet the roof lining')
      }
      for(let u=-6;u<=6;u+=.25) for(const d of [.1,.7,1.35]){
        assert.ok(walls.clear(point(s,u,d)))
        const {x,z}=point(s,u,d),roof=ray.hit(u,1.7,d,0,1,0)
        assert.ok(roof.y+base-height(x,z)>2.35)
      }
      for(const u of [-5.819,-2.974,0,2.974,5.819]){
        assert.ok(!walls.clear(point(s,u,-1.059)))
        const {x,z}=point(s,u,-1.059),y=height(x,z)-base
        const foot=ray.hit(u,y+.17,-.5)
        assert.equal(foot.finish,Finish.carved)
        const post=m.blocks.find(({rings:[r]})=>Math.hypot((r[0]+r[4])/2-x,(r[1]+r[5])/2-z)<.001)
        const ys=Object.values(foot.face).map(i=>p[i*3+1])
        const fit=footingRange(post.rings[0],(x,z)=>({y:height(x,z)+.058}),Math.min(...ys),Math.max(...ys),.04)
        assert.ok(fit.gap<=0&&fit.reveal>.04,JSON.stringify(fit))
      }
      assert.ok(!walls.clear(point(s,1.48,-.55)))
      // Check interior points as well as vertices at the grid diagonals.
      for(let i=0;i<m.indices.length;i+=3){
        const [a,b,c]=m.indices.slice(i,i+3)
        if(masonry[a]!==Finish.slabs) continue
        const avg=k=>(p[a*3+k]+p[b*3+k]+p[c*3+k])/3
        assert.ok(Math.abs(avg(1)-height(avg(0),avg(2))-.058)<.001)
      }
    }
  }
  const walls=new Walls(shelters.flatMap(s=>bake(s).blocks))
  let probes=0
  for(const {p,kind} of snapshot.roads) if(kind===11) for(let j=2;j<p.length;j+=2){
    const [x,z,u,v]=p.slice(j-2,j+2),length=Math.hypot(u-x,v-z)
    if(Math.min(z,v)<2050||Math.max(z,v)>2190||x> -1280||x< -1480) continue
    for(let i=0;i<=Math.ceil(length);i++) for(const d of [-1.4,0,1.4]){
      const f=i/Math.ceil(length)
      assert.ok(walls.clear({x:x+f*(u-x)+d*(v-z)/length,z:z+f*(v-z)-d*(u-x)/length}))
      probes++
    }
  }
  assert.ok(probes>1200)
})
