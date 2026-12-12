import {S} from './surfaces.js';
import {both,stone,light,dark,iron,windowArch,hipRoof,statue,pillar,herald} from './architecture.js';
import {building,curtain,slidingDoors,roofServices,railing,metal,black} from './modernkit.js';
import {words} from './lettering.js';

function shopping(b,w){
  const y=w.height(234.65,-206.45),shell=0xefe9d9,trim=0xada491;
  building(b,w,121590171,y,16.58,0xbfb8ab,{trim,roof:0x9a9a91,tex:S.stone,
    face:(l,i,x,z,a,inner,low)=>{
      if(i!==23){
        const N=Math.max(1,Math.round(l/4.15));
        if(l>6.2)for(let k=0;k<N;k++){
          const u=l*((k+.5)/N-.5);
          for(let j=0;j<(i===15?1:2);j++){
            b.box(u,14.481-3.54*j,.025,l/N-.721,1.906,.137,trim);
            b.panel(u,14.481-3.54*j,.1,l/N-.889,1.73,0x354953,S.glass);
            b.panel(u,14.481-3.54*j,.111,.077,1.73,trim);
          }
        }
        b.box(0,9.247,.052,l,.364,.141,0x928e85);
        return;
      }
      // A deep loggia over the row of glass doors on Avenida Central.
      curtain(b,0,-.11,.106,l-.68,3.911,14,1,black,0x3e544f);
      for(let j of both)slidingDoors(b,j*2.83,.014,.225,4.604,2.964,metal);
      for(let j=-2;j<=2;j++){
        const X=(l-.812)*j*.25;
        b.cyl(X,1.65,.527,.273,.282,4.343,0xbdb9ad,12,S.stone);
        b.cyl(X,.372,.527,.295,.324,1.323,0x87857c,12,S.granite);
        b.cyl(X,3.457,.527,.32,.32,.736,metal,12);
        b.cyl(X,3.065,.527,.316,.316,.075,black,12);
      }
      b.box(0,3.491,.34,11.41,.63,.36,0x464c43);
      words(b,0,3.424,.533,10.891,.313,'CENTRO COMERCIAL  ·  BRAGA SHOPPING',0xf3ebd5,1,3.175);
      for(let j=0;j<3;j++){
        const Y=4.18+j*4.108;
        curtain(b,0,Y,.132,l-.418,4.12,15,1,0x7d7a71,0x3f5154);
        for(let k=0;k<=7;k++){
          const X=(l-.315)*(k/7-.5);
          b.box(X,Y+1.972,.87,.221,4.064,.507,shell,S.stone);
          if(k<7)b.box(X+1.677,Y-.57,.928,.274,.056,.274,0xffd69f,S.lamp);
        }
        b.box(0,Y+.347,.597,l+.06,1.753,1.43,shell,S.stone);
        b.box(0,Y+1.231,.602,l+.23,.117,1.51,trim);
        for(let k=0;k<15;k++)b.panel((k-7)*l/15,Y+.348,1.316,.012,1.769,trim);
      }
      b.box(0,16.361,.628,l+.141,.496,1.49,shell);
      b.box(0,16.631,.659,l+.19,.091,1.64,trim);
      b.box(-l*.5+.168,9.762,1.933,.223,10.332,1.16,0xd7d3b8);
      for(const side of both){
        b.in(-l*.5+.168,9.762,1.933,side*Math.PI*.5,()=>{
          for(const [k,ch] of Array.from('bragashopping').entries()){
            words(b,0,4.623-k*.751,.124,1.013,.765,ch,0x2a4157,1);
          }
        });
        b.box(-l*.5+.17,9.854+side*4.54,1.565,.203,.121,.995,black);
      }
      words(b,0,4.402,1.334,16.424,.83,'bragashopping',0x1e3851,1);
    }
  });
  roofServices(b,230.45,y+16.58,-220.6,-.137,4);
  roofServices(b,216.76,y+16.58,-342.6,.062,5);
}

function pavilion(b,w){
  const y=w.height(252.57,-138.4);
  building(b,w,108153355,y,4.017,0x5c5144,{roof:0xc2bfb2,tex:S.stone,trim:0xbcbbb0,
    face:(d,i,x,z)=>{
      const lo=w.height(x,z)-y;
      if(i!==12){
        curtain(b,0,lo+.193,.088,d-.026,3.01-lo,Math.ceil(d/1.48),1,0x243b35,0x435d61);
        b.box(0,(lo-.37),.066,d+.025,1.24,.237,0x64533a,S.stone);
        b.box(-d*.5,1.647,.182,.159,3.614,.22,0x625746);
      }
      b.box(0,3.52,.243,d+.18,.736,.584,0x224438);
      b.box(0,3.171,.302,d+.215,.097,.642,0xa29173);
      b.box(0,3.983,.271,d+.137,.173,.669,0xb1b5b0);
      if(d>5.52||i===0)words(b,0,3.47,.554,d-.428,.442,'McDonald’s',0xfff9d9,1);
      else if(i===17||i===8)words(b,0,3.454,.563,1.38,.503,'M',0xfcd04a,1);
    }
  });
  b.in(252.3,y,-144.531,-.081,()=>{
    b.box(0,4.031,0,15.637,.241,6.835,0xe3e0d9);
    b.box(0,4.161,0,12.432,.141,5.742,0xa39e91);
    for(let i=0;i<6;i++)b.box(1.742,4.275,(i-2.5)*.81,5.85,.102,.016,metal);
  });
  roofServices(b,247.498,y+4.245,-144.139,-.075,1);
}

export function registerCentral(w,site,remove){
  remove(121590171,108153355,217954013);
  site(141,-215,282,bank);
  const caixa=w.byId.get(371187034);
  if(caixa){
    caixa.height=11.84;caixa.floors=3;
    caixa.style={color:0xe9e3d3,trim:stone,tex:S.stone,shop:-1,balconies:false,shutter:false};
  }
  const h=w.byId.get(108153355);
  if(h){h.height=4.016;h.floors=1;}
  site(221,-289,366,shopping);
  site(252,-145,238,pavilion);
}

// The Banco de Portugal branch turns the corner with a round drum above
// the two-storey stone façade. The square faces three large arched bays.
function bank(b,w){
  const y=w.height(134.42,-200.636);
  const granite=0xd2c3ad,pale=0xe6d9c2,ink=0x303e3f;
  function bay(u,width=2.356,door=false,narrow=false){
    const W=width;
    b.box(u,3.396,.065,W+.22,4.432,.141,dark,S.stone);
    if(door){
      b.panel(u,2.799,.158,W,5.51,0x443c32,S.door);
      b.box(u,5.52,.118,W+.66,.286,.381,light);
      for(let d=0;d<3;d++)b.box(u,.026+d*.108,.483-d*.1,W+.412,.146,.681-d*.09,granite,S.stone);
    }else{
      b.panel(u,3.402,.154,W,4.216,ink,S.glass);
      b.box(u,1.321,.174,W+.393,.171,.457,pale);
      for(let j=1;j<=6;j++)b.panel(u+W*(j/7-.5),3.29,.19,.037,4,iron);
      for(let k=0;k<4;k++)b.panel(u,2.372+k*.586,.2,W,.038,iron);
    }
    b.box(u,6.472,.155,W+.117,1.124,.233,light,S.stone);
    b.box(u,6.493,.281,W-.532,.929,.109,stone);
    b.ell(u,6.463,.406,.34,.391,.181,pale,8,4);
    if(narrow){
      b.box(u,9.698,.037,W+.201,4.518,.19,dark);
      b.panel(u,9.712,.136,W,4.431,ink,S.glass);
    }else{
      windowArch(b,u,7.46,.079,W,4.623,pale,.199,false);
      b.panel(u,9.173,.114,W,3.357,0x375261,S.glass);
      b.box(u,10.8,.192,W,.079,.084,iron);
      b.poly([[u-.125,12.004],[u+.125,12.004],[u+.215,12.476],[u-.215,12.476]],.27,.216,pale);
    }
    for(let k=0;k<3;k++)b.box(u+(k-1)*W*.282,9.495,.177,.053,k===1?4.219:3.935,.07,iron);
    b.panel(u,9.149,.217,W,.065,iron);
    railing(b,u,7.373,.443,W+.119,.89,ink);
  }
  building(b,w,217954013,y,13.787,granite,{trim:pale,roof:stone,tex:S.ashlar,
    face:(D,i)=>{
      for(let [H,T,L,C] of [[.556,1.14,.17,0xab9d87],[1.177,.172,.31,pale],[5.738,.147,.206,stone],[7.244,.331,.312,pale],[12.754,.244,.267,pale],[13.268,.163,.352,dark],[13.59,.316,.569,pale]]){
        b.box(0,H,L*.5-.07,D+.037,T,L+.24,C,S.stone);
      }
      b.box(0,14.119,-.07,D+.043,.86,.432,granite,S.ashlar);
      b.box(0,14.608,-.046,D+.113,.157,.56,pale);
      if(i===3)return;
      const front=i===2,n=front?3:Math.round((D-2.112)/3.48);
      const width=(D-(front?2.185:2.435))/n;
      const offset=front?.437:i===4?-.534:0;
      for(let j=0;j<=n;j++){
        const X=(j-n*.5)*width+offset;
        pillar(b,X,1.328,.172,.72,5.878,granite);
        pillar(b,X,7.359,.158,front?.685:.512,5.302,granite);
        b.box(X,14.227,-.02,.593,1.194,.553,pale);
        if(j<n)bay(X+width*.5,front?2.723:1.55,j===1&&front,!front);
      }
    }
  });
  b.in(141.513,y,-215.251,-.093,()=>hipRoof(b,0,14.17,-.16,18.271,29.037,3.135));
  b.in(135.706,y,-203.16,.711,()=>{
    b.cyl(0,6.663,0,3.382,3.396,14.261,granite,28,S.ashlar);
    b.cyl(0,15.606,0,3.241,3.25,4.565,stone,28,S.stone);
    for(let h of [1.32,5.799,7.219,12.75,13.065,13.607,15.633,17.716,18.074]){
      b.cyl(0,h,0,h>14?3.446:3.637,h>14?3.372:3.451,h===13.607?.411:.215,pale,28);
    }
    for(let j of [-1,0,1])b.in(0,0,0,j*.571,()=>{
      b.in(0,0,3.381,0,()=>bay(0,1.227,false,true));
      pillar(b,.817,1.379,3.276,.276,5.667,light);
      pillar(b,.817,7.382,3.25,.283,5.251,pale);
    });
    b.box(0,16.716,3.01,4.285,1.904,.623,pale,S.stone);
    for(let [line,h,sz] of [['BANCO',17.23,.416],['DE',16.683,.237],['PORTUGAL',16.12,.446]]){
      words(b,0,h,3.335,4.041,sz,line,0x766c62,2,3.21);
    }
    b.lathe(0,18.071,0,[[0,3.311],[.283,3.141],[1.151,2.861],[2.381,1.717],[2.62,1.073],[2.889,.769],[3.082,.755],[3.15,.452],[3.78,.44],[3.945,.61],[4.155,.414],[4.34,.19]],granite,21);
    herald(b,0,18.943,3.162,1.226);
    for(let side of both){
      b.in(side*1.516,18.294,2.584,-side*.451,()=>statue(b,0,0,0,1.029,0x3e5651));
    }
    b.cyl(0,23.281,0,.033,.061,2.253,iron,8);
  });
}

