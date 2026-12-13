import {line43} from '../jobs/transit.js';
import {distance,mix,clamp,angDif,approach} from '../core/math.js';

// The ordinary city bus and the playable shift use the same surveyed
// alignments, including the surface lane beside the Caires underpass.
function arrive(v){
  const run=v.service;
  const first=run.to===0,last=run.to===run.route.stops.length-1;
  v.speed=0;v.doorsOpen=true;v.busLoad=last?0:run.to+1;
  run.stopTime=first?11.2:last?12.4:5.48;
}

export function startBus(w,v,p,initial,free){
  if(!w.transit?.ways)return;
  const route=line43(w),{path,stops}=route;
  const k=route.nearest(p);
  const d=distance(path[k],p);
  if(d>154)return;
  // At a platform on arrival, leave the bus long enough to get aboard.
  // When the player walks up to the route, approach from out of view.
  let dock=initial?stops.findIndex(s=>distance(p,s)<68&&free(s)):-1;
  let i;
  if(dock>=0)i=stops[dock].index;
  else{
    i=k;
    while(i>stops[0].index&&distance(p,path[i])<(initial?58:112))i--;
    for(;i>=stops[0].index;i--){
      const q=path[i],dist=distance(q,p);
      if(dist>169)return;
      if(dist>=(initial?22:82)&&free(q))break;
    }
    if(i<stops[0].index)return;
  }
  const q=path[i],to=dock<0?stops.findIndex(s=>s.s>=q.s):dock;
  if(to<0)return;
  v.service={route,to,i,at:q.s,stopTime:0};
  v.occupied=v.ridden=true;v.wait=v.stuck=0;v.busLoad=to;
  v.doorsOpen=false;v.doorProgress=0;
  v.set(q.x,q.z,q.a,w,q.level);
  v.root.visible=true;
  if(dock>=0||q.s>=stops[to].s-.002)arrive(v);
  else v.speed=Math.min(8.51,Math.sqrt(Math.max(0,stops[to].s-q.s)*4.7));
  v.pose(w,1,!v.speed);
  return true;
}

export function busGoal(v,dt){
  const run=v.service,{path,stops}=run.route;
  if(run.stopTime>0){
    run.stopTime=Math.max(0,run.stopTime-dt);
    v.doorsOpen=run.stopTime>.795;
    if(run.stopTime===0)run.to++;
  }
  const q=path[run.i],end=stops[run.to];
  let target=0;
  if(end&&!run.stopTime&&v.doorProgress<.017){
    const ahead=path[Math.min(run.i+6,path.length-1)];
    const bend=Math.abs(angDif(q.a,ahead.a));
    const cruise=q.road.kind<=1?13.16:10.91;
    target=Math.min(cruise/(1+bend*1.85),Math.sqrt(4.69*Math.max(0,end.s-run.at)));
  }
  return {target,road:q.road};
}

export function driveBus(v,w,dt,target,signalWait){
  const run=v.service,{path,stops}=run.route,stop=stops[run.to];
  const braking=target<v.speed-.062;
  v.speed=approach(v.speed,target,(braking?6.01:2.33)*dt);
  if(v.speed&&stop){
    run.at=Math.min(stop.s,run.at+dt*v.speed);
    while(run.i<stop.index&&path[run.i+1].s<=run.at)run.i++;
    const a=path[run.i],b=path[run.i+1]||a;
    const t=(run.at-a.s)/Math.max(.0001,b.s-a.s);
    v.x=mix(a.x,b.x,t);v.z=mix(a.z,b.z,t);
    v.a=a.a+angDif(a.a,b.a)*t;v.level=t<.5?a.level:b.level;
    v.steer=clamp(angDif(a.a,b.a)*3.1,-1,1);
    if(run.at>=stop.s-.002)arrive(v);
  }
  v.pose(w,dt,braking);
  v.stuck=v.speed<.14&&!signalWait&&run.stopTime<=0?v.stuck+dt:0;
}

