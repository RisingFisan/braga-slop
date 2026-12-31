import {INCLINE as I,railCentres,railOffset,railXY,railY} from '../sites/elevador.mjs'
import {cell} from './cells.js'
import {world} from './world.js'

type Point=[number,number,number]
type Face=(tint:number,a:Point,b:Point,c:Point,d?:Point)=>void
const {bom}=world,c=Math.cos(bom.angle),s=Math.sin(bom.angle)
const keys=railCentres.map(p=>cell(...p).join(','))
const stone=0x938a7c,glass=0x384750,shade=0x493f35,wall=0xe6dcc6
const front=(x:number,y:number,z:number):Point=>[bom.x+x*c-z*s,y,bom.z+x*s+z*c]
export const courtOwner={x:bom.x-28*s,z:bom.z+28*c}
const courtKey=cell(courtOwner.x,courtOwner.z).join(',')

// From the bottom of the Escadório the bell openings, clock faces and
// pediment sit above the steps even when the detailed church is unloaded.
// These coloured faces share the existing silhouette geometry and lifetime.
export function distantBasilica(face:Face,base:number){
  const at=(x:number,y:number,z:number)=>front(x,y+base,z)
  function panel(tint:number,x:number,y:number,z:number,w:number,h:number){
    face(tint,at(x-w/2,y,z),at(x+w/2,y,z),at(x+w/2,y+h,z),at(x-w/2,y+h,z))
  }
  for(const sign of [-1,1]){
    const x=sign*9.34
    panel(wall,x,0,.52,5.37,22.94)
    for(const d of [-1,1]) panel(stone,x+d*2.35,0,.58,.67,22.99)
    for(const y of [6.9,15.81,17.21,22.3]) panel(stone,x,y,.63,5.76,.68)
    panel(shade,x,17.88,.655,2.38,2.4)
    for(let i=0;i<6;i++){
      const rim=(a:number)=>at(x+1.19*Math.cos(a),20.28+1.19*Math.sin(a),.655)
      face(shade,at(x,20.28,.655),rim(i*Math.PI/6),rim((i+1)*Math.PI/6))
    }
    panel(0x9d804d,x,17.97,.71,.96,1.56)
    panel(0xc9a465,x,17.93,.74,1.37,.32)
    for(const [r,tint,z] of [[1.52,stone,.68],[1.16,0xf5edcd,.72]] as const){
      const rim=(i:number)=>at(x+r*Math.cos(i*Math.PI/5),12+r*Math.sin(i*Math.PI/5),z)
      for(let i=0;i<10;i++) face(tint,at(x,12,z),rim(i),rim(i+1))
    }
    panel(shade,x,11.9,.76,.19,1)
    panel(shade,x+.36,11.9,.76,.76,.19)
    for(const u of [2.26,6.12]) panel(stone,sign*u,0,.22,.93,15.8)
    panel(glass,sign*4.17,10.36,.2,1.49,3.8)
    panel(0x524436,sign*4.17,.4,.2,2.03,4.76)
    panel(stone,x,26.16,-2.16,1.27,.23)
  }
  for(const y of [9.44,15.7]) panel(stone,0,y,.19,13.4,.58)
  panel(glass,0,9.5,.21,2.93,5.68)
  panel(0x524436,0,.42,.18,2.95,6.53)
  face(stone,at(-6.54,16.21,.29),at(6.54,16.21,.29),at(0,19.74,.29))
  face(wall,at(-5.01,16.62,.31),at(5.01,16.62,.31),at(0,19.16,.31))
  panel(stone,0,17,.36,1.38,1.42)
  panel(shade,0,19.25,.25,.25,2.34)
  panel(shade,0,20.6,.25,1.56,.235)
}

function distantRail(face:Face,part:number){
  const start=part*I.length/3,stop=(part+1)*I.length/3
  const p=(u:number,v:number,h:number):Point=>{
    const [x,z]=railXY(u,v)
    return [x,railY(u)+h,z]
  }
  const green=0x21493c
  const strip=(v:number,w:number,h:number,col:number)=>
    face(col,p(start,v-w,h),p(stop,v-w,h),p(stop,v+w,h),p(start,v+w,h))
  strip(0,4,.151,0x765844)
  for(const side of [-1,1]){
    for(const g of [-.693,.693]) strip(side*railOffset+g,.087,.373,0xc0ad95)
    strip(side*railOffset,.072,.325,shade)
    const v=side*4
    face(stone,p(start,v,-.72),p(stop,v,-.72),p(stop,v,.15),p(start,v,.15))
    face(green,p(start,v,1.33),p(stop,v,1.33),p(stop,v,1.46),p(start,v,1.46))
  }
  if(part===1) return
  const high=part===2,w=high?3.985:5.27,a=high?I.length-11.2:-3.7,d=high?I.length+.57:11.38
  const h=high?5.1:6.19,k=high?5.366:11.16-I.rise*d/I.length,rise=high?1.338:2.17
  for(const side of [-1,1]){
    const v=w*side
    face(0x9b442e,p(a,v,h),p(d,v,k),p(d,0,k+rise),p(a,0,h+rise))
    face(green,p(a,v,h-.31),p(d,v,k-.31),p(d,v,k),p(a,v,h))
    for(const [u,y] of [[a,h],[d,k]] as const){
      face(green,p(u,v,0),p(u,v-.24*side,0),p(u,v-.24*side,y),p(u,v,y))
      face(green,p(u,0,y+rise),p(u,0,y+rise-.31),p(u,v,y-.31),p(u,v,y))
    }
    if(!high){
      const l=p(-2.31,side*5.2,0),q=p(-2.31,side*10,0)
      const top=(a:Point,dy:number):Point=>[a[0],I.base+dy,a[2]]
      const r=top(p(8.42,side*5.2,0),5.6),t=top(p(8.42,side*10,0),5.6)
      face(wall,l,q,top(q,5.6),top(l,5.6))
      face(wall,q,top(t,0),t,top(q,5.6))
      face(wall,l,top(l,5.6),r,top(r,0))
      face(0xb76140,top(l,5.6),top(q,5.6),t,r)
    }
  }
}

// Emit into the owner's existing terrain batch. No extra draw calls,
// cross-fade, extra collision shapes or overlapping detailed geometry.
export function distantSanctuary(face:Face,key:string){
  const part=keys.indexOf(key)
  if(part!==-1) distantRail(face,part)
  if(key!==courtKey) return
  const {lookout,upper:h}=bom.court
  for(let i=0;i<lookout.length;i+=2){
    const j=(i+2)%lookout.length
    const a=(y:number)=>front(lookout[i]!,y,lookout[i+1]!)
    const b=(y:number)=>front(lookout[j]!,y,lookout[j+1]!)
    face(stone,a(h-18.7),b(h-18.7),b(h-8.3),a(h-8.3))
    face(wall,a(h-8.3),b(h-8.3),b(h+.84),a(h+.84))
    face(0xdbcdb7,a(h),b(h),front(-46,h,48))
    // From the cabin the last four edges of the Casa dos Capelães
    // remain in silhouette after its detailed cell has been unloaded.
    // Match the three-bay loggias and the long window elevation.
    if(i<8) continue
    const dx=lookout[j]!-lookout[i]!,dz=lookout[j+1]!-lookout[i+1]!,length=Math.hypot(dx,dz)
    const p=(u:number,y:number,d=.08)=>front(lookout[i]!+(u*dx+d*dz)/length,h+y,
      lookout[i+1]!+(u*dz-d*dx)/length)
    const band=(color:number,x:number,w:number,y:number,top:number)=>
      face(color,p(x-w,y),p(x+w,y),p(x+w,top),p(x-w,top))
    for(const y of [-8.35,-4.13,.66]) band(stone,length*.5,length*.5,y,y+.24)
    const arcade=i<14,bays=arcade?3:10,pitch=length/bays
    for(let n=0;n<bays;n++){
      const x=(n+.5)*pitch
      band(glass,x,arcade?.54:.65,-6.95,-5.18)
      if(!arcade) band(glass,x,.65,-3.22,-1.25)
      else{
        const r=pitch*.5-.232,spring=-2.039
        band(shade,x,r,-3.75,spring)
        face(shade,p(x-r,spring),p(x+r,spring),p(x+r*.51,spring+r*.89),p(x-r*.51,spring+r*.89))
      }
    }
  }
}
