import {words} from '../render/lettering.js';
import {S} from '../render/surfaces.js';
import {PAVEMENT,KERB,SQUARE,PRECINCT} from '../world/paving.js';
import {both} from './architecture.js';
import {bench} from './props.js';
import {trace,roadPoint,streetSignals} from './roadpaint.js';
import {clearGround} from './addresses.js';
import {clamp,TAU,dist2,dSegment2,hash} from '../core/math.js';

const steel=0x9ca5a5,metal=0x545e5d,iron=0x263336,navy=0x143864,blue=0x144c98;
const white=0xf5f2e7,yellow=0xffc239,red=0xc92236,orange=0xeb7d2a,green=0x147058;
const frame=(b,x,y,z,width,height,thickness,color)=>{
  for(let sign of both){
    b.panel(x+sign*(width-thickness)*.5,y,z,thickness,height,color);
    b.panel(x,y+sign*(height-thickness)*.5,z,width,thickness,color);
  }
};
export const disc=(b,x,y,z,radius,color,n=16,rotation=0)=>b.disc(x,y,z,radius,color,n,radius,Math.PI*.5-rotation,Math.PI*.5-rotation+TAU);
function wallPlaque(b,p,detailed){
  const title=p.ref.name.replace(/Doutor(a?)\b/g,'Dr.$1').replace('General','Gen.').replace('Dom ','D. ');
  const [type,...parts]=title.split(' '),name=parts.join(' ');
  const W=clamp(.809+name.length*.044,1.016,1.708),H=.674;
  // Historic pedestrian streets use the blue-and-white tiled plaque that is
  // common in Braga's old town; vehicle streets keep the cream enamel.
  const tiled=p.ref.kind===6,paper=tiled?0x1e4f88:0xeae4d7,ink=tiled?0xf7f3e8:navy;
  b.box(0,0,.252,W+.081,H+.076,.111,0xcebfaa,S.stone);
  b.panel(0,0,.313,W,H,paper);
  frame(b,0,0,.319,W-.043,H-.052,.021,ink);
  words(b,0,.115,.332,W-.133,.085,type.toUpperCase(),ink,2,2.88);
  words(b,0,-.084,.335,W-.112,.124,name.toUpperCase(),ink,2,2.87);
  if(!detailed)return;
  for(let s of both){
    for(let i=-1;i<=1;i++)disc(b,s*(W*.5-.077),i*.093+.038,.329,.024,ink,4);
    b.panel(0,s*.251,.332,.463,.013,ink);
  }
}
function routeBoard(b,o){
  const name=o.ref.name.replace('Avenida ','Av. ').replace('Doutor ','Dr. ');
  const code=(o.ref.ref||'').replaceAll(';',' · '),high=/^A\s?\d/.test(code);
  const W=clamp(name.length*.107+1.228,2.983,4.37),H=code?1.178:.78,Y=2.432;
  const paper=high?blue:white,text=high?white:inkBlack;
  for(const s of both)b.cyl(s*W*.321,1.215,0,.056,.073,2.79,metal,7);
  b.box(0,Y,.087,W+.045,H+.038,.152,metal);
  b.panel(0,Y,.174,W,H,paper);
  frame(b,0,Y,.193,W-.088,H-.073,.03,text);
  if(code){
    const w=clamp(code.length*.195+.36,1.18,W-.34);
    b.panel(0,Y+.217,.195,w,.398,high?green:yellow);
    words(b,0,Y+.217,.207,w-.154,.248,code,high?white:inkBlack,0,2.58);
  }
  words(b,0,Y-(code?.223:0),.21,W-.254,.233,name,text,0,1.87);
}
const inkBlack=0x172025;
function blade(b,p){
  const title=p.ref.name.replace('Avenida ','Av. ').replace('Doutor ','Dr. ').replace('General ','Gen. ').replace('Dom ','D. ');
  const W=clamp(1.09+title.length*.063,1.677,2.627),height=2.804;
  b.cyl(0,height*.481,0,.036,.061,height+.354,metal,7);
  b.cyl(0,.201,0,.105,.127,.627,metal,7);
  b.cyl(0,height+.284,0,.068,.052,.082,steel,6);
  b.box(0,height,0,W,.476,.106,navy);
  for(let i=0;i<2;i++)b.in(0,height,0,i*Math.PI,()=>{
    b.panel(-W*.5+.234,0,.057,.363,.421,white);
    frame(b,0,0,.06,W-.044,.443,.022,white);
    b.panel(-W*.5+.233,.075,.075,.197,.028,navy);
    for(let j of [-1,0,1])b.panel(-W*.5+.233+j*.065,.124,.076,.044,.074,navy);
    words(b,-W*.5+.237,-.072,.075,.289,.069,'BRAGA',navy,0,1.88);
    words(b,.181,.009,.078,W-.55,.153,title,white,0,1.437);
  });
}
function times(b,x,y,z){
  const W=.623,H=.864;
  b.box(x,y,z,W+.039,H+.046,.067,metal);
  b.panel(x,y,z+.041,W,H,white);
  b.panel(x,y+H*.417,z+.046,W,H*.166,0x0b6586);
  words(b,x,y+H*.416,z+.051,W*.91,.056,'HORÁRIOS',white,1,1.93);
  for(let i=0;i<9;i++){
    const v=y+.213-i*.071;
    b.panel(x-.241,v,z+.048,.083,.045,[blue,green,orange,0x854887][i%4]);
    b.panel(x+.057,v,z+.048,.424,.016,metal);
    b.panel(x+.016,v-.023,z+.048,.357,.008,steel);
  }
}
function busSymbol(b,x,y,z){
  b.panel(x,y,z,.571,.493,white);
  b.panel(x,y+.045,z+.004,.429,.227,navy);
  for(let i=-1;i<=1;i++)b.panel(x+i*.127,y+.078,z+.006,.099,.098,white);
  for(let s of both)disc(b,x+s*.126,y-.081,z+.012,.044,navy,9);
  b.panel(x,y-.154,z+.007,.454,.022,navy);
}
function stop(b,o,lod,low){
  const dp=lod===0&&!low;
  const s=o.ref;
  const name=s.name||'Braga',code=s.ref||'TUB';
  const tub=0x006a97,red=0xe55537;
  const x=o.shelter?1.914:0;
  b.cyl(x,1.493,.253,.046,.069,3.126,steel,7);
  b.box(x,2.852,.259,.628,.684,.111,tub);
  b.box(x,2.357,.248,1.061,.313,.088,white);
  for(let sign of both)b.in(x,0,.259,sign>0?0:Math.PI,()=>{
    busSymbol(b,0,2.895,.062);
    b.panel(0,2.577,.063,.563,.034,0xe6b14b);
    words(b,0,2.377,.065,.979,.1,name,iron);
    b.panel(0,2.251,.076,.98,.019,tub);
  });
  if(!o.shelter){
    if(dp)times(b,0,1.376,.318);
    return;
  }
  const W=3.992,D=1.547;
  b.box(0,2.486,0,W+.227,.144,D+.282,0x677475);
  b.box(0,2.38,.895,W+.249,.219,.078,iron);
  b.panel(0,2.445,.937,W+.226,.053,0x829293);
  for(let q of both)for(let f of both)b.cyl(q*(W*.5-.238),1.161,f*(D*.5-.091),.058,.064,2.508,metal,7);
  b.box(0,1.204,-.716,W-.391,2.216,.066,0x35505c,S.glass);
  for(let j=-1;j<=1;j++)b.box(j*1.178,1.194,-.659,.045,2.296,.069,steel);
  b.box(0,1.165,-.653,W-.438,.068,.072,0xe2d6ae);
  if(lod===0)b.box(0,2.352,.204,2.639,.059,.157,white,S.lamp);
  b.box(0,2.169,-.63,W-.496,.372,.099,tub);
  b.panel(1.368,2.173,-.577,.584,.288,white);
  b.panel(-1.417,2.173,-.573,.476,.276,red);
  words(b,-1.415,2.181,-.565,.4,.124,'TUB',white,1,2.31);
  words(b,1.364,2.175,-.565,.51,.157,code,navy);
  words(b,-.041,2.179,-.567,2.131,.154,name,white,0,1.59);
  b.box(-1.713,1.24,0,.147,2.073,1.31,iron);
  if(dp){
    b.in(-1.713,1.241,0,-Math.PI/2,()=>{
      b.panel(0,0,.081,1.158,1.916,0x2d5a77);
      disc(b,.005,.483,.088,.321,yellow);
      for(let j=-2;j<=2;j++){
        b.panel(j*.213,-.082,.103,.188,.522-j*.113,0xe3d3ac);
        b.tri([j*.213-.104,.184-j*.054,.121],[j*.213+.104,.184-j*.054,.121],[j*.213,.363-j*.054,.121],0xc75330);
      }
      words(b,0,-.59,.111,.894,.242,'BRAGA',white,0,4);
      words(b,0,-.785,.111,.943,.062,'VEM DESCOBRIR',yellow,1,3.22);
    });
    times(b,-1.285,1.265,-.581);
    if(s.live){
      b.box(.663,2.114,.667,1.496,.254,.123,iron);
      words(b,.663,2.122,.739,1.321,.111,'TUB  ·  BRAGA',yellow,0,2.958);
    }
    if(s.bin){
      b.cyl(2.471,.427,-.076,.22,.187,.901,metal,8);
      b.cyl(2.471,.852,-.076,.254,.231,.137,iron,8);
      b.panel(2.471,.656,.137,.269,.094,iron);
    }
  }
  if(s.bench){
    if(lod===0)bench(b,.178,.012,-.218);
    else b.box(.339,.452,-.246,2.252,.131,.574,0x8c5a40);
  }
}
function trafficSign(b,o){
  b.cyl(0,1.372,0,.043,.049,2.877,metal,8);
  if(o.kind==='stop'){
    disc(b,0,2.424,.049,.52,iron,8,Math.PI/8);
    disc(b,0,2.424,.057,.502,white,8,Math.PI/8);
    disc(b,0,2.424,.061,.469,red,8,Math.PI/8);
    words(b,0,2.418,.077,.746,.247,'STOP',white,0,.467);
  }else{
    disc(b,0,2.559,.053,.653,red,3,Math.PI);
    disc(b,0,2.559,.06,.465,white,3,Math.PI);
    if(!o.roundabout)return;
    b.in(0,1.673,0,0,()=>{
      disc(b,0,0,.044,.34,blue);
      for(let i=0;i<3;i++){
        const a=i/3*TAU;
        const pt=(t,r)=>[Math.cos(t)*r,Math.sin(t)*r,.062];
        for(let j=0;j<4;j++)b.face(pt(a+.34*j,.221),pt(a+.34*(j+1),.221),pt(a+.34*(j+1),.175),pt(a+.34*j,.175),white);
        b.tri(pt(a+1.24,.104),pt(a+1.24,.273),pt(a+1.813,.206),white);
      }
    });
  }
}


function board(b,o,lod){
  const r=o.ref,[to,ref,options]=r.destination;
  const destinations=[...new Set((to||options.replaceAll('|',';')).split(';').map(d=>d.trim()).filter(d=>d&&d!=='none'))].slice(0,3);
  if(!destinations.length)return;
  const highway=r.kind===0||/^A *\d/.test(ref),priority=r.kind<=2;
  const shield=ref.split(';').map(q=>q.trim()).find(v=>v&&v!=='none');
  const overhead=r.kind===0||(r.flags&1)&&r.width>=5.74&&priority;
  const color=highway?0x14468f:/^IP *\d/.test(ref)?green:white;
  const text=highway||color===green?white:0x151d27;
  const letter=overhead?.426:priority?.229:.183;
  const W=clamp(Math.max(...destinations.map(n=>n.length))*.731*letter+letter*(shield?6.56:3.774),overhead?5.375:2.706,overhead?8.747:3.972);
  const H=letter*(.863+destinations.length*1.643);
  const x=r.width*.5+.763,y=(overhead?5.98:2.055)+H*.5;
  const off=overhead?0:x+W*.5-.17;
  const post=overhead?.165:.073;
  b.cyl(x,y*.5,0,post,post*1.15,y+.7,metal,8);
  if(overhead){
    b.cyl(x,.247,0,.323,.34,.872,steel,9);
    b.beam([x,y,.028],[-W*.461,y+.314,.044],.193,.208,metal);
    b.beam([x,y-.488,.028],[-W*.481,y+.049,.044],.146,.189,steel);
    b.beam([x,y-1.304,0],[x-.841,y,.024],.14,.136,metal);
  }else b.cyl(x+W-.774,y*.5,0,.058,.081,y+.497,metal,7);
  b.in(off,y,.264,0,()=>{
    b.box(0,0,-.076,W+.113,H+.085,.107,metal);
    b.panel(0,0,.011,W,H,color);
    frame(b,0,0,.024,W-.112,H-.096,letter*.082,text);
    const lead=shield?letter*2.844:0;
    for(let i=0;i<destinations.length;i++){
      const v=((destinations.length-1)*.5-i)*letter*1.643;
      const rw=W-2.785*letter-lead;
      words(b,lead*.5-letter*.652,v,.042,Math.max(.91,rw),letter,destinations[i],text,0,1.415);
    }
    if(shield){
      const U=-W*.5+letter*1.822;
      b.panel(U,.014,.032,letter*2.659,letter*1.387,highway?red:blue);
      frame(b,U,.014,.039,letter*2.569,letter*1.301,.025,white);
      words(b,U,.019,.056,letter*2.246,letter*.742,shield,white,0,1.327);
    }
    const u=W*.5-letter*1.17;
    b.panel(u,-.204*letter,.041,letter*.245,1.536*letter,text);
    b.tri([u-letter*.66,letter*.343,.048],[u+letter*.66,letter*.343,.048],[u,letter*1.097,.048],text);
  });
}
function pit(b,w,q,lod){
  const half=.662;
  for(let sign of both){
    b.box(0,.028,half*sign,half*2+.11,.078,.11,0xbeb7a7,S.kerb,1.9);
    b.box(half*sign,.028,0,.11,.078,half*2-.11,0xbeb7a7,S.kerb,1.9);
  }
  b.box(0,.005,0,half*2-.11,.028,half*2-.11,0x46392c,S.earth);
  if(lod===0){
    for(const s of both){
      b.box(0,.026,.565*s,1.16,.024,.045,0x384142);
      b.box(.565*s,.026,0,.045,.024,1.08,0x384142);
    }
    for(let i=0;i<12;i++){
      const a0=i*TAU/12,a1=(i+1)*TAU/12;
      b.beam([.25*Math.cos(a0),.028,.25*Math.sin(a0)],[.25*Math.cos(a1),.028,.25*Math.sin(a1)],.036,.024,0x384142);
    }
    for(const sx of both)for(const sz of both){
      b.beam([sx*.18,.026,sz*.18],[sx*.55,.026,sz*.55],.03,.022,0x384142);
    }
    for(let k=-5;k<=5;k++){
      const u=k*.096,x=Math.abs(k)<.24?Math.sqrt(.25*.25-u*u):0;
      for(const s of both)b.box(u,.024,(x+.555)*.5*s,.036,.02,.555-x,0x495254);
    }
  }
}
function poleBin(b){
  b.in(0,.78,-.21,Math.PI,()=>{
    b.prop?.('bin',0,0,0);
    b.cyl(0,.16,.13,.065,.065,.032,iron,8);
    b.cyl(0,-.15,.13,.065,.065,.032,iron,8);
    b.cyl(0,-.02,0,.145,.125,.42,0x2f4d46,10);
    b.cyl(0,.22,0,.16,.15,.08,0x263f39,10);
    b.panel(0,.13,.132,.18,.09,0x1e282a);
    b.cyl(0,.19,.11,.045,.045,.02,0x949c9a,6);
  });
}
export function h7Sign(b){
  b.prop?.('sign',0,0,0);
  b.cyl(0,1.32,0,.036,.042,2.68,metal,8);
  b.cyl(0,.06,0,.068,.082,.16,0x4b5354,8);
  b.box(0,2.42,0,.68,.68,.044,0x185592);
  for(const s of both)b.in(0,2.42,0,s>0?0:Math.PI,()=>{
    b.panel(0,0,.026,.64,.64,white);
    b.panel(0,0,.03,.60,.60,0x185592);
    b.tri([-.26,-.21,.034],[.26,-.21,.034],[0,.24,.034],white);
    for(let i=-2;i<=2;i++)b.panel(i*.082,-.185,.039,.048,.024,inkBlack);
    disc(b,.03,.07,.04,.032,inkBlack,8);
    for(const [p,q] of [[[-.01,-.05],[.02,.04]],[[.02,.02],[-.08,-.03]],[[.02,.02],[.09,-.03]],[[-.01,-.05],[.07,-.16]],[[-.01,-.05],[-.08,-.16]]]){
      b.beam([...p,.042],[...q,.042],.024,.018,inkBlack);
    }
  });
}
function guardrail(b,w,r,x,z,lod){
  if(!r||r.kind!==0||r.flags&14||r.width<3.535)return;
  const {length}=trace(r);
  const pitch=3.625;
  if(length<pitch*2)return;
  for(let side of [-1,1]){
    let start=null;
    for(let d=pitch;d<length-pitch*.5;d+=pitch){
      const q=roadPoint(r,d);
      const u=(r.width*.5+.411)*side;
      const X=q.x+Math.cos(q.dir)*u,Z=q.z+Math.sin(q.dir)*u;
      if(X<x-4||X>x+100||Z<z-4||Z>z+100){start=null;continue}
      const top=w.height(X,Z);
      if(w.infra.openCut(X,Z)){start=null;continue}
      const near=w.nearestRoad(X,Z,{maxKind:4,limit:6});
      if(!near||near.dist<near.road.width*.5+.133){start=null;continue}
      const current=[X,top+.717,Z];
      if(start){
        const cx=(X+start[0])*.5,cz=(Z+start[2])*.5;
        if(cx>=x&&cx<x+96&&cz>=z&&cz<z+96){
          const n=[X,top+.744,Z];
          b.beam(start,current,.126,.245,0xb0b6b5);
          b.cyl(X,top+.319,Z,.053,.069,.886,0x6a726e,5);
          if(!lod&&d%(3*pitch)===0)b.box(X,top+.837,Z,.096,.156,.093,side<0?white:orange);
        }
      }
      start=current;
    }
  }
}

export function wayfindingTile(b,w,tx,tz,lod,low){
  if(lod>2)return;
  const before=b.tex.length;
  if(lod<2)for(let q of w.addresses.at(tx,tz)){
    let floor=q.y??w.floor(q.x,q.z,null);
    b.in(q.x,floor,q.z,q.a,()=>q.kind==='wall'?wallPlaque(b,q,!lod):q.kind==='route'?routeBoard(b,q):blade(b,q));
  }
  const sx0=tx*96,sz0=tz*96;
  const pitSurf=[PAVEMENT,KERB,SQUARE,PRECINCT];
  const binSurf=[PAVEMENT,PRECINCT,SQUARE];
  for(let o of w.furniture.at(tx,tz)){
    const k=o.kind;
    if(k==='wallLamp'||k==='bench'||k==='bin'||k==='recycling'||k==='postBox'||k==='charger'||k==='atm'||k==='bollard')continue;
    if(k==='lamp'||k==='classic'){
      if(lod===0&&!low&&(hash(Math.round(o.x*10),Math.round(o.z*10))&3)===0&&binSurf.includes(w.paving.typeAt(o.x,o.z))){
        const mx=o.x+Math.sin(o.a)*.22,mz=o.z-Math.cos(o.a)*.22;
        if(binSurf.includes(w.paving.typeAt(mx,mz))&&!w.blocked(mx,mz,.35,0,false)){
          const nr=w.nearestRoad(mx,mz,{maxKind:4,limit:14});
          if(!nr||nr.dist>=nr.road.width*.5+.35){
            b.in(o.x,w.floor(o.x,o.z,null),o.z,o.a,()=>poleBin(b));
          }
        }
      }
      continue;
    }
    if(lod===2&&k!=='direction'&&k!=='bus')continue;
    if(k==='tree'&&(!pitSurf.includes(w.paving.typeAt(o.x,o.z))||low))continue;
    const floor=w.floor(o.x,o.z,null);
    b.in(o.x,floor,o.z,o.a,()=>{
      if(k==='stop'||k==='give_way')trafficSign(b,o);
      else if(k==='direction')board(b,o,lod);
      else if(k==='bus')stop(b,o,lod,low);
      else if(k==='tree')pit(b,w,o,lod);
    });
  }
  if(lod<2&&!low){
    const cs=.913721,sn=.406361;
    for(const p of w.points.query(sx0+48,sz0+48,54)){
      if(p.kind!==0||p.display===false||p.customTree)continue;
      const {x:X,z:Z}=p.display||p;
      if(X<sx0||X>=sx0+96||Z<sz0||Z>=sz0+96||w.infra.openCut(X,Z))continue;
      if(w.furniture.query(X,Z,1.2).some(o=>o.kind==='tree'))continue;
      const lu=cs*(X-229.74)-sn*Z,lt=sn*(X-229.74)+cs*Z;
      if(lt>=350&&Math.abs(lu)<=16)continue;
      if(!pitSurf.includes(w.paving.typeAt(X,Z)))continue;
      let ok=true;
      for(const dx of [-.52,.52])for(const dz of [-.52,.52]){
        if(!pitSurf.includes(w.paving.typeAt(X+dx,Z+dz))){ok=false;break}
      }
      if(!ok)continue;
      const dir=w.nearestRoad(X,Z,{maxKind:4,limit:18})?.segment.dir||0;
      b.in(X,w.floor(X,Z,null),Z,dir,()=>pit(b,w,p,lod));
    }
  }
  if(lod===0&&!low){
    const sig=streetSignals(w);
    for(const q of w.paving.cell(tx,tz).ramps){
      if(q.bike||q.road.kind>3||dist2(q.x,q.z,-1310,2555)<45*45)continue;
      if(q.road.crossingPosts?.some(([x,z])=>dist2(q.x,q.z,x,z)<36))continue;
      const sr=Math.max(8.5,q.half+5.5);
      if(sig.some(s=>dist2(s.x,s.z,q.x,q.z)<sr*sr))continue;
      const off=(q.length??3.016)*.5+.65;
      // The Rua da Universidade crossing post stands on the campus side.
      const side=q.road.crossingSide??1;
      const sx=q.x+side*q.rx*(q.half+.62)+q.rz*off,sz=q.z+side*q.rz*(q.half+.62)-q.rx*off;
      if(sx<sx0||sx>=sx0+96||sz<sz0||sz>=sz0+96)continue;
      const k=w.paving.typeAt(sx,sz);
      if(k!==PAVEMENT&&k!==KERB)continue;
      if(!clearGround(w,sx,sz,.22)||w.blocked(sx,sz,.38)||w.infra.openCut(sx,sz)||w.hydro.at(sx,sz))continue;
      const nr=w.nearestRoad(sx,sz,{maxKind:5,limit:8});
      if(nr&&nr.dist<nr.road.width*.5+.25)continue;
      if(w.furniture.query(sx,sz,1.4).length||w.addresses.query(sx,sz,1.4).length||w.stands.query(sx,sz,1.4).length)continue;
      if(w.points.query(sx,sz,1.4).some(p=>p.kind<=2||p.kind===4||p.kind===7||p.kind===8))continue;
      if(w.streetParking?.query(sx,sz,2.6).length)continue;
      if(w.loadingZones?.some(p=>dSegment2(sx,sz,p.x,p.z,p.tx,p.tz)<3.6**2))continue;
      if(w.stores?.query(sx,sz,2.4).some(p=>dist2(sx,sz,p.x,p.z)<1.8**2))continue;
      b.in(sx,w.floor(sx,sz,null),sz,q.dir,()=>h7Sign(b));
    }
  }
  b.cutaway(before);
  if(lod<2)for(let r of new Set(w.segments.at(tx,tz).map(s=>s.road)))guardrail(b,w,r,tx*96,tz*96,lod);
}

