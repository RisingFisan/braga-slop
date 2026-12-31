// Inferred Capela de Guadalupe. Keep the small gable, portal and oculus
// from singleChurch, but fit the two rounded wings in the city snapshot.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {oculus,portal} from '../src/landmarks/churches.js'
import {both,cap,cross,dark,finial,iron,light,pediment,pillar,stone,tiles,white,windowArch} from '../src/scenery/architecture.js'
import {fanlight} from './chapelDetails.mjs'
import {landmarkMesh,tiledHipRoof} from './masonry.mjs'

const width=7.867,height=7.334,brass=0xb08d55,glass=0x284352
const circle=Math.PI*2
const archStones=[tint(stone,.96),tint(stone,1.02)]

// Each stone footing supplies the matching ground-level obstacle. The
// uphill and downhill sides of a single wing can differ by half a metre.
function foundation(b,blocks,floor,outline,top){
  const ring=[]
  let low=top
  for(const [u,v] of outline){
    const [x,,z]=b.xyz(u,0,v)
    ring.push(x,z)
    low=Math.min(low,floor(x,z)-b.oY-.25)
  }
  blocks.push({rings:[ring]})
  for(let i=0;i<outline.length;i++){
    const [x,z]=outline[i],[u,v]=outline[(i+1)%outline.length]
    b.face([x,low,z],[x,top,z],[u,top,v],[u,low,v],dark,S.ashlar)
  }
}

function arch(b){
  // Carry the flat stone jambs back into the curved wall.
  for(const s of both) b.box(s*.635,3.315,-.102,.19,1.83,.236,stone,S.stone)
  windowArch(b,0,2.4,.04,1.08,2.37,stone,.19,false)
  b.panel(0,3.315,.055,1.08,1.83,glass,S.glass)
  fanlight(b,4.23,.057,.54)
  for(const x of [-.27,0,.27]) b.box(x,3.315,.117,.033,1.83,.042,iron)
  for(const y of [2.91,3.72]) b.box(0,y,.128,1.08,.031,.042,iron)
  b.moulding(0,2.28,.074,1.58,.116,.42,light,.025,S.stone)
}

function front(b){
  // The door lies inside a stepped granite reveal, clear of the plinth.
  portal(b,0,.181,.178,1.751,3.07,true)
  b.panel(0,1.413,.302,1.75,2.13,0x33231b,S.door)
  for(const s of both){
    const x=s*.431
    b.box(x,1.41,.323,.844,2.106,.037,0x70442c,S.door)
    for(let i=0;i<3;i++){
      const y=.72+i*.689
      b.box(x,y,.345,.693,.544,.034,0x3c241b,S.door)
      b.box(x,y,.364,.594,.441,.044,0x593321,S.door)
      for(const f of both) b.moulding(x,y+f*.245,.372,.665,.038,.049,0x84543a,.012,S.woodDeck)
    }
    b.ell(s*.176,1.416,.397,.061,.092,.032,brass,10,5)
    b.arc(s*.176,1.342,.441,.061,.019,.027,brass,16,.077,0,circle)
    pillar(b,s*(width/2-.404),-.097,.171,.491,height+.202,stone)
    finial(b,s*(width/2-.425),height+.156,0,.686)
  }
  fanlight(b,2.48,.303,.875)
  for(let i=0;i<11;i++){
    const a=i*Math.PI/11
    b.arc(0,2.48,.388,.88,i===5?.386:.306,i===5?.152:.07,
      i===5?light:archStones[i%2],3,.88,a+.006,a+Math.PI/11-.006)
  }
  const y=height*.732
  oculus(b,0,y,.195,width*.081)
  b.disc(0,y,.257,.548,glass,32,.548,0,circle,S.glass)
  for(let i=0;i<8;i++){
    const t=i*circle/8
    b.beam([0,y,.3],[.54*Math.cos(t),y+.54*Math.sin(t),.3],.037,.039,iron)
  }
  b.arc(0,y,.312,.202,.036,.048,brass,22,.202,0,circle)
  cap(b,0,height-.148,.059,width+.444,.926)
  pediment(b,0,height,-.294,width+.607,width*.283,1.863,stone)
  cross(b,0,height+width*.283,0,1.287)
}

export function guadalupe({x,z,angle},source,floor){
  const b=new Batch(),blocks=[]
  const y=floor(x,z)
  b.in(x,y,z,angle,()=>{
    const base=(u,v,w,d,top)=>{
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[u+i*w/2,v+j*d/2])
      foundation(b,blocks,floor,corners,top)
      b.box(u,top+.033,v,w,.066,d,light,S.stone)
    }
    // Measure the back edge along the nave, independent of ring order.
    const ring=source.rings[0]
    let end=0
    for(let i=0;i<ring.length;i+=2) end=Math.min(end,(ring[i+1]-z)*b.cs-(ring[i]-x)*b.sn)
    const rear=(end-10.2)/2,depth=-end-10.2
    b.box(0,3.55,-5.34,width,7.56,10.95,white,S.stucco)
    b.box(-.16,3.09,rear,9,6.51,depth,white,S.stucco)
    base(0,-5.34,width+.16,11.06,.688)
    base(-.16,rear,9.16,depth+.16,.688)
    base(0,.526,2.61,.85,.301)
    // Two equal risers above the level calçada at the porch.
    base(0,1.116,2.95,.38,.196)
    tiledHipRoof(b,0,height,-5.34,width+.76,11.61,width*.23)
    tiledHipRoof(b,-.16,6.395,rear,9.62,depth+.68,2.31)
    for(const s of both){
      base(s*1.5055,.37,.659,.622,.172)
      base(s*(width/2-.404),.171,.705,.495,.119)
      b.in(s*width/2,0,-2.14,-s*Math.PI/2,arch)
      b.in(-.16+s*4.5,0,rear,-s*Math.PI/2,()=>{
        cap(b,0,6.081,0,depth+.24,.38,stone)
        for(const u of [-3.44,0,3.44]) b.in(u,0,0,0,arch)
      })
      // Round transepts with hipped tile caps and radial iron grilles.
      const u=s*5.73,v=-7.34,r=3.12,n=24
      const ring=Array.from({length:n},(_,i)=>[u+(r+.084)*Math.cos(i*circle/n),v+(r+.084)*Math.sin(i*circle/n)])
      foundation(b,blocks,floor,ring,.688)
      b.cyl(u,.726,v,r+.084,r+.084,.076,light,n,S.stone)
      b.cyl(u,3.33,v,r,r,5.46,white,n,S.stucco)
      b.cyl(u,5.989,v,r+.216,r+.047,.244,stone,n,S.stone)
      b.cyl(u,6.131,v,r+.267,r+.267,.084,dark,n,S.stone)
      b.cyl(u,6.816,v,.06,r+.316,1.31,tiles,n,S.roof)
      for(const a of [-.99,0,.99]){
        const yaw=-s*Math.PI/2+a
        b.in(u-r*Math.sin(yaw),0,v+r*Math.cos(yaw),yaw,arch)
      }
    }
    b.in(-.16,0,end,Math.PI,arch)
    front(b)
  })
  return landmarkMesh(b,blocks,{stones:archStones,gain:.66})
}
