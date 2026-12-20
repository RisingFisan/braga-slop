import {S} from '../../render/surfaces.js';
import {clump,sprays} from '../../scenery/foliage.js';
import {palmTree} from '../../landmarks/roundabouts.js';
import {regular,words} from '../../render/lettering.js';
import {rng,hash} from '../../core/math.js';
import {parallelLines} from '../../scenery/roadpaint.js';
import {covedeloWalls,bridgePillars,bridgePanels,palms,signs}
  from '../../world/sites/celeiros/covedelo.js';

// Follow the gradient along the masonry face and its coping.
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

// Retaining walls with clipped hedges, white garden railings or chain-link;
// low stone walls with iron railings; rough granite field boundaries.
function drawWall(b,w,p){
  const {length,depth,height,kind,top,side,station}=p;
  const base=w.floor(p.x,p.z,null);
  const seed=hash(Math.round(station*10),side+5);
  const roadSide=side>0?-1:1;
  b.in(p.x,base,p.z,p.angle,()=>{
    if(kind==='retaining'){
      wallCourse(b,w,length,depth,-.45,height-.12,0x7d796f,S.granite,1.45);
      wallCourse(b,w,length,depth+.07,height-.14,height,0x9a9487,S.stone,2.1);
      if(top==='hedge'){
        const first=b.tex.length;
        for(let u=-length/2+.45;u<length/2;u+=1.12){
          const r=rng(seed+Math.round(u*37));
          clump(b,u,height+.44+r()*.12,r()*.09-.04,.92+r()*.16,.7+r()*.16,.58+r()*.14,
            [0x41572e,0x496134,0x3c522b][Math.floor(r()*3)],seed+Math.round(u*11),5,3);
        }
        b.cutaway(first);
      }else if(top==='whiteRail'){
        const paint=0xdedcd2;
        b.box(0,height+.055,0,length+.03,.11,depth+.13,0x9d978c,S.stone);
        b.beam([-length/2,height+.95,0],[length/2,height+.95,0],.055,.062,paint);
        b.beam([-length/2,height+.22,0],[length/2,height+.22,0],.045,.05,paint);
        const bars=Math.max(2,Math.round(length/.36));
        for(let i=0;i<=bars;i++){
          const u=-length/2+i*(length/bars);
          b.box(u,height+.585,0,.022,.73,.022,paint);
          if(i%3===1)b.ell(u,height+.77,0,.07,.095,.02,paint,10,3);
        }
      }else if(top==='chainlink'){
        const steel=0x788180;
        b.beam([-length/2,height+1.06,0],[length/2,height+1.06,0],.042,.05,steel);
        b.beam([-length/2,height+.54,0],[length/2,height+.54,0],.026,.03,steel);
        const n=Math.max(1,Math.round(length/1.75));
        for(let i=0;i<=n;i++){
          const u=-length/2+i*(length/n);
          b.box(u,height+.54,0,.048,1.09,.048,steel);
        }
        const first=b.tex.length;
        for(const t of [.2,.72]){
          const u=(t-.5)*length,r=rng(seed+Math.round(t*100));
          clump(b,u,height+.78+r()*.14,.02,.52+r()*.16,.62,.16,0x47602f,
            seed+Math.round(t*17),5,3);
          if(r()>.45)sprays(b,u,height+.84,.02,.55,.6,.2,0x56713a,seed+Math.round(t*29),4);
        }
        b.cutaway(first);
      }
    }else if(kind==='lowstone'){
      wallCourse(b,w,length,depth,-.4,height-.1,0x8f897d,S.stone,1.3);
      wallCourse(b,w,length,depth+.06,height-.12,height,0xa29c90,S.stone,2);
      if(top==='iron'){
        const iron=0x2d3434;
        b.beam([-length/2,height+.63,0],[length/2,height+.63,0],.036,.04,iron);
        b.beam([-length/2,height+.29,0],[length/2,height+.29,0],.03,.034,iron);
        const bars=Math.max(2,Math.round(length/.33));
        for(let i=0;i<=bars;i++){
          const u=-length/2+i*(length/bars);
          b.box(u,height+.43,0,.019,.53,.019,iron);
          if(i%4===0)b.tri([u-.032,height+.7,0],[u+.032,height+.7,0],[u,height+.77,0],iron);
        }
        const posts=Math.max(1,Math.round(length/1.9));
        for(let i=0;i<=posts;i++){
          const u=-length/2+i*(length/posts);
          b.box(u,height+.35,0,.062,.79,.062,iron);
        }
        if(seed%3===0){
          const first=b.tex.length,r=rng(seed);
          const u0=(r()-.5)*length*.6,z=roadSide*(depth/2+.08);
          for(let k=0;k<3;k++){
            const q=rng(seed+k*7);
            clump(b,u0+k*.24-.24,height+.14+q()*.42,z,.32+q()*.18,.34,.23,
              0x4a6234,seed+k,5,3);
            clump(b,u0+k*.27-.26,height+.42+q()*.32,z+.02,.15,.12,.12,
              k%2?0xc23d5e:0xd3486a,seed+k+11,5,2);
          }
          b.cutaway(first);
        }
      }
    }else if(kind==='rubble'){
      wallCourse(b,w,length,depth,-.35,height-.08,0x777267,S.granite,.92);
      const r=rng(seed);
      for(let u=-length/2+.3;u<length/2;u+=.56){
        const s=.25+r()*.24;
        b.ell(u,height-.02+r()*.1,(r()-.5)*depth*.5,s*1.45,s*.62,s*.95,
          [0x888378,0x7b766c,0x918c80][Math.floor(r()*3)],7,4);
      }
    }else{
      wallCourse(b,w,length,depth,-.4,height-.08,0x8e8a80,S.stone,1.35);
      wallCourse(b,w,length,depth+.06,height-.1,height,0xa19c91,S.granite,2.2);
    }
  });
}

function routeHeight(w,x,z){
  const route=w.infra?.routes?.find(r=>r.road?.index===3965);
  if(!route)return w.height(x,z)+.04;
  let best=Infinity,h=w.height(x,z)+.04;
  for(const s of route.segments){
    const {a,b,len}=s;
    const t=Math.max(0,Math.min(1,((x-a.x)*(b.x-a.x)+(z-a.z)*(b.z-a.z))/(len*len||1)));
    const qx=a.x+(b.x-a.x)*t,qz=a.z+(b.z-a.z)*t,d=(x-qx)*(x-qx)+(z-qz)*(z-qz);
    if(d<best){best=d;h=a.h+(b.h-a.h)*t;}
  }
  return h;
}

// Bridge 3965. The 2016 frames show X-braced steel parapet panels between
// heavy concrete end posts; the deck carries the stream under it.
function drawBridge(b,w){
  const steel=0x8c9798;
  for(const p of bridgePanels){
    const [ax,az]=p.a,[bx,bz]=p.b;
    const ya=routeHeight(w,ax,az),yb=routeHeight(w,bx,bz);
    b.beam([ax,ya+.46,az],[bx,yb+1.04,bz],.046,.038,steel);
    b.beam([ax,ya+1.04,az],[bx,yb+.46,bz],.046,.038,steel);
  }
  for(const p of bridgePillars){
    const y=Math.min(w.floor(p.x,p.z,null),routeHeight(w,p.x,p.z))-.06;
    b.in(p.x,y,p.z,p.angle,()=>{
      b.box(0,p.height*.5,0,p.size,p.height,p.size,0x8e8a7f,S.granite,2.2);
      b.box(0,p.height+.045,0,p.size+.11,.11,p.size+.11,0xa19d91,S.stone,2);
      b.box(0,p.height-.35,0,p.size+.05,.08,p.size+.05,0x858176,S.stone,1.6);
    });
  }
}

function drawA11(b,w){
  const s=signs.a11;
  const y=w.paving.typeAt(s.x,s.z)<0?w.height(s.x,s.z):w.floor(s.x,s.z,null);
  b.in(s.x,y,s.z,s.angle+Math.PI/2,()=>{
    b.cyl(0,1.43,0,.036,.045,2.86,0x7b8383,7);
    const start=b.tex.length;
    b.in(0,2.13,.04,0,()=>{
      b.poly([[-.62,-.24],[.28,-.24],[.68,0],[.28,.24],[-.62,.24]],.02,.03,0xf2f0e8);
      b.poly([[-.585,-.205],[.262,-.205],[.615,0],[.262,.205],[-.585,.205]],.045,.028,0x18539a);
      // Motorway pictogram and the clearly legible A11 route number.
      b.panel(-.41,0,.064,.255,.25,0xf4f2ea);
      b.panel(-.41,0,.07,.205,.205,0x18539a);
      for(const x of [-.475,-.345])b.panel(x,0,.076,.024,.19,0xf4f2ea);
      b.panel(-.41,.075,.078,.16,.028,0xf4f2ea);
      b.panel(-.41,-.075,.078,.16,.028,0xf4f2ea);
      words(b,-.05,0,.064,.35,.19,'A11',0xf6f4ec,regular,1.22);
      b.poly([[.225,.09],[.39,0],[.225,-.09],[.225,-.044],[.325,0],[.225,.044]],.065,.012,0xf4f2ea);
      // Two lower direction plates: visible colours and emblems, no small print.
      b.poly([[-.37,-.79],[.41,-.79],[.57,-.66],[.41,-.53],[-.37,-.53],[-.49,-.66]],.02,.03,0xf0eee6);
      b.poly([[-.345,-.765],[.395,-.765],[.525,-.66],[.395,-.555],[-.345,-.555],[-.455,-.66]],.045,.028,0xb64a45);
      b.panel(-.29,-.66,.066,.09,.09,0xf2e8dc);
      b.poly([[-.35,-1.05],[.42,-1.05],[.42,-.85],[-.35,-.85],[-.49,-.95]],.02,.03,0xf0eee6);
      b.poly([[-.325,-1.025],[.395,-1.025],[.395,-.875],[-.325,-.875],[-.45,-.95]],.045,.028,0xf4f2ec);
      b.panel(-.29,-.95,.066,.075,.075,0xb64a45);
    });
    // Convex junction mirror mounted above the A11 plate (2016 frame 934868337326562).
    b.in(-.04,2.66,.06,.35,()=>{
      b.ell(0,0,-.02,.27,.27,.07,0xb8b6ad,12,4);
      b.ell(0,0,.02,.23,.23,.035,0xbfc9cc,12,3);
    });
    b.cutaway(start);
  });
}

// Municipal sponsor pylon at the Avenida 17 de Dezembro corner. Small print
// is not legible in the 2016 frame, so the board carries only colour blocks.
function drawPylon(b,w){
  const s=signs.pylon;
  const y=w.floor(s.x,s.z,null);
  b.in(s.x,y,s.z,s.angle+Math.PI/2,()=>{
    for(const x of [-.42,.42])b.box(x,1.86,0,.075,3.72,.09,0x4b5352);
    b.box(0,2.16,.02,1.08,2.72,.13,0xe7e4da);
    b.box(0,3.3,.095,1.08,.5,.025,0xf1efe7);
    b.panel(0,3.37,.115,.86,.075,0x1d4f86);
    b.panel(0,3.23,.115,.86,.05,0x3a4348);
    const bands=[[2.82,0x4b8fae,.72],[2.62,0xd7d6d2,.74],[2.42,0x8c9d7a,.7],
      [2.22,0xd4c5cc,.72],[2.02,0x2f6b55,.76],[1.82,0xd9d5cb,.72],
      [1.62,0xdba697,.6],[1.42,0xe9e7df,.74],[1.22,0xd9d5cb,.7],[1.02,0xd6b2b3,.66]];
    for(const [y0,c,width] of bands)b.panel(0,y0,.115,width,.105,c);
  });
}

function drawZone30(b,w){
  const s=signs.zone30;
  const y=w.paving.typeAt(s.x,s.z)<0?w.height(s.x,s.z):w.floor(s.x,s.z,null);
  b.in(s.x,y,s.z,s.angle+Math.PI/2,()=>{
    b.cyl(0,1.24,0,.032,.04,2.48,0x7a8281,7);
    b.box(0,2.22,.028,.52,.52,.035,0xf0eee6);
    b.panel(0,2.22,.048,.47,.47,0x1b5a9c);
    words(b,-.02,2.22,.054,.32,.2,'30',0xf5f3ea,regular,1.2);
    b.beam([-.23,1.99,.064],[.23,2.45,.064],.055,.014,0xc43d3d);
  });
}

function drawPalm(b,w,p){
  palmTree(b,w,p.x,p.z,p.height,p.seed,p.lean,p.roll,true);
}

function wallSite(from,to){
  return (b,w)=>{
    for(const p of covedeloWalls)if(p.station>=from&&p.station<to)drawWall(b,w,p);
    for(const p of palms)if(p.s>=from&&p.s<to)drawPalm(b,w,p);
    if(signs.zone30.s>=from&&signs.zone30.s<to)drawZone30(b,w);
  };
}

function bridgeSite(b,w){
  drawBridge(b,w);
  drawA11(b,w);
  drawPylon(b,w);
}

const centreOnly=[13500,3966,15806,3965,16548,5337,5441,1052];
export function setup(w,sites){
  for(const id of centreOnly){
    const road=w.roads[id];
    if(!road)continue;
    road.laneMarkings=tile=>{
      parallelLines(tile,road,[[0,.139,2.982,4.495,0xd9d4c7]]);
    };
  }
  if(sites.some(s=>s.covedelo))return;
  sites.push({covedelo:true,x:-2494,z:3956,r:142,fn:bridgeSite});
  sites.push({x:-2585,z:3870,r:140,fn:wallSite(444,560)});
  sites.push({x:-2645,z:3805,r:140,fn:wallSite(560,660)});
  sites.push({x:-2730,z:3735,r:140,fn:wallSite(725,820)});
  sites.push({x:-2840,z:3670,r:140,fn:wallSite(820,930)});
}
