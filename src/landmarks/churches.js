import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';
import {fountain} from './squares.js';
const bone=0xe0d5c2,sand=0xc1ac91,marble=0xefe9e1,bronze=0x4d483e;
function oculus(b,x,y,z,r,c=light,scale=1){
  circle(b,x,y,z,r,0x443938,17);
  b.arc(x,y,z+.03,r,.174,.262,c,18,r,0,TAU);
  b.arc(x,y,z+.062,r*.89,.062,.197,dark,18,r*.89,0,TAU);
  b.box(x,y,z+.084,r*1.78,.036,.03,stone);
  b.box(x,y,z+.074,.035,r*1.78,.03,stone);
}
function dial(b,x,y,z,r){
  circle(b,x,y,z,r,white,22,S.clock);
  b.arc(x,y,z+.029,r,.158,.268,dark,22,r,0,TAU);
  b.arc(x,y,z+.092,r+.13,.118,.24,light,22,r+.125,0,TAU);
}
function volutes(b,y,z,m,h,c){
  const half=[[0,h],[m*.21,h*.842],[m*.413,h*.482],[m*.479,h*.288],[m*.682,h*.13],[m*.82,h*.209],[m,.296]];
  const points=[...half.slice(1).reverse().map(([x,t])=>[-x,y+t]),...half.map(([x,t])=>[x,y+t]),[m,y-.369],[-m,y-.369]];
  b.poly(points,z,.87,c,S.ashlar);
  for(let s of both){
    for(let i=1;i<half.length;i++){
      const p=half[i-1],q=half[i];
      b.beam([s*p[0],y+p[1]+.06,z+.084],[s*q[0],y+q[1]+.06,z+.084],.23,1.391,light);
      b.beam([s*p[0],y+p[1]-.186,z+.475],[s*q[0],y+q[1]-.186,z+.475],.12,.154,dark);
    }
    b.arc(s*m*.728,y+.561,z+.548,.43,.132,.362,light,15,.53,0,TAU);
  }
  finial(b,0,y+h,.045+z,.492,light);
  cross(b,0,y+h+.635,z,2.073);
  for(let s of both)finial(b,s*m*.593,y+h*.268,z+.284,.903,stone);
}
function nave(b,W,L,H,wall=marble,n=4,tail=true){
  // Nave, sacristy and recessed stone elevations.
  const texture=wall===marble||wall===white?S.stucco:S.granite;
  let left=tail?L*.711:L,body=left*.5;
  b.box(0,H*.5-1.583,-body-.25,W,H+3.163,left+.29,wall,texture,3.124);
  hipRoof(b,0,H+.019,-body-.21,W+.76,left+1.062,Math.min(3.41,W*.23));
  if(tail){
    b.box(0,H*.436-1.671,-(L+left)/2,W*.773,H*.872+3.339,L-left+.693,wall,texture);
    hipRoof(b,0,H*.872,-(L+left)/2,W*.773+.63,L-left+1.121,2.539);
  }
  for(let s of both){
    b.in(s*W/2,0,-body-.134,-s*Math.PI/2,()=>{
      cap(b,0,H-.199,.062,left+.62,.442,sand);
      for(let j=0;j<n;j++){
        let X=(j+.5-n/2)*left/n;
        windowArch(b,X,H*.428,.059,Math.min(W*.118,1.79),H*.331,stone,.215);
      }
      if(L>20)stoneDoor(b,0,.057,.137,1.651,3.421,dark);
    });
  }
}
function portal(b,x,y,z,width,height,round=true,c=stone){
  b.in(x,y,z,0,()=>{
    stoneDoor(b,0,.104,.067,width,height,c,round);
    for(let u of both){
      pillar(b,u*(width/2+.63),0,.211,.479,height+.879,c,true);
      b.ell(u*width*.091,1.548,.118,.062,.08,.063,gilt,7,5);
    }
    cap(b,0,height+1,.245,width+1.983,.972,light);
  });
}
function twinChurch(b,w,style,x,z,A,W,L){
  const pop=style==='populo',santa=style==='santa',marcos=style==='marcos',cong=style==='congregados',tib=style==='tibaes';
  const base=w.height(x,z),g=marcos?0x998e81:cong?0xb7a185:0xbaa995;
  const B=marcos?3.493:cong?5.305:santa?4.242:pop?4.274:5.264;
  const H=marcos?14.164:cong?22.27:santa?19.383:pop?16.376:18.413;
  const M=(W-B*2)/2,T=(W-B)*.5;
  b.in(x,base,z,A,()=>{
    if(!tib)nave(b,cong?W*.768:W,L,H*.865,pop?sand:marble,Math.round(L/8),!pop&&!santa);
    b.box(0,H*.46-1.027,-2.066,W,H*.92+2.332,4.407,g,S.granite,3.21);
    b.box(0,.35,.148,W+.286,1.477,.5,dark,S.ashlar);
    cap(b,0,1.079,.294,W+.3,.526,light);
    cap(b,0,H*.89,.176,W+.276,.916,g);
    for(let s of both){
      const U=s*T;
      b.box(U,H*.5-1.389,-B*.451,B,H+2.772,B+.244,g,S.granite,3.039);
      belfry(b,U,H,-B*.451,B-.096,g,marcos?'needle':'lantern');
      for(let f of both){
        let X=U+f*(B*.5-.338);
        pillar(b,X,-.112,.398,.589,H*.523,g);
        pillar(b,X,H*.516,.411,.652,H*.475,stone);
      }
      if(!pop)dial(b,U,H-.113*H,.484,B*.177);
      cap(b,U,H*.505,.452,B+.126,.881,light);
      if(santa){
        for(let i=0;i<3;i++)b.in(U,H*(.239+i*.176),.421,0,()=>{
          b.poly([[0,-.972],[-.831,0],[0,.981],[.831,0]],.04,.267,light);
          b.poly([[0,-.656],[-.582,0],[0,.671],[.582,0]],.212,.17,0x463d33);
        });
      }else if(pop){
        for(let j of [4.67,11.154])oculus(b,U,j,.469,.723);
      }else{
        for(let j of [.237,.576]){
          const h=H*.168;
          windowArch(b,U,j*H,.442,B*.283,h,light,.264);
        }
      }
      if(marcos){
        b.in(s*14.688,0,-1.333,0,()=>{
          b.box(0,4.007,-3.04,13.418,13.832,6.135,white,S.stucco);
          cap(b,0,10.869,.1,13.95,.772,greyStone);
          balusters(b,0,11.187,0,13.633,.883,stone,.594);
          for(let j=-1;j<=1;j++){
            const X=j*3.992;
            if(j===0)stoneDoor(b,X,.257,.069,1.493,3.754,dark);
            else windowArch(b,X,1.073,.087,1.281,2.632,stone,.291);
            windowArch(b,X,4.886,.086,1.541,3.561,dark,.274);
            pediment(b,X,8.788,.132,2.858,.886,.667,stone);
            b.in(X,4.721,.314,0,()=>balcony(b,0,0,2.066,.544));
          }
        });
      }
    }
    if(santa){
      b.box(0,10.264,.285,2*M,14.116,.764,g,S.granite);
      for(let i of [-1,0,1]){
        const X=i*2.844;
        stoneDoor(b,X,.092,.436,i===0?2.104:1.824,i===0?4.338:3.707,greyStone);
      }
      for(let X of [-4.207,-1.481,1.363,4.207])pillar(b,X,.131,.606,.457,5.812,light);
      cap(b,0,6.047,.896,M*2+.473,1.742);
      for(let i of both)windowArch(b,i*2.811,7.503,.728,1.628,3.088,light,.238);
      b.box(0,9.886,.769,2.768,5.817,.339,light,S.ashlar);
      cross(b,0,8.018,1.107,3.574,greyStone);
      for(let s of both)pillar(b,s*1.382,6.545,.932,.257,6.597,dark);
      oculus(b,0,13.597,.737,1.092);
    }else if(cong){
      portal(b,0,.075,.425,3.667,6.157,true,stone);
      for(let i of [-1,0,1]){
        const X=i*3.997;
        windowArch(b,X,9.776,.312,2.011,4.76,light,.38,false);
        if(i)statue(b,X,9.894,.709,1.944,bone);
        else b.panel(0,11.529,.396,1.812,3.429,0x826652,S.darkWindow);
        pillar(b,X-1.776,-.133,.357,.604,19.666,sand);
        pediment(b,X,14.951,.504,3.356,.982,.743,sand);
      }
      pillar(b,5.754,0,.34,.682,19.778,sand);
      herald(b,0,17.549,.494,1.743);
    }else if(marcos){
      portal(b,0,.1,.326,2.245,4.603,false,dark);
      windowArch(b,0,6.489,.278,2.41,3.615,light,.327);
      balusters(b,0,6.111,1.09,4.381,.814);
      statue(b,0,10.878,.553,1.236,light);
      for(let s of both)pillar(b,s*2.835,-.004,.429,.612,12.623,stone,true);
    }else{
      portal(b,0,.068,.328,3.139,5.418,true,light);
      windowArch(b,0,7.52,.252,2.935,5.497,dark,.335);
      balusters(b,0,7.015,1.224,4.957,.971);
      for(let s of both){
        pillar(b,s*2.214,7.075,.45,.403,7.167,light,true);
        pillar(b,s*(M-.526),-.136,.333,.789,H*.921,g);
      }
    }
    for(let j=0;j<3;j++)b.box(0,.06+j*.101,.551-j*.339,W+1.245-j*.391,.19,2.359,stone,S.granite,2.758);
    if(pop||tib){
      pediment(b,0,H*.922,-.276,M*2+2.372,3.505,2.014,stone,true);
      cross(b,0,H*.922+3.56,0,2.194);
    }else{
      volutes(b,H*.919,.116,M+.265,cong?4.623:3.941,g);
      if(santa)oculus(b,0,17.869,.651,1.091);
    }
    for(let s of both)classicLamp(b,s*(W*.464),0,3.389);
  });
}
const greyStone=0xac9d8b;
function singleChurch(b,w,id,x,z,A,W,L,style){
  const small=style==='chapel',simple=style==='victor'||style==='misericordia',
    fal=style==='falperra',carmo=style==='carmo',vic=style==='vicente';
  let H=small?7.334:fal?9.766:vic?12.58:W>13?14.359:11.364;
  b.in(x,w.height(x,z),z,A,()=>{
    nave(b,W,L,H,simple?sand:marble,Math.max(2,Math.round(L/8)),L>18);
    b.box(0,H/2-.667,-.46,W,H+1.333,1.191,simple||carmo?sand:white,simple||carmo?S.granite:S.stucco,3.65);
    b.box(0,.341,.036,W+.175,1.103,.527,greyStone,S.ashlar);
    for(let s of both)pillar(b,s*(W/2-.404),-.097,.171,small?.491:.784,H+.202,stone);
    const width=small?1.751:2.516,h=small?3.07:4.136;
    portal(b,0,.181,.178,width,h,small||carmo||fal);
    if(simple||small){
      oculus(b,0,H*.732,.195,W*.081,light);
      if(!small){
        pediment(b,0,h+1.23,.423,width+2.629,1.384,1.025,stone);
        for(let s of both){
          const X=s*W*.304;
          windowArch(b,X,H*.376,.203,1.211,3.168,light,.264,false);
          statue(b,X,H*.388,.478,1.45,stone);
        }
      }
      pediment(b,0,H,-.294,W+.607,W*.283,1.863,stone,!small);
      cross(b,0,H+W*.283,0,small?1.287:2.163);
    }else{
      for(let s of both){
        const X=s*W*.267;
        windowArch(b,X,H*.491,.178,1.747,H*.248,stone,.284);
        pediment(b,X,H*.755+.09,.177,2.779,.774,.614,light);
        b.arc(X,H*.441,.286,.717,.138,.294,stone,14,.408,0,TAU);
        if(!carmo)pillar(b,s*W*.395,-.185,.186,.434,H*.97,greyStone);
      }
      if(carmo||fal)oculus(b,0,H*.719,.26,1.241,stone);
      else herald(b,0,H*.574,.426,1.947);
      volutes(b,H,.047,W*.457,H*.289,stone);
      if(vic){
        windowArch(b,0,H+.115,.564,1.352,2.473,light,.222,false);
        statue(b,0,H+.213,.65,1.269,bone);
      }
    }
    cap(b,0,H-.148,.059,W+.444,.926);
    for(let s of both)finial(b,s*(W/2-.425),H+.156,0,small?.686:1.039);
    if(carmo||vic){
      const X=carmo?0:W*.33,Z=carmo?-3.254:-L*.591;
      const R=carmo?5.264:4.239;
      b.box(X,H+1.057,Z,R,10.61,R,stone,S.granite);
      belfry(b,X,H+6.332,Z,R,sand);
      if(carmo){
        cap(b,X,H+3.359,Z,R+.371,R+.307);
        dial(b,X,H+4.938,Z+R*.5+.068,1.039);
      }
    }else if(fal){
      for(let s of both){
        const u=s*W*.373;
        b.box(u,5.645,.133,2.524,12.975,1.029,white,S.stucco);
        for(let j of both)pillar(b,u+j*1.127,-.043,.621,.293,12.611,dark);
        cap(b,u,H,.272,2.713,1.526,dark);
        windowArch(b,u,H+.298,.771,.804,1.448,greyStone);
        finial(b,u,12.421,.453,.745,greyStone);
      }
    }
  });
}


function santiago(b,w){
  const c=0xae9881;
  b.in(-128.137,w.height(-128,222),222.389,-.398,()=>{
    b.box(0,8.885,0,11.337,21.145,9.994,c,S.granite,3.546);
    for(let i of both)b.box(i*3.23,7.97,5.01,.209,2.097,.087,0x443936);
    for(let j=-1;j<=1;j++)b.panel(j*2.742,17.356,5.009,1.046,1.248,0x6a726a,S.darkWindow);
    cap(b,0,19.386,0,11.829,10.414,greyStone);
    hipRoof(b,0,19.711,0,11.84,10.656,1.461);
    // Santiago gate is east of the tower, on Rua Dom Gonçalo Pereira.
    b.in(9.14,0,-10.397,0,()=>{
      const r=2.625;
      spandrel(b,0,3.327,0,r,9.712,5.071,white);
      b.box(-3.053,1.199,0,.853,4.259,5.071,stone,S.granite);
      b.box(5.285,4.197,0,5.342,11.028,5.071,white,S.stucco);
      hipRoof(b,2.31,9.731,0,11.929,5.74,1.347);
      for(let f of both)b.in(0,0,0,f>0?0:Math.PI,()=>{
        b.arc(0,3.322,2.524,r,.311,.319,stone,21);
        for(let j of both)pillar(b,j*(r+.15),-.422,2.491,.395,3.799,stone);
        for(let i=-1;i<=1;i++)b.panel(i*2.16,7.789,2.554,1.263,2.403,0xf4eee1,S.window);
        for(let i of [1.971,5.732,7.789])b.panel(f*5.567,i,2.554,1.343,1.736,white,S.window);
        b.box(f*5.232,.721,2.531,4.756,1.646,.193,greyStone,S.granite);
        b.box(f*2.269,9.504,2.554,11.948,.181,.537,stone);
        if(f===1){
          windowArch(b,0,6.311,2.632,1.036,1.961,light,.169,false);
          statue(b,0,6.407,2.803,.93);
          pediment(b,0,8.407,2.573,2.236,.809,.582,stone,true);
        }
      });
    });
    // North oratory, tall gridded window and a two-pair bell gable.
    b.in(0,0,-12.918,Math.PI,()=>{
      b.box(0,9.81,-3.904,11.567,21.472,7.847,white,S.stucco);
      b.box(0,1.241,.106,11.674,3.412,.396,greyStone,S.granite);
      for(let j of both)pillar(b,j*5.037,.045,.086,.639,20.247,stone);
      for(let j of both){
        b.panel(j*1.823,17.64,.045,2.248,3.128,0xe6e1d1,S.window);
        pillar(b,j*3.401,.092,.872,.567,12.827,dark);
        finial(b,j*3.351,13.497,.952,.985,light);
      }
      b.box(0,6.481,.342,6.649,13.351,1.29,c,S.granite);
      stoneDoor(b,0,.165,1.078,2.927,5.12,dark,true);
      cap(b,0,5.655,1.043,7.535,1.598,stone);
      windowArch(b,0,6.355,1.072,3.674,6.557,light,.375);
      for(let k=-4;k<=4;k++)b.box(k*.379,9.103,1.272,.065,5.095,.071,iron);
      for(let k=0;k<12;k++)b.box(0,6.883+.408*k,1.279,3.527,.055,.07,iron);
      pediment(b,0,12.924,1.157,7.269,1.874,1.764,stone,true);
      cross(b,0,14.671,1.288,1.534);
      cap(b,0,20.117,-.038,12.294,1.629,greyStone);
      for(let i of [-4.265,-1.47,1.47,4.265]){
        const mid=Math.abs(i)<3,u=mid?1.014:.771,H=mid?3.5:2.739;
        b.in(i,20.404,0,0,()=>{
          for(let j of both)b.box(j*(u+.218),H*.5,-.344,.451,H,.869,stone,S.ashlar);
          spandrel(b,0,H-u-.283,-.353,u,H,.885,greyStone);
          archRim(b,0,H-u-.283,.079,u,.182,.219,light,11);
          bell(b,0,.859,.009,u*.882);
          cap(b,0,H,.041,u*2+.862,1.29,stone);
          if(!mid)orb(b,0,H+.256,0,1.199);
        });
      }
      pediment(b,0,24.047,-.243,5.967,1.755,1.397,stone,true);
      cross(b,0,25.787,.077,1.759);
      for(let j of both)finial(b,j*2.957,24.231,0,1.078,light);
    });
  });
}

function coimbras(b,w) {
  singleChurch(b,w,223138080,22.129,-.281,1.021,12.967,28.581,'chapel');
  b.in(21.983,w.height(22,9),9.826,-.536,()=>{
    b.box(0,3.833,0,7.008,9.941,6.432,greyStone,S.granite,2.27);
    hipRoof(b,0,8.824,0,7.859,7.115,1.818);
    for(let i=0;i<4;i++)b.in(0,0,0,i*Math.PI/2,()=>{
      let v=i%2?3.566:3.244;
      for(let j of both){
        pillar(b,j*3.113,-.068,v,.617,8.954,light);
        statue(b,j*2.742,6.972,v+.262,1.049,bone);
        finial(b,j*3.183,8.979,v,.924,sand);
      }
      cap(b,0,8.528,v,7.354,.83);
      windowArch(b,0,4.322,v+.097,1.596,3.221,light,.293);
      if(i===1)stoneDoor(b,0,.068,v+.033,1.361,2.677,stone,true);
    });
    cross(b,0,10.417,0,1.71);
  });
}
function populo(b,w) {
  twinChurch(b,w,'populo',-293.841,-225.104,-1.873,18.678,61.039);
  b.in(-304.85,w.height(-297,-243),-263.71,-1.872,()=>{
    b.box(0,4.64,-11.783,61.671,13.896,23.591,white,S.stucco);
    hipRoof(b,0,11.718,-11.877,62.145,24.369,3.239,tiles);
    for(let i=-6;i<=6;i++){
      const X=i*4.68;
      if(i===0)continue;
      windowArch(b,X,.793,.048,1.738,2.811,greyStone,.227);
      windowArch(b,X,4.685,.048,1.731,3.333,greyStone,.238);
      oculus(b,X,10.071,.058,.585,greyStone);
    }
    portal(b,0,.05,.101,3.241,4.064,false);
    for(let i of [-1,0,1])windowArch(b,i*1.939,5.741,.15,1.166,3.114,stone,.232);
    balusters(b,0,5.479,.812,6.538,.892);
    pediment(b,0,10.714,.356,8.711,2.976,1.374,sand,true);
    cap(b,0,11.642,.111,61.99,.663);
    for(let i of both){
      pillar(b,i*3.642,-.202,.373,.545,10.992,stone);
      for(let j=0;j<4;j++)orangeTree(b,i*(7.074+6.224*j),0,3.17,j*7+176,.836);
    }
  });
}
// Capela de São João da Ponte: a small whitewashed single-nave chapel
// (1616) with a narrower chancel, gabled slate roof and an ornate stone
// portal with a statue niche, measured from the July 2024 panoramas and
// the OSM footprint (121590142). The generic parish-church model was
// roughly twice its height with the wrong roof and front.
function ponteChapel(b,w){
  const x=514.887,z=894.301,y=w.height(x,z),A=.4;
  const whitewash=0xf0eee6,grey=0x8d867c,darkRoof=0x5a5350;
  const gable=(half,eave,ridge,zz,col)=>{
    b.tri([-half,eave,zz],[half,eave,zz],[0,ridge,zz],col,S.stucco);
  };
  const slope=(half,eave,ridge,z0,z1)=>{
    b.face([-half,eave,z0],[0,ridge,z0],[0,ridge,z1],[-half,eave,z1],darkRoof,S.stone,[-half*.2,z0*.2,0,z0*.2,0,z1*.2,-half*.2,z1*.2]);
    b.face([0,ridge,z0],[half,eave,z0],[half,eave,z1],[0,ridge,z1],darkRoof,S.stone,[0,z0*.2,half*.2,z0*.2,half*.2,z1*.2,0,z1*.2]);
    b.beam([0,ridge+.03,z0],[0,ridge+.03,z1],.16,.1,0x453f3a);
  };
  const slit=(side,zz,yy,hgt=1.5,wid=.55)=>{
    b.in(side*5.25,0,zz,side>0?-Math.PI/2:Math.PI/2,()=>{
      b.panel(0,yy,.045,wid+.22,hgt+.22,grey,S.ashlar);
      b.panel(0,yy,.07,wid,hgt,0x2e2a24,S.darkWindow);
    });
  };
  b.in(x,y,z,A,()=>{
    b.box(0,.28,-6.35,10.62,.85,13.72,grey,S.ashlar,2.6);
    b.box(0,1.9,-6.35,10.5,4.4,13.6,whitewash,S.stucco,2.6);
    b.box(0,4.08,-6.35,10.8,.18,13.9,0x4a4540);
    b.box(0,.28,-16.75,7.72,.85,7.62,grey,S.ashlar,2.6);
    b.box(0,1.6,-16.75,7.6,3.8,7.5,whitewash,S.stucco,2.6);
    b.box(0,3.48,-16.75,7.9,.18,7.8,0x4a4540);
    slope(5.45,4.1,6.5,.55,-13.2);
    slope(3.95,3.5,5.6,-12.8,-20.7);
    gable(5.25,4.1,6.5,.3,whitewash);
    gable(5.25,4.1,6.5,-13,whitewash);
    gable(3.8,3.5,5.6,-20.5,whitewash);
    for(let s of both){
      b.box(s*5.1,2.0,.28,.5,4.2,.18,grey,S.ashlar);
      b.box(s*5.1,2.0,-12.9,.5,4.2,.18,grey,S.ashlar);
      b.box(s*3.68,1.7,-20.4,.45,3.6,.18,grey,S.ashlar);
    }
    slit(-1,-4.5,2.35,1.5,.55);
    slit(-1,-9,2.2,1.1,.5);
    slit(1,-5,2.35,1.3,.5);
    slit(1,-10,2.2,1.1,.5);
    b.in(-3.8,0,-16.5,Math.PI/2,()=>{
      b.panel(0,2.0,.06,.55,1.15,grey,S.ashlar);
      b.panel(0,2.0,.085,.4,.95,0x2e2a24,S.darkWindow);
    });
    b.in(3.8,0,-17,-Math.PI/2,()=>{
      b.panel(0,2.0,.06,.55,1.15,grey,S.ashlar);
      b.panel(0,2.0,.085,.4,.95,0x2e2a24,S.darkWindow);
    });
    b.in(-5.25,0,-1.6,Math.PI/2,()=>b.panel(0,.85,.06,.35,.35,0x2e2a24));
    portal(b,0,.05,.3,1.6,2.6,true,grey);
    b.box(0,3.02,.36,1.05,1.35,.14,0x3a352e);
    b.ell(0,3.68,.36,.53,.34,.07,0x3a352e,9,4);
    statue(b,0,2.62,.44,.8,0xb8ab90);
    b.box(0,3.98,.42,2.7,.22,.3,grey,S.ashlar);
    cross(b,0,6.62,.3,1.05,grey);
    cross(b,0,5.7,-20.5,.8,grey);
    b.box(0,.09,.85,2.4,.18,1.1,0x9a9184,S.granite);
  });
}
export function registerChurches(w,site,remove,dress){
  const twins=[
    [121590117,'congregados',305.75,-128.9,3.006,25.117,37.98],
    [121590141,'santa',72.758,69.706,-2.596,18.088,49.16],
    [363528976,'marcos',134.322,110.757,2.683,14.403,26.58],
  ];
  for(let [id,...args] of twins){
    remove(id);site(args[1],args[2],427,(b,w)=>twinChurch(b,w,...args));
  }
  remove(109149780,160393061,223138080,1343853590);
  dress(13337530,10.88,2);dress(10537692,12.11,3);dress(17978905,10.292,2);
  dress(146342996,10.57,2,0xe9ebde);
  site(-299,-240,406,populo);
  site(-128,222,346,santiago);
  site(22,4,284,coimbras);
  const parish=[
    [283614112,311.866,-665.969,.836,16.521,42.202,'vicente'],
    [137954053,967.632,-300.376,1.322,15.514,42.024,'victor'],
    [160362963,-169.006,-48.608,3.018,11.115,22.977,'misericordia'],
    [365911749,-52.524,-444.301,.165,13.386,41.755,'carmo'],
    [260268773,572.926,-376.348,.979,7.867,21.544,'chapel'],
    [146229841,3098.804,3097.771,2.315,14.639,23.924,'falperra'],
  ];
  for(let args of parish){
    remove(args[0]);site(args[1],args[2],339,(b,w)=>singleChurch(b,w,...args));
  }
  remove(121590142);
  const chapel=w.byId.get(121590142);
  if(chapel)for(const c of w.colliders.query(chapel.x,chapel.z,16))if(c.rings===chapel.rings)c.height=7.7;
  site(514.887,894.301,339,(b,w)=>ponteChapel(b,w));
  site(111,76,237,(b,w)=>fountain(b,111,w.height(111,76),76,1.909,'santa'));
}

export {twinChurch,singleChurch,nave,oculus,volutes,dial,portal};

