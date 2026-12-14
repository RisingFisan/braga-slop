import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';
import {MUNICIPAL,MAIO,fieldXY} from '../world/sites/pitches.js';

const concrete=0xc0bbb0,riser=0xa4998b,steel=0x5b676a,roof=0xe6e1d6;
function goal(b,sign){
  b.in(0,0,sign*52.5,sign>0?0:Math.PI,()=>{
    b.box(0,2.489,0,7.53,.129,.135,white);
    for(let i of both){
      b.box(i*3.661,1.235,0,.131,2.54,.136,white);
      b.box(i*3.661,.092,1.103,.085,.081,2.179,white);
      b.box(i*3.661,1.216,1.971,.071,2.49,.065,steel);
      b.beam([i*3.661,2.425,0],[i*3.661,2.412,1.977],.046,.048,white);
      for(let j=1;j<12;j++)b.box(i*3.652,1.227,j*.163,.012,2.451,.014,white);
      for(let j=1;j<14;j++)b.box(i*3.652,j*.176,.988,.013,.012,1.974,white);
    }
    for(let i=-21;i<=21;i++){
      b.box(i*.17,1.213,1.979,.016,2.43,.018,white);
      b.box(i*.17,2.43,.986,.012,.013,1.972,white);
    }
    for(let i=1;i<=14;i++)b.box(0,i*.173,1.98,7.32,.014,.016,white);
    for(let i=1;i<12;i++)b.box(0,2.415,i*.164,7.32,.015,.016,white);
  });
}
function flags(b){
  for(let sign of both){
    goal(b,sign);
    for(let i of both){
      b.cyl(i*34,.783,sign*52.5,.024,.024,1.645,0xf6d128,6);
      b.tri([i*34,1.601,sign*52.5],[i*34,1.265,sign*52.5],[i*34+.539,1.433,sign*52.5+.322],0xf05327);
    }
  }
}
function grandstand(b,side){
  b.in(0,0,0,side>0?-Math.PI/2:Math.PI/2,()=>{
    // Local front faces the field. Two separate banks of seats, recessed
    // hospitality floor, stairways and open concrete frames to the rear.
    const S0=-44.1;
    b.box(0,-.013,-67,127,1.682,45.46,concrete,S.granite,4);
    b.box(0,7.589,-70.624,125.54,16.182,11.754,riser,S.stone,5.6);
    b.box(0,15.224,-64.196,125.854,3.988,5.821,steel,S.stone);
    b.panel(0,15.42,-61.266,124.745,2.295,0x293d45,S.glass,55,1);
    for(let i=-14;i<=14;i++)b.box(i*4.371,15.262,-61.137,.235,2.927,.323,concrete);
    b.box(0,17.177,-72.397,128.351,.613,26.728,concrete,S.stone);
    for(let unit=0;unit<2;unit++){
      const rows=unit?27:26;
      let y=unit?17.53:1.381,z=unit?-60.285:S0,h=unit?.535:.471;
      for(let i=0;i<rows;i++){
        const Y=y+i*h,Z=z-.804*i;
        b.box(0,Y-.321,Z,125.97,.671,.868,i%2?0xa9a59b:0x9b978f,S.stone,3.9);
        b.box(0,Y+.121,Z-.198,125.861,.356,.158,i%6===5?0x555f65:0x747d81);
        b.box(0,Y+.039,Z+.057,126,.079,.444,0x9a9994);
        for(let j=-5;j<=5;j++){
          const X=j*11.83;
          b.face([X-.591,Y+.096,Z+.418],[X+.591,Y+.096,Z+.418],[X+.591,Y+.558,Z-.442],[X-.591,Y+.558,Z-.442],0xfed368);
          if(i===9&&j%2===0){
            b.box(X,Y+.887,Z-.62,2.633,2.224,2.247,0x333c42);
            b.box(X,Y+2.068,Z-.462,2.962,.288,2.756,concrete);
          }
        }
      }
      for(let s of both){
        let X=s*63.1;
        b.beam([X,y-.338,z+.434],[X,y+rows*h-.112,z-rows*.804],.29,.666,concrete);
        b.beam([X,y+.969,z+.434],[X,y+rows*h+1.178,z-rows*.804],.058,.064,steel);
        for(let i=0;i<rows;i+=2)b.box(X,y+i*h+.482,z-i*.804,.052,1.167,.052,steel);
      }
    }
    for(let i=-7;i<=7;i++){
      const x=i*8.985;
      b.box(x,15.872,-84.23,1.112,35.836,2.872,concrete,S.stone,4.2);
      b.beam([x,1.24,-80.67],[x,16.797,-60.564],.775,1.133,riser);
      b.beam([x,5.05,-89.084],[x,32.742,-80.965],.86,1.326,concrete);
      b.beam([x,.32,-46.265],[x,12.598,-64.451],.646,1.218,riser);
      b.beam([x,16.986,-60.822],[x,31.632,-82.823],.699,.993,concrete);
      b.box(x,35.095,-84.499,.648,8.935,1.223,steel);
    }
    for(let j of [9.44,18.022,26.66,31.148]){
      b.box(0,j,-82.71,127.71,.441,14.95,concrete,S.stone,4);
    }
    b.box(0,2.669,-89.115,126.25,4.633,.551,steel);
    for(let j=-10;j<=10;j++){
      b.panel(j*5.917,2.729,-89.451,4.916,3.647,0x476871,S.darkWindow);
    }
    b.box(0,.614,-41.302,119.999,1.256,.19,0xa3292c);
    for(let j=-5;j<=5;j++){
      b.panel(j*10.79,.663,-41.186,9.236,.876,0xedece2,S.screen,.979,.317,.011,.429);
    }
  });
  // Each cantilever hangs from the same shallow catenary.
  for(let i=0;i<13;i++){
    let X=17.75+i*5.278,Y=roofHeight(X),u=X+5.301,v=roofHeight(u);
    for(let s of [0,.38]){
      const c=s?roof:0xbaafa1;
      b.face([X*side,Y+s,-65],[u*side,v+s,-65],[u*side,v+s,65],[X*side,Y+s,65],c,S.stone,[0,0,1.1,0,1.1,26,0,26]);
    }
    for(let j of both)b.face([X*side,Y,j*65],[u*side,v,j*65],[u*side,v+.47,j*65],[X*side,Y+.47,j*65],steel);
  }
  b.box(side*17.78,roofHeight(17.78),0,.498,.961,130.3,steel);
  for(let z=-62.87;z<63;z+=2.073){
    b.box(side*18.36,roofHeight(18.36)-.601,z,.495,.467,1.83,0xffedcd,S.lamp);
  }
}
function roofHeight(u){return 34.102+u*u*.00089}
function quarry(b){
  const r=rng(6004),colors=[0x766558,0x826f60,0x8d7967,0x998470,0xa5907a];
  let prev,prevCol;
  for(let row=0;row<8;row++){
    const ring=[],colRing=[];
    for(let i=0;i<=36;i++){
      const X=-95+i*5.292+(r()-.5)*3.11;
      const base=22.186+4*Math.sin(i*.68)+3.6*Math.cos(i*.11)+r()*3.811;
      const y=-2.482+row/7*base+(r()-.41)*2.192;
      const z=71.61+(r()-.5)*4.27+row*1.418;
      ring.push([X,y,z]);
      const ci=clamp(Math.round(row/7*(colors.length-1)+(r()-.5)*1.4),0,colors.length-1);
      colRing.push(colors[ci]);
      if(row&&i){
        const a=prev[i-1],c=prev[i],d=ring[i],e=ring[i-1],s=.14;
        b.tri(a,c,d,[prevCol[i-1],prevCol[i],colRing[i]],S.stone,[a[0]*s,a[1]*s,c[0]*s,c[1]*s,d[0]*s,d[1]*s]);
        b.tri(e,a,d,[colRing[i-1],prevCol[i-1],colRing[i]],S.stone,[e[0]*s,e[1]*s,a[0]*s,a[1]*s,d[0]*s,d[1]*s]);
      }
      if(row===7){
        if(i){
          const p0=ring[i-1],p1=ring[i],g=.25;
          b.face(p0,p1,[X,-4.71,106],[p0[0],-4.732,106],0x75814d,S.grass,[p0[0]*g,p0[2]*g,p1[0]*g,p1[2]*g,X*g,106*g,p0[0]*g,106*g]);
        }
        if(r()>.57)b.ell(X,y-.793,z+1.117,3.342,2.015,3.106,0x577a36,7,4);
      }
    }
    prev=ring;prevCol=colRing;
  }
  for(let j of both)b.box(j*7.381,9.321,69.697,.546,20.671,.563,steel);
  b.box(0,15.137,68.342,20.581,11.073,1.317,0x2d3539);
  b.in(0,15.137,67.652,Math.PI,()=>b.panel(0,0,0,19.616,10.091,white,S.screen));
}
function pedreira(b,w){
  const P=MUNICIPAL;
  b.in(P.x,w.height(P.x,P.z),P.z,P.a,()=>{
    flags(b);
    for(let s of both)grandstand(b,s);
    for(let j=-24;j<=24;j++){
      let Z=j*2.664;
      for(let k=0;k<8;k++){
        let A=-18.51+k*4.628,B=A+4.628;
        b.beam([A,roofHeight(A)+.268,Z],[B,roofHeight(B)+.268,Z],.052,.052,steel);
      }
    }
    quarry(b);
    for(let s of both)for(let i=0;i<4;i++){
      let X=s*(45+i*11.17);
      b.box(X,2.543,-64.773,2.61,5.257,.557,concrete);
      b.box(X,4.956,-64.48,2.626,.59,.19,0x972d2d);
    }
  });
}


function primeiro(b,w){
  const P=MAIO,c=0xa79f8b;
  b.in(P.x,w.height(P.x,P.z),P.z,P.a,()=>{
    flags(b);
    for(let s of both){
      b.in(0,0,0,s===1?-Math.PI/2:Math.PI/2,()=>{
        b.box(0,5.196,-69.312,186,15.292,2.542,concrete,S.granite,4.6);
        for(let i=0;i<31;i++){
          let Y=i*.4+.831,Z=-47.47-.717*i;
          b.box(0,Y-.29,Z,184.46,.607,.771,i%2?0x91887a:0xb1a595,S.stone,3.8);
        }
        for(let i=-6;i<=6;i++){
          let X=i*14.234;
          b.beam([X,.757,-47.065],[X,13.119,-69.814],.926,.157,0xf5c54a);
          if(i%2!==0){
            b.box(X,5.834,-55.239,2.744,2.723,2.276,0x303038);
            b.box(X,7.273,-55.239,3.021,.151,2.44,light);
          }
        }
        for(let i=-21;i<=21;i++){
          const X=i*4.209;
          b.box(X,5.587,-70.743,.595,14.234,.593,greyStone,S.stone);
          b.panel(X+1.749,7.606,-70.608,1.411,4.752,steel,S.darkWindow);
        }
        if(s<0){
          b.box(0,13.673,-68.475,53.617,3.738,5.617,white);
          b.panel(0,14.29,-65.608,52.602,1.918,0x505c5c,S.window,17,1);
          b.box(0,15.794,-68.348,54.32,.463,6.758,concrete);
        }
      });
      for(let j of both){
        let X=s*64.096,Z=j*76.184;
        b.cyl(X,11.74,Z,.472,.844,25.162,c,10);
        b.box(X,25.97,Z,7.544,4.838,.624,steel);
        for(let k=-4;k<=4;k++)for(let f=-2;f<=2;f++){
          b.box(X+.764*k,25.981+f*.789,Z-j*.46,.622,.621,.471,0xffecc8,S.lamp);
        }
      }
      b.box(s*54,4.623,-94.331,29.064,10.578,4.747,c,S.granite);
    }
    for(let i=0;i<24;i++){
      let a=i*Math.PI/24,q=(i+1)*Math.PI/24;
      const pt=(t,r,y)=>[Math.cos(t)*r,y,57.84+Math.sin(t)*r];
      let p=pt(a,47.26,.526),k=pt(a,70.592,12.911);
      let r=pt(q,47.26,.526),j=pt(q,70.592,12.911);
      b.face(p,k,j,r,0x958877,S.ashlar,[0,0,0,6,2,6,2,0]);
      b.face(k,j,pt(q,70.592,-4),pt(a,70.592,-4),c,S.granite,[0,0,3,0,3,5,0,5]);
      for(let f=0;f<31;f++){
        let y=.636+.401*f,R=47.32+f*.753;
        const A=pt(a,R,y),B=pt(q,R,y);
        b.face(A,B,[B[0],y+.121,B[2]],[A[0],y+.121,A[2]],steel);
      }
    }
  });
}
const greyStone=0xac9d8b;
export function registerStadiums(w,site){
  site(MUNICIPAL.x,MUNICIPAL.z,905,pedreira);
  site(MAIO.x,MAIO.z,638,primeiro);
}

