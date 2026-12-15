import {S} from '../render/surfaces.js';
import {tint} from '../render/geometry.js';
import {TAU,frame,mix} from '../core/math.js';
import {tree,planter,bench,bollard} from '../scenery/props.js';
import {stone,white,slate,both,plaque} from '../scenery/architecture.js';
import {building,curtain,letters,slidingDoors,roofServices,streetLight,railing,glass,metal,black,concrete} from '../scenery/modernkit.js';
import {jet} from './squares.js';

// Campus de Gualtar. Footprints and ground levels from OSM; building names,
// storey counts and pitch/road alignment from the official UMinho campus
// plan (campi.uminho.pt) and DGT Ortofotos 2025, facades from street imagery.
// Stylised reconstruction for play, not for navigation or survey.
const red=0xce1e2f,wood=0x9b4332,granite=0x9b9284,lightStone=0xcdc6b8;
const whiteRender=0xe9e5da,bandGrey=0x8f8b82,redBrown=0x8a3325;

// Hand-modelled heights are the collider heights too, so climbing and
// vehicles meet the walls that are drawn. Suppressed footprints are OSM
// site outlines or fragments already covered by a neighbouring part.
function claimHeight(w,id,height){
  const records=typeof id==='number'?w.allBuildings.filter(h=>h.id===id):[id];
  for(const h of records){
    if(!h)continue;
    h.special=true;h.height=height;
    const sections=new Set([h.rings,...(h.parts||[])]);
    const hw=Math.max(h.maxX-h.x,h.x-h.minX)+1,hd=Math.max(h.maxZ-h.z,h.z-h.minZ)+1;
    for(const c of w.colliders.query(h.x,h.z,hw,hd))if(sections.has(c.rings))c.height=height;
  }
}
function suppress(w,id){
  const records=typeof id==='number'?w.allBuildings.filter(h=>h.id===id):[id];
  for(const h of records){
    if(!h)continue;
    h.special=true;
    const sections=new Set([h.rings,...(h.parts||[])]);
    const hw=Math.max(h.maxX-h.x,h.x-h.minX)+1,hd=Math.max(h.maxZ-h.z,h.z-h.minZ)+1;
    for(const c of w.colliders.query(h.x,h.z,hw,hd))if(sections.has(c.rings))c.active=false;
  }
}
const installed=new WeakSet();
const ringAngle=h=>{const r=h.rings[0];return Math.atan2(r[3]-r[1],r[2]-r[0]);};

function windows(b,w,h,top,n,c,accent,shade=0x3a576d){
  if(w<1.78||top-h<1.2)return;
  const count=Math.ceil(w/2.046);
  const d=w/count,f=(top-h)/n;
  for(let j=0;j<n;j++){
    const y=h+(j+.531)*f,height=f*.584;
    b.panel(0,y,.048,w-.204,height+.113,0x2d3034);
    for(let k=0;k<count;k++){
      const x=(k+.5)*d-w*.5;
      b.panel(x,y,.067,d-.139,height,tint(shade,(j*17+k)%5?.937:1.074),S.glass);
      if(d>1.17)b.panel(x,y,.098,.039,height,metal);
    }
    b.box(0,h+j*f+.634,.142,w+.11,.235,.384,c);
    b.box(0,h+(j+1)*f-.237,.175,w+.082,.556,.416,accent);
    if(w>6)for(let k=0;k<=count;k+=3)b.box(d*k-w*.5,y,.123,.19,f-.304,.297,c);
  }
}

// Pick the outer wall segment that best carries a surveyed entrance point,
// then draw doors and (optionally) the building name plate on that segment
// only. Local +Z of the facade frame points outdoors.
function selectEntrance(block,tx,tz,doorW,signW=0){
  const ring=block.rings[0];
  let det=0;
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)det+=ring[j]*ring[i+1]-ring[i]*ring[j+1];
  const flip=det>0;
  let best=null;
  for(let i=0;i<ring.length;i+=2){
    const j=(i+2)%ring.length,x=ring[i],z=ring[i+1],u=ring[j],v=ring[j+1];
    const width=Math.hypot(u-x,v-z);
    if(width<doorW*.7)continue;
    const a=Math.atan2(v-z,u-x)+(flip?Math.PI:0);
    const cx=(x+u)*.5,cz=(z+v)*.5,mx=tx-cx,mz=tz-cz,ml=Math.hypot(mx,mz)||1;
    const outX=-Math.sin(a),outZ=Math.cos(a),dot=(outX*mx+outZ*mz)/ml;
    if(dot<.2)continue;
    const along=mx*Math.cos(a)+mz*Math.sin(a),off=mx*outX+mz*outZ;
    if(off<-2||off>30)continue;
    const score=dot*10-Math.abs(off)*.15-ml*.15-(width<doorW+.6?3:0)-(signW&&width<signW+.4?1.5:0);
    if(!best||score>best.score)best={seg:i/2,along,width,score};
  }
  if(best)best.u=best.width>doorW+.4?Math.max(-best.width/2+doorW/2+.2,Math.min(best.width/2-doorW/2-.2,best.along)):0;
  return best;
}
function drawEntrance(b,base,u,sign,doorW,signW,width,H){
  slidingDoors(b,u,base,.14,doorW,2.95,metal);
}

// Pale concrete teaching blocks: horizontal floor bands, recessed windows
// between white fins, and a named entrance on the campus side.
function bandBlock(b,w,id,H,color,accent,{rows=3,shade=0x3a576d,sign=null,tx=null,tz=null,arcade=null,roof=0x9e9891,doorW=4.4,signW=0}={}){
  const block=w.byId.get(id);
  if(!block)return;
  const y=block.ground,trim=tint(color,.82);
  const best=tx!=null?selectEntrance(block,tx,tz,doorW,signW):null;
  building(b,w,id,y,H,color,{tex:S.stone,roof,trim,arcade:arcade||null,face:(width,i,x,z,a,inner)=>{
    if(width<2.2)return;
    const base=arcade&&block.parts?arcade:w.height(x,z)-y;
    windows(b,width,base,H-.55,rows,trim,accent,shade);
    if(best&&!inner&&i===best.seg)drawEntrance(b,w.height(x,z)-y,best.u,sign,doorW,signW,best.width,H);
  }});
}

function campus(b,w){
  const y=w.height(2232,-991);
  b.in(2232.23,y,-991.46,-.04,()=>{
    b.box(0,.098,0,13.963,.262,1.204,0xe0dfd6);
    b.box(0,1.65,0,13.271,2.964,.429,red);
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      b.beam([-4.991+Math.sin(a)*.336,1.687+Math.cos(a)*.336,.261],[-4.991+Math.sin(a)*1.12,1.687+Math.cos(a)*1.12,.261],.189,.093,black);
    }
    letters(b,1.403,2.356,.237,9.863,.919,100);
    letters(b,-1.02,1.587,.233,4.794,.525,102,0xffddb5);
    letters(b,-1.358,.81,.234,4.327,.537,101);
  });
  for(let i=0;i<3;i++){
    let x=2248.6+i*2.92,z=-1002.7-i*.78;
    b.cyl(x,w.height(x,z)+3.6,z,.055,.091,8.09,metal,7);
    b.panel(x+1,w.height(x,z)+6.67,z,2.016,1.353,i===1?0xfffdfb:i===0?red:0xfdfdfd,i===1?S.flag:S.plain);
  }
  for(let v of [-10.138,-8.32,8.33,10.16])bollard(b,2232+v,w.height(2232+v,-988),-988);
  // Portaria Sul: low guardhouse west of the fork, flat canopy over the
  // entry lane and raised barrier arms on both lanes. Frame follows the
  // anonymous footprint orientation so the solids in register match.
  const py=w.height(2219,-1016);
  b.in(2219,py,-1016,-.422,()=>{
    b.box(0,.06,0,15.46,.14,12.232,0xb9b4a8,S.stone,5.032);
    b.box(-2,1.95,0,11,3.9,8,0xe8e4da,S.stucco);
    b.box(-2,2.2,4.06,11,1.5,.12,0x2c3e48,S.glass);
    b.box(3.56,2.2,0,.12,1.5,7.6,0x2c3e48,S.glass);
    b.box(-2,3.98,0,11.6,.3,8.6,0xcac5b8);
    b.box(0,4.1,0,19,.42,12,0xdcd8ce);
    b.box(0,3.72,6.1,19,.55,.18,0xd8d2c2);
    for(let s of both)for(let t of both)b.cyl(s*8.2,2.05,t*4.8,.14,.17,4.1,metal,8);
  });
  for(const [bx,bz,ba] of [[2230.5,-1019.5,-.41],[2256,-990,.68]]){
    b.in(bx,w.height(bx,bz),bz,ba,()=>{
      b.box(0,.55,0,.42,1.1,.42,0xe8e8e8);
      b.box(0,1.16,0,.3,.18,.3,red);
      b.beam([0,1.2,0],[3.4,3.1,0],.09,.16,0xf0f0f0);
      b.beam([1.15,2.22,0],[1.62,2.65,0],.1,.17,red);
      b.beam([2.2,2.9,0],[2.66,3.32,0],.1,.17,red);
    });
  }
  for(let i=0;i<3;i++)streetLight(b,2251+i*3.1,w.height(2251+i*3.1,-1021-i*13),-1021-i*13,-.41,6.284);
}

function academicBlock(b,w,id,levels,design=0){
  const block=w.byId.get(id);
  if(!block)return;
  const y=block.ground;
  const top=levels*3.834+1.195;
  const color=[lightStone,0xe1dfd4,0x9e9488,0xd4cdc1][design],base=block.parts?5.37:0;
  const stripe=[wood,0xb7b9b5,0xa54d34,0x504f52][design];
  building(b,w,id,y,top,color,{tex:S.stone,roof:0x9e9891,trim:tint(color,.8),arcade:base||null,face:(width,i,x,z,a,inner)=>{
    if(width<2.463)return;
    const floor=base||w.height(x,z)-y;
    if(floor>top-3.1)return;
    const rows=Math.max(1,levels-(base?1:0));
    windows(b,width,floor,top-.69,rows,color,stripe);
    if(!inner&&width>28&&design===2){
      for(let j=-1;j<=1;j++){
        const u=j*(width/2-1.719);
        b.box(u,(top+floor)*.5,.268,1.498,top-floor,.923,granite,S.stone);
      }
    }
  }});
}

function library(b,w){
  const ID=464189772,y=w.height(2349,-1113.5);
  academicBlock(b,w,6854887,4,0);
  building(b,w,ID,y,16.498,0x97928a,{arcade:3.734,tex:S.stone,roof:0xaaa39a,trim:0x848682,face:(d,i,x,z,a,inner)=>{
    if(d>2.7&&z>-1109)windows(b,d,3.852,16.479,3,granite,0xb2a693);
  }});
  b.in(2346.9,y,-1113.884,2.9821,()=>{
    curtain(b,0,3.851,.468,39.225,12.226,24,4,0x4a565c,0x6792b0);
    for(let j=0;j<4;j++)b.box(0,4.062+j*3.027,.509,39.363,.144,.247,metal);
    for(let j=0;j<=12;j++)b.box(-19.634+j*3.269,9.509,.541,.102,13.426,.292,0x64757c);
    // Heavy exposed-concrete piers alternate with the glazed reading rooms.
    for(let j of [-19.299,-7.12,4.686,18.749]){
      const weight=j===-7.12?2.74:1.726;
      b.box(j,10.257,.788,weight,14.394,1.432,granite,S.stone,3.722);
      b.box(j,3.056,.26,weight*.762,6.323,1.012,tint(granite,.86),S.stone);
    }
    b.box(-13.363,15.089,.754,10.583,2.372,.863,0xaba498,S.stone);
    b.box(12.63,15.143,.708,10.939,2.603,1.173,0xafa79b,S.stone);
    b.box(0,3.535,.971,40.431,.462,2.617,0xc0b5a8,S.stone);
    for(let i=0;i<19;i++)b.box((i-9)*2.037,3.252,1.232,.778,.078,.147,0xfff4dd,S.lamp);
    for(let u of [-12.792,7.877]){
      b.box(u,2.967,-2.886,6.361,.392,.177,0x41494b);
    }
  });
  // Small circular basin in the garden between buildings 4 and 5.
  b.in(2343.076,w.height(2343,-1125.6),-1125.601,-.156,()=>{
    b.cyl(0,.064,0,4.629,4.635,.318,lightStone,40,S.stone);
    b.cyl(0,.241,0,4.175,4.178,.086,0x43838a,40,S.water);
    b.cyl(0,.433,0,.783,.972,.357,0x908679,16,S.granite);
    b.cyl(0,.941,0,.171,.437,.676,slate,12);
    for(let k=0;k<9;k++)jet(b,0,1.279,0,1.461*Math.sin(k*TAU/9),1.461*Math.cos(k*TAU/9),.586,8);
    for(let s of both){
      bench(b,s*7.153,0,1.626,s*Math.PI/2);
      bench(b,s*7.153,0,-1.626,s*Math.PI/2);
      planter(b,s*9.144,0,4.612,815+s,1.06);
    }
    for(let v of [-7.31,7.31])b.box(0,.182,v,28.087,.519,.384,lightStone,S.stone);
  });
  for(let i=0;i<3;i++){
    const x=2322+i*1.1,z=-1130+i*6.28;
    b.in(x,w.height(x,z),z,.384*i,()=>tree(b,214+i));
  }
  roofServices(b,2353,y+16.512,-1100,-.159,5);
}

function cp2(b,w){
  const id=463825513,block=w.byId.get(id),y=block.ground;
  building(b,w,id,y,11.67,0xdaded9,{trim:0xb8b7ae,tex:S.stone,face:(d,i,x,z)=>{
    const floor=w.height(x,z)-y;
    if(d<3.12)return;
    if(z>-1082){
      b.panel(0,(floor+5.88)*.5,.072,d,5.88-floor,0x595c5d,S.stone);
      b.panel(0,7.381,.074,d-.352,2.134,0x34434f,S.glass);
      const n=Math.max(1,Math.floor(d/2));
      for(let j=0;j<n;j++)b.box(-d/2+j*d/n,7.39,.175,.171,2.182,.216,concrete);
      if(d>5.47)slidingDoors(b,0,floor,.243,4.184,2.767,black);
    }else windows(b,d,floor,11.288,3,concrete,wood);
  }});
  b.in(2276.032,w.height(2276,-1059.5),-1059.51,-.445,()=>{
    b.box(0,4.259,1.286,15.556,.507,4.206,0xe5e4d8);
    for(let k of both)b.cyl(6.519*k,2.071,2.726,.146,.253,4.584,concrete,10);
  });
}

// Complexo Pedagogico I: dark glazed teaching floors between granite fins
// on the south and east, stone bands on the backs.
function cp1(b,w){
  const id=11336308,block=w.byId.get(id),y=block.ground,H=12.9;
  const best=selectEntrance(block,2452,-1116,4.6,12);
  building(b,w,id,y,H,0xcac3b2,{tex:S.stone,roof:0x8f8b84,trim:0xa9a294,face:(d,i,x,z,a,inner)=>{
    if(d<2.4||inner)return;
    const base=w.height(x,z)-y,outX=-Math.sin(a),outZ=Math.cos(a);
    if(outZ>.5||outX>.5){
      const cols=Math.max(2,Math.round(d/2.7));
      curtain(b,0,base+.25,.07,d-.3,H-base-1.5,cols,2,black,0x33444e);
      const n=Math.max(1,Math.round(d/2.7));
      for(let j=0;j<=n;j++)b.box(-d/2+j*d/n,(H+base)/2,.3,.36,H-base-.9,.62,0xb5ad9c,S.stone);
      b.box(0,H-.62,.12,d+.06,.85,.3,0xd8d2c2);
    }else windows(b,d,base,H-.55,2,0xa9a294,bandGrey);
    if(best&&i===best.seg)drawEntrance(b,base,best.u,null,4.6,12,best.width,H);
  }});
  roofServices(b,2442,y+H,-1140,-.2,3);
}

// Restaurante Universitario / Cantina (11): low white block whose south
// front is a round-column colonnade under a deep canopy, glass behind.
function cantina(b,w){
  const id=6694498,block=w.byId.get(id),y=block.ground,H=7.9;
  building(b,w,id,y,H,whiteRender,{tex:S.stucco,roof:0x8f8b84,trim:0xb9b4a8,face:(d,i,x,z,a,inner)=>{
    if(d<2.4)return;
    const base=w.height(x,z)-y,outZ=Math.cos(a);
    if(outZ>.55&&d>6){
      curtain(b,0,base+.15,.1,d-1,3.1,Math.max(3,Math.round(d/3)),1,black,0x39505e);
      const n=Math.max(2,Math.floor(d/4.2));
      for(let j=0;j<=n;j++)b.cyl(-d/2+j*d/n,base+2.18,1.15,.17,.2,4.35,concrete,10);
      b.box(0,base+4.45,1.05,d+.7,.28,2.6,0xdcd6c9);
      b.panel(0,base+6.15,.06,d-1.2,1.5,0x2f3f4a,S.glass);
      for(let j=0;j<n;j++)b.box(-d/2+(j+.5)*d/n,base+6.15,.14,.16,1.5,.3,0xb9b4a8);
      slidingDoors(b,0,base,.16,4.6,3.0,metal);
    }else if(!inner)windows(b,d,base,H-.5,1,0xb9b4a8,bandGrey);
  }});
  b.in(2286,w.height(2286,-1322),-1322,-.1,()=>{
    b.box(0,.55,0,17,.9,.5,granite,S.stone);
    b.box(0,1.05,0,17.2,.16,.68,lightStone);
  });
}

function sas(b,w){
  bandBlock(b,w,53255112,9.6,0xe3ded2,redBrown,{rows:2,sign:null,tx:2176,tz:-1366,doorW:4.2,signW:12.5});
  b.in(2172.8,w.height(2172.8,-1366),-1366,-Math.PI/2,()=>{
    b.box(0,3.3,1.0,6.4,.22,2.4,0xdcd6c9);
    b.box(0,.09,1.5,5.2,.18,2.8,0xb9b4a8,S.stone,3);
    for(let s of both)b.cyl(s*2.9,1.6,2.0,.09,.12,3.2,metal,8);
  });
}

// Escola de Ciencias (06) over a glazed arcade, plus its east lab annexes.
// Escola de Economia (08) shares the concrete-band facade at three levels.
function ecAnnexes(b,w){
  for(const [id,H] of [[55604822,4.4],[463775809,4.4],[463775808,3.4],[463210308,4.6]])
    bandBlock(b,w,id,H,0xdfdacf,bandGrey,{rows:1,roof:0x8f8b84});
}
function ec(b,w){
  const id=11336262,block=w.byId.get(id),y=block.ground,H=16.5;
  const best=selectEntrance(block,2382,-1178,5,11);
  building(b,w,id,y,H,0xdcd6c8,{tex:S.stone,roof:0x9e9891,trim:bandGrey,arcade:4.3,face:(d,i,x,z,a,inner)=>{
    if(d<2.2)return;
    const base=block.parts&&!inner?4.3:w.height(x,z)-y;
    windows(b,d,inner?base:Math.max(base,w.height(x,z)-y),H-.55,inner?3:3,bandGrey,redBrown,0x3d4c5c);
    if(best&&!inner&&i===best.seg)drawEntrance(b,w.height(x,z)-y,best.u,null,5,11,best.width,H);
  }});
  roofServices(b,2408,y+H,-1252,-.3,4);
  ecAnnexes(b,w);
}
function eeg(b,w){
  bandBlock(b,w,451802765,12.7,0xd8d2c4,redBrown,{rows:3,shade:0x3d4c5c,sign:null,tx:2234,tz:-1224,doorW:4.6,signW:11.5});
  const block=w.byId.get(451802765);
  roofServices(b,2220,block.ground+12.7,-1274,.4,3);
}

// Escola de Letras, Artes e Ciencias Humanas (05): three levels under the
// glass pyramid skylights that read across its roof in the aerial survey.
function ilch(b,w){
  const id=463605176,block=w.byId.get(id),y=block.ground,H=11.6;
  const best=selectEntrance(block,2338,-1155,4.6,17);
  building(b,w,id,y,H,0xe2ddd0,{tex:S.stone,roof:0xa39d90,trim:bandGrey,face:(d,i,x,z,a,inner)=>{
    if(d<2.2||inner)return;
    const base=w.height(x,z)-y;
    windows(b,d,base,H-.55,3,bandGrey,0x8f8b84);
    if(best&&i===best.seg)drawEntrance(b,base,best.u,null,4.6,17,best.width,H);
  }});
  b.in(block.x,y+H,block.z,-.18,()=>{
    for(const u of [-12.6,-4.2,4.2,12.6])for(const v of [-7.5,-2.5,2.5,7.5]){
      b.box(u,.2,v,5.2,.4,5.2,0xb9b4a8,S.stone);
      b.cyl(u,1.15,v,.1,2.6,1.5,0x4d5f6a,4,S.glass,Math.PI/4);
    }
  });
  roofServices(b,2326,y+H,-1166,.3,2);
}

function west(b,w){
  bandBlock(b,w,447935420,13.1,0xe6e0d2,redBrown,{rows:3,sign:null,tx:2084,tz:-1213,doorW:4.4,signW:10});
  bandBlock(b,w,447937171,13.1,0xded9cc,bandGrey,{rows:3,arcade:4.7,sign:null,tx:2096,tz:-1171});
  bandBlock(b,w,447937172,13.2,0xe9e5da,bandGrey,{rows:2,arcade:4.7,sign:null,tx:2107,tz:-1131,signW:12.5});
  bandBlock(b,w,6651307,13.4,0xd9d2c2,wood,{rows:2,arcade:4.7,sign:null,tx:2121,tz:-1086,signW:11});
  bandBlock(b,w,6651308,13.8,0xe3ded2,bandGrey,{rows:2,arcade:4.7,sign:null,tx:2134,tz:-1044,signW:11});
  // Small cafe pavilion on the south edge of the Engenharia block.
  const cafe=w.byId.get(55604458);
  if(cafe){
    const y=cafe.ground;
    building(b,w,cafe,y,6.3,0xe8e4da,{trim:0xb9b4a8,roof:0xd8d4ca,face:(d,i,x,z,a,inner)=>{
      if(d<2||inner)return;
      const base=w.height(x,z)-y;
      curtain(b,0,base+.3,.06,d-.3,4.9,Math.max(2,Math.round(d/2.4)),2,black,0x39505e);
      b.box(0,5.7,.3,d+.5,.22,1.1,0xdcd6c9);
    }});
  }
  // Canted stone and bronze sculpture in the education forecourt.
  b.in(2141.55,w.height(2141.55,-1064.2),-1064.2,-1.843,()=>{
    b.box(0,.141,0,4.134,.344,3.094,granite,S.stone);
    b.poly([[-1.85,.211],[.65,.211],[2.671,8.48],[.348,8.48]],0,1.291,0xaaa18f,S.granite);
    b.beam([.492,8.013,.544],[1.271,8.69,1.139],.367,.416,0x436456);
    b.beam([1.267,8.658,1.137],[.563,7.931,1.576],.318,.302,0x456456);
    b.ell(.476,7.861,1.642,.189,.244,.193,0x3f584d,8,6);
  });
  plaque(b,2092.7,w.height(2092.7,-1166.3),-1166.3,-1.863,90,3.77);
}

// Instituto para a Bio-Sustentabilidade (18): low diamond-plan institute
// with slit windows and a pyramid skylight, apart from the west strip.
function i3bs(b,w){
  const id=448580564,block=w.byId.get(id),y=block.ground,H=17.4;
  const best=selectEntrance(block,2079,-1267,3.8,11);
  building(b,w,id,y,H,0xece8de,{tex:S.stucco,roof:0xd8d4ca,trim:0xb9b4a8,face:(d,i,x,z,a,inner)=>{
    if(d<2||inner)return;
    const base=w.height(x,z)-y;
    for(const fy of [3.0,5.8,8.6,11.4,14.2]){
      if(fy<H-1)b.panel(0,fy,.05,d-.5,1.3,0x33444e,S.glass);
      b.box(0,fy+1.05,.07,d+.03,.16,.2,0xcac5b8);
    }
    b.panel(0,base+1.55,.05,d-.7,1.7,0x33444e,S.glass);
    const n=Math.max(1,Math.round(d/2.2));
    for(let j=0;j<n;j++)b.box((j+.5)*d/n-d/2,(H+base)/2,.1,.1,H-base-1.2,.16,0xd8d4ca);
    if(best&&i===best.seg)drawEntrance(b,base,best.u,null,3.8,11,best.width,H);
  }});
  b.in(block.x,y+H,block.z,0,()=>{
    b.cyl(0,1.9,0,.12,13.8,3.8,0xb9b2a2,4,S.stone,0);
  });
}

function medicine(b,w){
  bandBlock(b,w,1376419126,13,0xd1d2c8,bandGrey,{rows:3});
  const y=w.height(1916.5,-1538),h=19.32;
  building(b,w,11336430,y,h,0xd1d2c8,{tex:S.stone,face:(d,i,x,z,a,inner)=>{
    if(d<5)return;
    const floor=w.height(x,z)-y;
    if(floor>h-3)return;
    const n=Math.max(2,Math.round(d/3.168));
    for(let j=0;j<4;j++){
      const v=floor+(h-floor)*(.571+j)/4;
      b.panel(0,v,.067,d-.395,(h-floor)*.157,0x293d45,S.glass);
      b.box(0,v-(h-floor)*.083,.169,d+.048,.119,.486,metal);
      if(!inner)for(let k=0;k<n;k++){
        const u=(k+.5)*d/n-d/2;
        b.box(u,v,.191,.207,(h-floor)*.157,.316,0xbdb9ad);
      }
    }
  }});
  b.in(1916.5,y,-1538,1.3,()=>{
    b.box(0,5.232,1.896,21.851,.62,5.628,lightStone,S.stone);
    curtain(b,0,-1,.492,17.093,6.077,11,2,black);
    slidingDoors(b,0,.036,.659,5.715,3.54,metal);
    b.box(0,6.741,.601,19.656,2.569,.835,0xe5e2dc);
    for(let s of both)b.box(s*9.983,2.016,4.274,.362,6.371,.46,lightStone);
  });
  const a=-.269;
  b.in(1986.56,y,-1467.07,a,()=>{
    b.box(0,11.67,.33,33.639,14.14,1.329,0xeeece4,S.stone);
  });
}

// Terrain-following ground panels (pitch, terrace, substation pad).
function groundGrid(b,w,cx,cz,a,L,B,lift,color,step=4,tex=0){
  const at=frame(cx,cz,a),f=(u,v,r=0)=>[u,w.height(...at(u,v))+r,v];
  b.in(cx,0,cz,a,()=>{
    const nx=Math.max(1,Math.ceil(L/step)),nz=Math.max(1,Math.ceil(B/step));
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const u=-L/2+i*L/nx,v=-B/2+j*B/nz,U=u+L/nx,V=v+B/nz;
      const c=typeof color==='function'?color(i,j):color;
      b.face(f(u,v,lift),f(u,V,lift),f(U,V,lift),f(U,v,lift),c,tex,tex?[u/4,v/4,u/4,V/4,U/4,V/4,U/4,v/4]:undefined);
    }
  });
  return f;
}
function goal(b,f,u,v,dir){
  for(let s of both){
    b.box(...f(u,v+s*3.66,1.22),.16,2.44,.16,0xf2f2ee);
    b.beam(f(u,v+s*3.66,2.44),f(u+dir*1.5,v+s*3.66,.25),.1,.12,0xf2f2ee);
    b.box(...f(u+dir*1.5,v+s*3.66,.18),.12,.36,.12,0xf2f2ee);
  }
  b.box(...f(u,v,2.44),.16,.16,7.48,0xf2f2ee);
  b.beam(f(u,v-3.66,.3),f(u+dir*1.5,v-3.66,.12),.06,.08,0xd8d8d2);
  b.beam(f(u,v+3.66,.3),f(u+dir*1.5,v+3.66,.12),.06,.08,0xd8d8d2);
}

function pitch(b,w){
  const cx=2516,cz=-1277,a=-.13,L=76,B=23;
  groundGrid(b,w,cx,cz,a,L+6,B+6,.05,0xcac5b8,5,S.stone);
  const f=groundGrid(b,w,cx,cz,a,L,B,.09,(i,j)=>(i+j)%2?0x3e7a44:0x478550,4.4,S.grass);
  b.in(cx,0,cz,a,()=>{
    const line=(pts,width=.13)=>{
      for(let i=1;i<pts.length;i++){
        const [u,v]=pts[i-1],[U,V]=pts[i],l=Math.hypot(U-u,V-v),n=Math.max(1,Math.ceil(l/3));
        for(let k=0;k<n;k++){
          const x=mix(u,U,k/n),z=mix(v,V,k/n),X=mix(u,U,(k+1)/n),Z=mix(v,V,(k+1)/n);
          const dx=X-x,dz=Z-z,px=-dz*width/(2*l),pz=dx*width/(2*l);
          b.face(f(x-px,z-pz,.135),f(X-px,Z-pz,.135),f(X+px,Z+pz,.135),f(x+px,z+pz,.135),0xf4f4ee);
        }
      }
    };
    const u=L/2-1.5,v=B/2-1.5;
    line([[-u,-v],[u,-v],[u,v],[-u,v],[-u,-v]]);
    line([[0,-v],[0,v]]);
    const circ=[];for(let i=0;i<=20;i++){const t=i/20*TAU;circ.push([6*Math.cos(t),6*Math.sin(t)]);}
    line(circ);
    goal(b,f,-u,0,-1);goal(b,f,u,0,1);
    // Stepped concrete terrace on the south touchline.
    for(let s=0;s<3;s++){
      for(let i=0;i<9;i++){
        const uu=-20+i*5,vv=B/2+2.2+s*.85;
        const p=f(uu,vv,0);
        b.box(uu,p[1]+(s+1)*.19,vv,4.9,(s+1)*.38,.9,0xc0beba,S.stone);
        b.box(uu,p[1]+(s+1)*.38+.03,vv,4.95,.07,.95,0xe4e1d8);
      }
    }
  });
  // Beach-volleyball court east of the soccer pitch (OSM 463782602).
  groundGrid(b,w,2560,-1283,a,16.3,22.8,.06,0xe5cc9d,3,S.earth);
  b.in(2560,0,-1283,a,()=>{
    const at=frame(2560,-1283,a),ff=(u,v,r=0)=>[u,w.height(...at(u,v))+r,v];
    const stripe2=(u,v,U,V,width=.12)=>{
      const l=Math.hypot(U-u,V-v),px=-(V-v)*width/(2*l),pz=(U-u)*width/(2*l);
      b.face(ff(u-px,v-pz,.14),ff(U-px,V-pz,.14),ff(U+px,V+pz,.14),ff(u+px,v+pz,.14),0xf4f4ee);
    };
    stripe2(-4,-8,4,-8);stripe2(4,-8,4,8);stripe2(4,8,-4,8);stripe2(-4,8,-4,-8);stripe2(-4,0,4,0);
    for(let s of both)b.cyl(s*4.6,w.height(...at(s*4.6,0))+1.35,0,.05,.07,2.7,0x8a9296,8);
    const ny=w.height(2560,-1283);
    b.box(0,ny+1.85,0,9.2,1.0,.05,0x9aa4a8,S.blind);
    b.box(0,ny+2.38,0,9.2,.09,.08,0xf4f4ee);
  });
}

function pylon(b,w,x,z){
  b.in(x,w.height(x,z),z,.2,()=>{
    const leg=(s,t,y1,y2,r1,r2)=>b.beam([s*r1,y1,t*r1],[s*r2,y2,t*r2],.22,.22,0x6a7076);
    for(let s of both)for(let t of both){
      leg(s,t,0,13,3.4,2.0);leg(s,t,13,26,2.0,1.1);leg(s,t,26,31,1.1,.7);
    }
    for(const [y0,y1,r0,r1] of [[2,12,3.13,2.14],[12,22,2.14,1.38]]){
      for(let t of both){
        b.beam([-r0,y0,t*r0],[r1,y1,t*r1],.1,.1,0x6a7076);
        b.beam([r0,y0,t*r0],[-r1,y1,t*r1],.1,.1,0x6a7076);
      }
    }
    for(const y of [6,13,20,26]){
      const r=y<13?mix(3.4,2.0,y/13):mix(2.0,1.1,(y-13)/13);
      b.beam([-r,y,-r],[r,y,-r],.09,.09,0x6a7076);b.beam([-r,y,r],[r,y,r],.09,.09,0x6a7076);
      b.beam([-r,y,-r],[-r,y,r],.09,.09,0x6a7076);b.beam([r,y,-r],[r,y,r],.09,.09,0x6a7076);
    }
    for(const [y,len] of [[24.5,15],[28,18],[31.2,12]]){
      b.box(0,y,0,len,.5,.55,0x767c82);
      b.beam([-len/2,y,0],[-1.1,y-2.4,0],.09,.09,0x6a7076);
      b.beam([len/2,y,0],[1.1,y-2.4,0],.09,.09,0x6a7076);
      for(let s of both)b.box(s*(len/2-.4),y-.55,0,.22,.7,.22,0x6a7076);
    }
    b.box(0,33.2,0,.55,4.2,.55,0x767c82);
    // Conductors run along the line (local Z), away from the tower.
    for(const [y,len] of [[24.5,15],[28,18],[31.2,12]])for(let s of both)for(let d of both)
      b.beam([s*(len/2-.4),y-.9,0],[s*(len/2-.4),y-2.6,d*85],.035,.035,0x2e3236);
  });
}

// Complexo Desportivo (09): ribbed-roof sports hall, pool hall and annexes
// between them, cafe, changing annex and the outdoor synthetic pitch.
function desportivo(b,w){
  const pav=w.byId.get(828965189),py=pav.ground,H=11.4;
  const best=selectEntrance(pav,2474,-1325,5,11);
  building(b,w,pav,py,H,0xe9e7e0,{tex:S.stucco,roof:0xcfd0cb,trim:0xbdbab0,face:(d,i,x,z,a,inner)=>{
    if(d<3||inner)return;
    const base=w.height(x,z)-py,n=Math.max(2,Math.round(d/3.2));
    for(let j=0;j<n;j++){
      const u=(j+.5)*d/n-d/2;
      b.panel(u,8.9,.05,d/n-.5,2.6,0x36494f,S.glass);
      if(j%2)b.panel(u,base+1.8,.05,1.5,1.2,0x36494f,S.glass);
    }
    b.box(0,10.35,.08,d,.3,.24,0xbdbab0);
    b.box(0,7.45,.08,d,.24,.22,0xbdbab0);
    if(best&&i===best.seg)drawEntrance(b,base,best.u,null,5,11,best.width,H);
  }});
  b.in(pav.x,py+H,pav.z,-.16,()=>{
    for(let v=-19;v<=19;v+=2.3)b.box(0,.1,v,59,.2,.5,0xb9bab2);
    for(const r of [-11,-5])for(let u=-22;u<=22;u+=5.4){
      b.box(u,.3,r,4.4,.14,3.6,0x22344a,S.glass);
      b.box(u,.2,r,4.7,.1,3.9,0x8a9296);
    }
  });
  // Pool hall west of the pavilion.
  const pool=w.byId.get(828965188);
  const pbest=selectEntrance(pool,2444,-1290,4.4,0);
  building(b,w,pool,pool.ground,7.4,0xe4e1d6,{tex:S.stucco,roof:0x9d9a92,trim:0xb9b4a8,face:(d,i,x,z,a,inner)=>{
    if(d<2.6||inner)return;
    const base=w.height(x,z)-pool.ground,outX=-Math.sin(a);
    if(outX<-.45){
      curtain(b,0,base+.3,.07,d-.4,5.6,Math.max(2,Math.round(d/2.4)),2,black,0x39505e);
      if(pbest&&i===pbest.seg)drawEntrance(b,base,pbest.u,null,4.4,0,pbest.width,7.4);
    }else{
      b.panel(0,5.1,.05,d-.6,1.7,0x707880,S.blind);
      b.panel(0,base+1.8,.05,d-.8,1.2,0x36494f,S.glass);
    }
  }});
  roofServices(b,pool.x,pool.ground+7.4,pool.z,.3,2);
  // Low link and hall annexes between pool and pavilion.
  bandBlock(b,w,828965185,4.6,0xe8e4da,bandGrey,{rows:1,roof:0xb9b4a8});
  bandBlock(b,w,828965187,5.2,0xe2ded2,bandGrey,{rows:1,roof:0xa39d90});
  bandBlock(b,w,828965186,8.6,0xe6e2d8,bandGrey,{rows:1,roof:0x9d9a92});
  bandBlock(b,w,463782578,3.6,0xe8e4da,bandGrey,{rows:1});
  bandBlock(b,w,463782594,3.6,0xe8e4da,bandGrey,{rows:1});
  bandBlock(b,w,463782596,4.2,0xe8e4da,bandGrey,{rows:1});
  // Changing-room annex south of the pitch.
  bandBlock(b,w,55603415,4.4,0xe4e1d6,bandGrey,{rows:1,sign:null,tx:2490,tz:-1172,doorW:3.4});
  // UMinho Sports Cafe at the east end of the hall. Its directory door is
  // modelled here, so the generic storefront must not draw a second one.
  const cafe=w.byId.get(55604460);
  if(cafe){
    const y=cafe.ground;
    const door=w.businesses.find(q=>q.building===55604460);
    if(door)cafe.modelledDoor=door;
    const dtx=door?door.tx-Math.sin(door.a)*1.2:2568.3;
    const dtz=door?door.tz+Math.cos(door.a)*1.2:-1350.7;
    const cbest=selectEntrance(cafe,dtx,dtz,3.4,0);
    building(b,w,cafe,y,3.6,0xece8de,{trim:0xb9b4a8,roof:0xd8d4ca,face:(d,i,x,z,a,inner)=>{
      if(d<1.6||inner)return;
      const base=w.height(x,z)-y;
      curtain(b,0,base+.2,.06,d-.2,2.7,Math.max(1,Math.round(d/2)),1,black,0x39505e);
      if(cbest&&i===cbest.seg)drawEntrance(b,base,cbest.u,null,3.4,0,cbest.width,3.6);
    }});
    const a=ringAngle(cafe);
    b.in(cafe.x,y+3.6,cafe.z,a,()=>b.box(0,.14,0,10.5,.28,8.5,0xdcd8ce));
  }
  pitch(b,w);
  pylon(b,w,2568,-1107);
  pylon(b,w,2554,-1121);
}

// Servicos Tecnicos (10): long low workshops at the north-east corner.
function servTec(b,w){
  const id=53255114,block=w.byId.get(id),y=block.ground,H=6.4;
  building(b,w,id,y,H,0xa9adae,{tex:S.stone,roof:0x8f9496,trim:0x7d8386,face:(d,i,x,z,a,inner)=>{
    if(d<2.4||inner)return;
    const base=w.height(x,z)-y,outZ=Math.cos(a);
    for(let l=0;l<4;l++)b.panel(0,base+1.1+l*1.35,.03,d-.3,.07,0x7d8386);
    if(outZ>.5){
      const n=3;
      for(let j=0;j<n;j++){
        const u=(j-(n-1)/2)*d*.3;
        b.panel(u,base+1.95,.06,4.6,3.7,0x4c555c);
        for(let l=0;l<7;l++)b.panel(u,base+.65+l*.48,.09,4.4,.09,0x767e84);
        b.box(u,base+3.95,.1,4.9,.3,.24,0xd8d4ca);
      }
      b.panel(d*.36,base+2.6,.06,3.4,1.6,0x36494f,S.glass);
    }else{
      b.panel(0,base+3.4,.05,d-.8,1.5,0x36494f,S.glass);
      const n=Math.max(2,Math.round(d/3));
      for(let j=0;j<n;j++)b.box((j+.5)*d/n-d/2,base+3.4,.1,.12,1.5,.2,0xd8d4ca);
    }
  }});
  const a=ringAngle(block);
  b.in(block.x,y+H,block.z,a,()=>{
    for(const v of [-5,0,5])b.box(0,.22,v,44,.4,2.3,0x39444c,S.glass);
  });
  roofServices(b,2552,y+H,-1422,a,2);
  bandBlock(b,w,463800136,4.6,0xa9adae,bandGrey,{rows:1,tx:2569,tz:-1445,doorW:3.6});
}

// Electrical substation east of Engenharia: fenced transformer yard. The
// three OSM transformer footprints become tanks inside one compound.
function substation(b,w){
  const cx=2336,cz=-1344;
  groundGrid(b,w,cx,cz,-.35,23,17,.05,0x9a958c,4,S.stone);
  for(const [tx,tz,ta,sx,sz] of [[2332,-1341,-.3,4.6,2.6],[2341,-1348,-.3,4.6,2.6],[2337,-1346.5,-.3,3.6,2.2]]){
    b.in(tx,w.height(tx,tz),tz,ta,()=>{
      b.box(0,1.15,0,sx,2.3,sz,0x596066);
      b.box(0,2.42,0,sx+.3,.24,sz+.3,0x495056);
      for(let longer of both)for(let k=-1;k<=1;k++)
        b.box(longer*(sx/2+.12),1.15,k*.85,.24,2.1,sz-.4,tint(0x596066,.88));
      for(let k=-1;k<=1;k++){
        b.cyl(k*1.5,3.1,0,.09,.16,1.5,0x8a9296,8);
        b.cyl(k*1.5,3.95,0,.02,.1,.3,0xd8d4ca,8);
      }
    });
  }
  b.in(2337,w.height(2337,-1338),-1338,-.35,()=>{
    b.box(0,1.2,0,3.4,2.4,2.4,0xe4e1d6,S.stucco);
    b.box(0,2.55,0,3.7,.25,2.7,0x8f8b84);
    b.panel(.7,1.15,1.23,1.1,2.1,0x495056);
    b.panel(-.9,1.6,1.23,1.3,.8,0x36494f,S.glass);
  });
  const at=frame(cx,cz,-.35);
  const fenceRun=(p,q)=>{
    const n=Math.max(2,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/2.8));
    let prevTop=null,prevMid=null;
    for(let i=0;i<=n;i++){
      const x=mix(p[0],q[0],i/n),z=mix(p[1],q[1],i/n),gy=w.height(x,z);
      b.cyl(x,gy+1.05,z,.05,.05,2.1,0x7d8386,6);
      const top=[x,gy+2.05,z],mid=[x,gy+1.1,z];
      if(prevTop){b.beam(prevTop,top,.05,.05,0x7d8386);b.beam(prevMid,mid,.04,.04,0x7d8386);}
      prevTop=top;prevMid=mid;
    }
  };
  const c1=at(-11.5,-8.5),c2=at(11.5,-8.5),c3=at(11.5,8.5),c4=at(-11.5,8.5);
  fenceRun(c1,c2);fenceRun(c2,c3);fenceRun(c3,c4);fenceRun(c4,c1);
}

export function registerUniversity(w,site,remove){
  const extra=[[463220716,5,2],[53267014,4,1],
    [448741474,2,1],[448741478,2,1],[448741479,1,1],[53267013,2,1]];
  remove(464189772,6854887,463825513,11336430,6651308,6651307,447935420,447937171,447937172,448580564,
    11336308,11336262,451802765,6694498,53255112,463605176,53255110,828965189,828965188,828965186,828965185,
    828965187,55603415,55604460,53255114,55604458,463782578,463782594,55604822,463775809,463775808,
    463210308,257359116,451778109,451778107,1567689409,463800136,1376419126,...extra.map(a=>a[0]));
  // Drawn heights, matched to colliders at load so the campus is solid
  // before its sites stream in.
  for(const [id,H] of [
    [11336308,12.9],[11336262,16.5],[451802765,12.7],[6694498,7.9],[53255112,9.6],[463605176,11.6],
    [464189772,16.498],[463825513,11.67],[11336430,19.32],[447935420,13.1],[447937171,13.1],
    [447937172,13.2],[6651307,13.4],[6651308,13.8],[448580564,17.4],[55604458,6.3],
    [828965189,11.4],[828965188,7.4],[828965186,8.6],[828965185,4.6],[828965187,5.2],
    [55603415,4.4],[55604460,3.6],[463782578,3.6],[463782594,3.6],[463782596,4.2],[53255114,6.4],[463800136,4.6],[1376419126,13],[1567689409,2.6],
    [55604822,4.4],[463775809,4.4],[463775808,3.4],[463210308,4.6],
    [257359116,2.6],[451778109,2.6],[451778107,2.6],
  ])claimHeight(w,id,H);
  for(const [id,n,style] of extra)claimHeight(w,id,n*3.834+1.195);
  claimHeight(w,6854887,4*3.834+1.195);
  suppress(w,53255110);
  if(!installed.has(w)){
    installed.add(w);
    w.solid(2518,-1262.6,44,2.6,-.13,1.21);
    w.solid(2568,-1107,7.5,7.5,.2,34);
    w.solid(2554,-1121,7.5,7.5,.2,34);
    // Portaria: replace the anonymous footprint collider with solids that
    // match the drawn guardhouse, canopy columns and barrier posts.
    const pf=frame(2219,-1016,-.422);
    for(const h of w.buildings.query(2218.8,-1016.2,1))if(!h.id&&!h.campusClaimed){
      h.campusClaimed=true;
      const sections=new Set([h.rings,...(h.parts||[])]);
      for(const c of w.colliders.query(h.x,h.z,14))if(sections.has(c.rings))c.active=false;
    }
    w.solid(...pf(-2,0),11,8,-.422,4.0);
    for(const [u,v] of [[8.2,4.8],[8.2,-4.8],[-8.2,4.8],[-8.2,-4.8]])w.solid(...pf(u,v),.35,.35,-.422,4.1);
    w.solid(2230.5,-1019.5,.5,.5,-.41,1.2);
    w.solid(2256,-990,.5,.5,.68,1.2);
  }
  for(let h of w.buildings.query(2218.8,-1016.2,1))if(!h.id)h.special=true;
  for(let [id,n,style] of extra){
    const block=w.byId.get(id);
    if(block)site(block.x,block.z,346,(b,w)=>academicBlock(b,w,id,n,style));
  }
  site(2233,-991,297,campus);
  site(2278,-1096,361,cp2);
  site(2348,-1129,363,library);
  site(2064,-1124,438,west);
  site(2064,-1279,215,i3bs);
  site(1973,-1516,417,medicine);
  site(2452,-1150,365,cp1);
  site(2235,-1332,330,cantina);
  site(2158,-1366,265,sas);
  site(2382,-1232,435,ec);
  site(2234,-1262,355,eeg);
  site(2338,-1173,305,ilch);
  site(2505,-1304,415,desportivo);
  site(2566,-1424,235,servTec);
  site(2336,-1344,185,substation);
}
