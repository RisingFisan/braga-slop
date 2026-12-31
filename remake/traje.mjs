// Inferred Museu do Traje, adapted from the two-storey annex in
// src/landmarks/museums.js. The street façade faces Palácio do Raio.
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,stone,light,dark,white,iron,gilt} from '../src/scenery/architecture.js'
import {landmarkMesh} from './masonry.mjs'

const top=7.65,teal=0x284542,glass=0x294351,clay=0xb65f42

// Keep the glass behind the granite reveals. The lower two openings have
// iron guards, while the light-painted upper sashes open above a low rail.
function sash(b,x,y,front=false){
  b.in(x,y,0,0,()=>{
    b.panel(0,0,.027,1.39,1.96,glass,S.window)
    for(const s of both){
      b.box(s*.768,0,.095,.18,2.1,.24,stone,S.stone)
      b.box(s*.655,0,.071,.066,1.94,.082,white,S.door)
      b.box(0,s*.939,.075,1.3,.069,.081,white,S.woodDeck)
    }
    b.box(0,0,.082,.062,1.89,.076,white,S.door)
    for(const v of [-.47,0,.47]) b.box(0,v,.075,1.28,v===0?.066:.035,.044,white,S.woodDeck)
    b.box(0,1.042,.098,1.73,.178,.249,stone,S.stone)
    b.box(0,-1.055,.129,1.872,.145,.339,light,S.stone)
    if(!front) return
    b.box(0,1.168,.121,1.843,.085,.319,light)
    b.box(0,-1.17,.06,1.698,.093,.198,dark)
    const h=y<3?1.83:.472
    for(const v of [-.908,h-.908]) b.box(0,v,.222,1.47,.038,.045,iron)
    for(let i=-3;i<=3;i++){
      b.box(i*.19,h/2-.908,.221,.022,h,.024,iron)
      b.box(i*.19,-.794,.221,.049,.043,.049,iron)
    }
  })
}

function doorway(b){
  b.box(0,.01,.284,2.286,.352,.928,dark,S.granite)
  b.box(0,1.53,.031,1.72,2.885,.092,0x172b2a,S.door)
  for(const s of both){
    b.box(s*.947,1.55,.137,.234,2.94,.358,stone,S.stone)
    b.box(s*.947,.358,.177,.309,.39,.395,dark)
    b.box(s*.951,2.948,.164,.312,.149,.408,light)
    const x=s*.415
    b.box(x,1.329,.087,.804,2.29,.085,teal,S.door)
    for(const [v,h] of [[.476,.375],[1.113,.674],[1.987,.766]]){
      b.box(x,v,.137,.643,h,.033,0x597067,S.door)
      b.box(x,v,.16,.567,h-.074,.025,0x1b3331,S.door)
      b.box(x,v,.172,.505,h-.14,.027,0x31534e,S.door)
    }
    b.box(s*.104,1.253,.203,.081,.217,.045,gilt)
    b.ell(s*.104,1.294,.245,.052,.054,.047,gilt,10,5)
  }
  b.box(0,2.53,.123,1.68,.112,.104,teal,S.woodDeck)
  b.panel(0,2.787,.091,1.675,.388,glass,S.glass)
  for(let i=-2;i<=2;i++){
    const x=i*.326
    for(const s of both){
      b.beam([x+s*.161,2.586,.145],[x,2.977,.145],.026,.03,iron)
    }
  }
  b.box(0,3.126,.153,2.129,.237,.35,stone,S.stone)
  b.box(0,3.282,.168,2.244,.098,.421,light,S.stone)
  b.box(0,3.364,.164,2.381,.074,.472,dark,S.stone)
}

function planter(b,x,y,z){
  b.lathe(x,y,z,[[-.085,.181],[.025,.194],[.369,.276],[.382,.306],[.455,.306]],clay,14)
  const soil=b.tex.length
  b.cyl(x,y+.463,z,.274,.274,.024,0x533d33,14)
  b.tex.fill(S.earth,soil)
  for(let i=0;i<7;i++){
    const a=2*Math.PI*i/7,u=x+.166*Math.cos(a),v=z+.166*Math.sin(a)
    const leaves=b.tex.length
    b.ell(u,y+.513,v,.148,.14,.145,i%2?0x52733b:0x3e613b,7,4)
    b.tex.fill(S.leaves,leaves)
    b.ell(u,y+.661+Math.cos(3*a)*.049,v,.083,.073,.083,i%3?0xc44441:0xe69780,7,4)
  }
}

function roof(b,[left,right,backLeft,backRight]){
  const [a,d,c,e]=[left,right,backLeft,backRight].map(([x,z],i)=>
    [x+(i%2?.17:-.17),top+.082,z+(i<2?.217:-.167)])
  const p=[(a[0]+d[0])/2,top+2.01,a[2]-4.36]
  const q=[(c[0]+e[0])/2,top+2.01,c[2]+4.36]
  b.tri(a,d,p,clay,S.roof)
  b.tri(e,c,q,clay,S.roof)
  b.face(a,p,q,c,tint(clay,.92),S.roof)
  b.face(d,e,q,p,tint(clay,1.04),S.roof)
  for(const [u,v] of [[a,d],[d,e],[e,c],[c,a],[a,p],[d,p],[c,q],[e,q],[p,q]]){
    b.beam(u,v,.161,.152,0xc97952,S.roof)
  }
}

export function traje(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  // The footprint narrows and shifts slightly as it meets the street.
  // Recover the four corners without assuming the snapshot's first vertex.
  const c=Math.cos(site.angle),s=Math.sin(site.angle),ring=source.rings[0],corners=[]
  for(let i=0;i<ring.length;i+=2){
    const dx=ring[i]-site.x,dz=ring[i+1]-site.z
    corners.push([dx*c+dz*s,dz*c-dx*s])
  }
  corners.sort((a,b)=>b[1]-a[1])
  const byX=(a,b)=>a[0]-b[0]
  const [left,right]=corners.slice(0,2).sort(byX),[backLeft,backRight]=corners.slice(2).sort(byX)
  b.in(site.x,y,site.z,site.angle,()=>{
    const block=vertices=>{
      const loop=vertices.flatMap(([u,v])=>{
        const [x,,z]=b.xyz(u,0,v)
        return [x,z]
      })
      blocks.push({rings:[loop]})
    }
    for(const [i,[a,d]] of [[left,right],[right,backRight],[backRight,backLeft],[backLeft,left]].entries()){
      const dx=d[0]-a[0],dz=d[1]-a[1],w=Math.hypot(dx,dz)
      b.in((a[0]+d[0])/2,0,(a[1]+d[1])/2,Math.atan2(dz,dx),()=>{
        b.panel(0,(top-1.6)/2,0,w,top+1.6,white,S.stucco)
        b.box(0,top-.041,0,w+.08,.226,.255,stone,S.stone)
        b.box(0,top+.018,.035,w+.158,.106,.385,light)
        if(!i){
          const span=w/2-.893
          for(const f of both){
            const x=f*(w/2-span/2)
            b.box(x,-.256,.055,span,2.284,.21,dark,S.ashlar)
            b.box(x,.895,.088,span,.097,.236,stone)
            b.box(f*(w/2-.127),3.37,.063,.251,8.073,.203,stone,S.granite)
            b.cyl(f*(w/2-.287),3.438,.087,.046,.046,8.146,0x626055,9)
            sash(b,f*8.35/3,2.022,true)
          }
          for(const u of [-1,0,1]) sash(b,u*8.35/3,5.689,true)
          doorway(b)
          block([[-w/2,-.04],[w/2,-.04],[w/2,.207],[1.143,.207],[1.143,.748],
            [-1.143,.748],[-1.143,.207],[-w/2,.207]])
          for(const f of both){
            const x=f*1.831,z=.93,[px,,pz]=b.xyz(x,0,z)
            planter(b,x,floor(px,pz)-y,z)
            block(Array.from({length:14},(_,k)=>{
              const a=k*Math.PI/7
              return [x+.306*Math.cos(a),z+.306*Math.sin(a)]
            }))
          }
        }else{
          if(i===2) for(const u of [-1,1]) sash(b,u*2.15,5.689)
          if(i===3) for(let j=-2;j<=2;j++) sash(b,j*4.77,5.689)
        }
      })
    }
    roof(b,[left,right,backLeft,backRight])
  })
  return landmarkMesh(b,blocks)
}
