import {masonry} from './masonry.mjs'
// Inferred Igreja do Carmo exterior from the original parish church kit.
import {Batch} from '../src/render/geometry.js'
import {singleChurch} from '../src/landmarks/churches.js'
import {niche} from './sculpture.mjs'

class ParishBatch extends Batch {
  blocks=[];
  in(x,y,z,angle,draw){
    // The niche above the cornice is specific to São Vicente.
    if(!angle&&x===0&&y===12.58+.213&&z===.65)
      return niche(this,x,y,z,1.269,0xe0d5c2,'teaching')
    return super.in(x,y,z,angle,draw)
  }
  // Smooth the silhouette where the original kit uses faceted arches.
  arc(x,y,z,r,w,d,col,n=18,ry=r,start=0,end=Math.PI){
    const segments=Math.max(n,Math.ceil(Math.abs(end-start)*Math.sqrt(Math.max(r,ry))*7))
    super.arc(x,y,z,r,w,d,col,segments,ry,start,end)
  }
  ell(x,y,z,w,h,d,col,n=10,m=6,twist=0){
    const detailed=Math.max(w,h,d)>.1
    super.ell(x,y,z,w,h,d,col,detailed?Math.max(n,12):n,detailed?Math.max(m,7):m,twist)
  }
  box(x,y,z,w,h,d,...finish){
    // Use the active local frame for the nave, sacristy, plinth and projecting
    // pillar bases. The imported polygon includes wings absent from this model.
    const bottom=this.oY+y-h/2-this.base
    if(bottom<.25&&this.oY+y+h/2>this.base&&w>.5&&d>.35){
      const ring=[]
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const [px,,pz]=this.xyz(x+u*w/2,0,z+v*d/2)
        ring.push(px,pz)
      }
      this.blocks.push({rings:[ring]})
      // Fill the raised threshold down to the sloping pavement.
      if(bottom>0&&h<.2) super.box(x,y-h/2-.24,z,w,.48,d,0x998e81)
    }
    super.box(x,y,z,w,h,d,...finish)
  }
}

// Shallow relief replaces details formerly painted into the surface atlas.
// The church's existing stonework and steps remain the ground solids.
const bronze=0x9e8250,lead=0x71624e,glass=0x1d343c,limestone=0xe0d4be
const circle=Math.PI*2
function radial(b,x,y,z,inner,outer,t,width,colour){
  const at=r=>[x+r*Math.cos(t),y+r*Math.sin(t),z]
  b.beam(at(inner),at(outer),width,width,colour)
}

function doors(b,round){
  const top=round?3.163:4.421
  for(const s of [-1,1]){
    const x=s*.631
    b.box(x,(top+.34)/2,.287,1.237,top-.34,.034,0x462a21)
    const dy=(top-.48)/3
    for(let i=0;i<3;i++){
      const y=.41+dy*(i+.5)
      b.box(x,y,.32,1.048,dy-.11,.048,0x79503a)
      b.box(x,y,.35,.951,dy-.215,.034,0x301f1b)
      b.box(x,y,.37,.853,dy-.308,.042,0x5c3827)
      for(const edge of [-1,1]) b.ell(x+edge*.54,y,.351,.028,.028,.024,bronze,8,4)
    }
    b.ell(s*.206,1.78,.41,.091,.114,.048,bronze,10,6)
    b.arc(s*.206,1.70,.47,.074,.022,.028,bronze,12,.091,0,circle)
  }
  if(round){
    b.disc(0,top,.26,1.25,glass,30,1.25,0,Math.PI)
    b.arc(0,top,.308,1.167,.067,.093,lead,24)
    b.box(0,top,.332,2.52,.092,.078,bronze)
    for(let j=1;j<10;j++) radial(b,0,top,.313,.05,1.18,j*Math.PI/10,.039,bronze)
  }
}

function parishFront(b,width,h,carmo){
  doors(b,carmo)
  for(const sign of [-1,1]){
    const x=sign*width*.267,base=h*.491,r=.8735,length=h*.248-r
    b.panel(x,base+length/2,.196,2*r,length,glass)
    b.disc(x,base+length,.196,r,glass,24,r,0,Math.PI)
    for(const s of [-1,1]) b.box(x+s*.427,base+length/2,.229,.036,length,.047,lead)
    for(const f of [.25,.75]) b.box(x,base+length*f,.23,r*2,.034,.048,lead)
    for(let j=1;j<8;j++) radial(b,x,base+length,.242,0,r,j*Math.PI/8,.031,bronze)
    for(let i=0;i<11;i++){
      const t=i*Math.PI/11
      b.arc(x,base+length,.338,r+.022,.242,.062,i===5?limestone:0xc2b39e,3,r+.022,t+.009,t+Math.PI/11-.009)
    }
    // The elliptical window below each pediment is recessed behind a bead.
    b.disc(x,h*.441,.303,.707,glass,28,.405)
    b.box(x,h*.441,.337,1.407,.045,.06,bronze)
    b.box(x,h*.441,.337,.045,.81,.06,bronze)
  }
  if(carmo){
    const y=h*.719
    b.disc(0,y,.291,1.11,glass,42)
    for(let i=0;i<12;i++){
      const t=i*circle/12
      radial(b,0,y,.367,.28,1.08,t,.042,bronze)
      b.arc(.824*Math.cos(t),y+.824*Math.sin(t),.368,.176,.035,.04,limestone,12,.176,0,circle)
    }
    b.arc(0,y,.373,.251,.075,.073,limestone,18,.251,0,circle)
    // Fixed hands, as for the original clock texture. No inscription.
    const dial=h+4.938
    for(let i=0;i<12;i++) radial(b,0,dial,-.532,.76,.944,i*circle/12,.058,0x3c3028)
    radial(b,0,dial,-.508,0,.61,Math.PI*.82,.095,0x282423)
    radial(b,0,dial,-.506,0,.83,Math.PI*.17,.059,0x282423)
    b.ell(0,dial,-.479,.092,.092,.058,bronze)
  }
}

export function parishChurch({building,x,z,angle},floor,width,depth,style){
  const b=new ParishBatch()
  b.base=floor(x,z)
  singleChurch(b,{height:()=>b.base},building,x,z,angle,width,depth,style)
  const carmo=style==='carmo'
  b.in(x,b.base,z,angle,()=>parishFront(b,width,carmo?14.359:12.58,carmo))
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks:b.blocks}
}

export function carmo(site,source,floor){
  return parishChurch(site,floor,13.386,41.755,'carmo')
}
