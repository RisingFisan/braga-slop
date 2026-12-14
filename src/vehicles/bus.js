import * as T from 'three';
import {Batch,tint} from '../render/geometry.js';
import {S} from '../render/surfaces.js';
import {words} from '../render/lettering.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {Walker,shadowBlob} from '../game/actors.js';
import {TAU,clamp,approach,smoothstep} from '../core/math.js';
import {BUS} from './models.js';

const F=-BUS.len*.5,B=-F,W=BUS.w*.5,R=BUS.tyre,PI=Math.PI;
const white=0xf5f6ef,blue=0x185aa3,red=0xd33242,black=0x10191f,rubber=0x242a2d,
  silver=0xcad3d5,frame=0x35444f,gold=0xf4bc39,trim=0x80939b,ice=0xcbf6ff;

export function setBusRoute(v,line='43',destination='Universidade'){
  line=String(line).trim();destination=String(destination).trim();
  if(v.busDisplay&&v.busLine===line&&v.busDestination===destination)return;
  v.busLine=line;v.busDestination=destination;
  const display=destinationBoards(line,destination);
  if(v.busDisplay){
    v.busDisplay.geometry.dispose();
    v.busDisplay.geometry=display.build();
  }else{
    v.busDisplay=display.mesh(lit(),false,false);
    v.body.add(v.busDisplay);
  }
}

export function poseBus(v,dt){
  const u=Math.abs(v.speed),opening=v.doorsOpen&&u<.5;
  v.doorProgress=approach(v.doorProgress,opening?1:0,Math.max(0,dt)*(opening?1.5:2.2));
  for(const {leaf,sign} of v.busDoors){
    leaf.position.x=.092*smoothstep(0,.24,v.doorProgress);
    leaf.position.z=sign*.701*smoothstep(.15,1,v.doorProgress);
  }
  updateSeats(v);
  if(v.busCompact)v.driver.visible=!!(v.occupied||v.ridden);
  else if(v.driver){
    if(v.occupied&&v.pilotLook!==v.drawnLook){
      v.driver.geometry.dispose();
      v.driver.geometry=seatedDriver(v.driver.material,v.pilotLook);
      v.drawnLook=v.pilotLook;
    }
    if(!v.occupied)v.driver.visible=false;
  }
  if(v.stepLights)v.stepLights.visible=v.doorProgress>.084;
  if(v.column)v.column.rotation.z=-v.steer*2.45;
  if(v.speedNeedle)v.speedNeedle.rotation.z=2.19-4.38*clamp(u*3.6/90,0,1);
}

function lit(){
  return new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
}

// Transparent glazing stays clear when viewed head-on and picks up a
// stronger sky/environment reflection at grazing angles, like real automotive
// safety glass. The three meshes share one material so opening the doors
// doesn't require a second shader.
function glassMaterial(baseMat){
  const u=baseMat?._uniforms;
  const m=new T.MeshPhongMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,
    opacity:.11,depthWrite:false,shininess:180,specular:0xdcf0ff});
  m.onBeforeCompile=shader=>{
    const hasEnv=!!u?.envCube;
    if(hasEnv)Object.assign(shader.uniforms,{
      envCube:u.envCube,envStrength:u.envStrength,daylight:u.daylight,amber:u.amber,
    });
    shader.fragmentShader=(hasEnv?'uniform samplerCube envCube;uniform float envStrength;uniform float daylight;uniform float amber;\n':'')+
      shader.fragmentShader.replace('#include <opaque_fragment>',[
        'vec3 toward=normalize(vViewPosition);',
        'vec3 glassN=gl_FrontFacing?normal:-normal;',
        'vec3 horizon=inverseTransformDirection(reflect(-toward,glassN),viewMatrix);',
        'float rim=pow(1.-clamp(dot(toward,glassN),0.,1.),3.8);',
        'float sky=smoothstep(-.05,.42,horizon.y);',
        ...(hasEnv?[
          'vec3 envCol=mix(vec3(.02,.03,.05),mix(vec3(.34,.56,.78),vec3(.92,.48,.22),amber*.75),daylight)*sky;',
          'if(envStrength>.01)envCol=mix(envCol,textureLod(envCube,horizon,.35).rgb,envStrength*.88);',
          'outgoingLight+=envCol*(.08+.92*rim);',
        ]:[
          'outgoingLight+=vec3(.16,.28,.40)*sky*(.10+.90*rim);',
        ]),
        'float specLum=dot(reflectedLight.directSpecular,vec3(.333));',
        'diffuseColor.a=clamp(diffuseColor.a+.40*rim+min(.38,specLum*.45),0.,.76);',
        '#include <opaque_fragment>'
      ].join('\n'));
  };
  return m;
}

export function buildBus(v,mat,detail=true){
  v.busDoors=[];v.doorProgress=0;v.doorsOpen=false;v.busCompact=!detail;
  const b=new Batch(),glass=new Batch(),lamps=new Batch();
  const tintGlass=glassMaterial(mat);
  chassis(b,detail);
  sides(b,glass,detail);
  front(b,glass,detail);
  rear(b,glass,lamps,detail);
  roof(b,detail);
  cabin(v,b,mat,detail);
  cockpit(v,b,mat,detail);
  doors(v,mat,tintGlass,detail);
  wheels(v,mat,detail);
  const panes=glass.mesh(tintGlass,false,false);
  panes.userData.ownMat=true;
  v.body.add(b.mesh(mat),panes);
  v.brakes=lamps.mesh(lit(),false,false);
  v.brakes.visible=false;
  v.body.add(v.brakes);
  if(typeof document!=='undefined'){
    v.shadow=shadowBlob(BUS.w*1.78,BUS.len*1.33,.94);
    v.root.add(v.shadow);
    if(detail){
      v.drawnLook=v.pilotLook;
      v.driver=new T.Mesh(seatedDriver(mat,v.drawnLook),mat);
      v.driver.castShadow=v.driver.receiveShadow=true;
      v.driver.visible=false;
      v.body.add(v.driver);
    }
  }
  setBusRoute(v);
  poseBus(v,0);
}

// Seven rows of five LEDs. The same lamps light all three destinations at night.
// Generate only lit pixels when a line changes. No canvas or external assets.
const glyphs={
  A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',
  E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',
  I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
  M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',
  Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',
  U:'1111111111110e',V:'111111110a0a04',W:'1111111515150a',X:'11110a040a1111',
  Y:'11110a04040404',Z:'1f01020408101f',
  0:'0e11131519110e',1:'040c040404040e',2:'0e11010204081f',3:'1e01010e01011e',
  4:'02060a121f0202',5:'1f10101e01011e',6:'0e10101e11110e',7:'1f010204080808',
  8:'0e11110e11110e',9:'0e11110f01010e','-':'0000001f000000','.':'00000000000c0c',
  '/':'01010204081010','+':'0004041f040400'
};
function dotMatrix(b,x,y,z,width,height,text,color){
  const str=text.toUpperCase().normalize('NFD').replace(/\p{M}/gu,'');
  const dy=height/7,dx=Math.min(dy,width/(str.length*6-1));
  for(let i=0;i<str.length;i++){
    const g=glyphs[str[i]];
    if(!g)continue;
    for(let r=0;r<7;r++){
      const mask=parseInt(g.slice(2*r,2*r+2),16);
      for(let j=0;j<5;j++)if(mask&(16>>j)){
        b.panel(x+dx*(i*6+3+j-str.length*3),y+dy*(3-r),z,dx*.88,dy*.88,color);
      }
    }
  }
}
function destinationBoards(line,destination){
  const b=new Batch();
  const face=(w,h,full)=>{
    const n=full?Math.min(w*.33,Math.max(w*.216,h*.89*line.length)):w;
    dotMatrix(b,(n-w)*.5,0,.001,n,h,line.slice(0,4),0xffcf54);
    if(full)dotMatrix(b,n*.595,0,.001,w-n*1.19,h*.749,destination.slice(0,28),0xffa92d);
  };
  b.in(0,2.425,-3.48,PI,()=>face(1.639,.212,true));
  b.in(W+.009,2.434,-1.02,-PI/2,()=>face(1.178,.155,true));
  b.in(0,2.381,B-.007,0,()=>face(.52,.191,false));
  return b;
}

function disc(b,x,y,z,r,c,n=12){
  for(let i=0;i<n;i++){
    const a=TAU*i/n,k=TAU*(i+1)/n;
    b.tri([x,y,z],[x+r*Math.cos(a),y+r*Math.sin(a),z],[x+r*Math.cos(k),y+r*Math.sin(k),z],c);
  }
}
function chain(b,path,thickness,color){
  for(let i=1;i<path.length;i++)b.beam(path[i-1],path[i],thickness,thickness,color);
}
function glazing(g,x1,x2,y1,y2,z){
  g.panel((x1+x2)/2,(y1+y2)/2,z,x2-x1,y2-y1,[0x172b33,0x283c48,0xbce0f7,0x8db5cb]);
}

// A red crossbar followed by a continuous blue stroke, drawn on the sheet metal.
function operator(b,x,y,z,w){
  const h=w*.478,t=h*.177,k=w*.106;
  const stroke=(u,v,a,d,c)=>b.panel(x+u*w,y+v*h,z,a*w,d*h,c);
  stroke(-.308,.291,.384,.18,red);
  stroke(-.319,-.041,.086,.766,red);
  stroke(-.103,.291,.109,.18,0x2ea6ec);
  stroke(-.07,.043,.085,.59,0x2ea6ec);
  const a=0x2ea6ec;
  b.arc(x+w*.059,y-.151*h,z,k-t*.21,t,.003,a,9,k-t*.21,PI,TAU);
  stroke(.188,.019,.085,.65,a);
  stroke(.284,.113,.085,.9,a);
  b.arc(x+w*.39,y-.195*h,z,k-t*.42,t,.003,a,8,k-t*.42,PI,TAU);
  b.arc(x+w*.39,y+.15*h,z,k-t*.42,t,.003,a,8,k-t*.42);
  stroke(.496,-.026,.085,.384,a);
}
function access(b,x,y,z,r){
  disc(b,x,y,z,r,0x0976c8,18);
  disc(b,x-.1*r,y+.55*r,z+.002,r*.166,white,8);
  const p=(u,v)=>[x+r*u,y+r*v,z+.004];
  b.arc(x-.168*r,y-.242*r,z+.003,r*.321,r*.119,.002,white,10,r*.321,PI*.56,PI*1.94);
  chain(b,[p(-.1,.37),p(0,-.076),p(.358,-.076),p(.558,-.486),p(.71,-.424)],r*.132,white);
  b.beam(p(-.024,.185),p(.356,.185),r*.122,r*.025,white);
}
function plate(b,x,y,z){
  b.box(x,y,z,.546,.14,.026,rubber);
  b.panel(x,y,z+.014,.516,.114,white);
  b.panel(x-.232,y,z+.016,.052,.113,blue);
  words(b,x-.232,y-.016,z+.017,.032,.034,'P',white);
  disc(b,x-.232,y+.024,z+.018,.011,gold,7);
  words(b,x+.027,y,z+.017,.447,.084,'BE  74  EV',black,1,2.4);
}

function chassis(b,detail){
  // The boarding aisle stays below the wheel boxes from the front to mid-cabin.
  const slab=(from,to,w,bottom,top,c)=>b.box(0,(top+bottom)/2,(from+to)/2,w,top-bottom,to-from,c);
  // Narrow the floor between the tyres. A full-width slab would pass through
  // the hubs, especially at full steering lock.
  const floor=(z1,z2,w,y,c)=>{
    slab(z1,z2,w,.128,.249,black);
    slab(z1,z2,w,.248,y,c);
  };
  for(const [from,to,width] of [[-3.602,-3.024,2.052],[-3.024,-2.045,1.072],[-2.045,.047,2.052]]){
    floor(from,to,width,.346,0x687179);
  }
  floor(.047,1.127,2.033,.489,0x4d565d);
  floor(1.127,2.01,.934,.716,0x606870);
  floor(2.01,3.601,2.038,.716,0x606870);
  for(const z of [-BUS.front,BUS.rear]){
    b.box(0,.371,z,1.736,.162,.241,rubber);
    for(const s of [-1,1]){
      const x=s*.808;
      b.box(s*(z<0?.555:.471),.469,z,.069,.627,.938,frame);
      b.box(s*(z<0?.784:.731),.817,z,z<0?.504:.577,.064,.911,0x606b72);
      if(detail)b.box(x,.216,z+.464,.4,.227,.029,rubber);
    }
  }
  for(const x of [-.381,.381])b.box(x,.173,0,.113,.166,7.212,frame);
  b.box(0,.35,-1.022,1.877,.012,1.37,0x505963);
  b.box(.882,.365,-1.022,.31,.026,1.415,gold);
  b.box(.874,.38,-1.022,.242,.009,1.351,0x555f66);
}

function wheels(v,mat,detail){
  for(const s of [-1,1])for(const front of [true,false]){
    const b=new Batch(),n=detail?24:12;
    const ring=(x,r,i)=>[s*x,Math.sin(i*TAU/n)*r,Math.cos(i*TAU/n)*r];
    const section=detail
      ?[[-.114,0,black],[-.114,R-.03,black],[-.086,R,rubber],[.077,R,0x1d2226],[.103,R-.021,0x22262b],
        [.117,.302,0x2c3032],[.109,.25,rubber],[.117,.233,0x151b21],[.119,.221,0x828b93],[.125,.211,white],
        [.099,.191,0x87959e],[.101,.15,0xc0c6c8],[.138,.118,0xf1f0eb],[.136,.069,silver],
        [.151,.065,0x8a9498],[.151,0,frame]]
      :[[-.101,R,black],[.106,R,black],[.11,.22,rubber],[.119,.102,silver],[.124,0,frame]];
    const shift=front?0:.07;
    b.in(s*shift,0,0,0,()=>{
      for(let i=0;i<n;i++)for(let j=1;j<section.length;j++){
        const [u,r]=section[j-1],[x,q,c]=section[j];
        const a=ring(u,r,i),l=ring(u,r,i+1),m=ring(x,q,i+1),k=ring(x,q,i);
        if(!r)b.tri(a,m,k,c);
        else if(!q)b.tri(a,l,m,c);
        else b.face(a,l,m,k,c);
      }
      b.in(0,0,0,-s*PI/2,()=>{
        for(let i=0;i<(detail?8:6);i++){
          const a=TAU*i/(detail?8:6);
          disc(b,Math.cos(a)*.169,Math.sin(a)*.169,.108,.022,0x36434b,detail?7:4);
          if(detail){
            const x=Math.cos(a+.391)*.095,y=Math.sin(a+.391)*.095;
            disc(b,x,y,.14,.015,0x4f5659,6);disc(b,x,y,.142,.009,0xc9cdcf,6);
          }
        }
      });
      if(!front)for(let i=0;i<n;i++){
        b.face(ring(-.104,R,i),ring(-.104,R,i+1),ring(-.351,R,i+1),ring(-.351,R,i),black);
        b.tri(ring(-.351,R,i),ring(-.351,R,i+1),[-s*.351,0,0],rubber);
      }
    });
    const m=b.mesh(mat);
    m.rotation.order='YXZ';
    m.position.set(s*(front?.875:.805),R,front?-BUS.front:BUS.rear);
    v.wheels.push({front,m});
    v.root.add(m);
  }
}

// Local +Z points out from the sidewall. On the boarding side local +X
// points towards the front. z1 and z2 here are always vehicle stations.
function sides(b,g,detail){
  for(const s of [-1,1]){
    const U=z=>-s*z;
    const glazingBays=[[-3.482,-1.839],...(s===1?[]:[[-1.752,-.252]]),[-.153,1.043],[1.129,2.273],[2.358,3.546]];
    const orientation=fn=>b.in(s*W,0,0,-s*PI/2,fn);
    orientation(()=>{
      const plane=(points,c,depth=0,thickness=.03)=>b.poly(points.map(([z,y])=>[U(z),y]),depth-thickness/2,thickness,c);
      const panel=(z1,z2,y1,y2,c,depth=.006)=>b.panel(U((z1+z2)/2),(y1+y2)/2,depth,z2-z1,y2-y1,c);
      const post=(z,y0,y1,w,c=black)=>b.box(U(z),(y0+y1)/2,-.024,w,y1-y0,.051,c);
      // The mudguards surround cutouts in both the sheet metal and its trim.
      const panelWithWheel=(from,to,cz)=>{
        const contour=[[from,.185],[cz-.443,.185]],n=detail?16:9;
        for(let i=0;i<=n;i++){
          const a=PI*i/n;
          contour.push([cz-.443*Math.cos(a),R+.445*Math.sin(a)]);
        }
        contour.push([cz+.443,.185],[to,.185],[to,1.167],[from,1.167]);
        plane(contour,white);
        const u=U(cz);
        b.arc(u,R,-.036,.414,.034,.093,rubber,n,.413);
        b.arc(u,R,-.296,.413,.023,.504,black,n,.414);
        b.arc(u,R,.002,.444,.049,.024,0xf1f1ef,n,.445);
        for(const t of [-1,1]){
          b.box(u+t*.429,.285,-.294,.034,.214,.502,black);
          b.box(u+t*.432,.279,-.033,.033,.195,.089,rubber);
          b.box(u+t*.469,.279,.003,.052,.195,.023,white);
        }
      };
      panelWithWheel(F+.151,-1.758,-BUS.front);
      panelWithWheel(-.282,2.064,BUS.rear);
      if(s===-1)plane([[-1.758,.185],[-.282,.185],[-.282,1.167],[-1.758,1.167]],white);
      plane([[2.064,.185],[B-.116,.185],[B-.116,1.167],[2.064,1.167]],0x278ed0);
      // A black waist sweeps over the arches and across to the glass doors.
      plane([[F+.151,1.057],[-2.278,1.057],[-2.008,.829],[-1.758,.605],[-1.758,1.204],[F+.151,1.204]],black,.006);
      plane([[-.282,.604],[.821,.604],[1.301,1.085],[B-.116,1.085],[B-.116,1.205],[-.282,1.205]],black,.006);
      if(s===-1)panel(-1.758,-.282,.604,1.205,black,.008);
      // A-pillar shoulder and the rear corner framing.
      plane([[F+.151,1.201],[F+.151,1.086],[F+.401,2.572],[F+.627,2.572],[-3.248,2.246],[-3.462,1.25]],black,.003);
      plane([[F+.419,2.618],[F+.478,2.271],[B-.116,2.271],[B-.116,2.618]],black,.001,.108);
      post(3.588,1.09,2.503,.092);
      post(-1.797,s===1?.225:1.101,2.371,.086);
      post(-.217,s===1?.253:1.127,2.389,.127);
      for(const z of [1.084,2.314])post(z,1.121,2.372,.087);
      for(const [z1,z2] of glazingBays){
        const driver=z1<-3,lo=driver?1.272:1.186;
        panel(z1,z2,lo-.111,lo,black,.009);
        panel(z1,z2,2.248,2.335,black,.008);
        if(driver){
          b.beam([U(-2.866),lo,-.013],[U(-2.625),2.262,-.013],.043,.044,black);
          if(s===-1)b.box(U(-2.235),1.904,-.016,.826,.047,.049,black);
          continue;
        }
        // Opening hopper windows, with a seal around each pane.
        b.box(U((z1+z2)/2),1.981,-.015,z2-z1,.065,.044,black);
        if(detail){
          b.box(U((z1+z2)/2),2.222,-.008,.189,.026,.043,frame);
          for(const z of [z1+.021,z2-.021])post(z,1.161,2.292,.043);
          b.box(U((z1+z2)/2),1.192,-.017,z2-z1,.034,.038,frame);
        }
      }
      // Short white brow and blue rear strip around the roof rails.
      panel(-3.256,1.971,2.575,2.645,white,.004);
      panel(1.971,3.628,2.575,2.645,0x329dde,.004);
      const logo=s===-1?-.695:.313;
      operator(b,U(logo),.893,.021,s===-1?1.117:.825);
      if(detail&&s===-1){
        words(b,U(.328),.941,.014,.461,.065,'TRANSPORTES',0xff5d5a,0);
        words(b,U(.328),.852,.014,.471,.059,'URBANOS DE BRAGA',0x69b8ec);
      }
      if(s===1){
        // LED box and outside stop request switch by the door.
        b.box(U(-1.02),2.432,-.024,1.361,.237,.066,0x0b1216);
        b.box(U(-1.02),2.303,.017,1.578,.063,.078,frame);
        disc(b,U(-1.962),.934,.012,.083,frame);disc(b,U(-1.962),.934,.015,.066,gold);
        disc(b,U(-1.962),.934,.018,.037,0xb42726);
        access(b,U(-1.96),1.119,.022,.069);
        if(detail)words(b,U(-1.021),.201,-.01,.421,.041,'ENTRADA',white);
      }
      // Recessed maintenance door, double grille and amber side lamps.
      b.box(U(2.894),.628,.002,1.203,.694,.019,blue);
      b.box(U(2.894),.628,.009,1.182,.665,.016,0x3295d6);
      if(s===-1){
        b.box(U(2.508),.694,.021,.297,.289,.017,0x2176b4);
        b.box(U(2.508),.694,.031,.254,.245,.017,0x309ade);
        b.box(U(2.508),.765,.041,.088,.027,.014,frame);
      }
      if(detail){
        const x=U(s===-1?3.103:2.913),width=s===-1?.623:1.01;
        for(const y of [.501,.767]){
          b.box(x,y,.021,width,.183,.015,0x184668);
          for(let j=0;j<5;j++)b.box(x,y-.07+j*.035,.032,width,.012,.017,0x4699cd);
          b.box(x,y,.044,.019,.184,.011,blue);
        }
        for(const z of [2.478,3.317])b.box(U(z),.339,.025,.102,.017,.02,frame);
        for(const z of [-3.353,...(s===-1?[-1.57]:[]),.383,3.51]){
          b.box(U(z),.297,.004,.123,.048,.019,trim);
          b.box(U(z),.298,.017,.092,.03,.011,0xff9d20,S.lamp);
        }
        for(const [z1,z2] of [[-3.54,-3.04],[-2.048,s===1?-1.789:1.041],...(s===1?[[-.251,1.033]]:[]),[2.058,3.613]]){
          b.box(U((z1+z2)/2),.201,.001,z2-z1,.024,.021,z1<0?silver:blue);
        }
        words(b,U(-2.575),.947,.017,.408,.072,'ELÉTRICO',blue,0,2.7);
      }
    });
    g.in(s*W,0,0,-s*PI/2,()=>{
      for(const [z1,z2] of glazingBays){
        if(z1<-3){
          g.face([U(-3.544),1.268,-.022],[U(z2),1.268,-.022],[U(z2),2.26,-.022],[U(-3.26),2.26,-.022],
            [0x273b4d,0x20323c,0x9ec3d4,0xbcd8ed]);
        }else glazing(g,U(z1),U(z2),1.181,2.26,-.022);
      }
    });
  }
}

function front(b,g,detail){
  const wind=(s,y)=>[s*(.925-.037*(y-1.04)),y,-3.715+.191*(y-1.04)];
  const side=(s,y)=>[s*W,y,F+.151+.173*Math.max(y-1.08,0)];
  const line=(from,to,c)=>b.face(wind(-1,from),wind(1,from),wind(1,to),wind(-1,to),c);
  line(1.012,1.116,black);
  line(2.237,2.573,black);
  line(2.573,2.638,white);
  g.face(wind(1,1.115),wind(-1,1.115),wind(-1,2.24),wind(1,2.24),
    [0x273945,0x243842,0x829eae,0x9abace]);
  // Printed frit around the curved windscreen and the rubber-mounted destination.
  b.box(0,2.424,-3.423,1.74,.281,.107,0x080f13);
  b.box(0,2.274,-3.399,1.73,.062,.197,rubber);
  for(const s of [-1,1]){
    b.face([s*.925,.184,-3.715],side(s,.184),side(s,1.04),wind(s,1.04),white);
    for(const [lo,hi,c] of [[1.04,2.581,black],[2.581,2.638,white]]){
      b.face(wind(s,lo),side(s,lo),side(s,hi),wind(s,hi),c);
    }
    b.beam(wind(s,1.081),wind(s,2.619),.075,.071,rubber);
    b.beam(side(s,1.07),side(s,2.611),.049,.053,white);
    // Extended two-piece mirrors, convex inset and integral indicators.
    chain(b,[[s*1.013,2.439,-3.182],[s*1.171,2.464,-3.302],
      [s*1.295,2.453,-3.605],[s*1.297,2.223,-3.729]],.04,black);
    b.in(s*1.297,2.087,-3.695,s*.334,()=>{
      b.box(0,0,0,.202,.377,.122,rubber);
      b.box(0,.021,-.039,.176,.393,.073,black);
      b.box(0,.053,.064,.163,.216,.019,0x7d9bac);
      b.panel(0,.053,.076,.148,.194,[0x485a65,0x667984,0xc0d9e3,0x97bcd4]);
      b.panel(0,-.116,.068,.152,.083,0x9ebdca);
      b.box(0,-.036,-.083,.177,.024,.01,0xffae3d,S.lamp);
    });
    if(detail)b.box(s*.946,2.315,-3.239,.148,.048,.193,rubber);
  }

  b.in(0,0,F,PI,()=>{
    b.box(0,.606,-.103,1.851,.847,.146,white);
    b.poly([[-.916,1.051],[.916,1.051],[.823,.893],[.721,.837],[-.721,.837],[-.823,.893]],-.024,.02,black);
    b.poly([[-.87,1.038],[.87,1.038],[.778,.924],[.194,.895],[.119,.852],[-.119,.852],[-.194,.895],[-.778,.924]],-.009,.021,white);
    b.poly([[-.7,.415],[-.642,.508],[.642,.508],[.7,.415],[.619,.354],[-.619,.354]],-.016,.028,black);
    b.box(0,.214,-.054,1.813,.069,.086,0xd1d2cd);
    b.box(0,.165,-.078,1.711,.04,.113,rubber);
    if(detail){
      for(const y of [.39,.432,.474])b.box(0,y,-.002,1.252,.011,.011,frame);
      words(b,0,.64,-.026,.523,.056,'B R A G A',0x467687,1);
      operator(b,0,.958,.012,.194);
    }
    plate(b,0,.431,.004);
    for(const s of [-1,1]){
      const x=s*.834;
      b.poly([[s*.72,.877],[s*.893,.922],[s*.893,.363],[s*.729,.345]],-.007,.034,0x949e9e);
      b.box(x,.616,.003,.141,.477,.026,black);
      for(const y of [.766,.618,.47]){
        disc(b,x,y,.019,.063,trim,12);
        disc(b,x,y,.021,.054,silver,12);
        disc(b,x,y,.023,.047,y===.47?0x954524:0x395265,12);
        b.box(x,y,.026,.067,.06,.008,y===.47?0xffab2a:ice,S.lamp);
      }
      b.beam([s*.608,.873,.008],[s*.773,.883,.008],.022,.025,ice,S.lamp);
      b.beam([s*.772,.883,.008],[s*.879,.991,.008],.022,.025,ice,S.lamp);
      b.box(s*.715,.299,-.012,.192,.032,.039,0xf5ebd7,S.lamp);
      if(detail){
        const x=s*.675;
        b.box(x,1.074,-.023,.085,.043,.039,rubber);
        b.beam([x,1.082,-.01],[s*.127,1.226,-.025],.018,.014,frame);
        b.beam([s*.02,1.204,-.043],[s*.65,1.235,-.05],.023,.011,rubber);
      }
    }
    if(detail)access(b,-.586,1.143,-.041,.056);
  });
}

function rear(b,g,lamps,detail){
  const skyBlue=0x248dd4;
  b.box(0,.721,B-.088,1.891,1.067,.142,skyBlue);
  b.box(0,1.336,B-.087,1.896,.331,.143,black);
  b.box(0,2.388,B-.087,1.896,.431,.143,black);
  b.box(0,2.381,B-.021,.645,.259,.022,0x090f14);
  b.box(0,1.34,B-.012,1.616,.113,.035,0x379dde);
  b.box(0,.747,B-.015,1.434,.792,.027,blue);
  b.box(0,.751,B-.004,1.398,.761,.027,skyBlue);
  b.box(0,.228,B-.042,1.892,.131,.126,blue);
  b.box(0,.157,B-.064,1.804,.041,.108,frame);
  b.box(0,.542,B+.011,.644,.196,.019,0x1066ab);
  plate(b,0,.546,B+.028);
  glazing(g,-.86,.86,1.494,2.186,B-.049);
  // A small rear TUB panel over a full-width battery inspection hatch.
  b.poly([[-.398,1.143],[.398,1.143],[.343,.882],[-.343,.882]],B+.011,.014,white);
  operator(b,0,1.013,B+.023,.443);
  if(detail){
    words(b,0,.772,B+.012,.733,.072,'100% ELÉTRICO',white,1,1.85);
    words(b,0,1.339,B+.013,.65,.062,'BRAGA',white,1,7.3);
    b.box(0,1.493,B-.023,.661,.031,.072,rubber);
    b.beam([.351,1.493,B+.011],[.141,1.543,B+.021],.019,.018,rubber);
    b.box(0,1.55,B+.021,.601,.024,.018,black);
  }
  for(const s of [-1,1]){
    const x=s*.843;
    b.box(s*.903,1.834,B-.069,.097,1.46,.103,black);
    for(const [lo,hi,c] of [[.186,1.089,skyBlue],[1.089,2.578,black],[2.578,2.67,skyBlue]]){
      b.face([s*.938,lo,B-.017],[s*W,lo,B-.116],[s*W,hi,B-.116],[s*.938,hi,B-.017],c);
    }
    b.poly([[s*.758,.412],[s*.758,.935],[s*.905,1.057],[s*.905,.498]],B-.002,.029,black);
    b.poly([[s*.781,.462],[s*.781,.909],[s*.886,1.009],[s*.886,.521]],B+.015,.022,0xad1f2c);
    b.box(x,.779,B+.026,.075,.273,.017,0xe32b2c,S.lamp);
    b.box(x,.628,B+.026,.073,.052,.017,0xff9d36,S.lamp);
    b.box(x,.563,B+.026,.071,.043,.017,0xe8ecdc,S.lamp);
    b.box(s*.585,.347,B+.009,.199,.027,.02,red);
    b.box(s*.77,2.499,B-.009,.122,.034,.027,0xe9332e,S.lamp);
    lamps.box(x,.779,B+.04,.079,.273,.01,0xff5337);
    if(detail){
      b.box(s*.591,.407,B+.018,.069,.052,.032,black);
      b.box(s*.591,.406,B+.037,.052,.031,.01,trim);
    }
  }
  b.box(0,2.557,B-.006,.551,.028,.021,red);
  lamps.box(0,2.556,B+.01,.529,.03,.013,0xff5b37);
  if(detail)access(b,.588,.599,B+.021,.081);
}

// Longitudinal stations (z, half-width, height) and the equipment housings
// are shared between the model and the surface supporting a roof landing.
const roofSkin=[[-3.419,.868,2.657],[-3.246,.982,2.754],[-2.998,1.043,2.773],
  [1.971,1.044,2.773],[3.484,1.035,2.746],[3.626,1.023,2.719],[3.729,.932,2.662]];
const roofPods=[
  [0,2.779,.916,1.629,.061,4.104,trim],
  [0,2.858,.914,1.598,.142,4.034,white],
  [0,2.94,1.779,1.434,.142,2.129,0xe1e4e0],
  [0,2.986,1.778,1.342,.078,2.069,white],
  [0,2.807,-2.131,1.03,.081,1.122,white],
  [0,2.856,-2.131,.92,.032,1.011,0x677780]
];
export function busTop(u,z){
  const x=Math.abs(u);
  if(z<roofSkin[0][0])return Math.max(z>-3.48?2.56:BUS.hood,1.04+(z+3.715)/.191);
  let y=2.62;
  for(let i=1;i<roofSkin.length;i++){
    const [b,r,q]=roofSkin[i];
    if(z>b)continue;
    const [a,w,h]=roofSkin[i-1],t=(z-a)/(b-a);
    const edge=clamp((x-w-(r-w)*t+.162)/.162,0,1);
    y=h+(q-h)*t-.103*edge*edge;
    break;
  }
  for(const [,mid,station,w,h,d] of roofPods){
    if(x<=w/2&&Math.abs(z-station)<=d/2)y=Math.max(y,mid+h/2);
  }
  if(Math.hypot(x-.374,z+.224)<.327)y=Math.max(y,2.96);
  return y;
}

function roof(b,detail){
  // Radiused edge rails, air intake and twin fans on the battery roof.
  let last;
  for(const [z,x,y] of roofSkin){
    const row=[[-x,2.59,z],[-x,2.646,z],[-x+.061,y-.026,z],[-x+.162,y,z],
      [x-.162,y,z],[x-.061,y-.026,z],[x,2.646,z],[x,2.59,z]];
    if(last)for(let j=0;j<7;j++){
      const c=j<2||j>4?(z>2?0x339ee0:white):0xf6f5ee;
      b.face(last[j],row[j],row[j+1],last[j+1],c);
    }
    if(!last||z===roofSkin.at(-1)[0]){
      b.face(row[0],row[7],row[4],row[3],last?0x329dde:white);
      b.tri(row[0],row[3],row[2],last?0x329dde:white);
      b.tri(row[7],row[5],row[4],last?0x329dde:white);
    }
    last=row;
  }
  b.box(0,2.546,.095,1.935,.134,6.943,0xccceca);
  for(const pod of roofPods)b.box(...pod);
  if(!detail)return;
  for(const s of [-1,1]){
    b.box(s*.799,2.866,.919,.024,.09,3.669,frame);
    for(let i=0;i<32;i++)b.box(s*.816,2.866,-.914+i*.116,.013,.095,.019,silver);
    b.box(s*.899,2.776,.423,.04,.047,5.935,white);
  }
  for(const x of [-.374,.374]){
    b.cyl(x,2.926,-.224,.323,.334,.043,black,20);
    b.cyl(x,2.943,-.224,.082,.08,.019,trim,10);
    for(let i=0;i<10;i++)b.in(x,2.952,-.224,i*TAU/10,()=>b.box(.194,0,0,.232,.009,.014,trim));
    for(const r of [.134,.211,.292])b.cyl(x,2.96,-.224,r,r,.013,trim,18,0,0,1,false);
  }
}

function doors(v,mat,glassMat,detail){
  // Two plug leaves, each with a separate transparent upper and lower pane.
  // Their local origin stays at the bus centre. They move out, then apart.
  const lights=new Batch();
  lights.box(1.034,.374,-1.02,.024,.021,1.292,0xffe684);
  lights.box(1.081,2.287,-1.02,.032,.011,.594,0x82efbb);
  for(const z of [-1.787,-.254])lights.box(1.051,.674,z,.012,.231,.016,0x6feeb9);
  v.stepLights=lights.mesh(lit(),false,false);
  v.body.add(v.stepLights);
  for(const sign of [-1,1]){
    const leaf=new T.Group(),b=new Batch(),g=new Batch();
    const z=-1.02+sign*.362;
    b.in(W-.014,0,z,-PI/2,()=>{
      for(const s of [-1,1]){
        b.box(s*.323,1.279,0,.076,1.993,.052,black);
        b.box(s*.342,1.282,.028,.02,1.962,.011,frame);
      }
      b.box(0,2.188,0,.71,.188,.052,black);
      b.box(0,.437,0,.71,.269,.052,black);
      b.box(0,.325,.025,.69,.038,.019,silver);
      b.box(0,1.136,0,.69,.12,.052,black);
      b.box(0,1.14,.026,.606,.027,.014,trim);
      const x=-sign*.288;
      b.box(x,1.172,.019,.082,.256,.059,rubber);
      b.box(x,1.188,.044,.032,.136,.021,trim);
      if(detail){
        b.box(0,.554,.032,.42,.019,.011,gold);
        b.beam([sign*.253,.828,-.044],[-sign*.289,1.651,-.044],.026,.028,gold);
        for(const y of [.943,1.745])b.box(sign*.257,y,-.041,.039,.423,.034,gold);
        b.box(0,2.141,.03,.24,.055,.011,sign>0?0x009b70:0x3178b7);
        words(b,0,2.141,.037,.204,.039,sign>0?'SAÍDA':'ENTRADA',white);
      }
    });
    g.in(W-.019,0,z,-PI/2,()=>{
      glazing(g,-.31,.31,.566,1.089,0);glazing(g,-.31,.31,1.187,2.139,0);
    });
    leaf.add(b.mesh(mat),g.mesh(glassMat,false,false));
    v.body.add(leaf);
    v.busDoors.push({leaf,sign});
  }
}

function seat(b,x,y,z,c,detail,driver=false){
  const fabric=driver?0x32424f:c;
  b.box(x,y-.054,z,.422,.109,.412,fabric);
  if(detail)b.beam([x,y-.058,z+.17],[x,y+.461,z+.223],.428,.084,fabric);
  // Upright seat back, inset cushion and rounded top handhold.
  b.box(x,y+.242,z+.192,.421,.482,.086,fabric);
  if(!detail)return;
  b.box(x,y+.237,z+.139,.356,.413,.041,tint(fabric,.8));
  b.box(x,y+.227,z+.243,.351,.388,.023,tint(fabric,.91));
  b.box(x,y-.259,z,.079,.369,.103,trim);
  if(driver)b.box(x,y+.595,z+.18,.318,.202,.125,frame);
  else{
    for(const s of [-1,1])b.box(x+s*.18,y+.504,z+.206,.043,.082,.056,c);
    b.box(x,y+.553,z+.205,.367,.043,.056,c);
    b.box(x,y+.555,z+.205,.307,.045,.058,tint(c,1.13));
  }
}

const riderColours=[
    [0xcb8860,0x382e2b,0x23756b,0x263344],[0xf0bb92,0x955a31,0xb15342,0x343b55],
    [0xb06c49,0x342824,0xe8c5a1,0x335273],[0xe2a777,0x594034,0xe8aa30,0x4b4d46],
    [0xefbc99,0x988b81,0x4b7aa1,0x2d3747],[0x8c5239,0x302b2a,0x96577c,0x35384d],
    [0xe9a773,0x482e26,0x718049,0x283c62]
];
function passenger(b,x,y,z,id,detail,driver=false){
  const [skin,hair,shirt,pants]=riderColours[id];
  if(!detail){
    b.cyl(x,y+.339,z,.197,.16,.463,shirt,7,0,0,.648);
    b.ell(x,y+.732,z-.046,.114,.146,.119,skin,7,4);
    b.ell(x,y+.807,z-.023,.123,.093,.121,hair,7,3);
    b.cyl(x,y+.593,z-.03,.052,.052,.12,skin,7);
    if(driver)for(const s of [-1,1]){
      b.ell(x+s*.042,y+.733,z-.15,.02,.01,.008,black,5,3);
      b.tube([[x+s*.149,y+.449,z],[x+s*.164,y+.253,z-.321]],.046,shirt,6,null,1,false);
      b.tube([[x+s*.164,y+.253,z-.321],[x+s*.183,y+.235,z-.515]],.033,skin,6);
    }
    return;
  }
  const h=(id%3-1)*.025;
  b.in(x,y,z,0,()=>{
    b.ell(0,.103,-.012,.179,.124,.133,pants,8,4);
    b.cyl(0,.317+h/2,-.026,.192,.149,.408+h,shirt,9,0,.1,.636);
    b.ell(0,.513+h,-.023,.197,.09,.121,shirt,8,4);
    b.cyl(0,.611+h,-.026,.064,.059,.118,skin,9);
    for(const s of [-1,1]){
      const arm=[s*.206,.284,-.085],hand=[s*.105,.207,-.272];
      // Seated limbs are tapered tubes; shoes are rounded with a sole.
      b.tube([[s*.143,.47+h,-.021],arm],[.056,.048],shirt,7);
      b.tube([arm,hand],[.044,.038],id%2?skin:shirt,7);
      b.ell(...hand,.047,.039,.069,skin,7,4);
      b.tube([[s*.082,.076,.031],[s*.096,.071,-.381]],[.066,.061],pants,7);
      b.tube([[s*.096,.071,-.357],[s*.094,-.334,-.339]],[.051,.046],pants,7);
      b.ell(s*.091,-.356,-.393,.056,.044,.1,id%2?rubber:silver,8,4);
      b.ell(s*.091,-.386,-.398,.058,.012,.104,tint(id%2?rubber:silver,.8),8,3);
    }
    b.in(0,.745+h,-.051,Math.sin(id*8.46)*.41,()=>{
      b.ell(0,0,0,.102,.136,.107,skin,9,6);
      b.ell(0,.085,.014,.111,.084,.112,hair,9,4);
      b.ell(0,.026,.072,.097,.097,.056,hair,8,4);
      if(id===1||id===5)b.ell(0,-.076,.084,.106,.157,.069,hair,7,5);
      if(id===3){b.ell(0,.089,-.002,.116,.062,.122,0x193e6e,9,4);b.ell(0,.062,-.108,.108,.009,.075,0x16345a,8,3)}
      b.ell(0,-.018,-.107,.014,.016,.011,tint(skin,.91),6,3);
      for(const s of [-1,1]){
        b.ell(s*.041,.007,-.101,.012,.006,.006,hair,6,3);
        b.ell(s*.041,.031,-.099,.019,.004,.004,hair,6,3);
      }
      b.ell(0,-.067,-.096,.023,.004,.005,tint(skin,.65),6,3);
    });
  });
}

function updateSeats(v){
  const capacity=v.seatEnds.length-1;
  const target=Number.isFinite(v.busLoad)?clamp(Math.round(v.busLoad),0,capacity):capacity;
  let n=target;
  if(!v.busCompact&&v.boardTime>.225&&v.busLoad!==undefined){
    // Leave time for the platform walker to reach the door. On the final
    // stop, successively empty the rows as the passengers alight.
    n=target?target-1:Math.min(v.busSeated??capacity,Math.floor((v.boardTime-.225)*4.04));
  }
  if(n===v.busSeated)return;
  v.busSeated=n;
  v.passengers.geometry.setDrawRange(0,v.seatEnds[n]);
  v.passengers.visible=n>0;
}

function cabin(v,b,mat,detail){
  const rail=0xf5c434,manifest=[];
  // Five three-seat rows and two side-facing folding seats by the wheelchair bay.
  for(let row=0;row<5;row++){
    const z=.416+row*.742,y=row===0?.892:1.168;
    for(const [col,x] of [-.748,-.296,.716].entries()){
      const id=[[0,-1,4],[-1,-1,2],[3,-1,-1],[-1,6,1],[5,-1,-1]][row][col];
      const c=row<2?0x1b79bb:0xbf2834;
      seat(b,x,y,z,c,detail);
      if(detail&&row===1)b.box(x,.627,z-.367,.414,.275,.311,0x46525b);
      if(id>=0)manifest[id]=[x,y,z];
    }
  }
  // One draw call for every rider on board. Varying the index range lets
  // both a player bus and an ambient bus change load without rebuilding.
  const riders=new Batch();
  v.seatEnds=[0];
  for(const [id,p] of manifest.entries()){
    passenger(riders,...p,id,detail);
    v.seatEnds.push(riders.index.length);
  }
  v.passengers=riders.mesh(mat,detail,detail);
  v.body.add(v.passengers);
  if(!detail){
    const uniform=new Batch();
    passenger(uniform,BUS.eye[0],.872,-2.548,4,false,true);
    v.driver=uniform.mesh(mat,false,false);
    v.body.add(v.driver);
  }
  for(const z of [-1.34,-.844]){
    b.in(-.775,0,z,PI/2,()=>seat(b,0,.765,0,0x2563a0,detail));
  }
  for(const s of [-1,1]){
    b.box(s*.814,2.432,.141,.35,.152,6.905,0xe5e4d8);
    b.box(s*.549,2.475,.141,.142,.037,6.561,0xfffae0,S.lamp);
    b.box(s*.651,2.263,.654,.036,.037,5.641,rail);
    if(detail){
      for(const z of [-1.709,-.263,1.086,2.316]){
        const x=s>0?.759:-.771;
        chain(b,[[x,z>1?.73:.365,z],[x,2.088,z],[s*.652,2.268,z],[s*.652,2.482,z]],.032,rail);
        b.box(x,1.326,z,.061,.116,.067,rail);
        b.box(x,1.348,z-.037,.044,.061,.015,red);
      }
      for(let j=0;j<5;j++){
        const z=-.315+j*.72,x=s*.655;
        b.box(x,2.195,z,.017,.155,.026,rubber);
        chain(b,[[x,2.134,z],[x,2.016,z-.074],[x,2.016,z+.074],[x,2.134,z]],.021,rail);
      }
    }
  }
  if(!detail)return;
  b.box(0,2.45,0,.453,.065,6.809,0xd7d6ca);
  for(const z of [1.124,.068])b.box(.134,z>1?.727:.495,z,.594,.021,.046,gold);
  b.box(-.416,1.68,-1.873,.746,.079,.062,frame);
  b.box(-.416,1.13,-1.873,.748,1.046,.072,0x535f68);
  b.box(.748,1.08,-1.724,.391,.61,.039,0xc0c7ca);
  b.box(.628,1.427,-1.666,.171,.29,.097,blue);
  b.panel(.628,1.457,-1.615,.119,.099,black);
  b.panel(.628,1.451,-1.611,.091,.031,0x62e6c3,S.lamp);
  for(const z of [-1.727,-.289])b.box(.556,1.182,z,.036,1.619,.037,gold);
  chain(b,[[.556,1.971,-1.727],[.556,2.138,-1.567],[.556,2.138,-.438],[.556,1.971,-.289]],.03,rail);
}

function cockpit(v,b,mat,detail){
  const [x]=BUS.eye;
  seat(b,x,.872,-2.514,0x263344,detail,true);
  b.box(x,.562,-2.501,.339,.561,.363,frame);
  b.box(0,.841,-3.491,1.874,.425,.398,0x4a5760);
  b.box(0,1.064,-3.485,1.871,.075,.395,0x66757d);
  b.box(x,1.137,-3.437,.858,.301,.277,0x31404c);
  if(!detail)return;
  // Instrument binnacle with a live speed needle behind the tilted wheel.
  b.box(x,1.269,-3.411,.867,.054,.237,0xb7c2c7);
  b.box(x,1.29,-3.293,.833,.017,.041,0x586776);
  for(const s of [-1,1]){
    b.beam([x+s*.383,1.289,-3.266],[x+s*.42,1.17,-3.266],.038,.051,trim);
    b.beam([x+s*.42,1.17,-3.266],[x+s*.385,1.074,-3.266],.038,.05,trim);
  }
  b.box(x,1.169,-3.296,.822,.181,.047,black);
  b.box(x,1.057,-3.312,.846,.052,.061,0xbac7c9);
  const sx=x-.066,sy=1.182,sz=-3.265;
  disc(b,sx,sy,sz,.093,0x879aab,24);
  disc(b,sx,sy,sz+.002,.086,0x122637,24);
  for(let i=0;i<19;i++){
    const a=3.76-i*4.38/18;
    const c=i>15?0xf96847:0xb1deef,k=i%2?.075:.068;
    b.beam([sx+k*Math.cos(a),sy+k*Math.sin(a),sz+.006],
      [sx+.084*Math.cos(a),sy+.084*Math.sin(a),sz+.006],.003,.003,c);
    if(!(i%4))words(b,sx+.055*Math.cos(a),sy+.055*Math.sin(a),sz+.01,.039,.014,String(i*5),white);
  }
  words(b,sx,sy-.039,sz+.011,.061,.012,'km/h',ice);
  const gauge=new Batch();
  gauge.box(0,.029,0,.005,.089,.004,0xff5325,S.lamp);
  disc(gauge,0,0,.005,.009,red,9);
  v.speedNeedle=gauge.mesh(mat,false,false);
  v.speedNeedle.position.set(sx,sy,sz+.019);
  v.body.add(v.speedNeedle);

  b.panel(x-.273,1.173,-3.267,.166,.126,0x153648);
  operator(b,x-.273,1.183,-3.264,.114);
  for(let i=0;i<7;i++)b.panel(x-.326+i*.018,1.138,-3.262,.013,.011,i<6?0x52e99b:trim,S.lamp);
  b.panel(x+.194,1.172,-3.267,.237,.126,0x153648);
  words(b,x+.181,1.191,-3.262,.17,.031,'BRAGA',0xbee9f8,1,1.9);
  words(b,x+.177,1.144,-3.262,.111,.017,'ECO',0x72f8b1,1,1.8);
  b.box(x,.992,-3.198,.182,.123,.27,frame);
  b.box(x,.966,-3.111,.128,.09,.192,rubber);
  b.beam([x,.856,-3.258],[x,1.015,-3.051],.093,.083,black);
  const upper=new T.Group();
  upper.position.set(x,1.021,-3.073);
  upper.rotation.x=-.64;
  v.body.add(upper);
  const wheel=new Batch();
  wheel.arc(0,0,0,.191,.033,.039,0x1d262e,36,.191,0,TAU);
  wheel.arc(0,0,.018,.193,.008,.01,0x343d43,36,.193,0,TAU);
  wheel.poly([[-.197,.039],[-.086,.072],[.085,.072],[.197,.037],[.19,-.014],[.087,-.023],[.038,-.094],
    [.031,-.206],[-.031,-.206],[-.038,-.094],[-.087,-.023],[-.19,-.014]],.004,.032,silver);
  for(const s of [-1,1]){
    wheel.box(s*.133,.016,.02,.065,.037,.019,black);
    for(let i=0;i<3;i++)wheel.panel(s*(.111+i*.021),.016,.031,.011,.008,white);
  }
  wheel.poly([[-.082,.071],[.082,.071],[.076,-.049],[.044,-.087],[-.044,-.087],[-.076,-.049]],.036,.029,black);
  disc(wheel,0,0,.053,.041,silver,18);disc(wheel,0,0,.054,.037,0x172b3b,18);
  operator(wheel,0,0,.057,.058);
  v.column=wheel.mesh(mat);
  upper.add(v.column);

  // Fare console, door controls, stalks and rear cabin mirror.
  for(const s of [-1,1]){
    b.beam([x,.997,-3.261],[x+s*.286,1.067,-3.137],.029,.026,rubber);
    b.box(x+s*.271,1.063,-3.136,.056,.031,.048,frame);
  }
  b.box(.119,1.087,-3.108,.283,.106,.299,0x242f3b);
  b.box(.129,1.227,-3.129,.259,.178,.073,black);
  b.panel(.129,1.233,-3.089,.227,.122,0x156887);
  words(b,.129,1.259,-3.087,.177,.024,'TUB   ·   Braga',white,1);
  b.panel(.129,1.205,-3.087,.181,.031,0x24967b);
  words(b,.129,1.205,-3.086,.142,.017,'VALIDAR',white,1,2.4);
  for(let i=0;i<5;i++){
    const X=.03+.046*i;
    b.box(X,1.143,-3.02,.04,.021,.065,[red,0x1fa078,0x2d896c,trim,trim][i]);
  }
  b.box(.365,.936,-3.229,.351,.135,.133,frame);
  for(let i=0;i<5;i++)b.box(.247+i*.058,.949,-3.151,.044,.068,.021,i===4?red:rubber);
  chain(b,[[.418,.596,-2.837],[.418,1.118,-2.988],[.418,1.276,-3.341],[.418,1.043,-3.569]],.039,gold);
  b.box(.159,2.167,-3.289,.043,.202,.04,rubber);
  b.in(.16,2.056,-3.286,.29,()=>{
    b.box(0,0,0,.304,.151,.034,black);
    b.panel(0,0,.019,.283,.128,[0x345059,0x39454a,0x9baebd,0x87a2ad]);
    b.panel(0,.05,.02,.277,.012,0xc0c9d1);
  });
}

// Reuse the player's actual head, clothes and build. Bake the seated pose to
// a single draw call when the appearance changes. Leave the backpack off in
// the driver's seat so it doesn't pass straight through the backrest.
function seatedDriver(mat,look){
  const rig=new Walker(mat,true,8,{...look,bag:1});
  rig.shadow.removeFromParent();
  rig.shadow.geometry.dispose();
  rig.shadow.material.dispose();
  rig.pelvis.position.set(BUS.eye[0],.975,-2.548);
  rig.pelvis.rotation.set(0,0,0);
  rig.chest.rotation.set(-.158,0,0);
  rig.head.rotation.set(.148,0,0);
  for(const {thigh,shin,foot,s} of rig.legs){
    thigh.rotation.set(1.471,0,s*.035);
    shin.rotation.set(-1.145,0,0);
    foot.rotation.set(-.216,-s*.053,0);
  }
  // The slight forward lean puts both hands on the rim.
  for(const {arm,elbow,s} of rig.arms){
    arm.rotation.set(.759,0,-s*.063);
    elbow.rotation.set(.659,0,0);
  }
  rig.root.updateMatrixWorld(true);
  const pieces=[];
  rig.root.traverse(m=>{
    if(m.isMesh)pieces.push(m.geometry.applyMatrix4(m.matrixWorld));
  });
  const result=mergeGeometries(pieces);
  for(const g of pieces)g.dispose();
  return result;
}
