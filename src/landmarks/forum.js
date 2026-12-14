import {S} from '../render/surfaces.js';
import {mix} from '../core/math.js';
import {tint} from '../render/geometry.js';
import {both} from '../scenery/architecture.js';
import {words} from '../render/lettering.js';
import {building,curtain,slidingDoors,roofServices,localFloor,forecourt,sapling,black,metal} from '../scenery/modernkit.js';

const white=0xfaf8f1,ash=0xd4d3cb,walnut=0xa2693c,navy=0x233d73;
const forumId=19915703,ipcaId=591783411;

function battens(b,x,base,z,d,h){
  b.box(x,base+h/2,z,d,h,.18,0x684128);
  const n=Math.ceil(d/.193);
  for(let i=0;i<n;i++){
    const u=x+d*((i+.5)/n-.5);
    b.box(u,base+h/2,z+.142,d/n*.61,h,.18,tint(walnut,1.05+(i*7%5)*.045));
  }
}

// The free-standing steel ribbon at the east end of the square. The same
// upright ends the U and begins the M, and the R has no vertical stroke.
function sculpture(b){
  const line=(x,y,u,v)=>b.beam([x,y,0],[u,v,0],.192,.43,navy);
  line(-5.09,0,-5.09,2.52);
  line(-5.15,2.46,-3.39,2.46);
  line(-5.11,1.44,-4.03,1.44);
  b.arc(-2.951,1.336,0,.948,.192,.43,navy,32,1.171,-1.519,4.657);
  line(-1.986,2.481,-1.15,2.481);
  b.arc(-1.15,1.843,0,.538,.192,.43,navy,14,.538,-Math.PI/2,Math.PI/2);
  line(-1.15,1.205,-1.716,1.205);
  line(-1.668,1.24,-.343,.071);
  for(const s of both)line(1.075+s*1.12,2.55,1.075+s*1.12,1.131);
  b.arc(1.075,1.131,0,1.024,.192,.43,navy,19,.957,Math.PI,Math.PI*2);
  line(2.612,2.388,3.686,1.267);
  line(3.556,1.267,4.819,2.388);
  line(5.23,0,5.23,2.55);
  for(const [x,y,d] of [[-4.103,1.44,.207],[-2.116,2.47,.687],[-.287,1.803,.569],
      [2.451,2.339,.562],[4.998,2.337,.521]])b.box(x,y,0,d,.046,.107,navy);
  for(const [x,y] of [[-5.09,2.46],[-3.39,2.46],[-4.03,1.44],[-1.986,2.481],
      [-.045,2.55],[2.195,2.55],[2.612,2.388],[4.819,2.388],[5.23,2.55]]){
    b.arc(x,y,0,.001,.095,.43,navy,10,.001,0,Math.PI*2);
  }
}

function square(b,w){
  // Pale granite setts and two long stone drainage bands. The southern
  // side of the square tapers in towards the sculpture.
  for(let i=0;i<23;i++){
    const v=i*2.88,left=-13.494+i*.419;
    forecourt(b,w,left,26.674,v,v+2.88,0xe2dfd5,S.graniteFloor,1.635,.022);
  }
  for(const u of [-2.734,23.982])forecourt(b,w,u,u+.287,1,65.96,white,S.stone,2,.037);
  forecourt(b,w,4.14,20.07,66.24,75.16,0xe2dfd5,S.graniteFloor,1.635,.022);
  // The neighbouring parcel sits behind a granite retaining wall. Its
  // planted base follows the diagonal edge of the square to the street.
  b.in(-16.843,0,18.271,-.205,()=>{
    for(let i=0;i<17;i++){
      const z=1.5+3*i,y=localFloor(b,w,0,z);
      b.box(0,y+.887,z,.606,2.4,3.012,0x8e8576,S.ashlar);
      b.box(0,y+2.118,z,.76,.14,3.026,ash);
      b.box(.072,y+.463,z,.641,1.453,3.025,white,S.stucco);
      b.box(.795,y+.277,z,.83,.77,3.012,tint(0x567439,.96+.04*(i%3)),S.grass);
    }
  });
  // Staggered beds run along, rather than across, the approach. Leave the
  // line from the map arrival to the lobby unobstructed.
  for(const [i,[u,v]] of [[-7,22],[6,24],[19,27],[-4,34],[13,37],[22,44],
    [6,49],[-1,54],[18,56],[8.5,61]].entries()){
    forecourt(b,w,u-.67,u+.67,v-3.74,v+3.74,0x705939,S.earth,2,.041);
    sapling(b,w,u,v-1.74,71+i);
    sapling(b,w,u,v+2.42,58+i);
    const x=u+(i%2?1.18:-1.18),y=localFloor(b,w,x,v);
    b.box(x,y+.22,v,.521,.482,3.38,white,S.stone);
    b.box(x,y+.073,v,.45,.226,3.19,0xadaea7);
    if(i%3===0){
      const lo=localFloor(b,w,x,v+2.51);
      b.cyl(x,lo+.39,v+2.51,.074,.072,.85,black,6);
      b.cyl(x,lo+.74,v+2.51,.241,.205,.501,black,10);
      b.cyl(x,lo+.993,v+2.51,.19,.19,.012,0x111618,10);
    }
  }
  b.in(11.5,0,42.5,-.018,()=>{
    // The pavement drops almost a metre along the sign. Fit its baseline
    // to that grade so the loops and uprights all meet the paving.
    const start=b.p.length,y=localFloor(b,w,0,0)+.023;
    const grade=(localFloor(b,w,5,0)-localFloor(b,w,-5,0))*.1;
    sculpture(b);
    for(let j=start;j<b.p.length;j+=3){
      const u=(b.p[j]-b.oX)*b.cs+(b.p[j+2]-b.oZ)*b.sn;
      b.p[j+1]+=y+u*grade;
    }
  });
}

function forum(b,w){
  const y=w.floor(252.2,933.1,null),H=13.22;
  building(b,w,forumId,y,H,white,{roof:0xd9d8d1,trim:white,face:(d,i,x,z,a)=>{
    const base=localFloor(b,w,0,.45);
    if(i===13){
      // Plaza front: a tall glazed lobby with three entrance portals, a
      // white pierced upper wall with framed timber louvre panels and the
      // FORUM wordmark, all beneath the projecting entrance canopy.
      const gl=4.62,gy=-1.22;
      curtain(b,0,gy,.12,d-.3,gl,24,2,black,0x48636e);
      for(let j=-1;j<=1;j++){
        const u=j*4.62;
        b.box(u,gy+gl*.5,.42,3.58,gl-.04,.46,black);
        slidingDoors(b,u,localFloor(b,w,u,.55),.66,3.44,3.02,black,true);
        b.box(u,gy+gl+.06,.63,3.94,.27,.78,black);
        b.box(u,gy+gl+.061,1.036,3.7,.064,.085,0xffdda3,S.lamp);
      }
      for(const s of both){
        b.box(s*(d*.5-.34),gy+gl*.5,.32,.66,gl+.1,.62,black);
        for(const k of [1,2]){
          const u=s*(5.75+k*2.25);
          b.panel(u,gy+gl*.5,.245,2.02,gl-.64,0x49646f,S.glass);
          b.box(u,gy+gl*.5,.262,.062,gl-.64,.08,black);
          b.box(u,gy+.16,.255,2.02,.075,.08,black);
        }
      }
      // Upper wall: white render with four framed vertical-timber screens,
      // narrow glazing slots, string course and parapet band.
      const topWall=12.32, frameY=4.66;
      b.box(0,(frameY+topWall)*.5,.045,d-.06,topWall-frameY,.26,white,S.stucco,d/4.5,1.7);
      const bay=(d-1.72)/4;
      for(let k=0;k<4;k++){
        const u=-d*.5+.86+(k+.5)*bay,lw=bay-.68,lh=5.4,ly=5.12+lh*.5;
        b.box(u,ly,.21,lw+.44,lh+.42,.24,white);
        b.box(u,ly,.245,lw+.18,lh+.18,.2,0x5e3d27);
        battens(b,u,4.8,.24,lw,lh);
        b.box(u,ly-lh*.5-.16,.33,lw+.34,.11,.3,0x4a3426);
        b.box(u,ly+lh*.5+.15,.33,lw+.34,.1,.28,white);
        if(k<3){
          const gx=u+bay*.5;
          b.box(gx,ly,.1,.64,lh+.34,.22,black);
          b.panel(gx,ly,.222,.48,lh-.2,0x567481,S.glass);
          b.panel(gx,ly,.236,.055,lh-.2,black);
        }
      }
      b.box(0,4.45,.16,d-.34,.26,.42,white);
      b.box(0,4.12,.34,d-.8,.16,.34,black);
      b.box(0,11.86,.16,d-.24,.44,.44,white);
      for(const s of both)b.box(s*(d*.5-.32),8.3,.16,.64,7.52,.44,white);
      for(let k=-4;k<=4;k++)b.box(k*3.16,4.02,.38,.44,.09,.17,0xffdda3,S.lamp);
      // Wordmark on the white parapet band.
      b.box(0,11.86,.4,9.4,.86,.1,0x1b262c);
      words(b,0,11.86,.466,8.6,.6,'FORUM',0xf6f0e2,1,2.3);
    }else if(i===11){
      const D=(d-1.13)/11;
      b.panel(0,(base+5.784)/2,.051,d-1.13,5.304-base,black);
      for(let j=-5;j<=5;j++){
        const x=D*j;
        b.panel(x,(base+5.732)/2,.123,D-.121,5.119-base,j%2?0xa9beb8:0xb8cfc6);
        b.box(x-D*.5,(base+5.784)/2,.134,.093,5.304-base,.135,black);
      }
      b.box(0,5.749,.171,d,.409,.54,white);
      // The top box projects beyond the glazed meeting room.
      b.box(0,10.572,2.283,d,5.303,4.93,white);
      battens(b,0,8.278,4.856,d-.792,4.587);
    }else if(i===15){
      battens(b,0,3.874,.124,d-.476,H-4.178);
      b.panel(0,1.371,.077,d-.35,5.102,0x4a3730);
    }else if(i===12||i===14){
      if(i===14)curtain(b,0,-.17,.102,d-.41,3.551,8,1,black);
      else slidingDoors(b,-3,localFloor(b,w,-3,.34),.097,2.438,2.639,black);
    }else if(i===17){
      battens(b,0,base-.412,.16,d,4.621);
    }else if(i>=19&&i<=23){
      // Exhibition hall: tall service doors and the ribbed strip above.
      const count=Math.floor(d/9.3);
      for(let j=0;j<count;j++){
        const u=d*((j+.5)/count-.5),lo=localFloor(b,w,u,.5);
        b.box(u-d/count/2,6,.108,.27,14.4,.404,ash);
        if(j%3===1&&lo<H-4.7){
          b.panel(u,lo+2.054,.031,5.065,4.493,0x545e60,S.ribbed,1,3);
          b.box(u,lo+4.411,.61,5.644,.18,1.371,ash);
        }
        b.panel(u,11.86,.078,d/count-.47,1.398,0x929e9f,S.ribbed,3,.54);
      }
    }else if(d>14){
      const n=Math.floor(d/3.76);
      for(let j=0;j<n;j++)for(let row=0;row<3;row++){
        const u=d*((j+.5)/n-.5),v=2.27+row*3.897;
        b.panel(u,v,.028,1.63,1.96,ash);
        b.panel(u,v,.047,1.434,1.843,0x435861,S.glass);
        b.box(u,v-.974,.133,1.62,.102,.26,white);
      }
    }
  }});
  b.in(252.2,y,933.1,-1.839,()=>{
    // Shallow entrance canopy over the plaza with a coffered soffit, slim
    // fascia and downlights; it no longer hides the upper plaza wall.
    b.box(1.531,H-.19,6.1,27.943,.42,12.5,white);
    b.box(1.531,H-.02,12.42,28.12,.62,.34,white);
    b.box(1.531,H-.43,12.38,27.6,.16,.16,0x9aa0a0);
    for(let k=-5;k<=5;k++)b.box(1.531+k*2.48,H-.42,6.05,.14,.17,12.25,0xcfcac0);
    for(let i=0;i<3;i++)for(let j=-2;j<=2;j++){
      b.cyl(1.56+j*5.237,H-.45,2.774+i*3.775,.137,.109,.045,0xffefd9,8,S.lamp);
    }
    b.box(-13.653,H-.231,5.903,3.33,.444,12.137,white);
    b.box(-16.946,8.554,14.09,9.006,9.336,4.711,white);
    battens(b,-16.946,4.092,16.527,8.582,8.902);
    b.box(-12.595,8.555,8.257,.36,9.32,16.321,white);
    // Parapet cap following the real building outline rather than a deep box
    // over the plaza facade.
    b.box(0,12.82,.32,30.3,1.02,1.05,white);
    b.box(-.76,14.092,-13.85,27.48,1.79,22.047,white);
    roofServices(b,17.4,H,-35.1,Math.PI/2,5);
    // Sawtooth lights over the transverse foyer, and the much longer
    // shallow-span hall behind it, following the two distinct roof axes.
    for(let i=0;i<9;i++){
      const z=1.537-i*9.692;
      b.box(-32.8,H+1.128,z,13.661,2.289,7.88,white);
      b.panel(-32.8,H+1.049,z+3.958,13.23,1.766,0x758993,S.glass,7,1);
      b.box(-32.8,H+2.244,z,13.94,.152,8.19,ash);
    }
    for(let j=0;j<4;j++){
      const u=-56.7-j*30.81;
      b.box(u,H+.681,-56.12,30.612,1.412,66.642,0xedece6,S.ribbed,5.4);
      for(let k=0;k<12;k++)b.box(u+(k-5.5)*2.54,H+1.408,-56.12,.132,.104,66.51,ash);
    }
    square(b,w);
  });
}

// The two loops on Avenida Doutor Francisco Pires Gonçalves are painted
// on one paved apron between the FORUM letters and the IPCA forecourt.
function dropOff(b,w){
  const pt=(u,v,h)=>{
    const [x,y,z]=b.xyz(u,0,v);
    return [u,w.height(x,z)-y+h,v];
  };
  // Fill the spaces between the mapped lanes just below their surface
  // so the original crossings, kerbs and tactile paving remain visible.
  const edges=[[-15,-39,-17.5],[-10,-39,-16.9],[1,-38,-17.7],
    [8,-36.4,-17.7],[51,-25.1,-19.8]];
  for(let i=1;i<edges.length;i++){
    const [a,l,r]=edges[i-1],[c,L,R]=edges[i];
    const n=Math.ceil((c-a)/2.5),m=Math.ceil(Math.max(r-l,R-L)/2.5);
    const point=(j,k)=>pt(mix(mix(l,L,k/n),mix(r,R,k/n),j/m),mix(a,c,k/n),.035);
    for(let k=0;k<n;k++)for(let j=0;j<m;j++){
      const p=[point(j,k),point(j,k+1),point(j+1,k+1),point(j+1,k)];
      b.face(...p,0x585a60,S.asphalt,p.flatMap(([x,,z])=>[x/3.54,z/3.54]));
    }
  }
  const paint=(x,z,X,Z,col=0xebeadc)=>{
    const len=Math.hypot(X-x,Z-z),dx=(Z-z)*.073/len,dz=(x-X)*.073/len;
    const n=Math.ceil(len/1.5);
    for(let j=0;j<n;j++){
      const edge=(i,s)=>pt(mix(x,X,i/n)+s*dx,mix(z,Z,i/n)+s*dz,.072);
      b.face(edge(j,-1),edge(j+1,-1),edge(j+1,1),edge(j,1),col);
    }
  };
  // Yellow hatched bays flank the mouth of the square.
  for(const x of [-39,-24.3]){
    const stripe=(u,z,U,Z)=>paint(x+u,z-14.44,x+U,Z-14.44,0xe5b33d);
    for(const s of [0,5]){
      stripe(s,0,s,5);
      stripe(0,s,5,s);
    }
    for(let d=1.25;d<6;d+=1.25){
      stripe(0,d,d,0);
      if(d<5)stripe(5,5-d,5-d,5);
    }
  }
  // Long, tapered white island down the centre of the approach.
  paint(-32.8,5,-25.75,5);
  paint(-32.8,5,-24.1,38);
  paint(-25.75,5,-24.1,38);
  for(let i=0;i<13;i++){
    const z=5+i*2.52,Z=z+2.52;
    paint(mix(-32.8,-24.1,(z-5)/33),z,mix(-25.75,-24.1,(Z-5)/33),Z);
  }
  forecourt(b,w,-17.83,-14,-.4,22.64,0xe6e1d7);
  for(let i=0;i<9;i++){
    const v=.65+2.56*i;
    if(Math.abs(v-6.75)<2)continue;
    const y=localFloor(b,w,-17.05,v);
    b.cyl(-17.05,y+.365,v,.066,.079,.77,black,8);
    b.cyl(-17.05,y+.683,v,.069,.069,.069,white,8);
  }
}

function ipca(b,w){
  const y=w.floor(328,866.4,null),H=15.28,ink=0x423e41;
  building(b,w,ipcaId,y,H,white,{roof:0xb5b3ab,trim:ash,face:(d,i)=>{
    if(i===6||i===7||d<4)return;
    const n=Math.max(2,Math.round(d/2.36));
    for(let j=0;j<3;j++){
      const Y=1.827+j*4.163;
      curtain(b,0,Y-.926,.075,d-.942,1.893,n,1,metal,j?0x72838a:0x43575c);
      b.box(0,Y-1.02,.148,d-.746,.167,.381,ash);
    }
  }});
  b.in(328,y,866.4,-1.84,()=>{
    // A single white end wall over the two slightly angled survey edges.
    curtain(b,0,-.782,.044,18.884,3.947,13,1,metal,0x54676b);
    slidingDoors(b,-2.083,.014,.132,3.378,2.79);
    b.box(0,9.202,.034,19.091,12.113,1.631,white,S.stucco,4.7);
    b.box(0,3.036,1.63,19.342,.247,4.069,white);
    for(let i=-2;i<=2;i++){
      const u=i*4.169,lo=localFloor(b,w,u,2.818)-.243;
      b.box(u,(lo+3)/2,2.818,.34,3-lo,.456,white);
    }
    for(let i=-2;i<=2;i++)b.box(i*2.841-.81,3.271,3.587,.053,.31,.069,ink);
    b.box(-.81,3.276,3.592,12.383,.077,.081,ink);
    words(b,-.81,3.481,3.681,12.347,.356,'ESCOLA TÉCNICA SUPERIOR PROFISSIONAL',ink,1);
    for(let j=0;j<2;j++){
      const Y=5.722+3.851*j;
      b.panel(0,Y,.866,13.024,1.149,0x909590);
      for(let k=0;k<6;k++){
        const x=(k-2.5)*2.126;
        b.panel(x,Y,.888,2.055,1.035,j?0xe4e5da:0xaebabb,j?S.blind:S.glass);
        b.box(x-1.046,Y,.937,.091,1.089,.179,ash);
      }
      b.box(0,Y-.594,.934,13.07,.088,.263,white);
    }
    // Notches in the I and C and the open triangular counter of the A.
    b.in(-6.026,11.53,.929,0,()=>{
      const bar=(x,y,d,h)=>b.box(x,y,0,d,h,.138,ink);
      bar(0,1.16,.842,2.32);
      bar(.987,1.16,.632,2.32);
      for(const h of [.681,2.04])bar(1.405,h,.832,.559);
      b.arc(1.818,1.361,0,.397,.56,.138,ink,18,.397,-Math.PI/2,Math.PI/2);
      b.arc(4.115,1.16,0,.519,.621,.138,ink,18,.539,Math.PI/2,1.5*Math.PI);
      for(const h of [.311,2.009])bar(4.642,h,1.066,.621);
      for(const s of both)b.poly([[6.594,2.32],[6.594+s*.341,2.32],[6.594+s*1.312,0],
        [6.594+s*.659,0],[6.594,1.639]],0,.138,ink);
      bar(6.594,.683,1.389,.39);
      for(let i=0;i<5;i++){
        for(const s of both)b.panel(s*.397,.28+i*.44,.077,.124,.091,white);
        for(const h of [.077,1.776])b.panel(5.127,h+i*.115,.077,.193,.047,white);
      }
    });
    for(let j=0;j<4;j++){
      const x=-6.325+3.314*j;
      for(let k=0;k<13;k++){
        const v=-10.89-k*3.82;
        b.face([x,H+.141,v],[x,H+.141,v+3.77],[x+2.526,H+.75,v+3.77],[x+2.526,H+.75,v],0xe8edfa,S.solar);
      }
      b.box(x+2.484,H+.401,-31.814,.126,.722,49.781,metal);
    }
    roofServices(b,0,H,-60.514,0,3);
    dropOff(b,w);
    forecourt(b,w,-14,9.5,-.4,18,0xe6e1d7);
    // The stone forecourt dissolves into a checkerboard at the lawn.
    for(let i=0;i<19;i++)for(let j=0;j<4;j++){
      const u=-14+i*1.235,v=18+j*1.235;
      if(i>10||(i*7+j*3)%11>j*3)forecourt(b,w,u,u+1.235,v,v+1.235,0xe6e1d7);
    }
    for(let i=0;i<9;i++)forecourt(b,w,9.5,10.77+i%3*.663,i*2.35,i*2.35+1.171,0xe6e1d7);
    for(const [x,z] of [[-11,4],[7.644,6.1],[6.71,15.87],[-9.55,19.31]]){
      forecourt(b,w,x-.724,x+.724,z-.724,z+.724,0x64594c,S.earth,2,.051);
      sapling(b,w,x,z,Math.round(z*12));
    }
    for(const [x,z] of [[8.9,12.23],[4.493,21.22],[-10.8,13.4]]){
      const lo=localFloor(b,w,x,z);
      b.box(x,lo+2.192,z,.083,4.543,.083,black);
      b.beam([x,lo+4.438,z],[x-.446,lo+4.885,z],.086,.092,black);
      b.box(x-1.108,lo+4.891,z,1.36,.091,.156,black);
      b.box(x-1.108,lo+4.838,z,1.269,.03,.105,white,S.lamp);
    }
  });
}

export function registerForum(w,site){
  // A second, unrelated polygon in the snapshot shares the hall's OSM id.
  Object.assign(w.byId.get(forumId),{special:true,height:15.35,floors:3,roof:false});
  Object.assign(w.byId.get(ipcaId),{special:true,height:15.28,floors:4,roof:false});
  site(235,989,434,forum);
  site(297,875,322,ipca);
}
