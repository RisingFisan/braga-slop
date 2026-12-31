// Inferred Capela de São João da Ponte, adapted from ponteChapel in
// landmarks/churches.js. The snapshot chancel steps in on the east side.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,cross,iron} from '../src/scenery/architecture.js'
import {statue} from './sculpture.mjs'
import {fanlight} from './chapelDetails.mjs'
import {landmarkMesh} from './masonry.mjs'

const wash=0xf0eee6,granite=0x938a7e,trim=0xb3a99a,shade=0x716b64
const brass=0xc89b57,slate=0x4b4949,glass=[0x213341,0x293d48,0x69818a,0x536d78]
const stones=[granite,trim,shade,0xa39a8b,0xbaa98c]

function slit(b,x,y,w,h){
  const rows=Math.ceil(h/.39)
  b.panel(x,y,.012,w,h,glass,S.glass)
  for(const s of both){
    b.box(x+s*(w+.113)/2,y,.042,.113,h,.147,granite,S.ashlar)
    b.box(x+s*w/4,y,.052,.025,h,.032,iron)
  }
  for(let i=1;i<rows;i++) b.box(x,y+h*(i/rows-.5),.067,w,.027,.035,iron)
  b.box(x,y+h/2+.065,.046,w+.225,.13,.159,granite,S.ashlar)
  b.moulding(x,y-h/2-.056,.057,w+.32,.114,.238,trim,.019)
}

// Keep the plinth on the imported edge. The exposed foundation is over
// two metres deeper at the downhill end of the chapel than at the door.
function wall(b,[x,z],[u,v],top,low,windows=[]){
  const w=Math.hypot(u-x,v-z)
  b.in(x,0,z,Math.atan2(v-z,u-x),()=>{
    b.panel(w/2,(low+.65)/2,0,w,.65-low,granite,S.ashlar)
    b.panel(w/2,(top+.65)/2,0,w,top-.65,wash,S.stucco)
    b.moulding(w/2,.648,0,w+.084,.112,.129,trim,.022)
    for(const a of [.217,w-.217]){
      b.box(a,(top+.69)/2,.009,.434,top-.69,.091,granite,S.ashlar)
      b.moulding(a,top-.176,.018,.537,.143,.179,trim,.016)
    }
    for(const [a,y,width,height] of windows) slit(b,a<0?w+a:a,y,width,height)
  })
}

// The two gables follow the taper of each pair of imported side walls.
function roof(b,front,back,eave,ridge,sign){
  function gable([left,right],s){
    const x=(left[0]+right[0])/2,z=(left[1]+right[1])/2
    const a=[left[0],eave,left[1]],c=[right[0],eave,right[1]]
    b.tri(s>0?a:c,s>0?c:a,[x,ridge,z],wash,S.stucco)
    const peak=[x,ridge+.095,z+s*.18],ends=[]
    for(const f of both){
      const p=f<0?a:c
      const edge=[p[0]+f*.19,eave,p[2]+s*.18]
      b.beam(edge,peak,.162,.18,slate,S.roof)
      b.beam([p[0],eave-.047,p[2]],[x,ridge-.053,z],.145,.187,granite,S.stone)
      ends.push(edge)
    }
    if(s===sign){
      b.box(x,ridge+.122,z,.357,.236,.387,granite,S.ashlar)
      cross(b,x,ridge+.21,z,s>0?1.05:.8,trim)
    }
    return [ends[0],peak,ends[1]]
  }
  const a=gable(front,1),c=gable(back,-1)
  for(const i of [0,2]){
    b.beam(a[i],c[i],.14,.176,slate,S.roof)
    // Narrow slate courses keep the roof legible from the park.
    const row=(edge,t)=>edge[i].map((p,j)=>p+(edge[1][j]-p)*t)
    const count=Math.ceil(Math.abs(a[i][0]-a[1][0])/.32)
    for(let k=0;k<count;k++){
      const start=k/count,end=(k+1)/count
      const [l,r]=i===0?[a,c]:[c,a]
      b.face(row(l,start),row(l,end),row(r,end),row(r,start),
        [0x514f50,0x64605f,0x64605f,0x514f50],S.roof)
    }
  }
  b.beam(a[1],c[1],.2,.19,slate,S.roof)
}

function portal(b,solid){
  solid(0,.62,2.4,1.35,.31)
  b.moulding(0,.358,.38,2.08,.097,.842,trim,.017)
  b.box(0,1.814,.021,2.694,3.54,.108,granite,S.ashlar)
  b.panel(0,1.28,.092,1.6,1.77,0x33231e,S.door)
  for(const s of both){
    const x=s*.397,p=s*1.418
    b.box(x,1.28,.106,.776,1.766,.022,0x70412c,S.door)
    for(const y of [.72,1.28,1.84]){
      b.box(x,y,.125,.644,.458,.026,0x3f261c,S.door)
      b.box(x,y,.142,.549,.362,.035,0x8a5234,S.door)
      for(const f of both) b.moulding(x,y+f*.199,.149,.603,.037,.049,0xac704b,.012,S.woodDeck)
    }
    b.ell(s*.121,1.344,.178,.044,.072,.036,brass,10,5)
    b.arc(s*.121,1.284,.207,.048,.016,.023,brass,14,.061,.58*Math.PI,2.42*Math.PI)
    b.box(s*.928,1.282,.14,.256,1.77,.274,trim,S.ashlar)
    b.moulding(s*.948,2.149,.182,.394,.129,.358,trim,.021)
    solid(p,.234,.628,.558,.369)
    b.moulding(p,.449,.234,.589,.16,.547,trim,.026)
    b.lathe(p,.526,.234,[[0,.247],[.118,.219],[2.586,.189],[2.714,.255]],granite,12)
    b.box(p,3.329,.234,.537,.185,.506,granite,S.ashlar)
    b.moulding(p,3.471,.234,.674,.132,.61,trim,.023)
  }
  fanlight(b,2.16,.104,.8)
  b.arc(0,2.16,.163,.8,.256,.215,shade,33)
  for(let i=0;i<11;i++){
    const a=i*Math.PI/11
    b.arc(0,2.16,.282,.8,i===5?.296:.256,.084,i%2?0xa39a8b:trim,3,.8,a+.008,a+Math.PI/11-.008)
  }
  b.moulding(0,3.636,.18,3.621,.203,.655,trim,.032)
  b.moulding(0,3.791,.18,3.763,.137,.748,granite,.022)
  // The niche and its shelf project past the cornice and the arch key.
  b.box(0,3.564,.316,1.137,.844,.539,granite,S.ashlar)
  b.panel(0,3.579,.594,.859,.738,0x38332e)
  b.disc(0,3.948,.594,.43,0x38332e,20,.296,0,Math.PI)
  for(const s of both) b.box(s*.501,3.571,.568,.143,.756,.248,trim,S.stone)
  b.arc(0,3.948,.324,.43,.143,.736,trim,20,.296)
  b.moulding(0,3.18,.523,1.38,.14,.663,trim,.022)
  statue(b,0,3.244,.71,.575,0xbaa98c,{detail:'parapet',pose:'teaching',turn:.167})
}

export function ponte({x,z,angle},source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(x,z)
  b.in(x,y,z,angle,()=>{
    const corners=[],ring=source.rings[0]
    let low=0
    for(let i=0;i<ring.length;i+=2){
      const dx=ring[i]-x,dz=ring[i+1]-z
      corners.push([dx*b.cs+dz*b.sn,dz*b.cs-dx*b.sn])
      low=Math.min(low,floor(ring[i],ring[i+1])-y-.26)
    }
    // Resolve the front, shoulder and rear pairs independently of ring order.
    corners.sort((a,c)=>c[1]-a[1])
    const pair=i=>corners.slice(i,i+2).sort((a,c)=>a[0]-c[0])
    const [l,r]=pair(0),[step,end]=pair(2),[a,c]=pair(4)
    const join=[l[0]+(a[0]-l[0])*(step[1]-l[1])/(a[1]-l[1]),step[1]]
    wall(b,l,r,4.1,low)
    wall(b,r,end,4.1,low,[[5,2.35,.5,1.3],[10,2.2,.5,1.1]])
    wall(b,end,join,4.1,low)
    wall(b,join,l,4.1,low,[[-4.5,2.35,.55,1.5],[-9,2.2,.5,1.1],[-1.6,1,.35,.35]])
    wall(b,step,c,3.5,low,[[2.2,2,.4,.95]])
    wall(b,c,a,3.5,low)
    wall(b,a,join,3.5,low,[[-1.75,2,.4,.95]])
    roof(b,[l,r],[join,end],4.1,6.5,1)
    // The asymmetric chancel meets the slope rather than the ridge of
    // the nave. Lower its ridge cap to fit beneath the main slate courses.
    roof(b,[join,step],[a,c],3.5,5.3,-1)
    b.in((l[0]+r[0])/2,0,(l[1]+r[1])/2,Math.atan2(r[1]-l[1],r[0]-l[0]),()=>{
      portal(b,(u,v,w,d,top)=>{
        const loop=[]
        for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          const [px,,pz]=b.xyz(u+i*w/2,0,v+j*d/2)
          loop.push(px,pz)
        }
        blocks.push({rings:[loop]})
        b.box(u,(top+low)/2,v,w,top-low,d,granite,S.ashlar)
      })
    })
  })
  return landmarkMesh(b,blocks,{stones,gain:.66})
}
