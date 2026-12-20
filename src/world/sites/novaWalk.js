import {atNova,point,floorNo,local,runs,onRun} from './nova.js';
import {markWalls,indoorWalk,snapCell} from './indoorWalk.js';

const width=720,size=width*320;
const index=(u,v,l)=>l*size+Math.round(2*v+256)*width+Math.round(2*u+336);
const position=i=>point(i%width/2-168,Math.floor(i%size/width)/2-128,Math.floor(i/size));
function plan(w){
  if(w.nova.grid)return w.nova.grid;
  const walls=new Uint8Array(size*3),links=new Map();
  markWalls(walls,w.nova.barriers,index);
  // Close the doorway to the indoor search. Link the landings using the
  // correct travel lane, never a vertical shortcut between stacked points.
  for(let u=5;u<=11.5;u+=.5)walls[index(u,-22,0)]=1;
  for(const q of runs)for(const dir of [-1,1]){
    const lane=q.v+(q.stairs?0:dir*q.dir);
    const end=k=>index(q.u+k*q.dir*8,lane,q.l+Number(k>0));
    links.set(end(-dir),end(dir));
  }
  return w.nova.grid={walls,links};
}
function walk(router,a,b){
  if(a.level===b.level&&router.lineClear(a,b,.36,Infinity))return [a,b];
  const grid=plan(router.w);
  const snap=p=>{
    const [u,v]=local(p.x,p.z),l=floorNo(p.level),q=onRun(u,v,l);
    if(q)return index(q.u+(q.l===l?-8:8)*q.dir,q.v+(q.stairs?0:Math.sign(v-q.v)),l);
    const origin=index(u,v,l);
    return snapCell(origin,grid.walls,width,size,i=>router.lineClear(p,position(i),.305,3));
  };
  return indoorWalk(router,a,b,grid,width,size,position,snap);
}
export function novaRoute(router,a,b,car){
  const from=atNova(router.w,a),to=atNova(router.w,b);
  if(!from&&!to)return;
  if(from&&to)return walk(router,a,b);
  const door=point(8,-18),lobby=point(8,-26);
  if(from)return [...walk(router,a,lobby),...router.route(door,b,false)];
  return [...router.route(a,door,car),...walk(router,lobby,b)];
}
