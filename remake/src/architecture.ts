// Inferred decorative treatments. Coordinates run along the wall, up from
// the building base and out towards the street, in metres.
export const finishes=['Granite & plaster','Blue azulejo','Green azulejo','Arched granite','Arched granite & red iron',
  'Granite shopfront','Pediment shop','Flat shop','Ribbon windows'] as const
export const balconies=['Individual','Shared','None'] as const
export const roofs=['Red tile','Weathered tile','Flat terrace'] as const
export type SecondFront={front:number[];fraction:number;tint:number;finish:typeof finishes[number];storeys:number;balconies:typeof balconies[number]}
export const tiles=['Cobalt','Ochre','Glazed'] as const
export type Frontage={front:number[];bays:number;centreRail?:number;pediment?:boolean;tiles?:typeof tiles[number]}
export type Architecture={finish?:typeof finishes[number];roofFinish?:typeof roofs[number];balconies?:typeof balconies[number]
  secondFront?:SecondFront;balconyStorey?:number;ironTint?:number;trimTint?:number;frontage?:Frontage}
type Vertex=[number,number,number]
type Face=(tint:number,a:Vertex,b:Vertex,c:Vertex,d:Vertex)=>void
type At=(s:number,y:number,out:number)=>Vertex
const granite=0xbcb4a5,shade=0x897f74,light=0xe6ddca,wood=0x24574c
const ivory=0xfff4d8,glass=0x354e60

export function storeys(height:number,floors:number){
  return Math.max(1,Math.min(floors,Math.floor(height/2.5)))
}

export function canBalcony(height:number,levels:number){
  return levels>=2&&height/levels>=2.8
}

export function decorate(finish:NonNullable<Architecture['finish']>,len:number,h:number,levels:number,
  threshold:(s:number,headLimit:number)=>number|undefined,shopTop:number|undefined,at:At,face:Face,rails:typeof balconies[number]='Individual',
  plaster=ivory,balconyStorey=1,ironTint?:number,trimTint?:number,frontage?:Frontage){
  const tile=finish==='Blue azulejo'?0x255990:finish==='Green azulejo'?0x197568:undefined
  const red=finish==='Arched granite & red iron'
  const arched=red||finish==='Arched granite'
  const iron=ironTint??(red?0x842f32:0x233339)
  const trim=trimTint??granite
  function panel(t:number,l:number,r:number,b:number,u:number,d:number){
    face(t,at(l,b,d),at(r,b,d),at(r,u,d),at(l,u,d))
  }
  // Projecting stone and rail caps have a visible soffit and end returns.
  function ledge(t:number,l:number,r:number,b:number,u:number,d:number,back=0){
    panel(t,l,r,b,u,d)
    face(shade,at(l,b,back),at(r,b,back),at(r,b,d),at(l,b,d))
    face(t,at(l,u,d),at(r,u,d),at(r,u,back),at(l,u,back))
    face(t,at(l,b,back),at(l,b,d),at(l,u,d),at(l,u,back))
    face(t,at(r,b,d),at(r,b,back),at(r,u,back),at(r,u,d))
  }
  function diamond(t:number,x:number,y:number,w:number,r:number,d:number){
    face(t,at(x-w,y,d),at(x,y-r,d),at(x+w,y,d),at(x,y+r,d))
  }
  function railBar(l:number,r:number,b:number,u:number,d:number){
    panel(iron,l,r,b,u,d)
    face(iron,at(r,b,d),at(l,b,d),at(l,u,d),at(r,u,d))
  }
  function balcony(l:number,r:number,y:number){
    ledge(granite,l,r,y-.12,y,.61)
    ledge(iron,l,r,y+.91,y+.965,.59,.53)
    railBar(l,r,y+.09,y+.13,.56)
    railBar(l,r,y+.75,y+.78,.56)
    const n=Math.ceil((r-l)/.17)
    for(let k=0;k<=n;k++){
      const x=l+(r-l)*k/n
      railBar(x-.016,x+.016,y,y+.92,.565)
      if(k%2&&k<n){
        diamond(iron,x,y+.45,.062,.105,.57)
        face(iron,at(x+.062,y+.45,.57),at(x,y+.45-.105,.57),at(x-.062,y+.45,.57),at(x,y+.45+.105,.57))
      }
    }
    for(const x of [l,r]){
      for(const z of [.12,.26,.4,.55]){
        face(iron,at(x,y,z),at(x,y,z+.03),at(x,y+.92,z+.03),at(x,y+.92,z))
        face(iron,at(x,y,z+.03),at(x,y,z),at(x,y+.92,z),at(x,y+.92,z+.03))
      }
      face(iron,at(x,y+.91,0),at(x,y+.91,.58),at(x,y+.97,.58),at(x,y+.97,0))
      face(iron,at(x,y+.91,.58),at(x,y+.91,0),at(x,y+.97,0),at(x,y+.97,.58))
    }
  }
  // Shallow segmental heads above a straight jamb. Separate layers keep
  // the stone surround, painted frame and glass readable at street level.
  function archedBay(x:number,base:number,head:number,ground:boolean,door:boolean){
    const w=ground&&!door?.84:.57
    const rise=.16
    function surround(t:number,width:number,top:number,d:number){
      const point=(k:number,dy:number)=>at(x+width*(k/4-1),top+dy,d)
      const curve=(k:number)=>point(k,rise*(1-(k/4-1)**2))
      for(let k=0;k<8;k++)
        face(t,point(k,base-top),point(k+1,base-top),curve(k+1),curve(k))
    }
    surround(0x9b9080,w+.21,head+.21,.059)
    surround(trim,w+.16,head+.16,.069)
    surround(ground?iron:ivory,w+.065,head+.055,.079)
    surround(door?0x532e2b:glass,w,head,.089)
    ledge(granite,x-.096,x+.096,head+.18,head+.41,.116)
    if(door){
      for(const side of [-1,1]){
        const mid=x+side*.27
        panel(0x744137,mid-.21,mid+.21,base+.18,head-.12,.101)
        panel(0x4c2827,mid-.16,mid+.16,base+.25,head-.2,.111)
      }
      panel(0xc39553,x+.055,x+.105,base+.9,base+1.04,.124)
    }else{
      if(ground){
        // Frosted lower panes and a recessed transom behind the mullions.
        panel(0x65818a,x-w,x+w,base,head-.35,.091)
        panel(0x8c9c99,x-w,x+w,base,base+.5,.093)
        for(const side of [-1,1]){
          const a=x+side*w*.5
          panel(0x849da4,a-.31,a-.25,base+.54,head-.39,.095)
        }
      }
      const paint=ground?iron:ivory
      panel(paint,x-.029,x+.029,base,head+rise,.097)
      for(const y of ground?[head-.32]:[base+(head-base)*.46,head-.31])
        panel(paint,x-w,x+w,y-.024,y+.024,.101)
      ledge(granite,x-w-.21,x+w+.21,base-.09,base+.025,.18)
    }
  }
  function windowBox(x:number,y:number){
    ledge(0x26554a,x-.39,x+.39,y+.68,y+.9,.52,.22)
    ledge(0x386754,x-.42,x+.42,y+.87,y+.93,.54,.2)
    for(let i=-2;i<=2;i++){
      const u=x+i*.14,v=y+1.01+.045*Math.cos(i*3)
      diamond(i%2?0x536e37:0x344c29,u,v,.15,.17,.48)
      diamond(i%2?0xb65357:0xe49383,u+.04,v+.08,.047,.05,.49)
    }
  }
  // The garden shops have a high central fascia. Its shallow ogee profile
  // is built from solid strips rather than a sign texture.
  function pediment(){
    const start=len*.16,end=len-start,w=end-start
    const profile=(u:number)=>h+.14+Math.min(1.45,w*.22)*Math.sin(Math.PI*u)**.52
    for(let i=0;i<20;i++){
      const a=i/20,b=(i+1)/20,l=start+a*w,r=start+b*w,y=profile(a),z=profile(b)
      face(plaster,at(l,h-.2,.1),at(r,h-.2,.1),at(r,z,.1),at(l,y,.1))
      face(shade,at(l,y-.12,.15),at(r,z-.12,.15),at(r,z,.15),at(l,y,.15))
      face(light,at(l,y,.19),at(r,z,.19),at(r,z,-.11),at(l,y,-.11))
      face(plaster,at(l,y,-.11),at(r,z,-.11),at(r,h-.2,-.11),at(l,h-.2,-.11))
    }
  }
  const shaped=finish==='Pediment shop',flat=finish==='Flat shop',ribbon=finish==='Ribbon windows'
  const commercial=shaped||flat||ribbon||finish==='Granite shopfront'||!!tile
  if(shaped&&len>3.6&&levels===1) pediment()
  if(frontage?.pediment){
    // Narrow triangular attic over the central bay of the tiled corner house.
    const mid=len/2,w=Math.min(len*.13,1.42)
    ledge(trim,0,len,h,h+.54,.11)
    ledge(shade,0,len,h+.54,h+.64,.18)
    for(let i=0;i<2;i++){
      const a=mid+(i-1)*w,b=a+w,ya=h+(i?.98:.03),yb=h+(i?.03:.98)
      face(trim,at(a,h,.22),at(b,h,.22),at(b,yb,.22),at(a,ya,.22))
      face(light,at(a,ya,.25),at(b,yb,.25),at(b,yb+.1,.25),at(a,ya+.1,.25))
      face(trim,at(a,ya+.1,.25),at(b,yb+.1,.25),at(b,yb+.1,-.38),at(a,ya+.1,-.38))
    }
    panel(shade,mid-.3,mid+.3,h+.04,h+.46,.24)
    panel(iron,mid-.23,mid+.23,h+.04,h+.4,.25)
  }
  ledge(granite,0,len,h-.32,h-.21,.12)
  ledge(light,0,len,h-.21,h-.09,.21)
  ledge(flat||ribbon?shade:shaped?plaster:0xb96846,0,len,h-.09,h,.25)
  // Narrow houses opposite Largo do Paço have paired sash windows.
  const paired=commercial&&len>=3.6&&len<5.1
  const n=frontage?.bays??(len<2.1?0:paired?2:Math.max(1,Math.floor(len/(arched?2.25:2.55))))
  const storey=h/levels
  if(!n) return
  // Each pane stops at its own local sill. No long glass baseline cutting
  // through the sloping footway, and no new traversable doorway.
  if(commercial&&shopTop===undefined){
    const bays=frontage?.bays??Math.max(1,Math.round(len/(shaped?8:flat?5:3.55)))
    const bay=len/bays,head=storey-(levels===1?.58:.36)
    for(let i=0;i<bays;i++){
      const x=(i+.5)*bay,w=bay*(shaped?.335:.42)
      const bottom=threshold(x,head)
      if(bottom===undefined) continue
      const jamb=shaped?0x986633:flat?0x454549:trim
      const l=x-w,r=x+w
      panel(jamb,l-.13,r+.13,bottom,head+.095,.052)
      panel(0x1a292f,l,r,bottom,head,.068)
      const sill=bottom+.18,transom=Math.max(sill+.95,head-.48)
      const bars=Math.max(2,Math.round(2*w/1.05)),pane=2*w/bars
      for(let j=0;j<bars;j++){
        const a=l+j*pane,b=a+pane
        panel(j%2?0x344953:0x293f48,a+.04,b-.04,sill,transom-.035,.076)
        panel(0x53646b,a+.04,b-.04,transom+.03,head-.045,.077)
        panel(0x203535,a+.04,b-.04,sill,sill+.23,.08)
      }
      if(i===(frontage?Math.floor(bays/2):0)){
        const half=Math.min(.52,w-.08)
        panel(wood,x-half,x+half,bottom,transom,.087)
        panel(0x233d46,x-half+.055,x+half-.055,bottom+.17,transom-.057,.095)
        panel(0xe4b665,x+half-.14,x+half-.1,bottom+.91,bottom+1.05,.112)
      }
      ledge(jamb,l-.16,r+.16,head+.08,head+.18,.155)
      if(shaped||flat){
        for(const a of [l-.11,r+.11]){
          ledge(flat?shade:0xc38f44,a-.075,a+.075,bottom,head+.07,.142)
          ledge(light,a-.095,a+.095,head-.08,head+.07,.175)
        }
      }
      if(flat&&head-bottom>2.65){
        face(0x363839,at(l,head,.04),at(r,head,.04),at(r,head-.28,.78),at(l,head-.28,.78))
        panel(0x272b2f,l,r,head-.4,head-.28,.78)
      }
    }
  }
  if(ribbon){
    for(let f=1;f<levels;f++){
      const y=f*storey+storey*.26,top=y+storey*.43
      panel(0x5d483f,0,len,y,top,.046)
      const count=Math.max(1,Math.round(len/2.5))
      for(let i=0;i<count;i++){
        const x=(i+.5)*len/count,w=len/count*.35
        panel(0xc8c1af,x-w,x+w,y+.06,top-.06,.063)
        panel(i%3?glass:0x596c73,x-w+.045,x+w-.045,y+.11,top-.11,.079)
        panel(0x9ba5a4,x-.024,x+.024,y+.06,top-.06,.085)
      }
      ledge(shade,0,len,y-.07,y,.095)
    }
    return
  }
  for(let f=shopTop===undefined&&!commercial?0:1;f<levels;f++){
    const y=Math.max(f*storey,shopTop??-Infinity),top=(f+1)*storey
    if(top-y<2.1) continue
    if(f) ledge(granite,0,len,y,y+.1,.085)
    // Glazed diamond frieze. Keep the plaster colour visible between bays.
    if(tile&&len>.6&&!frontage?.tiles){
      const band=top-(f===levels-1?.51:.19)
      panel(ivory,0,len,band-.15,band+.15,.018)
      const count=Math.ceil(len/.32),w=len/count
      for(let i=0;i<count;i++){
        const x=(i+.5)*w
        diamond(tile,x,band,w*.5,.135,.024)
        diamond(ivory,x,band,w*.21,.062,.03)
        diamond(0xe3aa45,x,band,w*.095,.03,.036)
        if(i) for(const dy of [-.093,.093]) diamond(tile,x-w/2,band+dy,w*.16,.044,.024)
      }
    }
    const standardHead=Math.min(y+2.55,top-(f===levels-1?.84:.53))
    const allRails=f===balconyStorey&&canBalcony(h,levels)&&rails!=='None'
    const railWidth=Math.min(.88,len/(2*n)-.035)
    if(allRails&&rails==='Shared') balcony(len/(2*n)-railWidth,len-len/(2*n)+railWidth,y+.14)
    for(let j=0;j<n;j++){
      const x=(j+.5)*len/n
      const centreRail=frontage?.centreRail===f&&j===(n-1)/2
      const rail=allRails||centreRail
      const door=f===0&&j===(arched&&!red?n-1:0)
      const headLimit=top-(arched?.42:.29)
      const bottom=door?threshold(x,headLimit):rail?y+.14:y+.73
      if(bottom===undefined) continue
      const lintel=door?Math.min(bottom+2.38,headLimit):standardHead
      if(arched){
        const sill=f===0&&!door?.34:bottom
        archedBay(x,sill,lintel-.16,f===0,door)
        if(rail){
          if(rails==='Individual'||centreRail) balcony(x-railWidth,x+railWidth,bottom)
          for(const side of [-1,1]){
            const a=x+side*.64
            ledge(shade,a-.082,a+.082,bottom-.37,bottom-.12,.22)
            ledge(granite,a-.105,a+.105,bottom-.25,bottom-.12,.42)
          }
          if(!red) windowBox(x,bottom)
        }
        continue
      }
      const l=x-.54,r=x+.54
      panel(trim,l-.13,r+.13,bottom,lintel+.13,.055)
      panel(shade,l-.045,r+.045,bottom,lintel+.04,.063)
      panel(door?wood:glass,l,r,bottom,lintel,.075)
      ledge(trimTint??light,l-.18,r+.18,lintel+.09,lintel+.16,.14)
      if(door){
        for(const side of [-1,1]){
          const a=x+side*.26
          panel(0x143c36,a-.205,a+.205,bottom+.12,lintel-.14,.09)
          panel(wood,a-.165,a+.165,bottom+.18,lintel-.2,.105)
        }
        panel(0xe4b665,x+.055,x+.105,bottom+.9,bottom+1.04,.12)
        continue
      }
      panel(ivory,x-.026,x+.026,bottom,lintel,.09)
      if(commercial){
        for(const edge of [l,r]) panel(ivory,edge-.025,edge+.025,bottom,lintel,.091)
        panel(ivory,l,r,lintel-.055,lintel,.092)
        if(frontage?.tiles==='Cobalt'){
          for(const u of [x-.27,x+.27]) panel(ivory,u-.013,u+.013,bottom,lintel,.091)
        }
      }
      for(const t of [.34,.68]){
        const v=bottom+(lintel-bottom)*t
        panel(ivory,l,r,v-.018,v+.018,.095)
      }
      if(rail){
        if(rails==='Individual'||centreRail) balcony(x-railWidth,x+railWidth,bottom)
      }else{
        ledge(granite,l-.18,r+.18,bottom-.09,bottom+.025,.18)
        if(commercial) continue
        for(const side of [-1,1]){
          const a=x+side*.865
          panel(wood,a-.155,a+.155,bottom,lintel,.052)
          for(let k=1;k<10;k++){
            const v=bottom+(lintel-bottom)*k/10
            panel(0x162f3d,a-.11,a+.11,v-.009,v+.009,.06)
          }
          for(const t of [.1,.5,.9]){
            const v=bottom+(lintel-bottom)*t
            panel(iron,a-.13,a+.13,v-.018,v+.018,.065)
          }
        }
      }
    }
  }
}
