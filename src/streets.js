import earcut from 'earcut';
import {Batch} from './geometry.js';
import {S} from './surfaces.js';
import {clamp,dist2,mix,inside,smoothstep} from './math.js';
import {ASPHALT,SETTS,GRAVEL,PAVEMENT,PATH,BIKE,PRECINCT,STEPS,CARPARK,SQUARE,CHANNEL,KERB,CONCRETE,WOOD,STEP_RISE,surfaceHeight} from './paving.js';
import {markStreets} from './roadpaint.js';
import {grid as solGrid} from './solnascentePlots.js';
const TILE=96;
const styles=[
  [0x585a60,S.asphalt,3.54], [0x928d87,S.graniteFloor,2.38],
  [0xae885f,S.earth,2.934], [0xe3d9c5,S.sidewalk,1.687],
  [0xdacdbb,S.slabs,3.546], [0xa94435,S.asphalt,3.13],
  [0xd6cbb9,S.graniteFloor,2.25], [0xd1c2ae,S.stone,2.473],
  [0x76767a,S.asphalt,4.32], [0xdccfbd,S.calçada,2.549],
  [0x494949,S.stone,2.91], [0xded7c7,S.granite,2.243],
  [0xb4afa6,S.slabs,5.87], [0xa57e54,S.stone,1.94],
];
export const surfaceNames=['Asphalt','Granite setts','Gravel','Sidewalk','Footpath','Cycleway','Pedestrian street','Steps','Parking','Square','Gutter','Kerb','Concrete','Boardwalk'];
const raised=new Set([PAVEMENT,KERB]);
const sixSides=[0xfffefa,S.hexPavers,1.5,Math.sqrt(3)],oldStone=[0xd5d3c8,S.limestone,2.139,3.717];
const setts=[0xc9c5b9,S.graniteFloor,1.879],lightTile=[0xdbd6c9,S.interlock,2.118];
// Follow the fronts, including the cobbled stretch between the lower houses.
// Both sides of a tile boundary use the same world coordinates and scale.
const santa=[1509,-544,1736,-561,1763,-564,1786,-571,1823,-589,1888,-623,1958,-672,2083,-762,2170,-840,2248,-902];
function santaPavers(x,z){
  const n=santa.length;
  for(let i=2;i<n;i+=2){
    if(x>santa[i]+4)continue;
    const t=(x-santa[i-2])/(santa[i]-santa[i-2]),offset=z-mix(santa[i-1],santa[i+1],t);
    if(Math.abs(offset)>12.5||x<1508||x>2246)return null;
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
function localPaving(x,z){
  if(x>=-1632&&x< -1248&&z>=2304&&z<2784)return solPavers;
  if(x>1410&&x<2250&&z>-1000&&z< -520)return santaPavers;
  if(x>1660&&x<1950&&z>500&&z<910)return irmaosPavers;
  return null;
}
function irmaosPavers(x,z){
  if(x<1749||z<550||z>909)return null;
  if(z>834&&z<866&&x>1832&&x<1939)return oldStone;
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
function gridCut(p,k,step,emit){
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
  constructor(w,tx,tz,floor,lod){
    this.w=w;this.tx=tx;this.tz=tz;this.lod=lod;
    this.x=tx*TILE;this.z=tz*TILE;
    this.cx=this.x+TILE*.5;this.cz=this.z+TILE*.5;
    this.cell=w.paving.cell(tx,tz);
    this.pavers=localPaving(this.x,this.z);
    const position=floor.geometry.attributes.position;
    this.side=Math.round(Math.sqrt(position.count));
    this.ground=position.array;this.step=TILE/(this.side-1);
    this.main=new Batch();this.decor=new Batch();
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
  fascia(x,z,u,v,type,c,texture){
    if(x===u&&(x===this.x||x===this.x+TILE)||z===v&&(z===this.z||z===this.z+TILE))return;
    const b=this.main,length=Math.hypot(u-x,z-v);
    if(length<.012)return;
    const n=Math.max(1,Math.ceil(length/(this.lod<1?.851:1.923)));
    let A=[x,this.top(x,z,type),z],B=[x,this.y(x,z)-.135,z];
    const alongStart=(x*(u-x)+z*(v-z))/length;
    for(let i=1;i<=n;i++){
      const X=mix(x,u,i/n),Z=mix(z,v,i/n),H=this.y(X,Z);
      const C=[X,this.top(X,Z,type),Z],D=[X,H-.135,Z];
      const q=(alongStart+(i-1)*length/n)/1.652,r=q+length/n/1.652;
      b.face(A,C,D,B,c,texture,[q,.413,r,.413,r,0,q,0]);
      A=C;B=D;
    }
  }
  surface(part){
    for(const _ of this.surfaceSteps(part)){ /* synchronous use */ }
  }
  *surfaceSteps(part){
    const type=part.type,original=styles[type];
    const styled=this.pavers&&(type===PAVEMENT||type===PATH||this.pavers===solPavers&&type===SETTS);
    const deco=type===CARPARK||type===SQUARE||type===PRECINCT&&Math.abs(part.x)<653&&Math.abs(part.z)<480;
    const b=deco?this.decor:this.main;
    const vertices=[],flat=[],holes=[];
    for(const [h,ring] of part.rings.entries()){
      if(h)holes.push(vertices.length);
      for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
        const x=ring[i],z=ring[i+1];
        vertices.push(xyz(x,z));flat.push(x,z);
        if(this.lod<2&&type!==CHANNEL){
          const c=type===KERB?0xa9a499:raised.has(type)?0xb1a999:type===GRAVEL?0x8b6a48:0x716c63;
          this.fascia(ring[j],ring[j+1],x,z,type,c,type===KERB?S.granite:S.stone);
        }
      }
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
          b.face([A[0],v,A[1]],[B[0],v,B[1]],[B[0],v+STEP_RISE,B[1]],[A[0],v+STEP_RISE,A[1]],0x908577,S.granite);
        }
        p=c;h+=STEP_RISE;
      }
      if(p.length>=3)emit(p,h+.032);
    };
    const tris=earcut(flat,holes);
    const fn=type===STEPS?stair:raised.has(type)&&this.lod<2&&this.cell.ramps.length?p=>{
      const a=p[0],margin=this.step*1.52;
      if(this.cell.ramps.some(q=>Math.abs(a[0]-q.x)<q.range+margin&&Math.abs(a[1]-q.z)<q.range+margin))
        gridCut(p,0,this.lod===0?.5:1,emit);
      else emit(p);
    }:emit;
    let limit=b.tex.length+3072;
    for(let i=0;i<tris.length;i+=3){
      const a=vertices[tris[i]],v=vertices[tris[i+1]],c=vertices[tris[i+2]];
      if(Math.abs((v[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(v[1]-a[1]))<1e-6)continue;
      gridCut([a,v,c],0,this.step,fn);
      if(b.tex.length>=limit){
        limit=b.tex.length+3072;
        yield;
      }
    }
  }
}
// The street streamer can yield within a large intersection. These partial
// batches are private until the complete cell replaces its predecessor.
export function* pavingSteps(w,materials,group,tx,tz,lod,floor){
  const tile=new PavedTile(w,tx,tz,floor,lod);
  if(!tile.cell.parts.length)return;
  let limit=2048;
  for(const p of tile.cell.parts){
    yield* tile.surfaceSteps(p);
    if(tile.main.tex.length+tile.decor.tex.length>=limit){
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
    group.add(mesh);
  }
}
export function pavingTile(...args){
  for(const _ of pavingSteps(...args)){ /* synchronous use */ }
}

