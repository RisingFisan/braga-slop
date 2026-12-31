import {mix,distance,dist2,heading,smoothstep} from '../core/math.js';
import {routes} from './busRoutes.js';
import {totalLength} from '../world/navigation.js';

// Line 43 runs on the surface past Caires and serves a separate kerb lane
// at 31 de Janeiro. Reusing the fastest driving route would skip those stops.
const cache=new WeakMap();
const toward=(a,b)=>heading(b.x-a.x,b.z-a.z);
const point=(p,a,right)=>({x:p.x+Math.cos(a)*right,z:p.z+Math.sin(a)*right});
function axis(w,runs){
  const roads=new Set(runs.map(r=>r[0]));
  const vertices=[];
  for(const [id,start,end] of runs){
    const road=w.roads[id],p=road.p;
    const step=start<end?2:-2;
    for(let i=start+step;i!==end+step;i+=step){
      const a={x:p[i-step],z:p[i-step+1]},b={x:p[i],z:p[i+1]};
      const d=distance(a,b),n=Math.ceil(d/2.5),dir=toward(a,b);
      const lanes=Math.max(1,road.lanes);
      const offset=road.width*(.5-.5/lanes);
      for(let j=0;j<n;j++){
        const t=j/n,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t);
        // Keep to the outer lane as the Caires underpass separates.
        const margin=road.index===9427?smoothstep(394,447,z):road.index===3027?1-smoothstep(484,513,z):0;
        const right=offset+margin*.872;
        vertices.push({...point({x,z},dir,right),road});
      }
    }
  }
  // Soften the transition between different lane counts on the same road.
  const path=[];
  for(let i=0;i<vertices.length;i++){
    const v=vertices[i];let X=0,Z=0,N=0;
    for(let j=Math.max(i-3,0);j<=Math.min(i+3,vertices.length-1);j++){
      const p=vertices[j],k=4-Math.abs(j-i);
      X+=k*p.x;Z+=k*p.z;N+=k;
    }
    const a=path.at(-1),q={x:X/N,z:Z/N};
    const s=a?a.s+distance(a,q):0;
    const id=v.road.passage;
    // Use the nearest visible ramp where the tagged way starts at
    // the portal. Do not select the Caires lane below this line.
    const ramp=w.infra.visible(q.x,q.z)?.route;
    const level=id??(ramp&&!ramp.walk&&!ramp.rail&&ramp.roads.some(r=>roads.has(r.index))?ramp.id:null);
    path.push({...q,s,level,road:v.road});
  }
  for(const [i,p] of path.entries())p.a=toward(path[Math.max(0,i-1)],path[Math.min(path.length-1,i+1)]);
  return path;
}
function locate(path,p,lo=0,hi=path.length-1){
  let cost=Infinity,k=lo;
  for(let i=lo;i<=hi;i++){
    let q=path[i],d=dist2(p.x,p.z,q.x,q.z);
    if(d<cost){k=i;cost=d}
  }
  return k;
}
function platforms(w,path,refs,line){
  return refs.map((key,i)=>{
    // Some stop numbers are also used by coach bays or the opposite direction.
    const candidates=w.stops.filter(s=>key==='Júlio-Fragata-IV'?s.stop.name==='Júlio Fragata IV':s.stop.ref===key);
    const score=s=>{
      const q=path[locate(path,s)];
      return distance(s,q)+((s.x-q.x)*Math.cos(q.a)+(s.z-q.z)*Math.sin(q.a)<0?20:0);
    };
    const stop=candidates.sort((a,b)=>score(a)-score(b))[0];
    // The Júlio Fragata II shelter fits just north of the mapped node,
    // beyond the paved access. Dock beside its visible boarding area.
    const anchor=key==='0141'?{x:1483.94,z:-1073.8}:stop;
    const k=locate(path,anchor),q=path[k],road=stop.stop;
    // Some mapped nodes lie on the carriageway. Reserve the boarding
    // corridor through to the right kerb, keeping the raw platform intact.
    const side=(anchor.x-q.x)*Math.cos(q.a)+(anchor.z-q.z)*Math.sin(q.a);
    const shift=Math.max(0,2.5-side);
    const tx=anchor.x+shift*Math.cos(q.a),tz=anchor.z+shift*Math.sin(q.a);
    const point={...q,tx,tz,category:'Transport',name:road.name,id:'tub-'+line+'-'+key,
      info:'Line '+line+'. Pull over on the right and stop to open the doors.',platform:stop,index:k,number:i+1};
    return point;
  });
}
export const line43=w=>busRoute(w,'43');
export const busRoutes=w=>['43',...Object.keys(routes)].map(key=>busRoute(w,key));
function busRoute(w,key){
  const line=key.replace('Return','');
  if(!cache.has(w))cache.set(w,new Map());
  const services=cache.get(w);
  if(services.has(key))return services.get(key);
  const data=routes[key]??w.transit;
  const runs=data.runs??data.ways.map(id=>[id,0,w.roads[id].p.length-2]);
  const path=axis(w,runs),stops=platforms(w,path,data.stops,line);
  const service={
    path,stops,line,key,destination:data.destination??'Universidade',
    nearest(p){return locate(path,p,stops[0].index,stops.at(-1).index)},
    leg(i){return path.slice(stops[i-1].index,stops[i].index+1)},
    recover(p,i){
      const from=stops[i-1].index,to=stops[i].index;
      return {...path[locate(path,p,from,to)],model:9};
    },
    guide(p,nav,target,i){
      const to=target.index,from=stops[i-1].index;
      const index=locate(path,p,from,to);
      if(distance(p,path[index])>23)return false;
      if(nav.target!==target||nav.transitIndex!==index||nav.driving!=='bus'){
        nav.route=[{x:p.x,z:p.z,level:p.level},...path.slice(index+1,to),target];
        nav.driving='bus';nav.transitIndex=index;nav.target=target;
      }
      const a=nav.route[0];a.x=p.x;a.z=p.z;a.level=p.level;
      nav.left=totalLength(nav.route);
      return true;
    }
  };
  services.set(key,service);return service;
}
export function transitJob(route){
  const {stops,line}=route,last=stops.length-1;
  const steps=stops.map((site,i)=>{
    const goal=!i?'Begin service':i===last?'Finish service':'Stop for passengers';
    const action=!i?'Begin service':i===last?'Finish service':'Open doors';
    const step={place:site,point:site,goal,action,name:site.name,kind:i?'bus':'depot',radius:i?10.3:15};
    if(!i)step.launch={x:site.x,z:site.z,a:site.a,level:site.level,model:9};
    return step;
  });
  const ends=line==='7'?['S. Lourenço II','Pregal I']:['Minho Center','Nova Arcada'];
  if(route.key.endsWith('Return'))ends.reverse();
  if(line!=='43')return {route,id:'line'+route.key,name:'Line '+line+' · '+ends.join(' → '),
    type:'Line '+line,icon:'bus',pay:line==='7'?1360:1020,steps,
    intro:'Drive from '+stops[0].name+' to '+stops[last].name+'. Serve all '+stops.length+' stops.',
    finish:'End of the line at '+stops[last].name+'.'};
  return {route,id:'line43',name:'The university bus',type:'Line 43',icon:'bus',pay:410,steps,
    intro:'Drive the electric minibus from the station to Gualtar. Pull over for each of the eight stops. Open the doors and wait for boarding before setting off.',
    finish:'End of the line at Universidade do Minho.'};
}

