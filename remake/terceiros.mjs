import {masonry} from './masonry.mjs'
// Extract the inferred church model without changing the original museum,
// library or trees that share its registration function.
import {registerCulture} from '../src/landmarks/culture.js'
import {ChurchDetails} from './churchDetails.mjs'
import {niche} from './sculpture.mjs'

function churchModel(){
  const empty={query:()=>[]}
  const world={buildings:empty,points:empty,byId:new Map()}
  let model
  registerCulture(world,(x,z,range,draw)=>{
    if(x===53&&z===-188) model=draw
  },(...ids)=>{for(const id of ids) world.byId.set(id,{})})
  if(!model) throw Error('Missing original Terceiros model')
  return model
}
const drawChurch=churchModel()

class ChurchBatch extends ChurchDetails {
  blocks=[];
  in(x,y,z,angle,draw){
    if(!angle&&x===0&&y===15.45&&z===.54)
      return niche(this,x,y,z,1.643,0xe0cdb0,'gathered')
    if(this.site){
      ({x,z,angle}=this.site)
      this.site=undefined
    }
    super.in(x,y,z,angle,draw)
  }
  box(x,y,z,w,h,d,...finish){
    // Use the three structural masses and bottom stair for collision.
    // The thin mouldings and grille bars remain visual detail.
    if(w>5&&d>1.8&&y-h/2<=0){
      const ring=[]
      for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const [px,,pz]=this.xyz(x+u*w/2,0,z+v*d/2)
        ring.push(px,pz)
      }
      this.blocks.push({rings:[ring]})
    }
    super.box(x,y,z,w,h,d,...finish)
  }
}

export function terceiros(site,source,floor){
  const b=new ChurchBatch()
  b.site=site
  const y=floor(site.x-Math.sin(site.angle),site.z+Math.cos(site.angle))
  drawChurch(b,{floor:()=>y})
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks:b.blocks}
}
