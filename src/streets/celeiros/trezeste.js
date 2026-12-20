import {S} from '../../render/surfaces.js';
import {installBlock} from '../../scenery/blocks.js';
import {conifer} from '../../scenery/foliage.js';
import {regular,words} from '../../render/lettering.js';
import {mix} from '../../core/math.js';
import {parallelLines,stencil} from '../../scenery/roadpaint.js';
import {
  GUARDRAILS,RETAINING_WALL,WASTE_BIN,WEST_FENCE,
  UTILITY_POLES,EAST_UTILITY_POLE,
  SIGN_50_YIELD,SIGN_LANE_SPLIT,SIGN_ROUNDABOUT_BOARD,
  BACKDROP_TREES,SITE_CENTRES,ownerSiteIndex,
  TREZESTE_PATHS,polylineLength,samplePolyline
} from '../../world/sites/celeiros/trezeste.js';

const white=0xeae6d9;
const steel=0xb0b6b5;
const postCol=0x6a726e;
const concrete=0xc8c3b7;

// Draw tapered concrete retaining wall segments following road grade.
function drawRetainingWall(b,w){
  for(const p of RETAINING_WALL){
    const y0=w.floor(p.x0,p.z0,null)-.35;
    const y1=w.floor(p.x1,p.z1,null)-.35;
    const d=p.depth*.5;
    const nx=-Math.sin(p.angle)*d,nz=Math.cos(p.angle)*d;
    const a0=[p.x0-nx,y0,p.z0-nz],b0=[p.x0+nx,y0,p.z0+nz];
    const c0=[p.x0+nx,y0+p.h0+.35,p.z0+nz],d0=[p.x0-nx,y0+p.h0+.35,p.z0-nz];
    const a1=[p.x1-nx,y1,p.z1-nz],b1=[p.x1+nx,y1,p.z1+nz];
    const c1=[p.x1+nx,y1+p.h1+.35,p.z1+nz],d1=[p.x1-nx,y1+p.h1+.35,p.z1-nz];
    const r=p.length/2.6,h=(p.h0+p.h1)*.5/2.6;
    const uv=[0,0,r,0,r,h,0,h];
    b.face(a0,a1,d1,d0,concrete,S.stucco,uv);
    b.face(b1,b0,c0,c1,concrete,S.stucco,uv);
    b.face(d0,d1,c1,c0,0xd6d2c7,S.granite);
    b.face(a0,b0,c0,d0,concrete,S.stucco);
    b.face(b1,a1,d1,c1,concrete,S.stucco);
  }
}

// Low concrete kerb edging along road 8472 (both outer edges, north/00..06.jpg).
function drawKerbs(b,w){
  const pts=TREZESTE_PATHS[8472],len=polylineLength(pts);
  for(const off of [-5.06,5.06]){
    const n=14;
    for(let i=0;i<n;i++){
      const p0=samplePolyline(pts,len*i/n,off);
      const p1=samplePolyline(pts,len*(i+1)/n,off);
      const y0=w.floor(p0.x,p0.z,null)+.06;
      const y1=w.floor(p1.x,p1.z,null)+.06;
      b.beam([p0.x,y0,p0.z],[p1.x,y1,p1.z],.22,.13,0xb4b0a5);
    }
  }
}

// Dark grey four-wheel roadside waste bin (north/01..03.jpg).
function drawWasteBin(b,w){
  const y=w.floor(WASTE_BIN.x,WASTE_BIN.z,null);
  b.in(WASTE_BIN.x,y,WASTE_BIN.z,WASTE_BIN.dir-Math.PI/2,()=>{
    b.box(0,.58,0,1.14,.92,.88,0x333738);
    b.box(0,1.08,0,1.18,.12,.92,0x272b2c);
    b.box(0,1.16,-.06,1.02,.08,.76,0x2c3031);
    for(const sx of [-.44,.44])for(const sz of [-.34,.34])
      b.cyl(sx,.10,sz,.09,.09,.08,0x1d1f20,8);
  });
}

// West-side wire-mesh fence and utility poles with overhead catenary cables (north/01..06.jpg).
function drawFenceAndPoles(b,w){
  const n=20;
  for(let i=0;i<=n;i++){
    const t=i/n,x=mix(WEST_FENCE.x0,WEST_FENCE.x1,t),z=mix(WEST_FENCE.z0,WEST_FENCE.z1,t);
    const y=w.floor(x,z,null);
    b.cyl(x,y+.82,z,.05,.055,1.72,0x5f5549,6);
  }
  for(const h of [.52,.98,1.44]){
    let prev=null;
    for(let i=0;i<=6;i++){
      const t=i/6,x=mix(WEST_FENCE.x0,WEST_FENCE.x1,t),z=mix(WEST_FENCE.z0,WEST_FENCE.z1,t);
      const cur=[x,w.floor(x,z,null)+h,z];
      if(prev)b.beam(prev,cur,.018,.018,0x7e8382);
      prev=cur;
    }
  }
  const allPoles=[...UTILITY_POLES,EAST_UTILITY_POLE];
  for(const p of allPoles){
    const y=w.floor(p.x,p.z,null);
    b.cyl(p.x,y+4.0,p.z,.10,.15,8.2,0xa7a49c,8);
  }
  const cable=(a,c,sag=.55)=>{
    const ya=w.floor(a.x,a.z,null)+7.65,yc=w.floor(c.x,c.z,null)+7.65;
    for(const dv of [-.18,.18]){
      let prev=null;
      for(let i=0;i<=8;i++){
        const t=i/8;
        const cur=[mix(a.x,c.x,t),mix(ya,yc,t)+dv-sag*4*t*(1-t),mix(a.z,c.z,t)];
        if(prev)b.beam(prev,cur,.024,.024,0x2b2e30);
        prev=cur;
      }
    }
  };
  cable(UTILITY_POLES[0],UTILITY_POLES[1],.45);
  cable(UTILITY_POLES[1],UTILITY_POLES[2],.45);
  cable(UTILITY_POLES[0],EAST_UTILITY_POLE,.65);
}

// 50 km/h speed limit + Yield triangle + blank white distance plate facing northbound (upper-mid/00.jpg).
function drawSign50Yield(b,w){
  const p=SIGN_50_YIELD,y=w.floor(p.x,p.z,null);
  b.in(p.x,y,p.z,p.dir,()=>{
    b.cyl(0,1.52,0,.04,.04,3.1,0x858886,8);
    // Blank small rectangular supplementary plate (wording illegible in zoomed crop).
    b.box(0,1.62,.052,.44,.16,.03,0x7d807e);
    b.panel(0,1.62,.07,.41,.13,0xf2efe6);
    // Inverted Yield / Give Way triangle.
    b.poly([[-.36,2.28],[.36,2.28],[0,1.76]],.05,.025,0x7d807e);
    b.tri([-.36,2.28,.066],[.36,2.28,.066],[0,1.76,.066],0xb93026);
    b.tri([-.265,2.225,.072],[.265,2.225,.072],[0,1.86,.072],0xf5f2e9);
    // Circular 50 speed limit sign above.
    const r=.34,cy=2.70;
    for(let i=0;i<16;i++){
      const a0=i*Math.PI/8,a1=(i+1)*Math.PI/8;
      b.tri([0,cy,.062],[Math.cos(a0)*r,cy+Math.sin(a0)*r,.062],[Math.cos(a1)*r,cy+Math.sin(a1)*r,.062],0xb93026);
      b.tri([0,cy,.068],[Math.cos(a0)*(r-.065),cy+Math.sin(a0)*(r-.065),.068],[Math.cos(a1)*(r-.065),cy+Math.sin(a1)*(r-.065),.068],0xf5f2e9);
    }
    b.cyl(0,cy,.042,r,r,.026,0x7d807e,16);
    words(b,0,cy,.075,.39,.27,'50',0x222526,regular);
  });
}

// Blue climbing-lane split sign (1 NB down, 2 SB up) facing southbound (north/07.jpg, upper-mid/05.jpg).
function drawSignLaneSplit(b,w){
  const p=SIGN_LANE_SPLIT,y=w.floor(p.x,p.z,null);
  b.in(p.x,y,p.z,p.dir+Math.PI,()=>{
    for(const sx of [-.38,.38])b.cyl(sx,1.35,0,.04,.04,2.75,0x858886,8);
    b.box(0,2.10,.035,1.08,1.12,.04,0x818484);
    b.panel(0,2.10,.058,1.02,1.06,0x144b8f);
    // White border inset
    for(const [x,y0,w0,h0] of [[0,2.60,.98,.026],[0,1.60,.98,.026],[-.48,2.10,.026,1.02],[.48,2.10,.026,1.02]])
      b.panel(x,y0,.063,w0,h0,0xf5f2e9);
    // Left arrow pointing DOWN (opposing northbound lane)
    b.panel(-.27,2.10,.066,.055,.68,0xf5f2e9);
    b.tri([-.36,1.88,.067],[-.18,1.88,.067],[-.27,1.69,.067],0xf5f2e9);
    // Right stem pointing UP + branch splitting right (climbing lane)
    b.panel(.10,2.08,.066,.055,.72,0xf5f2e9);
    b.tri([.01,2.38,.067],[.19,2.38,.067],[.10,2.56,.067],0xf5f2e9);
    b.beam([.10,1.98,.067],[.31,2.20,.067],.048,.012,0xf5f2e9);
    b.panel(.31,2.30,.066,.055,.22,0xf5f2e9);
    b.tri([.22,2.38,.067],[.40,2.38,.067],[.31,2.56,.067],0xf5f2e9);
  });
}

// Advance roundabout diagram board on west edge of 8470 (lower-mid/00.jpg). No invented place text.
function drawRoundaboutBoard(b,w){
  const p=SIGN_ROUNDABOUT_BOARD,y=w.floor(p.x,p.z,null);
  b.in(p.x,y,p.z,p.dir,()=>{
    for(const sx of [-1.05,1.05])b.cyl(sx,1.95,0,.06,.06,3.95,0x878b8a,8);
    b.box(0,2.85,.05,2.75,1.72,.06,0x7e8281);
    b.panel(0,2.85,.085,2.65,1.62,0xefece3);
    // Stylized roundabout ring icon without place-name copy.
    const ry=2.82;
    for(let i=0;i<16;i++){
      const a0=i*Math.PI/8,a1=(i+1)*Math.PI/8;
      b.beam([Math.cos(a0)*.28,ry+Math.sin(a0)*.28,.095],
             [Math.cos(a1)*.28,ry+Math.sin(a1)*.28,.095],.07,.012,0x222526);
    }
    b.panel(0,2.38,.094,.075,.36,0x222526);
    b.panel(0,3.26,.094,.075,.34,0x222526);
    b.panel(-.48,ry,.094,.36,.075,0x222526);
    b.panel(.48,ry,.094,.36,.075,0x222526);
  });
}

function drawGuardrails(b,w,siteIdx){
  for(const g of GUARDRAILS){
    if(ownerSiteIndex(g.mx,g.mz)!==siteIdx)continue;
    const y0=w.floor(g.x0,g.z0,null),y1=w.floor(g.x1,g.z1,null);
    b.beam([g.x0,y0+.69,g.z0],[g.x1,y1+.69,g.z1],.13,.25,steel);
    b.cyl(g.x0,y0+.34,g.z0,.052,.066,.86,postCol,5);
    if(Math.round(g.x0+g.z0)%3===0)
      b.box(g.x0,y0+.83,g.z0,.08,.12,.08,g.side<0?white:0xe59028);
  }
}

function drawBackdropTrees(b,w,siteIdx){
  for(const t of BACKDROP_TREES){
    if(ownerSiteIndex(t.x,t.z)!==siteIdx)continue;
    const y=w.height(t.x,t.z);
    b.in(t.x,y,t.z,t.seed*.37,()=>conifer(b,null));
  }
}

// White diagonal hatched median strip along a polyline section (north/01..05.jpg).
function hatchedMedian(tile,pts,from,to,uMid,halfW,pitch=2.9){
  const a=Math.max(0,from),b=Math.min(polylineLength(pts),to);
  if(b<=a+.5)return;
  const n=Math.max(1,Math.ceil((b-a)/pitch));
  for(let i=0;i<n;i++){
    const s0=mix(a,b,i/n),s1=mix(a,b,(i+1)/n);
    const p=samplePolyline(pts,(s0+s1)*.5,uMid);
    if(p.x<tile.x-10||p.x>tile.x+106||p.z<tile.z-10||p.z>tile.z+106)continue;
    // Slight taper at northern end and southern curve into the climbing lane divider.
    const tEnd=Math.min(1,Math.min((s0-a)/6,(b-s1)/6));
    const hw=halfW*(.35+.65*Math.max(0,tEnd));
    const st=stencil(tile,p.x,p.z,p.dir,.02);
    st.path([-hw,-pitch*.24],[hw,pitch*.24],.24,white);
    if(i%2===0)for(const su of [-hw,hw])st.rect(su,0,.11,.13,0xf8f5eb);
  }
}

// Configure exact road markings across all five EN 14 Trezeste segments.
function applyMarkings(w){
  // 8472: 1 NB + 1 SB separated by wide diagonal-hatched central median (north/01..05.jpg).
  const r72=w.roads[8472];
  if(r72?.name==='Avenida de Trezeste'){
    const pts=TREZESTE_PATHS[8472],len=polylineLength(pts);
    r72.laneMarkings=tile=>{
      parallelLines(tile,r72,[
        [-4.70,.11,4.5,0,white],
        [4.70,.11,4.5,0,white],
        [-.62,.105,4.5,0,white],
        [.92,.105,4.5,0,white]
      ]);
      hatchedMedian(tile,pts,2,len-6,.15,.74,2.8);
    };
  }
  // 8471: transition from hatched median / showroom driveway to 1 NB + 2 SB (upper-mid/00..05.jpg).
  const r71=w.roads[8471];
  if(r71?.name==='Avenida de Trezeste'){
    const pts=TREZESTE_PATHS[8471],len=polylineLength(pts);
    const midN=samplePolyline(pts,len*.45,0),midS=samplePolyline(pts,len*.52,0);
    const northHalf={p:[midN.x,midN.z,pts[1][0],pts[1][1]]};
    const southHalf={p:[pts[0][0],pts[0][1],midS.x,midS.z]};
    r71.laneMarkings=tile=>{
      parallelLines(tile,r71,[[-4.70,.11,4.5,0,white]]);
      // Broken east edge across the showroom driveway mouth.
      parallelLines(tile,r71,[[4.70,.11,1.0,1.4,white]]);
      parallelLines(tile,northHalf,[[-.55,.105,4.5,0,white],[1.05,.105,4.5,0,white]]);
      hatchedMedian(tile,pts,len*.48,len,.25,.76,2.7);
      parallelLines(tile,southHalf,[
        [1.502,.105,4.6,0,white],
        [1.722,.105,4.6,0,white],
        [-1.612,.125,2.4,3.2,white]
      ]);
    };
  }
  // 8469, 8470, 6226: 1 NB (east) + 2 SB climbing lanes (west) separated by double solid white.
  // Omits generic backTurns lane arrows which do not appear in the 2019 references.
  for(const id of [8469,8470,6226]){
    const r=w.roads[id];
    if(r?.name!=='Avenida de Trezeste')continue;
    r.laneMarkings=tile=>{
      parallelLines(tile,r,[
        [-4.70,.11,4.6,0,white],
        [4.70,.11,4.6,0,white],
        [1.502,.105,4.6,0,white],
        [1.722,.105,4.6,0,white],
        [-1.612,.125,3.0,4.5,white]
      ]);
    };
  }
}

export function setup(w,sites){
  applyMarkings(w);
  for(let i=0;i<SITE_CENTRES.length;i++){
    const c=SITE_CENTRES[i];
    sites.push({x:c.x,z:c.z,r:c.r,indoor:false,fn:(b,world)=>{
      if(c.north){
        drawRetainingWall(b,world);
        drawKerbs(b,world);
        drawWasteBin(b,world);
        drawFenceAndPoles(b,world);
        drawSign50Yield(b,world);
        drawSignLaneSplit(b,world);
      }
      if(ownerSiteIndex(SIGN_ROUNDABOUT_BOARD.x,SIGN_ROUNDABOUT_BOARD.z)===i)
        drawRoundaboutBoard(b,world);
      drawGuardrails(b,world,i);
      drawBackdropTrees(b,world,i);
    }});
  }
  // Modern dark-charcoal / tinted-glass showroom above the east retaining wall (north/01..06.jpg).
  // No fascia lettering authored because wording is angled and partially occluded in the 2019 crops.
  const showroom={
    wall:0x2e3338,trim:0x43494f,sash:0x24282c,tex:S.stucco,rail:'smoke',privacy:.01,
    angle:Math.atan2(4920.3-4902.7,-2439.2+2435.8)
  };
  installBlock(w,164711444,{...showroom,floors:1,base:3.4,rise:3.4,parapet:.22,
    roof:0x363b40,faces:{3:'rrrr',0:'rr',2:'rr'}});
  installBlock(w,164711445,{...showroom,floors:2,base:3.25,rise:3.15,parapet:.22,
    roof:0x3b4046,pitch:.8,faces:{3:'rrr',0:'-ww',2:'www'}});
}
