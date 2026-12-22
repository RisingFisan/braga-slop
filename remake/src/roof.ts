import {Vector2} from 'three'

// Restrict the ridge to a convex quadrilateral so hips stay inside the walls.
export function ridge(loop:Vector2[]) {
  if(loop.length!==4) return
  const edges=loop.map((p,i)=>loop[(i+1)%4]!.clone().sub(p))
  const turns=edges.map((e,i)=>e.cross(edges[(i+1)%4]!))
  if(!turns.every(t=>t>0)&&!turns.every(t=>t<0)) return
  const start=edges[0]!.length()+edges[2]!.length()<edges[1]!.length()+edges[3]!.length()?0:1
  const corners=loop.map((_,i)=>loop[(start+i)%4]!)
  const [a,b,c,d]=corners as [Vector2,Vector2,Vector2,Vector2]
  const width=(a.distanceTo(b)+c.distanceTo(d))/2
  const near=a.clone().lerp(b,.5), far=c.clone().lerp(d,.5)
  const inset=Math.min(.48,width*.45/near.distanceTo(far))
  return {a,b,c,d,left:near.clone().lerp(far,inset),right:far.lerp(near,inset),rise:Math.min(3,width*.24)}
}
