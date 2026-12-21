import {Batch,tint} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {ceilingHeight} from '../world/infrastructure/tunnelfit.js';
import {label,circle} from './architecture.js';
import {words} from '../render/lettering.js';
import {TAU,clamp,mix} from '../core/math.js';
import {liberdadeBridge} from '../streets/liberdadeBridge.js';
import {arealCrossing} from '../streets/areal.js';
import {clump} from './foliage.js';
import {rodoviaShrubs} from '../world/sites/rodovia.js';
import {smithSpans} from '../world/sites/robertSmith.js';
import {AREAL_TUNNEL_ROUTES} from '../world/sites/areal.js';

const rodoviaBlue=0x34668f;
const steel=0x5c6972,rail=0xa9b4b6,concrete=0xb9b5ab,line=0xf6f0dc,edge=0xd4d0c0;
// Retaining walls and tunnel linings. Braga's road underpasses are raw
// concrete, pale glazed tile at Santos da Cunha and Caires, and dark glazed
// brick on the two short Via da Liberdade feeders. The old stone-block
// material made every cutting look like a medieval castle moat.
const cutConcrete=0xc6c1b6,tunnelConcrete=0x999da0;
const viaBrick=0x5c6871,viaBore=0x8794a0;
const cairesOut=0xf4eede,cairesIn=0xd9d3c7;
const viaSignStart=-14,viaSignEnd=-2;
// The wall lettering on the Avenida Central and Conde de Agrolongo
// approaches is the actual portal name: a long charcoal fascia fixed to the
// dark glazed wall, not an overhead road sign suspended across the bore.
export function viaWallPose(route){
  const at=s=>route.points.reduce((a,b)=>Math.abs(b.s-s)<Math.abs(a.s-s)?b:a,route.points[0]);
  const p0=at(viaSignStart),p1=at(viaSignEnd);
  const ax=p0.x-p0.rx*p0.half,az=p0.z-p0.rz*p0.half;
  const bx=p1.x-p1.rx*p1.half,bz=p1.z-p1.rz*p1.half;
  return {ax,az,bx,bz,len:Math.hypot(bx-ax,bz-az),rot:Math.atan2(bz-az,bx-ax)};
}
function viaWallSign(b,w,route){
  const {ax,az,bx,bz,len,rot}=viaWallPose(route);
  if(len<4)return;
  // Ground rises along the ramp, so mount the fascia horizontally just below
  // the parapet at a level that stays above the sloping carriageway.
  const gy=Math.max(w.height(ax,az),w.height(bx,bz),w.height((ax+bx)*.5,(az+bz)*.5));
  const y=gy-2.12;
  b.in(ax,0,az,rot,()=>{
    b.box(len*.5,y,0.03,len,1.66,0.09,0x252b2e);
    // Recessed black frame strips above and below the fascia.
    b.box(len*.5,y+.86,0.075,len+.03,.05,.05,0x14191b);
    b.box(len*.5,y-.86,0.075,len+.03,.05,.05,0x14191b);
    words(b,len*.5,y,0.082,Math.min(len-1.0,10.6),1.04,'VIA DA LIBERDADE',0xf1f0e7,3,1.15);
  });
}
// Caires has one three-lane shared bore. Its portal panel repeats the real
// lane-control fascia: a closed lane cross, two 50 km/h roundels and two
// downward lane arrows.
function cairesFascia(b,width,y,z,height){
  const w=Math.min(5.35,width);
  b.box(0,y,z,w+.14,height+.12,.055,0x4a5052);
  b.box(0,y,z+.034,w,height,.035,0xdcdbd3);
  const xs=[-.37,-.19,0,.19,.37].map(f=>f*w*.92);
  const red=0xc9342d,blue=0x2b5f93,ink=0x252a2d;
  // Closed lane cross.
  const x=xs[0],r=Math.min(.23,height*.27);
  b.beam([x-r,y-r,z+.07],[x+r,y+r,z+.07],.085,.035,red);
  b.beam([x-r,y+r,z+.07],[x+r,y-r,z+.07],.085,.035,red);
  // Speed-limit roundels.
  for(const i of [1,3]){
    const cx=xs[i],rr=Math.min(.27,height*.32);
    circle(b,cx,y,z+.065,rr,red,24);
    circle(b,cx,y,z+.075,rr*.77,0xf3f0e8,24);
    words(b,cx,y,z+.082,rr*1.32,rr*1.03,'50',ink,0,1.2);
  }
  // Downward lane arrows.
  for(const i of [2,4]){
    const cx=xs[i],a=Math.min(.105,height*.125),h=height*.48;
    b.box(cx,y+h*.15,z+.065,a*1.25,h*.9,.035,blue);
    b.tri([cx+a*1.65,y-h*.18,z+.068],[cx-a*1.65,y-h*.18,z+.068],[cx,y-h*.55,z+.068],blue);
  }
}
const point=(p,u=0,y=0)=>[p.x+p.rx*u,p.h+y+u*(p.bank??0),p.z+p.rz*u];
function along(s,t){
  const a=s.a,b=s.b;
  return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),h:mix(a.h,b.h,t),bank:mix(a.bank??0,b.bank??0,t),
    rx:mix(a.rx,b.rx,t),rz:mix(a.rz,b.rz,t),half:mix(a.half,b.half,t)};
}
function strip(b,a,c,ua,uc,y,width,color,tex=0){
  b.face(point(a,ua-width*.5,y),point(a,ua+width*.5,y),point(c,uc+width*.5,y),point(c,uc-width*.5,y),color,tex);
}
function wall(b,a,c,ua,uc,at,bt,ab,bb,color,tex=0,repeat=3.63){
  b.face(point(a,ua,ab),point(c,uc,bb),point(c,uc,bt),point(a,ua,at),color,tex,
    [a.s/repeat,ab/repeat,c.s/repeat,bb/repeat,c.s/repeat,bt/repeat,a.s/repeat,at/repeat]);
}
function bed(b,w,s,detail){
  const {a,b:c,route}=s;
  const areal=AREAL_TUNNEL_ROUTES.has(route.osm);
  const dark=s.bore&&!areal,stone=route.walk&&a.road.style===1;
  let col=dark?0x9da2ac:route.walk?0xbbada4:0x64666a;
  const tex=dark?S.bore:stone?S.slabs:route.walk?S.stone:S.asphalt;
  // Ferreiros has stairs on the short approaches and smooth accessible
  // slopes down the longer side paths. Treads follow the same graded floor.
  if((route.stairs||route.station&&c.s<=route.stairEnd)&&Math.abs(c.h-a.h)>.108){
    const n=Math.max(1,Math.round(Math.abs(a.h-c.h)/.17));
    for(let i=0;i<n;i++){
      const p=along(s,i/n),q=along(s,(i+1)/n),h=(p.h+q.h)*.5;
      const gap=p.h-q.h;
      p.h=q.h=h;
      const A=point(p,-p.half),B=point(p,p.half),C=point(q,q.half),D=point(q,-q.half);
      b.face(A,B,C,D,0xccc6b8,S.stone,[0,0,1.98,0,1.98,.33,0,.33]);
      b.face(A,point(p,-p.half,gap+.004),point(p,p.half,gap+.004),B,0x857867);
      if(detail)b.beam(D,C,.032,.035,0xe5ce84);
    }
    return;
  }
  // The deck cross-section is independent of the ground-level road mesh.
  b.face(point(a,-a.half),point(a,a.half),point(c,c.half),point(c,-c.half),col,tex,
    [0,a.s/4,a.half*.5,a.s/4,c.half*.5,c.s/4,0,c.s/4]);
  if(route.rail){
    for(let k of [-.745,.745]){
      strip(b,a,c,k,k,.117,.127,steel);
      wall(b,a,c,k,k,.12,.12,0,0,steel);
    }
    for(let i=0;i<s.len;i+=.67){
      const p=along(s,i/s.len);
      b.in(p.x,p.h,p.z,s.dir,()=>b.box(0,.044,0,2.51,.082,.214,0x645346));
    }
    return;
  }
  if(route.walk){
    if(a.road.kind===7)strip(b,a,c,0,0,.026,.072,line);
    return;
  }
  const verge=route.tunnel?.45:a.road.kind===0?.34:.713;
  const left=route.divider===-1?.16:verge,right=route.divider===1?.16:verge;
  const laneAt=(p,f)=>(left-right)*.5+(p.half-(left+right)*.5)*f;
  for(const sign of [-1,1]){
    if(route.sharedBore&&sign===route.divider)continue;
    const width=sign<0?left:right;
    for(const [a,c] of trimJunction(w,s,sign,width)){
      const x=(a.half-width)*sign,X=(c.half-width)*sign;
      wall(b,a,c,x,X,.104,.104,0,0,0x838484);
      const color=s.bore?0xb7bdca:edge;
      strip(b,a,c,x+sign*width*.5,X+sign*width*.5,.104,width,color);
      if(detail)strip(b,a,c,x-sign*.122,X-sign*.122,.016,.105,line);
    }
  }
  if(route.osm===570488988)
    strip(b,a,c,-a.half,-c.half,.024,.15,line);
  if(!detail&&!route.sharedBore)return;
  // Dashes maintain their spacing across streamed cell boundaries.
  let lanes=a.road.width>8.3?3:a.road.width>5.28||!(a.road.flags&1)?2:1;
  for(let k=1;k<lanes;k++){
    const offset=-1+2*k/lanes;
    let start=Math.floor(a.s/6)*6;
    for(let i=start;i<c.s;i+=6){
      const left=Math.max(a.s,i),right=Math.min(c.s,i+2.94);
      if(right<=left)continue;
      const p=along(s,(left-a.s)/(c.s-a.s)),q=along(s,(right-a.s)/(c.s-a.s));
      strip(b,p,q,laneAt(p,offset),laneAt(q,offset),.021,.124,line);
    }
  }
  if(route.tunnel&&a.road.flags&1&&Math.floor((a.s+22)/59)!==Math.floor((c.s+22)/59)){
    // White lane arrows on the actual one-way carriageway.
    for(let lane=0;lane<lanes;lane++){
      const offset=(lane+.5)*2/lanes-1;
      const at=(d,u)=>{
        const q=along(s,d/s.len+.5);
        return point(q,laneAt(q,offset)+u,.027);
      };
      b.face(at(-1.77,-.155),at(-1.77,.155),at(.49,.155),at(.49,-.155),line);
      b.tri(at(.418,-.617),at(.418,.617),at(1.81,0),line);
    }
  }
}
function rustic(b,s){
  const {a,b:c}=s;
  const wood=0x796152;
  b.face(point(a,-a.half,-.156),point(c,-c.half,-.156),point(c,c.half,-.156),point(a,a.half,-.156),0x6a5849);
  for(const sign of [-1,1]){
    wall(b,a,c,a.half*sign,c.half*sign,.025,.025,-.164,-.164,0x846e5a);
    const {u,from,to}=s.rails[sign];
    const P=(d,y,x=0)=>point(along(s,d),u+x*sign,y);
    // Cast branches, including the angled fork below the top rail.
    b.beam(P(.011,0),P(.172,.498,.063),.118,.104,wood);
    b.beam(P(.172,.498,.063),P(.105,1.022),.093,.082,wood);
    b.beam(P(.172,.495,.061),P(.86,1.034),.075,.066,wood);
    b.beam(P(.172,.495,.061),P(.632,.357,.026),.059,.063,wood);
    b.beam(from,P(.59,.98,.061),.101,.09,wood);
    b.beam(P(.59,.98,.061),to,.096,.088,wood);
  }
}
// Robert Smith has one concrete fascia below each pavement, with pale
// framed infill above it. The road and footway share the same structure.
function smithStreet(b,s,detail){
  const {a,b:c,route}=s;
  const cream=0xe6dfc9;
  if(route.walk){
    const side=route.osm===1467468538?1:-1;
    const {u,v,from,to}=s.rails[side];
    wall(b,a,c,u,v,0,0,-1.13,-1.13,0x948f82,S.stone);
    wall(b,a,c,u,v,.12,.12,-.22,-.22,0xc0b8a4);
    b.beam(from,to,.088,.087,cream);
    b.beam(point(a,u,.165),point(c,v,.165),.074,.082,cream);
    b.beam(point(a,u,.08),from,.105,.1,cream);
    if(detail){
      for(let j=1;j<24;j++){
        const p=along(s,j/24),off=mix(u,v,j/24);
        b.beam(point(p,off,.18),point(p,off,1.05),.036,.026,cream);
      }
    }
    return;
  }
  // Low steel median, with the outside kerb opening onto the pavement.
  const {u,v}=s.rails[-1];
  for(const h of [.46,.73])b.beam(point(a,u,h),point(c,v,h),.085,.08,rail);
  b.beam(point(a,u,.09),point(a,u,.76),.09,.09,rail);
  for(const x of [1767,1801]){
    const t=(x-a.x)/(c.x-a.x);
    if(t<0||t>=1)continue;
    const p=along(s,t);
    b.beam(point(p,-4.42,-.95),point(p,5.25,-.95),1.1,.56,0x938f86);
    for(const off of [-3,0,3])b.beam(point(p,off,-.95),point(p,off,-6.5),.88,.94,0x908d84);
  }
}
function bridge(b,w,s,detail){
  const {a,b:c,route}=s;
  const walk=route.walk,narrow=walk&&a.road.kind!==7,porto=route.osm===371203787;
  const smith=smithSpans.has(route.osm);
  const depth=smith&&walk?.85:walk?.21:.745;
  const sideColor=walk?0x7d817d:0x9f9e94;
  const rodovia=route.osm===220809989;
  const metal=rodovia?rodoviaBlue:steel;
  const clearance=Math.max(a.delta,c.delta);
  if(s.abutment){
    const end=s.abutment;
    b.face(point(end,-end.half,-depth),point(end,end.half,-depth),
      point(end,end.half,-end.delta-.4),point(end,-end.half,-end.delta-.4),cutConcrete,S.boardConcrete);
  }
  const roadBelow=w.nearestRoad(s.x,s.z,{limit:8});
  b.face(point(a,-a.half,-depth),point(c,-c.half,-depth),point(c,c.half,-depth),point(a,a.half,-depth),0x6d706e);
  if(smith)return smithStreet(b,s,detail);
  for(const sign of [-1,1]){
    const u=a.half*sign,U=c.half*sign;
    wall(b,a,c,u,U,.122,.122,-depth,-depth,sideColor,S.stone);
    const start=(a.s<0||c.s>route.length);
    if(s.retained){
      wall(b,a,c,u,U,-.72,-.72,-a.delta-.38,-c.delta-.38,cutConcrete,S.boardConcrete);
      if(detail&&a.delta>1){
        b.beam(point(a,u,-.72),point(a,u,-a.delta-.25),.036,.036,0x908e84);
        for(let y=1.85;y<Math.min(a.delta,c.delta);y+=1.17)
          b.beam(point(a,u,-y),point(c,U,-y),.029,.029,0x99978f);
      }
    }
    if(start&&clearance<3.96&&clearance>.11){
      wall(b,a,c,u,U,.013,.013,Math.min(-.46,-a.delta-.38),Math.min(-.46,-c.delta-.38),0xa7947a,S.ashlar);
    }
    if(!s.rails)continue;
    const {u:r,v:R,from,to}=s.rails[sign];
    if(!walk){
      wall(b,a,c,r,R,.44,.44,.098,.098,0xcac8bc);
      strip(b,a,c,r,R,.44,.214,concrete);
    }
    b.beam(from,to,.078,porto?.147:.081,walk?steel:porto?0xf9fcff:rodovia?metal:rail);
    if(detail||walk){
      for(let y of walk?[.32,.68]:porto?[.589,.826]:[.707])
        b.beam(point(a,r,y),point(c,R,y),.084,porto?.128:.055,porto?0xd4e1ea:metal);
      const n=Math.max(1,Math.ceil(s.len/(narrow?1.68:2.292)));
      for(let k=0;k<n;k++){
        const q=along(s,k/n),off=(q.half-s.rails.inset)*sign;
        b.beam(point(q,off,.061),point(q,off,1.086),.079,.083,metal);
        if(k===0&&!walk&&Math.floor(a.s/12)!==Math.floor(c.s/12)){
          const [x,y,z]=point(q,off,.794);
          b.box(x,y,z,.082,.107,.081,sign>0?0xffaf39:0xeee9c2,S.lamp);
        }
      }
    }
  }
  if(s.retained||route.length<10||a.s<=2||a.s>route.length-3||s.len<.28)return;
  const interval=walk?15:31;
  if(Math.floor((a.s+interval*.5)/interval)===Math.floor((c.s+interval*.5)/interval))return;
  const water=w.hydro.at(s.x,s.z);
  const base=(water?w.hydro.level(water,s.x,s.z):w.height(s.x,s.z))-(water?.8:.32);
  const h=s.h-base-depth;
  if(h<.71)return;
  // Keep through routes clear beneath the viaduct.
  for(let e of w.segments.query(s.x,s.z,15)){
    if(e.road.flags&6||e.road.kind===10||e.road.kind>11)continue;
    const u=clamp(((s.x-e.ax)*(e.bx-e.ax)+(s.z-e.az)*(e.bz-e.az))/(e.len*e.len),0,1);
    if(Math.hypot(s.x-mix(e.ax,e.bx,u),s.z-mix(e.az,e.bz,u))<e.road.width*.5+2.17)return;
  }
  b.in(s.x,base,s.z,s.dir,()=>{
    b.box(0,h-.142,0,a.half*1.94,.37,walk?.66:1.75,sideColor,S.stone);
    for(let x of a.half>2.58?[-a.half*.537,a.half*.537]:[0]){
      const r=walk?.284:.716;
      b.cyl(x,h*.5,0,r,r*1.12,h,concrete,10,S.stone);
      b.box(x,.237,0,r*2.7,.488,r*2.7,0x99978f,S.ashlar);
    }
  });
}
// Subtract connected carriageways from a section of wall. Clip against the
// four actual mitred corners, so bends and changes in lane count don't leave
// a missing panel or a kerb across the path of merging traffic.
function trimJunction(w,s,k,inset=0){
  if(!s.route.links.size||!s.bore&&!s.route.station&&!s.route.fork)return [[s.a,s.b]];
  const key=k*(1+inset);
  if(!s.trim)s.trim=new Map();
  if(s.trim.has(key))return s.trim.get(key);
  const a=point(s.a,(s.a.half-inset)*k),c=point(s.b,(s.b.half-inset)*k);
  let pieces=[[0,1]];
  for(let f of w.infra.at(s.x,s.z)){
    if(!s.route.links.has(f.route.id)||!f.bore&&!f.route.station&&!f.route.fork||Math.abs(s.h-f.h)>1.24||Math.hypot(s.x-f.x,s.z-f.z)>17)continue;
    const quad=[point(f.a,-f.a.half),point(f.a,f.a.half),point(f.b,f.b.half),point(f.b,-f.b.half)];
    let lo=0,hi=1;
    for(let i=0;i<4;i++){
      const m=quad[i],n=quad[(i+1)%4];
      const side=p=>(n[0]-m[0])*(p[2]-m[2])-(n[2]-m[2])*(p[0]-m[0]);
      const v=side(a),u=side(c);
      if(v>0&&u>0){hi=0;break}
      if(v>0)lo=Math.max(lo,v/(v-u));
      else if(u>0)hi=Math.min(hi,v/(v-u));
    }
    if(hi-lo<.00001)continue;
    const next=[];
    for(const [l,r] of pieces){
      if(r<=lo||l>=hi){next.push([l,r]);continue}
      if(l+.0001<lo)next.push([l,lo]);
      if(r-.0001>hi)next.push([hi,r]);
    }
    pieces=next;
    if(!pieces.length)break;
  }
  const pos=t=>t===0?s.a:t===1?s.b:{...along(s,t),s:mix(s.a.s,s.b.s,t),progress:1,delta:mix(s.a.delta,s.b.delta,t)};
  const result=pieces.map(([a,b])=>[pos(a),pos(b)]);
  s.trim.set(key,result);
  return result;
}
function sharedPortal(w,route,p,end){
  const peer=w.infra.routes[route.sharedBorePeer];
  if(!peer)return null;
  let paired,score=Infinity;
  for(const s of peer.segments){
    if(end?!s.entry:!s.exit)continue;
    const q=end?s.a:s.b,d=Math.hypot(p.x-q.x,p.z-q.z);
    if(d<score){score=d;paired=q}
  }
  if(!paired||score>8)return null;
  const a=point(p,p.half),b=point(paired,paired.half);
  return {...p,x:(a[0]+b[0])*.5,z:(a[2]+b[2])*.5,h:(p.h+paired.h)*.5,
    ground:(p.ground+paired.ground)*.5,half:Math.hypot(a[0]-b[0],a[2]-b[2])*.5,
    roof:Math.min(p.roof??w.height(p.x,p.z),paired.roof??w.height(paired.x,paired.z))};
}
function tunnel(b,w,s,detail){
  const {a,b:c,route}=s;
  const cutRail=route.osm===122249969||route.osm===372275034?rodoviaBlue:steel;
  const walk=route.walk,via=route.via,dark=s.bore,santos=route.osm===95453435;
  const caires=!!route.sharedBore,viaMain=via&&!route.branch,viaBranch=via&&!!route.branch;
  const ceiling=ceilingHeight(route);
  if(viaBranch&&detail&&a.s<=-10&&c.s>=-10)viaWallSign(b,w,route);
  for(const sign of [-1,1])for(const [a,c] of trimJunction(w,s,sign)){
    if(route.sharedBore&&sign===route.divider)continue;
    // Finish retaining walls flush with the kerb where a ramp joins
    // a surface junction. Start the railing only once the road drops.
    const lip=walk?.35:.104;
    const drop=p=>p.leftGround===undefined?-p.delta:
      (sign<0?p.leftGround:p.rightGround)-p.h-sign*p.half*p.bank;
    const depthA=drop(a),depthB=drop(c);
    const roofA=dark?ceiling:Math.max(lip,depthA+.074);
    const roofB=dark?ceiling:Math.max(lip,depthB+.074);
    const x=a.half*sign,X=c.half*sign;
    if(santos){
      // Small rectangular glazed tiles and coloured mosaic on the west wall.
      const yy=4.656,xx=8.67;
      b.face(point(a,x,-.16),point(c,X,-.16),point(c,X,roofB),point(a,x,roofA),dark?0xa9b8c2:0xfffdfb,S.underpass,
        [a.s/xx,-.16/yy,c.s/xx,-.16/yy,c.s/xx,roofB/yy,a.s/xx,roofA/yy]);
    }else if(caires){
      // The shared bore and both of its ramps wear the same mosaic-tiled
      // finish, turning pale cream in daylight and warm grey under the roof.
      const yy=4.656,xx=8.67;
      b.face(point(a,x,-.16),point(c,X,-.16),point(c,X,roofB),point(a,x,roofA),dark?cairesIn:cairesOut,S.underpass,
        [a.s/xx,-.16/yy,c.s/xx,-.16/yy,c.s/xx,roofB/yy,a.s/xx,roofA/yy]);
    }else if(viaBranch){
      wall(b,a,c,x,X,roofA,roofB,-.163,-.163,dark?viaBore:viaBrick,S.tunnel,2.37);
    }else if(viaMain){
      if(dark)wall(b,a,c,x,X,roofA,roofB,-.163,-.163,0xaeb8c0,S.tunnel,2.37);
      else wall(b,a,c,x,X,roofA,roofB,-.163,-.163,cutConcrete,S.boardConcrete,3.88);
    }else wall(b,a,c,x,X,roofA,roofB,-.163,-.163,dark?tunnelConcrete:cutConcrete,S.boardConcrete,3.88);
    if(dark&&detail){
      wall(b,a,c,x-sign*.023,X-sign*.023,.392,.392,.339,.339,0xd1d7dc);
      if(Math.floor(a.s/11)!==Math.floor(c.s/11)){
        const [u,y,v]=point(a,x-sign*.064,.675);
        b.box(u,y,v,.095,.089,.092,0xeff3dc,S.lamp);
      }
    }
    if(!dark){
      const p=point(a,x,roofA),q=point(c,X,roofB);
      const narrow=sign===route.divider;
      if(walk)b.beam(p,q,narrow?.115:.218,narrow?.118:.323,concrete);
      if(route.station){
        const u=x-sign*.105,v=X-sign*.105;
        if(Math.max(roofA,roofB)>.91){
          b.beam(point(a,u,.864),point(c,v,.864),.044,.045,0x587184);
          b.beam(point(a,u,.862),point(a,x,.862),.034,.046,steel);
        }
        for(const y of [.367,.782])b.beam(point(a,x,roofA+y),point(c,X,roofB+y),.047,.042,0x5b7586);
        for(const t of [0,.5]){
          const u=along({a,b:c},t),v=u.half*sign,h=mix(roofA,roofB,t);
          b.beam(point(u,v,h),point(u,v,h+.784),.049,.058,0x496579);
        }
      }else if(via){
        // Via da Liberdade has flat concrete parapets rather than steel
        // railings. The Avenida da Liberdade cut also carries repeating
        // angled floodlights on its board-formed concrete walls.
        if(!walk){
          b.beam(p,q,viaBranch?.16:.25,viaBranch?.29:.34,viaBranch?0x7b7670:0x9b9993);
          if(viaMain&&detail&&Math.max(depthA,depthB)>1.15&&Math.floor((a.s+3)/7.4)!==Math.floor((c.s+3)/7.4)){
            const mid=along(s,.5),top=Math.max(roofA,roofB),lift=top-.50;
            const [wx,wy,wz]=point(mid,mid.half*sign,lift);
            const inward=-sign;
            const reach=viaMain?.42:.32;
            const ex=wx+mid.rx*inward*reach,ez=wz+mid.rz*inward*reach;
            b.beam([wx,wy+.20,wz],[ex,wy+.03,ez],.085,.10,0x565c60);
            b.beam([ex,wy,ez],[ex+mid.rx*inward*.34,wy-.05,ez+mid.rz*inward*.34],.29,.17,0x444a4e);
            b.beam([ex+mid.rx*inward*.04,wy-.09,ez+mid.rz*inward*.04],[ex+mid.rx*inward*.32,wy-.13,ez+mid.rz*inward*.32],.21,.045,0xfff0c9,S.lamp);
          }
        }
      }else if(!walk&&Math.max(depthA,depthB)>.38){
        const cut=depthA===depthB?0:clamp((.38-depthA)/(depthB-depthA),0,1);
        const start=depthA<=.38?cut:0,end=depthB<=.38?cut:1;
        const at=(t,h)=>[mix(p[0],q[0],t),mix(p[1],q[1],t)+h,mix(p[2],q[2],t)];
        b.beam(at(start,0),at(end,0),narrow?.115:.218,narrow?.118:.323,concrete);
        b.beam(at(start,.74),at(end,.74),.069,.062,cutRail);
        b.beam(at(start,.39),at(end,.39),.057,.05,cutRail);
        const post=t=>b.beam(at(t,0),at(t,.744),.058,.061,cutRail);
        post(start);
        if((end-start)*s.len>2)post((start+end)*.5);
        if(depthB<=.38)post(end);
      }
    }
  }
  if(dark){
    b.face(point(a,-a.half,ceiling),point(c,-c.half,ceiling),point(c,c.half,ceiling),point(a,a.half,ceiling),
      caires?0x77716a:0x5f6366,S.boardConcrete,[0,0,0,1.2,2,1.2,2,0]);
    if(detail){
      // The Caires lanes share a shell, so retain only the outer light rail
      // on each route instead of duplicating a pair of rows per direction.
      const rows=walk?[0]:route.sharedBore?[-route.divider]:[-1,1];
      for(let k of rows){
        const x=(a.half-.635)*k,X=(c.half-.635)*k;
        b.beam(point(a,x,ceiling-.16),point(c,X,ceiling-.16),.097,.094,0x22272b);
        const start=along(s,.07),end=along(s,.734);
        b.beam(point(start,(start.half-.635)*k,ceiling-.233),point(end,(end.half-.635)*k,ceiling-.233),.118,.127,0xfff9d5,S.lamp);
      }
      if(!walk&&Math.floor(a.s/41)!==Math.floor(c.s/41)){
        b.in(a.x,a.h,a.z,s.dir,()=>{
          for(let k of [-1,1]){
            b.box(k*.326,ceiling-.389,0,.347,.56,1.435,0x454954);
            b.box(k*.326,ceiling-.368,.747,.216,.041,.045,0x9c9b95);
          }
        });
      }
    }
    for(const end of [false,true]){
      if(end?!s.exit:!s.entry)continue;
      if(route.sharedBore&&route.osm!==235607452)continue;
      let p=end?c:a;
      if(route.sharedBore){
        p=sharedPortal(w,route,p,end);
        if(!p)continue;
      }
      const dir=p.angle+(end?Math.PI:0);
      const inner=route.divider*(end?-1:1);
      const span=k=>route.sharedBore ? .308 : k===inner ? .086 : .308;
      b.in(p.x,p.h,p.z,dir,()=>{
        const h=p.roof-p.h-ceiling;
        const N=6,uL=-(p.half+span(-1)),uR=p.half+span(1),dz=.2705;
        const frameCol=via?0x343b3f:0xb9b5ac;
        const u=[],top=[],paved=[];
        for(let i=0;i<=N;i++){
          u[i]=mix(uL,uR,i/N);
          const [fx,,fz]=b.xyz(u[i],0,0);
          const [rx,,rz]=b.xyz(u[i],0,-.35);
          const [bx,,bz]=b.xyz(u[i],0,-.75);
          const g=Math.max(w.height(fx,fz),w.height(rx,rz))-p.h;
          paved[i]=w.paving.typeAt(rx,rz)>=0||w.paving.typeAt(bx,bz)>=0;
          top[i]=Math.max(ceiling+h,paved[i]?g-.015:g+(walk||route.station?.02:.074));
        }
        for(let i=0;i<N;i++){
          const u0=u[i],u1=u[i+1],t0=top[i],t1=top[i+1];
          const s0=(u0-uL)*.5,s1=(u1-uL)*.5,h0=(t0-ceiling)*.5,h1=(t1-ceiling)*.5;
          b.face([u0,ceiling,dz],[u1,ceiling,dz],[u1,t1,dz],[u0,t0,dz],frameCol,S.boardConcrete,[s0,0,s1,0,s1,h1,s0,h0]);
          b.face([u1,ceiling,-dz],[u0,ceiling,-dz],[u0,t0,-dz],[u1,t1,-dz],frameCol,S.boardConcrete,[s1,0,s0,0,s0,h0,s1,h1]);
          b.face([u0,t0,dz],[u1,t1,dz],[u1,t1,-dz],[u0,t0,-dz],frameCol,S.boardConcrete,[s0,0,s1,0,s1,.27,s0,.27]);
          b.face([u0,ceiling,-dz],[u1,ceiling,-dz],[u1,ceiling,dz],[u0,ceiling,dz],frameCol,S.boardConcrete,[s0,0,s1,0,s1,.27,s0,.27]);
          if(i===0)b.face([u0,ceiling,-dz],[u0,ceiling,dz],[u0,t0,dz],[u0,t0,-dz],frameCol,S.boardConcrete,[0,0,.27,0,.27,h0,0,h0]);
          if(i===N-1)b.face([u1,ceiling,dz],[u1,ceiling,-dz],[u1,t1,-dz],[u1,t1,dz],frameCol,S.boardConcrete,[0,0,.27,0,.27,h1,0,h1]);
        }
        if(!walk&&!route.station&&!paved.some(Boolean)){
          for(let i=0;i<N;i++){
            b.beam([u[i],top[i],0],[u[i+1],top[i+1],0],via?.26:.22,via?.62:.56,via?frameCol:concrete);
            if(!via){
              b.beam([u[i],top[i]+.39,0],[u[i+1],top[i+1]+.39,0],.058,.064,cutRail);
              b.beam([u[i],top[i]+.74,0],[u[i+1],top[i+1]+.74,0],.058,.064,cutRail);
            }
          }
          if(!via)for(let i=0;i<=N;i+=2)b.beam([u[i],top[i],0],[u[i],top[i]+.744,0],.058,.061,cutRail);
        }
        for(let k of [-1,1]){
          if(route.sharedBore&&k===inner)continue;
          b.box(k*(p.half+span(k)*.5),ceiling*.5,0,span(k),ceiling,.61,frameCol,S.boardConcrete);
          if(!walk&&!santos&&!caires){
            b.box(k*(p.half-.059),.939,.32,.153,1.79,.138,0xffd052);
            for(let j=0;j<4;j++)b.box(k*(p.half-.057),.175+j*.465,.397,.169,.217,.04,0x333333);
          }
        }
        if(santos){
          const y=ceiling+Math.min(h*.5,h-.52);
          b.box(0,y,.287,6.17,1.029,.073,0xf5f2ea);
          for(const k of [-1,1]){
            circle(b,1.911*k,y,.331,.424,0xb92222,28);
            circle(b,1.911*k,y,.336,.335,0xfffcf4,28);
            words(b,1.911*k,y,.342,.533,.391,'50',0x1d2730,1);
            const x=.974*k;
            b.panel(x,y,.329,.082,.658,0x263542);
            for(const l of [-1,1])b.beam([x,y-.328*k,.34],[x+.207*l,y-.086*k,.34],.071,.058,0x263542);
          }
        }else if(caires){
          const barH=Math.min(.92,Math.max(.58,h*.32));
          cairesFascia(b,(p.half+.15)*1.82,ceiling+Math.max(barH*.5,h-barH*.5-.16),.31,barH);
        }else if(!walk&&!via&&route.road.name==='Circular Norte de Braga'){
          // The twin Circular Norte bores carry their road name above the
          // mouth. Other underpasses keep a plain concrete fascia.
          const y=ceiling+Math.min(.41,h-.37);
          b.box(0,y,.309,p.half*1.84,.721,.089,0x18272e);
          label(b,0,y,.36,p.half*1.73,.445,50);
        }
      });
    }
  }
}

export function crossingTile(w,materials,group,tx,tz,lod){
  const parts=w.infra.parts(tx,tz);
  if(!parts)return;
  const b=new Batch();
  if(lod<2&&tx===16&&tz===-4)for(const [x,z,r] of rodoviaShrubs){
    const y=w.height(x,z);
    clump(b,x,y+r*.62,z,r*1.25,r*.86,r,0x596c35,x,8,4);
    clump(b,x+.16,y+r,z-.08,r*.78,r*.67,r*.76,0x7b8748,x+2);
  }
  for(let s of parts){
    const detail=lod<2;
    if(s.surfaceApproach){
      // Street paving carries the flat approach up to the retaining walls.
      strip(b,s.a,s.b,-s.a.half,-s.b.half,.024,.15,line);
      continue;
    }
    if(s.route.liberdadeDeck){
      liberdadeBridge(b,w,s,detail);
      continue;
    }
    bed(b,w,s,detail);
    if(s.route.road.meta?.[2]==='park')rustic(b,s);
    else if(AREAL_TUNNEL_ROUTES.has(s.route.osm))arealCrossing(b,w,s,detail);
    else if(s.route.tunnel)tunnel(b,w,s,detail);
    else bridge(b,w,s,detail);
  }
  if(b.tex.length){
    const m=b.mesh(materials.main,lod<2,lod<2);
    m.name='Crossings · '+tx+' '+tz;
    group.add(m);
  }
}
