import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';
import {label,plaque} from '../scenery/architecture.js';
import {bed,fountain} from './squares.js';
const marble=0xe6e1d9;

function nogueira(b,w) {
  b.in(266.11,w.height(266,-212),-207.83,-.0333,()=>{
    b.box(0,4.78,-13.345,21.03,13.859,26.8,0xffefd2,S.stucco);
    hipRoof(b,0,11.72,-13.36,21.58,27.23,3.126);
    for(let s of both)b.in(0,0,s===1?0:-26.74,s===1?0:Math.PI,()=>{
      b.box(0,1.97,.081,21.09,4.78,.346,0xc0ad97,S.ashlar);
      for(let j=-3;j<=3;j++){
        let u=j*2.88;
        if(!j)stoneDoor(b,u,0,.352,2.116,3.714,dark);
        else windowArch(b,u,.938,.285,1.338,2.757,light,.183);
        for(let l of [6.339,9.697]){
          b.box(u,l,.145,1.918,2.651,.218,dark,S.granite);
          b.panel(u,l,.263,1.506,2.273,white,S.window);
          b.box(u,l+1.31,.221,2.041,.173,.364,light);
        }
        if(Math.abs(j)<2)b.in(u,4.972,.238,0,()=>balcony(b,0,0,2.59,.763,j===0));
        else b.box(u,5.035,.316,2.151,.214,.532,stone);
      }
      cap(b,0,4.303,.275,21.35,.58,stone);
      cap(b,0,11.544,.12,21.444,.504,light);
      for(let k of both)pillar(b,10.22*k,-.284,.093,.533,11.824,stone);
      flag(b,-2.01,6.927,.24,.747);
      label(b,0,4.37,.272,6.084,.502,21);
    });
  });
  const garden=frame(263.39,-269,-.035);
  for(let i=0;i<5;i++){
    for(let s of both){
      const [x,z]=garden(s*6.645,(i-2)*12.337);
      bed(b,[[x-3.59,z-4.1],[x+3.59,z-4.1],[x+3.59,z+4.1],[x-3.59,z+4.1]],199+i*17+s,i%2?0xa14884:0xd54d61,.263,.42,w.height(x,z));
      orangeTree(b,x+5.011*s,w.height(x+5.011*s,z),z,328+i,.998);
    }
  }
  fountain(b,263.39,w.height(263.39,-269),-269,2.657,'garden');
  b.in(261.78,w.height(261.78,-304),-304,-.034,()=>{
    b.box(0,2.111,0,5.553,5.665,1.217,stone,S.granite);
    windowArch(b,0,1.223,.635,2.804,3.468,light,.325,false);
    statue(b,0,1.278,1.274,1.507,white);
    pediment(b,0,4.92,0,6.12,2.23,1.44,light,true);
    for(let s of both){
      finial(b,2.75*s,5.219,.251,.782);
      bench(b,6.28*s,0,4.498,-.214*s);
    }
  });
}
function seminary(b,w) {
  // Both visitor entrances are on the outside of the seminary, across the square.
  b.in(-104.424,w.height(-104,201),201.177,-.565,()=>{
    b.box(0,4.719,.041,12.32,12.046,.611,white,S.stucco);
    b.box(0,.448,.437,12.457,1.237,.211,stone,S.granite);
    stoneDoor(b,0,.1,.521,3.091,4.459,dark);
    for(let i=-1;i<=1;i++){
      b.box(i*3.79,7.815,.418,2.428,3.376,.415,dark,S.ashlar);
      b.panel(i*3.79,7.818,.639,2.026,3.047,white,S.window);
      b.in(i*3.79,6.169,.683,0,()=>balcony(b,0,0,2.458,.385));
    }
    cap(b,0,10.693,.414,12.69,.591,stone);
    label(b,0,5.196,.362,5.147,.535,42);
  });
  // Capela Árvore da Vida: a detached oval timber chapel in the seminary
  // grounds, set beside the entrance frontage on its own granite plinth.
  {
    const a=-.565,cx=-104.424+10.35*Math.cos(a)-3.5*Math.sin(a),
      cz=201.177+10.35*Math.sin(a)+3.5*Math.cos(a);
    const gy=w.height(cx,cz);
    b.in(cx,gy,cz,a,()=>{
      const rx=3.18,rz=3.42,H=5.92,timber=0x9a6234,dark=0x2c241f;
      // Granite plinth and two entrance steps facing the square (+Z).
      b.cyl(0,.02,0,rx+.34,rx+.42,.36,0x9d9587,28,S.granite,0,0,rz/rx,false);
      b.box(0,.09,rz+.42,2.89,.2,.78,0xa9a091,S.granite);
      b.box(0,.22,rz+.18,2.42,.16,.55,0xb2a999,S.stone);
      // Dark timber lining visible through the louvred envelope.
      b.cyl(0,(.34+H)*.5,0,rx-.47,rx-.47,H-.34,dark,26,0,0,(rz-.47)/(rx-.47),true);
      // Curved envelope of vertical timber louvres. The entrance bay (front)
      // opens onto a recessed dark doorway with a simple timber door.
      const n=56;
      for(let i=0;i<n;i++){
        const ang=TAU*(i+.5)/n,front=Math.sin(ang)>.86&&Math.abs(Math.cos(ang))<.34;
        if(front)continue;
        const sx=Math.cos(ang)*rx,sz=Math.sin(ang)*rz;
        const depth=.26+.07*Math.sin(ang*3+.4);
        const h=H-.34+.16*Math.cos(ang*2);
        b.in(sx,0,sz,Math.atan2(sz/(rz*rz),sx/(rx*rx))+Math.PI*.5,()=>{
          b.box(0,.34+(H-.34)*.5,0,.095,h,depth,tint(timber,.93+(i%4)*.045));
          // Short horizontal spacer blocks between slats keep the rhythm.
          for(const yy of [1.02,H*.54,H-.42])b.box(0,yy,-depth*.32,.055,.13,depth*.6,tint(0x6e4628,.95));
        });
      }
      // Solid head ring and shallow curved roof with overhanging eaves.
      b.cyl(0,H+.33,0,rx+.12,rx+.12,.34,0x5b4635,26,0,0,(rz+.12)/(rx+.12),false);
      b.cyl(0,H+.55,0,rx+.12,rx+.12,.14,0x5b4635,26,0,0,(rz+.12)/(rx+.12),true);
      const rings=[[rx+.36,rz+.36,H+.57],[rx+.03,rz+.03,H+.92],[rx*.55,rz*.55,H+1.2],[rx*.14,rz*.14,H+1.42]];
      for(let k=0;k<rings.length-1;k++){
        const [r0,s0,y0]=rings[k],[r1,s1,y1]=rings[k+1];
        for(let i=0;i<24;i++){
          const a0=i*TAU/24,a1=(i+1)*TAU/24;
          const P=[Math.cos(a0)*r0,y0,Math.sin(a0)*s0],Q=[Math.cos(a1)*r0,y0,Math.sin(a1)*s0];
          const R=[Math.cos(a1)*r1,y1,Math.sin(a1)*s1],S2=[Math.cos(a0)*r1,y1,Math.sin(a0)*s1];
          const q0=(k%2?0x6e7a73:0x626d67);
          b.face(P,Q,R,S2,q0,S.roof,[0,0,r0*.42,0,r1*.42,1,0,1]);
        }
      }
      b.cyl(0,H+1.45,0,.29,.34,.18,0x4f5b55,12);
      // Recessed doorway: dark reveal, door, lintel and threshold.
      const dz=rz-.42;
      b.box(0,1.44,dz+.06,1.86,2.62,.42,0x241d19);
      b.panel(0,1.29,dz+.3,1.16,2.34,0x5d3d26,S.door);
      b.panel(0,2.74,dz+.29,2.19,.21,0x6d4628);
      for(const s of both){
        b.box(s*1.17,1.52,dz+.14,.23,2.94,.5,0x7c512e);
        b.box(s*1.2,3.02,dz+.14,.3,.17,.62,tint(0x7c512e,.87));
      }
      b.box(0,.42,dz+.44,2.52,.12,.74,0xa9a091,S.granite);
      // Timber cross fixed to the roof ridge above the doorway, rising clear
      // of the apex so it reads in silhouette from the square.
      const cy=H+2.52,zc=.95;
      b.box(0,cy,zc,.24,2.64,.2,0x6a4a2e);
      b.box(0,cy+.62,zc,1.42,.22,.2,0x6a4a2e);
      b.box(0,H+1.31,zc,.42,.16,.38,0x4f5b55);
    });
    w.solid(cx,cz,5.7,6.0,a,7.1);
  }
  b.in(-56.87,w.height(-57,179),179.29,.681,()=>{
    b.box(0,5.16,.061,13.632,11.329,.741,white,S.stucco);
    for(let i=-1;i<=1;i++){
      let u=-1.342+i*3.221;
      b.box(u,7.633,.489,2.247,3.225,.551,dark,S.granite);
      b.panel(u,7.631,.778,1.869,2.88,white,S.window);
      b.in(u,5.996,.78,0,()=>balcony(b,0,0,2.341,.332));
    }
    b.box(-.289,7.142,.838,1.064,5.701,.16,iron);
    b.panel(-.289,7.146,.923,1.01,4.733,white,S.blue,1,3.9);
    stoneDoor(b,3.498,.087,.601,2.866,3.774,stone,false);
    pediment(b,3.498,3.976,.591,4.443,1.087,.736,dark,true);
    b.panel(-3.572,1.782,.538,1.7,3.506,0x35312e,S.door);
    label(b,-1.022,3.347,.447,3.327,.408,22);
    cap(b,0,10.686,.323,13.842,.585,stone);
    for(let i of both)pillar(b,i*6.523,0,.388,.523,10.658,stone);
  });
}
function vita(b,w){
  b.in(905.72,w.height(906,-637),-637.462,1.249,()=>{
    b.box(0,5.768,0,22.64,14.61,1.166,0xf5ebd7,S.stucco);
    b.box(0,7.01,1.162,8.35,15.87,1.362,0xae9e87,S.granite);
    stoneDoor(b,0,0,1.944,3.591,5.948,light,true);
    for(let i=-2;i<=2;i++)windowArch(b,i*1.243,6.92,1.85,.989,5.891,light,.126);
    for(let i of both){
      pillar(b,i*4.183,-.352,1.786,.567,15.409,light);
      for(let k=0;k<2;k++)for(let j of [2.91,7.218,11.02])b.panel(i*(6.22+k*3.26),j,.621,1.732,2.654,marble,S.window);
    }
    pediment(b,0,14.942,1.423,9.535,2.911,1.519,stone);
    cross(b,0,17.716,1.983,2.742);
    label(b,0,6.372,1.858,5.11,.513,41);
    plaque(b,7.803,0,2.227,.047,41,3.437);
  });
}
function convertidas(b,w){
  b.in(383.1,w.height(383,-210),-209.51,-.092,()=>{
    b.box(0,5.633,.1,22.181,14.971,.726,white,S.stucco);
    b.box(0,1.149,.517,22.1,3.751,.345,stone,S.granite);
    for(let i=-3;i<=3;i++){
      const u=i*3.121;
      if(i!==-2){
        b.box(u,2.51,.735,1.546,2.557,.324,dark);
        b.panel(u,2.52,.917,1.323,2.181,white,S.darkWindow);
      }
      b.panel(u,8.419,.478,1.693,3.41,0x865c44,S.crivos);
      for(let s of both)b.box(u+s*.958,8.419,.55,.241,3.745,.271,stone);
      cap(b,u,10.223,.587,2.332,.435,stone);
      b.box(u,6.621,.572,2.32,.196,.39,stone);
    }
    stoneDoor(b,-6.226,.114,.745,2.024,4.44,light);
    pediment(b,-6.226,4.862,.787,3.883,1.191,.654,stone,true);
    cap(b,0,12.863,.354,22.197,.737,stone);
    label(b,4.28,4.334,.478,3.79,.511,44);
  });
}
function diogo(b,w) {
  b.in(-196.19,w.height(-196,409),409.39,1.219,()=>{
    b.box(0,2.926,.182,43.89,8.764,.938,0xf6efdf,S.stone,4.046);
    b.box(0,5.633,1.137,16.99,2.541,3.771,marble,S.stucco);
    b.box(0,2.017,.647,13.777,4.952,.469,0x243849,S.glass);
    for(let i=-4;i<=4;i++)b.box(i*1.554,2.211,.948,.138,4.372,.346,metal);
    for(let i=-2;i<=2;i++){
      b.box(0,4.457,3.164+i*1.118,16.25,.134,.137,metal);
      b.box(i*3.701,4.39,3.221,.105,.148,5.158,metal);
    }
    b.box(0,4.198,5.663,16.33,.174,.196,metal);
    label(b,0,5.561,3.038,13.915,.923,20);
    for(let s of both){
      b.box(s*13.276,1.665,1.061,11.355,4.553,.941,marble,S.ashlar,4.681);
      b.beam([s*7.858,0,.951],[s*7.858,4.2,5.641],.119,.12,metal);
      planter(b,s*5.7,.183,2.621,984+s,.85);
    }
  });
}
const metal=0x9ca1a1;


function annex(b,w,x,z,a,id,width,floors,c,church=false){
  b.in(x,w.height(x,z),z,a,()=>{
    b.box(0,1.71*floors-.264,.026,width,3.8*floors+1,.52,c,S.stucco);
    b.box(0,.419,.233,width,1.52,.244,stone,S.granite);
    stoneDoor(b,0,.063,.361,2.035,2.804,stone,church);
    const n=Math.floor(width/5.685);
    for(let i=-n;i<=n;i++)for(let f=0;f<floors;f++){
      if(!i&&!f)continue;
      let u=i*width/(2*n+1),v=2.022+f*3.667;
      b.box(u,v,.286,1.686,2.155,.393,dark,S.stone);
      b.panel(u,v,.503,1.35,1.93,white,S.window);
      b.box(u,v-1.071,.473,1.872,.145,.468,light);
      if(f&&church)b.in(u,v-1.14,.476,0,()=>balcony(b,0,0,1.895,.462,true));
    }
    const h=floors*3.677;
    cap(b,0,h,.224,width+.16,.652,stone);
    label(b,0,3.339,.301,Math.min(width-.47,5.977),.459,id);
    if(church){
      pediment(b,0,h+.281,-.395,width+.4,2.156,1.867,light,true);
      cross(b,0,h+2.202,.024,1.479,dark);
    }
    for(let s of both)planter(b,s*1.831,.023,.93,867+s,.651);
  });
}
function traje(b,w){
  annex(b,w,223.39,181.09,.868,24,8.35,2,white,false);
  plaque(b,224.12,w.height(224.12,184.41),184.41,.532,24,1.845);
}
function dume(b,w){
  b.in(-890.46,w.height(-890,-1911),-1911.16,-1.511,()=>{
    b.box(0,1.748,0,35.18,5.461,1.014,stone,S.granite);
    for(let i=-4;i<=4;i++){
      if(!i)stoneDoor(b,0,0,.587,2.837,3.13,light,true);
      else windowArch(b,i*3.834,1.111,.554,1.422,2.571,light,.155);
    }
    cap(b,0,4.422,.394,35.881,.5,stone);
    label(b,0,3.947,.522,5.288,.515,26);
    for(let s of both){
      b.box(9.43*s,.226,3.008,9.561,.526,3.047,0xad8a63,S.granite);
      for(let j=0;j<5;j++){
        b.box(9.43*s+(j-2)*1.768,.618,2.881,1.121,.496,1.964,stone,S.ashlar);
        b.box(9.43*s+(j-2)*1.768,.887,2.882,.711,.069,1.526,dark);
      }
    }
  });
  plaque(b,-886.91,w.height(-887,-1915),-1915,-1.166,26,2.854);
}
function priscos(b,w){
  annex(b,w,-4432.89,5769.41,-1.836,27,24,2,white,true);
  b.in(-4410.21,w.height(-4410,5762),5762.05,2.876,()=>{
    b.box(0,5.151,-2.371,7.99,13.21,6.818,white,S.stucco);
    stoneDoor(b,0,.411,1.154,2.457,4.481,dark);
    windowArch(b,0,6.505,1.133,2.027,3.743,stone,.186);
    pediment(b,0,11.599,.569,8.521,2.182,1.731,light,true);
    cross(b,0,13.607,1,1.981);
    b.box(-5.231,5.72,-.408,3.734,13.881,4.493,stone,S.granite);
    belfry(b,-5.231,12.554,-.405,3.795,stone,'needle');
  });
}
function strings(b,w){
  annex(b,w,-3955.14,6838.87,-2.627,25,17.1,1,white);
  b.in(-3955.14,w.height(-3955,6839),6838.87,-2.627,()=>{
    hipRoof(b,0,3.994,-5.038,17.84,10.994,2.013);
    for(let s of both){
      b.ell(s*1.872,1.451,.581,.348,.317,.143,0x965237,9,5);
      b.ell(s*1.872,1.782,.581,.251,.227,.139,0xb0693a,9,5);
      b.box(s*1.872,2.143,.661,.119,.905,.138,0x6a4835);
      circle(b,s*1.872,1.701,.754,.101,iron,10);
    }
  });
}
export function registerMuseums(w,site,remove,dress) {
  for(let [id,h,f,c,t,flat] of [[3766474,13.11,3,white],[17305242,11.981,2,white],[108351556,6.99,2,marble,S.stucco,true],[439194283,6.98,2,marble,S.stucco,true],[146342994,7.65,2,white],[166656891,3.91,1,white,S.stucco,true],[159104086,4.68,1,light,S.granite],[1573164095,9.26,2,white],[843199151,7.115,2,white],[538544504,10.113,2,white]]){
    dress(id,h,f,c,t);w.byId.get(id).roof=!flat;
  }
  site(261,-263,264,nogueira);
  site(-84,185,196,seminary);
  site(906,-637,296,vita);
  site(383,-210,232,convertidas);
  site(-188,409,249,diogo);
  site(223,181,137,traje);
  site(-890,-1911,223,dume);
  site(-4431,5769,264,priscos);
  site(-3955,6838,198,strings);
}

