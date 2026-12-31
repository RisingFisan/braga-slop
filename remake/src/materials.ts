import type {DataTexture} from 'three'
import {MeshStandardNodeMaterial,NodeMaterialInstance,type LightsNode,type Node} from 'three/webgpu'
import {attribute,cameraPosition,cos,faceDirection,float,fract,materialReference,mix,normalView,normalWorldGeometry,positionView,positionWorld,reflect,sin,step,texture,triplanarTexture,uv,vec2,vec3,vertexColor} from 'three/tsl'
import {Finish} from '../sites/finishes.mjs'
import {asphalt} from './asphalt.js'
import {groundDetail} from './groundDetail.js'
import {glazeMap} from './azulejos.js'
import {graniteMap} from './granite.js'
import {limewashMap} from './limewash.js'
import {timberMap} from './timber.js'
import {foliageMap} from './foliage.js'
import {meadowMap} from './meadow.js'
import {plazaBounceNode,skyOcclusionNode,type SkyAO} from './skyOcclusion.js'
import {addLampLight,lampLightNode,type LampGrid} from './lampGrid.js'
import type {paving} from './paving.js'

type Paving=ReturnType<typeof paving>

// Differentiate the final scalar height. r187's forward-difference bumpMap
// can reuse an albedo lookup at both offsets of a packed TSL texture,
// giving zero slope. This surface gradient shares the original samples.
export function relief(height:Node<'float'>){
  const u=positionView.dFdx().normalize(),v=positionView.dFdy().normalize()
  const a=v.cross(normalView),b=normalView.cross(u)
  const det=u.dot(a).mul(faceDirection)
  const slope=a.mul(height.dFdx()).add(b.mul(height.dFdy()))
  return normalView.mul(det.abs().max(1e-5)).sub(slope.mul(det.sign())).normalize()
}
// A single set of repeatable maps is shared across the city. Only the
// low-resolution land cover texture belongs to an individual streamed cell.
export function cityFinishes(stone:Paving,calcada:Paving,tarmac=asphalt().map,options?:{skyAO?:SkyAO;lampGain?:Node<'float'>;lampLight?:Node<'vec3'>;lampGrid?:LampGrid;outdoorLights?:LightsNode}){
  const unified=!!(options?.lampGrid&&options.lampGain&&options.skyAO)
  const kerbLight=unified?lampLightNode(options!.lampGrid!,options!.lampGain!,{skyAO:options!.skyAO!,offset:.8,plazaStrength:.24,uplightStrength:.26}):options?.lampLight
  const groundLight=unified?lampLightNode(options!.lampGrid!,options!.lampGain!,{skyAO:options!.skyAO!,offset:0,plazaStrength:.24,uplightStrength:.24}):options?.lampLight
  const wallLight=unified?lampLightNode(options!.lampGrid!,options!.lampGain!,{skyAO:options!.skyAO!,offset:1.8,plazaStrength:.22,uplightStrength:.36}):options?.lampLight
  const glaze=glazeMap(),granite=graniteMap(),wash=limewashMap(),timber=timberMap(),meadow=meadowMap(),foliage=foliageMap()
  const terrain=groundDetail(stone,calcada,timber,tarmac)
  const plan=positionWorld.xz
  const turf=texture(meadow,plan.div(6)),patch=texture(meadow,plan.div(29)).a.sub(.5)
  const grassTone=turf.g.mul(2).add(patch.mul(.64))
  const grassTint=vec3(1,.98,.95).add(vec3(.48,.04,-.29).mul(turf.b.sub(.5).add(patch)))
  const ripple=texture(meadow,plan.mul(vec2(.13,.41))).a
  const waterTone=ripple.mul(.68).add(.64)
  const view=cameraPosition.sub(positionWorld).normalize()
  // The cut side of a paving slab is only 16 cm tall. Keep the joints,
  // worn lip and shaded foot visible even as the kerb drops to a ramp.
  const kerb=new MeshStandardNodeMaterial({roughness:.89})
  const depth=uv().y
  const block=texture(granite,vec2(uv().x.div(3.6),depth.mul(.51).add(.02)))
  const lip=float(.016).sub(depth).mul(15).max(0)
  kerb.colorNode=vec3(.39,.34,.29).mul(block.g.mul(1.56)).mul(lip.add(1).sub(depth.mul(1.9)))
  kerb.normalNode=relief(block.r.mul(.043).add(lip.mul(.02)))
  if(options?.skyAO) kerb.aoNode=skyOcclusionNode(options.skyAO,{offset:.8,strength:.45})
  if(options?.outdoorLights) kerb.lightsNode=options.outdoorLights
  addLampLight(kerb,kerbLight)
  if(!unified&&options?.skyAO&&options?.lampGain) addLampLight(kerb,plazaBounceNode(options.skyAO,options.lampGain,{offset:.8,plazaStrength:.24,uplightStrength:.26}))
  const groundBase=new MeshStandardNodeMaterial()
  {
    const ink=materialReference('map','texture') as unknown as Node<'vec4'>
    const albedo=ink.rgb
    // Keep colours filtered but read the finish at a texel centre. Blending
    // two material numbers must never paint a third surface along a seam.
    const n=materialReference('mapSize','float') as unknown as Node<'float'>
    const centre=uv().mul(n).floor().clamp(0,n.sub(1)).add(.5).div(n)
    const id=(materialReference('map','texture') as unknown as Node<'vec4'>).context({getUV:()=>centre}).a.mul(255).sub(96)
    const lawn=ink.a.smoothstep(.49,.96)
    // A mapped pond can extend up a quarry wall. Keep the water on the
    // floor of the basin and expose stone where the bank climbs through it.
    const up=normalWorldGeometry.y.abs()
    const pool=float(1).sub(ink.a.smoothstep(.04,.37))
    const water=pool.mul(up.smoothstep(.97,.998))
    const soil=terrain.detail(id)
    const base=mix(albedo,vec3(.35,.29,.22),pool).mul(soil.tone).mul(patch.mul(.33).add(1))
    const grass=albedo.mul(grassTone).mul(grassTint)
    // Blend the vertical projections of the same fractured aggregate on
    // both sides of a ridge. Varying the joint scale breaks up long cuts.
    const cliff=float(1).sub(up.smoothstep(.62,.85))
    const facing=normalWorldGeometry.x.pow2().div(float(1).sub(up.pow2()).max(.001))
    const cut=mix(texture(terrain.loose,positionWorld.xy.div(6.7)).a,
      texture(terrain.loose,positionWorld.zy.div(6.7)).a,facing)
    const split=texture(terrain.loose,vec2(positionWorld.x.add(positionWorld.z.mul(.81)),
      positionWorld.y.add(positionWorld.x.mul(.12))).div(vec2(31,22))).a
    const mineral=mix(vec3(.23,.20,.17),vec3(.43,.42,.39),split.smoothstep(.35,.62))
    const stoneTone=cut.sub(.5).mul(1.95).add(split.sub(.5).mul(1.55)).add(1).max(.08)
    const cover=mix(mix(base,grass,lawn),albedo.mul(waterTone),water)
    groundBase.colorNode=mix(cover,mineral.mul(stoneTone),cliff)
    const height=mix(mix(soil.height,turf.r.mul(.041),lawn),ripple.mul(.078),water)
    groundBase.normalNode=relief(mix(height,cut.mul(.077).add(split.mul(.36)),cliff))
    groundBase.roughnessNode=mix(mix(soil.rough,float(.93),lawn),float(.31),water)
    if(options?.skyAO) groundBase.aoNode=skyOcclusionNode(options.skyAO,{offset:0,strength:.48})
    if(options?.outdoorLights) groundBase.lightsNode=options.outdoorLights
    addLampLight(groundBase,groundLight)
    if(!unified&&options?.skyAO&&options?.lampGain) addLampLight(groundBase,plazaBounceNode(options.skyAO,options.lampGain,{offset:0,plazaStrength:.24,uplightStrength:.24}))
  }
  function ground(map:DataTexture){
    const material=new NodeMaterialInstance(groundBase) as NodeMaterialInstance&{map:DataTexture;mapSize:number}
    material.map=map
    material.mapSize=map.image?.width||512
    return material
  }
  function surface(base:MeshStandardNodeMaterial,scope:'street'|'building'|'all'='all',outdoor=true){
    const material=base.clone(),coord=attribute('ceramic','vec3'),id=coord.z.negate()
    const mask=(value:number)=>step(id.sub(value).abs(),float(.45))
    const rgb=vertexColor().rgb,uv=coord.xy
    const cut=mask(Finish.carved),courses=mask(Finish.ashlar),plaster=mask(Finish.plaster)
    const wood=mask(Finish.timber).add(mask(Finish.board)),roof=mask(Finish.roof),glass=mask(Finish.glass)
    const slabs=mask(Finish.slabs),setts=mask(Finish.calcada),water=mask(Finish.water)
    const grass=mask(Finish.grass),soil=mask(Finish.earth),metal=mask(Finish.metal)
    // On a curved carving even a well-scaled planar map can smear along a
    // sleeve or the edge of a dome. Reuse the two wall reads for the other
    // axes of a stone grain. Wall and carved stone never share a fragment.
    const stonePos=positionWorld.mul(.29)
    const mineral=texture(granite,scope==='street'?uv:mix(uv,stonePos.xz,cut))
    const wall=texture(wash,mix(uv,stonePos.zy,cut)),oak=texture(timber,uv)
    const aged=texture(wash,mix(uv.mul(.33),stonePos.xy,cut))
    const weights=normalWorldGeometry.mul(normalWorldGeometry)
    const flecks=wall.r.mul(weights.x).add(aged.r.mul(weights.z))
    const cutTone=mineral.a.mul(1.44).mul(weights.y).add(flecks.mul(1.74))
    const cutHeight=mineral.b.mul(weights.y).add(flecks)
    const leaves=mask(Finish.foliage),bark=mask(Finish.bark)
    // Keep fine grain upright around trunks and leaves legible on the
    // underside of canopies. One packed texture serves all three axes.
    const treePos=positionWorld.mul(mix(vec3(.33),vec3(.92,.48,.92),bark))
    const growth=triplanarTexture(texture(foliage),null,null,float(1),treePos,normalWorldGeometry)
    const sun=vec3(.65,.14,-.38).mul(growth.g.sub(.5)).add(1)
    const greens=rgb.mul(sun).mul(growth.g.mul(2.42).sub(.23).max(.13))
    const grain=rgb.mul(growth.a.mul(1.94))
    const plantRelief=growth.r.mul(leaves).mul(.034).add(growth.b.mul(bark).mul(.046))
    const stoneTone=mix(cutTone,mineral.g.mul(1.44),courses)
    const weather=aged.g.sub(.5)
    const macro=sin(positionWorld.x.mul(.11).add(positionWorld.z.mul(.07))).mul(cos(positionWorld.z.mul(.13).sub(positionWorld.x.mul(.05))))
    const macro2=sin(positionWorld.x.mul(.047).sub(positionWorld.z.mul(.061))).mul(.5)
    const patchTone=macro.mul(.7).add(macro2.mul(.3))
    let color=rgb.mul(mix(float(1),stoneTone,cut.add(courses)))
    color=mix(color,color.mul(patchTone.mul(.045).add(1)),courses)
    color=mix(color,rgb.mul(wall.g.mul(1.96).add(weather.mul(.75))).mul(patchTone.mul(.045).add(1)),plaster)
    const roofTint=vec3(1,.96,.9).add(vec3(.07,.02,-.05).mul(patchTone))
    color=mix(color,rgb.mul(wall.a.mul(1.97).add(weather.mul(.36))).mul(patchTone.mul(.11).add(1)).mul(roofTint),roof)
    const warmth=vec3(.21,-.06,-.32).mul(oak.a.sub(.5)).add(1)
    color=mix(color,rgb.mul(warmth).mul(oak.g.mul(2.07)),wood)
    // Ordinary street cells need just leaf/bark, granite and timber. Avoid
    // sampling the city facade, roof, glaze and paving atlases on each leaf.
    if(scope==='street'){
      const rock=mix(rgb,rgb.mul(mineral.a.mul(1.44)),cut)
      const plants=mix(mix(rock,greens,leaves),grain,bark)
      material.colorNode=mix(plants,rgb.mul(warmth).mul(oak.g.mul(2.07)),wood)
      material.normalNode=relief(plantRelief.add(oak.r.mul(wood).mul(.038))
        .add(mineral.b.mul(cut).mul(.045)))
      material.roughnessNode=mix(float(.88),oak.b,wood)
      if(outdoor&&options?.skyAO) material.aoNode=skyOcclusionNode(options.skyAO,{offset:1.8,strength:.48})
      if(outdoor&&!base.emissiveNode&&options?.outdoorLights) material.lightsNode=options.outdoorLights
      if(outdoor) addLampLight(material,wallLight)
      if(!unified&&outdoor&&options?.skyAO&&options?.lampGain) addLampLight(material,plazaBounceNode(options.skyAO,options.lampGain,{offset:1.8,plazaStrength:.22,uplightStrength:.36}))
      return material
    }
    // Fresnel sky reflection + subtle parallax interior cavity behind glazing.
    const ndv=normalWorldGeometry.dot(view).abs().clamp(0,1)
    const fresnel=float(.04).add(float(.96).mul(ndv.oneMinus().pow(4)))
    const reflY=reflect(view.negate(),normalWorldGeometry).y
    const depthPos=positionWorld.sub(view.mul(1.2))
    const curtain=sin(depthPos.x.add(depthPos.z).mul(5.5)).mul(.06)
    const band=uv.y.smoothstep(.1,.85)
    const winSeed=uv.x
    const interior=rgb.mul(float(.45).add(curtain.add(band.mul(.12))).add(winSeed.mul(.18)))
    const skyRef=mix(vec3(.17,.31,.43),vec3(.42,.56,.68),reflY.smoothstep(-.1,.65))
    color=mix(color,mix(interior,skyRef,fresnel.mul(.82).add(.12).clamp(0,1)),glass)
    let height=cutHeight.mul(cut.mul(.14)).add(mineral.r.mul(courses).mul(.12))
      .add(wall.r.mul(plaster).mul(.049)).add(wall.b.mul(roof).mul(.067))
      .add(oak.r.mul(wood).mul(.038))
    // Decide once per batch in JS. Ordinary buildings never bind or sample
    // the meadow, foliage, paving and water inputs in either shader.
    if(scope==='all'){
      // Fine casting pits and broader flecks of worn paint use the existing
      // granite and wash samples. No new texture binds for park ironwork.
      const enamel=wall.g.sub(.5).mul(1.34).add(mineral.a.sub(.69).mul(1.55)).add(1.14)
      const patina=vec3(.39,.29,.12).mul(wall.g.sub(.51).max(0).pow(2))
      color=mix(color,rgb.mul(enamel).add(patina),metal)
      height=height.add(mineral.b.mul(metal).mul(.044))
      material.metalnessNode=metal.mul(.18)
      color=mix(mix(color,greens,leaves),grain,bark)
      const slabSample=texture(stone.map,uv),settSample=texture(calcada.map,uv)
      color=mix(color,rgb.mul(slabSample.rgb.mul(1.81)),slabs)
      color=mix(color,rgb.mul(settSample.rgb.mul(1.95)),setts)
      color=mix(color,rgb.mul(grassTone).mul(grassTint),grass)
      const sand=mask(Finish.sand),gravel=mask(Finish.gravel),rock=mask(Finish.rock)
      const loose=texture(terrain.loose,uv)
      // The soft playing surface is disturbed and compacted in patches.
      // Let the same sand tile keep its ripples in quieter areas.
      const grit=loose.g.sub(.5).mul(turf.a.mul(.68).add(.12)).add(turf.b.sub(.5).mul(.26)).add(.5)
      const grainHeight=loose.r.mul(gravel).add(grit.mul(sand)).add(loose.b.mul(soil)).add(loose.a.mul(rock))
      color=mix(color,rgb.mul(grainHeight.mul(1.86).add(.07)),sand.add(gravel).add(soil).add(rock))
      color=mix(color,rgb.mul(waterTone),water)
      height=height.add(grainHeight.mul(float(.049).sub(sand.mul(.027)))).add(turf.r.mul(grass).mul(.04)).add(plantRelief)
        .add(slabSample.a.mul(slabs).mul(.018))
        .add(settSample.a.mul(setts).mul(.014)).add(ripple.mul(water).mul(.078))
    }
    const sample=texture(glaze,uv),tiled=step(.5,coord.z)
    const tone=mix(mix(sample.r,sample.g,step(1.5,coord.z)),sample.b,step(2.5,coord.z))
    const tile=mix(rgb.mul(tone.mul(1.62).add(.19)),vec3(.69,.66,.57),sample.a)
    material.colorNode=mix(color,tile,tiled)
    material.normalNode=relief(height)
    let rough=mix(float(.88),oak.b,wood)
    rough=mix(rough,float(.80).add(aged.g.mul(.16)),roof)
    rough=rough.sub(glass.mul(.78)).sub(water.mul(.56))
    if(scope==='all') rough=mix(rough,mineral.a.mul(.47).add(.12),metal)
    material.roughnessNode=mix(rough,float(.42).add(sample.a),tiled).clamp(.06,1)
    if(outdoor&&options?.skyAO) material.aoNode=skyOcclusionNode(options.skyAO,{offset:1.8,strength:.48})
    if(outdoor&&options?.lampGain){
      const glassGlow=mix(vec3(.92,.58,.22),vec3(1,.78,.45),fract(winSeed.mul(7.3)))
        .mul(glass).mul(step(.70,winSeed)).mul(options.lampGain).mul(.55)
      material.emissiveNode=base.emissiveNode?(base.emissiveNode as Node<'vec3'>).add(glassGlow):glassGlow
    }
    if(outdoor&&!base.emissiveNode&&options?.outdoorLights) material.lightsNode=options.outdoorLights
    if(outdoor) addLampLight(material,wallLight)
    if(!unified&&outdoor&&options?.skyAO&&options?.lampGain) addLampLight(material,plazaBounceNode(options.skyAO,options.lampGain,{offset:1.8,plazaStrength:.22,uplightStrength:.36}))
    return material
  }
  return {surface,ground,kerb,terrain}
}
