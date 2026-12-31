// Inferred exteriors from registerChurches and registerHeritage. Local +Z
// faces the approach. Original plaques and detached street props are omitted.
import {ShapeUtils,Vector2} from 'three'
import {TAU,rng} from '../src/core/math.js'
import {tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {singleChurch,twinChurch,dial,portal,nave,oculus,volutes} from '../src/landmarks/churches.js'
import {both,stone,light,dark,white,iron,gilt,tiles,cap,cross,finial,windowArch,
  pillar,pediment,herald,belfry} from '../src/scenery/architecture.js'
import {balcony} from '../src/scenery/houses.js'
import {ChurchDetails} from './churchDetails.mjs'
import {niche} from './sculpture.mjs'
import {landmarkMesh,loose,tiledHipRoof} from './masonry.mjs'
import {turned} from './turned.mjs'
import {bakeRoof} from './dist/roof.js'

const grey=0xa79d91,granite=0x9d8c75,cream=0xf7ecda
const metal=new Set([iron,gilt,0x293034,0x887759,0xa18b69,0x625042,0xbc945e,0xdeaf5b,
  tint(0xdeaf5b,.87),0x44332a,0x322c27])
const ridge=tint(tiles,.86),eaves=tint(tiles,.77)
const detail=c=>metal.has(c)?S.rust:c===ridge||c===eaves?S.roof:S.stone

class Exterior extends ChurchDetails {
  blocks=[]
  constructor(floor){
    super()
    this.floor=floor
  }
  // The church kit models the relief in plain vertex colours. Restore its
  // surface identities, including the small pulls and the arched transoms.
  panel(x,y,z,w,h,col,tag,...args){
    this.joinery=tag===S.door
    // nave() ends each side frame with a stoneDoor, starting with the
    // timber panel. Seat the leaves, jambs and step as a unit. Batch.in
    // restores the frame after the step, leaving the clerestory level.
    if(this.joinery&&this.side){
      this.oY+=threshold(this,x,z+.63,w/2+.291)
      this.datum=this.oY
    }
    super.panel(x,y,z,w,h,col,tag,...args)
    this.joinery=false
  }
  face(a,b,c,d,col,tag,uv){
    if(this.joinery) tag=metal.has(col)?S.rust:S.door
    if(!tag) tag=Array.isArray(col)||col===0x516573?S.glass:detail(col)
    super.face(a,b,c,d,col,tag,uv)
  }
  vert(x,y,z,nx,ny,nz,col,u,v,tag){
    super.vert(x,y,z,nx,ny,nz,col,u,v,tag||detail(col))
  }
  cyl(x,y,z,rt,...args){
    // At the belfry crown cos(π/2) leaves a microscopic ring. Collapse
    // it at the pole before Float32 packing creates coincident vertices.
    super.cyl(x,y,z,rt<1e-8?0:rt,...args)
  }
  in(x,y,z,a,draw){
    // Replace the two coarse figures in São Victor's façade niches.
    if(this.style==='victor'&&!a&&y===14.359*.388&&z===.478)
      return niche(this,x,y,z,1.45,stone,x<0?'reading':'teaching')
    if(this.style&&this.style!=='tibaes'&&Math.abs(a)===Math.PI/2){
      const datum=this.datum
      this.side=true
      super.in(x,y,z,a,draw)
      this.side=false
      this.datum=datum
      return
    }
    return super.in(x,y,z,a,draw)
  }
  prop(){return false}
  ground(x,z){
    const [X,Y,Z]=this.xyz(x,0,z)
    return this.floor(X,Z)-Y
  }
  // Trace the edges in the active frame before it is restored. The wall
  // stays level and its foundation continues below the lowest contact.
  outline(points){
    const ring=[]
    let low=Infinity
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[u,v]=points[(i+1)%points.length]
      const [X,,Z]=this.xyz(x,0,z)
      ring.push(X,Z)
      const n=Math.ceil(Math.hypot(u-x,v-z))
      for(let j=0;j<n;j++) low=Math.min(low,this.ground(x+(u-x)*j/n,z+(v-z)*j/n))
    }
    this.blocks.push({rings:[ring]})
    return low-.35
  }
  solid(x,z,w,d,top,col,tag){
    const bottom=this.outline([[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+u*w/2,z+v*d/2]))
    const y=Math.min(bottom,top-.12)
    super.box(x,(top+y)/2,z,w,top-y,d,col,tag)
  }
  box(x,y,z,w,h,d,col,tag,repeat){
    // Collect only low church masses, individual projecting plinths and
    // the bottom tread. Higher treads sit on the one below.
    const bottom=y-h/2+this.oY-this.datum
    if(this.style&&bottom<.25&&bottom+h>0&&w>.5&&d>.35&&
       !(this.style==='tibaes'&&h===.19&&y>.06)){
      return this.solid(x,z,w,d,y+h/2,col,tag)
    }
    super.box(x,y,z,w,h,d,col,tag,repeat)
  }
}

function threshold(b,x,z,half){
  return Math.max(...[-1,0,1].map(s=>b.ground(x+s*half,z)))+.05
}

function church(b,style,x,z,width,length){
  const twin=style==='tibaes'
  const y=threshold(b,x,z+.9,twin?2:1.55)
  b.style=style
  b.datum=b.oY+y
  b.doorInset=h=>twin&&h>4?.245:.09
  if(twin) twinChurch(b,{height:()=>y},style,x,z,0,width,length)
  else if(style==='falperra') b.in(x,y,z,0,()=>falperra(b,width,length))
  else singleChurch(b,{height:()=>y},style,x,z,0,width,length,style)
  b.style=undefined
  return y
}

// Fit the inferred central front between the two projecting towers. The
// full-width church kit runs the scrolls and side lights through the belfries.
function falperra(b,w,length){
  const h=9.766,tower=w*.373,stoneGrey=0xac9d8b
  nave(b,w,length,h,0xefe9e1,3)
  b.box(0,h/2-.667,-.46,w,h+1.333,1.191,white,S.stucco)
  b.box(0,.341,.036,w+.175,1.103,.527,stoneGrey,S.ashlar)
  portal(b,0,.181,.178,2.516,4.136)
  oculus(b,0,h*.719,.26,1.241,stone)
  volutes(b,h,.047,3.98,2.39,stone)
  cap(b,0,h-.148,.059,8.35,.926)
  for(const s of both){
    const x=s*3.2,u=s*tower
    windowArch(b,x,4.98,.178,1.02,2.31,stone,.179)
    pediment(b,x,7.68,.177,1.32,.68,.614,light)
    b.arc(x,4.23,.286,.469,.122,.294,stone,18,.336,0,TAU)
    b.disc(x,4.23,.302,.47,0x415766,18,.337,0,TAU,S.glass)
    const coping=12.19
    b.solid(u,.133,2.524,1.029,coping+.1,white,S.stucco)
    for(const j of both) pillar(b,u+j*1.127,-.043,.621,.293,12.46,dark)
    cap(b,u,h,.272,2.713,1.526,dark)
    windowArch(b,u,h+.43,.68,.804,1.448,stoneGrey)
    cap(b,u,coping,.22,2.713,1.38,dark)
    finial(b,u,coping+.28,.453,.745,stoneGrey)
  }
}

function extension(b,x,z,w,d,h,col=white){
  b.solid(x,z,w,d,h,col,S.stucco)
  cap(b,x,h-.18,z,w+.14,d+.14)
  tiledHipRoof(b,x,h+.13,z,w+.6,d+.6,Math.min(w,d)*.23)
}

function parish(b,id){
  const victor=id==='victor'
  const y=church(b,id,0,0,victor?15.514:14.639,victor?42.024:23.924)
  // Follow the wider rear of both imported plans. The sacristies remain
  // below the side windows and the upper cornices of the original nave.
  b.in(0,y,0,0,()=>{
    if(victor){
      extension(b,-8.7,-30,7.4,11.8,8.4)
      extension(b,7.2,-33.5,6.6,18.3,8.9)
      for(const s of both) b.in(s<0?-12.4:10.5,0,s<0?-30:-33.5,-s*Math.PI/2,()=>{
        for(const x of [-3,0,3]) windowArch(b,x,4.7,.04,1.24,2.4)
      })
    }else{
      b.in(.25,0,-18.7,Math.PI/4,()=>{
        extension(b,0,0,19.5,18.9,8.15)
        for(let i=0;i<4;i++) b.in(0,0,0,i*Math.PI/2,()=>{
          for(const x of [-5,0,5]) windowArch(b,x,4.1,i%2?9.79:9.49,1.41,2.7)
        })
      })
    }
  })
}

function real(b){
  // The neighbouring church shares a party wall with the west arm. Keep
  // its datum separate from the chapel and clear the mapped line of trees.
  const base=church(b,'jeronimo',-12.15,9.7,13.6,40.5)
  b.in(-18.35,base,7.85,0,()=>{
    b.solid(0,0,4.232,5.462,13.531,white,S.stucco)
    belfry(b,0,13.531,0,4.195,grey,'lantern')
    dial(b,0,11.44,2.76,.725)
  })
  extension(b,-.7,-24.76,19.7,8.88,base+9.1)
  b.solid(0,0,5.811,5.834,7.87,granite,S.granite)
  tiledHipRoof(b,0,7.867,0,6.636,6.659,1.733,0xb1593a)
  for(let k=0;k<4;k++) b.in(0,0,0,k*Math.PI/2,()=>{
    b.solid(0,4.164,5.591,3.993,5.324,granite,S.granite)
    tiledHipRoof(b,0,5.324,4.237,6.055,4.576,1.24)
    cap(b,0,5.189,6.062,5.956,.507,dark)
    if(k===1) return
    for(let j=-1;j<=1;j++){
      // Blind recesses have no fanlight, glazing or glazing bars behind
      // the stone. Match the infill and rim at the same spring line.
      const x=j*1.678,r=.6015,trim=.178,spring=1.249+3.445-r,fill=tint(granite,.829)
      b.panel(x,(1.249+spring)/2,6.211,2*r,spring-1.249,fill,S.stone)
      b.disc(x,spring,6.211,r,fill,14,r,0,Math.PI,S.stone)
      for(const s of both) b.box(x+s*(r+trim/2),(1.249+spring)/2,6.202,trim,spring-1.249,.24,stone,S.stone)
      b.arc(x,spring,6.199,r,trim,.24,stone,14)
      b.box(x,1.199,6.224,2*r+3*trim,.16,.34,stone,S.stone)
    }
    b.panel(0,3.208,6.225,.269,1.909,0x34404a,S.glass)
    windowArch(b,0,5.972,2.944,.659,1.304,stone,.169,false)
    for(const s of both) pillar(b,s*2.489,.186,6.222,.242,4.986,stone)
  })
  cross(b,0,9.471,0,.908)
}

function monastery(b,source){
  // The mapped convent is one polygon with four open cloisters. Keep the
  // roof and walking holes identical, including the small stepped courts.
  const loops=source.rings.map((ring,index)=>{
    const loop=[]
    for(let i=0;i<ring.length;i+=2){
      const x=ring[i]-b.oX,z=ring[i+1]-b.oZ
      loop.push(new Vector2(x*b.cs+z*b.sn,z*b.cs-x*b.sn))
    }
    if(ShapeUtils.isClockWise(loop)!==(index===0)) loop.reverse()
    return loop
  })
  b.blocks.push({rings:source.rings})
  const eave=10.74
  bakeRoof({id:source.id,roof:true,height:eave,exterior:{roof:0xe67547}},loops,
    (c,p,q,r,s)=>b.face(p,q,r,s,c,S.roof))
  for(const loop of loops) for(const [i,p] of loop.entries()){
    const q=loop[(i+1)%loop.length],len=p.distanceTo(q)
    const front=loop===loops[0]&&p.y>-.1&&q.y>-.1
    b.in(p.x,0,p.y,Math.atan2(q.y-p.y,q.x-p.x),()=>{
      let bottom=0
      for(let j=0;j<=Math.ceil(len);j++) bottom=Math.min(bottom,b.ground(Math.min(j,len),0)-.4)
      b.panel(len/2,(bottom+1)/2,0,len,1-bottom,grey,S.ashlar)
      b.panel(len/2,(eave+1)/2,0,len,eave-1,cream,S.stucco)
      cap(b,len/2,eave-.27,0,len,.43)
      b.box(len/2,4.76,.04,len,.19,.3,stone,S.stone)
      if(front){
        // Original rhythm of paired openings and iron balconies. Reserve
        // the first bays for the projecting pair of church towers.
        const centre=45.22-p.x
        for(let j=-7;j<=6;j++){
          const x=centre+j*4.382
          // Shorter lights where the terrain rises at the far end of
          // the range. Leave the last stretch as a retaining wall.
          const sill=Math.max(1.31,threshold(b,x,.2,.9)+.32)
          if(j&&sill<2.82) windowArch(b,x,sill,.04,1.25,3.55-sill,grey,.17)
          windowArch(b,x,5.972,.04,1.33,2.774,granite,.235)
          if(j%2===0) b.in(x,5.747,.04,0,()=>balcony(b,0,0,1.972,.485))
          if(j%3===0) pillar(b,x+1.972,-.324,.08,.416,10.821,stone)
        }
        const y=threshold(b,centre,.8,1.55)
        b.solid(centre,.41,4.23,.94,y+.17,dark,S.granite)
        portal(b,centre,y,.14,2.464,3.556)
        herald(b,centre,9.414,.24,1.045)
      }else{
        const count=Math.floor(len/4.2)
        for(let j=0;j<count;j++){
          const x=(j+.5)*len/count
          for(const y of [2.4,7.13]){
            if(y<b.ground(x,0)+1.4) continue
            b.box(x,y,0,1.62,2.48,.21,granite,S.stone)
            b.panel(x,y,.112,1.26,2.09,0x354858,S.darkWindow)
            b.box(x,y-1.2,.12,1.88,.15,.41,light,S.stone)
          }
        }
      }
    })
  }
  const y=church(b,'tibaes',0,0,23.123,71.8)
  // Narrow the high nave behind the front range to respect the west
  // cloister. These upper volumes are supported by the mapped walls.
  b.box(0,y+13.54,-7,23.419,7.1,11.9,cream,S.stucco)
  tiledHipRoof(b,0,y+17.09,-7,24.351,12.41,3.719)
  b.box(-9.8,y+13.1,-28.3,13.3,6.42,43.6,white,S.stucco)
  tiledHipRoof(b,-9.8,y+16.31,-28.3,13.89,44.22,3.4,0xe9783d)
  for(const s of both) b.in(-9.8+s*6.65,y,-29,-s*Math.PI/2,()=>{
    for(let j=-3;j<=3;j++) windowArch(b,j*4.516,11.54,.04,1.706,3.075,stone,.27)
  })
}

function castle(b){
  const ochre=0xe6cc83,slate=0x49555a
  const y=threshold(b,2.5,19.1,1.36)
  b.in(0,y,0,0,()=>{
    b.solid(0,0,20.72,27.6,12.62,ochre,S.stucco)
    const eave=12.66,halfWidth=10.75,halfDepth=14.3,rise=6.381
    tiledHipRoof(b,0,eave,0,2*halfWidth,2*halfDepth,rise,slate)
    // Each run ends before the adjoining turret or porch. Leave room
    // for the wider pediments and balcony slabs on the upper floor too.
    const bays=[[-3.13,7.65],[-4.65,-.85,2.95,6.75,10.55],
      [-8.66,3.2,7.15],[-11.12,1.04,4.67,8.3,11.93]]
    for(let i=0;i<4;i++) b.in(0,0,0,i*Math.PI/2,()=>{
      const f=i%2?10.36:13.8,w=i%2?27.6:20.72
      cap(b,0,6.105,f,w,.481,stone)
      b.box(0,12.31,f,w,.42,.36,light,S.stone)
      for(const [j,x] of bays[i].entries()){
        b.in(x,0,f,0,()=>{
          windowArch(b,0,1.011,.019,1.419,3.512,light,.276)
          windowArch(b,0,7.014,.016,1.448,3.312,light,.227)
          pediment(b,0,10.641,.19,2.743,1.13,.732,light)
          if(!i||j%2) balcony(b,0,6.802,2.316,.614)
        })
      }
    })
    b.in(2.5,0,18.7,0,()=>{
      b.solid(0,-2.61,5.04,5.22,11.4,0xeac176,S.stucco)
      b.solid(0,.35,3.99,.85,.25,grey,S.granite)
      portal(b,0,.085,.047,2.052,3.603)
      for(const s of both) windowArch(b,s,6.436,.04,1.319,3.078,light,.167)
      pediment(b,0,11.299,-.3,6.005,3.926,1.423,stone,true)
      tiledHipRoof(b,0,11.4,-2.84,5.72,5.86,3.29,slate)
    })
    // Retain the four different tower heights. Fit each foot to the
    // snapshot's corner projections and keep the turrets circular.
    for(const [x,z,r,h,outward] of [[-6.64,11.5,2.66,17.766,0],[10.23,4.81,3.65,15.817,6],
      [-9.04,-9.83,3.32,19.372,2],[3.1,-13.21,3.97,21.227,4]]) b.in(x,0,z,0,()=>{
      const ring=Array.from({length:32},(_,i)=>[r*Math.cos(i*TAU/32),r*Math.sin(i*TAU/32)])
      const bottom=b.outline(ring)
      turned(b,[[r,r,bottom,32],[r,r,h,32]],ochre,S.stucco)
      for(let k=0;k<8;k++) b.in(0,0,0,k*TAU/8,()=>{
        // Bound the hip roof beneath the whole sill, including both
        // projecting ends. Shorten the light or omit it on the roof side.
        const c=Math.cos(k*TAU/8),s=Math.sin(k*TAU/8)
        const dx=Math.abs(x-r*s)-.8*Math.abs(c)-.24*Math.abs(s)
        const dz=Math.abs(z+r*c)-.8*Math.abs(s)-.24*Math.abs(c)
        const hip=Math.min((halfWidth-dx)/halfWidth,(halfDepth-dz)/(halfWidth*.87))
        const sill=hip<0?h-4.247:Math.max(h-4.247,eave+rise*hip+.24)
        const height=h-1.226-sill
        if(height>1.4) windowArch(b,0,sill,r+.016,1.05,height,light,.182)
        if(k===outward) windowArch(b,0,6.586,r+.02,.98,2.873,light,.176)
      })
      for(const j of [h-5.22,h-.454,h]) turned(b,[
        [r+.11,r+.11,j-.142,32],[r+.26,r+.26,j+.142,32]],stone,S.stone,{top:true,bottom:true})
      // Separate upper courses reduce the number of tile repeats near
      // the pinnacle. Copper collars hide the change of circumference.
      const levels=[[r+.424,h+.12,32],[r*.53,h+3.1,24],[.76,h+5.25,16],[.23,h+6.23,8]]
      for(let j=1;j<levels.length;j++){
        const [u,a,n]=levels[j-1],[v,t,m]=levels[j]
        turned(b,[[u,u,a,n],[v,v,t,m]],slate,S.roof,{bottom:j===1,top:j===3})
        if(j<3) b.cyl(0,t,0,v+.04,v+.09,.085,0x77624c,m,S.rust)
      }
      finial(b,0,h+6.151,0,.744,light)
    })
    for(const x of [-4.6,5.84]){
      b.box(x,16.671,-4.453,1.108,6.542,1.714,ochre,S.stucco)
      cap(b,x,19.837,-4.453,1.496,1.933,light)
    }
  })
}

function mound(b){
  // The mapped footpath encircles the original marker off centre. Compress
  // the grassy bank and the passage to keep the whole path open.
  b.in(-1.05,0,1.4,0,()=>{
    const random=rng(714)
    const at=(i,r)=>[r*Math.sin(i*TAU/48),r*Math.cos(i*TAU/48)]
    const foot=Array.from({length:49},(_,i)=>at(i,3.35))
    const low=b.outline(foot.slice(0,-1))
    // Sloping outer skirt and an exposed earth cut at the entrance.
    const bank=foot.map(([x,z],i)=>{
      const level=b.ground(x,z)
      const crest=1.97+random()*.19
      return [[x,level-.22,z],[x*.93,level+.36,z*.93],[x*.73,crest*.77,z*.73],
        [x*.48,crest,z*.48],[x*.27,crest+.1,z*.27]]
    })
    for(let i=3;i<45;i++){
      const a=bank[i],c=bank[i+1]
      for(let j=0;j<4;j++) b.face(a[j],c[j],c[j+1],a[j+1],j===0?0x736344:0x849e54,j===0?S.earth:S.grass)
      b.tri(a[4],c[4],[0,2.32,0],0x819953,S.grass)
    }
    for(const i of [3,45]){
      const points=bank[i]
      for(let j=0;j<4;j++){
        const a=points[j],c=points[j+1]
        const face=[a,c,[c[0],low,c[2]],[a[0],low,a[2]]]
        if(i===3) face.reverse()
        b.face(...face,0x806950,S.earth)
      }
    }
    const start=threshold(b,0,3.12,.99)+.12
    b.box(0,(start+low)/2,1.61,1.98,start-low,3.12,0x806950,S.earth)
    b.box(0,start+.76,1.15,1.46,1.55,.47,0x342f28,loose.rock)
    const stones=b.tex.length
    for(const s of both) for(let j=0;j<4;j++){
      const x=s*(.72+random()*.07),z=2.84-j*.62
      b.ell(x,start+.72,z,.34,.92+random()*.15,.49,[dark,grey,granite,stone][j],9,6,.162)
    }
    for(const [z,h] of [[2.24,1.75],[1.04,1.93]]) b.ell(0,start+h,z,1.23,.29,.93,granite,12,6,.18)
    b.tex.fill(loose.rock,stones)
  })
}

export function monuments(site,source,floor){
  const b=new Exterior(floor)
  b.in(site.x,floor(site.x,site.z),site.z,site.angle,()=>{
    switch(site.id){
      case 'victor': case 'falperra': parish(b,site.id); break
      case 'frutuoso': real(b); break
      case 'tibaes': monastery(b,source); break
      case 'chica': castle(b); break
      case 'lamas': mound(b); break
      default: throw Error('Unknown monument '+site.id)
    }
  })
  return landmarkMesh(b,b.blocks)
}
