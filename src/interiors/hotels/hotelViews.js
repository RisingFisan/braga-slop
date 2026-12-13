import {choose,hash,rng,TAU} from '../../core/math.js';
import {S} from '../../render/surfaces.js';
import {ivory} from '../interiorObjects.js';
import {Z,N,white,ink,stone} from './hotelLayout.js';

const PI=Math.PI;

// The windows are openings onto a shallow, layered 3D street or courtyard.
// Near balconies, trees and roofs shift against the hills as the player
// moves across a room. No copy of the streaming outdoor scene is needed.
function chapel(b,x,y,z,park){
  const c=park?0xffefe0:0xc2ac8e,d=park?0x8e775e:0x806b59;
  b.in(x,y,z,0,()=>{
    b.box(0,2.667,-1.45,8.361,5.334,3,c,S.ashlar);
    b.tri([-2.83,5.211,.299],[2.83,5.211,.299],[0,6.821,.299],c);
    b.box(0,5.191,.264,6.228,.31,.423,d);
    b.ell(0,5.928,.339,.349,.341,.036,d,11,4);
    b.panel(0,2.263,.084,1.121,3.535,0x443630,S.door);
    for(const s of [-1,1]){
      const x=3.293*s;
      b.box(x,3.918,0,1.84,7.828,1.014,c,S.ashlar);
      b.box(x,5.117,.086,1.989,.193,1.096,d);
      b.box(x,7.781,.048,2.028,.234,1.233,d);
      b.panel(x,6.449,.514,.754,1.189,ink);
      b.arc(x,7.038,.534,.379,.114,.121,d,9);
      b.cyl(x,8.454,0,.136,1.19,1.201,park?0x7d7772:0x805242,8,0,0,.713);
      b.cyl(x,9.341,0,.042,.076,.811,d,7);
      b.box(x,9.549,0,.407,.085,.081,d);
      for(const sign of [-1,1])b.box(x+sign*.744,3.819,.516,.166,7.721,.143,d);
      b.panel(x,3.497,.528,.741,1.319,0x9caab2,S.window);
      b.panel(1.678*s,3.849,.058,.804,1.628,0x648597,S.window);
    }
    if(park){
      for(let j=0;j<5;j++){
        const w=5.616+.806*j,Y=-1.071*j;
        b.box(0,Y-.595,j*.808,w,1.208,1.077,c);
        b.box(0,Y,j*.808,w+.137,.117,1.148,d);
        for(const s of [-1,1]){
          b.beam([s*w*.49,Y+.127,.625+j*.808],[s*.339,Y-.897,1.402+j*.808],.111,.182,d);
          b.ell(s*w*.47,Y+.213,j*.808,.148,.194,.151,stone,6,3);
        }
      }
    }
  });
}

function fountain(b,x,y,z){
  b.in(x,y,z,0,()=>{
    b.cyl(0,.29,0,2.52,2.54,.609,0xb5aa96,19,S.granite);
    b.cyl(0,.623,0,2.333,2.327,.037,0x80b9bb,18,S.water);
    b.lathe(0,0,0,[[.616,.468],[.819,.217],[1.623,.175],[1.93,1.093],[2.049,1.057],
      [2.089,.117],[2.784,.098],[2.891,.46],[2.996,.493],[3.07,.116]],0xc3b194,13);
    b.ell(0,3.237,0,.172,.209,.171,stone,8,6);
    for(let i=0;i<8;i++)b.in(0,0,0,TAU*i/8,()=>{
      b.beam([1,1.993,0],[1.226,1.771,0],.025,.024,0xc0e5e6);
      b.beam([1.226,1.771,0],[1.375,.642,0],.027,.023,0xb4e3e3);
    });
  });
}

function tree(b,x,y,z,s,slim){
  b.copy(slim?'cypress':'tree',x,y,z,0,g=>{
    g.cyl(0,1.76,0,.131,.296,3.521,0x715741,7);
    if(slim){
      g.ell(0,3.216,0,.684,2.936,.657,0x30573c,8,6);
      g.ell(0,5.337,0,.457,1.745,.456,0x4d713d,7,5);
    }else{
      for(let i=0;i<4;i++){
        const a=i*2.39;
        g.ell(Math.cos(a)*1.103*(i?.834:0),3.372+i*.44,Math.sin(a),1.558,1.546,1.699,
          [0x426230,0x678234,0x84a345,0x8dab48][i],8,5);
      }
    }
  },s);
}

function cityRow(b,q,r,z,base,modern){
  const palette=[0xffe6c6,0xe79b62,0xaecbca,0xffffee,0xe9a392,0xffcb83,0xc4bda9];
  for(let x=-42;x<42;){
    const w=modern?7+5*r():4.5+3.114*r(),h=base-3.548+r()*(modern?6.133:4.214);
    const c=modern?0xc0cdc9:choose(r,palette),p=z+r()*1.08;
    b.box(x+w*.5,(h-5.548)*.5,p-1.837,w-.051,h+5.548,3.677,c,S.stucco);
    if(modern)b.box(x+w*.5,h+.112,p-1.845,w+.15,.226,3.925,ink);
    else{
      b.face([x-.056,h+.056,p+.22],[x+w+.053,h+.056,p+.22],
        [x+w,h+1.314,p-1.801],[x,h+1.314,p-1.801],r()>.5?0xc66841:0xe38956,S.roof);
      b.box(x+w*.61,h+1.114,p-1.239,.463,1.393,.588,0xddc4a4);
      b.box(x+w*.61,h+1.821,p-1.239,.628,.183,.664,0xae4d35);
    }
    const n=Math.max(2,Math.floor(w/1.94));
    for(let j=0;j<4;j++){
      const y=h-.978-1.998*j;
      if(y<-4.649)continue;
      if(modern){
        b.panel(x+w*.5,y,p+.014,w-.492,1.328,0x345267,S.glass,n,1);
        b.box(x+w*.5,y-.793,p+.164,w+.017,.204,.723,ivory);
      }else for(let i=0;i<n;i++){
        const u=x+w*(i+.5)/n;
        b.panel(u,y,p+.019,1.034,1.536,0x9f9e94);
        b.panel(u,y,p+.028,.827,1.326,white,S.window);
        b.box(u,y-.699,p+.097,1.148,.112,.287,stone);
      }
    }
    x+=w;
  }
}

export function view(b,h,rear){
  const q=h.style,r=rng(hash(q.seed,rear?229:1364)),y=rear?-3.84:-.16;
  b.in(0,0,rear?N:Z,rear?0:PI,()=>{
    b.box(0,y-.205,-22,103,.41,45,0x81a05e,S.grass);
    for(let j=0;j<3;j++){
      const z=-55+j*6.28,shade=[0x859e88,0x6a8f69,0x527656][j];
      const p=i=>[i*4.71,5.419-j*1.692+2.436*Math.cos(i*.615+j*.912)+r()*1.76,z];
      let prev=p(-23);
      for(let i=-22;i<=23;i++){
        const v=p(i);
        b.face([prev[0],-5,z],[v[0],-5,z],v,prev,shade);
        prev=v;
      }
    }
    cityRow(b,q,r,-34,q.park?.873:3.654,q.melia);
    if(rear||q.park)chapel(b,q.park?1.126:-3.661,q.park?2.16:-1.062,-29.123,q.park);
    if(!q.park&&!q.palace)cityRow(b,q,r,-20,rear?1.583:4.613,q.melia||q.compact);
    if(q.palace){
      for(let k=-8;k<=8;k++){
        const x=k*3.93;
        b.box(x,y+3.599,-15.52,3.939,7.22,1.31,0xf3deb5);
        for(let i=0;i<2;i++){
          const Y=y+i*3.372;
          b.panel(x,Y+1.194,-14.801,3.434,2.402,0x695a4d);
          b.ell(x,Y+2.334,-14.788,1.699,.765,.029,0x695a4d,14,5);
          b.arc(x,Y+2.375,-14.636,1.719,.15,.23,stone,11,.771);
          b.box(x-1.95,Y+1.367,-14.729,.358,2.759,.436,stone);
          b.box(x,Y+3.33,-14.741,3.969,.174,.475,stone);
        }
        b.box(x,y+7.299,-15.32,3.957,.477,2.023,0xbb5a39,S.roof);
      }
    }
    const count=q.park?25:12;
    for(let i=0;i<count;i++){
      const x=(i+.5-count*.5)*(q.park?1.826:3.72);
      if(Math.abs(x)<1.9)continue;
      tree(b,x,y,-10.193-r()*3.125,.611+r()*.744,q.palace||r()<.382);
    }
    b.box(0,y+.016,-7.33,46,.038,3.27,0xd5c0a1,S.slabs);
    b.box(0,y+.031,-3.381,4.132,.044,6.793,0xeee4cc,S.slabs);
    if(q.palace||q.park||q.bracara)fountain(b,0,y,-7.613);
    for(let i=-4;i<=4;i++)if(i!==0){
      const x=i*4.318;
      b.box(x,y+.151,-4.923,3.956,.331,1.111,stone);
      b.box(x,y+.579,-4.923,3.776,.592,.984,0x628441);
      for(let k=-4;k<=4;k++)b.ell(x+k*.39,y+.905,-4.871,.228,.151,.233,
        k%3?0xb34835:0xf6bf92,6,3);
    }
  });
}
