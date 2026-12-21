import {inNova,nearNova,atNova,onBalcony,novaLevel,floorNo,base as novaBase} from '../sites/nova.js';

import {clamp,mix,smoothstep,distance,dist2,heading,angDif,dSegment2,nearest} from '../../core/math.js';
import {bridgeRails} from './bridgeRails.js';
import {connectLowerTurns,groundPassages} from './portalclearance.js';
import {fitTunnels,isCovered} from './tunnelfit.js';
import {connectFerreiros} from './stationways.js';
import {fitLiberdadeBridge,liberdadeDeck} from '../sites/liberdadeBridge.js';
import {AREAL_TUNNEL_ROUTES,AREAL_EAST,AREAL_WEST,arealBankWidth,arealSeparation} from '../sites/areal.js';
import {nearMinho,garageLevel,garageMove,minhoCeiling,cameraLevel,GARAGE,deckY,drop} from '../sites/minhocenter.js';
import {UPPER,parkingAt,parkingY,inParque,parqueMove,parqueCeiling,nearParque} from '../sites/bragaParque.js';
import {Passage,coordinate,VIA,FEEDERS,viaIds,highway,put} from './passage.js';
const cell=(x,z)=>Math.floor(x/32)*8192+Math.floor(z/32);
const tile=(x,z)=>Math.floor(x/96)*8192+Math.floor(z/96);

// Fraction of the vector to the safe edge applied in one frame. Finite steps
// are capped at 18 cm so an open-cut correction can never teleport; a query
// without a previous position keeps the complete snap.
export const EDGE_MAX_STEP=.18;
export const EDGE_MIN_STEP=.02;
export const EDGE_RATE=1.2;
export const EDGE_EPS=.0001;
export const edgeFraction=(step,len)=>len>EDGE_EPS?Number.isFinite(step)?Math.min(1,Math.min(EDGE_MAX_STEP,Math.max(EDGE_MIN_STEP,step*EDGE_RATE))/len):1:0;

function sample(s,x,z){
  const u=(x-s.a.x)*s.dx+(z-s.a.z)*s.dz;
  const t=clamp(u/s.len,0,1);
  const px=mix(s.a.x,s.b.x,t),pz=mix(s.a.z,s.b.z,t);
  const lateral=(x-px)*s.rx+(z-pz)*s.rz;
  const width=mix(s.a.half,s.b.half,t);
  const bank=mix(s.a.bank??0,s.b.bank??0,t);
  return {s,t,x:px,z:pz,lat:lateral,width,y:mix(s.a.h,s.b.h,t)+lateral*bank,
    dist:Math.hypot(x-px,z-pz),delta:mix(s.a.delta,s.b.delta,t),
    margin:Math.max(-u,u-s.len),dir:s.dir,route:s.route};
}

export class Structures{
  constructor(w){
    this.w=w;this.map=new Map();this.tiles=new Map();this.bores=new Set();this.routes=[];this.seams=[];this.byOsm=new Map();
    // The stone deck at Prado includes the footways mapped along its sides.
    const prado=new Set([1495489343,1495489352,1495489372,1495489377]);
    const select=w.roads.filter(r=>r.flags&6&&r.name!=='Ponte do Prado'&&!prado.has(r.meta?.[0])&&r.p.length>=4);
    if(!select.length)return;
    // Some streets under an explicitly mapped overpass have both tunnel=yes
    // and layer=0. Keep those streets on the ground, raising only the deck.
    // The two short João XXI links are the shadow of a steel footbridge.
    // Ground-level bridge=yes streets/footways over covered tunnel bores at
    // Av. 31 de Janeiro (239609145, 1306116538, 1306116539) and Largo do Areal
    // (23412430, 109267121, 1491368167, 1491368168) also keep ground paving.
    // Both João Paulo II footways pass under the flyover at street level.
    const under=new Set([...groundPassages,700855292,700855302,1069999605,1462454983,1465700808,1465700814,
      1479851770,1479851771,1479851776,1479851777,1491368181,1455901239,1455901241,
      239609145,1306116538,1306116539,23412430,109267121,1491368167,1491368168]);
    for(const road of select)if(under.has(road.meta?.[0])){
      road.underDeck=true;road.underground=false;
    }
    const firstAt=new Map(),lastAt=new Map(),byId=new Map();
    for(let r of select){
      put(firstAt,coordinate(r.p[0],r.p[1]),r);
      put(lastAt,coordinate(r.p.at(-2),r.p.at(-1)),r);
      byId.set(r.meta?.[0],r);
    }
    const add=roads=>{
      if(!roads.length)return;
      const path=new Passage(w,this.routes.length,roads,firstAt,lastAt);
      if(!path.points)return;
      this.routes.push(path);
      for(const r of roads){
        if(r.meta)this.byOsm.set(r.meta[0],path);
      }
    };
    add(VIA.map(id=>byId.get(id)).filter(Boolean));
    // Join split ways before computing ramps. A mere split in the street
    // database must not introduce a new portal on a continuous road.
    for(let r of select){
      if(r.passage!==undefined)continue;
      let chain=[r];
      const join=q=>q.passage===undefined&&q.underDeck===r.underDeck&&!chain.includes(q)&&(q.flags&6)===(r.flags&6)&&highway(q)===highway(r)&&
        // Preserve the two existing walkway IDs either side of the Largo do Areal deck.
        ![r,q].some(v=>v.meta?.[0]===1479336058)&&!FEEDERS.includes(q.meta?.[0])&&Math.abs(q.width-r.width)<3.651&&(q.kind===11)===(r.kind===11);
      if(!FEEDERS.includes(r.meta?.[0])){
        for(let front of [true,false]){
          for(let n=0;n<36;n++){
            const item=front?chain[0]:chain.at(-1),p=item.p;
            const key=coordinate(front?p[0]:p.at(-2),front?p[1]:p.at(-1));
            const possible=((front?lastAt:firstAt).get(key)||[]).filter(join);
            if(possible.length!==1)break;
            const q=possible[0],v=q.p;
            const a=front?heading(p[2]-p[0],p[3]-p[1]):heading(p.at(-2)-p.at(-4),p.at(-1)-p.at(-3));
            const b=!front?heading(v[2]-v[0],v[3]-v[1]):heading(v.at(-2)-v.at(-4),v.at(-1)-v.at(-3));
            if(Math.abs(angDif(a,b))>1.177)break;
            if(front)chain.unshift(q);else chain.push(q);
          }
        }
      }
      add(chain);
    }
    connectFerreiros(this);
    connectLowerTurns(this);
    fitTunnels(this);
    // The west pavement of Padre Cruz bends into Rua do Cruzeiro at
    // the hairpin. Both generated approaches used to extend round the
    // corner, with one of them sloping down into the rail cutting.
    const curve=this.byOsm.get(1391816897),side=this.byOsm.get(1391816896);
    if(curve&&side){
      const i=curve.points.findIndex(q=>distance(q,side.points.at(-1))<.08);
      if(i>0){
        curve.points=curve.points.slice(i);
        curve.start=curve.points[0].s;
        curve.startLinks.push(side.road);
        side.endLinks.push(curve.road);
      }
    }
    // Share the height of each deck with its connected approach ramps.
    // A pair of switchback ramps can be mapped as three independent ways.
    for(let i=0;i<3;i++)for(const r of this.routes){
      if(r.tunnel||!(r.startLinks.length||r.endLinks.length))continue;
      for(let end of [false,true]){
        const links=end?r.endLinks:r.startLinks;
        if(!links.length)continue;
        const p=r.points.at(end?-1:0);
        let y=p.h;
        for(const road of links){
          const to=this.routes[road.passage];
          if(to)for(const t of to.points)if(distance(p,t)<.08)y=Math.max(y,t.h);
        }
        if(y-p.h<.001)continue;
        for(let q of r.points){
          const dist=Math.abs(p.s-q.s);
          const remaining=r.end-r.start-dist;
          const factor=r.startLinks.length&&r.endLinks.length&&r.length<4.8?1:clamp(remaining/(r.end-r.start),0,1);
          const target=mix(q.ground+.04,y- (r.walk?.098:.051)*dist,factor);
          q.h=Math.max(q.h,target);q.delta=q.h-q.ground;
        }
      }
    }
    fitLiberdadeBridge(this.byOsm);
    for(const route of this.routes){
      route.links=new Set([...route.startLinks,...route.endLinks].map(r=>r.passage).filter(id=>id!==undefined));
      if(route.sharedBore)route.links.add(route.sharedBorePeer);
      if(route.via)for(const id of viaIds)if(this.byOsm.has(id))route.links.add(this.byOsm.get(id).id);
      route.links.delete(route.id);
      const points=route.points,segments=route.segments=[];
      if(route.underDeck)continue;
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],len=distance(a,b);
        if(len<.002)continue;
        const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
        const mid=(a.s+b.s)*.5;
        const bore=isCovered(route,mid);
        let s={a,b,route,len,dx,dz,rx:-dz,rz:dx,dir:heading(dx,dz),bore,open:route.tunnel&&!bore};
        s.start=!segments.length;s.end=i===points.length-1;
        s.x=(a.x+b.x)*.5;s.z=(a.z+b.z)*.5;s.h=(a.h+b.h)*.5;
        // The flyover has retained approaches. Leave both sidewalks and
        // the circulating lanes in the open span between the abutments.
        if(route.osm===220809989&&mid>0&&mid<route.length&&(mid<75||mid>156)){
          s.retained=true;
          const west=mid<75;
          const end=west?b:a;
          if(Math.abs(end.s-(west?75:156))<len/2)s.abutment=end;
          // Keep the drivable ramp clear where collision probes still
          // use the ground layer. Higher up, close the whole embankment.
          const h=Math.min(a.delta,b.delta)-.12;
          if(h>2.53)w.solid(s.x,s.z,a.half*2,len,s.dir,h);
          else if(h>.65)for(const side of [-1,1]){
            const u=side*(a.half-.08);
            w.solid(s.x+s.rx*u,s.z+s.rz*u,.16,len,s.dir,h);
          }
        }
        segments.push(s);
        const pad=Math.max(a.half,b.half)+5;
        const left=Math.min(a.x,b.x)-pad,right=Math.max(a.x,b.x)+pad,top=Math.min(a.z,b.z)-pad,bottom=Math.max(a.z,b.z)+pad;
        for(let u=Math.floor(left/32);u<=Math.floor(right/32);u++)for(let v=Math.floor(top/32);v<=Math.floor(bottom/32);v++)put(this.map,u*8192+v,s);
        put(this.tiles,tile(s.x,s.z),s);
        if(bore)for(let u=Math.floor((left-42)/96);u<=Math.floor((right+42)/96);u++){
          for(let v=Math.floor((top-42)/96);v<=Math.floor((bottom+42)/96);v++)this.bores.add(u*8192+v);
        }
        s.surfaceApproach=route.sharedBore&&a.progress===0&&b.progress===0;
        s.rails=bridgeRails(s);
        if(s.surfaceApproach)s.open=false;
        if(s.open){
          for(let u=Math.floor(left/96);u<=Math.floor(right/96);u++)for(let v=Math.floor(top/96);v<=Math.floor(bottom/96);v++){
            if(!this.cuts)this.cuts=new Map();
            put(this.cuts,u*8192+v,s);
          }
        }
      }
      // Distance along the carriageway to the next roof in either direction.
      // Centreline distance stays continuous through bends and open light wells.
      if(route.tunnel){
        let near=Infinity;
        for(const s of segments){
          s.prevRoof=near;near=s.bore?0:near+s.len;
        }
        near=Infinity;
        for(let i=segments.length-1;i>=0;i--){
          const s=segments[i];
          s.nextRoof=near;near=s.bore?0:near+s.len;
        }
      }
      for(let i=0;i<segments.length;i++){
        const s=segments[i];
        if(s.bore&&segments[i-1]?.open)s.entry=true;
        if(s.bore&&segments[i+1]?.open)s.exit=true;
      }
    }
    // The open-air part of the Largo do Areal cutting shares one wide canyon
    // between the carriageways and the top of each wall or grass bank.
    this.arealCuts=new Map();
    for(const route of this.routes){
      if(!AREAL_TUNNEL_ROUTES.has(route.osm))continue;
      const side=route.osm===AREAL_EAST?1:-1;
      for(const s of route.segments){
        if(!s.open)continue;
        const bwA=arealBankWidth(s.a.x,side),bwC=arealBankWidth(s.b.x,side);
        const edge=(p,bw)=>[p.x+p.rx*(p.half+bw),p.z+p.rz*(p.half+bw)];
        const inner=(p)=>[p.x-p.rx*(arealSeparation(p.x)*.5+.25),p.z-p.rz*(arealSeparation(p.x)*.5+.25)];
        const A=inner(s.a),B=inner(s.b),C=edge(s.b,bwC),D=edge(s.a,bwA);
        const xs=[A[0],B[0],C[0],D[0]],zs=[A[1],B[1],C[1],D[1]];
        const u0=Math.floor(Math.min(...xs)/96),u1=Math.floor(Math.max(...xs)/96);
        const v0=Math.floor(Math.min(...zs)/96),v1=Math.floor(Math.max(...zs)/96);
        for(let u=u0;u<=u1;u++)for(let v=v0;v<=v1;v++){
          const key=u*8192+v;
          let list=this.arealCuts.get(key);
          if(!list)this.arealCuts.set(key,list=[]);
          list.push([...A,...B,...C,...D]);
        }
      }
    }
    // A branch can meet the interior of a longer way rather than its end.
    for(const route of this.routes)for(const id of route.links)this.routes[id].links.add(route.id);
    // Attach the mapped mainline split ways to the two continuous Areal
    // passages. Their surface roads sit on the raised sides of the cutting;
    // navigation, traffic and spawns follow the Passage at the cut grade.
    const east=this.byOsm.get(AREAL_EAST),west=this.byOsm.get(AREAL_WEST);
    if(east&&west){
      const near=(route,x,z,dx,dz)=>{
        const len=Math.hypot(dx,dz);
        if(len<.05)return false;
        for(const s of route.segments){
          if(dSegment2(x,z,s.a.x,s.a.z,s.b.x,s.b.z)>4.6**2)continue;
          if(Math.abs((dx*s.dx+dz*s.dz)/len)>.82)return true;
        }
        return false;
      };
      const partial=new Map();
      for(const road of w.roads){
        if(!road?.p||road.kind!==0||road.flags&6||road.underground)continue;
        if(!/Fragata|Macedo/i.test(road.name||''))continue;
        if(road.p[0]<600||road.p[0]>1420)continue;
        let eastCount=0,westCount=0,total=0;
        for(let i=2;i<road.p.length;i+=2){
          const ax=road.p[i-2],az=road.p[i-1],bx=road.p[i],bz=road.p[i+1];
          if(Math.hypot(bx-ax,bz-az)<.15)continue;
          total++;
          const mx=(ax+bx)*.5,mz=(az+bz)*.5,dx=bx-ax,dz=bz-az;
          if(near(east,mx,mz,dx,dz))eastCount++;
          if(near(west,mx,mz,dx,dz))westCount++;
        }
        if(!total)continue;
        if(eastCount===total&&eastCount>westCount){
          road.passage=east.id;road.underground=true;
        }else if(westCount===total&&westCount>eastCount){
          road.passage=west.id;road.underground=true;
        }else if(eastCount>0||westCount>0){
          partial.set(road,eastCount>=westCount?east:west);
        }
      }
      for(const node of w.nodesList)for(const edge of node.edges){
        const route=partial.get(edge.road);
        if(!route)continue;
        const dx=edge.bx-edge.ax,dz=edge.bz-edge.az;
        if(!near(route,(edge.ax+edge.bx)*.5,(edge.az+edge.bz)*.5,dx,dz))continue;
        if(!edge.ramps)edge.ramps=[];
        if(!edge.ramps.includes(route.id))edge.ramps.push(route.id);
      }
    }
    // At São Martinho and Portela the detailed paving ends before the
    // junction. Keep the connecting roads visible on the terrain beyond it.
    this.approachRoads=new Set();
    for(const osm of [8387353,293428845]){
      const t=this.byOsm.get(osm);
      if(!t)continue;
      for(const p of [t.points[0],t.points.at(-1)]){
        for(const e of w.segments.query(p.x,p.z,1)){
          if(highway(e.road)&&!(e.road.flags&6)&&dSegment2(p.x,p.z,e.ax,e.az,e.bx,e.bz)<.01)
            this.approachRoads.add(e.road);
        }
      }
    }
  }
  at(x,z){return this.map.get(cell(x,z))}
  parts(i,j){return this.tiles.get(i*8192+j)}
  pick(x,z,id,slack=0,connected=false){
    const list=this.at(x,z);
    if(!list)return null;
    const route=this.routes[id];
    let best=null,score=Infinity;
    // A linked tunnel may run below its own feeder for several blocks.
    // It only becomes a continuation where both lanes are at the same depth.
    const owner=connected&&route?.links.size?this.pick(x,z,id,slack+1.6):null;
    for(let s of list){
      if(s.route.id!==id&&!(connected&&route?.links.has(s.route.id)))continue;
      const d=dSegment2(x,z,s.a.x,s.a.z,s.b.x,s.b.z);
      if(d>score||d>(Math.max(s.a.half,s.b.half)+slack+.05)**2)continue;
      const q=sample(s,x,z);
      if(q.dist>q.width+slack)continue;
      if(s.route.id!==id&&owner&&Math.abs(q.y-owner.y)>.68)continue;
      const weight=d+(s.route.id===id?0:.026);
      if(weight<score){best=q;score=weight}
    }
    return best;
  }
  // Keep the near plane below the ventilation cabinets and lamp rails.
  // Begin the descent out on the ramp instead of clipping the portal sign
  // and abruptly snapping down when the camera enters the covered segment.
  tunnelLimit(q){
    if(!q?.route.tunnel)return Infinity;
    const {s,t}=q;
    const d=s.bore?0:Math.min(s.prevRoof+t*s.len,s.nextRoof+(1-t)*s.len);
    const approach=Math.max(0,d-1.42);
    return q.y+(q.route.walk?1.99:3.47)+.024*approach*approach;
  }
  // Foundations follow the local ground plane near covered roads. The
  // coarse bases of a sloping block would otherwise protrude into a tunnel.
  clipBases(positions,i,j){
    if(i!==undefined&&!this.bores.has(i*8192+j))return;
    // A landmark's anchor can be several tiles away from its foundations.
    // Test the footprint and leave other low features (pools, stairs) alone.
    const cache=new Map();
    for(let k=0;k<positions.length;k+=3){
      const x=positions[k],z=positions[k+2];
      if(!this.bores.has(tile(x,z)))continue;
      const key=Math.round(x*8)*131072+Math.round(z*8);
      let h=cache.get(key);
      if(h===undefined){
        h=-Infinity;
        for(const s of this.at(x,z)||[]){
          if(!s.bore)continue;
          if(dSegment2(x,z,s.a.x,s.a.z,s.b.x,s.b.z)>(Math.max(s.a.half,s.b.half)+4.5)**2)continue;
          h=this.w.height(x,z)-.087;
          break;
        }
        cache.set(key,h);
      }
      if(positions[k+1]<h)positions[k+1]=h;
    }
  }
  // The distant landscape is still visible down a long tunnel. Lower
  // every corner of a coarse terrain cell touched by its roadbed.
  lowerBackdrop(pos,n,pitch){
    if(this.w.nova)for(let i=0;i<pos.count;i++){
      if(nearNova(pos.getX(i),pos.getZ(i)))pos.setY(i,Math.min(pos.getY(i),novaBase-4));
    }
    if(this.w.parque)for(let i=0;i<pos.count;i++){
      if(nearParque(pos.getX(i),pos.getZ(i)))pos.setY(i,Math.min(pos.getY(i),parkingY-1));
    }
    if(this.w.minho)for(let i=0;i<pos.count;i++){
      if(nearMinho(pos.getX(i),pos.getZ(i)))pos.setY(i,Math.min(pos.getY(i),deckY-drop-1));
    }
    for(const t of this.routes)for(const {a,b,bore} of t.segments){
      const areal=AREAL_TUNNEL_ROUTES.has(t.osm);
      if(!bore&&!areal)continue;
      const r=Math.max(a.half,b.half)+(areal?14:.5),h=Math.min(a.h,b.h)-1;
      const x0=Math.floor((Math.min(a.x,b.x)-r)/pitch),x1=Math.ceil((Math.max(a.x,b.x)+r)/pitch);
      const z0=Math.floor((Math.min(a.z,b.z)-r)/pitch),z1=Math.ceil((Math.max(a.z,b.z)+r)/pitch);
      for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
        const i=(z+n/2)*(n+1)+x+n/2;
        if(pos.getY(i)>h)pos.setY(i,h);
      }
    }
  }
  // Route points store the incoming edge's passage. Only accept that
  // annotation when the point is physically on the separate right of way.
  separates(x,z,id){
    if(!Number.isInteger(id))return false;
    const q=this.pick(x,z,id,.08);
    return !!q&&q.margin<.39&&Math.abs(q.delta)>1.05;
  }
  openCut(x,z){
    const list=this.at(x,z);
    if(!list)return false;
    return list.some(s=>s.open&&dSegment2(x,z,s.a.x,s.a.z,s.b.x,s.b.z)<(s.a.half+.11)**2);
  }
  // These rails constrain movement through the passage width rather than a
  // world collider. Include the retaining wall when jumping out of a cut.
  railingAt(x,z,level,start,dx,dz){
    // Sample the actual beam, including the mitred joints around bends.
    // From the outside, measure its full rise from the takeoff floor.
    for(const s of this.at(x,z)||[]){
      if(!s.rails||s.route.rail||level!=null&&s.route.id!==level)continue;
      const sign=(x-s.x)*s.rx+(z-s.z)*s.rz<0?-1:1;
      const {from:a,to:b}=s.rails[sign];
      if(dSegment2(x,z,a[0],a[2],b[0],b[2])>.07**2)continue;
      const {t}=nearest(x,z,a[0],a[2],b[0],b[2]);
      const height=mix(a[1],b[1],t)+.045-start;
      if(level==null&&(height>2.51||height<=0))continue;
      const entering=level==null&&sign*(s.rx*dx+s.rz*dz)<0;
      return {height,rail:true,exit:entering?s.route.id:null};
    }
    if(level==null){
      if(!this.openCut(x,z))return null;
      const q=this.visible(x,z);
      if(q?.s.open&&q.delta<-.37&&Math.abs(q.lat)>=q.width-.12)
        return {height:.86,rail:true,exit:q.route.id};
      return null;
    }
    const route=this.routes[level];
    if(!route||route.rail)return null;
    if(route.liberdadeDeck){
      if(!liberdadeDeck(x,z,.01)?.wall)return null;
    }else{
      const q=this.pick(x,z,level,.1);
      if(!q||q.margin>.1||Math.abs(q.lat)<q.width-.17)return null;
      if(q.s.open&&q.delta<-.37)return {height:.86-q.delta,rail:true,exit:null};
      return null;
    }
    return {height:1.12,rail:true,exit:null};
  }
  // With no assigned route choose the surface a pedestrian could see from
  // above. Subterranean traffic is only reached via a ramp or prior level.
  visible(x,z,deck=liberdadeDeck(x,z)){
    let best=null,score=Infinity;
    for(const s of this.at(x,z)||[]){
      if(s.bore||s.route.rail)continue;
      if(deck&&!s.route.liberdadeDeck)continue;
      const d=dSegment2(x,z,s.a.x,s.a.z,s.b.x,s.b.z);
      if(d>=score||!deck&&d>Math.max(s.a.half,s.b.half)**2)continue;
      const q=sample(s,x,z);
      if(!deck&&(q.margin>.18||q.dist>q.width))continue;
      if(q.delta>1.44&&!this.w.hydro.at(x,z)){
        const road=this.w.nearestRoad(x,z,{limit:8});
        if(road&&road.road.passage!==s.route.id&&road.dist<q.dist+.1)continue;
      }
      score=d;best=q;
    }
    if(deck&&best){
      best.delta=deck.delta;
      best.y=this.w.height(x,z)+deck.delta;
    }
    return best;
  }
  spawn(x,z,level){
    if(atNova(this.w,{x,z,level}))return novaLevel(x,z,level);
    if(this.w.parque&&parkingAt(x,z,level))return GARAGE;
    if(inParque(this.w,x,z))return parqueMove(this.w,{level},x,z);
    if(this.w.minho&&nearMinho(x,z)&&garageLevel(x,z,level)===GARAGE)return GARAGE;
    if(level===null)return null;
    if(Number.isInteger(level)){
      const q=this.pick(x,z,level,.31,true);
      if(q)return q.route.id;
    }
    return this.visible(x,z)?.route.id??null;
  }
  // A camera on the lower road must not rise through an overhead deck.
  ceiling(x,z,level,floor){
    if(floorNo(level)===2&&onBalcony(this.w,x,z))return Infinity;
    if(floorNo(level)||inNova(this.w,x,z))return floor+4.85;
    if(level===GARAGE&&parkingAt(x,z,level))return parkingY+4.5;
    if(inParque(this.w,x,z))return parqueCeiling(x,z,level);
    let high=this.w.minho&&nearMinho(x,z)?minhoCeiling(this.w,x,z,level):Infinity;
    for(const s of this.at(x,z)||[]){
      if(s.route.id===level||s.route.tunnel)continue;
      if(dSegment2(x,z,s.a.x,s.a.z,s.b.x,s.b.z)>(Math.max(s.a.half,s.b.half)+.17)**2)continue;
      const q=sample(s,x,z);
      if(q.margin>.16||q.dist>q.width+.17)continue;
      const roof=q.y-(s.route.walk?.21:.745);
      if(roof>floor+1.3)high=Math.min(high,roof-.19);
    }
    return high;
  }
  camera(p,X,Z,alt){
    const path=this.routes[p.level];
    if(!path)return this.w.clearance(p.x,p.z,X,Z,alt,this.w.minho?cameraLevel(p,X,Z):p.level);
    if(!path.tunnel){
      const road=this.pick(p.x,p.z,path.id,.3,true);
      if(!road||road.delta<1.6)return this.w.clearance(p.x,p.z,X,Z,alt+(road?.delta||0));
      return 1;
    }
    const n=Math.max(1,Math.ceil(Math.hypot(X-p.x,Z-p.z)/.31));
    for(let i=1;i<=n;i++){
      const x=mix(p.x,X,i/n),z=mix(p.z,Z,i/n);
      const q=this.pick(x,z,path.id,.65,true);
      if(q&&Math.abs(q.delta)<.28)return this.w.clearance(x,z,X,Z,alt)*(1-i/n)+i/n;
      if(!q||q.dist>q.width-.2)return Math.max(.02,(i-1.42)/n);
    }
    return 1;
  }
  // Constrain the centre of each traveller to its own ramp, tunnel or bridge.
  // Existing levels have priority at crossings. A surface traveller cannot
  // drop through the side of an open cut.
  move(p,x,z,r,dir){
    if(floorNo(p.level)||inNova(this.w,x,z)){
      if(p.spec||dir!==undefined)return {x:p.x,z:p.z,level:p.level,wall:true};
      const level=novaLevel(x,z,p.level);
      return {x,z,level,y:this.w.floor(x,z,level),delta:0};
    }
    if(this.w.parque&&parkingAt(x,z,p.level)){
      if(p.spec?.roof>4.35)return {x:p.x,z:p.z,level:p.level,wall:true};
      return {x,z,level:GARAGE,y:parkingY,delta:0};
    }
    if(p.level===UPPER||inParque(this.w,x,z)){
      if(p.spec||dir!==undefined)return {x:p.x,z:p.z,level:p.level,wall:true};
      const level=parqueMove(this.w,p,x,z);
      return {x,z,level,y:this.w.floor(x,z,level),delta:0};
    }
    if(this.w.minho&&nearMinho(x,z)){
      const level=garageMove(p,x,z);
      if(level==='heightLimit')return {x:p.x,z:p.z,level:null,wall:true};
      if(level===GARAGE)return {x,z,level,y:this.w.floor(x,z,level),delta:0};
    }
    const list=this.at(x,z),prior=this.routes[p.level],car=dir!==undefined;
    // Bikes and scooters use pedestrian routes but have vehicle steering.
    const pedestrian=!car&&!p.spec;
    if(!list)return {x,z,level:null};
    if(!car&&!prior?.tunnel){
      const deck=liberdadeDeck(x,z,r);
      if(deck){
        const q=this.visible(deck.x,deck.z,deck);
        if(q)return {...deck,level:q.route.id,y:q.y,q};
      }
    }
    let q=prior?this.pick(x,z,prior.id,3.8,true):null;
    if(q&&Math.abs(q.delta)<.38&&q.route.road.flags&1&&car&&Math.cos(q.dir-dir)<0){
      // At a split into opposing one-way decks, attach to the arm that
      // actually goes in the direction of travel.
      for(let f of list){
        if(f.route===q.route||f.route.walk||f.route.rail||f.bore||Math.cos(f.dir-dir)<.54)continue;
        const b=sample(f,x,z);
        if(b.margin<.1&&b.dist<b.width&&b.dist<=q.dist+.04&&Math.abs(b.delta)<.49){q=b;break}
      }
    }
    if(q){
      const onEnd=q.s.start&&q.t===0||q.s.end&&q.t===1;
      if((onEnd&&q.margin>.001||q.dist>q.width+.11)&&Math.abs(q.delta)<.38)q=null;
      else if(q.dist>q.width+2.55)q=null;
    }
    if(!q){
      let score=Infinity,boundary=null,rail=null;
      for(let s of list){
        if(s.bore||s.route.rail||car&&s.route.walk)continue;
        const d=dSegment2(x,z,s.a.x,s.a.z,s.b.x,s.b.z);
        if(d>(Math.max(s.a.half,s.b.half)+r+.44)**2)continue;
        const a=sample(s,x,z);
        if(a.margin>.1)continue;
        // Approaching a low bridge from outside must not auto-attach the
        // walker through its rail. Leave the open ends available for entry.
        if(pedestrian&&s.rails&&!s.rails.junction&&a.margin<=0&&a.delta<1.8&&a.delta>=0&&Math.abs(a.lat)>a.width-.3){
          const sign=Math.sign(a.lat),{from:u,to:v}=s.rails[sign];
          const edge=nearest(x,z,u[0],u[2],v[0],v[2]);
          const gap=sign*((x-edge.x)*s.rx+(z-edge.z)*s.rz);
          const outside=sign*((p.x-edge.x)*s.rx+(p.z-edge.z)*s.rz);
          if(outside>0&&gap<r+.045&&dist2(x,z,edge.x,edge.z)<(r+.1)**2){
            const shift=sign*(r+.045-gap);
            rail={x:x+s.rx*shift,z:z+s.rz*shift,level:null,wall:true};
            continue;
          }
        }
        const linedUp=!car||Math.abs(Math.cos(a.dir-dir))>.48;
        const cost=d+(car&&s.a.road.flags&1&&Math.cos(a.dir-dir)<0?.04:0);
        if(linedUp&&Math.abs(a.delta)<.391&&a.dist<a.width-.03&&cost<score){q=a;score=cost}
        else if(a.s.open&&a.delta<-.37&&a.dist<=a.width+r+.14&&(!boundary||a.dist<boundary.dist))boundary=a;
      }
      if(!q&&rail)return rail;
      if(!q&&boundary){
        const f=(boundary.width+r+.14)*Math.sign(boundary.lat||1);
        const bx=boundary.x+boundary.s.rx*f,bz=boundary.z+boundary.s.rz*f;
        // Ease back from the lip of an open cut instead of snapping several
        // metres sideways in a single frame. The limit follows the current
        // movement step, so walking and fast motion both remain continuous.
        const step=Number.isFinite(p.x)&&Number.isFinite(p.z)?Math.hypot(x-p.x,z-p.z):Infinity,len=Math.hypot(bx-x,bz-z);
        const k=edgeFraction(step,len);
        return {x:x+(bx-x)*k,z:z+(bz-z)*k,level:null,wall:true};
      }
    }
    if(!q)return {x,z,level:null};
    const over=Math.abs(q.delta);
    const width=q.width;
    const extra=car&&p.spec?Math.min(.94,Math.abs(Math.sin(q.dir-dir))*(p.spec.len*.5-r)):.015;
    const inset=clamp(r+.126+extra,0,width-.126);
    let room=width-inset;
    // Keep at-grade junctions open at the ends of road bridges. Along the
    // span, low boardwalks have the same continuous rails as high bridges.
    if(over<.39&&(!pedestrian||!q.s.rails||q.s.rails.junction))room=mix(width+.28,room,smoothstep(.04,.39,over));
    let wall=false;
    if(Math.abs(q.lat)>room){
      // A wall shared with a merging lane has an opening at the junction.
      // In a shared bore the centre line is open even before the
      // traveller's centre reaches the other carriageway.
      let opening=false;
      for(const id of q.route.links){
        if(id===q.route.sharedBorePeer&&Math.sign(q.lat)===q.route.divider){
          // Check the shared edge, since the ramps diverge near the surface.
          const edge=q.width*q.route.divider;
          const peer=this.pick(q.x+q.s.rx*edge,q.z+q.s.rz*edge,id,1.2);
          if(peer&&Math.abs(peer.y-q.y)<.68){opening=true;break}
        }
        const branch=this.pick(x,z,id,.33);
        if(branch&&branch.dist<branch.width-.27&&Math.abs(branch.y-q.y)<.75){opening=true;break}
      }
      if(!opening){
        const offset=Math.sign(q.lat)*room-q.lat;
        x+=q.s.rx*offset;z+=q.s.rz*offset;
        wall=true;
      }
    }
    return {x,z,level:q.route.id,y:q.y,delta:q.delta,q,wall};
  }
  drawCuts(g,i,j){
    const key=i*8192+j;
    const areal=this.arealCuts?.get(key);
    const cuts=this.cuts?.get(key);
    if(!cuts&&!areal)return;
    g.save();g.fillStyle='#fff';g.strokeStyle='#fff';g.lineWidth=.095;
    g.globalCompositeOperation='destination-out';g.lineJoin='round';
    if(cuts)for(const s of cuts){
      const {a,b}=s;
      g.beginPath();g.moveTo(a.x-a.rx*a.half,a.z-a.rz*a.half);
      g.lineTo(a.x+a.rx*a.half,a.z+a.rz*a.half);
      g.lineTo(b.x+b.rx*b.half,b.z+b.rz*b.half);
      g.lineTo(b.x-b.rx*b.half,b.z-b.rz*b.half);
      g.closePath();g.fill();g.stroke();
    }
    if(areal)for(const q of areal){
      if(q.length<6)continue;
      g.beginPath();g.moveTo(q[0],q[1]);
      for(let k=2;k<q.length;k+=2)g.lineTo(q[k],q[k+1]);
      g.closePath();g.fill();
    }
    g.restore();
  }
}
