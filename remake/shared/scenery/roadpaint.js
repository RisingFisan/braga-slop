import {clamp,mix,dist2,angDif} from '../core/math.js';
import {ASPHALT,SETTS,CONCRETE,CHANNEL,KERB,PAVEMENT,BIKE,tableHeight} from '../world/paving.js';
import {S} from '../render/surfaces.js';
const white=0xeae6d9,bright=0xf8f5eb,iron=0x343d3d;
const major=k=>k===ASPHALT||k===CHANNEL||k===SETTS||k===CONCRETE;
const signals=new WeakMap(),traces=new WeakMap();
const contained=(t,x,z)=>x>=t.x&&x<t.x+96&&z>=t.z&&z<t.z+96;
const worldUV=(a,b,c,d)=>[a[0]/3.2,a[2]/3.2,b[0]/3.2,b[2]/3.2,c[0]/3.2,c[2]/3.2,d[0]/3.2,d[2]/3.2];
const worldTriUV=(a,b,c)=>[a[0]/3.2,a[2]/3.2,b[0]/3.2,b[2]/3.2,c[0]/3.2,c[2]/3.2];

export function trace(r){
  let line=traces.get(r);if(line)return line;
  const pts=[];
  let length=0;
  for(let i=0;i<r.p.length;i+=2){
    let x=r.p[i],z=r.p[i+1],a=pts.at(-1);
    if(a){
      let len=Math.hypot(x-a.x,z-a.z);if(len<.042)continue;
      a.len=len;a.dir=Math.atan2(x-a.x,a.z-z);
      length+=len;
    }
    pts.push({x,z,s:length});
  }
  for(let i=0;i<pts.length;i++){
    const p=pts[i],a=pts[i-1]?.dir??p.dir,b=p.dir??a;
    const d=angDif(a,b),dir=a+d*.5,k=1/Math.max(.746,Math.cos(d*.5));
    p.rx=Math.cos(dir)*k;p.rz=Math.sin(dir)*k;
  }
  const ends=pts.at(-1);
  line={pts,length,ends};traces.set(r,line);return line;
}
function interpolate(p,q,f,u){
  return [mix(p.x,q.x,f)+u*mix(p.rx,q.rx,f),mix(p.z,q.z,f)+u*mix(p.rz,q.rz,f)];
}
export function roadPoint(r,d){
  const {pts}=trace(r);
  for(let j=1;j<pts.length;j++){
    const a=pts[j-1],b=pts[j];
    if(d>b.s&&j<pts.length-1)continue;
    return {x:mix(a.x,b.x,(d-a.s)/a.len),z:mix(a.z,b.z,(d-a.s)/a.len),dir:a.dir};
  }
}
function project(t,x,z,off=.019,type=ASPHALT){
  if(contained(t,x,z))return [x,t.top(x,z,type)+off,z];
  return [x,t.w.height(x,z)+(type===BIKE?.081:type===SETTS?.057:.049)+off,z];
}
const roadAt=(tile,x,z)=>tile.paving.typeAt(x,z,contained(tile,x,z)?tile.cell:undefined);
// The surveyed zebras include forks where the road changes its lane
// count. End paint at the edge of the crossing even when the approach
// belongs to a different way. Strips are short enough to touch only one.
export function zebraGap(ramps,x,z,X,Z,width){
  for(const q of ramps){
    const dx=x-q.x,dz=z-q.z;
    if(Math.abs(dx)>q.half+7||Math.abs(dz)>q.half+7)continue;
    const c=q.rx,s=q.rz,margin=.152+width*.5;
    let lo=0,hi=1;
    for(const [u,v,h] of [[dx*c+dz*s,(X-x)*c+(Z-z)*s,q.half+margin],
                           [dz*c-dx*s,(Z-z)*c-(X-x)*s,(q.length??3.016)*.5+margin]]){
      if(Math.abs(v)<1e-8){
        if(Math.abs(u)>h)hi=0;
        continue;
      }
      const a=(-h-u)/v,b=(h-u)/v;
      lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
    }
    if(hi>lo)return [lo,hi];
  }
}
function strip(tile,r,p,q,u,width,s,e,col,layer) {
  const x=mix(p.x,q.x,(s+e)*.5),z=mix(p.z,q.z,(s+e)*.5);
  if(!contained(tile,x,z))return;
  const [X,Z]=interpolate(p,q,(s+e)*.5,u);
  if(tile.w.infra.openCut(X,Z))return;
  const k=roadAt(tile,X,Z);
  if(layer===BIKE?k!==BIKE:!major(k))return;
  const point=(v,w)=>project(tile,...interpolate(p,q,v,w),.017,layer);
  const a=u-width/2,b=u+width/2;
  const paint=(lo,hi)=>{
    const A=point(lo,a),B=point(lo,b),C=point(hi,b),D=point(hi,a);
    tile.main.face(A,B,C,D,col,S.asphalt,worldUV(A,B,C,D));
  };
  const gap=tile.cell?.surveyed&&layer===ASPHALT&&
    zebraGap(tile.cell.surveyed,...interpolate(p,q,s,u),...interpolate(p,q,e,u),width);
  if(!gap)paint(s,e);
  else{
    if(gap[0]>.006)paint(s,mix(s,e,gap[0]));
    if(gap[1]<.994)paint(mix(s,e,gap[1]),e);
  }
}
function stripe(tile,r,p,q,u,width,lit,gap,layer=ASPHALT,colour=white) {
  const rep=lit+gap;
  const rmin=tile.x-6,rmax=tile.x+102,rbase=tile.z-6,rtop=tile.z+102;
  const dx=(q.x-p.x)/p.len,dz=(q.z-p.z)/p.len;
  // Clip before sampling. Some through roads run for hundreds of metres
  // between vertices, and only the part near this cell should be tessellated.
  let start=0,end=p.len;
  for(const [x,d,low,hi] of [[p.x,dx,rmin,rmax],[p.z,dz,rbase,rtop]]){
    if(Math.abs(d)<1e-6)continue;
    start=Math.max(start,((d>0?low:hi)-x)/d);
    end=Math.min(end,((d>0?hi:low)-x)/d);
  }
  if(end<=start)return;
  // Always use the same phase on both sides of a streaming boundary.
  let j=Math.floor((p.s+start)/rep);
  const n=tile.lod===2?Math.ceil(lit/3.64):Math.ceil(lit/1.49);
  while(j*rep-p.s<end){
    let s=j*rep-p.s;
    for(let i=0;i<n;i++){
      const a=Math.max(0,s+i*lit/n),b=Math.min(p.len,s+(i+1)*lit/n);
      if(b>a+.021)strip(tile,r,p,q,u,width,a/p.len,b/p.len,colour,layer);
    }
    j++;
  }
}
function stencil(tile,x,z,dir,dy=.024,type=ASPHALT,tex=S.asphalt) {
  const cos=Math.cos(dir),sin=Math.sin(dir);
  const pos=(u,v)=>project(tile,x+u*cos+v*sin,z+u*sin-v*cos,dy,type);
  const face=(a,b,c,d,col)=>tile.main.face(a,b,c,d,col,tex,tex?worldUV(a,b,c,d):undefined);
  const rect=(u,v,w,d,c=white)=>{
    const n=Math.max(1,Math.ceil(d/1.24));
    for(let i=0;i<n;i++){
      const a=v+(i/n-.5)*d,b=v+((i+1)/n-.5)*d;
      face(pos(u-w/2,a),pos(u+w/2,a),pos(u+w/2,b),pos(u-w/2,b),c);
    }
  };
  const path=(a,b,w=.112,c=white)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],t=w*.5/Math.hypot(dx,dz);
    const u=-dz*t,v=dx*t;
    face(pos(a[0]+u,a[1]+v),pos(a[0]-u,a[1]-v),pos(b[0]-u,b[1]-v),pos(b[0]+u,b[1]+v),c);
  };
  return {rect,path,pos,tri:(a,b,c,color=white)=>{
    const A=pos(...a),B=pos(...b),C=pos(...c);
    tile.main.tri(A,B,C,color,tex,tex?worldTriUV(A,B,C):undefined);
  }};
}
function arrows(tile,r,d,reverse,lanes,turns){
  const pt=roadPoint(r,d);
  if(!pt||!contained(tile,pt.x,pt.z))return;
  const dir=pt.dir+(reverse?Math.PI:0);
  const count=r.lanes,breadth=(r.width-.236)/count;
  const dirs=turns?turns.split('|'):[];
  for(let i=0;i<lanes;i++){
    const off=(count*.5-lanes+.5+i)*breadth;
    const x=pt.x+off*Math.cos(dir),z=pt.z+off*Math.sin(dir);
    if(!major(roadAt(tile,x,z))||tile.w.infra.openCut(x,z))continue;
    if(tile.cell.ramps.some(c=>dist2(x,z,c.x,c.z)<(c.half+2.63)**2))continue;
    const {rect,tri,path}=stencil(tile,x,z,dir);
    const options=dirs[i]||'through';
    if(options==='none')continue;
    const straight=options.includes('through');
    rect(0,-.988,.216,1.995);
    if(straight){
      rect(0,.388,.216,.871);
      tri([-.528,.746],[0,2.073],[.528,.746]);
    }
    for(let s of [-1,1]){
      const aim=s<0?'left':'right';
      if(!options.includes(aim))continue;
      const full=options.includes('slight_')||options.includes('merge_');
      if(full){
        path([0,-.161],[s*.574,1.133],.2);
        tri([s*.149,1.068],[s*1.092,2.036],[s*.859,.731]);
      }else{
        path([0,-.073],[s*.379,.275],.19);
        tri([s*.315,.709],[s*1.214,.272],[s*.315,-.167]);
      }
    }
  }
}
export function parallelLines(tile,r,pattern){
  const {pts}=trace(r);
  for(let i=1;i<pts.length;i++){
    const p=pts[i-1],q=pts[i];
    if(Math.max(p.x,q.x)<tile.x-10||Math.min(p.x,q.x)>tile.x+106||Math.max(p.z,q.z)<tile.z-10||Math.min(p.z,q.z)>tile.z+106)continue;
    for(const [u,w,on=4.37,off=0,c=white] of pattern)stripe(tile,r,p,q,u,w,on,off,ASPHALT,c);
  }
}
export {stencil,divider,arrows};
function divider(t,r) {
  const bike=r.kind===7,ring=r.flags&8,ow=r.flags&1;
  if(r.kind>3&&!bike&&!r.track||r.flags&6&&!r.underDeck||r.style===2)return;
  const {pts,length}=trace(r);
  if(length<.32)return;
  const side=r.kind===0||r.width>=6.3&&r.kind<=2&&!(r.info&2);
  const marked=!(r.info&2)&&(r.style===0||r.info&1)&&!r.track;
  const col=r.kind<=1?white:0xd9d4c7;
  for(let i=1;i<pts.length;i++){
    const p=pts[i-1],q=pts[i];
    if(Math.max(p.x,q.x)<t.x-10||Math.min(p.x,q.x)>t.x+106||Math.max(p.z,q.z)<t.z-10||Math.min(p.z,q.z)>t.z+106)continue;
    if(bike){
      if(r.width>=1.92)stripe(t,r,p,q,0,.063,.982,1.395,BIKE,bright);
      if(t.lod<2)for(let k of [-1,1])stripe(t,r,p,q,k*(r.width*.5-.132),.056,4,0,BIKE,white);
      continue;
    }
    if(side&&marked&&!ring&&r.kind<=2&&!(r.info&8&&r.width<4)){
      for(let k of [-1,1])stripe(t,r,p,q,k*(r.width*.5-.253),r.kind===0?.146:.102,4.36,0,ASPHALT,col);
    }
    if(marked&&r.lanes>1){
      for(let j=1;j<r.lanes;j++){
        const x=(j/r.lanes-.5)*(r.width-.226);
        const middle=!ow&&r.lanes-r.forward===j;
        const solid=middle&&r.lanes>2;
        if(solid){
          for(const d of [-.11,.11])stripe(t,r,p,q,x+d,.102,4.65,0,ASPHALT,col);
          continue;
        }
        const on=ring?1.264:r.kind===0?4.607:r.kind===3?1.999:2.982;
        const off=ring?2.206:r.kind===0?6.334:r.kind===3?4.231:4.495;
        stripe(t,r,p,q,x,middle?.139:.123,on,off,ASPHALT,col);
      }
    }
    if(r.track)for(let s of [-1,1])stripe(t,r,p,q,s*(r.width*.5-.168),.115,3.319,0);
  }
  if(t.lod>=2||ring||r.track||!marked||bike)return;
  if(r.turns&&length>7.144)arrows(t,r,length-Math.min(14.2,length*.492),false,r.forward,r.turns);
  if(r.backTurns&&length>7.144)arrows(t,r,Math.min(14.2,length*.492),true,r.lanes-r.forward,r.backTurns);
  if(ow&&r.kind===1&&!r.turns&&r.lanes>1&&length>82.1)arrows(t,r,length*.645,false,r.forward,'');
}
function chequeredTable(t,q){
  // Lay the squares along the road, with the two break lines of the
  // raised deck at row boundaries. Keep the stone texture continuous.
  const end=q.length/2,flat=end-q.ramp;
  const point=(u,v)=>{
    const x=q.x+q.rx*u+q.rz*v,z=q.z+q.rz*u-q.rx*v;
    return [x,t.y(x,z)+tableHeight(q,v)+.012,z];
  };
  const cols=Math.round(q.half*2/.55),rows=Math.round(flat*2/.5);
  const edge=i=>i<0?-end:i>rows?end:flat*(2*i/rows-1);
  for(let i=-1;i<=rows;i++){
    const v=edge(i),V=edge(i+1);
    for(let j=0;j<cols;j++){
      const u=q.half*(2*j/cols-1),U=q.half*(2*(j+1)/cols-1);
      t.main.face(point(u,v),point(U,v),point(U,V),point(u,V),
        (i+j)%2?0x777674:0xeee6ce,S.graniteFloor,[u,v,U,v,U,V,u,V].map(n=>n/1.6));
    }
  }
}
function crossing(t,q){
  const {x,z,dir,half,road:r,length=3.016}=q;
  if(!contained(t,x,z)||t.w.infra.openCut(x,z)||!major(roadAt(t,x,z)))return;
  if(q.ramp)return chequeredTable(t,q);
  if(q.bike){
    // A cycle crossing is bounded by two broken rows of square markings,
    // alongside the zebra, even when both share one kerb ramp.
    const a=q.bike.dir,span=half/Math.max(.65,Math.abs(Math.sin(a-dir)));
    const n=Math.max(2,Math.round(span*2/.789)),w=clamp(q.bike.road.width,1.66,2.77);
    const edge=stencil(t,x,z,a,.036);
    for(let i=0;i<n;i++){
      const v=((i+.5)/n*2-1)*span;
      for(let u of [-1,1])edge.rect(u*(w*.5-.146),v,.274,span*.953/n,bright);
    }
    return;
  }
  const {rect}=stencil(t,x,z,dir,.031,r.style===1?SETTS:ASPHALT);
  const count=Math.max(3,Math.floor((half*2-.156)/.869));
  const span=(half*2-.117)/count;
  for(let i=0;i<count;i++)rect((i+.5-count/2)*span,0,span*.551,length,bright);
  if(t.lod>0)return;
  const cs=Math.cos(dir),sn=Math.sin(dir);
  for(let sign of [-1,1]){
    const f=half+.726,u=x+q.rx*f*sign,v=z+q.rz*f*sign;
    const okPad=(du,dv)=>{
      const px=u+du*cs+dv*sn,pz=v+du*sn-dv*cs;
      if(t.w.infra.openCut(px,pz))return false;
      const k=roadAt(t,px,pz);
      return k===KERB||k===PAVEMENT;
    };
    const M=Math.max(8,Math.round(length/.15)),spanV=(length-.03)*.5;
    let bestLo=0,bestHi=0,curLo=null,prev=0;
    for(let m=0;m<=M;m++){
      const dv=-spanV+2*spanV*(m/M);
      if(okPad(-.41,dv)&&okPad(0,dv)&&okPad(.41,dv)){
        if(curLo===null)curLo=dv;
        prev=dv;
        if(m===M&&prev-curLo>bestHi-bestLo){bestLo=curLo;bestHi=prev}
      }else if(curLo!==null){
        if(prev-curLo>bestHi-bestLo){bestLo=curLo;bestHi=prev}
        curLo=null;
      }
    }
    const padLen=bestHi-bestLo;
    if(padLen<.65)continue;
    const vMid=(bestLo+bestHi)*.5;
    // Raised tactile rows on both lowered landings.
    stencil(t,u,v,dir,.009,PAVEMENT,0).rect(0,vMid,.81,padLen,0x6f685c);
    const hatch=stencil(t,u,v,dir,.013,PAVEMENT,0);
    const rows=Math.floor((padLen-.26)/.436);
    hatch.rect(0,vMid,.739,Math.max(.4,padLen-.08),0xd8c28a);
    for(let i=-rows;i<=rows;i++)for(let j of [-.22,0,.22]){
      const [a,b,c]=hatch.pos(j,vMid+i*.218);
      t.main.cyl(a,b+.012,c,.035,.043,.027,0xe7d39c,6);
    }
  }
}


function column(tile,c){
  if(!contained(tile,c.x,c.z))return;
  const {x,z,dir,half,phase}=c;
  const b=tile.main;
  const width=half*2;
  // The mapped ways converge before the Rio Este bridge. Use the actual
  // outer lane edge here, rather than a constant offset from the median.
  const deck=tile.w.infra.routes[c.road.passage]?.liberdadeDeck;
  const pole=(deck?tile.w.infra.pick(x,z,c.road.passage)?.width??half:half)+.521;
  const h=tile.w.floor(x+Math.cos(dir)*pole,z+Math.sin(dir)*pole,deck?c.road.passage:null);
  if(!deck)stencil(tile,x,z,dir,.019).rect(c.center,.075,c.span-.329,.308);
  b.in(x,h,z,dir,()=>{
    b.prop?.('trafficSignal',pole,0,0);
    b.cyl(pole,2.93,0,.065,.114,6.047,0x646e6d,8);
    b.cyl(pole,.355,0,.16,.177,.837,0x384343,8);
    b.beam([pole,5.878,0],[c.center-.294,6.512,0],.115,.165,0x7b8583);
    b.beam([pole,5.574,0],[c.center+.641,6.333,0],.103,.102,0x7b8583);
    function head(u,y,scale) {
      b.box(u,y,.122,.556*scale,1.525*scale,.413*scale,0x202728);
      b.box(u,y,.076,.736*scale,1.667*scale,.092,0x3e4947);
      for(let j=0;j<3;j++){
        const Y=y+(.469-j*.469)*scale;
        b.box(u,Y+.193*scale,.375*scale,.414*scale,.066,.381*scale,iron);
        const point=(a)=>[u+Math.sin(a)*.169*scale,Y+Math.cos(a)*.169*scale,.135+.211*scale];
        for(let k=0;k<12;k++)b.tri([u,Y,.135+.211*scale],point(k*Math.PI/6),point((k+1)*Math.PI/6),[0xff3322,0xffbd20,0x38ff76][j],54+phase*3+j);
      }
    }
    head(c.center,5.659,1.033);
    head(pole,3.015,.817);
    b.box(pole,2.068,.121,.323,.302,.277,0x354040);
    b.box(pole,2.079,.282,.113,.155,.095,0xf5c03a);
    if(width>8.38)b.box(pole,4.52,.194,.269,.585,.054,0xf7efdf);
  });
}
export function streetSignals(w){
  if(signals.has(w))return signals.get(w);
  const result=[];
  for(const list of w.points.cells.values())for(const p of list){
    if(p.kind!==5)continue;
    const q=w.nearestRoad(p.x,p.z,{limit:8,maxKind:3});
    if(!q||w.infra.openCut(q.x,q.z))continue;
    const r=q.road,road=q.segment,half=r.width*.5;
    let dir=road.dir;
    // Traffic signals are usually tagged on a lane centre line. The post
    // belongs on the outer pavement, cantilevered over the approach.
    if(!(r.flags&1)){
      const edges=road.b.edges.filter(e=>e.road.kind<4);
      if(edges.length<3&&dist2(road.a.x,road.a.z,q.x,q.z)<.56)dir+=Math.PI;
    }
    const sign=Math.cos(dir-road.dir)<0?-1:1;
    const lanes=r.lanes===1?1:sign<0?r.lanes-r.forward:r.forward;
    const span=r.stopSpan??r.width*clamp(lanes,1,r.lanes)/r.lanes;
    const phase=Math.abs(Math.sin(dir+.219))>.707?1:0;
    const x=q.x,z=q.z;
    if(result.some(o=>dist2(o.x,o.z,x,z)<3.125**2&&o.phase===phase))continue;
    result.push({x,z,dir,sin:Math.sin(dir),cos:Math.cos(dir),half,phase,center:half-span*.5,span,road:r});
  }
  signals.set(w,result);return result;
}
export function signalState(s,t){
  const cycle=(t+10*s.phase)%20;
  return cycle<7.869?2:cycle<9.175?1:0;
}
function utility(tile,r){
  const B=tile.main;
  if(r.kind<1||r.kind>3||r.flags&14||r.info&8||tile.lod!==0||r.style===2)return;
  const {length}=trace(r);
  const okCover=(X,Z)=>roadAt(tile,X,Z)===PAVEMENT&&!tile.w.infra.openCut(X,Z);
  for(let d=11.77;d<length;d+=38.217){
    const p=roadPoint(r,d);
    if(p&&contained(tile,p.x,p.z)){
      const sign=Math.floor(d/38)%2?1:-1;
      const offset=Math.min(.655,r.width*.21)*sign;
      const x=p.x+Math.cos(p.dir)*offset,z=p.z+Math.sin(p.dir)*offset;
      const k=roadAt(tile,x,z);
      if(major(k)&&!tile.w.infra.openCut(x,z)&&!tile.cell.ramps.some(q=>dist2(x,z,q.x,q.z)<14)){
        const y=tile.top(x,z,k);
        B.cyl(x,y+.008,z,.425,.432,.016,0x8e8b84,16,S.granite);
        B.cyl(x,y+.018,z,.345,.356,.018,0x343b3c,15);
        B.cyl(x,y+.027,z,.295,.297,.010,0x5e6265,15);
        for(let i=-2;i<=2;i++){
          const len=.42-(i*i)*.024;
          B.box(x,y+.033,z+i*.08,len,.008,.02,0x434a4b);
          B.box(x+i*.08,y+.033,z,.02,.008,len,0x434a4b);
        }
      }
      for(let s of [-1,1]){
        const u=(r.width*.5-.135)*s;
        const X=p.x+Math.cos(p.dir)*u,Z=p.z+Math.sin(p.dir)*u;
        const gk=roadAt(tile,X,Z);
        if(!major(gk)||tile.w.infra.openCut(X,Z))continue;
        const m=stencil(tile,X,Z,p.dir,.014,gk,0);
        m.rect(0,0,.30,.54,0x2f3436);
        m.rect(s*.12,0,.055,.48,0x191d1f);
        stencil(tile,X,Z,p.dir,.019,gk,0).rect(-s*.01,0,.24,.46,0x242829);
        const g=stencil(tile,X,Z,p.dir,.023,gk,0);
        for(let i=-3;i<=3;i++)g.rect(-s*.01,i*.064,.22,.022,0x6a6e6c);
      }
    }
    const d2=d+19.1;
    if(d2>=length)continue;
    const p2=roadPoint(r,d2);
    if(!p2||!contained(tile,p2.x,p2.z))continue;
    for(const s of [-1,1]){
      const parkOff=tile.w.streetParking?.offset(p2.x,p2.z,p2.dir,s,r.width*.5)||0;
      const u=(r.width*.5+parkOff+.68)*s;
      const X=p2.x+Math.cos(p2.dir)*u,Z=p2.z+Math.sin(p2.dir)*u;
      if(!contained(tile,X,Z)||tile.w.blocked(X,Z,.42))continue;
      if(tile.cell.ramps.some(q=>dist2(X,Z,q.x,q.z)<(q.half+2.5)**2))continue;
      if(tile.w.furniture?.query(X,Z,.95).some(f=>f.kind==='tree'||f.kind==='bus'))continue;
      if(tile.w.points.query(X,Z,.95).some(pt=>pt.kind<=2))continue;
      const base=stencil(tile,X,Z,p2.dir,.006,PAVEMENT,0);
      if(!okCover(X,Z))continue;
      let clear=true;
      for(const cx of [-.26,.26])for(const cz of [-.26,.26]){
        const [px,,pz]=base.pos(cx,cz);
        if(!okCover(px,pz)){clear=false;break}
      }
      if(!clear)continue;
      base.rect(0,0,.46,.46,0x424546);
      stencil(tile,X,Z,p2.dir,.008,PAVEMENT,0).rect(0,0,.42,.42,0x686d6e);
      const lid=stencil(tile,X,Z,p2.dir,.010,PAVEMENT,0);
      lid.rect(0,0,.36,.36,0x7c8182);
      const rib=stencil(tile,X,Z,p2.dir,.012,PAVEMENT,0);
      rib.rect(0,0,.34,.025,0x525658);
      rib.rect(0,0,.025,.34,0x525658);
    }
  }
}

function signMarkings(tile){
  if(tile.lod>=2||!tile.w.streetSigns)return;
  const sig=streetSignals(tile.w);
  const seen=[];
  const okRoad=([X,,Z])=>{
    const k=roadAt(tile,X,Z);
    return (k===ASPHALT||k===CHANNEL)&&!tile.w.infra.openCut(X,Z);
  };
  for(const pt of tile.w.streetSigns.query(tile.cx,tile.cz,TILE_RADIUS)){
    if(pt.kind!=='stop'&&pt.kind!=='give_way')continue;
    const q=tile.w.nearestRoad(pt.x,pt.z,{limit:5,maxKind:4});
    if(!q||q.road.laneMarkings||q.road.style!==0||(q.road.info&2)||(q.road.flags&6))continue;
    if(!contained(tile,q.x,q.z)||tile.w.infra.openCut(q.x,q.z))continue;
    if(tile.cell.ramps.some(c=>dist2(q.x,q.z,c.x,c.z)<(c.half+2.6)**2))continue;
    if(sig.some(s=>dist2(s.x,s.z,q.x,q.z)<3.5**2))continue;
    if(seen.some(o=>dist2(o.x,o.z,q.x,q.z)<1.5**2))continue;
    seen.push(q);
    const r=q.road;
    const a=q.segment.dir+((pt.dir==='backward'||!pt.dir&&!(r.flags&1)&&q.t<.5)?Math.PI:0);
    const sign=Math.cos(a-q.segment.dir)<0?-1:1;
    const lanes=r.lanes===1?1:sign<0?r.lanes-r.forward:r.forward;
    const span=r.width*clamp(lanes,1,r.lanes)/r.lanes;
    const center=r.width*.5-span*.5;
    if(span<.8)continue;
    const m=stencil(tile,q.x,q.z,a,.021);
    if(!okRoad(m.pos(center,0))||!okRoad(m.pos(center-span*.5+.17,0))||!okRoad(m.pos(center+span*.5-.17,0)))continue;
    if(pt.kind==='stop'){
      m.rect(center,0,span-.34,.36,bright);
      continue;
    }
    const w=span-.30,n=Math.max(2,Math.round(w/.62));
    for(let i=0;i<n;i++)m.rect(center+((i+.5)/n-.5)*w,0,.32,.32,bright);
    const up=m.pos(center,-2.2);
    if(span>=2.2&&okRoad(up)&&okRoad(m.pos(center-.68,-.75))&&okRoad(m.pos(center+.68,-.75))&&
       !tile.cell.ramps.some(c=>dist2(up[0],up[2],c.x,c.z)<(c.half+1.8)**2)){
      m.path([center-.68,-.75],[center+.68,-.75],.135,bright);
      m.path([center-.68,-.75],[center,-2.35],.135,bright);
      m.path([center+.68,-.75],[center,-2.35],.135,bright);
    }
  }
}

function bicycle(tile,r) {
  if(r.kind!==7||tile.lod>=2||r.width<1.676||r.flags&6)return;
  const {length}=trace(r);
  for(let i=8.87;i<length;i+=34.59){
    const q=roadPoint(r,i);
    if(!q||!contained(tile,q.x,q.z)||roadAt(tile,q.x,q.z)!==BIKE)continue;
    const m=stencil(tile,q.x,q.z,q.dir,.027,BIKE);
    for(let s of [-1,1]){
      const pt=a=>[s*.411+Math.sin(a)*.247,Math.cos(a)*.247];
      for(let j=0;j<14;j++)m.path(pt(j*Math.PI/7),pt((j+1)*Math.PI/7),.059);
      m.path([s*.413,0],[0,0],.062);
    }
    m.path([.411,0],[.276,.612],.062);m.path([.147,.604],[.327,.609],.052);
    m.path([0,0],[-.194,.548],.061);m.path([-.312,.541],[-.078,.541],.058);
    m.path([-.412,0],[-.146,.372],.06);m.path([-.146,.372],[.31,.391],.061);
    m.path([.31,.391],[0,0],.064);
  }
}
// Norton de Matos is the one surveyed avenue with a designated bus lane
// (OSM bus:lanes=yes|yes|designated). The source tuple does not retain that
// tag, so identify the named carriageway and mark its outer lane.
function busLane(tile,r){
  if(r.name!=='Avenida General Norton de Matos'||r.lanes<3||!(r.flags&1)||r.info&2)return;
  const {length}=trace(r);
  if(length<24)return;
  const lane=r.width/r.lanes,edge=r.width*.5-lane;
  parallelLines(tile,r,[[edge,.13,1000,0]]);
  if(tile.lod>=2)return;
  for(let d=8;d<length-4;d+=23){
    const p=roadPoint(r,d),u=r.width*.5-lane*.5;
    const x=p.x+Math.cos(p.dir)*u,z=p.z+Math.sin(p.dir)*u;
    if(!contained(tile,x,z)||roadAt(tile,x,z)!==ASPHALT)continue;
    const m=stencil(tile,x,z,p.dir,.028);
    const bar=(a,b,w,h)=>m.rect(a,b,w,h,0xf3f0e5);
    // B
    bar(-.48,-.12,.11,.72);bar(-.42,.18,.27,.1);bar(-.42,.04,.27,.1);bar(-.42,-.3,.27,.1);
    bar(-.19,.24,.1,.18);bar(-.19,-.06,.1,.17);
    // U
    bar(.04,-.12,.1,.72);bar(.34,-.12,.1,.72);bar(.14,-.39,.21,.11);
    // S
    bar(.55,.28,.32,.1);bar(.55,.06,.32,.1);bar(.55,-.3,.32,.1);
    bar(.77,.17,.1,.19);bar(.55,-.19,.1,.18);
  }
}
export function markStreets(tile){
  const nearby=tile.w.segments.query(tile.cx,tile.cz,TILE_RADIUS);
  const unique=new Set(nearby.map(o=>o.road));
  for(let r of unique){
    if(r.laneMarkings)r.laneMarkings(tile,r);else divider(tile,r);
    busLane(tile,r);
    utility(tile,r);bicycle(tile,r);
  }
  for(const p of tile.cell.ramps)crossing(tile,p);
  signMarkings(tile);
  for(const q of streetSignals(tile.w))column(tile,q);
}
const TILE_RADIUS=59;

