import {decorate,storeys,type Architecture} from './architecture.js'
import {ridge} from './roof.js'
import {Color, ShapeUtils, Vector2} from 'three'
import {ceiling,type Block,type Venue} from './cafe.js'
import {furnish} from './cafeMesh.js'

export interface Building extends Architecture {base:number; low:number; row:number; rings:number[][]; height:number; floors:number; roof:boolean;venue?:Venue;id:number;tint?:number}
export interface Packet {source:Building;row:number; rings:number[][]; positions:Float32Array; colors:Float32Array;walk?:Block[]}
export const plaster = [0xffe6bd,0xecd3ae,0xe9aa88,0xe0b75e,0x99babe,0xfff4da,0xc0c9b3,0xecc5ad]
type Point = [number,number,number]
export function bake(source:Building):Packet {
  const {base,low,row,rings,height:h,floors,roof,venue}=source
  const foundation=low-base-.1
  const positions:number[]=[], colors:number[]=[]
  const color=new Color()
  function face(tint:number, a:Point,b:Point,c:Point,d?:Point) {
    color.setHex(tint)
    positions.push(...a,...b,...c)
    if(d) positions.push(...a,...c,...d)
    for(let i=0;i<(d?6:3);i++) colors.push(color.r,color.g,color.b)
  }
  const loops = rings.map(raw=>{
    const points:Vector2[]=[]
    for(let i=0;i<raw.length;i+=2) points.push(new Vector2(raw[i]!,raw[i+1]!))
    return points
  })
  const triangles=ShapeUtils.triangulateShape(loops[0]!,loops.slice(1))
  const points=loops.flat()
  const top=(i:number):Point=>[points[i]!.x,h,points[i]!.y]
  const pitched=source.roofFinish?source.roofFinish!=='Flat terrace':roof
  const tile=source.roofFinish==='Red tile'?0xc46b49:source.roofFinish==='Weathered tile'?0xa7553e:pitched?[0xc46b49,0xd58459,0xb65a42,0xd78d67][row%4]!:0xc4b9a2
  const hip=pitched&&loops.length===1&&ridge(loops[0]!)
  if(hip){
    const {a,b,c,d,left,right,rise}=hip
    const edge=(p:Vector2):Point=>[p.x,h,p.y]
    const l:Point=[left.x,h+rise,left.y], r:Point=[right.x,h+rise,right.y]
    face(tile,edge(a),edge(b),l)
    face(tile,edge(b),edge(c),r,l)
    face(tile,edge(c),edge(d),r)
    face(tile,edge(d),edge(a),l,r)
  }else for(const [a,b,c] of triangles) face(tile,top(a!),top(c!),top(b!))
  for(const [index,loop] of loops.entries()) {
    const sign=ShapeUtils.isClockWise(loop)===(index===0)?1:-1
    for(const [i,p] of loop.entries()) {
      const q=loop[(i+1)%loop.length]!, len=p.distanceTo(q)
      if(len<.01) continue
      const dx=(q.x-p.x)/len,dz=(q.y-p.y)/len
      const at=(s:number,y:number,out:number):Point=>[p.x+dx*s-sign*dz*out,y,p.y+dz*s+sign*dx*out]
      function panel(left:number,right:number,bottom:number,up:number,out:number,tint:number) {
        const a=at(left,bottom,out),b=at(right,bottom,out),c=at(right,up,out),d=at(left,up,out)
        if(sign>0) face(tint,a,b,c,d)
        else face(tint,b,a,d,c)
      }
      const shop=index===0&&venue?.edge===i
      const tint=source.tint??plaster[(row*13)%plaster.length]!
      if(shop){
        const {halfWidth}=venue
        const top=venue.y-base+ceiling
        panel(0,len,top,h,0,tint)
        for(const [a,b] of [[0,len/2-halfWidth],[len/2+halfWidth,len]] as const){
          panel(a,b,foundation,top,0,tint)
          panel(a,b,foundation,.45,.015,0x978c7a)
        }
      }else panel(0,len,foundation,h,0,tint)
      if(h<2.5) continue
      if(!shop) panel(0,len,foundation,.45,.015,0x978c7a)
      const n=Math.floor(len/2.5), levels=storeys(h,floors)
      if(source.finish&&index===0){
        decorate(source.finish,len,h,levels,foundation,shop?venue.y-base+ceiling:undefined,at,face,source.balconies)
        continue
      }
      panel(0,len,h-.23,h,.035,0xffefcf)
      for(let j=0;j<n;j++) for(let f=shop?1:0;f<levels;f++){
        const s=(j+.5)*len/n, y=f*h/levels, door=f===0&&j===0
        const base=door?foundation:y+.76, lintel=y+Math.min(2.4,h/levels-.35)
        panel(s-.64,s+.64,base,lintel+.12,.045,0xffefd7)
        panel(s-.51,s+.51,base,lintel,.065,door?0x57453b:0x354956)
        if(!door) {
          panel(s-.025,s+.025,base,lintel,.08,0xe6d5bd)
          panel(s-.69,s+.69,base-.09,base+.04,.09,0xbcb4a5)
        }
      }
    }
  }
  for(let i=1;i<positions.length;i+=3) positions[i]=positions[i]!+base
  const walk=venue?furnish(venue,rings,face,positions,colors):undefined
  return {source,row,rings,positions:new Float32Array(positions),colors:new Float32Array(colors),walk}
}
