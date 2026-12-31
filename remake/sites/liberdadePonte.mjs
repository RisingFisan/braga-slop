// The avenue frame, hedge modules and standard dimensions come from 54735f4.
// The edging profiles, 0.55 m hedge setback and entrance props are inferred.
import {Batch,tint} from '../adapters/geometry.mjs'
import {S} from '../adapters/surfaces.mjs'
import {landmarkMesh,finishPlain} from './masonry.mjs'
import {
  avenueFrame,edgeStyles,liberdadePontePaths,
  liberdadePonteOpenings,liberdadePonteHedges,liberdadePonteLamps
} from './liberdadePonteLayout.mjs'

const iron=0x404c50,red=0x853737,pole=0xaba9a1,base=0x98958b

function block(b,blocks,outline){
  const ring=[]
  for(const [u,v] of outline){
    const [x,,z]=b.xyz(u,0,v)
    ring.push(x,z)
  }
  blocks.push({rings:[ring]})
}

function measure(p){
  const segments=[],vertices=[0]
  let total=0
  for(let i=0;i<p.length-2;i+=2){
    const ax=p[i],az=p[i+1],bx=p[i+2],bz=p[i+3],dx=bx-ax,dz=bz-az
    const length=Math.hypot(dx,dz)
    if(!length) continue
    segments.push({ax,az,bx,bz,length,start:total,end:total+length,ux:dx/length,uz:dz/length})
    total+=length
    vertices.push(total)
  }
  return {segments,vertices,total}
}

function subtract(intervals,a,b){
  const result=[]
  for(const [start,end] of intervals){
    if(b<=start||a>=end) result.push([start,end])
    else{
      if(a>start) result.push([start,a])
      if(b<end) result.push([b,end])
    }
  }
  return result
}

function intervals(path){
  const measured=measure(path.p),{vertices,segments}=measured
  const from=path.edge.from??0,to=path.edge.to??vertices.length-1
  let remaining=[[vertices[from],vertices[to]]]
  for(const opening of liberdadePonteOpenings){
    for(const segment of segments){
      const fx=segment.ax-opening.x,fz=segment.az-opening.z
      const b=2*(fx*segment.ux+fz*segment.uz),c=fx*fx+fz*fz-opening.r*opening.r
      const discriminant=b*b-4*c
      if(discriminant<=0) continue
      const root=Math.sqrt(discriminant),a=(-b-root)/2,z=(-b+root)/2
      const start=Math.max(segment.start,segment.start+a),end=Math.min(segment.end,segment.start+z)
      if(end>start) remaining=subtract(remaining,start,end)
    }
  }
  return {measured,from,to,remaining:remaining.filter(([a,b])=>b-a>.05)}
}

function sample(measured,from,to,distance){
  const {segments,vertices}=measured
  let index=segments.findIndex(segment=>distance<=segment.end+1e-7)
  if(index<0) index=segments.length-1
  const segment=segments[index],along=Math.max(0,Math.min(segment.length,distance-segment.start))
  let ux=segment.ux,uz=segment.uz,scale=1
  const vertex=vertices.findIndex((value,i)=>i>from&&i<to&&Math.abs(value-distance)<1e-6)
  if(vertex>0){
    const previous=segments[vertex-1],next=segments[vertex]
    const x=previous.ux+next.ux,z=previous.uz+next.uz,length=Math.hypot(x,z)
    if(length>1e-6){
      ux=x/length;uz=z/length
      const nx=-uz,nz=ux,px=-previous.uz,pz=previous.ux
      scale=1/Math.max(.35,nx*px+nz*pz)
    }
  }
  return {x:segment.ax+segment.ux*along,z:segment.az+segment.uz*along,nx:-uz,nz:ux,scale}
}

function edging(b,path,floor){
  if(!path.edge) return
  const style=edgeStyles[path.edge.style],tag=path.edge.style==='avenue'?S.granite:S.graniteFloor
  const {measured,from,to,remaining}=intervals(path)
  const inner=path.width/2+style.gap,outer=inner+style.width
  for(const side of path.edge.sides) for(const [start,end] of remaining){
    const distances=[start,...measured.vertices.filter(v=>v>start+1e-6&&v<end-1e-6),end]
    for(let distance=start+.5;distance<end;distance+=.5) distances.push(distance)
    const ordered=distances.sort((a,b)=>a-b).filter((value,i,list)=>!i||value-list[i-1]>1e-6)
    const rows=ordered.map(distance=>{
      const point=sample(measured,from,to,distance),offset=side*point.scale
      const a={x:point.x+point.nx*inner*offset,z:point.z+point.nz*inner*offset}
      const c={x:point.x+point.nx*outer*offset,z:point.z+point.nz*outer*offset}
      return {a:{x:a.x,y:floor(a.x,a.z)+style.height,z:a.z},c:{x:c.x,y:floor(c.x,c.z)+style.height,z:c.z},
        ab:{x:a.x,y:floor(a.x,a.z)-.035,z:a.z},cb:{x:c.x,y:floor(c.x,c.z)-.035,z:c.z}}
    })
    const point=p=>[p.x,p.y,p.z]
    for(let i=0;i<rows.length-1;i++){
      const row=rows[i],next=rows[i+1]
      const top=side>0?[row.a,row.c,next.c,next.a]:[row.a,next.a,next.c,row.c]
      b.face(...top.map(point),style.colour,tag)
      b.face(point(row.cb),point(next.cb),point(next.c),point(row.c),style.colour,tag)
      b.face(point(row.a),point(next.a),point(next.ab),point(row.ab),style.colour,tag)
    }
    for(const row of [rows[0],rows.at(-1)])
      b.face(point(row.ab),point(row.cb),point(row.c),point(row.a),style.colour,tag)
  }
}

function avenueLamp(b,side){
  b.cyl(0,4.039,0,.088,.148,8.314,pole,8,S.granite)
  b.cyl(0,.141,0,.178,.245,.463,base,8,S.granite)
  b.beam([0,8.128,0],[-side*1.969,8.664,0],.103,.139,iron,S.rust)
  b.box(-side*2.206,8.681,0,.898,.171,.434,iron,S.rust)
  b.box(-side*2.206,8.587,0,.757,.053,.364,0xffefd2,S.lamp)
  for(const h of [3.571,3.862]) b.cyl(0,h,0,.132,.132,.064,red,8,S.rust)
  finishPlain(b,S.rust,()=>b.arc(side*.391,3.622,0,.338,.046,.054,red,9,.401,Math.PI,Math.PI*2))
  b.cyl(side*.753,3.674,0,.123,.062,.141,iron,8,S.rust)
  finishPlain(b,S.lamp,()=>b.ell(side*.753,3.975,0,.268,.281,.268,0xffe6aa,10,6))
}

export function liberdadePonte(_site,_source,floor){
  const b=new Batch(),blocks=[],lamps=[]
  for(const path of liberdadePontePaths) edging(b,path,floor)
  for(const hedge of liberdadePonteHedges){
    b.in(hedge.x,floor(hedge.x,hedge.z),hedge.z,avenueFrame.axis,()=>{
      const start=b.tex.length
      b.box(0,.414,0,hedge.width,hedge.height,hedge.depth,tint(0x456331,1+hedge.i%3*.051),S.sprig)
      b.cutaway(start)
      block(b,blocks,[[-hedge.width/2,-hedge.depth/2],[hedge.width/2,-hedge.depth/2],
        [hedge.width/2,hedge.depth/2],[-hedge.width/2,hedge.depth/2]])
    })
  }
  for(const lamp of liberdadePonteLamps){
    b.in(lamp.x,floor(lamp.x,lamp.z),lamp.z,avenueFrame.axis,()=>{
      avenueLamp(b,lamp.side)
      const [x,y,z]=b.xyz(-lamp.side*2.206,8.587,0)
      lamps.push({x,y,z})
      block(b,blocks,Array.from({length:8},(_,i)=>{
        const angle=i*Math.PI/4
        return [Math.cos(angle)*.245,Math.sin(angle)*.245]
      }))
    })
  }
  return {...landmarkMesh(b,blocks,{stones:[edgeStyles.avenue.colour,edgeStyles.park.colour]}),lamps}
}
