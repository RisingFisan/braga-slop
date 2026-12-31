import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'
import type {Node} from 'three/webgpu'
import {float,mix,normalWorldGeometry,positionWorld,step,texture,vec2,vec3} from 'three/tsl'
import type {paving} from './paving.js'
import {Finish as F} from '../sites/finishes.mjs'
import {aggregateMap} from './aggregate.js'

type Paving=ReturnType<typeof paving>
// Reduce the existing colour and relief maps to a linear tone per surface.
// Four channels let a terrain or path batch bind one texture for manufactured
// materials and one for natural grains, regardless of the mix in a cell.
export function pavingDetail(stone:Paving,calcada:Paving,timber:DataTexture,tarmac:DataTexture){
  const n=512,data=new Uint8ClampedArray(n*n*4)
  const slab=stone.map.image.data,joints=stone.bumpMap.image.data
  const sett=calcada.map.image.data,cuts=calcada.bumpMap.image.data
  const wood=timber.image.data,tar=tarmac.image.data
  if(!slab||!joints||!sett||!cuts||!wood||!tar) throw Error('Missing ground finish samples')
  for(let k=0;k<data.length;k+=4){
    data[k]=128+(slab[k+1]!-194)*1.12+(joints[k/2]!-200)*.27
    data[k+1]=130+(sett[k+1]!-201)*.89+(cuts[k/2]!-200)*.23
    data[k+2]=128+(tar[k]!-104)*2.1
    data[k+3]=(wood[k+1]!+wood[k]!)*.5
  }
  const map=new DataTexture(new Uint8Array(data.buffer),n,n)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.anisotropy=4
  map.generateMipmaps=true
  map.needsUpdate=true
  return map
}
export function groundDetail(stone:Paving,calcada:Paving,timber:DataTexture,tarmac:DataTexture){
  const loose=aggregateMap(),built=pavingDetail(stone,calcada,timber,tarmac)
  function detail(id:Node<'float'>,boardUV?:Node<'vec2'>){
    const mask=(n:number)=>step(id.sub(n).abs(),float(.45))
    const path=mask(F.slabs),setts=mask(F.calcada),wood=mask(F.board),tar=mask(F.asphalt)
    const gravel=mask(F.gravel),sand=mask(F.sand),concrete=mask(F.concrete)
    const slope=boardUV?float(0):float(1).sub(normalWorldGeometry.y.abs().smoothstep(.66,.88))
    const rock=mask(F.rock).add(mask(F.earth).mul(slope))
    const plan=positionWorld.xz
    const mineral=texture(loose,plan.div(3))
    // Avoid plan projection stretching on near-vertical exposed earth.
    const facing=normalWorldGeometry.x.abs().greaterThan(normalWorldGeometry.z.abs())
    const side=vec2(facing.select(positionWorld.z,positionWorld.x),positionWorld.y)
    const ridge=boardUV?mineral.a:texture(loose,mix(plan,side,step(.6,rock)).div(6)).a
    const made=texture(built,mix(plan.div(4),boardUV??plan.div(vec2(1.4,2.8)),wood))
    const land=mix(mix(mineral.b,mineral.r,gravel),mineral.g,sand)
    let grain=mix(mix(land,ridge,rock),mineral.b.mul(.53).add(.235),concrete)
    grain=mix(mix(grain,made.r,path),made.g,setts)
    grain=mix(mix(grain,made.b,tar),made.a,wood)
    const tone=grain.sub(.5).mul(float(1.8).sub(tar.mul(.43))).add(1).max(.08)
    const warmth=vec3(.18,.04,-.15).mul(land.sub(.5)).mul(gravel.add(sand).add(mask(F.earth)))
    const tint=warmth.add(1).mul(mix(vec3(1),vec3(.72,.76,.82),rock))
    const scale=float(.026).add(gravel.mul(.012)).add(rock.mul(.028)).sub(concrete.add(tar).add(sand).mul(.009))
    return {tone:tint.mul(tone),height:grain.mul(scale),rough:float(.91).sub(wood.mul(.21)).sub(path.add(setts).mul(.09))}
  }
  return {loose,detail}
}
export type GroundDetail=ReturnType<typeof groundDetail>
