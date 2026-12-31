// Inferred exterior adaptations of src/landmarks/schools.js. Each snapshot
// outline owns its walls and ground solids. Site +Z looks out of the entrance.
import earcut from 'earcut'
import {rect} from '../src/core/math.js'
import {Batch,tint} from '../src/render/geometry.js'
import {S} from '../src/render/surfaces.js'
import {both,stoneDoor,balusters} from '../src/scenery/architecture.js'
import {frontage,curtain,slidingDoors} from '../src/scenery/modernkit.js'
import {landmarkMesh,tiledHipRoof,finishPlain} from './masonry.mjs'

const pale=0xefece6,white=0xf9f6ec,alum=0xa4a4a1,slate=0x364956,oxide=0xb2342d,ash=0xb4a995

// Aluminium is the default for modernkit frames, trims and blade ends.
// The old Batch leaves box undersides and beam caps untagged.
class School extends Batch {
  constructor(floor,rings){
    super()
    this.floor=floor
    this.blocks=rings?[{rings}]:[]
  }
  box(x,y,z,w,h,d,c,tag=this.trim??S.rust){
    const first=this.tex.length
    super.box(x,y,z,w,h,d,c,tag)
    this.tex.fill(tag,first)
  }
  beam(a,b,w,d,c,tag=S.rust){
    const first=this.tex.length
    super.beam(a,b,w,d,c,tag)
    this.tex.fill(tag,first)
  }
  panel(x,y,z,w,h,c,tag=S.rust){
    super.panel(x,y,z,w,h,c,tag)
  }
  ground(u,v){
    const [x,y,z]=this.xyz(u,0,v)
    return this.floor(x,z)-y
  }
  solid(u,v,w,d){
    const [x,,z]=this.xyz(u,0,v)
    this.blocks.push({rings:[rect(x,z,w,d,Math.atan2(this.sn,this.cs))]})
  }
  // Seat every projecting solid separately, including deep portal cheeks.
  pier(u,v,w,d,top,c,tag=S.stone){
    let low=Infinity
    for(const s of both) for(const t of both)
      low=Math.min(low,this.ground(u+s*w/2,v+t*d/2)-.35)
    this.box(u,(top+low)/2,v,w,top-low,d,c,tag)
    this.solid(u,v,w,d)
  }
  threshold(u,v,w,d){
    let y=-Infinity
    for(let i=0;i<=Math.ceil(w);i++) for(const s of both)
      y=Math.max(y,this.ground(u+w*(i/Math.ceil(w)-.5),v+s*d/2)+.055)
    this.pier(u,v,w,d,y,ash)
    return y
  }
  doors(u,v,width,h,frame=alum){
    const y=this.threshold(u,v+.21,width+.12,.57)
    slidingDoors(this,u,y,v,width,h,frame,false)
  }
}

function kit({id,building:k,seed,x,z}){
  // Storey count, height, render, joinery, brise-soleil and roof colour.
  switch(id){
    case 'fujacal': return k===383776702?[1,3.825,white]:[1,2.98,pale]
    case 'andresoares': return k===560197455?[2,8.882,white]:k===1443040017?[1,9.78,pale]:[1,3.61,0x747c82]
    case 'sademiranda': return k===276002401?[3,14.75,0xe6dcc8,ash,false,0xba6b4d]:
      k===384335094?[2,12.294,0xe3dece,ash]:[1,5.278,0xe3dece,ash]
    case 'amarante':
      if(k===170673431) return [4,15.2,pale,0xdedfdc,true]
      if(k===1106660558) return [3,11.86,pale,0xcacbc8,true]
      if(k===170673334) return [1,11.8,0xb7bdbe]
      return [k===1378623739||k===1378623740?3:2,9.489,pale]
    case 'maria':
      if(k) return [4,14.843,pale,0xcacbc7,true,0xaa6950]
      return x+.78*z>776?[3,10.814,0x686b70,slate]:[3,9.66,0xe9e9e3]
    case 'sampaio': return k===159965008?[3,11.724,0xe9e5db,pale,true]:
      k===159966060?[1,10.579,pale,ash]:[2,8.092,pale]
    case 'maximinos': return k===276193039?[1,4.128,0xeee9dd,slate]:[2,8.512,0xeee9dd,slate]
    case 'domdiogo':
      if(seed||k===442753599) return [1,4.844,pale,slate]
      if(k===442753600) return [3,11.982,0xe1dfd0,slate]
      return [4,14.218,0xe8dbc4,0xb7af9b,false,0xba6145]
    case 'joao': return z< -1850&&x< -983?[4,15.872,0xe5e2d9,0x5a7078,true]:[2,8.092,0xc9cbc5,alum,true]
    case 'setejoao': return k===436604014?[2,8.092,0xd4a551,alum,true]:[4,15.872,0xe9e9e3,alum,true]
    case 'conservatorio':
      if(k===479536579) return [1,11.486,0xefe9dc,ash]
      return k===479539556||k===479539558?[1,4.202,0xe4e1d7,ash]:[2,8.092,0xe4e1d7,ash,false,0xad735e]
    default: throw Error('Unknown school '+id)
  }
}

// A fixed head line keeps neighbouring classroom bays level. Shorten or
// omit a low light where the hill crosses its sill.
function ribbon(b,d,h,levels,trim,shades,start=0){
  if(d<2.1) return
  const n=Math.max(1,Math.round(d/1.94)),span=(d-.62)/n
  const storey=(h-.28)/levels
  for(let j=start;j<levels;j++){
    const top=storey*(j+.81),sill=top-Math.min(2.27,storey*.53)
    let visible=false
    for(let i=0;i<n;i++){
      const u=(i+.5-n/2)*span
      const low=Math.max(sill,b.ground(u-span/2,.12)+.42,b.ground(u+span/2,.12)+.42)
      if(low>top-.71) continue
      visible=true
      const y=(low+top)/2
      b.panel(u,y,.043,span-.018,top-low+.14,slate)
      b.panel(u,y,.065,span-.116,top-low,tint(0x374f61,1.18-((i+3*j)%7)*.043),S.glass)
      b.panel(u,top-(top-low)*.29,.082,span-.093,.056,trim)
    }
    if(!visible) continue
    b.box(0,sill-.095,.086,d-.33,.14,.26,trim)
    if(shades){
      for(let m=0;m<3;m++) b.box(0,top-.155*m,.216,d-.25,.054,.394,trim)
      for(let i=1;i<n;i+=3) b.box((i-n/2)*span,top-.19,.207,.059,.67,.413,trim)
    }
  }
}

function liceuWindow(b,x,y,w=1.8,h=2.69){
  b.box(x,y,.069,w+.31,h+.32,.298,0xcac0ad,S.stone)
  b.panel(x,y,.226,w,h,pale,S.door)
  for(const s of both){
    b.panel(x+s*w/4,y,.248,w/2-.117,h-.121,0x405668,S.glass)
    b.panel(x+s*w/4,y+h*.234,.271,w/2-.09,.087,white,S.door)
    b.panel(x+s*w/4,y-h*.139,.277,.04,h*.675,pale,S.door)
  }
  b.box(x,y-h/2-.074,.116,w+.464,.183,.471,0xd8d1c5,S.stone)
}

function liceu(b,d,i,h,low){
  b.panel(0,(low+.76)/2,.025,d,.76-low,0x887d70,S.ashlar)
  for(const y of [.761,h-1.023]) b.box(0,y,.077,d,.263,.421,ash,S.stone)
  if(d<3.25) return
  const n=Math.round(d/4.036),span=d/n
  for(let j=0;j<n;j++){
    const u=(j+.5-n/2)*span
    if(i===1&&Math.abs(u-5.06)<6||i===11&&Math.abs(u+11.26)<6) continue
    if(j%6===0) b.box(u-.448*span,(low+h)/2,.143,.43,h-low,.5,0xc5b6a4,S.stone)
    for(let q=0;q<3;q++){
      const y=2.581+4.622*q
      if(y-1.67>Math.max(b.ground(u-1,.2),b.ground(u+1,.2))) liceuWindow(b,u,y,Math.min(1.81,span*.578))
    }
  }
}

function mirandaDoor(b,back){
  b.pier(0,.35,9.58,.81,16.56,0xd1c4b1)
  b.in(0,0,.8,0,()=>{
    const sill=b.threshold(0,.28,4.24,.8)
    b.trim=S.stone
    finishPlain(b,S.stone,()=>stoneDoor(b,0,sill,.081,3.669,4.244,ash))
    for(const s of both){
      b.pier(2.843*s,.706,.732,.744,4.87,ash,S.granite)
      b.pier(3.809*s,.36,.698,.491,15.56,ash,S.granite)
      b.box(3.81*s,15.52,.41,.964,.937,.55,ash,S.stone)
      b.box(2.84*s,4.52,.765,1.025,.491,.898,ash,S.stone)
      liceuWindow(b,s*1.058,11.156,1.616,2.977)
    }
    b.box(0,4.983,.719,7.371,.541,2.236,ash,S.granite)
    liceuWindow(b,0,6.967,3.244,3.052)
    finishPlain(b,S.stone,()=>balusters(b,0,5.247,1.605,6.576,1.047,0xcec4af,.412))
    b.trim=undefined
    b.box(0,13.711,.231,8.29,.477,.581,ash,S.stone)
    if(!back) return
    b.box(0,16.687,-1.621,6.475,6.014,4.741,0xebe4d4,S.stucco)
    b.box(0,19.747,-1.161,7.011,.249,5.847,ash,S.stone)
    // Model the dial, hour batons and hands in place of the clock atlas.
    for(const [z,r,c] of [[.85,1.672,slate],[.88,1.468,white]])
      b.disc(0,16.78,z,r,c,32,r,0,Math.PI*2,S.rust)
    for(let i=0;i<12;i++){
      const point=r=>[r*Math.sin(i*Math.PI/6),16.78+r*Math.cos(i*Math.PI/6),.908]
      b.beam(point(1.16),point(1.39),.08,.04,slate)
    }
    for(const end of [[-.67,17.14,.96],[.68,17.62,.96]]) b.beam([0,16.78,.96],end,.087,.055,slate)
  })
}

function fujacal(b,h){
  for(const s of both) tiledHipRoof(b,s*12.01,h+.102,-21.041,7.282,40.927,.752,0xc76950)
  tiledHipRoof(b,0,h+.126,-2.337,29.011,4.531,.487,0xbd634c)
  b.box(0,h+.34,-24.12,12.41,.84,34.424,0xa99484,S.stone)
  for(let i=0;i<3;i++){
    const v=-10.853-i*6.278
    b.box(0,h+.798,v,12.165,1.249,5.981,0x687a80,S.glass)
    tiledHipRoof(b,0,h+1.444,v,12.52,6.185,.481,0xd97556)
  }
  tiledHipRoof(b,0,h+.854,-33.665,12.392,15.752,.692,0xca6848)
  for(let i=0;i<2;i++) b.box(0,h+.062,-45.37-i*7.609,i?36.164:56.651,.144,i?6.827:7.921,0xb7b9b6)
  b.box(0,4.171,5.26,3.734,1.98,5.01,white,S.stucco)
  b.box(0,5.204,5.265,3.831,.096,5.124,pale)
  for(let j=0;j<6;j++) b.box(0,5.278,3.181+j*.727,3.071,.058,.669,0xb6c1be,S.glass)
  for(const s of both) b.pier(s*1.637,6.356,.46,2.833,3.44,white,S.stucco)
  b.pier(0,6.19,2.961,.44,3.21,0x99928a)
  b.doors(0,6.42,1.966,2.277,white)
  b.panel(0,2.827,6.45,2.027,.597,0x596366,S.glass)
  for(let i=0;i<3;i++) b.panel(0,2.613+i*.209,6.47,2.038,.041,white)
  // The palisade leaves the Rua do Fujacal gateway clear.
  for(const s of both) for(let j=0;j<7;j++){
    const u=s*(4.28+3.624*j),v=14.451,y=b.ground(u,v)
    b.pier(u,v,3.624,.32,y+.57,0xc3bdb3,S.granite)
    for(let i=0;i<13;i++) b.box(u+(i-6)*.278,y+1.164,v,.052,1.305,.047,white)
    for(const dy of [.768,1.586]) b.box(u,y+dy,v,3.624,.049,.063,white)
  }
}

function andre(b,h){
  curtain(b,0,-.56,.087,27.94,4.16,19,1,slate)
  for(const s of both){
    b.doors(s*5.459,.205,4.842,2.873,slate)
    b.pier(s*3.661,1.61,.59,3.129,3.82,white,S.stucco)
    for(let k=0;k<22;k++) b.box(s*(9.872+.189*k),h-2.1,.207,.063,4.2,.447,0xc7c8c0)
  }
  b.box(0,(h+3.49)/2,1.532,19.571,h-3.23,3.563,white,S.stucco)
  b.box(0,h+.144,1.536,19.798,.105,3.714,pale)
  b.pier(0,.321,6.961,.63,3.794,white,S.stucco)
  curtain(b,0,.515,.806,4.92,2.781,5,1,alum)
  for(let i=-2;i<=2;i++){
    const u=i*3.551
    b.face([u-1.131,h+.176,-17],[u-1.131,h+.844,-11.24],
      [u+1.131,h+.844,-11.24],[u+1.131,h+.176,-17],0x52667a,S.glass)
    b.box(u,h+.407,-11.264,2.226,.88,.089,slate)
    b.box(u,h+.076,-16.968,2.226,.21,.089,slate)
  }
  for(let j=-2;j<2;j++) b.box((j+.5)*4.081,h+.173,-2.267,3.806,.413,3.452,0x84959a,S.glass)
  for(const s of both) for(const v of [-16.81,-66.55]){
    const x=s*21.572
    for(const k of both){
      b.box(x+k*6.451,h+.788,v,.198,1.65,7.38,white,S.stucco)
      b.box(x,h+.788,v+k*3.59,12.994,1.65,.198,white,S.stucco)
      b.box(x+k*2.35,h+.64,v,3.84,1.33,2.5,alum)
      for(let j=-2;j<=2;j++) b.box(x+k*2.35,h+1.31,v+j*.42,3.4,.09,.19,slate)
    }
  }
}

function guitar(b){
  b.pier(0,0,1.396,1.058,.22,0x98938a)
  const outline=[[-.574,.109],[-.915,.634],[-.864,1.074],[-.487,1.434],[-.639,1.976],[-.212,2.517],
    [.487,2.433],[.851,2.113],[.842,1.798],[.73,1.348],[1.028,.727],[.766,.286],[.33,.012]]
  b.poly(outline.reverse(),0,.312,0x9f4b39,S.rust)
  b.disc(.185,1.441,.165,.335,0x2e2522,20,.329,0,Math.PI*2,S.rust)
  b.beam([-.091,.951,.215],[.967,4.625,.215],.381,.172,0x643333)
  b.beam([.968,4.552,.215],[1.263,5.096,.215],.544,.283,0x9f4b39)
  for(let i=0;i<6;i++) b.beam([-.421+i*.106,.661,.372],[.994+i*.04,4.995,.373],.017,.02,0xc0ad99)
  for(let i=0;i<8;i++) b.box(.239+i*.092,2.062+i*.317,.336,.483,.031,.087,alum)
}

function auditorium(b,h){
  // Raised hall with the source game's abstract ceramic frieze.
  b.box(0,h-2.91,6.343,17.116,5.822,8.62,0xeee9db,S.stucco)
  b.box(0,h-5.77,6.339,17.434,.361,8.774,pale,S.stone)
  for(const u of [-7.453,-2.481,2.481,7.453]) b.pier(u,10.05,.237,.527,h-5.72,0xbfbeb2)
  const colors=[0xc75b40,0x477999,0xd7b952,0x2b405b,0xcb7051,0x43898d,0xf6e1bb,0x714962]
  for(let j=0;j<13;j++) for(let i=0;i<43;i++){
    const x=(i-21)*.346,y=h-2.96+(j-6)*.319
    const n=(Math.floor(6+3*Math.sin(i/3)+2*Math.cos(j/2)+i/11)+Math.floor(Math.hypot(i-21,j-6)*.5))%8
    b.panel(x,y,10.672,.341,.315,colors[n],S.stone)
    if((j+2*i)%5===0) b.tri([x-.17,y-.157,10.68],[x+.17,y-.157,10.68],[x+.17,y+.157,10.68],colors[(n+3)%8],S.stone)
  }
  for(let j=0;j<4;j++){
    const u=-4.422+j*2.817,y=h-3.134+Math.cos(j*2.793)*.736
    finishPlain(b,S.rust,()=>b.ell(u,y,10.699,.387,.271,.075,0x262332,10,5))
    b.box(u+.336,y+.721,10.719,.094,1.417,.085,0x262332)
  }
}

// The downhill half of the glass wall starts on an ashlar plinth. Keep
// the transoms level across the step and end each upright at its own sill.
function mariaCurtain(b){
  const plinth=.28,span=20.217/14,storey=10.975/4,frame=0x899093
  b.pier(5.07,.12,10.14,.38,plinth,ash,S.ashlar)
  for(const s of both){
    const low=s<0?-.7:plinth
    b.box(s*5.07,(10.275+low)/2,.121,10.14,10.275-low,.23,frame)
  }
  for(let i=0;i<14;i++){
    const x=(i-6.5)*span,low=x<0?-.7:plinth
    for(let j=0;j<4;j++){
      const top=(j+1)*storey-.7,bottom=Math.max(low,top-storey)
      const shade=tint(0x516374,(i%7===1||i%8===2?.932:1.027)*(1-.17*(4-j)/4))
      b.panel(x,(top+bottom)/2,.252,span-.056,top-bottom-.052,shade,S.glass)
    }
    b.panel(x,storey*.579-.7,.272,span,.048,frame)
    if(i&&i%4===0) b.box(x-span/2,(10.275+low)/2,.256,.12,10.275-low,.197,frame)
  }
}

function entrance(b,site,h){
  switch(site.id){
    case 'fujacal': return fujacal(b,h)
    case 'andresoares':
      if(site.building===560197455) return andre(b,h)
      b.doors(0,.241,4.48,2.799)
      b.box(0,3.221,1.4,8.5,.268,3.014,alum)
      return
    case 'sademiranda': return mirandaDoor(b,false)
    case 'amarante':
      if(site.building===1106660558){
        // The tall gable and central stair lights face the western walk.
        const ridge=h+4.64
        for(const s of both){
          const z=s===1?.06:-38.36
          b.tri([-s*10.25,h,z],[s*10.25,h,z],[0,ridge,z],pale,S.stucco)
          b.beam([0,ridge,.16],[s*10.46,h,.16],.35,.4,pale,S.stone)
          const near=s===1?.26:-38.5,far=s===1?-38.5:.26
          b.face([0,ridge,near],[10.49*s,h,near],[10.49*s,h,far],[0,ridge,far],slate,S.rust)
        }
        curtain(b,0,-.31,.146,3.416,h-.32,2,3,pale)
        b.doors(0,.24,3.18,3.27,slate)
        return
      }
      curtain(b,0,-.3,.116,13.787,4.262,10,1,slate)
      b.doors(.432,.211,4.529,3.396)
      b.box(0,4.019,.872,16.076,.465,3.584,pale,S.stone)
      for(const s of both){
        b.pier(s*7.655,2.183,.365,.269,4,alum,S.rust)
        b.pier(s*6.267,1.082,.555,2.126,4,pale)
      }
      return
    case 'maria':
      // The ground drops by 1.5 m beneath the right-hand door in the
      // original. Keep this bay glazed and enter from the uphill pair.
      mariaCurtain(b)
      b.doors(-5.548,.36,4.41,3.051)
      for(const s of both){
        b.pier(s*10.55,1.383,.724,3.365,11.02,pale)
        for(const u of [2.611,8.263]) b.pier(u*s,1.448,.153,.253,10.75,alum,S.rust)
      }
      b.box(0,10.76,1.472,22.26,.431,3.858,pale,S.stone)
      b.box(0,3.796,1.393,22.228,.587,4.386,0xc1bfb5,S.stone)
      for(let j=0;j<14;j++) b.box(0,4.341+j*.431,1.724,20.803,.132,.793,0xb6b8b2)
      b.box(0,6.69,2.138,2.237,6.917,.26,0x345577)
      for(let j=0;j<5;j++) b.box(0,7.129+j*.196,2.309,1.612,.058,.103,white)
      return
    case 'sampaio':
      b.pier(-2.611,.196,3.63,.942,9,oxide,S.stucco)
      b.pier(-4.714,2.678,1.165,6.862,9,oxide,S.stucco)
      b.pier(-5.663,5.73,6.532,1.706,9,oxide,S.stucco)
      b.box(-1.781,9.028,3.199,15.131,.721,7.795,pale,S.stucco)
      b.box(-1.924,8.563,3.473,14.128,.195,6.833,0x912921,S.stucco)
      curtain(b,1.497,-.498,.276,5.823,8.87,4,2,alum)
      b.doors(1.503,.35,4.321,3.549,slate)
      return
    case 'maximinos':
      b.doors(0,.184,4.899,3.036,0x285459)
      b.box(0,3.42,.894,5.132,.193,2.526,0x64726c)
      return
    case 'domdiogo':
      b.doors(2.94,.219,3.812,2.508,slate)
      curtain(b,-2.14,.837,.195,6.331,1.534,5,1,slate)
      b.box(0,4.766,.985,13.17,.365,2.77,pale,S.stone)
      for(let k=0;k<4;k++) b.box(0,3.68+k*.204,2.26,12.18,.077,.089,slate)
      for(const s of both) b.pier(6.11*s,2.21,.23,.26,4.75,ash)
      return
    case 'joao':
      curtain(b,0,-.61,.326,10.42,10.248,7,3,slate,0x486878)
      b.box(0,4.474,1.368,11.4,.456,5.048,pale,S.stone)
      b.box(0,5.888,2.389,10.78,2.435,1.127,0x265077)
      for(const s of both){
        b.pier(s*4.68,3.481,.441,.422,4.46,slate)
        b.pier(s*4.95,.36,.577,.814,h,pale)
      }
      b.doors(0,.48,5.715,3.321)
      return
    case 'setejoao':
      for(let j=-10;j<=10;j++){
        const c=[0x3c809d,0xc35333,0xeaab3c,0x75a496,0x405e7a][(j+10)%5]
        if(Math.abs(j)>3) b.pier(j*3.012,.319,.386,1.029,h,c,S.rust)
        else b.box(j*3.012,(h+4)/2,.319,.386,h-4,1.029,c)
      }
      b.box(0,4.044,1.263,21.289,.544,4.147,pale,S.stone)
      b.box(0,6.089,.806,19.798,3.527,1.234,0x3e5576)
      b.doors(0,.32,5.626,3.421)
      for(const s of both) b.pier(s*9.739,2.881,.377,.411,4,alum)
      return
    case 'conservatorio':
      if(site.building===479536579) return auditorium(b,h)
      // The vestibule occupies only the open side of the sawtooth wing.
      b.pier(-3.45,-.03,8.8,.93,5.43,0x904635,S.stucco)
      b.box(-3.45,3.823,.714,10.1,.413,4.639,white,S.stone)
      curtain(b,-3.45,-.38,.532,8.5,4,6,1,alum)
      b.doors(-1.68,.64,2.38,3.07)
      for(const s of both) b.pier(-3.45+s*4.3,2.673,.268,.298,3.84,pale)
  }
}

function walkway(b,length,width,color){
  const n=Math.ceil(length/6.123),span=length/n
  const heights=Array.from({length:n+1},(_,j)=>{
    const v=j*span-length/2
    return Math.max(b.ground(0,v),...both.map(s=>b.ground(s*width/2,v)))+3.54
  })
  for(let j=0;j<=n;j++){
    const v=j*span-length/2,y=heights[j]
    const support=v+(j===0?.85:j===n?-.85:0)
    const top=y+(heights[j+Math.sign(support-v)]-y)*Math.abs(support-v)/span
    for(const s of both) b.pier(s*(width/2-.157),support,.135,.151,top,slate,S.rust)
    b.box(0,top-.136,support,width-.136,.143,.179,slate)
    if(j) b.beam([0,heights[j-1],v-span],[0,y,v],width,.181,color)
  }
}

function facade(b,site,d,i,h,low,levels,color,trim,shades){
  const k=site.building,front=site.front===i
  const red=k===159965008&&(i>10&&i<23||[30,32,37].includes(i))
  const salmon=k===383776702&&i>=3&&i<=14
  // Split the actual wall at the colour change. Offset strips leave
  // slivers of the pale wall visible at every turn of the auditorium.
  const start=k===479536579?4.3:low
  if(k===479536579) b.panel(0,(low+start)/2,0,d,start-low,0xb96745,S.stucco)
  b.panel(0,(h+start)/2,0,d,h-start,red?oxide:salmon?0xe29d83:color,S.stucco)
  b.box(0,h-.044,.009,d+.047,.206,.246,trim)
  if(k===276002401) return liceu(b,d,i,h,low)
  if(salmon||d<2.1) return
  if(k===383776702){
    if(d<9||i===2||i===15) return
    const n=i===21?4:i===1||i===16?5:1
    for(let j=0;j<n;j++){
      const u=d*((j+.5)/n-.5),w=i===21?5.942:n===5?6.116:4.624
      const y=b.ground(u,.31)+.77
      curtain(b,u,y,.11,w,2.77-y,5,1,white,0x829494)
      b.box(u,y-.081,.145,w+.228,.171,.365,white)
      b.box(u,2.89,.16,w+.27,.265,.393,white)
      if(i===21) b.box(u+.45,3.38,.928,w+2.356,.422,2.016,white,S.stone)
    }
    return
  }
  if(k===560197455){
    if(front||d<5) return
    const end=i===2||i===6
    b.panel(0,(low+3.926)/2,.018,d,3.926-low,i>=9?0x525b60:0x747c82)
    if(end){
      b.box(0,6.559,1.252,d-.183,4.879,2.719,white,S.stucco)
      curtain(b,0,4.522,2.642,d-1.347,3.512,12,1,alum,0x405e74)
      for(const v of [5.159,7.17]) b.box(0,v,2.692,d-1.302,.084,.096,alum)
      b.box(0,4.31,2.624,d-.97,.412,.311,white,S.stone)
    }else{
      const n=Math.floor(d/(i>=9?2.491:2.857))
      for(let j=0;j<n;j++){
        const u=d*((j+.5)/n-.5),width=i>=9?1.08:1.291
        b.panel(u,6.36,.039,width+.199,2.971,alum)
        b.panel(u,6.36,.063,width,2.792,slate,S.glass)
        for(const s of both) b.panel(u,6.36+s*.452,.08,width,.054,pale)
        b.box(u,4.929,.109,width+.211,.076,.248,alum)
      }
    }
    const n=Math.floor(d/(i>=9?5.125:5.86))
    for(let j=0;j<n;j++){
      const u=d*((j+.5)/n-.5),y=b.ground(u,.49)+.31
      if(y<3) curtain(b,u,y,.122,d/n-(i>=9?.168:1.973),Math.min(2.93,3.72-y),3,1,alum,slate)
    }
    return
  }
  if(k===1443040017){
    b.panel(0,(low+1.67)/2,.03,d,1.67-low,slate)
    curtain(b,0,6.854,.138,d-2.112,1.753,Math.round(d/2.09),1,alum,0x829fae)
    return
  }
  if(k===479536579){
    if(i===1||i===7) ribbon(b,d,4.15,1,slate,false)
    return
  }
  if(k===159965008){
    if(front) return
    for(const s of both) b.box(s*(d/2-.148),(low+h)/2,.128,.294,h-low,.333,pale,S.stone)
  }
  if(site.id==='maximinos'){
    b.panel(0,(low+.46)/2,.033,d,.46-low,0x6b7066,S.granite)
    const n=d>31?7:4,span=d/n
    for(let j=0;j<n;j++){
      const u=(j+.5-n/2)*span
      b.in(u,0,0,0,()=>ribbon(b,span-.202,h,levels,trim,false,front&&Math.abs(u)<4.4?1:0))
    }
    return
  }
  if(front&&k===473728998){
    for(const [u,w] of [[-36.286,11.132],[16.186,51.269]]) b.in(u,0,0,0,()=>ribbon(b,w,h,4,trim,true))
    return
  }
  if(front&&k===170673431){
    ribbon(b,d,h,levels,trim,true,1)
    for(const s of both) b.in(s*15.8,0,0,0,()=>ribbon(b,16,4.31,1,slate,false))
    return
  }
  if(front&&k===385467409){
    ribbon(b,d,h,levels,trim,true,1)
    for(const s of both) b.in(s*19,0,0,0,()=>ribbon(b,30,4.15,1,slate,false))
    return
  }
  if(front||k===473728998&&(i===6||i===4)) return
  ribbon(b,d,h,levels,trim,shades)
}

// The original horizontal helper faces downwards. Wind the triangulated
// slab upwards for the remake's roof lighting and overhead raycasts.
function slab(b,rings,y,color,underside=false){
  const coords=rings.flat(),holes=[]
  let offset=0
  for(const r of rings){
    if(offset) holes.push(offset)
    offset+=r.length/2
  }
  const faces=earcut(coords,holes)
  const p=i=>[coords[2*i],y,coords[2*i+1]]
  for(let i=0;i<faces.length;i+=3){
    const [a,c,d]=[p(faces[i]),p(faces[i+1]),p(faces[i+2])]
    if(underside) b.tri(a,c,d,color,S.stone)
    else b.tri(a,d,c,color,S.stone)
  }
}

// The anonymous infill across the covered walks is inferred to be roofing.
// Retain the mapped outline aloft and leave only its supports at grade.
function passage(b,rings,top,seed){
  slab(b,rings,top,pale)
  slab(b,rings,top-.24,0xcac8c0,true)
  frontage(b,rings,0,(d,i)=>{
    b.panel(0,top-.12,0,d,.24,alum)
    // At crossings, carry the roof from the sides clear of the lower walk.
    if(seed===3343076711||seed===1366529408){
      if(i===2||i===(seed===3343076711?1:0))
        for(const s of both) b.pier(s*d/4,0,.19,.19,top-.12,slate,S.rust)
      return
    }
    if(seed===713323665&&[4,10].includes(i)) return
    const spans=Math.ceil(d/7.8)
    const inset=seed===713323665&&(i===3||i===9)?.5:0
    for(let i=0;i<spans;i++)
      b.pier(d*((i+inset)/spans-.5),0,.19,.19,top-.12,slate,S.rust)
  })
}

export function schools(site,source,floor){
  const b=new School(floor,site.passage?undefined:source.rings)
  const [levels,height,color,trim=alum,shades=false,roof=0x959590]=kit(site)
  const base=floor(site.x,site.z)
  let low=base,high=base
  for(const ring of source.rings) for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const dx=ring[i]-ring[j],dz=ring[i+1]-ring[j+1]
    const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.6))
    for(let k=0;k<n;k++){
      const y=floor(ring[j]+k*dx/n,ring[j+1]+k*dz/n)
      low=Math.min(low,y)
      high=Math.max(high,y)
    }
  }
  if(site.passage){
    passage(b,source.rings,high+4.4,site.seed)
    return landmarkMesh(b,b.blocks)
  }
  // With the three-metre survey grid an uphill wing can lose an entire
  // storey. Keep at least one full room below the coping.
  const h=Math.max(height,high-base+2.9)
  slab(b,source.rings,base+h,roof)
  frontage(b,source.rings,base,(d,i)=>facade(b,site,d,i,h,low-base-.48,levels,color,trim,shades))
  if(site.front!==undefined) b.in(site.x,base,site.z,site.angle,()=>entrance(b,site,h))
  if(site.court){
    const [x,z,a]=site.court
    b.in(x,floor(x,z),z,a,()=>mirandaDoor(b,true))
  }
  if(site.guitar){
    const [x,z,a]=site.guitar
    b.in(x,floor(x,z),z,a,()=>guitar(b))
  }
  for(const [x,z,a,w,d,rise] of site.roofs??[])
    b.in(x,base+h,z,a,()=>tiledHipRoof(b,0,.08,0,w,d,rise,0xb26048))
  for(const [x,z,a,d,w] of site.covers??[])
    b.in(x,0,z,a,()=>walkway(b,d,w,site.id==='maximinos'?0x405546:alum))
  return landmarkMesh(b,b.blocks)
}
