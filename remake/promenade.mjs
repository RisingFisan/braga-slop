// The Braganças wing and the two parterres on Avenida Central. Inferred
// elevations from civic.palaces and central.promenade in the original game.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {stone,light,iron,both,pediment} from '../src/scenery/architecture.js'
import {ShapeUtils,Vector2} from 'three'
import {clump,flowerHead} from './shrub.mjs'
import {finishPlain,landmarkMesh,tiledHipRoof} from './masonry.mjs'

// Inferred hips in the Braganças frame. Keep the recessed central door
// and the narrow return towards the courtyard visible from a distance.
export const episcopalRoofs=[
  [0,-7.95,16.9,17,3.35],
  [-17.3,-3.22,19.94,16,2.94],[16.4,-2.62,18.16,14.4,2.94],
  [12.6,-21.6,13.2,18.25,2.62]
]

function garden(site,floor){
  const b=new Batch(),{ring,palette}=site
  // Bilinear planting rows follow the skew edges without crossing the paths.
  function plant(i,j){
    const u=i/24,v=j/24
    const at=k=>(ring[k]*(1-u)+ring[k+2]*u)*(1-v)+(ring[k+6]*(1-u)+ring[k+4]*u)*v
    const x=at(0),z=at(1),y=floor(x,z),seed=i*71+j*211
    const d=Math.min(i,j,24-i,24-j),hedge=d===2||d===6
    if(!hedge&&d!==4&&Math.abs(Math.hypot(i-12,j-12)-3)>.52) return
    clump(b,x,y+.095,z,.49,hedge?.295:.21,.49,hedge?0x47632b:0x708a31,seed,6,3,floor)
    if(!hedge) for(let k=0;k<4;k++){
      const a=k*1.57+seed
      flowerHead(b,x+.195*Math.sin(a),y+.303,z+.195*Math.cos(a),.126,palette[d===4?0:1],a)
    }
  }
  for(let i=2;i<=22;i++) for(let j=2;j<=22;j++) plant(i,j)
  return landmarkMesh(b,[])
}

function bay(b,x,y,door,balcony){
  const h=door?3.56:2.33,w=door?2.16:1.55
  b.in(x,y,0,0,()=>{
    finishPlain(b,S.stone,()=>{
      b.box(0,h/2,.055,w+.46,h+.44,.32,stone,S.stone)
      b.box(0,h+.25,.241,w+.72,.16,.41,light)
      if(balcony||door) pediment(b,0,h+.34,.24,w+.65,.56,.4,stone)
      b.box(0,-.074,.167,w+.7,.15,.56,light)
    })
    b.panel(0,h/2,.223,w,h,door?0x214336:0x30485b,door?S.door:S.glass)
    const tint=door?0x426253:0xe9e1d3
    for(const s of [-1,0,1]) b.box(s*(w-.075)/2,h/2,.248,.075,h,.052,tint,S.door)
    for(const f of [.06,.48,.78,.97]) b.box(0,h*f,.25,w,.074,.054,tint,S.woodDeck)
    if(!balcony) return
    b.box(0,-.08,.54,2.52,.19,1.19,stone,S.stone)
    for(const h of [.14,.83,.97]) b.box(0,h,1.018,2.32,.05,.058,iron,S.rust)
    for(const s of both) b.box(s*1.13,.97,.62,.053,.05,.842,iron,S.rust)
    for(let i=-6;i<=6;i++) b.box(i*.188,.49,1.019,.038,.97,.044,iron,S.rust)
  })
}

export function promenade(site,source,floor){
  if(site.id==='central') return garden(site,floor)
  const b=new Batch(),y=floor(site.x,site.z),ring=source.rings[0],outline=[]
  for(let i=0;i<ring.length;i+=2) outline.push(new Vector2(ring[i],ring[i+1]))
  const reversed=!ShapeUtils.isClockWise(outline)
  if(reversed) outline.reverse()
  const eaves=12.48,low=Math.min(source.low??y,...outline.map(p=>floor(p.x,p.y)))-.45
  for(const [i,p] of outline.entries()){
    const q=outline[(i+1)%outline.length],w=p.distanceTo(q),angle=Math.atan2(q.y-p.y,q.x-p.x)
    const front=Math.abs(angle-site.angle)<.09,centre=front&&w<16
    b.in((p.x+q.x)/2,y,(p.y+q.y)/2,angle,()=>{
      b.panel(0,(low-y+eaves)/2,0,w,eaves+y-low,0xf4eee1,S.stucco)
      const edge=reversed?(2*outline.length-2-i)%outline.length:i
      if(source.hiddenEdges?.includes(edge)) return
      b.box(0,(low-y+.68)/2,0,w,y-low+.68,.18,0x948679,S.ashlar)
      for(const h of [4.71,8.52,12.21,12.4]) b.box(0,h,.04,w,.18,.38,stone,S.stone)
      if(w<6) return
      const n=centre?3:Math.max(1,Math.floor(w/4.15))
      for(let j=0;j<n;j++){
        const x=w*((j+.5)/n-.5),door=centre&&j===1
        const [X,,Z]=b.xyz(x,0,0)
        bay(b,x,door?floor(X,Z)-y+.06:1.16,door,false)
        bay(b,x,5.08,false,front)
        bay(b,x,8.97,false,centre)
      }
    })
  }
  const v=i=>[outline[i].x,y+eaves,outline[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(outline,[])) b.tri(v(i),v(k),v(j),0xaf5939,S.roof)
  b.in(site.x,y+eaves,site.z,site.angle,()=>{
    for(const [x,z,w,d,rise] of episcopalRoofs) tiledHipRoof(b,x,0,z,w,d,rise)
  })
  return landmarkMesh(b,[{rings:source.rings}])
}
