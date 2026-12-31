import {ShapeUtils,Vector2} from 'three'
import type {Architecture} from './architecture.js'
import {at,hips,split,type Plane} from './roofPlanes.js'

// Keep the remake's inferred proportions at both levels of detail.
const hipInset=(width:number,length:number)=>Math.min(.48,width*.45/length)
const hipRise=(width:number)=>Math.min(3,width*.24)

// The common four-wall case only needs two hips and two roof planes.
export function ridge(loop:Vector2[]) {
  if(loop.length!==4) return
  const edges=loop.map((p,i)=>loop[(i+1)%4]!.clone().sub(p))
  const turns=edges.map((e,i)=>e.cross(edges[(i+1)%4]!))
  if(!turns.every(t=>t>0)&&!turns.every(t=>t<0)) return
  const start=edges[0]!.length()+edges[2]!.length()<edges[1]!.length()+edges[3]!.length()?0:1
  const corners=loop.map((_,i)=>loop[(start+i)%4]!)
  const [a,b,c,d]=corners as [Vector2,Vector2,Vector2,Vector2]
  const width=(a.distanceTo(b)+c.distanceTo(d))/2
  const near=a.clone().lerp(b,.5), far=c.clone().lerp(d,.5)
  const inset=hipInset(width,near.distanceTo(far))
  return {a,b,c,d,left:near.clone().lerp(far,inset),right:far.lerp(near,inset),rise:hipRise(width)}
}

type Point=[number,number,number]
type Face=(tint:number,a:Point,b:Point,c:Point,d?:Point)=>void
type Source=Pick<Architecture,'roofFinish'>&{
  id:number;height:number;roof:boolean;tint?:number
  exterior?:{shape?:string;roof?:number}
}
const tile=[0xc46b49,0xd58459,0xb65a42,0xd78d67]
const terrace=0xc4b9a2
const level=(c:number):Plane=>({x:0,z:0,c})
const vertex=(p:Vector2,h:number):Point=>[p.x,h,p.y]

function hipFaces(face:Face,color:number,a:Point,b:Point,c:Point,d:Point,left:Point,right:Point){
  face(color,a,b,left)
  face(color,b,c,right,left)
  face(color,c,d,right)
  face(color,d,a,left,right)
}

// skyline.mjs packs four clockwise X,Z corners, absolute eaves, base,
// pitch flag and an optional landmark ID. Keep the four faces independent
// for sharp normals. This path needs neither triangulation nor Vector2s.
export function farRoof(block:readonly number[],face:Face,tint?:number){
  const h=block[8]!,pitched=!!block[10]
  const color=tint??(pitched?0xb96c51:0xc2b6a1)
  const a:Point=[block[0]!,h,block[1]!],b:Point=[block[2]!,h,block[3]!]
  const c:Point=[block[4]!,h,block[5]!],d:Point=[block[6]!,h,block[7]!]
  if(!pitched){
    face(color,a,b,c,d)
    return
  }
  const ab=(a[0]-b[0])**2+(a[2]-b[2])**2,bc=(b[0]-c[0])**2+(b[2]-c[2])**2
  const width=Math.sqrt(Math.min(ab,bc))
  const near=ab<=bc?a:c,far=ab<=bc?c:a
  const x=(b[0]+near[0])/2,z=(b[2]+near[2])/2
  const u=(d[0]+far[0])/2,v=(d[2]+far[2])/2
  const inset=hipInset(width,Math.hypot(u-x,v-z)),y=h+hipRise(width)
  const left:Point=[x+(u-x)*inset,y,z+(v-z)*inset],right:Point=[u+(x-u)*inset,y,v+(z-v)*inset]
  if(ab<=bc) hipFaces(face,color,a,b,c,d,left,right)
  else hipFaces(face,color,b,c,d,a,left,right)
}

// The snapshot's roof flag is a fallback. It also reads false for a mapped
// skillion, which has a single slope. A colour is not evidence of a pitch.
function treatment(source:Source,outer:Vector2[]){
  const {roofFinish:finish,exterior}=source
  const shape=finish==='Flat terrace'||source.height<=0?'flat':
    exterior?.shape||(finish||source.roof?'hipped':'flat')
  if(finish) return {shape,color:finish==='Red tile'?0xc46b49:finish==='Weathered tile'?0xa7553e:terrace}
  if(exterior?.roof) return {shape,color:exterior.roof}
  if(shape==='flat'||shape==='skillion'||shape==='dome'||shape==='round') return {shape,color:terrace}
  // An ID-less infill has a stable footprint even if the snapshot is repacked.
  let seed=source.id
  if(!seed){
    for(const p of outer) seed+=Math.imul(Math.round(p.x*10),31)+Math.round(p.y*10)
  }
  return {shape,color:tile[(seed^(seed>>>7))&3]!}
}

// The same winding is used for upward roof normals and outward gable ends.
// Keep the original arrays, vertex order and venue edge indices untouched.
function oriented(loop:Vector2[],outer:boolean){
  const points=loop.filter((p,i)=>!p.equals(loop[(i+1)%loop.length]!))
  return ShapeUtils.isClockWise(points)===outer?points:points.reverse()
}

function triangulate(loops:Vector2[][]){
  const triangles=ShapeUtils.triangulateShape(loops[0]!,loops.slice(1)),points=loops.flat()
  return triangles.map(([a,b,c])=>[points[a!]!,points[c!]!,points[b!]!])
}

// Preserve flat shading at every crease. Tiny clipping slivers can collapse
// at the precision of the worker's Float32Array, especially far from town.
function panel(points:Vector2[],height:(p:Vector2)=>number,color:number,face:Face){
  const a=vertex(points[0]!,height(points[0]!))
  const {fround}=Math
  function upward(b:Point,c:Point){
    return (fround(b[2])-fround(a[2]))*(fround(c[0])-fround(a[0]))>
           (fround(b[0])-fround(a[0]))*(fround(c[2])-fround(a[2]))
  }
  const top=(p:Vector2)=>vertex(p,height(p))
  let b=top(points[1]!)
  for(let i=2;i<points.length;i++){
    const c=top(points[i]!)
    if(upward(b,c)){
      if(i+1<points.length){
        const d=top(points[i+1]!)
        if(upward(c,d)){
          face(color,a,b,c,d)
          b=d
          i++
          continue
        }
      }
      face(color,a,b,c)
    }
    b=c
  }
}

// Infer a cross-section perpendicular to the longest wall. The packed
// survey retains shape and colour but no ridge bearings or roof heights.
function crossSection(loop:Vector2[]){
  let length=0,x=0,z=0
  for(let i=0;i<loop.length;i++){
    const a=loop[i]!,b=loop[(i+1)%loop.length]!,l=a.distanceToSquared(b)
    // Use the same slope direction when equal-length walls swap order.
    let dx=a.y-b.y,dz=b.x-a.x
    if(dx<0||(dx===0&&dz<0)){dx=-dx;dz=-dz}
    if(l>length||(l===length&&(dx>x||(dx===x&&dz>z)))){
      length=l
      x=dx
      z=dz
    }
  }
  let lo=Infinity,hi=-Infinity
  for(const p of loop){
    const v=p.x*x+p.y*z
    lo=Math.min(lo,v)
    hi=Math.max(hi,v)
  }
  const width=hi-lo
  return {axis:{x:x/width,z:z/width,c:-lo/width},rise:hipRise(width/Math.sqrt(length))}
}

// Slice each footprint triangle at the profile breaks, then close only
// the actual perimeter. A gable can cross several wings or a courtyard.
function profileRoof(loops:Vector2[][],shape:string,h:number,color:number,wall:number,face:Face){
  const {axis,rise}=crossSection(loops[0]!)
  const profile=shape==='skillion'?[0,1]:shape==='round'?
    Array.from({length:9},(_,i)=>Math.sqrt(1-(i/4-1)**2)):[0,1,0]
  const count=profile.length-1
  const cells=triangulate(loops)
  for(let i=0;i<count;i++){
    const start=i/count,end=(i+1)/count
    const a=profile[i]!,b=profile[i+1]!
    const height=(p:Vector2)=>h+rise*(a+(b-a)*Math.max(0,Math.min(1,(at(axis,p)-start)*count)))
    for(const cell of cells){
      let part=cell
      if(i>0) part=split(part,axis,level(start))[1]
      if(i<count-1&&part.length) part=split(part,axis,level(end))[0]
      if(part.length) panel(part,height,color,face)
    }
    for(const loop of loops) for(let j=0;j<loop.length;j++){
      const p=loop[j]!,q=loop[(j+1)%loop.length]!,s=at(axis,p),t=at(axis,q)
      let l=p,r=q
      if(Math.abs(s-t)<1e-8){
        if(s<start-1e-8||s>end+1e-8||(i>0&&s<=start+1e-8)) continue
      }else{
        const u=(start-s)/(t-s),v=(end-s)/(t-s)
        const left=Math.max(0,Math.min(u,v)),right=Math.min(1,Math.max(u,v))
        if(right-left<1e-8) continue
        if(left>0) l=p.clone().lerp(q,left)
        if(right<1) r=p.clone().lerp(q,right)
      }
      const y=height(l),z=height(r)
      if(y>h+1e-8&&z>h+1e-8) face(wall,vertex(l,h),vertex(r,h),vertex(r,z),vertex(l,y))
      else if(y>h+1e-8) face(wall,vertex(l,h),vertex(r,h),vertex(l,y))
      else if(z>h+1e-8) face(wall,vertex(l,h),vertex(r,h),vertex(r,z))
    }
  }
}

function pyramid(loop:Vector2[],dome:boolean,h:number,color:number,face:Face){
  const centre=new Vector2()
  for(const p of loop) centre.add(p)
  centre.divideScalar(loop.length)
  // A fan is safe only when every edge can see the apex.
  for(let i=0;i<loop.length;i++){
    const p=loop[i]!,q=loop[(i+1)%loop.length]!
    if((q.x-p.x)*(centre.y-p.y)>=(q.y-p.y)*(centre.x-p.x)) return false
  }
  const {rise}=crossSection(loop)
  const bands=dome?4:1
  for(let k=0;k<bands;k++){
    const ring=(p:Vector2,i:number)=>{
      const theta=i/bands*Math.PI/2
      return vertex(centre.clone().lerp(p,Math.cos(theta)),h+rise*Math.sin(theta))
    }
    for(let i=0;i<loop.length;i++){
      const p=loop[i]!,q=loop[(i+1)%loop.length]!
      if(k===bands-1) face(color,ring(p,k),ring(q,k),vertex(centre,h+rise))
      else face(color,ring(p,k),ring(q,k),ring(q,k+1),ring(p,k+1))
    }
  }
  return true
}

// Append to the ordinary building batch in local Y coordinates. This has
// no renderer, material, collision, routing or persistent state of its own.
export function bakeRoof(source:Source,rings:Vector2[][],face:Face,wall=source.tint??0xffefcf){
  const loops=rings.map((loop,i)=>oriented(loop,i===0)),outer=loops[0]
  if(!outer||outer.length<3||!ShapeUtils.area(outer)) return
  const {shape,color}=treatment(source,outer),h=source.height
  if(shape==='flat'){
    for(const [a,b,c] of triangulate(loops)) face(color,vertex(a!,h),vertex(b!,h),vertex(c!,h))
    return
  }
  if(shape==='gabled'||shape==='gabled_row'||shape==='skillion'||shape==='round'){
    profileRoof(loops,shape,h,color,wall,face)
    return
  }
  if(loops.length===1){
    if((shape==='pyramidal'||shape==='dome')&&pyramid(outer,shape==='dome',h,color,face)) return
    const hip=ridge(outer)
    if(hip){
      const {a,b,c,d,left,right,rise}=hip
      hipFaces(face,color,vertex(a,h),vertex(b,h),vertex(c,h),vertex(d,h),vertex(left,h+rise),vertex(right,h+rise))
      return
    }
  }
  const {panels,peak}=hips(loops,triangulate(loops))
  const slope=Math.min(.48,3/peak)
  for(const {points,plane} of panels) panel(points,p=>h+slope*Math.max(0,at(plane,p)),color,face)
}
