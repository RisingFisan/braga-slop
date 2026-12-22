import {bounds,districtKeys} from './dist/district.js'
import {cell,cellSize} from './dist/cells.js'

// Orient each distant block to the longest edge of its source footprint.
// No windows, interior plans, collision or activity go into this outer ring.
export function skyline(world){
  const tiles={}
  const round=n=>Math.round(n*10)/10
  const keys=districtKeys()
  const [a,b]=keys[0].split(',').map(Number),[c,d]=keys.at(-1).split(',').map(Number)
  for(let i=a-4;i<=c+4;i++) for(let j=b-4;j<=d+4;j++){
    const key=i+','+j,{left,top}=bounds(key)
    const ground=[]
    for(let z=0;z<=cellSize;z+=12) for(let x=0;x<=cellSize;x+=12)
      ground.push(round(world.height(left+x,top+z)))
    tiles[key]={ground,blocks:[]}
  }
  for(const b of world.allBuildings){
    const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2
    const tile=tiles[cell(x,z).join(',')]
    if(!tile||b.height<2) continue
    const p=b.rings[0]
    let length=0,c=1,s=0
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      const dx=p[i]-p[j],dz=p[i+1]-p[j+1],l=Math.hypot(dx,dz)
      if(l>length){length=l;c=dx/l;s=dz/l}
    }
    const u=[],v=[]
    for(let i=0;i<p.length;i+=2){
      u.push(p[i]*c+p[i+1]*s)
      v.push(p[i+1]*c-p[i]*s)
    }
    const box=[]
    for(const [a,b] of [[Math.min(...u),Math.min(...v)],[Math.min(...u),Math.max(...v)],
      [Math.max(...u),Math.max(...v)],[Math.max(...u),Math.min(...v)]])
      box.push(round(a*c-b*s),round(b*c+a*s))
    const y=world.height(x,z)
    tile.blocks.push([...box,round(y+b.height),round(y-5),Number(!!b.roof)])
  }
  return tiles
}
