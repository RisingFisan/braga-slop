import {TAU,rng} from '../src/core/math.js'
import {tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'

// Keep the source clump's ring and triangle budget. Project leaves in world
// space, so the first and last segment can share a vertex, as can each pole.
// The worker can now smooth normals all the way around an irregular crown.
export function clump(b,x,y,z,w,h,d,color,seed,n=5,m=3,ground){
  const rand=rng(seed*39471+19),phase=rand()*TAU,lean=(rand()-.5)*.17
  const start=b.tex.length
  const emit=(u,v,t,shade,foot=false)=>{
    const k=1/Math.hypot(u/w,v/h,t/d)
    const X=x+w*(u+lean*v),Z=z+d*t
    let Y=y+v*h
    if(foot&&ground){
      // On a slope the pole can be buried while the downhill skirt floats.
      // Fit the whole lower ring to the final grade in world coordinates.
      const [a,base,c]=b.xyz(X,0,Z)
      Y=Math.min(Y,ground(a,c)-base-.075)
    }
    b.vert(X,Y,Z,u/w*k,v/h*k,t/d*k,tint(color,shade),0,0,S.leaves)
  }
  emit(0,-1,0,.59,true)
  // Stagger the shoulders so the long diagonals do not line up in rows.
  for(let j=1;j<m;j++){
    const r=Math.sin(j*Math.PI/m),rise=-Math.cos(j*Math.PI/m)
    for(let i=0;i<n;i++){
      const a=phase+(i+j*.45)*TAU/n
      const radius=r*(.94+.14*rand()),v=rise+.12*r*(rand()-.5)
      emit(Math.cos(a)*radius,v,Math.sin(a)*radius,.85+.25*v+.2*rand(),j===1)
    }
  }
  const top=b.tex.length
  emit(0,1,0,1.22)
  for(let i=0;i<n;i++){
    let a=start+1+i,c=start+1+(i+1)%n
    b.index.push(start,a,c)
    for(let j=2;j<m;j++,a+=n,c+=n) b.index.push(a,a+n,c,c,a+n,c+n)
    b.index.push(top,c,a)
  }
}

// Three small tilted flower cups occupy the old five-sided flower bud's
// envelope. Keep a little shade at the bases and vary the petal tips.
export function flowerHead(b,x,y,z,r,color,angle){
  b.in(x,y,z,angle,()=>{
    for(let k=0;k<3;k++){
      const start=b.tex.length
      const u=(k-1)*r*.58,h=k===1?r*.39:-r*.12
      const a=.87+.32*k,c=Math.cos(a),s=Math.sin(a)
      b.vert(u,h,0,0,c,s,tint(color,.63),0,0,S.plain)
      for(let j=0;j<6;j++){
        const t=k*.92-j*TAU/6,l=r*(j%2?.55:.67)
        const v=Math.sin(t)*l,d=r*(j%2?.09:.21)
        b.vert(u+l*Math.cos(t),h-s*v+c*d,c*v+s*d,0,c,s,
          tint(color,.92+.23*Math.cos(2*t+k)),0,0,S.plain)
        b.index.push(start,start+1+j,start+1+(j+1)%6)
      }
    }
  })
}
