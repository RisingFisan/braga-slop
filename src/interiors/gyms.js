// An original studio for Braga's gyms. These are playable layouts, not
// architect's plans of the individual clubs. Local forward is negative Z.
import * as T from 'three';
import {Batch,disposeObject,tint} from '../render/geometry.js';
import {Walker} from '../game/actors.js';
import {Fittings,potPlant} from './interiorObjects.js';
import {InteriorSpace} from './interiorLayout.js';
import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {clamp,damp,hash,heading,mix,mod,rng,smoothstep,TAU} from '../core/math.js';

const both=[-1,1],pi=Math.PI;
const iron=0x29333b,black=0x131b23,steel=0x697881,silver=0xb3c3c6,chrome=0xe1e7e1;
const warm=0xffeed9,paper=0xf5f2e8,lcd=0x13282e,mint=0x8bf0d8,amber=0xfdb739,red=0xe3473e;
const strip=0xfffae8,oak=0xd39b69;
function style(s){
  const name=s.name||'Braga',n=name.toLowerCase();
  let seed=127;
  for(const char of name)seed=hash(seed,char.codePointAt(0));
  const options=/fitness[ -]?up/.test(n)?[0xfbd02d,0x263039,0xec9456]:
    /solinca/.test(n)?[0x4bddbb,0x133758,0x41b6de]:
    /be[ -]?fit/.test(n)?[0xff6859,0x292d3b,0xffbb60]:
    /spot/.test(n)?[0xf69a49,0x222c3c,0x4dc0b0]:
    /kalorias/.test(n)?[0xadcf50,0x273b42,0xffc64a]:
    /pilates/.test(n)?[0xf3b786,0x315553,0xb7d8c8]:
    [[0xff9a53,0x263242,0x7ed2d3],[0xd0e84c,0x2a3447,0x889bdb],[0x41d8bd,0x223342,0x71a1ce]][(seed>>>0)%3];
  return {seed,name,accent:options[0],base:options[1],second:options[2],ink:paper,market:false};
}

// Round tubes and cams can point along an arbitrary machine axis.
function rod(b,a,d,r,col,n=9,r2=r){
  const axis=new T.Vector3().fromArray(d).sub(new T.Vector3().fromArray(a));
  if(axis.lengthSq()<1e-10)return;
  axis.normalize();
  const u=new T.Vector3(Math.abs(axis.y)>.85?1:0,Math.abs(axis.y)>.85?0:1,0).cross(axis).normalize();
  const v=new T.Vector3().crossVectors(axis,u);
  let p,q;
  for(let i=0;i<=n;i++){
    const t=i*TAU/n;
    const h=new T.Vector3().addScaledVector(u,Math.cos(t)).addScaledVector(v,Math.sin(t));
    const point=(src,width)=>[src[0]+width*h.x,src[1]+width*h.y,src[2]+width*h.z];
    const x=point(a,r),y=point(d,r2);
    if(i){
      b.face(p,x,y,q,col);
      b.tri(a,x,p,col);b.tri(d,q,y,col);
    }
    p=x;q=y;
  }
}
function axle(b,x,y,z,width,r,col,n=16){
  rod(b,[x-width*.5,y,z],[x+width*.5,y,z],r,col,n);
}
function pad(b,x,y,z,w,h,d,c){
  b.box(x,y,z,w,h*.756,d,c);
  b.box(x,y,z,w-.027,h,d-.028,c);
  for(const side of both)b.box(x+side*(w*.5-.027),y+h*.503,z,.007,.004,d-.073,tint(c,1.58));
}
function feet(b,z,w){
  axle(b,0,.088,z,w-.049,.047,steel,10);
  for(const s of both){
    b.cyl(s*(w/2-.039),.032,z,.057,.058,.053,black,9);
    axle(b,s*(w/2-.034),.088,z,.07,.058,black,10);
  }
}
function marker(b,x,z,W,D,c){
  b.box(x,.013,z,W,.018,D,0x212a32);
  for(const s of both){
    b.box(x+s*(W*.5-.046),.023,z,.022,.004,D-.106,0x465059);
    b.box(x,.023,z+s*(D*.5-.064),W-.08,.004,.021,0x465059);
    for(const k of both){
      b.box(x+s*(W*.5-.081),.026,z+k*(D*.5-.232),.031,.006,.323,c);
      b.box(x+s*(W*.5-.148),.026,z+k*(D*.5-.081),.17,.006,.025,c);
    }
  }
}
function mesh(parent,mat,x,y,z,draw){
  const b=new Batch();draw(b);
  const piece=b.mesh(mat,false,false);
  piece.position.set(x,y,z);
  parent.add(piece);
  return piece;
}
function consolePanel(b,m,mat,x,y,z,size,accent){
  const h=size*.554;
  b.box(x,y,z,size,h,.066,iron);
  b.box(x,y,z+.031,size-.026,h-.019,.024,black);
  b.panel(x,y,z+.047,size-.061,h-.041,lcd);
  b.panel(x,y+h*.352,z+.049,size*.796,.008,accent);
  for(let i=0;i<14;i++){
    const u=x+(i-6.5)*size*.0565;
    const d=h*(.12+.05*(i%3)+.097*(1+Math.cos(i*.842)));
    b.panel(u,y-h*.207+d*.5,z+.05,size*.032,d,i%3?0x64abac:mint);
  }
  for(const s of both)b.box(x+s*size*.48,y,z-.041,.014,h*.74,.053,steel);
  const length=size*.787;
  m.meter=mesh(m.group,mat,x-length/2,y-h*.337,z+.054,g=>{
    g.panel(length/2,0,0,length,.013,accent,S.lamp);
  });
  m.meter.scale.x=.052;
}
function flywheel(m,b,mat,x,y,z,r,accent){
  axle(b,x,y,z,.135,r,black,26);
  axle(b,x,y,z,.152,r*.937,steel,26);
  axle(b,x,y,z,.157,r*.865,iron,26);
  return mesh(m.group,mat,x,y,z,g=>{
    axle(g,0,0,0,.227,.038,chrome,14);
    for(const s of both){
      for(let i=0;i<10;i++){
        const a=i*TAU/10;
        g.beam([s*.085,.027*Math.cos(a),.027*Math.sin(a)],
          [s*.085,.81*r*Math.cos(a+.244),.81*r*Math.sin(a+.244)],.019,.008,i%5?steel:accent);
      }
      axle(g,s*.094,0,0,.02,.061,black);
      axle(g,s*.108,0,0,.018,.033,accent,12);
    }
  });
}

const beltY=.223,beltTravel=1.728,beltPitch=beltTravel/12;
function treadmill(b,m,mat,q){
  const c=q.accent;
  for(const s of both){
    for(const t of both){
      b.box(s*.36,.079,t*.842,.105,.099,.156,black);
      axle(b,s*.38,.09,t*.833,.077,.055,iron,9);
    }
    b.box(s*.364,.149,.006,.139,.108,2.067,steel);
    b.box(s*.361,.208,.037,.121,.046,1.994,iron);
    b.box(s*.426,.183,.022,.012,.014,1.935,c);
    for(let i=0;i<21;i++)b.box(s*.366,.235,.97-.091*i,.092,.008,.031,0x444e53);
    b.box(s*.367,.237,.974,.088,.015,.045,c);
  }
  b.box(0,.153,.079,.651,.133,1.861,black);
  b.box(0,.213,.041,.593,.018,1.887,0x30363c);
  axle(b,0,.167,.955,.718,.057,black,16);
  axle(b,0,.168,-.866,.703,.057,black,16);
  m.belt=mesh(m.group,mat,0,beltY,0,g=>{
    for(let k=-7;k<7;k++){
      const z=k*beltPitch;
      g.box(0,0,z,.561,.002,.006,0x555f63);
      for(const s of both)g.box(s*.278,.001,z,.023,.002,.046,0x848786);
    }
  });
  // Roller covers mask the returning belt seam.
  b.box(0,.227,.993,.595,.013,.081,iron);
  b.box(0,.24,-.842,.831,.117,.444,iron);
  b.box(0,.298,-.862,.787,.028,.372,0x445159);
  for(let j=0;j<12;j++)b.box((j-5.5)*.041,.318,-.872,.022,.006,.216,black);
  for(const s of both){
    const x=s*.357;
    b.beam([x,.253,-.918],[x,1.169,-.668],.083,.095,steel);
    rod(b,[x,.244,-.858],[x,1.15,-.613],.014,c);
    b.box(x,1.111,-.614,.114,.124,.23,iron);
    rod(b,[x,1.135,-.711],[x,.986,.051],.031,steel);
    rod(b,[x,1.068,-.368],[x,.986,.051],.041,black);
    rod(b,[x,1.035,-.208],[x,1.032,-.188],.043,c);
    b.beam([x*.57,1.051,-.604],[x*.43,1.011,-.469],.048,.052,black);
    b.box(x*.43,1.024,-.469,.048,.024,.053,chrome);
  }
  axle(b,0,1.093,-.648,.737,.049,iron,10);
  b.box(0,1.151,-.643,.627,.083,.194,iron);
  consolePanel(b,m,mat,0,1.339,-.694,.482,c);
  b.cyl(0,1.198,-.584,.03,.036,.027,red,9);
  for(const s of both)for(let k=0;k<4;k++)b.box((.063+k*.032)*s,1.197,-.593,.023,.012,.02,k===0?c:silver);
  b.beam([0,1.176,-.535],[.019,.948,-.538],.008,.007,red);
  b.box(.02,.947,-.538,.049,.043,.018,red);
}


const crankY=.342,crankR=.169,pedalX=.158,bikeSeat=.948;
function bike(b,m,mat,q){
  const c=q.accent;
  for(const z of [-.586,.556])feet(b,z,.619);
  b.beam([0,.103,-.58],[0,.115,.554],.065,.085,steel);
  b.beam([0,.107,.547],[0,.361,.017],.074,.095,iron);
  b.beam([0,.12,-.551],[0,.604,.102],.073,.081,c);
  b.beam([0,.349,.004],[0,.838,.194],.063,.073,iron);
  rod(b,[0,.771,.171],[0,bikeSeat-.046,.217],.022,silver);
  b.box(0,.851,.195,.093,.03,.067,black);
  b.box(0,.869,.262,.074,.025,.115,c);
  pad(b,0,bikeSeat-.044,.247,.233,.086,.181,black);
  b.ell(0,bikeSeat-.039,.171,.083,.045,.147,black,10,5);
  for(const s of both){
    b.beam([s*.102,.148,-.543],[s*.078,.641,-.31],.036,.078,steel);
    b.beam([s*.079,.29,-.45],[s*.065,.436,-.012],.046,.058,iron);
    b.box(s*.085,.448,-.352,.04,.087,.07,c);
  }
  m.flywheel=flywheel(m,b,mat,0,.423,-.42,.266,c);
  axle(b,0,crankY,0,.203,.144,black,22);
  axle(b,0,crankY,0,.213,.129,steel,22);
  for(const y of [.218,.463])b.beam([.091,y,0],[.091,y+.082,-.419],.017,.012,black);
  m.crank=mesh(m.group,mat,0,crankY,0,g=>{
    axle(g,0,0,0,.248,.041,iron);
    for(const s of both){
      g.box(.117*s,0,-s*crankR*.5,.019,.027,crankR,chrome);
      axle(g,s*.142,0,-s*crankR,.061,.018,steel,9);
      axle(g,s*.131,0,0,.016,.027,c,10);
    }
  });
  m.pedals=both.map(s=>mesh(m.group,mat,s*pedalX,crankY,-s*crankR,g=>{
    g.box(0,-.004,0,.126,.026,.097,black);
    for(const dz of both)g.box(0,.005,dz*.042,.127,.016,.014,silver);
    g.box(s*.062,-.002,0,.011,.014,.068,amber);
  }));
  b.beam([0,.537,-.333],[0,.974,-.442],.068,.068,steel);
  rod(b,[0,.942,-.44],[0,1.169,-.463],.026,chrome);
  axle(b,0,.965,-.43,.123,.021,c,12);
  b.box(0,1.109,-.453,.098,.064,.089,iron);
  axle(b,0,1.182,-.46,.478,.024,iron,10);
  for(const s of both){
    const x=s*.224;
    rod(b,[x,1.166,-.53],[x,1.211,-.343],.026,black);
    rod(b,[x,1.164,-.523],[s*.183,1.269,-.59],.028,iron);
    rod(b,[x,1.204,-.369],[x,1.213,-.334],.028,c);
    rod(b,[s*.18,1.267,-.59],[s*.176,1.281,-.597],.029,c);
  }
  b.cyl(0,.653,-.117,.041,.046,.078,c,12);
  consolePanel(b,m,mat,0,1.289,-.502,.226,c);
}

const rowHeel=.251,rowFoot=-.44,rowPitch=1.002,rowSeat=.432;
function rower(b,m,mat,q){
  const c=q.accent;
  feet(b,-.936,.678);feet(b,1.023,.493);
  b.box(0,.282,.312,.127,.132,1.557,iron);
  b.box(0,.351,.32,.115,.013,1.535,silver);
  for(const s of both){
    b.box(s*.066,.248,.334,.009,.025,1.449,c);
    b.beam([s*.062,.078,.998],[s*.041,.282,.917],.069,.055,steel);
    b.beam([s*.102,.083,-.949],[s*.104,.541,-1.052],.081,.061,iron);
    b.beam([s*.102,.452,-1.055],[s*.082,.285,-.412],.069,.054,steel);
    b.beam([s*.102,.367,-.447],[s*.068,.319,-.288],.038,.052,iron);
    b.beam([s*.119,.292,-.514],[s*.11,.751,-.803],.042,.045,iron);
    // Inclined shoe plates. The rower's heels remain fixed to the frame.
    const ptr=(u,v)=>[s*.136,rowHeel+v*Math.cos(rowPitch)-u*Math.sin(rowPitch),
      rowFoot+u*Math.cos(rowPitch)+v*Math.sin(rowPitch)];
    b.beam(ptr(-.133,-.025),ptr(.233,-.025),.162,.045,black);
    for(const u of [-.079,.02,.131,.218])b.beam(ptr(u,-.01),ptr(u+.014,-.01),.171,.016,steel);
    b.beam(ptr(.212,-.018),ptr(.215,.054),.174,.025,c);
  }
  m.flywheel=flywheel(m,b,mat,0,.502,-1.011,.299,c);
  for(const s of both){
    axle(b,s*.128,.502,-1.011,.021,.141,iron,20);
    axle(b,s*.145,.502,-1.011,.018,.112,black,20);
    axle(b,s*.157,.502,-1.011,.022,.066,c,14);
  }
  b.box(0,.774,-.833,.312,.103,.188,iron);
  for(const s of both)b.box(s*.126,.802,-.719,.037,.082,.134,black);
  b.beam([0,.77,-.931],[0,1.122,-1.017],.045,.037,steel);
  consolePanel(b,m,mat,0,1.17,-1.004,.279,c);
  m.seat=mesh(m.group,mat,0,0,0,g=>{
    pad(g,0,rowSeat-.035,0,.352,.071,.276,black);
    for(const s of both){
      g.box(s*.087,.371,0,.024,.098,.221,steel);
      for(const d of both)axle(g,s*.081,.349,d*.081,.049,.024,black,8);
    }
  });
  m.chain=mesh(m.group,mat,0,.795,-.742,g=>g.box(0,0,.5,.015,.013,1,chrome));
  m.grip=mesh(m.group,mat,0,.783,-.612,g=>{
    axle(g,0,0,0,.566,.014,silver,10);
    for(const s of both){
      axle(g,s*.204,0,0,.176,.024,black,10);
      axle(g,s*.291,0,0,.013,.025,c,10);
    }
    g.box(0,0,-.014,.08,.058,.053,iron);
  });
}

const pressH=1.856,pressZ=-.023,lever=.853,pressX=.299;
function press(b,m,mat,q){
  const c=q.accent;
  feet(b,-.453,.745);feet(b,.497,1.034);
  b.box(0,.109,.034,.093,.088,1.034,steel);
  b.beam([0,.119,.022],[0,.47,.136],.091,.085,steel);
  b.box(0,.374,.121,.121,.052,.134,iron);
  axle(b,.101,.368,.122,.098,.024,c,10);
  pad(b,0,.444,.087,.437,.093,.394,black);
  b.beam([0,.115,.538],[0,1.867,.623],.104,.097,steel);
  b.beam([0,.109,.349],[0,.117,.578],.111,.088,steel);
  for(const y of [.631,1.143])b.box(0,y,.435,.047,.061,.298,silver);
  m.backrest=mesh(m.group,mat,0,0,0,g=>{
    g.beam([0,.526,.301],[0,1.351,.377],.391,.088,black);
    g.beam([0,.532,.244],[0,1.266,.313],.353,.052,iron);
    for(const s of both)g.beam([s*.158,.574,.219],[s*.158,1.219,.281],.008,.009,c);
  });
  b.beam([0,1.855,.631],[0,1.855,pressZ],.09,.103,steel);
  axle(b,0,pressH,pressZ,.974,.041,iron,14);
  for(const s of both){
    axle(b,s*.416,pressH,pressZ,.121,.071,steel,16);
    axle(b,s*.485,pressH,pressZ,.024,.054,c,14);
    axle(b,s*.499,pressH,pressZ,.013,.021,chrome,9);
    b.box(s*.178,.109,-.388,.205,.048,.253,iron);
    for(let i=0;i<5;i++)b.box(s*.177,.137,-.472+i*.039,.214,.009,.016,steel);
  }
  m.levers=mesh(m.group,mat,0,pressH,pressZ,g=>{
    for(const s of both){
      const x=s*.434;
      g.beam([x,0,0],[x,-lever+.177,0],.062,.081,steel);
      g.beam([x,-lever+.19,0],[s*.387,-lever-.066,0],.067,.073,iron);
      axle(g,s*.345,-lever,0,.14,.026,silver,10);
      g.cyl(s*pressX,-lever,0,.024,.024,.262,black,10);
      for(const d of both)g.cyl(s*pressX,-lever+d*.128,0,.026,.026,.018,c,10);
      g.box(x,-.248,-.043,.03,.352,.009,c);
    }
  });
  // Weight stack on the left of the seat. The pin lifts the selected
  // plates while the remainder stay on the lower stops.
  const X=-.733,Z=.328;
  b.box(-.276,.091,Z,1.341,.091,.157,steel);
  b.box(X,.13,Z,.443,.113,.397,iron);
  b.box(X,1.814,Z,.459,.171,.334,iron);
  b.box(X,1.808,Z+.175,.412,.092,.032,c);
  b.box(X*.5,1.828,Z,.769,.076,.079,steel);
  for(const s of both){
    b.box(X+s*.211,.971,Z-.051,.046,1.654,.108,steel);
    b.cyl(X+s*.105,.986,Z,.013,.013,1.624,chrome,9);
  }
  const weights=(g,start,end)=>{
    for(let j=start;j<end;j++){
      const y=.229+.091*j;
      g.box(X,y,Z,.369,.08,.209,black);
      g.in(X,y,Z,pi,()=>{
        g.box(0,0,.105,.312,.074,.012,j===start&&start>0?c:steel);
        g.panel(0,0,.114,.021,.033,black);
        words(g,-.117,0,.119,.068,.035,String(5*(10-j)),paper,1);
      });
    }
  };
  weights(b,0,6);
  m.stack=mesh(m.group,mat,0,0,0,g=>{
    weights(g,6,10);
    g.box(X,.778,Z-.15,.058,.045,.111,c);
    g.cyl(X,1.122,Z,.022,.022,.134,chrome,8);
  });
  m.cable=mesh(m.group,mat,X,1.754,Z,g=>g.box(0,-.5,0,.012,1,.012,black));
  axle(b,0,1.928,.372,.057,.086,iron,14);
  rod(b,[0,1.995,.37],[0,1.914,.051],.009,black);
}

// Animate in the station's frame. Grip and foot contacts are taken from the
// very same transforms that move the machine. A full cycle is 2π radians.
function poseRecord(){
  const point=()=>new T.Vector3();
  return {hip:point(),hands:[point(),point()],feet:[point(),point()],ankle:[0,0],
    lean:0,turn:0,roll:0,phase:0,effort:0};
}
function run(m,p,angle,e){
  const cycle=mod(angle/TAU,1),contact=.47-e*.097;
  m.belt.position.z=mod(cycle*beltTravel,beltPitch);
  const a=angle-contact*pi;
  let hip=.898-.019*e-.039*Math.cos(a*2);
  for(let i=0;i<2;i++){
    const s=both[i],t=mod(cycle-i*.5,1);
    const air=Math.max(0,(t-contact)/(1-contact));
    const swing=Math.sin(air*pi);
    const z=air?contact*.5*beltTravel*Math.cos(air*pi)+.052*Math.sin(air*TAU):
      beltTravel*(t-contact*.5);
    const lift=swing*swing*(.163+e*.237);
    const pitch=p.ankle[i]=-swing*swing*(.277+e*.522)*(1.14-air);
    p.feet[i].set(s*.106,beltY+.003+lift,z-.097);
    // Keep the planted ankle within the leg's reach at heel strike and
    // toe-off. The support foot moves at the belt's speed until release.
    const d=z-.097+.104*Math.sin(pitch)+.097*Math.cos(pitch);
    const y=.104*Math.cos(pitch)-.097*Math.sin(pitch)+lift;
    hip=Math.min(hip,y+Math.sqrt(.859**2-d*d));
  }
  p.hip.set(.019*Math.cos(a),beltY+hip,0);
  p.lean=.124+e*.093+.024*Math.cos(2*a);
  p.turn=.207*Math.sin(a);
  p.roll=.049*Math.cos(a);
}
function spin(m,p,angle,e){
  const s=Math.sin(angle),c=Math.cos(angle);
  m.flywheel.rotation.x=-4*angle;
  m.crank.rotation.x=-angle;
  p.hip.set(.014*c*e,bikeSeat+.109+.004*e*Math.sin(2*angle),.231);
  p.lean=.533+e*.109+.022*e*Math.cos(2*angle);
  p.roll=.025*c*e;
  for(let i=0;i<2;i++){
    const side=both[i],pedal=m.pedals[i];
    pedal.position.set(side*pedalX,crankY-side*crankR*s,-side*crankR*c);
    pedal.rotation.x=p.ankle[i]=-.079+.091*side*c;
    p.feet[i].copy(pedal.position);
    p.feet[i].y+=.013;
    p.hands[i].set(side*.224,1.192,-.421);
  }
}
function stroke(m,p,angle){
  // Legs, then hips, then arms on the drive. The sequence reverses during
  // recovery, letting the handle cross the knees before the seat comes in.
  const t=mod(angle/TAU,1),drive=t<.438;
  const u=drive?t/.438:(t-.438)/.562;
  const slide=drive?smoothstep(0,.682,u):1-smoothstep(.316,1,u);
  const back=drive?smoothstep(.226,.86,u):1-smoothstep(.08,.623,u);
  const pull=drive?smoothstep(.585,1,u):1-smoothstep(0,.331,u);
  p.hip.set(0,rowSeat+.102,.017+.472*slide);
  p.lean=.379-.601*back;
  m.seat.position.z=p.hip.z;
  m.flywheel.rotation.x=-6*angle;
  const z=p.hip.z-.406*Math.sin(p.lean)-.504+pull*.287;
  const y=.807+pull*.036-(drive?0:.086*Math.sin(pi*u));
  m.grip.position.set(0,y,z);
  const dy=y-m.chain.position.y,dz=z-m.chain.position.z;
  m.chain.rotation.x=-Math.atan2(dy,dz);
  m.chain.scale.z=Math.hypot(dy,dz);
  for(let i=0;i<2;i++){
    p.feet[i].set(both[i]*.136,rowHeel,rowFoot);
    p.ankle[i]=rowPitch;
    p.hands[i].set(both[i]*.204,y,z);
  }
}
function push(m,p,angle){
  const amount=.5-.5*Math.cos(angle),a=.027+.413*amount;
  m.levers.rotation.x=a;
  m.stack.position.y=.417*amount;
  m.cable.scale.y=1.754-1.189-m.stack.position.y;
  p.hip.set(0,.594,.111);
  p.lean=-.104+.034*amount;
  for(let i=0;i<2;i++){
    p.feet[i].set(both[i]*.182,.143,-.412);
    p.hands[i].set(both[i]*pressX,pressH-lever*Math.cos(a),pressZ-lever*Math.sin(a));
  }
}
const equipment={treadmill:[treadmill,run],bike:[bike,spin],rower:[rower,stroke],press:[press,push]};
function animate(m,angle,effort){
  const p=m.pose;
  p.effort=clamp(effort,0,1);p.phase=angle;
  if(m.meter)m.meter.scale.x=.052+.948*p.effort;
  equipment[m.id][1](m,p,angle,p.effort);
}

// Analytic two-link chains. Solving in the joint's scaled parent preserves
// the wardrobe's shoulder width, hips, sleeve length and hand placement.
const down=new T.Vector3(0,-1,0),hand=new T.Vector3(0,-.333,-.014);
const fingers=hand.clone().normalize(),line=new T.Vector3(),bend=new T.Vector3();
const rootInv=new T.Matrix4(),torsoInv=new T.Matrix4(),target=new T.Vector3(),direction=new T.Vector3();
const q1=new T.Quaternion(),ankle=new T.Quaternion(),hips=new T.Quaternion(),xAxis=new T.Vector3(1,0,0);
function solve(upper,lower,tip,dx,dy,dz){
  const a=-lower.position.y,b=tip?-tip.position.y:hand.length();
  line.subVectors(target,upper.position);
  const d=clamp(line.length(),Math.abs(a-b)+.0001,a+b-.000001);
  line.normalize();
  bend.set(dx,dy,dz);
  bend.addScaledVector(line,-line.dot(bend)).normalize();
  const along=(a*a+d*d-b*b)/(2*d);
  direction.copy(line).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
  q1.setFromUnitVectors(tip?down:fingers,line.multiplyScalar(d).sub(direction).normalize());
  upper.quaternion.setFromUnitVectors(down,direction.normalize());
  lower.quaternion.copy(upper.quaternion).invert().multiply(q1);
  if(tip)tip.quaternion.copy(q1).invert().multiply(ankle);
}
function train(m,actor,dt){
  const p=m.pose,run=m.id==='treadmill',rowing=m.id==='rower',press=m.id==='press';
  const {pelvis,chest,head}=actor;
  if(press){
    // Slide the padded back support to clear a worn backpack. Wardrobe
    // meshes already contain its actual depth for the selected body shape.
    const torso=actor.torso.geometry;
    if(!torso.boundingBox)torso.computeBoundingBox();
    m.backrest.position.z=clamp(torso.boundingBox.max.z*chest.scale.z-.108,0,.207);
  }
  actor.time+=dt;
  actor.place(m.cx,0,m.cz,m.a);
  actor.pivot.position.set(0,0,0);
  actor.pivot.rotation.set(0,0,0);
  actor.shadow.visible=true;
  actor.shadow.position.set(p.hip.x,run?beltY+.012:.032,p.hip.z);
  actor.shadow.material.opacity=run?.69:.36;
  pelvis.position.copy(p.hip);
  pelvis.rotation.set(0,-p.turn*.312,p.roll*.263);
  chest.rotation.set(-p.lean,p.turn,p.roll);
  head.rotation.set(.881*p.lean-.071,-.64*p.turn,-p.roll*.53);
  pelvis.updateMatrix();chest.updateMatrix();
  rootInv.copy(pelvis.matrix).invert();
  hips.copy(pelvis.quaternion).invert();
  torsoInv.multiplyMatrices(pelvis.matrix,chest.matrix).invert();
  for(let i=0;i<2;i++){
    const {arm,elbow,s}=actor.arms[i],{thigh,shin,foot}=actor.legs[i];
    ankle.setFromAxisAngle(xAxis,p.ankle[i]);
    target.set(0,.104,.097).applyQuaternion(ankle).add(p.feet[i]).applyMatrix4(rootInv);
    ankle.premultiply(hips);
    solve(thigh,shin,foot,s*(press?.154:.067),0,-1);
    if(run){
      const swing=s*Math.cos(p.phase-.274);
      arm.rotation.set(-.423+swing*(.559+p.effort*.163),0,s*(.168+.041*swing));
      elbow.rotation.set(1.165+p.effort*.213+.117*swing,0,-s*.128);
    }else{
      target.copy(p.hands[i]).applyMatrix4(torsoInv);
      solve(arm,elbow,null,s*(press?.846:rowing?.432:.559),press?-.417:rowing?-.428:-.862,.73);
    }
  }
}
function release(actor){
  actor.root.scale.setScalar(1);
  actor.shadow.visible=true;actor.shadow.position.set(0,.026,0);
  actor.pivot.position.set(0,0,0);
  for(const node of [actor.pivot,actor.pelvis,actor.chest,actor.head])node.rotation.set(0,0,0);
  for(const {arm,elbow} of actor.arms){
    arm.rotation.set(0,0,0);elbow.rotation.set(0,0,0);
  }
  for(const {thigh,shin,foot} of actor.legs){
    thigh.rotation.set(0,0,0);shin.rotation.set(0,0,0);foot.rotation.set(0,0,0);
  }
  actor.blend=0;
  actor.pose(0,0,false,0);
}

// Facility. Raised strips, speckled rubber tiles, timber, light baffles and
// the line of terracotta rooftops beyond the windows share the room batch.
function floorText(b,x,z,W,h,label,c){
  const n=b.p.length;
  words(b,0,0,0,W,h,label,c,1,1.66);
  for(let i=n;i<b.p.length;i+=3){
    b.p[i]+=x;b.p[i+2]=z-b.p[i+1];b.p[i+1]=.017;
    b.n[i+1]=127;b.n[i+2]=0;
  }
}
function flooring(g,b){
  const {sizeX:X,sizeZ:Z,width,depth,style:q}=g;
  b.box(0,-.103,0,width,.19,depth,0x293137);
  const r=rng(q.seed);
  for(let i=-9;i<9;i++)for(let j=-9;j<9;j++){
    const x=(i+.5)*X/9,z=(j+.5)*Z/9;
    const c=tint(0x424c53,.952+r()*.082);
    b.box(x,-.018,z,X/9-.008,.037,Z/9-.008,c,S.asphalt,.97);
  }
  // An indoor sprint strip provides a clear path between the four stations.
  b.box(0,.005,0,2.12,.009,depth,q.base);
  for(const s of both){
    b.box(s*.979,.012,0,.033,.004,depth,q.accent);
    b.box(s*1.038,.012,0,.012,.004,depth,steel);
    for(let i=-7;i<=7;i++){
      const W=(i%2?.054:.131);
      b.box(s*(.971-W*.5),.012,i,W,.005,.024,paper);
    }
    for(const z of [-5.91,-.129,4.994])for(let i=0;i<2;i++){
      b.beam([s*.19,.014,z+i*.118],[0,.014,z+i*.118-.107],.007,.054,q.accent);
    }
  }
  for(const s of both){
    // Timber platforms under the stretching rails and free-weight stands.
    for(let i=0;i<14;i++){
      const x=(5.498+i*.246)*s;
      for(let j=0;j<3;j++){
        b.box(x,.005,-4.748+j*3.364,.24,.011,3.349,tint(s<0?0xc68a5b:0x957962,.872+.22*r()),S.stucco);
      }
    }
    b.box(s*5.29,.007,-1.384,.052,.009,10.19,q.accent);
  }
  for(const m of g.machines){
    const W=m.id==='press'?2.37:2.16,D=m.id==='rower'?3.19:2.967;
    marker(b,m.cx,m.cz,W,D,q.accent);
    floorText(b,m.cx,m.cz+D/2+.299,W-.061,.171,'0'+m.index+'   '+m.label,paper);
    const y=.016,sign=Math.sign(m.cx);
    for(const side of both)b.beam([m.x-sign*.093,y,m.z+side*.095],[m.x+sign*.09,y,m.z],.006,.032,q.accent);
  }
}
function exterior(b,g){
  const q=g.style,r=rng(q.seed*7+113);
  const day=g.daylight,haze=tint(0x7ab8ee,.18+day*.98),light=tint(0xffebcc,.25+.75*day);
  b.face([-55,-27,-25],[55,-27,-25],[55,2,-25],[-55,2,-25],light);
  b.face([-55,2,-25],[55,2,-25],[55,16,-25],[-55,16,-25],[light,light,haze,haze]);
  b.box(0,-3.124,-11,53,.284,23,tint(0xa6a7a5,.354+day*.719));
  for(let j=-5;j<=5;j++){
    const x=j*4.68,z=-8.789-r()*4.017,H=.576+r()*3.526;
    const c=tint([0xf1d496,0xe9e5d7,0xf0d4c1,0xc0d4da,0xc49b85][(j+5)%5],.193+day*.836);
    b.box(x,(H-5)*.5,z,4.657,H+5,3.17,c);
    b.box(x,H-.1,z,4.735,.204,3.293,light);
    b.poly([[x-2.418,H],[x+2.418,H],[x+1.617,H+.658],[x-1.621,H+.658]],
      z,3.358,tint(0xbc5f3d,.21+day*.791),S.roof);
    b.box(x+1.2,H+.574,z,.352,1.088,.317,c);
    for(let level=0;level<2;level++)for(let side of [-1,0,1]){
      const u=x+side*1.416,Y=H-1.286-level*2.554;
      b.panel(u,Y,z+1.59,.929,1.438,light,S.window);
      b.box(u,Y-.761,z+1.661,1.077,.104,.229,light);
      if(!level&&j%3===0){
        b.box(u,Y-.73,z+1.795,1.359,.165,.639,steel);
        b.panel(u,Y-.255,z+2.12,1.3,.063,black);
        for(let i=-3;i<=3;i++)b.panel(u+.185*i,Y-.511,z+2.12,.029,.432,black);
      }
    }
  }
  for(let j=-3;j<=3;j++){
    const x=6.139*j-1.221;
    b.cyl(x,-1.504,-4.63,.105,.147,3.244,0x56493a,6);
    for(const t of [-1,0,1]){
      const c=tint([0x739c54,0x749343,0x6a8e49][t+1],.229+day*.793);
      b.ell(x+.931*t,.17+r()*.961,-4.716+r()*.447,1.268,1.51,1.289,k=>tint(c,.683+k*.09),8,5,.251);
    }
  }
}
function glazing(b,g,W,n,entry=false){
  const h=g.height;
  exterior(b,g);
  const sill=entry?.042:.473;
  if(!entry)b.box(0,.217,0,W,.513,.142,iron);
  b.box(0,h-.427,0,W,.922,.167,g.style.base);
  b.box(0,sill,.02,W,.096,.217,silver);
  b.pane(0,(sill+h-.88)/2,0,W,h-.88-sill);
  for(let j=0;j<=n;j++){
    const x=W*(j/n-.5);
    b.box(x,2.093,.037,.081,4.24,.146,iron);
    b.box(x+.039,2.117,.079,.011,4.173,.042,steel);
  }
  b.box(0,3.265,.032,W,.082,.147,iron);
  for(let k=0;k<2;k++)b.box(0,1.142+k*.066,.048,W,.026,.008,0xbfd2d3);
  if(!entry)return;
  b.box(0,2.442,.035,W,.119,.165,iron);
  for(let s of both){
    b.box(s*.197,1.2,.107,.041,.614,.062,silver);
    for(let t of both)b.box(s*.197,1.206+t*.248,.078,.041,.031,.18,silver);
  }
  b.box(0,2.82,.097,1.128,.388,.115,0x25855c);
  words(b,0,2.826,.164,.96,.158,'SAÍDA  ↓',paper,1);
}
function wallMark(b,q){
  // A graphic interpretation of Braga's twin bell towers, stair flights
  // and hills. All forms use the same local materials as the room itself.
  const c=q.accent;
  for(let i=0;i<2;i++)for(const s of both){
    const y=.691+i*.436;
    b.poly([[0,0],[s*8.83,0],[s*8.83,y+1.106],[s*7.45,y+1.136],
      [s*6.86,y+1.465],[s*4.65,y+.53],[s*3.42,y+.852],[0,y-.1]],
      .105-i*.011,.012,i?tint(q.base,1.52):tint(q.base,.789));
  }
  for(const s of both){
    const x=s*6.73;
    b.panel(x,2.843,.132,3.455,.066,c);
    words(b,x,3.236,.142,3.229,.394,s<0?'CARDIO':'FORÇA',paper,1,5.691);
    for(let i=0;i<7;i++){
      b.beam([s*(8.721-i*.514),1.103,.122],[s*(8.981-i*.514),1.586,.122],.052,.019,c);
    }
    for(let i=0;i<17;i++){
      const u=s*(4.966+i*.222);
      b.box(u,4.207,.128,.093,1.232,.105,tint(oak,i%2?1:.851));
    }
  }
  for(const s of both){
    const X=s*.296;
    b.box(X,3.984,.196,.134,.435,.071,c);
    b.poly([[X-.101,4.179],[X,4.427],[X+.101,4.179]],.188,.074,c);
    b.panel(X,4.049,.239,.045,.081,q.base);
    for(let i=0;i<3;i++){
      const y=3.804-i*.127,A=.437+i*.149;
      b.panel(s*(A-.16),y,.149,.346,.031,c);
      b.beam([A*s,y,.159],[(A-.23)*s,y-.126,.159],.038,.021,c);
    }
  }
  b.box(0,3.891,.174,.412,.246,.066,c);
  b.tri([-.236,4.023,.211],[.236,4.023,.211],[0,4.211,.211],c);
  b.panel(0,3.826,.216,.073,.12,q.base);
  words(b,0,2.883,.16,8.731,.578,q.name.toUpperCase(),paper,1,1.21);
  words(b,0,2.163,.164,2.897,.254,'BRAGA',c,1,16.33);
  for(const s of both)b.panel(s*2.823,2.163,.169,2.566,.018,c);
}
function roomShell(g,b){
  const {sizeX:X,sizeZ:Z,width,depth,height:H,style:q}=g;
  flooring(g,b);
  b.box(0,H+.051,0,width,.126,depth,0x18202a);
  b.box(0,H/2,-Z-.086,width,H,.179,q.base,S.stucco);
  b.in(0,0,-Z,0,()=>wallMark(b,q));
  b.in(-X,0,0,-pi/2,()=>glazing(b,g,depth,9));
  b.in(X,0,0,pi/2,()=>{
    b.box(0,H/2,-.067,depth,H,.145,tint(q.base,1.147));
    for(let j=0;j<33;j++)b.box(-3.976+j*.245,H/2,.055,.134,H,.101,tint(oak,j%2?.758:.641));
    for(const s of both){
      b.box(s*5.826,2.154,.043,3.232,3.565,.107,iron);
      b.in(s*5.826,2.154,.12,0,()=>{
        // Two screen-printed athletics panels, in the club's colours.
        const c=s<0?q.accent:q.second;
        b.panel(0,0,0,3.074,3.421,c);
        b.ell(-s*.212,.347,.013,1.125,1.125,.009,paper,30,8);
        for(let i=0;i<4;i++)b.beam([-1.526,-1.051-i*.177,.028],[1.526,.44-i*.177,.028],.083,.015,q.base);
        const stroke=(x,y,X,Y,r)=>{
          b.beam([s*x,y,.052],[s*X,Y,.052],r,.022,q.base);
          b.ell(s*x,y,.053,r/2,r/2,.017,q.base,9,5);
        };
        stroke(.28,.681,-.096,-.128,.391);
        stroke(.103,.668,-.598,.433,.155);stroke(-.598,.433,-.764,-.146,.146);
        stroke(.349,.529,.737,.233,.159);stroke(.737,.233,1.056,.697,.14);
        stroke(-.067,-.076,.705,-.406,.268);stroke(.705,-.406,1.141,-1.182,.187);
        stroke(-.066,-.114,-.518,-.784,.233);stroke(-.518,-.784,-1.184,-.68,.176);
        b.ell(s*.49,1.133,.057,.206,.246,.013,q.base,13,7);
      });
      b.box(s*5.826,3.933,.145,3.283,.048,.062,q.accent,S.lamp);
    }
  });
  const door=4.274;
  b.in(0,0,Z,pi,()=>{
    glazing(b,g,door,4,true);
    for(const s of both){
      const x=s*(X+door*.5)*.5;
      b.box(x,H/2,-.077,X-door*.5,H,.196,s>0?q.base:0xe7d5be);
      b.box(s*(door*.5+.087),H/2,.046,.183,H,.202,tint(q.base,.719));
      b.box(x,3.996,.04,X-door*.5,.204,.137,iron);
      b.box(x,.073,.062,X-door*.5,.156,.086,black);
    }
    words(b,-5.192,2.957,.056,5.219,.279,q.name.toUpperCase(),q.base,1,2.127);
    words(b,5.271,3.049,.068,4.217,.312,'CACIFOS',paper,1,4.481);
  });
  for(const s of both){
    rod(b,[s*4.795,H-.299,-Z],[s*4.795,H-.299,Z],.196,steel,14);
    for(let j=-5;j<=5;j++){
      const z=1.526*j;
      rod(b,[s*4.795,H-.299,z-.028],[s*4.795,H-.299,z+.028],.205,silver,13);
    }
    for(const x of [1.361,5.531,8.061])for(const z of [-5.765,-1.938,1.945,5.759]){
      const v=x*s,Y=H-.764;
      for(const d of both)b.cyl(v,H-.377,z+d*1.352,.011,.011,.744,steel,6);
      b.box(v,Y,z,.108,.107,3.234,black);
      b.box(v,Y-.048,z,.084,.032,3.191,strip,S.lamp);
    }
  }
  for(let j=-3;j<=3;j++){
    const z=j*2.516;
    b.box(0,H-.291,z,width,.291,.071,iron);
    b.box(0,H-.435,z,width,.041,.149,0x4c555a);
  }
}

function bottle(b,x,y,z,c){
  b.cyl(x,y+.122,z,.039,.037,.234,c,10);
  b.cyl(x,y+.239,z,.046,.039,.039,black,10);
  b.cyl(x,y+.268,z,.018,.018,.026,c,8);
  b.cyl(x,y+.133,z,.041,.041,.016,paper,10);
}
function weightsRack(b,q){
  for(const s of both){
    b.beam([s*1.711,.079,.337],[s*1.711,.987,-.239],.075,.07,steel);
    b.box(s*1.711,.072,0,.131,.123,.731,iron);
  }
  for(const j of [0,1]){
    const y=.429+j*.442,z=.102-j*.25;
    for(const s of both)b.box(0,y,z+s*.147,3.519,.077,.156,iron);
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.341,R=.078+.011*Math.floor(i/2)-.009*j;
      const Y=y+.028+R;
      rod(b,[x,Y,z-.184],[x,Y,z+.184],.021,chrome,7);
      for(const s of both){
        const Z=z+s*.168;
        rod(b,[x,Y,Z-.053],[x,Y,Z+.053],R,black,8);
        rod(b,[x,Y,Z+.054],[x,Y,Z+.061],R*.688,steel,8);
      }
      b.panel(x,Y,z+.23,.045,.009,q.accent);
    }
  }
}
function kettles(b,q){
  for(const s of both)b.box(s*.977,.258,0,.079,.489,.384,iron);
  b.box(0,.521,0,2.214,.063,.366,steel);
  for(let i=0;i<7;i++){
    const x=(i-3)*.297,u=.081+i*.007;
    b.ell(x,.545+u,0,u,u,u,i%2?steel:iron,9,5);
    b.arc(x,.552+u*1.775,0,.074,.025,.048,i%2?q.second:q.accent,9,.087);
  }
}
function rack(b,q){
  for(const s of both){
    b.box(s*.729,.102,0,.113,.142,1.718,steel);
    b.box(s*.729,1.303,-.199,.099,2.453,.098,iron);
    b.beam([s*.729,.166,-.776],[s*.729,.645,-.198],.075,.063,iron);
    for(let i=0;i<12;i++){
      const y=.458+i*.137;
      b.panel(s*.729,y,-.145,.021,.028,black);
    }
    b.box(s*.729,.842,.183,.068,.093,.825,q.accent);
    b.box(s*.729,1.438,-.116,.068,.059,.241,steel);
    for(let j=0;j<3;j++){
      const y=.393+.403*j;
      axle(b,s*.889,y,-.231,.313,.021,silver,8);
      for(let k=0;k<3;k++)axle(b,s*(.844+.063*k),y,-.231,.057,.171-j*.024,
        [iron,q.base,black][j],14);
    }
  }
  axle(b,0,2.388,-.169,1.563,.026,silver,9);
  axle(b,0,1.476,-.051,2.274,.019,chrome,12);
  for(const s of both){
    axle(b,s*.856,1.476,-.051,.045,.057,black,10);
    for(const k of [0,1,2])axle(b,s*(.925+.069*k),1.476,-.051,.062,k<2?.238:.183,k===1?iron:q.accent,20);
    axle(b,s*1.092,1.476,-.051,.048,.077,steel,12);
  }
}
function freeBench(b,q){
  feet(b,-.619,.571);feet(b,.584,.572);
  b.beam([0,.114,-.64],[0,.109,.593],.068,.064,steel);
  b.beam([0,.108,-.527],[0,.393,-.147],.057,.069,iron);
  b.beam([0,.103,.525],[0,.394,.422],.046,.058,steel);
  pad(b,0,.452,.411,.304,.101,.454,black);
  b.beam([0,.449,.162],[0,.847,-.746],.327,.104,iron);
  b.beam([0,.151,-.527],[0,.745,-.497],.051,.051,steel);
  axle(b,.077,.382,.123,.191,.042,q.accent,10);
}
function lockers(b,q){
  const n=10;
  b.box(0,1.212,-.04,4.604,2.364,.468,iron);
  for(let i=0;i<n;i++)for(let row=0;row<2;row++){
    const x=(i-4.5)*.457,y=.664+row*1.151;
    const c=i%4===0?q.accent:tint(oak,i%3?.928:1.074);
    b.box(x,y,.199,.441,1.128,.058,c);
    b.box(x+.139,y+.03,.238,.082,.135,.039,iron);
    b.panel(x+.145,y+.048,.261,.017,.024,mint);
    for(let j=-1;j<=1;j++)b.panel(x,y+.382+j*.041,.236,.234,.014,tint(c,.49));
    words(b,x-.157,y+.277,.245,.097,.058,String(10*row+i+1),black,1);
  }
}
function bench(b){
  for(const s of both){
    b.box(s*1.274,.223,0,.093,.421,.417,iron);
    b.box(s*1.274,.036,0,.204,.062,.561,black);
  }
  for(let i=-1;i<=1;i++)b.box(0,.462,i*.162,3.408,.087,.148,tint(oak,1-i*.069));
  bottle(b,-1.118,.511,-.051,mint);
  b.box(.722,.543,0,.499,.074,.357,paper);
  b.box(.72,.582,.029,.491,.022,.277,0xe6e1d6);
}
function reception(b,q){
  b.box(0,.562,0,3.714,1.051,.928,q.base);
  b.box(0,1.122,0,3.834,.098,1.018,oak);
  for(let i=0;i<31;i++)b.box(-1.741+i*.116,.543,.478,.053,.936,.078,tint(oak,i%2?.81:1));
  b.box(0,.692,.536,2.86,.418,.053,q.base);
  words(b,0,.699,.572,2.572,.219,q.name.toUpperCase(),paper,1);
  b.box(0,1.046,.484,3.636,.03,.046,q.accent,S.lamp);
  b.box(.724,1.193,-.065,.297,.023,.276,iron);
  b.box(.724,1.331,-.064,.052,.247,.043,black);
  b.box(.724,1.518,-.068,.576,.322,.032,iron);
  b.panel(.724,1.537,-.047,.102,.018,silver);
  b.box(-.489,1.241,.259,.166,.134,.178,black);
  b.panel(-.489,1.262,.353,.128,.056,mint);
  for(const s of both)bottle(b,-1.359+s*.072,1.179,.084,s>0?q.accent:chrome);
  for(let j=0;j<3;j++)b.box(-.914,1.184+.036*j,-.087,.352,.033,.251,j===1?q.second:paper);
}
function furnish(g,b){
  const q=g.style;
  const place=(kind,x,z,w,d,h,a,draw)=>{
    g.add(kind,x,z,w,d,h,a);
    b.in(x,0,z,a,()=>draw(b,q));
  };
  place('reception',5.273,5.831,3.846,1.026,1.647,pi,reception);
  place('lockers',-5.31,7.974,4.621,.594,2.432,pi,lockers);
  place('bench',-5.168,6.441,3.438,.571,.678,0,bench);
  place('rack',7.353,.211,2.279,1.769,2.529,pi/2,rack);
  place('bench',6.449,-3.559,.637,1.683,.877,pi/2,freeBench);
  for(const s of both)place('weights',s*4.596,-7.321,3.719,.851,1.177,0,weightsRack);
  place('weights',0,-7.267,2.244,.557,.942,0,kettles);
  for(const [x,z,r] of [[-7.868,-7.249,1.56],[7.821,-7.264,1.33],[-7.892,7.322,1.29],
      [7.984,6.461,1.385],[-7.962,3.476,1.135]]){
    g.add('plant',x,z,r*.514,r*.514,1.47*r);
    potPlant(b,x,.012,z,r,iron);
  }
  // Stretching area with cork mats, exercise balls and roller storage.
  for(let i=0;i<3;i++){
    const x=-6.842,z=-3.757+i*1.986;
    const col=i===1?q.base:0x435c68;
    b.box(x,.024,z,2.062,.019,.806,col);
    for(const s of both)b.box(x+s*.856,.035,z,.024,.004,.661,q.second);
    g.add('roller',x-.926,z,.258,.682,.237);
    rod(b,[x-.926,.132,z-.332],[x-.926,.132,z+.332],.105,i===1?q.accent:iron,14);
    rod(b,[x-.926,.132,z+.327],[x-.926,.132,z+.343],.056,black,12);
  }
  for(let j=0;j<4;j++){
    const r=.356-(j%2)*.049,x=-7.733+j*.691,z=2.499+.131*Math.sin(j);
    g.add('ball',x,z,r*1.97,r*1.97,r*2);
    b.ell(x,r+.009,z,r,r,r,[silver,q.accent,q.second,0x4d6371][j],16,8);
    b.cyl(x,.075,z,.224,.244,.092,iron,14);
  }
  for(let j=0;j<3;j++){
    const x=6.294+(j%2)*.911,z=2.931+.822*Math.floor(j/2),h=.483+.167*j;
    g.add('box',x,z,.713,.645,h);
    b.box(x,h*.5+.024,z,.712,h,.639,tint(oak,.876+j*.064));
    for(const a of [0,pi,-pi/2]){
      b.in(x,0,z,a,()=>{
        const front=a===-pi/2?.357:.321;
        b.box(0,h*.75,front,.209,.065,.012,black);
        b.panel(0,h*.75,front+.009,.187,.041,tint(oak,.354));
        words(b,0,h*.414,front+.013,.281,.112,String(45+j*15),black,1);
      });
    }
    for(const side of both)b.box(x+side*.328,h+.006,z,.019,.005,.593,0xd4aa83);
  }
}

// Bake soft floor contact into one small translucent layer. This also
// works on the software renderer, with no shadow map or extra light pass.
function floorLight(g){
  const W=640,H=608,u=W/g.width,v=H/g.depth;
  const data=new Uint8Array(W*H*4);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
    const x=(i+.5)/u,z=(j+.5)/v,index=(i+j*W)*4;
    const edge=Math.min(x,z,g.width-x,g.depth-z);
    const mullion=mod(z-x*.389,g.depth/9);
    const shade=Math.max(0,1-edge/.833)**2;
    const sun=smoothstep(.689,1.121,x)*(1-smoothstep(4.69,6.733,x))*
      smoothstep(.054,.171,Math.min(mullion,g.depth/9-mullion))*g.daylight;
    if(sun>shade){
      data[index]=255;data[index+1]=225;data[index+2]=168;data[index+3]=28*sun;
    }else{
      data[index]=13;data[index+1]=19;data[index+2]=27;data[index+3]=157*shade;
    }
  }
  const shade=(x,z,rx,rz,a)=>{
    const x0=(x+g.sizeX)*u,z0=(g.sizeZ-z)*v,U=rx*u,V=rz*v;
    for(let j=Math.max(0,Math.floor(z0-V));j<H&&j<z0+V;j++){
      for(let i=Math.max(0,Math.floor(x0-U));i<W&&i<x0+U;i++){
        const d=1-((i-x0)/U)**2-((j-z0)/V)**2;
        if(d<=0)continue;
        const k=(i+j*W)*4,weight=d*d*a,opacity=data[k+3]/255;
        const alpha=weight+opacity*(1-weight),f=weight/alpha;
        data[k]=mix(data[k],9,f);data[k+1]=mix(data[k+1],15,f);
        data[k+2]=mix(data[k+2],21,f);data[k+3]=255*alpha;
      }
    }
  };
  for(const p of g.parts){
    if(p.kind==='visitor')continue;
    const a=(p.x1-p.x0)/2,b=(p.z1-p.z0)/2;
    shade(p.x+.153,p.z+.05,a+.482,b+.588,.53);
    shade(p.x,p.z,a+.165,b+.247,.59);
  }
  for(const m of g.machines){
    const t=m.id==='treadmill'?.829:m.id==='bike'?.562:m.id==='rower'?.984:.472;
    for(const s of both)shade(m.cx,m.cz+s*t,.68,.257,.831);
  }
  const texture=new T.DataTexture(data,W,H);
  texture.colorSpace=T.SRGBColorSpace;
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false});
  const floor=new T.Mesh(new T.PlaneGeometry(g.width,g.depth),mat);
  floor.userData.ownMat=true;
  floor.rotation.x=-pi/2;floor.position.y=.034;
  floor.renderOrder=1;g.root.add(floor);
}
function person(g,mat,x,z,a,exercise,seed){
  // Visitors dress for a workout: sporty tops, shorts or joggers, trainers,
  // and no bag. Everything else about them stays random.
  const r=rng(hash(seed,17)),pick=list=>list[Math.floor(r()*list.length)];
  const actor=new Walker(mat,false,seed,{
    jacket:pick([2,3,6,8,12]),legwear:pick([0,2,3,6]),footwear:pick([0,4]),bag:1,headwear:pick([0,0,3]),beard:0
  });
  actor.place(x,.017,z,a);
  g.people.push({actor,exercise,x,z,a,t:1+seed%5});
  g.root.add(actor.root);
  g.add('visitor',x,z,.618,.586,1.714);
}
function idle(p,player,dt){
  p.t+=dt;
  const a=p.actor;
  a.pose(dt,0);
  if(!p.exercise){
    const dx=player.x-p.x,dz=player.z-p.z,close=dx*dx+dz*dz<4.2**2&&dz<0;
    a.head.rotation.y=close?-clamp(heading(dx,dz),-.591,.591):.227*Math.sin(p.t*.634);
    a.head.rotation.x=close?-.018:-.167+.078*Math.sin(p.t);
    for(const {arm,elbow,s} of a.arms){
      arm.rotation.x=.341+.094*s*Math.sin(2.81*p.t);
      elbow.rotation.x=1.179-.119*s*Math.sin(2.81*p.t);
    }
    return;
  }
  // Bodyweight squats on one of the mats. Flex both links together to
  // preserve a planted heel throughout the descent.
  const bend=.049+.354*(1-Math.cos(p.t*1.821));
  a.pelvis.position.y=.104+.863*Math.cos(bend);
  a.chest.rotation.x=-.452*bend;
  a.head.rotation.x=.423*bend;
  for(let i=0;i<2;i++){
    const {arm,elbow}=a.arms[i],{thigh,shin,foot}=a.legs[i];
    thigh.rotation.x=bend;shin.rotation.x=-2*bend;foot.rotation.x=bend;
    arm.rotation.x=.217+2.108*bend;elbow.rotation.x=.191;
  }
}

const layout=[
  ['treadmill','Treadmill','PASSADEIRA',-2.968,2.053,0,-1.914,-.234,.986,2.229,1.502],
  ['bike','Exercise bike','BICICLETA',-2.968,-2.411,0,-1.237,-.218,.831,1.544,1.409],
  ['rower','Rowing machine','REMO',2.968,-2.411,pi,1.265,-.292,.841,2.638,1.246],
  ['press','Chest press','PEITORAL',2.968,2.053,pi,-.486,-.21,1.567,1.418,2.039],
];
export class Gym{
  constructor(materials,s){
    this.s=s;this.style=style(s);
    this.daylight=materials.uniforms?.daylight?.value??1;
    this.width=17.8;this.depth=16.8;this.height=5.04;
    this.sizeX=this.width/2;this.sizeZ=this.depth/2;
    this.spawn={x:0,z:5.753,a:0};this.exit={x:0,z:this.sizeZ-.671};
    this.parts=[];this.people=[];this.machines=[];this.lights=[];
    this.active=null;this.actor=null;
    this.scene=new T.Scene();
    this.scene.background=new T.Color(0x9ccadc).multiplyScalar(.164+.891*this.daylight);
    this.scene.fog=new T.FogExp2(0xccc6a9,.007);
    this.root=new T.Group();
    this.scene.add(this.root);
    const b=new Fittings(),q=this.style;
    for(const [id,name,label,cx,cz,a,yaw,pitch,w,d,h] of layout){
      const group=new T.Group();
      group.position.set(cx,0,cz);group.rotation.y=-a;group.name=name;
      this.root.add(group);
      const m={id,name,label,cx,cz,a,yaw,pitch,group,pose:poseRecord(),
        x:Math.sign(cx)*1.721,z:cz+.091,index:this.machines.length+1};
      this.machines.push(m);
      // The press's weight stack sits to the left of the training position.
      const offset=id==='press'?.223:0;
      this.add('machine',cx+offset,cz,w,d,h,a,{station:m});
      b.in(cx,0,cz,a,()=>equipment[id][0](b,m,materials.main,q));
      animate(m,0,0);
    }
    this.counter=this.machines[0];
    roomShell(this,b);furnish(this,b);floorLight(this);
    b.finish(this.root,materials.main);
    person(this,materials.main,4.563,6.977,0,false,(q.seed>>>0)%951+34);
    person(this,materials.main,-6.571,-1.771,pi/2,true,(q.seed>>>0)%571+619);
    const ambient=new T.HemisphereLight(0xfffcf4,0xc0c7d4,1.725);
    const key=new T.DirectionalLight(0xfff2d9,.779+this.daylight*.854);
    key.position.set(-5.628,5.045,2.412);
    const fill=new T.DirectionalLight(0xc8e0ff,.684);
    fill.position.set(3.233,4.174,-4.973);
    this.root.add(ambient,key,fill);
    for(const z of both){
      const light=new T.PointLight(0xfff0d7,7.613,9.33,1.839);
      light.position.set(.079,3.966,z*2.813);
      this.root.add(light);
    }
    this.update(0);
  }
  // These are the same footprints, rounded sweep and walk camera as shops.
  add(...args){return InteriorSpace.prototype.add.apply(this,args)}
  move(...args){return InteriorSpace.prototype.move.apply(this,args)}
  update(dt,player=this.spawn){
    for(const p of this.people)idle(p,player,dt);
  }
  exercise(machine,walker,localPlayer,dt=0,phase=0,effort=0){
    if(this.active&&(machine!==this.active||walker!==this.actor)){
      const m=this.active;
      animate(m,0,0);
      if(m.backrest)m.backrest.position.z=0;
      release(this.actor);
      this.actor.root.scale.copy(this.scale);
      const a=heading(m.cx-m.x,m.cz-m.z);
      Object.assign(localPlayer,{x:m.x,z:m.z,a,v:0,jump:0});
      this.actor.place(m.x,0,m.z,a);
      this.actor=this.active=null;this.boom=null;
    }
    if(!machine)return;
    const m=machine;
    if(!this.active){
      this.active=m;this.actor=walker;this.scale=walker.root.scale.clone();
      walker.root.scale.setScalar(1);
    }
    animate(m,phase,effort);
    train(m,walker,dt);
    const hip=m.pose.hip,c=Math.cos(m.a),s=Math.sin(m.a);
    Object.assign(localPlayer,{x:m.cx+c*hip.x-s*hip.z,z:m.cz+s*hip.x+c*hip.z,a:m.a,v:0,jump:0});
  }
  camera(camera,player,yaw,pitch,mode=0,zoom=1,dt=0,snap=false){
    if(!this.active)return InteriorSpace.prototype.camera.call(this,camera,player,yaw,pitch,mode,zoom,dt,snap);
    const m=this.active,first=mode===1,far=mode===2;
    const fov=clamp((first?69:far?65:57)+Math.max(0,1-camera.aspect)*29,53,84);
    if(Math.abs(camera.fov-fov)>.01||camera.near!==.045){
      camera.fov=fov;camera.near=.045;camera.updateProjectionMatrix();
    }
    if(first){
      const eye=camera.position.set(0,.154,-.118);
      this.actor.head.localToWorld(eye);
      camera.rotation.set(pitch,-yaw,0,'YXZ');
      return false;
    }
    const distance=(far?3.918:2.908)*zoom*Math.max(1,.803/Math.max(.487,camera.aspect));
    const y=m.id==='rower'?.746:m.id==='press'?1.017:m.id==='bike'?.944:1.074;
    const dx=-Math.sin(yaw)*Math.cos(pitch)*distance,dz=Math.cos(yaw)*Math.cos(pitch)*distance;
    const X=this.sizeX-.423,Z=this.sizeZ-.423;
    const x=m.cx,z=m.cz;
    let f=Math.min(1,dx===0?1:((dx>0?X:-X)-x)/dx,dz===0?1:((dz>0?Z:-Z)-z)/dz);
    for(const p of this.parts){
      if(p.station===m||p.h<y-.1)continue;
      const t=entry(p,x,z,dx,dz);
      if(t<f&&y-t*Math.sin(pitch)*distance<p.h+.211)f=t;
    }
    const Y=clamp(y-Math.sin(pitch)*distance*f,.312,this.height-.556);
    camera.position.set(x+f*dx,Y,z+f*dz);
    camera.lookAt(x,y,z);
    return true;
  }
  map(ctx){
    const q=this.style;
    ctx.save();
    ctx.fillStyle='#36444b';ctx.fillRect(-this.sizeX,-this.sizeZ,this.width,this.depth);
    ctx.strokeStyle='#e7e0d1';ctx.lineWidth=.172;
    ctx.strokeRect(-this.sizeX,-this.sizeZ,this.width,this.depth);
    ctx.fillStyle='#1f3038';ctx.fillRect(-1.013,-this.sizeZ,2.026,this.depth);
    for(const p of this.parts){
      if(p.kind==='visitor')continue;
      ctx.fillStyle=p.station?'#'+q.accent.toString(16).padStart(6,'0'):p.kind==='plant'?'#86b78d':'#788890';
      ctx.fillRect(p.x0,p.z0,p.x1-p.x0,p.z1-p.z0);
    }
    ctx.fillStyle='#9dded2';
    ctx.fillRect(-1.063,this.sizeZ-.116,2.126,.263);
    ctx.restore();
  }
  dispose(){
    if(this.actor){
      release(this.actor);this.actor.root.scale.copy(this.scale);
      this.active=this.actor=null;
    }
    for(const p of this.people)p.actor.shadow.material.dispose();
    disposeObject(this.root);
    this.people.length=0;
  }
}
function entry(p,x,z,dx,dz){
  let a=0,b=1;
  for(const [lo,hi,o,d] of [[p.x0,p.x1,x,dx],[p.z0,p.z1,z,dz]]){
    if(Math.abs(d)<1e-8){
      if(o<lo-.182||o>hi+.182)return 1;
    }else{
      const t=(lo-.182-o)/d,u=(hi+.182-o)/d;
      a=Math.max(a,Math.min(t,u));b=Math.min(b,Math.max(t,u));
      if(a>b)return 1;
    }
  }
  return Math.max(.227,a);
}
