import {S} from '../src/render/surfaces.js'
import {finishPlain} from './masonry.mjs'

const cream=0xffefd7,iron=0x26282a,wood=0xb88b60,glass=0xafd8de,steel=0xc6c6bd
const both=[-1,1]

// A material controls the fascia, stall apron and jambs. Display furniture is
// independent, so editing a shop's finish never changes the entrance width.
export function shopDetails(q,tenant,b,{box,lamp,lit,solid}){
  const {w,d}=q,h=w/2,{tint,category,frontage,stock}=tenant
  const dining=category==='Dining',fashion=category==='Fashion'
  const full=stock==='Full',sparse=stock==='Sparse'
  const corner=frontage==='Corner',recess=frontage==='Recessed'?.85:0
  const openEdge=corner&&dining&&(
    q.key==='store/minho/0-a-ritinha'?6:q.key==='store/nova/2-pizza-hut'?2:null)
  const finish=tenant.finish??(dining?['Oak','Metal','Slats','Stone'][Math.abs(Math.round(q.u))%4]:
    fashion?'Stone':category==='Home'?'Oak':'Metal')
  const display=tenant.display??(dining&&finish==='Metal'?'Open':'Showcase')
  const tag=finish==='Metal'?S.rust:finish==='Stone'||finish==='Tile'?S.stone:S.woodDeck
  const trim=finish==='Metal'?iron:finish==='Stone'?0xd8cdbc:wood

  function facing(x,y,z,width,height){
    if(finish==='Slats'){
      const count=Math.min(60,Math.floor(width/.134))
      for(let j=0;j<count;j++) b.panel(x+width*((j+.5)/count-.5),y,z,width/count*.24,height,0x684128,S.door)
    }else if(finish==='Tile'){
      const n=Math.min(46,Math.round(width/.214)),rows=4
      const a=width/n*.48,r=height/rows*.48
      for(let j=0;j<n;j++) for(let k=0;k<rows;k++){
        const u=x+width*((j+.5)/n-.5),v=y+height*((k+.5)/rows-.5)
        const c=[0x6a8180,0xad7553,0xa69b85,0xc0ad8e,0x697f99][(j+3*k)%5]
        b.panel(u,v,z,2*a,2*r,0xf5e7cc,S.stone)
        const diamond=(a,r,t,color)=>b.face([u-a,v,t],[u,v-r,t],[u+a,v,t],[u,v+r,t],color,S.stone)
        if((j+2*k)%3===0) b.panel(u,v,z+.003,a*1.52,r*1.52,c,S.stone)
        else diamond(a,r,z+.003,c)
        if((j+k)%3!==0) diamond(a*.54,r*.54,z+.006,cream)
        else b.panel(u,v,z+.006,a*.76,r*.76,cream,S.stone)
      }
    }else if(finish==='Metal'){
      for(let j=1;j<=3;j++) b.panel(x,y+height*(j/4-.5),z,width,.014,iron,S.rust)
    }
  }

  function pendants(){
    const n=Math.min(7,Math.max(3,Math.floor(w/1.1)))
    for(let i=0;i<n;i++){
      const x=w*.86*((i+.5)/n-.5)
      if(openEdge===6&&Math.abs(x+.41)<.64) continue
      box(x,2.88,-.65,.016,.69,.016,iron)
      finishPlain(b,S.rust,()=>b.cyl(x,2.48,-.65,.046,.202,.24,iron,10,S.rust))
      lamp(x,2.36,-.65,.17,.17)
    }
  }

  // Open sightlines between narrow edge highlights stand in for clear glass.
  function casework(x,z,width,base){
    for(const s of [-1,0,1]) box(x+s*width*.49,base+.24,z,.021,.48,.025,glass,S.glass)
    for(const v of [z,z-.44]) box(x,base+.47,v,width,.035,.038,glass,S.glass)
    for(const side of both) box(x+side*width*.49,base+.47,z-.22,.026,.03,.45,glass,S.glass)
    const n=Math.max(2,Math.min(14,Math.floor(width/(sparse?.84:full?.32:.48))))
    for(let j=0;j<n;j++){
      const u=x+width*((j+.5)/n-.5)
      box(u,base+.035,z-.21,width/n*.93,.07,.37,0x7d807b)
      const c=[0x9c5030,0xdfb162,0x628245,0xb8522e][j%4]
      if(full){
        for(const y of [.12,.31]){
          box(u,base+y-.046,z-.215,width/n*.98,.017,.405,steel,S.glass)
          finishPlain(b,S.stucco,()=>b.cyl(u,base+y,z-.21,.096,.118,.082,c,7,S.stucco))
        }
      }else box(u,base+.12,z-.21,width/n*.79,.105,.29,c,S.stucco)
    }
    lamp(x,base+.451,z-.35,width-.035,.043)
  }

  function menus(span=w){
    const count=Math.min(5,Math.max(2,Math.floor(span/2)))
    const width=Math.min(span*.79/count,1.56)
    for(const s of both) box(s*width*count*.38,3.015,-1.47,.038,.395,.038,iron)
    for(let i=0;i<count;i++){
      const u=width*(i-(count-1)/2)
      box(u,2.47,-1.47,width-.018,.76,.072,iron)
      const start=b.tex.length
      b.panel(u,2.47,-1.427,width-.092,.677,i%2?0xebe4cc:0xf6efdb,S.glass)
      lit.push([start,b.tex.length])
      b.panel(u-width*.215,2.47,-1.418,width*.34,.43,[tint,0xca8040,0x577657][i%3],S.stucco)
      for(let k=0;k<4;k++) b.panel(u+width*.19,2.63-k*.1,-1.416,width*(k%2?.28:.36),.033,iron,S.rust)
    }
  }

  // The return closes the exposed side of the lease at counter height.
  // Leave the upper part open, including the sightline to the back counter.
  function bakery(width,rear){
    box(0,.334,-.39,width,.668,.76,tint,S.woodDeck)
    box(0,.07,-.39,width+.012,.14,.77,steel)
    box(-width*.154,.852,-.39,width*.46,.38,.76,tint,S.woodDeck)
    box(-width*.154,1.05,-.39,width*.46,.045,.79,iron)
    casework(width*.268,-.035,width*.38,.67)
    const x=-width*.44
    box(x,.8,-.37,width*.135,1.36,.74,iron)
    const start=b.tex.length
    b.panel(x,.855,.008,width*.116,1.095,0xf6edcd,S.glass)
    lit.push([start,b.tex.length])
    for(let i=0;i<4;i++) box(x,.298+i*.277,.017,width*.116,.022,.038,steel)
    box(x,.863,.025,.026,1.1,.029,iron)
    b.in(-h+.015,0,(rear-.79)/2,Math.PI/2,()=>{
      const length=-rear-.79
      box(0,.34,-.4,length,.68,.8,tint,S.woodDeck)
      casework(0,-.013,length,.68)
    })
    box(-.41,2.1,-.58,1.04,2.09,.21,steel)
    // Rear preparation shelf and ovens visible through the counter return.
    for(const side of both) for(const j of [0,1]){
      const x=side*width*.409
      box(x,1.83+j*.56,rear+.21,.79,.54,.36,steel)
      box(x,1.82+j*.56,rear+.401,.68,.39,.038,iron)
      box(x,1.99+j*.56,rear+.432,.57,.038,.045,steel)
    }
    box(h-.64,.51,(rear-.8)/2,.81,1.02,-rear-.8,tint,S.woodDeck)
    box(h-.64,1.04,(rear-.8)/2,.84,.042,-rear-.8,iron)
  }

  function restaurant(width,rear){
    // Glazing bars wrap around two faces, with a glazed dining booth behind.
    const x=width*.305,span=width*.39
    const frame=(length)=>{
      for(let j=0;j<=5;j++) box(length*(j/5-.5),1.57,0,.063,3.14,.073,iron)
      for(const y of [.44,1.39,2.31,3.08]) box(0,y,0,length,.053,.06,iron)
      box(0,.215,0,length,.43,.12,iron)
    }
    b.in(x,0,-.08,0,()=>frame(span))
    b.in(h-.095,0,rear/2,-Math.PI/2,()=>frame(-rear))
    for(const s of both){
      box(x+1.15*s,.23,-1.89,.78,.46,2.8,tint,S.stucco)
      box(x+1.45*s,.68,-1.89,.19,.88,2.8,tint,S.stucco)
      box(x+1.15*s,.47,-1.89,.75,.098,2.8,0xc37344,S.stucco)
    }
    for(const z of [-1.22,-2.61]){
      box(x,.4,z,.15,.8,.15,iron)
      box(x,.8,z,1.32,.1,1.19,wood,S.woodDeck)
      box(x,2.76,z,.033,.78,.033,iron)
      lamp(x,2.36,z,.31,.31)
    }
    box(-span/2,.53,-.51,width-span,1.06,1,wood,S.woodDeck)
    box(-span/2,1.075,-.51,width-span,.09,1,cream,S.stone)
    for(let i=0;i<5;i++) box(-span/2,.18+i*.16,-.009,width-span,.027,.02,iron)
    if(display!=='Open'||full) casework(-span*.43,-.04,3.2,1.12)
    b.in(-span*.55,0,0,0,()=>menus(width*.55))
    box(x,1.6,rear+.08,span,2.95,.09,wood,S.woodDeck)
    for(const s of [-1,0,1]){
      box(x+s*1.41,1.9,rear+.15,1.18,1.57,.06,iron)
      b.panel(x+s*1.41,1.9,rear+.19,1.09,1.45,[0xc77543,0xe8b573,0x92342b][s+1],S.stucco)
      lamp(x+s*1.41,2.71,rear+.21,1.19,.25)
    }
  }

  function counter(){
    const width=w-.38
    const front=-.07-recess
    const rear=-Math.min(d-.35,3.8)
    box(0,3.21,rear/2,w-.30,.15,-rear,cream,S.stucco)
    box(0,2.63,rear,w-.32,5.25,.12,finish==='Metal'?0x394244:0xe6d6c3,S.stucco)
    for(const s of both){
      if(openEdge===(s===1?2:6)){
        b.in(s*(h-.145),0,-d/2,-s*Math.PI/2,()=>{
          box(0,4.76,0,d,2.22,.29,cream,S.stucco)
          box(0,3.54,0,d,.88,.29,tint,tag)
          facing(0,3.54,.15,d-.1,.77)
          box(-s*rear/2,1.55,0,d+rear,3.1,.22,cream,S.stucco)
        })
      }else box(s*(h-.26),1.53,-.57-recess,.14,3.06,1.14,trim,tag)
    }
    if(openEdge===2) restaurant(width,rear)
    else{
      if(openEdge===6) bakery(width,rear)
      else servingCounter(width,front,rear)
      if(corner||finish==='Slats') pendants()
      else menus()
    }
    if(!sparse){
      const span=openEdge===2?width*.55:width*.9,u=openEdge===2?-width*.19:0
      box(u,.54,rear+.36,span,1.08,.56,steel)
      box(u,1.085,rear+.36,span+.02,.06,.58,iron)
      const count=full?5:2
      for(let i=0;i<count;i++){
        const x=u+span*.79*((i+.5)/count-.5)
        box(x,1.345,rear+.36,.49,.46,.39,i%2?steel:iron)
        box(x,1.308,rear+.56,.415,.238,.029,0x444143,S.glass)
        lamp(x,1.501,rear+.56,.31,.033)
      }
    }
    if(openEdge!==2&&(corner||display==='Corner')){
      for(let j=0;j<12;j++) box(w*(.206+j*.020),1.96,rear+.095,.062,3.9,.068,wood,S.door)
      for(let i=0;i<3;i++) box(-w*.32+i*.68,2.1,rear+.083,.57,.72,.045,[0xb65938,0xe3aa54,0x863c2a][i],S.stucco)
    }
    const x=openEdge===6?-1.35:openEdge===2?.56:width*.369
    box(x,1.18,front-.35,.39,.13,.36,iron)
    box(x,1.41,front-.36,.36,.33,.09,iron)
    b.panel(x,1.43,front-.31,.31,.23,0x7c9b9d,S.glass)
  }

  function servingCounter(width,front,rear){
    box(0,.52,front-.46,width,1.04,.92,tint,tag)
    facing(0,.54,front+.008,width-.09,.79)
    box(0,.068,front,width,.136,.04,iron)
    box(0,1.07,front-.46,width+.06,.094,1.02,cream,S.stone)
    lamp(0,.986,front+.025,width-.12,.04)
    if(corner||display==='Corner'){
      box(-h+.69,.55,(rear+front)/2,1,1.1,front-rear,tint,tag)
      box(-h+.69,1.09,(rear+front)/2,1.03,.095,front-rear,cream,S.stone)
    }
    if(display!=='Open'||frontage==='Window') casework(0,front-.02,width*.59,1.12)
    else for(const s of both) box(s*width*.29,1.17,front-.31,width*.2,.1,.38,0xc0ad99,S.woodDeck)
    if(frontage==='Window'){
      for(const s of both) box(s*width*.42,2.12,front,.045,2.1,.072,iron)
      box(0,2.01,front,width,.035,.038,glass,S.glass)
    }
  }

  function kiosk(){
    facing(0,.54,.007,w-.1,.84)
    box(0,.075,.011,w,.13,.04,iron)
    if(display!=='Open'&&dining) casework(display==='Corner'?-.155*w:0,-.026,w*.54,1.13)
    if(display==='Corner') box(w*.34,1.41,-.3,w*.22,.57,.49,tint,tag)
    if(frontage==='Recessed') box(0,2.77,-.34,w,.16,.68,tint,tag)
    if(frontage==='Window'||corner){
      for(const s of both) box(s*(h-.15),1.9,-.08,.055,1.56,.055,steel)
      box(0,2.66,-.08,w,.07,.07,steel)
      if(corner) box(-h+.15,2.66,-d/2,.095,.075,d,steel)
      else box(0,1.85,-.06,w,.032,.032,glass,S.glass)
    }
    if(dining){
      for(const s of both){
        box(s*w*.35,2.42,-d/2,.016,.47,.02,iron)
        lamp(s*w*.35,2.19,-d/2,.19,.19)
      }
    }
    if(!sparse){
      const n=full?6:3
      for(let i=0;i<n;i++){
        const x=w*.72*((i+.5)/n-.5)
        box(x,1.255,-d+.49,.28,.25,.24,i%2?cream:tint)
        box(x,1.395,-d+.49,.25,.03,.24,iron)
      }
    }
  }
  function gates(gap){
    for(const s of both){
      const x=s*gap*.34
      solid(x,-1.34,.116,.52,.21,iron)
      for(const j of both) box(x,.88,-1.34+j*.221,.036,1.36,.038,steel)
      box(x,1.54,-1.34,.061,.041,.47,steel)
      lamp(x,1.568,-1.34,.047,.18)
    }
  }
  function featureTables(){
    const palette=fashion?[0xead8bb,0xbca892,0x353544,0x932a41]:[0xf4ca31,0xb5cc48,0x314769,0xe68c47]
    for(const s of both){
      const x=s*1.72,z=-3.3
      solid(x,z,1.36,1.07,.72,wood,S.woodDeck)
      box(x,.74,z,1.36,.04,1.07,cream,S.stone)
      for(const j of both) for(const k of both){
        const n=1+(j===s?2:0)+(k===s?1:0)
        for(let i=0;i<n;i++) box(x+.324*j,.8+i*.091,z+.24*k,.56,.086,.402,palette[n-1],S.stucco)
      }
    }
  }
  function mannequin(x,z,side){
    const fabric=side<0?0xcbb797:0xf4eee2
    const cone=(x,y,r,R,height,c,tag)=>finishPlain(b,tag,()=>b.cyl(x,y,z,r,R,height,c,9,tag))
    for(const s of both){
      cone(x+.102*s,.625,.098,.066,.87,iron,S.stucco)
      box(x+.102*s,.213,z+.048,.145,.105,.27,0x42372c)
      finishPlain(b,S.stucco,()=>b.beam([x+.196*s,1.56,z],[x+.292*s,1.01,z+.063],.113,.13,fabric,S.stucco))
    }
    cone(x,1.294,.213,.18,.61,fabric,S.stucco)
    cone(x,1.618,.087,.211,.115,fabric,S.stucco)
    cone(x,1.71,.075,.069,.11,cream,S.stone)
    cone(x,1.853,.098,.082,.211,cream,S.stone)
    cone(x,1.974,.047,.098,.039,cream,S.stone)
  }

  // Simple stroke lettering only for the photographed entrances. Changing
  // tenant or category removes it, even when the unit key stays the same.
  function sign(){
    if(q.name!==tenant.name||q.category!==category) return false
    if(q.key==='store/bragaparque/1-trincas'){
      strokeText(b,'trincas',0,3.55,.59,.14,0x795b43,.17)
    }
    const start=b.tex.length
    if(q.key==='store/bragaparque/1-trincas'){
      strokeText(b,'trincas',0,3.55,.59,.101,cream)
    }else if(q.key==='store/bragaparque/1-zara-man'){
      strokeText(b,'ZARA',-2.37,3.53,.39,.042,cream)
    }else if(openEdge===6){
      // The illuminated name is on the narrow pier, below the slatted fascia.
      strokeText(b,'a Ritinha',-.43,2.77,.164,.027,0xe6f3ff,-.434)
    }else if(q.key==='store/nova/0-ikea'){
      strokeText(b,'IKEA',0,3.52,.565,.127,0xffcf11)
    }else if(q.key==='store/nova/2-pizza-hut'){
      strokeText(b,'Pizza Hut',-.21*w,3.54,.56,.091,cream)
    }else return false
    lit.push([start,b.tex.length])
    return true
  }
  return {tag,trim,display,facing,kiosk,counter,mannequin,sign,gates,featureTables,openEdge}
}

// Normalised strokes, drawn in the same batch as the individual lease.
const strokes={
  h:[[.09,1,.09,0],[.09,.49,.21,.65,.49,.65,.6,.51,.6,0]],
  t:[[.1,.95,.1,.18,.23,.05,.49,.05],[.1,.65,.49,.65]],
  r:[[.09,0,.09,.5,.21,.65,.48,.65]],
  i:[[.2,0,.2,.65],[.2,.88,.2,1]],
  n:[[.09,0,.09,.49,.2,.65,.49,.65,.6,.51,.6,0]],
  c:[[.58,.65,.24,.65,.09,.51,.09,.2,.24,.06,.58,.06]],
  a:[[.13,.65,.48,.65,.59,.54,.59,.05,.18,.05,.08,.15,.08,.29,.2,.38,.59,.38]],
  s:[[.55,.65,.17,.65,.08,.55,.12,.43,.49,.27,.54,.16,.46,.05,.04,.05]],
  Z:[[0,1,.76,1,0,0,.76,0],[0,.8,0,1],[.76,0,.76,.2]],
  A:[[0,0,.39,1,.78,0],[.15,.36,.63,.36]],
  R:[[.05,0,.05,1,.47,1,.68,.87,.68,.67,.47,.54,.05,.54],[.38,.54,.77,0]],
  I:[[.21,0,.21,1]],
  K:[[.04,0,.04,1],[.06,.4,.72,1],[.32,.62,.72,0]],
  E:[[.72,.93,.04,.93,.04,.07,.72,.07],[.04,.5,.59,.5]],
  P:[[0,0,0,1,.48,1,.65,.87,.65,.67,.47,.54,0,.54]],
  z:[[0,.64,.53,.64,.02,.03,.54,.03]],
  H:[[0,0,0,1],[0,.49,.64,.49],[.64,0,.64,1]],
  u:[[.08,.65,.08,.19,.17,.04,.38,.04,.58,.23],[.58,.65,.58,.04]],
  ' ':[]
}
function strokeText(b,text,x,y,size,weight,color,depth=.214){
  const advance=ch=>size*({i:.43,r:.61,t:.64,I:.71}[ch]??(text==='ZARA'?.72:text==='IKEA'?1.34:.79))
  let u=x-[...text].reduce((w,ch)=>w+advance(ch),0)/2
  for(const ch of text){
    const p=(a,h)=>[u+size*(a*(text==='IKEA'?1.3:1)+(text==='Pizza Hut'||text==='a Ritinha'?h*.28:0)),y+size*(h-.5),depth]
    for(const path of strokes[ch]) for(let i=2;i<path.length;i+=2){
      if(text==='trincas') for(const j of [i-2,i]){
        const [x0,y0,z0]=p(path[j],path[j+1])
        for(let k=0;k<8;k++){
          const edge=m=>[x0+weight*.5*Math.cos(m*Math.PI/4),y0+weight*.5*Math.sin(m*Math.PI/4),z0+.031]
          b.tri([x0,y0,z0+.031],edge(k),edge(k+1),color,S.rust)
        }
      }
      finishPlain(b,S.rust,()=>b.beam(p(path[i-2],path[i-1]),p(path[i],path[i+1]),weight,.06,color,S.rust))
    }
    u+=advance(ch)
  }
}
