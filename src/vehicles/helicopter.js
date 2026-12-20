import * as T from 'three';
import {Batch,tint,disposeObject} from '../render/geometry.js';
import {peopleReady} from '../render/people.js';
import {Walker,shadowBlob} from '../game/actors.js';
import {words} from '../render/lettering.js';
import {outfit} from '../game/looks.js';
import {clamp,mix,smoothstep,TAU} from '../core/math.js';
import {S,glazingMaterial} from '../render/surfaces.js';

const soot=0x18212a,seal=0x101a22,slate=0x3e4a55,silver=0xbecacb,white=0xf5f2e6;
const amber=0xffbb33,navy=0x142f41;
const sides=[-1,1];
const stripe=paint=>paint===0xf0ede1?0x1e5266:white;

function glassMesh(b,baseMat){
  const material=glazingMaterial(baseMat,{
    twoSided:false,color:0x9ec8d8,specular:0xf2faff,shininess:190,opacity:.12,
    rimExp:3.6,skyLo:-.06,skyHi:.38,dayCol:'.38,.62,.86',amberCol:'.96,.52,.24',
    fallbackCol:'.20,.34,.50',envMin:.09,envMul:.95,fbMin:.12,fbMul:.95,rimAlpha:.42,maxAlpha:.78,
  });
  const m=b.mesh(material,false,false);
  m.userData.ownMat=true;
  m.renderOrder=3;
  return m;
}

// The longitudinal sections tighten and sweep aft towards the roof. Both
// the cabin shell and the glazing use the same seams, with a seal following
// each curved edge of the windscreen, doors and rear passenger windows.
const plan=[
  [0,-2.61],[.318,-2.564],[.576,-2.426],[.78,-2.182],[.904,-1.894],
  [.976,-1.511],[1.013,-.979],[1.024,-.363],[1.019,.284],[.961,.862],
  [.849,1.212],[.651,1.567],[.4,1.843],[0,2.067]
];
// y, lateral scale, nose scale, tail scale, side-window rise
const stations=[
  [.451,.437,.605,.617,0],[.492,.717,.778,.751,0],[.609,.884,.901,.856,0],
  [.735,.953,.972,.923,.015],[.827,.978,.993,.958,.019],
  [.904,.992,.999,.979,.022],[.947,.999,1,.993,.025],
  [1.046,1,1,1,.027],[1.298,1.004,.979,1,.011],[1.563,1,.924,.971,0],
  [1.806,.977,.838,.923,0],[1.982,.94,.748,.841,0],[2.086,.892,.664,.749,0],
  [2.171,.801,.568,.674,0],[2.245,.637,.463,.554,0],[2.27,.352,.296,.414,0]
];
function station(s,j,i){
  const [x,z]=plan[i],[y,k,front,back,rise]=stations[j];
  const shift=z<0?mix(front,1,.64*smoothstep(-2.613,-.39,z)):back;
  return [s*x*k,y+rise*smoothstep(-1.78,1.32,z),z*shift];
}
function panel(b,a,v,c,d,s,col){
  if(s>0)b.face(a,v,c,d,col);
  else b.face(d,c,v,a,col);
}
function hull(b,glass,c,detail){
  const trim=stripe(c);
  for(const s of sides){
    const P=(j,i)=>station(s,j,i);
    for(let i=0;i<plan.length-1;i++){
      for(let j=0;j<stations.length-1;j++){
        const win=i<9&&j>=7&&j<12;
        const roof=i<3&&j===12;
        let color=c;
        if(j<1)color=soot;
        if(j===1)color=slate;
        if(j===4||j===6)color=trim;
        if(j===5)color=navy;
        if(j===12&&i>=5&&i<9)color=seal;
        if(i>=9&&i<=10&&j>=7&&j<=9)color=trim;
        panel(win||roof?glass:b,P(j,i),P(j+1,i),P(j+1,i+1),P(j,i+1),s,win||roof?white:color);
      }
      b.tri([0,.451,0],P(0,i),P(0,i+1),slate);
      b.tri([0,2.27,0],P(15,i+1),P(15,i),c);
      if(i<9){
        b.beam(P(7,i),P(7,i+1),.064,.061,seal);
        const j=i<3?13:12;
        b.beam(P(j,i),P(j,i+1),.069,.061,seal);
      }
    }
    b.beam(P(12,3),P(13,3),.059,.044,seal);
    for(const i of [0,5,7,9]){
      if(!i&&s<0)continue;
      const width=i===0?.049:i===7?.108:.079;
      for(let j=7;j<(i===0?13:12);j++){
        b.beam(P(j,i),P(j+1,i),width+.032,width+.017,seal);
        if(i===5||i===7){
          let a=P(j,i),v=P(j+1,i);a[0]+=s*.039;v[0]+=s*.039;
          b.beam(a,v,width*.67,width*.58,i===7?c:trim);
        }
      }
      if(i>=5&&detail)for(let j=2;j<7;j++)b.beam(P(j,i),P(j+1,i),.013,.018,slate);
    }
    if(!detail)continue;
    // Flush sliding-door tracks and handles, wipers and landing lights.
    for(const z of [-.559,.597]){
      b.box(s*1.004,.963,z,.056,.06,.244,seal);
      b.box(s*1.037,.971,z,.037,.031,.176,silver);
    }
    b.beam(P(12,7),P(12,10),.048,.052,silver);
    b.beam([s*.102,1.082,-2.612],[s*.337,1.164,-2.545],.019,.017,soot);
    b.beam([s*.112,1.145,-2.586],[s*.362,1.173,-2.523],.022,.017,seal);
    b.beam([s*.362,1.173,-2.523],[s*.562,1.196,-2.413],.022,.017,seal);
    b.ell(s*.254,.746,-2.476,.136,.092,.056,seal,10,5);
    b.ell(s*.254,.741,-2.511,.105,.068,.036,0xffefb7,10,5);
    b.box(s*.245,.745,-2.545,.151,.072,.013,0xffedb5,S.lamp);
    b.beam([s*.659,.652,-1.744],[s*.943,.588,-2.256],.026,.024,silver);
    b.ell(s*.946,.586,-2.262,.036,.03,.048,soot,6,3);
  }
  b.ell(0,.52,-1.787,.209,.166,.211,soot,10,6);
  b.ell(0,.494,-1.94,.119,.099,.075,0xacc5ca,10,5);
}

function cockpit(b,detail){
  b.box(0,.565,-.417,1.442,.159,2.544,soot);
  b.box(0,1.283,.798,1.571,1.226,.17,slate);
  b.box(0,2.021,-.131,1.313,.115,1.626,soot);
  for(const s of sides){
    for(const z of [-.825,.331]){
      const x=s*.41;
      b.box(x,.759,z,.613,.185,.584,soot);
      b.box(x,1.194,z+.244,.586,.808,.133,slate);
      b.box(x,1.638,z+.251,.347,.273,.153,soot);
      if(detail){
        b.ell(x,.869,z-.042,.292,.107,.301,0x4a5967,10,4);
        for(const k of sides)b.box(x+k*.253,1.26,z+.171,.067,.634,.096,soot);
        b.beam([x-.212,1.454,z+.159],[x+.176,.964,z+.155],.064,.047,0x24323a);
      }
    }
    b.box(s*.483,.674,-1.609,.322,.053,.182,slate);
    b.beam([s*.409,.672,-1.307],[s*.411,1.119,-1.246],.04,.04,silver);
    b.beam([s*.411,1.119,-1.246],[s*.409,1.169,-1.123],.051,.045,seal);
    b.box(s*.408,1.179,-1.13,.128,.045,.072,slate);
  }
  b.box(0,.83,-.755,.196,.471,1.023,seal);
  b.box(0,1.075,-1.831,1.401,.614,.284,soot);
  b.box(0,1.375,-1.799,1.452,.064,.368,slate);
  b.box(0,1.119,-1.682,1.334,.434,.038,0x263344);
  if(!detail)return;
  // Split multifunction displays. The round instruments on the right are
  // driven by the live horizon, airspeed and climb rate in poseHelicopter.
  b.box(-.407,1.159,-1.655,.417,.311,.018,seal);
  b.box(-.407,1.16,-1.643,.381,.269,.012,0x334859,S.lamp);
  for(let i=0;i<5;i++){
    const x=-.553+.068*i;
    b.box(x,1.165,-1.632,.009,.221,.004,0x5e8082);
    b.box(-.399,1.058+.054*i,-1.632,.361,.006,.003,0x58788b);
  }
  b.beam([-.565,1.072,-1.629],[-.422,1.193,-1.629],.009,.008,0x73f0cf);
  b.beam([-.422,1.193,-1.629],[-.244,1.214,-1.629],.009,.008,0x73f0cf);
  b.tri([-.399,1.159,-1.622],[-.374,1.142,-1.622],[-.398,1.21,-1.622],amber,S.lamp);
  b.box(-.019,1.184,-1.654,.268,.256,.025,seal);
  words(b,-.019,1.245,-1.636,.19,.04,'BRAGA',0x98e7ec);
  words(b,-.019,1.168,-1.636,.229,.047,'H4',0xfed681);
  for(let i=-6;i<=6;i++){
    b.box(i*.095,.976,-1.645,.066,.049,.051,seal);
    b.box(i*.095,.976,-1.612,.037,.015,.013,i===2?amber:i%3===0?0x65efda:slate,S.lamp);
  }
  for(const [x,y,r] of [[.323,1.179,.136],[.562,1.244,.08],[.562,1.074,.08]]){
    b.arc(x,y,-1.647,0,r,.032,seal,20,0,0,TAU);
    b.arc(x,y,-1.619,r*.89,r*.11,.028,silver,20,r*.89,0,TAU);
    for(let i=0;i<16;i++){
      const a=i/16*TAU;
      b.box(x+Math.cos(a)*r*.788,y+Math.sin(a)*r*.788,-1.59,.008,.008,.008,white);
    }
  }
  b.box(.323,1.18,-1.572,.117,.008,.012,amber,S.lamp);
}
function seatedPilot(material,look){
  const b=new Batch();
  if(!peopleReady()){
    pilot(b,look);
    return b.mesh(material);
  }
  const actor=new Walker(material,true,8,{...look,bag:1,headwear:0,eyes:1});
  actor.shadow.removeFromParent();
  actor.shadow.geometry.dispose();actor.shadow.material.dispose();
  actor.hair.visible=false;
  actor.pelvis.position.set(.415,.944,-.824);
  actor.pelvis.rotation.set(0,0,0);actor.chest.rotation.set(-.04,0,0);
  actor.head.rotation.set(.04,0,0);
  for(const {thigh,shin,foot,s} of actor.legs){
    thigh.rotation.set(1.43,0,s*.044);
    shin.rotation.set(-.81,0,0);foot.rotation.set(-.35,0,0);
  }
  for(const {arm,elbow,s} of actor.arms){
    arm.rotation.set(.37,0,-s*.067);
    elbow.rotation.set(1.16,0,-s*.35);
  }
  flightHelmet(b,0,-1.47,.014);
  const helmet=b.mesh(material);
  helmet.scale.set(.8,.86,.84);
  actor.head.add(helmet);
  actor.torso.boundingSphere.center.copy(actor.pelvis.position);
  actor.root.advanceFace=dt=>actor.advanceFace(dt);
  return actor.root;
}
function pilot(b,look){
  const {shirt:coat,jacket,skin,pants,frame,sleeve:length}=outfit(look);
  const vest=0x2d464f,long=length==='long';
  const sleeve=jacket===1||jacket===2?white:coat;
  const x=.415,z=-.824;
  b.ell(x,1.159,z,.209*[1,.872,1.135][frame],.326,.139,coat,14,7);
  if(jacket===2)b.box(x,1.214,z-.139,.068,.328,.012,white);
  for(const s of sides){
    // Seated limbs are soft tapered tubes rather than square beams.
    b.tube([[x+s*.093,.944,z],[x+s*.119,.898,z-.388]],[.072,.066],pants,8);
    b.tube([[x+s*.119,.898,z-.388],[x+s*.114,.683,z-.654]],[.06,.052],tint(pants,.86),8);
    b.tube([[x+s*.145,1.37,z],[x+s*.241,1.112,z-.131]],[.058,.053],sleeve,8);
    b.tube([[x+s*.241,1.112,z-.131],[x+s*.052,1.165,z-.303]],[.05,.046],long?coat:skin,8);
    b.ell(x+s*.045,1.168,z-.324,.062,.059,.068,vest,8,4);
    b.tube([[x+s*.106,1.426,z-.071],[x+s*.062,1.009,z-.153]],[.028,.018],vest,6);
  }
  b.cyl(x,1.455,z,.086,.073,.202,tint(skin,.81),12);
  b.ell(x,1.607,z-.033,.134,.159,.143,skin,12,7);
  flightHelmet(b,x,0,z);
}
function flightHelmet(b,x,y,z){
  const helmet=0xecf0ed;
  b.ell(x,y+1.689,z-.017,.161,.16,.17,helmet,14,8);
  b.ell(x,y+1.648,z-.123,.157,.088,.093,0x223d4b,13,6);
  b.box(x,y+1.665,z-.214,.131,.021,.005,0x6c92a2);
  for(const s of sides){
    b.ell(x+s*.153,y+1.625,z-.019,.045,.095,.074,slate,8,5);
    b.ell(x+s*.182,y+1.624,z-.019,.021,.072,.059,helmet,8,5);
  }
  b.tube([[x-.167,y+1.586,z-.03],[x-.061,y+1.539,z-.161]],.009,soot,5);
  b.ell(x-.061,y+1.539,z-.161,.037,.023,.023,soot,6,4);
}

function skids(b,detail){
  for(const s of sides){
    const x=s*1.018;
    const rail=[[-2.028,.298],[-1.892,.171],[-1.681,.081],[-1.523,.054],[1.571,.054],[1.859,.103]];
    for(let i=1;i<rail.length;i++){
      const [a,y]=rail[i-1],[z,h]=rail[i];
      b.beam([x,y,a],[x,h,z],.106,.102,soot);
      if(detail)b.beam([x-s*.017,y+.051,a],[x-s*.017,h+.051,z],.031,.02,slate);
    }
    for(const z of [-1.005,.93]){
      b.beam([s*.47,.65,z],[s*.866,.436,z+.029],.133,.118,silver);
      b.beam([s*.866,.436,z+.029],[x,.062,z+.047],.121,.105,silver);
      b.box(x,.082,z+.047,.137,.116,.242,slate);
      b.box(x,.113,z+.051,.158,.104,.104,soot);
      b.beam([s*.793,.522,z],[s*1.087,.312,z],.045,.047,soot);
    }
    b.box(s*1.073,.315,-.136,.186,.059,2.273,slate);
    b.box(s*1.158,.321,-.136,.028,.022,2.193,amber);
    if(detail)for(let k=-10;k<=10;k++)b.box(s*1.076,.346,k*.103-.143,.128,.012,.024,soot);
  }
  for(const z of [-1.005,.93])b.box(0,.492,z,1.382,.126,.118,soot);
}
function powerplant(b,c,detail){
  b.ell(0,2.148,.573,.742,.425,1.391,tint(c,.87),18,9);
  b.ell(0,2.297,.81,.568,.413,1.217,c,18,8);
  for(const s of sides){
    b.ell(s*.394,2.398,.659,.307,.274,1.027,c,16,7);
    b.ell(s*.406,2.372,-.22,.263,.193,.165,soot,11,6);
    b.ell(s*.413,2.378,-.304,.193,.136,.096,seal,11,5);
    if(detail)for(let i=-2;i<=2;i++)b.box(s*.414+i*.062,2.377,-.388,.016,.218,.019,slate);
    b.arc(s*.334,2.346,1.829,.123,.051,.551,slate,14,.123,0,TAU);
    b.arc(s*.334,2.346,2.117,.135,.034,.045,silver,14,.135,0,TAU);
    b.arc(s*.334,2.346,2.032,0,.136,.039,0x15191b,14,0,0,TAU);
    if(detail)for(let j=0;j<7;j++){
      const z=.295+j*.109;
      b.beam([s*.67,2.463,z],[s*.692,2.319,z+.064],.034,.046,soot);
    }
    b.beam([s*.576,2.058,-.841],[s*.462,2.254,-.547],.08,.087,slate);
  }
  // Rotor pylon, swashplate and pitch links.
  b.cyl(0,2.557,.09,.181,.315,.221,slate,14);
  b.cyl(0,2.698,.09,.23,.223,.099,silver,12);
  b.cyl(0,2.928,.09,.075,.088,.57,soot,12);
  b.cyl(0,2.842,.09,.253,.227,.062,silver,14);
  b.cyl(0,2.893,.09,.19,.236,.05,slate,14);
  b.cyl(0,3.079,.09,.168,.132,.099,silver,12);
  for(let i=0;i<4;i++){
    const a=TAU*i/4;
    b.beam([Math.cos(a)*.176,2.676,.09+Math.sin(a)*.176],
      [Math.cos(a+.232)*.236,2.866,.09+Math.sin(a+.232)*.236],.025,.025,seal);
  }
}
function boom(b,c,detail){
  const trim=stripe(c);
  const stations=[[1.011,1.367,.59,.614],[1.678,1.519,.449,.443],[2.25,1.653,.367,.356],
    [3.68,1.811,.247,.25],[4.127,1.839,.223,.231],[4.241,1.846,.219,.228],
    [4.364,1.855,.207,.22],[4.491,1.867,.201,.217],[5.452,1.91,.146,.168]];
  const section=(j,i)=>{
    const [z,y,w,h]=stations[j],a=i*TAU/16;
    return [w*Math.cos(a),y+h*Math.sin(a),z];
  };
  for(let j=1;j<stations.length;j++)for(let i=0;i<16;i++){
    let paint=j===5||j===7?trim:j===6?navy:i===0||i===7?trim:i===11||i===12?slate:c;
    b.face(section(j-1,i),section(j-1,i+1),section(j,i+1),section(j,i),paint);
  }
  for(const s of sides){
    if(detail)b.in(s*.327,1.661,2.986,-s*(Math.PI*.5-.084),()=>{
      b.box(0,0,0,1.256,.226,.034,navy);
      words(b,0,.003,.022,1.149,.128,'BR    H4',white,1,3.65);
      b.box(-.017,.003,.019,.082,.107,.008,0xd5352b);
      b.box(-.078,.003,.019,.041,.107,.008,0x13805a);
    });
    const wing=(x,y,z)=>[x*s,y,z];
    const p=[wing(.042,1.911,4.224),wing(1.594,1.967,4.63),wing(1.578,1.967,4.901),wing(.043,1.927,4.847)];
    b.face(...p,c);
    const under=p.map(([x,y,z])=>[x,y-.087,z]);
    b.face(...under,tint(c,.73));
    for(let i=0;i<4;i++)b.face(p[i],p[(i+1)%4],under[(i+1)%4],under[i],i===0?trim:c);
    b.in(s*1.562,1.87,4.764,Math.PI*.5,()=>{
      b.poly([[-.178,-.051],[-.117,.326],[.131,.435],[.177,-.097]],0,.056,c);
      b.box(.017,.32,0,.201,.052,.066,trim);
    });
    b.box(s*1.597,1.968,4.79,.139,.069,.209,s===1?0x00ee8c:0xff3127,S.lamp);
  }
  // Enclosed tail fan with a true open centre, swept fin and tail bumper.
  b.in(0,1.929,5.993,Math.PI*.5,()=>{
    b.arc(0,0,0,.561,.235,.293,c,32,.561,0,TAU);
    b.arc(0,0,0,.551,.043,.329,seal,32,.551,0,TAU);
    b.arc(0,0,0,.615,.046,.314,trim,32,.615,0,TAU);
    b.poly([[-.528,.571],[-.17,.668],[.197,1.628],[.626,1.573],[.702,.329],[.248,.433]],0,.188,c);
    b.poly([[.029,1.162],[.657,1.097],[.65,1.244],[.087,1.317]],0,.201,trim);
    b.poly([[.102,1.341],[.646,1.279],[.638,1.403],[.155,1.477]],0,.207,navy);
    b.poly([[-.371,-.644],[-.043,-1.172],[.326,-1.207],[.526,-.517],[.121,-.631]],0,.155,c);
    b.beam([-.234,-.897,0],[.263,-1.307,0],.06,.053,silver);
    b.beam([.263,-1.307,0],[.491,-1.311,0],.041,.051,slate);
    b.box(.292,1.617,0,.156,.064,.148,soot);
    b.box(.295,1.679,0,.119,.076,.113,0xff4326,S.lamp);
    for(let i=0;i<3;i++){
      const a=i/3*TAU+.39;
      b.beam([0,0,.127],[Math.cos(a)*.565,Math.sin(a)*.565,.14],.067,.079,slate);
    }
  });
  b.ell(0,1.929,5.993,.246,.127,.127,soot,12,7);
  for(const s of sides)b.ell(s*.197,1.929,5.993,.068,.084,.085,silver,8,5);
}
function fan(b){
  for(let i=0;i<9;i++){
    const point=(t,r,x)=>[x,r*Math.sin(i/9*TAU+t),r*Math.cos(i/9*TAU+t)];
    b.face(point(-.191,.094,-.04),point(-.19,.535,-.04),point(.035,.539,.032),point(.356,.079,.032),slate);
    b.face(point(-.194,.509,-.041),point(-.19,.535,-.041),point(.035,.539,.033),point(.041,.512,.033),white);
  }
}
function blade(b){
  const rows=[[.413,.059,0,0],[.61,.086,.004,.046],[.822,.151,.02,.057],[3.778,.144,.047,.034],
    [4.405,.128,.08,.019],[4.685,.12,.143,.01],[4.806,.118,.181,.01],[4.948,.107,.24,.02],[5.061,.086,.314,.048]];
  let last;
  for(let i=0;i<rows.length;i++){
    const [r,w,d,h]=rows[i];
    const p=[[r,h+.025,d-w],[r,h+.033,d+w],[r,h-.014,d+w],[r,h-.017,d-w]];
    if(last){
      const c=i===5?white:i===7||i===8?amber:i===1?slate:0x43545f;
      for(let j=0;j<4;j++)b.face(last[j],last[(j+1)%4],p[(j+1)%4],p[j],j===3&&i<5?silver:c);
    }
    if(i===rows.length-1)b.face(...p,amber);
    last=p;
  }
}
function rotor(hub,blades){
  hub.cyl(0,.049,0,.243,.279,.16,slate,16);
  hub.cyl(0,.144,0,.124,.206,.091,silver,16);
  hub.ell(0,.183,0,.152,.055,.152,white,12,4);
  for(let i=0;i<4;i++){
    const a=i*TAU/4;
    hub.in(0,0,0,a,()=>{
      hub.box(.308,.024,0,.373,.093,.173,silver);
      hub.box(.397,.035,0,.101,.121,.189,slate);
      hub.cyl(.394,.083,0,.049,.051,.059,silver,8);
      hub.beam([.186,-.233,.007],[.386,.021,.047],.021,.021,silver);
    });
    blades.in(0,0,0,a,()=>blade(blades));
  }
}

// Blend the individual blades into a translucent annular sweep at speed.
// The shader follows the physical rotor angle, with a bright tip band. This
// avoids reverse-looking, flashing blades on lower frame-rate displays.
function sweep(inner,outer,blades){
  const mat=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 arcPosition;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\narcPosition=position.xy / '+outer.toFixed(5)+';');
    shader.fragmentShader='varying vec2 arcPosition;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
      'float sweepR=length(arcPosition);',
      'float sweepA=atan(arcPosition.y,arcPosition.x);',
      'float caught=pow(max(0.,cos(sweepA*'+blades+'.0-1.6*sweepR)),5.);',
      'float tip=smoothstep(.932,.949,sweepR);',
      'outgoingLight=mix(vec3(.054,.072,.089),vec3(.973,.668,.212),tip);',
      'diffuseColor.a*=.4+.11*tip+.42*caught;',
      '#include <opaque_fragment>'
    ].join('\n'));
  };
  mat.customProgramCacheKey=()=>'H4-rotor-'+blades;
  mat.forceSinglePass=true;
  const m=new T.Mesh(new T.RingGeometry(inner,outer,72),mat);
  m.renderOrder=5;
  return m;
}
function spinning(b){
  const m=b.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide}),false,false);
  m.material.forceSinglePass=true;m.material.depthWrite=false;m.renderOrder=4;
  return m;
}

// A broken, outward-moving ring of mist below the disc. Use the actual
// water/ground height, not a local billboard attached to the banking cabin.
function rotorWash(){
  const mat=new T.MeshLambertMaterial({
    transparent:true,depthWrite:false,opacity:0,side:T.DoubleSide
  });
  const time={value:0},wet={value:0};
  mat.customProgramCacheKey=()=>'H4-rotor-wash';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.washTime=time;shader.uniforms.wet=wet;
    shader.vertexShader='varying vec2 washPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nwashPos=position.xy;');
    shader.fragmentShader='varying vec2 washPos; uniform float washTime,wet;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',[
        'float r=length(washPos);',
        'float theta=atan(washPos.y,washPos.x);',
        'float w=sin(5.*theta+washTime*.41)+.55*sin(11.*theta-1.6*washTime);',
        'float bands=sin((r+.024*w)*37.-washTime*7.)*.5+.5;',
        'float ridge=pow(bands,2.+wet*4.3);',
        'float edge=smoothstep(.15,.55,r)*(1.-smoothstep(.59,.986,r));',
        'float haze=sin(9.*theta+3.*r+.7*washTime)*sin(11.*theta-2.*r+washTime);',
        'float speckle=.74+.26*sin(33.*theta+9.36*r+washTime*2.7)*sin(77.*theta-3.1*washTime);',
        'diffuseColor.a*=edge*(.5+.5*haze)*(.12+ridge)*speckle;',
        '#include <opaque_fragment>'
      ].join('\n'));
  };
  mat.forceSinglePass=true;
  const m=new T.Mesh(new T.RingGeometry(.12,1,55),mat);
  m.renderOrder=2;
  m.userData.ownMat=true;
  m.userData.time=time;m.userData.wet=wet;
  m.visible=false;
  return m;
}

function instrument(parent,mat,x,y,horizon){
  const b=new Batch();
  if(horizon){
    b.arc(0,0,0,0,.088,.011,0x4589aa,12,0,0,Math.PI);
    b.arc(0,0,0,0,.088,.011,0x9c5e38,12,0,Math.PI,TAU);
    b.box(0,0,.008,.18,.006,.003,0xffffff,S.lamp);
    b.box(0,.036,.008,.077,.003,.003,white);
    b.box(0,-.036,.008,.077,.003,.003,white);
  }else b.beam([0,-.017,0],[0,.055,0],.007,.007,amber,S.lamp);
  const m=b.mesh(mat,false,false);
  m.position.set(x,y,-1.596);
  parent.add(m);return m;
}

export function buildHelicopter(c,mat,detail=true){
  const b=new Batch(),windows=new Batch();
  const paint=c.color;
  hull(b,windows,paint,detail);
  cockpit(b,detail);
  skids(b,detail);
  powerplant(b,paint,detail);
  boom(b,paint,detail);
  c.body.add(b.mesh(mat),glassMesh(windows,mat));
  c.pilotMaterial=mat;c.drawnLook=c.pilotLook;
  c.pilot=seatedPilot(mat,c.pilotLook);
  c.pilot.visible=!!c.occupied;
  c.body.add(c.pilot);
  if(detail){
    c.wash=rotorWash();c.root.add(c.wash);
    c.horizon=instrument(c.body,mat,.323,1.179,true);
    c.airspeedNeedle=instrument(c.body,mat,.562,1.244,false);
    c.climbNeedle=instrument(c.body,mat,.562,1.074,false);
  }
  const hub=new Batch(),blades=new Batch(),tail=new Batch();
  rotor(hub,blades);
  fan(tail);
  c.mainRotor=new T.Group();
  c.mainRotor.position.set(0,3.126,.09);
  c.mainRotor.rotation.y=.264;
  c.tailRotor=new T.Group();
  c.tailRotor.position.set(0,1.929,5.993);
  c.rotorBlades=spinning(blades);
  c.tailBlades=spinning(tail);
  c.rotorDisc=sweep(.436,5.074,4);
  c.rotorDisc.rotation.x=-Math.PI*.5;c.rotorDisc.position.y=.045;
  c.tailDisc=sweep(.117,.546,9);c.tailDisc.rotation.y=Math.PI*.5;
  c.mainRotor.add(hub.mesh(mat),c.rotorBlades,c.rotorDisc);
  c.tailRotor.add(c.tailBlades,c.tailDisc);
  c.body.add(c.mainRotor,c.tailRotor);
  c.shadow=shadowBlob(4.41,7.23,.84);c.root.add(c.shadow);
  c.rpm=0;c.airborne=false;c.agl=0;
}

export function poseHelicopter(c,w,dt){
  if(!c.occupied&&!c.airborne)c.rpm=0;
  const pitch=c.pitch||0,bank=c.bank||0,rpm=c.rpm;
  const q=smoothstep(.17,.883,rpm);
  c.root.position.set(c.x,c.y+.014,c.z);
  c.root.rotation.set(0,-c.a,0,'YXZ');
  c.body.rotation.set(pitch,0,bank,'YXZ');
  // Bank about the centre of mass in the air but about the skids on land.
  const h=1.41*smoothstep(.1,2.25,c.agl);
  c.body.position.set(Math.sin(bank)*h,h*(1-Math.cos(bank)*Math.cos(pitch)),-Math.sin(pitch)*h);
  c.mainRotor.rotation.y=(c.mainRotor.rotation.y+rpm*40.84*dt)%TAU;
  c.tailRotor.rotation.x=(c.tailRotor.rotation.x-rpm*177.63*dt)%TAU;
  c.rotorBlades.material.opacity=1-.862*q;
  c.tailBlades.material.opacity=1-.81*q;
  c.rotorDisc.material.opacity=.4*q;c.tailDisc.material.opacity=.61*q;
  c.rotorDisc.visible=c.tailDisc.visible=q>0;
  if(c.pilotLook!==c.drawnLook){
    disposeObject(c.pilot);
    c.pilot=seatedPilot(c.pilotMaterial,c.pilotLook);
    c.body.add(c.pilot);
    c.drawnLook=c.pilotLook;
  }
  c.pilot.visible=!!c.occupied;
  if(c.occupied)c.pilot.advanceFace?.(dt);
  if(c.horizon){
    c.horizon.rotation.z=-bank;
    c.horizon.position.y=1.179-pitch*.078;
    c.airspeedNeedle.rotation.z=2.074-4.611*Math.abs(c.speed)/c.spec.top;
    c.climbNeedle.rotation.z=(c.vertical||0)*.119;
  }
  const ground=c.groundY??w.floor(c.x,c.z,null);
  if(c.wash){
    const mist=c.overWater||false;
    const strength=q*(1-smoothstep(3,14,c.agl))*(1-smoothstep(4,17,Math.abs(c.speed)));
    const wash=c.wash;
    wash.visible=strength>.02&&(mist||c.landable&&!c.pad);
    if(wash.visible){
      wash.position.set(0,ground-c.y+.093,c.speed*.114);
      wash.rotation.set(-Math.PI*.5+(c.groundPitch||0),0,c.groundBank||0,'ZXY');
      wash.scale.setScalar(7.23+c.agl*.22);
      wash.userData.time.value+=dt*rpm;
      wash.userData.wet.value=mist?1:0;
      wash.material.color.setHex(mist?0xe0f3ff:0xeee4cc);
      wash.material.opacity=strength*(mist?.718:.195);
    }
  }
  c.shadow.visible=c.agl<59&&(c.landable||c.overWater);
  c.shadow.position.y=ground-c.y+.027;
  c.shadow.rotation.set(-Math.PI*.5+(c.groundPitch||0),0,c.groundBank||0,'ZXY');
  c.shadow.material.opacity=.88*(1-smoothstep(0,59,c.agl));
  c.shadow.scale.setScalar(1+c.agl*.061);
}
