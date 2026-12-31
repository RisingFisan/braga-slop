// Replace a few original atlas finishes with vertex colours and shallow
// relief. All ornament is visual and bypasses the collision box collectors.
import {Batch} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'

const glass=[0x30414d,0x354858,0x688394,0x566e7b]
const oak=[0x593326,0x673c2a,0x93583c,0x7f492e]

export class ChurchDetails extends Batch {
  panel(x,y,z,w,h,colour,texture,...args){
    if(texture===S.door){
      // Keep raised wood panels clear of the horizontal stone base course.
      const front=z+(this.doorInset?.(h)??.05)
      super.panel(x,y,front,w,h,0x492a22)
      for(const side of [-1,1]){
        const u=x+side*w*.25
        super.panel(u,y,front+.012,w*.48,h-.05,oak)
        for(const row of [-1,0,1]){
          const v=y+row*h*.31
          super.panel(u,v,front+.021,w*.386,h*.258,0x49291e)
          super.panel(u,v,front+.026,w*.35,h*.232,0xba8058)
          super.panel(u,v,front+.031,w*.326,h*.212,oak)
        }
        super.box(x+side*.12,y-h*.5+1.23,front+.064,.089,.256,.068,0xdeaf5b)
      }
      return
    }
    // Arched openings, plain transoms and the rectangular Terceiros grilles.
    if(colour===0x35312d||colour===0x243849||texture===S.darkWindow){
      super.panel(x,y,z,w,h,glass)
      if(colour!==0x243849){
        for(const s of [-1,1]) super.panel(x+s*w/4,y,z+.014,.032,h,0xc0ad8e)
        for(const f of [-.25,.25]) super.panel(x,y+h*f,z+.019,w,.034,0xc0ad8e)
      }
      return
    }
    super.panel(x,y,z,w,h,colour,texture,...args)
  }
  disc(x,y,z,r,colour,n,ry=r,start=0,end=Math.PI*2,texture){
    if(texture===S.clock){
      // The old cornice crosses the clock centre. Bring the face and rim
      // forward together. Use metal hour marks without printed numerals.
      z+=.282
      super.disc(x,y,z,r,0xffefcf,32)
      super.arc(x,y,z-.041,r,.082,.19,0x886840,32,r,0,Math.PI*2)
      const point=(a,t)=>[x+Math.sin(a)*r*t,y+Math.cos(a)*r*t,z+.025]
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6
        this.beam(point(a,.73),point(a,.87),.042,.042,0x44332a)
      }
      for(const [a,t] of [[-1.05,.51],[1.05,.72]])this.beam(point(a,0),point(a,t),.05,.05,0x322c27)
      return
    }
    if(colour===0x35312d||colour===0x443938||colour===0x273b4a){
      super.disc(x,y,z,r,0x516573,Math.max(n,24),ry,start,end)
      if(colour===0x35312d) for(const s of [-1,1])
        this.beam([x,y,z+.023],[x+s*r*.69,y+r*.69,z+.023],.036,.037,0xbda280)
      return
    }
    super.disc(x,y,z,r,colour,n,ry,start,end,texture)
  }
  arc(x,y,z,r,w,d,colour,n=18,ry=r,start=0,end=Math.PI){
    // Increase segmentation on large stone frames only.
    const count=r>.96?Math.max(n,Math.ceil((end-start)*6)):n
    super.arc(x,y,z,r,w,d,colour,count,ry,start,end)
  }
}
