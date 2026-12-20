import {S} from '../../render/surfaces.js';
import {regular,words} from '../../render/lettering.js';
import {clump,sprays} from '../../scenery/foliage.js';
import {parallelLines,divider,stencil,roadPoint,trace} from '../../scenery/roadpaint.js';
import {ASPHALT,CHANNEL} from '../../world/paving.js';
import {frame,rng,hash,TAU} from '../../core/math.js';
import {
  twoLaneIds,threeLaneIds,northApproachId,
  keepRightSign,bridgeSpan,speedSign40,bridgePedSign,
  northBankRuns,shelter0480,
  billboardAnuncie,blankDirBoard,retainingWallRuns,
  jasSign,restauranteSign,araucariaPos
} from '../../world/sites/celeiros/saoLourenco.js';

const white=0xeae6d9,ink=0x1e2426;
const contained=(t,x,z)=>x>=t.x&&x<t.x+96&&z>=t.z&&z<t.z+96;

function laneArrows(tile,r,d,reverse,lanes,turns){
  if(tile.lod>=2)return;
  const {length}=trace(r);
  if(d<0||d>length)return;
  const pt=roadPoint(r,d);
  if(!pt||!contained(tile,pt.x,pt.z))return;
  const dir=pt.dir+(reverse?Math.PI:0);
  const count=r.lanes,breadth=(r.width-.236)/count;
  const dirs=turns?turns.split('|'):[];
  for(let i=0;i<lanes;i++){
    const off=(count*.5-lanes+.5+i)*breadth;
    const x=pt.x+off*Math.cos(dir),z=pt.z+off*Math.sin(dir);
    const kind=tile.w.paving.typeAt(x,z);
    if((kind!==ASPHALT&&kind!==CHANNEL)||tile.w.infra.openCut(x,z))continue;
    if(tile.cell?.ramps?.some(c=>Math.hypot(c.x-x,c.z-z)<c.half+2.63))continue;
    const options=dirs[i]||'through';
    if(options==='none')continue;
    const {rect,tri,path}=stencil(tile,x,z,dir,.027);
    const straight=options.includes('through');
    rect(0,-.988,.216,1.995);
    if(straight){
      rect(0,.388,.216,.871);
      tri([-.528,.746],[0,2.073],[.528,.746]);
    }
    for(const s of [-1,1]){
      const aim=s<0?'left':'right';
      if(!options.includes(aim))continue;
      const full=options.includes('slight_')||options.includes('merge_');
      if(full){
        path([0,-.161],[s*.574,1.133],.2);
        tri([s*.149,1.068],[s*1.092,2.036],[s*.859,.731]);
      }else{
        path([0,-.073],[s*.379,.275],.19);
        tri([s*.315,.709],[s*1.214,.272],[s*.315,-.167]);
      }
    }
  }
}

// 8367: solid southbound (-u), dashed northbound (+u), solid edges,
// plus southbound yield bar framing the roundabout zebra crossing.
function northApproachMarkings(tile,r){
  const edge=r.width*.5-.26;
  parallelLines(tile,r,[
    [-edge,.115,4.37,0,white],
    [edge,.115,4.37,0,white],
    [-.135,.115,4.37,0,white],
    [.135,.115,2.2,2.4,white],
  ]);
  const pt=roadPoint(r,4.2);
  if(pt&&contained(tile,pt.x,pt.z)){
    const {rect}=stencil(tile,pt.x-Math.cos(pt.dir)*1.65,pt.z-Math.sin(pt.dir)*1.65,pt.dir,.026);
    rect(0,0,2.95,.36);
  }
  const {length}=trace(r);
  if(r.turns&&length>8)laneArrows(tile,r,length-Math.min(14,length*.45),false,r.forward,r.turns);
  if(r.backTurns&&length>8)laneArrows(tile,r,Math.min(14,length*.45),true,r.lanes-r.forward,r.backTurns);
}

// 2-lane undivided main stretches: double solid white centreline
// (double-dashed across the crossing/junction on 8397), edge lines
// solid on open stretches and dashed where side lay-bys open.
function twoLaneMarkings(tile,r){
  const edge=r.width*.5-.26;
  const dashedEdge=[8398,8397,8396,8395,8399,3102].includes(r.index);
  const edgeOn=dashedEdge?1.35:4.37,edgeOff=dashedEdge?1.65:0;
  const centreOn=r.index===8397?1.8:4.37,centreOff=r.index===8397?1.2:0;
  parallelLines(tile,r,[
    [-edge,.115,edgeOn,edgeOff,white],
    [edge,.115,edgeOn,edgeOff,white],
    [-.135,.115,centreOn,centreOff,white],
    [.135,.115,centreOn,centreOff,white],
  ]);
  const {length}=trace(r);
  if(r.turns&&length>8)laneArrows(tile,r,length-Math.min(14,length*.45),false,r.forward,r.turns);
  if(r.backTurns&&length>8)laneArrows(tile,r,Math.min(14,length*.45),true,r.lanes-r.forward,r.backTurns);
}

// 13498 / 8401: 2+1 bridge deck (1 northbound +u, 2 southbound -u).
function threeLaneMarkings(tile,r){
  parallelLines(tile,r,[
    [-4.68,.115,4.37,0,white],
    [4.68,.115,4.37,0,white],
    [1.535,.115,4.37,0,white],
    [1.765,.115,4.37,0,white],
    [-1.65,.11,2.98,4.49,white],
  ]);
  const {length}=trace(r);
  if(r.turns&&length>8)laneArrows(tile,r,length-Math.min(12,length*.45),false,r.forward,r.turns);
  if(r.backTurns&&length>8)laneArrows(tile,r,Math.min(12,length*.45),true,r.lanes-r.forward,r.backTurns);
}

function saoLourencoMarkings(tile,r){
  if(r.index===northApproachId)return northApproachMarkings(tile,r);
  if(threeLaneIds.has(r.index))return threeLaneMarkings(tile,r);
  if(twoLaneIds.has(r.index))return twoLaneMarkings(tile,r);
  return divider(tile,r);
}

// Yellow vertical-bar steel bridge parapet + concrete plinth extending deep
// enough below deck height to seat cleanly across the river cut.
function drawParapet(b,w,segs){
  const yellow=0xd9a421,yellowDark=0xb68716,plinth=0x9d998d;
  for(const {x,z,length,angle} of segs){
    b.in(x,w.height(x,z),z,angle,()=>{
      b.box(0,-.55,0,length+.06,1.35,.28,plinth,S.stone,1.4);
      b.box(0,.16,0,length+.06,.12,.22,plinth,S.granite,1.4);
      b.box(0,1.08,0,length+.04,.065,.075,yellow,S.plain);
      b.box(0,.30,0,length+.04,.055,.065,yellowDark,S.plain);
      b.box(-length/2,.68,0,.07,.88,.07,yellowDark,S.plain);
      b.box(length/2,.68,0,.07,.88,.07,yellowDark,S.plain);
      const count=Math.max(2,Math.round(length/.18));
      for(let i=1;i<count;i++){
        const u=(i/count-.5)*length;
        b.box(u,.69,0,.028,.76,.028,yellow,S.plain);
      }
    });
  }
}

// Galvanized W-beam steel kerbside guardrail on short steel I-posts.
function drawGuardrail(b,w,segs){
  const steel=0xa7adb0,post=0x767c80;
  for(const {x,z,length,angle} of segs){
    b.in(x,w.floor(x,z,null),z,angle,()=>{
      b.box(0,.59,0,length+.05,.24,.06,steel,S.plain);
      b.box(0,.65,0,length+.05,.045,.10,steel,S.plain);
      b.box(0,.53,0,length+.05,.045,.10,steel,S.plain);
      const n=Math.max(1,Math.round(length/2));
      for(let i=0;i<=n;i++){
        const u=(i/n-.5)*length;
        b.box(u,.34,-.06,.07,.68,.07,post,S.plain);
      }
    });
  }
}

function bridgeSite(b,w){
  drawParapet(b,w,bridgeSpan.westParapet);
  drawParapet(b,w,bridgeSpan.eastParapet);
  drawGuardrail(b,w,bridgeSpan.westGuardrail);
  drawGuardrail(b,w,bridgeSpan.eastGuardrail);
  // East side north of bridge: 40 speed limit disc above yield triangle (mid/04).
  b.in(speedSign40.x,w.floor(speedSign40.x,speedSign40.z,null),speedSign40.z,speedSign40.a,()=>{
    b.cyl(0,1.35,0,.04,.04,2.75,0x858886,8);
    b.cyl(0,2.42,.05,.32,.32,.04,0xb82e25,16);
    b.cyl(0,2.42,.06,.24,.24,.045,0xf5f2e9,16);
    words(b,0,2.42,.085,.32,.22,'40',ink,regular);
    b.tri([-.34,2.04,.055],[.34,2.04,.055],[0,1.48,.055],0xb82e25);
    b.tri([-.25,1.98,.062],[.25,1.98,.062],[0,1.57,.062],0xf5f2e9);
  });
  // East side south of bridge: pedestrian crossing warning triangle (mid/06).
  b.in(bridgePedSign.x,w.floor(bridgePedSign.x,bridgePedSign.z,null),bridgePedSign.z,bridgePedSign.a,()=>{
    b.cyl(0,1.25,0,.038,.038,2.52,0x858886,8);
    b.tri([-.35,2.02,.055],[.35,2.02,.055],[0,2.62,.055],0xb82e25);
    b.tri([-.26,2.07,.062],[.26,2.07,.062],[0,2.52,.062],0xf5f2e9);
    // Simplified zebra bars & pedestrian silhouette (no text).
    for(let i=-2;i<=2;i++)b.box(i*.06,2.14,.068,.032,.085,.006,ink);
    b.box(0,2.28,.068,.05,.15,.006,ink);
    b.cyl(0,2.39,.068,.03,.03,.006,ink,8);
  });
}

function splitterSite(b,w){
  const {x,z,a}=keepRightSign;
  // White chevron hatching on the north splitter nose between 2148 and 2146.
  for(let i=0;i<5;i++){
    const cz=3630.6+i*1.18,cx=-2013.45+i*.34,hw=.55+i*.29;
    if(w.paving.typeAt(cx,cz)!==ASPHALT)continue;
    const cy=w.floor(cx,cz,null)+.026;
    for(const s of [-1,1]){
      const ex=cx+s*hw,ez=cz+1.05;
      if(w.paving.typeAt(ex,ez)!==ASPHALT)continue;
      b.beam([cx,cy,cz],[ex,w.floor(ex,ez,null)+.026,ez],.22,.015,white);
    }
  }
  b.in(x,w.floor(x,z,null),z,a,()=>{
    // Black/yellow striped bollard post and blue keep-right disc.
    for(let i=0;i<6;i++){
      b.box(0,.14+i*.22,0,.18,.22,.18,i%2===0?0xe5b822:0x222628);
    }
    b.cyl(0,1.68,.08,.34,.34,.045,0x1d4e9a,18);
    b.cyl(0,1.68,.085,.30,.30,.048,0xf4f1e8,18);
    b.cyl(0,1.68,.09,.27,.27,.05,0x1d4e9a,18);
    // Diagonal white keep-right arrow pointing down-right.
    b.beam([-.11,1.79,.12],[.11,1.57,.12],.05,.012,0xf6f4ed);
    b.tri([.15,1.53,.122],[.14,1.67,.122],[.01,1.54,.122],0xf6f4ed);
  });
}

// Granite rock outcrop & low ivy/hedge crest along 8367 west verge (north/00, 04, 07).
function northBankSite(b,w){
  for(const {x,z,length,depth,height,angle} of northBankRuns){
    const seed=hash(Math.round(x*7),Math.round(z*11));
    const r=rng(seed);
    b.in(x,w.floor(x,z,null),z,angle,()=>{
      b.box(0,height*.42,0,length+.15,height*.92,depth+.12,0x857d72,S.stone,1.7);
      b.box(0,height*.88,.08,length+.1,height*.22,depth*.85,0x999186,S.granite,1.5);
      // Green hedge / ivy capping the bank.
      for(let i=0;i<2;i++){
        const u=(i-.5)*length*.52;
        const green=[0x49612d,0x587139,0x3c5226][(seed+i)%3];
        clump(b,u,height+.38,-.06,.95,.72+r()*.35,.78,green,seed+i,6,4);
        sprays(b,u,height+.40,-.06,1.0,.78,.82,green,seed+i+9,10);
      }
    });
  }
}

// Iconic S. Lourenço II curved concrete shell bus shelter with circular portholes,
// curved bench, small crest shape (no invented text) and side litter bin (stops/04, 07).
function shelter0480Site(b,w){
  const sh=shelter0480;
  const y0=w.floor(sh.x,sh.z,null);
  const local=frame(sh.x,sh.z,sh.a);
  b.in(sh.x,y0,sh.z,sh.a,()=>{
    // Paved concrete pad meeting the existing footway along road 8398.
    const pad=(u,v)=>{
      const [px,pz]=local(u,v);
      return [u,w.floor(px,pz,null)-y0+.028,v];
    };
    const A=pad(-2.2,-1.15),B=pad(-2.2,2.15),C=pad(2.35,2.15),D=pad(2.35,-1.15);
    b.face(A,B,C,D,0xb4b0a5,S.sidewalk,[0,0,0,2.2,3.1,2.2,3.1,0]);

    const shellCol=0xe5e3da,innerCol=0xc9c6bc,edgeCol=0xa8a59b;
    const hw=sh.width*.5;
    // Arched concrete shell formed by curved ribs extruded across width.
    const segs=12;
    for(let i=0;i<segs;i++){
      const t0=i/segs,t1=(i+1)/segs;
      const a0=t0*Math.PI*.96-.08,a1=t1*Math.PI*.96-.08;
      const z0=-Math.cos(a0)*.82+.02,yA=Math.sin(a0)*2.28+.06;
      const z1=-Math.cos(a1)*.82+.02,yB=Math.sin(a1)*2.28+.06;
      const mz=(z0+z1)*.5,my=(yA+yB)*.5;
      const dz=z1-z0,dy=yB-yA,len=Math.hypot(dz,dy);
      const tilt=Math.atan2(dy,dz);
      b.in(0,my,mz,0,()=>{
        b.beam([0,-Math.sin(tilt)*len*.5,-Math.cos(tilt)*len*.5],
          [0,Math.sin(tilt)*len*.5,Math.cos(tilt)*len*.5],
          sh.width,.13,shellCol);
      });
    }
    // Arched back vertical plinth base.
    b.box(0,.52,-.78,sh.width,1.06,.16,shellCol,S.stucco,1.6);
    // Side walls built as upper/lower/rear/front panels framing circular portholes.
    for(const s of [-1,1]){
      const u=s*(hw-.08);
      b.box(u,.38,0,.14,.76,1.48,shellCol,S.stucco,1.4);
      b.box(u,1.88,-.06,.14,.62,1.22,shellCol,S.stucco,1.4);
      b.box(u,1.18,-.58,.14,.84,.48,shellCol,S.stucco,1.4);
      b.box(u,1.18,.52,.14,.84,.36,shellCol,S.stucco,1.4);
      // Circular porthole ring collar.
      for(let k=0;k<12;k++){
        const p0=k*TAU/12,p1=(k+1)*TAU/12,r=.32;
        b.beam(
          [u,1.18+Math.sin(p0)*r,-.02+Math.cos(p0)*r],
          [u,1.18+Math.sin(p1)*r,-.02+Math.cos(p1)*r],
          .16,.055,edgeCol
        );
      }
      // Subtle translucent glass pane inside the porthole.
      b.box(u,1.18,-.02,.03,.58,.58,0x8ea3a6,S.glass);
    }
    // Integrated curved bench inside.
    b.box(0,.46,-.44,sh.width-.36,.11,.46,innerCol,S.granite,1.5);
    b.box(0,.22,-.48,sh.width-.48,.42,.26,edgeCol,S.stucco,1.4);
    // Small unlettered blue crest emblem inside rear wall (visible in stops/04).
    b.box(0,1.62,-.69,.22,.28,.025,0x274d84,S.plain);
    b.box(0,1.72,-.68,.24,.06,.028,0xd7c178,S.plain);
    // Dark litter bin beside south opening (stops/04).
    b.box(1.98,.48,.36,.28,.64,.26,0x272c2e,S.plain);
    b.cyl(1.98,.18,.36,.038,.038,.36,0x3f4548,8);
  });
}

// Yellow "ANUNCIE AQUI" billboard north of stop 0480 (zoom-stops-billboard.png).
function billboardSite(b,w){
  const bb=billboardAnuncie;
  b.in(bb.x,w.floor(bb.x,bb.z,null),bb.z,bb.a,()=>{
    b.box(0,.75,0,.22,1.5,.22,0x868a8a,S.plain);
    b.box(0,2.30,0,bb.width+.06,bb.height+.06,.16,0x757c7e,S.plain);
    b.box(0,2.22,0,bb.width-.06,bb.height-.14,.18,0xc99f33,S.plain);
    for(const s of [-1,1]){
      b.in(0,0,0,s>0?0:Math.PI,()=>{
        b.panel(0,3.16,.10,bb.width-.06,.56,0xd4d7d4);
        words(b,0,2.48,.105,1.02,.22,'ANUNCIE',0x243138,regular);
        words(b,0,2.14,.105,.72,.22,'AQUI',0x243138,regular);
      });
    }
  });
}

// Blank slatted rear directional board south of Rua do Outeiro zebra (stops/01, 03, 07).
function blankBoardSite(b,w){
  const bd=blankDirBoard;
  b.in(bd.x,w.floor(bd.x,bd.z,null),bd.z,bd.a,()=>{
    for(const u of [-.82,.82])b.box(u,bd.post*.5,0,.095,bd.post,.10,0x858b8b,S.plain);
    b.box(0,2.48,.05,bd.width,bd.height,.07,0xa6abaa,S.plain);
    for(let i=0;i<7;i++){
      b.box(0,1.80+i*.22,.095,bd.width-.06,.04,.025,0x767c7e,S.plain);
    }
  });
}

// West-side tall stone retaining wall with galvanized wire top fence (stops/01, 03, 07).
function retainingWallSite(b,w){
  for(const {x,z,length,depth,height,angle} of retainingWallRuns){
    b.in(x,w.floor(x,z,null),z,angle,()=>{
      b.box(0,height*.45,0,length+.08,height+.35,depth,0x837e73,S.stone,1.85);
      b.box(0,height+.16,0,length+.10,.14,depth+.08,0xa59f94,S.granite,1.6);
      // Galvanized fence posts & horizontal wire rails.
      b.box(-length*.5,height+.78,0,.055,1.15,.055,0x798082,S.plain);
      b.box(length*.5,height+.78,0,.055,1.15,.055,0x798082,S.plain);
      for(const dy of [.52,.88,1.24]){
        b.box(0,height+dy,0,length,.022,.022,0x858c8f,S.plain);
      }
    });
  }
}

// South stretch verified pylons ("JAS" west, "RESTAURANTE" east) + tall Araucaria pine.
function southSignsSite(b,w){
  b.in(jasSign.x,w.floor(jasSign.x,jasSign.z,null),jasSign.z,jasSign.a,()=>{
    b.box(0,jasSign.height*.5,0,jasSign.width,jasSign.height,.22,0xdadcd8,S.plain);
    for(const s of [-1,1]){
      b.in(0,0,0,s>0?0:Math.PI,()=>{
        b.panel(0,2.38,.12,.76,.74,0x276a45);
        b.panel(0,2.38,.126,.64,.62,0xdadcd8);
        b.panel(0,2.38,.132,.56,.54,0x276a45);
        words(b,0,2.38,.14,.48,.24,'JAS',0xf1f3ee,regular);
      });
    }
  });
  b.in(restauranteSign.x,w.floor(restauranteSign.x,restauranteSign.z,null),restauranteSign.z,restauranteSign.a,()=>{
    b.box(0,restauranteSign.height*.5,0,restauranteSign.width,restauranteSign.height,.20,0xc6c9c5,S.plain);
    b.box(-restauranteSign.width*.46,restauranteSign.height*.5,0,.10,restauranteSign.height,.22,0x9e312c,S.plain);
    // Unlettered red emblem crown (logo text illegible in zoom-south-restaurante.png).
    b.cyl(0,restauranteSign.height+.24,0,.28,.28,.16,0xb3433b,10);
    for(const s of [-1,1]){
      b.in(0,0,0,s>0?0:Math.PI,()=>{
        const letters='RESTAURANTE';
        for(let i=0;i<letters.length;i++){
          words(b,.04,2.52-i*.205,.11,.19,.16,letters[i],0x20272a,regular);
        }
      });
    }
  });
  // Tall Araucaria / Norfolk pine silhouette on east side (south/02, 05, 07).
  const [ax,az]=araucariaPos;
  b.in(ax,w.floor(ax,az,null),az,0,()=>{
    b.cyl(0,7.5,0,.32,.14,15,0x4c4034,8);
    for(let i=0;i<7;i++){
      const y=4.8+i*1.45,rad=3.3-i*.36;
      clump(b,0,y,0,rad*2,.95,rad*2,i%2===0?0x2e4a2b:0x365531,500+i,7,3);
    }
    clump(b,0,15.1,0,1.2,1.6,1.2,0x2f4d2c,520,6,3);
  });
}

export function setup(w,sites){
  if(w.saoLourencoSetup)return;
  w.saoLourencoSetup=true;
  for(const r of w.roads){
    if(r.index===northApproachId||twoLaneIds.has(r.index)||threeLaneIds.has(r.index)){
      r.laneMarkings=saoLourencoMarkings;
    }
  }
  sites.push({x:keepRightSign.x,z:keepRightSign.z,r:55,fn:splitterSite});
  sites.push({x:-2026,z:3578,r:65,fn:northBankSite});
  sites.push({x:-2045,z:3828,r:80,fn:bridgeSite});
  sites.push({x:shelter0480.x,z:shelter0480.z,r:60,fn:shelter0480Site});
  sites.push({x:billboardAnuncie.x,z:billboardAnuncie.z,r:55,fn:billboardSite});
  sites.push({x:blankDirBoard.x,z:blankDirBoard.z,r:55,fn:blankBoardSite});
  sites.push({x:-2114,z:4026,r:60,fn:retainingWallSite});
  sites.push({x:-2130,z:4095,r:80,fn:southSignsSite});
}
