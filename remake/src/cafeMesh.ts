import {shopfront} from './shopfront.js'
import {world} from './world.js'
import {canopy,ceiling,point,reveal,roomShell,type Venue} from './cafe.js'

type Vertex=[number,number,number]
type Face=(tint:number,a:Vertex,b:Vertex,c:Vertex,d?:Vertex)=>void
const pine=0x155955, dark=0x123839, cream=0xffe6bd, brass=0xe6a751, iron=0x293939
const oak=0xb3673e, walnut=0x744332, marble=0xfff1d8, clay=0xd35d39, jade=0x368678

// Bake directly into the host mesh in the cell worker. Furniture footprints
// are emitted alongside their tops, so a layout edit also moves collision.
export function furnish(c:Venue,rings:number[][],face:Face,positions:number[],colors:number[]){
  const {halfWidth:w,depth}=c,bookshop=c.layout==='bookshop'
  const start=positions.length,lights:{pos:Vertex;hero:boolean}[]=[]
  const bulbs:[number,number][]=[]
  const blocks=[roomShell(c,rings)]
  function at(u:number,y:number,v:number):Vertex {
    const p=point(c,u,v)
    return [p.x,c.y+y,p.z]
  }
  function block(u:number,v:number,width:number,length:number){
    const ring=[]
    for(const i of [-1,1]) for(const j of [-i,i]){
      const p=point(c,u+i*width/2,v+j*length/2)
      ring.push(p.x,p.z)
    }
    blocks.push({rings:[ring]})
  }
  function box(t:number,x:number,y:number,z:number,b:number,h:number,d:number,solid=false){
    const l=x-b/2,r=x+b/2,f=z-d/2,k=z+d/2,lo=y-h/2,hi=y+h/2
    const a=at(l,lo,f),e=at(r,lo,f),g=at(r,lo,k),i=at(l,lo,k)
    const A=at(l,hi,f),E=at(r,hi,f),G=at(r,hi,k),I=at(l,hi,k)
    face(t,a,e,E,A);face(t,e,g,G,E);face(t,g,i,I,G);face(t,i,a,A,I)
    face(t,A,E,G,I);face(t,i,g,e,a)
    if(solid) block(x,z,b,d)
  }
  function round(t:number,x:number,y:number,z:number,r:number,h:number,top=r,n=12){
    const base=at(x,y,z),lid=at(x,y+h,z)
    let a=at(x+r,y,z),b=at(x+top,y+h,z)
    for(let i=1;i<=n;i++){
      const angle=Math.PI*2*i/n,dx=Math.cos(angle),dz=Math.sin(angle)
      const next=at(x+r*dx,y,z+r*dz),end=at(x+top*dx,y+h,z+top*dz)
      face(t,a,next,end,b);face(t,lid,b,end);face(t,base,next,a)
      a=next;b=end
    }
  }

  // Open doorway, paired picture windows and a shallow canvas canopy.
  const frame=bookshop?0x293d63:pine
  box(frame,0,ceiling-.2,.075,2*w,.4,.32)
  box(brass,0,ceiling-.38,-.1,2*w,.035,.035)
  shopfront(c,w,reveal,box,{dark,cream,pine:frame,jade:bookshop?brass:jade})
  for(let i=0;i<19;i++){
    const width=2*w+.34
    const l=(i/19-.5)*width,r=((i+1)/19-.5)*width,t=bookshop?(i%2?0x344c73:frame):i%2?cream:clay
    const a=at(l,2.76,-canopy),b=at(r,2.76,-canopy),d=at(r,3.1,-.07),e=at(l,3.1,-.07)
    const f=at(l,2.56,-canopy),g=at(r,2.56,-canopy)
    face(t,a,b,d,e);face(t,b,a,e,d)
    face(t,f,g,b,a);face(t,g,f,a,b)
  }

  // The floor is one flat surface above the pedestrian paving.
  box(walnut,0,-.055,depth/2,w*2,.1,depth)
  if(bookshop){
    for(let i=0;i<24;i++){
      const l=-w+i*w/12,r=l+w/12-.006
      face([0xc89361,0xd7ac7b,0xcd9967][i%3]!,at(l,0,0),at(r,0,0),at(r,0,depth),at(l,0,depth))
    }
  }else for(let i=-10;i<10;i++) for(let j=0;j<18;j++){
    const x=i*.4,z=j*.4
    const t=(i+j)%2?0xf0cd9d:0xfce6be
    face(t,at(x,0,z),at(x+.4,0,z),at(x+.4,0,z+.4),at(x,0,z+.4))
    if(i>-10&&j>0)
      face(pine,at(x-.08,.003,z),at(x,.003,z-.08),at(x+.08,.003,z),at(x,.003,z+.08))
  }
  face(cream,at(-w,ceiling,0),at(-w,ceiling,depth),at(w,ceiling,depth),at(w,ceiling,0))
  for(let x=-w;x<w;x+=.5) for(const [a,b] of [[0,1.1],[1.1,2.1],[2.1,ceiling]] as const)
    face(pine,at(x,a,depth),at(Math.min(w,x+.5),a,depth),at(Math.min(w,x+.5),b,depth),at(x,b,depth))
  for(const z of [.38,2.55,depth-.3,...(bookshop?[]:[4.7])]) box(walnut,0,3.06,z,w*2,.16,.13)
  function cup(x:number,y:number,z:number){
    round(marble,x,y,z,.105,.018)
    round(marble,x,y+.018,z,.05,.1,.077)
    round(walnut,x,y+.119,z,.063,.002)
    box(marble,x+.081,y+.075,z,.055,.045,.026)
  }
  function pendant(x:number,z:number){
    lights.push({pos:at(x,2.48,z),hero:true})
    round(iron,x,2.76,z,.014,.38)
    round(brass,x,2.53,z,.28,.25,.07,16)
    const first=positions.length/3
    round(0xffedac,x,2.46,z,.235,.07)
    bulbs.push([first,positions.length/3])
  }
  for(const s of [-1,1]) box(cream,s*(w+.05),ceiling/2,depth/2,.1,ceiling,depth)
  if(bookshop){
    // Books face the aisle. Solid cases and display tables reuse the box footprints.
    const jackets=[0x963c37,0x36665d,0xc17b35,0xf2d6a2,0x364661,0x824559]
    for(const s of [-1,1]){
      const x=s*(w-.2)
      box(walnut,x,1.3,depth/2,.4,2.6,depth-.6,true)
      for(let shelf=0;shelf<6;shelf++){
        const y=.18+.4*shelf
        box(oak,x-s*.11,y,depth/2,.34,.045,depth-.6)
        for(let i=0;i<32;i++){
          const h=.22+.022*((i*7+shelf*3)%6)
          box(jackets[(i*5+shelf*7)%6]!,x-s*.22,y+.023+h/2,.44+i*(depth-.88)/31,.17,h,.116)
        }
      }
      pendant(s*1.65,1.7)
      box(walnut,s*1.85,.41,1.7,.84,.82,1.55,true)
      box(oak,s*1.85,.84,1.7,.9,.06,1.62)
      for(let j=0;j<3;j++) for(let k=0;k<3;k++)
        box(jackets[j+k]!,s*1.85,.9+k*.06,1.2+j*.5,.34,.055,.4)
    }
    const bar=c.service+.85
    box(frame,0,.49,bar,2.85,.98,.67,true)
    box(oak,0,1.02,bar,2.95,.08,.74)
    box(brass,0,.84,bar-.35,2.8,.035,.025)
    pendant(0,bar)
    for(let i=0;i<3;i++){
      box(jackets[i]!, .82,1.095+i*.07,bar,.43,.07,.29)
      box(cream,.82,1.095+i*.07,bar-.146,.4,.046,.006)
    }
    round(brass,-.88,1.06,bar,.145,.045)
    round(brass,-.88,1.105,bar,.019,.36)
    round(jade,-.88,1.405,bar,.22,.21,.115)
    lights.push({pos:at(-.88,1.39,bar),hero:false})
    for(let i=-3;i<=3;i++){
      box(walnut,i*.64,1.85,depth-.05,.55,.8,.06)
      box(cream,i*.64,1.85,depth-.09,.49,.74,.03)
      box(jackets[(i+3)%6]!,i*.64,1.85,depth-.12,.36,.57,.03)
    }
    return finish()
  }
  for(const s of [-1,1]){
    box(pine,s*3.97,.59,depth/2,.07,1.18,depth)
    box(oak,s*3.93,1.18,depth/2,.13,.075,depth)
    box(dark,s*3.64,.21,2.55,.72,.42,3.92,true)
    box(jade,s*3.64,.45,2.55,.74,.12,3.92)
    for(let i=0;i<10;i++) box(pine,s*3.86,.8,.8+i*.39,.21,.65,.37)
    for(const z of world.cafe.seating.rows){
      // Banquette, pedestal table and wooden chair facing the window seat.
      const x=s*world.cafe.seating.table
      pendant(x,z)
      round(iron,x,.01,z,.31,.07,.28)
      round(brass,x,.07,z,.054,.64)
      round(oak,x,.71,z,.51,.055,.51,20)
      round(marble,x,.765,z,.51,.035,.51,20)
      block(x,z,1.02,1.02)
      cup(x-.16,.8,z+.13)
      round(clay,x+.15,.8,z-.08,.045,.155,.066)
      round(jade,x+.15,.95,z-.08,.09,.16,.01,6)
      const seat=s*world.cafe.seating.chair
      for(const i of [-1,1]) for(const j of [-1,1])
        box(walnut,seat+i*.18,.22,z+j*.18,.055,.44,.055)
      box(oak,seat,.45,z,.47,.09,.47,true)
      box(walnut,seat-s*.21,.65,z,.06,.4,.42)
      box(oak,seat-s*.21,.85,z,.07,.18,.48)
      // Framed geometric prints, without lettering.
      box(walnut,s*3.96,2,z,.085,1.16,.94)
      box(marble,s*3.91,2,z,.03,1.09,.87)
      for(let j=0;j<4;j++) box([pine,jade,brass,clay][j]!,s*3.88,1.69+j*.2,z,.04,.2,.6-j*.065)
    }
  }

  // Service bar, coffee machine and back shelves.
  box(dark,0,.51,5.48,6.62,1.02,.82)
  box(marble,0,1.04,5.48,6.8,.09,.94,true)
  for(let i=-20;i<=20;i++) box(i%2?oak:0xce8050,i*.16,.54,5.045,.145,.83,.065)
  box(brass,0,.19,4.97,6.6,.045,.06)
  box(walnut,0,.49,6.94,7.8,.98,.5,true)
  box(marble,0,1.01,6.93,7.8,.07,.54)
  for(const x of world.cafe.lights) pendant(x,5.38)
  for(const y of [1.57,2.16]){
    box(oak,0,y,7.01,6.45,.065,.37)
    for(let i=-11;i<=11;i++){
      const t=[clay,brass,cream,jade][(i+12+(y>2?1:0))%4]!
      const h=.19+(i*i%7)*.036
      round(t,i*.26,y+.033,7,.094,h,.088,8)
      round(walnut,i*.26,y+.033+h,7,.09,.042,.09,8)
    }
  }
  box(iron,-1.7,1.13,5.6,1.16,.09,.46)
  box(iron,-1.7,1.35,5.76,1.16,.43,.14)
  box(clay,-1.7,1.54,5.6,1.18,.27,.54)
  for(const i of [-2,-1,0,1,2]){
    round(marble,-1.7+i*.2,1.68,5.58,.075,.105,.05)
    if(i%2){
      round(brass,-1.7+i*.2,1.34,5.53,.066,.08)
      cup(-1.7+i*.2,1.18,5.53)
    }
  }
  for(const y of [1.11,1.37]){
    box(walnut,1.8,y,5.4,1.8,.05,.56)
    for(let i=0;i<7;i++) round(y>1.3?brass:0xcc6c32,1.08+i*.24,y+.025,5.31,.1,.105,.07,8)
  }
  for(const x of [.94,2.66]) box(brass,x,1.26,5.58,.04,.34,.04)
  cup(-.22,1.085,5.32)
  return finish()

  function finish(){
    // Keep indirect light independent of the sun. Only furnished vertices
    // receive it, even when the host shares a draw call with other buildings.
    const emission=new Float32Array(positions.length/3)
    for(let i=start;i<positions.length;i+=3){
      const x=positions[i]!,y=positions[i+1]!,z=positions[i+2]!
      const v=(x-c.x)*c.sin-(z-c.z)*c.cos
      if(v<reveal) continue
      let glow=0
      for(const {pos:[u,h,d]} of lights){
        const r2=(x-u)**2+(z-d)**2+(y-h)**2
        glow+=Math.max(0,1-r2/10)**2/(.4+r2)
      }
      const edge=Math.abs((x-c.x)*c.cos+(z-c.z)*c.sin)
      const shade=Math.min(1,.58+(y-c.y)*.65,.53+(w-edge)*.52,.62+Math.abs(v-5)*.8)
      colors[i]=colors[i]!*shade*(1+glow*2.7)
      colors[i+1]=colors[i+1]!*shade*(1+glow*1.6)
      colors[i+2]=colors[i+2]!*shade*(1+glow*.6)
      emission[i/3]=.28+Math.min(.5,glow*.6)
    }
    for(const [first,end] of bulbs) emission.fill(2,first,end)
    return {walk:blocks,emission,fixtures:lights.map(({pos:[x,y,z],hero})=>({x,y,z,indoor:true,...(hero?{hero:true}:{})}))}
  }
}
