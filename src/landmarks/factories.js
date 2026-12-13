// Rua Max Grundig, Lomar. The official plot diagram separates Bosch's nº 2
// corner office and its nº 35 production site from Aptiv and FEHST.
// https://emas.apambiente.pt/sites/default/files/files/emas/declaracoes/DA_2024.pdf#page=19
// https://www.fehstgroup.com/pt/contacts/
// https://www.cm-braga.pt/pt/0201/home/noticias/item/item-1-7781
// https://media.ominho.pt/2026/09/aptiv-760x399.jpg
// https://www.cgtp.pt/images/images/2020/05/20200525Aptiv-Braga-arquivo.jpg
// https://alumni.uminho.pt/pt/news/Paginas/Out2017_Noticias/bosch1.jpg
// Building geometry follows OpenStreetMap and DGT's 2015–25 orthophoto
// series. These are individually modelled facades. No photos are shipped.
import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {building,curtain,slidingDoors,roofServices} from '../scenery/modernkit.js';
import {industrialPoint as point,industrialAngle as angle} from '../scenery/factoryParking.js';
import {factoryGround} from './factoryGround.js';

const white=0xeeeef0,steel=0xa9b0b4,black=0x222a31,glass=0x233d4a;
const hallData=[
  [533483954,9.413,'aptiv'],[939549119,7.782,'design'],[533483942,10.717,'fehst'],
  [533483939,11.38],[533483940,11.68,'works'],[533483960,10.36],[1482157345,10.28],
  [533483955,12.76],[533483962,13.43],[1482157362,15.77,'research'],
  [533483966,9.75],[533483967,9.78],[533483968,10.27,'reception'],
  [533483959,7.15],[533483957,9.75],[1482157358,15.24],[1482157359,9.22],
];

export function registerFactories(w,site,bosch,pv){
  for(const [id,H,role] of hallData){
    const h=w.byId.get(id);
    if(!h)continue;
    h.special=true;h.roof=false;h.height=H;
    h.style={color:role==='design'?0x55575a:0xd9dfe1};
    for(const c of w.colliders.query(h.x,h.z,1))if(c.rings===h.rings)c.height=H;
    site(h.x,h.z,Math.max(282,h.size+220),(b,w)=>hall(b,w,h,H,role,bosch,pv));
  }
  for(const h of w.buildings.query(-860,1743,170)){
    if(h.id||h.canopy||h.x>-710||h.z<1621)continue;
    h.height=Math.max(3.21,Math.min(6.498,h.height));
    h.roof=false;h.floors=h.height>4.7?2:1;
    h.style={color:0xc2cbcd,trim:0x98a0a5,tex:S.stone,shop:-1,balconies:false,shutter:false};
  }
  factoryGround(site);
}

function hall(b,w,h,H,role,bosch,pv){
  const y=h.ground;
  building(b,w,h,y,H,role==='design'?0x515254:role==='fehst'?0xadb4b7:0xe9ebeb,{
    trim:steel,tex:S.plain,roof:role==='fehst'?0x687378:0xe0dfd9,
    face:(L,i,X,Z,A)=>{
      if(L<1)return;
      const base=w.height(X,Z)-y;
      b.panel(0,base-.481,.014,L+.01,1.746,role==='design'?0x46484a:0x93999a,S.stone);
      b.box(0,H-.22,.039,L+.026,.286,.167,steel);
      const floor=u=>w.floor(X+u*Math.cos(A),Z+u*Math.sin(A),null)-y;
      if(role==='aptiv'&&(i===0||i===3))return aptiv(b,L,H,floor,i);
      if(role==='design')return studio(b,L,H,floor,i,bosch);
      if(role==='fehst'&&i===10)return fehst(b,L,H,floor);
      if(role==='reception'&&(i===0||i===3))return entrance(b,L,H,floor,i,bosch);
      if(role==='research'&&L>22)return laboratory(b,L,H,floor,i,bosch);
      if(role==='works'&&i===3)return production(b,L,H,floor,bosch);
      service(b,L,H,floor,i,h.id===1482157358);
    }
  });
  rooftop(b,w,h,y+H,pv);
}


export function aptivSign(b,x,y,z,width){
  const h=width*.196;
  words(b,x,y,z,width*.718,h,'A P T I V',0x101419,1,1.08);
  for(const s of [-1,1])b.ell(x+s*width*.451,y,z,.043*width,.043*width,.035,0xf65325,9,5);
}

function aptiv(b,L,H,floor,i){
  const east=i===3,corner=(east?-1:1)*L*.5;
  const n=Math.max(2,Math.round(L/2.884)),W=L/n;
  b.box(0,H-.764,.071,L+.068,1.428,.264,0x939999);
  b.box(0,4.24,.064,L+.029,.224,.269,0xd7d8d6);
  for(let k=0;k<L;k+=.413)b.panel(k-L*.5,H-.739,.211,.054,1.287,0x687278);
  for(let j=0;j<n;j++){
    const u=(j+.5-n*.5)*W,d=Math.abs(corner-u),low=floor(u);
    if(d>6.04&&(east||Math.abs(u+6.641)>5.281)){
      b.panel(u,6.099,.028,1.923,2.214,0x92979a);
      b.panel(u,6.162,.041,1.64,1.974,0x45535b,S.glass);
      b.panel(u,6.942,.054,1.631,.208,j%5===1?0x7e898c:0xc2c5bd);
      b.panel(u,5.761,.057,1.617,.072,0xbec5c8);
      b.box(u,5.039,.094,1.925,.087,.221,steel);
    }
    if(d<6.116||east&&j===4){
      if(d<3.19)slidingDoors(b,u,low+.049,.103,W-.063,3.376,black);
      else curtain(b,u,low+.099,.08,W+.01,3.42,2,1,black,glass);
    }else if(j%7!==3){
      b.panel(u,low+2.068,.022,W-.883,1.825,glass,S.glass);
      b.panel(u,low+2.118,.046,.062,1.826,steel);
    }else{
      b.panel(u,low+1.303,.035,1.19,2.628,0x505c60);
      b.panel(u,low+1.751,.054,.913,1.032,black,S.glass);
    }
    if(d<19||!east&&u>33.1){
      b.box(u,3.871,1.382,W+.02,.163,2.734,0xbbc5c6,S.stone);
      b.beam([u,3.12,.021],[u,3.748,2.46],.091,.081,steel);
    }
  }
  b.box(corner+(east?3.081:-3.081),6.152,.174,6.15,3.672,.32,white);
  aptivSign(b,corner+(east?3.081:-3.081),6.896,.356,4.612);
  if(east)return;
  // Paired upper window banks are interrupted by the tall central pier.
  const x=-6.66;
  for(let i=0;i<29;i++)b.panel(x+(i-14)*.337,5.991,.126,.069,3.282,0xb7b9ba);
  for(const s of [-1,1]){
    b.box(x+s*7.796,H+1.761,-1.039,.195,4.632,.234,0x788487);
    b.beam([x+s*7.796,H,-5.631],[x+s*7.796,H+2.341,-1.039],.129,.187,steel);
  }
  b.box(x,H+2.683,-.966,18.86,4.368,.256,0xf7f7f1);
  aptivSign(b,x,H+2.651,-.808,17.119);
}

function studio(b,L,H,floor,i,bosch){
  const wall=0x5e5f61;
  for(let j=0;j<L;j+=1.19)b.panel(j-L*.5,H*.529,.028,.027,H-.58,0x36393d);
  if(i===4||i===0){
    const s=i===4?1:-1,x=s*(L*.5-14.02);
    bosch(b,x,H-1.865,.218,.897);
    b.box(s*(L*.5-6.137),4.983,.082,5.734,4.23,.181,0x383c3e);
    for(let k=0;k<8;k++)b.panel(s*(L*.5-6.137),3.258+k*.501,.193,5.582,.052,0x2d3031);
    const u=-s*(L*.5-10.882),low=floor(u);
    curtain(b,u,low+.15,.036,17.712,3.363,11,1,black,0x41494b);
    slidingDoors(b,u+s*5.228,floor(u+s*5.228)+.02,.127,3.95,3.286,0x646869);
    b.box(u,low+3.606,.544,18.273,.156,1.206,wall);
    if(i===4)words(b,u+.337,4.371,.136,4.127,.37,'BOSCH   2',white,1);
  }else if(L>14){
    for(let j=-1;j<=1;j++)b.panel(j*L*.311,2.599,.054,L*.267,2.175,0x343d46,S.glass);
  }
}

function fehst(b,L,H,floor){
  for(let k=0;k<21;k++){
    const x=(k-10)*L/21;
    b.panel(x,5.811,.034,L/21-.213,2.187,0x354752,S.glass);
    b.box(x-L/42,4.818,.096,.117,9.24,.215,steel);
  }
  const u=-7.509;
  b.box(u,8.993,.113,15.106,2.66,.314,0x364557);
  words(b,u,9.27,.298,8.921,1.31,'FEHST',white,1,1.343);
  words(b,u,8.159,.298,6.311,.308,'COMPONENTES',0xcddee2,1);
  b.box(9.712,2.213,.113,8.214,4.56,.418,0x435869);
  slidingDoors(b,9.712,floor(9.712)+.027,.399,4.692,3.216,metalBlue);
  b.box(9.712,3.879,1.219,9.324,.243,2.584,metalBlue);
  words(b,13.128,2.451,.451,.389,.484,'9',white,1);
  for(let x of [-35,23.71,33.78]){
    b.box(x,floor(x)+2.056,.054,5.538,4.113,.211,0x788897);
    for(let j=0;j<16;j++)b.panel(x,floor(x)+.171+j*.241,.175,5.352,.04,0x495864);
  }
}
const metalBlue=0x536d7a;

function entrance(b,L,H,floor,i,bosch){
  const front=i===0,y=H-4.392,low=floor(0);
  curtain(b,0,y,.09,L-.342,2.322,Math.ceil(L/1.647),1,0x111c26,glass);
  b.box(0,y+.031,.122,L-.138,.115,.296,black);
  b.box(0,y+2.322,.12,L-.085,.137,.251,steel);
  for(let k=0;k<L;k+=.398)b.panel(k-L*.5,H-1.049,.021,.036,1.824,0xc3c7c7);
  for(let j=0;j<L-3.148;j+=3.208){
    const x=j+1.604-L*.5;
    if((j*7|0)%5<2)for(let k=0;k<10;k++)b.panel(x,y+.185+k*.216,.148,3.047,.118,0x60696e);
  }
  if(front)bosch(b,L*.5-7.914,H-1.161,.161,.731);
  const x=front?L*.5-19.471:0;
  curtain(b,x,low+.331,.081,front?38.722:L-.318,3.071,front?23:14,1,black,glass);
  if(front){
    const u=L*.5-15.282;
    slidingDoors(b,u,floor(u)+.037,.235,5.633,3.39,black);
    b.box(u,3.823,1.49,18.462,.32,3.082,metalBlue);
    b.box(u-4.38,1.671,.612,1.805,3.225,.221,0xe9e9e3);
    words(b,u-4.38,2.927,.735,1.491,.283,'BOSCH',0xbb1120,1);
    for(let j=0;j<6;j++){
      b.panel(u-4.38,2.423-j*.33,.731,1.557,.286,j%2?0xa9ada7:0xbcbebd);
      b.box(u-5.06,2.423-j*.33,.742,.163,.281,.036,0xe6be38);
    }
    for(let k=0;k<6;k++){
      const U=-L*.5+4.068+7.61*k;
      b.panel(U,2.481,.04,6.984,1.474,glass,S.glass);
      b.box(U,3.207,.134,7.211,.119,.486,steel);
    }
  }
}

function laboratory(b,L,H,floor,i,bosch){
  const end=i===0;
  for(let k=1;k<L;k+=2.431)b.panel(-L*.5+k,H*.52,.015,.029,H-.544,0xb3bcbe);
  for(let j=0;j<3;j++){
    const y=1.293+4.552*j;
    curtain(b,0,y,.095,L-.294,2.537,Math.ceil(L/1.761),1,0x16212b,0x223946);
    b.box(0,y+2.521,.133,L,.183,.431,black);
    if(j===1)for(let k=0;k<8;k++)b.panel(0,y+.158+k*.301,.161,L-.776,.096,0x25292e);
  }
  if(end){
    bosch(b,-L*.5+9.449,H-1.599,.227,.871);
    const x=3.352;
    slidingDoors(b,x,floor(x)+.021,.312,6.061,3.828,black);
    b.box(x,4.244,1.941,11.336,.29,3.898,white);
    for(const s of [-1,1])b.box(x+s*5.489,2.094,3.586,.139,4.211,.177,steel);
  }
}
function production(b,L,H,floor,bosch){
  curtain(b,0,H-4.951,.067,L-.304,2.289,Math.ceil(L/1.675),1,black,glass);
  bosch(b,0,H-1.66,.189,.863);
  slidingDoors(b,9.611,floor(9.611)+.07,.139,4.736,3.478,steel);
  b.box(9.611,3.652,1.081,9.256,.246,2.184,steel);
  for(let k=-2;k<1;k++)b.panel(k*8.15,2.118,.062,7.161,1.934,glass,S.glass);
}


function service(b,L,H,floor,edge,store){
  if(L<4)return;
  const n=Math.max(1,Math.floor(L/9.937)),d=L/n;
  for(let k=0;k<n;k++){
    const u=(k+.5-n*.5)*d,y=floor(u);
    b.box(u-d*.5,H*.529,.038,.135,H*.938,.181,steel);
    b.panel(u,H-1.446,.042,d-.67,.814,glass,S.glass);
    const dock=store&&(edge===2||edge===3||edge===16);
    if((k+edge)%4!==2&&!dock||d<5.4)continue;
    b.box(u,y+2.151,.053,5.299,4.421,.253,black);
    b.panel(u,y+2.171,.194,4.643,4.025,0xb7babe);
    for(let i=0;i<10;i++)b.panel(u,y+.317+i*.379,.21,4.683,.045,0x758087);
    for(let j=-1;j<2;j++)b.panel(u+j*1.38,y+2.569,.234,1.083,.372,glass,S.glass);
    b.box(u,y+4.498,.539,5.824,.164,1.346,metalBlue);
    if(dock)for(let s of [-1,1])b.box(u+s*2.347,y+.466,.29,.327,.932,.429,0xd7b039);
  }
}
function rooftop(b,w,h,y,pv){
  const cells=[
    [533483954,31.72,-9.6,55.132,103.654,15],
    [533483939,213.72,-74.636,49.459,73.317,9],
    [533483940,211.151,17.392,45.643,101.112,13],
    [1482157345,144.12,137.461,47.416,57.22,7],
    [533483960,211.532,146.412,72.614,91.534,10],
    [1482157358,433.31,346.7,51.561,232.621,22],
    [1482157358,391.18,343.83,31.31,182.662,18],
    [1482157358,357.26,237.42,61.161,46.733,5],
  ];
  for(const [id,u,v,W,D,n] of cells){
    if(id!==h.id)continue;
    const [x,z]=point(u,v);pv(b,x,y,z,angle,W,D,n,id===1482157358?1:2);
  }
  if(h.id===1482157362||h.id===533483955||h.id===533483962||h.id===533483942){
    const u=h.id===1482157362?380.981:h.id===533483942?164.099:328.77;
    const start=h.id===1482157362?1:h.id===533483942?-1:h.id===533483962?104.116:-22.087;
    for(let j=0;j<4;j++){
      const [x,z]=point(u,start+j*15.551);
      roofServices(b,x,y+.151,z,angle,3);
      if(j<3)b.in(x,y,z,angle,()=>b.box(0,.348,7.919,1.721,.432,14.982,0xb3b6b4,S.stone));
    }
  }
}

