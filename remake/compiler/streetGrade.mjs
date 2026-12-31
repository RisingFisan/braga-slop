import {clamp,mix,smoothstep} from '../adapters/math.mjs'
import {columns,rows,west,north,step,grade} from '../dist/terrain.js'
import {landmarkPath} from './sidewalk-plan.mjs'

// Work on the whole district, before cell clipping. In a cutting the DTM
// at the edge of a road may already be on the bank several metres above it.
// Project the centre profile across the width of the mapped carriageway.
// At junctions accumulate observations, never let the last segment win.
export function streetGrade(world,reference,ground,decks){
  const n=ground.length,kind=new Uint8Array(n),weight=new Float32Array(n)
  const target=new Float32Array(n),blend=new Float32Array(n)
  for(const road of world.roads){
    // Let steps between terraces take their actual rise.
    if(road.underground||road.kind>=9||road.width<=0) continue
    const p=landmarkPath(road),rank=road.kind<6?2:1
    const radius=road.width/2,pad=radius+step*Math.SQRT2
    for(let i=2;i<p.length;i+=2){
      const x=p[i-2],z=p[i-1],u=p[i],v=p[i+1],dx=u-x,dz=v-z,len2=dx*dx+dz*dz
      const profile=decks?.get(road.index)?.get(i)?.profile
      if(!len2||profile&&profile[0][0]<.001&&profile.at(-1)[0]>=Math.sqrt(len2)-.001) continue
      const l=Math.max(0,Math.ceil((Math.min(x,u)-pad-west)/step))
      const r=Math.min(columns-1,Math.floor((Math.max(x,u)+pad-west)/step))
      const t=Math.max(0,Math.ceil((Math.min(z,v)-pad-north)/step))
      const b=Math.min(rows-1,Math.floor((Math.max(z,v)+pad-north)/step))
      for(let j=t;j<=b;j++) for(let a=l;a<=r;a++){
        const k=j*columns+a
        if(kind[k]>rank) continue
        const px=west+a*step-x,pz=north+j*step-z,f=clamp((px*dx+pz*dz)/len2,0,1)
        if(profile&&f*Math.sqrt(len2)>=profile[0][0]&&f*Math.sqrt(len2)<=profile.at(-1)[0]) continue
        const d2=(px-f*dx)**2+(pz-f*dz)**2
        if(d2>=pad*pad) continue
        if(kind[k]<rank){
          kind[k]=rank
          weight[k]=target[k]=blend[k]=0
        }
        const w=1/(1+d2/(radius*radius+1))**2
        target[k]+=w*grade(reference,x+dx*f,z+dz*f)
        weight[k]+=w
        blend[k]=Math.max(blend[k],1-smoothstep(radius+1,pad,Math.sqrt(d2)))
      }
    }
  }
  // Diffuse along the paved network. The field is screened by the measured
  // profile, and footpaths can approach a street without tilting the street.
  const y=new Float32Array(n),active=new Int32Array(n)
  let count=0
  for(let k=0;k<n;k++) if(weight[k]){
    y[k]=target[k]/=weight[k]
    if(k>=columns&&k<n-columns&&k%columns&&k%columns!==columns-1) active[count++]=k
  }
  for(let pass=0;pass<12;pass++) for(let i=0;i<count;i++){
    const k=active[pass%2?count-i-1:i],rank=kind[k]
    let sum=target[k]*.13,w=.13
    if(kind[k-1]>=rank){sum+=y[k-1];w++}
    if(kind[k+1]>=rank){sum+=y[k+1];w++}
    if(kind[k-columns]>=rank){sum+=y[k-columns];w++}
    if(kind[k+columns]>=rank){sum+=y[k+columns];w++}
    y[k]=sum/w
  }
  for(let k=0;k<n;k++) if(kind[k]) ground[k]+=blend[k]*(y[k]-ground[k])
  return kind
}

// A surveyed profile follows the distance along a source line. A new
// snapshot may reorder the ways or reverse the digitisation direction.
export function sourcePath(world,{from,to,kind,way,location,profile}){
  const joins=(p,[x,z],[u,v])=>p[0]===x&&p[1]===z&&p.at(-2)===u&&p.at(-1)===v
  const hits=world.roads.filter(r=>r.kind===kind&&(way===undefined||(r.meta?.[0]??0)===way)&&
    (joins(r.p,from,to)||joins(r.p,to,from))).filter(({p})=>{
      // The hospital loop and its short chord have the same endpoints.
      let length=0
      for(let i=2;i<p.length;i+=2) length+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1])
      return length+.1>=profile.at(-1)[0]
    })
  if(hits.length!==1) throw Error('Check terrain route '+(location??[way,from,to]))
  const road=hits[0],p=landmarkPath(road)
  if(joins(road.p,from,to)) return {road,p}
  const reversed=[]
  for(let i=p.length-2;i>=0;i-=2) reversed.push(p[i],p[i+1])
  return {road,p:reversed}
}

export function profileHeight(points,s){
  let i=1
  while(i<points.length-1&&points[i][0]<s) i++
  const [a,y]=points[i-1],[b,h]=points[i]
  return mix(y,h,clamp((s-a)/(b-a),0,1))
}

// Each vertex takes its level from the closest point on the *whole*
// route. A short bend should never override the next straight section.
export function fitStrip(p,width,profile,ground,fixed,pad=2,fade=5){
  const radius=width/2+pad,reach=radius+fade,nearest=new Map()
  let distance=0
  for(let i=2;i<p.length;i+=2){
    const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,len=Math.hypot(dx,dz)
    if(!len) continue
    const from=Math.max(0,profile[0][0]-distance),to=Math.min(len,profile.at(-1)[0]-distance)
    const start=distance
    distance+=len
    if(to<from) continue
    const l=Math.max(0,Math.ceil((Math.min(x,p[i])-reach-west)/step))
    const r=Math.min(columns-1,(Math.max(x,p[i])+reach-west)/step)
    const t=Math.max(0,Math.ceil((Math.min(z,p[i+1])-reach-north)/step))
    const b=Math.min(rows-1,(Math.max(z,p[i+1])+reach-north)/step)
    for(let j=t;j<=b;j++) for(let a=l;a<=r;a++){
      const k=j*columns+a
      if(fixed[k]) continue
      const px=west+a*step-x,pz=north+j*step-z,f=clamp((px*dx+pz*dz)/len,from,to)
      const d=Math.hypot(px-f*dx/len,pz-f*dz/len)
      if(d<reach&&d<(nearest.get(k)?.d??Infinity)) nearest.set(k,{d,s:start+f})
    }
  }
  if(profile.at(-1)[0]>distance+.1) throw Error('Terrain profile past end of '+p.slice(0,2))
  for(const [k,{d,s}] of nearest){
    ground[k]=mix(profileHeight(profile,s),ground[k],smoothstep(radius,reach,d))
    if(d<=radius) fixed[k]=1
  }
}

// Constrain the height difference at opposite edges of the asphalt.
// Merely capping X and Z differences still allows the road to tilt down
// a hillside. Each constraint uses the same two triangles as grade().
export function fitCamber(world,ground,fixed,decks){
  const stride=14
  let constraints=new Float32Array(stride*65536),count=0
  function side(k,x,z,sign){
    const u=(x-west)/step,v=(z-north)/step,i=Math.floor(u),j=Math.floor(v)
    if(i<0||i>=columns-1||j<0||j>=rows-1) return false
    const a=u-i,b=v-j,n=i+j*columns
    constraints[k]=n
    constraints[k+1]=sign*(1-Math.max(a,b))
    constraints[k+2]=n+columns+1
    constraints[k+3]=sign*Math.min(a,b)
    constraints[k+4]=n+(a>b?1:columns)
    constraints[k+5]=sign*Math.abs(a-b)
    return true
  }
  for(const road of world.roads){
    if(road.underground||road.kind>=6||road.width<=0) continue
    const p=landmarkPath(road)
    for(let i=2;i<p.length;i+=2){
      const x=p[i-2],z=p[i-1],dx=p[i]-x,dz=p[i+1]-z,len=Math.hypot(dx,dz)
      const nx=-dz*road.width/(2*len),nz=dx*road.width/(2*len),samples=Math.ceil(len/2)
      const profile=decks?.get(road.index)?.get(i)?.profile
      for(let j=0;j<samples;j++){
        const t=(j+.5)/samples,a=x+dx*t,b=z+dz*t
        if(profile&&t*len>=profile[0][0]&&t*len<=profile.at(-1)[0]) continue
        if(count===constraints.length){
          const next=new Float32Array(count*2)
          next.set(constraints)
          constraints=next
        }
        if(!side(count,a+nx,b+nz,1)||!side(count+6,a-nx,b-nz,-1)) continue
        let diff=0,norm=0
        for(let l=count;l<count+12;l+=2){
          const n=constraints[l],w=constraints[l+1]
          diff+=w*ground[n]
          if(!fixed[n]) norm+=w*w
        }
        // A little camber is normal. Allow more on access tracks.
        const allowed=road.width*(road.kind===5?.08:.035)
        if(norm<.2||Math.abs(diff)<allowed*.8) continue
        constraints[count+12]=allowed
        constraints[count+13]=.34/norm
        count+=stride
      }
    }
  }
  for(let pass=0;pass<8;pass++) for(let i=0;i<count;i+=stride){
    const k=pass%2?count-i-stride:i,limit=constraints[k+12]
    let d=0
    for(let j=k;j<k+12;j+=2) d+=constraints[j+1]*ground[constraints[j]]
    if(Math.abs(d)<limit) continue
    const shift=(d-Math.sign(d)*limit)*constraints[k+13]
    for(let j=k;j<k+12;j+=2){
      const n=constraints[j]
      if(!fixed[n]) ground[n]-=shift*constraints[j+1]
    }
  }
}

// Restrict the added slopes, not the measured cliff faces. Loose soil moves
// farther than a street and the fixed supports of decks and stairs stay put.
export function joinGrades(ground,reference,kind,fixed){
  const n=ground.length,flex=new Float32Array(n)
  for(let k=0;k<n;k++) if(!fixed[k]) flex[k]=kind[k]===2?.1:kind[k]?.4:1
  const next=new Int32Array(n),pending=new Uint8Array(n)
  let count=0
  function mark(k){
    if(!pending[k]){pending[k]=1;next[count++]=k}
  }
  function pair(a,b,length){
    const diff=ground[b]-ground[a],rank=Math.min(kind[a],kind[b])
    let cap=length*(rank===2?.137:rank?.32:.65)
    if(Math.abs(diff)<=cap+.0005) return
    if(!rank) cap=Math.max(cap,Math.sign(diff)*(reference[b]-reference[a]))
    const sum=flex[a]+flex[b]
    if(!sum||Math.abs(diff)<=cap+.0005) return
    const move=(diff-Math.sign(diff)*cap)/sum
    if(flex[a]){ground[a]+=move*flex[a];mark(a)}
    if(flex[b]){ground[b]-=move*flex[b];mark(b)}
  }
  const diagonal=step*Math.SQRT2
  function neighbours(k,both){
    const left=k%columns>0,right=k%columns<columns-1
    if(left) pair(k,k-1,step)
    if(k>=columns){
      pair(k,k-columns,step)
      if(left) pair(k,k-columns-1,diagonal)
      if(right) pair(k,k-columns+1,diagonal)
    }
    if(!both) return
    if(right) pair(k,k+1,step)
    if(k<n-columns){
      pair(k,k+columns,step)
      if(left) pair(k,k+columns-1,diagonal)
      if(right) pair(k,k+columns+1,diagonal)
    }
  }
  for(let k=0;k<n;k++) neighbours(k,false)
  // Revisit only edges whose endpoints actually moved.
  const queue=new Int32Array(count||1)
  for(let pass=0;pass<80&&count;pass++){
    const work=count<=queue.length?queue:next.slice(0,count)
    const length=count
    if(work===queue) work.set(next.subarray(0,count))
    for(let i=0;i<length;i++) pending[work[i]]=0
    count=0
    for(let i=0;i<length;i++) neighbours(work[i],true)
  }
}
