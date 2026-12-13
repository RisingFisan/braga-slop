// The planted central reservation follows the space between the two
// carriageways. It tapers to clear the bends, side roads and kerb ramps.
// [x, z, width] at measured changes of direction and width.
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';
import {mix} from '../../core/math.js';
import {ground,shrub} from './imaculadaKit.js';

export const reservation=[
  [
    [-407.06,773.21,.38],[-402.58,770.69,1.086],[-397.7,767.17,1.096],
    [-383.98,758.98,1.143],[-375.28,754.05,1.177],[-355.94,743.55,1.063],
    [-322.43,725.49,1.008],[-303.94,715.68,1.006],[-269.79,697.68,.928],
    [-257.01,691.05,.926],[-241.04,682.76,.912],[-201.14,661.94,.862],
    [-183.55,652.32,.819],[-168.24,644.93,.783],[-157.41,639.75,.812],
    [-139.64,632.92,.838],[-117.76,625.81,.805],[-104.4,621.62,.76],
    [-87.39,615.77,.622],[-83.27,614.56,.654],[-73.277,611.44,.813],
    [-71.846,610.94,.377],
  ],[
    [-44.772,603.176,.389],[-43.325,602.73,.764],[-27.01,597.81,.856],
    [41.94,577.05,.913],[73.54,567.54,.935],[92.7,561.8,.956],
    [107.09,557.55,.921],[142.57,547.06,.916],[160.73,541.46,.985],
    [175.87,536.397,1.284],[193.94,530.38,1.186],[211.13,525.07,1.018],
    [220.45,522.243,.74],[224.39,520.976,.247],
  ]
];

function planted(b,w,guide,from,to){
  const base=0xa7a592;
  for(let i=from;i<to;i++){
    const [x,z,width]=guide[i],[X,Z,next]=guide[i+1];
    const d=Math.hypot(X-x,Z-z),a=Math.atan2(Z-z,X-x);
    const n=Math.max(1,Math.ceil(d/2.743));
    b.in(x,0,z,a,()=>{
      let end;
      for(let j=0;j<=n;j++){
        const f=j/n,u=d*f,W=mix(width,next,f)*.5;
        const Y=ground(b,w,u);
        const point=(v,h)=>[u,Y+h,v];
        const h=.972+.116*Math.sin(i*.801+u*.927)+.063*Math.cos(u*2.821);
        const crown=Math.min(.382,W*.841);
        const profile=[point(-W,-.035),point(-W,.173),point(-W+.092,.208),point(-crown,.216),
          point(-crown,h-.123),point(-crown*.814,h),point(crown*.814,h+.017),
          point(crown,h-.138),point(crown,.216),point(W-.092,.208),point(W,.173),point(W,-.035)];
        const c=j%3?0x536d35:0x56753d;
        if(end){
          for(let k=0;k<11;k++){
            const edge=k<3||k>7;
            const color=edge?base:k===5?0x749444:k===3?0x475f30:c;
            b.face(end[k],end[k+1],profile[k+1],profile[k],color,edge?S.granite:S.grass,[0,0,0,.606,1.321,.606,1.321,0]);
          }
        }
        if(!j||j===n){
          b.face(profile[0],profile[1],profile[10],profile[11],base);
          b.face(profile[3],profile[5],profile[6],profile[8],c);
        }
        end=profile;
      }
    });
  }
}

function board(b,x,y,H,rows){
  const W=2.877;
  b.box(x,y,0,W,H,.154,0x293138);
  b.panel(x,y,.081,W-.073,H-.084,0xe6e5dc);
  const gap=(H-.15)/rows.length;
  for(const [i,name] of rows.entries()){
    if(!name)continue;
    const u=x-W*.5+.164,Y=y+(rows.length*.5-i-.5)*gap;
    const hospital=name.startsWith('H ');
    const width=Math.min(W-.27,name.length*.191);
    if(hospital)b.box(u+width*.503,Y,.101,width+.111,.363,.016,0x306797);
    words(b,u+width*.5,Y-.018,.123,width,.231,name,hospital?0xf9f8ed:0x252b30,1,1.319);
  }
  for(const v of [-1,1])b.box(x+v*.78,y,-.133,.06,H-.151,.126,0x839295);
}

function gantry(b,w){
  // KartaView 3647165/139 and 3651361/75. The right upright is behind the
  // marked parking strip. The other sits in the planted median.
  b.in(60.1,0,571.6,1.28086,()=>{
    const post=10.601,Y=Math.max(ground(b,w,0),ground(b,w,post)),C=0x938776;
    for(const x of [0,post]){
      const floor=ground(b,w,x)-.123,H=Y+7.162-floor;
      b.box(x,floor+H*.5,0,.329,H,.32,C);
      b.box(x,Y+6.251,0,.443,.11,.44,0x746e64);
      b.box(x,floor+.387,0,.439,.764,.418,0x878274,S.granite);
    }
    b.box(post*.5,Y+6.988,0,post+.342,.36,.359,C);
    b.in(0,Y+6.995,.315,0,()=>{
      board(b,2.117,0,2.187,['Chaves','Bom Jesus','Uni. Campus','H hospital','hipermercado']);
      board(b,6.178,.394,2.954,['Guimarães','Centro','Sameiro','P. campismo','','P. Exposições','Estádio']);
    });
  });
}

function eastIsland(b,w){
  // Triangular verge over the east tunnel portal, ending before the
  // red cycle crossing at Avenida da Liberdade.
  b.in(434,0,461,-.316,()=>{
    const z=u=>-6.092-(u+37)*.029;
    const at=(u,v,h)=>[u,ground(b,w,u,v)+h,v];
    const safe=(u,v)=>{
      const [x,,Z]=b.xyz(u,0,v);
      return w.paving.typeAt(x,Z)<0&&!w.infra.openCut(x,Z);
    };
    for(let i=0;i<36;i++){
      const u=-54.491+i*1.044,v=z(u),W=2.099;
      if(!safe(u,v-W)||!safe(u,v+W))continue;
      b.face(at(u-.531,v-W,.023),at(u+.531,v-W,.023),at(u+.531,v+W,.023),at(u-.531,v+W,.023),0x82934b,S.grass);
      for(let s of [-1,1]){
        const v1=v+s*(W+.138);
        if(safe(u,v1))b.box(u,ground(b,w,u,v1)+.09,v1,1.088,.181,.227,0xb9b4a2,S.granite);
      }
    }
    for(const [u,len,dz] of [[-51.282,4.608,.421],[-28.677,4.379,-.636],[-22.836,3.682,.534]]){
      const v=z(u)+dz;
      if(!safe(u,v))continue;
      b.box(u,ground(b,w,u,v)+.103,v,len,.253,1.442,0x7e803d,S.grass);
      for(let i=0;i<10;i++)for(let j of [-1,0,1]){
        const U=u+(i-4.5)*(len-.222)/10,V=v+j*.451;
        b.ell(U,ground(b,w,U,V)+.283,V,.237,.119,.242,(i+j)%3?0xf4c549:0xe6a13d,6,3,.194);
      }
    }
    for(let i=0;i<6;i++){
      const u=-46.262+i*2.709,v=z(u)+.387*Math.sin(i);
      if(safe(u,v))shrub(b,u,ground(b,w,u,v)+.294,v,1.052,.571,i%2?0x5d783d:0x4f6734,2);
    }
  });
}

export function greens(sites){
  for(const guide of reservation){
    for(let j=0;j<guide.length-1;){
      const start=j,[x,z]=guide[j];
      while(j+1<guide.length&&(j===start||Math.hypot(guide[j+1][0]-x,guide[j+1][1]-z)<96))j++;
      const end=j,[X,Z]=guide[end];
      sites.push({x:(x+X)*.5,z:(z+Z)*.5,r:221,fn:(b,w)=>planted(b,w,guide,start,end)});
    }
  }
  sites.push({x:61.5,z:576.3,r:239,fn:gantry},{x:399.1,z:466.4,r:173,fn:eastIsland});
}
