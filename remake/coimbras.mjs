import {masonry,tiledHipRoof} from './masonry.mjs'
import {S} from '../src/render/surfaces.js'
// Adapt the original churches.js pair as independent streamed exteriors.
// The snapshot parish outline includes a projection across the churchyard.
// Use the model's actual nave and sacristy solids so the portal stays open.
import {ChapelDetails,fanlight} from './chapelDetails.mjs'
import {singleChurch} from '../src/landmarks/churches.js'
import {both,light,pillar,finial,cap,windowArch,stoneDoor,stone,cross} from '../src/scenery/architecture.js'
import {statue} from './sculpture.mjs'

class Stonework extends ChapelDetails {
  blocks=[]
  box(x,y,z,w,h,d,...finish){
    if(w>2&&d>.25&&h>1&&y-h/2<=0){
      const ring=[]
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const [px,,pz]=this.xyz(x+u*w/2,0,z+v*d/2)
        ring.push(px,pz)
      }
      this.blocks.push({rings:[ring]})
    }
    super.box(x,y,z,w,h,d,...finish)
  }
  mesh(){
    return {masonry:masonry(this),positions:this.p,colors:this.c.map(c=>c*.64),indices:this.index,blocks:this.blocks}
  }
}

export function soutoChurch({x,z,angle,building},source,floor){
  const b=new Stonework()
  singleChurch(b,{height:floor},building,x,z,angle,12.967,28.581,'chapel')
  b.in(x,floor(x,z),z,angle,()=>{
    fanlight(b,.181+.104+3.07-1.751/2,.302,1.751/2)
    for(const side of both){
      pillar(b,side*1.63,.18,.27,.25,3.61,stone)
      b.box(side*1.63,3.865,.27,.43,.16,.46,light)
    }
    cap(b,0,4,.258,3.83,.56,stone)
    b.arc(0,7.334*.732,.356,.828,.046,.069,stone,32,.828,0,Math.PI*2)
  })
  return b.mesh()
}

export function coimbras({x,z,angle},source,floor){
  const b=new Stonework()
  b.in(x,floor(x,z),z,angle,()=>{
    b.box(0,3.833,0,7.008,9.941,6.432,0xac9d8b,S.granite)
    tiledHipRoof(b,0,8.824,0,7.859,7.115,1.818)
    for(let i=0;i<4;i++) b.in(0,0,0,i*Math.PI/2,()=>{
      const v=i%2?3.566:3.244
      for(const j of both){
        pillar(b,j*3.113,-.068,v,.617,8.954,light)
        // Clear the cornice above the eight small reliefs.
        statue(b,j*2.742,6.972,v+.262,.88,0xe0d5c2,{detail:'relief',mirror:j<0,
          pose:i%2?'reading':'gathered',turn:.28})
        b.box(j*2.742,6.912,v+.23,.68,.12,.58,light)
        b.box(j*2.742,6.796,v+.17,.52,.13,.43,stone)
        finial(b,j*3.183,8.979,v,.924,0xc1ac91)
      }
      cap(b,0,8.528,v,7.354,.83)
      windowArch(b,0,4.322,v+.097,1.596,3.221,light,.293)
      fanlight(b,6.745,v+.178,.798)
      for(const j of both) b.box(j*.39,5.53,v+.159,.039,2.41,.054,stone)
      if(i===1){
        // Back the projecting sill down into the sloping churchyard.
        b.box(0,-.115,v+.287,1.91,.27,.76,stone,S.stone)
        stoneDoor(b,0,.068,v+.033,1.361,2.677,stone,true)
        fanlight(b,.068+2.677-1.361/2,v+.09,1.361/2)
      }
    })
    cross(b,0,10.417,0,1.71)
  })
  return b.mesh()
}
