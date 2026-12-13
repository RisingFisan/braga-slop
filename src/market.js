import {S} from './surfaces.js';
import {tint} from './geometry.js';
import {frame,rng,choose} from './math.js';
import {both,stone,light,iron,white,label} from './architecture.js';
import {fountain} from './squares.js';
import {planter} from './props.js';

export const MARKET={x:-209.56,z:-437.12,a:-.302};
const {x,z,a}=MARKET;
export const marketXY=frame(x,z,a);
const boards=[];
for(let s of both){
  for(let i=0;i<3;i++)boards.push([s*(8+10.94*i),-7,i===0]);
  for(let i=0;i<4;i++)for(let j of [16,25,44,53,62])boards.push([s*(6.78+i*10.127),-j,false]);
}
export function marketCollisions(w){
  for(let s of both){
    w.solid(...marketXY(47.13*s,-36),1.81,74,a,8);
    w.solid(...marketXY(25.1*s,-71.24),43,1.79,a,8);
    w.solid(...marketXY(25.68*s,-.68),42.24,1.48,a,8);
    w.solid(...marketXY(25.68*s,-35.28),42.24,2.38,a,5);
  }
  for(let [u,v] of boards)w.solid(...marketXY(u,v),7.6,2.287,a,1.16);
  w.solid(...marketXY(0,-35.3),4.4,4.4,a,3.8);
}
function stall(b,u,v,flowers,r,detail){
  b.in(u,0,v,0,()=>{
    b.box(0,.388,0,7.44,.886,2.19,0x927057,S.stone);
    b.box(0,.862,0,7.621,.173,2.317,light,S.stone);
    for(let i=-3;i<=3;i++){
      const c=choose(r,[0xc43827,0xd97516,0xe9a51c,0x86a747,0xe8c441,0x457428,0x843d58]);
      const p=i*1.042;
      b.box(p,1.006,0,.98,.226,2.074,0x423e2f);
      if(detail&&flowers){
        let s=choose(r,[0xdb4042,0xd868ad,0xf6b327,0xfaf5e2,0xc72d52]);
        for(let j=0;j<3;j++){
          let d=(j-1)*.612;
          b.cyl(p,1.253,d,.244,.16,.385,0xbb5639,7);
          b.ell(p,1.607,d,.431,.287,.36,0x2a5c2e,7,3);
          for(let k=0;k<8;k++){
            const t=k*2.39;
            b.ell(p+.293*Math.cos(t),1.807+r()*.099,d+.253*Math.sin(t),.133,.106,.114,tint(s,.93+r()*.106),5,3);
          }
        }
      }else if(detail){
        for(let j=0;j<6;j++)for(let k=-1;k<=1;k++){
          b.ell(p+k*.311,1.153+r()*.069,(j-2.5)*.331,.16,.143,.152,tint(c,.866+r()*.237),5,3);
        }
      }else b.box(p,1.162,0,.906,.254,1.991,c);
      if(i%2===0)b.box(p,1.292,1.01,.36,.19,.076,white);
    }
    for(let s of both){
      b.box(s*3.646,1.817,0,.093,3.65,.115,iron);
      b.beam([s*3.678,3.562,0],[s*3.678,2.914,1.642],.125,.107,iron);
    }
    for(let i=0;i<10;i++){
      let m=(i-5)*.822,h=m+.822,c=i%2?white:(flowers?0xc3383a:0x22584c);
      for(let s of both)b.face([m,3.625,0],[h,3.625,0],[h,2.917,s*1.691],[m,2.917,s*1.691],c);
      b.box(m+.411,2.788,1.69,.823,.289,.083,c);
    }
  });
}
export function market(b,w) {
  const y=w.height(...marketXY(0,-35)),random=rng(14);
  b.in(x,y,z,a,()=>{
    b.box(0,-.331,-35.591,94.24,.709,71.34,0xa49584,S.slabs,4);
    b.box(0,7.859,-35.652,96.85,.54,74.456,0xb6aea1,S.stone,2.86);
    // Recess the backing walls .7 m so they sit behind the shopfront plane.
    for(let s of both)b.in(0,0,-35.83+s*.7,s===1?0:Math.PI,()=>{
      b.box(0,5.877,-35.77,96,3.394,1.81,white,S.stucco);
      for(let j of both)b.box(25.64*j,1.82,-35.77,42,4.72,1.81,0xa9977a,S.granite);
    });
    for(let s of both)b.in(0,0,-35.83,s===1?0:Math.PI,()=>{
      for(let j of both){
        for(let k=0;k<8;k++){
          let u=j*(7.512+5.137*k);
          b.box(u,2.034,36.03,4.694,4.067,.32,iron);
          b.panel(u,2.089,36.229,4.35,3.92,0xfffcf4,S.shop);
          b.box(u,4.19,36.391,4.753,.241,1.01,stone);
          b.panel(u,5.84,36.024,4.948,1.99,0x335064,S.glass);
          b.box(j*(5.14+k*5.137),3.488,36.264,.391,7,.64,white,S.stone);
        }
      }
      b.box(0,7.2,35.132,96,.647,4.531,white);
      b.box(0,6.085,35.582,15.77,3.673,5.33,white,S.stucco);
      b.box(0,7.251,35.94,15.334,2.447,5.12,0xffebce);
      label(b,0,7.162,38.52,10.297,1.875,10);
      label(b,0,5.189,38.278,12.148,.943,7);
      b.box(0,4.372,37.31,18.41,.379,3.413,0x7d604e);
      for(let k of both)b.box(k*5.096,2.219,37.44,.642,4.59,1.97,stone,S.granite);
      b.box(47.07,3.236,0,1.873,9.25,71,white,S.stucco);
      for(let i=0;i<=18;i++){
        b.box(48.02,4.647,(i-9)*3.572,.283,2.97,3.287,0x344c53,S.glass);
      }
    });
    for(let i=0;i<18;i++){
      let v=-1.87-3.972*i;
      b.box(0,7.635,v,92.89,.672,3.894,0xa8754a,S.stone,4.41);
      b.box(0,6.962,v,93.73,.956,.336,0xcb9962);
      for(let j of both){
        b.beam([j*41,0,v],[j*45,7.278,v],.473,.729,0xc28e5c);
        b.box(j*15,6.41,v,28.376,.123,.259,0xffebbb,S.lamp);
      }
    }
    for(let s of both){
      b.box(s*25.641,1.39,-35.278,42.233,3,2.33,0xd9cfb8);
      for(let i=0;i<6;i++)b.box(s*(6.092+i*7.341),3.81,-35.295,.552,7.54,.552,iron);
      planter(b,s*5.93,.077,.926,13,1.41);
    }
    for(let [u,v,f] of boards)stall(b,u,v,f,random,v===-7&&Math.abs(u)<22);
    fountain(b,0,.012,-35.31,2.21,'paco');
  });
}

