// Distances below are measured along each OSM carriageway in metres. Only
// the upper surface is handled here. Underpasses and ramps have their own
// meshes and markings in crossings.js, and roadpaint.js supplies the zebras.
import {trace,parallelLines,stencil,divider} from '../../scenery/roadpaint.js';
import {ASPHALT,CHANNEL} from '../../world/paving.js';
import {mix,clamp} from '../../core/math.js';
import {reservation} from './imaculadaMedian.js';

const white=0xeeeadd,bright=0xf5f3e7;
const owns=(t,x,z)=>x>=t.x&&x<t.x+96&&z>=t.z&&z<t.z+96;
function eligible(t,x,z){
  const k=t.paving.typeAt(x,z,owns(t,x,z)?t.cell:undefined);
  return (k===ASPHALT||k===CHANNEL)&&!t.w.infra.openCut(x,z);
}

// First easting, and second easting for split links with a common node.
// start/end are unmarked lengths at junctions. Arrows are left to right,
// F ahead, L/R turns, M/N gentle forks, a dash for an unmarked lane.
const plans=[
  // Santos da Cunha merge, the two-way cut and the pair of surface slips.
  {x:-536.3,start:1.04,end:.47},
  {x:-532.4,inner:false,outer:false},
  {x:-530.9,inner:false,outer:false},
  {x:-524.9,deck:true},
  {x:-520.3,start:.32,marks:[[19.64,'F F']]},
  {x:-503.2,end:2.9,inset:.26,marks:[[11.71,'M F F']],solid:8.51},
  {x:-498.5,marks:[[15.93,'F FR']]},
  {x:-484.6,outer:false},
  {x:-475.7,start:1.1,innerEnd:18.478,marks:[[42.73,'F F FR']]},
  {x:-453.6,next:-490,deck:true},
  {x:-453.6,next:-400.5,deck:true,split:'emerge',marks:[[12.213,'F']]},
  {x:-437.1,start:.461,inset:.244,innerStart:38.214,outerStart:3.825,divideStart:5.514,marks:[[20.377,'F F']]},
  {x:-437.1,next:-453.6,deck:true,split:'enter'},
  {x:-416.3,deck:true,split:'converge'},
  {x:-411.5,deck:true,split:'west',marks:[[8.725,'F F F F']]},
  // ETMA and the former convent. Access through the right-hand lane by Lidl.
  {x:-400.5,median:true,outerGaps:[[218.1,245.418]],marks:[
    [203.87,'- - FR'],[215.417,'- - FR'],[252.442,'- - F'],[279.616,'- F F'],[321.397,'F F R'],
  ]},
  {x:-83,median:true,end:8.223},
  {x:-69.2,median:true,start:3.214,outerGaps:[[183.24,215.67]],marks:[
    [155.672,'- - FR'],[171.793,'- - FR'],[334.527,'F F F'],[363.42,'M F F'],
  ]},
  {x:-60.7,deck:true},
  {x:-51.1,deck:true},
  // Filling station, signed lanes and fork down to Av. João XXI.
  {x:-48.6,median:true,start:3.294,marks:[
    [226.177,'F F'],[246.179,'F F'],[267.11,'F F'],
  ]},
  {x:176,median:true,end:3.271,outerGaps:[[101.884,116.39],[122.52,159.234]],
    marks:[[17.347,'F F N'],[59.642,'F F N'],[207.016,'F F R']]},
  {x:210.7,median:true,start:3.598},
  {x:213,next:230.6,start:2.271,end:57.198,outerStart:18.94,split:'east',marks:[[28.928,'F']]},
  {x:213,next:230,start:2.271,innerStart:18.94,end:.881,marks:[[31.303,'F']]},
  {x:372.6,start:57.042,end:2.314,outerEnd:18.692,split:'return'},
  {x:383.5,start:.533,end:23.786,solid:8.094,marks:[[21.944,'L FR R']],box:true},
  {x:428.3,start:20.409,inset:.424,end:2.314,innerEnd:18.692,marks:[[27.591,'F']]},
];

export function avenueProfile(r,d,median=true){
  const {pts}=trace(r);
  let i=1;
  while(i<pts.length-1&&pts[i].s<d)i++;
  const a=pts[i-1],b=pts[i],f=(d-a.s)/a.len;
  const x=mix(a.x,b.x,f),z=mix(a.z,b.z,f),rx=mix(a.rx,b.rx,f),rz=mix(a.rz,b.rz,f);
  const outer=r.width*.5-.224;
  let inner=-outer;
  if(median){
    for(const guide of reservation)for(let k=1;k<guide.length;k++){
      const [u,v,w]=guide[k-1],[U,V,W]=guide[k];
      if(x<u-1.6||x>U+1.6)continue;
      const du=U-u,dv=V-v;
      const t=clamp(((x-u)*du+(z-v)*dv)/(du*du+dv*dv),0,1);
      const dx=u+t*du-x,dz=v+t*dv-z;
      const off=dx*rx+dz*rz;
      if(off>-.909||off< -6.772)continue;
      const edge=off+mix(w,W,t)*.5+.139;
      inner=Math.max(inner,Math.min(edge,-outer+1.191));
    }
  }
  return {x,z,rx,rz,inner,outer};
}

function subline(r,start,end,lane,median){
  // Offsets on a curve interpolate the adjacent normals used by trace().
  // Additional samples let paint ease around the varying median width.
  const path=[];
  const add=d=>{
    const f=avenueProfile(r,d,median),u=mix(f.inner,f.outer,lane);
    path.push(f.x+f.rx*u,f.z+f.rz*u);
  };
  add(start);
  let last=start;
  for(const p of trace(r).pts){
    if(p.s<=start||p.s>=end)continue;
    if(median)for(let s=last+4.516;s<p.s-.381;s+=4.516)add(s);
    add(p.s);last=p.s;
  }
  if(median)for(let s=last+4.516;s<end-.381;s+=4.516)add(s);
  add(end);
  return {p:path};
}

// Arrow stencils use the actual lane width. Suppress any whose stem or
// point would land in a crossing or outside the current asphalt.
function arrows(t,r,s,lanes,median){
  const f=avenueProfile(r,s,median);
  if(!owns(t,f.x,f.z))return;
  const a=Math.atan2(f.rz,f.rx),cs=Math.cos(a),sn=Math.sin(a);
  for(const [k,type] of lanes.split(' ').entries()){
    if(type==='-'||k>=r.lanes)continue;
    const u=mix(f.inner,f.outer,(k+.5)/r.lanes);
    const x=f.x+u*cs,z=f.z+u*sn;
    if(!eligible(t,x,z)||!eligible(t,x-2.147*sn,z+2.147*cs)||!eligible(t,x+1.938*sn,z-1.938*cs))continue;
    if(!eligible(t,x-.506*cs+.784*sn,z-.506*sn-.784*cs)||!eligible(t,x+.506*cs+.784*sn,z+.506*sn-.784*cs))continue;
    if(t.cell.ramps.some(q=>Math.hypot(x-q.x,z-q.z)<Math.min(5.17,q.half+2.261)))continue;
    const m=stencil(t,x,z,a,.027);
    m.rect(0,-.974,.198,2.218,bright);
    if(type.includes('F')){
      m.rect(0,.468,.198,.703,bright);
      m.tri([-.463,.758],[0,2.064],[.463,.758],bright);
    }
    for(const [letter,sign] of [['L',-1],['R',1],['M',-1],['N',1]]){
      if(!type.includes(letter))continue;
      if(letter==='M'||letter==='N'){
        m.path([0,-.141],[sign*.527,1.022],.202,bright);
        m.tri([sign*.114,.932],[sign*1.081,1.976],[sign*.799,.626],bright);
      }else{
        m.path([0,.015],[sign*.413,.469],.214,bright);
        m.tri([sign*.346,.916],[sign*1.24,.473],[sign*.346,.038],bright);
      }
    }
  }
}

function boxJunction(t){
  // Keep-clear hatching between the four cycle crossings.
  const x=431.35,z=454.7,a=2.713;
  if(!owns(t,x,z))return;
  const W=5.39,H=14.272,c=0xe8c65b;
  const m=stencil(t,x,z,a,.042);
  const mark=(x,z,X,Z,width=.124)=>{
    const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/1.126));
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n;
      const p=[mix(x,X,u),mix(z,Z,u)],q=[mix(x,X,v),mix(z,Z,v)];
      const [U,,V]=m.pos((p[0]+q[0])*.5,(p[1]+q[1])*.5);
      if(eligible(t,U,V))m.path(p,q,width,c);
    }
  };
  for(let sign of [-1,1]){
    mark(sign*W,-H,sign*W,H,.171);
    mark(-W,sign*H,W,sign*H,.171);
    for(let j=-3;j<=3;j++){
      const u=j*4.867,k=.4566;
      const z0=Math.max(-H,(-W-u)/k),z1=Math.min(H,(W-u)/k);
      if(z1-z0>.082)mark(sign*(u+k*z0),z0,sign*(u+k*z1),z1);
    }
  }
}

// The mapped centre-lines share nodes at both tunnel forks. Offsetting each
// centre-line independently would cross the opposing path. These measured
// edge and taper lines are in local metres along the two approaches.
function forks(name,lines){
  const east=name==='east'||name==='return';
  const [x,z,a]=east?[213,528.5,-.304]:[-453.6,795.5,-.535];
  const cs=Math.cos(a),sn=Math.sin(a);
  function stripe(path,broken=false,width=.129){
    const p=[];
    for(const [u,v] of path)p.push(x+u*cs-v*sn,z+u*sn+v*cs);
    lines.push([{p},[[0,width,broken?1.373:4.226,broken?1.819:0,white]]]);
  }
  switch(name){
    case 'enter':
      stripe([[.309,.003],[3.3,.014],[8.52,.215],[17.582,1.173],[28.42,2.822],[36.67,4.104]]);
      stripe([[1.331,-2.691],[4.34,-2.841],[11.618,-2.261],[18.397,-1.568],[27.49,-.674]],true);
      break;
    case 'emerge':
      stripe([[2.872,2.057],[9.594,3.141],[18.906,4.752],[22.183,5.04]]);
      stripe([[22.183,5.04],[28.617,5.855],[36.813,6.434]],true);
      break;
    case 'west':
      // Four westbound lanes narrow to three, of which the inside lane descends.
      stripe([[16.871,-6.173],[20.269,-7.056],[25.591,-8.399],[49.966,-8.054]]);
      stripe([[15.347,-3.217],[21.281,-3.928],[27.17,-4.922],[49.966,-4.908]],true);
      stripe([[27.49,-.674],[29.209,-1.018],[40.6,-1.781],[49.966,-1.765]],true);
      stripe([[29.841,2.644],[34.299,2.024],[41.986,1.489],[49.966,1.38]],true);
      stripe([[36.67,4.104],[49.966,4.224]]);
      break;
    case 'converge':
      stripe([[36.897,4.793],[42.177,5.685],[47.886,6.553],[51.691,6.62],[56.109,4.886]]);
      stripe([[37.521,8.118],[43.182,8.863],[48.17,9.544],[52.322,9.417],[56.108,7.953]],true);
      stripe([[37.521,11.316],[40.627,11.277]],true);
      stripe([[54.267,11.145],[56.108,11.098]],true);
      stripe([[37.521,14.429],[42.19,12.729],[50.667,12.689],[56.108,14.256]]);
      break;
    case 'east':
      stripe([[.261,0],[8.641,.084],[18.929,.032]]);
      break;
    case 'return':
      stripe([[.208,-7.619],[8.48,-7.493],[18.862,-7.373]]);
      break;
  }
}

function makePlan(r,p){
  const {length}=trace(r),lines=[];
  const start=p.start||0,end=length-(p.end||0);
  const stripe=(a,b,fraction,width,on=4.2,gap=0,color=white)=>{
    if(a+.204>b)return;
    const path=subline(r,a,b,fraction,p.median);
    lines.push([path,[[0,width,on,gap,color]]]);
  };
  if(p.split)forks(p.split,lines);
  if(!p.deck){
    if(p.inner!==false)stripe(p.innerStart||start,length-(p.innerEnd||p.end||0),(p.inset||0)/(r.width-.448),.117);
    if(p.outer!==false){
      let last=p.outerStart||start;
      for(const [a,b] of p.outerGaps||[]){
        stripe(last,a,1,.102);last=b;
      }
      stripe(last,length-(p.outerEnd||p.end||0),1,.102);
    }
    for(let i=1;i<r.lanes;i++){
      const f=i/r.lanes,stop=end-(p.solid||0);
      stripe(p.divideStart||start,stop,f,.126,length<32?1.52:2.98,length<32?1.827:4.831);
      if(stop<end)stripe(stop,end,f,.116);
    }
  }
  return (t,r)=>{
    for(const [path,pattern] of lines)parallelLines(t,path,pattern);
    if(p.box)boxJunction(t);
    if(t.lod<2&&p.marks)for(const [d,lanes] of p.marks)arrows(t,r,d,lanes,p.median);
  };
}

// Stop the intersecting streets' paint at their own zebra crossings. Work
// from clipped copies so routing, traffic, signals and cycle lanes stay put.
function crossStreet(r){
  if(r.kind!==1)return;
  // OSM 160389857 is a kerbed grass island despite its highway=primary tag.
  if(r.p[0]===-577.9&&r.p[1]===868.8&&r.p.at(-2)===r.p[0])return ()=>{};
  let first=0,last=0;
  if(r.name==='Avenida da Liberdade'){
    if(r.p[0]===428.3&&r.p[2]===434.4)return ()=>{};
    if(r.p[0]===411.3&&r.p.at(-2)===428.3)last=19.586;
    if(r.p[0]===434.4&&r.p.at(-2)===476.1)first=16.634;
  }
  if(r.name==='Avenida João XXI'){
    if(r.p[0]===473.6&&r.p.at(-2)===428.3)last=15.069;
    if(r.p[0]===434.4&&r.p[2]===441.6)first=13.557;
  }
  if(first||last){
    const path=subline(r,first,trace(r).length-last,.5,false);
    const clipped={...r,p:path.p};
    return t=>divider(t,clipped);
  }
}

export function paint(roads,all){
  for(const r of all){
    const clip=crossStreet(r);
    if(clip)r.laneMarkings=clip;
  }
  for(const r of roads){
    const p=plans.find(p=>p.next!==undefined&&r.p[0]===p.x&&r.p[2]===p.next)||
      plans.find(p=>p.next===undefined&&r.p[0]===p.x);
    if(p)r.laneMarkings=makePlan(r,p);
  }
}
