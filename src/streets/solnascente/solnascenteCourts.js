import {S} from '../../render/surfaces.js';
import {both} from '../../scenery/architecture.js';
import {tint} from '../../render/geometry.js';
import {bearing,metres,pools,sheds,solNascenteBounds} from '../../world/sites/solnascentePlots.js';
import {ivory,metal,zinc,stone,slate} from './solnascenteDetails.js';

// Unlike a blue patch of ground each private pool has a walled basin,
// its own horizontal plane of moving water, a lip and a ladder.
function pool(b,W,D){
  const r=W*.5,h=D?.622:.846;
  const edge=D*.5||r;
  const aqua=0x5ebed8;
  if(D){
    for(const k of both){
      b.box(k*(r-.115),h*.5-.279,0,.224,h+.582,D,stone,S.stone);
      b.box(0,h*.5-.279,k*(edge-.11),W-.32,h+.582,.222,0xcfc8b5,S.stone);
      b.box(k*(r-.115),h+.032,0,.267,.083,D+.07,ivory);
      b.box(0,h+.032,k*(edge-.11),W-.471,.083,.253,ivory);
    }
    const a=r-.185,d=edge-.181,H=h-.119;
    b.face([-a,H,d],[a,H,d],[a,H,-d],[-a,H,-d],aqua,S.water,[0,0,2,0,2,1,0,1]);
  }else{
    b.cyl(0,h*.5-.194,0,r,r-.041,h+.417,0x417e9f,16,0,0,1,false);
    const y=h-.084;
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,next=a+Math.PI/8;
      const A=[Math.cos(a)*r,y,Math.sin(a)*r],B=[Math.cos(next)*r,y,Math.sin(next)*r];
      const U=[A[0],h,A[2]],V=[B[0],h,B[2]];
      b.tri([0,y,0],B,A,aqua,S.water,[.5,.5,B[0]/W+.5,B[2]/W+.5,A[0]/W+.5,A[2]/W+.5]);
      b.beam(U,V,.073,.059,ivory);
      if(i%2===0)b.beam(U,[A[0],-.189,A[2]],.063,.055,zinc);
    }
  }
  for(const k of both){
    const u=k*.159;
    b.box(u,h*.5+.127,edge+.106,.033,h+.361,.034,metal);
    b.box(u,h+.305,edge-.077,.034,.034,.416,metal);
    b.box(u,h+.064,edge-.269,.034,.51,.034,metal);
  }
  for(let i=0;i<3;i++)b.box(0,.154+i*.219,edge+.121,.322,.03,.067,zinc);
}
function leanTo(b,w,d,i){
  const H=i>2?2.176:2.331;
  b.box(0,H*.5-.365,0,w,H+.741,d,i%2?0xd4c4a8:0xe1dfd5,S.stucco);
  b.box(0,H+.051,0,w+.187,.176,d+.209,i===3?0xcbc8bc:0xb95939,i===3?S.ribbed:S.roof);
  b.panel(-w*.208,1.005,d*.5+.021,w*.298,1.926,0x636866,S.door);
  b.panel(w*.243,1.397,d*.5+.015,w*.285,.643,0x475f6e,S.window);
  if(i<3)b.box(w*.237,H+.186,.881,.293,.531,.281,slate);
}

function partition(b,w,x,z,u,v,index){
  const length=Math.hypot(u-x,v-z);
  const a=bearing+Math.atan2(v-z,u-x);
  const n=Math.ceil(length/4.326);
  for(let j=0;j<n;j++){
    const t=(j+.5)/n;
    const [X,Z]=metres(x+(u-x)*t,z+(v-z)*t);
    const span=length/n,h=w.height(X,Z);
    b.in(X,h,Z,a,()=>{
      b.box(0,.263,0,span+.052,1.731,.126,0xd1c9b9,S.stucco);
      b.box(0,1.123,0,span+.077,.076,.181,0xb7ad9c);
      if((j+index)%3===1)b.ell(0,1.074,.089,span*.54,.5,.443,0x4a7034,7,4,.27);
    });
  }
}
function earth(b,w){
  // The cut lot inside the bend, between the last garden wall and the
  // houses on the upper street. Keep its contours independent of the kerb.
  const at=(u,v)=>{
    const [x,z]=metres(u,v);
    return [x,w.height(x,z)+.043,z];
  };
  const n=7;
  for(let j=0;j<n;j++){
    const z=-8.886-j*2.636;
    const edge=214.746+j*1.061;
    for(let k=0;k<8;k++){
      const left=198.988;
      const x=left+(edge-left)*k/8,x1=left+(edge-left)*(k+1)/8;
      const u=left+(edge+1.061-left)*k/8,u1=left+(edge+1.061-left)*(k+1)/8;
      b.face(at(x,z),at(x1,z),at(u1,z-2.636),at(u,z-2.636),0xb0a588,S.earth,
        [x*.144,z*.144,x1*.144,z*.144,u1*.144,(z-2.636)*.144,u*.144,(z-2.636)*.144]);
    }
  }
  for(let i=0;i<23;i++){
    const u=214.5+3.46*Math.cos(i*2.1),v=-23.364+Math.sin(i*1.781)*3.276;
    const R=.295+.145*Math.sin(i*6.782);
    const [x,y,z]=at(u,v);
    b.ell(x,y+.094,z,R*1.489,R*.823,R,0xc7b99d,5,3,i);
  }
  for(let i=0;i<32;i++){
    const u=201.91+8.063*Math.sin(i*.864),v=-18.28+Math.cos(i*.518)*6.082;
    const [x,y,z]=at(u,v);
    const size=.391+Math.abs(Math.cos(i*2.182))*.779;
    const c=tint(i%2?0x687339:0x535f32,1+.156*Math.sin(i*7.26));
    b.ell(x,y+size*.341,z,size,size*.891,size*.781,c,6,3,.227);
  }
}
export function courts(b,w,start,end){
  const inside=u=>u>=start&&u<end;
  for(const [u,v,width,depth,a] of pools){
    if(!inside(u))continue;
    const [x,z]=metres(u,v);
    b.in(x,w.height(x,z),z,bearing+a,()=>pool(b,width,depth));
  }
  for(const [i,[u,v,width,depth,a]] of sheds.entries()){
    if(!inside(u))continue;
    const [x,z]=metres(u,v);
    b.in(x,w.height(x,z),z,bearing+a,()=>leanTo(b,width,depth,i));
  }
  for(const {sun:p} of solNascenteBounds(w)){
    if(!p.rear)continue;
    for(const [idx,segment] of p.rear.entries()){
      if(inside(segment[0]))partition(b,w,...segment,idx);
    }
  }
  if(inside(210))earth(b,w);
}
