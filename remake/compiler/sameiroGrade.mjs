import {columns,north,step,west} from '../dist/terrain.js'
import {mix,smoothstep} from '../adapters/math.mjs'
import {local,point,sections} from '../sites/sameiroSteps.mjs'

// Cut the MDT where it measures the upper surface. The road strip has
// already been fitted through the arch. Preserve it and extend the same
// longitudinal fit under the abutments so adjacent triangles stay clear.
export function fitSameiro(world,reference,ground,fixed){
  const first=sections[0],last=sections.at(-1),margin=step*Math.SQRT2
  for(let j=Math.ceil((835-north)/step);north+j*step<=922;j++)
    for(let i=Math.ceil((4318-west)/step);west+i*step<=4596;i++){
      const x=west+i*step,z=north+j*step,k=i+j*columns
      if(fixed[k]) continue
      const [s,t]=local(x,z)
      const u=(x-4406.48778)*.98191365+(z-869.56632)*.18932929
      const v=(z-869.56632)*.98191365-(x-4406.48778)*.18932929
      if(Math.abs(u)<7.2&&Math.abs(v)<15){
        ground[k]=347.893-.038675*v
        fixed[k]=1
        continue
      }
      const section=sections.find(r=>s<=r.b)??last
      const distance=Math.max(first.a-s,s-last.b,0)
      const side=Math.max(section.left-t,t-section.right)
      const d=Math.max(side-margin,distance-margin)
      if(d>=step*2||Math.abs(u)<7.2) continue
      const {a,b,y,h}=section
      // The short foot apron and first flight can share one grid face.
      // Keep that entire face below the apron to avoid cutting a hollow
      // at either end of the bottom riser.
      const top=s<first.b+step?first.h:mix(y,h,Math.max(0,Math.min(1,(s-a)/(b-a))))
      // Outside the portal keep the banks beside the avenue. Extending
      // the full landing elevation here exposes a cliff past each cheek.
      const shoulder=Math.max(d,side+margin)
      const fade=mix(smoothstep(0,2*step,shoulder),smoothstep(0,2*step,d),
        smoothstep(8,18,Math.abs(u)))
      const cut=mix(top-.055,ground[k],fade)
      ground[k]=side<=0&&distance===0?Math.min(top-.055,cut):cut
      if(d<=0) fixed[k]=1
    }

  // At a convex break a 3 m terrain triangle may protrude through the
  // next tread. Test the linear lower envelope at all vertices of its
  // intersection with the NW–SE terrain facets. Every correction only
  // lowers ground, so previously cleared facets stay clear.
  function constrain(x,z,limit){
    const u=(x-west)/step,v=(z-north)/step,i=Math.floor(u),j=Math.floor(v)
    const a=u-i,b=v-j,k=i+j*columns
    const weights=[[k,1-Math.max(a,b)],[k+columns+1,Math.min(a,b)],[k+(a>b?1:columns),Math.abs(a-b)]]
    const excess=weights.reduce((sum,[index,w])=>sum+w*ground[index],-limit)
    if(excess<=0) return
    const norm=weights.reduce((sum,[,w])=>sum+w*w,0)
    for(const [index,w] of weights) if(w>1e-8){
      ground[index]-=excess*w/norm
      fixed[index]=1
    }
  }
  function edge([x,z],y,[u,v],h){
    constrain(x,z,y-.035)
    for(const [from,to] of [[x,u],[z,v],[x-z,u-v]]){
      for(let d=(Math.floor(Math.min(from,to)/step)+1)*step;d<Math.max(from,to);d+=step){
        const f=(d-from)/(to-from)
        constrain(mix(x,u,f),mix(z,v,f),mix(y,h,f)-.035)
      }
    }
  }
  for(const {a,b,y,h,left:l,right:r} of sections){
    const A=point(a,l),B=point(a,r),C=point(b,r),D=point(b,l)
    edge(A,y,B,y)
    edge(B,y,C,h)
    edge(C,h,D,h)
    edge(D,h,A,y)
  }
}

