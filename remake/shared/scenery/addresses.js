import {busRoutes} from '../jobs/transit.js';
import {avenue} from './avenues.js';
import {trace,roadPoint} from './roadpaint.js';
import {ASPHALT,SETTS,GRAVEL,CONCRETE,CHANNEL,BIKE,PATH,WOOD,STEPS,PAVEMENT,KERB,SQUARE,PRECINCT} from '../world/paving.js';
import {Spatial,inCentre,TILE} from '../world/spatial.js';
import {clamp,rng,hash,dist2,dSegment2,inside,TAU} from '../core/math.js';
import {groves,inClearing} from '../world/sites/parque.js';

// Address locations are shared across streamed cells. Compute each once so
// crossing a boundary never moves a name plate, tree or turning sign.
function put(index,kind,x,z,a,ref,scale=1){
  const q={x,z,minX:x,minZ:z,maxX:x,maxZ:z,kind,a,ref,scale};
  index.add(q,x,z);
  return q;
}
function centreBlocked(x,z){
  return x>-406&&x<-324&&z>-41&&z<-9||
    // The studium driveway and the opposite pavement have no avenue
    // planting or freestanding street-name board at the junction.
    x>2646&&x<2662&&z>-1470&&z<-1463||
    x>3851&&x<4040&&z>-584&&z<-382||
    x>60&&x<221&&z>-181&&z<-73;
}
function streetAnchor(w,r,x,z,dir,side,near=false){
  const half=r.streetSides?.[side>0?1:0]??r.width*.5;
  let rx=Math.cos(dir)*side,rz=Math.sin(dir)*side;
  let span=half+(near?.48:.868);
  span+=w.streetParking?.offset(x,z,dir,side,half)||0;
  const u=x+rx*span,v=z+rz*span;
  if(w.loadingZones?.some(p=>Math.abs(p.x-u)<13&&Math.abs(p.z-v)<13&&dSegment2(u,v,p.x,p.z,p.tx,p.tz)<3.575**2))return;
  if(centreBlocked(u,v)||w.blocked(u,v,near?.227:.47)||w.infra.openCut(u,v)||w.hydro.at(u,v))return;
  const road=w.nearestRoad(u,v,{maxKind:5,limit:Math.max(7,span+1.6)});
  if(road&&road.dist<road.road.width*.5+(near?.17:.44))return;
  const cycle=w.nearestRoad(u,v,{minKind:7,maxKind:7,limit:1.88});
  if(cycle&&cycle.dist<cycle.road.width*.5+.209)return;
  return {x:u,z:v,a:dir+(side<0?Math.PI:0)};
}
function room(w,x,z,dist,radius){
  if(w.stands?.query(x,z,1.116).length)return false;
  for(let f of w.points.query(x,z,dist)){
    const d=dist2(f.x,f.z,x,z);
    if(f.kind<2?d<dist*dist:f.kind===3?d<(radius+4.325)**2:d<radius*radius)return false;
  }
  for(const p of w.furniture.query(x,z,dist)){
    if(dist2(p.x,p.z,x,z)<(p.kind==='tree'?dist:radius)**2)return false;
  }
  for(const p of w.stores?.query(x,z,3.8)||[]){
    if(dist2(p.x,p.z,x,z)<2.57**2||p.s.x!=null&&dist2(p.s.x,p.s.z,x,z)<1.76**2)return false;
  }
  return true;
}
function plaque(w,r,x,z,dir){
  let cost=Infinity,pt;
  for(let h of w.buildings.query(x,z,12.668)){
    if(h.special||h.parts||h.store)continue;
    const ring=h.rings[0];
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
      const ax=ring[i],az=ring[i+1],bx=ring[j],bz=ring[j+1];
      const length=Math.hypot(ax-bx,az-bz);
      if(length<2.432)continue;
      const dx=(bx-ax)/length,dz=(bz-az)/length;
      const d=(ax-x)*dz-(az-z)*dx;
      if(d<1.53||d>10.9||Math.abs(dx*Math.sin(dir)-dz*Math.cos(dir))<.667)continue;
      const u=clamp((x-ax)*dx+(z-az)*dz,1.034,length-1.034);
      const f=u<length*.5?1.041:length-1.041;
      const X=ax+dx*f,Z=az+dz*f,D=Math.hypot(X-x,Z-z);
      if(D>cost||D>15.37||w.blocked(X-dz*.75,Z+dx*.75,.111))continue;
      const angle=Math.atan2(dz,dx);
      const y=Math.min(h.ground+h.height-.473,w.height(X,Z)+(h.fronts?.has(i)?3.722:2.756));
      if(y<w.height(X,Z)+2)continue;
      cost=D;pt={x:X,z:Z,a:angle,y};
    }
  }
  return pt;
}
function routeBoards(w,r,length){
  const round=!!(r.flags&8),interval=round?28:216;
  if(!r.name||length<(round?5.8:12.33)||r.track)return;
  for(let m=Math.min(32,length*.478);m<length;m+=interval*1.14){
    const q=roadPoint(r,m);
    if(w.addresses.query(q.x,q.z,interval).some(s=>s.ref.name===r.name&&Math.cos(s.a-q.dir)>-.2))continue;
    const side=round?-1:1;
    const pt=streetAnchor(w,r,q.x,q.z,q.dir,side);
    if(!pt||!room(w,pt.x,pt.z,1.98,2.213)||w.addresses.query(pt.x,pt.z,4.16).length)continue;
    // The outer edge of a divided road carries the route number. The
    // inside edge of a named rotary carries a smaller two-sided plaque.
    if(!round){
      const ext=1.505;
      pt.x+=Math.cos(q.dir)*ext;pt.z+=Math.sin(q.dir)*ext;
      if(w.blocked(pt.x,pt.z,.341)||w.infra.openCut(pt.x,pt.z))continue;
      const road=w.nearestRoad(pt.x,pt.z,{limit:8,maxKind:5});
      if(road&&road.dist<road.road.width*.5+.196)continue;
    }
    put(w.addresses,round?'street':'route',pt.x,pt.z,q.dir,r);
  }
}
function signStreet(w,r,start,group){
  const {length}=trace(r);
  if(r.kind===0||r.flags&8)return routeBoards(w,r,length);
  if(length<6.57||!r.name||r.flags&8||r.track||r.kind>=7||r.kind===4||r.kind===5||r.info&128||r.kind===0)return;
  const count=group?.old?53:group?98:109;
  const name=r.name;
  for(let at=start;at<length;at+=count*1.41){
    const p=roadPoint(r,at);
    if(!p||centreBlocked(p.x,p.z))continue;
    if(w.addresses.query(p.x,p.z,count).some(q=>q.ref.name===name&&dist2(q.x,q.z,p.x,p.z)<count*count))continue;
    if(group?.old||r.kind===6||inCentre(p.x,p.z)){
      const pt=plaque(w,r,p.x,p.z,p.dir);
      if(pt&&!w.addresses.query(pt.x,pt.z,1.768).length){
        const q=put(w.addresses,'wall',pt.x,pt.z,pt.a,r);
        q.y=pt.y;
        continue;
      }
    }
    if(r.kind===6||r.width<3.39)continue;
    const sides=r.sides;
    for(let side of [1,-1]){
      if((side===-1?sides%4:sides>>2)===2)continue;
      const pt=streetAnchor(w,r,p.x,p.z,p.dir,side,true);
      if(!pt||!room(w,pt.x,pt.z,2.1,1.966)||w.addresses.query(pt.x,pt.z,3.371).length)continue;
      put(w.addresses,'street',pt.x,pt.z,pt.a,r);
      break;
    }
  }
}
function busStop(w,o){
  const boarding=w.loadingZones?.find(p=>p.platform===o);
  if(boarding)o={...o,x:boarding.tx,z:boarding.tz};
  const near=w.nearestRoad(o.x,o.z,{maxKind:4,limit:25});
  if(!near)return;
  // Keep the mapped position along the kerb. At the end of a segment a
  // projection onto its normal can collapse several bays into one stop.
  const dir=near.segment.dir,half=near.road.width/2;
  const dx=Math.cos(dir),dz=Math.sin(dir);
  const projection=(o.x-near.x)*dx+(o.z-near.z)*dz;
  let side=projection<0?-1:1;
  const setback=Math.max(Math.abs(projection),half+.74)+(o.stop.shelter?.424:0);
  let u=setback*side-projection;
  if(near.dist<.51&&w.furniture.query(o.x+dx*u,o.z+dz*u,2.2).some(p=>p.kind==='bus')){
    side=-side;
    u=setback*side-projection;
  }
  // Local +Z points to the road. Keep any later relocation on this side.
  const q=put(w.furniture,'bus',o.x+dx*u,o.z+dz*u,dir+side*Math.PI/2,o.stop);
  q.shelter=!!o.stop.shelter;
  q.setback=setback-half;
}
// Count mapped street-tree points around one road segment. A run of six or
// more means the source has a real tree line here; the procedural row should
// not interleave with it. This is deliberately local so a gap in the source
// can still receive trees.
function mappedTrees(w,r){
  const {length}=trace(r),seen=new Set(),pts=[];
  for(let d=0;d<=length;d+=3.2){
    const p=roadPoint(r,d);
    for(const q of w.points.query(p.x,p.z,10.5)){
      if(q.kind>1||q.customTree||seen.has(q))continue;
      seen.add(q);pts.push(q);
    }
  }
  return pts;
}
function hasMappedTreeRow(w,r){
  const pts=mappedTrees(w,r);
  if(pts.length<6)return false;
  let left=0,right=0;
  const {length}=trace(r);
  for(const q of pts){
    let best=Infinity,side=0;
    for(let d=0;d<=length;d+=4){
      const p=roadPoint(r,d),nx=Math.cos(p.dir),nz=Math.sin(p.dir);
      const dx=q.x-p.x,dz=q.z-p.z,dd=dx*dx+dz*dz;
      if(dd<best){best=dd;side=Math.sign(dx*nx+dz*nz)}
    }
    if(best<=10.5**2){if(side<0)left++;else right++}
  }
  return left>=6||right>=6;
}
// Find the nearest building wall that faces the road point. The returned
// angle is the outward normal, so a bracket built along local +Z hangs over
// the pavement.
function wallAnchor(w,x,z){
  let best=null;
  for(const h of w.buildings.query(x,z,15)){
    if(h.special||h.store)continue;
    for(const ring of h.rings){
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        const ax=ring[j],az=ring[j+1],bx=ring[i],bz=ring[i+1];
        const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
        if(len<2.2)continue;
        const t=clamp(((x-ax)*dx+(z-az)*dz)/(len*len),0,1);
        const X=ax+dx*t,Z=az+dz*t,d=Math.hypot(x-X,z-Z);
        if(d<1.25||d>11.5)continue;
        let nx=-dz/len,nz=dx/len;
        if((x-X)*nx+(z-Z)*nz<0){nx=-nx;nz=-nz}
        const WX=X+nx*.24,WZ=Z+nz*.24;
        if(w.blocked(WX,WZ,.16)||w.infra.openCut(WX,WZ))continue;
        if(!seatRoom(w,WX,WZ))continue;
        if(!best||d<best.score)best={x:WX,z:WZ,a:Math.atan2(nx,nz),score:d};
      }
    }
  }
  return best;
}
function pedestrianLighting(w,r,lamps){
  const {length}=trace(r);
  if(r.name==='Avenida Central'){
    for(let d=4.5,side=-1;d<length-2;d+=24.5,side=-side){
      const p=roadPoint(r,d),u=side*(r.width*.5-.52);
      const x=p.x+Math.cos(p.dir)*u,z=p.z+Math.sin(p.dir)*u;
      if(![PAVEMENT,PRECINCT,SQUARE].includes(w.paving.typeAt(x,z)))continue;
      if(w.blocked(x,z,.3)||w.infra.openCut(x,z))continue;
      if(lamps.query(x,z,9.5).length)continue;
      put(w.furniture,'classic',x,z,p.dir,p);
      lamps.add({x,z,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    }
    return;
  }
  for(let d=6;d<length-2;d+=13.5){
    const p=roadPoint(r,d),a=wallAnchor(w,p.x,p.z);
    if(!a||lamps.query(a.x,a.z,9.5).length)continue;
    put(w.furniture,'wallLamp',a.x,a.z,a.a,p);
    lamps.add({x:a.x,z:a.z,minX:a.x,minZ:a.z,maxX:a.x,maxZ:a.z},a.x,a.z);
  }
}
// Keep a lamp on the opposite kerb from blocking its pair; only compare
// neighbours on the same side of the carriageway.
function lampOnSide(w,x,z,dir,spacing){
  const nx=Math.cos(dir),nz=Math.sin(dir);
  for(const q of w.furniture.query(x,z,spacing*.85+2.2)){
    if(q.kind!=='lamp'&&q.kind!=='classic'&&q.kind!=='wallLamp')continue;
    const dx=q.x-x,dz=q.z-z;
    if(Math.abs(dx*nx+dz*nz)>1.7)continue;
    if(Math.hypot(dx,dz)<spacing*.56)return true;
  }
  return false;
}
function seatRoom(w,x,z){
  if(w.stands?.query(x,z,1.1).length)return false;
  for(const p of w.points.query(x,z,1.45)){
    const d=dist2(p.x,p.z,x,z);
    if(p.kind<2?d<1.45**2:p.kind===3?d<(1.02+4.325)**2:d<1.02**2)return false;
  }
  for(const p of w.furniture.query(x,z,1.45)){
    if(dist2(p.x,p.z,x,z)<1.45**2)return false;
  }
  return true;
}
function addPlanting(w,r,p,lamps){
  const {length}=trace(r),town=inCentre(r.p[0],r.p[1]),classic=town||p?.classic;
  const avenue=!!p?.trees;
  let pitch=avenue?p.trees:0;
  if(r.kind>3&&r.kind!==6||r.flags&8||r.track||length<6||r.info&8||r.style===2)return;
  if(r.name==='Avenida da Liberdade'&&r.p[1]<210)return;
  if(!p&&!town&&!(r.info&64))return;
  if(r.kind===6){pedestrianLighting(w,r,lamps);return}
  const random=rng(hash(r.index,91274));
  const ow=!!(r.flags&1),median=r.kind===0;
  const mappedRow=!r.plantedSide&&hasMappedTreeRow(w,r);
  let sides=ow&&r.width>4.9?[1]:[1,-1];
  const lampSides=avenue&&r.kind===1&&length>=26?[1,-1]:sides;
  for(let side of sides){
    const sidewalk=side===-1?r.sides%4:r.sides>>2;
    if(sidewalk===2&&!median)continue;
    if(pitch>0&&!mappedRow)for(let f=Math.min(pitch*.56,5.23);f<length-1.59;f+=pitch){
      const q=roadPoint(r,f),s=streetAnchor(w,r,q.x,q.z,q.dir,side);
      if(r.plantedSide&&!r.plantedSide(q.z,side))continue;
      if(!s||!room(w,s.x,s.z,Math.min(pitch*.97,7.44),2.6))continue;
      if(median&&w.nearestRoad(s.x,s.z,{minKind:6,maxKind:9,limit:1.04}))continue;
      if(w.blocked(s.x,s.z,1.943))continue;
      const size=(.913+random()*.166)*p.size;
      put(w.furniture,'tree',s.x,s.z,q.dir,p,size);
    }
  }
  const spacing=classic?24.5:avenue?29.5:r.kind===0?45.446:35.796;
  for(let side of lampSides){
    for(let f=classic?4.5:8.5;f<length-2.37;f+=spacing){
      const q=roadPoint(r,f),s=streetAnchor(w,r,q.x,q.z,q.dir,side,true);
      if(!s||!room(w,s.x,s.z,1.9,1.55))continue;
      if(w.points.query(s.x,s.z,4.2).some(q=>q.kind===2))continue;
      if(lampOnSide(w,s.x,s.z,q.dir,spacing)||lamps.query(s.x,s.z,9.5).length)continue;
      put(w.furniture,classic?'classic':'lamp',s.x,s.z,s.a+Math.PI/2,p);
      lamps.add({x:s.x,z:s.z,minX:s.x,minZ:s.z,maxX:s.x,maxZ:s.z},s.x,s.z);
    }
  }
}
// Avenue alignments from the 2025 DGT orthophoto. The central lawns on
// either side of the bandstand have distinct breaks and double rows.
function centralTrees(w){
  const tree=(x,z,size=1.48)=>{
    if(w.blocked(x,z,.56)||w.infra.openCut(x,z))return;
    if(w.points.query(x,z,3.8).some(o=>o.kind===0))return;
    if(w.furniture.query(x,z,3.54).some(o=>o.kind==='tree'))return;
    put(w.furniture,'tree',x,z,0,null,size+.114*Math.cos(4*x-1.6*z));
  };
  const row=(x,z,n,dx,dz,size)=>{for(let k=0;k<n;k++)tree(x+dx*k,z+dz*k,size)};
  row(149.3,-188.9,2,8.64,.15,1.756);
  row(168.6,-184.1,7,7.36,-.46,1.22);
  row(219.33,-186.8,3,7.84,-.63,1.332);
  row(228.37,-176.89,2,5.723,.21,1.432);
  row(258.73,-178.71,4,9.3,-.808,1.462);
  row(292.1,-191.6,13,9.21,-.371,1.596);
  row(308.94,-181.64,2,8.79,-.528,1.563);
  row(337.29,-183.8,3,9.69,-.87,1.768);
  row(370.43,-185.91,4,9.233,-.824,1.51);
  row(211.8,-142.78,2,9.778,.61,1.469);
  row(232.49,-149.35,2,7.411,.27,1.249);
  row(232.62,-136.02,2,6.481,-.31,1.461);
  row(252.5,-153.56,3,8.289,.89,1.273);
  row(260.96,-137.4,4,9.823,-1.23,1.545);
  row(286.82,-152.874,2,5.941,-.112,1.458);
  row(308.65,-154.13,2,9.767,-.31,1.56);
  row(319.69,-149.236,2,-1.086,4.315,1.261);
  row(334.38,-157.29,2,5.41,.627,1.22);
  row(353.2,-159.771,3,7.453,.399,1.989);
  row(380.9,-153.951,4,8.421,-.848,1.538);
}
// Parque da Ponte groves. OSM maps almost no individual park trees, so the
// canopy polygons traced from the DGT 2025 orthophoto (see
// world/sites/parque.js) are sampled on a jittered grid, clearing the
// paths, the lake, buildings and the dirt clearings. Sizes are mature
// park-tree scales, matching the centralTrees rows above.
function parqueTrees(w){
  const tree=(x,z,size,seed)=>{
    if(w.blocked(x,z,1.3)||w.hydro.at(x,z)||w.infra.openCut(x,z))return;
    const road=w.nearestRoad(x,z,{maxKind:11,limit:12});
    if(road&&road.dist<road.road.width*.5+1.4)return;
    if(w.points.query(x,z,3.8).some(o=>o.kind===0))return;
    if(w.furniture.query(x,z,4.2).some(o=>o.kind==='tree'))return;
    put(w.furniture,'tree',x,z,(seed%90)*TAU/90,null,size);
  };
  for(const g of groves){
    const r=rng(g.seed*7919+13),[lo,hi]=g.size;
    let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
    for(let i=0;i<g.ring.length;i+=2){
      minX=Math.min(minX,g.ring[i]);maxX=Math.max(maxX,g.ring[i]);
      minZ=Math.min(minZ,g.ring[i+1]);maxZ=Math.max(maxZ,g.ring[i+1]);
    }
    const pitch=g.pitch;
    for(let x=minX;x<=maxX;x+=pitch)for(let z=minZ;z<=maxZ;z+=pitch){
      const u=x+r()*pitch*.72,v=z+r()*pitch*.72;
      if(g.density&&r()>g.density)continue;
      if(!inside(u,v,[g.ring])||inClearing(u,v))continue;
      tree(u,v,lo+r()*(hi-lo),(u*13+v*7)|0);
    }
  }
}
// A crossing can use a lane, a flush cycle track or a path hidden by an
// adjoining pavement polygon. Check the finished paving and the walking
// connections. Nearest centre line alone misses the wider road at a junction.
const clearSurfaces=new Set([ASPHALT,SETTS,GRAVEL,CONCRETE,CHANNEL,BIKE,PATH,WOOD,STEPS]);
export function clearGround(w,x,z,r){
  const rr=r*r;
  for(let i=Math.floor((x-r)/TILE);i<=Math.floor((x+r)/TILE);i++){
    for(let j=Math.floor((z-r)/TILE);j<=Math.floor((z+r)/TILE);j++){
      const tile=w.paving.cell(i,j);
      for(const a of tile.ramps){
        const dx=x-a.x,dz=z-a.z;
        if(Math.abs(dx*a.rz-dz*a.rx)<1.583+r&&Math.abs(dx*a.rx+dz*a.rz)<a.half+.376+r)return false;
      }
      for(const a of tile.parts){
        if(a.maxX<x-r||a.maxZ<z-r||a.minX>x+r||a.minZ>z+r||!clearSurfaces.has(a.type))continue;
        if(inside(x,z,a.rings))return false;
        for(const p of a.rings)for(let k=0,t=p.length-2;k<p.length;t=k,k+=2){
          if(dSegment2(x,z,p[k],p[k+1],p[t],p[t+1])<rr)return false;
        }
      }
    }
  }
  return true;
}
function walkRoutes(w){
  const routes=new Spatial();
  const reserve=(a,b,c,d,margin,stop)=>{
    const minX=Math.min(a,c)-margin,maxX=Math.max(a,c)+margin;
    const minZ=Math.min(b,d)-margin,maxZ=Math.max(b,d)+margin;
    routes.add({a,b,c,d,margin,stop,minX,minZ,maxX,maxZ},minX,minZ,maxX,maxZ);
  };
  // Leave a walkable strip down precincts and explicit sidewalks where the
  // road atlas draws the whole pedestrian plaza as one continuous surface.
  for(const r of w.roads){
    if(r.kind!==6&&!(r.kind===8&&r.info&36)||r.flags&6&&!r.underDeck)continue;
    for(let i=2,p=r.p;i<p.length;i+=2)reserve(p[i-2],p[i-1],p[i],p[i+1],.58);
  }
  for(const {p} of w.crosswalks)for(let i=2;i<p.length;i+=2){
    reserve(p[i-2],p[i-1],p[i],p[i+1],.864);
  }
  for(const p of w.loadingZones||[])reserve(p.x,p.z,p.tx,p.tz,3.575,p.platform.stop);
  return routes;
}
function onRoute(routes,x,z,r,q){
  for(const f of routes.query(x,z,r)){
    if(f.stop&&q.kind==='bus'&&q.ref===f.stop)continue;
    if(dSegment2(x,z,f.a,f.b,f.c,f.d)<(r+f.margin)**2)return true;
  }
  return false;
}
const SUPPORT_RADIUS={
  lamp:.121,classic:.287,wallLamp:.16,bench:.62,bin:.19,recycling:.62,
  postBox:.25,charger:.31,atm:.27,bollard:.14,tree:.714,0:.321,1:.321,8:1.71,
};
const supportRadius=q=>q.kind===2?(inCentre(q.x,q.z)?.287:.121):(SUPPORT_RADIUS[q.kind]??.15);
// Local coordinates match wayfinding.js. A direction board is drawn in the
// road's frame, a bus flag in the shelter's. Neither anchor is a support.
function fitsStreet(w,routes,q,x,z,moving=false){
  const k=q.kind;
  let a=q.a;
  if(k===7)a=w.nearestRoad(x,z,{maxKind:4,limit:32})?.segment.dir||0;
  const c=Math.cos(a||0),s=Math.sin(a||0);
  const check=(u,v,r)=>{
    const X=x+u*c-v*s,Z=z+u*s+v*c;
    if(!clearGround(w,X,Z,r)||onRoute(routes,X,Z,r,q))return false;
    if(!moving&&k!=='bus'&&k!=='direction'&&k!=='route'&&k!==7)return true;
    if(w.blocked(X,Z,r)||w.hydro.at(X,Z)||w.infra.openCut(X,Z))return false;
    return true;
  };
  if(k==='bus'){
    if(!check(q.shelter?1.914:0,.253,.13))return false;
    if(!q.shelter)return check(0,0,.131);
    if(q.ref.bin&&!check(2.471,-.076,.259))return false;
    // Cover the glass back, advertising panel, bench, poles and passenger
    // space under the canopy. Also guard the two front corners of the roof.
    for(let i=-4;i<=4;i++)for(let j=-1;j<=1;j++){
      if(!check(i*.464,j*.553,.364))return false;
    }
    return true;
  }
  if(k==='direction'){
    const road=q.ref,u=road.width*.5+.763;
    if(road.kind===0||road.flags&1&&road.width>=5.74&&road.kind<=2)return check(u,0,.357);
    if(!check(u,0,.12))return false;
    // The second post sits under the outer end of a 2.71–3.97 m board.
    for(let t=1.948;t<3.36;t+=.283)if(!check(u+t,0,.169))return false;
    return true;
  }
  if(k==='route'){
    const name=q.ref.name.replace('Avenida ','Av. ').replace('Doutor ','Dr. ');
    const a=clamp(name.length*.107+1.228,2.983,4.37)*.321;
    return check(0,0,.129)&&check(-a,0,.126)&&check(a,0,.126);
  }
  if(k===7){
    for(let i=-2;i<=2;i++)if(!check(i*.38,0,.364))return false;
    return true;
  }
  if(k==='tree'&&![PAVEMENT,KERB,SQUARE,PRECINCT].includes(w.paving.typeAt(x,z))){
    return check(0,0,.209*q.scale+.014);
  }
  if(!check(0,0,supportRadius(q)))return false;
  if(k==='tree')for(const u of [-.648,.648])for(const v of [-.648,.648])if(!check(u,v,.084))return false;
  return true;
}

const GAPS={bench:1.14,recycling:1.32,charger:.56,postBox:.56,atm:.56,bollard:.24,wallLamp:.46,bin:.46,tree:1.029,0:1.029,1:1.029,7:1.029,route:1.79,8:1.79};
const gap=q=>q.kind==='bus'?(q.shelter?2.283:.582):(GAPS[q.kind]??.426);
function available(w,placed,q,x,z){
  const d=gap(q);
  for(const p of placed.query(x,z,d+2.35)){
    if(dist2(x,z,p.x,p.z)<(d+p.r)**2)return false;
  }
  if(w.stands?.query(x,z,d+1.168).length)return false;
  for(const p of w.stores?.query(x,z,d+3.4)||[]){
    if(dist2(x,z,p.x,p.z)<(d+1.479)**2||p.s.x!=null&&dist2(x,z,p.s.x,p.s.z)<(d+1.163)**2)return false;
  }
  // The longest playable van can sit anywhere in a reserved parking bay.
  for(const p of w.streetParking?.query(x,z,d+6.6)||[]){
    const dx=x-p.x,dz=z-p.z,c=Math.cos(p.a),s=Math.sin(p.a);
    const u=Math.max(0,Math.abs(dx*c+dz*s)-.99),v=Math.max(0,Math.abs(dx*s-dz*c)-2.405);
    if(u*u+v*v<(q.kind==='bus'?3.515:d)**2)return false;
  }
  return true;
}
const searchAngles=[0,Math.PI,Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,Math.PI*.75,-Math.PI*.75];
function relocate(w,routes,placed,q){
  const k=q.kind;
  const edge=k==='bus'||k==='lamp'||k==='classic';
  const base=(q.a??w.nearestRoad(q.x,q.z,{maxKind:7,limit:12})?.segment.dir??0)-(edge?Math.PI/2:0);
  const reach=k==='bus'?8.625:k===8?1.99:4.36;
  for(const distance of [.313,.61,.931,1.359,1.872,2.534,3.285,4.304,5.151,5.764,6.689,7.281,8.52]){
    if(distance>reach)break;
    for(const angle of searchAngles){
      if(k==='bus'&&Math.cos(angle)*distance<.285-q.setback)continue;
      const x=q.x+distance*Math.cos(base+angle),z=q.z+distance*Math.sin(base+angle);
      if(fitsStreet(w,routes,q,x,z,true)&&available(w,placed,q,x,z))return {x,z};
    }
  }
}
function clearFurniture(w){
  const routes=walkRoutes(w),placed=new Spatial();
  const cells=new Map(),pending=[];
  const keep=(q,x,z)=>{
    const r=gap(q);
    placed.add({x,z,r,minX:x,minZ:z,maxX:x,maxZ:z},x,z);
    if(typeof q.kind==='number'){
      // Map coordinates remain available to routing, the original stop
      // records, and the historical data. Only the visible prop moves.
      if(x!==q.x||z!==q.z)q.display={x,z};
      return;
    }
    const index=q.kind==='wall'||q.kind==='route'||q.kind==='street'?w.addresses:w.furniture;
    q.x=q.minX=q.maxX=x;q.z=q.minZ=q.maxZ=z;
    q._mark=0;
    index.add(q,x,z);
  };
  // Visit each tile once while decoding the paving. Reuse its rings for
  // mapped and generated items, even if they started in different grids.
  for(const grid of [w.furniture,w.addresses,w.points])for(const [id,list] of grid.cells){
    if(!cells.has(id))cells.set(id,[]);
    const rows=cells.get(id);
    for(const q of list)if(typeof q.kind==='string'||q.kind<3||q.kind===7||q.kind===8)rows.push(q);
  }
  w.addresses=new Spatial();w.furniture=new Spatial();
  for(const list of cells.values())for(const q of list){
    if(q.kind==='wall'||fitsStreet(w,routes,q,q.x,q.z))keep(q,q.x,q.z);
    else pending.push(q);
  }
  for(const q of pending){
    let pt=relocate(w,routes,placed,q);
    if(!pt&&q.shelter){
      // A narrow kerb can still carry the TUB stop name and timetable.
      q.shelter=false;
      pt=fitsStreet(w,routes,q,q.x,q.z)?q:relocate(w,routes,placed,q);
    }
    if(pt)keep(q,pt.x,pt.z);
    else if(typeof q.kind==='number')q.display=false;
  }
}

function mappedStreetFurniture(w){
  const add=(list,kind,skip=[],surfaces=[PAVEMENT,PRECINCT,SQUARE,KERB])=>{
    for(const q of list||[]){
      if(!q)continue;
      const type=w.paving.typeAt(q.x,q.z);
      if(!surfaces.includes(type))continue;
      if(w.blocked(q.x,q.z,.22)||w.infra.openCut(q.x,q.z)||w.hydro.at(q.x,q.z))continue;
      if(kind==='recycling'&&[[-.5,0],[.5,0],[0,-.5],[0,.5]].some(([dx,dz])=>
        ![PAVEMENT,PRECINCT,SQUARE,KERB].includes(w.paving.typeAt(q.x+dx,q.z+dz))))continue;
      if(w.stores?.query(q.x,q.z,3.8).some(p=>dist2(q.x,q.z,p.x,p.z)<2.57**2||p.s.x!=null&&dist2(q.x,q.z,p.s.x,p.s.z)<1.76**2))continue;
      if(w.loadingZones?.some(p=>dSegment2(q.x,q.z,p.x,p.z,p.tx,p.tz)<3.575**2))continue;
      const near=kind==='recycling'?2.6:kind==='charger'?1.7:kind==='atm'?1.2:.72;
      if(w.furniture.query(q.x,q.z,near).some(p=>p.kind===kind||skip.includes(p.kind)))continue;
      put(w.furniture,kind,q.x,q.z,0);
    }
  };
  add(w.streetBins,'bin',['recycling']);
  add(w.streetRecycling,'recycling',['bin']);
  add(w.streetPost,'postBox');
  add(w.streetCharging,'charger');
  add(w.streetAtm,'atm');
  add(w.streetBollards,'bollard',[],[PAVEMENT,PRECINCT,SQUARE,KERB,SETTS,CONCRETE]);
}
export function addresses(w){
  if(w.furniture)return;
  const pv=w.paving,prevLimit=pv?.limit;
  if(pv&&prevLimit!==undefined)pv.limit=16384;
  try{
  w.furniture=new Spatial();w.addresses=new Spatial();
  if(w.transit?.ways)w.loadingZones=busRoutes(w).flatMap(route=>route.stops);
  centralTrees(w);
  parqueTrees(w);
  mappedStreetFurniture(w);
  const lamps=new Spatial();
  for(let stop of w.stops)busStop(w,stop);
  for(let r of w.roads){
    if(r.kind>=7||r.flags&6||r.track)continue;
    if(r.p[0]<w.bounds[0]-250||r.p[1]<w.bounds[1]-250||r.p[0]>w.bounds[2]+250||r.p[1]>w.bounds[3]+250)continue;
    const p=avenue(r,r.p[0],r.p[1]);
    if(r.destination&&r.kind!==4){
      const {length}=trace(r);
      const q=length>8.96&&roadPoint(r,Math.min(length*.464,19.65));
      if(q&&!w.infra.openCut(q.x,q.z)&&!w.furniture.query(q.x,q.z,13).some(o=>o.kind==='direction')){
        put(w.furniture,'direction',q.x,q.z,q.dir,r);
      }
    }
    if(!r.name&&!p)continue;
    if(r.kind<4||r.kind===6){
      addPlanting(w,r,p,lamps);
      signStreet(w,r,r.kind===1?10.491:5.483,p);
    }
  }
  for(let list of w.streetSigns.cells.values())for(let pt of list){
    if(!['stop','give_way'].includes(pt.kind))continue;
    const q=w.nearestRoad(pt.x,pt.z,{limit:5,maxKind:4});
    if(!q||w.infra.openCut(pt.x,pt.z))continue;
    const a=q.segment.dir+((pt.dir==='backward'||!pt.dir&&!(q.road.flags&1)&&q.t<.5)?Math.PI:0);
    const off=q.road.width*.5+.453;
    const x=pt.x+Math.cos(a)*off,z=pt.z+Math.sin(a)*off;
    if(w.blocked(x,z,.128)||w.hydro.at(x,z))continue;
    const sign=put(w.furniture,pt.kind,x,z,a,q.road);
    sign.point=pt;
    sign.roundabout=pt.kind==='give_way'&&w.segments.query(x,z,22).some(s=>
      (s.road.flags&8)&&dSegment2(x,z,s.ax,s.az,s.bx,s.bz)<20*20);
  }
  clearFurniture(w);
  w.buildObjects?.();
  }finally{
    if(pv&&prevLimit!==undefined){pv.limit=prevLimit;pv.trim();}
  }
}

