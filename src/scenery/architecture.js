import {S,labelLayer} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {TAU,rng,mix,choose} from '../core/math.js';

const stone=0xcab79f,light=0xe0cdb0,dark=0x9d8c77,deep=0x766856,white=0xfff3da,
      chalk=0xf5eddc,iron=0x2d3536,gilt=0xe7b34d,slate=0x5b6260,tiles=0xc16142;
const both=[-1,1];
function cross(b,x,y,z,size,c=iron) {
  b.box(x,y+size*.5,z,size*.076,size,size*.078,c);
  b.box(x,y+size*.696,z,size*.64,size*.082,size*.085,c);
  b.ell(x,y+.046*size,z,size*.12,size*.086,size*.119,gilt,7,4);
}
function orb(b,x,y,z,size,c=stone,n=8){
  b.lathe(x,y,z,[[0,.54*size],[.12*size,.54*size],[.17*size,.34*size],[.42*size,.24*size],[.51*size,.4*size]],c,n);
  b.ell(x,y+.79*size,z,size*.357,size*.39,size*.357,c,n,5);
}
function finial(b,x,y,z,size,c=stone){
  b.lathe(x,y,z,[[0,.415*size],[.15*size,.415*size],[.21*size,.30*size],[.54*size,.203*size],[.68*size,.328*size],[.85*size,.24*size],[1.76*size,.072*size]],c,6);
  b.ell(x,y+1.79*size,z,.082*size,.086*size,.082*size,tint(c,1.083),7,4);
}
function statue(b,x,y,z,scale,c=light){
  b.in(x,y,z,0,()=>{
    b.lathe(0,0,0,[[0,.26*scale],[.18*scale,.24*scale],[.59*scale,.18*scale],[1.10*scale,.165*scale],[1.28*scale,.202*scale],[1.37*scale,.087*scale]],c,8,.68);
    b.ell(0,1.485*scale,0,.129*scale,.174*scale,.12*scale,tint(c,1.04),7,5);
    for(let s of both){
      b.beam([s*.154*scale,scale*1.25,0],[s*.244*scale,scale*.898,.11*scale],.124*scale,.125*scale,c);
      b.beam([s*.238*scale,.921*scale,.11*scale],[s*.058*scale,scale*1.072,.187*scale],.095*scale,.096*scale,c);
      b.beam([s*.165*scale,.074*scale,.121*scale],[s*.055*scale,.89*scale,.101*scale],.037*scale,.065*scale,tint(c,1.05));
    }
  });
}
function cap(b,x,y,z,w,d,c=stone) {
  b.box(x,y,z,w,.16,d,c,S.stone);
  b.box(x,y+.15,z,w+.21,.13,d+.13,tint(c,1.08));
  b.box(x,y+.245,z,w+.1,.071,d+.061,tint(c,.87));
}
function circle(b,x,y,z,r,c,n=18,t=0) {
  for(let i=0;i<n;i++){
    let a=i*TAU/n,p=a+TAU/n;
    b.tri([x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z],[x+r*Math.cos(p),y+r*Math.sin(p),z],c,t,
      [.5,.5,.5+.49*Math.cos(a),.5+.49*Math.sin(a),.5+.49*Math.cos(p),.5+.49*Math.sin(p)]);
  }
}
function opening(b,x,y,z,w,h,col=0x302a28){
  const r=w*.5,base=h-r;
  b.panel(x,y+base*.5,z,w,base+.01,col);
  for(let i=0;i<14;i++){
    let a=i*Math.PI/14,u=a+Math.PI/14;
    b.tri([x,y+base,z],[x+r*Math.cos(a),y+base+r*Math.sin(a),z],[x+r*Math.cos(u),y+base+r*Math.sin(u),z],col);
  }
}
function windowArch(b,x,y,z,w,h,col=light,trim=.185,bar=true){
  opening(b,x,y,z,w,h,0x35312d);
  let dy=h-w/2;
  for(let s of both)b.box(x+s*(w+trim)*.5,y+dy*.5,z+.02,trim,dy,.24,col,S.stone);
  b.arc(x,y+dy,z+.017,w*.5,trim,.24,col,14);
  b.box(x,y-.05,z+.042,w+trim*3,.16,.34,col);
  if(bar){
    b.box(x,y+h*.51,z+.036,.055,h,.07,0x887759);
    b.panel(x,y+dy,z+.074,w,.076,0xa18b69);
    b.panel(x,y+dy*.5,z+.074,w,.05,0xa18b69);
  }
}
function spandrel(b,x,y,z,r,top,d,col,n=20) {
  // Solid masonry above a real opening.
  for(let i=0;i<n;i++){
    let a=i*Math.PI/n,t=(i+1)*Math.PI/n;
    let u=x+Math.cos(a)*r,v=y+Math.sin(a)*r,q=x+Math.cos(t)*r,p=y+Math.sin(t)*r;
    for(let s of both){
      const o=z+s*d/2;
      b.face([u,v,o],[q,p,o],[q,top,o],[u,top,o],col,S.granite,[u/2,v/2,q/2,p/2,q/2,top/2,u/2,top/2]);
    }
    b.face([u,v,z-d/2],[q,p,z-d/2],[q,p,z+d/2],[u,v,z+d/2],tint(col,.87),S.stone,[0,0,.287,0,.287,d*.5,0,d*.5]);
  }
}
function archRim(b,x,y,z,r,w,d,col,n=21){
  b.arc(x,y,z,r,w,d,col,n);
  for(let i=0;i<=n;i++){
    let a=i*Math.PI/n,s=Math.sin(a),c=Math.cos(a);
    b.beam([x+r*c,y+r*s,z],[x+(r+w)*c,y+(r+w)*s,z],.019,d+.022,tint(col,.68));
  }
}
function herald(b,x,y,z,s){
  b.in(x,y,z,0,()=>{
    let p=[[-.54,.56],[0,.36],[.54,.56],[.51,-.14],[.28,-.48],[0,-.62],[-.28,-.48],[-.51,-.14]];
    for(let [f,c,o] of [[1,dark,.012],[.92,light,.077],[.73,stone,.13]]){
      b.poly(p.map(([a,v])=>[a*f*s,v*f*s]),o,.112,c);
    }
    for(let [u,v] of [[0,0],[.23,0],[-.23,0],[0,.23],[0,-.23]]){
      b.ell(u*s,v*s,.208,.082*s,.097*s,.055*s,deep,8,4);
    }
    for(let sign of both){
      b.arc(sign*.48*s,.16*s,.068,.17*s,.083*s,.124,light,9,.253*s,0,TAU);
      b.arc(sign*.39*s,-.30*s,.071,.18*s,.07*s,.132,stone,10,.159*s,0,TAU);
    }
    b.box(0,.63*s,.062,.77*s,.136*s,.18,light);
    for(let i of [-2,-1,0,1,2])b.ell(i*.162*s,(.829-Math.abs(i)*.041)*s,.065,.09*s,.187*s,.073*s,light,7,4);
  });
}
function garland(b,start,end,sag,seed){
  const r=rng(seed),len=Math.hypot(end[0]-start[0],end[2]-start[2]),n=Math.round(len/.76);
  let prev=start;
  for(let j=1;j<=n;j++){
    const t=j/n;
    const p=[mix(start[0],end[0],t),mix(start[1],end[1],t)-4*sag*t*(1-t),mix(start[2],end[2],t)];
    b.beam(prev,p,.016,.016,0x453e36);
    let mid=[(p[0]+prev[0])/2+r()*.115,(p[1]+prev[1])/2-.62,(p[2]+prev[2])/2+r()*.1];
    let a=prev.map((v,i)=>mix(v,p[i],.14)),e=p.map((v,i)=>mix(v,prev[i],.14));
    b.tri(a,e,mid,choose(r,[0xc75139,0xf1ba46,0x47a397,0xf8ecd2,0xde6638,0x5a92a6]));
    prev=p;
  }
}
// Shared details follow the scale of the individual buildings, in metres.
function hipRoof(b,x,y,z,w,d,rise=2.5,c=tiles) {
  const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2;
  const long=d>w,v=long?(d-w*.87)/2:0,u=long?0:(w-d*.87)/2;
  const A=[x0,y,z0],B=[x1,y,z0],C=[x1,y,z1],D=[x0,y,z1],E=[x-u,y+rise,z-v],F=[x+u,y+rise,z+v];
  const a=long?d:w,m=long?w:d,r=Math.hypot(m*.5,rise);
  const mid=(P,Q,U,R)=>{
    b.face(P,Q,U,R,c,S.roof,[0,0,a/2,0,(a-m*.435)/2,r/2,m*.2175,r/2]);
  };
  const tip=(P,Q,R)=>b.tri(P,Q,R,c,S.roof,[0,0,m/2,0,m/4,r/2]);
  if(long){mid(A,D,F,E);mid(C,B,E,F);tip(B,A,E);tip(D,C,F)}
  else{mid(D,C,F,E);mid(B,A,E,F);tip(C,B,F);tip(A,D,E)}
  b.beam(E,F,.198,.22,tint(c,.86));
  b.box(x,y-.092,z,w+.053,.194,d+.05,tint(c,.77));
}
function pediment(b,x,y,z,w,h,d,c,ornate=false){
  b.poly([[x-w/2,y],[x+w/2,y],[x,y+h]],z,d,c,S.granite);
  b.box(x,y,z,w+.06,.27,d+.22,c);
  for(let s of both){
    b.beam([x+s*(w/2+.116),y+.08,z],[x,y+h+.12,z],.325,d+.36,tint(c,1.08));
    b.beam([x+s*(w/2-.35),y+.04,z+d/2+.05],[x,y+h-.23,z+d/2+.05],.09,.12,tint(c,.7));
  }
  if(ornate)herald(b,x,y+h*.405,z+d*.52,h*.456);
}
function pillar(b,x,y,z,w,h,c=light,round=false){
  const k=w*.51;
  if(round)b.cyl(x,y+h/2,z,k*.83,k,h,c,10,S.stone);
  else b.box(x,y+h/2,z,w,h,w*.66,c,S.stone,2.4);
  const d=round?w*1.18:w*.94;
  b.box(x,y+.14,z,w*1.32,.37,d,tint(c,.86),S.stone);
  b.box(x,y+.397,z,w*1.19,.154,d*.95,tint(c,1.075));
  b.box(x,y+h-.42,z,w*1.2,.18,d,tint(c,.8));
  b.box(x,y+h-.215,z,w*1.42,.206,d*1.12,c);
  b.box(x,y+h-.043,z,w*1.58,.133,d*1.21,tint(c,1.09));
}
function stoneDoor(b,x,y,z,w,h,c=stone,arch=false) {
  if(arch)windowArch(b,x,y,z,w,h,c,.336,false);
  const d=arch?h-w*.35:h;
  b.panel(x,y+d*.5,z+.02,w,d,0x897466,S.door);
  for(let s of both){
    if(!arch)pillar(b,x+s*(w*.5+.24),y,z+.13,.391,h+.144,c);
    b.ell(x+s*.129,y+1.168,z+.085,.054,.072,.062,gilt,7,4);
  }
  if(!arch)cap(b,x,y+h+.235,z+.047,w+1,.51,c);
  b.box(x,y,z+.254,w+.582,.146,.792,light,S.stone);
}
function balusters(b,x,y,z,w,h,c=stone,step=.489){
  const n=Math.max(2,Math.round(w/step));
  b.box(x,y+.055,z,w,.16,.355,c);
  b.box(x,y+h,z,w+.041,.16,.334,tint(c,1.08));
  for(let i=0;i<n;i++){
    let u=x+(i+.5-n/2)*w/n;
    b.cyl(u,y+h*.32,z,.106,.066,h*.56,c,5,0,0,1,false);
    b.cyl(u,y+h*.77,z,.064,.11,h*.42,c,5,0,0,1,false);
  }
}
function bell(b,x,y,z,r){
  b.lathe(x,y,z,[[0,r],[.08*r,r*1.04],[.184*r,.922*r],[.39*r,.72*r],[1.08*r,.59*r],[1.24*r,.33*r],[1.38*r,.18*r]],0x625042,12);
  b.cyl(x,y-.14*r,z,.071*r,.072*r,.38*r,iron,6);
  b.ell(x,y-.298*r,z,r*.133,.16*r,.134*r,0xbc945e,6,4);
}
function dome(b,x,y,z,r,h,c=white,n=24,ribs=8){
  let last;
  for(let i=0;i<=10;i++){
    let a=i*Math.PI/20,next=[Math.cos(a)*r,Math.sin(a)*h];
    if(i){
      b.cyl(x,y+(last[1]+next[1])/2,z,next[0],last[0],next[1]-last[1],c,n,0,0,1,false);
      for(let j=0;j<ribs;j++){
        let angle=j*TAU/ribs,v=Math.sin(angle),u=Math.cos(angle);
        b.beam([x+last[0]*u,y+last[1],z+last[0]*v],[x+next[0]*u,y+next[1],z+next[0]*v],r*.043,r*.044,dark);
      }
    }
    last=next;
  }
}
function belfry(b,x,y,z,w,c,style='lantern'){
  const side=w/2,k=w*.21,H=1.054*w,dy=w*.661;
  b.in(x,y,z,0,()=>{
    cap(b,0,-.08,0,w+.54,w+.54,c);
    for(let i=0;i<4;i++)b.in(0,0,0,i*Math.PI/2,()=>{
      for(let s of both){
        let W=side-k;
        b.box(s*(side-W*.5),H*.5,side-.482,W,H,.97,c,S.granite);
        pillar(b,s*(side-.446),.164,side,.417,H-.171,tint(c,.96));
      }
      spandrel(b,0,dy,side-.481,k,H,.966,c,12);
      archRim(b,0,dy,side+.02,k,.212,.217,tint(c,1.08),13);
      if(style!=='se'){
        b.box(0,.41,side,w,.403,.4,dark,S.stone);
        b.box(0,.687,side,w+.145,.21,.587,c);
      }
    });
    b.box(0,H*.76,0,w*.71,.22,.259,0x47372d);
    bell(b,0,H*.276,0,w*.171);
    b.cyl(0,H*.632,0,.065,.065,H*.294,iron,8);
    cap(b,0,H+.05,0,w+.391,w+.39,c);
    for(let s of both)for(let f of both){
      const U=s*(side-.23),V=f*(side-.23);
      b.box(U,H+.67,V,.533,.94,.533,c,S.stone);
      finial(b,U,H+1.05,V,w*.113,c);
    }
    if(style==='se'){
      b.cyl(0,H+.496,0,w*.367,w*.447,.42,dark,12);
      b.cyl(0,H+.776,0,w*.432,w*.41,.18,c,12);
      for(let j=0;j<8;j++){
        let a=TAU*j/8;
        b.in(0,H+.97,0,a,()=>{
          let prev=[w*.365,0,0];
          for(let k=1;k<=8;k++){
            let t=k/8,q=[w*.365*Math.cos(t*1.44),w*.466*Math.sin(t*1.44),0];
            b.beam(prev,q,.24,.231,c);prev=q;
          }
        });
      }
      b.cyl(0,H+w*.555+.48,0,.18,.606,.737,c,8);
      cross(b,0,H+w*.54+.91,0,1.326);
    }else if(style==='needle'){
      b.cyl(0,H+1.17,0,w*.314,w*.383,1.868,light,8);
      b.cyl(0,H+3.99,0,.095,w*.369,4.228,slate,8);
      cross(b,0,H+6.03,0,1.68);
    }else{
      const R=w*.377;
      b.cyl(0,H+.635,0,R,R,.867,c,10);
      dome(b,0,H+1.013,0,R,R*.88,style==='bom'?light:0x9b9586,16,6);
      b.lathe(0,H+1.047+R*.77,0,[[0,.451],[.53,.237],[.68,.297],[.962,.134]],dark,8);
      cross(b,0,H+1.95+R*.77,0,1.402);
    }
  });
}


export {stone,light,dark,deep,white,chalk,iron,gilt,slate,tiles,both,cross,orb,finial,statue,cap,circle,opening,windowArch,spandrel,archRim,herald,garland,hipRoof,pediment,pillar,stoneDoor,balusters,bell,dome,belfry};

export function label(b,x,y,z,width,height,index,c=0xfff8ec){
  const atlas=(index/16)|0,offset=index%16;
  b.box(x,y,z-.036,width+.03,height+.03,.072,0x13232a);
  b.panel(x,y,z+.002,width,height,c,labelLayer(atlas),.983,.055,.008,(15-offset)/16+.0037);
}
export function plaque(b,x,y,z,a,index,width=2.27){
  b.in(x,y,z,a,()=>{
    b.box(0,.852,0,width+.144,1.816,.194,0x26373e);
    b.box(0,1.673,.113,width+.124,.14,.054,0xf4bc39);
    label(b,0,1.247,.111,width,.248,index);
    b.panel(0,.758,.119,width*.719,.461,0xe9e9d9,S.blue,1,.46);
  });
}

