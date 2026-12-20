import {regular,words} from '../../render/lettering.js';
import {clump,sprays} from '../../scenery/foliage.js';
import {parallelLines,stencil,roadPoint,trace} from '../../scenery/roadpaint.js';
import {ASPHALT,CHANNEL} from '../../world/paving.js';
import {rng,TAU} from '../../core/math.js';
import {slipIds,gantryBack,fingerpost,totem,islandPines,twinPoles,
  keepRightSign,stopSign} from '../../world/sites/celeiros/parque.js';

const white=0xeae6d9;
const contained=(t,x,z)=>x>=t.x&&x<t.x+96&&z>=t.z&&z<t.z+96;

function onAsphalt(tile,q){
  const k=tile.w.paving.typeAt(q[0],q[2]);
  return (k===ASPHALT||k===CHANNEL)&&!tile.w.infra.openCut(q[0],q[2]);
}

// Slice a road polyline between arc-length stations [from, to].
function sliceRoad(r,from,to){
  const {pts}=trace(r);
  const out=[];
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i];
    if(b.s<=from||a.s>=to)continue;
    const t0=Math.max(0,(from-a.s)/a.len);
    const t1=Math.min(1,(to-a.s)/a.len);
    if(!out.length)out.push(a.x+(b.x-a.x)*t0,a.z+(b.z-a.z)*t0);
    out.push(a.x+(b.x-a.x)*t1,a.z+(b.z-a.z)*t1);
  }
  return out.length>=4?{...r,p:out}:null;
}

// Diagonal painted white chevron bars strictly clipped to asphalt/channel.
function goreHatch(tile,r,from,to,side,maxOffset,spacing=2.6){
  if(tile.lod>=2)return;
  for(let s=from+spacing*.5;s<to-.3;s+=spacing){
    const p=roadPoint(r,s);
    if(!p)continue;
    const baseOff=side*(r.width*.5+.28);
    const tipOff=side*(r.width*.5+maxOffset);
    const cx=p.x+Math.cos(p.dir)*(baseOff+tipOff)*.5;
    const cz=p.z+Math.sin(p.dir)*(baseOff+tipOff)*.5;
    if(!contained(tile,cx,cz)||tile.w.infra.openCut(cx,cz))continue;
    const {path,pos}=stencil(tile,p.x,p.z,p.dir,.022);
    const a=[baseOff,-.45],b=[tipOff,.68];
    const A=pos(...a),B=pos(...b),M=pos((a[0]+b[0])*.5,(a[1]+b[1])*.5);
    if(!onAsphalt(tile,A)||!onAsphalt(tile,B)||!onAsphalt(tile,M))continue;
    path(a,b,.34,white);
  }
}

// EN 14 slip ramp lane markings evidenced by 2019-02-24 and 2019-08-15
// Mapillary frames (1354556018258772, 951920755603654, 657231055117730,
// 670134647136794, 594090001492948, 526490258519966, 789831915052451).
function slipMarkings(tile,r){
  const {length}=trace(r);
  const edge=r.width*.5-.25;
  if(r.index===5333){
    // Exit ramp leaving EN 14 southbound: outer NNW (+u) solid white edge,
    // inner SSE (-u) broken exit dashes then solid white edge past the gore.
    parallelLines(tile,r,[[edge,.115,4.37,0,white]]);
    const mouth=sliceRoad(r,0,14);
    const tail=sliceRoad(r,14,length);
    if(mouth)parallelLines(tile,mouth,[[-edge,.115,1.25,1.35,white]]);
    if(tail)parallelLines(tile,tail,[[-edge,.115,4.37,0,white]]);
    goreHatch(tile,r,3,18,-1,2.2,2.5);
  }else if(r.index===6547){
    // Entry ramp from EN 14 northbound: outer SW (-u) solid white edge,
    // inner NE (+u) broken taper at mouth then solid edge into 8405.
    parallelLines(tile,r,[[-edge,.115,4.37,0,white]]);
    const mouth=sliceRoad(r,0,9);
    const tail=sliceRoad(r,9,length);
    if(mouth)parallelLines(tile,mouth,[[edge,.115,1.2,1.3,white]]);
    if(tail)parallelLines(tile,tail,[[edge,.115,4.37,0,white]]);
    goreHatch(tile,r,1,12,1,2.2,2.5);
  }else if(r.index===5342){
    // Merge ramp onto EN 14 southbound: outer W (+u) solid white edge,
    // inner E (-u) solid edge up to merge nose then broken merge dashes.
    parallelLines(tile,r,[[edge,.115,4.37,0,white]]);
    const lead=sliceRoad(r,0,45);
    const merge=sliceRoad(r,45,length);
    if(lead)parallelLines(tile,lead,[[-edge,.115,4.37,0,white]]);
    if(merge)parallelLines(tile,merge,[[-edge,.115,1.3,1.4,white]]);
    goreHatch(tile,r,34,49,-1,2.2,2.5);
  }
}

function gantryBackSite(b,w){
  const g=gantryBack;
  const y0=w.floor(g.x,g.z,null);
  b.in(g.x,y0,g.z,g.a,()=>{
    const steel=0x8d9493,panelBack=0xd2d2cb,rail=0x767d7c;
    // Three tall galvanised posts with collars.
    for(const u of g.posts){
      b.box(u,g.postTop*.5,-.06,.115,g.postTop,.115,steel);
      b.box(u,.12,-.06,.22,.24,.22,rail);
    }
    // Rear aluminium channel rails and panel backing (no front copy).
    const cy=g.baseY+g.height*.5;
    b.box(0,cy,.035,g.width,g.height,.055,panelBack);
    for(const v of [g.baseY+.25,cy,g.baseY+g.height-.25]){
      b.box(0,v,-.015,g.width-.06,.08,.055,rail);
    }
    for(const u of [-1.75,-1.05,-.35,.35,1.05,1.75]){
      b.box(u,cy,-.015,.045,g.height-.08,.045,rail);
    }
  });
}

function fingerpostSite(b,w){
  const f=fingerpost;
  const y0=w.floor(f.x,f.z,null);
  b.in(f.x,y0,f.z,f.a,()=>{
    const steel=0x7d8483;
    b.cyl(0,f.postTop*.5,0,.046,.046,f.postTop,steel,8);
    // Two directional blades without text (copy illegible in 2019 refs).
    for(const [y,col,stripe] of [[2.58,0xe6e5dc,0x27538e],[2.22,0x1d4e9a,0x1d4e9a]]){
      b.box(.48,y,0,.92,.26,.038,col);
      b.tri([.94,y-.13,.019],[1.14,y,.019],[.94,y+.13,.019],col);
      b.tri([.94,y-.13,-.019],[.94,y+.13,-.019],[1.14,y,-.019],col);
      if(stripe!==col)b.box(.44,y,.021,.76,.055,.006,stripe);
    }
  });
}

function totemSite(b,w){
  const t=totem;
  const y0=w.floor(t.x,t.z,null);
  b.in(t.x,y0,t.z,t.a,()=>{
    const frame=0x333938;
    for(const u of t.posts){
      b.box(u,t.postTop*.5,0,.095,t.postTop,.095,frame);
      b.box(u,.12,0,.19,.24,.19,0x555c5b);
    }
    // Stacked directory panels matching the colour cadence in 2019 frames
    // 951920755603654 and 526490258519966, with zero invented text.
    const bands=[
      [4.38,.44,0x294c7a],
      [3.88,.42,0xcbd0d2],
      [3.40,.42,0x7e8a90],
      [2.92,.42,0xd6d5ce],
      [2.44,.42,0x8d4c3b],
      [1.96,.42,0xc8c7c0],
    ];
    for(const [cy,h,col] of bands){
      b.box(0,cy,0,t.width-.06,h,.065,frame);
      for(const s of [-1,1])b.box(0,cy,s*.036,t.width-.14,h-.06,.008,col);
    }
  });
}

function islandPinesSite(b,w){
  const bark=0x614937;
  const greens=[0x354d2b,0x3f5b31,0x2c4223,0x496637];
  for(const p of islandPines){
    const y0=w.floor(p.x,p.z,null);
    const r=rng(p.seed);
    b.in(p.x,y0,p.z,0,()=>{
      // High bare trunk matching the maritime pines seen in 2019 frames.
      const leanX=(r()-.5)*.28,leanZ=(r()-.5)*.28;
      b.cyl(leanX*.3,p.h*.43,leanZ*.3,p.r*.62,p.r,p.h*.88,bark,8);
      // Exposed upper limb forks.
      for(let i=0;i<3;i++){
        const ang=i*TAU/3+r()*.7;
        const bx=Math.cos(ang)*p.crown*.48,bz=Math.sin(ang)*p.crown*.48;
        b.beam([leanX*.5,p.h*.72,leanZ*.5],[bx,p.h*.86,bz],.09,.07,bark);
      }
      // Layered umbrella-style needle crown.
      const first=b.tex.length;
      clump(b,0,p.h*.90,0,p.crown*.92,2.15,p.crown*.86,greens[0],p.seed,7,4);
      for(let i=0;i<4;i++){
        const ang=i*TAU/4+r()*.8;
        const ox=Math.cos(ang)*p.crown*.42,oz=Math.sin(ang)*p.crown*.42;
        clump(b,ox,p.h*.85+(r()-.5)*.6,oz,p.crown*.58,1.55,p.crown*.54,
          greens[(i+1)%greens.length],p.seed+i*13,6,3);
        sprays(b,ox,p.h*.88,oz,p.crown*.62,1.6,p.crown*.6,greens[3],p.seed+i*19,8);
      }
      b.cutaway(first);
    });
  }
}

function twinPolesSite(b,w){
  const conc=0xb8b5aa,dark=0x585c5d,steel=0x767c7c;
  for(const p of twinPoles){
    const y0=w.floor(p.x,p.z,null);
    b.in(p.x,y0,p.z,p.a,()=>{
      // Tapered concrete column with recessed lightening slots.
      b.cyl(0,p.h*.5,0,.115,.22,p.h,conc,4);
      for(let y=1.8;y<p.h-1.4;y+=1.35){
        b.box(0,y,.145,.075,.36,.02,dark);
        b.box(0,y,-.145,.075,.36,.02,dark);
      }
      // Galvanised crossarm and three ceramic insulators.
      b.box(0,p.h-.65,0,1.62,.10,.12,steel);
      for(const u of [-.66,0,.66]){
        b.cyl(u,p.h-.48,0,.06,.075,.28,0x4d5956,6);
      }
    });
  }
}

function keepRightSignSite(b,w){
  const s=keepRightSign;
  const y0=w.floor(s.x,s.z,null);
  b.in(s.x,y0,s.z,s.a,()=>{
    b.cyl(0,s.postTop*.5,0,.038,.038,s.postTop,0x838887,8);
    const cy=2.12,r=.34;
    const disc=(rad,z,col,back)=>{
      for(let i=0;i<20;i++){
        const a0=i*TAU/20,a1=(i+1)*TAU/20;
        const p0=[Math.cos(a0)*rad,Math.sin(a0)*rad,z];
        const p1=[Math.cos(a1)*rad,Math.sin(a1)*rad,z];
        b.tri([0,0,z],back?p1:p0,back?p0:p1,col);
      }
    };
    b.in(0,cy,.042,0,()=>{
      disc(r+.015,-.006,0x838887,true);
      disc(r+.01,.002,0xf4f2eb,false);
      disc(r-.026,.006,0x1d4e9a,false);
      // White mandatory arrow pointing down-right.
      b.beam([-.14,.14,.014],[.11,-.11,.014],.07,.014,0xf4f2eb);
      b.tri([.18,-.18,.016],[.02,-.17,.016],[.17,-.02,.016],0xf4f2eb);
    });
  });
}

function stopSignSite(b,w){
  const s=stopSign;
  const y0=w.floor(s.x,s.z,null);
  b.in(s.x,y0,s.z,s.a,()=>{
    b.cyl(0,s.postTop*.5,0,.038,.038,s.postTop,0x838887,8);
    const cy=2.14,r=.35;
    const oct=(rad,z,col)=>{
      for(let i=0;i<8;i++){
        const a0=(i+.5)*TAU/8,a1=(i+1.5)*TAU/8;
        b.tri([0,0,z],[Math.cos(a0)*rad,Math.sin(a0)*rad,z],
          [Math.cos(a1)*rad,Math.sin(a1)*rad,z],col);
      }
    };
    b.box(0,cy,.032,.52,.52,.04,0x838887);
    oct(r,.056,0xf4f2eb);
    oct(r-.03,.060,0xb63128);
    words(b,0,cy,.068,.46,.16,'STOP',0xf6f3eb,regular,1.25);
  });
}

export function road(r){
  if(!slipIds.has(r.index))return;
  r.laneMarkings=slipMarkings;
}

export function setup(w,sites){
  if(w.parqueSetup)return;
  w.parqueSetup=true;
  for(const r of w.roads){
    if(slipIds.has(r.index))r.laneMarkings=slipMarkings;
  }
  sites.push({x:gantryBack.x,z:gantryBack.z,r:56,fn:gantryBackSite});
  sites.push({x:fingerpost.x,z:fingerpost.z,r:48,fn:fingerpostSite});
  sites.push({x:totem.x,z:totem.z,r:62,fn:totemSite});
  sites.push({x:-2359,z:4617,r:68,fn:islandPinesSite});
  sites.push({x:-2362,z:4630,r:68,fn:twinPolesSite});
  sites.push({x:keepRightSign.x,z:keepRightSign.z,r:46,fn:keepRightSignSite});
  sites.push({x:stopSign.x,z:stopSign.z,r:46,fn:stopSignSite});
}
