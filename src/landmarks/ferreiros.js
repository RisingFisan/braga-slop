import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {mix,clamp,distance,frame,rng} from '../core/math.js';
import {railLines,platforms,platformLevel} from '../world/sites/rail.js';

const steel=0x606e78,black=0x222f3e,blue=0x16385f,white=0xf5f2e7,cream=0xd9d3c3,aluminium=0xabb7bb;
const gold=0xe6a423;
const point=(p,u=0,y=0)=>[p.x+p.rx*u,p.h+y,p.z+p.rz*u];
function along(a,c,t){
  return {x:mix(a.x,c.x,t),z:mix(a.z,c.z,t),h:mix(a.h,c.h,t),rx:mix(a.rx,c.rx,t),rz:mix(a.rz,c.rz,t)};
}
function track(b,w,r,start,end){
  const south=r.index===1,k=south?1:-1;
  const list=r.points;
  for(let i=1;i<list.length;i++){
    const a=list[i-1],c=list[i];
    if(a.s<start||a.s>=end)continue;
    const span=c.s-a.s;
    const over=a.s>=r.bridge[0]-.01&&c.s<=r.bridge[1]+.01;
    const low=Math.min(a.ground,c.ground)-.84;
    const nearStation=a.s<230||a.s>r.length-224;
    const width=nearStation?1.64:1.923;
    for(const s of [-1,1]){
      const u=width*s,outer=(width+(nearStation?.288:.54))*s;
      if(!over){
        b.face(point(a,0),point(a,u),point(c,u),point(c,0),0x6c6159,S.granite,[0,0,.927,0,.927,span*.522,0,span*.522]);
        b.face(point(a,u),point(a,outer,-.297),point(c,outer,-.297),point(c,u),0x796c60,S.granite);
        if(Math.max(a.h-a.ground,c.h-c.ground)>.227){
          b.face(point(a,outer,-.29),[a.x+a.rx*outer,low,a.z+a.rz*outer],
            [c.x+c.rx*outer,low,c.z+c.rz*outer],point(c,outer,-.29),0x948b81,S.ashlar,[0,1.71,0,0,span*.26,0,span*.26,1.71]);
        }
      }
      b.beam(point(a,s*.834,.143),point(c,s*.834,.143),.117,.168,0x6e5140);
      b.beam(point(a,s*.834,.244),point(c,s*.834,.244),.088,.043,0xc0c1ba);
    }
    if(!over){
      for(let d=Math.ceil(a.s/.686)*.686;d<c.s;d+=.686){
        const p=along(a,c,(d-a.s)/span);
        b.beam(point(p,-1.305,.026),point(p,1.305,.026),.216,.099,0xb0a599);
      }
    }
  }
  // Alternate masts on the platform edges, with cantilevers reaching
  // over the nearest rail and a sagging catenary between supports.
  const spacing=31.37;
  const endPost=r.length-221;
  for(let d=11.46;d<endPost;d+=spacing){
    if(d<start||d>=end)continue;
    const p=r.at(d),next=r.at(Math.min(endPost,d+spacing));
    const platform=d<224;
    const u=platform?5.86:3.383;
    const ciel=w.infra.ceiling(p.x,p.z,null,p.h);
    if(ciel>p.h+6.84&&Math.abs(d-r.bridge[0])>15.17){
      const U=u*k;
      const X=p.x+p.rx*U,Z=p.z+p.rz*U;
      const base=platform?platformLevel(X,Z,w.height(X,Z)):w.height(X,Z);
      if(!w.infra.openCut(X,Z))b.in(X,p.h,Z,p.a,()=>{
        b.box(0,(6.619+base-p.h)*.5,0,.164,6.795-(base-p.h),.193,steel);
        b.box(0,base-p.h+.262,0,.361,.622,.381,0x9a9993,S.stone);
        b.beam([0,5.55,0],[-U*1.081,5.23,0],.081,.072,0x65727a);
        b.beam([0,6.29,0],[-U,5.25,0],.038,.037,0x47535c);
        b.beam([0,4.259,0],[-U*.716,5.33,0],.05,.072,steel);
        b.beam([-U,5.26,0],[-U,4.76,0],.039,.041,steel);
        for(let j=0;j<5;j++)b.cyl(-U,4.829+j*.079,0,.076,.054,.047,black,7);
      });
    }
    b.beam(point(p,0,4.71),point(next,0,4.71),.022,.021,black);
    for(let i=0;i<5;i++){
      const c=n=>{const t=n/5;return point(along(p,next,t),0,4.876+.537*(2*t-1)**2)};
      b.beam(c(i),c(i+1),.018,.019,black);
      if(i)b.beam(c(i),point(along(p,next,i/5),0,4.71),.013,.018,steel);
    }
  }
}

function edge(list){
  let s=0;
  const chain=[];
  for(let i=0;i<list.length;i+=2){
    if(i)s+=Math.hypot(list[i]-list[i-2],list[i+1]-list[i-1]);
    chain.push({s,x:list[i],z:list[i+1]});
  }
  return (t)=>{
    const d=s*t;let i=1;
    while(i<chain.length-1&&chain[i].s<d)i++;
    const p=chain[i-1],q=chain[i],f=(d-p.s)/(q.s-p.s);
    return [mix(p.x,q.x,f),mix(p.z,q.z,f)];
  };
}
function platform(b,w,list,index){
  const n=index?30:28;
  const out=edge(list.slice(0,n)),rail=edge(list.slice(n));
  const column=t=>{
    const [x,z]=rail(t),[X,Z]=out(1-t);
    const L=Math.hypot(X-x,Z-z);
    return (offset,dy=0)=>{
      const u=offset===null?1:offset/L;
      const a=mix(x,X,u),c=mix(z,Z,u);
      return [a,platformLevel(a,c,w.height(a,c))+dy,c];
    };
  };
  const nSeg=136;
  for(let i=0;i<nSeg;i++){
    const a=column(i/nSeg),c=column((i+1)/nSeg);
    b.face(a(0),a(null),c(null),c(0),0xe1d6c1,S.slabs,[0,0,1.477,0,1.477,.49,0,.49]);
    for(const u of [0,null]){
      b.face(a(u),a(u,-1.12),c(u,-1.12),c(u),0x9c9b95,S.stone,[0,1,0,0,1.6,0,1.6,1]);
      b.beam(a(u,.013),c(u,.013),.123,.042,cream);
      if(i%2===0)b.beam(a(u),a(u,-1.063),.071,.048,0x8d8a85);
    }
    for(const [u,v,col] of [[.42,.728,gold],[.762,.837,white],[1.14,1.173,0xb6aea7]]){
      b.face(a(u,.022),a(v,.022),c(v,.022),c(u,.022),col,S.graniteFloor,[0,0,.22,0,.22,1.4,0,1.4]);
    }
    if(i===0||i===nSeg-1){
      const p=i===0?a:c;
      b.face(p(0),p(0,-1.085),p(null,-1.085),p(null),0xaca59c,S.stone);
    }
  }
}
function stationName(b,x,y,z,n,wide=false){
  const L=wide?4.62:2.477,H=wide?.707:.493;
  b.box(x,y,z,L,H,.094,blue);
  b.box(x-L*.5+.064,y,z+.055,.087,H*.84,.034,gold);
  words(b,x-.122,y+.006,z+.067,L*.717,H*.456,'Ferreiros',white,1,1);
  b.box(x+L*.424,y,z+.056,H*.617,H*.793,.016,white);
  words(b,x+L*.424,y,z+.084,H*.477,H*.544,String(n),blue,1,1);
}
function refuge(b,w,x,z,angle,n){
  const start=b.tex.length;
  const at=frame(x,z,angle);
  const y=platformLevel(x,z,w.height(x,z));
  const floor=u=>{
    const [a,c]=at(u,-.821);
    return platformLevel(a,c,w.height(a,c))-y;
  };
  b.in(x,y,z,angle,()=>{
    b.box(0,3.187,0,12.37,.199,3.127,aluminium);
    b.box(0,3.049,0,12.29,.116,3.174,steel);
    for(let j=-10;j<=10;j++)b.box(j*.568,3.302,0,.062,.047,3.083,cream);
    for(const u of [-5.819,-2.974,0,2.974,5.819]){
      const low=floor(u);
      b.box(u,(3+low)*.5,-1.059,.137,3.151-low,.128,steel);
      b.box(u,low+.137,-1.059,.277,.386,.34,0xb2b1ab,S.stone);
      b.beam([u,2.57,-1.027],[u,3.033,1.308],.126,.117,steel);
      b.box(u,2.981,.083,.176,.117,2.74,aluminium);
    }
    for(let i=0;i<4;i++){
      const u=(i-1.5)*2.918,h=floor(u);
      b.box(u,h+1.414,-1.095,2.801,2.122,.044,0x7d969e,S.glass);
      b.box(u,h+.429,-1.075,2.877,.086,.091,aluminium);
      for(const D of [1.209,1.304])b.box(u,h+D,-1.046,2.839,.045,.014,0xdee2da);
      b.box(u,2.896,.61,1.847,.123,.23,0xf9f4d0,S.lamp);
      if(i===1){
        b.box(u,h+1.44,-.996,1.157,1.54,.086,steel);
        b.panel(u,h+1.44,-.942,1.041,1.454,white);
        words(b,u,h+2.012,-.921,.895,.111,'HORÁRIOS',blue,0);
        for(let j=0;j<11;j++)b.panel(u,h+.859+.095*j,-.918,j%4===0?.97:.804,.024,j%4===0?0xc58533:0x688198);
      }else{
        for(let j of [-.857,.857])b.box(u+j,h+.243,-.661,.092,.524,.227,steel);
        for(let j=-2;j<=2;j++){
          b.box(u+.501*j,h+.506,-.664,.477,.076,.458,0x526d7c);
          b.box(u+.501*j,h+.764,-.892,.477,.413,.068,0x708796);
        }
      }
    }
    stationName(b,0,2.634,1.4,n,true);
    b.in(0,0,0,Math.PI,()=>stationName(b,0,2.614,1.337,n,true));
    for(let s of [-1,1]){
      b.in(s*5.956,2.543,0,-s*Math.PI/2,()=>stationName(b,0,0,.106,n));
    }
  });
  b.cutaway(start);
}
function ferreiros(b,w){
  platform(b,w,platforms[0],0);
  platform(b,w,platforms[1],1);
  for(const args of [[-1408.7,2145.15,-.5693,1],[-1350.4,2104.05,-.694,1],
    [-1401.8,2156.75,2.5787,2],[-1342.1,2114.15,2.4426,2]])refuge(b,w,...args);
  for(let r of railLines(w)){
    const k=r.index?1:-1;
    for(const dist of [-95,-72,-47,-13,15,56,86]){
      const q=r.at(r.ferreiros+dist);
      const x=q.x+q.rx*k*5.58,z=q.z+q.rz*k*5.58;
      if(w.infra.openCut(x,z))continue;
      b.in(x,platformLevel(x,z,w.height(x,z)),z,q.a-Math.PI*.5+(k>0?Math.PI:0),()=>{
        b.cyl(0,2.827,0,.061,.099,5.87,steel,9);
        b.box(0,5.704,.286,.247,.168,.994,steel);
        b.box(0,5.644,.441,.241,.077,.636,white,S.lamp);
        if(Math.abs(dist)>66||dist===15)stationName(b,0,2.368,.156,r.index+1);
      });
    }
  }
  const osm=key=>w.infra.byOsm.get(key);
  for(let [key,text] of [[267403300,'2   PORTO'],[267403310,'2   PORTO'],[267403312,'1   BRAGA'],[267403316,'1   BRAGA']]){
    const p=osm(key)?.points.at(-2);
    if(!p)continue;
    b.in(p.x,p.h,p.z,p.angle+Math.PI,()=>{
      b.box(0,2.422,0,1.856,.447,.113,blue);
      words(b,0,2.422,.077,1.574,.227,text,white,1);
    });
  }
}
export function registerFerreiros(w,site){
  site(-1377,2129,364,ferreiros);
  for(const r of railLines(w)){
    const N=135;
    for(let i=0;i<r.length;i+=N){
      const m=r.at(i+N*.5);
      site(m.x,m.z,322,(b,w)=>track(b,w,r,i,i+N));
    }
  }
}

