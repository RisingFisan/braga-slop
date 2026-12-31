// Campo das Hortas, building 825149633. See world/hortas.md for the
// February 2025 evidence. Relief depths and heights are inferred.
type Point=[number,number,number]
type Face=(tint:number,a:Point,b:Point,c:Point,d:Point)=>void
const ashlar=0xb6a28d,shade=0x897763,lip=0xd4c4ac,iron=0x34413d
const paint=0x174137,shutter=0xebeae2,glass=0x283632

export function hortasHouse(len:number,h:number,threshold:(s:number,headLimit:number)=>number|undefined,
  at:(s:number,y:number,out:number)=>Point,face:Face){
  const bay=len/7,mid=len/2
  function panel(t:number,l:number,r:number,b:number,u:number,d:number){
    face(t,at(l,b,d),at(r,b,d),at(r,u,d),at(l,u,d))
  }
  function stone(t:number,x:number,w:number,b:number,u:number,d:number,back=0){
    const l=x-w/2,r=x+w/2
    panel(t,l,r,b,u,d)
    face(shade,at(l,b,back),at(r,b,back),at(r,b,d),at(l,b,d))
    face(lip,at(l,u,d),at(r,u,d),at(r,u,back),at(l,u,back))
    face(t,at(l,b,back),at(l,b,d),at(l,u,d),at(l,u,back))
    face(t,at(r,b,d),at(r,b,back),at(r,u,back),at(r,u,d))
  }
  // Two sloping wings with a narrow ridge. Close the back above the roof.
  function pediment(x:number,w:number,y:number,rise:number,d:number){
    const l=x-w/2,r=x+w/2,u=y+rise
    face(ashlar,at(l,y,d),at(r,y,d),at(x+.03,u,d),at(x-.03,u,d))
    face(shade,at(r,y,0),at(l,y,0),at(x-.03,u,0),at(x+.03,u,0))
    for(const [a,b,c,e] of [[l,y,x,u],[x,u,r,y]] as const){
      face(lip,at(a,b,d+.07),at(c,e,d+.07),at(c,e+.11,d+.07),at(a,b+.11,d+.07))
      face(ashlar,at(a,b+.11,d+.07),at(c,e+.11,d+.07),at(c,e+.11,0),at(a,b+.11,0))
    }
    stone(lip,x,w+.2,y-.14,y,d+.11)
  }
  const deck=h*.48,head=h*.8
  for(let i=0;i<8;i++){
    const x=.33+(len-.66)*i/7
    // At the downhill corner the paving is about .30 m below the base.
    stone(ashlar,x,.45,-.65,h-.45,.135)
    stone(shade,x,.65,-.65,.53,.23)
    stone(lip,x,.61,.53,.65,.25)
    stone(lip,x,.65,h-.68,h-.51,.23)
  }
  for(let i=0;i<7;i++){
    const x=.33+(len-.66)*(i+.5)/7,door=i===2||i===4
    const top=deck-1.42,bottom=door?threshold(x,top):1.22
    if(bottom!==undefined){
      panel(ashlar,x-1.1,x+1.1,bottom,top+.2,.06)
      panel(paint,x-.88,x+.88,bottom,top,.105)
      if(door){
        panel(glass,x-.018,x+.018,bottom,top,.12)
      }else{
        panel(glass,x-.79,x+.79,bottom+.14,top-.12,.115)
        for(let j=-3;j<=3;j++) panel(iron,x+j*.21-.022,x+j*.21+.022,bottom+.14,top-.12,.13)
        for(let j=0;j<3;j++) panel(lip,x-.79,x+.79,top-.23-j*.44,top-.2-j*.44,.14)
        stone(lip,x,2.38,bottom-.15,bottom,.2)
      }
    }
    stone(shade,x,2.4,top+.2,top+.35,.22)
    stone(ashlar,x,2.16,top+.35,deck-.24,.16)
    for(const s of [-1,1]) stone(ashlar,x+s*.94,.34,top+.37,deck-.2,.39)
    // White shutters behind shallow iron balconies, one per bay.
    panel(ashlar,x-1.12,x+1.12,deck,head+.32,.07)
    panel(glass,x-.85,x+.85,deck,head,.1)
    for(const s of [-1,1]) panel(shutter,x+s*.415-.39,x+s*.415+.39,deck,head-.27,.12)
    panel(lip,x-.025,x+.025,deck,head,.14)
    pediment(x,2.64,head+.36,.59,.22)
    stone(ashlar,x,2.6,deck-.24,deck,.7)
    stone(iron,x,2.44,deck+.95,deck+1.01,.67,.61)
    for(let j=-6;j<=6;j++){
      const a=x+j*.2
      panel(iron,a-.018,a+.018,deck,deck+.96,.64)
      if(j%2) face(iron,at(a-.1,deck+.49,.65),at(a,deck+.3,.65),
        at(a+.1,deck+.49,.65),at(a,deck+.68,.65))
    }
    for(const s of [-1,1]){
      const a=x+s*1.2
      stone(iron,a,.06,deck+.95,deck+1.01,.67)
      for(let j=1;j<=3;j++) stone(iron,a,.04,deck,deck+.95,j*.16+.04,j*.16)
    }
  }
  stone(shade,mid,len,h-.5,h-.28,.25)
  stone(lip,mid,len,h-.28,h,.37)
  pediment(mid,3*bay,h+.1,2.42,.31)
  for(const s of [-1,1]){
    const x=mid+s*2.5*bay
    stone(ashlar,x,2*bay-.02,h+.72,h+.87,.2,-.12)
    for(let j=-9;j<=9;j++) stone(lip,x+j*bay/10,.13,h,h+.72,.16,-.09)
    const end=mid+s*(mid-.36)
    stone(ashlar,end,.54,h,h+1,.24,-.19)
    stone(lip,end,.7,h+1,h+1.14,.31,-.26)
  }
}
