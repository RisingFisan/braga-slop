import {shopDetails} from './shopDetails.mjs'
import {pingoFitout} from './pingoDoce.mjs'
import {bragaCourt} from './bragaCourt.mjs'
import {novaCourt,novaLights} from './novaCourt.mjs'
import {minhoCourt} from './minhoCourt.mjs'
import {northExit,northExitFrontage} from './bragaNorthExit.mjs'
// Inferred shop kits. Only the leased footprint and tenant come from the layout.
// The same local transform emits the visible fittings and the walking obstacles.
import {clump} from './shrub.mjs'
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {frame,pointInRing,rect} from '../src/core/math.js'
import {finishPlain,landmarkMesh,polished,clearPane} from './masonry.mjs'
import {frontage,horizontal} from '../src/scenery/modernkit.js'

export const stairSteps=38
export const containsPoint=(ring,x,z)=>pointInRing(x,z,ring)
const ivory=0xfff8ea,ink=0x29303a,oak=0xba8450,brass=0xc99758,light=0xfff4ce
const both=[-1,1]
const stock=[0xb45042,0x417574,0xdbc29a,0x4a6584,0xe29b49,0x913e55]

export function storeMesh(q,y,tenant){
  const b=new Batch(),blocks=[],lit=[]
  const {w,d,angle,plan,kiosk}=q
  const tint=tenant?.tint??0x848582,kind=tenant?.category
  const {frontage='Flush',stock:density='Standard'}=tenant??{}
  const recess=frontage==='Recessed'?.85:0
  const full=density==='Full',sparse=density==='Sparse'
  const fashion=kind==='Fashion'
  const h=w/2,ring=plan??[-h,0,h,0,h,-d,-h,-d]
  const at=frame(q.x,q.z,angle)
  const box=(x,y,z,w,h,d,c,tag=S.rust)=>finishPlain(b,tag,()=>b.box(x,y,z,w,h,d,c,tag))
  function solid(x,z,w,d,height,c,tag){
    box(x,height/2,z,w,height,d,c,tag)
    blocks.push({rings:[rect(...at(x,z),w,d,angle)]})
  }
  function lamp(x,y,z,w,d){
    const first=b.tex.length
    box(x,y,z,w,.065,d,light)
    lit.push([first,b.tex.length])
  }
  const details=tenant&&shopDetails(q,tenant,b,{box,lamp,lit,solid})
  // A small backlit category symbol keeps the arcade readable from a distance.
  // Tenant names live in the HUD and directory, away from unverified signage.
  function badge(){
    const c=((tint>>16)*.299+((tint>>8)&255)*.587+(tint&255)*.114)>164?ink:ivory
    const line=(x,y,u,v)=>finishPlain(b,S.rust,()=>b.beam([x,y,.17],[u,v,.17],.049,.055,c,S.rust))
    const bar=(x,y,w,h)=>box(x,y,.17,w,h,.052,c)
    const start=b.tex.length
    if(kind==='Fashion'){
      line(0,3.61,-.4,3.41);line(0,3.61,.4,3.41);bar(0,3.41,.84,.042)
      bar(0,3.68,.042,.16);bar(-.055,3.76,.14,.042)
    }else if(kind==='Dining'){
      bar(0,3.46,.42,.23);bar(0,3.3,.68,.038);bar(.255,3.48,.123,.12)
      for(const x of [-.11,.04]) line(x,3.65,x+.04,3.79)
    }else if(kind==='Home'){
      line(-.35,3.52,0,3.78);line(0,3.78,.35,3.52)
      bar(0,3.43,.44,.19)
    }else if(kind==='Technology'){
      bar(0,3.58,.65,.32);bar(0,3.34,.33,.06)
    }else if(kind==='Market'){
      bar(0,3.45,.54,.24);line(-.23,3.55,-.05,3.79);line(.23,3.55,.05,3.79)
    }else if(kind==='Gifts'){
      for(const s of both) bar(s*.137,3.47,.21,.29)
      bar(0,3.66,.61,.062);line(-.13,3.78,0,3.68);line(.13,3.78,0,3.68)
    }else if(kind==='Beauty'){
      for(const s of both){line(0,3.29,s*.24,3.55);line(s*.24,3.55,0,3.8)}
    }else for(const s of [-1,0,1]) bar(.19*s,3.55,.103,s===0?.48:.29)
    lit.push([start,b.tex.length])
  }
  function goods(x,z,width,depth,base,i){
    const a=stock[i%stock.length],c=stock[(i+2)%stock.length]
    if(kind==='Technology'||kind==='Services'){
      box(x,base+.23,z,width*.65,.46,.085,ink)
      b.panel(x,base+.24,z+.046,width*.58,.37,0x7197a7,S.glass)
      if(!sparse) box(x,base+.023,z+.132,width*.58,.046,.09,ink)
      if(full) box(x+width*.395,base+.094,z,width*.113,.188,.09,c)
    }else if(kind==='Fashion'){
      box(x,base+.93,z,width*.9,.05,.06,brass)
      const count=sparse?2:full?5:3
      for(let j=0;j<count;j++){
        const u=x+((j+.5)/count-.5)*width*.8
        box(u,base+.48,z,width*.64/count,.82,depth*.53,j%2?a:c,S.stucco)
        box(u,base+.77,z,width*.64/count,.16,depth*.84,j%2?a:c,S.stucco)
      }
    }else if(kind==='Home'){
      if(full&&i%3===0){
        box(x,base+.24,z,width*.15,.48,.15,oak,S.woodDeck)
        box(x,base+.49,z,width*.89,.06,depth*.91,ivory,S.stone)
        finishPlain(b,S.rust,()=>b.cyl(x,base+.665,z,.076,.114,.29,c,10,S.rust))
      }else{
        box(x,base+.16,z,width*.84,.32,depth*.88,a,S.stucco)
        if(!sparse) box(x,base+.46,z-depth*.32,width*.84,.37,.15,c,S.stucco)
        if(full) for(const side of both){
          box(x+side*width*.366,base+.39,z,width*.11,.17,depth*.82,a,S.stucco)
          box(x+side*width*.164,base+.368,z+.02,width*.308,.093,depth*.59,ivory,S.stucco)
        }
      }
    }else{
      for(let j=0;j<3;j++){
        const u=x+(j-1)*width*.28
        box(u,base+.13,z,width*.21,.26,depth*.63,j===1?a:c)
        box(u,base+.29,z,width*.14,.06,depth*.45,ivory)
      }
    }
  }
  b.in(q.x,y,q.z,angle,()=>{
    if(kiosk){
      if(!tenant) return
      solid(0,-d/2,w,d,1.04,tint,details.tag)
      box(0,1.08,-d/2,w+.08,.09,d+.08,ivory,S.stone)
      for(const s of both) box(s*(h-.15),1.92,-d/2,.095,1.66,.095,brass)
      box(0,2.81,-d/2,w,.29,.63,tint)
      lamp(0,2.64,-d/2,w-.14,.37)
      details.kiosk()
      if(details.display==='Open'||kind!=='Dining')
        goods(details.display==='Corner'?-.18*w:0,-.53,Math.min(w*.53,2),.54,1.13,3)
      return
    }
    // Shared party walls sit just inside their own lease. Irregular returns
    // use the actual first (public) edge and never a bounding rectangle.
    for(let i=2;i<ring.length;i+=2){
      // Only a freestanding end bay can open a party wall. A wraparound
      // counter and its glazed side return occupy this exposed edge.
      if(i===details?.openEdge) continue
      const j=(i+2)%ring.length,dx=ring[j]-ring[i],dz=ring[j+1]-ring[i+1]
      const a=Math.atan2(dz,dx),len=Math.hypot(dx,dz)
      const u=ring[i]+dx/2+Math.sin(a)*.075,v=ring[i+1]+dz/2-Math.cos(a)*.075
      b.in(u,0,v,a,()=>box(0,2.92,0,len+.13,5.84,.14,ivory,S.stucco))
      blocks.push({rings:[rect(...at(u,v),len+.13,.14,angle+a)]})
    }
    box(0,4.76,-.15,w-.025,2.22,.29,recess?tint:ivory,recess?details.tag:S.stucco)
    box(0,3.54,-.062,w-.04,.88,.36,tint,details?.tag)
    box(0,3.95,.126,w-.08,.058,.06,brass)
    // A shutter or serving counter closes the only public entrance. Mark the
    // whole unit occupied so a live edit cannot seal a player inside it.
    if(!tenant||kind==='Dining'){
      const outline=[]
      for(let i=0;i<ring.length;i+=2) outline.push(...at(ring[i],i<4?-recess:ring[i+1]))
      blocks.push({rings:[outline]})
    }
    if(!tenant){
      solid(0,-.13,w,.23,3.15,0x757c7c)
      for(let y=.12;y<3.12;y+=.22) b.panel(0,y,-.008,w-.06,.032,0x474e51,S.rust)
      return
    }
    details.facing(0,3.54,.12,w-.12,.78)
    if(!details.sign()) badge()
    lamp(0,3.07,-.15,w-.2,.4)
    if(recess){
      box(0,3.18,-.56,w-.25,.12,1.08,tint,details.tag)
      lamp(0,3.106,-.95,w-.33,.09)
    }
    for(const s of both){
      if(details.openEdge===(s===1?2:6)) continue
      const jamb=recess||(frontage==='Corner'&&s===1&&kind!=='Dining'?.67:0)
      solid(s*(h-.15),-.05-jamb/2,.23,.26+jamb,3.1,tint,details.tag)
      box(s*(h-.15),.14,-.05-recess/2,.25,.28,.29+recess,brass)
    }
    if(kind==='Dining'){
      details.counter()
      return
    }
    const window=frontage==='Window'
    const gap=Math.min(w*(window?.5:details.display==='Open'?.8:.62),window?6:w>28&&!recess?16:w>12?7:4.2),span=h-gap/2
    for(const s of both){
      const x=s*(h-span/2)
      const z=-(recess||(frontage==='Corner'&&s===1?.67:0))
      solid(x,z-.29,span,.58,.36,ink,S.stone)
      if(details.display!=='Open'||window){
        box(x,1.74,z-.59,span,2.79,.075,fashion?0xb69b77:window?0xdec8a4:0x354858,S.glass)
        box(x,1.63,z-.43,span,.08,.28,details.trim)
        if(details.display==='Corner'&&s>0) box(x,1.74,z-.48,span,2.79,.1,tint,details.tag)
        const n=Math.max(1,Math.floor(span/(full?1.12:sparse?2.5:1.5)))
        for(let i=0;i<n;i++){
          const u=x+span*((i+.5)/n-.5)
          const width=Math.min(1.47,span/n*.86)
          goods(u,z-.24,width,.47,.36,i+1)
          if(kind==='Home'&&w>30) goods(u,z-.24,width,.47,1.68,i+2)
          if(i) box(u-span/n/2,1.74,z-.05,.036,2.75,.056,details.trim)
        }
        if(window){
          lamp(x,3,z-.34,span-.1,.21)
          for(const y of [1.32,1.41]) box(x,y,z-.012,span,.037,.018,0xa7ccd0,S.glass)
        }
      }else if(span>1.3&&recess){
        box(x,1.7,z-.49,span,2.77,.16,tint,details.tag)
      }else if(span>1.3) goods(x,z-.29,1.25,.47,.36,s+2)
      box(s*(gap/2+.065),1.61,z-.035,.13,3.18,.15,tint)
      box(s*(h-.09),1.61,z-.035,.18,3.18,.19,tint)
    }
    const pingo=q.key==='store/bragashopping/1-anchor'&&kind==='Market'&&tenant.name==='Pingo Doce'
    if(!pingo&&!plan&&d>4){
      for(const s of both){
        box(s*(h-.19),.17,-d/2,.095,.34,d-.19,oak,S.woodDeck)
        box(s*(h-.19),2.65,-d/2,.095,.17,d-.19,tint)
      }
      box(0,2.39,.21-d,w*.72,2.6,.1,tint,S.woodDeck)
      for(let j=0;j<3;j++) box(0,1.51+j*.62,.34-d,w*.72,.069,.29,ivory,S.stone)
    }
    function fits(x,z,width,depth){
      return both.every(i=>both.every(j=>pointInRing(x+i*(width/2+.24),z+j*(depth/2+.24),ring)))
    }
    // A lower ceiling over the open sales floor hides the bare shell above
    // the racks. Only use it where a full rectangular bay fits the plan.
    const showroom=kind==='Home'&&w>30
    if((recess||window)&&gap>4&&fits(0,-1.32,gap-.16,1.02))
      details.gates(gap)
    if(full&&w>8&&d>8&&fits(0,-3.3,4.8,1.4)) details.featureTables()
    if((fashion||showroom)&&w>9&&d>9){
      const size=Math.min(w-.98,26)
      for(let j=0;j<3;j++){
        const z=-3.52-j*6.4
        if(!fits(0,z,size,6.37)) break
        box(0,3.32,z,size,.15,6.4,ivory,S.stucco)
        const n=Math.ceil(size/2.5)
        for(let i=0;i<n;i++) for(const s of both){
          const x=size*((i+.5)/n-.5)
          box(x,3.217,z+s*1.65,.43,.06,.24,ink)
          lamp(x,3.17,z+s*1.65,.36,.15)
        }
      }
    }
    // The lit display zone ends at the lease line. The middle stays walkable.
    if(d>5&&w>5&&fits(0,-2.36,w-.92,4.19)){
      box(0,.006,-2.36,w-.92,.012,4.19,fashion?0xeee1cc:0xcdc0ae,S.stone)
      const n=Math.min(14,Math.floor(w/1.4))
      for(let j=0;j<n;j++){
        const u=(w-1.6)*((j+.5)/n-.5)
        box(u,4.99,-1.98,.16,1.68,.16,ink)
        lamp(u,4.13,-1.98,.17,.17)
      }
    }
    if(pingo){
      pingoFitout(b,{box,solid,lamp,lit,sparse,full})
      return
    }
    const desk=Math.min(w*.44,3.5),back=-Math.min(d-1.42,8.5)
    if(back< -2&&fits(0,back,desk,.86)){
      solid(0,back,desk,.86,1.04,oak,S.woodDeck)
      box(0,1.08,back,desk+.06,.085,.94,ivory,S.stone)
      box(.28,1.26,back,.45,.32,.1,ink)
      // Countertop stock varies even on narrow leases without floor islands.
      if(!sparse){
        const n=full?4:2,width=Math.min(1.13,desk*.44)
        for(let i=0;i<n;i++){
          const x=-width*(i+.5)/n
          box(x,1.22,back+.19,width*.85/n,.195,.22,stock[i],S.stucco)
        }
      }
    }
    const market=kind==='Market',pitch=market?5:full?4:sparse?9:6.5
    for(const s of both) for(let x=Math.min(h-1.15,3.2);x>1.48&&x<h-.65;x+=pitch){
      for(let z=market&&d>10&&(window||recess)?-5:-3.3;z>1.5-d;z-=market?9:full&&z> -22?4:sparse?10:7){
        const depth=market&&d>10?5.8:1.75
        if(!fits(s*x,z,1.14,depth)) continue
        if(showroom&&z> -26){
          // Alternating room displays and stocked shelving break up the
          // long sightline, using the same obstacle bounds as a sales island.
          const u=s*x
          solid(u,z,1.14,depth,.16,0xd4b386,S.woodDeck)
          if((Math.floor(x/6)+Math.floor(-z/7)+(s>0?1:0))%2){
            box(u,1.32,z-.68,1.13,2.38,.13,0x24548b)
            for(let j=0;j<4;j++){
              box(u,.2+j*.59,z,1.14,.074,1.38,ivory,S.stone)
              box(u,.46+j*.59,z+.12,.92,.44,.89,stock[(j+Math.floor(x))%6],S.stucco)
            }
          }else{
            box(u,.43,z,1.08,.56,1.48,0xb98551,S.woodDeck)
            box(u,.78,z,1.1,.19,1.52,ivory,S.stucco)
            box(u,.91,z-.51,.84,.16,.37,ivory,S.stucco)
            box(u,.90,z+.2,1.12,.1,.79,stock[Math.floor(x-z)%6],S.stucco)
          }
          continue
        }
        if(fashion&&z===-3.3&&w>7&&x<6){
          solid(s*x,z,1.14,depth,.16,details.trim,details.tag)
          details.mannequin(s*x,z,s)
          continue
        }
        if(fashion&&w>10&&z> -20){
          const u=s*x
          solid(u,z,1.14,depth,.09,ink)
          for(const j of both) box(u+j*.51,.92,z,.033,1.7,.04,ink)
          box(u,1.77,z,1.06,.04,.05,brass)
          for(let j=-2;j<=2;j++){
            const cx=u+j*.194
            box(cx,1.67,z,.027,.22,.031,ink)
            const i=Math.abs(Math.floor(s*x+z+j))%6
            const color=full?[0xb6a48b,0x354763,0xeee7d9,0x904541,0x423e3e,0xbcbeb4][i]:stock[i]
            const length=.76+.108*((i+Math.floor(-z))%4)
            box(cx,1.57-length/2,z,.155,length,.412,color,S.stucco)
            if(full||i%2) box(cx,1.436,z,.157,.211,.58,color,S.stucco)
          }
          continue
        }
        solid(s*x,z,1.14,depth,.77,oak,S.woodDeck)
        if(market){
          for(let j=0;j<3;j++){
            box(s*x,.95+j*.36,z,1.08,.32,depth-.08,stock[(j+Math.floor(x))%6])
            box(s*x,1.13+j*.36,z,1.18,.05,depth,ivory)
          }
        }else goods(s*x,z,1.1,1.36,.77,Math.floor(x-z))
      }
    }
    for(let z=-2;z>1-d;z-=7) if(fits(0,z,Math.min(w*.72,9),.34)) lamp(0,5.57,z,Math.min(w*.72,9),.34)
  })
  const mesh=landmarkMesh(b,blocks,{gain:.92})
  // Keep the windows and merchandise brighter than the public arcade.
  const emission=new Float32Array(b.tex.length).fill(tenant?.category==='Dining'?.47:.415)
  for(const [a,d] of lit) emission.fill(2.4,a,d)
  return {...mesh,emission}
}

export function portal(b,w,door,low,h,color,tag){
  const half=door.width/2
  const x=door.at?(door.at[0]-b.oX)*b.cs+(door.at[1]-b.oZ)*b.sn:door.x
  const [u,,v]=b.xyz(x,0,0)
  b.doors.push({u,v,half})
  const top=b.plan.sill+3.1
  b.panel(0,(h+top)/2,0,w,h-top,color,tag)
  for(const s of both){
    const len=w/2-half-s*x
    // Braga's recessed portal has full-height glazed returns in bragaEntry.
    const head=b.plan.id==='bragaparque'?b.plan.sill:top
    b.panel(x+s*(half+len/2),(low+head)/2,0,len,head-low,color,tag)
    if(head===top){
      const pane=Math.min(len-.08,4.6)
      b.screen(x+s*(half+pane/2),low,.075,pane,top-low,Math.ceil(pane/1.5))
    }
    b.box(x+s*half,(top+low)/2,0,.14,top-low,.42,ink)
  }
  b.box(x,top+.11,0,door.width+.36,.24,.67,ink)
  b.box(x,(low+b.plan.sill)/2,0,door.width,b.plan.sill-low,.09,0x928e87,S.granite)
}

function deck(b,rings,y,c,ceiling=false,tag=S.slabs){
  const first=b.index.length
  horizontal(b,rings,y,c,ceiling?S.stucco:tag)
  if(!ceiling) for(let j=first;j<b.index.length;j+=3){
    const t=b.index[j]
    b.index[j]=b.index[j+2]
    b.index[j+2]=t
  }
}

// The ground opening follows the recessed doors and the joined IKEA wing.
// Do not cut the long shared edge between the two Nova Arcada volumes.
export function outline(site,r){
  const at=frame(site.x,site.z,site.angle)
  if(site.id==='bragaparque') return [...r.slice(0,2),...at(11.7,0),...at(11.7,-5.6),...at(-11.7,-5.6),...at(-11.7,0),...r.slice(2)]
  if(site.id==='nova') return [...site.wing,...r.slice(4)]
  return r
}

export function gallery(b,site,r,y){
  const {plan}=b,{sill,rise,levels}=plan
  const base=y+sill,ring=outline(site,r),slab=rise-5.85
  const [x,z]=frame(site.x,site.z,site.angle)(...plan.origin),a=site.angle+plan.rotation
  const at=frame(x,z,a)
  // Both floors follow the full host, including the western branch
  // and the rear wing towards Rua de Santo André.
  const central=site.id==='bragashopping'
  const floors=Array.from({length:levels},()=>[])
  const stairs=[]
  const holes=Array.from({length:levels},()=>[])
  const obstruction=(l,u,v,w,d,angle=0)=>floors[l].push({rings:[rect(...at(u,v),w,d,a+angle)]})
  // Fit each landing, opening and handrail to the same run as the walk height.
  for(const [i,[l,u,v,p,q,width=3.1]] of plan.stairs.entries()){
    const cx=(u+p)/2,cz=(v+q)/2,angle=Math.atan2(q-v,p-u),len=Math.hypot(q-v,p-u)
    const local=frame(cx,cz,angle)
    const escalator=site.id==='bragaparque'&&i===plan.galleryEscalator
    // The higher end of the Zara bank spans an open ground-floor aisle.
    // Leave room to switch walking layers before the low headroom barrier.
    const trussStart=escalator?Math.ceil(stairSteps*.6):stairSteps
    const stop=len*(trussStart/stairSteps-.5)
    const broad=width>5
    holes[l+1].push(rect(...at(cx,cz),len,width,a+angle))
    // One opening, two walkable lanes. The minimap and walk height consume
    // the same centrelines, including the split at the middle handrail.
    if(escalator) for(const side of both){
      const lane=side*width/4
      stairs.push([l,...at(...local(-len/2,lane)),...at(...local(len/2,lane)),width/2,trussStart/stairSteps])
    }else stairs.push([l,...at(u,v),...at(p,q),width])
    const [sx,sz]=at(cx,cz)
    b.in(sx,base+rise*l,sz,a+angle,()=>{
      for(let j=0;j<stairSteps;j++){
        const step=len/stairSteps,h=rise*(j+1)/stairSteps,x=j*step-len/2,end=x+step,r=width/2-.02
        const color=broad?0xc2ab91:0x50555a,tag=escalator?S.rust:S.stone
        // Adjacent steps share their backing. Only expose the riser above
        // the previous tread, and draw the anti-slip strip flush on top.
        const low=h-rise/stairSteps
        const lip=escalator?h-.017:h
        b.face([x,low,-r],[x,low,r],[x,lip,r],[x,lip,-r],color,tag)
        if(escalator) b.face([x,lip,-r],[x,lip,r],[x,h,r],[x,h,-r],0xdab264,S.rust)
        b.face([x,h,-r],[x,h,r],[x+.033,h,r],[x+.033,h,-r],broad?0x765d4a:0xecc270,S.rust)
        b.face([x+.033,h,-r],[x+.033,h,r],[end,h,r],[end,h,-r],color,tag)
        const bottom=j>=trussStart?low-.77:0,back=j>=trussStart?h-.77:0
        b.face([x,bottom,r],[end,back,r],[end,h,r],[x,h,r],color,tag)
        b.face([end,back,-r],[x,bottom,-r],[x,h,-r],[end,h,-r],color,tag)
        if(j===stairSteps-1||j===trussStart-1)
          b.face([end,back,r],[end,back,-r],[end,h,-r],[end,h,r],color,tag)
      }
      if(escalator){
        const y=rise*trussStart/stairSteps-.77,r=width/2-.02
        b.face([stop,y,-r],[len/2,rise-.77,-r],[len/2,rise-.77,r],[stop,y,r],0xd4dedf,S.rust)
        for(const s of both){
          b.box(s*(len/2+.49),s>0?rise+.016:.016,0,.98,.032,width-.14,0xa0aaad,S.rust)
          for(let j=0;j<5;j++) b.box(s*(len/2+.12+j*.116),s>0?rise+.036:.036,0,.032,.012,width-.22,ink)
        }
      }
      for(const s of escalator?[-1,0,1]:both){
        const edge=s*(width/2-.03)
        obstruction(l,...local((stop-len/2)/2,edge),len/2+stop,.12,angle)
        obstruction(l+1,...local(0,edge),len,.12,angle)
        if(escalator){
          const slope=(h,w,d,c,tag)=>b.beam([-len/2,h,edge],[len/2,rise+h,edge],w,d,c,tag)
          slope(-.32,.81,.19,0xc0caca)
          b.face([-len/2,.08,edge],[len/2,rise+.08,edge],[len/2,rise+.96,edge],[-len/2,.96,edge],0xb8dee2,clearPane)
          for(const end of both) b.box(end*len/2,(end>0?rise:0)+.51,edge,.09,1,.11,ink)
          slope(.94,.074,.09,0xb7d2ce)
          slope(1.04,.105,.17,ink)
          if(s){
            // Guard the upper deck all the way to the high landing.
            b.box(0,rise-slab/2,edge,len,slab,.13,ivory,S.stone)
            b.face([-len/2,rise,edge],[len/2,rise,edge],[len/2,rise+1.1,edge],[-len/2,rise+1.1,edge],0xb8dee2,clearPane)
            b.box(0,rise+1.12,edge,len,.075,.11,ink)
          }
          continue
        }
        for(let j=0;j<=12;j++){
          const t=j/12
          b.box(len*(t-.5),rise*t+.53,edge,.075,1.08,.085,brass)
        }
        b.beam([-len/2,1.05,edge],[len/2,rise+1.05,edge],.12,.13,ink)
        b.box(0,rise-slab/2,edge,len,slab,.13,ivory,S.stone)
        b.box(0,rise+.57,edge,len,1.14,.095,broad?0xcdc0af:0x74919b,broad?S.limestone:clearPane)
        b.box(0,rise+1.16,edge,len,.075,.16,brass)
      }
      obstruction(l,...local(stop,0),.15,width,angle)
      b.box(-len/2,rise-slab/2,0,.12,slab,width+.01,ivory,S.stone)
      b.box(-len/2,rise+.56,0,.07,1.12,width+.03,0x74919b,clearPane)
      b.box(-len/2,rise+1.16,0,.15,.08,width+.1,brass)
      obstruction(l+1,...local(-len/2,0),.15,width,angle)
    })
  }
  // Build from the top down so each ceiling has the openings of the deck above.
  for(let l=levels-1;l>=0;l--){
    const upper=site.id==='nova'&&l===2
    const wall=upper?site.crown:ring
    const bottom=base+rise*l
    // Atrium wells keep the upper floors visually connected to the public gallery.
    if(l>0){
      const courts=central?[[1.5,-35,2.1,10,4],[1,-57,1.8,10,4],[-37,-89,5,2,4]]:
        site.id==='nova'?[[13.5,-62.6,9,10,32]]:[[39.7,-32,3.5,18,4],[39.7,7,3.5,5.5,4],
          [47,-83,2.4,6.5,4],[44,-118.5,3,10,4],[67,-119,3.5,9.5,4]]
      for(const [u,v,rx,rz,n] of courts){
        const rim=n===4?rect(...at(u,v),rx*2,rz*2,a):[]
        if(n>4) for(let i=0;i<n;i++) rim.push(...at(u+rx*Math.cos(i*2*Math.PI/n),v+rz*Math.sin(i*2*Math.PI/n)))
        holes[l].push(rim)
        floors[l].push({rings:[rim]})
        frontage(b,[rim],bottom,w=>{
          b.box(0,-slab/2,0,w+.08,slab,.15,ivory,S.stone)
          b.face([-w/2,0,0],[w/2,0,0],[w/2,1.1,0],[-w/2,1.1,0],0x9dc6ce,clearPane)
          b.box(0,.81,0,w,.037,.057,0x9faeb0)
          b.box(-w/2,.56,0,.052,1.13,.052,0xb7c1bc)
          b.box(0,1.12,0,w+.07,.06,.10,site.id==='nova'?0x596568:brass)
        })
      }
    }
    if(upper) deck(b,[ring,...holes[l]],y+13.2,0xb3b4ad)
    deck(b,[wall,...holes[l]],bottom,site.id==='nova'?0x626368:site.id==='minho'?0xd4bea1:0xd9d3c7,false,polished[site.id])
    const lights=site.id==='bragaparque'&&l===1?
      [rect(...at(40.4,-22),23.4,82,a),rect(...at(67,-154),25,42,a)]:upper?novaLights(at):[]
    deck(b,[wall,...lights,...holes[l+1]??[]],bottom+5.85,ivory,true)
    frontage(b,[wall],bottom,(w,i)=>{
      const door=!l&&b.doors.find(d=>Math.abs((d.v-b.oZ)*b.cs-(d.u-b.oX)*b.sn)<.02&&
        Math.abs((d.u-b.oX)*b.cs+(d.v-b.oZ)*b.sn)<w/2)
      const centre=door?(door.u-b.oX)*b.cs+(door.v-b.oZ)*b.sn:0
      const north=site.id===northExit.mall&&i===northExit.edge+4
      const exit=north&&(l===0||l===northExit.level)?northExitFrontage(w):undefined
      const cut=exit??(door?{x:centre,half:door.half}:undefined)
      const parts=cut?[[-w/2,cut.x-cut.half],[cut.x+cut.half,w/2]]:[[-w/2,w/2]]
      for(const [lo,hi] of parts){
        if(hi<=lo) continue
        const [u,,v]=b.xyz((lo+hi)/2,0,-.05)
        floors[l].push({rings:[rect(u,v,hi-lo+.02,.12,Math.atan2(b.sn,b.cs))]})
      }
      if(exit){
        // Exterior walkers still use ground collision until their centre
        // crosses the ring. Close the lower level just inside that seam.
        const wall=(x,z,width)=>{
          const [u,,v]=b.xyz(x,0,z)
          floors[l].push({rings:[rect(u,v,width,.14,Math.atan2(b.sn,b.cs))]})
        }
        if(!l) wall(exit.x,-.84,2*exit.half+.2)
        const gap=northExit.jamb-.05
        for(const side of [-1,1]) wall(exit.x+side*(exit.half+gap)/2,.06,exit.half-gap)
      }
      const visual=exit&&l===0?[[-w/2,w/2]]:parts
      for(const [lo,hi] of visual){
        if(hi<=lo) continue
        const local=door&&site.id==='bragaparque'?3.09:-.01
        b.box((lo+hi)/2,(local+5.91)/2,-.054,hi-lo+.01,5.91-local,.1,ivory,S.stucco)
      }
      if(door) b.box(centre,4.48,-.076,door.half*2,2.76,.14,ink)
      else if(exit&&l===northExit.level)
        b.box(exit.x,(northExit.doorHeight+5.91)/2,-.076,exit.half*2,5.91-northExit.doorHeight,.14,ivory,S.stucco)
    })
    b.in(x,bottom,z,a,()=>{
      decorateCourt(b,site.id,l,obstruction)
    })
  }
  b.blocks.push(...floors[0])
  return {id:site.id,base,ring,floors,stairs,rise,doors:b.doors,holes}
}

// Avenida Central 33. Inferred public arcade and food court, using the
// street view's low glazed vestibule and round recessed lights.
function centralCourt(b,l,{obstruction,lightBox,plant}){
  if(!l){
    obstruction(0,0,0,1.54,.23)
    for(const s of both) for(const x of [.63,5.03]) obstruction(0,s*x,.21,.51,.42)
    b.box(0,3.31,-1.92,12,.28,4.1,0xaba9a4,S.stucco)
    for(let i=-2;i<=2;i++) for(const z of [-1,-2.9]){
      const start=b.tex.length
      b.cyl(i*2,3.16,z,.145,.145,.04,light,16)
      b.lit.push([start,b.tex.length])
    }
    b.box(0,.01,-1.94,8.88,.02,3.25,0x802d32,S.stucco)
  }
  for(let i=0;i<17;i++){
    const z=-6-i*4.85
    for(const x of [-5.35,z< -44?2.94:4.7]){
      lightBox(x,5.78,z,.14,.08,4.51,light)
      b.box(x,5.833,z,.27,.055,4.72,ink)
    }
  }
  for(const z of [-14,-34,-44,-64,-84]){
    for(const x of [-6.18,z< -44?3.58:5.33]){
      b.cyl(x,2.93,z,.235,.235,5.86,0xd1c9b9,18,S.stone)
      for(const y of [.14,5.68]) b.cyl(x,y,z,.265,.265,.28,0x94989c)
      obstruction(l,x,z,.52,.52)
    }
  }
  // Inferred lighting follows the cross-arcade and both rear aisles.
  for(const [x,z,w,d] of [[-28,-85.7,51,.24],[-47,-65,.24,35],
    [-4,-109,.24,40],[-30,-119,.24,19],[-21,-129,26,.24],[-8,-149,.24,39]]){
    lightBox(x,5.78,z,w,.08,d,light)
  }
  // The western dining court branches off the Avenida Central gallery.
  if(!l) for(const [row,z] of [-48,-51.5,-55,-58.5,-62,-65.5,-90].entries()){
    for(const x of (z===-90?[-48,-44,-40,-36,-32,-28]:[-3.48,1.22])){
      if(z!==-90&&x>0&&z<=-55) continue
      b.cyl(x,.74,z,.58,.58,.075,0xe4dbcd,20,S.stone)
      b.cyl(x,.36,z,.069,.069,.72,ink)
      b.cyl(x,.038,z,.31,.34,.076,ink)
      for(const s of both){
        b.box(x,.45,z+s*.81,.49,.068,.47,0x945736,S.woodDeck)
        for(const k of both){
          b.box(x+.2*k,.46,z+s*1.01,.036,.92,.036,0xbcc4c5)
          b.box(x+.2*k,.22,z+s*.62,.036,.44,.036,0xbcc4c5)
          b.box(x,.76+.085*k,z+s*1.01,.45,.085,.044,0xbcc4c5)
        }
      }
      // Inferred tableware stays on alternating tabletops, inside the
      // existing tabletop footprint and chair collision.
      if((row+(x>0?1:0))%2===0){
        const top=.778
        for(const s of both){
          b.cyl(x,top+.008,z+s*.24,.105,.105,.016,0xf3ede2,6,S.stone)
          b.cyl(x+.16*s,top+.045,z+s*.24,.037,.032,.09,0xe7e0d3,6,S.stone)
          b.cyl(x+.16*s,top+.091,z+s*.24,.029,.029,.002,0x4a2c1c,6,S.stone)
        }
        b.box(x,top+.05,z,.11,.10,.11,0x945736,S.woodDeck)
        b.box(x,top+.111,z,.07,.022,.07,0xf5edda,S.stone)
      }
      obstruction(l,x,z,1.15,2.08)
      lightBox(x,5.77,z,.54,.11,.54,light)
    }
  }
  for(const z of [-12,-40,-77]) plant(z===-77?2:z===-40?-4.5:4.24,z)
  if(l){
    for(const s of both){
      b.box(1.5+s*2.1,-.28,-35,.17,.55,20,ink)
      lightBox(1.5+s*2.1,-.56,-35,.18,.045,20,light)
    }
    for(let i=0;i<10;i++){
      b.box(1.5,5.68,-26-i*2,4.45,.27,.085,0x8c342d)
      lightBox(1.5,5.81,-26-i*2,4.12,.07,1.82,0xfff3d9)
    }
  }
}

// Inferred detailing follows the individual galleries. Keep foliage, seating
// and court fixtures out of the clear path between the entrances and stairs.
function decorateCourt(b,id,l,obstruction){
  function lightBox(x,y,z,w,h,d,c){
    const first=b.tex.length
    b.box(x,y,z,w,h,d,c)
    b.lit.push([first,b.tex.length])
  }
  function plant(x,z){
    b.cyl(x,.39,z,.62,.44,.78,0x645040,12,S.woodDeck)
    b.cyl(x,.74,z,.65,.65,.11,brass,12)
    b.cyl(x,.8,z,.565,.565,.064,0x4d392f,12,S.earth)
    b.cyl(x,1.56,z,.066,.132,1.65,0x754c2a,8,S.door)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+x+z,spread=.32+.105*Math.sin(i*4+x)
      clump(b,x+spread*Math.cos(a),2.18+.18*(i%3),z+spread*Math.sin(a),.48+spread*.21,.48+.16*Math.cos(z+i),.56,
        [0x537940,0x598d55,0x85a555][i%3],i+x)
    }
    clump(b,x+.15*Math.sin(z),2.88,z+.13*Math.cos(x),.61,.62,.56,0x769946,5)
    obstruction(l,x,z,1.25,1.25)
  }
  function track(x,z,length,a,color){
    b.in(x,0,z,a,()=>{
      for(const s of both){
        b.box(0,.005,s*1.65,length,.012,.22,color,S.stone)
        b.box(0,.006,s*1.83,length,.012,.068,ink,S.stone)
      }
    })
  }
  const draw=id==='bragashopping'?centralCourt:id==='bragaparque'?bragaCourt:id==='nova'?novaCourt:minhoCourt
  draw(b,l,{obstruction,lightBox,plant,track})
}
