import {S} from '../../render/surfaces.js';
import {regular,words} from '../../render/lettering.js';
import {clump,sprays} from '../../scenery/foliage.js';
import {parallelLines,divider,stencil,roadPoint,trace} from '../../scenery/roadpaint.js';
import {ASPHALT,CHANNEL} from '../../world/paving.js';
import {frame,rng,hash,inside,TAU} from '../../core/math.js';
import {en14Central,shelter,advanceSign,townSign,trezesteIsland} from '../../world/sites/celeiros/en14Central.js';

const white=0xeae6d9,dark=0x1e2524;

// Keep every surface check local to the streamed cell, like roadpaint.js.
const contained=(t,x,z)=>x>=t.x&&x<t.x+96&&z>=t.z&&z<t.z+96;

function hatchMedian(tile,r,first,last,centre,width,spacing){
  if(tile.lod>=2)return;
  for(let s=first+spacing*.5;s<last-.39;s+=spacing){
    const p=roadPoint(r,s);
    if(!p)continue;
    const x=p.x+Math.cos(p.dir)*centre,z=p.z+Math.sin(p.dir)*centre;
    if(!contained(tile,x,z)||tile.w.infra.openCut(x,z))continue;
    if(tile.cell?.ramps?.some(q=>Math.hypot(q.x-x,q.z-z)<q.half+1.7))continue;
    const {path,pos}=stencil(tile,x,z,p.dir,.022);
    const half=width*.448,run=width*.377;
    const A=pos(-half,-run),B=pos(half,run);
    const surface=q=>{
      const k=tile.w.paving.typeAt(q[0],q[2]);
      return (k===ASPHALT||k===CHANNEL)&&!tile.w.infra.openCut(q[0],q[2]);
    };
    if(!surface(A)||!surface(B)||!surface(pos(0,0)))continue;
    path([-half,-run],[half,run],.42);
  }
}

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

function twoLane(tile,r){
  const edge=r.width*.5-.26;
  parallelLines(tile,r,[
    [-edge,.115,4.37,0,white],
    [edge,.115,4.37,0,white],
    [-.135,.115,4.37,0,white],
    [.135,.115,4.37,0,white],
  ]);
  const {length}=trace(r);
  if(r.turns&&length>7.144)laneArrows(tile,r,length-Math.min(14.2,length*.492),false,r.forward,r.turns);
  if(r.backTurns&&length>7.144)laneArrows(tile,r,Math.min(14.2,length*.492),true,r.lanes-r.forward,r.backTurns);
}

function threeLane(tile,r){
  parallelLines(tile,r,[
    [-4.68,.115,4.37,0,white],
    [4.68,.115,4.37,0,white],
    [-1.765,.115,4.37,0,white],
    [-1.535,.115,4.37,0,white],
    [1.65,.11,2.982,4.495,white],
  ]);
  const {length}=trace(r);
  if(r.turns&&length>7.144)laneArrows(tile,r,length-Math.min(14.2,length*.492),false,r.forward,r.turns);
  if(r.backTurns&&length>7.144)laneArrows(tile,r,Math.min(14.2,length*.492),true,r.lanes-r.forward,r.backTurns);
}

// 8406 and 3055: surveyed 2+1 sections keep the southbound lane and close the
// left northbound lane with a hatched painted median.
function hatchedLane(tile,r){
  parallelLines(tile,r,[
    [-4.68,.115,4.37,0,white],
    [4.68,.115,4.37,0,white],
    [-1.765,.115,4.37,0,white],
    [-1.535,.115,4.37,0,white],
    [1.39,.10,4.37,0,white],
  ]);
  const {length}=trace(r);
  hatchMedian(tile,r,1.35,length-1.35,-.02,2.62,3.1);
  if(r.turns&&length>7.144)laneArrows(tile,r,length-Math.min(14.2,length*.492),false,r.forward,r.turns);
  if(r.backTurns&&length>7.144)laneArrows(tile,r,Math.min(14.2,length*.492),true,r.lanes-r.forward,r.backTurns);
}

function en14Markings(tile,r){
  if(en14Central.twoLane.has(r.index))return twoLane(tile,r);
  if(en14Central.threeLane.has(r.index))return threeLane(tile,r);
  if(en14Central.hatchedLanes.has(r.index))return hatchedLane(tile,r);
  return divider(tile,r);
}

function padQuad(b,at,w,y0,u0,v0,u1,v1,col,tex,repeat=1.8){
  const point=(u,v)=>{
    const [x,z]=at(u,v);
    return [u,w.floor(x,z,null)-y0+.026,v];
  };
  const A=point(u0,v0),B=point(u0,v1),C=point(u1,v1),D=point(u1,v0);
  const du=(u1-u0)/repeat,dv=(v1-v0)/repeat;
  b.face(A,B,C,D,col,tex,[0,0,0,dv,du,dv,du,0]);
}

function shelterSite(b,w){
  const sh=shelter;
  const [x0,z0]=[sh.x,sh.z];
  const y0=w.floor(x0,z0,null);
  const local=frame(x0,z0,sh.a);
  const ground=(u,v)=>{
    const [x,z]=local(u,v);
    return w.floor(x,z,null)-y0;
  };
  b.in(x0,y0,z0,sh.a,()=>{
    // Paved pad joining the existing footway under the open front.
    padQuad(b,local,w,y0,sh.pad.u0,sh.pad.v0,sh.pad.u1,sh.pad.v1,0xa8a49a,S.sidewalk,1.55);
    const cu=sh.centreU,cv=sh.centreV,half=sh.length/2,depth=sh.depth/2;
    const roof=sh.roofY;
    const iron=0x2d3433,roofCol=0x343c3b,trim=0x4a5351,glass=0x819b98;
    // Curved-profile shelter roof: a broad dark slab with a slightly
    // narrower raised crown and pale rain fascia.
    b.box(cu,roof+.079,cv-.04,sh.length+.56,.14,sh.depth+.38,roofCol,S.plain,.85);
    b.box(cu,roof+.166,cv-.09,sh.length+.34,.058,sh.depth+.05,0x3e4746,S.plain,.8);
    b.box(cu,roof+.149,cv+sh.depth*.5+.13,sh.length+.54,.045,.05,trim);
    // Steel posts and frame rails.
    for(const u of [cu-half,cu+half])for(const v of [cv-depth,cv+depth]){
      const g=ground(u,v);
      b.beam([u,g,v],[u,roof+.02,v],.072,.072,iron);
    }
    b.box(cu,roof-.12,cv,sh.length,.085,.075,trim);
    b.box(cu,roof-.97,cv-depth,.075,.07,sh.depth,iron);
    // Glazed back wall (three panels) towards the hedge side.
    b.box(cu,1.24,cv-depth,sh.length-.14,2.22,.045,glass,S.glass);
    for(const u of [cu-half+.05,cu-.66,cu+.63,cu+half-.05]){
      b.box(u,1.19,cv-depth,.062,2.34,.075,iron);
    }
    for(const y of [.11,2.31])b.box(cu,y,cv-depth,sh.length,.085,.08,iron);
    // Glazed north end panel and lower rail.
    b.box(cu+half-.04,1.2,cv,.045,2.2,sh.depth-.13,glass,S.glass);
    b.box(cu+half-.04,2.29,cv,.075,.08,sh.depth,iron);
    b.box(cu+half-.04,.11,cv,.075,.08,sh.depth,iron);
    // Advertising kiosk at the south end. The 2019 view shows a rust-red
    // poster and pale lower blocks; no copy is legible so no lettering.
    const ku=cu-half-.16,kv=cv;
    b.box(ku,1.22,kv,.34,2.34,sh.depth-.06,0x303635,S.plain,1.1);
    b.box(ku,2.41,kv,.42,.09,sh.depth+.04,0x424a48);
    for(const side of [-1,1]){
      const face=ku+side*.173;
      b.box(face,1.36,kv,.008,1.78,1.16,0x8e4b39);
      b.box(face+side*.004,1.77,kv-.17,.012,.44,.62,0xb06a4d);
      b.box(face+side*.004,1.86,kv+.25,.012,.3,.4,0xd0b79c);
      b.box(face+side*.004,1.29,kv+.12,.012,.11,.82,0xd8c9ae);
      b.box(face+side*.004,.66,kv,.012,.22,1.06,0x3a4748);
      b.box(face+side*.004,.44,kv,.012,.06,1.06,0x9ea59f);
    }
    // Bench inside the glazed shelter.
    b.box(cu+.1,.49,cv-.52,1.72,.075,.36,0x8c5738,S.woodDeck,1.2);
    b.box(cu+.1,.76,cv-.70,1.72,.11,.055,0x8c5738,S.woodDeck,1.2);
    for(const u of [cu-.68,cu+.88]){
      b.box(u,.24,cv-.52,.065,.48,.30,iron);
      b.beam([u,.48,cv-.68],[u,.80,cv-.70],.045,.05,iron);
    }
  });
}

function advanceSignSite(b,w){
  const sg=advanceSign;
  const y0=w.floor(sg.x,sg.z,null);
  b.in(sg.x,y0,sg.z,sg.a,()=>{
    const steel=0x858c8b,face=0xe8e8e1,ink=0x1d2524,shield=0x1d4e9a;
    const H=sg.width/2;
    // Twin galvanised posts with base collars.
    for(const u of [-.52,.52]){
      b.box(u,sg.post/2,-.08,.095,sg.post,.11,steel);
      b.box(u,.11,-.08,.20,.22,.23,0x737a79);
    }
    // Main panel and separate 300 m strip with a narrow gap.
    b.box(0,3.26,-.035,H*2+.06,sg.height+.05,.055,0x8d9594);
    b.box(0,1.98,-.035,H*2+.06,.36,.055,0x8d9594);
    b.panel(0,3.26,.003,H*2,1.90,face);
    b.panel(0,1.98,.003,H*2,.295,face);
    // Header: N 14 / Braga / A3-A11.
    words(b,0,4.045,.016,.55,.135,'N 14',ink,0,1.25);
    words(b,0,3.858,.016,.54,.13,'Braga',ink,0,1.25);
    b.panel(0,3.625,.017,.64,.19,shield);
    b.box(-.243,3.625,.022,.11,.13,.006,0xeaf0f7);
    b.box(-.243,3.67,.026,.16,.018,.008,shield);
    b.box(-.28,3.625,.026,.02,.13,.008,shield);
    words(b,.065,3.625,.022,.43,.092,'A 3-A 11',0xf1f5fa,regular,1.10);
    // Destination rows left and right of the roundabout diagram.
    words(b,-.44,3.20,.016,.64,.092,'E.M. 569',ink,0,1.15);
    words(b,-.44,2.91,.016,.56,.108,'Aveleda',ink,0,1.15);
    words(b,.44,3.20,.016,.64,.092,'E.M. 569',ink,0,1.15);
    words(b,.44,2.91,.016,.64,.108,'Figueiredo',ink,0,1.08);
    // Outline roundabout diagram with four arms.
    const cy=3.045,cx=0,r=.205,stroke=.067;
    for(let i=0;i<20;i++){
      const a0=i*TAU/20,a1=(i+1)*TAU/20;
      b.beam([cx+Math.cos(a0)*r,cy+Math.sin(a0)*r,.021],
        [cx+Math.cos(a1)*r,cy+Math.sin(a1)*r,.021],stroke,.018,ink);
    }
    b.beam([cx,cy+r,.021],[cx,cy+.43,.021],stroke,.018,ink);
    b.beam([cx,cy-r,.021],[cx,cy-.49,.021],stroke,.018,ink);
    b.beam([cx-r,cy,.021],[cx-.62,cy,.021],stroke,.018,ink);
    b.beam([cx+r,cy,.021],[cx+.62,cy,.021],stroke,.018,ink);
    // Distance strip.
    words(b,0,1.98,.016,.72,.13,'300 m',ink,0,1.25);
  });
}

function townSignSite(b,w){
  const sg=townSign;
  const y0=w.floor(sg.x,sg.z,null);
  b.in(sg.x,y0,sg.z,sg.a,()=>{
    const steel=0x848b8a;
    b.box(0,sg.post/2,-.04,.078,sg.post,.09,steel);
    const cy=2.39;
    b.box(0,cy,-.032,sg.width+.06,sg.height+.05,.055,0x8e9694);
    b.panel(0,cy,.002,sg.width,sg.height-.035,0xeeece4);
    words(b,0,cy,.014,1.16,.255,'Celeirós',0x1d2524,regular,1.75);
  });
}

function trezesteIslandSite(b,w){
  const area=w.areas.query(trezesteIsland.x,trezesteIsland.z,16)
    .find(a=>a.kind===3&&inside(trezesteIsland.x,trezesteIsland.z,a.rings));
  if(!area)return;
  const greens=[0x647242,0x73814b,0x828a55,0x596b3d];
  const x0=Math.floor(area.minX/.82),x1=Math.ceil(area.maxX/.82);
  const z0=Math.floor(area.minZ/.82),z1=Math.ceil(area.maxZ/.82);
  for(let i=x0;i<x1;i++)for(let j=z0;j<z1;j++){
    const seed=hash(i*17+11,j*29+3);
    const rand=rng(seed);
    const x=(i+.18+rand()*.64)*.82,z=(j+.18+rand()*.64)*.82;
    if(!inside(x,z,area.rings)||w.paving.typeAt(x,z)!==-1)continue;
    if(w.blocked(x,z,.22)||w.infra.openCut(x,z))continue;
    const H=.52+rand()*.62,W=.35+rand()*.24;
    const y=w.floor(x,z,null);
    const col=greens[Math.floor(rand()*greens.length)];
    clump(b,x,y+H*.45,z,W,H,W*.92,col,seed,5,3);
    if(rand()<.5)sprays(b,x,y+H*.55,z,W*1.05,H*.85,W*.95,col,seed+7,5);
  }
}

export function setup(w,sites){
  if(w.en14CentralSetup)return;
  w.en14CentralSetup=true;
  for(const r of w.roads){
    if(!en14Central.ids.includes(r.index))continue;
    if(en14Central.twoLane.has(r.index)||en14Central.threeLane.has(r.index)||
      en14Central.hatchedLanes.has(r.index))r.laneMarkings=en14Markings;
  }
  sites.push({x:shelter.x,z:shelter.z,r:64,fn:shelterSite});
  sites.push({x:advanceSign.x,z:advanceSign.z,r:46,fn:advanceSignSite});
  sites.push({x:townSign.x,z:townSign.z,r:42,fn:townSignSite});
  sites.push({x:trezesteIsland.x,z:trezesteIsland.z,r:54,fn:trezesteIslandSite});
}
