// Granite frontage immediately west of Misericórdia. The source edge
// goes west to east, so the church is at the high end of the distance.
type Point=[number,number,number]
type Face=(tint:number,a:Point,b:Point,c:Point,d:Point)=>void
const shadow=0x756657,stone=0xaf9e87,cap=0xc4b49f,iron=0x393839
export function mercyHouse(len:number,h:number,threshold:(s:number,limit:number)=>number|undefined,
  at:(s:number,y:number,d:number)=>Point,face:Face){
  function panel(t:number,x:number,w:number,y:number,top:number,d:number){
    const l=x-w/2,r=x+w/2
    face(t,at(l,y,d),at(r,y,d),at(r,top,d),at(l,top,d))
  }
  function ledge(x:number,w:number,y:number,thickness:number,d:number){
    const l=x-w/2,r=x+w/2,t=y+thickness
    panel(stone,x,w,y,t,d)
    face(shadow,at(l,y,0),at(r,y,0),at(r,y,d),at(l,y,d))
    face(cap,at(l,t,d),at(r,t,d),at(r,t,0),at(l,t,0))
    face(stone,at(l,y,0),at(l,y,d),at(l,t,d),at(l,t,0))
    face(stone,at(r,y,d),at(r,y,0),at(r,t,0),at(r,t,d))
  }
  const sill=h*.365,deck=h*.655
  panel(0x95836f,len/2,len,-.55,sill,.02)
  for(let row=0;row<11;row++){
    const y=-.54+row*(sill+.54)/11
    for(let i=0;i<18;i++){
      const l=Math.max(0,i*1.12-(row%2)*.56),r=Math.min(len,(i+1)*1.12-(row%2)*.56)
      if(r-l>.03)panel([0x9b8973,0x92816d,0xa18b76][(row+i*7)%3]!, (l+r)/2,r-l-.018,y,y+(sill+.54)/11-.016,.028)
    }
  }
  ledge(len/2,len,sill-.11,.14,.15)
  ledge(len/2,len,h-.32,.18,.22)
  ledge(len/2,len,h-.14,.14,.38)
  for(const x of [len*.105,len*.49]){
    const bottom=threshold(x,sill-.65)
    if(bottom===undefined)continue
    const top=bottom+2.7
    panel(shadow,x,1.96,bottom,top+.24,.055)
    panel(0x322522,x,1.57,bottom,top,.075)
    for(const s of [-1,1])for(let i=0;i<3;i++)
      panel(0x48352a,x+s*.38,.61,bottom+.14+i*.86,bottom+.88+i*.86,.081)
    ledge(x,2.28,top+.24,.21,.25)
  }
  for(const x of [len*.366,len*.613])panel(0x302a25,x,.68,1.68,2.05,.06)
  for(const x of [len*.838,len*.861])panel(0x382f28,x,.16,sill-1.11,sill-.46,.06)
  for(const x of [len*.105,len*.367,len*.692,len*.896]){
    for(const [a,b] of [[sill+.12,deck-.69],[deck+.17,h-.91]] as const){
      panel(shadow,x,1.78,a-.09,b+.18,.042)
      panel(0xeee9dc,x,1.47,a,b,.065)
      for(const s of [-1,1])panel(0xc5c8c8,x+s*.349,.62,a+.08,b-.13,.08)
      panel(0xf5eee1,x,1.4,b-.51,b-.44,.09)
    }
    ledge(x,2.08,deck-.14,.27,.54)
    ledge(x,1.89,h-.76,.13,.18)
    for(let k=-6;k<=6;k++)panel(iron,x+k*.146,.029,deck+.11,deck+.92,.5)
    for(const y of [deck+.18,deck+.92]){
      panel(iron,x,1.8,y,y+.045,.51)
      for(const s of [-1,1]){
        const u=x+s*.89
        face(iron,at(u,y,.25-s*.25),at(u,y,.25+s*.25),at(u,y+.045,.25+s*.25),at(u,y+.045,.25-s*.25))
      }
    }
  }
}
