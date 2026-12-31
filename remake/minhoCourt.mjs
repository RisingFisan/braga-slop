import {clearPane} from './masonry.mjs'
import {S} from '../src/render/surfaces.js'

// Inferred from the Minho Center counter and esplanada views published by
// A Ritinha. The drum follows the roof over the fan of food counters.
const cx=57.53,cz=-9.434
const both=[-1,1],ivory=0xf5edda,shadow=0x343338,bronze=0x8e7962,steel=0xbcbab4
const warm=0xffecc8,rose=0xad7562

// Horizontal inlays have no exposed edges and sit on the shared floor.
function inlay(b,x,z,w,d,c,y=.009){
  const u=x-w/2,v=z-d/2
  b.face([u,y,v],[u,y,v+d],[u+w,y,v+d],[u+w,y,v],c,S.stone)
}

function drum(b,lightBox){
  b.in(cx,0,cz,0,()=>{
    // Continuous segmented faces avoid wedges of daylight between adjacent
    // pieces of the curved soffit. The profiles run from inside to outside.
    const n=64,step=Math.PI*2/n
    const arc=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r]
    function band(r,y,R,Y,c,tag,lit=false,count=n){
      const start=b.tex.length
      for(let j=0;j<count;j++){
        const a=(j-count/2)*step,d=a+step
        b.face(arc(a,r,y),arc(d,r,y),arc(d,R,Y),arc(a,R,Y),c,tag)
      }
      if(lit) b.lit.push([start,b.tex.length])
    }
    // Sunlit inset, aluminium mullions and ceiling reveals.
    band(.53,5.63,9.5,5.63,0x93bdcd,S.glass,true)
    b.cyl(0,5.55,0,.57,.57,.31,bronze,20)
    for(let i=0;i<20;i++) b.in(0,0,0,Math.PI*i/10,()=>{
      b.box(0,5.55,5,.09,.16,9,steel)
    })
    band(9.46,5.65,9.46,5.26,0xddd8c9,S.stucco)
    band(9.46,5.26,9.58,5.26,bronze,S.rust)
    band(9.58,5.26,9.78,5.26,warm,S.glass,true)
    band(9.78,5.26,10,5.26,ivory,S.stucco)
    band(10,5.26,10,5.85,steel,S.rust)
    for(let i=-14;i<=14;i++) b.in(0,0,0,i*step,()=>{
      b.box(0,5.824,11.85,.055,.04,3.8,bronze)
    })
    // Layered fascia with its dark continuous air return above the counters.
    const fascia=(r,y,R,Y,c,tag,lit=false)=>band(r,y,R,Y,c,tag,lit,30)
    fascia(13.72,5.85,13.72,5.24,ivory,S.stucco)
    fascia(13.72,5.24,14.12,5.24,0xe2dac5,S.stucco)
    fascia(14.12,5.24,14.12,5.04,shadow,S.rust)
    fascia(14.12,5.04,14.12,4.96,steel,S.rust)
    fascia(14.12,4.96,14.12,4.42,ivory,S.stucco)
    fascia(14.12,4.42,14.12,4.36,bronze,S.rust)
    fascia(14.12,4.36,14.18,4.27,warm,S.glass,true)
    fascia(14.18,4.27,16.2,4.27,0xded7c7,S.stucco)
    for(const i of [-15,15]) b.in(0,0,0,i*step,()=>b.box(0,5.06,14.96,.07,1.58,2.48,ivory,S.stucco))
    for(let j=-14;j<=14;j++) b.in(0,0,0,j*step,()=>{
      lightBox(0,5.22,13.91,.19,.04,.16,warm)
      b.box(0,4.69,14.098,.023,.54,.035,steel)
      inlay(b,0,13.88,.18,.18,shadow,.017)
    })
    // Reverse the winding for the stone ribbons facing up.
    band(14.36,.015,14.26,.015,ivory,S.stone,false,28)
    band(14.26,.015,13.99,.015,rose,S.stone,false,28)
  })
}

// The banquette wraps around its table. Segment ends share the same vertices
// so the piping and upholstery remain continuous along the arc.
function banquette(b){
  const steps=10,arc=(i,r,y)=>[Math.sin((i-steps/2)*.145)*r,y,.08+Math.cos((i-steps/2)*.145)*r]
  function band(r,y,R,Y,c){
    for(let i=0;i<steps;i++)
      b.face(arc(i,r,y),arc(i+1,r,y),arc(i+1,R,Y),arc(i,R,Y),c,S.stucco)
  }
  const leather=0x79685d,seat=0xc0ad9b
  band(.99,0,.99,.84,leather)
  band(.99,.84,.97,.89,leather)
  band(.97,.89,.82,.89,leather)
  band(.82,.89,.80,.86,seat)
  band(.80,.86,.80,.48,leather)
  band(.80,.48,.41,.48,seat)
  band(.41,.48,.39,.45,seat)
  band(.39,.45,.39,.37,seat)
  band(.39,.37,.39,0,leather)
  for(const i of [0,steps]){
    const cap=(r,R,y,Y)=>{
      if(i) [r,R]=[R,r]
      b.face(arc(i,r,y),arc(i,R,y),arc(i,R,Y),arc(i,r,Y),leather,S.stucco)
    }
    cap(.39,.99,0,.48)
    cap(.8,.99,.48,.89)
  }
}

// Square cafe tables on silver pedestals and white shell chairs. The rounded
// shell backs, arms and chamfered dark tabletop are inferred from the A Ritinha
// esplanada view and the original dining table joinery.
function dining(b,block){
  const shell=0xf6f3ea
  for(const s of both) for(const [dx,z,booth] of [
    [2,-11.4,true],[5.3,-11.4,true],[8.6,-11.4,true],[11.3,-11.4,true],
    [2,-7.4,false],[5.3,-7.4,false],[8.6,-7.4,false],[11.3,-7.4,false],
    [2,-3.5,false],[5.3,-3.5,true],[8.6,-3.5,true],[2,.45,false],[5.3,.45,false]
  ]){
    const x=cx+dx*s
    b.in(x,0,z,0,()=>{
      b.cyl(0,.035,0,.24,.31,.072,steel,8)
      b.box(0,.398,0,.075,.68,.075,steel)
      b.moulding(0,.747,0,.93,.048,.79,steel,.018,S.rust)
      b.moulding(0,.7795,0,.894,.017,.754,0x3b2a27,.008,S.woodDeck)
      for(const side of both) b.in(0,0,0,side>0?0:Math.PI,()=>{
        if(booth&&side<0){
          banquette(b)
          return
        }
        for(const i of both) for(const j of both)
          b.beam([.204*i,0,.7+.203*j],[.17*i,.445,.7+.16*j],.032,.032,steel)
        b.moulding(0,.448,.69,.478,.06,.47,shell,.024,S.stucco)
        const back=b.tex.length
        b.tube([[0,.468,.888],[0,.55,.906],[0,.76,.957],[0,.91,.99]],
          [.17,.218,.238,.205],shell,6,[0,0,-1],.085)
        b.tex.fill(S.stucco,back)
        for(const a of both){
          b.beam([a*.226,.636,.515],[a*.182,.675,.937],.044,.036,shell,S.stucco)
          b.beam([a*.225,.47,.58],[a*.227,.63,.545],.034,.036,shell,S.stucco)
        }
      })
    })
    block(x,z,booth?1.36:.93,booth?2.18:2.04)
  }
}

// The main cross-aisle faces the food court. Line the blank party walls
// between shops without extending across their editable frontages.
function passage(b,block,lightBox,plant){
  for(const s of both){
    const x=57.5+s*5.5
    b.in(x,0,-30.8,s*Math.PI/2,()=>{
      b.box(0,2.1,0,20.72,4.2,.095,0x765844,S.woodDeck)
      for(let i=-5;i<=5;i++){
        b.box(1.86*i,2,.055,1.825,3.54,.056,0xe8cda3,S.door)
        if(i%2===0) lightBox(1.86*i,3.86,.078,1.8,.075,.09,warm)
      }
      b.box(0,.11,.07,20.74,.22,.11,steel)
      b.box(0,4,.32,20.74,.18,.72,bronze)
    })
    block(x-.06*s,-30.8,.13,20.74)
    for(const z of [-25.1,-36.5]) plant(57.5+s*4.3,z)
  }
  for(const s of both){
    b.box(57.5+s*3.86,5.51,-30.8,2.85,.68,21,ivory,S.stucco)
    lightBox(57.5+s*2.7,5.15,-30.8,.18,.05,20.95,warm)
  }
  for(let i=-3;i<=3;i++) b.box(57.5,5.52,-30.8+i*3.12,4.91,.65,.16,bronze)
}

// Inferred lounge kit. Adapt the original east gallery's reading lamps
// to the two existing seat groups there, inside each bench footprint.
function lounge(b,reading){
  b.box(0,.085,0,1.98,.17,.57,shadow)
  b.box(0,.253,0,2.19,.166,.74,0x917563,S.woodDeck)
  const width=reading?1.73:2.19
  // Continuous upholstery below the split cushions.
  b.box((width-2.19)/2,.375,.08,width-.02,.078,.56,0x79685d,S.stucco)
  for(const s of both){
    const x=-1.095+width*(.5+s*.25)
    b.box(x,.444,.08,width/2-.014,.06,.58,0xdac7ac,S.stucco)
    b.box(x,.658,-.29,width/2-.014,.644,.16,0x79685d,S.stucco)
    b.box(x,.72,-.175,width/2-.026,.452,.07,0xc0ad9b,S.stucco)
  }
  if(reading){
    b.box(.865,.419,0,.46,.166,.74,0x917563,S.woodDeck)
    b.cyl(.865,.52,0,.136,.146,.036,bronze,12)
    b.cyl(.865,.921,0,.021,.021,.77,bronze,8)
    const start=b.tex.length
    b.cyl(.865,1.436,0,.134,.207,.28,warm,16)
    b.lit.push([start,b.tex.length])
    b.cyl(.865,1.578,0,.135,.135,.017,bronze,16)
  }
}

export function minhoCourt(b,l,{obstruction,lightBox,plant}){
  const block=(...args)=>obstruction(l,...args)
  // Match the six roof lights flanking the drum. The side aisles frame the
  // two open doors, leaving lines of sight across the entire shopping floor.
  for(const x of [0,117.46]) b.in(x,0,-23.9,-Math.PI/2,()=>{
    for(const s of both){
      b.box(0,5.41,s*3.47,47,.88,2.05,ivory,S.stucco)
      b.box(0,4.99,s*2.43,47,.12,.08,bronze)
      lightBox(0,4.955,s*2.64,46.94,.035,.16,warm)
      inlay(b,0,s*2.4,47,.28,rose)
      for(let j=-22;j<=22;j++) inlay(b,j,s*2.08,.16,.16,shadow)
    }
    for(let j=-20;j<=20;j+=5){
      b.box(j,5.54,0,.24,.6,4.92,ivory,S.stucco)
      lightBox(j,5.218,0,.13,.055,4.85,warm)
    }
  })
  for(const k of both) for(let j=0;j<3;j++){
    const x=57.23+k*(23.38+j*10.04)
    lightBox(x,5.79,-15.46,8.88,.14,3.26,0x9eccdc)
    for(let i=-4;i<=4;i++) b.box(x+i*1.1,5.68,-15.46,.079,.13,3.3,steel)
    for(const s of both){
      b.box(x,5.72,-15.46+s*1.64,8.91,.28,.086,steel)
      b.box(x+s*4.44,5.72,-15.46,.093,.28,3.24,steel)
    }
  }
  for(const [x,z,len,half] of [[23,-16.2,37,3.26],[93.5,-16.2,38,3.26],[57.5,-46.5,106,4.15]]){
    for(const s of both){
      const side=z+s*half
      b.box(x,5.33,side,len,1.04,1.57,ivory,S.stucco)
      b.box(x,4.89,side-s*.8,len,.15,.084,bronze)
      lightBox(x,4.8,side,len,.035,.11,warm)
      inlay(b,x,side,len,.27,rose)
      for(let i=1;i<len;i++) inlay(b,x-len/2+i,side-s*.38,.17,.17,shadow)
    }
  }
  for(let i=0;i<18;i++) lightBox(6.5+i*6,5.8,-46.5,4.4,.12,.52,warm)
  for(const [x,z] of [[12,-16],[29,-16],[88,-16],[105,-16],[16,-46],[39,-46],[76,-46],[101,-46]]){
    plant(x,z)
    b.in(x+1.93,0,z,0,()=>lounge(b,x>57.53&&z===-16))
    block(x+1.93,z,2.19,.74)
  }
  // Pale piers with paired stainless bump rails at the mouth of the court.
  for(const s of both){
    const x=cx+s*10,z=-13.85
    b.box(x,2.92,z,.9,5.84,.9,ivory,S.stucco)
    b.box(x,5.63,z,1.08,.44,1.08,0xe3dccf,S.stucco)
    b.box(x,.13,z,.96,.26,.96,bronze)
    for(const y of [.34,.5]) b.box(x,y,z,1.035,.068,1.035,steel)
    block(x,z,1.035,1.035)
    // Glass wings along the seating side of the piers. Keep the centre
    // aisle and the long route across the front of the restaurants open.
    for(const direction of both){
      const length=3.15,u=x+direction*(.52+length/2)
      b.in(u,0,z,0,()=>{
        b.panel(0,.84,0,length,1.48,0xb6d5d9,clearPane)
        for(const y of [.09,1.58]) b.box(0,y,0,length,.067,.089,steel)
        for(const offset of [-.5,0,.5]) b.box(length*offset,.8,0,.055,1.6,.068,bronze)
        for(const y of [1.01,1.12]) b.box(0,y,0,length,.028,.03,ivory)
      })
      block(u,z,length,.09)
    }
  }
  drum(b,lightBox)
  dining(b,block)
  passage(b,block,lightBox,plant)
}
