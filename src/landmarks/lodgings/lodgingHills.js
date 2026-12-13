import {S} from '../../render/surfaces.js';
import {tint} from '../../render/geometry.js';
import {words} from '../../render/lettering.js';
import {building} from '../../scenery/modernkit.js';
import {both,hipRoof,pediment,windowArch} from '../../scenery/architecture.js';
import {gold,pearl,iron,granite,boxTree,wallLamp,canopy,plaque,lobbyGlass,
  hotelSign,grille,sash} from './lodgingDetails.js';

// On the Bom Jesus hillside an entrance and the far end of the same
// building can differ by nearly three floors. All sills use the entrance
// datum. Openings below the local slope are omitted from the uphill wall.
// https://en.hoteisbomjesus.pt/our-hotels/
// https://www.hoteisbomjesus.pt/hotel-do-elevador-em-braga/
export const mountainHotels={
  n6900349856:{key:'templo',H:12.817,pitch:4.09,wall:0xf8f2e7,stone:0xc2b7a3,frame:0x3e596b,roof:0xae5d45},
  n6900425785:{key:'lago',H:7.019,pitch:3.393,wall:0xf3d78f,stone:0xd9c298,frame:0x8e3833,roof:0xbe5c3c},
  n6900425802:{key:'elevador',H:10.966,pitch:3.58,wall:0xf6ebd0,stone:0xcaba9f,frame:0x5d4533,roof:0xb45a39},
  n6900425803:{key:'parque',H:8.802,pitch:4.227,wall:0xfff9f0,stone:0xb9ae9d,frame:0x434844,roof:0xa6533b},
};

function windows(b,w,f,p,d,i,x,z,a,inner,bottom){
  const front=(2*i+2)%f.h.rings[0].length===f.s.edge;
  const {key,H,pitch,stone,frame}=p;
  const parque=key==='parque',lago=key==='lago',templo=key==='templo';
  const base=(f.s.tx-x)*Math.cos(a)+(f.s.tz-z)*Math.sin(a);
  const local=u=>w.height(x+Math.cos(a)*u,z+Math.sin(a)*u)-f.y;
  const W=d*.5;
  const count=Math.floor(d/(lago?2.846:3.158)+.5);
  const spacing=d/count;
  const n=Math.floor((H-bottom)/pitch+.25);
  for(let j=1;j<=n;j++){
    const y=H-.287-j*pitch;
    if(y<bottom)break;
    b.box(0,y,.033,d+.048,.142,.135,stone);
  }
  b.box(0,H-.309,.093,d+.129,.206,.229,tint(stone,1.093),S.granite);
  b.box(0,H-.152,.064,d+.164,.085,.315,0x896654);
  if(d<1.949)return;
  for(const sign of both){
    const u=W*sign;
    const low=local(u)-.593;
    if(low>H-.433)continue;
    b.box(u-sign*.1,(H+low)*.5,.034,.202,H-low,.223,stone,S.ashlar);
    if(d>6.594)b.cyl(u-sign*.293,(H+low)*.5,.202,.048,.048,H-low,0x675b48,6);
  }
  for(let j=0;j<count;j++){
    const u=spacing*(j+.5)-W;
    const lo=local(u);
    // Keep the glazed entrance and Panorâmico's separate shopfront clear.
    const door=front&&Math.abs(u-base)<2.57;
    const terrace=key==='elevador'&&i===5;
    let foot=H-.277;
    for(let k=0;k<n;k++){
      const y=H-.331-(k+.5)*pitch;
      const tall=parque||templo;
      const height=tall?2.094:1.602;
      const width=Math.min(spacing-.734,lago?1.445:1.247);
      if(y-height*.5<lo+.122||width<.53)break;
      if((door&&y<3.849)||(terrace&&y<lo+2.842))break;
      foot=y-pitch*.5;
      if(front||d>10&&(parque||templo||key==='elevador'&&i===17)){
        sash(b,u,y,.053,width,height,stone,frame,(k+j)%5===0);
        if(k===0&&(templo||parque)){
          b.box(u,y+height*.5+.169,.161,width+.549,.157,.186,stone);
          b.box(u,y+height*.5+.28,.166,.207,.326,.219,tint(stone,1.122));
        }
        if(y>lo+3.095&&(front&&!lago||templo&&i===10||parque&&i===2)){
          grille(b,u,y-height*.5-.108,.17,width+.597,.415,iron);
        }
      }else{
        b.panel(u,y,.027,width+.359,height+.364,stone,S.granite);
        b.panel(u,y,.048,width+.168,height+.153,frame);
        b.panel(u,y,.063,width,height,pearl,(k+j)%5?S.window:S.darkWindow);
        b.box(u,y-height*.5-.098,.074,width+.335,.131,.17,stone);
      }
    }
    const toe=Math.min(foot+.089,lo+1.732);
    if(toe>bottom+.097&&!door&&!terrace)b.panel(u,(toe+bottom)*.5,.021,
      spacing+.011,toe-bottom,0x9c8b7a,S.ashlar,spacing/2.09,(toe-bottom)/2.09);
  }
}
function dormer(b,x,y,z,tone){
  b.box(x,y+.568,z,1.929,1.433,2.52,pearl,S.stucco);
  pediment(b,x,y+1.273,z+1.214,2.003,.617,.171,tone);
  sash(b,x,y+.61,z+1.277,1.007,.856,granite,iron);
  hipRoof(b,x,y+1.337,z,2.203,2.792,.612,tone);
}
function roofline(b,p){
  const {H,roof}=p;
  const wing=(x,z,W,D,rise,angle=0)=>b.in(x,H+.041,z,angle,()=>{
    hipRoof(b,0,0,0,W,D,rise,roof);
  });
  switch(p.key){
    case 'parque':{
      wing(.127,-11.327,43.72,23.53,3.535,.015);
      for(const side of both){
        wing(15.979*side,-.715,12.312,8.969,2.091);
        dormer(b,side*15.989,H+.835,.911,roof);
        b.box(10.714*side,H+2.148,-8.981,.939,2.385,1.219,pearl);
        b.box(10.714*side,H+3.401,-8.981,1.107,.194,1.381,granite);
      }
      break;
    }
    case 'lago':
      wing(-3.247,-8.003,26.787,16.851,2.746);
      wing(18.248,-11.965,23.935,8.493,1.844);
      wing(38.872,-13.264,31.257,10.211,2.179);
      b.cyl(52.534,H+1.034,-13.161,.639,5.119,2.106,roof,11,S.roof);
      break;
    case 'templo':
      wing(-6.878,-5.168,34.415,10.919,2.116);
      wing(-6.14,-21.179,16.758,27.736,2.702);
      wing(14.243,-12.213,9.246,15.518,1.804);
      b.box(-2.844,H+1.638,-5.014,.931,2.092,1.136,pearl);
      break;
    case 'elevador':
      wing(11.147,-6.219,54.584,13.114,2.512,-.009);
      wing(26.091,.108,21.385,6.311,1.284);
      b.cyl(37.618,H+1.203,-6.753,.019,5.307,2.404,roof,14,S.roof);
      b.cyl(-15.657,H+.988,-6.161,.01,3.756,1.914,roof,12,S.roof);
      break;
  }
}
function entrance(b,f,p){
  const {s,floor}=f,{key,frame,stone}=p;
  const templo=key==='templo',elevador=key==='elevador',lago=key==='lago';
  const deep=elevador?0x58432f:frame;
  const width=templo?3.215:lago?2.335:2.722;
  b.box(0,1.451,.071,4.728,4.004,.241,stone,S.ashlar);
  lobbyGlass(b,0,0,.215,width,2.561,deep,gold);
  for(const sign of both){
    const x=sign*1.936,lo=floor(x)-.475;
    b.box(x,(3.318+lo)*.5,.215,.397,3.318-lo,.481,stone,S.granite);
    b.box(x,3.288,.237,.604,.22,.555,tint(stone,1.137));
    wallLamp(b,x,2.041,.522,iron);
    const u=sign*2.445;
    boxTree(b,u,floor(u,.772),.772,lago?0x783c28:iron,templo||elevador);
  }
  plaque(b,-1.906,1.304,.455,s,deep);
  if(elevador){
    const W=5.634;
    b.face([-W*.5,2.898,2.503],[W*.5,2.898,2.503],[W*.5,3.671,.08],[-W*.5,3.671,.08],
      0xfff6df,S.canopy,[0,0,3.621,0,3.621,1,0,1]);
    for(const a of both)b.beam([W*.482*a,2.791,2.483],[W*.482*a,2.401,.326],.044,.056,iron);
    hotelSign(b,0,2.693,2.491,W,.515,'HOTEL  DO  ELEVADOR',deep,gold,2);
  }else if(templo){
    // Curved glass over the limestone portal.
    for(let i=0;i<14;i++){
      const pt=(j,z)=>[-2.641*Math.cos(j*Math.PI/14),2.755+.887*Math.sin(j*Math.PI/14),z];
      const a=pt(i,.169),c=pt(i+1,.169),d=pt(i+1,2.512),e=pt(i,2.512);
      b.face(a,c,d,e,tint(0x578598,i%2?1.082:.934),S.glass);
      b.beam(d,e,.068,.071,deep);
      if(!(i%2))b.beam(a,e,.045,.052,deep);
    }
    hotelSign(b,0,2.897,2.561,5.191,.556,'HOTEL  DO  TEMPLO',deep,gold,2);
  }else{
    canopy(b,0,2.991,.217,5.168,1.731,deep,gold,.526);
    words(b,0,2.991,1.975,4.619,.318,lago?'HOTEL  DO  LAGO':'HOTEL DO PARQUE',pearl,2,2.036);
    if(!lago){
      for(const a of both)windowArch(b,a*1.567,3.564,.111,.392,.603,stone,.113);
      b.box(0,3.586,.213,2.171,.331,.474,stone);
      b.box(0,3.786,.228,2.427,.126,.583,tint(stone,1.102));
    }
  }
}

export function mountain(b,w,f,p){
  const {s,h,y}=f;
  building(b,w,h,y,p.H,p.wall,{trim:p.stone,roof:p.roof,face:(...args)=>windows(b,w,f,p,...args)});
  b.in(s.tx,y,s.tz,s.a,()=>{
    roofline(b,p);
    entrance(b,f,p);
  });
}
