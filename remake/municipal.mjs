import {masonry} from './masonry.mjs'
// Paços do Concelho and Fonte do Pelicano, adapted from the original
// landmarks/civic.js and landmarks/squares.js. See world/municipal.md.
import {Batch,tint} from '../src/render/geometry.js'
import {both,hipRoof,iron} from '../src/scenery/architecture.js'
import {carvedHead,statue} from './sculpture.mjs'
import {TAU} from '../src/core/math.js'
import earcut from 'earcut'

const granite=0xb3a99b,edge=0xd0c3b0,shadow=0x776d62,wood=0xf5f3e9
const half=19.22,depth=16.49
const sill=.3735,sillWidth=2.63,outerBay=5.37
const plinth=.149,stepHalf=2.4815,threshold=.978

function packet(b,blocks){
  return {masonry:masonry(b,[granite,edge,wet,carving]),positions:b.p,colors:b.c.map(v=>v*.72),indices:b.index,blocks}
}

function footprint(b,points){
  const ring=[]
  for(const [u,v] of points){
    const [x,,z]=b.xyz(u,0,v)
    ring.push(x,z)
  }
  return {rings:[ring]}
}

// Flat paint and thin ironwork occupy just one strip of the front face.
// Reserve the full extruded arches for the projecting stone mouldings.
function band(b,x,y,z,rx,ry,width,c,arc=Math.PI){
  let prev
  for(let i=0;i<=10;i++){
    const a=arc*i/10,cs=Math.cos(a),sn=Math.sin(a)
    const p=[x+rx*cs,y+ry*sn,z],q=[x+(rx+width)*cs,y+(ry+width)*sn,z]
    if(prev) b.face(prev[0],prev[1],q,p,c)
    prev=[p,q]
  }
}

// Shallow segmental heads. With no window atlas the paint, reveal, glass,
// opening lights and iron grilles need their own colours and depth.
function sash(b,x,y,w,h,{bars=false,arch=.23,glass=0x374852}={}){
  const r=w/2,top=y+h-arch
  for(const s of both){
    b.box(x+s*(r+.135),y+(h-arch)/2,.083,.29,h-arch+.1,.22,granite)
    b.panel(x+s*(r-.045),y+(h-arch)/2,.148,.09,h-arch,wood)
  }
  b.panel(x,top-(h-arch)/2,.125,w,h-arch,glass)
  if(arch){
    b.disc(x,top,.125,r,glass,10,arch,0,Math.PI)
    b.arc(x,top,.107,r,.28,.18,granite,8,arch)
    band(b,x,top,.162,r-.09,arch-.09,.09,wood)
  }else{
    b.box(x,top+.137,.1,w+.54,.284,.2,granite)
    b.panel(x,top-.045,.164,w,.09,wood)
  }
  b.panel(x,y+h/2,.161,.119,h,wood)
  b.panel(x,y+.045,.166,w,.09,wood)
  b.panel(x,y+h*.706,.168,w,.093,wood)
  if(h>2.4) for(const t of [.22,.45]) b.panel(x,y+h*t,.164,w,.041,wood)
  if(bars){
    for(let i=-4.5;i<5;i++){
      const height=h-arch+arch*Math.sqrt(1-(i/5.6)**2)
      b.box(x+i*r/5.6,y+height/2,.212,.025,height,.029,iron)
    }
    for(const dy of [.13,h-.36]) b.box(x,y+dy,.21,w,.035,.038,iron)
  }
}

function lowerWindow(b,x){
  b.disc(x,2.526,.016,1.254,granite,12,.824,0,Math.PI)
  sash(b,x,.81,1.76,2.01,{bars:true,glass:Math.abs(x)>8?0x808d91:0x435261})
  b.box(x,.65,.133,2.34,.26,.34,granite)
  b.moulding(x,.797,.16,sillWidth,.127,2*(sill-.16),edge,.035)
  b.arc(x,2.91,.132,1.24,.154,.292,granite,9,.34)
  band(b,x,3.027,.284,1.316,.336,.064,edge)
  for(const s of both) b.box(x+s*1.229,2.971,.154,.362,.14,.322,granite)
}

function balcony(b,x,y,w){
  b.box(x,y-.125,.343,w+.174,.224,.864,shadow)
  b.moulding(x,y-.034,.352,w+.204,.113,.904,edge,.033)
  for(const h of [.09,.27,.898,1.046]) b.box(x,y+h,.735,w,.037,.045,iron)
  for(const s of both){
    for(const h of [.09,1.046]) b.box(x+s*w/2,y+h,.443,.037,.04,.61,iron)
    for(const v of [.207,.45,.734]) b.box(x+s*w/2,y+.531,v,.046,1.055,.046,iron)
  }
  for(let i=-4;i<=4;i++) b.box(x+i*w/9,y+.537,.732,.028,1.016,.031,iron)
  for(let i=-3;i<=3;i+=2) band(b,x+i*w/9,y+.583,.741,w/13,.261,.024,iron,TAU)
}

function balconyWindow(b,x,glass){
  b.disc(x,8.825,.016,1.258,granite,12,.804,0,Math.PI)
  sash(b,x,5.674,1.795,3.424,{glass})
  // Pointed mitre above a double bowed cornice. The pendant below the
  // balcony slab is visible in the gap above each lower window.
  const y=9.145
  b.arc(x,y,.119,1.253,.183,.296,granite,10,.426)
  band(b,x,y+.119,.279,1.333,.44,.071,edge)
  b.in(x,0,0,0,()=>{
    b.poly([[-.83,9.52],[-.65,9.972],[-.28,10.223],[0,10.54],
      [.28,10.223],[.65,9.972],[.83,9.52],[0,9.226]].reverse(),.226,.184,granite)
    for(const s of both){
      b.tube([[0,10.507,.334],[s*.264,10.22,.334],[s*.557,10.025,.334],
        [s*.722,9.759,.334],[s*.737,9.482,.334]],.072,edge,5)
      b.box(s*1.112,8.802,.17,.265,.255,.273,edge)
    }
    b.ell(0,9.783,.322,.389,.262,.111,edge,8,4)
    b.poly([[-1.056,5.574],[-.92,5.026],[-.562,5.026],[-.38,4.695],
      [0,4.535],[.38,4.695],[.562,5.026],[.92,5.026],[1.056,5.574]],.11,.39,granite)
    b.arc(0,5.451,.317,.366,.099,.102,edge,10,.283,Math.PI,TAU)
    b.ell(0,4.867,.322,.223,.238,.144,edge,8,4)
  })
  balcony(b,x,5.674,2.426)
}

function pilaster(b,x){
  b.box(x,5.168,.064,1.114,13.114,.213,granite)
  for(const [y,w,h,d,c] of [[.159,1.412,.538,.414,shadow],[.487,1.285,.148,.344,edge],
    [10.809,1.22,.144,.291,shadow],[11.204,1.42,.206,.36,edge],[11.502,1.54,.252,.403,granite]]){
    b.moulding(x,y,.07,w,h,d,c,.032)
  }
  for(let i=1;i<15;i++) b.panel(x,.55+i*.698,.177,1.095,.019,shadow)
  for(let i=-2;i<=2;i++) b.ell(x+i*.203,10.995,.187,.074,.137,.071,edge,6,3)
}

// Short, double-curved window between the two main floors at the back.
function landingWindow(b,x){
  b.box(x,4.118,.064,1.976,1.487,.195,granite)
  b.poly([[x-.896,3.407],[x,3.083],[x+.896,3.407]],.091,.139,granite)
  for(const s of both){
    const u=x+s*.362
    b.disc(u,4.806,.162,.503,granite,8,.411,0,Math.PI)
    b.disc(u,4.774,.177,.344,wood,8,.256,0,Math.PI)
    b.panel(u,4.165,.178,.688,1.246,wood)
    b.panel(u,4.11,.184,.539,.972,0xb7b9b3)
    b.panel(u,4.318,.193,.54,.055,wood)
    b.disc(u,4.785,.185,.217,shadow,8,.153,0,Math.PI)
  }
}

function sideAndRearWalls(b){
  for(const s of both) b.in(s*half,0,-depth/2,-s*Math.PI/2,()=>{
    // Both flanks have four bays. Upstairs the opening is square-headed
    // and only the hood over it is curved.
    for(const x of [-outerBay,-1.79,1.79,outerBay]){
      lowerWindow(b,x)
      sash(b,x,6.11,1.623,3.134,{arch:0})
      b.box(x,5.984,.119,2.233,.197,.395,granite)
      b.poly([[x-.35,5.934],[x,5.505],[x+.35,5.934]],.095,.184,edge)
      b.arc(x,9.269,.093,1.158,.187,.345,granite,12,.357)
    }
    for(const end of both) b.box(end*7.665,5.137,.042,1.112,13.773,.164,granite)
  })
  b.in(0,0,-depth,Math.PI,()=>{
    // The ground falls away at Rua Dom Frei Caetano Brandão, exposing
    // the basement. The central pair of lights spans the stair landing.
    b.box(0,3.175,.107,36.1,.036,.046,shadow)
    for(const s of both){
      for(const x of [6.36,18.547]) pilaster(b,s*x)
      for(const u of [3.069,9.477,15.578]){
        const x=s*u
        // The two northern reveals are pale, the other four dark green.
        b.box(x,-.628,.147,1.94,2.394,.162,granite)
        b.panel(x,-.708,.236,1.537,2.194,x<-6?0xa9a092:0x243b39)
        b.moulding(x,.462,.183,2.069,.126,.217,edge)
        sash(b,x,1.046,1.645,1.68,{arch:0,bars:u===9.477})
        b.box(x,.965,.126,2.249,.188,.289,shadow)
        if(u<6){
          sash(b,x,4.04,2.364,5.27)
          b.moulding(x,3.924,.133,2.97,.242,.421,edge)
        }else{
          landingWindow(b,x)
          sash(b,x,5.674,1.801,3.498)
          balcony(b,x,5.674,2.201)
        }
        b.arc(x,9.356,.126,u<6?1.57:1.26,.196,.352,granite,12,.32)
      }
      // Two wall-mounted condensers flank the last southern window.
      const u=15.578+s*1.548
      b.box(u,4.034,.221,.885,.724,.421,0xe5e2d9)
      b.disc(u,4.034,.441,.288,shadow,12)
      for(let j=-2;j<=2;j++) b.panel(u,4.034+j*.102,.447,.586,.023,wood)
      b.box(u,3.635,.226,.92,.069,.471,shadow)
    }
  })
}

function portal(b){
  // The door stays shut. The stonework over it holds a statue, not a
  // ninth balcony. No inscription is resolved in the street references.
  const green=0x16483f
  b.box(0,.01,threshold/2,stepHalf*2,.23,threshold,shadow)
  b.box(0,1.956,.109,4.257,3.808,.343,granite)
  b.disc(0,3.636,.238,2.293,granite,16,1.071,0,Math.PI)
  b.box(0,1.959,.323,2.444,3.67,.124,green)
  b.disc(0,3.782,.385,1.222,green,16,.314,0,Math.PI)
  b.box(0,2.087,.403,.052,3.907,.036,0x0b2828)
  for(const s of both){
    for(let i=0;i<5;i++){
      const y=.506+i*.729
      b.moulding(s*.611,y,.405,1.046,.58,.087,tint(green,1.26),.035)
      b.panel(s*.611,y,.451,.907,.441,tint(green,.79))
      b.moulding(s*.611,y,.456,.804,.336,.037,green)
    }
    b.ell(s*.121,1.426,.494,.051,.056,.058,0xcead65,7,4)
    b.box(s*1.382,1.931,.347,.315,3.668,.371,edge)
    b.box(s*1.878,.264,.478,1.131,.586,.834,granite)
    // Paired oblique volutes curve out at the shoulders of the portal.
    b.in(s*1.735,0,.446,-s*.275,()=>{
      const outline=[[0,.471],[-.093,1.416],[.061,2.683],[.051,3.842],[.421,4.018],
        [.773,3.628],[.681,3.01],[.279,1.558],[.379,.471]]
      b.poly(outline.map(([x,y])=>[s*x,y]),0,.354,granite)
      b.tube([[s*.304,.546,.194],[s*.166,1.295,.194],[s*.285,2.136,.194],
        [s*.635,3.196,.194],[s*.607,3.541,.194]],.082,edge,6)
      b.arc(s*.249,3.503,.259,.238,.138,.17,edge,13,.288,0,TAU)
      b.ell(s*.249,3.503,.246,.156,.186,.121,shadow,8,4)
      b.ell(s*.255,.601,.226,.221,.161,.156,edge,8,4)
    })
  }
  b.arc(0,3.787,.471,1.207,.193,.275,edge,16,.318)
  for(let i=0;i<3;i++){
    const r=2.143+i*.109,y=3.967+i*.221
    b.arc(0,y,.367+i*.085,r,.156,.574,granite,16,.491)
    b.arc(0,y+.116,.563+i*.085,r+.069,.063,.323,edge,16,.466)
  }
  b.box(0,5.524,.272,3.004,1.52,.651,granite)
  b.moulding(0,6.077,.495,3.217,.244,.922,edge,.063)
  b.box(0,7.236,.059,1.614,2.12,.346,shadow)
  b.disc(0,8.281,.236,.834,shadow)
  for(let i=0;i<=10;i++){
    const a=i*Math.PI/10
    b.beam([0,8.182,.251],[.793*Math.cos(a),8.281+.797*Math.sin(a),.258],.049,.057,granite)
  }
  for(const s of both){
    b.box(s*1.021,7.236,.36,.446,2.197,.56,granite)
    b.moulding(s*1.018,8.243,.411,.649,.23,.7,edge)
    b.tube([[s*1.907,4.842,.493],[s*1.31,5.631,.504],[s*1.119,6.23,.511],
      [s*1.226,7.562,.512],[s*1.661,7.964,.52]],.184,granite,8)
    b.arc(s*1.552,8.03,.507,.178,.117,.244,edge,12,.177,0,TAU)
    b.ell(s*1.831,5.01,.621,.355,.343,.315,edge,8,5)
  }
  b.arc(0,8.277,.396,.806,.405,.641,granite,17)
  b.arc(0,8.277,.682,.791,.112,.166,edge,17)
  b.cyl(0,6.333,.556,.381,.443,.277,granite,10)
  statue(b,0,6.461,.56,1.036,0xddd2bf,{detail:'parapet',pose:'gathered',turn:-.17})
  b.box(0,10.369,.091,1.586,2.526,.546,granite)
  for(let j=0;j<4;j++) b.arc(0,10.163+j*.386,.357,.817+j*.16,.149,.38,
    j%2?granite:edge,12,.343,Math.PI,TAU)
  b.ell(0,9.925,.582,.321,.301,.13,granite,9,5)

  // Raised centre of the cornice and unlettered cartouche.
  const curve=[[0,15.123],[.91,14.818],[1.609,14.354],[1.955,13.736],
    [2.216,13.039],[2.718,12.611],[3.557,12.457]]
  const crest=[...curve.slice(1).reverse().map(([x,y])=>[-x,y]),...curve]
  const underside=[[-3.557,11.34],[-2.85,11.193],[-2.044,11.127],[-1.42,11.312],
    [-1.077,11.157],[-.745,10.876],[0,10.69],[.745,10.876],[1.077,11.157],
    [1.42,11.312],[2.044,11.127],[2.85,11.193],[3.557,11.34]]
  b.poly([...underside,...crest.reverse()],-.048,1.24,granite)
  b.tube(underside.map(([u,h])=>[u,h,.596]),.102,edge,7)
  for(const s of both){
    for(const [dy,r,c] of [[-.262,.115,edge],[0,.168,shadow]])
      b.tube(curve.map(([x,y])=>[s*x,y+dy,.612]),r,c,7)
    b.tube([[0,11.321,.665],[s*.739,11.721,.665],[s*1.05,12.552,.665],
      [s*1.165,13.686,.665],[s*.919,13.852,.665]],.122,edge,7)
    b.arc(s*.911,13.668,.697,.154,.105,.172,edge,10,.175,0,TAU)
  }
  b.poly([[-.819,13.807],[-.676,12.406],[0,11.772],[.676,12.406],[.819,13.807],
    [0,14.081]],.645,.202,edge)
  b.ell(0,14.609,.631,.249,.193,.111,edge,8,4)
}

export function municipal({x,z,angle},y){
  const b=new Batch(),blocks=[]
  b.in(x,y,z,angle,()=>{
    // The local origin is the centre of the east wall. Tie collision to
    // the granite base, including the projecting closed entrance.
    const w=2*half,d=depth,v=-d/2
    b.box(0,4.923,v,w,14.774,d,0xfefdfa)
    b.box(0,-.988,v,w+2*plinth,2.796,d+2*plinth,granite)
    const end=half+plinth,side=half+sill,extent=outerBay+sillWidth/2
    const near=v+extent,far=v-extent
    blocks.push(footprint(b,[[-end,-d-plinth],[end,-d-plinth],[end,far],[side,far],
      [side,near],[end,near],[end,sill],[stepHalf,sill],[stepHalf,threshold],
      [-stepHalf,threshold],[-stepHalf,sill],[-end,sill],[-end,near],[-side,near],
      [-side,far],[-end,far]]))
    for(const [height,width,h,c] of [[5.478,.221,.296,granite],[11.764,.341,.843,granite],
      [12.156,.473,.187,edge],[12.318,.684,.165,shadow]]){
      b.box(0,height,v,w+width,h,d+width,c)
    }
    hipRoof(b,0,12.462,v,w+1.084,d+1.027,3.451,0xc96a46)
    for(const s of both){
      for(const u of [6.36,18.547]){
        pilaster(b,s*u)
        b.cyl(s*(u-.686),6.198,.193,.054,.054,12.327,iron,8)
      }
      for(const u of [3.802,8.733,12.37,16.007]){
        lowerWindow(b,s*u)
        balconyWindow(b,s*u,u===12.37||s<0&&u===8.733?0x42545d:0x9ca6a6)
      }
      b.cyl(s*6.367,14.352,-.297,.024,.044,4.247,iron,8)
    }
    b.cyl(0,17.532,0,.027,.049,5.168,iron,8)
    sideAndRearWalls(b)
    portal(b)
  })
  return packet(b,blocks)
}

const water=0x77aeae,wet=0x847968,carving=0xa79c87
const axis=-.189,spacing=4.63

// Fit four equal circular projections to the packed basin outline. Solve
// the arc intersections again after every inset to keep the rolled lip
// the same thickness in the concave corners as along the main curve.
function lobes(inset){
  const R=4.54-inset,r=1.38-inset
  const start=Math.acos((R*R+spacing*spacing-r*r)/(2*R*spacing))
  const end=Math.atan2(R*Math.sin(start),R*Math.cos(start)-spacing)
  const ring=[]
  for(let i=0;i<4;i++){
    const a=axis+i*TAU/4
    for(let j=0;j<16;j++){
      const t=a+end*(j/8-1)
      ring.push([spacing*Math.cos(a)+r*Math.cos(t),spacing*Math.sin(a)+r*Math.sin(t)])
    }
    for(let j=0;j<10;j++){
      const t=a+start+(Math.PI/2-2*start)*j/10
      ring.push([R*Math.cos(t),R*Math.sin(t)])
    }
  }
  return ring
}

function basin(b){
  // Two round steps below the lobed basin. The outer step also supplies
  // the solid collider. The water and the wall share their inside edge.
  const radius=7.21,n=80
  b.cyl(0,-.078,0,radius,radius,.398,granite,n)
  b.cyl(0,.176,0,6.879,6.879,.132,edge,n)
  const step=Array.from({length:n},(_,i)=>[radius*Math.cos(i*TAU/n),radius*Math.sin(i*TAU/n)])
  for(let i=0;i<n;i+=2){
    const a=i*TAU/n
    b.beam([4.488*Math.cos(a),.242,4.488*Math.sin(a)],
      [6.857*Math.cos(a),.242,6.857*Math.sin(a)],.013,.009,granite)
  }
  let prev
  for(const [y,inset,c] of [[.23,.035,shadow],[.352,.035,granite],[.372,.144,edge],
    [.581,.144,wet],[.656,.046,granite],[.749,0,granite],[.873,.042,edge],
    [.91,.131,edge],[.91,.427,granite],[.734,.427,wet]]){
    const row=lobes(inset).map(([x,z])=>[x,y,z])
    if(prev) for(let j=0;j<row.length;j++){
      const k=(j+1)%row.length
      b.face(prev[j],row[j],row[k],prev[k],c)
    }
    prev=row
  }
  const triangles=earcut(prev.flatMap(([x,,z])=>[x,z]))
  for(let i=0;i<triangles.length;i+=3)
    b.tri(prev[triangles[i]],prev[triangles[i+2]],prev[triangles[i+1]],water)
  return footprint(b,step)
}

function pelican(b,x,y,z,size){
  // Folded, scalloped wings, a bowed neck and a long downward bill.
  b.in(x,y,z,0,()=>{
    const at=(u,v,d)=>[u*size,v*size,d*size]
    b.ell(0,.345*size,0,.273*size,.384*size,.31*size,carving,9,6)
    for(const s of both) for(let j=0;j<3;j++){
      b.tube([at(s*.164,.59,.133),at(s*(.261+.017*j),.468,.051-j*.102),
        at(s*(.255-.04*j),.209,-.092-j*.104),at(s*.163,.029,-.374-j*.052)],
        [.079,.112,.088,.038].map(v=>v*size),j%2?granite:carving,6)
    }
    b.tube([at(0,.447,.105),at(0,.738,.094),at(0,.824,.209),at(0,.754,.352)],
      [.183,.124,.114,.115].map(v=>v*size),carving,8)
    b.ell(0,.773*size,.317*size,.13*size,.137*size,.164*size,granite,8,4)
    b.tube([at(0,.747,.401),at(0,.619,.462),at(0,.363,.331)],
      [.081,.054,.017].map(v=>v*size),edge,6)
  })
}

function putto(b,withBird){
  b.ell(0,.153,0,.161,.216,.144,carving,8,5)
  carvedHead(b,0,.437,.056,1.116,granite)
  for(let i=0;i<8;i++){
    const a=TAU*(i+.5)/8
    b.ell(.091*Math.cos(a),.536,.059+.092*Math.sin(a),.047,.048,.045,carving,5,3)
  }
  for(const s of both){
    b.tube([[s*.107,.009,0],[s*.243,-.064,.197],[s*.224,-.281,.21]],.061,carving,6)
    b.tube([[s*.129,.297,.013],[s*.21,.156,.174],[s*.058,.21,.25]],.053,granite,6)
  }
  if(withBird) pelican(b,0,-.072,.232,.573)
}

function centralBowl(b){
  b.lathe(0,.718,0,[[0,.621],[.112,.698],[.19,.695],[.298,.512],
    [.371,.561],[.673,.471],[.782,.594],[.859,.601]],granite,24)
  // Fluted flower-shaped cup rising above the four smaller basins.
  let prev
  for(const [h,r,c] of [[1.544,.551,wet],[1.738,.925,granite],[1.856,1.083,wet],
    [2.16,1.332,carving],[2.242,1.497,granite],[2.341,1.487,edge],
    [2.344,1.318,granite],[2.284,1.312,wet]]){
    const row=Array.from({length:48},(_,i)=>{
      const a=i*TAU/48,d=r*(1+.045*Math.cos(8*a))
      return [d*Math.cos(a),h,d*Math.sin(a)]
    })
    if(prev) for(let i=0;i<row.length;i++){
      const j=(i+1)%row.length
      b.face(prev[i],row[i],row[j],prev[j],c)
    }
    prev=row
  }
  b.cyl(0,2.284,0,1.395,1.395,.031,water,32)
  b.lathe(0,2.289,0,[[0,.753],[.16,.831],[.54,.479],[.716,.421],[.805,.257]],wet,12)
  for(let i=0;i<3;i++) b.in(0,0,0,i*TAU/3,()=>{
    b.poly([[-.391,2.915],[-.335,2.503],[0,2.344],[.335,2.503],[.391,2.915],
      [0,2.848]],.712,.145,granite)
    for(const s of both) b.arc(s*.436,2.675,.717,.102,.069,.113,granite,9,.168,0,TAU)
    b.in(0,2.645,-.774,Math.PI,()=>{
      putto(b,false)
      b.tube([[.07,.23,.22],[.207,.169,.232],[.275,.037,.119],[.358,-.037,.044]],
        [.079,.072,.054,.021],edge,6)
    })
  })
  b.ell(0,3.319,0,.347,.345,.347,shadow,12,6)
  for(let i=0;i<3;i++) b.in(0,3.319,0,i*Math.PI/3,()=>
    b.arc(0,0,0,.344,.046,.069,carving,16,.344,0,TAU))
  b.cyl(0,3.303,0,.391,.391,.056,granite,16)
  b.cyl(0,3.619,0,.401,.296,.107,carving,16)
  b.in(0,3.608,0,-.607,()=>{
    pelican(b,0,0,0,1.14)
    for(const s of [-1,0,1]) b.ell(.153*s,.162,.369-.052*Math.abs(s),.078,.123,.093,granite,7,4)
  })
}

export function municipalFountain({x,z,angle},y){
  const b=new Batch(),blocks=[]
  b.in(x,y,z,angle,()=>{
    blocks.push(basin(b))
    centralBowl(b)
    for(let i=0;i<4;i++) b.in(0,0,0,axis+Math.PI/2+i*TAU/4,()=>{
      const d=spacing-.244
      b.lathe(0,.719,-d,[[0,.6],[.103,.793],[.246,.886],[.295,.977],[.38,.994]],granite,16)
      b.cyl(0,1.104,-d,.831,.868,.021,water,16)
      b.lathe(0,1.1,-d,[[0,.266],[.074,.34],[.176,.168],[.231,.152],[.29,.223]],wet,10)
      b.ell(0,1.693,-d,.381,.376,.381,carving,10,6)
      const withBird=i%2===1
      b.in(0,2.017,-d,0,()=>{
        putto(b,withBird)
        // Drapery falls over the outer face of each globe.
        for(const s of both) for(let j=0;j<3;j++){
          const x=s*(.057+j*.069)
          b.tube([[x,.226,-.093],[x,.063,-.153],[1.33*x,-.094,-.264+.049*j],
            [1.48*x,-.253+.049*j,-.369+.058*j]],[.053,.074,.061,.029],carving,5)
        }
      })
      // Short inward spouts as static geometry, with no simulation state.
      const from=withBird?.42:.184,height=withBird?2.16:2.386
      const arc=Array.from({length:13},(_,j)=>{
        const t=j/12
        return [0,height*(1-t)+2.286*t+.383*4*t*(1-t),-d+from+t*(d-from-1.1)]
      })
      b.tube(arc,.014,0xb7dcda,5)
    })
  })
  return packet(b,blocks)
}
