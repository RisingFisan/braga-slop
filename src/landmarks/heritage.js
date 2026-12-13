import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';
import {label,plaque} from '../scenery/architecture.js';
import {twinChurch,singleChurch,nave,oculus,volutes,dial,portal} from './churches.js';
import {fountain} from './squares.js';
const cream=0xf7ecda,grey=0xa79d91,granite=0x9d8c75;
function monastery(b,w){
  const x=-4545.63,z=-630.524,y=w.height(x,z);
  twinChurch(b,w,'tibaes',x,z,1.565,23.123,71.8);
  b.in(x,y,z,1.565,()=>{
    b.box(0,9.247,-41.097,17.844,13.728,61.516,white,S.stucco);
    hipRoof(b,0,16.33,-39.944,18.652,66.228,4.016,0xe9783d);
    b.box(0,8.48,-17.251,23.419,17.296,31.277,cream,S.stucco);
    hipRoof(b,0,17.127,-17.314,24.351,30.819,3.719);
    for(let i=0;i<4;i++){
      const A=i*1.571;
      b.in(0,0,-55.722,A,()=>{for(let k=-1;k<=1;k++)windowArch(b,k*4.516,12.665,9.054,1.706,3.075,stone,.27)});
    }
    // Continuous white, two-storey monastery frontage parallel to the cloister.
    b.in(45.222,0,.129,0,()=>{
      b.box(0,3.991,-4.97,67.426,13.42,10.223,cream,S.stucco);
      hipRoof(b,0,10.751,-6.451,68.812,13.742,3.722,0xe67547);
      cap(b,0,10.677,.124,68.304,.492,stone);
      cap(b,0,4.763,.159,67.617,.439);
      b.box(0,.255,.145,67.531,1.642,.352,dark,S.granite);
      for(let j=-7;j<=7;j++){
        let X=j*4.382;
        if(j!==0){
          b.box(X,2.426,.176,1.529,2.324,.277,grey,S.stone);
          b.panel(X,2.458,.33,1.162,2.039,cream,S.darkWindow);
        }
        windowArch(b,X,5.972,.323,1.33,2.774,granite,.235);
        if(j%2===0)b.in(X,5.747,.233,0,()=>balcony(b,0,0,1.972,.485));
        if(j%3===0)pillar(b,X+1.972,-.324,.228,.416,10.821,stone);
      }
      portal(b,0,.143,.383,2.464,3.556);
      herald(b,0,9.414,.621,1.045);
      flag(b,-.986,6.657,.718,1.321);
      for(let s of both)classicLamp(b,s*15.683,0,3.426);
      plaque(b,4.973,0,3.222,0,29,2.647);
    });
    hipRoof(b,77.036,10.629,-31.901,13.424,62.175,3.393,0xdd7045);
    for(let i=0;i<10;i++){
      let X=16.634+i*5.87;
      b.box(X,.471,8.786,.503,1.02,.504,grey);
      orb(b,X,.912,8.786,.393,grey);
    }
    b.box(29.711,-.481,10.433,87.783,.944,20.795,light,S.calçada,2.38);
    for(let i=0;i<4;i++)b.box(0,i*.072-.19,3.872-i*.869,25.351-i*.573,.326,3.281,stone,S.granite);
  });
}
function real(b,w){
  b.in(-1152.441,w.height(-1152,-1143),-1142.915,-.347,()=>{
    b.box(0,3.361,0,5.811,8.899,5.834,granite,S.granite,2.386);
    hipRoof(b,0,7.867,0,6.636,6.659,1.733,0xb1593a);
    for(let k=0;k<4;k++){
      b.in(0,0,0,k*Math.PI/2,()=>{
        b.box(0,1.977,4.164,5.591,6.597,3.993,granite,S.granite,2.314);
        hipRoof(b,0,5.324,4.237,6.055,4.576,1.24,tiles);
        cap(b,0,5.189,6.062,5.956,.507,dark);
        for(let i=-1;i<=1;i++){
          let X=i*1.678;
          windowArch(b,X,1.249,6.182,1.203,3.445,stone,.178,false);
          opening(b,X,1.26,6.211,1.128,3.347,tint(granite,.829));
        }
        b.panel(0,3.208,6.225,.269,1.909,0x443832);
        windowArch(b,0,5.972,2.944,.659,1.304,stone,.169,false);
        for(let j of both)pillar(b,j*2.489,.186,6.222,.242,4.986,stone);
      });
    }
    cross(b,0,9.471,0,.908);
  });
  singleChurch(b,w,131049722,-1160.614,-1129.661,-.346,13.457,42.387,'jeronimo');
  b.in(-1169.477,w.height(-1160,-1131),-1130.127,-.348,()=>{
    b.box(0,6.216,-3.048,4.232,14.479,5.462,white,S.stucco);
    belfry(b,0,13.531,-3.025,4.195,grey,'lantern');
    dial(b,0,11.44,-.244,.725);
  });
  plaque(b,-1147.667,w.height(-1148,-1133),-1132.25,-.375,37);
}
function waterHouse(b,w,x,z,A,domeColor=0xd34f32){
  b.in(x,w.height(x,z),z,A,()=>{
    b.cyl(0,.409,0,1.839,1.94,3.586,domeColor,12,S.stucco);
    b.cyl(0,2.243,0,1.984,1.972,.236,grey,12);
    dome(b,0,2.353,0,1.853,1.489,grey,18,6);
    orb(b,0,3.822,0,.781,dark);
    b.box(0,.969,1.805,1.426,2.215,.386,dark,S.stone);
    b.panel(0,.889,2.012,.946,1.771,0x554340,S.door);
    pediment(b,0,2.148,1.773,2.134,1.208,.827,grey);
    herald(b,0,2.684,2.142,.654);
    b.box(0,.044,2.165,1.818,.179,.92,light,S.granite);
    for(let s of both)pillar(b,s*.692,-.089,1.893,.165,2.143,grey);
    for(let i=0;i<3;i++){
      const d=2.673+i*2.136;
      const xx=x+d*Math.sin(A),zz=z-d*Math.cos(A);
      b.box(0,w.height(xx,zz)-w.height(x,z)-.424,-d,1.164,1.574,2.225,grey,S.granite);
      b.box(0,w.height(xx,zz)-w.height(x,z)+.396,-d,1.441,.183,2.247,stone,S.stone);
    }
  });
}
function fontes(b,w){
  waterHouse(b,w,1710.92,-2186.398,1.034);
  waterHouse(b,w,1811.814,-2219.481,2.183,0xcf5737);
  waterHouse(b,w,1919.7,-2262,1.03,0xd66c39);
  waterHouse(b,w,1740.786,-2134.082,-.797,0xbd5030);
  waterHouse(b,w,1745.687,-2074.622,2.515,0xe0a377);
  waterHouse(b,w,1743.206,-2080.941,.733,0xbbb2a4);
  waterHouse(b,w,1647.228,-2190.566,-.93,0xd66c39);
  plaque(b,1707.59,w.height(1707.6,-2181),-2180.907,1.014,30,1.917);
}
function chica(b,w){
  // Romantic villa in Palmeira. The towers and the steep roof are visible
  // over the garden wall from the old road.
  const x=-270.12,z=-4306.164,y=w.height(x,z);
  const c=0xe6cc83,r=0x49555a;
  b.in(x,y,z,-.107,()=>{
    b.box(0,4.765,-.647,20.041,15.618,24.391,c,S.stucco);
    b.box(-3.471,4.042,5.467,14.116,13.691,13.302,0xeac176,S.stucco);
    hipRoof(b,0,12.66,-1.832,21.229,24.895,6.381,r);
    for(let i=0;i<4;i++)b.in(0,0,0,i*Math.PI/2,()=>{
      const f=i%2?10.132:i===2?12.916:12.172;
      cap(b,0,6.105,f,20.302,.481,stone);
      for(let j=-2;j<=2;j++){
        const X=j*3.776;
        b.in(X,0,f,0,()=>{
          windowArch(b,0,1.011,.019,1.419,3.512,light,.276);
          windowArch(b,0,7.014,.016,1.448,3.312,light,.227);
          pediment(b,0,10.641,.19,2.743,1.13,.732,light);
          if(j%2)balcony(b,0,6.802,2.316,.614);
        });
      }
    });
    b.in(3.683,0,12.095,0,()=>{
      b.box(0,5.62,.421,5.44,12.719,3.265,c,S.stucco);
      portal(b,0,.085,2.1,2.052,3.603);
      for(let i of both)windowArch(b,i,6.436,2.085,1.319,3.078,light,.167);
      pediment(b,0,11.299,1.693,6.005,3.926,1.423,stone,true);
    });
    for(let [X,Z,R,H] of [[-9.663,9.524,2.779,17.766],[9.246,5.743,2.671,15.817],[-9.984,-7.329,3.435,19.372],[2.242,-11.774,3.505,21.227]]){
      b.in(X,0,Z,0,()=>{
        b.cyl(0,H/2-1.42,0,R,R+ .16,H+2.84,c,12,S.stucco);
        for(let k=0;k<8;k++)b.in(0,0,0,k*TAU/8,()=>{
          windowArch(b,0,H-4.247,R+.055,1.05,3.021,light,.182);
          if(k%2===0)windowArch(b,0,6.586,R+.11,.98,2.873,light,.176);
        });
        for(let j of [H-5.22,H-.454,H])b.cyl(0,j,0,R+.281,R+.16,.284,stone,16);
        b.cyl(0,H+3.095,0,.063,R+.424,6.231,r,12);
        finial(b,0,H+6.151,0,.744,light);
      });
    }
    for(let X of [-4.6,5.84]){
      b.box(X,16.671,-4.453,1.108,6.542,1.714,c,S.stucco);
      cap(b,X,19.837,-4.453,1.496,1.933,light);
    }
  });
  plaque(b,-277.434,w.height(-277.43,-4286.38),-4286.38,.191,45,2.552);
}


function remains(b,seed,W,D){
  let r=rng(seed);
  const c=[0xc0ad92,0xb7a58d,0xa79172,0x927c64,0xa59585];
  b.box(0,-.035,0,W,.194,D,0x9e7b5d,S.earth,2.77);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const X=W/4*(i-1.5),Z=D/4*(j-1.5);
    b.box(X,.073,Z,W/4-.846,.121,D/4-.842,choose(r,c),S.slabs);
    b.in(X,.126,Z,0,()=>{
      for(let q=0;q<2;q++){
        b.in(0,0,0,q*Math.PI/2,()=>{
          let L=q?D/4:W/4,z=q?-W/8:-D/8;
          const n=Math.max(2,Math.round(L/.77));
          for(let t=0;t<n;t++){
            let y=.311+r()*.819;
            if(r()>.875)continue;
            b.box((t+.5-n/2)*L/n,y/2-.012,z+r()*.138,L/n-.028,y,.48+r()*.15,choose(r,c),S.ashlar,1.533);
          }
        });
      }
      if(r()>.568)for(let k=0;k<4;k++){
        let xx=(k%2-.5)*W*.104,zz=((k>>1)-.5)*D*.101;
        b.cyl(xx,.495,zz,.297,.322,.996+r()*.803,0x905b44,8,S.brick);
        b.cyl(xx,.088,zz,.449,.473,.267,dark,8);
      }
    });
  }
}
function termas(b,w){
  const x=-386.019,z=413.828,y=w.height(x,z);
  b.in(x,y,z,-.288,()=>{
    b.box(0,-.423,0,25.532,.902,31.154,dark,S.stone);
    remains(b,617,21.6,26.224);
    const c=0x5d554a;
    for(let i=0;i<=6;i++){
      const Z=(i-3)*4.924;
      for(let s of both){
        b.box(s*11.87,2.648,Z,.201,6.007,.234,c);
        b.beam([s*12.911,5.51,Z],[0,7.043,Z],.308,.178,c);
        b.beam([s*11.862,3.535,Z],[s*9.322,5.941,Z],.097,.152,c);
      }
      b.box(0,5.359,Z,24.066,.118,.089,c);
    }
    for(let s of both){
      b.face([s*13.002,5.65,-15.751],[0,7.184,-15.751],[0,7.184,15.751],[s*13.002,5.65,15.751],0x84614c,S.stone,[0,0,3,0,3,7,0,7]);
      b.box(s*11.894,4.817,0,.179,1.759,30.366,c,S.stone);
      b.box(0,4.88,s*14.877,23.882,1.677,.202,c,S.stone);
      b.box(s*11.832,.974,0,.085,.081,29.672,c);
      b.box(0,1.035,s*14.723,22.996,.081,.078,c);
    }
    label(b,0,4.744,15.019,8.588,.748,16);
    for(let i=0;i<3;i++)b.box(0,i*.083-.177,15.926-.559*i,21.853-i*.002,.374,.898,stone,S.granite);
    plaque(b,5.299,.052,16.585,0,47);
  });
  // Remnants of the adjacent Roman theatre, visible from the path.
  b.in(-411.52,w.height(-411,398),398.4,.528,()=>{
    for(let i=0;i<8;i++){
      let R=5.261+i*1.268,Y=.331+i*.373;
      for(let k=0;k<17;k++){
        if((i*33+k*43)%37===1)continue;
        let a=Math.PI+(k+.5)*Math.PI/17;
        b.in(Math.cos(a)*R,Y,Math.sin(a)*R,a,()=>b.box(0,-Y/2,0,1.244,Y+.157,R*.18,stone,S.granite,2.47));
      }
    }
  });
}
function idol(b,w){
  b.in(268.108,w.height(268,175),175.617,-.303,()=>{
    b.box(0,2.031,-15.843,6.808,6.666,31.773,0xa6937e,S.ashlar,2.948);
    b.box(0,5.311,-15.814,7.258,.268,32.175,0x797876);
    b.panel(0,2.342,.091,5.947,4.716,0x505b5f,S.darkWindow);
    b.box(0,4.222,.075,6.885,.624,.76,0x253138);
    label(b,0,4.223,.489,5.29,.521,17);
    b.box(0,1.354,.175,2.967,2.772,.233,0x123443);
    b.panel(0,1.362,.307,2.721,2.543,0xb0c3b9,S.window);
    for(let s of both)b.box(s*2.9,1.954,.304,.19,4.01,.213,steelGrey);
    plaque(b,2.49,.051,1.695,.104,17,1.721);
  });
}
const steelGrey=0x56636a;
function domus(b,w){
  b.in(-300.017,w.height(-300,148),148.636,-.405,()=>{
    b.box(0,2.421,-6.147,27.707,7.344,12.385,0xf6e6c6,S.stucco);
    hipRoof(b,0,6.112,-6.034,28.614,12.987,2.755);
    for(let i=-3;i<=3;i++){
      const X=i*3.764;
      if(i===-1)stoneDoor(b,X,.071,.104,1.847,3.291,stone);
      else windowArch(b,X,1.04,.101,1.673,2.792,stone,.267);
    }
    cap(b,0,5.977,.053,28.083,.637);
    label(b,-3.775,4.321,.111,3.382,.511,18);
    flag(b,0,4.334,.04,1.136);
  });
}
function mound(b,w){
  b.in(-555,w.height(-555,5181),5181,-.931,()=>{
    const r=rng(714);
    for(let i=1;i<15;i++){
      let a=(i+.5)*TAU/16;
      b.in(Math.sin(a)*3.687,-.434,Math.cos(a)*3.687,-a,()=>{
        b.ell(0,0,0,2.032,2.142+r()*.361,2.861,0x7d9d4c,7,5,.164);
      });
    }
    b.box(0,.202,2.859,2.654,.671,5.619,0x806950,S.earth);
    for(let s of both)for(let i=0;i<5;i++){
      b.ell(s*(.718+r()*.13),1.275,4.611-i*.858,.388,.647+r()*.312,.631,choose(r,[dark,deep,grey,granite]),7,4,.162);
    }
    b.box(0,1.07,2.203,1.708,1.331,.44,0x342f28);
    b.ell(0,2.023,3.189,1.368,.31,1.228,granite,8,4,.17);
    b.ell(0,2.172,1.524,1.414,.312,1.478,grey,8,4,.23);
    plaque(b,2.865,0,6.485,-.053,31,2.135);
  });
}
export function registerHeritage(w,site,remove,dress){
  remove(159104082,131049722,185016732,1589963367,1589963366,1590294759,
    1590294760,1590294761,1589952400,1354762317,819854796,146343020,207757484);
  dress(2271296,10.741,2,white);
  dress(159104084,8.812,2,cream);
  site(-4525,-606,680,monastery);
  site(-1152,-1140,357,real);
  site(1759,-2152,337,fontes);
  site(-270,-4305,508,chica);
  site(-385,415,268,termas);
  site(266,171,214,idol);
  site(-299,147,229,domus);
  site(-555,5182,219,mound);
  for(let b of w.allBuildings)if(b.id===11244034&&b.size>22)b.special=true;
}

