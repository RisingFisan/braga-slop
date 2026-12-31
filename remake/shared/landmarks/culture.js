import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';

import {words} from '../render/lettering.js';
import {building,railing,slidingDoors,curtain,roofServices} from '../scenery/modernkit.js';

const grey=0xa59383,pale=0xe6ddce,copper=0xba6441,slab=0xd6c6ad;
const cornice=(b,x,y,z,width)=>cap(b,x,y,z,width,.55,grey);
function sash(b,x,y,z,w,h,ped=false,c=grey){
  b.box(x,y+h/2,z,w+.435,h+.327,.243,c,S.granite);
  b.panel(x,y+h/2,z+.137,w,h,0xf2eee3,S.sash);
  b.box(x,y-.07,z+.042,w+.61,.133,.392,light);
  if(ped){
    for(let s of both){
      b.beam([x+s*(w*.5+.369),y+h+.237,z+.074],[x,y+h+.566,z+.074],.175,.395,light);
      b.box(x+s*w*.61,y+h+.226,z+.083,.341,.19,.316,c);
    }
    b.ell(x,y+h+.383,z+.19,.174,.259,.095,light,8,4);
  }
}

// Former judicial court. The north elevation and the small five-arched
// entrance in the square are on opposite sides of the same deep block.
const court=[
  [-302.65,-169.85],[-290.55,-174.65],[-289.55,-160.3],[-277.1,-148.5],
  [-268.8,-152.2],[-268.2,-168.7],[-281.25,-178.65]
];
function muzeu(b,w){
  const A=-.4788;
  const copperWall=(width,h,z,y,divs)=>{
    b.box(0,y+h*.5,z-.413,width,h,.823,copper,S.stone,2.4);
    for(let i=0;i<8;i++){
      const v=y+h*(i+.54)/8;
      b.panel(0,v,z+.01,width,h/8-.039,tint(copper,1+.124*Math.sin(i*.781)),S.stone,Math.floor(width/3.5),.37);
      b.box(0,y+h*i/8,z+.027,width+.019,.039,.093,0x743c2c);
    }
    for(let i=0;i<=divs;i++){
      const x=(i/divs-.5)*width;
      b.box(x,y+h/2,z+.036,.031,h,.041,0xe29b73);
    }
    b.box(0,y+h,z,width+.118,.116,.271,0x94513a);
  };
  // The roof is split by a glazed clerestory. Its long slope rises
  // towards the middle of the block behind the horizontal copper bands.
  b.in(-297.4,.51,-180.087,A,()=>{
    b.box(5.62,6.12,12,22.706,15.46,24.51,0xf0e8d8,S.stucco);
    b.box(.916,5.576,7.63,31.858,14.12,16.51,0xf2e9db,S.stucco);
    b.box(9.51,6.28,24.39,15.92,16.831,39.273,white,S.stucco);
    b.box(.947,14.82,7.59,31.906,4.943,15.725,copper,S.stone);
    const roof=(x,width,z1,z2,h1,h2)=>{
      const x1=x-width/2,x2=x+width/2;
      b.face([x1,h1,z1],[x1,h2,z2],[x2,h2,z2],[x2,h1,z1],0xbd6e4a,S.stone,[0,0,0,4,5,4,5,0]);
      for(let edge of [x1,x2])b.face([edge,13.2,z1],[edge,13.2,z2],[edge,h2,z2],[edge,h1,z1],copper,S.stone,[0,0,4,0,4,2,0,2]);
      for(let i=0;i<=width;i++){
        const X=x1+i;
        b.beam([X,h1,z1],[X,h2,z2],.067,.084,0xd78f66);
      }
    };
    roof(.93,31.936,-.277,15.531,17.33,20.78);
    b.in(.936,0,15.582,0,()=>curtain(b,0,17.963,0,31.946,2.511,23,1,0x91482d,0x63858d));
    roof(6.018,22.317,15.58,24.561,18.42,17.95);
    roof(9.54,16.071,24.556,44.508,17.947,16.799);
  });
  const a=Math.atan2(-16.5,33.2);
  b.in(-297.3,.52,-180.97,a+Math.PI,()=>{
    const W=32.525;
    b.box(0,5.36,-1.511,W,15.815,3.073,white,S.stucco);
    b.box(0,-.413,.083,W,2.233,.148,slab,S.ashlar);
    for(const x of [-15.91,-13.75,-1.28,5.28,15.92]){
      const width=x===-13.75?.421:.655;
      b.box(x,5.298,.122,width,15.258,.352,grey,S.ashlar,2.43);
      for(let y of [.591,4.606,9.246,12.737])b.box(x,y,.23,width+.22,.252,.513,light);
    }
    for(const x of [-14.951,-11.886,-8.51,-5.154,2,7.733,11.114,14.293]){
      if(x!==2){
        sash(b,x,1.288,.097,1.207,2.22);
        sash(b,x,5.056,.11,1.29,3.158,true);
      }
      sash(b,x,10.072,.106,1.199,1.818);
    }
    for(let s of both)b.box(2+s*1.418,1.798,.178,.382,5.636,.533,grey,S.granite);
    stoneDoor(b,2,.044,.116,2.32,4.12,grey);
    sash(b,2,4.986,.2,1.686,3.123);
    pediment(b,2,8.52,.252,2.894,.56,.452,grey);
    b.box(2,4.655,.296,5.67,.332,1.562,light);
    railing(b,2,4.862,1.016,5.39,.859,iron);
    for(const x of [-8.52,11.047]){
      b.box(x,4.719,.21,9.031,.163,.755,grey);
      railing(b,x,4.838,.567,8.85,.866,iron);
    }
    for(const y of [4.526,9.381,12.834])cornice(b,0,y,.089,W+.345);
    b.box(0,13.419,-.313,W+.254,.62,1.248,slab,S.ashlar);
    cornice(b,0,13.628,.024,W+.419);
    for(let i=-6;i<=6;i++)b.box(i*2.489,13.402,.277,.542,.544,.224,light);
    copperWall(W-1.144,3.695,-.52,13.673,51);
    pediment(b,2,13.18,.189,7.235,2.1,1.023,grey,true);
    // Individual projecting metal letters above Campo da Vinha.
    for(let i=0;i<5;i++){
      const x=-14.467+i*2.19;
      b.box(x,15.607,-.332,2.131,2.775,.489,0x572d25);
      words(b,x+.046,15.583,-.074,2.069,2.581,'MUZEU'[i],0x291e1a,0);
      words(b,x,15.702,.002,2.043,2.554,'MUZEU'[i],0xffe6c6,0);
    }
  });
  b.in(-269,2.485,-144.08,-.4629,()=>{
    const W=15.428;
    b.box(0,5.576,-2.131,W,12.759,4.26,0xf2ecdf,S.stucco);
    for(let i=-2;i<=2;i++){
      const x=i*2.916;
      sash(b,x,9.423,.109,1.19,1.715);
      sash(b,x,5.105,.157,1.592,2.536,i===0);
      b.box(x,7.972,.296,2.341,.224,.594,light);
      if(i===-2||i===-1){
        b.panel(x,1.435,.057,2.422,2.932,i===-1?0xe4ddca:0xb3ada1,S.stone);
        if(i===-1)words(b,x,1.981,.072,1.315,.286,'MUZEU',0x594637,0);
      }else{
        b.panel(x,1.539,.039,2.473,3.121,0x4c4940,S.glass);
        b.panel(x,1.435,.05,1.964,2.902,i===1?0xece9df:0x9ca49a,i===1?S.stone:S.shopDoor);
      }
      archRim(b,x,2.892,.217,1.253,.194,.317,grey,14);
      b.box(x,4.13,.263,.27,.39,.57,light);
    }
    for(let j=0;j<=5;j++){
      const x=(j-2.5)*2.916;
      pillar(b,x,-.095,.185,.506,3.054,grey);
      b.box(x,9.372,.118,.145,5.058,.253,slab);
    }
    for(const y of [4.457,8.552,11.747])cornice(b,0,y,.223,W+.069);
    copperWall(W,3.344,-.44,11.968,27);
  });
}

export function registerCulture(w,site,remove,dress){
  const block=w.buildings.query(-283,-166,39);
  for(const [x,z] of court){
    const h=block.find(q=>q.id===0&&Math.abs(q.x-x)<.13&&Math.abs(q.z-z)<.13);
    if(h){h.special=true;h.height=21.29-h.ground}
  }
  site(-284,-168,287,muzeu);
  remove(131237824,121590158);
  w.byId.get(131237824).height=18.45;
  w.byId.get(121590158).height=12.4;
  site(53,-188,278,terceiros);
  site(-249,217,234,blcs);
  const row=w.points.query(-241.5,238.7,15).filter(t=>t.kind===0&&
    ((Math.abs(t.x+241)<1.9&&Math.abs(t.z-237)<1.8)||
     (Math.abs(t.x+247.5)<1.9&&Math.abs(t.z-241.9)<1.1)||
     (Math.abs(t.x+229)<1.96&&Math.abs(t.z-228.8)<1.96)));
  for(const t of row)t.customTree=true;
  site(-241,238,141,(b,w)=>{
    for(const t of row)if(t.display!==false){
      const {x,z}=t.display||t;
      pollard(b,x,w.floor(x,z),z);
    }
  });
}


function lattice(b,x,y,z,width,height,columns,rows,circle=false){
  if(!circle)b.panel(x,y,z,width,height,0x243849,S.darkWindow);
  for(let i=1;i<columns;i++){
    const u=i/columns-.5;
    const h=circle?Math.sqrt(1-u*u*4):1;
    b.box(x+width*u,y,z+.016,.041,height*h,.048,pale);
  }
  for(let i=1;i<rows;i++){
    const v=i/rows-.5;
    const w=circle?Math.sqrt(1-v*v*4):1;
    b.box(x,y+height*v,z+.023,width*w,.033,.059,pale);
  }
}
function terceiros(b,w){
  const A=-1.54358,x=65,z=-187.85,y=w.floor(x+1,z);
  b.in(x,y,z,A,()=>{
    b.box(0,6.628,-12.131,14.661,15.82,24.312,0xeee8d8,S.stucco);
    hipRoof(b,0,14.508,-12.232,15.187,24.821,3.737);
    b.box(.038,5.299,-28.814,11.86,14.224,10.756,white,S.stucco);
    hipRoof(b,.038,12.343,-28.822,12.28,11.47,2.574);
    b.box(0,4.323,-36.287,7.344,11.674,5.485,0xe9e3da,S.stucco);
    hipRoof(b,0,10.184,-36.332,7.875,6.015,2.26);
    b.box(0,.359,.067,14.682,2.396,.199,grey,S.ashlar);
    b.box(0,1.622,.217,14.713,.167,.31,light);
    // Two tall grilles, a stone wreath around the oculus and a
    // Franciscan figure in the niche above the cornice.
    for(let s of both){
      const X=6.819*s;
      pillar(b,X,.213,.166,.921,14.207,grey);
      finial(b,X,14.967,.19,1.548,grey);
      b.box(X,14.921,.175,1.511,.533,1.462,light);
      for(let j=0;j<4;j++){
        const d=-3.728-j*5.834;
        b.in(s*7.346,0,d,-s*Math.PI/2,()=>{
          b.box(-2.906,6.836,.074,.661,15.17,.423,grey,S.ashlar);
          b.box(0,1.291,.018,5.94,3.206,.207,grey,S.granite);
          b.box(0,10.399,.048,2.018,3.976,.181,grey,S.stone);
          lattice(b,0,10.44,.15,1.586,3.571,5,12);
          b.box(0,8.483,.219,2.338,.18,.458,light);
        });
      }
      b.box(X,14.367,-11.97,1.38,.338,24.618,grey);
      const u=s*3.711;
      b.box(u,10.23,.116,2.416,5.159,.27,grey,S.granite);
      lattice(b,u,10.28,.271,1.963,4.827,7,15);
      b.box(u,7.582,.215,2.635,.226,.414,light);
      pediment(b,u,12.921,.143,2.85,.718,.511,grey);
      b.ell(u,13.687,.371,.211,.242,.24,light,8,4);
      b.box(u+.55*s,4.747,.106,2.431,2.08,.236,grey,S.stone);
      b.panel(u+.55*s,4.747,.238,2.041,1.698,0xc0ad95,S.granite);
      for(let j=0;j<4;j++)b.box(u+.55*s,5.107-j*.199,.252,1.266-j*.104,.027,.014,0x766857);
      b.arc(s*4.344,15.902,.156,.626,.213,.872,grey,21,.617,.031,TAU-.024);
      b.beam([s*4.471,16.58,.15],[s*3.218,17.472,.15],.286,.752,light);
      pillar(b,s*3.268,14.739,.139,.683,4.886,grey);
      finial(b,s*3.217,19.941,.204,.975,grey);
      finial(b,s*2.503,19.94,.204,.749,light);
    }
    for(let i=0;i<3;i++)b.box(0,.031+i*.102,.542-i*.187,10.74-i*.63,.154,1.873-i*.343,stone,S.granite);
    b.box(0,2.737,.121,4.077,5.054,.256,grey,S.ashlar);
    stoneDoor(b,0,.331,.274,2.913,4.742,grey);
    pediment(b,0,5.472,.339,5.231,1.427,.682,grey);
    // Wreath and radiating rosettes.
    circle(b,0,10.136,.089,1.856,0x273b4a,28);
    lattice(b,0,10.136,.102,3.683,3.683,9,9,true);
    for(let i=0;i<3;i++)b.arc(0,10.136,.234+i*.082,1.75+.16*i,.167,.374,i===1?light:grey,32,1.75+.16*i,0,TAU);
    for(let k=0;k<32;k++){
      const a=k*TAU/32;
      b.ell(Math.cos(a)*2.22,10.136+Math.sin(a)*2.22,.393,.176,.18,.18,k%2?stone:light,7,4);
    }
    cornice(b,0,14.401,.314,15.199);
    b.box(0,14.964,.142,15.319,.282,.791,grey);
    b.box(0,16.977,-.368,6.702,4.788,.997,0xded1bb,S.granite);
    windowArch(b,0,15.277,.174,1.77,3.471,grey,.361,false);
    statue(b,0,15.45,.54,1.643,light);
    cap(b,0,19.484,.109,7.289,1.052,grey);
    herald(b,0,14.488,.748,1.327);
    orb(b,0,19.776,.121,1.52,grey);
    cross(b,0,21.541,.094,1.713,grey);
  });
}

function blcs(b,w){
  const y=w.floor(-247.9,237),ivory=0xf5f2e8,h=12.09;
  building(b,w,121590158,y,h,ivory,{
    roof:0x9b9b93,trim:0xcca98b,
    face:(width,i,x,z,a)=>{
      b.box(0,1.584,.04,width+.012,4.254,.111,0xc2bdb0,S.ashlar);
      if(i===7){
        // Cantilevered concrete frame and nine horizontal sun shades.
        const side=width*.5;
        curtain(b,-4.426,3.913,.276,width-9.26,7.412,11,2,0x293333,0x344c56);
        for(let j=0;j<9;j++){
          const v=4.273+j*.821;
          b.box(-4.386,v,.74,width-9.242,.18,1.151,j===8?0x8c8274:0x827665,S.stone);
          b.box(-4.386,v-.111,.529,width-9.38,.059,.658,0x463f34);
        }
        for(const X of [-side+.24,side-9.019]){
          b.box(X,8.029,.67,.462,9.184,2.517,0xcbbfaf,S.stone);
        }
        b.box(-4.396,3.676,.668,width-8.779,.653,2.489,0xc8beac,S.stone);
        b.box(-4.396,12.33,.142,width-8.76,.736,2.77,0xc7c0b3,S.stone);
        for(let k=0;k<=7;k++){
          b.box((width-9.48)*(k/7-.5)-4.442,7.688,1.106,.054,7.27,.101,0x4c4942);
        }
        for(let j=0;j<11;j++)for(let k=0;k<16;k++){
          b.panel(-side+.167+k*.286,.114+j*.293,.117,.273,.279,(k+j)%2?0xa2c2bf:0x859d9d,S.glass);
        }
        b.panel(-1.292,1.433,.103,17.914,3.732,0x4a524c,S.glass);
        slidingDoors(b,.293,.038,.187,6.181,3.3,0x636964);
        for(const x of [-9.771,-4.195,5.136])b.cyl(x,1.581,.544,.245,.242,3.68,0x908679,10,S.stone);
        b.box(side-4.641,1.583,.582,9.239,4.383,1.078,ivory,S.stucco);
        words(b,side-4.76,3.142,1.153,8.557,.331,'Biblioteca Lúcio Craveiro da Silva',0x342f2b,1,.533);
        b.box(side-4.79,11.004,.26,9.46,2.502,.786,ivory,S.stucco);
        b.box(-2.24,12.394,-4.445,25.351,.822,8.024,0x868076,S.stone);
        roofServices(b,6.17,12.609,-5.18,0,3);
      }else if(i>7||i===0){
        curtain(b,0,-.071,.125,width-.075,3.634,Math.ceil(width/1.26),1,0x5a6866,0x4d736d);
        b.box(0,7.742,.15,width+.103,8.966,.352,ivory,S.stucco);
        b.box(0,3.333,.203,width+.134,.144,.51,0xc1b9ab);
      }else if(i===2||i===3){
        curtain(b,0,1.641,.123,width-.248,8.143,Math.ceil(width/1.58),2,0x665c54,0x435361);
        for(let k=0;k<5;k++)b.box(0,6.209+k*.744,.246,width-.13,.148,.748,0x978573);
      }
    }
  });
  // Exposed archaeological stones behind the rounded south-west corner.
  b.in(-259.253,y,238.5,.682,()=>{
    for(let k=0;k<6;k++){
      const s=.26*(k%2);
      b.box(-1.126+k*.95,.287,.061+s,.902,.664,.811,stone,S.granite);
      if(!(k%3))b.box(-1.07+k*.95,.743,.094+s,.756,.288,.706,grey,S.granite);
    }
    b.box(1.23,.556,.981,6.833,.054,.067,iron);
    for(let s of both)b.cyl(1.23+s*3.243,.293,.981,.037,.037,.615,iron,7);
  });
}


// Short pollarded plane trees on the historic streets. Older branches end in
// knuckles, with new shoots growing upwards from the previous year's cut.
function pollard(b,x,y,z){
  const c=0x817561,r=rng((x*1297+z*13)|0);
  b.in(x,y,z,0,()=>{
    b.lathe(0,-.071,0,[[0,.312],[.316,.214],[1.84,.166],[2.464,.207],[2.751,.097]],c,9);
    for(let j=0;j<5;j++){
      const a=TAU*(j+r()*.431)/5,u=.765*Math.cos(a),v=.765*Math.sin(a),h=2.6+r()*.577;
      const tip=[u,h,v];
      b.beam([0,2.079,0],tip,.224,.204,c);
      b.ell(u,h,v,.198,.192,.213,0x645845,7,5);
      for(let m=0;m<3;m++){
        const d=.086+r()*.481,H=h+.43+r()*.498;
        b.beam(tip,[u+d*Math.cos(a+1.57*m),H,v+d*Math.sin(a+1.57*m)],.087,.071,c);
      }
      b.ell(u,h+.85,v,.732,.819,.738,tint(0x5d7c37,.76+r()*.453),8,5);
    }
  });
}
