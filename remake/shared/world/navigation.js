import {novaRoute} from './sites/novaWalk.js';
import {MUNICIPAL,MAIO,localField} from './sites/pitches.js';
import {GARAGE,entries,inCentre,local,onRamp,ramp,walks,belt,xy} from './sites/minhocenter.js';
import {marketAisles,passages} from './sites/minhoRetail.js';
import {parqueRoute} from './sites/bragaWalk.js';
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
  if(k>=10||edge.road.gated)return false;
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
function makeSearchState(N){
  return {cost:new Float64Array(N),from:new Int32Array(N),seen:new Uint32Array(N),edge:new Array(N),stamp:0};
}
const pointKey=p=>`${p.x},${p.z},${p.level??''}`;
export class Router{
  constructor(world){
    this.w=world;
    this.state=makeSearchState(world.nodesList.length);
    this._hn=new Int32Array(4096);
    this._hf=new Float64Array(4096);
    this._hg=new Float64Array(4096);
    this._batch=null;
  }
  // Reuse nearest-link lookups, single-source Dijkstra trees, and pure
  // clearance checks across bulk offline route sweeps without affecting runtime.
  withBatch(fn){
    const prev=this._batch;
    const N=this.w.nodesList.length;
    this._batch={
      links:new Map(),trees:new Map(),pool:[],
      clear:new Map(),valid:new Map(),detour:new Map(),
      validNode:new Uint8Array(N*4),
      noTree:false,
    };
    try{return fn(this._batch);}
    finally{this._batch=prev;}
  }
  _push(size,idx,f,g){
    let hn=this._hn,hf=this._hf,hg=this._hg;
    if(size===hn.length){
      const cap=size*2;
      const nn=new Int32Array(cap),nf=new Float64Array(cap),ng=new Float64Array(cap);
      nn.set(hn);nf.set(hf);ng.set(hg);
      hn=this._hn=nn;hf=this._hf=nf;hg=this._hg=ng;
    }
    let i=size;
    while(i>0){
      const p=(i-1)>>1;
      if(hf[p]<=f)break;
      hn[i]=hn[p];hf[i]=hf[p];hg[i]=hg[p];i=p;
    }
    hn[i]=idx;hf[i]=f;hg[i]=g;
    return size+1;
  }
  _pop(size){
    const hn=this._hn,hf=this._hf,hg=this._hg,last=size-1;
    if(last>0){
      const vn=hn[last],vf=hf[last],vg=hg[last];
      let i=0;
      while(i*2+1<last){
        let j=i*2+1;
        if(j+1<last&&hf[j+1]<hf[j])j++;
        if(hf[j]>=vf)break;
        hn[i]=hn[j];hf[i]=hf[j];hg[i]=hg[j];i=j;
      }
      hn[i]=vn;hf[i]=vf;hg[i]=vg;
    }
    return last;
  }
  nearestLinks(p,car,strict){
    const batch=this._batch,cacheKey=batch&&`${pointKey(p)}|${car?1:0}|${strict?1:0}`;
    if(batch){const hit=batch.links.get(cacheKey);if(hit)return hit;}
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
    // On the campus a second choice can already be on the other side of
    // a planted divider. Keep tied junctions, but snap to the nearest lane.
    const tolerance=car&&this.w.region==='tecmaia' ? .1 : car?38:29;
    const res=out.filter((v,i)=>i<8&&v.score<out[0].score+tolerance);
    if(batch)batch.links.set(cacheKey,res);
    return res;
  }
  _collectEnds(ends,car,strict){
    const finish=new Map();
    for(let link of ends){
      const e=link.edge;
      for(let node of [e.a,e.b]){
        let g=link.score*2.9+heuristic(link.pos,node);
        if(car&&strict&&this.w.region==='tecmaia'&&(e.road.flags&1)&&e.b===node&&link.t<1-1e-6)continue;
        if(car&&(e.road.flags&1)&&e.b===node&&link.t<.88)g+=strict?60:14;
        if(g<(finish.get(node.index)?.g??Infinity))finish.set(node.index,{g,pos:link.pos});
      }
    }
    return finish;
  }
  _expand(state,source,target,car,strict,starts,finish,best,direct){
    const {w}=this,{nodesList}=w,{cost,seen,from,edge}=state;
    if(state.stamp>=0xfffffffe){seen.fill(0);state.stamp=0;}
    const openMark=++state.stamp,closedMark=++state.stamp;
    const initial=new Map();
    let hSize=0;
    const offer=(ni,g,f,viaEdge,previous)=>{
      const m=seen[ni];
      if(m>=openMark&&(m===closedMark||g>=cost[ni]))return;
      seen[ni]=openMark;cost[ni]=g;from[ni]=previous;edge[ni]=viaEdge;
      hSize=this._push(hSize,ni,f,g);
    };
    for(let link of starts){
      const e=link.edge;
      for(let node of [e.a,e.b]){
        let g=link.score*2.9+heuristic(link.pos,node);
        if(car&&strict&&w.region==='tecmaia'&&(e.road.flags&1)&&e.a===node&&link.t>1e-6)continue;
        if(car&&(e.road.flags&1)&&e.a===node&&link.t>.12){
          if(strict&&source.level===passage(e)&&Number.isInteger(source.level))continue;
          g+=strict?90:15;
        }
        const ni=node.index;
        if(seen[ni]<openMark||g<cost[ni]){
          initial.set(ni,link.pos);
          offer(ni,g,target?g+heuristic(node,target):g,e,-1);
        }
      }
    }
    let endpoint=-1;
    while(hSize>0){
      const i=this._hn[0],f=this._hf[0],g=this._hg[0];
      hSize=this._pop(hSize);
      if(target&&f>=best)break;
      if(seen[i]===closedMark)continue;
      seen[i]=closedMark;
      if(finish){
        const end=finish.get(i);
        if(end&&g+end.g<best){best=g+end.g;endpoint=i;}
      }
      const node=nodesList[i];
      const prev=from[i]<0?null:nodesList[from[i]];
      const edges=node.edges;
      for(let k=0;k<edges.length;k++){
        const e=edges[k];
        if(!passable(e,car,strict))continue;
        const backwards=car&&e.b===node&&!!(e.road.flags&1);
        if(backwards&&strict)continue;
        const next=otherEnd(e,node),ni=next.index;
        if(seen[ni]===closedMark)continue;
        let extra=0;
        if(car&&prev&&edges.length>2){
          const a=Math.abs(angDif(oriented(edge[i],prev),oriented(e,node)));
          extra=a>2.65?23:a>.86?3:.1;
        }
        const ng=g+e.len*factor(e,car,strict,backwards)+extra;
        offer(ni,ng,target?ng+heuristic(next,target):ng,e,i);
      }
    }
    return {initial,endpoint,best,direct,closedMark};
  }
  _rebuild(state,initial,finish,endpoint,direct){
    if(endpoint===-1)return direct;
    const {nodesList}=this.w,{from,edge}=state;
    const path=[finish.get(endpoint).pos];
    let last=endpoint;
    for(let i=endpoint;i!==-1;i=from[i]){
      const node=nodesList[i];
      const pt=via({x:node.x,z:node.z},edge[i]);
      if(this._batch&&pt.level===undefined)pt._nid=i;
      path.push(pt);
      last=i;
    }
    path.push(initial.get(last));
    return path.reverse();
  }
  searchTree(source,car,strict=true,state=makeSearchState(this.w.nodesList.length)){
    const starts=this.nearestLinks(source,car,strict);
    if(!starts.length)return {state,starts,initial:null,closedMark:0};
    const {initial,closedMark}=this._expand(state,source,null,car,strict,starts,null,Infinity,null);
    return {state,starts,initial,closedMark};
  }
  queryTree(tree,target,car,strict=true){
    if(!tree.starts.length)return null;
    const ends=this.nearestLinks(target,car,strict);
    if(!ends.length)return null;
    let best=Infinity,direct=null,endpoint=-1;
    for(let link of tree.starts){
      const e=link.edge;
      for(let end of ends)if(e===end.edge&&(!car||!(e.road.flags&1)||link.t<=end.t)){
        const d=(link.score+end.score)*2.9+distance(link.pos,end.pos);
        if(d<best){best=d;direct=[link.pos,end.pos];}
      }
    }
    const finish=this._collectEnds(ends,car,strict);
    const {seen,cost}=tree.state,mark=tree.closedMark;
    for(const [i,end] of finish){
      if(seen[i]===mark&&cost[i]+end.g<best){best=cost[i]+end.g;endpoint=i;}
    }
    return this._rebuild(tree.state,tree.initial,finish,endpoint,direct);
  }
  search(source,target,car,strict=true){
    const batch=this._batch;
    if(batch&&!batch.noTree){
      const key=`${pointKey(source)}|${car?1:0}|${strict?1:0}`;
      let tree=batch.trees.get(key);
      if(tree){
        batch.trees.delete(key);batch.trees.set(key,tree);
      }else{
        let state;
        if(batch.pool.length<8){state=makeSearchState(this.w.nodesList.length);batch.pool.push(state);}
        else{
          const oldest=batch.trees.keys().next().value;
          state=batch.trees.get(oldest).state;
          batch.trees.delete(oldest);
        }
        tree=this.searchTree(source,car,strict,state);
        batch.trees.set(key,tree);
      }
      return this.queryTree(tree,target,car,strict);
    }
    const starts=this.nearestLinks(source,car,strict);
    const ends=this.nearestLinks(target,car,strict);
    if(!starts.length||!ends.length)return null;
    let best=Infinity,direct=null;
    for(let link of starts){
      const e=link.edge;
      for(let end of ends)if(e===end.edge && (!car||!(e.road.flags&1)||link.t<=end.t)){
        const d=(link.score+end.score)*2.9+distance(link.pos,end.pos);
        if(d<best){best=d;direct=[link.pos,end.pos]}
      }
    }
    const finish=this._collectEnds(ends,car,strict);
    const {initial,endpoint}=this._expand(this.state,source,target,car,strict,starts,finish,best,direct);
    return this._rebuild(this.state,initial,finish,endpoint,direct);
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
  mallRoute(source,target,car,descending=false){
    const fromGarage=source.level===GARAGE;
    const toGarage=target.level===GARAGE;
    if(toGarage&&fromGarage)return this.unblock([source,target],car);
    if(toGarage)return this.mallRoute(target,source,car,true).reverse();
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
        const riding=belt(u,v);
        const walk=riding||walks.reduce((a,b)=>Math.abs(a.door-u)<Math.abs(b.door-u)?a:b);
        const lane=riding?v:walk.v+walk.hand*(descending?.94:-.94);
        const top=mallPoint(walk.top,lane,GARAGE);
        const start=mallPoint(walk.top-walk.hand*2,lane);
        const path=riding?[source]:this.unblock([source,...(v>1?[mallPoint(walk.door,4,GARAGE)]:[]),
          mallPoint(walk.door,lane,GARAGE)],car);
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
    if(!car&&this.w.interiorExit){
      const exit=this.w.interiorExit(source);
      if(exit)return [source,...exit.slice(0,-1),...this.route(exit.at(-1),target,false)];
    }
    if(this.w.nova){
      const path=novaRoute(this,source,target,car);
      if(path)return path;
    }
    if(this.w.parque){
      const path=parqueRoute(this,source,target,car);
      if(path)return path;
    }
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
    if(direct>1.3&&(car&&this.w.region==='tecmaia'||!this.lineClear(source,target,car?1:.27,car?35:26))){
      path=this.search(source,target,car,true);
      // One-way exits can require a long loop. Relaxing direction rules just
      // because the loop is long can send cars straight back up the exit.
      if(car&&(!path||distance(path[0],source)>54||distance(path.at(-1),target)>50)){
        path=this.search(source,target,true,false)??path;
      }
      if(!path&&car)path=this.search(source,target,false,true);
    }
    let out=[{x:source.x,z:source.z,level:source.level}];
    if(path)for(let p of path){
      if(p&&distance(out.at(-1),p)>.55)out.push(p);
    }
    // A final walking leg handles the pedestrian precincts and courtyards.
    if(car&&path&&distance(out.at(-1),target)>11){
      const last=out.at(-1),batch=this._batch;
      let walk;
      if(batch){
        const prev=batch.noTree;batch.noTree=true;
        try{walk=this.route(last,target,false);}finally{batch.noTree=prev;}
      }else walk=this.route(last,target,false);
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
    const batch=this._batch;
    const modeSlot=(drive?2:0)|(level===GARAGE?1:0);
    const valid=q=>{
      if(!batch)return this.w.infra.separates(q.x,q.z,q.level)||!this.w.blocked(q.x,q.z,min,0,true,level)&&!this.w.water(q.x,q.z);
      const nid=q._nid;
      if(nid!==undefined){
        const slot=nid*4+modeSlot,v=batch.validNode[slot];
        if(v)return v===2;
        const ok=this.w.infra.separates(q.x,q.z,undefined)||!this.w.blocked(q.x,q.z,min,0,true,level)&&!this.w.water(q.x,q.z);
        batch.validNode[slot]=ok?2:1;
        return ok;
      }
      const k=`${pointKey(q)}|${modeSlot}`;
      let hit=batch.valid.get(k);
      if(hit===undefined){
        hit=this.w.infra.separates(q.x,q.z,q.level)||!this.w.blocked(q.x,q.z,min,0,true,level)&&!this.w.water(q.x,q.z);
        batch.valid.set(k,hit);
      }
      return hit;
    };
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
      // The kitchen aisle and reception openings can fall between coarse cells.
      if(!way&&!drive&&span<80&&this.w.region==='tecmaia')way=this.detour(start,end,min,.36);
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
    const batch=this._batch;
    const dKey=batch&&`${a.x},${a.z},${a.level===GARAGE?1:0},${b.x},${b.z}|${r}|${step}`;
    if(batch&&batch.detour.has(dKey))return batch.detour.get(dKey);
    const save=res=>{if(batch)batch.detour.set(dKey,res);return res;};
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
        return save(route.reverse());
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
    return save(null);
  }
  lineClear(a,b,r,max){
    const d=distance(a,b);
    if(d>max)return false;
    const batch=max===Infinity?this._batch:null;
    let key;
    if(batch){
      const rTag=r===1.12?0:r===.368?1:r===1.072?2:r===.385?3:-1;
      key=rTag>=0&&a._nid!==undefined&&b._nid!==undefined&&b.level===undefined
        ?(a._nid*131072+b._nid)*4+rTag
        :`${a.x},${a.z},${b.x},${b.z},${b.level??''}|${r}`;
      const hit=batch.clear.get(key);
      if(hit!==undefined)return hit;
    }
    const step=r>.6?.447:.363;
    for(let j=step*.5;j<d;j+=step){
      const x=mix(a.x,b.x,j/d),z=mix(a.z,b.z,j/d);
      if(this.w.infra.separates(x,z,b.level))continue;
      if(this.w.blocked(x,z,r,0,true,b.level)||this.w.water(x,z)){
        if(batch)batch.clear.set(key,false);
        return false;
      }
    }
    if(batch)batch.clear.set(key,true);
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

