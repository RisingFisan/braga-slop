// Imported footprint vertices are exact decimetres. Use a reduced integer
// direction and line offset so a narrow alley is never rounded into a join.
function gcd(a,b){
  while(b)[a,b]=[b,a%b]
  return a
}

function collect(lines,b){
  const ring=b.rings[0]
  if(!ring||ring.length<6||!ring.every(v=>Number.isSafeInteger(v*10)))return
  let area=0
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)
    area+=ring[j]*ring[i+1]-ring[i]*ring[j+1]
  if(!area)return
  // The importer puts the base at the midpoint of the sampled terrain
  // range. Require a full opening's clearance above even the high side.
  const high=2*b.base-b.low,top=b.base+b.height
  if(!(top-high>=2.4))return
  for(let i=0;i<ring.length;i+=2){
    const j=(i+2)%ring.length
    const x=ring[i]*10,z=ring[i+1]*10,u=ring[j]*10,v=ring[j+1]*10
    const dx=u-x,dz=v-z
    if(!dx&&!dz)continue
    const sign=dx<0||(!dx&&dz<0)?-1:1
    const divisor=sign*gcd(Math.abs(dx),Math.abs(dz))
    const a=dx/divisor,c=dz/divisor
    const key=a+','+c+','+(a*z-c*x)
    const start=a?x:z,end=a?u:v
    const side=sign*Math.sign(area)
    const edge={row:b.row,index:i/2,side,lo:Math.min(start,end),hi:Math.max(start,end),high,top}
    if(!lines.has(key))lines.set(key,[])
    lines.get(key).push(edge)
  }
}

function covered(edge,line){
  let cursor=edge.lo
  for(const other of line){
    if(other.lo>cursor)break
    if(other.hi<=cursor||other.row===edge.row||other.side===edge.side)continue
    if(Math.min(edge.top,other.top)-Math.max(edge.high,other.high)<2.4)continue
    cursor=other.hi
    if(cursor>=edge.hi)return true
  }
  return false
}

export function markPartyWalls(chunks,manifest){
  // Exclude special hosts in both directions. Their actual collision and
  // envelope may differ from the imported ring. Ordinary terrace owners
  // remain eligible because only their shared side walls are affected.
  const hosts=new Set([...Object.values(manifest),...(manifest.station?.exteriors??[]),
    ...(manifest.venues??[])].map(site=>site?.building).filter(Boolean))
  // Both palace wings follow their exact post-import rings. Hide the
  // openings on the party wall but keep the higher wing's exposed wall.
  hosts.delete(manifest.paco?.building)
  const hidden=new Map()
  // Bound scratch space by one cell. The importer adds the same snapshot
  // row to every cell its bounds touch, including a shared boundary.
  for(const {buildings} of chunks.values()){
    const lines=new Map()
    for(const b of buildings){
      if(!b.venue&&!hosts.has(b.id)&&(!b.seed||b.seed!==manifest.theatro?.wingSeed))collect(lines,b)
    }
    for(const line of lines.values()){
      if(line.length<2)continue
      line.sort((a,b)=>a.lo-b.lo)
      for(const edge of line){
        const marked=hidden.get(edge.row)
        if(marked?.includes(edge.index)||!covered(edge,line))continue
        if(marked)marked.push(edge.index)
        else hidden.set(edge.row,[edge.index])
      }
    }
  }
  for(const edges of hidden.values())edges.sort((a,b)=>a-b)
  for(const {buildings} of chunks.values())for(const b of buildings){
    const edges=hidden.get(b.row)
    if(edges)b.hiddenEdges=edges
    else delete b.hiddenEdges
  }
}
