import {world} from './world.js'
import type {Road,Point} from './terrain.js'

export type Deck={
  profile:[number,number][];start?:number;end?:number;verge?:number
  capStart?:boolean;capEnd?:boolean;covered?:boolean;retaining?:number
  walk?:Face[];rim?:[Vertex,Vertex,number][]
}
type Span=Pick<Road,'x'|'z'|'u'|'v'|'width'|'deck'>
type Vertex=[number,number,number]
type Area={left:number;top:number;right:number;bottom:number}
type Face=[Vertex,Vertex,Vertex]
type Section=[Vertex,Vertex,Vertex]

// Use a common cross-section at each knot, including mitred bends across
// source ways. Keep a centre vertex so a bend cannot move a measured level.
function sections(r:Span,extra:number){
  const {profile,start=0,end=0}=r.deck!,a=profile[0]![0],b=profile.at(-1)![0]
  const len=Math.hypot(r.u-r.x,r.v-r.z),dx=(r.u-r.x)/len,dz=(r.v-r.z)/len
  const radius=r.width/2+extra
  return profile.map(([s,y]):Section=>{
    const k=start+(end-start)*(s-a)/(b-a)
    const at=(d:number):Vertex=>[r.x+dx*(s+d*k)-dz*d,y,r.z+dz*(s+d*k)+dx*d]
    return [at(-radius),at(0),at(radius)]
  })
}

const surfaces=new WeakMap<Span,Face[]>()
function faces(road:Span,extra=0){
  if(road.deck!.covered) return []
  if(!extra&&surfaces.has(road)) return surfaces.get(road)!
  const rows=sections(road,extra),triangles:Face[]=[]
  for(let i=1;i<rows.length;i++){
    const a=rows[i-1]!,b=rows[i]!
    for(let k=0;k<2;k++)
      triangles.push([a[k]!,a[k+1]!,b[k+1]!],[a[k]!,b[k+1]!,b[k]!])
  }
  const radius=road.width/2+extra
  for(const [x,y,z] of caps(road,rows)){
    const at=(i:number):Vertex=>[x+radius*Math.cos(i*Math.PI/12),y,z+radius*Math.sin(i*Math.PI/12)]
    for(let i=0;i<24;i++) triangles.push([[x,y,z],at(i+1),at(i)])
  }
  if(!extra) surfaces.set(road,triangles)
  return triangles
}

function caps(road:Span,rows:Section[]){
  const out:Vertex[]=[]
  if(road.deck!.capStart) out.push(rows[0]![1])
  if(road.deck!.capEnd) out.push(rows.at(-1)![1])
  return out
}
function surfaceHeight(triangles:Face[],x:number,z:number){
  for(const [a,b,c] of triangles){
    const ax=x-a[0],az=z-a[2],bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2]
    const det=bx*cz-bz*cx
    if(!det) continue
    const s=(ax*cz-az*cx)/det,t=(az*bx-ax*bz)/det
    if(s>=-1e-6&&t>=-1e-6&&s+t<=1.000001) return a[1]+s*(b[1]-a[1])+t*(c[1]-a[1])
  }
}
export function deckHeight(road:Span,x:number,z:number){
  if(!road.deck) return
  const pad=road.deck.walk?12:road.width*1.5
  if(x<Math.min(road.x,road.u)-pad||x>Math.max(road.x,road.u)+pad||
    z<Math.min(road.z,road.v)-pad||z>Math.max(road.z,road.v)+pad) return
  return surfaceHeight(faces(road),x,z)??(road.deck.walk?surfaceHeight(road.deck.walk,x,z):undefined)
}

export function bridgeFloor(roads:readonly Road[],x:number,z:number,near?:number,source?:number,drive=false){
  let best:number|undefined
  let shared=false
  for(const r of roads){
    if(!r.deck||drive&&r.kind>=6||source!==undefined&&r.id!==source) continue
    if(r.deck.covered){shared=true;continue}
    const y=deckHeight(r,x,z)
    if(y===undefined) continue
    if(best===undefined||(near===undefined?y>best:Math.abs(near-y)<Math.abs(near-best))) best=y
  }
  // An offset footway retains its source identity for routed walkers,
  // even though its triangles are now part of the neighbouring bridge.
  if(best===undefined&&shared&&source!==undefined)
    for(const r of roads) if(r.deck?.walk){
      const y=deckHeight(r,x,z)
      if(y!==undefined) return y
    }
  return best
}

// Only continue onto a different level at an actual approach. A camera
// spawn without a previous floor uses the topmost visible surface.
export function onBridge(y:number|undefined,ground:number,previous?:number){
  if(y===undefined) return
  if(previous===undefined||Math.abs(y-previous)<=.55||Math.abs(y-ground)<=.16) return y
}

function cut(poly:Vertex[],axis:0|2,limit:number,sign:number){
  const out:Vertex[]=[]
  if(!poly.length) return out
  let a=poly.at(-1)!,da=(a[axis]-limit)*sign
  for(const b of poly){
    const db=(b[axis]-limit)*sign
    if(da*db<0){
      const t=da/(da-db)
      const p:Vertex=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])]
      p[axis]=limit
      out.push(p)
    }
    if(db>=0) out.push(b)
    a=b;da=db
  }
  return out
}
function cropped(p:Vertex[],area:Area){
  return cut(cut(cut(cut(p,0,area.left,1),0,area.right,-1),2,area.top,1),2,area.bottom,-1)
}

// The same triangles provide the walking surface and the visible pavement.
export function deckSurface(r:Span,area:Area,extra=0,pavement=false){
  const out:number[]=[]
  for(const tri of pavement?r.deck!.walk??[]:faces(r,extra)){
    const p=cropped(tri,area)
    for(let i=2;i<p.length;i++) out.push(...p[0]!,...p[i-1]!,...p[i]!)
  }
  return out
}

// A partially raised way keeps its original identity and end caps. Trim
// the ground copy at both abutments so paint cannot reappear below it.
export function atGrade(r:Span,polys:Point[][],clip:(p:Point[],distance:(x:number,z:number)=>number)=>Point[]){
  if(!r.deck) return polys
  const {profile}=r.deck,from=profile[0]![0],to=profile.at(-1)![0]
  const dx=r.u-r.x,dz=r.v-r.z,len=Math.hypot(dx,dz)
  const s=(x:number,z:number)=>((x-r.x)*dx+(z-r.z)*dz)/len
  const result:Point[][]=[]
  for(const p of polys){
    if(from>.001) result.push(clip(p,(x,z)=>from-s(x,z)))
    if(to<len-.001) result.push(clip(p,(x,z)=>s(x,z)-to))
  }
  return result.filter(p=>p.length>2)
}

// The point cloud measures running surfaces. Slab depth, fascia and
// bearing colour are inferred. Do not create two-dimensional collision
// walls across the routes passing underneath.
export function bridgeShell(roads:Road[],area:Area){
  const positions:number[]=[],colors:number[]=[],indices:number[]=[]
  function face(poly:Vertex[],shade:number){
    const p=cropped(poly,area),start=positions.length/3
    if(p.length<3) return
    for(const v of p){
      positions.push(...v)
      colors.push(shade,shade*.973,shade*.91)
    }
    for(let i=2;i<p.length;i++) indices.push(start,start+i-1,start+i)
  }
  for(const r of roads) if(r.deck&&!r.deck.covered){
    const extra=r.deck.verge?0:r.kind<6?.24:0,depth=r.deck.retaining??(r.kind<6?.67:.25)
    const down=([x,y,z]:Vertex):Vertex=>[x,y-depth,z]
    for(const [a,b,c] of faces(r,extra)) face([down(c),down(b),down(a)],.205)
    const rows=sections(r,extra)
    const lift=([x,y,z]:Vertex,d:number):Vertex=>[x,y+d,z]
    for(const [a,b,c] of r.deck.walk??[]) face([lift(c,-depth-.156),lift(b,-depth-.156),lift(a,-depth-.156)],.205)
    for(const [a,b,barrier] of r.deck.rim??[]){
      const edge=(u:Vertex,v:Vertex,lo:number,hi:number,tint:number)=>{
        const quad=[lift(u,lo),lift(v,lo),lift(v,hi),lift(u,hi)]
        face(quad,tint)
        face(quad.reverse(),tint)
      }
      edge(a,b,-depth-.156,barrier?.21:0,.36)
      if(!barrier) continue
      // Only the outside of the joined pavement has a parapet. Leave
      // the entrances to the adjoining streets and crossings open.
      for(const h of [.57,1.05]) edge(a,b,h,h+.055,.092)
      const length=Math.hypot(a[0]-b[0],a[2]-b[2])
      const at=(t:number):Vertex=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
      const n=Math.ceil(length/1.65)
      for(let j=0;j<n;j++) edge(at(j/n),at(Math.min(1,j/n+.052/length)),.2,1.07,.09)
    }
    // On Avenida Robert Smith only the outer edges of the two footways
    // are enclosed. Follow the deck knots and clip each bay to its cell.
    // Keep the road underneath open. The walking floor already stops at
    // the drop along the exposed edge of the deck.
    const {north,south}=world.smithParapets
    if(r.way===north||r.way===south){
      const outer=(r.way===north)===(r.u>r.x)?0:2
      for(let i=1;i<rows.length;i++){
        const a=rows[i-1]![outer],b=rows[i]![outer]
        const length=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.ceil(length/2.5)
        const at=(t:number):Vertex=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
        const strip=(u:Vertex,v:Vertex,lo:number,hi:number,tint:number)=>{
          const quad=[lift(u,lo),lift(v,lo),lift(v,hi),lift(u,hi)]
          face(quad,tint)
          face(quad.reverse(),tint)
        }
        strip(a,b,0,.13,.39)
        strip(a,b,1.02,1.105,.73)
        strip(a,b,.13,.2,.62)
        for(let j=0;j<n;j++){
          strip(at(j/n),at((j+.05)/n),.2,1.02,.68)
          strip(at((j+.05)/n),at((j+1)/n),.2,1.02,.49)
        }
      }
    }
    function side(a:Vertex,b:Vertex){
      face([a,down(a),down(b),b],.39)
    }
    for(const [x,y,z] of caps(r,rows)){
      const radius=r.width/2+extra
      const at=(i:number):Vertex=>[x+radius*Math.cos(i*Math.PI/12),y,z+radius*Math.sin(i*Math.PI/12)]
      for(let i=0;i<24;i++) side(at(i+1),at(i))
    }
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1]!,b=rows[i]!
      side(a[2],b[2])
      side(b[0],a[0])
    }
    if(r.deck.start===undefined) side(rows[0]![0],rows[0]![2])
    if(r.deck.end===undefined) side(rows.at(-1)![2],rows.at(-1)![0])
  }
  return {positions,colors,indices,blocks:[]}
}
