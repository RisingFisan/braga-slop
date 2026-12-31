import {inside,dSegment2,mix,smoothstep,clamp} from '../src/core/math.js'
import {INCLINE,railLocal,railY} from '../src/world/sites/incline.js'
import {localHill} from '../src/world/sites/hills.js'
import {world as city,outdoorHosts} from './dist/world.js'
import {step} from './dist/terrain.js'
import {stairGrade} from './escadaria.mjs'

// A local, compile-time grading pass. The original switched the half-width
// of the platform from 10 m to 41 m in one sample. That leaves a cliff at
// the upper landing and multi-storey basements next to the basilica.
// Fit a continuous slope to the mapped hill, holding the water, masonry,
// and road under the lower staircase at their own surveyed or inferred levels.
const {escadaria:steps,bom}=city
const {lower,upper}=bom.court
const inset=step*Math.SQRT2+.2
const low=179.12
function distance(x,z,{rings,minX,minZ,maxX,maxZ}){
  if(x<minX-inset||x>maxX+inset||z<minZ-inset||z>maxZ+inset) return Infinity
  if(inside(x,z,rings)) return 0
  let d=Infinity
  for(const p of rings) for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
    d=Math.min(d,dSegment2(x,z,p[j],p[j+1],p[i],p[i+1]))
  return Math.sqrt(d)
}

export function sanctuaryGrade(world,beds){
  // Round the patch to the very same lattice used for collision, terrain
  // normals, paths and tree roots. No extra work in the browser or worker.
  const west=steps.x-228,north=steps.z-222,cols=207,rows=153
  const east=west+(cols-1)*step,south=north+(rows-1)*step
  const size=cols*rows,H=new Float64Array(size),target=new Float64Array(size),bias=new Float64Array(size)
  const fixed=new Uint8Array(size)
  // Give the mapped roads a gentler longitudinal and cross slope than the
  // banks above them. The apron extends one interpolation cell either side.
  const limits=new Float64Array(size).fill(.55),street=new Uint8Array(size)
  for(const {road,ax,az,bx,bz} of world.segments.query((west+east)/2,(north+south)/2,cols*step/2)){
    if(road.underground||road.kind>=9) continue
    const pad=road.width/2+step,rate=road.kind<6?.215:.345
    const L=Math.max(0,Math.ceil((Math.min(ax,bx)-pad-west)/step))
    const R=Math.min(cols-1,Math.floor((Math.max(ax,bx)+pad-west)/step))
    const T=Math.max(0,Math.ceil((Math.min(az,bz)-pad-north)/step))
    const B=Math.min(rows-1,Math.floor((Math.max(az,bz)+pad-north)/step))
    for(let i=L;i<=R;i++) for(let j=T;j<=B;j++){
      const d=dSegment2(west+step*i,north+step*j,ax,az,bx,bz)
      if(road.name==='Estrada de Bom Jesus'&&road.kind<=2&&d<(pad+1.35)**2)
        street[i+j*cols]=1
      if(d<pad*pad)
        limits[i+j*cols]=Math.min(limits[i+j*cols],rate)
    }
  }
  const buildings=world.allBuildings.filter(b=>b.x>=west+30&&b.x<east-30&&b.z>=north+30&&b.z<south-30&&!outdoorHosts.has(b.id))
  const terraces=buildings.map(b=>{
    // Follow the downhill frontage rather than the height of the uphill
    // corner. The two houses flanking the upper court share its datum.
    const {u,v}=localHill(b.x,b.z)
    const ring=b.rings[0],ys=[]
    for(let i=0;i<ring.length;i+=2) ys.push(world.rawHeight(ring[i],ring[i+1]))
    const y=b.id===bom.building||b.id===737049056?upper:
      v>85&&v<170&&u>40&&u<95?upper+Math.max(0,(u-50)*.135):
      v>50&&v<104&&Math.abs(u)<65?lower:
      v>175&&v<205&&u< -65?upper+4.5:
      v>35&&v<62&&u>76&&u<146?207.55+(u-76)*.076:
      mix(Math.min(...ys),Math.max(...ys),.43)
    return {b,y}
  })
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){
    const k=j*cols+i,x=west+step*i,z=north+step*j
    const {u,v}=localHill(x,z),a=Math.abs(u),w=v+27.1+.51*u
    const old=world.height(x,z)
    const fix=y=>{H[k]=y;fixed[k]=1}
    const edge=step*Math.min(i,j,cols-i-1,rows-j-1)
    if(edge<=3){fix(old);continue}
    const pond=beds.find(({area})=>distance(x,z,area)<=inset)
    if(pond){fix(pond.level);continue}
    // Only the bend by the chapel passes under the stairs. The same road
    // returns through this cross-slope range nearly 400 m farther uphill.
    // w follows the crossing axis, allowing for the bend at the north end.
    if((street[k]&&u>=-74&&u<=45&&Math.abs(w)<24)||(a<=14&&Math.abs(w)<7.8)){
      // The short eastern hairpin shares the first road's crossfall at
      // the junction. Hold the full paved width through both grid diagonals.
      fix(166.18+.055*u+.17*Math.max(0,-10-u)-.04*Math.max(0,u-24))
      continue
    }
    // The rail formation has its own constant grade, except at the ends
    // and above the cutting where the truss spans the road independently.
    const rail=railLocal(x,z),s=rail.u,t=Math.abs(rail.v)
    if(s>=-14&&s<2.8&&t<=14){fix(INCLINE.base);continue}
    if(s>=INCLINE.length-.49&&s<=INCLINE.length+8.8&&t<7.1){
      fix(railY(INCLINE.length));continue
    }
    if(s>=0&&s<INCLINE.length&&t<6.88&&(s<153||s>199)){
      fix(railY(s)-.113)
      continue
    }
    if(Math.hypot(u,v+59.72)<=14.94||a<=18&&v>=-61&&v<=-50){
      fix(steps.approach.square-.132)
      continue
    }
    if(a<13&&v>=0&&v<74){
      fix(stairGrade(steps,x,z,low-.12+(clamp(v,0,37.5)+clamp(v-51.5,0,22.5))*.56))
      continue
    }
    // At Terreiro das Chagas the tall masonry carries the paving.
    // Let the soil descend under it before the bank meets the road.
    if(a<=10&&v>=-3.5&&v<0){fix(low-.12);continue}
    if(a<13&&v>=74&&v<78){fix(stairGrade(steps,x,z,212.52));continue}
    if(a<=18.7&&v>=78&&v<104){fix(lower-.15);continue}
    if(a<=38&&v>=106&&v<162||a<=40&&v>=160&&v<191){fix(upper);continue}
    if(a>28&&a<55&&v>84&&v<=111||u>28&&u<65&&v>82&&v<161){fix(upper);continue}
    // The Longuinhos terrace sits on a retaining wall. Extending its
    // level to the *ground* left a sharp rock mound beside the Elevador.
    if(u< -14&&u> -32&&v>=77&&v<=86){fix(lower-.18);continue}
    const fade=smoothstep(3,30,edge)
    let weight=.002,aim=world.rawHeight(x,z)
    // Keep the road cutting and established hillside outside the terraces.
    if(v< -38||a>80||v>205) aim=old
    if(a<=14&&v< -12&&v> -20) aim=Math.min(aim,low-1+(v+12)*.53)
    if(a<10&&v<=-34&&v>=-50) aim=steps.approach.square-.13
    if(v<0&&a<27&&Math.abs(w)<7.6){
      aim=166.18+.055*u
      weight=.9
    }
    for(const {b,y} of terraces){
      const d=distance(x,z,b)
      if(d>inset) continue
      aim=y
      weight=d<1?2:.38
      break
    }
    const y=mix(old,aim,fade)
    H[k]=target[k]=y
    bias[k]=weight+4*(1-fade)
  }
  // Screened harmonic interpolation. The original samples are soft
  // constraints between terraces, so tall neighbouring banks can blend
  // over several cells without spreading the edits across the whole city.
  for(let n=0;n<175;n++) for(let j=1;j<rows-1;j++) for(let k=j*cols+1;k<(j+1)*cols-1;k++){
    if(fixed[k]) continue
    const avg=(H[k-1]+H[k+1]+H[k-cols]+H[k+cols])*.25
    H[k]=(avg+bias[k]*target[k])/(1+bias[k])
  }
  // Bound the change between neighbouring vertices after pinning the
  // level areas. Stiffer building pads move less than the adjoining soil.
  const share=Float64Array.from(bias,(w,k)=>fixed[k]?0:1/(1+8*w))
  function limit(a,b,slope){
    const dh=H[b]-H[a]
    if(Math.abs(dh)<=slope) return
    const sum=share[a]+share[b]
    if(!sum) return
    const adjust=(dh-Math.sign(dh)*slope)/sum
    H[a]+=share[a]*adjust
    H[b]-=share[b]*adjust
  }
  for(let pass=0;pass<110;pass++){
    for(let j=1;j<rows-1;j++) for(let k=j*cols+1;k<(j+1)*cols-1;k++){
      const run=limits[k]
      limit(k,k-1,step*Math.max(run,limits[k-1]))
      limit(k,k-cols,step*Math.max(run,limits[k-cols]))
      limit(k,k-cols-1,step*Math.SQRT2*Math.max(run,limits[k-cols-1]))
      limit(k,k-cols+1,step*Math.SQRT2*Math.max(run,limits[k-cols+1]))
    }
  }
  for(let k=0;k<size;k++){
    const {u,v}=localHill(west+k%cols*step,north+Math.floor(k/cols)*step)
    if(Math.abs(u)<7.9&&v< -10&&v>=-23)
      H[k]=Math.min(H[k],steps.approach.bridge-.22+clamp(v+25.46,0,11.81)*.582)
    if(Math.abs(u)<7&&v< -37&&v> -48)
      H[k]=Math.min(H[k],steps.approach.square-.12+clamp(v+48,0,10)*.22)
    const rail=railLocal(west+k%cols*step,north+Math.floor(k/cols)*step)
    if(rail.u>145&&rail.u<208&&Math.abs(rail.v)<17){
      // The plate girder and wing walls carry the rails over the cut.
      // Follow the skew of the road instead of pulling individual terrain
      // vertices straight up to the track at either end of the bridge.
      const shoulder=rail.u-171.62+(rail.v<0?.45:.74)*rail.v
      const level=166.18+.055*u+.17*Math.max(0,-10-u)
      const ramp=level+Math.max(0,shoulder-5.8)*1.12+Math.max(0,-shoulder-6.1)*.33
      const edge=smoothstep(8.1,17,Math.abs(rail.v))
      const cut=mix(Math.min(ramp,railY(rail.u)-.113),H[k],edge)
      H[k]=Math.min(H[k],cut)
    }
    if(v>50&&v<112&&Math.abs(u)<67){
      const x=west+k%cols*step-bom.x,z=north+Math.floor(k/cols)*step-bom.z
      const c=Math.cos(bom.angle),s=Math.sin(bom.angle)
      const a=Math.abs(x*c+z*s),t=z*c-x*s
      // The arcade carries a level lookout. Let the underlying hillside
      // meet the chapel path, then fall away below its outer walls.
      if(u< -36&&a<56&&t>=27&&t<=40) H[k]=Math.min(H[k],upper)
      // Recess the earth under both marble flights. The continuous crown
      // remains under the eight statues and the whole basilica footprint.
      if(a<20.4&&t>22&&t<52.6) H[k]=Math.min(H[k],lower-.173)
      if(a<8&&t>48.3&&t<53.1) H[k]=Math.min(H[k],lower-.57)
      if(a>=15&&a<=32&&t>=26.2&&t<44){
        const ramp=lower-.23+clamp((a-19)/10.7,0,1)*(upper-lower+.23)
        H[k]=Math.min(H[k],ramp)
      }
      if(u< -12&&u> -25&&t>=38&&t<63) H[k]=Math.min(H[k],lower-.195)
      if(u< -21&&u> -27&&t>=42&&t<54&&rail.v>3.1)
        H[k]=Math.min(H[k],lower-.25)
      if(a>=30&&t>=19.1&&t<=41.6) H[k]=upper
      // The gardens carry their own retaining walls, including the
      // second, lower shelf on the wooded side. Let the natural slope
      // continue underneath them instead of meeting the lip at a point.
      if(u< -12&&u> -26&&t>=47&&t<=72&&rail.v>=3.8)
        H[k]=Math.min(H[k],lower-.28-Math.max(0,t-50)*.446)
      if(u>13&&a<41&&t>=38.3&&t<68){
        const face=lower+.47-Math.max(0,t-48)*.411
        const ramp=face+smoothstep(34,41,a)*(upper-face)
        H[k]=Math.min(H[k],ramp)
      }
      // Recess the ledge beneath the station approach through the entire
      // width of the stair, including the uphill vertex of each grid cell.
      if(u< -23&&a<39&&t>=38.3&&t<=50.8){
        const ceiling=railY(INCLINE.length)-.078
        if(a>=33&&a<=38.8) H[k]=Math.min(H[k],ceiling+4.29*clamp((44.1-t)/8,0,1))
        else H[k]=Math.min(H[k],ceiling)
      }
    }
  }
  return (x,z)=>{
    if(x<west||x>east||z<north||z>south) return
    const a=(x-west)/step,b=(z-north)/step,i=Math.min(cols-2,Math.floor(a)),j=Math.min(rows-2,Math.floor(b))
    const k=i+j*cols,t=a-i,s=b-j
    const h=H[k]*(1-Math.max(s,t))+H[k+cols+1]*Math.min(s,t)+
      (t>s?H[k+1]*(t-s):H[k+cols]*(s-t))
    return stairGrade(steps,x,z,h)
  }
}
