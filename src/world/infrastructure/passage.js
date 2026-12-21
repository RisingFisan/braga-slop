import {fitPortals} from './portalclearance.js';
import {smithGrade,smithSpans} from '../sites/robertSmith.js';
import {AREAL_TUNNEL_ROUTES,AREAL_EAST,AREAL_EAST_PATH,AREAL_WEST_PATH,AREAL_PORTAL_W,AREAL_PORTAL_E,AREAL_HALF,AREAL_VIADUCT,arealRoad,arealUpper} from '../sites/areal.js';
import {clamp,mix,smoothstep,distance,heading,angDif} from '../../core/math.js';

export const coordinate=(x,z)=>Math.round(x*10)*200000+Math.round(z*10);
const key=q=>coordinate(q.x,q.z);
const direct=(a,b)=>heading(b.x-a.x,b.z-a.z);
export const VIA=[153640791,235477392,258658600,235834891];
export const FEEDERS=[132951671,170673608];
export const viaIds=[...VIA,...FEEDERS];
export const highway=r=>r&&r.kind<=5;
export function put(map,k,value){
  let items=map.get(k);
  if(!items)map.set(k,items=[]);
  items.push(value);
}
function wayPoints(r){
  const pts=[];
  for(let i=0;i<r.p.length;i+=2){
    let pt={x:r.p[i],z:r.p[i+1],road:r};
    if(!pts.length||distance(pts.at(-1),pt)>.05)pts.push(pt);
  }
  return pts;
}
function distanceTable(points){
  let d=0;
  for(let [i,p] of points.entries()){
    if(i)d+=distance(points[i-1],p);
    p.s=d;
  }
  return d;
}
function taper(t){
  t=clamp(t,0,1);
  return t*(.68+.32*t*(3-2*t));
}
function boundHalf(r){
  if(r.kind===11)return 2.26;
  if(r.kind>5)return Math.max(.698,r.width*.5)+(r.flags&4?.46:.18);
  if(r.flags&4)return Math.max(2.187,r.width*.5+.51);
  return r.width*.5+(r.kind===0?.81:r.kind<=3?1.008:.42);
}
// Continue the mapped road past each portal, ending a ramp before a
// junction so the crossing streets are left at their original elevation.
function extend(w,points,start,limit,id){
  if(limit<=.001)return [];
  const first=points[start?0:points.length-1],r=first.road;
  const prev=points[start?1:points.length-2];
  let bearing=direct(prev,first),pos=first,remaining=limit,total=0;
  let node=w.nodes.get(key(first)),path=[];
  for(let i=0;i<18&&node&&remaining>.1;i++){
    let best,chosen,cost=Infinity,choices=0;
    const split=node.edges.filter(e=>highway(e.road)&&e.road.kind<=4).length>2;
    for(let edge of node.edges){
      const road=edge.road;
      if(road===r||road.kind>=10||(road.flags&6)||highway(road)!==highway(r))continue;
      let next=edge.a===node?edge.b:edge.a;
      const dir=direct(node,next);
      const turn=Math.abs(angDif(dir,bearing));
      if(turn>1.81)continue;
      const back=road.flags&1&&((edge.b===node)!==start);
      if(!back)choices++;
      const penalty=turn+(back?1.24:0)+Math.abs(road.kind-r.kind)*.072+(road.name===r.name?0:.14);
      if(penalty<cost){best=next;chosen=edge;cost=penalty}
    }
    if(!best||total>7&&(choices>1||cost>1.42||split)||total>1&&cost>1.63)break;
    const d=distance(best,pos);
    if(d<.02||path.some(p=>distance(p,best)<.08)||distance(first,best)<.08)break;
    if(!chosen.ramps)chosen.ramps=[];
    chosen.ramps.push(id);
    let ratio=Math.min(1,remaining/d);
    const q={x:mix(pos.x,best.x,ratio),z:mix(pos.z,best.z,ratio),road:r};
    total+=d*ratio;remaining-=d*ratio;
    bearing=direct(pos,best);node=best;pos=q;path.push(q);
  }
  return path;
}
function resample(points,offset,limit){
  const list=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dist=b.s-a.s;
    if(dist<.025)continue;
    const count=Math.ceil(dist/limit);
    for(let j=0;j<count;j++){
      const t=j/count;
      list.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),road:a.road,s:a.s+dist*t-offset});
    }
  }
  const last=points.at(-1);
  list.push({...last,s:last.s-offset});
  return list;
}
function crossingConstraints(w,points){
  const constraints=[];
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
    const dx=b.x-a.x,dz=b.z-a.z;
    for(const e of w.segments.query(x,z,Math.abs(dx)*.5+.2,Math.abs(dz)*.5+.2)){
      const r=e.road;
      if((r.flags&6)&&!r.underDeck||r.kind===10||r.kind>11||r.track&&a.road.track)continue;
      if(r.kind>=6&&r.kind<=9&&a.road.kind>=6&&!r.underDeck)continue;
      const ex=e.bx-e.ax,ez=e.bz-e.az,det=dx*ez-dz*ex;
      if(Math.abs(det)<.001)continue;
      const u=e.ax-a.x,v=e.az-a.z,t=(u*ez-v*ex)/det,f=(u*dz-v*dx)/det;
      if(f<-.001||f>1.001||t<0||t>1)continue;
      const s=mix(a.s,b.s,t);
      if(s<3.1||s>points.at(-1).s-3.1)continue;
      const rail=r.kind===11,ped=r.kind>=6&&r.kind<=9;
      const h=w.height(a.x+dx*t,a.z+dz*t)+(rail?7.22:ped?3.86:5.92);
      constraints.push({s,h,r:r.width*.5+1.6});
    }
  }
  return constraints;
}

export class Passage{
  // The Largo do Areal carriageways are one continuous cutting. Follow every
  // mapped carriageway segment from the western merge to the eastern junction
  // instead of extending just 54 m from the covered bores.
  buildAreal(osm){
    const line=osm===AREAL_EAST?AREAL_EAST_PATH:AREAL_WEST_PATH;
    const raw=[];
    for(const [x,z] of line){
      const last=raw.at(-1);
      if(last&&Math.hypot(x-last.x,z-last.z)<.05)continue;
      raw.push({x,z});
    }
    const pts=[];
    let s=0;
    for(let i=0;i<raw.length;i++){
      const p=raw[i];
      if(i){
        const q=raw[i-1],len=Math.hypot(p.x-q.x,p.z-q.z);
        const n=Math.max(1,Math.ceil(len/3.7));
        for(let k=0;k<n;k++){
          const t=k/n;
          pts.push({x:mix(q.x,p.x,t),z:mix(q.z,p.z,t),s:s+len*t});
        }
        s+=len;
      }
    }
    const last=raw.at(-1),prev=raw.at(-2),tail=Math.hypot(last.x-prev.x,last.z-prev.z);
    pts.push({x:last.x,z:last.z,s});
    const total=s;
    const portalS=xp=>{
      for(let i=1;i<pts.length;i++){
        const a=pts[i-1],b=pts[i];
        if((a.x-xp)*(b.x-xp)<=0&&a.x!==b.x){
          return mix(a.s,b.s,(xp-a.x)/(b.x-a.x));
        }
      }
      return osm===AREAL_EAST?0:total;
    };
    const west=portalS(AREAL_PORTAL_W),east=portalS(AREAL_PORTAL_E);
    this.portalA=Math.min(west,east);
    this.portalB=Math.max(west,east);
    this.length=total;
    this.start=0;this.end=total;
    this.startLinks=[];this.endLinks=[];
    this.core=pts;
    this.depth=5.698;
    this.elevated=false;
    for(const q of pts){
      q.ground=arealUpper(q.x);
      q.h=arealRoad(q.x)+.04;
      q.delta=q.h-q.ground;
      q.progress=1;
      q.half=AREAL_HALF;
      q.lane=this.road.width;
      q.road=this.road;
    }
    for(let j=0;j<pts.length;j++){
      const q=pts[j],a=pts[j-1],b=pts[j+1];
      const h1=a?direct(a,q):direct(q,b),h2=b?direct(q,b):h1;
      const turn=angDif(h1,h2),dir=h1+turn*.5;
      const miter=1/Math.max(.676,Math.cos(turn*.5));
      q.angle=dir;q.rx=Math.cos(dir)*miter;q.rz=Math.sin(dir)*miter;
    }
    this.points=pts;
  }
  constructor(w,id,roads,firstAt,lastAt){
    this.id=id;this.roads=roads;
    const r=roads[0],osm=r.meta?.[0];
    this.osm=osm;this.tunnel=!!(r.flags&4);this.underDeck=!!r.underDeck;
    this.via=viaIds.includes(osm);
    this.branch=FEEDERS.includes(osm);
    this.rail=r.kind===11;
    this.walk=r.kind>=6&&!this.rail;
    this.name=this.via?'Via da Liberdade':r.name;
    this.road=r;
    if(AREAL_TUNNEL_ROUTES.has(osm)){for(const road of roads)road.passage=id;this.buildAreal(osm);return}
    const core=[];
    for(const road of roads){
      road.passage=id;
      const path=wayPoints(road);
      if(core.length)core.pop();
      core.push(...path);
    }
    if(core.length<2)return;
    const L=this.length=distanceTable(core);
    this.core=core;
    const depth=this.depth=this.walk?3.14:5.698;
    const tunnel=this.tunnel;
    const constraints=tunnel?[]:crossingConstraints(w,core);
    this.elevated=!!constraints.length;
    const connection=p=>[...(firstAt.get(key(p))||[]),...(lastAt.get(key(p))||[])]
      .concat((w.nodes.get(key(p))?.edges||[]).map(e=>e.road).filter(q=>q.flags&6))
      .filter(q=>!roads.includes(q)&&!!(q.flags&4)===tunnel&&highway(q)===highway(r));
    this.startLinks=connection(core[0]);this.endLinks=connection(core.at(-1));
    // At Santos da Cunha both cuttings occupy the central two-way road
    // almost up to the split with the surface carriageways on either side.
    const santos=osm===95453435;
    const smith=smithSpans.has(osm);
    const approach=tunnel?(this.walk?17:this.via?61:santos?83:54):this.elevated&&!smith?54:0;
    // At Largo de Maximinos the two directional ways already include
    // their long open northern ramps. Extending those ways upstream would
    // divert the surface lanes and Caires bus stop into the underpass.
    const cairesSouth=osm===235607452,cairesNorth=osm===570488988;
    // Keep the square corner of the São Marcos service yard at street
    // level. The two sloping approaches used to meet through a side wall.
    // The hospital viaducts meet the elevated podium flush at its north edge.
    const incoming=osm===147295476?29.24:osm===144904078?4:approach;
    const outgoing=osm===147295474?4.7:osm===144904083?4:santos?72:approach;
    const before=this.underDeck||this.startLinks.length||cairesSouth?[]:extend(w,core,true,incoming,id);
    const after=this.underDeck||this.endLinks.length||cairesNorth?[]:extend(w,core,false,outgoing,id);
    const all=[...before.reverse(),...core,...after];
    const total=distanceTable(all),start=core[0].s;
    this.start=-start;this.end=total-start;
    const pts=resample(all,start,this.tunnel||this.elevated?3.7:4.7);
    this.points=pts;
    const station=osm=>core.find(p=>p.road.meta?.[0]===osm).s-start;
    this.portalA=cairesSouth?station(1208526477):
      this.startLinks.length?null:clamp(approach*.77-start,0,L*.31);
    this.portalB=cairesNorth?station(95452522):
      this.endLinks.length?null:L-clamp(approach*.77-(this.end-L),0,L*.31);
    fitPortals(this);
    const {portalA:firstRamp,portalB:endRamp}=this;
    for(let q of pts){
      const onDeck=osm===144904083&&q.s>=L-.1||osm===144904078&&q.s<=.1;
      q.ground=onDeck?w.hospitalDeck:w.height(q.x,q.z);
      q.half=cairesSouth?1.856:cairesNorth?2.918:boundHalf(q.road);
      q.lane=q.road.width;
    }
    if(this.via&&!this.branch){
      // A new lane is progressively introduced at a merge.
      const widths=pts.map(p=>p.half);
      for(let [i,p] of pts.entries()){
        let sum=0,total=0;
        for(let j=Math.max(0,i-8);j<=Math.min(pts.length-1,i+8);j++){
          const k=Math.max(0,1-Math.abs(pts[j].s-p.s)/16);
          sum+=widths[j]*k;total+=k;
        }
        p.half=sum/total;
      }
    }
    if(smith){
      for(const q of pts)q.h=smithGrade(q.x)+.04+(this.walk?.108:0);
    }else if(tunnel){
      for(const q of pts){
        const left=firstRamp===null?1:(q.s-this.start)/Math.max(.051,firstRamp-this.start);
        const right=endRamp===null?1:(this.end-q.s)/Math.max(.051,this.end-endRamp);
        q.progress=taper(Math.min(left,right));
        q.h=q.ground-depth*q.progress+.036;
      }
    }else{
      // Clear lower roads and tracks even where the DEM follows a valley.
      const rise=this.walk?.158:this.elevated?.092:.19;
      for(let q of pts){
        const coreWeight=clamp(Math.min(q.s,L-q.s)/Math.min(L*.5,16),0,1);
        const water=w.hydro.at(q.x,q.z);
        q.h=q.ground+.04+coreWeight*(water?.419:.262);
        if(this.rail)q.h+=.053;
        for(let c of constraints)q.h=Math.max(q.h,c.h-Math.max(0,Math.abs(q.s-c.s)-c.r)*rise);
      }
      // João Paulo II spans both sides of the ring. Carry the grade
      // between the clearance peaks instead of descending onto the island.
      if(osm===220809989){
        const highest=(a,b)=>a.h>b.h?a:b;
        const west=pts.filter(q=>q.s<L/2).reduce(highest);
        const east=pts.filter(q=>q.s>=L/2).reduce(highest);
        for(const q of pts)if(q.s>west.s&&q.s<east.s)
          q.h=Math.max(q.h,mix(west.h,east.h,(q.s-west.s)/(east.s-west.s)));
      }
      // Smooth a span without changing the grade of the connected roads.
      if(L>20){
        for(let i=1;i<pts.length;i++)pts[i].h=Math.max(pts[i].h,pts[i-1].h-(pts[i].s-pts[i-1].s)*rise);
        for(let i=pts.length-2;i>=0;i--)pts[i].h=Math.max(pts[i].h,pts[i+1].h-(pts[i+1].s-pts[i].s)*rise);
        for(let j=0;j<4;j++){
          const heights=pts.map(q=>q.h);
          for(let i=1;i<pts.length-1;i++){
            const t=(pts[i].s-pts[i-1].s)/(pts[i+1].s-pts[i-1].s);
            pts[i].h=Math.max(pts[i].ground+.04,mix(heights[i],mix(heights[i-1],heights[i+1],t),.54));
          }
        }
      }
      for(let q of pts){
        const begin=this.startLinks.length?1:(q.s-this.start)/Math.min(Math.max(19,start),Math.max(1,L*.38+start));
        const end=this.endLinks.length?1:(this.end-q.s)/Math.min(Math.max(19,this.end-L),Math.max(1,L*.38+this.end-L));
        q.h=mix(q.ground+.04,q.h,clamp(Math.min(begin,end),0,1));
      }
    }
    for(let j=0;j<pts.length;j++){
      const q=pts[j],last=pts[j-1],next=pts[j+1];
      let a=last?direct(last,q):direct(q,next),b=next?direct(q,next):a;
      const angle=angDif(a,b),dir=a+angle*.5;
      const miter=1/Math.max(.676,Math.cos(angle*.5));
      q.rx=Math.cos(dir)*miter;q.rz=Math.sin(dir)*miter;
      // The short pair at Hospital de Braga bridge cleanly from the north
      // upper road onto the elevated emergency podium over the lower road.
      if(osm===144904083){
        const t=smoothstep(this.start,this.length,q.s);
        q.h=Math.max(q.ground+.04,mix(pts[0].ground+.04,w.hospitalDeck+.04,t));
      }else if(osm===144904078){
        const north=pts.find(p=>p.s>=24)||pts.at(-1);
        const t=smoothstep(this.start,north.s,q.s);
        q.h=q.s<north.s?Math.max(q.ground+.04,mix(w.hospitalDeck+.04,north.ground+.04,t)):q.ground+.04;
      }
      // The one-way overpass runs on a continuous vertical curve. Preserve
      // the clearances over the roundabout and soften the dip at its far end.
      if(osm===371203787){
        const up=clamp((q.s-this.start)/64,0,1);
        const deck=-16.416+1.384*smoothstep(12,104,q.s);
        const top=mix(pts[0].ground+.04,deck,up*(.88+.12*up*(3-2*up)));
        const down=smoothstep(102,164,q.s);
        q.h=Math.max(q.h,mix(top,q.ground+.04,down));
      }
      // Twin Ferreiros rail decks sit on continuous graded embankments.
      if(osm===265729174||osm===265729177)q.h=-31.103;
      if(r.meta?.[2]==='park')q.h=q.ground+.078+.562*Math.sin(Math.PI*q.s/L);
      if(osm===AREAL_VIADUCT){
        q.ground=w.height(q.x,q.z);
        q.h=arealUpper(q.x)+.04;
        q.delta=q.h-q.ground;
      }
      q.angle=dir;q.delta=q.delta??q.h-q.ground;
    }
  }
}
