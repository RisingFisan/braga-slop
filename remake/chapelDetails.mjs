// The original church kit paints these panels with the house atlas.
// In the remake they need their own glazing, wood and raised frames.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'

const glass=0x304656,frame=0xc9baa1,wood=0x654130

export class ChapelDetails extends Batch {
  panel(x,y,z,w,h,colour,texture,...uv){
    if(texture===S.window){
      super.panel(x,y,z,w,h,glass,S.glass)
      for(const side of [-1,1]){
        this.box(x+side*(w/2+.055),y,z,w*.065,h+.22,.15,frame)
        this.box(x,y+side*(h/2+.055),z,w+.29,.11,.21,frame)
      }
      this.box(x,y,z+.035,.064,h,.054,frame)
      for(let j=1;j<4;j++) super.panel(x,y+h*(j/4-.5),z+.066,w,.042,frame)
    }else if(texture===S.door){
      super.panel(x,y,z,w,h,wood,S.door)
      this.box(x,y,z+.016,.046,h,.032,0x382820,S.door)
      // Recessed fields stop below the springing of the arch.
      for(const side of [-1,1]) for(let i=0;i<3;i++){
        const u=x+side*w*.25,v=y+h*((i+.5)*.29-.48)
        super.panel(u,v,z+.01,w*.38,h*.25,0x39271f,S.door)
        super.panel(u,v,z+.021,w*.33,h*.22,0x78503a,S.door)
        // A proud field and a bevelled fillet catch the light separately
        // from the recessed bed. Keep each leaf's stiles continuous.
        const a=w*.165,b=h*.11,d=.022
        for(const s of [-1,1]){
          this.box(u+s*(a-d/2),v,z+.027,d,b*2,.021,0x8c5c3c,S.door)
          this.box(u,v+s*(b-d/2),z+.027,a*2-d*2,d,.021,0x885738,S.woodDeck)
        }
      }
    }else super.panel(x,y,z,w,h,colour,texture,...uv)
  }
}

export function fanlight(b,y,z,r){
  b.disc(0,y,z,r,glass,24,r,0,Math.PI,S.glass)
  b.arc(0,y,z+.018,r*.89,.038,.06,frame,24)
  for(let i=1;i<6;i++){
    const theta=i*Math.PI/6
    b.beam([0,y,z+.027],[r*.89*Math.cos(theta),y+r*.89*Math.sin(theta),z+.027],.032,.04,frame)
  }
  b.box(0,y,z+.03,r*2,.062,.058,frame)
}
