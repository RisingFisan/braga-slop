import {masonry as stoneFinish} from './masonry.mjs'
// North chapel beside Misericórdia. The lower portal, adjoining wall and
// square tower are separate streamed features. See world/misericordia.md.
import {Batch} from '../src/render/geometry.js'
import {cross} from '../src/scenery/architecture.js'

const granite=0xa5937e,cap=0xb9a893,shadow=0x705f51
const palette=[0xafa08b,0x94826e,0xb2a28f,0x9e8d79,0xa69581]
function packet(b,blocks){
  return {masonry:stoneFinish(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks}
}
function stonework(b,width,h,lower=-.45){
  const rows=Math.ceil((h-lower)/.49),step=(h-lower)/rows
  for(let i=0;i<rows;i++){
    const bottom=lower+i*step
    for(let k=0;k<=Math.ceil(width);k++){
      const l=Math.max(0,k-(i%2)*.5),r=Math.min(width,k+1-(i%2)*.5)
      if(r-l<.03)continue
      const colour=palette[(i*7+k*3+Math.floor(i/4))%palette.length]
      b.panel((l+r-width)/2,bottom+step/2,.014,r-l-.018,step-.015,colour)
    }
  }
}
function battlements(b,width,h){
  const n=Math.max(4,Math.round(width/.83)),w=width/n
  b.box(0,h-.17,0,width,.19,.3,shadow)
  for(let i=0;i<n;i++){
    const x=(i+.5)*w-width/2
    b.box(x,h-.41,.061,.16,.34,.23,granite)
    b.poly([[x-w*.26,h],[x+w*.26,h],[x+w*.26,h+.57],[x,h+.91],[x-w*.26,h+.57]],-.15,.32,granite)
  }
}

// Both imported quadrilaterals wind clockwise in the X-east, Z-south map.
// Face each local +Z outwards and retain the original wall collision.
function masonry({rings,base,low},height,tower){
  const b=new Batch(),r=rings[0]
  const blocks=[{rings}]
  if(r.length!==8||rings.length!==1)throw Error('Recheck north chapel wall layout')
  const points=Array.from({length:4},(_,i)=>[r[i*2],base+height,r[i*2+1]])
  b.face(points[3],points[2],points[1],points[0],0x897566)
  for(let i=0;i<points.length;i++){
    const [x,,z]=points[i],[u,,v]=points[(i+1)%4]
    const w=Math.hypot(u-x,v-z),bottom=low-base-.38
    b.in((x+u)/2,base,(z+v)/2,Math.atan2(z-v,x-u),()=>{
      b.panel(0,(height+bottom)/2,0,w,height-bottom,shadow)
      stonework(b,w,height,bottom)
      battlements(b,w,height)
      if(tower&&Math.max(z,v)<-46){
        const ring=[]
        for(const [a,d] of [[-1,0],[1,0],[1,1.15],[-1,1.15]]){
          const [px,,pz]=b.xyz(a*w/2,0,d)
          ring.push(px,pz)
        }
        blocks.push({rings:[ring]})
        for(let i=0;i<4;i++){
          const d=1.15-.26*i,top=.12+.165*i
          b.box(0,(top-.35)/2,d/2,w,top+.35,d,granite)
          b.box(0,top,d-.13,w,.038,.26,cap)
        }
      }
      if(tower&&Math.abs(z-v)>w*.8&&x< -139){
        b.panel(0,height-2.85,.022,.18,1.33,0x3c3128)
        b.disc(0,height-2.19,.022,.09,0x3c3128,8,.12,0,Math.PI)
      }
    })
  }
  return packet(b,blocks)
}
export function seTower(source){return masonry(source,10.43,true)}
export function seAnnex(source){return masonry(source,8.52,false)}

function pointed(b,y,r,depth){
  const shoulder=y+r*1.35
  // Two curved stone runs meet above the centre of the doors.
  for(const s of [-1,1]){
    let last=[s*r,y,depth]
    for(let i=1;i<=9;i++){
      const t=i/9
      const next=[s*r*(1-t*t),y+(shoulder-y)*t,depth]
      b.beam(last,next,.17,.19,i%2?granite:cap)
      last=next
    }
  }
}
function infill(b,y,r,z,c){
  const profile=[]
  for(let i=-9;i<=9;i++){
    const t=1-Math.abs(i)/9
    profile.push([Math.sign(i)*r*(1-t*t),y+1.35*r*t])
  }
  b.poly(profile.reverse(),z,.035,c)
}

export function seChapel({x,z,angle},y){
  const b=new Batch(),blocks=[]
  function solid(u,w,d,top,c){
    const ring=[]
    for(const [a,v] of [[-1,0],[1,0],[1,-d],[-1,-d]]){
      const [px,,pz]=b.xyz(u+a*w/2,0,v)
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
    b.box(u,(top-.56)/2,-d/2,w,top+.56,d,c)
  }
  b.in(x,y,z,angle,()=>{
    const width=10.82,h=8.74,rise=2.76
    solid(0,width,13.55,h,shadow)
    // The short wall behind the west side of the steps abuts Misericórdia.
    solid(7.84,4.86,13.4,8.22,shadow)
    b.in(7.84,0,0,0,()=>stonework(b,4.86,8.22))
    stonework(b,width,h)
    b.poly([[-width/2,h],[width/2,h],[0,h+rise]],-6.77,13.54,granite)
    for(const s of [-1,1]){
      b.beam([s*width/2,h,.02],[0,h+rise,.02],.22,.28,shadow)
      b.in(s*width/2,0,-6.78,-s*Math.PI/2,()=>{
        if(s<0)stonework(b,13.5,h)
        battlements(b,13.5,h)
      })
    }
    cross(b,0,h+rise,.01,1.12,shadow)
    // Raised central bay, weathering courses, brackets and narrow lancet.
    b.box(0,5.08,.055,9.86,3.54,.12,0xc3b29d)
    // Both courses stop at their opening, leaving the door and light clear.
    for(const [level,gap] of [[3.41,1.43],[6.91,.54]]){
      for(const s of [-1,1])b.box(s*(5.06+gap)/2,level,.175,5.06-gap,.16,.36,shadow)
    }
    for(const u of [-3.6,-1.16,1.16,3.6])b.box(u,6.55,.24,.31,.52,.45,shadow)
    b.panel(0,7.99,.049,1.14,1.93,shadow)
    infill(b,8.95,.57,.043,shadow)
    pointed(b,8.95,.58,.135)
    b.panel(0,8.01,.07,.63,1.79,0xb2a38e)
    b.panel(0,2.38,.13,2.02,2.64,0x43382e)
    infill(b,3.68,1.01,.132,0x43382e)
    for(let i=0;i<3;i++){
      const r=1.04+i*.2,d=.23+i*.11
      pointed(b,3.68,r,d)
      for(const s of [-1,1])b.box(s*r,2.37,d,.17,2.64,.18,cap)
    }
    for(const s of [-1,1])for(let i=0;i<4;i++)
      b.panel(s*.49,1.45+.73*i,.151,.86,.61,0x786653)
    // Centre tread depth leaves clearance at the end of path 7542.
    b.in(0,0,1.08,0,()=>solid(2.42,15.7,1.08,.12,shadow))
    for(let i=0;i<6;i++){
      const d=1.08-i*.164,top=.19+i*.17
      b.box(2.42,top/2,d/2,15.7,top,d,granite)
      b.box(2.42,top,d-.076,15.7,.04,.16,cap)
    }
  })
  return packet(b,blocks)
}
