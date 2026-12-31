// Shared low-cost water, reflected glints and shoreline plants for the
// sanctuary gardens and Parque da Ponte. Inferred planting and bank details.
import earcut from 'earcut'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {choose,dSegment2,hash,inside,rng,TAU} from '../src/core/math.js'
import {blossom} from '../src/scenery/foliage.js'
import {landmarkMesh} from './masonry.mjs'
import {clump} from './shrub.mjs'

function shoreDistance(x,z,rings){
  let d=Infinity
  for(const p of rings) for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
    d=Math.min(d,dSegment2(x,z,p[j],p[j+1],p[i],p[i+1]))
  return Math.sqrt(d)
}

export function water(b,rings,level,random,[left,top,width,depth,glints]){
  const xy=rings.flat(),holes=[]
  for(let i=1,n=0;i<rings.length;i++) holes.push(n+=rings[i-1].length/2)
  const indices=earcut(xy,holes)
  const point=i=>[xy[i*2],level,xy[i*2+1]]
  const colour=([x,,z])=>tint(0x48979a,.76+.27*Math.min(1,shoreDistance(x,z,rings)/7)
    +.032*Math.sin(x*.37+z*.14)+.029*Math.cos(z*.52-x*.21))
  // Subdivide long spans on the *same* plane so the shallows can darken
  // towards both rims without a colour seam over the middle of the pond.
  const length=(a,c)=>(c[0]-a[0])**2+(c[2]-a[2])**2
  function patch(a,c,d){
    const ac=length(a,c),cd=length(c,d),da=length(d,a)
    if(Math.max(ac,cd,da)<=49){
      b.tri(a,c,d,[colour(a),colour(c),colour(d)],S.water)
      return
    }
    if(cd>ac&&cd>=da) [a,c,d]=[c,d,a]
    else if(da>ac&&da>cd) [a,c,d]=[d,a,c]
    const mid=[(a[0]+c[0])/2,level,(a[2]+c[2])/2]
    patch(a,mid,d)
    patch(mid,c,d)
  }
  for(let i=0;i<indices.length;i+=3)
    patch(point(indices[i]),point(indices[i+2]),point(indices[i+1]))
  // Small broken streaks of reflected sky, leaving open stretches of water.
  for(let i=0;i<glints;i++){
    const x=left+width*random(),z=top+depth*random()
    if(!inside(x,z,rings)) continue
    const distance=shoreDistance(x,z,rings)
    if(distance<2.1) continue
    const size=Math.min(1,distance/5)
    b.in(x,level+.009,z,.16+random()*.18,()=>{
      const tone=choose(random,[0x649fa2,0x71b8b8,0x86c8c0,0x529998])
      for(let j=0;j<3;j++){
        const u=random()-.5,w=(.19+random()*.87)*size,d=(.016+.045*random())*size,v=.22*j
        b.face([u-w,0,v],[u,0,v+d],[u+w,0,v],[u+.04,0,v-d],tone)
      }
    })
  }
}

export function reeds(b,random){
  for(let i=0;i<17;i++){
    const a=TAU*random(),x=random()*.91-.45,z=random()*.5-.25
    const h=.29+random()*.59,s=Math.sin(a),c=Math.cos(a)
    const tip=[x+c*.31,h,z+s*.31],u=[x-s*.052,-.04,z+c*.052],v=[x+s*.052,-.04,z-c*.052]
    const green=choose(random,[0x7d983e,0x95ac56,0x66904b,0x608353])
    b.tri(u,v,tip,[0x365534,0x536e39,green])
    b.tri(v,u,tip,[0x536e39,0x365534,green])
    if(i%6===0){
      b.cyl(x,.47*h,z,.014,.021,h,0x697f3e,5,0,0,1,false)
      b.ell(x,h,z,.039,.127,.039,0x955934,5,3)
    }
  }
}

export function lilies(b,random){
  for(let i=0;i<6;i++){
    const angle=i*2.4,r=Math.sqrt(i)*.27
    const x=Math.cos(angle)*r,z=Math.sin(angle)*r,size=.12+random()*.1
    const tone=choose(random,[0x618f52,0x72954f,0x87a355])
    const at=a=>[x+size*Math.cos(a),.017,z+size*Math.sin(a)]
    for(let j=0;j<8;j++)
      b.tri([x,.024,z],at(angle+TAU*(j+1)/9),at(angle+TAU*j/9),tone)
    if(i%4===0){
      blossom(b,x,.031,z,.127,0xffd5d4,angle)
      b.ell(x,.063,z,.046,.039,.046,0xf7ba4e,6,3)
    }
  }
}

const granite=[0xafa08b,0x948979,0x958779,0xc4b49f,0xab9e8d,0x978c7e]

// Each piece is already clipped around the original pedestrian crossings.
// Place the stone edging just inside the wet outline, so neither the
// coping nor the planted pockets extend into the walkable paths.
export function pondBank({x,z,level,parts,terrace}){
  // A correction to the water datum should translate the same shoreline.
  const b=new Batch(),random=rng(hash(x,z))
  const surface=level+.019
  for(const rings of parts){
    const xs=rings[0].filter((_,i)=>!(i%2)),zs=rings[0].filter((_,i)=>i%2)
    const left=Math.min(...xs),top=Math.min(...zs)
    const width=Math.max(...xs)-left,depth=Math.max(...zs)-top
    water(b,rings,surface,random,[left,top,width,depth,Math.ceil(width*depth/25)])
    for(const ring of rings) for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const x=ring[j],z=ring[j+1],dx=ring[i]-x,dz=ring[i+1]-z
      const length=Math.hypot(dx,dz)
      if(length<.1) continue
      const c=dx/length,s=dz/length
      const inward=inside(x+dx/2-s*.03,z+dz/2+c*.03,rings)?1:-1
      const count=Math.ceil(length/(terrace?1.32:2.24)),span=length/count
      b.in(x,level,z,Math.atan2(s,c),()=>{
        for(let k=0;k<count;k++){
          const d=(k+.5)*span
          const at=offset=>[x+c*d-s*offset*inward,z+s*d+c*offset*inward]
          // Overlap the paving at both mapped crossings. The water mask
          // includes 8 cm of clearance beyond the path on either side.
          const y=terrace?.202:.169
          b.box(d,y/2-.053,inward*.063,span+.012,y+.154,.334,choose(random,granite),S.stone)
          if(terrace)
            b.box(d,y+.025,inward*.097,span-.009,.086,.338,choose(random,granite),S.stone)
          if(span<.74||!inside(...at(.62),rings)) continue
          if(!terrace&&random()<.58){
            b.ell(d,.065,.37*inward,.32+.43*random(),.17+.12*random(),.32,choose(random,granite),6,3,.29)
            if(random()<.41) clump(b,d,.23,.33*inward,.45,.25,.31,0x537742,i*157+k,6,3)
          }
          if(random()<.21&&shoreDistance(...at(.68),rings)>.6)
            b.in(d,surface-level,inward*.68,0,()=>reeds(b,random))
          if(random()<.115&&inside(...at(1.62),rings)&&shoreDistance(...at(1.62),rings)>1)
            b.in(d,surface-level,inward*1.62,0,()=>lilies(b,random))
        }
      })
    }
  }
  return landmarkMesh(b,parts.map(rings=>({rings})),{stones:granite})
}

