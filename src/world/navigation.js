import {MUNICIPAL,MAIO,localField} from './sites/pitches.js';
import {GARAGE,entries,inCentre,local,onRamp,ramp,walks,walkTop,xy} from './sites/minhocenter.js';
import {marketAisles,passages} from './sites/minhoRetail.js';
import {dist2,nearest,clamp,dSegment2,mix,distance,angDif} from '../core/math.js';

class Queue{
  constructor(){this.a=[]}
  push(v){
    const a=this.a;
    let i=a.length;
    while(i>0){
      const p=(i-1)>>1;
      if(a[p].f<=v.f)break;
      a[i]=a[p];i=p;
    }
    a[i]=v;
  }
  pop(){
    const a=this.a,root=a[0],v=a.pop();
    if(a.length){
      let i=0;
      while(i*2+1<a.length){
        let j=i*2+1;
        if(j+1<a.length&&a[j+1].f<a[j].f)j++;
        if(a[j].f>=v.f)break;
        a[i]=a[j];i=j;
      }
      a[i]=v;
    }
    return root;
  }
}
// Mapping data has road edges beside the quarry and under the stands.
// Connect points on each pitch through its open pedestrian approach.
const gates=new Map([[MUNICIPAL,{x:-459.8,z:-1433.6}],[MAIO,{x:338.4,z:1136.8}]]);
function pitchGate(p){
  for(const [pitch,gate] of gates){
    if(dist2(pitch.x,pitch.z,p.x,p.z)>106**2)continue;
    const [u,v]=localField(pitch,p.x,p.z);
    if(Math.abs(u)<(pitch===MUNICIPAL?43.9:46.8)&&v>=-69&&v<65)return gate;
  }
  return null;
}
const mallPoint=(u,v,level=null)=>{
  const [x,z]=xy(u,v);
  return {x,z,level};
};
const closestAisle=(values,u)=>values.reduce((a,b)=>Math.abs(a-u)<Math.abs(b-u)?a:b);
function heuristic(a,b) {return Math.hypot(a.x-b.x,a.z-b.z)}
function span(p,node,altNode) {
  return Math.sqrt(dSegment2(p.x,p.z,node.x,node.z,altNode.x,altNode.z));
}
export function otherEnd(seg,node){return seg.a===node?seg.b:seg.a}
export function oriented(seg,node){return seg.a===node?seg.dir:seg.dir+Math.PI}
function passage(edge){
  if(edge.road.underDeck)return;
  return edge.road.passage??edge.ramps?.[0];
}
function via(p,e){
  const level=passage(e);
  return level===undefined?p:{...p,level};
}
export function passable(edge,car,strict){
  const k=edge.road.kind;
  if(k>=10)return false;
  if(!car)return k!==0&&(!edge.road.underground||k>=6);
  if(edge.road.underground&&(k>4||edge.road.meta?.[3]==='private'))return false;
  if(k===6)return !strict;
  return k<=5;
}
function factor(edge,driving,strict,backwards) {
  let k=edge.road.kind;
  if(!driving)return k>=6?1:k===5?1.1:k===1?1.34:1.074;
  let m=[1,1.02,1.1,1.17,1.38,1.9,3.8][k];
  if(edge.road.width<3)m*=1.75;
  if(edge.road.track)m*=2.6;
  if(backwards)m+=4;
  return m;
}
/** Road-following route. Prefer streets in the driving direction and keep
 * walking links available for objects inside car-free historic squares. */
export class Router{
  constructor(world){
    this.w=world;
    const N=world.nodesList.length;
    this.cost=new Float64Array(N);
    this.from=new Int32Array(N);
    this.closed=new Uint8Array(N);
    this.edge=new Array(N);
  }
  nearestLinks(p,car,strict){
    let out=[];
    const here=this.w.infra.separates(p.x,p.z,p.level);
    const acceptable=s=>passable(s,car,strict)&&s.a?.[car&&strict?'carLink':'footLink'];
    for(let d of [14,48,140,360,760]){
      const nearest=new Map();
      for(let edge of this.w.segments.query(p.x,p.z,d)){
        if(!acceptable(edge))continue;
        const {x,z,t}=nearestOn(p,edge);
        const length=Math.hypot(p.x-x,p.z-z);
        if(length>d)continue;
        const id=passage(edge);
        const inside=here&&(p.level===id||edge.ramps?.includes(p.level));
        // Do not snap a trip to a street stacked above or below the player.
        if(!inside&&(here&&car||this.w.infra.separates(x,z,id)||edge.road.underground))continue;
        let score=length+(car&&edge.road.kind===6?8:0);
        if(!inside&&length>1&&this.w.clearance(p.x,p.z,x,z,.57)<.975)score+=Math.min(94,24+length*2);
        const orig=nearest.get(edge.road.index);
        if(orig&&orig.score<=score)continue;
        nearest.set(edge.road.index,{edge,pos:via({x,z},edge),length,score,t});
      }
      out=Array.from(nearest.values()).sort((a,b)=>a.score-b.score);
      if(out[0]?.score<=d&&(out.length>=3||d>=48))break;
    }
    return out.filter((v,i)=>i<8&&v.score<out[0].score+(car?38:29));
  }
  search(source,target,car,strict=true){
    const starts=this.nearestLinks(source,car,strict);
    const ends=this.nearestLinks(target,car,strict);
    if(!starts.length||!ends.length)return null;
    const {w,cost,closed,from,edge}=this;
    closed.fill(0);cost.fill(Infinity);
    const Q=new Queue(),finish=new Map(),initial=new Map();
    function offer(node,g,via,previous){
      let i=node.index;
      if(g>=cost[i])return;
      cost[i]=g;from[i]=previous;edge[i]=via;
      Q.push({node,g,f:g+heuristic(node,target)});
    }
    let best=Infinity,endpoint=-1,direct=null;
    for(let link of starts){
      const e=link.edge;
      for(let node of [e.a,e.b]){
        let g=link.score*2.9+heuristic(link.pos,node);
        if(car&&(e.road.flags&1)&&e.a===node&&link.t>.12){
          if(strict&&source.level===passage(e)&&Number.isInteger(source.level))continue;
          g+=strict?90:15;
        }
        if(g<cost[node.index]){
          initial.set(node.index,link.pos);
          offer(node,g,e,-1);
        }
      }
      for(let end of ends)if(e===end.edge && (!car||!(e.road.flags&1)||link.t<=end.t)){
        const d=(link.score+end.score)*2.9+distance(link.pos,end.pos);
        if(d<best){best=d;direct=[link.pos,end.pos]}
      }
    }
    for(let link of ends){
      const e=link.edge;
      for(let node of [e.a,e.b]){
        let g=link.score*2.9+heuristic(link.pos,node);
        if(car&&(e.road.flags&1)&&e.b===node&&link.t<.88)g+=strict?60:14;
        if(g<(finish.get(node.index)?.g??Infinity))finish.set(node.index,{g,pos:link.pos});
      }
    }
    while(Q.a.length){
      const {node,g,f}=Q.pop(),i=node.index;
      if(f>=best)break;
      if(closed[i])continue;
      closed[i]=1;
      let end=finish.get(i);
      if(end&&g+end.g<best){
        best=g+end.g;endpoint=i;
      }
      const prev=from[i]<0?null:w.nodesList[from[i]];
      for(let e of node.edges) {
        if(!passable(e,car,strict))continue;
        const backwards=car&&e.b===node&&!!(e.road.flags&1);
        if(backwards&&strict)continue;
        const next=otherEnd(e,node);
        if(closed[next.index])continue;
        let extra=0;
        if(car&&prev&&node.edges.length>2){
          const a=Math.abs(angDif(oriented(edge[i],prev),oriented(e,node)));
          extra=a>2.65?23:a>.86?3:.1;
        }
        offer(next,g+e.len*factor(e,car,strict,backwards)+extra,e,i);
      }
    }
    if(endpoint===-1)return direct;
    const path=[finish.get(endpoint).pos];
    let last=endpoint;
    for(let i=endpoint;i!==-1;i=from[i]){
      const node=w.nodesList[i];
      path.push(via({x:node.x,z:node.z},edge[i]));
      last=i;
    }
    path.push(initial.get(last));
    return path.reverse();
  }
  // Split long indoor trips at open cross-aisles. A single local search
  // from the back of the hypermarket can exhaust its budget among shelves.
  mallWalk(a,b){
    if(this.lineClear(a,b,.368,Infinity))return [a,b];
    const [u,v]=local(a.x,a.z),[x,z]=local(b.x,b.z);
    if(v>z)return this.mallWalk(b,a).reverse();
    const path=[a];
    if(v< -60&&z> -58){
      const lane=closestAisle(marketAisles,u);
      const cross=closestAisle([-127.6,-114,-94,-76,-58],v);
      if(cross< -58)path.push(mallPoint(lane,cross));
      path.push(mallPoint(lane,-58));
    }
    if(v< -41&&z> -41||v< -30.8&&z> -20.3&&Math.abs(u-x)>50){
      const lane=closestAisle(passages,x);
      const checkout=mallPoint(lane,-58);
      if(v< -51&&distance(path.at(-1),checkout)>1)path.push(checkout);
      if(v>=-51&&Math.abs(u-lane)>35)path.push(mallPoint(clamp(u,-12,134),-44.3));
      path.push(mallPoint(lane,-44.3));
    }
    return this.unblock([...path,b],false);
  }
  // The street graph ends at the forecourt. Join it to the actual door
  // axis and solve the rest on foot among the shop partitions and tables.
  mallRoute(source,target,car){
    const fromGarage=source.level===GARAGE;
    const toGarage=target.level===GARAGE;
    if(toGarage&&fromGarage)return this.unblock([source,target],car);
    if(toGarage)return this.mallRoute(target,source,car).reverse();
    const fromInside=!fromGarage&&inCentre(this.w,source.x,source.z);
    const toInside=inCentre(this.w,target.x,target.z);
    if(!fromInside&&!toInside&&!fromGarage)return;
    if(fromGarage){
      const [u,v]=local(source.x,source.z);
      if(onRamp(u,v)){
        const crest=mallPoint(u,ramp.top-1);
        return [source,...this.route(crest,target,car)];
      }
      if(toInside||v<0){
        const walk=closestAisle(walks,u),x=walk+(u<walk?-.94:.94);
        const base=mallPoint(x,3,GARAGE),top=mallPoint(x,walkTop,GARAGE);
        const start=mallPoint(x,walkTop-1.6);
        const path=v<0?[source]:this.unblock([source,base],car);
        return [...path,top,...this.route(start,target,false)];
      }
      const exit=mallPoint(-28,19);
      const path=[source];
      if(v>32&&u>16)path.push(mallPoint(15*Math.round(u/15),19,GARAGE));
      path.push(mallPoint(-25,19,GARAGE));
      return [...this.unblock(path,car),...this.route(exit,target,car)];
    }
    if(fromInside&&toInside)return this.mallWalk(source,target);
    const outside=fromInside?target:source;
    const [u,v]=entries[local(outside.x,outside.z)[0]<58?0:1];
    const door=mallPoint(u,v+3.3),aisle=mallPoint(u,-16.9);
    if(fromInside)return [...this.mallWalk(source,aisle),...this.route(door,target,false)];
    return [...this.route(source,door,car),...this.mallWalk(aisle,target)];
  }
  route(source,target,car=false){
    if(this.w.minho){
      const mall=this.mallRoute(source,target,car);
      if(mall)return mall;
    }
    if(!car){
      const a=pitchGate(source),b=pitchGate(target);
      if(a||b){
        if(this.lineClear(source,target,.37,156))return [{x:source.x,z:source.z},{x:target.x,z:target.z}];
        if(a!==b){
          const through=this.route(a||source,b||target,false);
          if(a)through.unshift({x:source.x,z:source.z});
          if(b)through.push({x:target.x,z:target.z});
          return through;
        }
      }
    }
    let path=null;
    const direct=distance(source,target);
    if(direct>1.3&&!this.lineClear(source,target,car?1:.27,car?35:26)){
      const candidates=this.search(source,target,car,true);
      path=candidates;
      if(car&&(!path||totalLength(path)>direct*3.3+300||distance(path[0],source)>54||distance(path.at(-1),target)>50)){
        const alt=this.search(source,target,true,false);
        if(alt&&(!path||totalLength(alt)<totalLength(path)||distance(path[0],source)>54||distance(path.at(-1),target)>50))path=alt;
      }
      if(!path&&car)path=this.search(source,target,false,true);
    }
    let out=[{x:source.x,z:source.z,level:source.level}];
    if(path)for(let p of path){
      if(p&&distance(out.at(-1),p)>.55)out.push(p);
    }
    // A final walking leg handles the pedestrian precincts and courtyards.
    if(car&&path&&distance(out.at(-1),target)>11){
      const last=out.at(-1);
      const walk=this.route(last,target,false);
      return this.unblock(out.concat(walk.slice(1)),true);
    }
    out.push({x:target.x,z:target.z});
    return this.unblock(out,car);
  }
  // A road axis can clip the corner of a wall or run along a raised
  // feature. Locally route around the obstruction without leaving a
  // disconnected section of the graph or changing the rest of the trip.
  unblock(path,drive){
    let out=[path[0]],i=1;
    const min=drive?1.12:.368;
    const level=path[0].level===GARAGE?GARAGE:null;
    const valid=q=>this.w.infra.separates(q.x,q.z,q.level)||!this.w.blocked(q.x,q.z,min,0,true,level)&&!this.w.water(q.x,q.z);
    while(i<path.length){
      let end=path[i],start=out.at(-1);
      if(valid(end)&&this.lineClear(start,end,min,Infinity)){
        out.push(end);i++;continue;
      }
      while(i+1<path.length&&!valid(end))end=path[++i];
      if(!valid(end)){out.push(end);i++;continue}
      const span=distance(start,end);
      let way=null;
      // Most discrepancies are at the edge of a road. A small sideways
      // adjustment is cheaper than an extra search through the street graph.
      if(span>.05){
        const dx=(end.z-start.z)/span,dz=(start.x-end.x)/span;
        for(let shift of [1,-1,2,-2,3.8,-3.8,6.6,-6.6]){
          const q={x:(start.x+end.x)*.5+dx*shift,z:(start.z+end.z)*.5+dz*shift,level};
          if(valid(q)&&this.lineClear(start,q,min,Infinity)&&this.lineClear(q,end,min,Infinity)){
            way=[q,end];break;
          }
        }
      }
      if(!way&&span<175)way=this.detour(start,end,min);
      // A coarse cell can jump right over a car-width opening. Resolve the
      // alignment finely before falling back to pedestrian-only access.
      if(!way&&drive&&span<80)way=this.detour(start,end,1.072,.36);
      if(!way&&drive&&span<175)way=this.detour(start,end,.385);
      if(way)out.push(...way);
      else out.push(end);
      i++;
    }
    return out;
  }
  detour(a,b,r,step=r>.7?1.75:.972){
    const Q=new Queue(),seen=new Map(),dx=[1,1,0,-1,-1,-1,0,1],dz=[0,1,1,1,0,-1,-1,-1];
    const level=a.level===GARAGE?GARAGE:null;
    Q.push({x:a.x,z:a.z,u:0,v:0,g:0,f:0,parent:null,level});
    seen.set(0,0);
    for(let i=0;i<3200&&Q.a.length;i++){
      const n=Q.pop();
      if(n.g>seen.get(n.u*2048+n.v))continue;
      if(distance(n,b)<step*4.4&&this.lineClear(n,b,r,Infinity)){
        const route=[b];
        let q=n;
        while(q.parent){
          if(!this.lineClear(q.parent,route.at(-1),r,Infinity))route.push({x:q.x,z:q.z,level});
          q=q.parent;
        }
        return route.reverse();
      }
      for(let j=0;j<8;j++){
        const u=n.u+dx[j],v=n.v+dz[j],key=u*2048+v;
        const g=n.g+step*(j%2?1.414214:1);
        if((seen.get(key)??Infinity)<=g)continue;
        const x=a.x+u*step,z=a.z+v*step;
        if(this.w.blocked(x,z,r,0,true,level)||this.w.water(x,z)){seen.set(key,-1);continue}
        if(!this.lineClear(n,{x,z,level},r,Infinity))continue;
        seen.set(key,g);
        Q.push({x,z,u,v,g,f:g+Math.hypot(x-b.x,z-b.z)*1.13,parent:n,level});
      }
    }
    return null;
  }
  lineClear(a,b,r,max){
    const d=distance(a,b);
    if(d>max)return false;
    const step=r>.6?.447:.363;
    for(let j=step*.5;j<d;j+=step){
      const x=mix(a.x,b.x,j/d),z=mix(a.z,b.z,j/d);
      if(this.w.infra.separates(x,z,b.level))continue;
      if(this.w.blocked(x,z,r,0,true,b.level)||this.w.water(x,z))return false;
    }
    return true;
  }
}
function nearestOn(p,e){return nearest(p.x,p.z,e.ax,e.az,e.bx,e.bz)}
export function totalLength(path){
  let L=0;
  for(let i=1;i<path.length;i++)L+=distance(path[i-1],path[i]);
  return L;
}
export class Navigator{
  constructor(w){
    this.router=new Router(w);
    this.route=[];this.target=null;this.left=0;this.last=null;this.timer=0;
  }
  update(pos,target,driving,dt,force=false){
    if(!target){this.route.length=0;this.target=null;this.left=0;return}
    this.timer-=dt;
    let need=force||this.target!==target||driving!==this.driving||this.route.length<2;
    if(!need){
      const route=this.route;
      let best=Infinity,k=0;
      for(let i=1;i<Math.min(route.length,15);i++){
        const d=span(pos,route[i-1],route[i]);
        if(d<best){best=d;k=i}
      }
      if(k>1)route.splice(0,k-1);
      const far=distance(this.last,pos);
      if(best>(driving?12:6)||far>90||this.timer<=0&&far>10)need=true;
      else {
        const p=route[0];
        p.x=pos.x;p.z=pos.z;
        if(route.length>2&&distance(route[1],pos)<(driving?5:1.9))route.splice(1,1);
      }
    }
    if(need){
      this.target=target;this.driving=driving;
      this.route=this.router.route(pos,target,driving);
      this.last={x:pos.x,z:pos.z};
      this.timer=1.53;
    }
    this.left=totalLength(this.route);
  }
}

