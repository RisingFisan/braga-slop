import {mix,clamp,distance,angDif,heading} from '../../core/math.js';

// Ferreiros has a single continuous pedestrian subway below Rua Cidade do
// Porto and both tracks. It also has two lower landings, each with a stair
// and longitudinal ramp. These branches meet below street level.
function finish(path,points){
  path.points=points;
  path.start=points[0].s;
  path.end=points.at(-1).s;
  path.station=true;
  const dir=(p,q)=>heading(q.x-p.x,q.z-p.z);
  for(const [i,p] of points.entries()){
    const a=points[i-1],c=points[i+1];
    const d=a?dir(a,p):dir(p,c);
    const bend=c?angDif(d,dir(p,c))*.5:0;
    const miter=1/Math.max(.695,Math.cos(bend));
    p.angle=d+bend;
    p.rx=miter*Math.cos(p.angle);p.rz=miter*Math.sin(p.angle);
    p.delta=p.h-p.ground;
    p.progress=clamp(-p.delta/3.3,0,1);
  }
}
function access(infra,road,osm,reverse,except,joint){
  const w=infra.w,id=infra.routes.length;
  const line=[];
  for(let i=0;i<road.p.length;i+=2)line.push({x:road.p[i],z:road.p[i+1]});
  if(reverse)line.reverse();
  if(except)line.pop();
  if(distance(line.at(-1),joint)>.12)return;
  const path={id,road,roads:[road],name:'Ferreiros',osm,tunnel:true,walk:true,rail:false,via:false,
    startLinks:[],endLinks:[],portalA:Infinity,portalB:null,stairs:road.kind===9};
  const points=[];
  let s=0;
  for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],length=distance(a,b),n=Math.ceil(length/1.94);
    for(let j=i===1?0:1;j<=n;j++){
      const x=mix(a.x,b.x,j/n),z=mix(a.z,b.z,j/n);
      points.push({x,z,ground:w.height(x,z),s:s+length*j/n,half:.943,lane:1.8,road});
    }
    s+=length;
  }
  path.length=s;
  // Leave enough flat pavement for someone to turn onto the other ramp.
  for(const q of points){
    const t=clamp((q.s-.78)/(s-2.36),0,1);
    q.h=mix(q.ground+.147,joint.h,t);
  }
  road.passage=id;
  finish(path,points);
  infra.routes.push(path);infra.byOsm.set(osm,path);
  return path;
}
export function connectFerreiros(infra){
  const rail=infra.byOsm.get(267403313),road=infra.byOsm.get(1328315354);
  if(!rail||!road)return;
  const near=(x,z)=>infra.w.roads.find(r=>r.p[0]===x&&r.p[1]===z&&r.kind>=8);
  const a=near(-1353,2126.9),b=near(-1396.7,2157.6),c=near(-1407.2,2142.5),d=near(-1407.9,2141.7);
  if(!a||!b||!c||!d)return;
  const r=rail.points.filter(p=>p.s>=-1.6&&p.s<=17.9);
  const f=road.points.filter(p=>p.s<=18.93);
  const landing=r[0],north=r.at(-1);
  if(distance(landing,f.at(-1))>.12||distance(north,{x:-1407.9,z:2141.7})>.12)return;
  // The compact stair south of the avenue starts at the edge of the service
  // road. Carry a single shallow fall from the first portal to the platforms.
  const lip=f[0],entry=f.find(q=>q.s>=3);
  const gate={...lip,x:mix(lip.x,f[1].x,.72),z:mix(lip.z,f[1].z,.72),s:lip.s*.28};
  gate.ground=infra.w.height(gate.x,gate.z);f.splice(1,0,gate);
  for(const p of f){
    const t=clamp((p.s-gate.s)/(entry.s-gate.s),0,1);
    p.h=mix(p.ground+.063,-36.15,t)-.956*clamp((p.s-entry.s)/(f.at(-1).s-entry.s-1.6),0,1);
    p.half=1.135;
  }
  for(const p of r){
    p.h=f.at(-1).h-.90*clamp((p.s-.3)/(north.s-2),0,1);
    p.half=1.135;
  }
  rail.portalA=null;rail.portalB=rail.length;
  road.portalA=entry.s;road.portalB=null;
  road.stairEnd=entry.s;
  finish(rail,r);finish(road,f);
  const east=access(infra,a,267403300,false,false,landing);
  const west=access(infra,b,267403310,true,false,landing);
  const long=access(infra,c,267403312,true,true,north);
  const short=access(infra,d,267403316,true,false,north);
  for(const paths of [[rail,road,east,west],[rail,long,short]]){
    for(const p of paths.filter(Boolean)){
      const links=p===rail&&paths.length===4?p.startLinks:p.endLinks;
      for(const other of paths)if(other&&other!==p)links.push(other.road);
    }
  }
}
