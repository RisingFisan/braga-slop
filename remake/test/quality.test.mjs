import test from 'node:test'
import assert from 'node:assert/strict'
import {DirectionalLight,MeshBasicMaterial,PerspectiveCamera,Scene,Vector3} from 'three'
import {createDynamicScaler,parseQuality,qualityOrder,qualityPresets} from '../dist/quality.js'
import {daylight} from '../dist/daylight.js'
import {backdrop} from '../dist/backdrop.js'
import {instancedScenery} from '../dist/instancedScenery.js'
import {leafSprigs} from '../dist/sprigs.js'
import {meadowTufts} from '../dist/tufts.js'
import {parking,streetActors} from '../src/streetActors.js'
import {bakeStore,units} from '../dist/malls.js'
import {cellSize,windowAt} from '../dist/cells.js'
import {sampleGrid} from '../dist/terrain.js'
import {treeVariant} from '../dist/tree.js'

const grid=sampleGrid(()=>0)
const resident=(ci,cj)=>new Map(windowAt(ci*cellSize+10,cj*cellSize+10).map(k=>[k,true]))

test('parseQuality accepts valid presets case-insensitively and rejects unknown values',()=>{
  assert.equal(parseQuality(''),undefined)
  assert.equal(parseQuality('?quality=extreme'),undefined)
  assert.equal(parseQuality('?quality=low'),'low')
  assert.equal(parseQuality('?quality=MEDIUM'),'medium')
  assert.equal(parseQuality('?quality=High'),'high')
  assert.equal(parseQuality('?quality=ultra'),'ultra')
})

test('qualityPresets scale distances and shadow budgets monotonically from low to ultra',()=>{
  assert.deepEqual(qualityOrder,['low','medium','high','ultra'])
  for(let i=0;i<qualityOrder.length-1;i++){
    const a=qualityPresets[qualityOrder[i]]
    const b=qualityPresets[qualityOrder[i+1]]
    assert.ok(a.shadowCascades<=b.shadowCascades)
    assert.ok(a.shadowMapSize<=b.shadowMapSize)
    assert.ok(a.shadowMaxFar<b.shadowMaxFar)
    assert.ok(a.lod1Build<b.lod1Build)
    assert.ok(a.lod2Build<b.lod2Build)
    assert.ok(a.impostorRadius<b.impostorRadius)
    assert.ok(a.treeLod0Enter<b.treeLod0Enter)
    assert.ok(a.propScale<b.propScale)
    assert.ok(a.sprigMaxDistance<b.sprigMaxDistance)
    assert.ok(a.grassReach<b.grassReach)
    assert.ok(a.actorScale<b.actorScale)
  }
  assert.equal(qualityPresets.low.shadowCascades,0)
  assert.equal(qualityPresets.medium.shadowCascades,2)
  assert.equal(qualityPresets.high.shadowCascades,2)
  assert.equal(qualityPresets.ultra.shadowCascades,3)
  assert.equal(qualityPresets.low.heroShadows,0)
  assert.equal(qualityPresets.medium.heroShadows,1)
  assert.equal(qualityPresets.high.heroShadows,2)
  assert.equal(qualityPresets.ultra.heroShadows,2)
  assert.equal(qualityPresets.low.aoDefault,false)
  assert.equal(qualityPresets.low.bloomDefault,false)
  assert.equal(qualityPresets.medium.aoDefault,false)
  assert.equal(qualityPresets.medium.bloomDefault,false)
  assert.equal(qualityPresets.high.aoDefault,false)
  assert.equal(qualityPresets.high.bloomDefault,false)
  assert.equal(qualityPresets.ultra.aoDefault,true)
  assert.equal(qualityPresets.ultra.bloomDefault,true)
})

test('createDynamicScaler ignores handover spikes, steps down under load and recovers smoothly',()=>{
  const scaler=createDynamicScaler()
  assert.equal(scaler.scale,1)
  // Steady 60+ FPS keeps native scale.
  for(let i=0;i<60;i++) assert.equal(scaler.sample(10,0.01,1,true),1)
  // Cell handover spikes (>= 45 ms) are ignored.
  for(let i=0;i<40;i++) assert.equal(scaler.sample(80,0.08,1,true),1)
  // Sustained 22 ms frames step scale down after cooldown.
  let s=1
  for(let i=0;i<160;i++) s=scaler.sample(22,0.022,1,true)
  assert.ok(s<=0.9&&s>=0.5,`expected step down, got ${s}`)
  const lowered=s
  // Sustained 10 ms frames step back up toward cap.
  for(let i=0;i<400;i++) s=scaler.sample(10,0.01,1,true)
  assert.ok(s>lowered&&s<=1,`expected recovery toward 1, got ${s}`)
  assert.equal(s,1)
  // Disabling dynamic resolution pins immediately to cap.
  assert.equal(scaler.sample(30,0.03,0.85,false),0.85)
})

test('daylight attaches CSMShadowNode with fade for 2/3 cascades and omits it for 0 cascades',()=>{
  const s3=new Scene(),l3=daylight(s3,{cascades:3,mapSize:1024,maxFar:250,splits:[0.11,0.34,1],radius:2})
  const sun3=s3.children.find(o=>o instanceof DirectionalLight)
  assert.equal(l3.cascades,3)
  assert.ok(sun3.shadow.shadowNode)
  assert.equal(sun3.shadow.shadowNode.cascades,3)
  assert.equal(sun3.shadow.shadowNode.fade,true)
  l3.updateCascades()
  l3.setShadow({maxFar:310,radius:2.5,splits:[0.10,0.32,1]})
  assert.equal(sun3.shadow.shadowNode.maxFar,310)
  assert.equal(sun3.shadow.radius,2.5)

  const s2=new Scene(),l2=daylight(s2,{cascades:2,mapSize:1024,maxFar:200,splits:[0.22,1],radius:1.75})
  const sun2=s2.children.find(o=>o instanceof DirectionalLight)
  assert.equal(l2.cascades,2)
  assert.equal(sun2.shadow.shadowNode.cascades,2)
  assert.equal(sun2.shadow.shadowNode.fade,true)

  const s0=new Scene(),l0=daylight(s0,{cascades:0,mapSize:1024,maxFar:130,radius:1.5})
  const sun0=s0.children.find(o=>o instanceof DirectionalLight)
  assert.equal(l0.cascades,0)
  assert.equal(sun0.shadow.shadowNode,undefined)
  l0.setShadow({maxFar:160,radius:2})
  assert.equal(sun0.shadow.camera.right,80)
  assert.equal(sun0.shadow.radius,2)
})

test('backdrop setLod, instancedScenery, sprigs, tufts and actor pools respect live quality updates',t=>{
  const prevDoc=globalThis.document
  globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},createRadialGradient:()=>({addColorStop(){}})})})}
  t.after(()=>{if(prevDoc===undefined) delete globalThis.document; else globalThis.document=prevDoc})

  const tiles={}
  for(let i=-12;i<=12;i++) for(let j=-12;j<=12;j++){
    tiles[i+','+j]={
      cover:'2'.repeat(81),
      crowns:[2400,2400,90,40,0x5a7f46],
      blocks:[[10+i*96,10+j*96,26+i*96,10+j*96,26+i*96,26+i*96,10+i*96,26+j*96,12,-5,1]],
      styles:[0xe8dcc4,0xc46b49,(4<<12)|120]
    }
  }
  const bScene=new Scene()
  const pub=backdrop(bScene,tiles,grid,{enhanced:true,lod:{lod1Build:5,lod1Keep:6,lod2Build:11,lod2Keep:13,impostorRadius:9}})
  pub(resident(0,0),new Set())
  for(let k=0;k<80;k++) pub.tick(0.016)
  const highCount=bScene.children.filter(m=>m.userData.skyline||m.userData.superTile).length
  pub.setLod({lod1Build:3,lod1Keep:4,lod2Build:7,lod2Keep:9,impostorRadius:4})
  for(let k=0;k<80;k++) pub.tick(0.016)
  const lowCount=bScene.children.filter(m=>m.userData.skyline||m.userData.superTile).length
  assert.ok(lowCount<highCount,`expected fewer backdrop tiles at low preset (${lowCount} vs ${highCount})`)
  pub(new Map(),new Set())
  assert.equal(bScene.children.filter(m=>m.userData.skyline||m.userData.superTile||m.isInstancedMesh).length,0)

  const sScene=new Scene()
  const sc=instancedScenery(sScene,new MeshBasicMaterial(),new MeshBasicMaterial())
  const vBroad=treeVariant(1,false,false,'oak')
  sc.reset([{scenery:{treeInstances:new Float32Array([70,0,0,0,1,vBroad]),propInstances:new Float32Array([80,0,0,0,1,0])}}])
  sc.update(new Vector3(0,0,0))
  const benchCount=()=>sScene.children.filter(m=>m.isInstancedMesh&&m.castShadow).reduce((s,m)=>s+m.count,0)
  const highBench=benchCount()
  sc.setQuality({treeLod0Enter:55,treeLod0Exit:65,propScale:0.65})
  sc.update(new Vector3(0,0,0))
  assert.ok(benchCount()<highBench,'shrinking tree/prop distances should downgrade/cull distant instances')
  sc.dispose()

  const spScene=new Scene()
  const sprigs=leafSprigs(spScene,grid,85)
  sprigs.reset('cells',[{sprigs:new Float32Array([70,0,0,0,1,0,1,0.3,0.5,0.2])}])
  const cam=new PerspectiveCamera(57,16/9,0.15,1800)
  cam.position.set(0,1.6,0);cam.lookAt(70,0,0)
  sprigs.update(cam)
  const sprHigh=spScene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0)
  assert.ok(sprHigh>0)
  sprigs.setMaxDistance(45)
  sprigs.update(cam)
  assert.equal(spScene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0),0)

  const tScene=new Scene()
  const tufts=meadowTufts(tScene)
  tufts.reset([{grass:new Float32Array([25,0,0,0,1,1])}])
  tufts.update(new Vector3(0,0,0))
  assert.equal(tScene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0),1)
  tufts.setQuality(18,700)
  tufts.update(new Vector3(0,0,0))
  assert.equal(tScene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0),0)

  const pScene=new Scene()
  const setParked=parking(pScene,()=>0)
  setParked([{model:0,paint:0,x:48,z:0,a:0}],new Vector3(0,0,0))
  const parkedInst=()=>pScene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0)
  assert.equal(parkedInst(),0)
  setParked.setScale(0.7)
  setParked.update(new Vector3(0,0,0))
  assert.equal(parkedInst(),1)

  const aScene=new Scene()
  const draw=streetActors(aScene,()=>0)
  const agents=[{foot:true,slot:0,x:34,z:0,a:0,speed:1}]
  draw(agents,.016,new Vector3(0,0,0))
  const actorInst=()=>aScene.children.filter(m=>m.isInstancedMesh).reduce((s,m)=>s+m.count,0)
  assert.equal(actorInst(),0)
  draw.setScale(0.7)
  draw(agents,.016,new Vector3(0,0,0))
  assert.equal(actorInst(),1)
})

test('daytime indoor lighting activates point lights, dims outdoor ambient, and prefers same-floor mall fixtures',()=>{
  const scene=new Scene(),light=daylight(scene)
  const sky=scene.children.find(o=>o.isHemisphereLight)
  const points=scene.children.filter(o=>o.isPointLight)
  assert.equal(points.length,6)
  light.set(0)
  const daySky=sky.intensity,dayEnv=scene.environmentIntensity
  const fixtures=[
    {x:0,y:2.5,z:0,indoor:true},
    {x:2,y:9.0,z:0,indoor:true,mall:true},
    {x:0,y:3.5,z:0,indoor:true,mall:true},
    {x:0.5,y:7.0,z:0}, // outdoor streetlight handled by lampGrid, ignored here
  ]
  light.publish(fixtures)
  // Outdoors during daylight: indoor lights stay off and ambient stays full.
  light.nearby(0,0,false,1.6,0)
  assert.ok(points.every(p=>p.visible&&p.intensity===0))
  assert.equal(sky.intensity,daySky)
  assert.equal(scene.environmentIntensity,dayEnv)
  // Indoors during daylight: ambient dims and indoor lights turn on, prioritizing same floor.
  light.nearby(0,0,true,1.6,0)
  assert.ok(sky.intensity<daySky*.5)
  assert.ok(scene.environmentIntensity<dayEnv*.65)
  assert.ok(points[0].visible&&points[0].intensity>0)
  assert.equal(points[0].position.x,0)
  assert.equal(Math.abs(points[0].position.y-(2.5-.14))<1e-4,true)
  assert.equal(points[1].position.x,0,'same-floor mall fixture must beat closer upper-floor fixture')
  assert.ok(points.filter(p=>p.intensity>0).every(p=>p.position.x!==0.5),'outdoor streetlight must stay off in indoor pool')
  // Stepping back outside during night keeps indoor entrance spill visible up to 36 m without outdoor streetlights.
  light.set(2)
  light.nearby(20,0,false,1.6,0)
  assert.ok(points.some(p=>p.intensity>0),'indoor entrance spill should remain visible at 20 m at night')
  assert.ok(points.filter(p=>p.intensity>0).every(p=>p.position.x!==0.5),'outdoor streetlight must never enter indoor pool even at night')
  // Stepping back outside during daylight restores ambient and disables daytime lights.
  light.set(0)
  light.nearby(0,0,false,1.6,0)
  assert.equal(sky.intensity,daySky)
  assert.equal(scene.environmentIntensity,dayEnv)
  assert.ok(points.every(p=>p.visible&&p.intensity===0))

  const leased=[...units.values()].find(u=>u.tenant&&!u.kiosk)
  assert.ok(leased)
  const leasedPacket=bakeStore(leased,0,leased.tenant)
  assert.equal(leasedPacket.fixtures?.length,1)
  assert.equal(leasedPacket.fixtures[0].indoor,true)
  assert.equal(leasedPacket.fixtures[0].mall,true)
  const vacantPacket=bakeStore(leased,0,null)
  assert.equal(vacantPacket.fixtures,undefined)
})

test('daylight hero SpotLights cast indoor shadows without affecting outdoorLights or desk lamps',()=>{
  const scene=new Scene(),light=daylight(scene,{heroShadows:2})
  const spots=scene.children.filter(o=>o.isSpotLight)
  const points=scene.children.filter(o=>o.isPointLight)
  assert.equal(spots.length,2)
  assert.ok(spots.every(s=>s.castShadow&&s.shadow.autoUpdate===false&&s.intensity===0))
  const builtin=light.outdoorLights.getBuiltinLights?.()??[]
  assert.ok(builtin.every(l=>!l.isSpotLight&&!l.isPointLight),'outdoorLights must stay free of SpotLights and PointLights')
  const actorBuiltin=light.actorLights.getBuiltinLights?.()??[]
  assert.ok(actorBuiltin.every(l=>!l.isSpotLight),'actorLights must exclude SpotLights')
  assert.equal(actorBuiltin.filter(l=>l.isPointLight).length,6,'actorLights must include all 6 indoor PointLights')

  light.set(0)
  light.publish([
    {x:0,y:1.39,z:0,indoor:true,hero:false}, // desk lamp: must not claim hero SpotLight
    {x:2,y:2.48,z:0,indoor:true,hero:true},
    {x:-3,y:2.48,z:0,indoor:true,hero:true},
    {x:1,y:4.9,z:10,indoor:true,mall:true,hero:true},
  ])
  light.nearby(0,0,false,1.6,0)
  assert.ok(spots.every(s=>s.intensity===0&&!s.shadow.autoUpdate),'hero shadows stay off outdoors in daylight')

  light.nearby(0,0,true,1.6,0)
  assert.ok(spots[0].intensity>0&&spots[0].shadow.autoUpdate===true)
  assert.equal(spots[0].position.x,2)
  assert.ok(Math.abs(spots[0].position.y-(2.48-.14))<1e-4)
  assert.ok(spots[1].intensity>0&&spots[1].shadow.autoUpdate===true)
  assert.equal(spots[1].position.x,-3)
  // Closest point light is the desk lamp (full strength); hero pendant point fills are softened.
  assert.equal(points[0].position.x,0)
  assert.ok(points[1].intensity<points[0].intensity,'owned hero pendant should soften its companion PointLight fill')

  light.setShadow({maxFar:130,radius:1.5,heroShadows:0})
  assert.equal(light.heroShadows,0)
  assert.ok(spots.every(s=>s.intensity===0&&!s.shadow.autoUpdate))
  light.nearby(0,0,true,1.6,0)
  assert.ok(spots.every(s=>s.intensity===0&&!s.shadow.autoUpdate),'heroShadows=0 keeps SpotLights disabled indoors')
})
