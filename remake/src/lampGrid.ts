import * as T from 'three'
import type {MeshStandardNodeMaterial,Node} from 'three/webgpu'
import {Fn,If,diffuseColor,dot,float,floor,int,ivec2,mix,normalWorldGeometry,positionWorld,smoothstep,step,textureLoad,vec3} from 'three/tsl'
import {samplePlazaBounce,type SkyAO} from './skyOcclusion.js'

export const LAMP_GRID_SPAN = 8
export const LAMP_GRID_SIZE = 64
export const LAMP_SLOTS = 4
export const LAMP_GRID_WIDTH = LAMP_GRID_SIZE * LAMP_SLOTS // 256
export const LAMP_GRID_HEIGHT = LAMP_GRID_SIZE // 64
const LAMP_RADIUS = 16
const WINDOW_RADIUS = 6.5

export interface LampPoint {
  x:number
  y:number
  z:number
  classic?:boolean
}

export interface LampGrid {
  readonly texture:T.DataTexture
  readonly count:{lamps:number;windows:number}
  update(lamps:readonly LampPoint[],windowLights?:readonly Float32Array[]):void
  dispose():void
}

type BucketItem = {x:number;y:number;z:number;w:number;dist2:number}

// Fixed 256 x 64 RGBA32F tiled light grid (64 x 64 wraparound cells of 8 m x 8 m,
// 512 m repeat, 4 fixed light slots per cell). Zero header indirection and zero
// shader loops let Dawn/DXC compile instantaneously and issue all 4 textureLoads
// in parallel on WebGPU and WebGL 2.
export function createLampGrid():LampGrid {
  const data = new Float32Array(LAMP_GRID_WIDTH * LAMP_GRID_HEIGHT * 4)
  const texture = new T.DataTexture(data, LAMP_GRID_WIDTH, LAMP_GRID_HEIGHT, T.RGBAFormat, T.FloatType)
  texture.minFilter = texture.magFilter = T.NearestFilter
  texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  texture.generateMipmaps = false
  texture.flipY = false
  texture.needsUpdate = true
  const count = {lamps:0,windows:0}
  const cellTotal = LAMP_GRID_SIZE * LAMP_GRID_SIZE
  const lampBuckets:BucketItem[][] = Array.from({length:cellTotal},()=>[])
  const winBuckets:BucketItem[][] = Array.from({length:cellTotal},()=>[])
  const touched = new Uint8Array(cellTotal)
  const dirtyCells:number[] = []

  function touchCell(slot:number){
    if(touched[slot]) return
    touched[slot] = 1
    dirtyCells.push(slot)
  }

  function update(lamps:readonly LampPoint[],windowLights?:readonly Float32Array[]){
    for(const slot of dirtyCells){
      lampBuckets[slot]!.length = 0
      winBuckets[slot]!.length = 0
      touched[slot] = 0
    }
    dirtyCells.length = 0
    let windowCount = 0

    for(const l of lamps){
      const lx = l.x, ly = l.y - .32, lz = l.z
      const x0 = Math.floor((lx - LAMP_RADIUS) / LAMP_GRID_SPAN)
      const x1 = Math.floor((lx + LAMP_RADIUS) / LAMP_GRID_SPAN)
      const z0 = Math.floor((lz - LAMP_RADIUS) / LAMP_GRID_SPAN)
      const z1 = Math.floor((lz + LAMP_RADIUS) / LAMP_GRID_SPAN)
      for(let cz = z0; cz <= z1; cz++){
        const czCentre = (cz + .5) * LAMP_GRID_SPAN
        const gz = cz & (LAMP_GRID_SIZE - 1)
        for(let cx = x0; cx <= x1; cx++){
          const cxCentre = (cx + .5) * LAMP_GRID_SPAN
          const gx = cx & (LAMP_GRID_SIZE - 1)
          const dx = lx - cxCentre, dz = lz - czCentre
          const slot = gz * LAMP_GRID_SIZE + gx
          touchCell(slot)
          lampBuckets[slot]!.push({x:lx,y:ly,z:lz,w:1,dist2:dx*dx+dz*dz})
        }
      }
    }

    if(windowLights){
      for(const arr of windowLights){
        for(let i = 0; i + 3 < arr.length; i += 4){
          const wx = arr[i]!, wy = arr[i+1]!, wz = arr[i+2]!, weight = arr[i+3]!
          if(!(weight > 0)) continue
          windowCount++
          const x0 = Math.floor((wx - WINDOW_RADIUS) / LAMP_GRID_SPAN)
          const x1 = Math.floor((wx + WINDOW_RADIUS) / LAMP_GRID_SPAN)
          const z0 = Math.floor((wz - WINDOW_RADIUS) / LAMP_GRID_SPAN)
          const z1 = Math.floor((wz + WINDOW_RADIUS) / LAMP_GRID_SPAN)
          for(let cz = z0; cz <= z1; cz++){
            const czCentre = (cz + .5) * LAMP_GRID_SPAN
            const gz = cz & (LAMP_GRID_SIZE - 1)
            for(let cx = x0; cx <= x1; cx++){
              const cxCentre = (cx + .5) * LAMP_GRID_SPAN
              const gx = cx & (LAMP_GRID_SIZE - 1)
              const dx = wx - cxCentre, dz = wz - czCentre
              const slot = gz * LAMP_GRID_SIZE + gx
              touchCell(slot)
              winBuckets[slot]!.push({x:wx,y:wy,z:wz,w:-weight,dist2:dx*dx+dz*dz})
            }
          }
        }
      }
    }

    data.fill(0)
    for(const slot of dirtyCells){
      const gx = slot & (LAMP_GRID_SIZE - 1)
      const gz = slot >> 6
      const ls = lampBuckets[slot]!
      const ws = winBuckets[slot]!
      if(ls.length > 1) ls.sort((a,b)=>a.dist2 - b.dist2)
      if(ws.length > 1) ws.sort((a,b)=>a.dist2 - b.dist2)
      const lampTake = Math.min(ls.length, ws.length > 0 ? LAMP_SLOTS - 1 : LAMP_SLOTS)
      const winTake = Math.min(ws.length, LAMP_SLOTS - lampTake)
      const rowBase = (gz * LAMP_GRID_WIDTH + gx * LAMP_SLOTS) * 4
      for(let k = 0; k < lampTake; k++){
        const e = ls[k]!
        const off = rowBase + k * 4
        data[off] = e.x
        data[off + 1] = e.y
        data[off + 2] = e.z
        data[off + 3] = e.w
      }
      for(let k = 0; k < winTake; k++){
        const e = ws[k]!
        const off = rowBase + (lampTake + k) * 4
        data[off] = e.x
        data[off + 1] = e.y
        data[off + 2] = e.z
        data[off + 3] = e.w
      }
    }
    count.lamps = lamps.length
    count.windows = windowCount
    texture.needsUpdate = true
  }

  return {
    texture,
    count,
    update,
    dispose(){ texture.dispose() }
  }
}

const evalLampSlot = Fn(([entry, pos, nrm]: [Node<'vec4'>, Node<'vec3'>, Node<'vec3'>]) => {
  const pw = entry.w
  const toL = entry.xyz.sub(pos)
  const d2 = dot(toL, toL)
  const lDir = toL.mul(d2.max(.05).inverseSqrt())
  const isWin = step(float(0.0001), pw.negate())
  const r0 = mix(float(64.0), float(4.0), isWin)
  const r1 = mix(float(256.0), float(42.25), isWin)
  const gain = mix(float(46.0), float(2.4), isWin)
  const bias = mix(float(24.0), float(3.5), isWin)
  const ndl = dot(nrm, lDir).mul(.78).add(.22).max(0)
  const down = mix(mix(float(.22), float(1.0), smoothstep(-.30, .38, lDir.y)), float(1.0), isWin)
  const atten = float(1.0).sub(smoothstep(r0, r1, d2)).mul(gain.div(d2.add(bias))).mul(ndl).mul(down).mul(pw.abs())
  return mix(vec3(1.0, .68, .34), vec3(1.0, .74, .42), isWin).mul(atten)
}).setLayout({
  name: 'evalLampSlot',
  type: 'vec3',
  inputs: [
    { name: 'entry', type: 'vec4' },
    { name: 'pos', type: 'vec3' },
    { name: 'nrm', type: 'vec3' }
  ]
})

// Zero-loop, zero-indirection 4-slot tiled forward evaluation using textureLoad
// (0 sampler slots consumed on WebGPU/WebGL 2). Optional plaza bounce shares
// the same single daytime early-out branch.
export function lampLightNode(
  grid:LampGrid,
  lampGain:Node<'float'>,
  plaza?:{skyAO:SkyAO;offset?:number;plazaStrength?:number;uplightStrength?:number}
):Node<'vec3'> {
  const lampEval = Fn(()=>{
    const acc = vec3(0).toVar()
    If(lampGain.greaterThan(.001),()=>{
      const baseX = int(floor(positionWorld.x.div(LAMP_GRID_SPAN))).bitAnd(int(LAMP_GRID_SIZE - 1)).mul(int(LAMP_SLOTS))
      const gz = int(floor(positionWorld.z.div(LAMP_GRID_SPAN))).bitAnd(int(LAMP_GRID_SIZE - 1))
      const s0 = evalLampSlot(textureLoad(grid.texture, ivec2(baseX.add(int(0)), gz)), positionWorld, normalWorldGeometry)
      const s1 = evalLampSlot(textureLoad(grid.texture, ivec2(baseX.add(int(1)), gz)), positionWorld, normalWorldGeometry)
      const s2 = evalLampSlot(textureLoad(grid.texture, ivec2(baseX.add(int(2)), gz)), positionWorld, normalWorldGeometry)
      const s3 = evalLampSlot(textureLoad(grid.texture, ivec2(baseX.add(int(3)), gz)), positionWorld, normalWorldGeometry)
      const sum = s0.add(s1).add(s2).add(s3)
      acc.assign(plaza ? sum.add(samplePlazaBounce(plaza.skyAO, plaza)) : sum)
    })
    return diffuseColor.rgb.mul(acc).mul(lampGain)
  })
  return lampEval() as Node<'vec3'>
}

// Single-light uniform evaluation (0 textures, 0 loops, 0 branches) for dynamic
// player character and driven car so they receive warm pools without shader stalls.
export function nearestLampNode(lampUniform:Node<'vec4'>):Node<'vec3'> {
  const toL = lampUniform.xyz.sub(positionWorld)
  const d2 = dot(toL, toL)
  const lDir = toL.mul(d2.max(.05).inverseSqrt())
  const down = mix(float(.22), float(1.0), smoothstep(-.30, .38, lDir.y))
  const ndl = dot(normalWorldGeometry, lDir).mul(.75).add(.25).max(0)
  const atten = float(1.0).sub(smoothstep(64.0, 256.0, d2)).mul(float(46.0).div(d2.add(24.0))).mul(ndl).mul(down)
  return diffuseColor.rgb.mul(vec3(1.0, .68, .34)).mul(atten).mul(lampUniform.w)
}

export function addLampLight(material:MeshStandardNodeMaterial,lightNode?:Node<'vec3'>){
  if(!lightNode) return
  material.emissiveNode = material.emissiveNode
    ? (material.emissiveNode as Node<'vec3'>).add(lightNode)
    : lightNode
}
