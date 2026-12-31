import {masonry} from './masonry.mjs'
// Reuse the original inferred twin-tower churches, including the hospital
// wings at São Marcos. Capture solids before Batch restores each local frame.
import {ChurchDetails} from './churchDetails.mjs'
import {niche} from './sculpture.mjs'
import {oculus,portal,twinChurch} from '../src/landmarks/churches.js'
import {balusters,cap,hipRoof,pediment,pillar,stone,tiles,white,windowArch} from '../src/scenery/architecture.js'

class ChurchBatch extends ChurchDetails {
  blocks=[];
  in(x,y,z,a,fn){
    if(!a&&Math.abs(x)===3.997&&y===9.894&&z===.709)
      return niche(this,x,y,z,1.944,0xe0d5c2,x<0?'reading':'teaching')
    if(!a&&x===0&&y===10.878&&z===.553)
      return niche(this,x,y,z,1.236,0xe0cdb0,'gathered')
    // The imported hospital frontage sits ahead of the original model's
    // recessed wings. Move both complete bays, including their walk solids.
    if(this.hospital&&Math.abs(x)===14.688&&z===-1.333) z+=1.8
    return super.in(x,y,z,a,fn)
  }
  footprint(x,z,w,d){
    const ring=[]
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [px,,pz]=this.xyz(x+u*w/2,0,z+v*d/2)
      ring.push(px,pz)
    }
    this.blocks.push({rings:[ring]})
  }
  box(x,y,z,w,h,d,...finish){
    // Ground-level masses include the nave, sacristy, towers, projecting
    // wings and lowest stair. Ignore trim and the upper courses.
    if(w>2&&d>2&&this.oY+y-h/2<=this.base+.05){
      this.footprint(x,z,w,d)
      if(h<1) super.box(x,-.4,z,w,.74,d,0x897d70)
    }
    super.box(x,y,z,w,h,d,...finish)
  }
}

export function amarante({x,z,angle,width,depth,style},y){
  if(!['santa','marcos','congregados','populo'].includes(style)||!(width>0&&depth>0))
    throw Error('Invalid twin church placement')
  const b=new ChurchBatch()
  b.hospital=style==='marcos'
  // The continuous base moulding projects 62 cm from the front wall.
  // Bring the main leaves past it without moving the recessed wing doors.
  b.doorInset=h=>style==='santa'||h>4 ? .245 : .05
  // The west end of the Santa Cruz threshold sits 30 cm above its midpoint.
  if(style==='santa') y+=.22
  b.base=y
  twinChurch(b,{height:()=>y},style,x,z,angle,width,depth)
  for(const lamp of b.props??[]){
    if(lamp.kind!=='classicLamp') continue
    b.in(lamp.x,lamp.y,lamp.z,lamp.a,()=>{
      b.footprint(0,0,.46,.46)
      b.box(0,-.36,0,.46,.8,.46,0x897d70)
    })
  }
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks:b.blocks}
}

// Adapt the original Pópulo elevation to the two courtyard openings. The
// imported convent also covers the church, so stop the wings at its nave.
export function convent({x,z,angle},y){
  const b=new ChurchBatch(),trim=0xac9d8b
  b.base=y
  b.in(x,y,z,angle,()=>{
    // Inferred rectangles in the local frame of the imported frontage.
    for(const [u,v,w,d,h] of [
      [0,-8,62,16,11.7],[2.55,-36.1,67.1,4.6,10.3],
      [-27.15,-24.9,7.7,17.8,10.3],[1.8,-24.9,17.8,17.8,10.3],
      [33.35,-17.35,5.5,32.9,10.3]
    ]){
      b.box(u,h/2-1.5,v,w,h+3,d,white)
      hipRoof(b,u,h,v,w+.38,d+.38,Math.min(3.24,d*.36),tiles)
    }
    for(let i=-6;i<=6;i++){
      if(!i) continue
      const u=i*4.68
      windowArch(b,u,.793,.048,1.738,2.811,trim,.227)
      windowArch(b,u,4.685,.048,1.731,3.333,trim,.238)
      oculus(b,u,10.071,.058,.585,trim)
    }
    portal(b,0,.05,.101,3.241,4.064,false)
    for(const i of [-1,0,1]) windowArch(b,i*1.939,5.741,.15,1.166,3.114,stone,.232)
    balusters(b,0,5.479,.812,6.538,.892)
    pediment(b,0,10.714,.356,8.711,2.976,1.374,0xc1ac91,true)
    cap(b,0,11.642,.111,61.99,.663)
    for(const sign of [-1,1]) pillar(b,sign*3.642,-.202,.373,.545,10.992,stone)
    b.footprint(0,.35,8,.78)
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks:b.blocks}
}

