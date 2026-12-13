import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';
const blue=0x284fbc,slateBlue=0x183872,grey=0xab9987,pale=0xe6d6c1;

function scroll(b,x,y,z,s,c){
  for(let f of both){
    b.arc(x+f*.714*s,y+.096*s,z,.198*s,.066*s,.171,c,10,.236*s,0,TAU);
    b.beam([x+f*.89*s,y+.137*s,z],[x+f*1.051*s,y+.468*s,z],.085*s,.178,c);
    b.beam([x+f*1.046*s,y+.429*s,z],[x+f*.32*s,y+.831*s,z],.157*s,.236,c);
    b.ell(x+f*.275*s,y+.797*s,z,.174*s,.204*s,.152*s,c,7,5);
  }
  b.arc(x,y+.761*s,z+.022,.263*s,.166*s,.214,c,10,.291*s);
  b.ell(x,y+.719*s,z+.065,.162*s,.172*s,.091*s,light,6,4);
}
function ornateWindow(b,x,y,z,w,h,top=1,c=grey,glass=0xfff9f2){
  b.box(x,y+h/2,z,w+.483,h+.492,.322,c,S.stone);
  b.panel(x,y+h/2,z+.175,w,h,glass,S.window);
  b.box(x,y-.169,z+.097,w+.823,.146,.436,c);
  if(top){
    let t=y+h+.094,s=w*.713;
    b.poly([[x-w*.851,t-.246],[x-w*.77,t+.261],[x,t+s*.93],[x+w*.771,t+.261],[x+w*.851,t-.246]],z+.091,.336,c,S.stone);
    if(top===1)scroll(b,x,t,z+.29,s,c);
    if(top===2)pediment(b,x,t+.024,z+.174,w+.886,.737,.493,c);
    for(let i of both){
      b.ell(x+i*(w*.5+.167),t-.109,z+.157,.17,.22,.187,stone,6,3);
      if(top===1)b.arc(x+i*w*.62,y+.052,z+.234,.151,.078,.164,stone,10,.197,0,TAU);
    }
  }
}
function blueDoors(b,x,z,h,color){
  b.box(x,h*.5,z,1.899,h+.074,.166,color);
  for(let s of both){
    const U=x+s*.459;
    b.box(U,h*.5,z+.091,.885,h-.114,.06,tint(color,1.096));
    for(let y of [h*.252,h*.752]){
      b.box(U,y,z+.132,.682,h*.386,.036,tint(color,.869));
      b.box(U,y,z+.158,.578,h*.354,.036,tint(color,1.044));
    }
    b.ell(x+s*.128,h*.407,z+.256,.047,.061,.041,gilt,7,4);
  }
}
function crownedDoor(b,x,y,z,h,c,door) {
  b.in(x,y,z,0,()=>{
    b.box(0,h*.5,.146,2.489,h+.298,.378,c,S.stone);
    for(let s of both){
      pillar(b,s*1.27,0,.255,.331,h+.051,c);
      b.box(s*1.327,h*.5,.45,.095,h-.87,.099,tint(c,.87));
      b.arc(s*1.301,h-.219,.412,.192,.07,.224,c,13,.314,0,TAU);
      b.arc(s*1.29,.544,.551,.211,.075,.22,c,13,.342,0,TAU);
    }
    blueDoors(b,0,.39,h,door);
    b.poly([[-1.385,h-.017],[-1.124,h+.543],[0,h+1.068],[1.124,h+.543],[1.385,h-.017]],.213,.489,c,S.stone);
    scroll(b,0,h-.125,.516,1.312,c);
    for(let i of both)b.box(i*1.365,h+.221,.369,.561,.244,.735,light);
    b.box(0,.039,.505,3.535,.158,1.116,stone,S.granite);
  });
}
function blueBalcony(b,x,y,z,w=3.048,c=slateBlue){
  b.in(x,y,z,0,()=>{
    b.box(0,-.045,.406,w+.233,.201,.943,stone,S.stone);
    for(let h of [.121,.785,.927])b.box(0,h,.805,w,.046,.048,c);
    for(let i of both){
      b.box(i*w/2,.511,.786,.054,.952,.064,c);
      b.box(i*w/2,.944,.392,.052,.054,.802,c);
    }
    for(let j=-5;j<=5;j++){
      b.box(j*w/11,.497,.805,.034,.898,.027,c);
      if(j%2===0)b.arc(j*w/11,.477,.81,.149,.023,.039,c,9,.265,0,TAU);
    }
  });
}
function raio(b,w){
  const A=-.761,x=204.1,z=194.35,y=w.height(x,z);
  b.in(x,y,z,A,()=>{
    // Seven bays of cobalt azulejos on the Rua do Raio elevation.
    b.box(0,3.735,-5.459,25.137,13.314,10.966,0x6799e9,S.blue,1.294);
    b.box(0,3.593,-16.344,13.19,13.22,15.812,0xe8c288,S.stucco);
    hipRoof(b,0,10.221,-16.785,13.677,15.283,2.439);
    hipRoof(b,0,10.323,-5.89,24.549,10.644,2.14);
    b.box(0,-.317,.081,25.344,1.589,.39,grey,S.ashlar);
    b.panel(0,5.235,.043,24.918,10.445,0x81aeff,S.blue,21.21,8.925);
    b.box(0,10.211,0,25.734,.669,.637,stone,S.granite);
    cap(b,0,10.617,.119,26.017,1.065,grey);
    balusters(b,0,10.871,.226,24.336,1.035,grey,.428);
    for(let s of both){
      for(let d of [11.788,12.266])pillar(b,s*d,-.317,.126,.52,10.625,grey);
      pillar(b,s*1.887,4.931,.053,.281,5.216,grey);
      finial(b,s*12.165,11.879,.172,.792,grey);
      for(let i=1;i<=3;i++){
        const X=s*i*3.316;
        b.box(X,11.397,.156,.422,1.183,.534,grey,S.stone);
        orb(b,X,12.054,.151,.597,grey);
        b.ell(X,12.914,.162,.171,.29,.191,grey,7,4);
      }
    }
    for(let j=-3;j<=3;j++){
      let X=j*3.316;
      if(j===0){
        crownedDoor(b,0,.104,.157,3.568,stone,blue);
        ornateWindow(b,0,5.067,.226,1.617,3.16,1,grey);
        for(let i of both){
          pillar(b,i*1.491,5.075,.292,.316,3.772,grey,true);
          statue(b,i*1.482,5.197,.701,.825,grey);
        }
        b.box(0,4.763,.521,3.862,.256,1.51,stone);
        balusters(b,0,4.895,1.163,3.518,.935,grey,.276);
        b.poly([[-2.413,10.852],[-2.026,11.701],[-.635,12.764],[0,13.312],[.635,12.764],[2.026,11.701],[2.413,10.852]],.153,.851,grey,S.granite);
        scroll(b,0,10.561,.609,2.239,stone);herald(b,0,11.573,.772,.855);
        orb(b,0,13.127,.356,.598);
      }else{
        ornateWindow(b,X,5.076,.023,1.342,2.982,1,grey);
        blueBalcony(b,X,4.867,.115,3.236,slateBlue);
        if(Math.abs(j)===2){
          crownedDoor(b,X,.076,-.049,3.336,grey,blue);
        }else{
          ornateWindow(b,X,1.042,.059,1.41,2.249,1,grey);
          for(let s of both)b.arc(X+s*.899,1.07,.293,.19,.084,.162,stone,12,.206,0,TAU);
        }
      }
    }
    for(let s of both)for(let j of [2.019,7.573,11.558])bollard(b,s*j,0,2.084);
  });
}
function municipal(b,w){
  const x=-281.049,z=-111.017,y=w.height(x,z),A=-1.722;
  b.in(x,y,z,A,()=>{
    b.box(0,4.824,-8.193,38.423,14.934,16.407,white,S.stucco);
    hipRoof(b,0,12.361,-8.177,39.362,16.96,3.844,0xcc6c45);
    b.box(0,.253,.057,38.575,1.393,.46,grey,S.ashlar);
    cap(b,0,5.162,.125,38.617,.573,grey);
    cap(b,0,12.014,.14,39.023,.985,grey);
    for(let s of both){
      for(let U of [5.611,18.586]){
        pillar(b,s*U,-.514,.116,.829,12.615,grey);
        for(let q=0;q<15;q++)b.box(s*U,.991+q*.705,.412,.838,.068,.084,tint(grey,.81));
      }
      b.in(s*19.202,0,-8.34,-s*Math.PI/2,()=>{
        for(let i=-1;i<=1;i++){
          ornateWindow(b,i*4.454,1.268,.079,1.306,2.596,2);
          ornateWindow(b,i*4.454,5.786,.079,1.378,3.992,1);
        }
      });
      for(let j of [3.577,7.821,12.073,16.226]){
        const X=s*j;
        ornateWindow(b,X,1.288,.085,1.625,2.469,1);
        ornateWindow(b,X,5.955,.092,1.769,3.576,1);
        blueBalcony(b,X,5.71,.12,2.504,iron);
      }
      b.box(s*1.539,3.359,.415,.56,6.422,.73,grey,S.stone);
      b.box(s*1.434,8.766,.393,.43,4.365,.627,grey,S.stone);
      finial(b,s*1.515,10.361,.479,.655,grey);
    }
    crownedDoor(b,0,.179,.149,4.198,grey,0x1b5245);
    ornateWindow(b,0,6.076,.284,1.83,3.408,1);
    b.box(0,5.619,.81,4.586,.356,1.681,stone,S.stone);
    balusters(b,0,5.807,1.507,4.294,.945);
    b.poly([[-3.216,11.99],[-2.007,13.21],[0,15.582],[2.007,13.21],[3.216,11.99]],.037,1.505,stone,S.stone);
    scroll(b,0,11.527,.815,2.82,grey);
    herald(b,0,12.65,.962,1.874);
    b.cyl(0,17.705,0,.041,.065,5.53,iron,6);
    flag(b,1.734,6.752,1.507,1.268);
    b.box(0,.092,.936,8.617,.233,1.947,light,S.granite);
    for(let s of both){
      classicLamp(b,s*7.533,0,3.439);
      classicLamp(b,s*17.207,0,3.991);
    }
  });
}
function palaceFront(b,width,H,n,color,style=0){
  const step=width/n;
  b.box(0,H/2-1,-.632,width,H+2,1.374,color,S.stucco);
  b.box(0,.241,.084,width,1.41,.404,grey,S.granite);
  cap(b,0,H,.034,width+.417,.882,grey);
  cap(b,0,H*.46,.082,width,.506,grey);
  for(let s of both)pillar(b,s*(width*.5-.338),-.181,.093,.611,H+.243,stone);
  for(let j=0;j<n;j++){
    const X=(j+.5-n/2)*step;
    if(Math.abs(X)>.1)ornateWindow(b,X,1.196,.13,1.454,2.178,2,grey);
    else crownedDoor(b,X,.113,.11,3.488,grey,style===1?0x812d2d:0x264139);
    ornateWindow(b,X,H*.46+.543,.12,1.584,2.887,1,stone);
    blueBalcony(b,X,H*.46+.301,.113,2.312,iron);
  }
}
function palaces(b,w){
  // The Braganças wing opens into a small recessed court opposite City Hall.
  b.in(-179.39,w.height(-179,-114),-114.012,1.373,()=>{
    palaceFront(b,15.99,10.377,3,white);
    for(let i=0;i<3;i++){
      const X=(i-1)*5.317;
      ornateWindow(b,X,10.408,.181,1.491,2.861,1,grey);
      blueBalcony(b,X,10.243,.151,2.319,iron);
    }
    b.box(0,12.157,-.665,16.328,4.391,1.482,white,S.stucco);
    hipRoof(b,0,14.417,-7.521,16.906,15.783,2.92);
    for(let s of both){
      b.in(s*16.72,0,4.2,0,()=>palaceFront(b,17.235,12.194,4,0xf4eee1));
      hipRoof(b,s*16.72,12.577,-3.731,18.076,16.936,2.936);
      classicLamp(b,s*7.285,0,8.393);
      planter(b,s*3.049,0,1.831,736,.862);
    }
  });
  b.in(-374.29,w.height(-374,-138),-138.153,-2.047,()=>{
    palaceFront(b,28.165,10.717,7,0xf4db95,1);
    hipRoof(b,0,11.175,-9.207,28.741,19.106,3.661);
    for(let i=-3;i<=3;i++){
      b.arc(i*3.972,9.931,.226,.398,.125,.253,stone,14,.317,0,TAU);
      circle(b,i*3.972,9.93,.171,.336,0x7487a2);
    }
    flag(b,1.629,5.735,.04,1.094);
  });
}


function theatre(b,w){
  const A=-1.967,x=223.204,z=24.75,y=w.height(x,z);
  b.in(x,y,z,A,()=>{
    b.box(0,5.336,-22.927,35.059,16.125,45.847,0xe5a099,S.stucco);
    hipRoof(b,0,13.493,-23.634,35.622,45.81,3.669);
    b.box(0,7.021,-2.496,16.563,15.957,5.87,0xb4a190,S.ashlar,3.4);
    for(let s of both){
      for(let j of [8.085,16.929])pillar(b,s*j,-.29,.21,.913,14.05,grey);
      for(let j of [10.612,14.407]){
        const X=s*j;
        b.box(X,2.553,.014,3.162,5.271,.333,stone,S.granite);
        b.panel(X,2.37,.207,2.706,4.745,0x6a6b69,S.shop);
        ornateWindow(b,X,6.189,.081,1.601,3.822,2);
        blueBalcony(b,X,5.959,.12,2.52,iron);
        b.panel(X,12.119,.042,1.595,.929,0x8c9389,S.window);
      }
    }
    cap(b,0,5.477,.421,35.779,1.367,stone);
    cap(b,0,13.364,.135,35.979,1.024,stone);
    for(let j=-1;j<=1;j++){
      const X=j*5.074;
      windowArch(b,X,.117,.53,3.374,4.815,light,.331);
      b.panel(X,1.56,.613,3.325,2.921,0xbabfc4,S.darkWindow);
      for(let s of both)b.box(X+s*.583,1.632,.65,.051,3.177,.11,gilt);
      windowArch(b,X,6.516,.545,2.552,5.323,stone,.315);
      b.panel(X,8.448,.604,2.492,3.792,0xb6b8bf,S.darkWindow);
      balusters(b,X,6.279,1.153,3.733,.889,light,.315);
    }
    for(let i of [-7.551,-2.556,2.556,7.551]){
      pillar(b,i,.157,.775,.831,5.278,light);
      pillar(b,i,5.774,.81,.861,7.129,light,true);
      orb(b,i,14.92,.351,.747,grey);
    }
    b.box(0,5.214,1.34,16.794,.256,2.913,0x37534f);
    b.box(0,5.444,2.753,16.858,.38,.144,0x32544f);
    for(let i=-26;i<=26;i++)b.ell(i*.313,5.328,2.848,.043,.045,.045,0xffdb94,5,3);
    b.box(0,13.579,.738,16.717,1.243,.801,pale,S.granite);
    sign(b,0,13.55,1.166,10.536,.969,12);
    cap(b,0,14.364,.224,17.093,1.991,light);
    b.arc(0,14.682,.169,5.039,.318,1.618,stone,21,2.736);
    b.poly([[-5.25,14.633],[-3.72,16.647],[0,17.54],[3.72,16.647],[5.25,14.633]],.063,1.844,stone,S.stone);
    herald(b,0,15.826,1.007,1.218);
    for(let s of both){
      classicLamp(b,s*9.152,0,3.192);
      planter(b,s*7.549,0,2.912,524,.971);
      flag(b,s*7.551,6.556,1.189,.962);
    }
  });
}
function shopfronts(b,w){
  b.in(120.102,w.height(120,-41),-40.96,2.041,()=>{
    b.box(0,6.777,-.257,12.61,8.354,1.345,0x224a4b);
    b.panel(0,6.784,.436,12.524,7.912,white,S.crivos,6,3);
    for(let i=-6;i<=6;i++){
      b.box(i*1.024,6.735,.511,.11,8.169,.149,0x25464c);
      if(i<6)for(let h of [3.592,7.359])b.panel(i*1.022+.488,h,.534,.843,.344,white);
    }
    for(let h of [2.83,3.292,3.821,5.416,6.876,7.115,7.617,9.529,10.76])b.box(0,h,.52,12.722,.186,.21,0x274448);
    b.box(0,10.962,.226,13.124,.301,1.459,tiles);
    for(let s of both)b.panel(s*3.296,1.264,.16,4.958,2.667,0x779494,S.darkWindow);
    b.box(0,1.311,.092,2.645,2.703,.268,0x264944);
  });
  b.in(410.564,w.height(410,-141),-141.081,2.982,()=>{
    palaceFront(b,11.798,10.191,5,0xf5dfaa);
    balusters(b,0,10.543,.062,11.808,.993);
    for(let X of [-5.372,5.372])orb(b,X,11.423,.141,.785);
  });
  b.in(117.74,w.height(118,-95),-94.757,2.944,()=>{
    for(let i=0;i<2;i++){
      b.in(i?-4.002:0,0,i?-5.446:0,i?Math.PI/2:0,()=>{
        let W=i?10.963:8.143;
        b.box(0,1.981,.064,W,4.433,.309,grey,S.ashlar);
        for(let j=-1;j<=1;j++){
          windowArch(b,j*W/3,.106,.267,W/3-.422,3.529,stone,.186,false);
          b.panel(j*W/3,1.258,.293,W/3-.562,2.532,0xdfd5bd,S.shop);
        }
        b.box(0,3.926,.411,W,.688,.857,0x3f3a32);
        sign(b,0,3.953,.856,6.56,.552,13,0xeec279);
        blueBalcony(b,0,4.405,.101,W,0x453731);
        parasol(b,i?1.32:-1.683,0,2.294,0x294338,1.41);
      });
    }
  });
}
export function registerCivic(w,site,remove,dress){
  remove(269246992,108390206,108153358);
  dress(13337528,10.596,2,0xf3dc9e);
  dress(1469195533,14.5,3,white,S.stucco,{roof:tiles});
  dress(1038849964,10.876,3,0xe1e6d3);
  dress(363504378,10.199,2,0xe4c793);
  dress(108252055,11.294,3,0xf2eee3);
  site(204,194,336,raio);
  site(-281,-111,375,municipal);
  site(-272,-124,348,palaces);
  site(222,25,325,theatre);
  site(267,-87,318,shopfronts);
}

