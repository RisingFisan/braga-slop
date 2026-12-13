// OSM w1097492311 carries bicycles west against the eastbound traffic.
// Elsewhere the city uses shared-lane bicycle pictograms. Crossings still
// use the game's physical ramp geometry, including the paired cycle crossing.
import {trace,roadPoint,zebraGap} from '../../scenery/roadpaint.js';
import {ASPHALT,BIKE,SETTS,CHANNEL,CONCRETE} from '../../world/paving.js';
import {S} from '../../render/surfaces.js';
import {frame,mix} from '../../core/math.js';
import {words} from '../../render/lettering.js';
import {orangeTree,bollard} from '../../scenery/props.js';

const white=0xf5f2e7,yellow=0xf2cc4c,blue=0x346992,black=0x293738,stone=0xb3ada0;
const owns=(t,x,z)=>x>=t.x&&x<t.x+96&&z>=t.z&&z<t.z+96;
const vehicle=k=>k===ASPHALT||k===CHANNEL||k===SETTS||k===CONCRETE;
const surface=(t,x,z,k,r)=>[x,(owns(t,x,z)?t.top(x,z,k):t.w.height(x,z)+(k===BIKE?.081:k===SETTS?.057:.049))+r,z];
function stripe(t,r,d0,d1,offset,width,c=white,k=ASPHALT){
  const {pts}=trace(r),a=offset-width/2,b=offset+width/2;
  for(let i=1;i<pts.length;i++){
    const p=pts[i-1],q=pts[i];
    const start=Math.max(p.s,d0),end=Math.min(q.s,d1);
    if(start>=end)continue;
    if(Math.max(p.x,q.x)<t.x-4||Math.min(p.x,q.x)>t.x+100||
       Math.max(p.z,q.z)<t.z-4||Math.min(p.z,q.z)>t.z+100)continue;
    // Interpolate the miter directions at bends so consecutive pieces share
    // corners, including when a tile boundary runs through the curve.
    const at=(d,u)=>{
      const f=(d-p.s)/p.len;
      return [mix(p.x,q.x,f)+u*mix(p.rx,q.rx,f),mix(p.z,q.z,f)+u*mix(p.rz,q.rz,f)];
    };
    const pos=(d,u)=>surface(t,...at(d,u),k,.021);
    const n=Math.ceil((end-start)/(t.lod?2.447:1.381));
    for(let j=0;j<n;j++){
      const s=mix(start,end,j/n),e=mix(start,end,(j+1)/n);
      const [x,z]=at((s+e)*.5,offset);
      if(!owns(t,x,z))continue;
      const type=t.w.paving.typeAt(x,z);
      if(k===BIKE?type!==BIKE:!vehicle(type))continue;
      const paint=(lo,hi)=>t.main.face(pos(lo,a),pos(lo,b),pos(hi,b),pos(hi,a),c);
      const gap=t.cell?.surveyed&&k===ASPHALT&&
        zebraGap(t.cell.surveyed,...at(s,offset),...at(e,offset),width);
      if(!gap)paint(s,e);
      else{
        if(gap[0]>.006)paint(s,mix(s,e,gap[0]));
        if(gap[1]<.994)paint(mix(s,e,gap[1]),e);
      }
    }
  }
}
function stencil(t,r,d,u,reverse,k){
  const q=roadPoint(r,d);
  if(!q)return;
  const x=q.x+Math.cos(q.dir)*u,z=q.z+Math.sin(q.dir)*u;
  if(!owns(t,x,z))return;
  const type=t.w.paving.typeAt(x,z);
  if(k===BIKE?type!==BIKE:!vehicle(type))return;
  const at=frame(x,z,q.dir+(reverse?Math.PI:0));
  const pos=(u,v)=>surface(t,...at(u,-v),k,.027);
  const mark=(x,z,X,Z,width,c=white)=>{
    const dx=X-x,dz=Z-z,v=width*.5/Math.hypot(dx,dz),a=dz*v,b=-dx*v;
    t.main.face(pos(x+a,z+b),pos(X+a,Z+b),pos(X-a,Z-b),pos(x-a,z-b),c);
  };
  return {mark,pos};
}
function bicycle(t,r,d,u,reverse=false,bike=false){
  const m=stencil(t,r,d,u,reverse,bike?BIKE:ASPHALT);
  if(!m)return;
  const k=bike?.747:1.228;
  const line=(x,z,X,Z,w=.067)=>m.mark(x*k,z*k,X*k,Z*k,w*k);
  for(let s of [-1,1]){
    for(let i=0;i<13;i++){
      const pt=a=>[s*.411+Math.sin(a)*.249,Math.cos(a)*.249];
      line(...pt(i*Math.PI*2/13),...pt((i+1)*Math.PI*2/13),.055);
    }
    line(s*.411,0,0,0);
  }
  line(-.409,0,-.139,.334);line(-.15,.332,.243,.334);line(.254,.339,0,0);
  line(0,0,-.193,.583);line(-.312,.571,-.083,.571);
  line(.41,0,.24,.591);line(.142,.584,.339,.587);
  const y=bike?1.203:1.04;
  line(-.262,y,.002,y+.217,.084);line(.002,y+.217,.262,y,.084);
  if(bike)line(0,.853,0,y+.183,.09);
}
export function santaMarkings(tile,r){
  const {length}=trace(r),start=r.santaStart,end=start+length;
  const paint=(x,X,u,width,c,k)=>{
    if(x>=end||X<=start)return;
    stripe(tile,r,Math.max(0,x-start),Math.min(length,X-start),u,width,c,k);
  };
  if(r.flags&1){
    paint(220,629,-1.577,.093,white);
    paint(224,630,-2.974,.058,white,BIKE);
    if(tile.lod<2){
      for(const s of [234.3,262.1,289.4,323.5,356.3,384.6,413,444.2,466.1,490.5,524.8,557.7,593,621.5]){
        if(s>=start&&s<end)bicycle(tile,r,s-start,-2.397,true,true);
      }
    }
    return;
  }
  if(r.lanes===2){
    // Leave the central line out at the zebra and the Lusíadas junction.
    for(let s of [13,29,44,60,76,92,111,126,150,166,182,198,656,671,686,701,717,732,757,772,787,802,818,831]){
      const length=s===13||s===831?8:4.203;
      paint(s,s+length,0,.119,white);
      if(length<5&&s!==126)paint(s+7.61,s+11.73,0,.119,white);
    }
    paint(641,708,-3.205,.108,yellow);
    paint(716,753,-3.205,.108,yellow);
    paint(774,783,-3.205,.108,yellow);
    paint(798,828,-3.205,.108,yellow);
    if(tile.lod<2){
      for(let d of [22.9,54.1,88.6,116.3,158.7,193.5,655.8,685.7,722.7,768.5,796.9,823.9]){
        if(d>start&&d<end)bicycle(tile,r,d-start,1.672);
        const west=d+4.476;
        if(west>=start&&west<end)bicycle(tile,r,west-start,-1.68,true);
      }
    }
  }
}

// The high stone enclosure is visible in KartaView 3646537/44 and
// 3649313/158. Keep the end of the service road through the gate open.
const walls=[[1819.3,-592.1,1867.9,-616.4,1.951,true],
  [1867.9,-616.4,1873.2,-619,1.951,true],
  [1819.3,-592.1,1813.6,-605,1.754],[1899.6,-624.7,1905.9,-629.4,1.879]];
const gates=[[1854.1,-598.4,1862.8,-602.5],[1879.3,-610.5,1885.7,-615.1],
  [1916.6,-650.5,1922.5,-654.4]];
export function santaBounds(w){
  for(const [x,z,X,Z,h,fence] of walls){
    w.solid((x+X)*.5,(z+Z)*.5,Math.hypot(X-x,Z-z),.263,Math.atan2(Z-z,X-x),h+(fence?.673:0));
  }
  for(const [x,z,X,Z] of gates){
    for(const [u,v] of [[x,z],[X,Z]])w.solid(u,v,.294,.31,Math.atan2(Z-z,X-x),2.077);
  }
}
function edgeWall(b,w,x,z,X,Z,height,fence=false){
  const d=Math.hypot(X-x,Z-z),a=Math.atan2(Z-z,X-x);
  const n=Math.ceil(d/2.084);
  for(let i=0;i<n;i++){
    const u=mix(x,X,(i+.5)/n),v=mix(z,Z,(i+.5)/n),g=w.height(u,v);
    b.in(u,g,v,a,()=>{
      b.box(0,height*.5-.186,0,d/n+.013,height+.357,.267,0xb7af9f,S.granite,1.47);
      b.box(0,height-.016,0,d/n+.036,.123,.322,0xa99d90);
      if(!fence)return;
      const rust=0x854139;
      b.box(d/n*.5,height+.336,0,.067,.732,.067,rust);
      for(const y of [.073,.617])b.box(0,height+y,0,d/n+.04,.046,.048,rust);
      for(let j=0;j<9;j++){
        const X=((j+.5)/9-.5)*d/n;
        b.panel(X,height+.354,.006,.034,.663,rust);
        b.in(X,height+.354,-.006,Math.PI,()=>b.panel(0,0,0,.034,.663,rust));
      }
    });
  }
}
function gateLeaf(b,w,x,z,X,Z){
  const a=Math.atan2(Z-z,X-x),D=Math.hypot(X-x,Z-z);
  for(let side of [-1,1]){
    const [u,v]=side<0?[x,z]:[X,Z];
    b.in(u,w.height(u,v),v,a,()=>{
      b.box(0,.967,0,.307,2.19,.347,stone,S.granite);
      b.box(0,2.042,0,.418,.134,.448,0x97918a);
      const width=Math.min(D*.289,1.027);
      b.in(0,0,0,-side*.512,()=>{
        const x=-side*width*.5;
        b.box(x,.558,0,width,.877,.052,0x455657);
        b.box(x,1.684,0,width,.091,.073,black);
        for(let i=1;i<=6;i++)b.box(-side*i/6*width,1.294,0,.037,.81,.039,0x334446);
      });
    });
  }
}
function recycling(b,w,x,z,a){
  const at=frame(x,z,a);
  for(let k of [-1,0,1]){
    const [X,Z]=at(1.011*k,0);
    if(w.blocked(X,Z,.51))continue;
    b.in(X,w.floor(X,Z,null),Z,a,()=>{
      b.box(0,.016,0,.968,.044,.915,0x929999,S.stone);
      b.box(0,.558,0,.724,1.097,.61,0x647171);
      const col=[0x287eb1,0xe2b82e,0x388452][k+1];
      b.box(0,.988,0,.747,.283,.631,col);
      b.box(0,1.135,0,.766,.091,.662,silverGrey);
      b.panel(0,.972,.326,.521,.147,0x273337);
      b.panel(0,.703,.313,.475,.206,col);
      words(b,0,.704,.323,.431,.073,['PAPEL','PLÁSTICO','VIDRO'][k+1],white);
      b.panel(0,.429,.314,.377,.163,0xe3e6de);
    });
  }
}
const silverGrey=0xc6ceca;
export function santaScenery(b,w){
  const start=b.tex.length;
  // The mapped boundary of the long orchard on the north side.
  for(const p of walls)edgeWall(b,w,...p);
  for(const p of gates)gateLeaf(b,w,...p);
  const plants=[[1823,-600,1.2],[1830,-608.8,1.16],[1835.1,-606.3,.926],
    [1848.1,-612.1,.88],[1841.3,-616.7,1.366],[1856.5,-617,1.45],[1864,-619.4,1.139]];
  for(let [i,[x,z,r]] of plants.entries())if(!w.blocked(x,z,.51))orangeTree(b,x,w.height(x,z),z,449+i,r,true);
  b.cutaway(start);
}
export function westEnd(b,w){
  const start=b.tex.length;
  recycling(b,w,1550.6,-542,3.073);
  const [x,z]=[1720.3,-555.6];
  b.in(x,w.floor(x,z,null),z,3.068,()=>{
    b.cyl(0,.482,0,.071,.074,1.03,slateGrey,7);
    b.cyl(0,.524,.116,.169,.138,.509,0x35534f,10);
    b.cyl(0,.779,.116,.166,.164,.015,black,10);
  });
  b.cutaway(start);
}
const slateGrey=0x546365;
export function eastEnd(b,w){
  const start=b.tex.length;
  recycling(b,w,2100.05,-771.85,2.401);
  for(const [x,z] of [[2095.1,-759.6],[2097.8,-759],[2100.2,-758.3]])bollard(b,x,w.floor(x,z,null),z);
  // Mobi.E station BRG-90009. Two sockets face the short parking strip.
  const x=2191.3,z=-869.7;
  b.in(x,w.floor(x,z,null),z,-.723,()=>{
    b.box(0,.798,0,.543,1.714,.273,white);
    b.box(0,.785,.012,.391,1.743,.324,black);
    b.box(0,1.699,.014,.579,.133,.361,0x7ab534);
    words(b,0,1.5,.183,.329,.065,'powerdot',white,1);
    words(b,0,.512,.183,.32,.052,'BRG-90009',white);
    b.panel(0,1.227,.183,.246,.209,0x468f94,S.lamp);
    for(const s of [-1,1]){
      b.box(s*.229,.987,.149,.106,.219,.154,slateGrey);
      b.box(s*.269,1.036,.176,.039,.127,.159,0xafd056);
      b.box(s*.426,.326,0,.107,.702,.111,blue);
      b.box(s*.426,.508,0,.11,.08,.113,white);
    }
  });
  // CTT pillar box by Lusíadas, set back behind the cycle lane.
  const X=2064.63,Z=-753.401;
  b.in(X,w.floor(X,Z,null),Z,-.62,()=>{
    b.cyl(0,.667,0,.229,.241,1.324,0xb6222f,14);
    b.cyl(0,1.314,0,.183,.273,.167,0xcf2937,14);
    b.panel(0,1.039,.248,.322,.07,black);
    b.panel(0,.843,.234,.224,.141,white);
    words(b,0,.613,.246,.236,.109,'ctt',white,1);
  });
  b.cutaway(start);
}
