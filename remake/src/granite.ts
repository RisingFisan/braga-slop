import {DataTexture,RepeatWrapping,LinearFilter,LinearMipmapLinearFilter} from 'three'
import type {Packet} from './buildings.js'
import {Finish} from '../sites/finishes.mjs'

// Four metres per repeat. Red/green carry relief and tone for ashlar,
// blue/alpha carry the same pair without joints for carved or separate stones.
export function graniteMap(){
  const n=512,data=new Uint8ClampedArray(n*n*4)
  let seed=341
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  function noise(size:number){
    const grid=Float32Array.from({length:size*size},()=>rand()-.5)
    return (x:number,y:number)=>{
      const u=x*size/n,v=y*size/n,a=Math.floor(u),b=Math.floor(v)
      const row=(j:number)=>grid[j*size+a]!*(1-u+a)+grid[j*size+(a+1)%size]!*(u-a)
      return row(b)*(1-v+b)+row((b+1)%size)*(v-b)
    }
  }
  const coarse=noise(12),fine=noise(96),chips=noise(256)
  for(let j=0;j<8;j++){
    const shift=j%2*52
    let start=0
    for(let i=0;i<5;i++){
      const end=i===4?n:Math.round((i+1)*n/5+32*(rand()-.5)),tone=rand()*36-18
      for(let u=start;u<end;u++)for(let v=0;v<64;v++){
        const x=(u+shift)%n,y=j*64+v,k=4*(y*n+x)
        const fleck=rand()-.5,c=chips(x,y),f=fine(x,y),m=coarse(x,y)
        const edge=Math.min(u-start,end-1-u,v,63-v)+c*3+f*2
        const rise=Math.min(1,Math.max(0,edge/3.6))
        const h=184+fleck*25+c*38+f*20+m*16
        const grey=178+fleck*41+c*46+f*35+m*38-(fleck<-.43?33:0)
        data[k]=h-137*(1-rise)
        data[k+1]=grey+tone-83*(1-rise)+(v>59?14:0)
        data[k+2]=h
        data[k+3]=grey
      }
      start=end
    }
  }
  const map=new DataTexture(new Uint8Array(data.buffer),n,n)
  map.wrapS=map.wrapT=RepeatWrapping
  map.magFilter=LinearFilter
  map.minFilter=LinearMipmapLinearFilter
  map.generateMipmaps=true
  map.anisotropy=4
  map.needsUpdate=true
  return map
}

// Negative IDs share the facade attribute with the positive tile patterns.
// Project in world metres so courses meet after an adjoining cell reloads.
export function stoneCoords(out:Float32Array,offset:number,record:Pick<Packet,'positions'|'normals'|'masonry'|'turns'>&{indices?:Uint16Array|Uint32Array},windowLights?:number[]){
  const {positions:p,normals:n,masonry,indices}=record
  if(!masonry||!n) return false
  let boards=false,curves=false,outdoors=false,hasGlass=false
  for(let i=0;i<masonry.length;i++){
    const id=masonry[i]!
    if(!id) continue
    if(id===Finish.glass) hasGlass=true
    if(id>Finish.glass) outdoors=true
    const k=3*i,x=p[k]!,y=p[k+1]!,z=p[k+2]!,nx=n[k]!,nz=n[k+2]!
    if(id===Finish.foliage||id===Finish.bark){
      // Tree materials project directly in world space.
      out[offset+k+2]=-id
      continue
    }
    const ny=n[k+1]!,horizontal=Math.abs(ny)>.7,len=Math.hypot(nx,nz)
    const along=len>1e-6?(x*nz-z*nx)/len:x
    let u=horizontal?x:along,v=horizontal?z:y
    if(id!==Finish.glass) curves=true
    if(id===Finish.roof&&len>.03&&ny>.1){
      // Courses follow the eave while curved channels run downslope.
      u=along
      v=((x*nx+z*nz)/len*ny-y*len)
    }
    if(id===Finish.timber||id===Finish.board){
      if(id===Finish.board){
        if(horizontal) boards=true
        else [u,v]=[v,u]
      }
      u/=1.4
      v/=2.8
    }else{
      const size=id===Finish.metal?1.25:id===Finish.grass||id===Finish.rock?6:
        id===Finish.earth||id===Finish.sand||id===Finish.gravel?3:4
      u/=size
      v/=size
    }
    out[offset+k]=u
    out[offset+k+1]=v
    out[offset+k+2]=-id
  }
  // The source Batch emits quads as ABC, ACD. Work in the longest side's
  // frame so that even a curved boardwalk has grain along individual planks.
  if(boards&&indices) for(let i=0;i+5<indices.length;i+=3){
    const a=indices[i]!,b=indices[i+1]!,c=indices[i+2]!,d=indices[i+5]!
    if(masonry[a]!==Finish.board||indices[i+3]!==a||indices[i+4]!==c) continue
    // Batch.moulding shares its bevels with both broad faces. Keep all
    // eight pairs in the same frame so a slat has unbroken horizontal grain.
    const moulding=b===a+1&&c===a+3&&d===a+2&&indices[i+42]===a+14&&indices[i+47]===a
    if(!moulding&&Math.abs(n[3*a+1]!)<=.7) continue
    let dx=p[b*3]!-p[a*3]!,dz=p[b*3+2]!-p[a*3+2]!
    const ex=p[c*3]!-p[b*3]!,ez=p[c*3+2]!-p[b*3+2]!
    if(ex*ex+ez*ez>dx*dx+dz*dz){dx=ex;dz=ez}
    const length=Math.hypot(dx,dz)
    if(length<1e-5) continue
    if(moulding){
      for(let j=a;j<a+16;j++){
        const k=j*3,x=p[k]!,y=p[k+1]!,z=p[k+2]!
        out[offset+k]=((x*dz-z*dx)/length+y)*.5
        out[offset+k+1]=(x*dx+z*dz)/(length*2.8)
      }
      i+=45
      continue
    }
    for(const j of [a,b,c,d]){
      const k=j*3,x=p[k]!,z=p[k+2]!
      out[offset+k]=(x*dz-z*dx)/(length*1.4)
      out[offset+k+1]=(x*dx+z*dz)/(length*2.8)
    }
    i+=3
  }
  // A shared dome vertex has a different shading normal than the next one.
  // Projecting kilometres of world offset on that rotating axis makes
  // hundreds of texture repeats fit in one face. Use a single oblique
  // plane on these smooth patches. Flat facades retain their exact courses.
  if(indices&&curves){
    const curved=(a:number,b:number)=>{
      const dx=out[offset+a]!-out[offset+b]!,dy=out[offset+a+1]!-out[offset+b+1]!
      return dx*dx+dy*dy>.81*((p[a]!-p[b]!)**2+(p[a+1]!-p[b+1]!)**2+(p[a+2]!-p[b+2]!)**2)+1e-7
    }
    const project=(k:number)=>{
      const tag=masonry[k/3]
      if(tag===Finish.board||tag===Finish.timber){
        const along=(p[k]!*.8+p[k+2]!*.6)
        out[offset+k]=(tag===Finish.board?p[k+1]!:along)/1.4
        out[offset+k+1]=(tag===Finish.board?along:p[k+1]!)/2.8
        return
      }
      // Cast stone wraps upright figures as well as horizontal caps. An
      // isometric projection gives X, Y and Z the same grain scale.
      if(tag===Finish.carved||tag===Finish.metal){
        const x=p[k]!,y=p[k+1]!,z=p[k+2]!,scale=tag===Finish.metal?.8:.25
        out[offset+k]=(x-z)*.8660254*scale
        out[offset+k+1]=(y-(x+z)*.5)*scale
        return
      }
      out[offset+k]=(p[k]!+.32*p[k+1]!)/4
      out[offset+k+1]=(p[k+2]!-.27*p[k+1]!)/4
    }
    // Sweep in both directions so an indexed cap and its first ring agree.
    for(const dir of [1,-1]){
      for(let i=dir===1?0:indices.length-3;i>=0&&i<indices.length;i+=dir*3){
        const id=masonry[indices[i]!]!
        if(!id||id===Finish.glass||id===Finish.foliage||id===Finish.bark) continue
        const a=3*indices[i]!,b=3*indices[i+1]!,c=3*indices[i+2]!
        if(curved(a,b)||curved(b,c)||curved(c,a)){project(a);project(b);project(c)}
      }
    }
  }
  // Along a curved band the shading normal varies continuously. Use a
  // continuous arc coordinate rather than re-projecting each vertex in
  // a rotating plane, which stretches grain far from the world origin.
  for(const {start,n,turns,v} of record.turns??[]){
    const board=masonry[start]===Finish.board
    for(let i=0;i<=n;i++){
      const k=offset+(start+i)*3,u=i/n*turns
      out[k]=board?v:u
      out[k+1]=board?u:v
    }
  }
  // Assign one constant deterministic seed per connected window pane so
  // night illumination and interior variation never split across a world grid.
  if(hasGlass){
    const parent=new Int32Array(masonry.length).fill(-1)
    const find=(x:number):number=>{
      let root=x
      while(parent[root]!==root) root=parent[root]!
      while(parent[x]!==root){
        const next=parent[x]!
        parent[x]=root
        x=next
      }
      return root
    }
    const union=(a:number,b:number)=>{
      if(parent[a]===-1||parent[b]===-1) return
      const ra=find(a),rb=find(b)
      if(ra!==rb) parent[ra]=rb
    }
    const buckets=new Map<string,number>()
    for(let v=0;v<masonry.length;v++){
      if(masonry[v]!==Finish.glass) continue
      parent[v]=v
      const k=v*3
      const key=`${Math.round(p[k]!*20)},${Math.round(p[k+1]!*20)},${Math.round(p[k+2]!*20)}`
      const first=buckets.get(key)
      if(first===undefined) buckets.set(key,v)
      else union(first,v)
    }
    const triCount=indices?indices.length:masonry.length
    for(let i=0;i+2<triCount;i+=3){
      const a=indices?indices[i]!:i,b=indices?indices[i+1]!:i+1,c=indices?indices[i+2]!:i+2
      if(masonry[a]===Finish.glass){
        union(a,b)
        union(a,c)
      }
    }
    type Pane={sumX:number;sumY:number;sumZ:number;sumNx:number;sumNz:number;count:number;minY:number;maxY:number;seed:number}
    const panes=new Map<number,Pane>()
    for(let v=0;v<masonry.length;v++){
      if(parent[v]===-1) continue
      const root=find(v),k=v*3,x=p[k]!,y=p[k+1]!,z=p[k+2]!
      let pane=panes.get(root)
      if(!pane) panes.set(root,pane={sumX:0,sumY:0,sumZ:0,sumNx:0,sumNz:0,count:0,minY:Infinity,maxY:-Infinity,seed:0})
      pane.sumX+=x;pane.sumY+=y;pane.sumZ+=z
      pane.sumNx+=n[k]!;pane.sumNz+=n[k+2]!
      pane.count++
      if(y<pane.minY) pane.minY=y
      if(y>pane.maxY) pane.maxY=y
    }
    const clusters=windowLights?new Map<string,{sx:number;sy:number;sz:number;count:number}>():undefined
    for(const pane of panes.values()){
      const cx=pane.sumX/pane.count,cy=pane.sumY/pane.count,cz=pane.sumZ/pane.count
      const h=(Math.imul(Math.round(cx*10),73856093)^Math.imul(Math.round(cy*10),19349663)^Math.imul(Math.round(cz*10),83492791))>>>0
      pane.seed=(Math.imul(h^(h>>>16),0x45d9f3b)>>>0)/4294967296
      if(clusters&&pane.seed>=.70){
        const nl=Math.hypot(pane.sumNx,pane.sumNz)
        if(nl>1e-3){
          const nx=pane.sumNx/nl,nz=pane.sumNz/nl
          const wx=cx+nx*.45,wy=cy,wz=cz+nz*.45
          const key=`${Math.floor(wx/5)},${Math.floor(wy/3.5)},${Math.floor(wz/5)},${Math.round(nx)},${Math.round(nz)}`
          const cur=clusters.get(key)
          if(cur){cur.sx+=wx;cur.sy+=wy;cur.sz+=wz;cur.count++}
          else clusters.set(key,{sx:wx,sy:wy,sz:wz,count:1})
        }
      }
    }
    if(windowLights&&clusters){
      let minBuildingY=Infinity
      for(let v=0;v<masonry.length;v++){
        const py=p[v*3+1]!
        if(py<minBuildingY) minBuildingY=py
      }
      for(const c of clusters.values()){
        const wy=c.sy/c.count
        if(wy-minBuildingY>12) continue
        windowLights.push(c.sx/c.count,wy,c.sz/c.count,Math.min(.42,.22+(c.count-1)*.08))
      }
    }
    for(let v=0;v<masonry.length;v++){
      if(parent[v]===-1) continue
      const pane=panes.get(find(v))!,k=v*3
      out[offset+k]=pane.seed
      out[offset+k+1]=(p[k+1]!-pane.minY)/Math.max(1.5,pane.maxY-pane.minY)
      out[offset+k+2]=-Finish.glass
    }
  }
  return outdoors
}
