import {masonry} from './masonry.mjs'
// Same Batch and stonework kit as the original singleChurch, with the
// portal rebuilt from the street views in world/misericordia.md.
import {Batch,tint} from '../src/render/geometry.js'
import {archRim,both,cap,cross,pediment,pillar} from '../src/scenery/architecture.js'

export function misericordia({rings,base,low}){
  const b=new Batch(),blocks=[{rings}]
  const stone=0xb9a892,trim=0xcab9a0,shadow=0x786859,door=0x392c28
  const ring=rings[0]
  // Follow the imported quadrilateral even if its starting vertex changes.
  if(rings.length!==1||ring.length!==8)throw Error('Recheck Misericórdia footprint and portal alignment')
  const corners=Array.from({length:4},(_,i)=>ring.slice(i*2,i*2+2)).sort((a,b)=>a[1]-b[1])
  const [west,east]=corners.slice(0,2).sort((a,b)=>a[0]-b[0])
  const [rearWest,rearEast]=corners.slice(2).sort((a,b)=>a[0]-b[0])
  const width=Math.hypot(west[0]-east[0],west[1]-east[1])
  const midpoint=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2]
  const front=midpoint(west,east),rear=midpoint(rearWest,rearEast)
  const angle=Math.atan2(west[1]-east[1],west[0]-east[0])
  const eave=11.2,rise=2.65
  const at=([x,z],h)=>[x,base+h,z]
  const wall=[west,east,rearEast,rearWest]
  for(let i=0;i<4;i++){
    const p=wall[i],q=wall[(i+1)%4]
    b.face(at(p,low-base-.4),at(p,eave),at(q,eave),at(q,low-base-.4),stone)
  }
  for(const [a,c,d,e] of [[west,rearWest,rear,front],[front,rear,rearEast,east]]){
    const roof=p=>at(p,p===front||p===rear?eave+rise:eave)
    b.face(roof(a),roof(c),roof(d),roof(e),0xb36144)
  }
  b.tri(at(rearWest,eave),at(rearEast,eave),at(rear,eave+rise),stone)
  function block(x,w,d){
    const ring=[]
    for(const [u,v] of [[x-w/2,0],[x+w/2,0],[x+w/2,d],[x-w/2,d]]){
      const [px,,pz]=b.xyz(u,0,v)
      ring.push(px,pz)
    }
    blocks.push({rings:[ring]})
  }
  b.in(front[0],base,front[1],angle,()=>{
    // Narrow ashlar joints, with alternating bond on the exposed wall.
    for(let i=0;i<22;i++){
      const y=i*.51
      b.panel(0,y,.009,width,.019,0x998975)
      for(let x=-4.95+i%2*.55;x<width/2;x+=1.1)b.panel(x,y+.255,.009,.014,.5,0xa59481)
    }
    // The flight leads to a closed portal. The same envelopes delimit
    // the stairs and the projecting bases for both columns on each side.
    const depth=2.38,stairs=9
    block(0,4.2,depth)
    for(let i=0;i<stairs;i++){
      const d=depth-i*.235,w=4.2-i*.123,h=.14+i*.2
      b.box(0,(h-.44)/2,d/2,w,h+.44,d,shadow)
      b.box(0,h,d-.115,w,.065,.23,stone)
    }
    for(const s of both){
      const x=s*3.18
      block(x,3.32,1.21)
      b.box(x,.57,.53,3.12,2.1,1.06,0x978573)
      cap(b,x,1.55,.55,3.09,1.19,trim)
      b.box(x,2.59,.48,2.9,1.53,.96,stone)
      cap(b,x,3.31,.48,3.04,1.1,trim)
      for(const u of [2.28,4.03]){
        pillar(b,s*u,3.54,.56,.67,5.21,trim,true)
        cap(b,s*u,8.85,.56,1.15,1.15,trim)
      }
      b.box(x,9.43,.34,2.96,.79,.69,stone)
      for(let i=-1;i<=1;i++)b.box(x+i*.93,9.48,.77,.27,.68,.26,trim)
      cap(b,x,9.94,.45,3.28,1.12,trim)
    }
    // Nested archivolts, wood panels and a recessed upper light.
    const spring=6.01,radius=1.34
    b.panel(0,3.85,.045,2*radius,4.34,door)
    b.disc(0,spring,.045,radius,door,24,radius,0,Math.PI)
    for(let i=0;i<3;i++){
      const r=radius+i*.154,z=.13+i*.074,c=[shadow,trim,stone][i]
      archRim(b,0,spring,z,r,.154,.18,c,19)
      for(const s of both)b.box(s*(r+.077),3.84,z,.154,4.34,.18,c)
    }
    for(const s of both){
      for(let i=0;i<4;i++){
        b.panel(s*.66,2.32+i*1.04,.057,1.13,.91,0x261d1b)
        b.panel(s*.66,2.32+i*1.04,.062,.98,.78,0x44332b)
      }
      b.box(s*1.58,spring,.29,.63,.19,.4,trim)
    }
    b.poly([[-.24,7.27],[.24,7.27],[.37,7.96],[-.37,7.96]],.44,.27,trim)
    cap(b,0,8.08,.32,4,.79,trim)
    b.panel(0,9.26,.04,2.16,1.91,shadow)
    b.panel(0,9.26,.065,1.69,1.62,0x657077)
    for(const s of both)pillar(b,s*1.13,8.32,.24,.31,1.94,trim)
    cap(b,0,10.26,.31,3.16,.83,trim)
    // Broad triangular crown with low relief and a small cross.
    cap(b,0,10.93,.16,width+.08,.83,trim)
    pediment(b,0,eave,.1,width,rise,.48,stone)
    for(let i=-4;i<=4;i++)b.box(i*1.08,10.77,.44,.28,.31,.38,tint(stone,1.03))
    b.arc(0,11.44,.44,.88,.14,.18,trim,16,.47)
    cross(b,0,eave+rise+.12,.14,1.13,shadow)
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks}
}
