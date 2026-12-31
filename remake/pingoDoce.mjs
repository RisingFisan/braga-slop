import {S} from '../src/render/surfaces.js'
import {finishPlain} from './masonry.mjs'

// Inferred from BragaShopping's 2025 fresh counter and checkout photos.
// Fits the owner-corrected 24 x 60 m Pingo Doce plan at level 0, including
// its narrower rear fresh hall. Counters, grocery aisles, chilled cases,
// produce islands and lighting stay inside the lease without any lettering.
export function pingoFitout(b,{box,solid,lamp,lit,sparse,full}){
  const both=[-1,1]
  const green=0x2f6f4c,lime=0x93c962,pearl=0xf6f0e3,cream=0xeee7d8,
    charcoal=0x272b2e,slate=0x3d4446,oakLight=0xb68759,oakDark=0x956840
  const glow=(x,y,z,width,height,color)=>{
    const first=b.tex.length
    b.panel(x,y,z,width,height,color,S.glass)
    lit.push([first,b.tex.length])
  }
  const glowBox=(x,y,z,width,height,depth,color,tag=S.rust)=>{
    const first=b.tex.length
    box(x,y,z,width,height,depth,color,tag)
    lit.push([first,b.tex.length])
  }
  // Fresh-food service counter moved to the left rear wing at z=-39.25.
  const fcX=-8.85,fcW=5.3,fcZ=-39.25,fcD=1.05,fcFront=fcZ+fcD/2
  const fw=-39.832
  solid(fcX,fcZ,fcW,fcD,.9,cream,S.stucco)
  box(fcX,.08,fcFront+.02,fcW,.16,.04,slate,S.stone)
  const panels=4,pw=(fcW-.18)/panels
  for(let i=0;i<panels;i++){
    const cx=fcX-fcW/2+.09+pw*(i+.5)
    box(cx,.47,fcFront+.024,pw-.035,.51,.048,pearl,S.stone)
    box(cx,.71,fcFront+.05,pw-.05,.032,.022,green,S.stucco)
    for(const j of [-1,0,1]){
      const dx=cx+j*.34,y=.45,r=.085,zz=fcFront+.052
      const color=(i+j+4)%3===0?0xd18b54:(i+j+4)%3===1?0x5d8c84:0x6d8fa1
      b.face([dx-r,y,zz],[dx,y-r,zz],[dx+r,y,zz],[dx,y+r,zz],color,S.stucco)
      if(j===0) b.face([dx-.035,y,zz+.002],[dx,y-.035,zz+.002],[dx+.035,y,zz+.002],[dx,y+.035,zz+.002],pearl,S.stucco)
    }
  }
  box(fcX,.94,fcZ,fcW+.05,.075,fcD+.05,pearl,S.stone)
  box(fcX,.985,fcFront+.01,fcW,.032,.055,green,S.stucco)
  const caseX=fcX,caseW=fcW-.34,caseZ=fcZ+.14,caseD=.68,
    caseFront=caseZ+caseD/2,caseBottom=1.02,caseTop=1.64,caseY=(caseBottom+caseTop)/2
  box(caseX,caseBottom,caseZ,caseW,.036,caseD,cream,S.stone)
  // Store glass is opaque. Leave open sightlines between the shelf rails.
  for(const y of [1.235,1.435]) box(caseX,y,caseFront,caseW,.028,.022,0xbfe0e2,S.glass)
  for(const s of both) box(caseX+s*caseW/2,caseY,caseZ,.022,caseTop-caseBottom,caseD,0xbfe0e2,S.glass)
  box(caseX,caseTop,caseZ,caseW,.026,caseD,0xd7e7e5,S.glass)
  const bays=4,pitch=caseW/bays
  for(let i=0;i<=bays;i++)
    box(caseX-caseW/2+i*pitch,caseY,caseFront+.012,.055,caseTop-caseBottom+.02,.06,slate,S.rust)
  for(const y of [1.235,1.435]) box(caseX,y,caseZ,caseW-.12,.024,caseD-.12,0xece6d8,S.stone)
  lamp(caseX,caseTop-.055,caseFront-.09,caseW-.22,.055)
  box(caseX,caseTop+.045,caseFront+.01,caseW+.05,.09,.065,pearl,S.stone)
  box(caseX,caseTop+.135,caseFront+.045,caseW*.62,.135,.032,green,S.stucco)
  const crust=0xdca34f,toast=0xe7bd7d,loaf=0xb57442,cheese=0xf0e2bd
  const levels=[1.045,1.247,1.447],items=sparse?1:full?3:2
  for(let i=0;i<bays;i++){
    const bc=caseX-caseW/2+(i+.5)*pitch
    for(let k=0;k<items;k++){
      const ix=bc+(k-(items-1)/2)*.43
      const h=.125+(i+k)%2*.012
      box(ix,levels[0]+h/2,caseZ+.015,.34,h,.34,[crust,toast,cheese][(i+k)%3],S.stucco)
      box(ix,levels[0]+h+.02,caseZ+.015,.27,.028,.26,[0xf2dcae,0xecc47e,0xf8efd9][(i+k)%3],S.stucco)
      box(ix,levels[1]+.055,caseZ+.015,.34,.11,.29,[cheese,crust,0xe8d3a5][i%3],S.stucco)
      box(ix,levels[1]+.12,caseZ+.015,.27,.02,.22,pearl,S.stucco)
      finishPlain(b,S.stucco,()=>b.cyl(ix,levels[2]+.07,caseZ+.015,.085,.11,.14,[crust,cheese,loaf][(i+k)%3],8))
    }
  }
  // Tiled back wall, shelf and blank menu frames behind the fresh counter.
  box(fcX,1.6,fw,fcW+.1,2.64,.04,0xebe4d5,S.stone)
  box(fcX,2.44,fw+.162,fcW-.1,.09,.24,oakLight,S.woodDeck)
  lamp(fcX,2.37,fw+.252,fcW-.3,.06)
  box(fcX-1.0,2.02,fw+.042,1.15,.62,.055,charcoal,S.rust)
  box(fcX-1.0,2.02,fw+.077,1.05,.52,.025,0xe9e4d1,S.stucco)
  box(fcX+.9,2.02,fw+.042,.86,.56,.055,lime,S.stucco)
  box(fcX+.9,2.02,fw+.077,.78,.47,.025,0xf4f0df,S.stucco)
  // Self-checkout bank keeps its front anchors facing the entrance.
  const ks=1.65,kp=1.04,kz=-2.75,kn=5
  for(let i=0;i<kn;i++){
    const x=ks+i*kp,bx=x-.16,sx=x+.285
    solid(bx,kz,.62,.56,.88,charcoal,S.rust)
    box(bx,.9,kz,.58,.05,.5,slate,S.rust)
    box(bx,.95,kz+.16,.23,.06,.17,0x1b1e20,S.rust)
    glowBox(bx,.984,kz+.185,.11,.008,.07,0xd85846)
    box(bx,1.36,kz-.075,.54,.9,.15,charcoal,S.rust)
    box(bx,1.52,kz+.02,.46,.4,.06,0x1a1d1f,S.rust)
    const screenZ=kz+.052
    glow(bx,1.53,screenZ,.38,.31,0x357fbe)
    glow(bx,1.635,screenZ+.002,.25,.045,0xd9edf5)
    glow(bx,1.505,screenZ+.002,.27,.11,0x5fa4d6)
    glow(bx,1.665,screenZ+.002,.34,.023,0x8fd16a)
    box(bx,1.86,kz+.01,.56,.16,.14,lime,S.stucco)
    box(bx,1.94,kz+.01,.32,.035,.15,0xd7e8bb,S.stucco)
    solid(sx,kz,.28,.52,.74,charcoal,S.rust)
    box(sx,.77,kz,.3,.055,.56,0x313638,S.rust)
    box(sx,.768,kz+.285,.3,.028,.03,lime,S.stucco)
    box(sx+.145,.768,kz,.03,.028,.54,lime,S.stucco)
  }
  // Wooden service counter and wellbeing shelving on the right rear wall.
  const rcX=8.85,rcW=5.3,rcZ=-39.25,rcD=.58,rcFront=rcZ+rcD/2
  solid(rcX,rcZ,rcW,rcD,.9,oakLight,S.woodDeck)
  box(rcX,.945,rcZ,rcW+.05,.08,rcD+.05,0x3a3c38,S.stone)
  box(rcX,.08,rcFront+.02,rcW,.16,.04,0x584331,S.woodDeck)
  const slats=Math.floor((rcW-.1)/.16)
  for(let i=0;i<slats;i++)
    box(rcX-rcW/2+.12+i*.16,.51,rcFront+.025,.095,.68,.045,i%2?oakLight:oakDark,S.woodDeck)
  box(10.2,1.045,rcZ+.06,.13,.12,.13,charcoal,S.rust)
  box(10.2,1.25,rcZ,.5,.32,.055,charcoal,S.rust)
  glow(10.2,1.26,rcZ+.032,.41,.23,0x77b1c8)
  box(8.3,1.03,rcZ+.2,.19,.1,.17,charcoal,S.rust)
  glowBox(8.3,1.09,rcZ+.2,.13,.02,.1,0x9ed36a)
  // Slatted feature panel behind the left half of the rear-right counter.
  const spX=7.6,spW=2.5,spZ=-39.83
  box(spX,1.65,spZ,spW,2.95,.05,0x6c5238,S.woodDeck)
  const slatCount=Math.floor((spW-.1)/.147)
  for(let i=0;i<slatCount;i++)
    box(spX-spW/2+.12+i*.147,1.68,spZ+.038,.088,2.78,.065,i%2?0xb28456:0xa57649,S.woodDeck)
  box(spX,3.08,spZ+.04,spW,.07,.09,0x584331,S.woodDeck)
  // White wellbeing shelving, lit and stocked without any lettering.
  const phX=10.3,phW=2.35,phZ=-39.83
  box(phX,2.19,phZ,phW,2.56,.05,0xe9ece6,S.stucco)
  box(phX,3.46,phZ+.09,phW,.1,.14,green,S.stucco)
  const shelfY=[1.32,1.78,2.24,2.7,3.16]
  const goodsCount=sparse?4:full?10:7
  for(const y of shelfY){
    box(phX,y,phZ+.15,phW-.12,.034,.24,pearl,S.stone)
    lamp(phX,y-.052,phZ+.2,phW-.24,.045)
    if(y===shelfY[shelfY.length-1]) continue
    for(let i=0;i<goodsCount;i++){
      const gx=phX-phW/2+.18+i*((phW-.36)/Math.max(1,goodsCount-1))
      const h=.15+((i*7+Math.round(y*10))%5)*.022
      const c=[0xf6f5ef,0x4e8fb7,0x74a877,0xdd9a52,0xc86558,0xe6d6ae][(i+Math.round(y*10))%6]
      box(gx,y+.018+h/2,phZ+.16,.13,h,.14,c,S.stucco)
    }
  }
  // Low timber display table beside the left window, stacked with packs.
  const tbX=-5.3,tbZ=-2.25,tbW=1.55,tbD=1.1
  solid(tbX,tbZ,tbW,tbD,.82,oakLight,S.woodDeck)
  box(tbX,.86,tbZ,tbW+.08,.07,tbD+.08,0xb98252,S.woodDeck)
  box(tbX,.2,tbZ+tbD/2+.02,tbW-.14,.34,.04,0x4b4037,S.woodDeck)
  const rows=sparse?1:full?4:3,cols=4
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
    const px=tbX-.54+c*.36,pz=tbZ+(r-(rows-1)/2)*.24
    for(let k=0;k<2;k++){
      const y=.895+.105+k*.21,xx=px+(k?.012:-.012)
      box(xx,y,pz,.265,.205,.18,(r+c+k)%2?0x243848:0x2e3c47,S.stucco)
      box(xx,y+.062,pz+.093,.205,.052,.006,0xe9e2d0,S.stucco)
      box(xx,y-.015,pz+.097,.085,.05,.006,[0xc8974d,0x4d84aa,0x9b4d3f][(r+c+k)%3],S.stucco)
    }
  }
  // Main-hall grocery gondolas: six columns, three blocks and clear cross
  // aisles. The central aisle and both side aisles stay open to the rear.
  const goodsPalette=[0xb45042,0x417574,0xdbc29a,0x4a6584,0xe29b49,0x913e55,0xf2e7cf,0x6b8f5e,0x8a6c9e]
  const gondolaY=[.38,.78,1.18,1.58]
  const columns=[-9,-5.7,-2.4,2.4,5.7,9]
  const blocks=[-9,-18.6,-28.2]
  const glen=6.8,gw=1.16
  const pick=(i,list)=>list[((i%list.length)+list.length)%list.length]
  for(let ci=0;ci<columns.length;ci++) for(const cz of blocks){
    const cx=columns[ci]
    solid(cx,cz,gw,glen,.16,slate,S.stone)
    box(cx,1.02,cz,.12,1.72,glen-.08,0x39463f,S.stucco)
    box(cx,1.92,cz,gw-.04,.06,glen+.02,green,S.stucco)
    for(const e of both){
      const ze=cz+e*(glen/2-.05)
      box(cx,1.04,ze,gw-.12,1.68,.08,cream,S.stone)
      box(cx,1.88,ze,gw-.08,.22,.1,green,S.stucco)
    }
    const usable=glen-.42,step=sparse?1.45:full?.78:1.05
    const count=Math.max(2,Math.floor(usable/step)),seg=usable/count
    for(const s of both) for(let j=0;j<gondolaY.length;j++){
      const sy=gondolaY[j],base=sy+.022
      box(cx+s*.305,sy,cz,.47,.04,glen-.16,0xefe8d8,S.stone)
      box(cx+s*.545,sy+.03,cz,.024,.075,glen-.2,0xc9bfa9,S.stone)
      for(let k=0;k<count;k++){
        const z=cz-usable/2+(k+.5)*seg
        const h=.19+((ci+s*2+j*3+k*5+12)%4)*.03
        const c=pick(ci*2+j*3+k*5+s+7*Math.abs(Math.round(cz)+28),goodsPalette)
        box(cx+s*.30,base+h/2,z,.34,h,Math.max(.18,seg*.78),c,S.stucco)
      }
    }
  }
  // Narrower rear fresh hall: glazed-feel chilled banks along both side walls,
  // two low produce-island rows and stocked racks against the back wall.
  const coldPalette=[0xdce7ee,0x4d86a8,0x6fa26e,0xe6dcc2,0xbf5b4f,0x87b7c9,0xf0e7c8]
  const chiller=(side,zc,len)=>{
    const cx=side*5.445
    solid(cx,zc,.82,len,.3,charcoal,S.rust)
    box(side*5.69,1.16,zc,.2,1.78,len-.04,0x344247,S.rust)
    for(const e of both) box(side*5.43,1.16,zc+e*(len/2-.035),.72,1.78,.07,0x2d3639,S.rust)
    box(side*5.42,2.14,zc,.78,.26,len,0x2c4145,S.rust)
    glowBox(side*5.02,1.97,zc,.03,.055,len-.18,0xd7eef5)
    for(const e of [-1,0,1]) box(side*5.045,1.14,zc+e*(len/2-.04),.07,1.84,.07,0x273033,S.rust)
    const usable=len-.34,step=sparse?1.55:full?.8:1.05
    const count=Math.max(2,Math.floor(usable/step)),seg=usable/count
    for(const y of [.4,.8,1.2,1.6]){
      box(side*5.25,y,zc,.44,.035,len-.15,0xc7d1cf,S.stone)
      const base=y+.018
      for(let k=0;k<count;k++){
        const z=zc-usable/2+(k+.5)*seg
        const h=.2+((k+Math.round(y*10))%4)*.035
        const c=pick(k+Math.round(y*10)+side+9,coldPalette)
        box(side*5.21,base+h/2,z,.34,h,Math.max(.18,seg*.78),c,S.stucco)
      }
    }
  }
  for(const side of both) for(const zc of [-45.1,-49.7,-54.3]) chiller(side,zc,4.2)
  const fruitPalette=[0xe9aa2a,0x93aa33,0xc6412d,0xf9842a,0x609638,0xf6d34a,0xd83421,0x6e3b6e]
  const produce=(cx,cz,len)=>{
    solid(cx,cz,1.16,len,.2,charcoal,S.rust)
    box(cx,.54,cz,1.1,.68,len-.05,oakDark,S.woodDeck)
    for(const s of both) box(cx+s*.55,.94,cz,.06,.16,len,0x51382a,S.woodDeck)
    for(const e of both) box(cx,.94,cz+e*(len/2-.035),1.12,.16,.07,0x51382a,S.woodDeck)
    const usable=len-.34,step=sparse?1.55:full?.85:1.1
    const count=Math.max(2,Math.floor(usable/step)),seg=usable/count
    for(const s of both){
      const x=cx+s*.275
      for(let k=0;k<count;k++){
        const z=cz-usable/2+(k+.5)*seg
        const c=pick(k+(s===1?3:0)+Math.round(cx*3)+Math.round(cz)+80,fruitPalette)
        box(x,1.0,z,.47,.15,Math.max(.3,seg-.09),0x5b3f29,S.woodDeck)
        box(x,1.085,z,.42,.11,Math.max(.24,seg*.75),c,S.stucco)
        const off=Math.min(.34,seg*.22)
        for(const [dx,dz] of [[-.1,-off],[.1,-off],[-.1,off],[.1,off]])
          finishPlain(b,S.stucco,()=>b.cyl(x+dx,1.17,z+dz,.065,.06,.08,c,6))
      }
    }
  }
  for(const cx of [-2.35,2.35]) for(const cz of [-46.3,-52.7]) produce(cx,cz,4.2)
  const backRack=x=>{
    const zc=-59.57
    solid(x,zc,2.5,.5,.3,charcoal,S.rust)
    box(x,1.18,-59.8,2.5,1.8,.07,0x35474a,S.rust)
    box(x,2.14,-59.62,2.5,.26,.18,green,S.stucco)
    glowBox(x,1.99,-59.38,2.28,.07,.06,0xd7eef5)
    const usable=2.22,step=sparse?.75:full?.43:.55
    const count=Math.max(2,Math.floor(usable/step)),seg=usable/count
    for(const y of [.4,.8,1.2,1.6]){
      box(x,y,-59.55,2.38,.035,.42,0xc7d1cf,S.stone)
      const base=y+.018
      for(let k=0;k<count;k++){
        const gx=x-usable/2+(k+.5)*seg
        const h=.2+((k+Math.round(y*10))%4)*.035
        const c=pick(k+Math.round(y*10)+Math.round(x*2)+9,coldPalette)
        box(gx,base+h/2,-59.51,Math.max(.16,seg*.78),h,.32,c,S.stucco)
      }
    }
  }
  backRack(-3.45);backRack(3.45)
  // Front lamps keep their original positions; linear strips light the hall.
  for(const [x,z,length] of [[-1.8,-.9,4.2],[-1.4,-4.8,4.6],[4.5,-1.5,2.2],[4.5,-4.9,2.4]])
    lamp(x,5.57,z,length,.18)
  for(const cz of blocks) for(const x of [0,4.05,-4.05,7.35,-7.35,10.7,-10.7])
    lamp(x,5.57,cz,.22,5.4)
  for(const z of [-4.6,-13.8,-23.4,-34.2]) lamp(0,5.57,z,20.8,.22)
  for(const z of [-46.3,-52.7]) for(const x of [0,3.95,-3.95]) lamp(x,5.57,z,.22,3.8)
  for(const z of [-42,-49.5,-57.4]) lamp(0,5.57,z,10.2,.22)
}
