import * as T from 'three';
import {Batch,tint} from './geometry.js';
import {shadowBlob} from './actors.js';
import {S} from './surfaces.js';
import {words} from './lettering.js';
import {TAU,clamp,smoothstep,mix,approach,damp,mod,angDamp} from './math.js';
export {rideCycle,dismountCycle} from './cycleposes.js';

// Wheel stations, hand grips, pegs and camera coordinates are all in the
// same frame as the player model. The forward axis points along negative Z.
export const CYCLES=[
  {name:'Bravio 800',tag:'Motorcycle',kind:'motorcycle',bike:true,price:0,
    w:.814,len:2.038,roof:1.174,hood:1.003,front:.704,rear:.700,tyre:.315,
    top:50.5,accel:11.83,grip:9.78,eyeY:1.47,eyeZ:-.228,
    lock:.565,yaw:2.64,side:34,brake:18.4,coast:1.46,drag:.00234,bank:.602},
  {name:'Lima Cross',tag:'Bicycle',kind:'bicycle',bike:true,price:0,
    w:.672,len:1.766,roof:1.061,hood:1.154,front:.538,rear:.529,tyre:.344,
    top:13.33,accel:3.26,grip:13.2,eyeY:1.584,eyeZ:-.216,
    lock:.741,yaw:2.37,side:15.9,brake:7.82,coast:.253,drag:.0081,bank:.464},
  {name:'Faísca E',tag:'Electric scooter',kind:'scooter',bike:true,price:0,
    w:.568,len:1.201,roof:1.199,hood:1.302,front:.46,rear:.454,tyre:.133,
    top:6.944,accel:2.92,grip:16.5,eyeY:1.765,eyeZ:-.166,
    lock:.816,yaw:2.46,side:10.73,brake:6.65,coast:.763,drag:.008,bank:.294}
];

function yawAt(spec,speed){
  // Bound both the turning circle at walking speed and lateral acceleration
  // at full speed. This keeps small joystick corrections predictable.
  const geometry=Math.abs(speed)*Math.tan(spec.lock)/(spec.front+spec.rear);
  return Math.min(geometry,spec.yaw/Math.hypot(1,spec.yaw*speed/spec.side));
}

export function cycleDynamics(v,input,dt){
  const {spec}=v,cycle=spec.kind==='bicycle',moto=spec.kind==='motorcycle';
  const power=clamp((input.forward||0)-(input.back||0),-1,1);
  const sprint=cycle&&!!input.sprint;
  const target=clamp(input.turn||0,-1,1);
  let speed=v.speed;
  const brake=input.brake>0,opposing=power*speed<-.015;
  const centering=!target||Math.sign(target)!==Math.sign(v.steer);
  const steer=approach(v.steer,target,(centering?8.45:moto?4.7:5.74)*dt);
  const pitch=clamp(v.grade??v.root?.rotation.x??0,-.31,.31);
  v.throttle=!opposing&&!brake?Math.max(0,power):0;
  v.pedalling=cycle&&v.throttle>0;
  v.sprinting=v.pedalling&&sprint;
  if(brake||opposing){
    speed=approach(speed,0,dt*spec.brake*(brake?1.13:Math.max(.24,Math.abs(power))));
  }else if(power<0){
    // Riders can shuffle backwards out of a tight space.
    speed=approach(speed,(moto?2.19:1.42)*power,dt*3.35);
  }else if(power>0){
    const limit=cycle&&!sprint?9.47:spec.top;
    const drive=spec.accel*(sprint?1.39:1)*(1-.59*clamp(speed/limit,0,1)**1.62);
    const hill=clamp(7.85*Math.sin(pitch),-1.42,drive*.70);
    speed=speed>limit?approach(speed,limit,dt*1.35):Math.min(limit,speed+dt*power*(drive-hill));
  }else{
    const coast=spec.coast+spec.drag*speed*speed;
    const hill=7.85*Math.sin(pitch)*smoothstep(.15,1.92,speed);
    speed=clamp(approach(speed-dt*hill,0,coast*dt),-2.2,spec.top);
  }
  if(v.offroad&&moto&&speed>18.6)speed=approach(speed,18.6,dt*15.3);
  const rate=steer*Math.sign(speed)*yawAt(spec,speed);
  const slip=rate*smoothstep(3,spec.top,Math.abs(speed))*(brake?.153:.044);
  const slide=damp(v.slide,slip,brake?7.3:spec.grip,dt);
  return {speed,steer,slide,a:v.a+rate*dt,braking:brake||opposing};
}

// Support a pedestrian on the saddle or deck. Narrow wheel ends follow
// the crown of the tyres.
export function cycleTop(spec,z){
  const axle=z<0?-spec.front:spec.rear;
  const h=spec.tyre+Math.sqrt(Math.max(0,spec.tyre**2-(z-axle)**2));
  if(spec.kind==='motorcycle'){
    if(z<-.721||z>.829)return h;
    if(z<-.302)return .921;
    if(z<.047)return .942;
    return z<.338?.795:.895;
  }
  if(spec.kind==='bicycle'){
    if(z<-.595||z>.338)return h;
    if(z<-.315)return 1.013;
    if(z>.065)return .944;
    return .815;
  }
  if(z<-.338||z>.316)return Math.max(h,.249);
  return .164;
}

const tyre=0x1d2126,tread=0x343941,black=0x17212b,ink=0x0d151e;
const dark=0x35424f,alloy=0xc4d0d5,steel=0x808d97,white=0xf7f0de;
const brass=0xe6a13d,amber=0xff9527,red=0xfc311f,glass=0x254556;
const up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0);
const sides=[-1,1];
function joint(parent,x,y,z){
  const g=new T.Group();
  g.position.set(x,y,z);parent.add(g);return g;
}

// Round tubes and cables can point along an arbitrary 3D vector.
function tube(b,p,q,r,c,n=7,end=r,cap=false){
  const axis=new T.Vector3(...q).sub(new T.Vector3(...p)).normalize();
  const u=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.96?right:up).normalize();
  const v=new T.Vector3().crossVectors(axis,u);
  let A,B;
  for(let i=0;i<=n;i++){
    const a=TAU*i/n,x=Math.cos(a),y=Math.sin(a);
    const dx=u.x*x+v.x*y,dy=u.y*x+v.y*y,dz=u.z*x+v.z*y;
    const C=[p[0]+r*dx,p[1]+r*dy,p[2]+r*dz],D=[q[0]+end*dx,q[1]+end*dy,q[2]+end*dz];
    if(i){
      b.face(A,C,D,B,c);
      if(cap){b.tri(p,C,A,c);b.tri(q,B,D,c)}
    }
    A=C;B=D;
  }
}
function cable(b,points,width=.003,color=ink){
  for(let i=1;i<points.length;i++)tube(b,points[i-1],points[i],width,color,4);
}
const radial=(x,r,t)=>[x,r*Math.cos(t),r*Math.sin(t)];
function rim(b,profile,n=20){
  for(let i=1;i<profile.length;i++){
    const [x,r,c]=profile[i],[u,s]=profile[i-1];
    let A=radial(u,s,0),B=radial(x,r,0);
    for(let j=1;j<=n;j++){
      const angle=TAU*j/n,C=radial(u,s,angle),D=radial(x,r,angle);
      b.face(A,B,D,C,c);A=C;B=D;
    }
  }
}
function rotor(b,x,r,w,detail,n){
  const inner=r*.726;
  rim(b,[[x-w,inner],[x-w,r,steel],[x+w,r,alloy],[x+w,inner,alloy],[x-w,inner,steel]],n);
  for(let i=0;i<6;i++){
    const a=TAU*i/6;
    b.face(radial(x,r*.233,a-.194),radial(x,r*.233,a+.194),
           radial(x,inner+.006,a+.351),radial(x,inner+.006,a-.055),steel);
    if(detail)for(let j of [-1,0,1]){
      const t=a+j*.336;
      const X=x+Math.sign(x)*(w+.0008);
      b.face(radial(X,r*.781,t),radial(X,r*.781,t+.066),
             radial(X,r*.954,t+.158),radial(X,r*.954,t+.092),dark);
    }
  }
}

function motorWheel(b,front,detail){
  const w=front?.064:.093,n=detail?32:16;
  rim(b,[[-w*.69,.201],[-w,.245,tyre],[-w*.92,.28,tread],[-w*.628,.306,tyre],
         [-w*.262,.315,tyre],[w*.262,.315,tyre],[w*.628,.306,tyre],
         [w*.92,.28,tyre],[w,.245,tread],[w*.69,.201,tyre]],n);
  rim(b,[[-w*.722,.19],[-w*.844,.199,steel],[-w*.789,.218,black],
         [w*.789,.218,black],[w*.844,.199,black],[w*.722,.19,steel],
         [-w*.722,.19,dark]],n);
  for(let s of sides){
    const x=s*w*.839;
    if(detail)for(let j=0;j<20;j++){
      const a=TAU*j/20;
      b.face(radial(w*s*.106,.3162,a-.062),radial(w*s*.106,.3162,a-.043),
             radial(w*s*.702,.3034,a+.072),radial(w*s*.702,.3034,a+.025),tread);
    }
    if(detail)rim(b,[[x,.202],[x,.21,brass]],n);
  }
  tube(b,[-.094,0,0],[.094,0,0],.059,dark,detail?14:7,.059,true);
  for(let i=0;i<5;i++){
    const a=TAU*i/5;
    for(let s of sides){
      const offset=s*(.092+.18)*.5;
      b.beam(radial(0,.041,a),radial(0,.203,a+offset),.029,.025,tint(dark,1.25));
      if(detail)b.beam(radial(w*.19,.053,a),radial(w*.19,.188,a+offset),.011,.023,steel);
    }
  }
  rotor(b,-.068,front?.147:.118,.006,detail,n);
  if(front)rotor(b,.068,.147,.006,detail,n);
  else rotor(b,.092,.13,.01,false,n);
}

function lightWheel(b,front,detail,scooter){
  const n=detail?28:14;
  if(scooter){
    rim(b,[[-.035,.069],[-.038,.106,tyre],[-.028,.13,tread],[-.015,.133,tyre],
           [.015,.133,tyre],[.028,.13,tyre],[.038,.106,tread],[.035,.069,tyre]],n);
    tube(b,[-.036,0,0],[.036,0,0],.089,dark,n,.089,true);
    for(let s of sides)rim(b,[[s*.037,.075],[s*.037,.083,steel]],n);
    if(!front)rotor(b,-.045,.067,.002,detail,n);
    if(detail)for(let i=0;i<8;i++){
      const a=i/8*TAU;
      b.beam(radial(.037,.013,a),radial(.037,.065,a+.32),.004,.012,black);
    }
    return;
  }
  rim(b,[[-.016,.303],[-.021,.319,tyre],[-.019,.334,tyre],[-.007,.344,tread],
         [.007,.344,tread],[.019,.334,tyre],[.021,.319,tyre],[.016,.303,tyre]],n);
  rim(b,[[-.016,.319],[-.014,.29,black],[.014,.29,dark],[.016,.319,black]],n);
  for(let s of sides){
    const x=s*.0212;
    if(detail)rim(b,[[x,.317],[x,.33,0xd4a868]],n);
    for(let i=0;i<(detail?12:7);i++){
      const a=TAU*i/(detail?12:7);
      const p=radial(s*.032,.018,a+s*.677),q=radial(s*.008,.296,a);
      b.beam(p,q,.004,.004,steel);
    }
    if(detail)rim(b,[[s*.016,.291],[s*.016,.297,alloy]],n);
  }
  tube(b,[-.064,0,0],[.064,0,0],.024,dark,10,.024,true);
  rotor(b,-.043,.084,.003,detail,n);
  if(detail){
    b.box(0,.227,0,.026,.032,.081,amber);
    b.box(0,-.227,0,.026,.032,.081,amber);
    b.box(0,0,.272,.011,.011,.048,alloy);
  }
}

// Loft a chamfered section from front to rear. Each station is
// [longitudinal offset, underside, crown, half width].
function shell(b,rows,color,crown=tint(color,1.08)){
  let prev;
  for(let [z,low,high,x] of rows){
    const h=high-low;
    const ring=[[-x*.65,low,z],[-x,low+h*.29,z],[-x,low+h*.67,z],[-x*.704,high-h*.05,z],
                [0,high,z],[x*.704,high-h*.05,z],[x,low+h*.67,z],[x,low+h*.29,z],[x*.65,low,z]];
    if(prev)for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      const c=i===3||i===4?crown:i===8||i===0||i===7?tint(color,.719):color;
      b.face(prev[i],prev[j],ring[j],ring[i],c);
    }
    prev=ring;
  }
}
function mudguard(b,y,z,r,w,start,end,c,n=13){
  let row;
  for(let i=0;i<=n;i++){
    const t=mix(start,end,i/n),u=Math.sin(t),v=Math.cos(t);
    const next=[[-w,y+(r-.032)*v,z+(r-.032)*u],[-w*.83,y+r*v,z+r*u],[0,y+(r+.01)*v,z+(r+.01)*u],
                [w*.83,y+r*v,z+r*u],[w,y+(r-.032)*v,z+(r-.032)*u]];
    if(i)for(let j=0;j<4;j++)b.face(row[j],row[j+1],next[j+1],next[j],j===0||j===3?tint(c,.83):c);
    row=next;
  }
}

function motorcycle(b,f,state,c,detail,slider,swing){
  const shaded=tint(c,.72),hot=tint(c,1.26),bronze=0xad7649;
  // Tank, stepped saddle and pillion pad.
  shell(b,[[-.446,.71,.787,.018],[-.377,.65,.928,.129],[-.229,.656,.966,.191],
           [-.089,.676,.932,.192],[.043,.703,.794,.11],[.107,.712,.744,.026]],c);
  shell(b,[[-.017,.704,.745,.021],[.079,.724,.792,.109],[.236,.731,.786,.15],
           [.352,.759,.869,.152],[.498,.77,.886,.149],[.666,.826,.906,.105],[.709,.846,.852,.007]],black,dark);
  shell(b,[[.048,.572,.718,.025],[.194,.593,.749,.152],[.453,.676,.814,.175],
           [.678,.766,.874,.134],[.806,.793,.879,.089],[.816,.852,.858,.009]],c);
  shell(b,[[.357,.814,.875,.053],[.438,.823,.888,.133],[.584,.853,.914,.125],
           [.697,.854,.903,.08],[.724,.867,.871,.01]],ink,dark);
  b.cyl(0,.962,-.2,.059,.059,.014,alloy,12);
  b.cyl(0,.971,-.2,.041,.041,.009,black,12);
  b.box(0,.977,-.2,.027,.005,.046,steel);
  if(detail)for(let i=0;i<6;i++)b.cyl(.05*Math.cos(i*TAU/6),.971,-.2+.05*Math.sin(i*TAU/6),.003,.003,.006,dark,5);
  // Exposed power unit between the twin frame spars.
  b.box(0,.458,.046,.277,.235,.38,black);
  b.box(0,.398,.087,.313,.163,.373,dark);
  b.box(0,.581,-.327,.289,.261,.046,black);
  const finCount=detail?13:4;
  for(let j=0;j<finCount;j++)b.box(0,.46+.235*j/finCount,-.351,.253,.006,.009,steel);
  for(let s of sides){
    const rear=[s*.127,.315,.7];
    // Tapered rear swing arm, twin cylinders and side covers.
    swing.beam([s*.143,.394,.153],rear,.092,.064,dark);
    swing.beam([s*.143,.41,.122],[s*.128,.455,.503],.055,.046,dark);
    swing.beam([s*.128,.455,.503],rear,.059,.052,dark);
    swing.beam([s*.129,.315,.7],[s*.103,.58,.739],.016,.016,black);
    tube(swing,[s*.116,.315,.7],[s*.16,.315,.7],.042,steel,8,.029,true);
    tube(b,[s*.066,.413,-.062],[s*.066,.683,-.191],.077,dark,8,.085);
    tube(b,[s*.068,.432,.022],[s*.068,.676,.114],.077,dark,8,.087);
    if(detail)for(let j=0;j<6;j++){
      const y=.5+j*.025;
      b.box(s*.114,y,-.079-j*.012,.082,.01,.139,steel);
      b.box(s*.114,y,.031+j*.009,.082,.01,.157,steel);
    }
    tube(b,[s*.14,.414,.056],[s*.173,.414,.056],.112,dark,14,.109,true);
    tube(b,[s*.174,.414,.056],[s*.185,.414,.056],.085,bronze,14,.079,true);
    if(detail)for(let j=0;j<6;j++){
      const a=j*TAU/6;
      b.ell(s*.187,.414+.09*Math.sin(a),.056+.09*Math.cos(a),.007,.009,.009,alloy,5,3);
    }
    tube(b,[s*.119,.769,-.359],[s*.154,.466,.172],.035,shaded,6,.044);
    tube(b,[s*.148,.482,.182],[s*.133,.756,.582],.026,dark,6,.022);
    tube(b,[s*.146,.724,.389],[s*.146,.562,.286],.018,steel,6);
    tube(b,[s*.11,.745,-.36],[s*.165,.548,-.327],.027,shaded);
    tube(b,[s*.161,.537,-.333],[s*.147,.477,.139],.018,shaded);
    tube(b,[s*.154,.365,.221],[s*.278,.365,.221],.015,steel,6,.018,true);
    tube(b,[s*.163,.369,.221],[s*.17,.498,.175],.021,alloy);
    // Folded side shrouds, cutaway lower cowl and a twin slash graphic.
    const nose=[s*.124,.876,-.444],lip=[s*.198,.739,-.41],seat=[s*.17,.641,-.018];
    b.tri(nose,lip,[s*.212,.828,-.203],hot);
    b.face(lip,[s*.212,.828,-.203],[s*.19,.779,-.04],seat,c);
    b.tri(lip,[s*.179,.552,-.278],seat,shaded);
    b.tri([s*.209,.769,-.368],[s*.217,.804,-.26],[s*.207,.69,-.105],white);
    b.tri([s*.207,.721,-.34],[s*.211,.736,-.289],[s*.199,.679,-.154],black);
    if(detail)for(let i=0;i<3;i++){
      const y=.637+i*.026,z=-.317+i*.014;
      b.beam([s*.198,y,z],[s*.193,y-.017,z+.066],.013,.011,black);
    }
    b.face([s*.127,.184,-.237],[s*.156,.279,-.309],[s*.15,.261,.136],[s*.103,.194,.08],shaded);
    b.tri([s*.164,.294,-.34],[s*.164,.246,-.111],[s*.173,.317,-.127],c);
    b.tri([s*.157,.794,.385],[s*.175,.774,.532],[s*.124,.841,.724],white);
    b.beam([s*.128,.775,.583],[s*.126,.838,.722],.017,.025,steel);
    b.beam([s*.055,.759,.738],[s*.172,.767,.783],.024,.019,black);
    b.tri([s*.153,.759,.606],[s*.143,.788,.645],[s*.116,.817,.701],black);
    b.box(s*.173,.766,.788,.063,.029,.03,amber,S.lamp);
    // Header pipes curve under the engine.
    let p=[s*.076,.6,-.237];
    for(let q of [[s*.095,.519,-.286],[s*.095,.322,-.281],[s*.077,.229,-.174],[.128,.237,.242]]){
      tube(b,p,q,.026,bronze,detail?9:5);p=q;
    }
  }
  tube(b,[.104,.227,.162],[.191,.298,.408],.035,0x80624d);
  tube(b,[.194,.296,.39],[.217,.52,.755],.063,steel,10,.086,true);
  tube(b,[.213,.467,.68],[.218,.529,.769],.09,dark,10,.077,true);
  tube(b,[.218,.526,.768],[.218,.542,.787],.056,ink,10,.056,true);
  b.beam([.258,.337,.454],[.291,.454,.66],.021,.067,alloy);
  tube(b,[0,.396,.364],[0,.656,.271],.043,brass);
  if(detail)for(let i=0;i<9;i++)b.cyl(0,.401+i*.024,.364-i*.0086,.058,.058,.013,brass,9);
  swing.beam([-.094,.22,.209],[-.092,.195,.699],.017,.015,steel);
  swing.beam([-.094,.458,.209],[-.092,.44,.699],.017,.015,steel);
  mudguard(swing,.315,.7,.356,.108,-1.202,.277,black,detail?11:5);
  b.box(0,.822,.811,.177,.045,.02,red,S.lamp);
  b.beam([0,.777,.658],[0,.679,.888],.042,.029,ink);
  b.box(0,.638,.882,.213,.134,.019,black);
  b.panel(0,.638,.895,.204,.119,white,S.number);
  // Fork, front fairing and angular clear-lens headlamps.
  mudguard(slider,.315,-.704,.347,.089,-1.005,1.124,c,detail?14:7);
  for(let sign of sides){
    const A=[sign*.096,.315,-.704],B=[sign*.096,.633,-.563],D=[sign*.096,.931,-.423];
    tube(slider,A,B,.028,alloy);tube(f,B,D,.039,brass,9,.039,true);
    if(detail){
      tube(f,[sign*.096,.665,-.548],[sign*.096,.684,-.539],.041,black,8);
      tube(f,[sign*.096,.886,-.445],[sign*.096,.914,-.431],.042,steel,8);
    }
    tube(slider,[sign*.071,.315,-.704],[sign*.124,.315,-.704],.036,steel,8,.029,true);
    slider.beam(A,[sign*.096,.512,-.621],.048,.061,black);
    slider.box(sign*.082,.379,-.576,.051,.121,.047,brass);
    slider.box(sign*.103,.512,-.621,.016,.076,.033,amber,S.lamp);
    const x=sign;
    f.tri([x*.111,.681,-.634],[x*.151,.877,-.555],[x*.107,.883,-.7],c);
    f.tri([0,.694,-.674],[x*.117,.719,-.661],[x*.132,.906,-.657],ink);
    f.beam([x*.031,.785,-.699],[x*.125,.848,-.677],.034,.035,0xfff9d9,S.lamp);
    f.beam([x*.132,.835,-.579],[x*.21,.849,-.57],.016,.022,black);
    f.box(x*.216,.849,-.583,.069,.03,.021,amber,S.lamp);
    if(detail){
      f.beam([x*.237,.971,-.437],[x*.283,1.101,-.493],.014,.016,black);
      f.beam([x*.283,1.101,-.493],[x*.346,1.119,-.483],.013,.018,black);
      f.ell(x*.341,1.117,-.488,.066,.037,.026,black,8,4);
      f.ell(x*.341,1.117,-.479,.057,.032,.024,0x96aebb,8,4);
    }
  }
  f.box(0,.688,-.541,.244,.056,.084,dark);
  f.box(0,.898,-.454,.26,.061,.084,dark);
  f.box(0,.795,-.64,.204,.183,.081,ink);
  f.box(0,.747,-.685,.063,.029,.017,white,S.lamp);
  f.face([-.14,.868,-.707],[.14,.868,-.707],[.097,1.014,-.525],[-.097,1.014,-.525],glass,S.glass);
  f.beam([-.138,.877,-.704],[.138,.877,-.704],.019,.025,c);
  f.box(0,.945,-.483,.116,.045,.061,black);
  state.lamp=[0,.805,-.713];
}


function bicycle(b,f,state,c,detail){
  const bb=[0,.292,.044],head=[0,.836,-.419],crown=[0,.716,-.45],seat=[0,.793,.163];
  const hot=tint(c,1.22),shadow=tint(c,.712);
  tube(b,bb,crown,.0347,c,detail?9:5,.038);
  tube(b,bb,seat,.024,c);
  tube(b,seat,head,.02,c,6,.026);
  tube(b,crown,head,.038,hot,9,.036);
  tube(b,seat,[0,.929,.196],.017,black);
  b.cyl(0,.801,.166,.027,.027,.017,black,8);
  b.cyl(0,.826,-.421,.043,.043,.021,white,8);
  for(let t of [.135,.176,.217]){
    const p=f=>[0,mix(bb[1],crown[1],f),mix(bb[2],crown[2],f)];
    tube(b,p(t),p(t+.019),.0365,white,9);
  }
  for(let s of sides){
    const axle=[s*.073,.344,.529],knuckle=[s*.063,.517,.403];
    tube(b,[s*.022,.292,.044],axle,.016,shadow,6,.013);
    tube(b,axle,knuckle,.011,c,6,.013);
    tube(b,knuckle,[s*.01,.771,.162],.013,c,6,.01);
    tube(b,[s*.07,.344,.529],[s*.084,.344,.529],.018,steel,7,.009,true);
    tube(b,[s*.028,.906,.269],[s*.012,.921,.119],.007,steel,5);
    const fork=[s*.052,.508,-.502];
    tube(f,[s*.014,.722,-.45],fork,.026,c,7,.021);
    tube(f,fork,[s*.061,.344,-.538],.022,black,7,.013);
    tube(f,[s*.053,.344,-.538],[s*.075,.344,-.538],.016,steel,7,.011,true);
    tube(f,fork,[s*.047,.538,-.494],.024,white);
  }
  // Slim saddle with a flared rear edge.
  shell(b,[[.036,.912,.925,.013],[.057,.898,.939,.031],[.154,.892,.938,.041],
           [.241,.896,.947,.079],[.29,.922,.958,.074],[.32,.944,.947,.015]],ink,dark);
  tube(f,[0,.817,-.423],[0,.975,-.376],.017,black,8,.014);
  tube(f,[0,.947,-.378],[0,.995,-.475],.022,dark,7,.018);
  f.box(0,.953,-.451,.072,.054,.072,black);
  f.box(0,.953,-.49,.056,.031,.009,0xfff9d1,S.lamp);
  state.lamp=[0,.953,-.501];
  b.box(0,.869,.207,.066,.049,.043,dark);
  b.box(0,.869,.232,.057,.032,.011,red,S.lamp);
  // Chain runs, derailleur and stacked rear cassette.
  tube(b,[-.093,.292,.044],[.093,.292,.044],.033,dark,8,.033,true);
  b.beam([.073,.386,.044],[.059,.405,.529],.009,.008,steel);
  b.beam([.073,.199,.044],[.064,.244,.49],.01,.009,dark);
  b.beam([.064,.244,.49],[.059,.337,.584],.01,.009,dark);
  tube(b,[.036,.344,.529],[.067,.344,.529],.072,steel,14,.034,true);
  tube(b,[.051,.244,.49],[.073,.244,.49],.027,black,8,.026,true);
  b.beam([.071,.341,.536],[.065,.247,.49],.023,.024,dark);
  b.box(-.05,.398,.484,.038,.051,.041,black);
  f.box(-.051,.406,-.494,.032,.052,.04,black);
  if(!detail)return;
  // Paired peaks on the down tube and a cable stop on each side.
  for(let s of sides){
    const emblem=(k,h)=>[s*.038,mix(bb[1],crown[1],k)+h*.759,mix(bb[2],crown[2],k)+h*.65];
    b.tri(emblem(.528,-.015),emblem(.585,.018),emblem(.614,-.015),white);
    b.tri(emblem(.592,-.015),emblem(.66,.021),emblem(.717,-.015),white);
    tube(b,[s*.019,.78,.115],[s*.019,.779,.084],.004,steel,6);
  }
  tube(b,[0,.382,.029],[0,.551,.065],.039,white,10,.041,true);
  tube(b,[0,.549,.065],[0,.578,.071],.041,c,9,.025,true);
  tube(b,[0,.571,.071],[0,.589,.073],.013,black,8,.01,true);
  tube(b,[0,.451,.043],[0,.483,.051],.041,hot,10);
  for(let s of sides){
    b.beam([s*.038,.395,.035],[s*.04,.444,.087],.006,.006,black);
    b.beam([s*.04,.444,.087],[s*.011,.475,.095],.006,.006,black);
  }
  // Rear brake cable and barrel adjusters.
  cable(b,[[-.032,.787,-.415],[-.026,.766,.118],[-.053,.669,.274],[-.055,.405,.479]]);
  cable(f,[[-.04,.807,-.472],[-.042,.709,-.48],[-.069,.476,-.541],[-.053,.409,-.501]]);
}

function crankSet(v,mat,detail){
  const drive=v.cycle.crank=joint(v.body,0,.292,.044);
  const c=new Batch(),n=detail?22:14;
  rim(c,[[.07,.073],[.07,.094,dark],[.079,.094,steel],[.079,.073,steel],[.07,.073,black]],n);
  for(let j=0;j<5;j++){
    const a=TAU*j/5;
    c.beam(radial(.071,.018,a),radial(.071,.081,a+.293),.018,.012,dark);
  }
  for(let s of sides){
    c.beam([s*.098,0,0],[s*.105,0,-s*.167],.023,.024,black);
    tube(c,[s*.058,0,0],[s*.11,0,0],.02,dark,7,.017,true);
    tube(c,[s*.098,0,-s*.167],[s*.17,0,-s*.167],.012,steel,5);
    const pedal=joint(drive,s*.153,0,-s*.167),p=new Batch();
    p.box(0,0,0,.092,.019,.081,dark);
    if(detail){
      p.box(0,.007,-.048,.095,.013,.017,black);
      p.box(0,.007,.048,.095,.013,.017,black);
      p.box(0,0,.051,.07,.011,.014,amber);
    }
    pedal.add(p.mesh(mat));
    v.cycle.pedals.push(pedal);
  }
  drive.add(c.mesh(mat));
}

function scooter(b,f,state,c,detail){
  // Folding stem and enclosed battery tray. The deck is a physical contact
  // surface for the rider's shoes, 164 mm above the ground.
  shell(b,[[-.377,.094,.142,.037],[-.311,.076,.157,.109],[.269,.076,.157,.109],
           [.328,.095,.159,.094],[.357,.116,.14,.026]],c);
  b.box(0,.155,-.015,.203,.018,.59,tyre);
  if(detail)for(let i=-5;i<=5;i++)b.box(i*.015,.164,-.019,.005,.003,.567,tread);
  b.box(0,.084,-.014,.18,.027,.543,black);
  b.beam([0,.115,-.277],[0,.254,-.429],.078,.09,dark);
  tube(b,[0,.161,-.444],[0,.288,-.422],.046,c,10,.044);
  tube(b,[0,.265,-.426],[0,.301,-.419],.049,black,10,.05);
  b.box(.047,.278,-.436,.026,.076,.037,steel);
  mudguard(b,.133,.454,.157,.058,-1.055,1.428,black,detail?14:7);
  mudguard(f,.133,-.46,.157,.056,-.722,1.158,black,detail?12:6);
  for(let s of sides){
    b.beam([s*.082,.131,.263],[s*.064,.135,.459],.035,.051,dark);
    tube(b,[s*.052,.133,.454],[s*.082,.133,.454],.034,c,8,.032,true);
    tube(b,[s*.081,.133,.454],[s*.086,.133,.454],.025,dark,8,.024,true);
    b.box(s*.078,.133,.363,.016,.02,.088,amber);
    b.box(s*.11,.123,-.05,.004,.01,.46,0xffe6c6,S.lamp);
    tube(f,[s*.058,.133,-.46],[s*.046,.336,-.422],.023,black,8,.025);
    tube(f,[s*.051,.183,-.45],[s*.046,.249,-.434],.026,c,8,.026);
    tube(f,[s*.05,.133,-.46],[s*.081,.133,-.46],.024,steel,8,.018,true);
    f.box(s*.071,.212,-.443,.01,.068,.017,amber);
  }
  b.box(-.064,.19,.433,.026,.064,.03,black);
  f.box(0,.308,-.417,.141,.064,.061,black);
  tube(f,[0,.291,-.415],[0,1.156,-.33],.032,c,10,.027);
  tube(f,[0,.352,-.412],[0,.426,-.403],.036,black,10,.036);
  tube(f,[0,.425,-.403],[0,.449,-.401],.035,steel,10,.036);
  for(let j=0;j<3;j++){
    const y=.533+j*.037;
    tube(f,[0,y,-.395+j*.0037],[0,y+.016,-.393+j*.0037],.033,white,10);
  }
  tube(f,[0,1.07,-.338],[0,1.182,-.328],.035,dark,10,.041,true);
  f.box(0,1.132,-.362,.093,.063,.071,black);
  f.box(0,1.133,-.398,.072,.041,.013,white,S.lamp);
  f.box(0,1.163,-.296,.089,.059,.098,dark);
  f.box(0,1.193,-.299,.074,.009,.083,ink);
  b.box(0,.208,.588,.088,.051,.033,black);
  b.box(0,.209,.608,.071,.032,.016,red,S.lamp);
  state.lamp=[0,1.133,-.424];
  if(detail){
    cable(f,[[-.196,1.135,-.343],[-.083,1.051,-.405],[-.046,.875,-.462],[-.047,.79,-.366],[-.037,.448,-.396]],.005);
    cable(b,[[-.038,.226,-.393],[-.068,.084,-.354],[-.055,.079,-.219]],.005);
  }
}

function handlebar(f,state,kind,c,detail){
  const moto=kind==='motorcycle',bike=kind==='bicycle';
  const [x,y,z,stem,center]=moto?[.324,.98,-.417,.944,-.443]:
                           bike?[.274,1.02,-.422,.995,-.475]:[.229,1.146,-.315,1.15,-.329];
  const r=moto?.021:.014,w=moto?.073:bike?.062:.054;
  tube(f,[-x*.52,stem,center],[x*.52,stem,center],r,dark);
  for(let s of sides){
    const a=[s*(x-w),y,z-.009],p=[s*(x+w),y,z+.009];
    tube(f,[s*x*.51,stem,center],a,r,dark);
    tube(f,a,p,r*1.204,black,8,r*1.204,true);
    tube(f,[s*(x+w-.009),y,z+.008],[s*(x+w+.005),y,z+.009],r*1.249,c,8,r*1.22,true);
    tube(f,[s*(x-w-.009),y,z-.01],[s*(x-w+.007),y,z-.008],r*1.32,steel);
    f.box(s*(x-w-.021),y,z-.012,.048,.043,.05,black);
    if(detail){
      f.box(s*(x-w-.024),y+.008,z+.016,.019,.026,.011,s===1?red:steel);
      f.beam([s*(x-w-.027),y,z-.032],[s*(x-.033),y-.012,z-.074],.012,.013,steel);
      f.beam([s*(x-.033),y-.012,z-.074],[s*(x+w*.74),y-.019,z-.037],.013,.011,alloy);
      if(bike||moto)cable(f,[[s*(x-w),y,z-.032],[s*.133,y-.032,z-.132],
        [s*.064,y-.078,z-.184],[s*.033,y-.18,z-.106],[s*.018,y-.204,z-.031]],moto?.005:.003);
    }
    state.grips.push(new T.Vector3(s*x,y+.003,z));
  }
  if(!moto&&detail){
    f.cyl(-.138,y+.018,z-.015,.028,.03,.021,ink,8);
    f.ell(-.138,y+.03,z-.015,.029,.019,.028,alloy,9,4);
    f.box(-.112,y+.019,z+.012,.044,.008,.015,black);
  }
}

export function buildCycle(v,mat,detail=true){
  const {body,spec,color}=v,kind=spec.kind,bike=kind==='bicycle',moto=kind==='motorcycle';
  const frame=new Batch(),front=new Batch();
  const pivot=moto?[0,.86,-.454]:bike?[0,.772,-.437]:[0,.25,-.425];
  const rake=moto?.461:bike?.237:.114;
  const fork=joint(body,...pivot);
  const c=v.cycle={
    fork,axis:new T.Vector3(0,1,rake).normalize(),
    grips:[],hands:[new T.Vector3(),new T.Vector3()],pedals:[],
    phase:0,effort:0,standing:0,motion:0,reverse:0,shuffle:0
  };
  const slider=moto&&detail?new Batch():front,swing=moto&&detail?new Batch():frame;
  if(moto)motorcycle(frame,front,c,color,detail,slider,swing);
  else if(bike)bicycle(frame,front,c,color,detail);
  else scooter(frame,front,c,color,detail);
  handlebar(front,c,kind,color,detail);
  if(detail)c.dial=instrument(front,moto,bike);
  body.add(frame.mesh(mat));
  // Model the whole front assembly in chassis space, then transfer to
  // a pivot whose axis follows the rake of the steering tube.
  const frontMesh=front.mesh(mat);
  if(c.dial){
    c.dial.attr=frontMesh.geometry.attributes.color;
    c.dial.attr.setUsage(T.DynamicDrawUsage);
    readout(c.dial,0,spec.top);
  }
  frontMesh.position.copy(fork.position).negate();
  fork.add(frontMesh);
  c.lamp=joint(frontMesh,...c.lamp);
  for(let isFront of [false,true]){
    const b=new Batch();
    if(moto)motorWheel(b,isFront,detail);
    else lightWheel(b,isFront,detail,!bike);
    const m=b.mesh(mat);
    m.position.set(0,spec.tyre,isFront?-spec.front:spec.rear);
    if(isFront)m.position.sub(fork.position);
    (isFront?fork:body).add(m);
    v.wheels.push({front:isFront,m});
  }
  if(moto&&detail){
    c.slider=slider.mesh(mat);frontMesh.add(c.slider);
    c.swing=joint(body,0,.394,.153);
    const arm=swing.mesh(mat);
    arm.position.copy(c.swing.position).negate();c.swing.add(arm);
    c.originRear=v.wheels[0].m.position.clone().sub(c.swing.position);
    c.originFront=v.wheels[1].m.position.clone();
    c.compression=0;c.sag=0;
  }
  if(bike)crankSet(v,mat,detail);
  const kick=new Batch(),end=moto?[-.289,.032,.249]:[-.218,.026,.186];
  tube(kick,moto?[-.124,.336,.109]:[-.062,bike?.284:.125,.064],end,moto?.017:.009,black,6);
  kick.box(...end,moto?.078:.041,.015,.068,black);
  c.stand=kick.mesh(mat);body.add(c.stand);
  if(detail){
    const glow=new Batch();
    if(moto)glow.box(0,.82,.824,.161,.032,.012,0xff8672,S.lamp);
    else if(bike)glow.box(0,.869,.241,.052,.03,.008,0xff8672,S.lamp);
    else glow.box(0,.209,.618,.068,.025,.007,0xff8672,S.lamp);
    v.brakes=glow.mesh(mat,false,false);
    v.brakes.visible=false;body.add(v.brakes);
  }
  v.shadow=shadowBlob(moto?1.494:1.04,spec.len*1.347,moto?.94:.748);
  v.root.add(v.shadow);
  for(let j=0;j<2;j++)c.hands[j].copy(c.grips[j]);
}

// Support radius of the actual rounded cross section. A leaned tyre
// touches its shoulder, and steering changes the front axle's camber.
// Work in a road-aligned frame to avoid dropping the rear wheel into a bend.
const axle=new T.Vector3(),hub=new T.Vector3();
function wheelGap(v,m,front){
  const {fork}=v.cycle;
  hub.copy(m.position);
  axle.copy(right);
  if(front){
    hub.applyQuaternion(fork.quaternion).add(fork.position);
    axle.applyQuaternion(fork.quaternion);
  }
  hub.applyQuaternion(v.body.quaternion);
  axle.applyQuaternion(v.body.quaternion);
  const x=Math.abs(axle.y),y=Math.sqrt(Math.max(0,1-x*x));
  let r;
  if(v.spec.kind==='motorcycle'){
    const w=front?.064:.093;
    r=Math.max(x*w*.262+y*.315,x*w*.628+y*.306,x*w*.92+y*.28);
  }else if(v.spec.kind==='bicycle'){
    r=Math.max(x*.007+y*.344,x*.019+y*.334);
  }else{
    r=Math.max(x*.015+y*.133,x*.028+y*.13);
  }
  return hub.y-r;
}

// A wheel starts climbing a raised kerb before its axle reaches the lip.
// Sample its circular footprint, preserving the original grade on slopes.
const contactArc=[.446,.621,.751,.844,.926,.985].map(f=>[f,1-Math.sqrt(1-f*f)]);
function rollingHeight(v,w,x,z,dx,dz){
  const center=w.floor(x,z,v.level);
  if(!v.ridden||v.level!==null)return center;
  const r=v.spec.tyre;
  let height=center;
  for(const [offset,gap] of contactArc){
    const u=r*offset*dx,k=r*offset*dz;
    const a=w.floor(x+u,z+k,null),b=w.floor(x-u,z-k,null);
    if(Math.abs(a+b-center*2)<.028)continue;
    height=Math.max(height,Math.max(a,b)-gap*r);
  }
  return height;
}

// Static sag takes up the rider's weight. The telescopic fork compresses
// under braking, while accelerating loads the pivoting rear swing arm.
function suspension(v,dt,braking){
  const c=v.cycle;
  const brake=braking?smoothstep(0,3.8,v.speed):0;
  const drive=braking?0:(v.throttle||0)*smoothstep(0,2.4,v.speed);
  c.compression=damp(c.compression,v.ridden?.014+.048*brake-.01*drive:0,12.75,dt);
  c.sag=damp(c.sag,v.ridden?.017+.026*drive-.013*brake:0,11.46,dt);
  c.slider.position.copy(c.axis).multiplyScalar(c.compression);
  c.swing.rotation.x=-Math.atan2(c.sag,c.originRear.z);
  v.wheels[0].m.position.copy(c.originRear).applyQuaternion(c.swing.quaternion).add(c.swing.position);
  v.wheels[1].m.position.copy(c.originFront).add(c.slider.position);
}

export function poseCycle(v,world,dt,braking=false){
  const {x,z,a,speed,spec,cycle:c}=v;
  const forward=Math.sin(a),north=Math.cos(a),length=spec.rear+spec.front;
  const front=rollingHeight(v,world,x+forward*spec.front,z-north*spec.front,forward,-north);
  const back=rollingHeight(v,world,x-forward*spec.rear,z+north*spec.rear,forward,-north);
  const ground=world.floor(x,z,v.level);
  const pitch=clamp(Math.atan2(front-back,length),-.529,.529);
  v.grade=pitch;
  v.y=Math.max(ground-(spec.kind==='scooter'?.074:.112),mix(front,back,spec.rear/length));
  const abs=Math.abs(speed),parked=!v.ridden&&abs<.012;
  const turn=v.steer*yawAt(spec,speed);
  const angle=abs<.001?v.steer*spec.lock:Math.atan(length*turn/abs);
  const bank=clamp(Math.atan2(turn*abs*.46,9.81),-spec.bank,spec.bank)*smoothstep(.2,1.48,speed);
  const rate=spec.kind==='motorcycle'?8.98:12.41;
  v.roll=damp(v.roll,parked?.118:-bank,rate,dt);
  v.body.rotation.z=v.roll;
  c.fork.quaternion.setFromAxisAngle(c.axis,-angle);
  if(c.slider)suspension(v,dt,braking);
  const gapR=wheelGap(v,v.wheels[0].m,false),gapF=wheelGap(v,v.wheels[1].m,true);
  const lift=.002-mix(gapF,gapR,spec.rear/length);
  v.root.position.set(x,v.y+lift,z);
  v.root.rotation.set(pitch+Math.atan2(gapR-gapF,length),-a,0,'YXZ');
  v.shadow.position.y=.026-lift;
  for(let i=0;i<2;i++){
    c.hands[i].copy(c.grips[i]).sub(c.fork.position).applyQuaternion(c.fork.quaternion).add(c.fork.position);
  }
  c.stand.visible=parked;
  for(let {m} of v.wheels)m.rotation.x=mod(m.rotation.x-speed/spec.tyre*dt,TAU);
  if(v.brakes)v.brakes.visible=braking;
  if(c.dial)readout(c.dial,abs,spec.top);
  c.motion=damp(c.motion,smoothstep(.058,1.52,speed),13.3,dt);
  c.reverse=damp(c.reverse,smoothstep(.021,.75,-speed),10.4,dt);
  c.shuffle=mod(c.shuffle+Math.max(0,-speed)*5.743*dt,TAU);
  if(c.crank){
    const pedalling=v.pedalling&&speed>.01;
    c.effort=damp(c.effort,pedalling?1:0,13,dt);
    c.standing=damp(c.standing,v.sprinting&&pedalling?1:0,5.83,dt);
    // Higher gears keep a comfortable cadence. The freewheel lets the
    // rear hub spin while the rider holds the pedals still when coasting.
    const development=2.58+.468*Math.max(0,speed);
    if(pedalling)c.phase=mod(c.phase+TAU*speed/development*dt,TAU);
    else if(speed<.09)c.phase=angDamp(c.phase,0,9.47,dt);
    c.crank.rotation.x=-c.phase;
    for(const p of c.pedals)p.rotation.x=c.phase;
  }
}


// The speed display is mounted on the handlebar itself. Its segments
// live in the steering mesh, so a moving readout adds no extra draws.
const digits=[0x3f,0x06,0x5b,0x4f,0x66,0x6d,0x7d,0x07,0x7f,0x6f];
function instrument(b,moto,bike){
  const [y,z,w,a]=moto?[.98,-.463,.148,1.016]:bike?[1.045,-.444,.078,.953]:[1.206,-.295,.079,1.343];
  const h=w*.614,start=b.tex.length,count=moto?3:2;
  b.box(0,0,-.008,w,h,.014,black);
  b.panel(0,0,.001,w*.92,h*.876,0x07121b);
  words(b,w*.274,-h*.124,.003,w*.308,h*.136,'km/h',0xadc2c8,0);
  const size=h*.419,step=w*.568/count,first=b.tex.length;
  for(let i=0;i<count;i++){
    const x=-w*.428+(i+.5)*step,Y=-h*.07,d=step*.281,t=h*.062;
    for(const [u,v,W,H] of [
      [0,size*.5,2*d,t],[d,size*.25,t,size*.396],[d,-size*.25,t,size*.396],
      [0,-size*.5,2*d,t],[-d,-size*.25,t,size*.396],[-d,size*.25,t,size*.396],[0,0,2*d,t]
    ])b.panel(x+u,Y+v,.003,W,H,white,S.lamp);
  }
  for(let i=0;i<12;i++)b.panel((i-5.5)*w*.071,h*.319,.004,w*.056,h*.065,white,S.lamp);
  const sn=Math.sin(a),cs=Math.cos(a);
  for(let i=start;i<b.tex.length;i++){
    const j=i*3;
    const v=b.p[j+1],d=b.p[j+2],N=b.n[j+1],D=b.n[j+2];
    b.p[j+1]=y+v*cs+d*sn;b.p[j+2]=z-v*sn+d*cs;
    b.n[j+1]=N*cs+D*sn;b.n[j+2]=-N*sn+D*cs;
  }
  return {first,count,last:-1};
}
function readout(d,speed,limit){
  const kmh=Math.round(3.6*speed);
  if(d.last===kmh)return;
  d.last=kmh;
  const attr=d.attr;
  let index=d.first;
  function lamp(on,hot=false){
    for(let i=0;i<4;i++){
      if(!on)attr.setXYZ(index,.008,.015,.017);
      else if(hot)attr.setXYZ(index,.97,.185,.04);
      else attr.setXYZ(index,.145,.851,.99);
      index++;
    }
  }
  for(let place=d.count-1;place>=0;place--){
    const value=Math.floor(kmh/10**place),mask=place&&value===0?0:digits[value%10];
    for(let j=0;j<7;j++)lamp(mask&(1<<j));
  }
  for(let j=0;j<12;j++)lamp(j<Math.round(speed/limit*12),j>8);
  attr.clearUpdateRanges();
  attr.addUpdateRange(d.first*3,(index-d.first)*3);
  attr.needsUpdate=true;
}

