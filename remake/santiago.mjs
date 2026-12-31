import {masonry} from './masonry.mjs'
// Reuse the original inferred exterior without registering its other churches
// or applying original-world removals and collider edits to the remake.
import {registerChurches} from '../src/landmarks/churches.js'
import {S} from '../src/render/surfaces.js'
import {white} from '../src/scenery/architecture.js'
import {ChapelDetails,fanlight} from './chapelDetails.mjs'
import {niche} from './sculpture.mjs'

function towerModel(){
  let model
  const ignore=()=>{}
  registerChurches({byId:new Map()},(x,z,range,draw)=>{
    if(x===-128&&z===222) model=draw
  },ignore,ignore)
  if(!model) throw Error('Missing original Santiago model')
  return model
}
const drawTower=towerModel()

class TowerBatch extends ChapelDetails {
  blocks=[];
  panel(x,y,z,w,h,colour,texture,...uv){
    // Both lower sashes share the same head. Leave room for the projecting
    // sill below the glass and above the granite plinth on each elevation.
    if(texture===S.window&&y===1.971&&Math.abs(x)===5.567){
      const sill=.721+1.646/2+.11+.04,head=y+h/2
      y=(sill+head)/2
      h=head-sill
    }
    super.panel(x,y,z,w,h,colour,texture,...uv)
  }
  face(a,b,c,d,...finish){
    // The original spandrel uses the same winding on both elevations.
    // Face the southern wall outwards and the vault down into the passage.
    const half=5.071/2
    if(d&&((a[2]===half&&b[2]===half&&c[1]===9.712&&d[1]===9.712&&a[0]>b[0])||
      (a[2]===-half&&b[2]===-half&&c[2]===half&&d[2]===half&&a[0]>b[0])))
      return super.face(d,c,b,a,...finish)
    super.face(a,b,c,d,...finish)
  }
  in(x,y,z,angle,draw){
    if(!angle&&x===0&&y===6.407&&z===2.803)
      return niche(this,x,y,z,.93,0xe0cdb0,'prayer')
    if(this.site){
      ({x,z,angle}=this.site)
      this.site=undefined
    }
    super.in(x,y,z,angle,draw)
  }
  box(x,y,z,w,h,d,...finish){
    // The short western pier stops at the springing. Continue its full
    // depth up to the eaves and meet the first spandrel exactly.
    if(x===-3.053&&y===1.199&&d===5.071){
      const left=x-w/2,right=-2.625,top=y+h/2
      x=(left+right)/2
      w=right-left
      super.box(x,(top+9.712)/2,z,w,9.712-top,d,white,S.granite)
    }
    // Include the oratory threshold, pier bases and projecting stonework.
    // The arch spandrel sits overhead and must never close the passage.
    if(y+this.oY-h/2<=this.base+.25 && y+this.oY+h/2>=this.base && w>.15 && d>.1){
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

export function santiago({x,z,angle},source,floor){
  const b=new TowerBatch()
  // Align the door with the uphill pavement. The tower extends below grade
  // on the downhill side. Replace the original outer frame only.
  b.base=floor(x+14*Math.sin(angle),z-14*Math.cos(angle))
  b.site={x,z,angle}
  drawTower(b,{height:()=>b.base})
  b.in(x,b.base,z,angle,()=>{
    b.in(0,0,-12.918,Math.PI,()=>{
      fanlight(b,5.285-2.927/2,1.135,2.927/2)
      // The arched screen rises above the square iron grille.
      fanlight(b,12.912-3.674/2,1.17,3.674/2)
    })
    // Radial joints on the projecting archivolts, clear of the vaulted walk.
    for(const side of [-1,1]) b.in(9.14,0,-10.397,side===1?0:Math.PI,()=>{
      for(let i=1;i<21;i++){
        const a=i*Math.PI/21
        const p=r=>[r*Math.cos(a),3.322+r*Math.sin(a),2.69]
        b.beam(p(2.63),p(2.93),.024,.023,0x786959)
      }
    })
  })
  return {masonry:masonry(b),positions:b.p,colors:b.c.map(v=>v*.68),indices:b.index,blocks:b.blocks}
}

