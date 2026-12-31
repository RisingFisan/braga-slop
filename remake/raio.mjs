import {masonry} from './masonry.mjs'
// Palácio do Raio, adapted from the original landmarks/civic.js. The tiled
// elevation is inferred. Keep the rear wings on the imported polygon.
import {Batch,tint} from '../src/render/geometry.js'
import {both,stone,light,gilt,orb,finial,cap,herald,hipRoof,pillar,balusters} from '../src/scenery/architecture.js'
import {statue} from './sculpture.mjs'
import {ShapeUtils,Vector2} from 'three'

const blue=0x284fbc,slateBlue=0x183872,grey=0xab9987

// Shallow relief on the granite heads and the wrought iron balcony rails.
function ring(b,x,y,z,rx,ry,width,color){
  let prev
  for(let i=0;i<=12;i++){
    const a=i*Math.PI/6,u=Math.cos(a),v=Math.sin(a)
    const p=[x+(rx-width)*u,y+(ry-width)*v,z],q=[x+rx*u,y+ry*v,z]
    if(prev) b.face(prev[0],prev[1],q,p,color)
    prev=[p,q]
  }
}

function scroll(b,x,y,z,s,c){
  for(const f of both){
    ring(b,x+f*.714*s,y+.096*s,z,.244*s,.281*s,.082*s,c)
    b.beam([x+f*.89*s,y+.137*s,z],[x+f*1.051*s,y+.468*s,z],.085*s,.178,c)
    b.beam([x+f*1.046*s,y+.429*s,z],[x+f*.32*s,y+.831*s,z],.157*s,.236,c)
    b.ell(x+f*.275*s,y+.797*s,z,.174*s,.204*s,.152*s,c,6,3)
  }
  ring(b,x,y+.761*s,z+.022,.346*s,.374*s,.166*s,c)
  b.ell(x,y+.719*s,z+.065,.162*s,.172*s,.091*s,light,6,4)
}

function ornateWindow(b,x,y,z,w,h){
  b.box(x,y+h/2,z,w+.483,h+.492,.322,grey)
  b.panel(x,y+h/2,z+.175,w,h,0x35485d)
  const frame=0xf5ebd6
  for(const dx of [-.47,0,.47]) b.panel(x+w*dx,y+h/2,z+.18,.077,h,frame)
  for(let i=0;i<=4;i++) b.panel(x,y+.044+(h-.088)*i/4,z+.181,w,.078,frame)
  b.box(x,y-.169,z+.097,w+.823,.146,.436,grey)
  const t=y+h+.094,s=w*.713
  b.poly([[x-w*.851,t-.246],[x-w*.77,t+.261],[x,t+s*.93],[x+w*.771,t+.261],[x+w*.851,t-.246]],z+.091,.336,grey)
  scroll(b,x,t,z+.29,s,grey)
}

function door(b,x,y,z,h,c){
  b.in(x,y,z,0,()=>{
    b.box(0,h*.5,.146,2.489,h+.298,.378,c)
    for(const s of both){
      pillar(b,s*1.27,0,.255,.331,h+.051,c)
      b.box(s*1.327,h*.5,.45,.095,h-.87,.099,tint(c,.87))
      const u=s*.459
      b.box(u,h*.5,.481,.885,h-.114,.06,blue)
      for(const mid of [h*.252,h*.752]){
        b.box(u,mid,.522,.682,h*.386,.036,slateBlue)
        b.box(u,mid,.548,.578,h*.354,.036,tint(blue,1.044))
      }
      b.ell(s*.128,h*.407,.646,.047,.061,.041,gilt,7,4)
    }
    b.poly([[-1.385,h-.017],[-1.124,h+.543],[0,h+1.068],[1.124,h+.543],[1.385,h-.017]],.213,.489,c)
    scroll(b,0,h-.125,.516,1.312,c)
    b.box(0,-.085,.505,3.535,.406,1.116,stone)
  })
}

function balcony(b,x){
  b.in(x,4.867,.115,0,()=>{
    const w=3.236
    b.box(0,-.045,.406,w+.233,.201,.943,stone)
    for(const h of [.121,.785,.927]) b.box(0,h,.805,w,.046,.048,slateBlue)
    for(const s of both){
      b.box(s*w/2,.511,.786,.054,.952,.064,slateBlue)
      b.box(s*w/2,.944,.392,.052,.054,.802,slateBlue)
    }
    for(let j=-5;j<=5;j++){
      b.box(j*w/11,.497,.805,.034,.898,.027,slateBlue)
      if(j%2===0) ring(b,j*w/11,.477,.81,.149,.265,.023,slateBlue)
    }
  })
}

function frontage(b){
  b.box(0,-.317,.081,25.344,1.589,.39,grey)
  b.panel(0,5.235,.043,24.918,10.445,0x6897d7)
  // Recreate the azulejo repeat in vertex colours for the offline renderer.
  for(let j=-28;j<=28;j++) for(let i=0;i<22;i++){
    const x=j*.42,y=.69+i*.42
    b.face([x-.135,y,.046],[x,y-.135,.046],[x+.135,y,.046],[x,y+.135,.046],
      (i+j)%2?0xa9d0f9:0x3265aa)
  }
  b.box(0,10.211,0,25.734,.669,.637,stone)
  cap(b,0,10.617,.119,26.017,1.065,grey)
  balusters(b,0,10.871,.226,24.336,1.035,grey,.428)
  for(const s of both){
    for(const d of [11.788,12.266]) pillar(b,s*d,-.317,.126,.52,10.625,grey)
    pillar(b,s*1.887,4.931,.053,.281,5.216,grey)
    finial(b,s*12.165,11.879,.172,.792,grey)
    for(let i=1;i<=3;i++){
      const x=s*i*3.316
      b.box(x,11.397,.156,.422,1.183,.534,grey)
      orb(b,x,12.054,.151,.597,grey)
      b.ell(x,12.914,.162,.171,.29,.191,grey,7,4)
      ornateWindow(b,x,5.076,.023,1.342,2.982)
      balcony(b,x)
      if(i===2) door(b,x,.076,-.049,3.336,grey)
      else ornateWindow(b,x,1.042,.059,1.41,2.249)
    }
  }
  door(b,0,.104,.157,3.568,stone)
  ornateWindow(b,0,5.067,.226,1.617,3.16)
  for(const s of both){
    pillar(b,s*1.491,5.075,.292,.316,3.772,grey,true)
    b.box(s*1.482,5.035,.689,.582,.331,.495,stone)
    statue(b,s*1.482,5.197,.701,.825,grey,{detail:'parapet',mirror:s<0,turn:.28})
  }
  b.box(0,4.763,.521,3.862,.256,1.51,stone)
  balusters(b,0,4.895,1.163,3.518,.935,grey,.276)
  b.poly([[-2.413,10.852],[-2.026,11.701],[-.635,12.764],[0,13.312],[.635,12.764],[2.026,11.701],[2.413,10.852]],.153,.851,grey)
  scroll(b,0,10.561,.609,2.239,stone)
  herald(b,0,11.573,.772,.855)
  orb(b,0,13.127,.356,.598)
}

export function raio(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  const r=source.rings[0],outline=[],top=10.32
  for(let i=0,j=r.length-2;i<r.length;j=i,i+=2){
    outline.push(new Vector2(r[i],r[i+1]))
    const dx=r[j]-r[i],dz=r[j+1]-r[i+1],width=Math.hypot(dx,dz)
    b.in(r[i]+dx/2,y,r[i+1]+dz/2,Math.atan2(dz,dx),()=>{
      b.panel(0,(top-3)/2,0,width,top+3,0xe8c288)
      b.box(0,top-.12,0,width,.24,.31,grey)
    })
  }
  const v=i=>[outline[i].x,y+top,outline[i].y]
  for(const [i,j,k] of ShapeUtils.triangulateShape(outline,[])) b.tri(v(i),v(k),v(j),0xad6546)
  b.in(site.x,y,site.z,site.angle,()=>{
    hipRoof(b,0,top,-3.76,25,7.53,2.14)
    hipRoof(b,2,top,-13.1,19.5,15,2.39)
    hipRoof(b,-3,top,-23.2,29.3,10.9,2.44)
    frontage(b)
    // Project the plinth and the three closed doorsteps onto the pavement.
    for(const [center,width,depth] of [[0,25.344,.276],[0,3.535,1.22],[-6.632,3.535,1.014],[6.632,3.535,1.014]]){
      const loop=[]
      for(const [s,d] of [[-1,0],[1,0],[1,depth],[-1,depth]]){
        const [x,,z]=b.xyz(center+s*width/2,0,d)
        loop.push(x,z)
      }
      blocks.push({rings:[loop]})
    }
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks}
}
