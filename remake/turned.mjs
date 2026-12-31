import {S} from '../src/render/surfaces.js'

// A smooth skin of revolution about local Y. The levels are
// [radiusX, radiusZ, height, segments] from the bottom up. Use separate
// profiles at real creases. Only the UV seam needs a duplicate vertex.
// Each pair of rings can have a different count, e.g. a much smaller crown.
export function turned(b,levels,colour,tag,{top=false,bottom=false,cap=tag}={}){
  const first=b.tex.length
  b.turns??=[]
  const angle=(i,n)=>i===n?0:2*Math.PI*i/n
  let distance=0,previous=first
  const [rx,rz]=levels[0],board=tag===S.woodDeck,vertical=tag===S.door
  const width=board?2.8:vertical?1.4:4,height=board?1.4:vertical?2.8:4
  // Whole repeats keep the grain phase identical on the two seam vertices.
  const turns=Math.max(1,Math.round(Math.PI*(rx+rz)/width))
  for(let k=0;k<levels.length;k++){
    const [x,z,y,n]=levels[k]
    const [x1,z1,y1,m]=levels[Math.max(0,k-1)]
    const [x2,z2,y2]=levels[Math.min(k+1,levels.length-1)]
    const start=b.tex.length
    if(k) distance+=Math.hypot(y-y1,((x-x1)+(z-z1))*.5)
    b.turns.push({start,n,turns,v:distance/height})
    for(let i=0;i<=n;i++){
      const a=angle(i,n),c=Math.cos(a),s=Math.sin(a)
      // Cross the profile tangent with the elliptical ring tangent. This
      // also produces the correct tilt on flared eaves and sloping roofs.
      const nx=c*z*(y2-y1),nz=s*x*(y2-y1),ny=(x1-x2)*z*c*c+(z1-z2)*x*s*s
      const length=Math.hypot(nx,ny,nz)
      b.vert(x*c,y,z*s,nx/length,ny/length,nz/length,colour,0,0,tag)
    }
    if(!k) continue
    for(let i=0,j=0;i<m||j<n;){
      if((j+1)*m<=(i+1)*n&&j<n){
        b.index.push(previous+i,start+j,start+j+1)
        j++
      }else{
        b.index.push(previous+i,start+j,previous+i+1)
        i++
      }
    }
    previous=start
  }
  function lid([x,z,y,n],sign){
    const base=b.tex.length
    for(let i=0;i<n;i++){
      const a=angle(i,n)
      b.vert(x*Math.cos(a),y,z*Math.sin(a),0,sign,0,colour,0,0,cap)
      if(i>=2) b.index.push(base,base+i-(sign<0?1:0),base+i-(sign>0?1:0))
    }
  }
  if(bottom) lid(levels[0],-1)
  if(top) lid(levels.at(-1),1)
}
