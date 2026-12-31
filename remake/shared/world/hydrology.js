import {inside,extents,mix,nearest,dist2,dSegment2,smoothstep} from '../core/math.js';
import {beachSlope} from './sites/prado.js';

const key=(x,z)=>x*16384+z;
export const TANK=0,POOL=1,RIVER=2,RESERVOIR=3,CREEK=4;

// A clipping seam between streamed tiles is not a bank.
export function sharedEdge(x,z,X,Z){
  return x===X&&Math.abs(x/96-Math.round(x/96))<.0000001||
    z===Z&&Math.abs(z/96-Math.round(z/96))<.0000001;
}

export class Hydrology {
  constructor(w,data=[]){
    this.w=w;this.patches=new Map();this.lakes=new Map();
    for(let [i,j,kind,cm,u,v,rings] of data){
      for(const r of rings)for(let k=0;k<r.length;k++)r[k]*=.01;
      const a={kind,rings,...extents(rings[0])};
      if(kind===RESERVOIR)a.y=cm*.01;
      if(kind===TANK||kind===POOL){
        // Share one still-water level across all pieces, including those
        // clipped to different streamed cells.
        const id=u*200000+v;
        let lake=this.lakes.get(id);
        if(!lake)this.lakes.set(id,lake={y:w.height(u*.1,v*.1)-.2,area:0});
        const r=rings[0];let area=0;
        for(let l=0,m=r.length-2;l<r.length;m=l,l+=2){
          lake.y=Math.min(lake.y,w.height(r[l],r[l+1])-.165);
          area+=r[m]*r[l+1]-r[m+1]*r[l];
        }
        lake.area+=Math.abs(area)*.5;
        a.lake=lake;
      }
      const k=key(i,j);
      let list=this.patches.get(k);
      if(!list)this.patches.set(k,list=[]);
      list.push(a);
    }
    for(const list of this.patches.values())for(const item of list)if(item.lake)item.y=item.lake.y;
    // Gameplay depths in metres. The packed water layer groups ornamental
    // basins with lakes; set the profile on the whole lake, across tile cuts.
    for(const [x,z,depth] of [
      [-174.6,-273.1,.24],[-91.5,-276.9,.32], // Praça Conde de Agrolongo
      [-27,-145,.32],[1310,-1238,.3], // Santa Bárbara and Chafariz do Bairro
      [1075,179,.48],[1088,205,.48], // Lagos do Tribunal
      [-409,-119,.25],[-386,-140,.25],[2150,925,.24],[-606,119,.3],[-634,279,.3]
    ]){
      const body=this.at(x,z);
      if(body?.kind===POOL)body.lake.depth=depth;
    }
  }
  cell(i,j){return this.patches.get(key(i,j))}
  at(x,z){
    const areas=this.cell(Math.floor(x/96),Math.floor(z/96));
    if(areas)for(let a of areas){
      if(x>=a.minX&&x<=a.maxX&&z>=a.minZ&&z<=a.maxZ&&inside(x,z,a.rings))return a;
    }
    return null;
  }
  level(a,x,z){
    if(a.y!==undefined)return a.y;
    // River height is sampled along the centre line, so the two banks of
    // a cross-section share one waterline even on sloping terrain.
    let channel,point,min=14*14;
    const w=this.w;
    for(const s of w.segments.query(x,z,14)){
      if(s.road.kind!==10)continue;
      const q=nearest(x,z,s.ax,s.az,s.bx,s.bz);
      const d=dist2(x,z,q.x,q.z);
      if(d<min){channel=s;point=q;min=d}
    }
    const cut=a.kind===CREEK?.69:1.55;
    if(!channel)return w.height(x,z)-cut;
    const {ax,az,bx,bz,len}=channel;
    const count=Math.ceil(len/9.3),p=point.t*count,i=Math.floor(p);
    const sample=t=>w.height(mix(ax,bx,t),mix(az,bz,t));
    const h=mix(sample(i/count),sample(Math.min(1,(i+1)/count)),p-i);
    return Math.min(w.height(x,z)-.23,h-cut);
  }
  surface(x,z,fallback){
    const a=this.at(x,z);
    return a?this.level(a,x,z):fallback;
  }
  swimmable(x,z){
    const body=this.at(x,z);
    if(!body||body.kind===TANK||body.kind===POOL&&body.lake.area<70&&!body.lake.depth)return null;
    return body;
  }
  // Estimate immersion from the nearest real shoreline, including islands
  // and banks in adjacent tiles. Stop at swimming depth.
  depth(body,x,z){
    if(body.lake?.depth!==undefined)return body.lake.depth;
    if(body.kind===RESERVOIR&&x>-3378&&x<-3254&&z<-4845){
      return mix(.15,1.35,smoothstep(0,3.4,-beachSlope(x,z)));
    }
    const reach=body.kind===CREEK?1.6:body.kind===RIVER?.95:body.kind===RESERVOIR?3.4:2.8;
    let best=reach*reach;
    for(let i=Math.floor((x-reach)/96);i<=Math.floor((x+reach)/96);i++){
      for(let j=Math.floor((z-reach)/96);j<=Math.floor((z+reach)/96);j++){
        const patches=this.cell(i,j);
        if(!patches)continue;
        for(const a of patches){
          if(a.kind!==body.kind||a.lake!==body.lake||a.y!==body.y||
             x<a.minX-reach||x>a.maxX+reach||z<a.minZ-reach||z>a.maxZ+reach)continue;
          for(const r of a.rings)for(let k=0,l=r.length-2;k<r.length;l=k,k+=2){
            if(!sharedEdge(r[l],r[l+1],r[k],r[k+1]))
              best=Math.min(best,dSegment2(x,z,r[l],r[l+1],r[k],r[k+1]));
          }
        }
      }
    }
    return mix(.16,body.kind===CREEK?.58:1.35,smoothstep(0,reach,Math.sqrt(best)));
  }
  clearance(x,z){
    // Bridges and mapped fords remain on top of the water in the default
    // surface mode. Swimming can also query the actual water underneath.
    const roads=this.w.segments.at(Math.floor(x/96),Math.floor(z/96));
    for(const s of roads){
      if(s.road.kind>=10||s.road.underground)continue;
      const width=s.road.width*.5+(s.road.flags&2?1.12:.41);
      if(x<s.minX-width||x>s.maxX+width||z<s.minZ-width||z>s.maxZ+width)continue;
      const q=nearest(x,z,s.ax,s.az,s.bx,s.bz);
      if(dist2(q.x,q.z,x,z)<=width*width)return true;
    }
    return false;
  }
}
