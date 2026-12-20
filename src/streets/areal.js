// Largo do Areal cutting, Rua do Regimento viaduct and the Largo do Areal
// bridge over Avenida Padre Júlio Fragata. The carriageways are two separate
// passages in one engineered cut: a grass bank on the south side west of the
// bridge and on the north side east of it, board-formed retaining walls with
// steel railings elsewhere, a low concrete median barrier, and two concrete
// bores under the Largo do Areal deck.
import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {mix} from '../core/math.js';
import {ceilingHeight} from '../world/infrastructure/tunnelfit.js';
import {
  AREAL_EAST,AREAL_HALF,arealSeparation,arealBankWidth,arealUpper
} from '../world/sites/areal.js';

const wallCol=0xc4c3bc;
const boreWall=0xb7bab7,boreCeiling=0x565b5e;
const capCol=0xb1b0a8,barrierCol=0xb7b5ab,medianFloor=0x8b8a83;
const grassCol=0x7c8f52,steelBlue=0x6f8fa2;
const signWhite=0xe9e8e1,signBlue=0x2b5a9d,signInk=0x22282a,signOrange=0xc76642;
const laneLamp=0xfff2cc;

const point=(p,u=0,y=0)=>[p.x+p.rx*u,p.h+y,p.z+p.rz*u];
function along(s,t){
  const a=s.a,b=s.b;
  return {
    x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),h:mix(a.h,b.h,t),
    rx:mix(a.rx,b.rx,t),rz:mix(a.rz,b.rz,t),half:mix(a.half,b.half,t),
    s:mix(a.s,b.s,t),delta:mix(a.delta,b.delta,t)
  };
}
function wallFace(b,a,c,ua,uc,at,bt,ab,bb,col,tex=S.boardConcrete,repeat=3.88){
  b.face(point(a,ua,ab),point(c,uc,bb),point(c,uc,bt),point(a,ua,at),col,tex,
    [a.s/repeat,ab/repeat,c.s/repeat,bb/repeat,c.s/repeat,bt/repeat,a.s/repeat,at/repeat]);
}
function wallTop(p,u){
  const x=p.x+p.rx*u;
  return arealUpper(x)+.06-p.h;
}
function medianU(p,extra=.32){
  return -arealSeparation(p.x)*.5+extra;
}

// ---------------------------------------------------------------------------
// Open cut: walls, railings, grass banks and the low median barrier.

function openBank(b,w,s,side){
  const {a,b:c}=s;
  const bw0=arealBankWidth(a.x,side),bw1=arealBankWidth(c.x,side);
  const u0=a.half,u1=c.half;
  const uB0=u0+bw0,uB1=u1+bw1;
  const br0=point(a,u0,.035),br1=point(c,u1,.035);
  const xT0=a.x+a.rx*uB0,xT1=c.x+c.rx*uB1;
  const tr0=arealUpper(xT0)+.06-a.h,tr1=arealUpper(xT1)+.06-c.h;
  const t0=point(a,uB0,tr0),t1=point(c,uB1,tr1);
  const steep=Math.min(bw0,bw1)<4.2;
  if(steep){
    b.face(br0,t0,t1,br1,wallCol,S.boardConcrete,
      [a.s/3.88,0,a.s/3.88,Math.max(.2,tr0)/3.88,c.s/3.88,Math.max(.2,tr1)/3.88,c.s/3.88,0]);
  }else{
    b.face(br0,t0,t1,br1,grassCol,S.grass,
      [a.s/3.1,0,a.s/3.1,Math.max(.2,tr0)/3.1,c.s/3.1,Math.max(.2,tr1)/3.1,c.s/3.1,0]);
  }
  // A narrow concrete crest beam closes the top edge into the upper pavement.
  b.beam(t0,t1,.28,.1,capCol,S.plain);
}

function openWall(b,w,s,detail){
  const {a,b:c}=s;
  const uA=a.half,uC=c.half;
  const topA=wallTop(a,uA),topC=wallTop(c,uC);
  wallFace(b,a,c,uA,uC,topA,topC,-.17,-.17,wallCol,S.boardConcrete,3.88);
  // Concrete coping.
  b.beam(point(a,uA,topA-.02),point(c,uC,topC-.02),.34,.16,capCol,S.boardConcrete,2.4);
  if(Math.max(topA,topC)<.42)return;
  // Blue-grey steel railing on the upper rim.
  const off=.045;
  const A=point(a,uA-off,topA+.56),C=point(c,uC-off,topC+.56);
  b.beam(A,C,.064,.074,steelBlue);
  b.beam(point(a,uA-off,topA+1.08),point(c,uC-off,topC+1.08),.076,.086,steelBlue);
  const space=2.32;
  const first=Math.ceil((a.s+.001)/space)*space;
  for(let st=first;st<c.s-.001;st+=space){
    const t=(st-a.s)/Math.max(.001,c.s-a.s);
    const q=along(s,t),u=q.half-off,top=wallTop(q,u)+.055;
    b.beam(point(q,u,top),point(q,u,top+1.07),.072,.078,steelBlue);
    if(detail&&Math.floor(st/space)%5===0)
      b.beam(point(q,u,top+.51),point(q,u,top+.56),.09,.045,0x3d4b53);
  }
  // Short corner posts at segment joints keep bends continuous.
  b.beam(point(a,uA-off,topA+.06),point(a,uA-off,topA+1.09),.07,.076,steelBlue);
}

function openBarrier(b,s){
  const {a,b:c}=s;
  const uB0=medianU(a,.32),uB1=medianU(c,.32);
  const uT0=medianU(a,.10),uT1=medianU(c,.10);
  const uM0=medianU(a,0),uM1=medianU(c,0);
  // Median strip floor between the carriageway edge and the barrier.
  b.face(point(a,-a.half,.015),point(c,-c.half,.015),
    point(c,uB1+.06,.015),point(a,uB0+.06,.015),medianFloor,S.plain);
  // Concrete barrier profile, one half per carriageway.
  const P=(p,u,y)=>point(p,u,y);
  // Vertical kerb face.
  b.face(P(a,uB0,.015),P(c,uB1,.015),P(c,uB1,.26),P(a,uB0,.26),barrierCol,S.plain);
  // Sloped face.
  b.face(P(a,uB0,.26),P(c,uB1,.26),P(c,uT1,.87),P(a,uT0,.87),barrierCol,S.plain);
  // Top cap.
  b.face(P(a,uT0,.87),P(c,uT1,.87),P(c,uM1,.87),P(a,uM0,.87),capCol,S.plain);
}

// ---------------------------------------------------------------------------
// Covered twin bores under Largo do Areal.

const SLOT_SPACE=4.3,SLOT_WIDTH=.62,SLOT_OFFSET=1.35,SLOT_LOW=.55,SLOT_HIGH=3.5;
function slotIntervals(aS,cS){
  // Return [t0,t1] ranges of this segment that fall inside a slot opening.
  const out=[];
  const start=Math.floor((aS-SLOT_OFFSET)/SLOT_SPACE);
  for(let k=start;k<=Math.ceil((cS-SLOT_OFFSET)/SLOT_SPACE);k++){
    const s0=k*SLOT_SPACE+SLOT_OFFSET,s1=s0+SLOT_WIDTH;
    const lo=Math.max(aS,s0),hi=Math.min(cS,s1);
    if(hi>lo+.001)out.push([(lo-aS)/Math.max(.001,cS-aS),(hi-aS)/Math.max(.001,cS-aS)]);
  }
  return out;
}
function boreMedianWall(b,w,s,detail){
  const {a,b:c}=s;
  const ceil=ceilingHeight(s.route);
  const ua=p=>medianU(p,.27);
  const pieces=[];
  let cur=0;
  for(const [l,r] of slotIntervals(a.s,c.s)){
    if(l>cur+.0005)pieces.push([cur,l,false]);
    pieces.push([l,r,true]);
    cur=r;
  }
  if(cur<.9995)pieces.push([cur,1,false]);
  for(const [t0,t1,slot] of pieces){
    const p0=t0===0?a:along(s,t0),p1=t1===1?c:along(s,t1);
    const u0=ua(p0),u1=ua(p1);
    const faceWall=(y0a,y0c,y1a,y1c)=>{
      wallFace(b,p0,p1,u0,u1,y1a,y1c,y0a,y0c,boreWall,S.boardConcrete,3.88);
    };
    if(!slot)faceWall(-.16,-.16,ceil,ceil);
    else{
      faceWall(-.16,-.16,SLOT_LOW,SLOT_LOW);
      if(ceil>SLOT_HIGH+.02)faceWall(SLOT_HIGH,SLOT_HIGH,ceil,ceil);
      // Deep recessed opening between the twin bores.
      wallFace(b,p0,p1,u0-.045,u1-.045,SLOT_HIGH,SLOT_HIGH,SLOT_LOW,SLOT_LOW,0x3a4347,S.plain);
    }
  }
  // Low concrete upstand along the foot of the median wall.
  b.beam(point(a,ua(a),.19),point(c,ua(c),.19),.32,.35,0xa8a89f,S.boardConcrete,3.2);
}

function boreSegment(b,w,s,detail){
  const {a,b:c,route}=s;
  const ceil=ceilingHeight(route);
  const uC=p=>-arealSeparation(p.x)*.5;
  // Soffit across the bore and the median gap up to the shared wall.
  const topA0=point(a,uC(a),ceil),topA1=point(a,a.half,ceil),
    topB0=point(c,uC(c),ceil),topB1=point(c,c.half,ceil);
  b.face(topA0,topB0,topB1,topA1,boreCeiling,S.asphalt);
  // Outer board-formed wall.
  wallFace(b,a,c,a.half,c.half,ceil,ceil,-.17,-.17,boreWall,S.boardConcrete,3.88);
  // Median floor strip and shared slotted wall face.
  b.face(point(a,-a.half,.018),point(c,-c.half,.018),
    point(c,medianU(c,.27),.018),point(a,medianU(a,.27),.018),medianFloor,S.plain);
  boreMedianWall(b,w,s,detail);
  // Ceiling lights, two rows along the lanes.
  if(detail){
    const mid=along(s,.5);
    const wy=mid.h+ceil-.062;
    for(const off of [-1.44,1.44]){
      const q=along(s,.5);
      const x=q.x+q.rx*off,z=q.z+q.rz*off;
      b.in(x,wy,z,q.angle,()=>{
        b.box(0,.008,0,.44,.052,.84,0x4d5355);
        b.box(0,-.018,0,.3,.036,.64,laneLamp,S.lamp);
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Portal fascia, bridge railing and the two real direction signs facing
// eastbound traffic approaching from the west.

function text(b,x,y,z,w,h,t,col,font=0,tracking=1.3){
  words(b,x,y,z,w,h,t,col,font,tracking);
}
function arrowDown(b,x,y,z,s,col){
  b.box(x,y+s*.14,z,.075*s,.30*s,.018,col);
  b.tri([x-.17*s,y-.02*s,z],[x+.17*s,y-.02*s,z],[x,y-.24*s,z],col);
}
function arrowDiag(b,x,y,z,s,col){
  b.beam([x-.12*s,y+.12*s,z],[x+.06*s,y-.06*s,z],.09*s,.018,col);
  b.tri([x+.18*s,y-.18*s,z],[x+.02*s,y-.12*s,z],[x+.12*s,y-.02*s,z],col);
}
function signBoard(b,x,y,z,w,h){
  b.box(x,y,z-.055,w+.085,h+.085,.075,0x596062);
  b.panel(x,y,z,w,h,signWhite,S.plain);
}
const SIGN_H=2.1;
function drawWhiteSign(b,x,cy,z,W){
  signBoard(b,x,cy,z,W,SIGN_H);
  const face=z+.006;
  // Header: grey square route pictogram and "centro".
  b.box(x-W*.5+.34,cy+.79,face,.28,.26,.012,0x59676f);
  b.panel(x-W*.5+.34,cy+.79,face+.008,.18,.15,0xcdd2ce,S.plain);
  text(b,x+.08,cy+.78,face,1.85,.27,'centro',signInk,0,1.2);
  // Orange "estádio" panel.
  b.panel(x,cy+.40,face,1.95,.35,signOrange,S.plain);
  text(b,x,cy+.40,face+.006,1.58,.22,'estádio',0xf6f2e8,0,1.25);
  // Destinations.
  text(b,x-.12,cy+.07,face,2.1,.225,'Amares',signInk,0,1.25);
  text(b,x-.12,cy-.25,face,2.15,.225,'Vila Verde',signInk,0,1.25);
  text(b,x-.27,cy-.57,face,1.95,.225,'Ponte de Lima',signInk,0,1.25);
  arrowDiag(b,x+W*.5-.38,cy-.56,face+.01,1.0,signInk);
}
function drawBlueSign(b,x,cy,z,W){
  signBoard(b,x,cy,z,W,SIGN_H);
  const face=z+.006;
  // Blue field.
  b.panel(x,cy+.15,face,W-.2,1.22,signBlue,S.plain);
  // Top white strip.
  text(b,x,cy+.90,face+.006,2.5,.20,'estação C.P.',signInk,0,1.25);
  // Routes and destinations.
  const col=0xf6f4ea;
  text(b,x-1.04,cy+.54,face+.008,.66,.185,'A11',col,0,1.3);
  text(b,x+.24,cy+.54,face+.008,2.15,.19,'Guimarães',col,0,1.25);
  text(b,x+.02,cy+.30,face+.008,1.72,.19,'Barcelos',col,0,1.25);
  text(b,x-1.02,cy+.06,face+.008,.56,.185,'A3',col,0,1.3);
  text(b,x-.08,cy+.06,face+.008,1.4,.19,'Porto',col,0,1.25);
  text(b,x-.10,cy-.18,face+.008,1.82,.19,'Valença',col,0,1.25);
  // Bottom white strip.
  text(b,x,cy-.72,face+.006,2.7,.205,'Barcelos N103',signInk,0,1.25);
  arrowDown(b,x-W*.5+.36,cy-.70,face+.004,.92,signInk);
  arrowDown(b,x+W*.5-.36,cy-.70,face+.004,.92,signInk);
}

function portal(b,w,route,p){
  const ceil=ceilingHeight(route);
  const half=p.half||AREAL_HALF;
  const sep=arealSeparation(p.x);
  const xAxis=-sep*.5;
  const left=-(sep+half),right=half;
  const W=right-left;
  const top=arealUpper(p.x)+.10-p.h;
  if(top<=ceil+.16)return;
  const facingWest=route.osm===AREAL_EAST;
  const dir=p.angle;
  b.in(p.x,p.h,p.z,dir,()=>{
    // Broad board-formed concrete fascia spanning both bores.
    b.box(xAxis,(ceil+top)*.5,.13,W+.34,top-ceil,.70,wallCol,S.boardConcrete,4.2);
    b.box(xAxis,top+.075,.12,W+.52,.17,.94,capCol,S.plain);
    // Dark recess line under the fascia soffit.
    b.box(xAxis,ceil-.045,.34,W+.02,.09,.18,0x6f7170);
    // Steel bridge railing: two horizontal rails on evenly spaced posts.
    const zr=.31;
    const n=Math.max(2,Math.ceil(W/2.15));
    for(let i=0;i<=n;i++){
      const x=mix(left+.08,right-.08,i/n);
      b.box(x,top+.63,zr,.075,1.06,.075,steelBlue);
    }
    b.box(xAxis,top+.68,zr,W-.14,.062,.082,steelBlue);
    b.box(xAxis,top+1.125,zr,W-.14,.076,.09,steelBlue);
    // One pair of real direction signs on the west face, seen by eastbound
    // drivers entering the underpass from Avenida António Macedo.
    if(facingWest){
      const zs=.74;
      const cy=top+.86;
      const whiteW=3.15,blueW=3.55,gap=.17;
      const total=whiteW+gap+blueW;
      const xW=xAxis+.28-total*.5+whiteW*.5;
      const xB=xAxis+.28+total*.5-blueW*.5;
      drawWhiteSign(b,xW,cy,zs,whiteW);
      drawBlueSign(b,xB,cy,zs,blueW);
    }
  });
}

export function arealCrossing(b,w,s,detail){
  if(s.bore){
    boreSegment(b,w,s,detail);
    if(s.entry)portal(b,w,s.route,s.a);
    return;
  }
  const route=s.route;
  const side=route.osm===AREAL_EAST?1:-1;
  const xm=(s.a.x+s.b.x)*.5;
  const bw=(arealBankWidth(s.a.x,side)+arealBankWidth(s.b.x,side))*.5;
  if(bw>.02)openBank(b,w,s,side);
  else openWall(b,w,s,detail);
  openBarrier(b,s);
}
