import {markWalls,indoorWalk,snapCell} from './indoorWalk.js';
import {inParque,parkingLevel,parkingAt,point,UPPER,local,banks,bankAt,riding} from './bragaParque.js';

// Two aligned half-metre grids. Build them only when someone asks for a
// route, using the same wall and fixture rectangles as the collision index.
const width=424,size=width*600;
const index=(u,v,l)=>l*size+Math.round(v*2+406)*width+Math.round(u*2+4);
const position=i=>point(i%width/2-2,Math.floor(i%size/width)/2-203,i>=size?UPPER:null);
const cache=new WeakMap();
function plan(w){
  if(cache.has(w))return cache.get(w);
  const walls=new Uint8Array(size*2),links=new Map();
  markWalls(walls,w.parque.barriers,index);
  // Terminate the grid at the entrances rather than finding a shortcut
  // around the building. A vertical edge always follows the appropriate lane.
  for(let v=-12;v<=12;v+=.5)walls[index(0,v,0)]=1;
  for(let u=58;u<=66;u+=.5)walls[index(u,-197,1)]=1;
  for(const b of banks)for(const dir of [-1,1]){
    const landing=k=>index(...b.at(k*(b.length/2+1),-dir),k>0?1:0);
    links.set(landing(-dir),landing(dir));
  }
  const grid={walls,links};
  cache.set(w,grid);
  return grid;
}
function walk(router,a,b){
  const clear=(p,q)=>router.lineClear(p,q,.36,Infinity);
  if(a.level===b.level&&clear(a,b))return [a,b];
  const {walls,links}=plan(router.w);
  const snap=p=>{
    const [u,v]=local(p.x,p.z),l=p.level===UPPER?1:0;
    const hit=bankAt(u,v);
    if(riding(hit,p.level))return index(...hit.q.at((l?1:-1)*(hit.q.length/2+1),Math.sign(hit.lane)),l);
    const origin=index(u,v,l);
    return snapCell(origin,walls,width,size,i=>router.lineClear(p,position(i),.305,3));
  };
  return indoorWalk(router,a,b,{walls,links},width,size,position,snap);
}
export function parqueRoute(router,a,b,car){
  // The lift has two doors on Piso 1. Its south door serves the car park.
  const parked=p=>p.level===parkingLevel&&parkingAt(p.x,p.z,p.level);
  if(parked(a)||parked(b)){
    if(!parked(a))return parqueRoute(router,b,a,car).reverse();
    if(parked(b))return router.unblock([a,b],car);
    const [u,v]=local(a.x,a.z),lane=u<114?105:u>138?147:126;
    const at=(x,z)=>point(x,z,parkingLevel);
    if(!car&&inParque(router.w,b.x,b.z)){
      return [a,at(lane,v),at(lane,-80),at(144.5,-80),at(144.5,-83.85),
        ...walk(router,point(144.5,-83.85),b)];
    }
    const exit=point(126,99);
    return [a,at(lane,v),at(lane,76),at(126,76),at(126,93),exit,point(62,99),
      ...router.route(point(62,96),b,car)];
  }
  const from=inParque(router.w,a.x,a.z),to=inParque(router.w,b.x,b.z);
  if(!from&&!to)return;
  if(from&&to)return walk(router,a,b);
  const outside=from?b:a;
  const north=local(outside.x,outside.z)[1]<-158;
  const door=north?point(62,-200):point(-3,0);
  const lobby=north?point(62,-193,UPPER):point(8,0);
  if(from)return [...walk(router,a,lobby),...router.route(door,b,false)];
  return [...router.route(a,door,car),...walk(router,lobby,b)];
}
