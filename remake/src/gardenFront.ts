// The garden side of the old palace, scoped to six snapshot edges. See
// world/garden-front.md for the December 2023 view and inferred dimensions.
import {grade,type HeightGrid} from './terrain.js'

type End={x:number;y:number}
type Vertex=[number,number,number]
type At=(s:number,y:number,out:number)=>Vertex
type Face=(tint:number,a:Vertex,b:Vertex,c:Vertex,d:Vertex)=>void
const cut=0xb3a18d,shade=0x8c7c70,light=0xd2c3ad,deep=0x342f32,glass=0x53626b

export function gardenFront(edges:readonly number[],p:End,q:End,h:number,base:number,
  grid:HeightGrid|undefined,point:At,face:Face){
  const is=(v:End,i:number)=>v.x===edges[i]&&v.y===edges[i+1]
  const edge=[0,2,4,6,8,10].find(i=>(is(p,i)&&is(q,i+2))||(is(q,i)&&is(p,i+2)))
  if(edge===undefined) return false
  const len=Math.hypot(q.x-p.x,q.y-p.y)
  // The directed outline runs from the tower towards the south wing.
  const at:At=is(p,edge)?point:(s,y,d)=>point(len-s,y,d)
  const draw:Face=is(p,edge)?face:(t,a,b,c,d)=>face(t,a,d,c,b)
  function floor(s:number){
    const [x,,z]=at(s,0,.08)
    return grid?grade(grid,x,z)-base:0
  }
  function panel(t:number,x:number,w:number,y:number,top:number,d:number){
    const l=x-w/2,r=x+w/2
    draw(t,at(l,y,d),at(r,y,d),at(r,top,d),at(l,top,d))
  }
  function course(t:number,x:number,w:number,y:number,top:number,d:number,back=0){
    const l=x-w/2,r=x+w/2
    panel(t,x,w,y,top,d)
    draw(shade,at(l,y,back),at(r,y,back),at(r,y,d),at(l,y,d))
    draw(light,at(l,top,d),at(r,top,d),at(r,top,back),at(l,top,back))
    draw(t,at(l,y,back),at(l,y,d),at(l,top,d),at(l,top,back))
    draw(t,at(r,y,d),at(r,y,back),at(r,top,back),at(r,top,d))
    if(back<0) draw(t,at(r,y,back),at(l,y,back),at(l,top,back),at(r,top,back))
  }
  function pointHead(t:number,x:number,w:number,y:number,rise:number,d:number){
    draw(t,at(x-w/2,y,d),at(x+w/2,y,d),at(x+.018,y+rise,d),at(x-.018,y+rise,d))
  }
  function lancet(x:number,y:number,w:number){
    const top=y+1.47*w
    for(const [t,pad,d] of [[light,.13,.075],[deep,0,.09]] as const){
      panel(t,x,w+2*pad,y-pad,top,d)
      pointHead(t,x,w+2*pad,top,.62*w+pad,d)
    }
    panel(glass,x,w*.8,y+.06,top-.06,.1)
    panel(deep,x,.045,y,top,.11)
    for(const f of [.34,.7]) panel(deep,x,w,y+f*w*1.47,y+f*w*1.47+.045,.113)
    course(shade,x,w+.33,y-.14,y-.04,.15)
  }
  const low=Math.min(floor(0),floor(len/2),floor(len))-.5
  const wing=edge===10,tower=edge<6
  const top=wing?h:h+(tower?6.6:3.75)
  // Cap the raised parapet on both sides. The snapshot roof continues
  // behind it and the original solid footprint still owns all collision.
  if(!wing) course(shade,len/2,len,h-.2,top,.02,-.52)
  panel(wing?0xc0ad99:shade,len/2,len,low,top,.025)
  const colours=wing?[0xc8b9a8,0xcfc0ad,0xc8b7a3,0xd3c5b2]:[0xad9a88,0xb7a694,0x99897e,0xb09d8f,0xa09387]
  const rows=Math.ceil((top-low)/.56),step=(top-low)/rows
  for(let i=0;i<rows;i++){
    const y=low+i*step
    for(let s=i%2?-.58:0,j=0;s<len;s+=1.17,j++){
      const l=Math.max(0,s),r=Math.min(len,s+1.17)
      if(r-l>.02) panel(colours[(i*17+j*31+i*j)%colours.length]!,(l+r)/2,r-l-.014,y,y+step-.012,.039)
    }
  }
  if(!wing){
    course(shade,len/2,len,top-.48,top-.27,.17)
    course(cut,len/2,len,top-.27,top,.26,-.53)
    const count=Math.round(len/1.05),pitch=len/count
    for(let i=0;i<count;i++){
      const x=(i+.5)*pitch,w=pitch*.52
      course(cut,x,w,top,top+.73,.12,-.36)
      const apex=top+1.18
      for(const [d,back] of [[.12,-.36],[-.36,.12]] as const){
        const left=x+(d>0?-w:w)/2,right=2*x-left
        draw(cut,at(left,top+.73,d),at(right,top+.73,d),at(x+.012,apex,-.1),at(x-.012,apex,-.1))
        draw(shade,at(right,top+.73,d),at(right,top+.73,back),at(x,apex,-.11),at(x,apex,-.09))
      }
    }
    if(edge===8){
      for(let i=0;i<4;i++) for(const s of [-1,1]) lancet(len*(i+.5)/4+s*.406,top-4.23,.66)
    }else if(edge!==2){
      for(const s of [-1,1]) lancet(len/2+s*.39,top-7.15,.62)
      lancet(len/2,top-3.98,.96)
    }
    return true
  }
  // Pale garden wing with tall casements, small iron balconies and the
  // two triangular window heads visible beside the medieval wall.
  course(shade,len/2,len,h-.27,h-.13,.15)
  course(0x925943,len/2,len,h-.13,h,.23)
  for(let i=0;i<11;i++){
    const x=len*(i+.5)/11,b=h-3.95,u=h-1.6
    panel(shade,x,1.44,b-.14,u+.15,.07)
    panel(glass,x,1.16,b,u,.09)
    for(let k=-2;k<=2;k++) panel(0xeee9df,x+k*.274,.04,b,u,.11)
    for(let k=0;k<=6;k++) panel(0xeee9df,x,1.16,b+k*.38,b+k*.38+.04,.12)
    course(cut,x,1.63,b-.18,b,.28)
    if(i===2||i===3){
      pointHead(shade,x,1.85,u+.17,.52,.18)
      pointHead(light,x,1.34,u+.21,.33,.2)
    }else{
      for(let k=-5;k<=5;k++) panel(deep,x+k*.144,.027,b,b+.78,.27)
      course(deep,x,1.51,b+.78,b+.832,.28,.22)
    }
    const ground=floor(x)
    if(i%2===0&&b-ground>3.1){
      panel(shade,x,1.5,ground+.61,ground+2.91,.068)
      panel(deep,x,1.21,ground+.79,ground+2.76,.09)
      for(let j=-3;j<=3;j++) panel(cut,x+j*.165,.026,ground+.79,ground+2.76,.1)
    }
  }
  return true
}
