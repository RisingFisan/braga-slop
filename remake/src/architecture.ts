// Inferred decorative treatments. Coordinates run along the wall, up from
// the building base and out towards the street, in metres.
export const finishes=['Granite & plaster','Blue azulejo','Green azulejo'] as const
export const balconies=['Individual','Shared','None'] as const
export const roofs=['Red tile','Weathered tile','Flat terrace'] as const
export type Architecture={finish?:typeof finishes[number];roofFinish?:typeof roofs[number];balconies?:typeof balconies[number]}
type Vertex=[number,number,number]
type Face=(tint:number,a:Vertex,b:Vertex,c:Vertex,d:Vertex)=>void
type At=(s:number,y:number,out:number)=>Vertex
const granite=0xbcb4a5,shade=0x897f74,light=0xe6ddca,iron=0x233339,wood=0x24574c
const ivory=0xfff4d8,glass=0x354e60

export function storeys(height:number,floors:number){
  return Math.max(1,Math.min(floors,Math.floor(height/2.5)))
}

export function canBalcony(height:number,levels:number){
  return levels>=2&&height/levels>=2.8
}

export function decorate(finish:NonNullable<Architecture['finish']>,len:number,h:number,levels:number,
  foundation:number,shopTop:number|undefined,at:At,face:Face,rails:typeof balconies[number]='Individual'){
  const tile=finish==='Blue azulejo'?0x255990:finish==='Green azulejo'?0x197568:undefined
  const trim=tile??wood
  function panel(t:number,l:number,r:number,b:number,u:number,d:number){
    face(t,at(l,b,d),at(r,b,d),at(r,u,d),at(l,u,d))
  }
  // Projecting stone and rail caps have a visible soffit and end returns.
  function ledge(t:number,l:number,r:number,b:number,u:number,d:number,back=0){
    panel(t,l,r,b,u,d)
    for(const y of [b,u]) face(y===b?shade:t,at(l,y,back),at(r,y,back),at(r,y,d),at(l,y,d))
    for(const x of [l,r]) face(t,at(x,b,back),at(x,b,d),at(x,u,d),at(x,u,back))
  }
  function diamond(t:number,x:number,y:number,w:number,r:number,d:number){
    face(t,at(x-w,y,d),at(x,y-r,d),at(x+w,y,d),at(x,y+r,d))
  }
  function balcony(l:number,r:number,y:number){
    ledge(granite,l,r,y-.12,y,.61)
    ledge(iron,l,r,y+.91,y+.965,.59,.53)
    panel(iron,l,r,y+.09,y+.13,.56)
    panel(iron,l,r,y+.75,y+.78,.56)
    const n=Math.ceil((r-l)/.17)
    for(let k=0;k<=n;k++){
      const x=l+(r-l)*k/n
      panel(iron,x-.016,x+.016,y,y+.92,.565)
      if(k%2&&k<n) diamond(iron,x,y+.45,.062,.105,.57)
    }
    for(const x of [l,r]){
      for(const z of [.12,.26,.4,.55]) face(iron,at(x,y,z),at(x,y,z+.03),at(x,y+.92,z+.03),at(x,y+.92,z))
      face(iron,at(x,y+.91,0),at(x,y+.91,.58),at(x,y+.97,.58),at(x,y+.97,0))
    }
  }
  ledge(granite,0,len,h-.32,h-.21,.12)
  ledge(light,0,len,h-.21,h-.09,.21)
  ledge(0xb96846,0,len,h-.09,h,.25)
  const n=Math.floor(len/2.55),storey=h/levels
  for(let f=shopTop===undefined?0:1;f<levels;f++){
    const y=Math.max(f*storey,shopTop??-Infinity),top=(f+1)*storey
    if(top-y<2.1) continue
    if(f) ledge(granite,0,len,y,y+.1,.085)
    // Glazed diamond frieze. Keep the plaster colour visible between bays.
    if(tile&&len>.6){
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
    const lintel=Math.min(y+2.55,top-(f===levels-1?.84:.53))
    const rail=f===1&&canBalcony(h,levels)&&rails!=='None'
    if(rail&&rails==='Shared'&&n) balcony(len/(2*n)-.88,len-len/(2*n)+.88,y+.14)
    for(let j=0;j<n;j++){
      const x=(j+.5)*len/n,door=f===0&&j===0
      const bottom=door?foundation:rail?y+.14:y+.73
      const l=x-.54,r=x+.54
      panel(granite,l-.13,r+.13,bottom,lintel+.13,.055)
      panel(shade,l-.045,r+.045,bottom,lintel+.04,.063)
      panel(door?wood:glass,l,r,bottom,lintel,.075)
      ledge(light,l-.18,r+.18,lintel+.09,lintel+.16,.14)
      if(door){
        for(const side of [-1,1]){
          const a=x+side*.26
          panel(0x143c36,a-.205,a+.205,.12,lintel-.14,.09)
          panel(wood,a-.165,a+.165,.18,lintel-.2,.105)
        }
        panel(0xe4b665,x+.055,x+.105,.9,1.04,.12)
        continue
      }
      panel(ivory,x-.026,x+.026,bottom,lintel,.09)
      for(const t of [.34,.68]){
        const v=bottom+(lintel-bottom)*t
        panel(ivory,l,r,v-.018,v+.018,.095)
      }
      if(rail){
        if(rails==='Individual') balcony(x-.88,x+.88,bottom)
      }else{
        ledge(granite,l-.18,r+.18,bottom-.09,bottom+.025,.18)
        for(const side of [-1,1]){
          const a=x+side*.865
          panel(trim,a-.155,a+.155,bottom,lintel,.052)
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
