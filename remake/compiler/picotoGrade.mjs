import {clamp,mix,nearest,smoothstep} from '../adapters/math.mjs'
import {columns,grade,north,rows,step,west} from '../dist/terrain.js'
import {picotoDeck,picotoPlan,plankHeight} from '../sites/picoto.mjs'

// The MDT includes rough slopes below the timber. Its last sample at the
// apron is a better estimate of the finished summit than the ground at the
// centre of the platform. Neither the planks nor the framing were surveyed.
export function fitPicoto(site,reference,ground,fixed){
  const {line,length}=picotoPlan(site),{rise,halfWidth,halfDepth,run,plankHalf}=picotoDeck
  const first=line[0],toe=line.at(-1)
  const entry=grade(ground,first.x,first.z),summit=grade(reference,toe.x,toe.z)-rise
  const cs=Math.cos(site.angle),sn=Math.sin(site.angle)
  // A vertex can affect a point up to one grid diagonal away. Include all
  // three vertices of a contact triangle before joining the other grades.
  const reach=step*Math.SQRT2,margin=reach+plankHalf,fade=2*step
  const xs=line.map(p=>p.x),zs=line.map(p=>p.z)
  const left=Math.max(0,Math.ceil((Math.min(...xs)-margin-fade-west)/step))
  const right=Math.min(columns-1,Math.floor((Math.max(...xs)+margin+fade-west)/step))
  const top=Math.max(0,Math.ceil((Math.min(...zs)-margin-fade-north)/step))
  const bottom=Math.min(rows-1,Math.floor((Math.max(...zs)+margin+fade-north)/step))
  for(let j=top;j<=bottom;j++) for(let i=left;i<=right;i++){
    const k=j*columns+i,x=west+i*step,z=north+j*step
    if(fixed[k]) continue
    const u=(x-site.x)*cs+(z-site.z)*sn,v=(z-site.z)*cs-(x-site.x)*sn
    const rock=Math.hypot(u,Math.max(-v,v-halfDepth-run,0))
    const deck=Math.max(Math.abs(u)-halfWidth,-v-halfDepth,v-halfDepth-run)
    let y=mix(summit,ground[k],smoothstep(reach,reach+fade,rock))
    if(deck<=reach) y=Math.min(y,summit)
    let distance=Infinity,d=0,radius=0
    for(let n=1;n<line.length;n++){
      const a=line[n-1],b=line[n],p=nearest(x,z,a.x,a.z,b.x,b.z)
      const r=Math.hypot(x-p.x,z-p.z)
      if(r<distance){
        distance=r
        d=mix(a.d,b.d,p.t)
        radius=Math.hypot(p.x-site.x,p.z-site.z)
      }
    }
    // Let the lower spiral take precedence even where its inside edge
    // nearly touches a deck corner. Slope the cut towards the core instead
    // of carving a flat shelf a full grid diagonal beyond the walk. Leave
    // clearance for 135 mm of timber and the interpolation across bends.
    const level=plankHeight(entry,summit,d/length)
    const slope=clamp((summit-level)/Math.max(step,radius-halfDepth),0,.5)
    const cap=Math.max(entry,level-.24+slope*(radius-Math.hypot(u,v)-plankHalf))
    const landing=Math.hypot(x-first.x,z-first.z)<=margin
    const cut=distance<=margin&&y>=cap
    if(landing) y=entry
    else if(cut) y=cap
    ground[k]=y
    if(landing||cut||rock<=reach||deck<=reach&&y===summit) fixed[k]=1
  }
}
