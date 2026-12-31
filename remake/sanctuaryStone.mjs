// Both courts face downhill along local +Z. Heights are in the terrain
// datum. Use the same corners for curved, skew and square footprints.
import {tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {rng} from '../src/core/math.js'

export const coping=0xb6ab9b,wall=0x938e83,granite=0x9d9589,shadow=0x635f59,white=0xfffaf0

export function solid(b,blocks,points){
  const ring=[]
  for(const [x,z] of points){
    const [u,,v]=b.xyz(x,0,z)
    ring.push(u,v)
  }
  blocks.push({rings:[ring]})
}

export function barrier(b,blocks,x,z,w,d){
  solid(b,blocks,[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]])
}

// Positive side faces +X. Stop all vertical faces at the coping, avoiding
// doubled faces between the masonry and its weathering course.
export function ribbon(b,p,q,lo,hi,width,color,tag){
  const a=[p[0]-width/2,p[1]+lo,p[2]],c=[q[0]-width/2,q[1]+lo,q[2]]
  const l=[a[0],p[1]+hi,a[2]],r=[c[0],q[1]+hi,c[2]]
  const shift=v=>[v[0]+width,v[1],v[2]]
  b.face(a,c,r,l,color,tag)
  b.face(shift(c),shift(a),shift(l),shift(r),color,tag)
  b.face(l,r,shift(r),shift(l),color,tag)
  // The drip and coping project past the wall. Their exposed soffits are
  // visible looking up from a lower flight or through the station gate.
  if(lo>=0) b.face(a,shift(a),shift(c),c,color,tag)
  b.face(a,l,shift(l),shift(a),color,tag)
  b.face(c,shift(c),shift(r),r,color,tag)
}

// A tread is four outward faces. The return and underside touch the
// retaining wall, so they cost no triangles. The walking ramp interpolates
// the nosings instead of jerking the camera up one riser every few frames.
export function straight(b,{z,end,y,top,width,head=width,count,rail=true,skirt=.48}){
  const dy=(top-y)/count,dz=(z-end)/count,dr=(head-width)/count
  const rand=rng(count+37)
  for(let i=0;i<count;i++){
    const a=z-i*dz,d=a-dz,h=y+dy*(i+1),r=width+i*dr,t=r+dr
    const base=tint(granite,.88+.14*rand())
    b.face([-r,h-dy,a],[r,h-dy,a],[r,h-.037,a],[-r,h-.037,a],tint(base,.72),S.stone)
    b.face([-r,h-.037,a],[r,h-.037,a],[r,h,a+.018],[-r,h,a+.018],base,S.stone)
    b.face([-r,h,a+.018],[r,h,a+.018],[r,h,a-.049],[-r,h,a-.049],coping,S.graniteFloor)
    b.face([-r,h,a-.049],[r,h,a-.049],[t,h,d],[-t,h,d],base,S.graniteFloor)
  }
  if(rail) for(const side of [-1,1]){
    const p=[side*(head+.172),top,end],q=[side*(width+.172),y,z]
    ribbon(b,p,q,-skirt,.68,.366,granite,S.ashlar)
    ribbon(b,p,q,.68,.744,.409,shadow,S.stone)
    ribbon(b,p,q,.744,.854,.468,coping,S.stone)
  }
}

// Vase profile shared by stair landings and the upper garden wall.
export function urn(b,x,y,z,k=1){
  const profile=[[0,.27],[.07,.27],[.095,.19],[.19,.133],[.224,.226],[.286,.226],
    [.33,.154],[.445,.269],[.603,.283],[.735,.204],[.759,.263],[.807,.263],[.819,.174],
    [.87,.213],[.965,.11],[1.035,.13],[1.123,.067],[1.18,.012]]
  b.lathe(x,y,z,profile.map(([h,r])=>[h*k,r*k]),granite,10)
}

export function post(b,x,y,z,k=1,vase=true){
  for(const [h,w,d,color] of [[0,.646,.13,granite],[.13,.53,.735,coping],[.865,.586,.084,wall],[.949,.69,.096,coping]]){
    b.box(x,y+(h+d/2)*k,z,w*k,d*k,w*k,color,S.stone)
  }
  if(vase) urn(b,x,y+1.045*k,z,.84*k)
}

// For a clockwise plan (+X to +Z) the top faces run in reverse. Supply a
// ground profile for an inclined foot or a constant for a retaining wall.
export function platform(b,points,y,bottom,color,finish,face=wall,tag=S.ashlar){
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i],[u,v]=points[(i+1)%points.length]
    const lo=typeof bottom==='function'?bottom(x,z):bottom
    const end=typeof bottom==='function'?bottom(u,v):bottom
    b.face([x,lo,z],[x,y,z],[u,y,v],[u,end,v],face,tag)
    if(i>0&&i<points.length-1)
      b.tri([points[0][0],y,points[0][1]],[u,y,v],[x,y,z],color,finish)
  }
}
