import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {flag,balcony,sign} from '../scenery/houses.js';
import {classicLamp,orangeTree,parasol,bollard,bench,planter} from '../scenery/props.js';
import {TAU,DEG,clamp,dist2,rng,mix,choose,frame} from '../core/math.js';
import {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry} from '../scenery/architecture.js';
import {label,plaque} from '../scenery/architecture.js';
import {PRADO as P,deckY,pradoXY} from '../world/sites/prado.js';
import {fountain} from './squares.js';
const granite=0xa79d89,brick=0xad704e,wood=0x9a6d47,foam=0xebf7f5;

function prado(b,w){
  b.in(P.x,0,P.z,P.a,()=>{
    const half=4.582;
    const y=u=>deckY(w,u),level=w.hydro.surface(P.x,P.z,-164.27);
    function voussoirs(u,r,i) {
      // Flattened stone arches of unequal width, spanning the Cávado.
      const rise=y(u)-level-1.742-(i%3)*.153;
      const spring=level+.29;
      const point=(k,z,R,H)=>[u+R*Math.cos(k),spring+H*Math.sin(k),z];
      const n=28;
      for(let j=0;j<n;j++){
        const a=j*Math.PI/n,t=(j+1)*Math.PI/n;
        const x=u+Math.cos(a)*r,X=u+Math.cos(t)*r;
        const p=point(a,-half,r,rise),q=point(t,-half,r,rise);
        b.face(p,q,point(t,half,r,rise),point(a,half,r,rise),0x6f6658,S.granite,[0,0,1.22,0,1.22,4,0,4]);
        for(let s of both){
          const z=s*half,v=z+s*.067;
          const A=point(a,z,r,rise),B=point(t,z,r,rise);
          b.face(B,A,[x,y(x)-.169,z],[X,y(X)-.169,z],granite,S.ashlar,[X/4,B[1]/4,x/4,A[1]/4,x/4,y(x)/4,X/4,y(X)/4]);
          const c=tint(stone,.865+(j%3)*.064);
          b.face(point(t,v,r,rise),point(a,v,r,rise),point(a,v,r+.646,rise+.533),point(t,v,r+.646,rise+.533),c,S.granite);
        }
      }
    }
    const bays=[14.4,17.4,19.5,23,23.9,22.4,19.6,17.7,14.4];
    let u=-bays.reduce((a,b)=>a+b)/2;
    for(let i=0;i<=bays.length;i++){
      const W=bays[i],H=y(u)-level;
      if(W)voussoirs(u+W*.5,(W-4.77)*.5,i);
      b.box(u,level+H*.5-1.11,0,4.837,H+2.023,half*2,granite,S.ashlar,4.167);
      for(let s of both){
        let size=s===1?2.16:1.824;
        // Tapered upstream cutwater on every pier.
        let z=half*s,F=level+H*.72;
        const A=[u-size,level-1,z],B=[u+size,level-1,z],C=[u,level-1,z+s*3.272];
        const D=[u-size,F,z],E=[u+size,F,z],G=[u,F,z+s*3.272];
        b.face(A,C,G,D,granite,S.granite,[0,0,1.51,0,1.51,2,0,2]);
        b.face(C,B,E,G,granite,S.granite,[0,0,1.51,0,1.51,2,0,2]);
        b.tri(D,G,E,stone,S.stone);
        b.beam(D,G,.197,.183,light);b.beam(G,E,.197,.183,light);
        b.tri(D,G,[u,F+1.482,z],dark,S.granite);
        b.tri(E,G,[u,F+1.482,z],dark,S.granite);
        if(i===5||i===4){
          b.box(u,y(u)+.14,z,.49,1.833,.62,dark,S.granite);
          orb(b,u,y(u)+1.069,z,.731,light);
        }
      }
      u+=W||0;
    }
    for(let s of both){
      const U=94.4*s;
      for(let j=0;j<16;j++){
        const x=s*(86.65+j*1.04),top=y(x)-.185;
        b.box(x,(top+level-1)/2,0,1.116,top-level+1,9.149,granite,S.ashlar);
      }
    }
    // A continuous surface for tyres. Kerbs and sidewalks follow the crest.
    for(let i=0;i<82;i++){
      let x=mix(-P.end,P.end,i/82),X=mix(-P.end,P.end,(i+1)/82);
      let h=y(x),H=y(X);
      const strip=(a,c,z,Z,col,mat)=>{
        b.face([x,h+a,Z],[X,H+a,Z],[X,H+c,z],[x,h+c,z],col,mat,[x/3,Z/3,X/3,Z/3,X/3,z/3,x/3,z/3]);
      };
      strip(0,0,-3.385,3.385,0x64636a,S.asphalt);
      if(i%3===0)strip(.021,.021,-.077,.077,0xe6e1d8);
      for(let s of both){
        strip(.067,.067,s*3.361,s*4.549,0xd7c8aa,S.slabs);
        strip(.012,.012,s*3.12,s*3.251,0xefe9d7);
        b.beam([x,h-.231,s*4.447],[X,H-.231,s*4.447],.47,.513,granite,S.granite);
        b.beam([x,h+.431,s*4.503],[X,H+.431,s*4.503],.908,.363,stone,S.ashlar);
        b.beam([x,h+.897,s*4.503],[X,H+.897,s*4.503],.144,.447,light,S.granite);
        if(i%12===5){
          b.box(x,h+.476,4.529*s,.427,1.17,.54,granite,S.granite);
          b.box(x,h+1.068,4.529*s,.527,.114,.608,light);
        }
      }
    }
  });
  const point=pradoXY(-105,5.721);
  plaque(b,point[0],w.height(...point),point[1],-.407,38,2.573);
}
function boardwalk(b,w){
  const c=0xae8056,h=0xc9976a;
  for(let i=-16;i<=15;i++){
    let x=-3311+i*3.116,z=-4879.09-i*1.336;
    b.in(x,w.height(x,z),z,-.405,()=>{
      for(let j=0;j<7;j++)b.box((j-3)*.489,.021,0,.469,.111,2.571,tint(h,.876+j%3*.055));
      if(i%4===0)bench(b,0,.07,1.971,Math.PI);
      b.box(0,.086,-1.272,3.44,.085,.141,c);
    });
  }
}
function beach(b,w) {
  boardwalk(b,w);
  const r=rng(2389);
  for(let i=0;i<15;i++){
    const x=-3343.9+i*5.436,z=-4869-(x+3343.9)*.39+r()*5.234;
    if(i===2||i===3||w.water(x,z))continue;
    b.in(x,w.height(x,z),z,.23-r()*.46,()=>{
      parasol(b,0,0,0,choose(r,[0xf1c344,0xe1633d,0x448ba5,0xeeb876,0x216c80]),1.77,false);
      for(let j of both){
        let u=j*.896;
        b.box(u,.254,.438,.741,.099,1.607,white);
        b.beam([u,.277,-.386],[u,.821,-1.094],.106,.738,i%2?0x4c936c:0xe1864d);
        for(let k of both)b.box(u,.125,.516+k*.51,.712,.282,.088,stone);
      }
    });
  }
  for(let i=0;i<156;i++){
    let x=-3398+r()*147,z=-4857.2-(x+3398)*.447+r()*9-6;
    if(!w.water(x,z)||w.water(x,z+3.4))continue;
    const y=w.hydro.surface(x,z,w.height(x,z));
    for(let j=0;j<5;j++){
      let v=x+r()*.926;
      b.beam([v,y-.112,z],[v+r()*.406-.203,y+.617+r()*.522,z+.097],.04,.057,0x8a9c46);
    }
  }
  for(let i=0;i<2;i++){
    let x=-3339.72+i*16.88,z=-4899-i*6.86;
    b.in(x,w.hydro.surface(x,z,w.height(x,z)),z,.417+i*.219,()=>{
      b.ell(0,.064,0,.487,.186,2.429,i?0xf0b133:0xe95437,9,5);
      b.ell(0,.24,.241,.338,.076,.679,iron,9,4);
      b.beam([-1.183,.384,.243],[1.157,.266,-.058],.042,.059,0xe7d2af);
      for(let s of both)b.ell(s*1.149,.314,.11-s*.173,.267,.07,.131,0x75b4b1,8,4);
    });
  }
}
export function registerRiver(w,site){
  site(P.x,P.z,657,prado);
  site(-3321,-4873,315,beach);
}

