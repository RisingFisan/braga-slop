import * as T from 'three';
import {clamp,dist2,distance,mix,heading,angDif,metres} from './math.js';

function sample(route,m){
  for(let i=1;i<route.length;i++){
    let p=route[i-1],q=route[i],d=distance(p,q);
    if(m<d&&d>.001){
      let t=m/d;
      return {x:mix(p.x,q.x,t),z:mix(p.z,q.z,t),level:q.level};
    }
    m-=d;
  }
  return route.at(-1);
}

function bearing(p,q){return heading(q.x-p.x,q.z-p.z)}

export function guidance(pos,nav,w,lap){
  const route=nav.route;
  if(route.length<2||nav.left<19)return null;
  let front=sample(route,12),prev=sample(route,4);
  const a=bearing(pos,front);
  if(Math.abs(angDif(pos.a,a))>2.42&&Math.abs(pos.speed)>1.2)return {text:'Turn around',dir:3,detail:metres(nav.left)+' left'};
  const span=lap?15:10;
  for(let j=span;j<Math.min(145,nav.left-7);j+=lap?7:4.5){
    const point=sample(route,j),next=sample(route,j+span);
    const delta=angDif(bearing(prev,point),bearing(point,next));
    if(Math.abs(delta)>(lap?.26:.585)&&distance(prev,point)>2.35&&distance(point,next)>2.43){
      const road=lap?null:w.nearestRoad(next.x,next.z,{maxKind:5,named:true,limit:13});
      const turn=Math.abs(delta)>2.54?3:delta>0?1:-1;
      return {text:metres(j),dir:turn,detail:lap?Math.abs(delta)>.53?'Tight bend':'Bend':w.infra.routes[next.level]?.name||road?.road.name||'Next turn'};
    }
    const last=sample(route,Math.max(3,j-span*.44));prev=last;
  }
  const exit=nav.driving&&!lap&&nav.left<83&&w.nearestRoad(route.at(-1).x,route.at(-1).z,{maxKind:5,limit:16})===null;
  return {text:metres(nav.left),dir:0,detail:exit?'Park nearby':lap?'Lap remaining':'Continue'};
}

// Project a small number of chevrons onto the next part of the route. The
// height of each corner is sampled separately, including bridge surfaces.
export class Guide {
  constructor(scene,world){
    this.w=world;
    const g=new T.BufferGeometry();
    this.vertices=new T.BufferAttribute(new Float32Array(12*6*3),3).setUsage(T.DynamicDrawUsage);
    const color=new Float32Array(12*6*3);
    const c=new T.Color(),indices=[];
    for(let i=0;i<12;i++){
      const n=i*6;
      for(let j=0;j<6;j++){
        c.set(0xffcd39).lerp(new T.Color(0xfffae7),j===1?.26:.04);
        c.toArray(color,(n+j)*3);
      }
      indices.push(n,n+1,n+4,n,n+4,n+5,n+1,n+2,n+3,n+1,n+3,n+4);
    }
    g.setAttribute('position',this.vertices);g.setAttribute('color',new T.BufferAttribute(color,3));
    g.setIndex(indices);g.setDrawRange(0,0);
    this.mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.83,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
    this.mesh.visible=false;this.mesh.frustumCulled=false;this.mesh.renderOrder=3;
    scene.add(this.mesh);this.last=0;this.next=0;
  }
  update(game,force=false){
    const {driver,nav,jobs,data,t}=game;
    const active=data.pins&&nav.route.length>1&&nav.left>(driver.driving?18:22)&&!driver.ride&&!jobs.racing;
    this.mesh.visible=!!active;
    if(!active)return;
    if(!force&&t<this.next&&this.last===nav.target)return;
    this.next=t+.065;this.last=nav.target;
    const drive=driver.driving&&nav.driving!==false;
    const width=drive?.84:.472;
    const stride=drive?8.7:4.81;
    const start=drive?6.6:2.9;
    const road=nav.route;
    let n=0;
    const phase=nav.left%stride;
    for(let i=0;i<12;i++){
      const m=phase+i*stride;
      if(m<start||m>nav.left-(drive?7:3.36))continue;
      const p=sample(road,m);
      const q=sample(road,m+1.83);
      if(dist2(p.x,p.z,q.x,q.z)<.226)continue;
      const a=bearing(p,q),s=Math.sin(a),c=Math.cos(a);
      for(let [u,v] of [[-1,-.38],[0,.49],[1,-.38],[1,-.88],[0,.016],[-1,-.88]]){
        let x=p.x+(c*u+s*v)*width,z=p.z+(s*u-c*v)*width;
        this.vertices.setXYZ(n++,x,this.w.floor(x,z,p.level??driver.position.level??undefined)+.105,z);
      }
    }
    this.vertices.needsUpdate=true;
    this.mesh.geometry.setDrawRange(0,2*n);
  }
}

