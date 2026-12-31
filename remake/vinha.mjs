// Campo da Vinha basins from the snapshot, with static jets from the original.
import {Batch} from '../src/render/geometry.js'
import {jet} from '../src/landmarks/squares.js'

export function vinha({x,z,angle,ring,large},floor){
  const b=new Batch(),corners=[]
  for(let i=0;i<ring.length;i+=2) corners.push([ring[i],ring[i+1]])
  const water=Math.max(...corners.map(p=>floor(...p)))+.06
  const at=([u,v],y)=>[u,y,v]
  for(let i=0;i<corners.length;i++){
    const p=corners[i],q=corners[(i+1)%corners.length]
    b.tri([x,water,z],at(q,water),at(p,water),[0x97d8d9,0x4699ac,0x4699ac])
    const dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz)
    b.in(p[0],water,p[1],Math.atan2(dz,dx),()=>{
      b.box(length/2,-.27,0,length+.12,.62,.21,0xb3a48d)
      b.box(length/2,.08,0,length+.14,.1,.27,0xe6d7bf)
    })
  }
  b.in(x,water,z,angle,()=>{
    for(let i=-2;i<=2;i++){
      if(!large){
        jet(b,i*.408,.048,-.408,i*.408+.018,.46,.657-.094*Math.abs(i),8)
        continue
      }
      for(let j=-4;j<=4;j++){
        const u=i*1.163,v=j*1.244
        b.cyl(u,.016,v,.067,.097,.044,0x3e403e,6)
        jet(b,u,.051,v,u+.045,v+.168,1.833-.17*(Math.abs(i)+Math.abs(j)),6)
      }
    }
  })
  return {positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks:[{rings:[ring]}]}
}
