// The three inward-facing edges of the palace. Leave all other wings and
// the solid footprint with the ordinary building baker. See world/paco.md.
import {grade,type HeightGrid} from './terrain.js'

type End={x:number;y:number}
type Vertex=[number,number,number]
type At=(s:number,y:number,out:number)=>Vertex
type Face=(tint:number,a:Vertex,b:Vertex,c:Vertex,d:Vertex)=>void
const cut=0xb4a897,light=0xd2c6b6,shade=0x8e8070,iron=0x343032
const paint=0xf0f0eb,glass=0x42505c,wood=0x23262b

export function pacoFront(court:readonly number[],p:End,q:End,h:number,base:number,
  grid:HeightGrid|undefined,point:At,draw:Face){
  const is=(v:End,i:number)=>v.x===court[i]&&v.y===court[i+1]
  const side=[0,2,4].find(i=>(is(p,i)&&is(q,i+2))||(is(q,i)&&is(p,i+2)))
  if(side===undefined) return false
  if(side===0) return true // West gallery and its shadowed back wall are in paco.mjs.
  const north=side===2,len=Math.hypot(q.x-p.x,q.y-p.y)
  // Author left to right as seen from the courtyard. Keep outward winding
  // when the snapshot edge runs in the opposite direction.
  const reverse=is(q,side)
  const at:At=reverse?(s,y,d)=>point(len-s,y,d):point
  const face:Face=reverse?(t,a,b,c,d)=>draw(t,a,d,c,b):draw
  function floor(s:number){
    const [x,,z]=at(s,0,.12)
    return grid?grade(grid,x,z)-base:0
  }
  const sill=h-4.72,head=h-2.22,lintel=h-(north?5.62:5.97)
  if(lintel-Math.max(floor(0),floor(len))<1.98) return false

  function panel(t:number,x:number,w:number,y:number,top:number,d:number){
    const l=x-w/2,r=x+w/2
    face(t,at(l,y,d),at(r,y,d),at(r,top,d),at(l,top,d))
  }
  function ledge(t:number,x:number,w:number,y:number,top:number,d:number){
    const l=x-w/2,r=x+w/2
    panel(t,x,w,y,top,d)
    face(shade,at(l,y,0),at(r,y,0),at(r,y,d),at(l,y,d))
    face(t,at(l,top,d),at(r,top,d),at(r,top,0),at(l,top,0))
    face(t,at(l,y,0),at(l,y,d),at(l,top,d),at(l,top,0))
    face(t,at(r,y,d),at(r,y,0),at(r,top,0),at(r,top,d))
  }
  function grille(x:number,w:number,y:number,top:number,rows:number){
    panel(0x232429,x,w,y,top,.062)
    for(let i=-5;i<=5;i++) panel(0x494647,x+i*w/12,.035,y,top,.078)
    for(let j=1;j<=rows;j++){
      const z=y+(top-y)*j/(rows+1)
      panel(iron,x,w,z,z+.034,.085)
    }
  }
  function upper(x:number,shutter=false){
    panel(shade,x,1.66,sill,head+.11,.026)
    panel(paint,x,1.46,sill,head,.043)
    if(!shutter){
      for(let j=0;j<4;j++){
        const u=x+(j-1.5)*.331
        panel(glass,u,.28,head-.497,head-.075,.06)
        for(let i=0;i<4;i++){
          const y=head-.927-i*.354
          panel(glass,u,.276,y,y+.311,.06)
        }
      }
    }else{
      for(let i=0;i<5;i++) panel(0xd2d3d2,x,1.34,sill+.412+i*.458,sill+.443+i*.458,.06)
    }
    // Narrow individual iron guards. All their projections are above head height.
    ledge(shade,x,1.96,sill-.153,sill-.051,.411)
    ledge(light,x,2.012,sill-.051,sill+.011,.442)
    for(const dy of [.09,.29,.818]) panel(iron,x,1.877,sill+dy,sill+dy+.04,.398)
    for(let j=-6;j<=6;j++) panel(iron,x+j*.154,.028,sill,sill+.861,.4)
    for(const s of [-1,1]){
      const a=x+s*.924
      panel(iron,a,.048,sill,sill+.939,.407)
      face(iron,at(a,sill+.819,.065),at(a,sill+.819,.41),at(a,sill+.86,.41),at(a,sill+.86,.065))
    }
  }
  function lower(x:number){
    // Use the higher side of each sill. The terrain is nearly a metre higher
    // at the far end of the north wing than it is beside the colonnade.
    const y=Math.max(floor(x-.85),floor(x+.85))+.593,w=north?1.31:1.425
    panel(cut,x,w+.338,y-.105,lintel+.128,.041)
    grille(x,w,y,lintel,north?1:7)
    ledge(cut,x,w+.405,y-.14,y,.156)
    ledge(shade,x,w+.46,lintel+.027,lintel+.185,.179)
    ledge(light,x,w+.722,lintel+.185,lintel+.269,.255)
  }
  function portal(x:number,w:number,top:number,central=false){
    const low=Math.min(floor(x-w/2),floor(x+w/2)),y=Math.max(floor(x-w/2),floor(x+w/2))+.073
    panel(shade,x,w+.62,low-.1,y,.118)
    panel(wood,x,w,y,top,.043)
    for(const s of [-1,1]){
      const post=x+s*(w/2+.134)
      ledge(cut,post,.269,low-.052,top+.138,.135)
      ledge(light,post,.378,top-.229,top-.125,.192)
      ledge(shade,post,.394,top-.101,top+.068,.196)
      if(!central){
        const pitch=(top-y)/3
        for(let j=0;j<3;j++) panel(0x303338,x+s*w/4,w*.392,y+j*pitch+.119,y+(j+1)*pitch-.119,.063)
      }
    }
    ledge(cut,x,w+.59,top,top+.216,.177)
    ledge(shade,x,w+.83,top+.206,top+.31,.244)
    if(north){
      ledge(light,x,w+1.062,top+.31,top+.412,.291)
      if(central){
        // The tall centre surround and paired carved shoulders are simplified.
        ledge(cut,x,3.892,sill-.273,sill-.158,.443)
        for(const s of [-1,1]){
          ledge(cut,x+s*.916,.176,sill,head+.165,.161)
          ledge(shade,x+s*1.462,.426,sill-.143,sill+.115,.206)
          ledge(cut,x+s*1.462,.274,sill+.115,sill+.55,.175)
          ledge(light,x+s*1.462,.412,sill+.55,sill+.677,.246)
        }
        ledge(shade,x,2.236,head+.113,head+.285,.226)
        ledge(light,x,2.41,head+.285,head+.386,.25)
      }
    }else{
      // The east pediments span the gaps between upper windows.
      for(const s of [-1,1]){
        const l=x+Math.min(s,0)*1.345,r=x+Math.max(s,0)*1.345
        const a=top+(s<0?.29:.869),b=top+(s<0?.869:.29)
        face(shade,at(l,a,.222),at(r,b,.222),at(r,b+.114,.222),at(l,a+.114,.222))
        face(light,at(l,a+.114,.222),at(r,b+.114,.222),at(r,b+.114,0),at(l,a+.114,0))
      }
    }
  }
  ledge(shade,len/2,len,h-.249,h-.147,.128)
  ledge(cut,len/2,len,h-.147,h-.073,.222)
  ledge(0x935039,len/2,len,h-.073,h,.246)
  for(let i=0;i<24;i++){
    const l=len*i/24,r=len*(i+1)/24,a=floor(l),b=floor(r)
    face(shade,at(l,a-.08,.033),at(r,b-.08,.033),at(r,b+.262,.033),at(l,a+.262,.033))
  }
  if(north){
    // Centre the principal door on the host edge, allowing for the gallery
    // that projects in front of the first two metres at the west corner.
    for(let i=-3;i<=3;i++){
      const x=len/2+i*(len-2.06)/7
      upper(x,i===-3)
      if(i===-2||i===0) portal(x,2.23,lintel,i===0)
      else lower(x)
    }
  }else{
    const bays=[.055,.15,.25,.345,.485,.585,.73,.825,.935]
    for(const [i,t] of bays.entries()){
      const x=len*t
      upper(x)
      if(i===4||i===7) grille(x,1.264,sill-.916,sill-.226,3)
      if(i===0||i>=3&&i<=7) lower(x)
    }
    for(const t of [.20,.652]) portal(len*t,1.625,lintel+.164)
    const x=len*bays[8]!,y=Math.max(floor(x-1.4),floor(x+1.4))+.053
    panel(shade,x,3.08,y-.16,sill-.256,.05)
    panel(0x36474a,x,2.68,y,sill-.401,.055)
    for(const s of [-1,1]) grille(x+s*.645,1.04,y+1.092,y+1.94,5)
    panel(iron,x,.052,y,sill-.401,.094)
    ledge(cut,x,2.67,sill-.438,sill-.315,.148)
  }
  return true
}
