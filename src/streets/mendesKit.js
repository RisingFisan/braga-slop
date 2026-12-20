// Facade models and street furniture for Rua Francisco Mendes, matching the
// March 2024 Street View: ochre thin-brick blocks with charcoal balcony
// stacks on the east side, and the re-clad cream/yellow block on the west.
import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {UV_SCALE} from '../render/scale.js';
import {clamp,hash} from '../core/math.js';
import {building,roofServices,modernLamp} from '../scenery/modernkit.js';
import {clump} from '../scenery/foliage.js';
import {words} from '../render/lettering.js';

const both=[-1,1];
const hf=(a,b)=>((hash(a,b)>>>0)%4096)/4096;
const BW=1.9,BH=1.55, // metres per thinBrick atlas tile
      CW=2.0,CH=1.62;   // metres per creamBrick atlas tile
const BLIND=[1,1,.96,.5,1,.9,.34,.99,1,.6,.93,1,.82];

// ---------------------------------------------------------------------------
// Shared pieces

// Roller-shutter window: thin recessed frame, dark glazing and a white slatted
// blind lowered to `cover` of the opening.
export function rollerWindow(b,x,y,z,W,H,cover,o={}){
  const d=o.d??0,frame=o.frame??0x7a7264,blind=o.blind??0xe6e3db,trim=o.trim??null;
  if(d>=2){
    b.panel(x,y,z+.03,W+.06,H+.06,frame);
    b.panel(x,y,z+.048,W-.03,H-.03,cover>.55?blind:0x3a4952);
    return;
  }
  b.panel(x,y,z+.018,W+.14,H+.14,tint(frame,.86));
  b.panel(x,y,z+.032,W,H,0x33424c,S.glass);
  const c=clamp(cover,0,1);
  if(c>.02){
    const bh=H*c;
    b.panel(x,y+H*.5-bh*.5,z+.05,W-.035,bh,blind,S.blind,(W-.035)/1.85,Math.max(.08,bh)/1.35);
    b.panel(x,y+H*.5-bh-.025,z+.058,W-.02,.048,tint(frame,1.34));
  }
  if(trim)b.box(x,y-H*.5-.07,z+.055,W+.22,.07,.15,trim);
}

// Window with a white PVC frame, used on the cream west block.
function pvcWindow(b,x,y,z,W,H,cover,o={}){
  const d=o.d??0,frame=o.frame??0xe9e7e0,glass=o.glass??0x3e5561;
  if(d>=2){
    b.panel(x,y,z+.03,W+.08,H+.08,frame);
    b.panel(x,y,z+.048,W-.10,H-.10,cover>.55?0xe2e0d8:glass);
    return;
  }
  b.panel(x,y,z+.02,W+.11,H+.11,tint(frame,.78));
  b.panel(x,y,z+.036,W,H,frame);
  b.panel(x,y,z+.05,W-.105,H-.105,glass,S.glass);
  const c=clamp(cover,0,1);
  if(c>.02){
    const bh=(H-.105)*c;
    b.panel(x,y+H*.5-.0525-bh*.5,z+.064,W-.10,bh,0xe4e2da,S.blind,(W-.10)/1.85,Math.max(.08,bh)/1.35);
    b.panel(x,y+H*.5-.0525-bh-.02,z+.07,W-.09,.042,0xc9c6be);
  }
  if(W>1.25)b.panel(x,y,z+.062,.05,H-.11,frame);
}

// Curved strip between two elevations following [x,z] points (front toward +Z).
function arcBand(b,pts,y0,y1,col,thick=.16,d=0,cap){
  for(let k=0;k<pts.length-1;k++){
    const [x0,z0]=pts[k],[x1,z1]=pts[k+1];
    b.face([x0,y0,z0],[x1,y0,z1],[x1,y1,z1],[x0,y1,z0],col);
    if(d<3){
      if(thick>0){
        b.face([x1,y0,z1-thick],[x0,y0,z0-thick],[x0,y1,z0-thick],[x1,y1,z1-thick],tint(col,.88));
        b.face([x0,y1,z0],[x1,y1,z1],[x1,y1,z1-thick],[x0,y1,z0-thick],cap??tint(col,1.14));
        if(k===0)b.face([x0,y0,z0],[x0,y1,z0],[x0,y1,z0-thick],[x0,y0,z0-thick],tint(col,.9));
        if(k===pts.length-2)b.face([x1,y0,z1],[x1,y1,z1],[x1,y1,z1-thick],[x1,y0,z1-thick],tint(col,.9));
      }else{
        b.face([x1,y0,z1],[x0,y0,z0],[x0,y1,z0],[x1,y1,z1],tint(col,.9));
      }
    }
  }
}

// D-shaped balcony slab following a curved arc front.
function arcSlab(b,pts,yTop,thick,backZ,col){
  const yBot=yTop-thick;
  for(let k=0;k<pts.length-1;k++){
    const [x0,z0]=pts[k],[x1,z1]=pts[k+1];
    b.face([x0,yTop,z0],[x1,yTop,z1],[x1,yTop,backZ],[x0,yTop,backZ],tint(col,1.04));
    b.face([x1,yBot,z1],[x0,yBot,z0],[x0,yBot,backZ],[x1,yBot,backZ],tint(col,.8));
    b.face([x0,yBot,z0],[x1,yBot,z1],[x1,yTop,z1],[x0,yTop,z0],col);
  }
  const [xa,za]=pts[0],[xb,zb]=pts[pts.length-1];
  b.face([xa,yBot,za],[xa,yTop,za],[xa,yTop,backZ],[xa,yBot,backZ],tint(col,.92));
  b.face([xb,yBot,zb],[xb,yTop,zb],[xb,yTop,backZ],[xb,yBot,backZ],tint(col,.92));
}

// A stacked balcony bay on an ochre thin-brick facade. Local +Z is outdoors;
// the main wall lies at z=0 and the bay either sits flush against it (the
// corner loggia) or curves out over the pavement like a shallow turret.
export function ochreBayStack(b,cx,o){
  const {y0,rise,floors,W,charcoal,rail,concrete,d}=o;
  const curved=!!o.curved,bulge=o.bulge??1.0,flush=!!o.flush,hw=W/2;
  const topBox=o.topBox!==false;
  const R=curved?(hw*hw+bulge*bulge)/(2*bulge):0;
  const zAt=curved?(x=>.03+Math.sqrt(Math.max(0,R*R-(x-cx)*(x-cx)))-(R-bulge)):(x=>.05);
  const pts=[];
  if(curved){
    const n=o.segs??9;
    for(let k=0;k<=n;k++){const x=cx-hw+W*k/n;pts.push([x,zAt(x)]);}
  }else pts.push([cx-hw,.05],[cx+hw,.05]);
  const topY=y0+floors*rise;
  if(d>=3){
    const dep=curved?bulge*.74:(flush?.22:.26),zc=curved?bulge*.3:(flush?.11:.13);
    b.box(cx,(y0+topY)*.5,zc,W,topY-y0,dep,charcoal);
    return;
  }
  for(let j=0;j<floors;j++){
    const yb=y0+j*rise,top=j===floors-1&&topBox;
    const yFloor=yb+.15;
    // slab with a concrete lip outside the parapet
    if(d<3){
      if(curved)arcSlab(b,pts.map(([x,z])=>[x,z+.1]),yFloor,.24,.02,concrete);
      else b.box(cx,yFloor-.12,.14,W+.16,.24,.24,concrete);
    }
    // white roller door and side window on the main wall
    if(d<3){
      const ds=o.doorSide??1;
      const dx=cx+ds*(hw-.72);
      b.panel(dx,yb+.13+1.02,.045,.98,2.04,0x8a8172);
      b.panel(dx,yb+.13+1.02,.062,.88,1.94,0xdcd7cc,S.blind,.88/1.85,1.94/1.35);
      if(W>=3.2&&d<2){
        const wx=cx-ds*(hw-1.5);
        const cover=[1,.9,.55,.95][(j+(o.seed||0))%4];
        rollerWindow(b,wx,yb+rise*.58,.05,.92,1.05,cover,{d,frame:0x6d6558,trim:null});
      }
    }
    // charcoal parapet, or a full-height parapet box on the top floor
    const yPar=yFloor-.01,pTop=top?yb+rise-.3:yPar+.94;
    if(d<3){
      if(!curved){
        b.box(cx,(yPar+pTop)*.5,.11,W+.16,pTop-yPar,.18,charcoal);
        b.box(cx,pTop+.03,.11,W+.2,.06,.22,tint(charcoal,1.16));
        if(d===0)b.box(cx,(yPar+pTop)*.5,.212,W-.28,pTop-yPar-.16,.022,tint(charcoal,.9));
      }else{
        arcBand(b,pts,yPar,pTop,charcoal,.16,d);
        arcBand(b,pts,pTop,pTop+.06,charcoal,.2,d,tint(charcoal,1.16));
      }
    }
    // white steel railing standing on the parapet cap (never inside it)
    if(!top&&d<2){
      const ry0=pTop+.085,ry1=ry0+.32;
      const rpts=curved?pts.map(([x,z])=>[x,z-.02]):null;
      for(const [yy,th] of [[ry1,.07],[ry0+.15,.055]]){
        if(!curved)b.box(cx,yy,.11,W+.08,th,.07,rail);
        else arcBand(b,rpts,yy-th*.5,yy+th*.5,rail,.06,d,rail);
      }
      const n=curved?Math.max(3,Math.round(W/1.2)):Math.max(2,Math.round(W/1.3));
      for(let k=0;k<=n;k++){
        const x=cx-hw+W*k/n,z=curved?zAt(x)-.02:.11;
        b.box(x,(ry0+ry1)*.5+.03,z,.065,ry1-ry0+.07,.065,rail);
      }
    }
  }
  // ceiling slab closing the top bay
  if(d<2){
    if(curved)arcSlab(b,pts.map(([x,z])=>[x,z+.02]),topY-.02,.2,.02,tint(concrete,1.02));
    else b.box(cx,topY-.13,.11,W+.12,.2,.22,concrete);
  }
}

// Closed charcoal rooftop screen above a west-facade stack: same plan as the
// balconies below (flush loggia or curved bay) but no door, slab access or
// railing. It is the tall dark "parapet box" seen at roof level in photo 1.
function ochreRoofScreen(b,cx,o){
  const {W,yBot,yTop,charcoal,concrete,d}=o;
  const curved=!!o.curved,bulge=o.bulge??1.0,flush=!!o.flush,hw=W/2;
  const R=curved?(hw*hw+bulge*bulge)/(2*bulge):0;
  const zAt=curved?(x=>.03+Math.sqrt(Math.max(0,R*R-(x-cx)*(x-cx)))-(R-bulge)):(x=>.05);
  const pts=[];
  if(curved){
    const n=o.segs??9;
    for(let k=0;k<=n;k++){const x=cx-hw+W*k/n;pts.push([x,zAt(x)]);}
  }else pts.push([cx-hw,.05],[cx+hw,.05]);
  if(d>=3){
    const dep=curved?bulge*.74:(flush?.22:.26),zc=curved?bulge*.3:(flush?.11:.13);
    b.box(cx,(yBot+yTop)*.5,zc,W,yTop-yBot,dep,charcoal);
    return;
  }
  // concrete base lip like the balcony slabs below
  if(curved)arcSlab(b,pts.map(([x,z])=>[x,z+.1]),yBot+.06,.22,.02,tint(concrete,1.02));
  else b.box(cx,yBot+.06,.14,W+.16,.22,.24,concrete);
  if(!curved){
    b.box(cx,(yBot+yTop)*.5,.11,W+.16,yTop-yBot,.18,charcoal);
    b.box(cx,yTop+.03,.11,W+.2,.06,.22,tint(charcoal,1.16));
    if(d===0)b.box(cx,(yBot+yTop)*.5,.212,W-.28,yTop-yBot-.16,.022,tint(charcoal,.9));
  }else{
    arcBand(b,pts,yBot,yTop,charcoal,.16,d);
    arcBand(b,pts,yTop,yTop+.06,charcoal,.2,d,tint(charcoal,1.16));
  }
}

// Straight ground line for a face frame.
function faceGrade(b,w,g){
  return (u=0,v=.2)=>{
    const [x,,z]=b.xyz(u,0,v);
    return w.floor(x,z,null)-g;
  };
}

// ---------------------------------------------------------------------------
// 179321428 / 179321422 style: ochre thin brick, charcoal loggia stacks.

function ochreWall(b,L,height,lo,wall){
  b.panel(0,(height+lo)*.5,0,L+.014,height-lo,wall,S.thinBrick,L/BW,(height-lo)/BH);
}

function ochreBackFace(b,L,height,lo,grade,wall,o,d,seed){
  ochreWall(b,L,height,lo,wall);
  if(d>=3||L<3)return;
  const bw=o.bw||4.6,n=Math.max(1,Math.round(L/bw)),w=L/n;
  const g0=grade(0);
  for(let j=0;j<o.floors-1;j++){
    const y=o.base+j*o.rise;
    for(let k=0;k<n;k++){
      if((k+j+seed)%4===3)continue;
      const x=(k+.5-n*.5)*w;
      const cover=[1,.55,.96,.25,.8][hash(k+seed,j*13+seed)%5];
      rollerWindow(b,x,y+o.rise*.55,.02,1.22,1.32,cover,{d,frame:0x7a6d5e,trim:tint(wall,1.1)});
    }
  }
  for(let k=0;k<n;k++){
    const x=(k+.5-n*.5)*w;
    if((k+seed)%3===2)continue;
    rollerWindow(b,x,g0+1.95,.02,1.15,1.08,[.95,.6,.9][(k+seed)%3],{d,frame:0x7a6d5e});
  }
}

// Arc points for a D-shaped balcony/bay centred at cx (front toward +Z).
function arcPts(cx,hw,bulge,segs=9){
  const R=(hw*hw+bulge*bulge)/(2*bulge),pts=[];
  for(let k=0;k<=segs;k++){
    const x=cx-hw+2*hw*k/segs;
    pts.push([x,.03+Math.sqrt(Math.max(0,R*R-(x-cx)*(x-cx)))-(R-bulge)]);
  }
  return pts;
}

// Closed curved rooftop screen wall above the top-floor balconies of
// 179321428: grey render with pale rim and timber soffit wedge, no slab,
// door or railing (it is the "wall that looks like a balcony" in the photo).
function roundScreen(b,cx,o){
  const {yBot,yTop,grey,soffit,d}=o;
  const hw=1.05,bulge=1.18,pts=arcPts(cx,hw,bulge,10);
  if(d>=3){
    b.box(cx,(yBot+yTop)*.5,.34,hw*2,yTop-yBot,bulge*.6,grey);
    return;
  }
  arcBand(b,pts,yBot,yTop-.05,grey,.18,d,tint(grey,1.16));
  arcBand(b,pts,yTop-.05,yTop,tint(grey,1.2),.21,d,tint(grey,1.24));
  const apex=[cx,yBot-.62,.30];
  for(let k=0;k<pts.length-1;k++){
    const [x0,z0]=pts[k],[x1,z1]=pts[k+1];
    b.tri([x1,yBot,z1+.03],[x0,yBot,z0+.03],apex,tint(soffit,.93+.05*((k*7)%3)/2));
  }
  for(const e of [0,pts.length-1]){
    const [x,z]=pts[e];
    b.face([x,yBot,z+.03],[x,yBot-.62,.08],[x,yBot-.62,z+.03-.18],[x,yBot,z+.03-.18],tint(soffit,.86));
  }
}

const CORNER_W=3.86,CORNER_D=1.6;
// Recessed corner loggia at the south-west corner of 179321428 (west face
// frame: local +x south, +z west outdoors). The building corner is notched
// above the ground floor by CORNER_W along the street facade and CORNER_D
// into the block, with recessed inner walls, room-depth curved-corner
// balconies (parapets wrapping the west and south sides), white hoops and a
// closed charcoal rooftop box over the notch.
function cornerLoggia(b,o){
  const {L,base,rise,floors,wall,charcoal,rail,concrete,d,height,gable}=o;
  const W=CORNER_W,D=CORNER_D;
  const x1=L*.5-.02,x0=x1-W,cx=(x0+x1)*.5,hw=W*.5,yRoof=height-.16;
  if(d<3){
    // recessed inner walls from the first floor up + ceiling underside
    b.panel(cx,(yRoof+base)*.5,-D,W+.02,yRoof-base,tint(wall,.97),S.thinBrick,W/BW,(yRoof-base)/BH);
    b.face([x0,base,.02],[x0,base,-D],[x0,yRoof,-D],[x0,yRoof,.02],gable,S.plain);
    b.face([x0,yRoof,-D],[x1,yRoof,-D],[x1,yRoof,.02],[x0,yRoof,.02],0xe8e4db);
  }
  for(let j=0;j<floors-1;j++){
    const yb=base+j*rise,yFloor=yb+.15,yPar=yFloor-.01,pTop=yPar+.94;
    if(d<3){
      // room-depth floor slab across the notch
      b.box(cx,yFloor-.12,-D*.5+.02,W,.24,D+.06,concrete);
      // charcoal parapet wrapping the west and south sides of the corner
      b.box(cx,(yPar+pTop)*.5,.11,W+.16,pTop-yPar,.18,charcoal);
      b.box(cx,pTop+.03,.11,W+.2,.06,.22,tint(charcoal,1.16));
      if(d===0)b.box(cx,(yPar+pTop)*.5,.212,W-.28,pTop-yPar-.16,.022,tint(charcoal,.9));
      const zc=-D*.5+.05;
      b.box(x1-.02,(yPar+pTop)*.5,zc,.18,pTop-yPar,D+.02,charcoal);
      b.box(x1-.02,pTop+.03,zc,.22,.06,D+.06,tint(charcoal,1.16));
    }
    if(d<2){
      const ry0=pTop+.085,ry1=ry0+.32;
      for(const [yy,th] of [[ry1,.07],[ry0+.15,.055]]){
        b.box(cx,yy,.11,W+.08,th,.07,rail);
        b.box(x1-.02,yy,-D*.5+.05,.07,th,D+.04,rail);
      }
      const n=Math.max(2,Math.round(W/1.3));
      for(let k=0;k<=n;k++)b.box(x0+W*k/n,(ry0+ry1)*.5+.03,.11,.065,ry1-ry0+.07,.065,rail);
      for(let k=1;k<=3;k++)b.box(x1-.02,(ry0+ry1)*.5+.03,-D*k/4+.02,.065,ry1-ry0+.07,.065,rail);
      // door + side window on the recessed inner wall, well behind the parapet
      const ds=(j%2)?1:-1;
      const dx=cx+ds*(hw-1.05);
      b.panel(dx,yb+.13+1.02,-D+.03,.98,2.04,0x8a8172);
      b.panel(dx,yb+.13+1.02,-D+.046,.88,1.94,0xdcd7cc,S.blind,.88/1.85,1.94/1.35);
      const wx=cx-ds*(hw-1.45);
      rollerWindow(b,wx,yb+rise*.58,-D+.04,.92,1.05,[1,.9,.55,.95][(j+2)%4],{d,frame:0x6d6558,trim:null});
    }
  }
  if(d<3){
    // closed charcoal rooftop box wrapping the corner over the loggia
    const yBot=base+(floors-1)*rise-.25,yTop=height-.14,zc=(0.12-D)*.5;
    b.box(cx,(yBot+yTop)*.5,zc,W+.08,yTop-yBot,D+.12,charcoal);
    b.box(cx,yTop+.03,zc,W+.2,.06,D+.24,tint(charcoal,1.16));
  }
}

// One half-round balcony on the white east (back) facade of 179321428:
// solid grey parapet on a fair-faced slab, a subdued timber soffit tapering
// back to the wall, and a white-framed glass door behind.
function roundBalcony(b,cx,o){
  const {yb,rise,grey,soffit,rail,concrete,d}=o;
  const hw=1.05,bulge=1.18,pts=arcPts(cx,hw,bulge,10),yFloor=yb+.17;
  if(d>=3){
    b.box(cx,yb+rise*.5,.34,hw*2,rise-.08,bulge*.6,grey);
    return;
  }
  // glass door in the wall behind
  if(d<2){
    b.panel(cx,yb+1.1,.045,1.04,2.04,0xe9e6dd);
    b.panel(cx,yb+1.1,.058,1.04,2.04,0x4c606b,S.glass);
    b.panel(cx,yb+1.08,.064,.92,1.92,0x3e5059,S.glass);
    b.panel(cx,yb+1.78,.072,.9,.42,0xd8d4ca,S.blind,.9/1.85,.42/1.35);
    b.panel(cx,yb+1.1,.078,.05,1.9,0xe9e6dd);
    b.panel(cx,yb+1.42,.078,.9,.05,0xe9e6dd);
  }else{
    b.panel(cx,yb+1.08,.04,.98,1.98,0xd8d5cc);
  }
  // fair-faced slab edge and waist-high grey parapet with pale rim
  arcSlab(b,pts.map(([x,z])=>[x,z+.07]),yFloor+.03,.17,.02,tint(concrete,1.05));
  const pTop=yFloor+.93;
  arcBand(b,pts,yFloor-.01,pTop,grey,.18,d,tint(grey,1.16));
  arcBand(b,pts,pTop,pTop+.045,tint(grey,1.2),.21,d,tint(grey,1.24));
  // muted timber soffit tapering back to the wall (short, rounded wedge)
  const apex=[cx,yb-.46,.30];
  for(let k=0;k<pts.length-1;k++){
    const [x0,z0]=pts[k],[x1,z1]=pts[k+1];
    const sh=tint(soffit,.93+.05*((k*7)%3)/2);
    b.tri([x1,yFloor-.05,z1+.03],[x0,yFloor-.05,z0+.03],apex,sh);
  }
  for(const e of [0,pts.length-1]){
    const [x,z]=pts[e];
    b.face([x,yFloor-.05,z+.03],[x,yb-.46,.08],[x,yb-.46,z+.03-.18],[x,yFloor-.05,z+.03-.18],tint(soffit,.86));
  }
  // slim white railing hoop above the parapet
  {
    const rpts=pts.map(([x,z])=>[x,z-.025]);
    arcBand(b,rpts,pTop+.24,pTop+.29,rail,.055,d,rail);
    arcBand(b,rpts,pTop+.11,pTop+.15,rail,.045,d,rail);
    for(let k=0;k<=6;k+=2){
      const [x,z]=pts[Math.round(k*(pts.length-1)/6)];
      b.box(x,pTop+.15,z-.025,.05,.3,.05,rail);
    }
  }
}

// Curved glass-block bay with grey spandrel bands set into the south gable of
// 179321428 (away from the south-east corner). Light panes, fine white
// framing and a tall grey roof band.
function glassBayStack(b,cx,o){
  const {base,rise,floors,g0,grey,d,height}=o;
  const glass=o.glass??0xb2c2c6,frame=0xf2efe7;
  const hw=1.3,bulge=.92,pts=arcPts(cx,hw,bulge,10);
  if(d>=3){
    b.box(cx,(g0+height)*.5,.34,hw*2,height-g0,.7,grey);
    return;
  }
  const mullions=(y0,y1)=>{
    if(d>=2)return;
    for(let k=0;k<pts.length;k+=2){
      const [x,z]=pts[k];
      b.box(x,(y0+y1)*.5,z+.025,.075,y1-y0,.075,frame);
    }
    for(const f of [.5])arcBand(b,pts.map(([x,z])=>[x,z+.03]),y0+(y1-y0)*f-.032,y0+(y1-y0)*f+.032,frame,.05,d,frame);
  };
  // ground floor: grey plinth band and a glazed garden door/window
  const gy0=g0+.38,gy1=Math.max(gy0+.9,base-.18);
  arcBand(b,pts,g0-.18,gy0,grey,.17,d);
  arcBand(b,pts,gy0,gy1,glass,.06,d,glass);
  mullions(gy0,gy1);
  for(let j=0;j<floors-1;j++){
    const yb=base+j*rise;
    const yG0=yb+.38,yG1=yb+rise-.42;
    arcBand(b,pts,yb-.18,yG0,grey,.17,d);
    arcBand(b,pts,yG0,yG1,glass,.06,d,glass);
    mullions(yG0,yG1);
  }
  // standard grey band closing the top floor of the bay; the blank roof
  // parapet band above stays white render.
  const yTop=base+(floors-1)*rise-.42;
  arcBand(b,pts,yTop,yTop+.72,grey,.17,d,tint(grey,1.06));
  arcBand(b,pts,yTop+.72,yTop+.77,tint(grey,1.16),.2,d,tint(grey,1.2));
}

// Narrow horizontal ventilation slot with a recess shadow and pale sill.
function slitVent(b,u,y,z,w,d){
  if(d>=2){ b.panel(u,y,z+.01,w,.13,0x4a463f); return; }
  b.panel(u,y,z+.012,w+.12,.19,0xb4ae9f);
  b.panel(u,y,z+.02,w,.11,0x3d3a34);
  b.panel(u,y-.085,z+.022,w+.16,.024,0xdcd7ca);
}

export function ochre428(b,w,h,level,low,compact){
  const o=h.block,g=h.ground,top=g+h.height,d=level===0&&compact?1:level;
  const {wall,charcoal,trim,roof,base,rise,floors}=o;
  const rail=o.rail??0xe4e2db,concrete=o.concrete??0xc7c1b4;
  building(b,w,h,g,h.height,wall,{trim,roof,tex:S.thinBrick,wall:false,
    face:(L,i,X,Z,A,inner,lo)=>{
      if(inner||L<.6)return;
      const grade=faceGrade(b,w,g);
      const eastWall=o.eastWall??0xf0ebdf,greyB=o.greyBalcony??0x8d959c,soffit=o.soffit??0xc79a67;
      if(i===0){
        ochreBackFace(b,L,h.height,lo,grade,wall,o,d,i*7+3);
        return;
      }
      if(i===1){
        // East (back) facade toward Praceta Sebastiao Alba: smooth white
        // render, pairs of half-round grey balconies with muted timber
        // soffits, white-framed windows and slit vents between them.
        // Local +x points north, so x=+L/2 is the south-east corner.
        b.panel(0,(h.height+lo)*.5,0,L+.014,h.height-lo,eastWall,S.plain,L/UV_SCALE.stucco,(h.height-lo)/UV_SCALE.stucco);
        const g0=grade(0);
        const ux=sVal=>L*.5-sVal; // sVal = metres from the south-east corner
        const pairs=[3.3,14.1,24.9,35.7,46.5];
        if(d<3){
          for(const sv of pairs){
            if(sv>L-2.2)continue;
            // Three real balcony rows on the upper floors (ground floor has
            // none), then the closed curved rooftop screen wall above them.
            for(let j=0;j<floors-1;j++){
              for(const off of [-1.06,1.06]){
                roundBalcony(b,ux(sv)+off,{yb:base+j*rise,rise,grey:greyB,soffit,rail,concrete,d});
              }
            }
            for(const off of [-1.06,1.06]){
              roundScreen(b,ux(sv)+off,{yBot:base+(floors-1)*rise-.25,yTop:h.height-.12,
                grey:greyB,soffit,d});
            }
          }
          // window columns and slit vents between the balcony pairs
          const winCols=[];
          for(let k=0;k<pairs.length-1;k++){
            const mid=(pairs[k]+pairs[k+1])*.5;
            winCols.push(mid-1.7,mid+1.7);
          }
          winCols.push(51.6,55.0);
          for(const sv of winCols){
            if(sv>L-1.4)continue;
            const x=ux(sv);
            for(let j=0;j<floors-1;j++){
              const y=base+j*rise+rise*.55;
              pvcWindow(b,x,y,.035,1.04,1.36,[.62,.4,.78,.28,.55][hash(sv,j*7)%5],{d,frame:0xe8e4da});
            }
            pvcWindow(b,x,g0+1.92,.035,1.0,1.2,.92,{d,frame:0xe8e4da});
          }
          for(const sv of [8.6,19.4,30.2,41.0,53.3]){
            if(sv>L-1.4)continue;
            for(let j=0;j<floors-1;j++)slitVent(b,ux(sv),base+j*rise+rise*.34,.03,1.25,d);
          }
          // ground-floor door between first pair and windows, behind fence
          b.panel(ux(8.6),g0+1.08,.04,1.15,2.16,0xe3ded2);
          b.panel(ux(8.6),g0+1.05,.055,.95,2.02,0x8a7a5f);
          b.panel(ux(8.6),g0+1.62,.065,.68,.7,0x4a5a63,S.glass);
        }else{
          for(const sv of pairs){
            if(sv>L-2.2)continue;
            b.box(ux(sv),(g0+h.height)*.5,.3,4.4,h.height-lo,.6,eastWall);
            b.box(ux(sv),g0+base+(floors-1)*rise+1,.38,4.4,2.1,.7,greyB);
          }
        }
        return;
      }
      if(i===2){
        // South gable facing Rua Engenheiro Villalobos: bright white render.
        // Curved glass-block bay set into the facade left of centre (not
        // wrapping the corner); window columns and slit vents either side;
        // tan-brick slatted garage door at ground level east of the bay.
        // Upper windows sit on floors-1 rows so none rises above the roof.
        // Ground floor gable is full width; above it the south-west corner
        // recess (CORNER_D into the block, cut by cornerLoggia) is omitted.
        b.panel(0,(base+lo)*.5,0,L+.014,base-lo,o.gable,S.plain,L/UV_SCALE.stucco,(base-lo)/UV_SCALE.stucco);
        b.panel(CORNER_D*.5,(h.height+base)*.5,0,L-CORNER_D+.014,h.height-base,o.gable,S.plain,(L-CORNER_D)/UV_SCALE.stucco,(h.height-base)/UV_SCALE.stucco);
        const g0=grade(0);
        // local +x points east: west corner -L/2, south-east corner +L/2.
        const cxBay=-L*.5+L*.43;
        const eastCols=[cxBay+3.6,cxBay+6.5];
        if(d<3){
          const westCols=[-L*.5+2.75];
          for(const u of [...westCols,...eastCols]){
            for(let j=0;j<floors-1;j++){
              const y=base+j*rise+rise*.55;
              pvcWindow(b,u,y,.04,1.08,1.34,[.55,.35,.72,.25,.6][Math.abs(Math.round((u+L)*3+j))%5],{d,frame:0xe9e6dd});
            }
            // ground-floor window below all but the garage column
            if(Math.abs(u-eastCols[1])>.2)pvcWindow(b,u,g0+1.9,.04,1.02,1.24,.94,{d,frame:0xe9e6dd});
          }
          for(const u of [-L*.5+4.55,cxBay+5.05]){
            for(let j=0;j<floors-1;j++)slitVent(b,u,base+j*rise+rise*.34,.03,1.2,d);
          }
          // louvered ventilation grille near the base west of the bay
          if(d<2){
            const gx=-L*.5+3.1,gy=g0+1.2;
            b.panel(gx,gy,.03,1.05,.5,0x9d988b);
            for(let k=0;k<5;k++)b.panel(gx,gy-.2+k*.1,.04,.95,.035,0x4b4841);
          }
        }
        glassBayStack(b,cxBay,{base,rise,floors,g0,grey:greyB,d,height:h.height});
        // ground-floor garage: tan brick surround with slatted door
        if(d<3){
          const gu=eastCols[1];
          b.panel(gu,g0+1.25,.022,3.25,2.5,0xc4a67a,S.thinBrick,3.25/BW,2.5/BH);
          b.panel(gu,g0+1.17,.04,2.3,2.22,0xb7986d,S.thinBrick,2.3/BW,2.22/BH);
          if(d<2){
            for(let k=0;k<11;k++)b.panel(gu,g0+.19+k*.195,.052,2.22,.035,0x8f7b5c);
            b.box(gu,g0+2.37,.09,2.55,.12,.16,tint(concrete,.98));
          }
        }
        // rainwater pipe on the remaining white gable wall just east of the
        // corner-loggia recess (not hanging in the notch opening)
        if(d<2){
          const px=-L*.5+CORNER_D+.26;
          b.cyl(px,(h.height+lo)*.5,.12,.055,.055,h.height-lo-.1,tint(o.gable,.95),7);
        }
        return;
      }
      // West face toward Rua Francisco Mendes. Local +x points south, so
      // x=+L/2 is the south-west corner (near) and s = L/2 - x.
      // Ground floor wall is full width; above it the corner loggia recess
      // (CORNER_W along the street, CORNER_D deep) is cut out.
      b.panel(0,(base+lo)*.5,0,L+.014,base-lo,wall,S.thinBrick,L/BW,(base-lo)/BH);
      b.panel(-CORNER_W*.5,(h.height+base)*.5,0,L-CORNER_W+.014,h.height-base,wall,S.thinBrick,(L-CORNER_W)/BW,(h.height-base)/BH);
      cornerLoggia(b,{L,base,rise,floors,wall,charcoal,rail,concrete,d,height:h.height,gable:o.gable});
      const ux=sVal=>L*.5-sVal;
      const g0=grade(0);
      // Ground floor windows and the recessed entrance below the middle stack.
      if(d<3){
        const winS=[1.95,6.3,11.5,28.5,33.6,43.8,48.9];
        for(const sv of winS){
          if(sv>L-1)continue;
          const y=g0+1.82;
          b.panel(ux(sv),y,.02,1.52,1.34,tint(wall,.8));
          rollerWindow(b,ux(sv),y,.035,1.34,1.14,BLIND[Math.floor(sv)%BLIND.length],{d,frame:0x6d6455,trim:tint(wall,1.12)});
        }
        // entrance recess with two steps
        const entY=g0;
        b.panel(ux(17.9),entY+1.15,.035,1.7,2.3,0x2e2b28);
        b.panel(ux(17.9),entY+1.02,.05,.98,2.02,0x3d4447);
        if(d<2)b.box(ux(17.9),entY+.06,.22,2.1,.12,.55,concrete);
        // blue street-name plate near the corner
        if(d===0){
          const px=ux(4.05),py=2.62;
          b.panel(px,py,.075,.66,.25,0xd9d8d2);
          b.panel(px,py,.085,.6,.2,0x2c5c93);
          wordsPlate(b,px,py,.092,.55,.16);
        }
      }
      // Upper floors: corner loggia, two window columns, curved bay, six more
      // window columns, then the curved north-west corner stack.
      const stacks=[
        {c:17.9,W:4.25,curved:true,bulge:1.0,doorSide:1,seed:1},
        {c:L-2.15,W:4.1,curved:true,bulge:.95,doorSide:-1,seed:2},
      ];
      // 3 real balcony tiers per stack (topBox false), plus a closed
      // charcoal rooftop screen band above them (no door/railing).
      for(const st of stacks.slice().reverse()){
        ochreBayStack(b,ux(st.c),{y0:base,rise,floors:floors-1,W:st.W,wall,charcoal,rail,concrete,d,
          curved:st.curved,bulge:st.bulge,topBox:false,doorSide:st.doorSide,seed:st.seed});
        ochreRoofScreen(b,ux(st.c),{W:st.W,curved:st.curved,bulge:st.bulge,flush:st.flush,
          yBot:base+(floors-1)*rise-.15,yTop:h.height-.12,charcoal,concrete,d});
      }
      const cols=[
        [6.3,0],[11.5,1],[23.3,2],[28.5,3],[33.7,4],[38.9,5],[44.1,6],[49.3,7]
      ];
      for(const [sv,ci] of cols){
        if(sv>L-3)continue;
        const x=ux(sv);
        for(let j=0;j<floors-1;j++){
          const y=base+j*rise+rise*.55;
          const n=hash(sv*17,ci*31+j*7);
          rollerWindow(b,x,y,.028,1.6,1.52,BLIND[n%BLIND.length],{d,frame:0x756b5a,trim:tint(wall,1.12)});
        }
      }
    }});
  if(d<2&&h.size>11)roofServices(b,h.x,top,h.z,o.angle||0,d===0?2:1);
}

// Tiny white lettering on the blue street plate (plane at z).
function wordsPlate(b,x,y,z,W,H){
  words(b,x,y,z,W,H,'R. FRANCISCO MENDES',0xf1f3f5,1,1.05);
}

// 179321422: the L-shaped five-storey block north of Praceta Sebastiao Alba.
export function ochre422(b,w,h,level,low,compact){
  const o=h.block,g=h.ground,top=g+h.height,d=level===0&&compact?1:level;
  const {wall,charcoal,trim,roof,base,rise,floors}=o;
  const rail=o.rail??0xe4e2db,concrete=o.concrete??0xc7c1b4;
  building(b,w,h,g,h.height,wall,{trim,roof,tex:S.thinBrick,wall:false,
    face:(L,i,X,Z,A,inner,lo)=>{
      if(inner||L<.6)return;
      const grade=faceGrade(b,w,g);
      // i=1 is the west face on Rua Francisco Mendes; i=0 the long south face
      // toward Praceta Sebastiao Alba; the rest are quieter courtyard fronts.
      if(i!==0&&i!==1){
        ochreBackFace(b,L,h.height,lo,grade,wall,o,d,i*11+5);
        return;
      }
      ochreWall(b,L,h.height,lo,wall);
      const g0=grade(0);
      if(i===1){
        // local +x points south: the north-west corner is at x=-L/2 and the
        // south-west corner (Praceta) at x=+L/2.
        const ux=sVal=>L*.5-sVal;
        const gwin=[1.7,6.0,11.0,20.3,25.4,30.5,35.6];
        if(d<3)for(const sv of gwin){
          if(sv>L-1.5||Math.abs(sv-16.3)<2.2)continue;
          const y=g0+1.8;
          b.panel(ux(sv),y,.02,1.45,1.28,tint(wall,.8));
          rollerWindow(b,ux(sv),y,.035,1.28,1.08,[.95,.85,.7,.9][Math.floor(sv)%4],{d,frame:0x6d6455,trim:tint(wall,1.12)});
        }
        if(d<3){
          b.panel(ux(16.3),g0+1.12,.035,1.65,2.24,0x2e2b28);
          b.panel(ux(16.3),g0+1.0,.05,.96,1.98,0x3d4447);
        }
        const stacks=[
          {c:2.25,W:3.9,curved:true,bulge:.9,topBox:true,doorSide:-1,seed:3},
          {c:16.3,W:4.0,curved:true,bulge:.92,topBox:true,doorSide:1,seed:4},
          {c:L-2.25,W:3.9,curved:true,bulge:.9,topBox:true,doorSide:-1,seed:5},
        ];
        for(const st of stacks.slice().reverse()){
          ochreBayStack(b,ux(st.c),{y0:base,rise,floors:floors-1,W:st.W,wall,charcoal,rail,concrete,d,
            curved:st.curved,bulge:st.bulge,topBox:st.topBox,doorSide:st.doorSide,seed:st.seed});
        }
        const cols=[6.4,11.3,21.6,26.4,31.2,36.0];
        for(const sv of cols){
          if(sv>L-3.4)continue;
          for(let j=0;j<floors-1;j++){
            rollerWindow(b,ux(sv),base+j*rise+rise*.55,.028,1.52,1.46,BLIND[hash(sv*11,j*29+2)%BLIND.length],{d,frame:0x756b5a,trim:tint(wall,1.12)});
          }
        }
        return;
      }
      // South face (Praceta Sebastiao Alba); local +x points east, so the
      // south-west corner on Francisco Mendes is at x=-L/2.
      if(d<3){
        const n=Math.round(L/4.3),bw=L/n;
        for(let k=0;k<n;k++){
          const x=(k+.5-n*.5)*bw,sv=x+L*.5; // metres from the west corner
          const nearWest=sv<17;
          for(let j=0;j<floors-1;j++){
            if(nearWest&&(sv<4.2||Math.abs(sv-8.3)<2.5||sv>13.2))continue;
            if(!nearWest&&(k%5===2))continue;
            const y=base+j*rise+rise*.55;
            rollerWindow(b,x,y,.028,1.5,1.46,[1,.9,.5,.98,.3,.85][hash(k*13,j*17+3)%6],{d,frame:0x756b5a,trim:tint(wall,1.12)});
          }
          if(!nearWest&&k%5!==2&&k%5!==0)rollerWindow(b,x,g0+1.82,.03,1.25,1.1,[.95,.7,.9][k%3],{d,frame:0x6d6455,trim:tint(wall,1.12)});
        }
      }
      // Curved stacks on the south face: west end (near the street corner) and
      // two along the wing toward the east.
      const southStacks=[
        {x:-L*.5+2.15,W:4.0,seed:6},
        {x:-L*.5+10.1,W:4.0,seed:7},
        {x:L*.5-22.5,W:4.0,seed:8},
      ];
      for(const st of southStacks){
        ochreBayStack(b,st.x,{y0:base,rise,floors:floors-1,W:st.W,wall,charcoal,rail,concrete,d,
          curved:true,bulge:.85,topBox:true,doorSide:1,seed:st.seed});
      }
      if(d<3){
        b.panel(-L*.5+8.6,g0+1.12,.035,1.6,2.22,0x2e2b28);
        b.panel(-L*.5+8.6,g0+1.0,.05,.94,1.96,0x3d4447);
      }
    }});
  if(d<2&&h.size>11)roofServices(b,h.x,top,h.z,o.angle||0,d===0?2:1);
}

// ---------------------------------------------------------------------------
// 179321421 style: cream long-brick east/west fronts, yellow gable, concrete
// slab balconies with white steel railings.

function creamWall(b,L,height,lo,col,tex,cw,ch){
  b.panel(0,(height+lo)*.5,0,L+.014,height-lo,col,tex,L/cw,(height-lo)/ch);
}

function slabBalcony(b,x,yb,z0,W,D,o,d){
  const {concrete,slab,rail,wall,cream,yellow,frame}=o;
  if(d>=2){
    b.panel(x,yb+.35,z0+D,W,.92,slab);
    return;
  }
  // slab with a thicker fair-faced concrete front edge
  b.box(x,yb-.055,z0+D*.5+.02,W+.12,.39,D+.1,slab);
  b.box(x,yb+.005,z0+D+.06,W+.16,.31,.13,slab);
  if(d===0){
    // subtle white drip line on the front edge
    b.panel(x,yb-.195,z0+D+.128,W+.02,.028,tint(slab,1.26));
  }
  // soffit shadow panel behind
  if(d===0)b.panel(x,yb+.48,z0+.045,W-.24,(o.rise||2.95)-.22,tint(cream,.86));
  // white steel railing standing on top of the slab (clear of the concrete)
  const ry0=yb+.19,ry1=ry0+.9,fz=z0+D+.07;
  b.box(x,ry1,fz,W+.1,.066,.07,rail);
  b.box(x,ry0+.46,fz,W+.06,.05,.055,rail);
  b.box(x,ry0+.1,fz,W+.06,.05,.055,rail);
  const n=Math.max(2,Math.round(W/1.25));
  for(let k=0;k<=n;k++){
    const u=x-W*.5+W*k/n;
    b.box(u,(ry0+ry1)*.5,fz,.06,ry1-ry0,.06,rail);
  }
  if(d===0){
    // side rails above the slab surface
    for(const s of both){
      const u=x+s*(W*.5-.03);
      b.box(u,ry1,z0+D*.5,.062,.066,.062,rail);
      b.box(u,ry0+.46,z0+D*.5,.05,.05,.05,rail);
    }
    // terrace door and side window in the wall behind
    const ds=o.doorSide??1;
    const dx=x+ds*(W*.5-1.02);
    b.panel(dx,yb+.08+1.06,z0+.06,.94,2.06,frame);
    b.panel(dx,yb+.08+1.06,z0+.075,.86,1.96,0xdad6cc,S.blind,.86/1.85,1.96/1.35);
    const wx=x-ds*(W*.5-.95);
    pvcWindow(b,wx,yb+(o.rise||2.95)*.58,z0+.065,.95,1.35,o.winCover??.85,{d,frame,trim:null});
  }
}

// Cream apartment block with a yellow-brick south gable and corner balconies.
export function cream421(b,w,h,level,low,compact){
  const o=h.block,g=h.ground,top=g+h.height,d=level===0&&compact?1:level;
  const {wall,yellow,trim,roof,base,rise,floors}=o;
  const concrete=o.concrete??0xb0aca2,slab=o.slab??0x9b988f,rail=o.rail??0xe7e5de,frame=o.frame??0xdddad2;
  const extras={...o,concrete,slab,rail,frame,cream:wall};
  building(b,w,h,g,h.height,wall,{trim,roof,tex:S.creamBrick,wall:false,
    face:(L,i,X,Z,A,inner,lo)=>{
      if(inner||L<.6)return;
      const grade=faceGrade(b,w,g);
      const g0=grade(0);
      // i=3 is the south face (D -> A: SE corner near camera to SW corner)
      // i=2 is the east face (C -> D: north to SE corner)
      // i=0 is the west face (A -> B: SW to NW), i=1 the north face.
      if(i===3){
        creamWall(b,L,h.height,lo,yellow,S.thinBrick,BW,BH);
        // local +x points east: the south-east corner (near the camera) is at
        // x=+L/2.
        const ux=sVal=>L*.5-sVal;
        // Corner balcony stack (yellow brick return).
        slabStack(b,{cx:L*.5-2.1,y0:base,rise,floors:floors-1,W:3.86,D:o.reach??1.28,wall:yellow,tex:S.thinBrick,
          concrete,slab,rail,frame,doorSide:1,cw:BW,ch:BH,d,ground:g0,base,gable:true});
        // plain windows west of the stack
        for(const sv of [8.2,12.0,15.2]){
          if(sv>L-1.4)continue;
          const x=ux(sv);
          for(let j=0;j<floors-1;j++){
            const y=base+j*rise+rise*.56;
            b.panel(x,y,.02,2.05,1.86,tint(0xb5aea1,.98),S.stucco,.7,.7);
            pvcWindow(b,x,y,.05,1.4,1.56,[1,.72,.95,.4,.9,.85][hash(sv*7,j*11+1)%6],{d,frame:0xe6e3dc});
          }
          if(d<3)pvcWindow(b,x,g0+1.95,.05,1.32,1.28,.95,{d,frame:0xe6e3dc});
        }
        return;
      }
      if(i===2||i===0){
        creamWall(b,L,h.height,lo,wall,S.creamBrick,CW,CH);
        // bay k counted from the south end: on the east face +x is north
        // (south at x=-L/2); on the west face +x is south.
        const bw=L/(o.bays??28),n=o.bays??28;
        const sStacks=new Set(o.stacks??[4,9,14,19,24]);
        const pos=k=>i===2?(-L*.5+(k+.5)*bw):(L*.5-(k+.5)*bw);
        for(let k=0;k<n;k++){
          const x=pos(k);
          if(sStacks.has(k)){
            for(let j=0;j<floors-1;j++){
              slabBalcony(b,x,base+j*rise,.02,Math.min(3.72,bw-.32),o.reach??1.2,{...extras,doorSide:j%2?1:-1,winCover:[.92,.84,.96,.78][(j+k)%4]},d);
            }
            // ground-floor terrace door
            if(d<3){
              b.panel(x+0.6*(k%2?1:-1),g0+1.16,.05,.94,2.08,frame);
              b.panel(x+0.6*(k%2?1:-1),g0+1.16,.065,.86,1.98,0xd9d5cb,S.blind,.86/1.85,1.98/1.35);
              pvcWindow(b,x-0.7*(k%2?1:-1),g0+1.86,.05,.98,1.25,.94,{d,frame});
            }
            continue;
          }
          // regular window bay with the taupe concrete surround
          for(let j=0;j<floors-1;j++){
            const y=base+j*rise+rise*.56;
            const key=hash(k*19+j*31+3,(i+1)*17);
            if(d<3)b.panel(x,y,.018,2.2,1.98,0xb3ac9f,S.stucco,.72,.72);
            const glass=(key%5===3);
            pvcWindow(b,x,y,.05,1.44,1.6,glass?0.06:[1,.86,.96,.62,.9,.99][key%6],{d,frame});
          }
          if(d<3){
            b.panel(x,g0+1.92,.018,2.05,1.62,0xb3ac9f,S.stucco,.7,.7);
            pvcWindow(b,x,g0+1.92,.05,1.36,1.32,[.96,.85,.99,.7][(k+i)%4],{d,frame});
          }
        }
        // white rainwater pipes at a few bay joints
        if(d<2){
          for(const k of [0,2,12,22]){
            const x=pos(k)+ (i===2?-bw*.5:bw*.5);
            if(k===0&&i===0)continue;
            b.cyl(x,(h.height+lo)*.5,.11,.05,.05,h.height-lo-.1,0xe2ded4,7);
          }
        }
        return;
      }
      // North face: cream with two window bays and a small balcony.
      creamWall(b,L,h.height,lo,wall,S.creamBrick,CW,CH);
      const n=3,bw=L/n;
      for(let k=0;k<n;k++){
        const x=-L*.5+(k+.5)*bw;
        if(k===1){
          for(let j=0;j<floors-1;j++){
            slabBalcony(b,x,base+j*rise,.02,Math.min(3.3,bw-.5),1.05,{...extras,doorSide:1,winCover:.86},d);
          }
        }else{
          for(let j=0;j<floors-1;j++){
            const y=base+j*rise+rise*.56;
            b.panel(x,y,.018,2.2,1.98,0xb3ac9f,S.stucco,.72,.72);
            pvcWindow(b,x,y,.05,1.44,1.6,[.95,.8,.6,.9][hash(k+j*7,5)%4],{d,frame});
          }
        }
        if(d<3){
          b.panel(x,g0+1.92,.018,2.05,1.62,0xb3ac9f,S.stucco,.7,.7);
          pvcWindow(b,x,g0+1.92,.05,1.36,1.32,[.96,.85,.99][k],{d,frame});
        }
      }
    }});
  if(d<2&&h.size>11)roofServices(b,h.x,top,h.z,o.angle||0,d===0?2:1);
}

// Stack of concrete slab balconies with white railings (used on the yellow
// south gable). Similar to slabBalcony but set into a dedicated recessed bay.
function slabStack(b,o){
  const {cx,y0,rise,floors,W,D,concrete,slab,rail,frame,doorSide,d,ground,wall,tex,cw,ch}=o;
  const hw=W/2;
  for(let j=0;j<floors;j++){
    const yb=y0+j*rise;
    // shadowed brick back wall
    if(d<3)b.panel(cx,yb+rise*.5,D*0+.04,W-.18,rise-.06,tint(wall,.8),tex,(W-.18)/cw,(rise-.06)/ch);
    // slab (thick concrete front) and soffit shade
    b.box(cx,yb-.05,D*.5+.02,W+.12,.4,D+.08,slab);
    b.box(cx,yb+.015,D+.06,W+.16,.32,.14,slab);
    if(d===0){
      b.panel(cx,yb-.205,D+.132,W+.02,.028,tint(slab,1.3));
      // side returns of concrete
      for(const s of both)b.box(cx+s*(W*.5-.05),yb-.02,D*.5+.02,.12,.36,D+.06,tint(slab,.94));
    }
    // recessed white roller door + side window
    if(d<2){
      const dx=cx+doorSide*(hw-.72);
      if(d===0){
        b.panel(dx,yb+.1+1.05,.075,1.0,2.08,frame);
        b.panel(dx,yb+.1+1.05,.09,.92,2.0,0xe2ded5,S.blind,.92/1.85,2.0/1.35);
        pvcWindow(b,cx-doorSide*(hw-1.42),yb+rise*.58,.08,.92,1.38,.88,{d,frame:0xe6e3dc});
      }else{
        b.panel(dx,yb+1.15,.075,.95,2.05,0xe0dcd2);
        b.panel(cx-doorSide*(hw-1.42),yb+rise*.58,.075,.9,1.35,0xe0dcd2);
      }
    }
    // white railing standing on the slab, clear of the concrete front
    const ry0=yb+.21,ry1=ry0+.9,fz=D+.065;
    b.box(cx,ry1,fz,W+.08,.066,.07,rail);
    b.box(cx,ry0+.46,fz,W+.05,.05,.055,rail);
    b.box(cx,ry0+.1,fz,W+.05,.05,.055,rail);
    const n=Math.max(2,Math.round(W/1.25));
    if(d<2)for(let k=0;k<=n;k++)b.box(cx-W*.5+W*k/n,(ry0+ry1)*.5,fz,.06,ry1-ry0,.06,rail);
    if(d<2)for(const s of both){
      const u=cx+s*(W*.5-.03);
      b.box(u,ry1,D*.5+.03,.062,.066,.062,rail);
      b.box(u,ry0+.46,D*.5+.03,.05,.05,.05,rail);
    }
  }
  // yellow brick piers flanking the stack above ground floor
  if(d<3){
    for(const s of both){
      b.box(cx+s*(hw+.02),y0+floors*rise*.5,D*.34,.14,floors*rise-.1,D*.66,tint(wall,.97),S.thinBrick,2.2);
    }
  }
}

// ---------------------------------------------------------------------------
// Small shrubs and plants for the raised west garden.

export function gardenBush(b,x,y,z,r,seed,col=0x55742f,squash=.8){
  const start=b.tex.length;
  clump(b,x,y+r*.62,z,r,r*squash,r*.92,col,seed*13+7,6,4);
  clump(b,x+r*.4,y+r*.5,z+r*.15,r*.62,r*.52,r*.6,tint(col,1.14),seed*7+3,5,3);
  b.cutaway(start);
}

export function gardenHedge(b,x,y,z,length,depth,height,seed,col=0x5d7a33){
  // Low clipped shrubs built from overlapping ellipsoids seated on the soil
  // (the bottom sits slightly below y so nothing floats above the terrain or
  // terrace top).
  const n=Math.max(2,Math.round(length/(depth*.58)));
  for(let k=0;k<n;k++){
    const u=(k+.5)/n-.5,px=x+u*length;
    const rr=depth*.5*(.9+.18*hf(k+seed*3,seed));
    const hh=height*(.88+.24*hf(k*5,seed+1));
    b.ell(px,y+hh*.46,z,rr*1.08,hh*.5,rr*.98,tint(col,k%2?1.07:.93),9,5,.26);
    if((k+seed)%3===0)b.ell(px+rr*.4,y+hh*.78,z-rr*.15,rr*.62,hh*.3,rr*.6,tint(col,1.12),7,4,.24);
  }
}

export function gardenPlant(b,x,y,z,size,seed,kind=0){
  const start=b.tex.length;
  if(kind===0){
    // flat rosette of grey-green leaves, like the agaves by the footpath
    for(let i=0;i<7;i++){
      const a=i*TAU7+seed*.7,len=size*(.55+.35*hf(i,seed)),dx=Math.cos(a),dz=Math.sin(a);
      b.tri([x-dz*.07,y+.02,z+dx*.07],[x+dz*.07,y+.02,z-dx*.07],[x+dx*len,y+len*.72,z+dz*len],0x748a56);
      b.tri([x+dz*.07,y+.02,z-dx*.07],[x-dz*.07,y+.02,z+dx*.07],[x+dx*len,y+len*.72,z+dz*len],0x5d7745);
    }
  }else if(kind===1){
    // tall narrow conifer
    b.cyl(x,y+size*.5,z,.02,.07,size,0x6a5a44,6);
    clump(b,x,y+size*.62,z,size*.26,size*.56,size*.26,0x44632e,seed,6,4);
  }else{
    gardenBush(b,x,y,z,size,seed,[0x55742f,0x6d8036,0x4c6b2e,0x7c863f][seed%4],.85);
  }
  b.cutaway(start);
}
const TAU7=Math.PI*2/7;

// ---------------------------------------------------------------------------
// Ground ribbons, walls and railings used around the corner terrace.

// Flat ribbon that follows the terrain, in world coordinates.
export function ribbon(b,w,pts,width,col,tex=0,repeat=2,lift=.03){
  for(let i=0;i<pts.length-1;i++){
    const [ax,az]=pts[i],[bx,bz]=pts[i+1];
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.01)continue;
    const nx=-dz/len*width*.5,nz=dx/len*width*.5;
    const P=(x,z)=>[x,w.floor(x,z,null)+lift,z];
    const a=P(ax+nx,az+nz),q=P(bx+nx,bz+nz),c=P(bx-nx,bz-nz),d=P(ax-nx,az-nz);
    b.face(a,q,c,d,col,tex,[0,0,len/repeat,0,len/repeat,width/repeat,0,width/repeat]);
  }
}

// Cream-brick retaining wall with a stone cap, following the terrain in the
// current local frame. `pts` are local [u,v] pairs.
export function terraceWall(b,w,pts,o={}){
  const h=o.h??1.02,thick=o.thick??.24,col=o.col??0xe6ddc9,tex=o.tex??S.thinBrick,
    rep=o.repeat??1.9,cap=o.cap??0xdcd6c9,capH=o.capH??.07,drop=o.drop??.5,topY=o.topY;
  for(let i=0;i<pts.length-1;i++){
    const [u0,v0]=pts[i],[u1,v1]=pts[i+1];
    const du=u1-u0,dv=v1-v0,len=Math.hypot(du,dv);if(len<.02)continue;
    const mu=(u0+u1)*.5,mv=(v0+v1)*.5,ang=Math.atan2(dv,du);
    const [wx,,wz]=b.xyz(mu,0,mv);
    const y=w.floor(wx,wz,null),top=topY??y+h,base=y-drop;
    b.in(mu,base,mv,ang,()=>{
      b.box(0,(top-base)*.5,0,len+.05,top-base,thick,col,tex,rep);
      if(cap!=null)b.box(0,top-base+capH*.5,0,len+.07,capH,thick+.1,cap);
    });
  }
}

// White painted steel railing above a wall (heights from the wall top).
export function whiteRailing(b,w,pts,o={}){
  const wallH=o.wallH??1.02,capH=o.capH??.07,h=o.h??.96,col=o.col??0xebe9e3,
    thick=o.thick??.05,step=o.step??1.75,topY=o.topY;
  const base=(u,v)=>{const [wx,,wz]=b.xyz(u,0,v);return (topY??w.floor(wx,wz,null)+wallH)+capH;};
  for(let i=0;i<pts.length-1;i++){
    const [u0,v0]=pts[i],[u1,v1]=pts[i+1];
    const du=u1-u0,dv=v1-v0,len=Math.hypot(du,dv);if(len<.02)continue;
    const ang=Math.atan2(dv,du);
    const mu=(u0+u1)*.5,mv=(v0+v1)*.5;
    const y=(base(u0,v0)+base(u1,v1))*.5;
    b.in(mu,y,mv,ang,()=>{
      const rails=[[h,thick+.012],[h*.52,thick],[h*.14,thick]];
      for(const [yy,tt] of rails)b.box(0,yy,0,len+.04,tt,tt+.006,col);
      const n=Math.max(1,Math.round(len/step));
      for(let k=0;k<=n;k++){
        const u=-len*.5+len*k/n;
        b.box(u,h*.5,0,thick+.006,h,thick+.006,col);
      }
    });
  }
}

// End post at the end of a railing run (optional curved drop).
export function railingDrop(b,w,u,v,topY,h=.96,col=0xebe9e3){
  b.in(u,topY,v,0,()=>{
    b.box(0,h*.5,0,.07,h,.07,col);
    b.box(0,h+.035,0,.085,.06,.085,col);
  });
}

// White EDP-style street cabinet, built in the current local frame (+z front).
export function streetCabinet(b,w,u,v,o={}){
  const W=o.w??1.24,H=o.h??1.74,D=o.d??.46;
  const [wx,,wz]=b.xyz(u,0,v);
  const y=w.floor(wx,wz,null);
  b.in(u,y,v,0,()=>{
    const col=0xe9e8e2,shade=0xd6d4cd;
    b.box(0,.05,0,W+.14,.10,D+.14,0xbdb9b0);
    b.box(0,.1+H*.5,0,W,H,D,col);
    b.box(0,.1+H+.03,0,W+.09,.075,D+.1,tint(col,1.03));
    // door leaves and shadow seams
    b.panel(0,.1+H*.5,D*.5+.006,W-.09,H-.13,shade);
    b.panel(-W*.5+.085,.1+H*.5,D*.5+.014,.03,H-.2,0x9d9a92);
    b.panel(W*.5-.085,.1+H*.5,D*.5+.014,.03,H-.2,0x9d9a92);
    b.panel(0,.1+H*.5,D*.5+.018,.026,H-.2,0x8f8c85);
    b.panel(0,.1+H*.86,D*.5+.014,W-.14,.028,0x9d9a92);
    // handle and vent slots
    b.box(-.075,.1+H*.52,D*.5+.032,.03,.22,.035,0x6f6c66);
    b.box(.075,.1+H*.52,D*.5+.032,.03,.22,.035,0x6f6c66);
    for(let k=0;k<4;k++)b.panel(W*.5-.11,.1+.16+k*.045,D*.5+.02,.12,.016,0x99968e);
  });
}

// White/silver double igloo recycling container (2024 state at the corner).
export function silverEcoponto(b,w,x,z,a=0){
  const y=w.floor(x,z,null);
  b.in(x,y,z,a,()=>{
    const body=0xcfd1cd,top=0xbfc2c0,panel=0x3f464b;
    for(const s of [-1,1]){
      const u=s*.86;
      b.box(u,.10,0,1.62,.16,1.46,0x8e908c,S.granite);
      b.box(u,.71,0,1.46,1.16,1.30,body);
      // rounded roof
      b.ell(u,1.27,0,.82,.52,.70,top,14,6);
      b.ell(u,1.31,0,.68,.32,.58,tint(top,.92),12,5);
      // front information panel and chevrons
      b.panel(u,.62,.655,.82,.62,panel);
      b.panel(u,.78,.662,.66,.13,0x5d666c);
      for(let k=-2;k<=2;k++)b.panel(u+k*.125,.56,.664,.075,.13,k%2?0xe6e2da:0xc23a36);
      for(const e of [-1,1]){
        const cu=u+e*.69;
        b.box(cu,.71,.655,.18,.52,.03,tint(body,.8));
        for(let k=0;k<4;k++)b.panel(cu,.49+k*.135,.676,.15,.075,k%2?0xc23a36:0xe8e5de);
      }
      // top hatch hinges
      b.box(u,.70,-.66,.98,.08,.08,tint(body,.86));
    }
  });
}

// Young broadleaf tree with a rounded, airy crown and a square grass pit.
export function youngTree(b,w,x,z,seed=1,scale=1){
  const y=w.floor(x,z,null),first=b.tex.length;
  b.box(x,y+.02,z,1.35,.07,1.35,0x8f8c84,S.granite);
  b.box(x,y+.04,z,1.12,.075,1.12,0x4e442e,S.earth);
  b.box(x,y+.055,z,1.02,.03,1.02,0x53713a,S.grass,.6);
  const h=4.9*scale;
  b.cyl(x,y+.075+h*.36,z,.058,.092,h*.72,0x6f5c45,7);
  const tips=[];
  for(let i=0;i<5;i++){
    const a=i*1.257+seed*.6,r=.62*scale;
    const tx=x+Math.cos(a)*r,tz=z+Math.sin(a)*r,ty=y+h*.74+i%2*.2*scale;
    b.beam([x,y+h*.46,z],[tx,ty,tz],.045,.04,0x745f47);
    tips.push([tx,ty,tz]);
  }
  tips.push([x,y+h*.92,z]);
  const cols=[0x5c7f37,0x6b8d3f,0x52752f,0x749343,0x63863a];
  for(let i=0;i<tips.length;i++){
    const [tx,ty,tz]=tips[i];
    clump(b,tx,ty+0.06*scale,tz,.96*scale,.92*scale,.94*scale,cols[i%cols.length],seed*31+i,7,5);
  }
  b.cutaway(first);
}

// Black bollard with two yellow bands.
export function yellowBandBollard(b,w,x,z){
  const y=w.floor(x,z,null);
  b.in(x,y,z,0,()=>{
    b.cyl(0,.04,0,.105,.12,.08,0x22262a,8);
    b.cyl(0,.42,0,.062,.072,.84,0x22262a,8);
    b.cyl(0,.34,0,.073,.073,.09,0xe3b72d,8);
    b.cyl(0,.58,0,.073,.073,.09,0xe3b72d,8);
    b.ell(0,.86,0,.062,.05,.062,0x22262a,8,4);
  });
}

// White rectangular garden marker post.
export function markerPost(b,w,x,z,h=.56){
  const y=w.floor(x,z,null);
  b.box(x,y+h*.5,z,.23,h,.23,0xdedbd2);
  b.box(x,y+h+.015,z,.27,.04,.27,0xe8e5dc);
}

// ---------------------------------------------------------------------------
// Rua Francisco Mendes streetscape, March 2024 state.

const A_SOUTH=Math.atan2(-2.0,17.2); // south face of 179321421 (u east, v south)
const A_EAST=1.4498;                  // east face: u south along wall, v west
const E_C=[1954.1,708.7],E_U=[0.12066,0.99269],E_N=[0.99269,-0.12066];
const ep=(s,o)=>[E_C[0]+s*E_U[0]+o*E_N[0],E_C[1]+s*E_U[1]+o*E_N[1]];

// Raised garden terrace in front of the yellow gable of 179321421: cream
// brick retaining wall, white railing, clipped hedge, EDP cabinet and the
// stair/garage parapet near the corner.
export function mendesWestTerrace(b,w){
  const TOP=8.74,CAP=.06;
  b.in(1950.8,0,825.9,A_SOUTH,()=>{
    // flat raised garden top (world y is absolute here)
    const Y=8.67;
    b.face([-3.4,Y,2.98],[21.12,Y,2.98],[21.12,Y,.02],[-3.4,Y,.02],0x597a38,S.grass,[0,0,12,0,12,1.5,0,1.5]);
    // earthy border against the yellow wall
    b.face([-3.4,Y+.01,.02],[17.34,Y+.01,.02],[17.34,Y+.01,.62],[-3.4,Y+.01,.62],0x574737,S.earth,[0,0,10,0,10,.5,0,.5]);
    // inner faces of the retaining walls above the terrain are hidden by the
    // platform; the wall runs themselves:
    terraceWall(b,w,[[-4.0,3.10],[20.72,3.10]],{topY:TOP,capH:CAP,drop:.45});
    terraceWall(b,w,[[20.72,3.10],[21.3,3.10],[21.3,-.08]],{topY:TOP,capH:CAP,drop:.45});
    // white steel railing with a rounded corner at the east end
    whiteRailing(b,w,[[-4.0,3.10],[20.55,3.10]],{topY:TOP,capH:CAP,h:.97,step:1.85});
    whiteRailing(b,w,[[20.55,3.10],[20.95,3.03],[21.19,2.83],[21.3,2.52],[21.3,-.06]],{topY:TOP,capH:CAP,h:.97,step:1.9});
    railingDrop(b,w,21.3,-.06,TOP+CAP,.97);
    // ground-level garden: clipped hedges and shrubs behind the railing
    gardenHedge(b,12.9,Y,1.32,5.8,1.55,1.0,4,0x5b7b33);
    gardenBush(b,10.1,Y,1.25,.6,21,0x4e6f2f);
    gardenBush(b,16.15,Y,1.1,.66,22,0x587a33);
    gardenHedge(b,18.2,Y,2.15,3.3,1.35,.72,9,0x618038);
    gardenPlant(b,16.9,Y,2.25,.55,5,0);
    gardenBush(b,19.75,Y,2.4,.42,25,0x6a8338);
    // garage opening and stair parapet along the west part of the gable
    b.panel(6.2,9.0,.045,7.6,1.72,0x2f261f);
    b.panel(6.2,9.98,.06,7.9,.46,tint(0xdcbb72,.84),S.thinBrick,7.9/BW,.46/BH);
    for(let k=0;k<5;k++){
      const u0=1.4+k*1.66,u1=u0+1.66,t0=8.98+k*.17,t1=t0+.17,v=2.3,t=.2;
      b.face([u0,8.6,v],[u1,8.6,v],[u1,t1,v],[u0,t0,v],0xa8a49a);
      b.face([u1,8.6,v-t],[u0,8.6,v-t],[u0,t0,v-t],[u1,t1,v-t],0x96928a);
      b.beam([u0,t0+.03,v-t*.5],[u1,t1+.03,v-t*.5],.09,t+.05,0xb2aea4);
      // white handrail above the parapet
      b.beam([u0,t0+.74,v-t*.5],[u1,t1+.74,v-t*.5],.06,.06,0xe9e7e1);
      b.beam([u0,t0+.44,v-t*.5],[u1,t1+.44,v-t*.5],.05,.05,0xe9e7e1);
      for(const uu of [u0,u1]){
        const yy=uu===u0?t0:t1;
        b.box(uu,yy+.39,v-t*.5,.055,.76,.055,0xe9e7e1);
      }
    }
    // white utility cabinet on the sidewalk in front of the wall corner
    streetCabinet(b,w,20.02,3.86);
    // round manhole cover in the paving south-east of the cabinet
    const [mx,,mz]=b.xyz(19.35,0,4.72),my=w.floor(mx,mz,null);
    b.cyl(19.35,my+.028,4.72,.36,.36,.034,0x6b6156,16);
    b.cyl(19.35,my+.048,4.72,.27,.27,.012,0x7a7064,16);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      b.box(19.35+Math.cos(a)*.17,my+.058,4.72+Math.sin(a)*.17,.075,.012,.03,0x5a5046);
    }
  });
}

// Planted garden strip, footpath and grass verge between 179321421 and the
// west parking row on Rua Francisco Mendes.
export function mendesWestGarden(b,w){
  ribbon(b,w,[ep(40.0,1.16),ep(80,1.16),ep(115.9,1.16)],2.16,0x5b7c39,S.grass,1.0,.03);
  ribbon(b,w,[ep(40.0,.32),ep(80,.32),ep(115.9,.32)],.42,0x564737,S.earth,1.2,.035);
  ribbon(b,w,[ep(37.0,2.85),ep(80,2.85),ep(115.5,2.85)],1.2,0xbdb7aa,S.graniteFloor,1.35,.035);
  ribbon(b,w,[ep(40.0,4.52),ep(80,4.52),ep(115.0,4.52)],2.14,0x60803b,S.grass,1.0,.03);
  // white stone marker posts along the verge
  for(const s of [58.5,64.8,71.2,77.5,83.8,90.2,96.5,102.8,109.2,113.9]){
    const [x,z]=ep(s,3.78);if(!w.blocked(x,z,.25))markerPost(b,w,x,z,.56);
  }
  // planting: clipped hedges, shrubs, agaves and narrow conifers
  const plants=[
    [42.6,1.15,'b',.56],[46.2,1.3,'c',1.45],[49.6,1.0,'b',.62],[53.0,1.25,'h',3.3,.86],
    [58.0,1.1,'b',.66],[61.4,1.3,'a',.8],[64.6,1.0,'b',.55],[68.2,1.3,'h',4.2,.92],
    [73.4,1.15,'c',1.35],[76.8,1.1,'b',.6],[80.2,1.25,'a',.74],[83.6,1.05,'b',.64],
    [87.2,1.3,'h',3.8,.82],[91.8,1.1,'b',.58],[95.4,1.3,'c',1.22],[99.0,1.1,'a',.76],
    [102.6,1.25,'b',.64],[106.2,1.2,'h',3.2,.8],[110.0,1.1,'b',.6],[113.0,1.3,'b',.68],
  ];
  for(const [s,o,kind,sz,ht] of plants){
    const [x,z]=ep(s,o),y=w.floor(x,z,null);
    if(kind==='h'){
      // local y=0 inside the frame: b.in already adds the terrain elevation
      b.in(x,y,z,A_EAST-1.4498,()=>gardenHedge(b,0,0,0,sz+1.1,.98,ht||.85,Math.round(s*3),0x55752f));
    }else if(kind==='c')gardenPlant(b,x,y,z,sz+1.0,Math.round(s*7)%17,1);
    else if(kind==='a')gardenPlant(b,x,y,z,sz,Math.round(s*5)%13,0);
    else gardenBush(b,x,y,z,sz,Math.round(s*11)%97,[0x55742f,0x6d8036,0x4c6b2e,0x75843c][Math.round(s)%4],.86);
  }
}

// East side of the street at the corner: young tree with grass pit, tall
// street lamp, white/silver ecoponto and the three black-and-yellow bollards
// beside it.
export function mendesEastCorner(b,w){
  // corner tree
  youngTree(b,w,1987.3,825.8,7,.98);
  // modern street lamp on the sidewalk in front of the ochre frontage
  modernLamp(b,w,1989.4,815.3,Math.PI/2+.05);
  // concrete pad and silver double ecoponto at the south end of the west row
  const ex=1975.9,ez=828.4,ey=w.floor(ex,ez,null);
  b.box(ex,ey+.025,ez,3.75,.05,2.05,0xb7b4ac,S.stone,2.2);
  silverEcoponto(b,w,ex,ez,.02);
  for(const [x,z] of [[1974.2,826.5],[1975.4,826.6],[1976.6,826.7]])yellowBandBollard(b,w,x,z);
}

// Back corner (Praceta Sebastiao Alba stop, March 2024): white retaining
// wall with railings and green mesh screens along the east face of
// 179321428, a concrete pad under the triple ecoponto, zebra-crossing
// bollards and the stop sign.
export const BACK_WALL_A=[2013.4,818.5],BACK_WALL_B=[2007.2,762.5];
export const BACK_SIGN=[2019.4,820.2];
export function mendesBackCorner(b,w){
  // retaining wall + tall green mesh fence following the east facade line
  const [ax,az]=BACK_WALL_A,[bx,bz]=BACK_WALL_B;
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz),ang=Math.atan2(dz,dx);
  const segs=6,step=len/segs;
  for(let k=0;k<segs;k++){
    const mx=ax+dx*(k+.5)/segs,mz=az+dz*(k+.5)/segs,y=w.floor(mx,mz,null);
    // (no blocked() guard: mendesColliders registers this wall's own
    // collider at setup, which must not suppress the mesh when streamed)
    b.in(mx,y,mz,ang,()=>{
      // local +z faces the lawn / Praceta (east); wall body and cap
      b.box(0,.34,0,step+.08,1.28,.32,0xece7dc,S.stucco,2.2);
      b.box(0,1.015,0,step+.12,.075,.42,0xe1dccf);
      // continuous green privacy mesh screen standing on the wall
      b.box(0,1.62,.05,step+.01,1.22,.035,0x4d7160);
      // white steel railing in front of the mesh: three rails and posts
      for(const [yy,hh] of [[1.12,.05],[1.52,.05],[1.92,.065]])
        b.box(0,yy,.17,step+.04,hh,.06,0xeeece6);
      for(const e of [-.5,0,.5])
        b.box(e*step,1.46,.17,.07,1.02,.07,0xe6e3dc);
    });
  }
  // concrete pad under the triple ecoponto at the lawn's south-west corner
  const ey=w.floor(2014.5,826.5,null);
  b.box(2014.5,ey+.025,826.5,4.4,.06,2.3,0xb9b6ae,S.stone,2.2);
  // (The white plastic chair seen in the March 2024 photo was a temporary
  // dump beside the bins and is no longer there, so it is not modelled.)
  // black-and-yellow bollards: along the kerb by the ecoponto and crossing
  for(const [x,z] of [[2018.0,826.2],[2019.3,826.3],[2020.6,826.2],[2023.5,831.8],[2047.5,835.8]])yellowBandBollard(b,w,x,z);
  // octagonal sign (seen from behind) on the lawn edge right of the stop
  {
    const [x,z]=BACK_SIGN,y=w.floor(x,z,null);
    b.cyl(x,y+1.3,z,.035,.045,2.6,0x8b9094,7);
    // Plate faces south toward the stop (seen from behind as grey octagon).
    b.in(x,y+2.35,z,.03,()=>{
      const pts=[];
      for(let k=0;k<8;k++){const a=Math.PI/8+k*Math.PI/4;pts.push([Math.cos(a)*.46,Math.sin(a)*.46]);}
      b.poly(pts,0,.05,0xa8adb2);
    });
  }
}

// Physical colliders for every object added around the corner: terrace and
// retaining walls, stair parapet, cabinet, ecoponto, bollards, marker posts,
// street lamp and the corner tree. Called once while the world is assembled.
export function mendesColliders(w){
  if(w.mendesCollidersDone)return;
  w.mendesCollidersDone=true;
  const aS=A_SOUTH,cs=Math.cos(aS),sn=Math.sin(aS);
  const fp=(u,v)=>[1950.8+u*cs-v*sn,825.9+u*sn+v*cs];
  const wallTop=8.74+.06;
  const solid=(cx,cz,wid,dep,ang,h,standY)=>{
    const c=w.solid(cx,cz,wid,dep,ang,h);
    if(standY!=null)c.standY=standY;
    return c;
  };
  // raised terrace platform (walkable garden top) and retaining walls
  const [tx,tz]=fp(8.85,1.5);
  const terrace=solid(tx,tz,25.2,2.96,aS,8.67-w.floor(tx,tz,null),8.67);
  terrace.raisedDeck=true;
  // Measure the rail from the surface the player approaches it from.
  function rail(x,z,length,width,a,top){
    const c=solid(x,z,length,width,a,top-w.floor(x,z,null),top);
    c.rail=true;c.vaultY=top;c.terrace=terrace;
  }
  for(const [u0,u1,v] of [[-4,9,3.1],[9,20.6,3.1],[20.6,21.3,3.1]]){
    const [x0,z0]=fp(u0,v),[x1,z1]=fp(u1,v);
    const len=Math.hypot(x1-x0,z1-z0),ang=Math.atan2(z1-z0,x1-x0);
    const mx=(x0+x1)/2,mz=(z0+z1)/2;
    rail(mx,mz,len+.1,.24,ang,wallTop+.97);
  }
  {
    const [x0,z0]=fp(21.3,3.1),[x1,z1]=fp(21.3,-.08);
    const len=Math.hypot(x1-x0,z1-z0),ang=Math.atan2(z1-z0,x1-x0);
    const mx=(x0+x1)/2,mz=(z0+z1)/2;
    rail(mx,mz,len+.06,.24,ang,wallTop+.97);
  }
  // stair parapet along the west part of the terrace
  for(let k=0;k<5;k++){
    const [x,z]=fp(1.4+(k+.5)*1.66,2.2);
    const topY=8.98+k*.17+.085+.77;
    rail(x,z,1.72,.2,aS,topY);
  }
  // white utility cabinet
  {
    const [x,z]=fp(20.02,3.86),y=w.floor(x,z,null);
    solid(x,z,1.32,.54,aS,1.86,y+1.86);
  }
  // silver ecoponto on the corner pad
  {
    const x=1975.9,z=828.4,y=w.floor(x,z,null);
    solid(x,z,3.42,1.62,.02,1.74,y+1.74);
  }
  // black-and-yellow bollards guarding the bay row
  for(const [x,z] of [[1974.2,826.5],[1975.4,826.6],[1976.6,826.7]]){
    const y=w.floor(x,z,null);solid(x,z,.28,.28,0,.88,y+.88);
  }
  // white garden marker posts along the west verge
  for(const s of [58.5,64.8,71.2,77.5,83.8,90.2,96.5,102.8,109.2,113.9]){
    const [x,z]=ep(s,3.78);if(w.blocked(x,z,.25))continue;
    const y=w.floor(x,z,null);solid(x,z,.26,.26,0,.62,y+.62);
  }
  // street lamp and corner tree use the shared object index
  w.addPropObject?.('lamp',1989.4,w.floor(1989.4,815.3,null),815.3,{a:Math.PI/2+.05,scale:1});
  w.addPropObject?.('tree',1987.3,w.floor(1987.3,825.8,null),825.8,{scale:1});
  // --- back corner (Praceta Sebastiao Alba stop) ---
  // triple grey ecoponto clusters (all four modelled clusters)
  for(const [x,z,a] of [[2014.5,826.5,.03],[1961.5,712.0,1.46],[1928.5,684.0,-1.68],[1935.5,708.5,-1.68]]){
    const y=w.floor(x,z,null);solid(x,z,3.9,1.5,a,1.9,y+1.9);
  }
  // retaining wall + mesh fence along the east face of 179321428
  {
    const [ax,az]=BACK_WALL_A,[bx,bz]=BACK_WALL_B;
    const segs=6;
    for(let k=0;k<segs;k++){
      const mx=ax+(bx-ax)*(k+.5)/segs,mz=az+(bz-az)*(k+.5)/segs;
      const len=Math.hypot(bx-ax,bz-az)/segs,ang=Math.atan2(bz-az,bx-ax);
      const y=w.floor(mx,mz,null);
      solid(mx,mz,len+.05,.55,ang,2.25,y+2.25);
    }
  }
  // kerb/zebra bollards and sign pole
  for(const [x,z] of [[2018.0,826.2],[2019.3,826.3],[2020.6,826.2],[2023.5,831.8],[2047.5,835.8]]){
    const y=w.floor(x,z,null);solid(x,z,.28,.28,0,.88,y+.88);
  }
  {
    const [x,z]=BACK_SIGN,y=w.floor(x,z,null);solid(x,z,.26,.26,0,2.7,y+2.7);
  }
}


