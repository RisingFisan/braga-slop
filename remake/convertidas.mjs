// Inferred Convento das Convertidas, adapted from the seven bays in
// src/landmarks/museums.js. Keep the snapshot's open cloister.
import {ShapeUtils,Vector2} from 'three'
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,stone,light,dark,white,iron,gilt,cap,pediment,pillar} from '../src/scenery/architecture.js'
import {footing,pavingRise} from './doorstep.mjs'
import {finishPlain,landmarkMesh} from './masonry.mjs'
import {bakeRoof} from './dist/roof.js'

const height=13.12,door=-6.226,span=3.04,jamb=1.06,stepWidth=2.606,toe=1.395

function screen(b,x){
  // Two layers of angled slats over a dark recess, clipped under the stiles.
  b.in(x,6.714,.478,0,()=>{
    const half=.8465,h=3.41
    b.panel(0,h/2,0,half*2,h,0x2d2624)
    for(const s of both){
      const z=s===1?.036:.069
      for(let i=-11;i<=11;i++){
        const start=i*.211+h/2,a=Math.max(-half,-start),q=Math.min(half,h-start)
        b.beam([s*a,start+a,z],[s*q,start+q,z],.05,.034,s===1?0x946041:0xbb8156,S.woodDeck)
      }
      b.box(s*.816,h/2,.081,.083,h,.118,0x69402c,S.door)
      b.box(s*.958,h/2,.072,.241,3.745,.271,stone)
    }
    b.box(0,h/2,.093,.076,h,.111,0x72442c,S.door)
    for(const y of [.04,h*.5,h-.04]) b.box(0,y,.098,2*half,.092,.116,0x895637,S.woodDeck)
    cap(b,0,3.509,.109,2.332,.435,stone)
    b.box(0,-.093,.094,2.32,.196,.39,stone)
  })
}

function grille(b,x){
  b.box(x,2.51,.735,1.546,2.557,.324,dark)
  b.panel(x,2.52,.902,1.323,2.181,0x283c43,S.glass)
  b.box(x,1.31,.815,1.73,.16,.36,stone)
  for(let i=-3;i<=3;i++) b.box(x+i*.182,2.52,.94,.037,2.21,.04,iron)
  for(const y of [1.71,2.52,3.33]) b.box(x,y,.962,1.368,.049,.043,iron)
}

function portal(b,floor){
  // Keep the head below the lattice. The kit's shallow sill would leave
  // the downhill jamb unsupported, so bed both feet and the tread in stone.
  const {bottom,high}=footing(b,floor,door,span,.603,toe)
  const sill=high+pavingRise+.075,head=4.554,h=head-sill
  b.box(door,(bottom+sill)/2,(.603+toe)/2,stepWidth,sill-bottom,toe-.603,light,S.stone)
  b.box(door,(bottom+sill-.01)/2,(.603+jamb)/2,span,sill-.01-bottom,jamb-.603,stone,S.stone)
  b.panel(door,sill+h/2,.765,2.024,h,0x897466,S.door)
  cap(b,door,head+.235,.792,3.024,.51,light)
  pediment(b,door,4.862,.787,3.883,1.191,.654,stone,true)
  for(const s of both){
    const x=door+s*.503
    pillar(b,door+s*1.252,sill,.875,.391,h+.144,light)
    b.box(x,sill+h/2,.778,.987,h,.076,0x513020,S.door)
    for(let i=0;i<3;i++){
      const y=sill+(i+.5)*h/3
      b.box(x,y,.826,.795,h/3-.26,.043,0x78462e,S.door)
      b.box(x,y,.851,.675,h/3-.384,.04,0x46281f,S.door)
      b.box(x,y,.878,.608,h/3-.458,.04,0x6a3924,S.door)
    }
    b.box(door+s*.129,sill+1.095,.83,.094,.303,.035,iron,S.rust)
    finishPlain(b,S.rust,()=>b.ell(door+s*.129,sill+1.095,.85,.054,.072,.062,gilt,7,4))
  }
}

function shell(b,site,source,y){
  const loops=source.rings.map((ring,index)=>{
    const loop=[]
    for(let i=0;i<ring.length;i+=2) loop.push(new Vector2(ring[i],ring[i+1]))
    if(ShapeUtils.isClockWise(loop)!==(index>0)) loop.reverse()
    return loop
  })
  for(const loop of loops) for(const [i,p] of loop.entries()){
    const q=loop[(i+1)%loop.length],width=p.distanceTo(q)
    const x=(p.x+q.x)/2,z=(p.y+q.y)/2
    b.in(x,y,z,Math.atan2(p.y-q.y,p.x-q.x),()=>{
      b.panel(0,height/2-1,0,width,height+2,white,S.stucco)
      if(Math.hypot(x-site.x,z-site.z)<1) return
      b.panel(0,.35,.01,width,4.7,stone,S.granite)
      b.box(0,height-.14,0,width+.14,.26,.39,stone)
      const n=Math.floor(width/3.6)
      for(let j=0;j<n;j++) for(const mid of [4.1,8.48]){
        const u=width*((j+.5)/n-.5)
        b.box(u,mid,.036,1.48,2.4,.155,stone)
        b.panel(u,mid,.117,1.15,2.06,0x32424a,S.glass)
        b.panel(u,mid,.127,.069,2.06,0xcbb391,S.door)
        for(const row of [-.47,.47]) b.panel(u,mid+row,.131,1.15,.064,0xcbb391,S.woodDeck)
        b.box(u,mid-1.153,.086,1.69,.176,.282,light)
      }
    })
  }
  bakeRoof({id:source.id,height:y+height,roof:true,exterior:{roof:0xba6145}},loops,
    (color,p,q,r,t)=>b.face(p,q,r,t,color,S.roof))
}

export function convertidas(site,source,floor){
  const b=new Batch(),blocks=[{rings:source.rings}],y=floor(site.x,site.z)
  shell(b,site,source,y)
  b.in(site.x,y,site.z,site.angle,()=>{
    b.box(0,5.633,.1,22.181,14.971,.726,white,S.stucco)
    b.box(0,1.149,.517,22.1,3.751,.345,stone,S.granite)
    for(let i=-3;i<=3;i++){
      const x=i*3.121
      screen(b,x)
      if(i!==-2) grille(b,x)
    }
    portal(b,floor)
    cap(b,0,12.863,.354,22.197,.737,stone)
    // The stone base, jamb feet and sill project beyond the host polygon.
    for(const [centre,w,depth] of [[0,22.1,.69],[door,span,jamb],[door,stepWidth,toe]]){
      const ring=[]
      for(const [s,v] of [[-1,-.07],[1,-.07],[1,depth],[-1,depth]]){
        const [x,,z]=b.xyz(centre+s*w/2,0,v)
        ring.push(x,z)
      }
      blocks.push({rings:[ring]})
    }
  })
  return landmarkMesh(b,blocks)
}
