// Rua Irmãos de Sousa / Rua Irmãos Sousa, from Praça Paulo Vidal to
// Avenida Robert Smith and the eastern arm behind the Cegid building.
import {palmTree} from '../landmarks/roundabouts.js';
import {boughs,broadleaf,stem} from '../scenery/foliage.js';
import {avenueFork} from './irmaosFork.js';
import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {tint} from '../render/geometry.js';
import {frame,hash,mix,clamp} from '../core/math.js';
import {building,curtain,slidingDoors,roofServices,railing,streetLight,modernLamp as lamppost} from '../scenery/modernkit.js';
import {installBlock,photoWindow,shopBay,apartmentDoor,snow,ivory,brick,concrete,quartz,anthracite,aluminium,dark,rail,sand} from '../scenery/blocks.js';
import {orangeTree,bench,planter,bollard} from '../scenery/props.js';
import {trace,stencil,parallelLines,roadPoint} from '../scenery/roadpaint.js';
import {walls,squarePalm,squareBins,squareSign} from '../world/sites/irmaos.js';
import {setupFranciscoMendes,irmaosSouthRoofCrown} from './franciscoMendes.js';

const both=[-1,1],wine=0xa74d51,teal=0x187577,redBrick=0xc27a62,ochre=0xd6ac7d,
  china=0xdee0e1,rose=0xd19c89,limestone=0xd1beb1,pink=0xdba893,
  clay=0xba745e,cavity=0x404550,dove=0xcdc6ba,blue=0x205486;

function piazza(b,w,h,d,L,i,X,Z,A){
  // The courtyard arcade and a shop at the return to Praça Paulo Vidal.
  if(d>=2)return;
  if(i===4){
    const y=w.floor(X,Z,null)-h.ground;
    shopBay(b,3.8,y+.224,.141,7.15,3.393,d,{name:'Christina Moita',base:0x573b40,accent:0xb8897a,font:2,tex:S.gallery});
    shopBay(b,17.114,y+.199,.141,8.084,3.39,d,{name:'Hi Fi  ·  Informática',base:0x2d4556,accent:0x36b1bf});
  }
  if(i===1||i===5){
    const n=Math.floor(L/6.81);
    for(let k=0;k<n;k++){
      const u=L*((k+.5)/n-.5);
      if(Math.abs(Z+u*Math.sin(A)-581.48)<2.06)continue;
      b.box(u,1.427,.105,.269,4.291,.328,quartz,S.stone);
    }
  }
  if(d===0&&i===3){
    b.box(.072,3.171,.184,L-.12,.27,.374,limestone);
    words(b,.088,2.656,.297,6.136,.334,'PRAÇA PAULO VIDAL',ivory,1);
  }
}
function atrium(b,w,h,d,L,i){
  if(i!==1&&i!==3||d>1)return;
  const {floors,block:o}=h;
  const H=h.height-topSill(o);
  for(let n=0;n<3;n++)b.box((n-1)*.116,h.height-.521,.134,.05,.694,.142,aluminium);
  if(i===3&&L>14.1){
    const n=Math.round(L/3.969),span=L/n;
    for(let j=0;j<n;j++)if(j===0||j===n-1){
      const x=span*(j+.5-n*.5);
      b.box(x,topSill(o)+H/2,.138,span*.331,H,.198,0xb44a45,S.ceramic);
    }
  }
}
const topSill=o=>(o.base||3.523)+.013;
function bandeau(b,w,h,d,L,i){
  if(d>1||i===0||i===2)return;
  const W=L-.351;
  for(let j=0;j<h.floors-1;j++){
    const y=h.block.base+1.505+j*h.block.rise;
    b.panel(0,y,.126,W,1.452,0x293039);
    const n=Math.ceil(W/3.255);
    for(let k=0;k<n;k++){
      const u=(((k+.5)/n)-.5)*W;
      b.panel(u,y,.157,W/n-.134,1.286,k%3===0?0x4c676d:0x283a4d,S.glass);
      if(!d)b.panel(u-.213,y,.177,.045,1.31,anthracite);
      if((j+3*k)%5===0)b.panel(u,y+.386,.192,W/n-.132,.546,0x909a9a,S.blind);
    }
  }
}
function corner(b,w,h,d,L,i,X,Z){
  if(i===4&&d<2){
    // Red brick end wall dividing the stacked balconies and the tiled return.
    for(let shift of [-.47,.37]){
      const x=L*shift;
      b.box(x,h.height*.508,.144,.693,h.height*1.014,.682,0xca9378,S.stucco,2.413);
      b.box(x,h.height+.144,.135,.816,.169,.728,0x8c5847);
    }
  }
  if(i===3){
    const H=h.height-3.49;
    b.panel(-L*.392,3.4+H*.5,.087,L*.214,H,0xc9967d,S.stucco,L*.214/2.366,H/2.366);
    if(d<2){
      b.box(-L*.303,h.height*.499,.158,.226,h.height+.071,.416,0x754533);
      for(let j=0;j<h.floors-1;j++)b.panel(0,4.867+j*2.957,.079,L*.3,.03,0x735145);
    }
  }
}
function cornerAttic(b,w,h,d){
  if(d>1)return;
  const top=h.ground+h.height;
  b.in(1913.17,top,825.68,-.102,()=>{
    b.box(0,1.321,0,14.279,2.689,14.108,0xca9e81,S.brick,2.439);
    b.box(0,2.702,0,14.618,.236,14.471,0x9c826a);
    b.box(.254,3.147,-2.698,5.118,.749,5.616,limestone);
    for(let s of both){
      b.in(0,0,s*7.113,s===1?0:Math.PI,()=>{
        for(let i=0;i<4;i++)photoWindow(b,(i-1.5)*2.921,1.351,.072,1.793,1.126,i+3,d,bronzeTint);
      });
    }
  });
}
const bronzeTint=0x695243;
function east(w){
  const first={wall:0xd3b598,trim:0xe8e2d5,tex:S.stucco,sash:snow,base:3.74,rise:2.982,
    podium:0xbcb6aa,baseTex:S.stone,rail:'solid',topBar:true,balcony:0xdfd5c2,accent:0xc8ae82,reach:.896,roof:0x6f7376};
  installBlock(w,179320994,{...first,floors:6,base:3.879,faces:{
    0:'bwcpwbaawwb',1:'bbwbcwbwabwbcwwbwbw',2:'wawaawbpwwcbpwbbw',3:'bwwb',
    4:'bpwcwabwbbwp',5:'wbwacwbwwbw',6:'wwcwbww',7:'pawb'},decorate:piazza});
  installBlock(w,179321098,{...first,wall:0xcbb996,accent:0xb39f7e,balcony:0xd4c7ae,trim:0xe2dac8,floors:5,base:3.55,roof:0xa49e96,
    faces:{0:'wwpb',1:'pcbwwbw',2:'bwwcwbaawa',3:'wpwp',4:'bwawwwcwbwpwab',5:'wbawcwwbwwpb'},
    entry:{4:6,5:4},garage:[1,3],shop:[4,5],lintel:0x8c7b66,span:3.76});
  installBlock(w,179321099,{...first,wall:0xcfb892,accent:0xb89f78,trim:0xdfd6c6,balcony:0xd6c8b2,floors:6,roof:0x8f8c86,
    faces:{0:'wwbwbcwwbwpww',1:'nwww',2:'wwbpcwwbw',5:'bwcbwbwp',6:'wwpw',7:'bwwbwpcwbwawbb'},
    entry:{0:7,7:4},shop:[0,7],garage:[2,5],lintel:0x9c8264,crown:irmaosSouthRoofCrown});
  const longer={floors:5,wall:0xcbc3b2,trim:0xded9ce,rail:'solid',topBar:true,roof:0x8d8982,tex:S.ceramic,accent:0xbcb3a1,
    podium:0x9b968c,baseTex:S.stone,balcony:0xc2b9a8,base:3.45,rise:2.98,sash:0xebe8e0,span:3.141};
  installBlock(w,179321129,{...longer,faces:{0:'wbccwb',1:'wwbw',2:'bwwawb',3:'-'},garage:[0],entry:{2:2}});
  installBlock(w,179321131,{...longer,wall:0xcdc5b4,balcony:0xc5bdaa,roof:0x928e86,faces:{0:'-',1:'wwwbbwwbw',2:'-',3:'bnwpwbwb'},garage:[1],entry:{3:5}});
  installBlock(w,179321130,{...longer,wall:0xc9c2b2,balcony:0xbdb6a6,floors:4,base:3.55,rise:3.0,sash:snow,roof:0x89857d,
    faces:{0:'bwwwbcwawbwb',1:'-',2:'wbwapbwwcbbb',3:'-',4:'-'},entry:{2:6},shop:[2],garage:[0]});
  installBlock(w,179456596,{floors:8,base:3.517,rise:2.957,parapet:.47,wall:0xd9a68b,tex:S.stucco,accent:0xf0ebe2,
    podium:0x86513d,trim:0x995944,roof:0x947d68,reach:1.174,sash:0x5d4635,rail:'solid',balcony:0xe1e2d9,
    faces:{0:'wwnwbw',1:'-',2:'-',3:'-bnaab',4:'bbbbbb'},entry:{4:3},basement:[0,3],shop:[4],
    shops:{4:[[.278,5.664,'SAKUS',anthracite,snow,anthracite],[.014,5.178,'',0xc35f88,ivory,0xc35f88]]},
    decorate:corner,upper:3.58,crown:cornerAttic});
}
function west(w){
  // The white tiled blocks wrap around the northern square. Their left and
  // right ends share party walls, represented by unglazed schedule entries.
  const row={floors:6,base:3.892,rise:3.021,wall:china,trim:snow,tex:S.ceramic,podium:0xc6c7c4,baseTex:S.limestone,
    rail:'solid',sash:snow,balcony:0xebe9e6,accent:wine,roof:0xadaaa4,decorate:atrium};
  const find=(x,z)=>w.allBuildings.find(h=>!h.id&&Math.abs(h.x-x)<.13&&Math.abs(h.z-z)<.13);
  installBlock(w,find(1760.45,569.75),{...row,faces:{1:'-',2:'bpwwwb',3:'bwbcwpb',4:'-'},shop:[3],entry:{2:2}});
  installBlock(w,find(1786.6,570.55),{...row,faces:{1:'-',2:'bwbcwwb',3:'wwb',5:'bwwp'},shop:[2,5],entry:{5:1}});
  installBlock(w,find(1761.4,591.5),{...row,faces:{1:'bcwp',2:'-',4:'bpww',5:'n',6:'-'},shop:[1,4],entry:{4:3}});
  installBlock(w,find(1768.55,613.65),{...row,faces:{0:'bwxcw',1:'-',2:'bwpcbwb',3:'-'},shop:[0,2],entry:{2:1},basement:[3]});
  installBlock(w,find(1775.7,647.05),{...row,accent:0xccc6c3,faces:{0:'wn',1:'-',2:'bwbcpwpb',5:'wbb',6:'-',7:'nbw',9:'p',11:'n',13:'p'},
    shop:[2,5,7,9,13],entry:{2:[5,4]},shops:{2:[[.311,7.413,'LOJAPRO',0x1e82a1,snow,0xa0cd49,1,'L',S.gallery]]}});
  installBlock(w,find(1781.9,677.95),{...row,floors:5,wall:0xd6d9da,accent:0xbcb7a5,faces:{0:'wpc',1:'-',2:'bpwbcp',3:'pwnw',6:'w'},
    basement:[0,3],entry:{2:[2,8]},shop:[2]});
  const stone={floors:6,wall:limestone,trim:quartz,tex:S.limestone,baseTex:S.stone,podium:0xb3ada5,balcony:0xd8d2c8,rail:'solid',
    base:3.96,rise:2.953,accent:0x887d70,reach:.85,sash:snow,roof:0x9a9893};
  installBlock(w,179320937,{...stone,faces:{0:'bwpwbwb',1:'wbpcb',2:'pwwbpww',3:'bwxb'},
    shop:[0,1,2],entry:{1:[1,12]},basement:[3],attic:[1788.84,713.18,13.55,10.15,-.219,1.846]});
  installBlock(w,179320938,{...stone,wall:0xd3c6b3,accent:0xbbae98,trim:0xd2c7ba,
    faces:{0:'bpwwpwb',1:'bwcb',2:'bwpwwbw',3:'bpwww'},shop:[0,1,2,3],entry:{2:[2,18]},
    attic:[1797.26,747.69,13.48,10.36,-.229,2.257]});
  installBlock(w,998429270,{floors:6,base:3.751,rise:3.036,wall:0xcbbfad,trim:0xd5cfbe,
    tex:S.limestone,sash:anthracite,rail:'smoke',podium:0x867d73,
    faces:{0:'bbwbb',1:'rrrr',2:'wrrrw',3:'rrrr'},decorate:bandeau,garage:[3],shop:[1],entry:{1:1},
    attic:[1804.46,782.47,11.754,8.89,-.22,2.391]});
  // The adjoining plot was still being built in the 2025 orthophoto.
  installBlock(w,find(1809.55,793.4),{floors:1,base:2.843,wall:0xbcb8b0,
    tex:S.ribbed,trim:quartz,garage:[2,3,7],blank:[0,1,4,5,6,8,9]});
  installBlock(w,178313323,{floors:7,base:3.409,rise:2.966,wall:0xd59977,trim:0xc28464,podium:0xc38664,
    tex:S.stucco,baseTex:S.stucco,balcony:0xe4ddcd,rail:'solid',sash:snow,accent:0xb4694e,reach:1.018,
    faces:{0:'wwww',1:'bwwwbcpwbw',2:'www',3:'wbw',4:'n',5:'bwwpbwwb'},basement:[2,3,5],entry:{1:5,5:3},garage:[1],
    attic:[1815.08,834.44,11.38,29.011,-.21,1.991],atticColor:0xe2dcd2,roof:0x817e79});
}


export function setupIrmaos(w,sites){
  east(w);
  west(w);
  setupFranciscoMendes(w,sites);
  schoolSite(w,sites);
  w.irmaosCrossings=[[1856.32,846.354,-1.441,1],[1859.334,838.436,1.778,1],
    [1832.69,844.403,3.012,1],[1841.327,840.849,-.217,1],
    [1933.871,844.482,-1.614,0],[1930.86,854.356,1.526,0]].filter(([x,z])=>w.paving.typeAt(x,z)!==0);
  sites.push({x:1818,z:881,r:46,fn:avenueFork});
  sites.push({x:1848,z:733,r:236,fn:courtyardTrees},{x:1847,z:749,r:225,fn:patios});
  for(const r of w.roads)if(r.name==='Rua Irmãos Sousa'){
    r.crossingPosts=w.irmaosCrossings;
    r.laneMarkings=localStreets;
    if(r.index===5089||r.index===5090){
      // Trim the inner lines to their common tip instead of crossing
      // them through the fork. Coordinates are on the two road axes.
      const inner={p:r.index===5089?[...r.p.slice(0,-2),1834.94,859.52]:
        [1832.407,857.899,...r.p.slice(4)]};
      r.laneMarkings=(tile,road)=>{
        parallelLines(tile,road,[[1.51,.091]]);
        parallelLines(tile,inner,[[-1.53,.1]]);
        localStreets(tile,road);
      };
    }
    if(r.index===8731){
      // School frontage between the two zebras. Keep the junctions clear.
      const frontage={p:r.p.slice(8,-2)};
      r.laneMarkings=(tile,road)=>{
        parallelLines(tile,frontage,[[0,.095,2.1,3.8,0xaaa99f],[-3.08,.105],[3.08,.105]]);
        localStreets(tile,road);
      };
    }
  }
}


// Two low pavilions plus the fenced play court on the inside of the bend.
// The plan, flat roofs, arrays and boundary follow the mapped school site.
// Window divisions and school colours are representative.
function school(b,w){
  const sun=0xe6b442,green=0x638d70,blue=0x346490,grit=0xb3ada4,plaster=0xe7e2d9;
  for(const [id,H] of [[311429725,7.596],[311430052,5.336]]){
    const first=id===311429725,h=w.byId.get(id),g=h.ground;
    building(b,w,h,g,H,plaster,{roof:0x848786,trim:0xedece5,tex:S.stucco,
      face:(L,i,X,Z,A,inner,low)=>{
        const base=w.floor(X,Z,null)-g,high=first?2:1,span=first?3.432:3.941;
        const bays=Math.round(L/(first?5.642:5.971));
        const width=L/bays;
        b.box(0,.271,.071,L+.048,.913,.162,grit,S.ashlar);
        b.box(0,H-.257,.133,L+.279,.473,.44,0xd4cfc5,S.stone);
        const entrance=first&&i===2;
        for(let j=0;j<high;j++){
          const y=.352+j*span;
          b.box(0,y+.031,.045,L,.149,.182,0x939c9e);
          for(let k=0;k<bays;k++){
            const x=(k+.5-bays*.5)*width;
            if(entrance&&k===1&&j===0){
              slidingDoors(b,x,base+.201,.117,4.173,2.733,blue);
              const begin=b.tex.length;
              b.box(x,3.257,1.497,6.439,.248,3.18,sun);
              b.box(x,3.047,3.017,6.401,.254,.245,0xc9852d);
              for(let s of both)b.cyl(x+s*2.81,1.445,2.826,.068,.084,3.329,blue,8);
              b.cutaway(begin);
              continue;
            }
            const H=first?1.694:1.324,mid=first?y+1.842:3.02;
            const W=width-.822;
            b.panel(x,mid,.037,W+.198,H+.148,0x696b68);
            curtain(b,x,mid-H*.5,.135,W,H,4,1,0xc0c7ca,0x557a91);
            b.box(x,mid-H/2-.138,.144,W+.281,.225,.369,first?grit:green);
            b.box(x,mid+H/2+.116,.159,W+.277,.166,.469,first?0xe4dfcf:0x9b9792);
            if((k+i)%3===0&&k<bays-1)for(let n=0;n<4;n++)b.box(x+width*.5,mid+.773-n*.43,.0925,.082,.353,.185,[0xc96049,blue,sun,green][(k+n)%4]);
          }
        }
        if(entrance){
          b.box(5.475,1.774,.13,11.02,1.383,.167,0xe9ece9);
          b.box(5.475,1.087,.177,11.04,.132,.169,sun);
          words(b,5.475,1.898,.24,10.255,.393,'ESCOLA BÁSICA N.º 2 DE LAMAÇÃES',blue,1,1.185);
          words(b,5.475,1.424,.24,8.589,.184,'AGRUPAMENTO DE ESCOLAS D. MARIA II',anthracite,0,2.793);
        }
      }});
    const angle=-.224;
    if(first){
      b.in(1856.297,g+H,807.347,angle,()=>{
        for(let j=0;j<10;j++)b.box(1.812*j,.21,0,1.73,.272,3.762,snow,S.solar,1.781);
      });
      b.in(1863.3,g+H,814.78,angle,()=>b.box(0,.431,0,21.948,.791,3.556,0xc9c9c4,S.stone));
    }else roofServices(b,1880,g+H,785.724,angle,1);
  }
  yard(b,w);
}
function barrier(b,w,points,fence=true,height=1.311,foundation=.467,posts=0x485d61,foot=quartz){
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[u,v]=points[i];
    const len=Math.hypot(u-x,v-z);
    const count=Math.ceil(len/2.278);
    const angle=Math.atan2(v-z,u-x);
    for(let k=0;k<count;k++){
      const ax=mix(x,u,k/count),az=mix(z,v,k/count),bx=mix(x,u,(k+1)/count),bz=mix(z,v,(k+1)/count);
      const y=w.floor(ax,az,null),h=w.floor(bx,bz,null);
      const lo=Math.min(y,h)-.447;
      const base=Math.max(y,h)+foundation;
      b.in((ax+bx)/2,0,(az+bz)/2,angle,()=>{
        b.box(0,(lo+base)*.5,0,len/count+.068,base-lo,.222,foot,S.stone,2.563);
        b.box(0,base,0,len/count+.092,.092,.271,tint(foot,1.071));
        if(!fence)return;
        b.box(-len/count*.5,base+height*.48,0,.066,height+.064,.068,posts);
        for(let m=0;m<2;m++)b.box(0,base+(m?height-.088:.119),0,len/count+.067,.039,.037,posts);
        for(let j=0;j<13;j++)b.box(len/count*(j/13-.5),base+height*.508,0,.033,height,.033,posts);
      });
    }
  }
}


function yard(b,w){
  const sun=0xebad36,blue=0x2d5a89,grey=0x6a726a;
  let start=b.tex.length;
  // Mature street trees either side of the school gate and along the shop wall.
  for(const [j,[x,z]] of [[1846.5,841.4],[1854,838.6],[1865,833.1],[1878.3,834.4],
    [1885.6,835.7],[1892,837.2],[1870,847.78],[1881,850.2],[1906,854.12]].entries()){
    if(!w.blocked(x,z,.3))b.in(x,w.floor(x,z,null),z,0,()=>{
      if(b.prop('tree',0,0,0)!==false)broadleaf(b,327+j,true);
    });
  }
  for(const p of walls)barrier(b,w,p,true,1.345,.314,0xb5b7b2,0xc9c5b5);
  for(const [x,z] of [[1870.84,835.214],[1875.46,836.262]]){
    const y=w.floor(x,z,null);
    b.box(x,y+1.062,z,.398,2.411,.423,0xada99f,S.granite);
    b.box(x,y+2.301,z,.439,.076,.487,0xe3dec7);
  }
  b.in(1863.72,w.floor(1863.72,835.29,null),835.29,-.01,()=>{
    b.box(0,1.518,0,9.475,1.282,.192,blue);
    b.box(0,.881,.049,9.496,.153,.213,sun);
    words(b,.41,1.668,.117,7.88,.358,'EB N.º 2 DE LAMAÇÃES',snow,1,1.39);
    words(b,.41,1.236,.118,5.384,.163,'A. E. D. MARIA II',ivory,0,2.97);
    b.box(-4.146,1.53,.145,.83,.825,.055,snow);
    b.box(-4.146,1.53,.187,.423,.534,.043,0x68a6b0);
    for(let s of both)b.box(s*4.452,.484,0,.127,1.269,.142,grey);
  });
  const a=-.232,at=frame(1869.84,758.403,a);
  const height=(u,v)=>w.floor(...at(u,v),null);
  for(let sign of both){
    const xy=at(13.458*sign,0);
    b.in(xy[0],height(13.458*sign,0),xy[1],a,()=>{
      for(let s of both)b.box(0,1.03,s*1.567,.099,2.178,.113,snow);
      b.box(0,2.08,0,.111,.107,3.257,snow);
      b.box(.748*sign,2.56,0,.092,1.011,1.651,0xe0e0cb);
      for(let k=0;k<4;k++)b.box(.77*sign,.56+k*.417,0,.038,.038,3.26,grey);
    });
  }
  barrier(b,w,[[1857.48,769.12],[1885.77,762.51],[1882.34,747.57],[1853.91,754.21],[1857.48,769.12]],true,2.699,.138,0x497461,0x476761);
  for(const [i,[x,z]] of [[1846.38,796.12],[1851.3,796.15],[1889.85,833.24],[1891.8,796.33],[1893.52,787.29]].entries()){
    orangeTree(b,x,w.floor(x,z,null),z,i+63,1.233);
  }
  for(const [x,z,a] of [[1853.51,832.53,-.154],[1882.23,831.47,.098],[1884.96,809.44,1.67]]){
    bench(b,x,w.floor(x,z,null),z,a);
  }
  b.cutaway(start);
}
function schoolSite(w,sites){
  for(const [id,H] of [[311429725,7.596],[311430052,5.336]]){
    const h=w.byId.get(id);
    h.special=true;h.roof=false;h.height=H;h.floors=id===311429725?2:1;
    for(const box of w.colliders.query(h.x,h.z,27))if(box.rings===h.rings)box.height=H;
  }
  sites.push({x:1866,z:799,r:246,fn:school});
}


// Flush street furniture at the school and the shop terraces. Keep the
// kerbside spaces open, including the shared corner at Rua Egídio Guimarães.
function crossingSign(b,w,x,z,a,school=false){
  const y=w.floor(x,z,null);
  b.in(x,y,z,a,()=>{
    if(b.prop?.('sign',0,0,0)===false)return;
    b.cyl(0,1.358,0,.041,.046,2.822,aluminium,7);
    b.box(0,2.584,.053,.843,.843,.06,aluminium);
    b.panel(0,2.584,.093,.779,.779,snow);
    b.panel(0,2.584,.1,.757,.758,blue);
    b.tri([-.373,2.28,.116],[.373,2.28,.116],[0,2.92,.116],snow);
    b.ell(.043,2.665,.137,.049,.051,.022,dark,7,5);
    for(const [x,y,u,v] of [[.028,2.602,-.017,2.481],[-.017,2.481,.101,2.334],
      [-.017,2.481,-.143,2.343],[.022,2.572,.143,2.494],[.022,2.572,-.129,2.552]]){
      b.beam([x,y,.144],[u,v,.144],.036,.025,dark);
    }
    for(let i=-2;i<=2;i++)b.panel(.117*i,2.32,.132,.068,.042,dark);
    if(school){
      b.box(0,1.965,.059,.803,.266,.055,snow);
      words(b,0,1.955,.096,.703,.109,'ESCOLA',anthracite,0);
    }
  });
}
function recycling(b,w,x,z,a){
  b.in(x,w.floor(x,z,null),z,a,()=>{
    const colors=[0x398863,0x396590,0xe2ac38];
    for(let i=-1;i<=1;i++){
      const cl=colors[i+1],u=i*1.152;
      b.box(u,.028,0,1.133,.203,1.227,0x99978c,S.granite);
      b.box(u,.558,0,.802,.88,.845,0x757b73);
      b.box(u,.99,0,.887,.148,.914,cl);
      b.box(u,1.157,0,.764,.296,.592,cl);
      b.panel(u,1.156,.305,.538,.119,0x1b2b31);
      b.panel(u,.631,.433,.663,.355,cl);
      words(b,u,.631,.452,.572,.084,['VIDRO','PAPEL','PLÁSTICO'][i+1],snow,1,1.129);
    }
  });
}
function courtyardTrees(b,w){
  const i=b.tex.length;
  palmTree(b,w,...squarePalm,2.77,840,.05,.03,true);
  for(const [x,z] of [[1793,613],[1821,600]]){
    const y=w.floor(x,z,null);
    b.in(x,y,z,0,()=>{
      if(b.prop('tree',0,0,0)===false)return;
      for(let j=0;j<5;j++){
        const a=j*2.4,u=1.28*Math.sin(a),v=1.28*Math.cos(a);
        stem(b,[0,-.12,0],[u,2.52,v],.128,.066,0x49332b,7);
        boughs(b,u,3.26+j*.16,v,1.98,2.01,1.93,j%2?0x642e45:0x502537,77+j,25);
      }
    });
  }
  for(const [j,[x,z]] of [
    [1803.9,602.4],[1814.3,606.7],[1794.61,599.47],[1791.25,606.04],
    [1803.15,615.66],[1814.59,598.01],[1817.43,611.719],
    [1836.04,660.46],[1841.34,674.03],[1864.23,660.13],[1862.79,648.63],
    [1887.81,826.7],[1883.55,834.32],[1900.73,810.76],[1898.46,790.29],
    [1798.43,809.13],[1843.64,798.41],[1836.73,793.21],[1828.65,777.71],
    [1848.01,853.49],[1813.01,860.11],[1843.83,844.47],[1903.92,836.91]
  ].entries()){
    if(j<7){
      const y=w.floor(x,z,null);
      for(let m=0;m<3;m++)boughs(b,x+Math.cos(m*2.1)*.52,y+.73,z+Math.sin(m*2.1)*.52,
        1.18,.92,1.14,[0x485f2d,0x66833c,0x517136][m],137+j*7+m,19);
      continue;
    }
    const k=j>9?1.291:1.04;
    const type=w.paving.typeAt(x,z);
    if(type===0||type===8||w.blocked(x,z,.747))continue;
    orangeTree(b,x,w.floor(x,z,null),z,j+91,k);
  }
  for(const [x,z,a] of [[1799.33,618.92,2.88],[1797.94,604.23,-1.7],[1814.12,597.69,.035],[1822.081,608.614,1.477],[1834.806,681.979,-.24]]){
    bench(b,x,w.floor(x,z,null),z,a);
  }
  b.cutaway(i);
}


function patios(b,w){
  const first=b.tex.length;
  for(let [x,z,a] of [[1788.379,701.706,-.211],[1791.25,701.29,-.211],[1819.3,630.246,-.227]]){
    const y=w.floor(x,z,null);
    b.in(x,y,z,a,()=>{
      b.cyl(0,.728,0,.53,.523,.056,snow,12);
      b.cyl(0,.35,0,.052,.061,.685,0x40565c,8);
      b.cyl(0,.066,0,.287,.334,.067,dark,10);
      b.cyl(.104,.805,-.109,.043,.039,.096,0xebe6d3,8);
      b.cyl(.102,.767,-.105,.091,.069,.023,ivory,9);
      for(const s of both){
        b.box(s*.794,.448,0,.491,.084,.487,0xb78050);
        b.box(s*1.013,.692,0,.066,.542,.489,0xa7653f);
        for(let l of both)for(let k of both)b.box(s*.794+l*.183,.218,.173*k,.043,.472,.042,anthracite);
      }
    });
  }
  for(const [j,[x,z]] of [[1799.68,702.96],[1802.747,714.723],[1791.61,699.48],[1793.093,701.081],[1806.52,736.911],[1808.093,741.439],[1811.35,750.821],[1819.95,661.645],[1831.18,731.204],[1829.571,742.24],[1843.313,834.473],[1900.018,833.26]].entries()){
    if(!w.blocked(x,z,.265))planter(b,x,w.floor(x,z,null),z,j+101,.75);
  }
  // Three underground collection points on the lawn by the one-way exit.
  b.in(squareBins[0],w.floor(...squareBins,null),squareBins[1],-.194,()=>{
    b.box(0,.01,0,3.64,.13,1.43,0xcac7c0,S.granite);
    for(const j of [-1,0,1]){
      b.box(j*1.11,.576,0,.753,1.02,.68,0x939698);
      b.box(j*1.11,1.102,0,.796,.116,.75,0xb6b8b8);
      b.panel(j*1.11,.931,.346,.598,.132,0x34383b);
    }
  });
  b.in(squareSign[0],w.floor(...squareSign,null),squareSign[1],-.27,()=>{
    b.cyl(0,1.34,0,.037,.044,2.68,aluminium,8);
    b.ell(0,2.42,.042,.376,.376,.037,aluminium,24,12);
    b.ell(0,2.42,.073,.359,.359,.029,0xcf222b,24,12);
    b.panel(0,2.42,.107,.547,.126,snow);
  });
  recycling(b,w,1843.706,831.447,1.358);
  for(const [x,z,a] of [[1783.1,632.71,-1.793],[1792.26,667.25,-1.768],[1801.93,699.479,-1.762],
    [1809.85,734.88,-1.741],[1816.346,763.7,-1.769],[1837.142,793.449,1.334],
    [1843.192,827.45,1.321],[1831.153,846.274,-1.917],[1896.344,842.789,.107],[1926.741,843.204,.122]]){
    const k=w.paving.typeAt(x,z);
    if(k!==0&&k!==8&&!w.blocked(x,z,.187))lamppost(b,w,x,z,a);
  }
  for(const [x,z,a,school] of w.irmaosCrossings)crossingSign(b,w,x,z,a,school);
  for(let k=0;k<8;k++){
    const x=1859.68+k*1.52,z=838.03+k*.029;
    if(w.paving.typeAt(x,z)!==0)bollard(b,x,w.floor(x,z,null),z);
  }
  b.cutaway(first);
}

function localStreets(tile,r){
  if(r.index===5089){
    // Taper the white hatch away from the raised island.
    if(tile.x===1824&&tile.z===768){
      const mark=stencil(tile,1833.11,859.82,.666);
      mark.path([-.68,0],[0,4.35],.124);
      mark.path([.68,0],[0,4.35],.124);
      for(let j=0;j<4;j++){
        const v=j*.93,u=.64*(1-v/4.35);
        mark.path([-u,v],[u*.83,v+.48],.158);
      }
    }
    // Transverse line on the uphill side of the SuperCor zebra.
    const p=roadPoint(r,29.8);
    if(p.x>=tile.x&&p.x<tile.x+96&&p.z>=tile.z&&p.z<tile.z+96)
      stencil(tile,p.x,p.z,p.dir).rect(0,0,3.04,.28);
  }
  if(tile.lod>=2)return;
  const {length}=trace(r);
  if(r.index===8731){
    const p=roadPoint(r,length-5.623);
    if(p.x<tile.x||p.x>=tile.x+96||p.z<tile.z||p.z>=tile.z+96)return;
    const mark=stencil(tile,p.x,p.z,p.dir);
    mark.rect(1.569,0,2.77,.258);
    mark.path([.917,-2.059],[2.228,-2.059],.13);
    mark.path([.917,-2.059],[1.588,-3.428],.134);
    mark.path([1.588,-3.428],[2.228,-2.059],.134);
  }
}
