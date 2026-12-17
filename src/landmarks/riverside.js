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
    // A continuous cobbled carriageway between stone footways. The real deck
    // has no painted centre line: traffic shares one granite setts surface.
    for(let i=0;i<82;i++){
      let x=mix(-P.end,P.end,i/82),X=mix(-P.end,P.end,(i+1)/82);
      let h=y(x),H=y(X);
      const strip=(a,c,z,Z,col,mat)=>{
        b.face([x,h+a,Z],[X,H+a,Z],[X,H+c,z],[x,h+c,z],col,mat,[x/2.6,Z/2.6,X/2.6,Z/2.6,X/2.6,z/2.6,x/2.6,z/2.6]);
      };
      strip(0,0,-3.31,3.31,0x99938a,S.graniteFloor);
      for(let s of both){
        // Stone footways, kerb and the outer corbel carrying the iron railing.
        strip(.075,.075,s*3.34,s*4.50,0xc9c0ae,S.slabs);
        strip(.086,.086,s*3.28,s*3.38,0xb7ad9b,S.granite);
        b.beam([x,h-.231,s*4.447],[X,H-.231,s*4.447],.47,.513,granite,S.granite);
        b.beam([x,h+.085,s*4.507],[X,H+.085,s*4.507],.31,.30,granite,S.granite);
      }
    }
    // Dark green iron railings: geometric diamond panels between slender
    // posts, following the crest of the bridge. The western run is
    // interrupted by the stone varandim over the central cutwater.
    const railZ=4.535,railBase=.21,railTop=1.15,railCol=0x1d463e,railEdge=0x2a564c;
    const varU=12.05,varGap=2.58;
    const inVarandim=(s,u)=>s<0&&Math.abs(u-varU)<varGap;
    {
      const panels=Math.round(2*P.end/1.72);
      for(let s of both){
        const z=s*railZ;
        for(let j=0;j<panels;j++){
          const x=mix(-P.end,P.end,j/panels),X=mix(-P.end,P.end,(j+1)/panels);
          if(inVarandim(s,(x+X)*.5))continue;
          const h=y(x),H=y(X),M=(x+X)*.5,hm=y(M);
          b.beam([x,h+railTop,z],[X,H+railTop,z],.085,.072,railEdge);
          b.beam([x,h+railBase,z],[X,H+railBase,z],.05,.05,railCol);
          b.beam([x,h+railBase-.02,z],[x,h+railTop+.03,z],.065,.06,railEdge);
          // Diamond between posts, with two thin uprights through it.
          const midY=.69;
          b.beam([x,h+midY,z],[M,hm+railTop-.08,z],.034,.034,railCol);
          b.beam([M,hm+railTop-.08,z],[X,H+midY,z],.034,.034,railCol);
          b.beam([X,H+midY,z],[M,hm+.30,z],.034,.034,railCol);
          b.beam([M,hm+.30,z],[x,h+midY,z],.034,.034,railCol);
          for(const f of [.32,.68]){
            const bx=mix(x,X,f),bh=mix(h,H,f);
            b.beam([bx,bh+railBase,z],[bx,bh+railTop,z],.028,.028,railCol);
          }
        }
        const endH=y(P.end);
        if(!inVarandim(s,P.end))b.beam([P.end,endH+railBase-.02,z],[P.end,endH+railTop+.03,z],.065,.06,railEdge);
      }
    }
    // The stone varandim on the upstream cutwater between the central
    // arches: a projecting balcony with two carved heraldic benches.
    {
      const u0=varU,z0=-4.88,gy=y(u0);
      // Balcony slab and heavy corbel over the cutwater.
      b.box(u0,gy+.13,z0,4.9,.32,1.42,granite,S.granite,2.9);
      b.box(u0,gy-.52,z0,4.35,.98,1.12,stone,S.ashlar,2.9);
      // Balustrade around the outer edge and two returns.
      const railY=gy+1.14,baseY=gy+.32;
      b.beam([u0-2.2,railY,z0-.57],[u0+2.2,railY,z0-.57],.20,.16,light);
      b.beam([u0-2.2,baseY,z0-.57],[u0+2.2,baseY,z0-.57],.24,.16,stone);
      for(const k of [-1,1]){
        b.beam([u0+k*2.2,railY,z0-.57],[u0+k*2.2,railY,z0+.52],.20,.16,light);
        b.beam([u0+k*2.2,baseY,z0-.57],[u0+k*2.2,baseY,z0+.52],.24,.16,stone);
        b.box(u0+k*2.2,gy+.48,z0-.57,.42,1.96,.44,granite,S.granite,1.5);
        b.box(u0+k*2.2,gy+1.52,z0-.57,.55,.19,.56,light);
        orb(b,u0+k*2.2,gy+1.84,z0-.57,.25,light);
        // Turned balusters along the outer face and the return.
        for(const f of [-1.5,-.9,-.3,.3,.9,1.5]){
          if(Math.abs(f*k)>1)continue;
          b.cyl(u0+f,gy+.76,z0-.57,.072,.092,.72,light,6);
          b.cyl(u0+f,gy+.43,z0-.57,.11,.13,.12,light,6);
        }
        for(const f of [-.28,.12]){
          b.cyl(u0+k*2.2,gy+.76,z0+f,.072,.092,.72,light,6);
          b.cyl(u0+k*2.2,gy+.43,z0+f,.11,.13,.12,light,6);
        }
      }
      for(const k of [-1,1]){
        const x=u0+k*1.06;
        // Seat and carved back facing the carriageway.
        b.box(x,gy+.71,z0+.02,1.62,.17,.62,light,S.granite,1.4);
        b.box(x,gy+.47,z0+.02,1.38,.40,.42,stone,S.granite,1.4);
        for(const side of [-1,1])b.box(x+side*.80,gy+.93,z0+.02,.13,.56,.58,stone,S.granite,1.2);
        b.box(x,gy+1.50,z0-.48,1.78,1.98,.30,light,S.granite,1.8);
        b.box(x,gy+1.13,z0-.48,1.80,.17,.35,stone,S.granite,1.6);
        // Rounded stone crown and small volutes.
        b.box(x,gy+2.58,z0-.48,1.52,.20,.36,light);
        b.box(x,gy+2.72,z0-.48,.88,.12,.32,light);
        for(const side of [-1,1]){
          b.cyl(x+side*.75,gy+2.34,z0-.48,.13,.17,.54,light,10,0,0,1);
          orb(b,x+side*.88,gy+2.72,z0-.48,.16,stone);
        }
        herald(b,x,gy+2.02,z0-.31,.63);
        // Inscription tablet under the shield.
        b.box(x,gy+1.19,z0-.31,.74,.24,.045,stone);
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

