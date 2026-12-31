// Rua Dom Paio Mendes. Dimensions and layout inferred from the March 2026
// panoramas in world/terraces.md. Local +Z points from the façade to the street.
import {Batch,tint} from '../src/render/geometry.js'

const sides=[-1,1]
const frame=0xd7d3c8,steel=0x49443e,green=0x176542
const covers={
  ivory:[3.98,3.32,0xe5e1d8],
  linen:[5.27,4.12,0xded7c7],
  sand:[5.6,4.28,0xdbc69f],
  taupe:[5.6,4.28,0xb6a48f]
}

// Use a front and a reverse face for each thin panel. The cell material
// culls back faces, and players see both the valance and its underside.
function panel(batch,a,b,c,d,color){
  batch.face(a,b,c,d,color)
  batch.face(a,d,c,b,tint(color,.91))
}

function canopy(b,floor,width,depth,cloth){
  const w=width/2,d=depth/2,corners=[[-w,-d],[-w,d],[w,d],[w,-d]]
  // Keep the frame level and the low side of the skirt above walkers.
  const uphill=Math.max(...corners.map(([u,v])=>floor(u,v)))
  const edge=2.36+Math.max(0,uphill-.09),rise=.34+width*.04,peak=edge+rise
  const top=[0,peak,0]
  b.cyl(0,peak/2,0,.032,.048,peak,steel,8)
  b.cyl(0,peak+.026,0,.034,.078,.073,tint(cloth,.85),8)
  b.cyl(0,edge-.09,0,.095,.064,.11,steel,8)
  for(let i=0;i<4;i++){
    const [x,z]=corners[i],[u,v]=corners[(i+1)%4]
    // Corner and middle ribs tension each side. Dip the free canvas
    // between them, including the lower edge of the stitched skirt.
    const hem=j=>[x+(u-x)*j/4,edge-(j%2)*.045,z+(v-z)*j/4]
    for(let j=0;j<4;j++){
      const p=hem(j),q=hem(j+1),color=j<2?cloth:tint(cloth,.975)
      b.tri(top,p,q,color)
      b.tri(top,q,p,tint(color,.84))
      const lower=([x,y,z])=>[x,y-.142,z]
      panel(b,p,lower(p),lower(q),q,tint(color,.94))
      if(j%2===0){
        b.beam([0,peak-.028,0],[p[0],edge-.025,p[2]],.025,.028,steel)
        b.beam([0,edge-.07,0],[p[0]*.47,peak-rise*.47-.028,p[2]*.47],.021,.025,steel)
      }
    }
  }
}

function folded(b,cloth){
  b.cyl(0,1.35,0,.031,.04,2.7,steel,8)
  // Gathered canvas, tied at the waist, with alternating loose pleats.
  function fold(i){
    const a=i*Math.PI/8,loose=i%2
    return [[.88-loose*.095,.149+loose*.066],[1.61,.104+loose*.014],
      [2.41,.138+loose*.049],[2.67,.038]].map(([y,r])=>[Math.sin(a)*r,y,Math.cos(a)*r])
  }
  for(let i=0;i<16;i++){
    const p=fold(i),q=fold(i+1)
    for(let j=0;j<3;j++) b.face(p[j],q[j],q[j+1],p[j+1],i%2?cloth:tint(cloth,.89))
  }
  b.cyl(0,1.61,0,.129,.129,.083,tint(cloth,.76),10)
  b.cyl(0,2.69,0,.019,.05,.058,steel,8)
}

function chair(b,floor,seat){
  for(const s of sides) for(const t of sides){
    const x=s*.214,z=t*.202
    b.beam([x,floor(x,z)-.014,z],[s*.153,.442,t*.126],.029,.029,frame)
  }
  b.cyl(0,.445,0,.247,.233,.044,seat,10,0,0,.94)
  // Tubular wraparound arms and a curved inset back, open below the sling.
  const rail=[[-.237,.734,-.132],[-.154,.79,-.231],[0,.8,-.26],[.154,.79,-.231],[.237,.734,-.132]]
  b.tube([[-.209,.447,.072],[-.25,.653,.139],[-.25,.7,.08],...rail,
    [.25,.7,.08],[.25,.653,.139],[.209,.447,.072]],.017,frame,4,null,1,false)
  const sling=([x,y,z])=>[x*.86,y-.203,z*.83]
  for(let i=1;i<rail.length;i++){
    const a=rail[i-1],c=rail[i]
    panel(b,a,c,sling(c),sling(a),seat)
  }
}

function table(b,depth,wood){
  b.cyl(0,.006,0,.196,.236,.078,steel,8)
  b.cyl(0,.38,0,.04,.055,.69,steel,8)
  b.box(0,.717,0,.72,.034,depth,steel)
  b.box(0,.746,0,.716,.024,depth-.004,wood)
}

// A numeric height is useful on flat fixtures. In town each object samples
// its own spot and each chair leg reaches the sloping paving independently.
export function terrace({x,z,angle,style},y){
  const b=new Batch(),blocks=[]
  function floor(u,v){
    const [east,base,south]=b.xyz(u,0,v)
    return (typeof y==='function'?y(east,south):y)-base
  }
  function place(u,v,yaw,w,d,draw){
    b.in(u,floor(u,v),v,yaw,()=>{
      const ring=[]
      for(const s of sides) for(const t of sides){
        const [px,,pz]=b.xyz(s*w/2,0,s*t*d/2)
        ring.push(px,pz)
      }
      blocks.push({rings:[ring]})
      draw()
    })
  }
  function shade(u,v,cloth,width,depth){
    place(u,v,0,.46,.46,()=>{
      b.box(0,.009,0,.46,.112,.46,steel)
      if(width) canopy(b,floor,width,depth,cloth)
      else folded(b,cloth)
    })
  }
  const seat=style==='ivory'||style==='linen'?0xa79882:0xc9c3b5
  const wood=style==='bare'?0xc9b79e:style==='ivory'?0xb78d64:0xc69966
  function seatAt(u,v,yaw){
    place(u,v,yaw,.53,.535,()=>chair(b,floor,seat))
  }
  function setting(u,v,long=false,end=0){
    const depth=long?1.19:.73
    place(u,v,0,.72,depth,()=>table(b,depth,wood))
    for(const s of sides) for(const row of long?[-.315,.315]:[0]){
      seatAt(u+s*(.574+row*.046),v+row,s*Math.PI/2+.065*Math.sign(u*v+s))
    }
    if(end) seatAt(u,v+end*.584,end>0?Math.PI-.09:.09)
  }
  b.in(x,0,z,angle,()=>{
    const cover=covers[style]
    if(cover){
      const [width,depth,cloth]=cover
      shade(0,0,cloth,width,depth)
      for(const s of sides){
        if(style==='ivory') setting(s*1.065,.47,true)
        else for(const t of sides) setting(s*width*.265,t*.82-.13,false,t)
      }
    }else if(style==='green'){
      shade(0,-1.58,green,2.86,2.57)
      for(const s of sides){
        shade(s*1.12,.04,green)
        for(const t of sides) setting(s*1.17,t*.98)
      }
    }else if(style==='bare'||style==='folded'){
      if(style==='folded') shade(0,0,0xd7ccbb)
      for(const s of sides) for(const t of sides) setting(s*.92,t*.94)
    }else throw new Error('Unknown terrace style '+style)
  })
  return {positions:b.p,colors:b.c,indices:b.index,blocks}
}
