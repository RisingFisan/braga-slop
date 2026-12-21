import earcut from 'earcut';
import {Batch,tint} from '../render/geometry.js';
import {StreamBatch} from '../city/streamBatch.js';
import {S} from '../render/surfaces.js';
import {clamp,dist2,mix,inside,smoothstep} from '../core/math.js';
import {ASPHALT,SETTS,GRAVEL,PAVEMENT,PATH,BIKE,PRECINCT,STEPS,CARPARK,SQUARE,CHANNEL,KERB,CONCRETE,WOOD,STEP_RISE,surfaceHeight} from '../world/paving.js';
import {markStreets} from './roadpaint.js';
import {grid as solGrid} from '../world/sites/solnascentePlots.js';
const TILE=96;
const styles=[
  [0x626468,S.asphalt,3.2], [0x96918a,S.graniteFloor,1.95],
  [0xb4946e,S.earth,2.75], [0xdcd5c7,S.sidewalk,1.85],
  [0xd5cbb9,S.slabs,2.85], [0xab493c,S.asphalt,2.85],
  [0xd8d1c3,S.graniteFloor,1.85], [0xd2c7b7,S.slabs,2.2],
  [0x747579,S.asphalt,3.6], [0xded6c8,S.calçada,2.35],
  [0x848079,S.graniteFloor,1.48], [0xd5cfc2,S.kerb,1.9],
  [0xb8b4ac,S.slabs,4.4], [0x9e774e,S.woodDeck,1.8],
];
export const surfaceNames=['Asphalt','Granite setts','Gravel','Sidewalk','Footpath','Cycleway','Pedestrian street','Steps','Parking','Square','Gutter','Kerb','Concrete','Boardwalk'];
const raised=new Set([PAVEMENT,KERB]);
const sixSides=[0xfffefa,S.hexPavers,1.5,Math.sqrt(3)],santaPark=[0xbd7a5e,S.hexPavers,1.5,Math.sqrt(3)],oldStone=[0xd5d3c8,S.limestone,2.139,3.717];
const setts=[0xc9c5b9,S.graniteFloor,1.879],lightTile=[0xdbd6c9,S.interlock,2.118];
// Follow the fronts, including the cobbled stretch between the lower houses.
// Both sides of a tile boundary use the same world coordinates and scale.
const santa=[1509,-544,1736,-561,1763,-564,1786,-571,1823,-589,1888,-623,1958,-672,2083,-762,2170,-840,2248,-902];
function santaPavers(x,z,type){
  const n=santa.length;
  for(let i=2;i<n;i+=2){
    if(x>santa[i]+4)continue;
    const t=(x-santa[i-2])/(santa[i]-santa[i-2]),offset=z-mix(santa[i-1],santa[i+1],t);
    if(Math.abs(offset)>12.5||x<1508||x>2246)return null;
    if(type===CARPARK)return santaPark;
    if(x<1736)return offset<0?oldStone:null;
    if(x<1808&&x>1772&&offset<0)return setts;
    return sixSides;
  }
}
// Smaller granite cubos in Ferreiros. Their axes follow the long alignment
// of Sol Nascente, including across the three junctions with the side lanes.
const solSetts=[0x868581,S.graniteFloor,1.411,1.411,solGrid];
const solWalk=[0xbab5a8,S.interlock,1.794,1.732,solGrid];
function solPavers(x,z,type){
  const [u,v]=solGrid(x,z);
  if(u<1||v>6.15||v< -47.641)return null;
  const along=u<224.5&&v> -8.558;
  const cross=u>30&&u<44||u>94&&u<107||u>157.466&&u<170.191;
  const turn=u>=214&&v> -46&&Math.abs(u+v*.393-221.527)<8.847;
  if(along||cross||turn)return type===SETTS?solSetts:solWalk;
}
const historicStone=[0xd7d0c4,S.slabs,2.35];
function historicPavers(x,z,type){
  if(type!==PAVEMENT)return null;
  if(x>-425&&x<430&&z>-290&&z<210)return historicStone;
  return null;
}
// Wider twentieth-century avenues use a granite kerb course and a darker
// calçada band rather than the same four-metre slab texture everywhere.
const avenueWalk=[0xd8d0c1,S.calçada,2.18],avenueBand=[0x8e8a80,S.graniteFloor,1.74];
const bandedPavers=(cx,cz,period,halfW,box)=>(x,z,type)=>{
  if(type!==PAVEMENT&&type!==PRECINCT)return null;
  if(box&&!(x>box[0]&&x<box[1]&&z>box[2]&&z<box[3]))return null;
  const v=cx*x+cz*z;
  return Math.abs((v%period+period)%period-period*.5)<halfW?avenueBand:avenueWalk;
};
const avenuePavers=bandedPavers(1,.37,7.4,.46);
const centralPavers=bandedPavers(1,-.41,8.6,.62,[145,460,-225,-105]);
const soutoPavers=bandedPavers(1.7,1,6.2,.52,[-155,90,-155,-15]);
function localPaving(x,z){
  if(x>=-1632&&x< -1248&&z>=2304&&z<2784)return solPavers;
  if(x>1410&&x<2250&&z>-1000&&z< -520)return santaPavers;
  if(x>1660&&x<2150&&z>500&&z<910)return irmaosPavers;
  if(x>-160&&x<100&&z>-170&&z<0)return soutoPavers;
  if(x>120&&x<470&&z>-245&&z<-90)return centralPavers;
  if(x>560&&x<1020&&z>-240&&z<480)return avenuePavers;
  if(x>-660&&x<530&&z>280&&z<880)return avenuePavers;
  if(x>190&&x<610&&z>-150&&z<930)return avenuePavers;
  if(x+TILE>-425&&x<430&&z+TILE>-290&&z<210)return historicPavers;
  return null;
}
function irmaosPavers(x,z){
  if(x<1749||x>2145||z<545||z>909)return null;
  if(z>834&&z<866&&x>1832&&x<1939)return oldStone;
  if(x>1885&&x<2135&&z>550&&z<875)return lightTile;
  if(z>610&&Math.abs(x-(1785.5+.234*(z-621)))<14.2)return lightTile;
  return null;
}
const xyz=(x,z)=>[x,z,x+z];
function divide(ring,k,boundary){
  // Divide a convex face on a line of the sampled terrain grid. Both halves
  // share exactly the same new points, including on the cell diagonal.
  const lo=[],hi=[];
  let a=ring[ring.length-1],prev=a[k]-boundary;
  for(let p of ring){
    const d=p[k]-boundary;
    if(prev*d<0){
      const t=prev/(prev-d);
      const q=xyz(mix(a[0],p[0],t),mix(a[1],p[1],t));
      if(k===3)q[3]=boundary;
      lo.push(q);hi.push(q);
    }
    if(d<=0)lo.push(p);
    if(d>=0)hi.push(p);
    a=p;prev=d;
  }
  return [lo,hi];
}

function span(p,k){
  let low=p[0][k],high=low;
  for(let j=1;j<p.length;j++){
    const u=p[j][k];
    if(u<low)low=u;
    if(u>high)high=u;
  }
  return [low,high];
}
export function gridCut(p,k,step,emit){
  while(k<3){
    const [lo,hi]=span(p,k);
    const mid=Math.round((lo+hi)*.5/step)*step;
    if(mid>lo+.0003&&mid<hi-.0003){
      const [a,b]=divide(p,k,mid);
      if(a.length>=3)gridCut(a,k,step,emit);
      if(b.length>=3)gridCut(b,k,step,emit);
      return;
    }
    k++;
  }
  emit(p);
}

export class PavedTile {
  constructor(w,tx,tz,floor,lod,Builder=Batch){
    this.w=w;this.tx=tx;this.tz=tz;this.lod=lod;
    this.x=tx*TILE;this.z=tz*TILE;
    this.cx=this.x+TILE*.5;this.cz=this.z+TILE*.5;
    this.cell=w.paving.cell(tx,tz);
    this.pavers=localPaving(this.x,this.z);
    const position=floor.geometry.attributes.position;
    this.side=Math.round(Math.sqrt(position.count));
    this.ground=position.array;this.step=TILE/(this.side-1);
    this.main=new Builder();this.decor=new Builder();
    this.paving=w.paving;
  }
  y(x,z){
    // Use the very triangles underneath the road so no terrain pokes
    // through on a steep hill. The same sampler supports all terrain LODs.
    const n=this.side,h=this.ground;
    const u=clamp((x-this.x)/this.step,0,n-1),v=clamp((z-this.z)/this.step,0,n-1);
    const i=Math.min(u|0,n-2),j=Math.min(v|0,n-2);
    const m=3*(j*n+i)+1,t=u-i,s=v-j;
    if(t+s<1)return h[m]*(1-t-s)+h[m+3]*t+h[m+n*3]*s;
    return h[m+3]*(1-s)+h[m+n*3]*(1-t)+h[m+n*3+3]*(s+t-1);
  }
  top(x,z,type){
    return surfaceHeight(type,this.y(x,z),x,z,this.cell.ramps);
  }
  typeNear(x,z){
    const cell=x>=this.x&&x<this.x+TILE&&z>=this.z&&z<this.z+TILE?this.cell:undefined;
    return this.paving.typeAt(x,z,cell);
  }
  onBorder(x,z){
    return x===this.x||x===this.x+TILE||z===this.z||z===this.z+TILE;
  }
  fascia(x,z,u,v,type,c,texture){
    if(x===u&&(x===this.x||x===this.x+TILE)||z===v&&(z===this.z||z===this.z+TILE))return;
    const b=this.main,length=Math.hypot(u-x,z-v);
    if(length<.012)return;
    const kerb=type===KERB;
    const repeat=kerb?2.85:1.652,vHi=kerb?.19:.413,vLo=kerb?.02:0;
    const cTop=kerb?0xbdb6a8:c,cBot=kerb?0x767168:tint(c,.72);
    const n=Math.max(1,Math.ceil(length/(this.lod<1?1.7:3.2)));
    let A=[x,this.top(x,z,type),z],B=[x,this.y(x,z)-.135,z];
    const alongStart=(x*(u-x)+z*(v-z))/length;
    for(let i=1;i<=n;i++){
      const X=mix(x,u,i/n),Z=mix(z,v,i/n),H=this.y(X,Z);
      const C=[X,this.top(X,Z,type),Z],D=[X,H-.135,Z];
      const q=(alongStart+(i-1)*length/n)/repeat,r=q+length/n/repeat;
      b.face(A,C,D,B,[cTop,cTop,cBot,cBot],texture,[q,vHi,r,vHi,r,vLo,q,vLo]);
      A=C;B=D;
    }
  }
  kerbRing(ring){
    const b=this.main,count=ring.length/2;
    const edges=new Array(count);
    const isLower=t=>t!==KERB&&t!==PAVEMENT&&t!==PRECINCT&&t!==SQUARE;
    for(let k=0,j=ring.length-2;k<count;j=k*2,k++){
      const x=ring[j],z=ring[j+1],u=ring[k*2],v=ring[k*2+1];
      if(x===u&&(x===this.x||x===this.x+TILE)||z===v&&(z===this.z||z===this.z+TILE))continue;
      const len=Math.hypot(u-x,v-z);
      if(len<.012)continue;
      const mx=(x+u)*.5,mz=(z+v)*.5,nx=(v-z)/len,nz=(x-u)/len;
      const a=isLower(this.typeNear(mx+nx*.08,mz+nz*.08));
      const c=isLower(this.typeNear(mx-nx*.08,mz-nz*.08));
      if(a!==c){
        const sign=a?1:-1;
        edges[k]={x,z,u,v,len,ox:nx*sign,oz:nz*sign};
      }else{
        this.fascia(x,z,u,v,KERB,0xa9a499,S.granite);
      }
    }
    const miter=new Array(count);
    for(let k=0;k<count;k++){
      const x=ring[k*2],z=ring[k*2+1];
      if(this.onBorder(x,z)){miter[k]=[0,0];continue}
      const e0=edges[k],e1=edges[(k+1)%count];
      if(e0&&e1){
        const sx=e0.ox+e1.ox,sz=e0.oz+e1.oz,d2=sx*sx+sz*sz;
        if(d2>1e-4){
          const sc=Math.min(1.4,2/d2);
          miter[k]=[sx*sc,sz*sc];
        }else miter[k]=[e0.ox,e0.oz];
      }else if(e0)miter[k]=[e0.ox,e0.oz];
      else if(e1)miter[k]=[e1.ox,e1.oz];
      else miter[k]=[0,0];
    }
    for(let k=0;k<count;k++){
      const e=edges[k];
      if(!e)continue;
      const prev=(k-1+count)%count;
      const [mx0,mz0]=miter[prev],[mx1,mz1]=miter[k];
      const {x,z,u,v,len,ox,oz}=e;
      const flip=(v-z)*ox-(u-x)*oz<0;
      const n=Math.max(1,Math.ceil(len/1.4));
      const alongStart=(x*(u-x)+z*(v-z))/len;
      const pt=t=>{
        const X=mix(x,u,t),Z=mix(z,v,t),H=this.y(X,Z),top=this.top(X,Z,KERB);
        const bev=clamp((top-H-.065)*.22,0,.024);
        const off=bev*.78,oxM=mix(mx0,mx1,t)*off,ozM=mix(mz0,mz1,t)*off;
        return [[X,top,Z],[X+oxM,top-bev,Z+ozM],[X+oxM,H-.135,Z+ozM]];
      };
      let [At,Am,Ab]=pt(0);
      for(let i=1;i<=n;i++){
        const [Ct,Cm,Cb]=pt(i/n);
        const q=(alongStart+(i-1)*len/n)/2.85,r=q+len/n/2.85;
        if(flip){
          b.face(Ct,At,Am,Cm,[0xdcd5c7,0xdcd5c7,0xc4bdb0,0xc4bdb0],S.kerb,[r,.08,q,.08,q,0,r,0]);
          b.face(Cm,Am,Ab,Cb,[0xbdb6a8,0xbdb6a8,0x767168,0x767168],S.granite,[r,.19,q,.19,q,.02,r,.02]);
        }else{
          b.face(At,Ct,Cm,Am,[0xdcd5c7,0xdcd5c7,0xc4bdb0,0xc4bdb0],S.kerb,[q,.08,r,.08,r,0,q,0]);
          b.face(Am,Cm,Cb,Ab,[0xbdb6a8,0xbdb6a8,0x767168,0x767168],S.granite,[q,.19,r,.19,r,.02,q,.02]);
        }
        At=Ct;Am=Cm;Ab=Cb;
      }
    }
  }
  surface(part){
    for(const _ of this.surfaceSteps(part)){ /* synchronous use */ }
  }
  *surfaceSteps(part,over=null){
    const type=part.type,original=styles[type];
    const styled=this.pavers&&(type===PAVEMENT||type===PATH||type===PRECINCT||this.pavers===solPavers&&type===SETTS||this.pavers===santaPavers&&type===CARPARK);
    const deco=type===CARPARK&&this.pavers!==santaPavers||type===SQUARE||type===PRECINCT&&Math.abs(part.x)<653&&Math.abs(part.z)<480;
    const b=deco?this.decor:this.main;
    const vertices=[],flat=[],holes=[];
    const bevel=this.lod===0&&type===KERB;
    for(const [h,ring] of part.rings.entries()){
      if(h)holes.push(vertices.length);
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        const x=ring[i],z=ring[i+1];
        vertices.push(xyz(x,z));flat.push(x,z);
        if(!bevel&&this.lod<2&&type!==CHANNEL){
          const c=type===KERB?0xa9a499:raised.has(type)?0xb1a999:type===GRAVEL?0x8b6a48:0x716c63;
          this.fascia(ring[j],ring[j+1],x,z,type,c,type===KERB?S.granite:S.stone);
        }
      }
      if(bevel)this.kerbRing(ring);
    }
    const emit=(p,h)=>{
      const start=b.tex.length;
      let style=original;
      if(styled){
        let X=0,Z=0;
        for(const [x,z] of p){X+=x;Z+=z}
        style=this.pavers(X/p.length,Z/p.length,type)||original;
      }
      const color=style[0],tex=style[1],repeat=style[2],depth=style[3]||repeat;
      for(let i=0;i<p.length;i++){
        const [x,z]=p[i];
        const Y=h??this.top(x,z,type);
        const local=style[4]?.(x,z);
        const u=deco?(x-this.x)/TILE:(local?local[0]:x)/repeat;
        const v=deco?1-(z-this.z)/TILE:(local?local[1]:z)/depth;
        b.vert(x,Y,z,0,1,0,color,u,v,tex);
        if(i>=2)b.index.push(start,start+i,start+i-1);
      }
    };
    const stair=p=>{
      for(let q of p)q[3]=this.y(q[0],q[1])+.018;
      const [lo,hi]=span(p,3);
      let h=Math.ceil((lo+.00001)/STEP_RISE)*STEP_RISE;
      while(h<hi-1e-5){
        const [a,c]=divide(p,3,h);
        if(a.length>=3)emit(a,h+.032);
        const pts=a.filter(q=>Math.abs(q[3]-h)<1e-5);
        if(pts.length>1){
          const A=pts[0],B=pts.at(-1),v=h+.032;
          b.face([A[0],v,A[1]],[B[0],v,B[1]],[B[0],v+STEP_RISE,B[1]],[A[0],v+STEP_RISE,A[1]],0x827a6f,S.granite);
        }
        p=c;h+=STEP_RISE;
      }
      if(p.length>=3)emit(p,h+.032);
    };
    const tris=earcut(flat,holes);
    const fn=type===STEPS?stair:raised.has(type)&&this.lod<2&&this.cell.ramps.length?p=>{
      const a=p[0],margin=this.step*1.52;
      if(this.cell.ramps.some(q=>Math.abs(a[0]-q.x)<q.range+margin&&Math.abs(a[1]-q.z)<q.range+margin))
        gridCut(p,0,this.lod===0?1:1.5,emit);
      else emit(p);
    }:emit;
    let limit=b.tex.length+3072;
    for(let i=0;i<tris.length;i+=3){
      const a=vertices[tris[i]],v=vertices[tris[i+1]],c=vertices[tris[i+2]];
      if(Math.abs((v[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(v[1]-a[1]))<1e-6)continue;
      gridCut([a,v,c],0,this.step,fn);
      if(b.tex.length>=limit||over?.()){
        limit=b.tex.length+3072;
        yield;
      }
    }
  }
}
// The street streamer can yield within a large intersection. These partial
// batches are private until the complete cell replaces its predecessor.
export function* pavingSteps(w,materials,group,tx,tz,lod,floor,over=null){
  const tile=new PavedTile(w,tx,tz,floor,lod,StreamBatch);
  if(!tile.cell.parts.length)return;
  let limit=2048;
  for(const p of tile.cell.parts){
    yield* tile.surfaceSteps(p,over);
    if(tile.main.tex.length+tile.decor.tex.length>=limit||over?.()){
      limit=tile.main.tex.length+tile.decor.tex.length+2048;
      yield;
    }
  }
  markStreets(tile);
  yield;
  for(const [batch,material,name] of [[tile.main,materials.main,'Roads and pavements'],[tile.decor,floor.material,'Squares and mosaics']]){
    if(!batch.tex.length)continue;
    const mesh=batch.mesh(material,false,true);
    mesh.name=name+' · '+tx+' '+tz;
    mesh.matrixAutoUpdate=false;mesh.matrixWorldAutoUpdate=false;
    group.add(mesh);
  }
}
export function pavingTile(...args){
  for(const _ of pavingSteps(...args)){ /* synchronous use */ }
}

