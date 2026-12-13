import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {TAU,frame,mix} from '../core/math.js';
import {both,iron,stone,white,slate,label} from '../scenery/architecture.js';
import {bollard,bench,planter,orangeTree} from '../scenery/props.js';
import {building,curtain,letters,slidingDoors,roofServices,streetLight,metal,concrete,glass} from '../scenery/modernkit.js';

const atrium=144906925,clinic=144906691,pavilion=144906591,helipad=418994277,bulkhead=1376462806;
const wards=[144906012,144906452,144910697,144910700];
const offWhite=0xe7e6e3,clay=0x9b938b,frameGrey=0x5d686b,grey=0x929995,green=0x2d9a64;
const X=2115.2,Z=-1932.7,A=2.187;
const xy=frame(X,Z,A);

function wardWindows(b,width,height,base=2.18,rows=4,fin=false){
  if(width<2.8)return;
  const n=Math.max(1,Math.floor(width/3.08));
  const size=width/n,h=(height-base-.62)/rows;
  for(let f=0;f<rows;f++){
    const y=base+h*(f+.542);
    b.panel(0,y,.031,width-.263,h*.617,0x2d4047);
    b.box(0,y-h*.33,.117,width+.023,.117,.42,metal);
    for(let i=0;i<n;i++){
      const u=size*(i+.5)-width/2;
      b.panel(u,y,.068,size-.203,h*.549,tint(0x456776,(i+f)%3?.96:1.074),S.glass);
      b.panel(u,y,.088,.061,h*.6,grey);
      if(!fin&&i>0)b.box(u-size/2,y,.106,.25,h*.694,.343,offWhite);
    }
  }
  if(fin)for(let k=0;k<=2*n;k++){
    const x=width*(k/(2*n)-.5);
    b.box(x,(height+base)/2,.484,.29,height-base,.958,offWhite,S.stone,5.04);
  }
}

function medallion(b,x,y,z,scale){
  // The heart-shaped green mark above the Ágora entrance.
  const path=[[.126,.04],[-.562,.726],[-.926,1.396],[-.937,1.996],[-.636,2.214],[-.34,2.034],[-.25,1.564],
    [-.04,2.377],[.324,2.8],[.823,2.819],[1.16,2.547],[1.29,1.987],[1.139,1.569],[.66,.936],[-.354,.447],[-.74,.083]];
  for(let i=1;i<path.length;i++){
    const pt=j=>[x+path[j][0]*scale,y+path[j][1]*scale,z];
    b.beam(pt(i-1),pt(i),.123*scale,.118*scale,i<6?0x65b444:green);
  }
}
function hospitalEntrance(b,w,y){
  b.in(X,y,Z,A,()=>{
    b.box(-.05,9.12,-.15,35.42,21.13,.887,clay,S.stone);
    // Upper curtain wall, including the continuous vertical mullions.
    curtain(b,5.83,6.773,.615,24.949,17.621,16,6,0xb6b8b2,0x6e8f99);
    for(let i=0;i<=16;i++)b.box(-6.66+i*1.562,15.592,.758,.082,17.89,.19,metal);
    for(let j=0;j<=3;j++)b.box(5.821,6.774+j*5.849,.78,25.12,.149,.246,0xcacbc6);
    b.box(-11.465,15.97,.196,9.444,18.818,1.175,0xe6e1d5,S.stone,6.7);
    b.box(-11.38,15.079,.825,7.665,15.882,.176,0xf5f2e9);
    medallion(b,-11.42,15.981,.977,1.474);
    letters(b,-11.395,14.61,.969,5.383,1.815,98,0x33775b);
    letters(b,-11.391,13.119,.969,5.58,1.722,99,green);
    b.box(-11.414,11.925,.995,1.439,.056,.066,grey);
    letters(b,-11.43,10.971,.978,2.17,.774,103,0x385062);
    b.box(-4.769,24.834,.664,26.701,.63,.621,offWhite);
    b.box(-.04,6.646,1.659,37.41,.613,4.76,0x716f6b);
    curtain(b,5.74,-.418,.853,25.146,6.834,17,2,0xb9c0bd,0x374f58);
    for(let u of [.432,7.14]){
      slidingDoors(b,u,.051,1.109,5.63,3.257,metal);
      b.box(u,3.984,1.137,5.83,.641,.182,0x386953);
      letters(b,u,3.981,1.253,4.8,.459,61);
    }
    for(let i=0;i<8;i++){
      const u=-14.62+i*4.344;
      b.box(u,6.288,2.632,1.28,.094,.496,0xffe8be,S.lamp);
    }
    for(let u of [-15.37,-6.47,16.761])b.cyl(u,3.029,3.409,.163,.196,6.612,white,9);
    // Shade screen and colonnade on the north-west wing.
    b.box(-22.743,11.944,10.42,12.531,10.96,20.268,grey,S.stone);
    b.box(-22.79,6.852,10.191,13.132,1.017,21.575,frameGrey);
    for(let j=0;j<20;j++){
      b.box(-22.638,7.868+j*.467,20.691,12.461,.261,.343,0xbfc4bf);
    }
    for(let k=0;k<8;k++){
      b.box(-28.952+k*1.761,12.299,20.831,.131,9.77,.462,0xeff0ea);
    }
    for(let j=0;j<52;j++)b.box(-16.376,12.361,.315+j*.389,.367,9.98,.11,0xb2b5ae);
    for(let i=0;i<5;i++){
      b.cyl(-15.965,2.999,1.38+i*4.54,.236,.241,7.05,0xe4ddca,10);
      planter(b,-14.53,.042,1.76+i*4.334,i+40,.562);
    }
    for(let u of [-10.78,12.93]){
      planter(b,u,.042,5.09,53+u,1.034);
      planter(b,u,.042,11.83,36+u,1.114);
      bench(b,u+Math.sign(u)*1.981,.068,8.551,-Math.sign(u)*Math.PI/2);
    }
    for(let i=-5;i<=5;i++){
      if(i===-1||i===0||i===3||i===4)continue;
      bollard(b,i*1.882,0,6.19);
    }
    // Signpost by the loop road. The two entrances are distinct.
    b.box(11.25,1.083,19.5,3.586,2.56,.205,0xe7ebe6);
    b.box(11.25,1.936,19.619,3.545,.548,.077,0xb63032);
    letters(b,11.25,1.95,19.68,2.606,.406,56);
    letters(b,11.25,1.311,19.65,3.069,.374,57,0x355d51);
    letters(b,11.25,.78,19.65,2.59,.334,61,0x355d51);
    b.box(11.25,.299,19.648,3.354,.034,.063,green);
  });
}
function hospital(b,w){
  const y=w.height(X,Z);
  building(b,w,atrium,y,24.79,0xbbb5a7,{tex:S.stone,face:(d,i)=>{
    if(i===7||i===3||i===4)wardWindows(b,d,24.68,4.32,5,true);
  }});
  building(b,w,clinic,y,20.53,0xe3e6e3,{tex:S.stone,face:(d,i)=>{
    if(d>5)wardWindows(b,d,20.38,2.148,5,true);
  }});
  building(b,w,pavilion,y,24.842,0x9c948b,{tex:S.ashlar,face:(d,i)=>{
    if(d>3)wardWindows(b,d,24.33,9.059,4,false);
  }});
  for(let id of wards){
    const block=w.byId.get(id);
    building(b,w,id,y,26.24,offWhite,{face:d=>wardWindows(b,d,25.95,2.317,6)});
    roofServices(b,block.x,y+26.29,block.z,.621,4);
  }
  for(const id of [144906778,144905877,385459957]){
    const block=w.byId.get(id),floor=block.ground;
    const h=id===385459957?5.8:id===144906778?16.465:13.6;
    building(b,w,id,floor,h,concrete,{face:d=>wardWindows(b,d,h,.19,Math.ceil(h/4.2))});
  }
  const pad=w.hospitalDeck;
  building(b,w,helipad,pad-16.25,16.25,0xb7b9b4,{tex:S.stone,roof:0x928e87,face:(d,i,x,z)=>{
    if(d<5)return;
    const base=w.height(x,z)-(pad-16.25),height=15.45;
    if(base<height-2.85)wardWindows(b,d,height,base+.113,Math.max(1,Math.floor((height-base)/4.3)));
    b.box(0,15.49,.14,d+.08,.495,.393,offWhite);
  }});
  // Ground-floor basement parking portals on the west wall where the
  // two underground access ramps meet the podium.
  const deckAt=frame(2092.6,-2057.1,.621);
  for(const [u,v] of [[-47.18,-.42],[-47.5,-18.63]]){
    const [gx,gz]=deckAt(u,v),gy=w.height(gx,gz);
    b.in(gx,gy,gz,.621+Math.PI*.5,()=>{
      b.box(0,2.2,.04,7.4,4.5,.46,0x777976,S.stone);
      b.panel(0,1.9,.29,6.2,3.8,0x1d2226);
      b.box(0,4.15,.22,7.6,.35,.54,concrete);
    });
  }
  building(b,w,bulkhead,pad,3.5,0xe5e4de,{tex:S.stone,roof:0x898b88,trim:frameGrey,face:(d,i)=>{
    if(i===0)b.panel(0,1.5,.04,2.2,2.4,0x495358,S.plain);
    else if(d>3)b.panel(0,2.2,.04,d-1.4,.95,0x4c5d63,S.glass);
  }});
  b.in(2092.6,pad,-2057.1,.61,()=>{
    b.cyl(0,.088,0,14.74,14.885,.166,0x526962,40);
    b.cyl(0,.192,0,12.271,12.282,.04,0xfff0ce,40);
    b.cyl(0,.226,0,11.754,11.762,.035,0x526962,40);
    for(let s of both)b.box(s*2.569,.263,0,1.199,.035,10.472,0xfbf8e4);
    b.box(0,.264,0,4.338,.047,1.321,0xfff4da);
    for(let i=0;i<18;i++)b.cyl(Math.sin(i*TAU/18)*14.4,.267,Math.cos(i*TAU/18)*14.4,.129,.19,.319,0x73dd90,7,S.lamp);
  });
  b.in(2092.6,pad,-2057.1,.621,()=>{
    // Rooftop emergency asphalt forecourt, pedestrian walkways and green roof.
    const flatQuad=(pts,y,col,tex,rep=4)=>b.face(
      [pts[0][0],y,pts[0][1]],[pts[1][0],y,pts[1][1]],
      [pts[2][0],y,pts[2][1]],[pts[3][0],y,pts[3][1]],col,tex,
      [pts[0][0]/rep,pts[0][1]/rep,pts[1][0]/rep,pts[1][1]/rep,pts[2][0]/rep,pts[2][1]/rep,pts[3][0]/rep,pts[3][1]/rep]
    );
    flatQuad([[28.6,-60.75],[28.6,55.2],[66.8,63.2],[66.8,-60.75]],.024,0x5e6066,S.asphalt,3.2);
    // Raised pedestrian apron along the emergency drop-off and south walkway.
    flatQuad([[22.2,-15],[22.2,35.5],[29.2,35.5],[29.2,-15]],.052,0xd8d2c6,S.sidewalk,2.2);
    flatQuad([[-43.5,22.2],[-43.5,24.8],[29.2,35.5],[29.2,31.2]],.046,0xd5cfc2,S.slabs,2.6);
    // Low sedum green roof strip west of the helipad, clear of the landing circle.
    flatQuad([[-45.5,-19.2],[-45.5,14.5],[-22.5,14.5],[-22.5,-19.2]],.024,0x769650,S.grass,5);
    // Zebra bars across the three emergency forecourt crossings.
    for(const u of [34,49,61.5]){
      for(let k=-2;k<=2;k++)b.box(u+k*.85,.034,33,.42,.016,2.8,0xf3efe4);
    }
    // Emergency drop-off and covered pedestrian connection to the wards.
    b.box(19.51,2.411,11.2,6.06,4.873,38.0,0xe5e5e2,S.stone);
    b.box(19.51,4.763,11.2,6.432,.396,38.64,0xc8cdce);
    b.in(22.54,.031,11.2,-Math.PI*.5,()=>{
      b.box(0,3.728,2.852,33.441,.425,5.756,metal);
      b.box(0,4.248,5.716,24.876,1.123,.243,0xa73536);
      letters(b,0,4.264,5.844,11.114,.826,56);
      for(let j=-1;j<=1;j++){
        slidingDoors(b,j*8.342,0,.146,5.481,3.181,frameGrey);
        b.box(j*8.342,3.471,3.363,2.584,.087,.33,0xf5ebca,S.lamp);
      }
      for(let j of both)b.box(j*15.163,1.876,5.226,.34,3.886,.387,white);
      for(let j=-5;j<=5;j++)bollard(b,j*2.941,.029,5.915);
    });
    // Perimeter safety railings following the exact podium outline,
    // leaving only the two north viaduct mouths open.
    const padRing=w.byId.get(helipad)?.rings[0];
    if(padRing){
      const cs=Math.cos(.621),sn=Math.sin(.621);
      const toUV=(x,z)=>{const X=x-2092.6,Z=z+2057.1;return [X*cs+Z*sn,-X*sn+Z*cs]};
      const railSpan=(a,v,c,d)=>{
        const len=Math.hypot(c-a,d-v);
        if(len<.2)return;
        const n=Math.max(1,Math.ceil(len/2.64));
        for(let h of [.426,.776,1.123])b.beam([a,h,v],[c,h,d],.068,.068,metal);
        for(let j=0;j<=n;j++)b.cyl(a+(c-a)*j/n,.564,v+(d-v)*j/n,.049,.063,1.145,0xa5adac,6);
      };
      for(let i=0;i<padRing.length;i+=2){
        const j=(i+2)%padRing.length;
        const [au,av]=toUV(padRing[i],padRing[i+1]),[bu,bv]=toUV(padRing[j],padRing[j+1]);
        if(av<-58&&bv<-58&&bu-au>40){
          for(const [u0,u1] of [[au,30.8],[37.2,58.6],[65.0,bu]])railSpan(u0,(av+bv)*.5,u1,(av+bv)*.5);
        }else railSpan(au,av,bu,bv);
      }
    }
    for(let k=0;k<8;k++){
      const v=-10.371+k*7.433;
      for(let u of [38.53,54.785])b.box(u,.038,v,5.247,.024,.13,0xe6e1d9);
    }
    for(let v of [-10.6,20.72,53.01]){
      b.box(25,.058,v,2.67,.06,.183,0xece6de);
    }
    for(let j of [0,1,2])roofServices(b,19.51,4.99,-1.8+12.6*j,Math.PI*.5,2);
  });
  hospitalEntrance(b,w,y);
  roofServices(b,2148,y+24.862,-1976,A,8);
  roofServices(b,2107,y+24.91,-1888,A,7);
  for(let [u,v] of [[-12.31,34.38],[12.68,38.45],[24.35,22.76],[51.781,29.266]]){
    const [x,z]=xy(u,v);
    if(w.blocked(x,z,.65))continue;
    streetLight(b,x,w.height(x,z),z,A,6.26);
  }
}
export function registerHospital(w,site,remove){
  for(let id of [1376497152,1376497301,1376496934]){
    const h=w.byId.get(id);
    if(h){h.height=3.384;h.floors=1;h.roof=false;h.style={color:0xe9e6df,trim:grey,tex:S.stone,modern:true,shop:-1,shutter:false,balconies:false}}
  }
  const head=w.byId.get(bulkhead);
  if(head){head.ground=w.hospitalDeck;head.height=3.5;head.floors=1;head.roof=false}
  remove(atrium,clinic,pavilion,helipad,bulkhead,...wards,144906778,144905877,385459957);
  site(2121,-1939,526,hospital);
}

