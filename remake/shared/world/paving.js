import earcut from 'earcut';
import {refuge} from './sites/irmaos.js';
import {clamp,smoothstep,extents,inside} from '../core/math.js';
import {barrosTable} from './sites/universidade.js';
import {celeirosTables} from './sites/celeiros.js';
import {clipArealPaving} from './sites/areal.js';

export const ASPHALT=0,SETTS=1,GRAVEL=2,PAVEMENT=3,PATH=4,BIKE=5,PRECINCT=6,
  STEPS=7,CARPARK=8,SQUARE=9,CHANNEL=10,KERB=11,CONCRETE=12,WOOD=13;
export const STEP_RISE=.147;
const rise=[.049,.057,.042,.193,.079,.081,.083,.086,.049,.079,.044,.197,.053,.098];
const TILE=96;
const key=(i,j)=>i*8192+j;
// The Caires tunnel is one three-lane bore, not two portals split by this
// mapped grass wedge. Pave the local throat so the one- and two-lane flows
// read as a single entrance while retaining their separate route IDs.
const cairesMouths=[
  new Float64Array([-694.6,586.5,-693.9,587.8,-705.9,593,-706.1,591.5]),
  new Float64Array([-684.3,638.8,-678.3,636,-672.9,632.2,-672.1,635.1,-682.2,641.1])
];
// Repacked data keeps the two carriageways as separate polygons either side
// of the former grass wedge at the southern throat; bridge the centre gap so
// the bus-stop approach remains continuous asphalt.
const cairesThroat=[
  new Float64Array([-723.4,469.25,-718.45,469.25,-718.45,480.2,-723.4,480.2]),
  new Float64Array([-723.4,479.8,-718.45,479.8,-718.45,508.35,-723.4,508.35])
];
// The packed surface map left a thin strip of asphalt and gutter between
// the two southern ramp cutouts. Its last piece joins the surface road.
function trimCaires(ring){
  const {minX,maxX,minZ,maxZ}=extents(ring);
  if(minX>=-676.36&&maxX<=-658.18&&minZ>=641.36&&maxZ<=672)return null;
  if(minX===-650.44&&minZ===686.35&&ring[0]===-637.34)
    return new Float64Array([...ring.slice(0,4),-649.31,688.34,-649.18,688.26,...ring.slice(16)]);
  if(minX===-658.51&&minZ===672){
    const tip=ring.findIndex((x,i)=>!(i%2)&&x===-648.96&&ring[i+1]===688.14);
    if(tip>0){
      const road=ring.slice(tip-2);
      road[0]=-649.18;road[1]=688.26;
      return road;
    }
  }
  return ring;
}
// At the Caires bus stop the packed map reserves a tunnel cut before
// the descent. Extend the street to the opposing carriageway instead.
function cairesApproach(r,type,j){
  if(j===4){
    if(type===KERB&&r[0]===-727.68&&r[1]===480)
      return new Float64Array([...r.slice(0,34),-726.63,469.48,-727.47,480]);
    if(type===CHANNEL&&r[0]===-726.5&&r[1]===469.62)return r.slice(0,8);
    if(type===CHANNEL&&r[0]===-722.18&&r[1]===469.14)return r.slice(4);
    if(type===CHANNEL&&r[0]===-721.22&&r.length===12)return null;
    if(type===ASPHALT&&r[0]===-720.92&&r.length===10)return null;
    if(type===ASPHALT&&r[0]===-723.8&&r[1]===478.5)
      return new Float64Array([-727.34,480,-726.5,469.62,-726.47,469.26,
        -722.18,469.14,-721.36,469.02,-721.34,469.04,-721.33,469.11,
        -721.31,469.25,-719.8,469.2,
        -718.4,468.97,-718.79,476.11,-718.8,476.22,-718.89,480]);
  }else if(type===ASPHALT&&r[18]===-723.58&&r[19]===480){
    return new Float64Array([...r.slice(0,18),-718.75,480,-718.87,484.72,
      -719.02,491.45,-718.93,494.87,-718.83,498.44,-718.73,501.49,
      -718.63,504.54,-718.64,507.59,-718.62,508.2,-722.26,508.26,...r.slice(38)]);
  }
  return r;
}
function decode(encoded,i,j){
  const x=i*TILE,z=j*TILE,bin=atob(encoded),parts=[];
  let index=0;
  const byte=()=>bin.charCodeAt(index++);
  const u16=()=>byte()|(byte()<<8);
  while(index<bin.length){
    const type=byte(),count=byte(),rings=[];
    for(let k=0;k<count;k++){
      const n=u16(),p=new Float64Array(n*2);
      for(let q=0;q<2*n;q+=2){p[q]=x+u16()*.01;p[q+1]=z+u16()*.01}
      rings.push(p);
    }
    if(i===-8&&(j===4||j===5)){
      rings[0]=cairesApproach(rings[0],type,j);
      if(!rings[0])continue;
    }
    if((i===-8||i===-7)&&(j===6||j===7)&&(type===ASPHALT||type===CHANNEL)){
      rings[0]=trimCaires(rings[0]);
      if(!rings[0])continue;
    }
    parts.push({type,rings,...extents(rings[0])});
  }
  return parts;
}
function within(a,x,z){
  return x<=a.maxX&&z<=a.maxZ&&x>=a.minX&&z>=a.minZ&&inside(x,z,a.rings);
}
// Crossing centre nodes and fitted stop-line spans. Where the source node
// lies at a fork the first adjoining segment can be only a single lane.
// DGT Ortofotos 2025 supply the full crossing, adjusted to the game kerbs.
// Rows are [node X, Z, painted centre X, Z, across-road angle, half-width,
// optional surface, optional length, optional raised table approach length].
// tools/paving.py uses these same profiles to widen the junction and leave
// room for the two lowered landings without changing the route graph.
export const crossingProfiles=[
  ...celeirosTables,
  [barrosTable.x,barrosTable.z,barrosTable.x,barrosTable.z,barrosTable.dir,
    barrosTable.half,SETTS,barrosTable.length,barrosTable.ramp],
  // São Vítor, Confiança, the cycle transition, Vilar and Peões.
  [1565.9,-535.4,1565.79,-535.96,-.043,2.421,ASPHALT,2.042],
  [1646.1,-554.8,1646.13,-554.33,1.50362,2.953],
  [1722.5,-560.4,1722.48,-559.74,1.507,2.786],
  [2137.3,-823,2136.93,-822.26,-.731,4.76],
  [2239,-898.4,2238.42,-897.67,.837,4.678],
  // Return from Irmãos Sousa to Avenida Robert Smith.
  [1818.8,869,1818.56,869.13,1.124,2.39],
  [1830.3,880.1,1830.36,880.1,-.12,1.992],
  // Imaculada Conceição and the access roads on its north side.
  [-481.3,796.7,-482.37,797.08,-.541,5.114],
  [-267.7,682.9,-268.71,683.48,-.485,6.338,SETTS],
  [-241.8,669.1,-240.08,668.42,-.485,7.23,SETTS],
  [71.3,555.6,72.4,555.24,-.309,4.47,SETTS],
  [413.2,455.4,413.1,455.2,1.14,3.07],
  // The two roundabouts on Rua Cidade do Porto.
  [-721.2,1136.5,-721.25,1136.54,2.848,4.492],
  [-725.9,1210.7,-726.79,1210.21,.451,6.097],
  [-1025.1,1681.5,-1024.66,1681.73,.401,4.556],
  [-1061,1686.8,-1061.25,1686.49,2.178,4.127],
  [-1051.2,1722.8,-1051.08,1722.85,.56,4.6],
  [-1033.6,1725.1,-1033.85,1724.96,-2.588,3.311],
  // Four untagged zebras across the service lanes in Ferreiros.
  [-1094.8,1773.8,-1094.81,1773.79,2.133,2.864],
  [-1107.7,1779.1,-1107.62,1779.14,.566,3.794],
  [-1135.7,1843.3,-1135.85,1842.63,2.126,4.961],
  [-1157.1,1873.5,-1156.42,1873.13,2.126,5.454],
];
const rampKey=(x,z)=>Math.round(x*10)*1e6+Math.round(z*10);
const measured=new Map(crossingProfiles.map(([px,pz,x,z,dir,half,,length,ramp])=>[rampKey(px,pz),{x,z,dir,half,length,ramp}]));

// The raised crossing meets the existing pavement. Ordinary zebras lower
// their kerbs instead. The mesh samples this same section along the road.
export function tableHeight(q,along){
  return rise[ASPHALT]+(rise[PAVEMENT]-rise[ASPHALT])*clamp((q.length/2-Math.abs(along))/q.ramp,0,1);
}

const empty={parts:[],ramps:[]};
export function surfaceHeight(type,ground,x,z,ramps) {
  if(type<0)return ground;
  if(type===STEPS)return Math.ceil((ground+.018)/STEP_RISE)*STEP_RISE+.032;
  const dy=rise[type];
  if(type!==KERB&&type!==PAVEMENT||!ramps?.length)return ground+dy;
  // A dropped kerb runs the full width of a crossing. Ease back up on
  // either side so the wheelchair ramp doesn't leave a lip in the carriageway.
  let fade=1;
  for(let r of ramps){
    if(r.ramp)continue;
    const dx=x-r.x,dz=z-r.z;
    if(Math.abs(dx)>r.range||Math.abs(dz)>r.range)continue;
    const cross=Math.abs(dx*r.rx+dz*r.rz);
    const along=Math.abs(dz*r.rx-dx*r.rz);
    const d=Math.max(along-1.602,cross-r.half-.368);
    fade=Math.min(fade,smoothstep(0,1.336,d));
  }
  return ground+.055+(dy-.055)*fade;
}
export class Paving {
  constructor(w,data){
    this.world=w;this.packed=new Map();this.cache=new Map();this.lastKey=null;this.limit=176;
    for(const [i,j,bin] of data||[])this.packed.set(key(i,j),bin);
  }
  trim(){
    while(this.cache.size>this.limit)this.cache.delete(this.cache.keys().next().value);
  }
  fillRamps(tile,i,j){
    const ramps=[];
    let surveyed;
    const cx=(i+.5)*TILE,cz=(j+.5)*TILE;
    for(const pt of this.world.points.query(cx,cz,TILE*.5+14)){
      if(pt.kind!==3)continue;
      const q=this.world.nearestRoad(pt.x,pt.z,{maxKind:4,limit:10});
      if(!q||q.dist>Math.max(.63,q.road.width*.162)||q.road.flags&6&&!q.road.underDeck)continue;
      const span=measured.get(rampKey(pt.x,pt.z));
      const {road}=q,{x,z}=span||q;
      const dir=span?.dir??q.segment.dir,half=span?.half??road.width*.5;
      if(ramps.some(p=>(p.x-x)**2+(p.z-z)**2<3.12**2))continue;
      const cycle=this.world.nearestRoad(pt.x,pt.z,{minKind:7,maxKind:7,limit:.49});
      const bike=cycle&&Math.abs(Math.sin(cycle.segment.dir-dir))>.61?cycle.segment:null;
      ramps.push({x,z,half,dir,bike,rx:Math.cos(dir),rz:Math.sin(dir),range:half+3.45,road});
      if(span){
        const ramp=ramps[ramps.length-1];
        if(span.length)ramp.length=span.length;
        if(span.ramp)ramp.ramp=span.ramp;
        (surveyed??=[]).push(ramp);
      }
    }
    tile.ramps=ramps;tile.surveyed=surveyed;
  }
  cell(i,j,needRamps=true){
    const id=key(i,j);
    if(id===this.lastKey&&(!needRamps||this.last.ramps!==null))return this.last;
    let tile=this.cache.get(id);
    if(!tile){
      const encoded=this.packed.get(id);
      if(!encoded)tile=empty;
      else{
        const parts=decode(encoded,i,j);
        if(i>=6&&i<=14&&j>=-15&&j<=-12){
          const clipped=[];
          const triangulate=part=>{
            const flat=[],holes=[];
            for(let ri=0;ri<part.rings.length;ri++){
              const ring=part.rings[ri];
              if(ri)holes.push(flat.length/2);
              for(let k=0;k<ring.length;k++)flat.push(ring[k]);
            }
            const tris=earcut(flat,holes),out=[];
            for(let k=0;k<tris.length;k+=3){
              const a=tris[k],b=tris[k+1],c=tris[k+2];
              const ring=new Float64Array([
                flat[a*2],flat[a*2+1],flat[b*2],flat[b*2+1],flat[c*2],flat[c*2+1]
              ]);
              for(const piece of clipArealPaving(ring))
                out.push({...part,rings:[piece],...extents(piece)});
            }
            return out;
          };
          for(const p of parts){
            if(p.maxX<620||p.minX>1360||p.maxZ<-1450||p.minZ>-1240){clipped.push(p);continue}
            const probe=clipArealPaving(p.rings[0]);
            if(probe.length===1&&probe[0]===p.rings[0]){clipped.push(p);continue}
            clipped.push(...triangulate(p));
          }
          parts.length=0;parts.push(...clipped);
        }
        if(i===-8&&j===6)for(const ring of cairesMouths)
          parts.push({type:ASPHALT,rings:[ring],...extents(ring),mouth:true});
        if(i===-8&&(j===4||j===5)){
          const ring=cairesThroat[j-4];
          parts.push({type:ASPHALT,rings:[ring],...extents(ring),mouth:true});
        }
        if(i===19&&j===9){
          const ring=new Float64Array(refuge);
          parts.push({type:PAVEMENT,rings:[ring],...extents(ring)});
        }
        tile={parts,ramps:null,surveyed:undefined};
        if(this.cache.size>=this.limit)this.cache.delete(this.cache.keys().next().value);
        this.cache.set(id,tile);
      }
    }
    if(needRamps&&tile.ramps===null)this.fillRamps(tile,i,j);
    this.lastKey=id;this.last=tile;
    return tile;
  }
  typeAt(x,z,cell=this.cell(Math.floor(x/TILE),Math.floor(z/TILE),false)){
    for(const p of cell.parts)if(p.mouth&&within(p,x,z))return p.type;
    for(let p of cell.parts)if(within(p,x,z))return p.type;
    return -1;
  }
  height(x,z,h){
    const i=Math.floor(x/TILE),j=Math.floor(z/TILE);
    const tile=this.cell(i,j,false);
    const k=this.typeAt(x,z,tile);
    if((k===KERB||k===PAVEMENT||k===SETTS)&&tile.ramps===null)this.fillRamps(tile,i,j);
    if(k===SETTS&&tile.surveyed)for(const q of tile.surveyed){
      if(!q.ramp)continue;
      const dx=x-q.x,dz=z-q.z,along=dz*q.rx-dx*q.rz;
      if(Math.abs(along)<=q.length/2+.01&&Math.abs(dx*q.rx+dz*q.rz)<=q.half+.06)
        return h+tableHeight(q,along);
    }
    return surfaceHeight(k,h,x,z,tile.ramps);
  }
}
// Road properties preserve surveyed values. Width-based lane estimates are
// used only on untagged stretches and never create extra routing connections.
export function attributes(road,props){
  const [lanes=0,forward=0,sides=0,surface=0,info=0,limit=0,ref='',turns='',back='']=props||[];
  const ow=!!(road.flags&1),width=road.width;
  const estimate=road.kind===0?Math.max(1,Math.round((width-.42)/3.48)):
    road.kind<=3&&width>=5.42?Math.max(2,Math.round((width-.382)/3.226)):1;
  road.lanes=clamp(lanes||estimate,1,6);
  road.forward=clamp(forward||(ow?road.lanes:Math.ceil(road.lanes/2)),1,road.lanes);
  road.sides=sides;road.surface=surface;road.info=info;
  road.limit=limit;road.ref=ref;road.turns=turns;road.backTurns=back;
  return road;
}

