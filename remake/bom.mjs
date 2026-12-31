// Inferred Bom Jesus do Monte exterior, adapted from bomJesus in
// src/landmarks/sanctuaries.js. Local +Z looks out over the Escadório.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {plinthCap,statue} from './sculpture.mjs'
import {both,stone,light,dark,white,iron,gilt,cross,cap,pediment,
  pillar,dome,archRim,spandrel,finial,bell} from '../src/scenery/architecture.js'
import {classicLamp} from '../src/scenery/props.js'
import {landmarkMesh,parkBench,tiledHipRoof} from './masonry.mjs'

const grey=0xa7a093,pearl=0xfff9f1,ash=0x938a7e,edge=0xc9beac,shadow=0x756d62
const brass=0xb48c51,lead=0x76634e,clay=0x9b6551,pi=Math.PI
const extraStoneColors=[grey,ash,edge,shadow,tint(grey,.96),tint(grey,1.075),tint(grey,.8),tint(grey,1.09),tint(grey,.7),
  ...[grey,ash].flatMap(c=>[tint(c,1.08),tint(c,.87),tint(tint(c,1.08),.87),tint(tint(c,.87),.87)])]

class Basilica extends Batch {
  blocks=[]
  // Snap the shared dome's residual cos(π/2) radius to zero so Batch
  // finishes the apex with a triangle fan even at Float32 precision.
  cyl(x,y,z,top,bottom,h,colour,...rest){
    const start=this.tex.length
    super.cyl(x,y,z,top<1e-9?0:top,bottom,h,colour,...rest)
    // Tag only the crossing dome's shell. Keep its ribs and shared rings.
    if(colour===clay) this.tex.fill(S.roof,start)
  }
  // Use the active frame for both the stonework and its ground projections.
  block(x,z,w,d){
    const ring=[]
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [px,,pz]=this.xyz(x+u*w/2,0,z+v*d/2)
      ring.push(px,pz)
    }
    this.blocks.push({rings:[ring]})
  }
}

// Retain the finish tags while replacing the original painted details.
// Recess the glass behind the stone reveals and model the bars in relief.
function fanlight(b,y,r){
  const n=r<.8?10:16,spokes=r<.8?4:8
  b.disc(0,y,.034,r,lead,n,r,0,pi)
  b.disc(0,y,.051,r-.055,0x597585,n,r-.055,0,pi,S.darkWindow)
  b.arc(0,y,.112,r,.235,.264,grey,n)
  for(let i=1;i<spokes;i++){
    const a=pi*i/spokes
    b.beam([0,y,.089],[r*Math.cos(a),y+r*Math.sin(a),.089],.041,.051,brass)
  }
  b.box(0,y,.104,r*2,.104,.129,lead)
  b.poly([[-.119,y+r-.06],[.119,y+r-.06],[.175,y+r+.349],[-.175,y+r+.349]],.206,.174,edge)
}

function glazing(b,x,y,w,h,arched=false){
  b.in(x,y,0,0,()=>{
    const r=w/2,k=arched?h-r:h
    b.panel(0,k/2,.034,w,k,[0x233541,0x304655,0x617e90,0x486573],S.darkWindow)
    for(const s of both){
      b.box(s*(r+.117),k/2,.112,.234,k+.014,.264,grey,S.granite)
      b.box(s*(r-.028),k/2,.081,.066,k,.091,lead)
      if(w>1.6) b.panel(s*r/2,k/2,.076,.039,k,brass)
    }
    b.box(0,k/2,.104,.072,k,.094,lead)
    const rows=Math.ceil(k/.86)
    for(let i=1;i<rows;i++) b.panel(0,k*i/rows,.084,w,.047,lead)
    b.moulding(0,-.099,.123,w+.747,.198,.451,edge,.035,S.stone)
    b.box(0,-.249,.063,w+.424,.103,.293,ash)
    if(arched) fanlight(b,k,r)
    else b.box(0,h+.104,.112,w+.47,.219,.264,grey,S.granite)
  })
}

function portal(b,x,y,w,h,arched=false){
  b.in(x,y,0,0,()=>{
    const k=arched?h-w/2:h
    b.box(0,k/2,.082,w+.11,k+.055,.16,0x361f1b,S.door)
    for(const s of both){
      const u=s*w/4
      b.box(u,k/2,.171,w*.484,k-.063,.062,0x593326,S.door)
      for(let j=0;j<3;j++){
        const v=k*(j+.5)/3
        b.panel(u,v,.209,w*.404,k*.279,0x966244,S.door)
        b.panel(u,v,.217,w*.369,k*.252,0x351e19,S.door)
        b.box(u,v,.236,w*.326,k*.223,.072,0x70412e,S.door)
      }
      b.box(s*.132,1.219,.279,.119,.351,.049,brass)
      b.ell(s*.132,1.282,.328,.052,.065,.052,gilt,8,4)
      b.arc(s*.132,1.19,.353,.068,.025,.031,gilt,9,.091,0,2*pi)
      pillar(b,s*(w/2+.191),0,.193,.374,k+.048,grey)
    }
    if(arched) b.in(0,0,.129,0,()=>fanlight(b,k,w/2))
    else cap(b,0,h+.124,.161,w+1,.529,grey)
    // The sill includes the full spread of the jambs' wider foot blocks.
    b.box(0,-.071,.241,w+.876,.26,.79,grey,S.granite)
    if(y<.5) b.block(0,.241,w+.876,.79)
  })
}

function dial(b,y){
  // Both decorative clocks have raised hour marks and hands, no numerals.
  b.disc(0,y,.114,1.255,pearl,36)
  b.arc(0,y,.083,1.222,.247,.342,ash,36,1.222,0,2*pi)
  b.arc(0,y,.188,1.173,.062,.157,gilt,36,1.173,0,2*pi)
  const at=(a,r)=>[Math.sin(a)*r,y+Math.cos(a)*r,.171]
  for(let i=0;i<12;i++){
    const a=i*pi/6,quarter=i%3===0
    b.beam(at(a,quarter ? .836 : .915),at(a,1.083),quarter ? .098 : .057,.057,iron)
  }
  for(const [a,r] of [[-.96,.614],[pi/3,.878]]) b.beam(at(a,-.135),at(a,r),.076,.071,iron)
  b.ell(0,y,.216,.118,.118,.081,gilt,10,5)
}

// Retain the original 'bom' lantern profile. The higher, forward headstock
// keeps the bell's mouth and clapper in view above the stone parapet.
function gallery(b,w,side){
  const f=w/2,r=w*.21,pier=f-r,h=w*1.054,spring=w*.661,capRadius=w*.377
  cap(b,0,-.08,0,w+.54,w+.54,grey)
  for(const s of both) for(const t of both){
    b.box(s*(f-pier/2),h/2,t*(f-pier/2),pier,h,pier,grey,S.granite)
    const u=s*(f-.23),v=t*(f-.23)
    b.box(u,h+.67,v,.533,.94,.533,grey,S.stone)
    finial(b,u,h+1.05,v,w*.113,grey)
  }
  for(let i=0;i<4;i++) b.in(0,0,0,i*pi/2,()=>{
    for(const s of both) pillar(b,s*(f-.446),.164,f,.417,h-.171,tint(grey,.96))
    spandrel(b,0,spring,f-.481,r,h,.966,grey,12)
    archRim(b,0,spring,f+.02,r,.212,.217,tint(grey,1.08),13)
    b.box(0,.376,f,w,.351,.4,dark,S.stone)
    b.box(0,.636,f,w+.145,.183,.587,grey)
  })
  b.in(0,0,.617,0,()=>{
    for(const s of both) b.box(s*1.516,4.893,0,.157,1.265,.204,iron)
    b.box(0,4.341,0,w*.71,.258,.321,0x513a2b,S.woodDeck)
    b.in(side*.249,2.473,0,0,()=>{
      b.cyl(0,1.517,0,.079,.079,.752,iron,8)
      bell(b,0,0,0,.892)
      b.cyl(0,.103,0,.898,.94,.062,brass,12)
      b.cyl(0,.837,0,.566,.591,.049,brass,12)
    })
  })
  cap(b,0,h+.05,0,w+.391,w+.39,grey)
  b.cyl(0,h+.635,0,capRadius,capRadius,.867,grey,16)
  dome(b,0,h+1.013,0,capRadius,capRadius*.88,light,20,6)
  b.lathe(0,h+1.047+capRadius*.77,0,[[0,.451],[.53,.237],[.68,.297],[.962,.134]],dark,8)
  cross(b,0,h+1.95+capRadius*.77,0,1.402)
}

function tower(b,side){
  const w=5.386,f=w/2,h=17.408
  b.in(side*9.336,0,.477-f,0,()=>{
    b.box(0,(h-3)/2,0,w,h+3,w,white,S.stucco)
    b.box(0,-.94,0,w+.23,4.04,w+.264,grey,S.granite)
    b.block(0,0,w+.23,w+.264)
    for(let i=0;i<4;i++) b.in(0,0,0,i*pi/2,()=>{
      for(const s of both){
        const u=s*(f-.389)
        pillar(b,u,.8,f+.085,.624,h*.49-.73,grey)
        pillar(b,u,h*.49+.11,f+.084,.618,h*.51-.13,grey)
        b.block(u,f+.085,.824,.587)
      }
      cap(b,0,h*.49,f,w+.37,.625,grey)
      b.in(0,0,f,0,()=>{
        if(i===0){
          dial(b,h*.771)
          portal(b,0,.159,w*.331,3.346)
          pediment(b,0,3.996,.203,2.77,.76,.478,grey)
        }else if(i===(side>0?3:1)){
          glazing(b,0,2.38,1.028,3.477)
          glazing(b,0,h*.613,w*.257,h*.26)
        }else if(i===2) glazing(b,0,15.1,1.183,1.389,true)
      })
    })
    b.in(0,h,0,0,()=>gallery(b,w-.17,side))
  })
}

function portico(b){
  b.box(0,7.63,-.44,13.744,17.36,1.557,white,S.stucco)
  // Five full-depth courses. Only the lowest defines the closed stair apron.
  for(let i=0;i<5;i++){
    const front=3.209-i*.36,w=15.683-i*.44,y=.136*(i+1)
    b.box(0,(y-.466)/2,(front-.047)/2,w,y+.454,front-.047,grey,S.granite)
    b.moulding(0,y-.038,front-.087,w,.076,.174,edge,.017,S.granite)
    if(!i) b.block(0,front/2,w,front)
  }
  for(const x of [-5.906,-2.16,2.16,5.906]){
    b.box(x,1.359,.819,1.082,1.866,1.03,ash,S.granite)
    cap(b,x,2.045,.819,1.096,1.064,grey)
    pillar(b,x,2.219,1.01,.833,12.84,grey,true)
    for(const y of [2.767,14.492]) b.cyl(x,y,1.01,.463,.457,.109,edge,16)
  }
  b.in(0,0,.339,0,()=>{
    for(const x of [-4.02,0,4.02]){
      const h=x?4.252:5.552
      portal(b,x,.746,x?2.002:2.706,h)
      pediment(b,x,h+1.246,.322,x?2.906:3.595,x ? .94 : .785,.592,grey)
      if(x){
        // Dark arched statue niches beside the central glazed bay.
        b.panel(x,8.477,.024,1.713,2.622,shadow)
        b.disc(x,9.788,.024,.8565,shadow,18,.8565,0,pi)
        b.arc(x,9.788,.132,.8565,.199,.292,grey)
        for(const s of both) b.box(x+s*.956,8.477,.132,.199,2.622,.292,grey)
        plinthCap(b,x,7.073,.28,2.203,1.036,grey)
        statue(b,x,7.353,.493,1.728,light,{detail:'parapet',hair:'beard',
          pose:x<0?'reading':'teaching',mirror:x<0,turn:.24})
      }else glazing(b,0,8.118,2.759,4.439)
      b.box(x,13.49,.103,2.685,.641,.162,stone)
      b.panel(x,13.49,.192,2.51,.449,shadow)
      b.moulding(x,13.49,.206,2.266,.256,.078,grey,.021,S.granite)
    }
  })
  cap(b,0,15.15,.751,13.708,2.006,ash)
  b.box(0,15.937,.643,13.839,1.092,2.41,stone,S.granite)
  for(let i=-9;i<=9;i++) b.box(i*.719,15.91,1.871,.305,.746,.116,grey)
  pediment(b,0,16.549,.679,14.099,3.796,2.605,grey,true)
  cross(b,0,20.431,1.399,2.335)
  for(const s of both){
    b.box(s*6.395,17.003,1.496,.914,.499,.846,edge,S.stone)
    statue(b,s*6.395,17.252,1.496,1.352,light,{detail:'relief',mirror:s<0,turn:.31})
  }
}

// Keep the snapshot's splayed transept ends and the narrower, faceted choir.
// Normalise winding so each bay's local +Z always points out of the church.
function perimeter({x,z,angle},ring){
  const c=Math.cos(angle),s=Math.sin(angle),points=[]
  for(let i=0;i<ring.length;i+=2){
    const dx=ring[i]-x,dz=ring[i+1]-z
    points.push([dx*c+dz*s,dz*c-dx*s])
  }
  const area=points.reduce((sum,[u,v],i)=>{
    const [a,d]=points[(i+1)%points.length]
    return sum+u*d-v*a
  },0)
  return area>0?points.reverse():points
}

function wall(b,u,v,w){
  if(v> -1) return // Front elevation is entirely inside the towers and portico.
  const choir=v< -36,wing=!choir&&v< -25
  const h=choir?15.8:wing?15.534:13.982
  // Stop the side wall and its cornice just inside the back of each tower.
  const cut=wing||choir?0:v+w/2+4.892
  const centre=Math.sign(u)*cut/2
  b.panel(centre,(h-3)/2,0,w-cut,h+3,pearl,S.stucco)
  b.box(centre,-1.018,0,w-cut,4.03,.22,grey,S.granite)
  b.box(centre,1.005,0,w-cut+.022,.146,.328,ash,S.granite)
  b.block(centre,0,w-cut+.022,.328)
  cap(b,centre,h-.277,0,w-cut,.479,grey)
  const pilaster=(x,width=.58)=>{
    pillar(b,x,-.04,.094,width,h-.303,grey)
    b.block(x,.094,width*1.32,width*.94)
  }
  if(choir&&w>14){
    for(const i of [-1,0,1]) glazing(b,i*5.29,6.961,2.053,4.719,true)
    for(const i of [-1.5,-.5,.5,1.5]) pilaster(i*5.18)
  }else if(choir&&w>8){
    for(const s of both){
      pilaster(s*3.958,.677)
      glazing(b,s*2.813,6.262,1.023,3.582,true)
    }
    glazing(b,0,6.111,2.73,5.121,true)
    pediment(b,0,12.046,.102,4.21,1.103,.649,grey)
  }else if(wing&&Math.abs(u)>16&&w>4){
    for(const s of both) pilaster(s*(w/2-.397),.691)
    portal(b,0,.088,2.374,4.61,true)
    glazing(b,0,6.94,2.7,5.342,true)
    pediment(b,0,15.282,-.286,w+.617,1.963,1.373,grey,true)
  }else if(wing&&w>2.5){
    glazing(b,0,7.44,1.12,3.802,true)
  }else if(!choir&&!wing&&Math.abs(u)>10){
    // Centre the three nave bays between each tower and the transept.
    b.in(Math.sign(u)*(16.253+v),0,0,0,()=>{
      for(const i of [-1,0,1]){
        glazing(b,i*5.963,7.18,2.14,3.87)
        pediment(b,i*5.963,11.33,.153,2.89,.663,.366,grey)
      }
      for(const i of [-1.5,-.5,.5,1.5]) pilaster(i*5.963)
      portal(b,0,.094,2.2,4.05)
    })
  }
}

// A hip fan follows the imported chamfers instead of overhanging their
// corners with a rectangular roof. The long edges meet a common ridge.
function hipped(b,points,y,start,end,colour){
  const crest=([u,v])=>Math.hypot(u-start[0],v-start[2])<Math.hypot(u-end[0],v-end[2])?start:end
  const eaves=points.map(([u,v])=>[u,y,v])
  const ridge=tint(colour,.83)
  b.beam(start,end,.198,.22,ridge,S.roof)
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length
    const a=eaves[i],d=eaves[j],p=crest(points[i]),q=crest(points[j])
    if(p===q) b.tri(a,d,p,colour,S.roof)
    else b.face(a,d,q,p,colour,S.roof)
    b.beam(a,p,.109,.114,ridge,S.roof)
    // Close the step in wall height where two different roofs meet.
    if(Math.abs(a[0]-d[0])>10) b.face([a[0],y-2,a[2]],[d[0],y-2,d[2]],d,a,pearl,S.stucco)
  }
}

function roofs(b,outline){
  hipped(b,outline.filter(([u,v])=>v< -35&&Math.abs(u)<8),15.8,
    [0,19.831,-48.6],[0,19.831,-36.3],0xc45d37)
  hipped(b,outline.filter(([u,v])=>v< -25&&Math.abs(u)>8),15.534,
    [-11.23,18.854,-30.095],[11.23,18.854,-30.095],0xd66e47)
  b.box(0,15.316,-18.512,12.4,3.425,34.41,pearl,S.stucco)
  tiledHipRoof(b,0,17.076,-18.53,13,35.6,3.52,0xc35b3a)
  for(const s of both){
    tiledHipRoof(b,s*9.15,13.982,-15.255,6.439,21.04,1.83)
    b.in(s*6.2,0,-16.253,-s*pi/2,()=>{
      for(const i of [-1,0,1]) glazing(b,i*5.963,15.084,1.493,1.342,true)
    })
  }
  b.cyl(0,17.714,-30,6.74,6.74,4.437,light,16,S.granite)
  for(let i=0;i<16;i++) b.in(0,0,-30,(i+.5)*pi/8,()=>{
    b.in(0,0,6.74*Math.cos(pi/16),0,()=>{
      if(i%4===1||i%4===2) glazing(b,0,17.896,.967,1.489,true)
      b.box(1.307,18.374,0,.268,3.213,.347,grey,S.granite)
    })
  })
  b.cyl(0,20.073,-30,7.179,7.065,.36,grey,16,S.granite)
  dome(b,0,20.2,-30,6.9,5.28,clay,32,8)
  b.cyl(0,25.85,-30,1,1.327,1.25,stone,8)
  cross(b,0,26.42,-30,1.92)
}

function forecourt(b,floor){
  // Furniture is independent of the level nave. Sample in world space so
  // props stay planted if the streamed terrain differs from the original.
  const place=(u,v,angle,draw)=>{
    const [x,y,z]=b.xyz(u,0,v)
    b.in(u,floor(x,z)-y,v,angle,draw)
  }
  // The Confraria describes four figures on either side of the open
  // semicircle (bomjesus.pt/bom-jesus/adro-do-templo/). The radius, turns
  // and poses are inferred. Leave the descent between the last two clear.
  for(const s of both){
    const poses=s<0?['gathered','teaching','reading','open']:['reading','open','teaching','gathered']
    for(let i=0;i<4;i++){
      const a=i*19*pi/180
      place(s*13.2*Math.cos(a),6.95+13.2*Math.sin(a),s*(pi/2+a),()=>{
        b.box(0,.677,0,1.305,1.834,1.217,grey,S.granite)
        b.box(0,-.076,0,1.812,.583,1.597,ash,S.granite)
        b.moulding(0,.248,0,1.576,.177,1.412,edge,.039,S.granite)
        // Raised corners and a flared neck like the upper court plinth
        // in bom-largo/10. Keep the recessed panels free of lettering.
        for(const side of both){
          b.box(side*.586,.919,0,.178,1.213,1.303,grey,S.stone)
          b.box(0,1.337,side*.609,.756,.072,.077,edge,S.stone)
          b.box(0,.514,side*.609,.688,.073,.077,grey,S.stone)
        }
        plinthCap(b,0,1.617,0,1.666,1.517,grey)
        b.block(0,0,1.876,1.647)
        const start=b.tex.length
        b.lathe(0,1.874,0,[[0,.61],[.123,.628],[.232,.482],[.426,.392],
          [.513,.446],[.579,.561],[.674,.537]],edge,10)
        b.tex.fill(S.stone,start)
        statue(b,0,2.54,0,1.43,light,{
          pose:poses[i],mirror:s<0,turn:[.115,.35,-.21,-.31][i],hair:i===1?'waves':'beard'
        })
      })
    }
    // Keep the furniture by the outside edges, away from both the
    // central approach and the stairs down into the garden.
    for(const v of [9.62,13.63,16.75]) place(s*14.54,v,s*pi/2,()=>{
      parkBench(b,0,0,0)
      for(const u of both) for(const v of both) b.box(u*.744,-.135,v*.207,.132,.276,.145,ash)
      b.block(0,0,1.94,.62)
    })
    for(const v of [4.33,18.92]) place(s*14.5,v,0,()=>{
      b.cyl(0,-.128,0,.311,.327,.258,grey,8,S.granite)
      classicLamp(b)
      b.block(0,0,.654,.654)
    })
  }
}

export function bom(site,source,floor){
  const b=new Basilica(),outline=perimeter(site,source.rings[0])
  b.blocks.push({rings:source.rings})
  b.in(site.x,floor(site.x,site.z),site.z,site.angle,()=>{
    for(let i=0;i<outline.length;i++){
      const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
      const a=(x+u)/2,d=(z+v)/2
      b.in(a,0,d,Math.atan2(v-z,u-x),()=>wall(b,a,d,Math.hypot(u-x,v-z)))
    }
    roofs(b,outline)
    for(const side of both) tower(b,side)
    portico(b)
    forecourt(b,floor)
  })
  return landmarkMesh(b,b.blocks,{stones:extraStoneColors,gain:.66})
}
