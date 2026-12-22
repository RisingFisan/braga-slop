export const radius=.36
export const eyeHeight=1.7
type Point={x:number;z:number}
type Footprint={rings:number[][]}
const skin=.0001

function edges({rings}:Footprint){
  const list=[]
  for(const ring of rings){
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const x=ring[j]!,z=ring[j+1]!,dx=ring[i]!-x,dz=ring[i+1]!-z
      const length=Math.hypot(dx,dz)
      if(length>0) list.push({x,z,tx:dx/length,tz:dz/length,length})
    }
  }
  return list
}

function collider(shape:Footprint,radius:number){
  const sides=edges(shape)
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
  for(const {x,z} of sides){
    left=Math.min(left,x-radius)
    right=Math.max(right,x+radius)
    top=Math.min(top,z-radius)
    bottom=Math.max(bottom,z+radius)
  }
  return {sides,left,right,top,bottom}
}

export class Walls {
  private blocks:ReturnType<typeof collider>[]
  constructor(shapes:Iterable<Footprint>,private clearance=radius){
    this.blocks=Array.from(shapes,shape=>collider(shape,clearance))
  }

  withObstacle(shape:Footprint){
    const walls=new Walls([],this.clearance)
    walls.blocks=[...this.blocks,collider(shape,this.clearance)]
    return walls
  }

  clear({x,z}:Point){
    const radius=this.clearance
    for(const block of this.blocks){
      if(x<block.left||x>block.right||z<block.top||z>block.bottom) continue
      // Even-odd fill leaves courtyard rings walkable, regardless of winding.
      let inside=false
      for(const s of block.sides){
        const u=x-s.x,v=z-s.z
        const along=Math.max(0,Math.min(s.length,u*s.tx+v*s.tz))
        if(Math.hypot(u-along*s.tx,v-along*s.tz)<radius-1e-8) return false
        if((v<0)!==(v<s.tz*s.length)&&u<v*s.tx/s.tz) inside=!inside
      }
      if(inside) return false
    }
    return true
  }

  move({x,z}:Point,dx:number,dz:number,slide=true):Point {
    const radius=this.clearance
    // Sweep against each segment's parallel sides and circular end caps.
    // At first contact keep only the tangential part of the remaining motion.
    for(let pass=0;pass<5;pass++){
      const speed2=dx*dx+dz*dz
      if(speed2<1e-14) break
      let hit=1,nx=0,nz=0
      const left=Math.min(x,x+dx),right=Math.max(x,x+dx)
      const top=Math.min(z,z+dz),bottom=Math.max(z,z+dz)
      for(const block of this.blocks){
        if(right<block.left||left>block.right||bottom<block.top||top>block.bottom) continue
        for(const s of block.sides){
          const u=x-s.x,v=z-s.z
          const cross=u*s.tz-v*s.tx,rate=dx*s.tz-dz*s.tx
          if(cross*rate<0){
            const sign=Math.sign(cross)
            const t=(sign*radius-cross)/rate
            const along=(u+t*dx)*s.tx+(v+t*dz)*s.tz
            if(t>=-1e-8&&t<hit&&along>=0&&along<=s.length){
              hit=Math.max(0,t)
              nx=sign*s.tz
              nz=-sign*s.tx
            }
          }
          // Each vertex is the start of exactly one edge in its closed ring.
          const dot=u*dx+v*dz
          if(dot>=0) continue
          const disc=radius*radius*speed2-(u*dz-v*dx)**2
          if(disc<=0) continue
          const t=(-dot-Math.sqrt(disc))/speed2
          if(t>=-1e-8&&t<hit){
            hit=Math.max(0,t)
            nx=(u+t*dx)/radius
            nz=(v+t*dz)/radius
          }
        }
      }
      const travel=hit===1?1:Math.max(0,hit-skin/Math.sqrt(speed2))
      x+=travel*dx
      z+=travel*dz
      if(hit===1||!slide) break
      const normal=dx*nx+dz*nz
      dx=(dx-normal*nx)*(1-hit)
      dz=(dz-normal*nz)*(1-hit)
    }
    return {x,z}
  }
}
