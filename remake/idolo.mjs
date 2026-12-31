import {masonry} from './masonry.mjs'
// Fonte do Ídolo. The inferred Rua do Raio elevation follows idol() in
// src/landmarks/heritage.js. Keep the taper of the imported shelter at the rear.
import {Batch} from '../src/render/geometry.js'
import {ShapeUtils,Vector2} from 'three'

// Inferred reflections baked into opaque panes. Keep the sky gradient
// continuous across the transom and clip the glints to each light.
function pane(b,x,bottom,z,width,height,upper=false){
  const low=upper?0x618493:0x274551,high=upper?0xacc7cb:0x759ca8
  b.panel(x,bottom+height/2,z,width,height,[low,low,high,high])
  const stripe=(u,v)=>[x+width*(u-.5),bottom+height*v,z+.004]
  for(const [u,w] of [[.06,.12],[.22,.024]]){
    b.face(stripe(u,0),stripe(u+w,0),stripe(u+w+.58,1),stripe(u+.58,1),
      upper?[0x7396a2,0x7396a2,0xbcd5d7,0xbcd5d7]:[0x345360,0x345360,0x89adb5,0x89adb5])
  }
}

export function idolo(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  const ring=source.rings[0],outline=[],top=5.445
  for(let i=0;i<ring.length;i+=2) outline.push(new Vector2(ring[i],ring[i+1]))
  if(ShapeUtils.isClockWise(outline)) outline.reverse()
  for(let i=0;i<outline.length;i++){
    const a=outline[i],q=outline[(i+1)%outline.length],width=a.distanceTo(q)
    b.in((a.x+q.x)/2,y,(a.y+q.y)/2,Math.atan2(a.y-q.y,a.x-q.x),()=>{
      b.panel(0,2.031,0,width,6.666,0x70685f)
      const count=Math.ceil(width/1.55),span=width/count
      const stone=[0xbfaf9a,0xb3a38f,0xb9ac9c,0xc0b29e,0xb6a797]
      for(let row=0;row<8;row++){
        for(let j=0;j<count;j++){
          b.panel((j+.5-count/2)*span,.337+row*.66,.008,span-.018,.646,stone[(j*3+row)%5])
        }
      }
      b.box(0,.134,0,width,.31,.16,0x78746b)
      b.box(0,5.311,0,width+.21,.268,.42,0x797876)
    })
  }
  const v=i=>[outline[i].x,y+top,outline[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(outline,[])) b.tri(v(i),v(k),v(j),0x797876)
  b.in(site.x,y,site.z,site.angle,()=>{
    // Bridge the slight angle between the snapshot wall and the original glass.
    const steel=0x677980,dark=0x253138,edge=0xb6c1bd
    b.box(0,2.031,0,6.808,6.666,.54,0xa6937e)
    b.panel(0,2.342,.285,5.947,4.716,0x505b5f)
    b.box(0,5.311,.17,6.92,.268,.42,0x797876)
    b.box(0,4.222,.31,6.885,.624,.76,dark)
    for(let i=0;i<5;i++)b.box(0,4.005+i*.108,.717,6.86,.044,.093,steel)
    b.box(0,4.55,.46,6.98,.062,.77,edge)
    b.box(0,3.911,.47,6.94,.075,.68,steel)
    for(let i=-3;i<=3;i++)b.box(i*1.014,4.222,.77,.033,.6,.04,dark)
    for(let j=0;j<2;j++)for(let i=0;i<6;i++){
      b.panel((i-2.5)*1.13,4.727+j*.295,.282,1.112,.28,(i+j)%3?0xb9ac9c:0xc6b7a3)
    }
    b.box(0,1.354,.375,2.967,2.772,.233,0x123443)
    b.box(0,2.732,.424,5.75,.104,.196,steel)
    b.box(0,.062,.414,5.75,.125,.23,steel)
    b.box(0,1.36,.512,.069,2.55,.052,steel)
    for(const s of [-1,1]){
      for(let i=0;i<8;i++){
        b.box(s*3.192,.325+i*.653,.17,.407,.637,.281,i%3?0xb9ac9c:0xc6b7a3)
      }
      pane(b,s*.699,.125,.501,1.32,2.546)
      pane(b,s*2.15,.125,.308,1.32,2.546)
      pane(b,s*.725,2.785,.308,1.39,1.088,true)
      pane(b,s*2.15,2.785,.308,1.32,1.088,true)
      b.box(s*.698,.183,.514,1.32,.113,.034,edge)
      b.box(s*2.15,.225,.361,1.321,.201,.102,dark)
      b.box(s*1.443,1.392,.485,.08,2.6,.102,steel)
      for(const h of [.39,2.36])b.box(s*1.411,h,.542,.122,.128,.045,edge)
      b.box(s*2.9,1.954,.384,.19,4.01,.213,steel)
      b.box(s*2.953,1.987,.496,.022,3.821,.018,edge)
      b.box(s*1.45,3.319,.361,.08,1.18,.122,steel)
      for(const h of [.96,1.58])b.box(s*.132,h,.555,.057,.055,.11,dark)
      b.box(s*.132,1.27,.614,.044,.772,.049,edge)
    }
    b.box(0,3.319,.361,.065,1.18,.122,steel)
    for(const [center,half,depth] of [[0,3.404,.27],[0,1.484,.5],[-2.9,.095,.49],[2.9,.095,.49]]){
      const edge=[]
      for(const [u,d] of [[-half,-.27],[half,-.27],[half,depth],[-half,depth]]){
        const [x,,z]=b.xyz(center+u,0,d)
        edge.push(x,z)
      }
      blocks.push({rings:[edge]})
    }
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}

