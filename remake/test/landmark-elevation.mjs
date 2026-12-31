import {cell} from '../dist/cells.js'
import {grade,step} from '../dist/terrain.js'
import {sidewalkHeight,sidewalkMesh} from '../dist/sidewalk.js'
import {outdoorFloor} from '../dist/outdoors.js'

// The same triangles and height precedence used by the viewer on foot.
// Cache only the pavement touched by this probe. An optional explicit key
// lets a test sample a cell seam from both neighbouring owners.
export function elevationProbe(grid,chunks){
  const decks=new Map()
  const ground=(x,z)=>grade(grid,x,z)
  function support(x,z,key=cell(x,z).join(',')){
    const source=chunks.get(key)
    if(!source) throw Error('Missing ground in cell '+key)
    if(!decks.has(key)) decks.set(key,sidewalkMesh(grid,key,source.sidewalk).map(row=>new Float32Array(row)))
    const terrain=ground(x,z),paving=sidewalkHeight(decks.get(key),x,z),outdoor=outdoorFloor(x,z,ground)
    return {terrain,paving,outdoor,y:outdoor??paving??terrain}
  }
  return support
}

// X, Z and X-Z are the lines of the NW–SE triangular grid. Include every
// crossing as well as regular probes so even a narrow corner is represented.
export function edgeSamples([x,z],[u,v],spacing=.2){
  if(!(spacing>0)) throw RangeError('Expected a positive sample spacing')
  const count=Math.max(1,Math.ceil(Math.hypot(u-x,v-z)/spacing))
  const t=new Set(Array.from({length:count+1},(_,i)=>i/count))
  for(const [a,b] of [[x,u],[z,v],[x-z,u-v]]){
    const from=Math.floor(Math.min(a,b)/step)+1,to=Math.max(a,b)
    for(let i=from;i*step<to;i++) t.add((i*step-a)/(b-a))
  }
  return [...t].sort((a,b)=>a-b).map(k=>[x+(u-x)*k,z+(v-z)*k])
}

// A positive gap means the bottom floats. A negative reveal means that
// the ground covers the lip. Supply world heights, or a height callback for
// a sloping footing. Call once per contact ring, including courtyards.
export function footingRange(ring,support,base,lip,spacing=.2){
  if(ring.length<6||ring.length%2) throw Error('Expected a packed contact ring')
  let gap=-Infinity,reveal=Infinity,count=0,worstGap,worstReveal
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    for(const [x,z] of edgeSamples([ring[j],ring[j+1]],[ring[i],ring[i+1]],spacing)){
      const {y}=support(x,z)
      const delta=(typeof base==='function'?base(x,z):base)-y
      const clear=(typeof lip==='function'?lip(x,z):lip)-y
      if(!Number.isFinite(delta+clear)) throw Error('Non-finite ground or object elevation')
      if(delta>gap){gap=delta;worstGap=[x,z]}
      if(clear<reveal){reveal=clear;worstReveal=[x,z]}
      count++
    }
  }
  return {gap,reveal,worstGap,worstReveal,count}
}
