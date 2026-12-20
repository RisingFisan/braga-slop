import {S} from '../../render/surfaces.js';
import {TAU} from '../../core/math.js';
import {conifer} from '../../scenery/foliage.js';
import {divider,parallelLines,stencil} from '../../scenery/roadpaint.js';
import {
  PONTE_MAIN_INDEX,PONTE_LINK_INDEX,PONTE_NAME,
  islandPoly,islandWalls,islandSign,islandSignAngle,
  islandCabinet,islandCabinetAngle,islandCypress,stopBar
} from '../../world/sites/celeiros/ponteDasTraves.js';

// Terrain-following masonry course matching the universidade.js pattern so
// kerb and low wall faces stay seated cleanly across the south slope.
function wallCourse(b,w,length,depth,base,top,col,tex,repeat){
  const end=length/2,v=depth/2;
  const edge=u=>{
    const [x,y,z]=b.xyz(u,0,0),dy=w.floor(x,z,null)-y;
    return [[u,dy+base,-v],[u,dy+base,v],[u,dy+top,v],[u,dy+top,-v]];
  };
  const a=edge(-end),c=edge(end),r=length/repeat,h=(top-base)/repeat;
  const uv=[0,0,r,0,r,h,0,h];
  b.face(a[1],c[1],c[2],a[2],col,tex,uv);
  b.face(c[0],a[0],a[3],c[3],col,tex,uv);
  b.face(a[2],c[2],c[3],a[3],col,tex);
  b.face(a[0],a[1],a[2],a[3],col,tex);
  b.face(c[1],c[0],c[3],c[2],col,tex);
}

// Raised granite-kerbed separator island with compacted earth/dry-grass bed
// between 5440/13648 and Av. de São Lourenço (3100).
function separatorIsland(b,w){
  const pts=islandPoly;
  const n=pts.length;
  let cx=0,cz=0;
  for(const [x,z] of pts){cx+=x;cz+=z;}
  cx/=n;cz/=n;
  const cy=w.floor(cx,cz,null);
  const kerbTop=.17,bedTop=.13;

  // Perimeter granite kerb faces and top lip.
  for(let i=0;i<n;i++){
    const [ax,az]=pts[i],[bx,bz]=pts[(i+1)%n];
    const ay=w.floor(ax,az,null),by=w.floor(bx,bz,null);
    const len=Math.hypot(bx-ax,bz-az)||1;
    const nx=(bz-az)/len,nz=-(bx-ax)/len;
    const t=.18;
    const aO=[ax,ay-.18,az],bO=[bx,by-.18,bz];
    const aT=[ax,ay+kerbTop,az],bT=[bx,by+kerbTop,bz];
    const aI=[ax+nx*t,ay+kerbTop,az+nz*t],bI=[bx+nx*t,by+kerbTop,bz+nz*t];
    const uv=[0,0,len/1.4,0,len/1.4,.28,0,.28];
    b.face(aO,bO,bT,aT,0xa59f96,S.granite,uv);
    b.face(aT,bT,bI,aI,0xb4aea4,S.granite,uv);
  }

  // Earth/dry-grass bed fan slightly below the kerb top.
  const centre=[cx,cy+bedTop,cz];
  for(let i=0;i<n;i++){
    const [ax,az]=pts[i],[bx,bz]=pts[(i+1)%n];
    const ay=w.floor(ax,az,null)+bedTop,by=w.floor(bx,bz,null)+bedTop;
    b.tri(centre,[ax,ay,az],[bx,by,bz],0x7c7458,S.earth);
  }

  // Low weathered concrete/stone retaining wall on the northern half.
  for(const p of islandWalls){
    b.in(p.x,w.floor(p.x,p.z,null),p.z,p.angle,()=>{
      wallCourse(b,w,p.length,p.depth,-.20,p.height-.06,0x9d9990,S.stone,1.6);
      wallCourse(b,w,p.length,p.depth+.04,p.height-.06,p.height,0xb2ada3,S.granite,1.8);
    });
  }

  // Standard Portuguese C15 circular no-parking sign (no text):
  // blue disc, red ring, single diagonal red bar.
  b.in(islandSign[0],w.floor(islandSign[0],islandSign[1],null),islandSign[1],islandSignAngle,()=>{
    b.cyl(0,1.18,0,.032,.034,2.40,0x85898b,8);
    // Metal backing disc and front face facing local +Z (south).
    b.in(0,2.24,.036,0,()=>{
      const r=.28,segs=20;
      const ring=(rad,z,col)=>{
        for(let i=0;i<segs;i++){
          const a0=i*TAU/segs,a1=(i+1)*TAU/segs;
          b.tri([0,0,z],[Math.cos(a0)*rad,Math.sin(a0)*rad,z],[Math.cos(a1)*rad,Math.sin(a1)*rad,z],col);
        }
      };
      // Grey backing disc (facing -Z) and front C15 face (facing +Z).
      for(let i=0;i<segs;i++){
        const a0=i*TAU/segs,a1=(i+1)*TAU/segs;
        b.tri([0,0,-.012],[Math.cos(a1)*r,Math.sin(a1)*r,-.012],[Math.cos(a0)*r,Math.sin(a0)*r,-.012],0x7d8184);
      }
      ring(r,.002,0xb62e29);
      ring(r-.052,.005,0x1d4f92);
      // Single red diagonal slash from top-left to bottom-right (C15), facing +Z.
      const d=r-.045,wBar=.032,c=Math.SQRT1_2;
      b.face(
        [-d*c-wBar*c,d*c-wBar*c,.008],
        [d*c-wBar*c,-d*c-wBar*c,.008],
        [d*c+wBar*c,-d*c+wBar*c,.008],
        [-d*c+wBar*c,d*c+wBar*c,.008],
        0xb62e29
      );
    });
  });

  // Low grey utility cabinet (no lettering).
  b.in(islandCabinet[0],w.floor(islandCabinet[0],islandCabinet[1],null),islandCabinet[1],islandCabinetAngle,()=>{
    b.box(0,.05,0,.48,.12,.32,0x7b7e80,S.granite);
    b.box(0,.50,0,.44,.86,.28,0xa3a49e,S.plain);
    b.box(0,.52,.146,.36,.72,.018,0xc2c2ba,S.plain);
  });

  // Tall narrow Mediterranean cypress behind the island nose.
  b.in(islandCypress[0],w.floor(islandCypress[0],islandCypress[1],null),islandCypress[1],0,()=>{
    const first=b.tex.length;
    if(b.prop?.('tree',0,0,0)!==false)conifer(b);
    b.cutaway(first);
  });
}

export function setup(w,sites){
  const main=w.roads[PONTE_MAIN_INDEX];
  const link=w.roads[PONTE_LINK_INDEX];
  if(main?.name!==PONTE_NAME||link?.name!==PONTE_NAME)return;

  // Keep the engine's standard divider north of z=3721.3 (unverified stretch)
  // and omit centre dashes on the evidenced southern approach (z>=3721.3),
  // matching KartaView 2051934601 (2024-08-24). Because custom laneMarkings
  // skips signMarkings, draw the southbound stop bar at OSM node (-2050.2,3790.3).
  const northCut=38; // p[0..37] ends at (-2050.8, 3721.3)
  const north={...main,p:main.p.slice(0,northCut)};
  const stopSeg={x:stopBar.x,z:stopBar.z,dir:Math.atan2(0.4,-16.3)};
  main.laneMarkings=tile=>{
    divider(tile,north);
    if(tile.lod>=2)return;
    if(stopSeg.x>=tile.x&&stopSeg.x<tile.x+96&&stopSeg.z>=tile.z&&stopSeg.z<tile.z+96){
      const m=stencil(tile,stopSeg.x,stopSeg.z,stopSeg.dir,.021);
      m.rect(1.425,0,2.51,.36,0xf8f5eb);
    }
  };

  // Merge link 13648 has no centre line; continue a short dashed give-way
  // edge line across its eastern junction mouth onto Av. de São Lourenço.
  const mouth={p:[...link.p.slice(0,2),...link.p.slice(2,4)]};
  link.laneMarkings=tile=>{
    parallelLines(tile,mouth,[[-2.65,.11,.9,1.1,0xeae6d9]]);
  };

  sites.push({x:-2045,z:3783,r:100,fn:separatorIsland});
}
