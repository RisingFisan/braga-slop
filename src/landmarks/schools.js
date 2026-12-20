import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {TAU,frame,inside} from '../core/math.js';
import {bench,planter,tree,bollard} from '../scenery/props.js';
import {both,hipRoof,slate,iron,stone,circle,stoneDoor,balusters} from '../scenery/architecture.js';
import {building,curtain,letters,slidingDoors,metal,concrete,localFloor,forecourt,sapling,roofServices} from '../scenery/modernkit.js';
import {words} from '../render/lettering.js';

const pale=0xefece6, alum=0xa4a4a1, oxide=0xb2342d, darkGlass=0x283c4f;
const amarante=[170673431,1106660558,170673515,170673334,1106660559,1106660560,1378623739,1378623740];
const maria=473728998;
const sampaio=[159965008,159966060,159965005];
const maximinos=[160379380,160379383,160380980,160380981,160380983,160380984,160380985,276193039];
const miranda=[276002401,384335094,809590928,809590929,809590930];
const diogo=[163831189,163831311,442753599,442753600];
const joao=[385467409,385467411,436604014];
const calouste=[479536577,479536579,479539553,479539555,479539556,479539557,479539558,479539559,1558365000];

function identification(b,x,y,z,width,height,index,c=0xfff9f0){
  if(index<=69) {
    letters(b,x,y+height*.226,z,width*.658,height*.37,64,c);
    letters(b,x,y-height*.174,z,width,height*.583,index,c);
  }else letters(b,x,y,z,width,height*.708,index,c);
}
function schoolSign(b,x,y,z,a,n,background=0x333f48,size=5.653){
  b.in(x,y,z,a,()=>{
    b.box(0,.587,0,size+.8,1.678,.736,0xb8b3a5,S.stone,2.4);
    b.box(0,1.495,.151,size+.324,1.598,.376,background);
    identification(b,0,1.487,.369,size-.224,1.17,n);
    for(let s of both)planter(b,s*(size*.5+.687),-.084,.045,70+s,1.042);
  });
}
function ribbon(b,d,base,h,n,frame=alum,blade=false,scale=1){
  if(d<1.516||base>h-1.654)return;
  const rows=Math.max(1,n),f=(h-base)/rows;
  const cols=Math.max(1,Math.round(d/1.82));
  const ww=(d-.62)/cols,v=Math.min(2.327,.53*f)*scale;
  for(let j=0;j<rows;j++){
    const y=base+(j+.53)*f;
    b.panel(0,y,.024,d-.36,v+.145,0x2d3539);
    for(let i=0;i<cols;i++){
      const x=(i+.5-cols*.5)*ww;
      const shade=(i+3*j)%7;
      b.panel(x,y,.054,ww-.087,v,tint(darkGlass,1.286-shade*.045),S.glass);
      if(ww>1.122)b.panel(x,y+v*.188,.076,ww-.084,.051,frame);
      if(blade&&(i+j*3)%9<2)b.panel(x,y+v*.221,.093,ww-.06,v*.59,0x8c938f);
    }
    b.box(0,y-v*.5-.099,.098,d-.13,.149,.246,frame);
    if(blade){
      for(let m=0;m<4;m++)b.box(0,y+v*.45-m*.132,.185,d-.163,.059,.322,frame);
      for(let i=1;i<cols;i+=3)b.box((i-cols*.5)*ww,y,.192,.068,v+.125,.293,frame);
    }
  }
}

function teach(b,w,id,levels,color,accent=alum,shades=false,exceptions=[],roof=0x989690,height=levels*3.89+.312){
  const block=typeof id==='number'?w.byId.get(id):id;
  const y=block.ground;
  building(b,w,block,y,height,color,{trim:accent,roof,arcade:3.825,face:(d,i,x,z,a,inner)=>{
    if(exceptions.includes(i))return;
    const floor=block.parts?3.825:w.height(x,z)-y;
    const n=block.parts?levels-1:levels;
    if(n>0&&d>2.301)ribbon(b,d,floor,height-.275,n,accent,shades);
  }});
}
function pergola(b,w,x,z,a,d,width=3.12,h=3.668,color=alum){
  const p=frame(x,z,a),y=w.height(x,z);
  b.in(x,y,z,a,()=>{
    b.box(0,h,0,width,.181,d,color);
    const n=Math.max(1,Math.round(d/6.123));
    for(let j=0;j<=n;j++){
      const v=d*(j/n-.5)*.945;
      for(let s of both){
        const u=(width/2-.157)*s,dy=w.height(...p(u,v))-y-.314;
        b.box(u,(dy+h)*.5,v,.135,h-dy,.151,0x62686c);
      }
      b.box(0,h-.136,v,width-.136,.143,.179,0x646661);
      b.box(0,h-.101,v+.734,1.04,.046,.202,0xffefcf,S.lamp);
    }
  });
}
function bikeRack(b,x,y,z,a,count=5){
  b.in(x,y,z,a,()=>{
    for(let i=0;i<count;i++){
      const u=(i-(count-1)*.5)*.843;
      for(let s of both)b.cyl(u,.398,.401*s,.029,.028,.89,metal,6);
      b.box(u,.831,0,.063,.071,.827,metal);
    }
  });
}
function gable(b,d,h,rise,length,c){
  const k=d/2;
  for(let v of [.033,-length])b.tri([-k,h,v],[k,h,v],[0,h+rise,v],c,S.stucco);
  for(let s of both){
    const u=s*(k+.399);
    b.face([0,h+rise+.12,.5],[u,h,.5],[u,h,-length-.521],[0,h+rise+.12,-length-.521],0x777e84,S.stone,[0,0,k/3,0,k/3,length/3,0,length/3]);
    b.beam([0,h+rise+.12,.436],[u,h,.436],.309,.323,pale);
  }
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=(i-1.5)*.823,y=h+.31+j*.752;
    circle(b,x,y,.095,.189,iron,10);
    circle(b,x-.023,y+.028,.098,.127,0x101821,10);
  }
}
function carlosAmarante(b,w) {
  teach(b,w,amarante[0],4,pale,0xdedfdc,true,[0],0x858586,15.2);
  const y=w.height(915.34,-105.289);
  b.in(915.75,y,-105.6,2.6307,()=>{
    ribbon(b,47.987,4.426,14.701,3,concrete,true,.87);
    for(let s of both)b.in(s*15.25,0,0,0,()=>ribbon(b,17.375,0,4.31,1,slate));
    curtain(b,0,-.301,.116,13.787,4.262,10,1,0x464e54);
    slidingDoors(b,.432,.012,.16,4.529,3.396);
    b.box(0,4.019,.872,16.076,.465,3.584,pale);
    b.box(0,5.646,.372,16.184,2.911,.817,0xe7e5df);
    letters(b,0,6.248,.791,7.342,.76,64,iron);
    letters(b,0,5.216,.791,13.662,1.366,66,iron);
    for(let s of both){
      b.box(s*7.655,1.687,2.183,.365,4.681,.269,alum);
      b.box(s*6.267,1.3,1.082,.555,3.792,2.126,0xe5e5e2);
      planter(b,s*5.263,0,1.482,73+s,.857);
    }
  });
  const rear=w.byId.get(amarante[1]);
  teach(b,w,rear,3,pale,0xcacbc8,true,[7],0x8f8e8d,11.86);
  b.in(911.1,rear.ground,-64.2,1.0722,()=>{
    gable(b,20.49,11.91,4.638,38.364,pale);
    curtain(b,0,-1.272,.146,3.416,12.436,2,3,0xd6d7d1,0x415b6e);
    for(let j=0;j<3;j++)b.box(0,j*3.914-.021,.149,20.286,.233,.247,0xf5f2e7);
    for(let u of [-9.877,-1.851,1.851,9.931])b.box(u,5.189,.071,.221,13.226,.146,0xdad7d0);
    letters(b,-7.577,5.051,.142,3.677,.415,64,iron);
    letters(b,-3.808,5.05,.142,3.535,.416,66,iron);
    slidingDoors(b,0,-.338,.186,3.28,3.402,iron);
  });
  for(let i=2;i<amarante.length;i++){
    const id=amarante[i];
    teach(b,w,id,i===3?1:i>5?3:2,i===3?0xb7bdbe:pale,0x979b9d,false,[],0x929698,i===3?11.8:9.489);
  }
  pergola(b,w,948.3,-65.65,-.517,13.516,3.737);
  pergola(b,w,1001.8,-93.5,-.515,24.38,4.491);
  bikeRack(b,901.217,w.height(901,-101),-101.183,-.513,6);
}


function donaMaria(b,w,annexes){
  const block=w.byId.get(maria),Y=block.ground;
  building(b,w,block,Y,14.843,pale,{trim:0x9e9d99,roof:0xaa6950,face:(d,i,x,z)=>{
    const floor=w.height(x,z)-Y;
    if(i===7){
      for(const [u,L] of [[-36.286,11.132],[16.186,51.269]])b.in(u,0,0,0,()=>ribbon(b,L,floor,14.156,4,0xcacbc7,true,.812));
      return;
    }
    if(d>2.65&&i!==6&&i!==4)ribbon(b,d,floor,14.326,4,0xcfcecb,true,.816);
  }});
  b.in(607.62,Y+14.87,144.955,-.9015,()=>hipRoof(b,0,0,0,113.86,13.55,2.426,0xb05a43));
  b.in(613.12,Y+14.87,105.8,.668,()=>hipRoof(b,0,0,0,17.41,19.532,2.542));
  // The main entrance repeats the deep horizontal sunshades of the refurbished wing.
  const a=2.2394,portal=frame(593.45,153.15,a),[x,z]=portal(-20.1,.059),y=w.height(x,z);
  b.in(x,y,z,a,()=>{
    b.box(0,12.245,.343,21.98,5.48,1.399,0xefeee8,S.stucco);
    curtain(b,0,-.7,.252,20.217,10.975,14,4,0x899093,0x516374);
    for(let s of both){
      slidingDoors(b,5.548*s,-.029,.307,4.41,3.051,0x9e9f9e);
      b.box(s*10.55,5.166,1.383,.724,12.04,3.365,concrete);
      for(let u of [2.611,8.263])b.box(u*s,5.338,1.448,.153,11.052,.253,0xacaead);
      planter(b,s*9.462,-.013,3.271,s+145,1.161);
    }
    b.box(0,10.76,1.472,22.26,.431,3.858,pale);
    b.box(0,3.796,1.393,22.228,.587,4.386,0xc1bfb5);
    for(let j=0;j<14;j++)b.box(0,4.341+j*.431,1.724,20.803,.132,.793,0xb6b8b2);
    b.box(0,6.69,2.138,2.237,6.917,.26,0x345577);
    for(let j=0;j<5;j++)b.box(0,7.129+j*.196,2.309,1.612,.058,.103,0xd7d8db);
    b.box(0,4.259,3.597,13.047,.821,.166,0x2d3e51);
    letters(b,-2.889,4.256,3.711,6.228,.733,64);
    letters(b,3.517,4.256,3.711,5.754,.724,68);
    letters(b,0,12.646,1.079,12.353,1.475,68,0x354554);
  });
  const sign=portal(-25.902,26.228);
  schoolSign(b,sign[0],w.height(...sign),sign[1],a,68,0x304b67);
  // One continuous rear wing. The satellite data splits it at the stair cores.
  for(const h of annexes){
    const dark=h.x+h.z*.78>776;
    const c=dark?0x686b70:0xe9e9e3;
    const height=dark?10.814:9.66;
    building(b,w,h,-3.95,height,c,{trim:0xa7a6a2,roof:0x969493,face:(d,i,x,z)=>{
      if(d<2.8)return;
      if(!dark)return ribbon(b,d,w.height(x,z)+3.95,height-.612,3,alum,false,.819);
      const n=Math.max(1,Math.floor(d/2.537));
      for(let j=0;j<3;j++){
        const v=1.829+j*3.435;
        b.box(0,v+1.642,.052,d,.167,.188,0xcac9c6);
        for(let i=0;i<n;i++){
          const u=(i+.5-n*.5)*d/n,side=i%2?-1:1;
          b.panel(u,v,.036,1.356,1.961,0x273b4d,S.glass);
          for(let s of both){
            b.beam([u+.67*side,v+.978*s,.362],[u-.671*side,v,.058],.132,.253,0x353c3e);
            b.tri([u-.671*side,v,.074],[u+.67*side,v,.362],[u+.67*side,v+.978*s,.362],0x383c41);
          }
        }
      }
    }});
  }
}

function guitar(b,x,y,z,a) {
  // Steel guitar in the courtyard.
  b.in(x,y,z,a,()=>{
    b.box(0,.098,0,1.396,.243,1.058,0x98938a,S.stone);
    const c=0x9f4b39;
    const outline=[[-.574,.109],[-.915,.634],[-.864,1.074],[-.487,1.434],[-.639,1.976],[-.212,2.517],[.487,2.433],[.851,2.113],[.842,1.798],[.73,1.348],[1.028,.727],[.766,.286],[.33,.012]];
    b.poly(outline,0,.312,c);
    b.poly(outline,.19,.044,0x743c30);
    b.ell(.185,1.441,.219,.335,.329,.037,0x2e2522,16,6);
    b.beam([-.091,.951,.273],[.967,4.625,.261],.381,.172,0x643333);
    b.beam([.968,4.552,.255],[1.263,5.096,.263],.544,.283,c);
    for(let i=0;i<6;i++)b.beam([-.421+i*.106,.661,.372],[.994+i*.04,4.995,.373],.017,.02,0xc0ad99);
    for(let i=0;i<8;i++)b.box(.239+i*.092,2.062+i*.317,.374,.483,.031,.087,metal);
  });
}

function albertoSampaio(b,w){
  const block=w.byId.get(sampaio[0]),Y=-8.662;
  building(b,w,block,Y,11.724,0xe9e5db,{trim:pale,face:(d,i,x,z)=>{
    if(d<2.316)return;
    const floor=w.height(x,z)-Y;
    if(i===36)return;
    const red=(i>10&&i<23||i===30||i===32||i===37);
    if(red)b.panel(0,5.196,.012,d,12.936,oxide,S.stucco,d/6,2.21);
    ribbon(b,d,floor,11.463,3,red?alum:concrete,true,.912);
    for(let u of both)b.box(u*(d*.5-.148),5.065,.128,.294,13.401,.333,pale);
  }});
  teach(b,w,sampaio[1],1,pale,0x999184,false,[],0x847970,10.579);
  teach(b,w,sampaio[2],2,pale,0xb9b7ac);
  const x=951.3,z=791.65,a=-.506,y=w.height(x,z);
  b.in(x,y,z,a,()=>{
    b.box(-2.611,4.232,.196,3.63,9.546,.942,oxide);
    b.box(-4.714,4.236,2.678,1.165,9.45,6.862,oxide);
    b.box(-5.663,3.884,5.73,6.532,9.968,1.706,0xb4322a,S.stucco);
    b.box(-1.781,9.028,3.199,15.131,.721,7.795,0xe7e6df);
    b.box(-1.924,8.563,3.473,14.128,.195,6.833,0x912921);
    curtain(b,1.497,-.498,.276,5.823,8.87,4,2,0xa7a19a);
    slidingDoors(b,1.503,.07,.309,4.321,3.549,slate);
    letters(b,-5.7,4.795,6.636,5.973,.628,64);
    letters(b,-5.7,3.924,6.635,5.992,.736,67);
    for(let k=0;k<4;k++){
      const u=-2.307+k*.821;
      b.box(u,.571,6.283,.166,1.191,.979,0xaaa79c);
      b.box(u,1.194,6.285,.193,.089,.959,slate);
      b.box(u-.299,.823,6.54,.627,.056,.063,alum);
    }
    bench(b,3.746,.074,5.957,Math.PI/2);
    bench(b,3.746,.131,9.746,Math.PI/2);
  });
  bikeRack(b,943.795,w.height(944,802),802.582,-.506,5);
  guitar(b,985.55,w.height(985.55,738.31),738.31,2.827);
  for(let n=0;n<6;n++){
    const t=n*TAU/6,u=985.55+1.801*Math.cos(t),v=738.31+1.795*Math.sin(t);
    b.ell(u,w.height(u,v)+.399,v,1.234,.611,.956,n%2?0x487038:0x668632,8,6);
  }
  pergola(b,w,1014.7,746.8,-.52,17.61,4.413,4.506,concrete);
}


function liceuWindow(b,x,y,w=1.798,h=2.62) {
  b.box(x,y,.069,w+.306,h+.314,.298,0xcac0ad,S.stone);
  b.panel(x,y,.226,w,h,0xf2eee3);
  const a=w/2-.117;
  for(let s of both){
    b.panel(x+s*w/4,y,.248,a,h-.121,0x405668,S.glass);
    b.panel(x+s*w/4,y+h*.234,.271,a,.087,0xf7f4e9);
    b.panel(x+s*w/4,y-h*.139,.277,.038,h*.675,0xd3cfc6);
  }
  b.box(x,y-h*.5-.074,.116,w+.464,.183,.471,0xd8d1c5);
}
function mirandaDoor(b,x,z,a,back) {
  const ash=0xb4a995;
  b.in(x,0,z,a,()=>{
    b.box(0,39.12,.366,9.58,20.598,.747,0xd1c4b1,S.stone,2.788);
    const y=back?33.39:32.81;
    b.in(0,y,.72,0,()=>{
      stoneDoor(b,0,0,.081,3.669,4.244,ash);
      for(let s of both){
        b.box(2.843*s,2.163,.706,.732,4.871,.744,0xc7bba3,S.granite);
        b.box(3.809*s,7.251,.36,.698,16.371,.491,ash,S.granite);
        b.box(3.808*s,15.524,.413,.964,.937,.55,stone);
        b.box(2.842*s,.141,.765,.992,.472,1.046,stone);
        b.box(2.842*s,4.519,.765,1.025,.491,.898,stone);
      }
      b.box(0,4.983,.719,7.371,.541,2.236,ash,S.granite);
      liceuWindow(b,0,6.967,3.244,3.052);
      balusters(b,0,5.247,1.605,6.576,1.047,0xcec4af,.412);
      for(let s of both)liceuWindow(b,s*1.058,11.156,1.616,2.977);
      b.box(0,13.711,.231,8.29,.477,.581,ash);
      if(back){
        b.box(0,16.687,-1.621,6.475,6.014,4.741,0xebe4d4);
        b.box(0,19.747,-1.161,7.011,.249,5.847,ash);
        circle(b,0,16.777,.838,1.672,slate);
        circle(b,0,16.777,.863,1.468,0xfffcf4,27,S.clock);
      }else{
        letters(b,0,14.875,.76,6.694,.937,109,0x524a42);
        const rise=(y-31.687)/8;
        for(let i=0;i<8;i++)b.box(0,-(i+.5)*rise,1.236+i*.393,7.246+i*.129,.24,.433,ash,S.granite);
        for(let s of both){
          b.box(s*4.169,-.594,2.343,.362,1.539,4.887,stone,S.granite);
          b.beam([s*4.169,.923,.735],[s*4.169,-.239,4.65],.066,.066,iron);
          for(let j=0;j<5;j++)b.box(s*4.169,.291-.2*j,.745+j*.97,.067,1.246-.16*j,.061,iron);
        }
      }
    });
  });
}
function saMiranda(b,w){
  const block=w.byId.get(miranda[0]),Y=32.861,H=14.75;
  building(b,w,block,Y,H,0xe6dcc8,{trim:0x9c9082,roof:0xba6b4d,face:(d,i,x,z,a)=>{
    const g=w.height(x,z)-Y;
    b.panel(0,g*.5-.226,.025,d,Math.max(1.51,Math.abs(g)+2.19),0x887d70,S.ashlar,d/4,1);
    const n=Math.max(1,Math.round(d/4.036));
    b.box(0,13.727,.087,d,.243,.433,0xb6ab99);
    b.box(0,.761,.077,d,.263,.421,0xafa492);
    if(d<3.253)return;
    const dx=d/n;
    for(let j=0;j<n;j++){
      const u=(j+.5-n/2)*dx;
      const front=(i===1&&Math.abs(u-5.017)<5.647)||(i===11&&Math.abs(u+11.827)<5.521);
      if(front)continue;
      if(j%6===0)b.box(u-.485*dx,6.37,.153,.477,16.395,.552,0xc5b6a4,S.stone);
      for(let q=0;q<3;q++){
        if(q===0&&w.height(x+Math.cos(a)*u,z+Math.sin(a)*u)>Y+2.036)continue;
        liceuWindow(b,u,2.581+4.622*q,Math.min(1.81,dx*.578),2.697);
      }
    }
  }});
  for(let [x,z,a,d,W] of [[566.5,-757.26,-.3218,114.12,15.165],[630.842,-731.26,1.4071,131.567,10.534],[600.52,-658.38,-.342,85.312,14.48]]){
    b.in(x,Y+H,z,a,()=>hipRoof(b,0,0,0,d,W,2.701,0xb26048));
  }
  mirandaDoor(b,565.75,-763.86,2.8225,false);
  mirandaDoor(b,570.747,-749.65,-.317,true);
  b.in(550.371,w.height(550,-769),-769.274,2.819,()=>{
    for(let u of [-2.939,-.98,.98,2.939]){
      b.box(u,2.805,0,.116,6.618,.131,alum);
      b.cyl(u,6.199,0,.048,.048,1.076,0xe2dbce,5);
    }
    b.box(0,1.657,.243,8.837,2.833,.321,0xb0a799,S.granite);
    letters(b,0,2.19,.427,7.636,1.049,109);
    letters(b,0,1.044,.43,7.557,1.215,65);
  });
  for(let i=1;i<miranda.length;i++)teach(b,w,miranda[i],i===1?2:1,0xe3dece,0xbdaf99,false,[],0x9a8b7e,i===1?12.294:5.278);
}
function esMax(b,w) {
  for(let id of maximinos){
    const small=id===276193039,h=small?4.128:8.512,block=w.byId.get(id);
    building(b,w,id,block.ground,h,0xeee9dd,{trim:0x6a6d68,face:(d,i,x,z)=>{
      const base=w.height(x,z)-block.ground;
      b.panel(0,base-.335,.033,d,1.639,0x6b7066,S.granite,d/4,.574);
      if(d<3.7)return;
      const n=d>31?7:4,span=d/n;
      for(let j=0;j<n;j++)b.in((j+.5-n/2)*span,0,0,0,()=>ribbon(b,span-.202,base+.159,h-.461,small?1:2,slate,false,.81));
    }});
  }
  for(const [x,z,a] of [[-1347,832.5,2.9216],[-1400.3,857,1.353],[-1413.6,859.9,-1.79],[-1393.3,888.5,1.353],[-1349.3,795.8,1.352],[-1362,798.6,-1.79]]){
    b.in(x,w.height(x,z),z,a,()=>{
      slidingDoors(b,0,0,.319,4.899,3.166,0x285459);
      b.box(0,3.334,.894,5.132,.193,2.526,0x64726c);
    });
  }
  for(const [x,z,l,a] of [[-1377.5,826.034,99.121,1.353],[-1410,844,27.773,-.219],[-1349,814,39.854,-.219],[-1407,858,14.28,1.353]]){
    pergola(b,w,x,z,a,l,2.681,3.472,0x405546);
  }
  const link=w.height(-1436.6,833.17);
  schoolSign(b,-1436.6,link,833.17,1.35,69,0x2a5457,6.28);
  for(let k=0;k<8;k++){
    const x=-1428+k*3.198,z=824.376-k*.659,y=w.height(x,z);
    b.box(x,y+.587,z,2.348,1.238,1.964,0x547539);
    b.ell(x,y+1.248,z,1.232,.482,1.037,0x638439,8,4);
  }
  for(let [x,z] of [[-1416,815],[-1431,820],[-1437,856],[-1434,844],[-1430,849]]){
    if(!w.blocked(x,z,.6))b.in(x,w.height(x,z),z,1,()=>tree(b,Math.round(-x)));
  }
}


function domDiogo(b,w) {
  // North and south teaching blocks face the central sports court.
  for(let id of diogo.slice(0,2))teach(b,w,id,4,0xe8dbc4,0xb7af9b,false,[],0xba6145,14.218);
  teach(b,w,diogo[3],3,0xe1dfd0,0x646d72);
  teach(b,w,diogo[2],1,pale,0x8c7c70,false,[1],0x8a6e64,4.844);
  const x=736.55,z=-667.3,y=w.height(x,z);
  b.in(x,y,z,-.2595,()=>{
    b.box(0,3.519,.132,12.258,2.117,.531,0x3e505f);
    letters(b,0,3.539,.408,11.331,1.016,70);
    slidingDoors(b,3.209,-.104,.219,3.812,2.508,slate);
    curtain(b,-2.14,.837,.195,6.331,1.534,5,1,slate);
    b.box(5.416,4.766,1.047,22.857,.365,3.468,0xdedacc);
    b.box(15.907,2.123,1.125,.552,5.77,.514,0x9c978e,S.stone);
    for(let k=0;k<4;k++)b.box(7.927,3.73+k*.204,2.59,8.245,.077,.089,0x364553);
    for(let j=0;j<3;j++){
      b.cyl(-5.341+j*2.542,4.404,-2.319,.043,.073,9.341,alum,7);
      b.panel(-4.413+j*2.542,8.171,-2.319,1.836,1.218,j===1?0xffffff:j===0?0x28558d:0xf4f1ea,j===1?S.flag:0);
    }
  });
  for(let j=0;j<4;j++)bench(b,762+j*7.7,w.height(762+j*7.7,-759-j*1.9),-759-j*1.9,-.249);
}
function saoFrutuoso(b,w,blocks){
  for(let block of blocks){
    const high=block.z<-1850&&block.x<-983;
    teach(b,w,block,high?4:2,high?0xe5e2d9:0xc9cbc5,high?0x5a7078:0x9da1a1,true,[],0x9f9e96);
  }
  const x=-990.76,z=-1910.8,y=w.height(x,z);
  b.in(x,y,z,-3.096,()=>{
    curtain(b,0,-1,.826,10.789,10.248,7,3,slate,0x486878);
    b.box(0,4.474,1.368,13.247,.456,5.048,concrete);
    b.box(0,5.888,2.389,12.784,2.435,1.127,0x265077);
    letters(b,0,5.909,2.981,11.997,1.36,71);
    for(let s of both){
      b.box(s*5.833,2.126,3.481,.441,4.832,.422,slate);
      b.box(s*5.733,7.526,.625,.577,15.718,.814,concrete);
    }
    slidingDoors(b,0,.108,1.164,5.715,3.321,metal);
  });
  schoolSign(b,-999.82,w.height(-999.82,-1927.94),-1927.94,3.099,71,0x2a4c73,7.541);
  for(let i=0;i<5;i++){
    const x=-985.33+i*1.011,z=-1925.1;
    bollard(b,x,w.height(x,z),z);
  }
}
function seteFontes(b,w){
  const block=w.byId.get(joao[0]),Y=block.ground;
  for(let j=0;j<3;j++)teach(b,w,joao[j],j===2?2:4,j===2?0xd4a551:0xe9e9e3,0x939a9b,true);
  b.in(1582.5,Y,-2141.1,.8161,()=>{
    for(let j=-10;j<=10;j++){
      const u=j*3.012;
      const c=[0x3c809d,0xc35333,0xeaab3c,0x75a496,0x405e7a][(j+10)%5];
      b.box(u,7.82,.319,.386,16.065,1.029,c);
    }
    b.box(0,4.044,1.263,21.289,.544,4.147,0xedede7);
    b.box(0,6.089,.806,19.798,3.527,1.234,0x3e5576);
    letters(b,0,6.037,1.478,17.551,1.909,71);
    slidingDoors(b,0,.072,.571,5.626,3.421);
    for(let s of both)b.box(s*9.739,1.55,2.881,.377,6.776,.411,0x9ca5aa);
  });
}
function conservatorio(b,w){
  for(const id of calouste) {
    if(id===479536579)continue;
    teach(b,w,id,id===479539556||id===479539558?1:2,0xe4e1d7,0xa69b8a,false,[],0xad735e);
  }
  const h=w.byId.get(479536579),y=h.ground;
  building(b,w,h,y,11.486,0xefe9dc,{trim:0x9f9787,face:(d,i,x,z)=>{
    const g=w.height(x,z)-y;
    b.panel(0,g*.5+2,.029,d,4.6-g,0xb96745,S.stucco,d/3,1.2);
    if(i===7||i===1)ribbon(b,d,g,4.15,1,slate);
  }});
  b.in(1276.396,y,-281.546,-.573,()=>{
    // A projecting concert hall with an original abstract ceramic frieze.
    for(let s of both)b.box(s*5.509,1.253,7.672,.316,7.732,.34,0xb5b3a9);
    b.in(0,0,4.285,0,()=>{
    b.box(0,8.544,2.058,17.116,5.822,8.62,0xeee9db,S.stucco);
    b.box(0,5.682,2.054,17.434,.361,8.774,concrete);
    for(let j of [-7.453,-2.481,2.481,7.453])b.beam([j,-2.5,5.6],[j,5.72,6.04],.237,.527,0xbfbeb2);
    const colors=[0xc75b40,0x477999,0xd7b952,0x2b405b,0xcb7051,0x43898d,0xf6e1bb,0x714962];
    for(let j=0;j<13;j++)for(let i=0;i<43;i++){
      const x=(i-21)*.346,v=8.527+(j-6)*.319;
      const idx=(Math.floor(6+3*Math.sin(i/3)+2*Math.cos(j/2)+i/11)+Math.floor(Math.hypot(i-21,j-6)*.5))%8;
      b.panel(x,v,6.387,.341,.315,colors[idx]);
      if((j+2*i)%5===0)b.tri([x-.17,v-.157,6.392],[x+.17,v-.157,6.392],[x+.17,v+.157,6.392],colors[(idx+3)%8]);
    }
    for(let j=0;j<4;j++){
      const u=-4.422+j*2.817,yy=8.352+Math.cos(j*2.793)*.736;
      b.ell(u,yy,6.414,.387,.271,.075,0x262332,10,5);
      b.box(u+.336,yy+.721,6.434,.094,1.417,.085,0x262332);
    }
    });
  });
  const a=-.506;
  b.in(1301.892,w.height(1301.892,-286.273),-286.273,a,()=>{
    b.box(0,3.823,.714,17.042,.413,4.639,0xfcf1db);
    b.box(0,4.878,.631,16.519,1.991,1.246,0x904635);
    letters(b,0,4.851,1.286,15.237,1.163,111);
    curtain(b,0,-.806,.532,11.29,4.396,8,1,metal);
    slidingDoors(b,0,0,.606,5.112,3.288,metal);
    for(let s of both)b.box(s*7.901,1.531,2.673,.268,4.489,.298,concrete);
  });
  bikeRack(b,1318.405,w.height(1318,-286),-286.07,a);
}

// EB1 do Fujacal. The round salmon-coloured vestibule faces Rua do Fujacal;
// the deeper, newer classroom wing and play yard are on the opposite side.
function fujacal(b,w){
  const y=w.floor(26.04,686.93,null),white=0xf9f6ec,rose=0xe29d83;
  building(b,w,383776702,y,3.825,white,{trim:alum,roof:0xa8a7a1,face:(d,i)=>{
    if(i>=3&&i<=14){
      b.box(0,1.58,.018,d+.052,4.063,.133,rose,S.stucco);
      return;
    }
    if(i===2||i===15||d<9)return;
    const back=i===21,side=i===1||i===16;
    const n=back?4:side?5:1;
    for(let j=0;j<n;j++){
      const u=d*((j+.5)/n-.5),lo=localFloor(b,w,u,.316);
      const W=back?5.942:side?6.116:4.624;
      const Y=side?2.776:lo+3.12;
      curtain(b,u,lo+.769,.11,W,Y-lo-.769,5,1,white,0x829494);
      b.box(u,lo+.689,.145,W+.228,.171,.365,white);
      b.box(u,Y+.115,.16,W+.27,.265,.393,white);
      if(back){
        const x=u+W*.5+.533;
        b.panel(x,lo+1.336,.125,1.021,2.685,metal);
        b.panel(x,lo+1.804,.154,.803,1.389,0x697f82,S.glass);
        b.box(u+.45,Y+.448,.928,W+2.356,.422,2.016,white);
        b.box(u-W*.5-.473,lo+1.614,.831,.224,3.69,1.938,white);
      }
    }
  }});
  b.in(27.9,y,693,2.824,()=>{
    // Narrow roofs around the raised, three-light central lantern.
    for(const s of both)hipRoof(b,s*12.01,3.927,-21.041,7.282,40.927,.752,0xc76950);
    hipRoof(b,0,3.951,-2.337,29.011,4.531,.487,0xbd634c);
    b.box(0,4.168,-24.12,12.41,.84,34.424,0xa99484);
    for(let i=0;i<3;i++){
      const v=-10.853-i*6.278;
      b.box(0,4.623,v,12.165,1.249,5.981,0x687a80,S.glass);
      hipRoof(b,0,5.269,v,12.52,6.185,.481,0xd97556);
    }
    hipRoof(b,0,4.679,-33.665,12.392,15.752,.692,0xca6848);
    for(let i=0;i<2;i++)b.box(0,3.887,-45.37-i*7.609,i?36.164:56.651,.144,i?6.827:7.921,0xb7b9b6,S.ribbed,3);
    // Recessed aluminium doors inside the tall, narrow white portal.
    b.box(0,4.171,5.26,3.734,1.98,5.01,white);
    b.box(0,5.204,5.265,3.831,.096,5.124,pale);
    for(let j=0;j<6;j++)b.box(0,5.278,3.181+j*.727,3.071,.058,.669,0xb6c1be,S.glass);
    for(const s of both)b.box(s*1.637,1.509,6.356,.46,3.71,2.833,white);
    b.box(0,1.53,6.19,2.961,3.457,.373,0x99928a);
    slidingDoors(b,0,.033,6.358,1.966,2.277,white,false);
    b.panel(0,2.827,6.414,2.027,.597,0x596366,S.glass);
    for(let i=0;i<3;i++)b.panel(0,2.613+i*.209,6.434,2.038,.041,white);
    for(const s of both){
      b.box(s*1.153,1.546,6.443,.249,3.151,.159,white);
      b.box(s*.357,1.396,6.556,.046,.483,.077,metal);
    }
    words(b,0,4.435,7.782,3.095,.241,'CENTRO ESCOLAR',0x596062,1,3.94);
    words(b,0,4.094,7.782,2.813,.233,'DO FUJACAL',0x596062,1,3.94);
    b.box(-3.263,2.661,5.485,.601,.226,.437,alum);
    for(const s of both)b.box(-3.263+s*.132,2.655,5.706,.187,.134,.063,white,S.lamp);
    forecourt(b,w,-15.58,15.58,-.614,14.862,0xc8bcac,S.interlock,3);
    // Low white palisade with a central gateway and noticeboard.
    for(const s of both){
      for(let j=0;j<7;j++){
        const u=s*(4.28+3.624*j),v=14.451,lo=localFloor(b,w,u,v);
        b.box(u,lo+.23,v,3.654,.714,.32,0xc3bdb3,S.granite);
        for(let i=0;i<16;i++)b.box(u+(i-7.5)*.226,lo+1.164,v,.052,1.305,.047,white);
        for(let h of [.768,1.586])b.box(u,lo+h,v,3.654,.049,.063,white);
      }
      const u=s*2.39;
      b.box(u,localFloor(b,w,u,14.42)+.818,14.42,.321,1.995,.439,white);
    }
    const n=localFloor(b,w,-3.88,14.53);
    b.box(-3.88,n+1.411,14.53,1.97,1.185,.201,alum);
    b.panel(-3.88,n+1.411,14.642,1.748,.972,0xe7d9bb);
    for(let j=-1;j<=1;j++)b.panel(-3.88+j*.509,n+1.429,14.652,.427,.627,white);
    forecourt(b,w,-26,19,-69,-56,0xc4bdb4,S.interlock);
    forecourt(b,w,-27,-14.5,-68,-57,0x864643,S.slabs,3,.047);
    for(const [x,z] of [[-21,-11],[-20.8,-19],[21,-16],[22,-26],[21,-36],[-8,-73],[4,-72],[14,-73]]){
      b.in(x,localFloor(b,w,x,z),z,0,()=>tree(b,39+x-z,true));
    }
    b.in(-21.11,localFloor(b,w,-21.11,-63),-63,0,()=>{
      const timber=0xac7141;
      for(const s of both)for(const t of both)b.box(s*.784,1.51,t*.846,.143,3.21,.143,0x3e6961);
      b.box(0,1.264,0,1.718,.147,1.953,timber);
      hipRoof(b,0,3.156,0,2.201,2.369,.739,0x8e553d);
      for(let i=0;i<5;i++)b.box(0,.224+i*.225,.931,.987,.096,.178,timber);
      b.beam([.667,1.305,0],[3.32,.224,0],.122,.856,0xf2ab37);
      for(const s of both)b.beam([.667,1.419,s*.433],[3.32,.336,s*.433],.256,.111,0xc83d35);
    });
  });
  building(b,w,439755565,w.height(21.54,771.6),2.98,pale,{trim:alum});
}

function schoolLamp(b,w,x,z){
  const y=localFloor(b,w,x,z);
  if(b.prop?.('lanternPost',x,y,z)===false)return;
  b.cyl(x,y+2.436,z,.048,.083,5.01,alum,7);
  b.cyl(x,y+4.964,z,.191,.067,.228,greyLamp,9);
  b.cyl(x,y+5.156,z,.338,.191,.159,0xffefdc,9,S.lamp);
  b.cyl(x,y+5.271,z,.144,.364,.103,greyLamp,9);
}
const greyLamp=0x6a7074;

function andreSoares(b,w){
  const y=w.floor(736.3,352.5,null),H=8.882,white=0xfafaf5,grey=0x747c82;
  building(b,w,560197455,y,H,white,{trim:0xc2c4bf,roof:0xbcbab1,face:(d,i)=>{
    const inner=i>=9,front=i===2||i===6;
    if(i===4){
      curtain(b,0,-1.34,.087,d-.155,4.941,19,1,grey,darkGlass);
      for(const s of both){
        const x=s*5.459;
        slidingDoors(b,x,localFloor(b,w,x,.4),.178,4.842,2.873,grey);
        b.box(s*3.661,1.386,1.61,.59,4.124,3.129,white);
      }
      b.box(0,6.178,1.532,19.571,5.625,3.563,white);
      b.box(0,9.026,1.536,19.798,.105,3.714,pale);
      b.box(0,1.606,.321,6.961,3.794,.63,white);
      curtain(b,0,.515,.806,4.92,2.781,5,1,alum);
      words(b,0,3.933,3.338,18.897,.501,'ESCOLA BÁSICA 2,3 ANDRÉ SOARES',0x535f68,1,10.52);
      for(const s of both)for(let k=0;k<22;k++){
        b.box(s*(9.872+.189*k),6.783,.207,.063,4.202,.447,0xc7c8c0);
      }
      return;
    }
    if(d<5)return;
    const first=front?4.128:3.926;
    b.box(0,.555,.008,d,2*first-1.11,.032,inner?0x525b60:grey);
    if(front){
      // The end classrooms sit in projecting white glazed boxes.
      b.box(0,6.559,1.252,d-.183,4.879,2.719,white);
      curtain(b,0,4.522,2.642,d-1.347,3.512,12,1,0x848786,0x405e74);
      for(let v of [5.159,7.17])b.box(0,v,2.692,d-1.302,.084,.096,metal);
      for(let j=0;j<=12;j++){
        const x=(d-1.347)*(j/12-.5);
        b.box(x,6.267,2.69,.085,3.572,.11,metal);
      }
      b.box(0,4.31,2.624,d-.97,.412,.311,white);
    }else{
      const n=Math.floor(d/(inner?2.491:2.857));
      for(let j=0;j<n;j++){
        const u=d*((j+.5)/n-.5),width=inner?1.08:1.291;
        b.panel(u,6.36,.039,width+.199,2.971,alum);
        b.panel(u,6.36,.063,width,2.792,darkGlass,S.glass);
        for(let k of both)b.panel(u,6.36+k*.452,.08,width,.054,pale);
        b.box(u,4.929,.109,width+.211,.076,.248,alum);
      }
    }
    const count=Math.floor(d/(inner?5.125:5.86));
    for(let j=0;j<count;j++){
      const u=d*((j+.5)/count-.5),lo=localFloor(b,w,u,.49);
      const span=d/count-(inner?.168:1.973);
      const bottom=lo+(inner?.047:.248),top=Math.min(first-.18,lo+3.165);
      curtain(b,u,bottom,.122,span,top-bottom,3,1,alum,0x424f57);
      if(front){
        b.box(u,bottom,.152,span+.142,.155,.252,alum);
        b.panel(u,top-.533,.168,span,.079,metal);
        for(let i=0;i<4;i++)b.box(u+span*(i/3-.5),(top+bottom)/2,.155,.092,top-bottom,.096,metal);
      }
      if(i===11){
        const l=u-span/2,r=u+span/2;
        b.face([l,3.906,.182],[r,3.906,.182],[r,3.179,3.24],[l,3.179,3.24],0xdde1e0);
        b.box(u,3.179,3.242,span,.084,.093,alum);
        b.beam([l,3.905,.11],[l,3.174,3.239],.075,.074,iron);
      }
    }
  }});
  b.in(736.3,y,352.5,3.804,()=>{
    forecourt(b,w,-33,34,2,14.16,0xd4cdc1,S.slabs);
    forecourt(b,w,-10,11,14.16,50.141,0xd5d0c4,S.interlock,2.91);
    forecourt(b,w,-14.632,14.427,-75.93,-22.582,0xddd4c6,S.slabs);
    forecourt(b,w,-2.859,2.05,-61.801,-33.64,0xa59c77,S.earth,3,.053);
    for(const [x,z] of [[-24,11.51],[20.7,12.29],[3.58,-36.74],[-4.08,-55.53]])schoolLamp(b,w,x,z);
    // Keep an open sightline down the ramp. The saplings are on the
    // outside edges, beyond the handrails and the school's lettering.
    for(const s of both){
      const x=s*9.237;
      forecourt(b,w,x-1.064,x+1.064,11.8,30.4,0x7d9956,S.grass,2,.065);
      for(const v of [14.08,23.29])sapling(b,w,x,v,83+Math.round(x+v));
      const u=s*3.481;
      for(let j=0;j<=6;j++){
        const v=8.5+j*1.96,y=localFloor(b,w,u,v);
        b.box(u,y+.45,v,.061,1.054,.068,metal);
        if(j===6)break;
        const far=localFloor(b,w,u,v+1.96);
        for(const h of [.481,.967])b.beam([u,y+h,v],[u,far+h,v+1.96],.052,.049,white);
      }
      planter(b,s*3.615,localFloor(b,w,s*3.615,5.426),5.426,171+s,.91);
    }
    for(const [x,z] of [[-15,9.7],[15,11.3],[6.4,-32],[7.94,-47],[-4.5,-68]]){
      const lo=localFloor(b,w,x,z);
      bench(b,x,lo,z,z<0?Math.PI/2:Math.PI);
      if(z>0)sapling(b,w,x+2,z-.86,83+x);
    }
    for(const [x,z] of [[-22,17],[-31,21],[-37,15],[-44,24],[-40,35],[-29,36],
        [25,23],[36,25],[31,39],[-34,-85],[-16,-93],[-7,-87],[12.52,-132],[12.52,-151]]){
      forecourt(b,w,x-2.859,x+2.859,z-2.582,z+2.582,0x819951,S.grass);
      b.in(x,localFloor(b,w,x,z),z,0,()=>tree(b,133+x-z,true));
    }
    bikeRack(b,19,localFloor(b,w,19,7.71),7.71,0,7);
    // Tilted collectors and the four roof lights above the lobby.
    for(let i=-2;i<=2;i++){
      const u=i*3.551;
      b.face([u-1.131,H+.176,-17],[u-1.131,H+.844,-11.24],
        [u+1.131,H+.844,-11.24],[u+1.131,H+.176,-17],0xabbccc,S.solar);
      b.box(u,H+.383,-11.264,2.226,.806,.089,metal);
    }
    for(let j=-2;j<2;j++)b.box((j+.5)*4.081,H+.173,-2.267,3.806,.413,3.452,0x84959a,S.glass);
    for(const s of both){
      // Recessed service wells at the ends of the two flat classroom roofs.
      for(const v of [-16.81,-66.55]){
        const x=s*21.572;
        b.box(x,H+.084,v,12.914,.203,7.378,0x898e8c);
        for(const k of both){
          b.box(x+k*6.451,H+.788,v,.198,1.65,7.38,white);
          b.box(x,H+.788,v+k*3.59,12.994,1.65,.198,white);
        }
        roofServices(b,x,H+.138,v,0,2);
      }
      b.box(s*35.495,H+.083,-34.131,.181,.35,74.93,white);
    }
    for(let i=0;i<6;i++)b.box(-39.79,3.361,-6.03-i*11.845,6.69,.325,11.639,white);
    for(let j=0;j<7;j++){
      const v=-1.24-j*11.51,lo=localFloor(b,w,-42.418,v);
      b.box(-42.418,(3.26+lo)/2,v,.248,3.58-lo,.246,alum);
    }
  });
  const floor=w.floor(692.7,457.6,null);
  building(b,w,1443040017,floor,9.78,pale,{roof:0xeeeae0,trim:metal,face:(d,i)=>{
    const lo=localFloor(b,w,0,.32);
    b.box(0,lo+.513,.027,d,2.371,.17,grey);
    curtain(b,0,6.854,.138,d-2.112,1.753,Math.round(d/2.09),1,alum,0x829fae);
    if(i===0){
      slidingDoors(b,0,lo,.241,4.48,2.799);
      b.box(0,3.221,1.4,8.5,.268,3.014,alum);
      words(b,0,4.296,.057,16.3,.414,'PAVILHÃO DESPORTIVO',grey,1,5.24);
    }
  }});
  building(b,w,1443040019,floor,3.61,grey,{trim:white});
  b.in(678.3,floor,476,.662,()=>{
    for(let j=-3;j<=3;j++)b.box(j*4.925,9.918,0,4.894,.318,46.683,j<0?0xf9f7f0:0xc3c6c2,S.ribbed,5.2);
  });
}

export function registerSchools(w,site,remove){
  function satellites(outline) {
    const picked=[];
    for(const h of w.allBuildings)if(!h.id&&inside(h.x,h.z,[outline])){
      h.special=true;picked.push(h);
    }
    return picked;
  }
  const adjacent=satellites([497.5,222.4,591.3,292.3,672.3,186,711.9,146.3,627.9,62.3]);
  const real=satellites([-1019.3,-1928.4,-959.5,-1930.2,-957.5,-1927.9,-988.2,-1840.9,-991.8,-1814.3,-1021.5,-1814.5,-1077.1,-1817.4,-1071.6,-1833.8,-1062.7,-1849.5,-1022.7,-1905.6]);
  remove(...amarante,maria,...sampaio,...miranda,...maximinos,...joao,...diogo,...calouste);
  for(const [id,height,floors] of [[383776702,6.1,1],[439755565,2.98,1],[560197455,9.08,2],
      [1443040017,10.1,1],[1443040019,3.61,1]]){
    Object.assign(w.byId.get(id),{special:true,height,floors,roof:false});
  }
  site(42,720,274,fujacal);
  site(704,407,358,andreSoares);
  site(977,-76,368,carlosAmarante);
  site(603,178,350,(b,w)=>donaMaria(b,w,adjacent));
  site(989,725,361,albertoSampaio);
  site(-1384,819,337,esMax);
  site(573,-714,348,saMiranda);
  site(769,-761,351,domDiogo);
  site(1590,-2131,334,seteFontes);
  site(-1017,-1872,340,(b,w)=>saoFrutuoso(b,w,real));
  site(1305,-319,324,conservatorio);
}

