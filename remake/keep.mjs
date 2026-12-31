import {masonry} from './masonry.mjs'
// Torre de Menagem. Adapted from src/landmarks/squares.js, with the two
// flights following snapshot steps 18871. See world/keep.md for attribution.
import {Batch} from '../src/render/geometry.js'
import {stoneDoor,windowArch} from '../src/scenery/architecture.js'

const granite=0x9b8c7c,trim=0x89796a
const stones=[0xa49484,0x897b71,0x9e8d82,0x968879,0xad9d8e,0x94837a,0x988a80]
const damp=[0x747058,0x70695e,0x736d5e,0x827668,0x817765,0x77705a,0x716956]
function courses(b,width,face,side){
  let seed=127+side*179
  const rand=()=>((seed=seed*16807%2147483647)/2147483647)
  let bottom=-.22
  for(let row=0;bottom<25.43;row++){
    const h=Math.min(25.43-bottom,.39+.16*rand())
    if(h<.025)break
    const depth=row===0?.12:row===1?.06:0
    const colours=row<2?damp:stones
    for(let start=-width/2;start<width/2;){
      let end=start+.65+rand()*.65
      if(end>width/2-.38)end=width/2
      const x=(start+end)/2,w=end-start-.014,c=colours[Math.floor(rand()*colours.length)]
      if(depth)b.box(x,bottom+h/2,face+depth/2,w,h-.013,depth,c)
      else b.panel(x,bottom+h/2,face+.012,w,h-.013,c)
      start=end
    }
    bottom+=h
  }
}

export function keep(site,y){
  const b=new Batch(),blocks=[]
  function block(x,z,width,depth){
    const ring=[]
    for(const [s,t] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const [u,,v]=b.xyz(x+s*width/2,0,z+t*depth/2)
      ring.push(u,v)
    }
    blocks.push({rings:[ring]})
  }
  b.in(site.x,y,site.z,site.angle,()=>{
    b.box(0,12.5,0,9.44,26,9.49,0x66594e)
    block(0,0,9.68,9.73)
    b.box(0,25.58,0,9.87,.36,9.87,trim)
    for(let i=0;i<4;i++)b.in(0,0,0,i*Math.PI/2,()=>{
      const face=i%2?4.72:4.745
      courses(b,i%2?9.49:9.44,face,i)
      b.box(0,25.92,4.62,9.24,.52,.63,granite)
      // Six intervals per face, each corner owned exactly once.
      for(let j=0;j<6;j++){
        const x=-4.62+j*1.54
        b.box(x,26.86,4.62,.71,1.44,.71,granite)
        b.cyl(x,27.75,4.62,.096,.512,.372,trim,4,0,Math.PI/4)
      }
      for(const h of [9.62,15.58])b.box(0,h,face+.035,.224,2.057,.07,0x362f2b)
      for(const s of [-1,1]){
        windowArch(b,s*.371,20.06,face+.04,.54,1.765,trim,.128,false)
        b.box(s*4.25,25.5,4.95,1.88,.92,1.04,trim)
        for(let j=0;j<3;j++){
          const x=s*(3.68+.49*j)
          b.box(x,24.84,4.78,.26,.63,.99,trim)
          b.box(x,24.41,4.73,.26,.44,.46,granite)
        }
      }
      if(i===3)stoneDoor(b,-2.29,3.36,face+.06,1.05,2.17,trim,true)
    })

    // In tower coordinates the mapped turn is (5.43,7.71) and the upper
    // landing is at (5.20,2.27). The two landings meet their flights flush.
    function step(x,z,w,d,n){
      const top=n*.12
      b.box(x,(top-.28)/2,z,w,top+.28,d,n%3?trim:granite)
    }
    const run=6.22/17
    for(let j=0;j<17;j++)step(-1.5+(j+.5)*run,7.71,run,1.42,j+1)
    step(5.43,7.71,1.42,1.42,17)
    block(2.32,7.71,7.64,1.42)
    for(let j=0;j<11;j++)step(5.43,7-(j+.5)*4/11,1.42,4/11,j+18)
    step(5.43,2.29,1.42,1.42,28)
    block(5.43,4.29,1.42,5.42)
  })
  return {masonry:masonry(b,[granite,trim,...stones,...damp]),positions:b.p,colors:b.c.map(v=>v*.64),indices:b.index,blocks}
}
