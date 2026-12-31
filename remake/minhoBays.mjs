import {deckBays,deckPitch,lamps,shelters,xy,A} from '../src/world/sites/minhocenter.js'
import {hash,rect} from '../src/core/math.js'
import {CARS} from '../src/vehicles/models.js'

// Original paired bays. Retain the ramp reservation, shuttle and service
// aisles. Occupancy is inferred and stable across cell eviction.
export function minhoParking(paving,put,mark){
  const line=(u,v,w,d,layer)=>mark([xy(u,v),xy(u+w,v),xy(u+w,v+d),xy(u,v+d)],layer)
  const edges=new Set()
  for(const {u,v,hand} of deckBays){
    const spine=u-2.35*hand
    if(paving.typeAt(...xy(spine,v))!==8) continue
    const front=v-deckPitch/2
    for(const z of [front,front+deckPitch]){
      const key=spine+','+z.toFixed(3)
      if(edges.has(key)) continue
      edges.add(key)
      line(spine-4.7,z,9.4,.098)
    }
    if(hand===1) line(spine-.05,front,.1,deckPitch)
    const [x,z]=xy(u,v),seed=hash(x*100,z*100)>>>0
    if(seed%5>1||paving.typeAt(x,z)!==8) continue
    if(shelters.some(([a,b])=>Math.abs(a-spine)<1&&Math.abs(v-b)<4.2)||
      lamps.some(([a,b])=>Math.abs(a-spine)<1&&Math.abs(v-b)<1.56)) continue
    const model=[0,1,1,2][(seed>>>6)%4],{len,w}=CARS[model]
    const a=A+hand*Math.PI/2+(seed&32?Math.PI:0)
    put({kind:'parked',x,z,a,scale:1,model,paint:(seed>>>10)%8,rings:[rect(x,z,w,len,a)]})
  }
  for(const [u,v] of [[0,17.61],[117.117,18.283]])
    for(let i=0;i<6;i++) line(u-2.15,v+i*1.03,4.3,.46)
  for(const u of [17.8,27.06]) line(u,33.072,.14,5.35,'yellow')
  for(const v of [33.072,38.28]) line(17.8,v,9.4,.14,'yellow')
}
