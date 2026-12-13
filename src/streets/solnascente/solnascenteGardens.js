import {leafyCrown as crown} from '../../scenery/foliage.js';
import {S} from '../../render/surfaces.js';
import {both} from '../../scenery/architecture.js';
import {tint} from '../../render/geometry.js';
import {clamp} from '../../core/math.js';
import {walls,metres,bearing,grid,solNascenteBounds} from '../../world/sites/solnascentePlots.js';
import {driveway,approach} from './solnascenteStreet.js';
import {courts} from './solnascenteCourts.js';
import {white,zinc,metal,ivory,slate,plant} from './solnascenteDetails.js';
import {words} from '../../render/lettering.js';

const hedge=0x486136,grey=0x89847e;
function meter(b,x,y,z,k){
  const W=k===1?.451:.618,H=k===1?.381:.569;
  b.panel(x,y,z,W+.075,H+.074,0xb7af9f);
  b.panel(x,y,z+.014,W,H,0xe1ddd4);
  b.panel(x,y+.059,z+.026,W*.592,H*.211,0x676863);
  b.box(x+W*.394,y,z+.043,.026,.067,.034,slate);
}
function wicket(b,x,y,z,W,H,q,c,vertical){
  if(q>1){
    b.panel(x,y+H*.5-.056,z,W,H+.102,c);return;
  }
  b.box(x,y+H*.443-.043,z,W,H*1.135,.083,c);
  if(!q){
    const n=vertical?Math.floor(W/.168):Math.floor(H/.18);
    for(let i=1;i<n;i++){
      const X=vertical?x+W*(i/n-.5):x;
      const Y=vertical?y+H*.446:y+H*i/n;
      b.panel(X,Y,z+.049,vertical?.012:W-.058,vertical?H*1.087:.015,tint(c,.772));
    }
    for(const a of both)b.box(x+W*.483*a,y+H*.451,z+.051,.056,H*1.13,.052,tint(c,1.083));
    b.box(x+(W*.5-.184),y+.861,z+.102,.044,.194,.058,metal);
  }
  b.box(x,y+H,z,W+.045,.043,.15,tint(c,.832));
}
function fence(b,x,lo,z,W,H,shade,q,rail=false){
  if(W<.04)return;
  const top=H-(rail?.291:0);
  b.box(x,lo+(top-.542)*.5,z,W+.009,top+.543,.184,shade,S.stucco);
  if(q>1)return;
  b.box(x,lo+top,z,W+.072,.079,.226,tint(shade,.836),S.granite);
  if(rail){
    for(let k=1;k<=2;k++)b.box(x,lo+top+k*.14,z,W,.026,.036,ivory);
    for(const s of both)b.box(x+(W*.5-.063)*s,lo+top+.15,z,.032,.3,.034,ivory);
  }
}
function gardenSurface(b,p,origin,height,u,width,d,shade,tex){
  const at=(x,t)=>[x,p.base(origin+x,t)-height+.046,t];
  const a=u-width*.5,c=u+width*.5;
  b.face(at(a,d),at(c,d),at(c,.046),at(a,.046),shade,tex,[0,0,width*.43,0,width*.43,d*.516,0,d*.516]);
}

// Dedicated street frontage for Rua do Sol Nascente 33: far-left pier,
// cream-grey pedestrian gate, "33" intercom pier, sloped meter wall, wide
// two-panel silver-grey sliding driveway gate, and right meter wall.
function slopedWall(b,u0,u1,lo0,lo1,H,body,q){
  const z=.09,cap=0xc7c0b2;
  const b0=lo0-.45,b1=lo1-.45,t0=lo0+H,t1=lo1+H;
  b.face([u0,b0,z],[u1,b1,z],[u1,t1,z],[u0,t0,z],body,S.stucco,[0,0,1,0,1,1,0,1]);
  b.face([u1,b1,-z],[u0,b0,-z],[u0,t0,-z],[u1,t1,-z],body,S.stucco,[0,0,1,0,1,1,0,1]);
  b.face([u0,t0,z],[u1,t1,z],[u1,t1,-z],[u0,t0,-z],cap,S.granite);
  if(q>1)return;
  b.beam([u0,t0+.03,0],[u1,t1+.03,0],.06,.22,cap);
  if(!q)b.beam([u0+.06,t0+.11,.02],[u1-.06,t1+.11,.02],.055,.045,0xd7d6cf);
}

function forecourt33(b,p,x,y,d,q,side){
  const W=p.lot,half=W*.5,s=side;
  const X=f=>s*(f*W-half);
  const loAt=u=>p.base(x+u,d)-y+.029;
  const body=0xede6d5,cap=0xc7c0b2,frame=0x767b7e,leaf=0xb1b7bc,ped=0xd7d2c5;
  if(q<2){
    gardenSurface(b,p,x,y,X(.665),W*.65,d+.20,0xb5b0a7,S.interlock);
    gardenSurface(b,p,x,y,X(.17),W*.34,d+.12,0xd8d2c4,S.graniteFloor);
  }
  const skew=Math.atan2(p.depth(x+half)-p.depth(x-half),W);
  b.in(0,0,d,skew,()=>{
    // Piers along the frontage
    const pier=(f,w,H)=>{
      const u=X(f),lo=loAt(u);
      b.box(u,lo+(H-.45)*.5,0,w,H+.45,.25,body,S.stucco);
      if(q<2)b.box(u,lo+H+.03,0,w+.04,.065,.28,cap,S.granite);
      return [u,lo];
    };
    pier(.015,.26,1.52);
    const [u33,lo33]=pier(.153,.27,1.48);
    pier(.335,.27,1.46);
    pier(.806,.28,1.46);
    pier(.986,.26,1.42);

    // Pedestrian gate (f = 0.030..0.138) with narrow left sidelight + main leaf
    const pg0=X(.030),pg1=X(.138),pgU=(pg0+pg1)*.5,pgW=Math.abs(pg1-pg0),pgLo=loAt(pgU),pgH=1.42;
    b.box(pgU,pgLo+pgH*.5,0,pgW,pgH,.065,ped);
    if(q<2){
      for(const u of [pg0+.025,pg0+pgW*.31,pg1-.025])b.box(u,pgLo+pgH*.5,0,.045,pgH+.02,.085,frame);
      for(const dy of [.03,pgH-.02])b.box(pgU,pgLo+dy,0,pgW,.045,.085,frame);
    }

    // House number "33" & video intercom on the pier next to the pedestrian gate
    if(!q){
      b.box(u33,lo33+1.26,.135,.095,.19,.04,0x45494b);
      b.panel(u33,lo33+1.29,.158,.055,.075,0xcfd6d8);
      words(b,u33,lo33+1.04,.132,.19,.12,'33',0x2a2d30,0);
    }

    // Left meter wall (f = 0.168..0.320)
    const lw0=X(.168),lw1=X(.320),lwLo0=loAt(lw0),lwLo1=loAt(lw1);
    slopedWall(b,lw0,lw1,lwLo0,lwLo1,1.36,body,q);
    if(!q){
      const midU=(lw0+lw1)*.5,midLo=(lwLo0+lwLo1)*.5;
      // Two recessed light-grey meter doors + small white cabinet
      for(const [du,mw,mh,col] of [[-.32,.46,.38,0xc7c8c2],[.12,.28,.34,0xc7c8c2],[.44,.22,.28,0xe6e4dc]]){
        b.panel(midU+du,midLo+.64,.098,mw+.05,mh+.05,0x8b8c87);
        b.panel(midU+du,midLo+.64,.106,mw,mh,col);
      }
    }

    // Wide two-panel silver-grey sliding driveway gate (f = 0.350..0.790)
    const g0=X(.350),g1=X(.790),gM=(g0+g1)*.5;
    const glo0=loAt(g0),glo1=loAt(g1),gloM=(glo0+glo1)*.5,gH=1.34;
    const zf=.042,zb=-.042;
    b.face([g0,glo0+.04,zf],[g1,glo1+.04,zf],[g1,glo1+gH,zf],[g0,glo0+gH,zf],leaf);
    b.face([g1,glo1+.04,zb],[g0,glo0+.04,zb],[g0,glo0+gH,zb],[g1,glo1+gH,zb],leaf);
    if(q<2){
      for(const dy of [.05,gH*.47,gH]){
        b.beam([g0,glo0+dy,0],[g1,glo1+dy,0],.06,.095,frame);
      }
      for(const [gu,gl] of [[g0+.03,glo0],[gM,gloM],[g1-.03,glo1]]){
        b.box(gu,gl+gH*.5+.02,0,.07,gH+.04,.095,frame);
      }
    }

    // Right meter wall (f = 0.822..0.972)
    const rw0=X(.822),rw1=X(.972),rwLo0=loAt(rw0),rwLo1=loAt(rw1);
    slopedWall(b,rw0,rw1,rwLo0,rwLo1,1.34,body,q);
    if(!q){
      const midU=(rw0+rw1)*.5,midLo=(rwLo0+rwLo1)*.5;
      b.panel(midU-.24,midLo+.60,.098,.48,.34,0x848784);
      b.panel(midU-.24,midLo+.60,.106,.42,.28,0xc2c5c2);
      b.panel(midU-.24,midLo+.63,.112,.22,.09,0x555b5a);
      b.panel(midU+.28,midLo+.66,.098,.32,.40,0x9b988e);
      b.panel(midU+.28,midLo+.66,.106,.27,.35,0xdcd9ce);
    }
  });
}

// A physical frontage for each dwelling. Up the incline the walls are
// stepped, with a second low gate beside the opening for the car.
export function forecourt(b,p,x,i,y,d,seed,q,side){
  if(p.style==='brickpanel'){forecourt33(b,p,x,y,d,q,side);return;}
  const {lot:W,style}=p,half=W*.5;
  const concrete=style==='quarry'||style==='aqua'||style==='glass';
  const narrow=style==='brick';
  const tall=style==='terrace'||style==='oxide'||style==='white';
  const brickpanel=style==='brickpanel';
  const body=brickpanel?0xf4f1e8:concrete?0xf0eee8:tall?tint(0xe4ddca,.961+(seed%4)*.025):ivory;
  const face=brickpanel?0x8f9598:concrete||style==='white'?seed%3===0?0x5b5751:0x797875:seed%4===0?0xc1bdb5:0xf2eee3;
  const H=concrete?1.394:style==='brick'?1.113:1.291+(seed%5)*.064;
  const door=Math.min(W*.414,3.588),small=1.032;
  const middle=side*(half-.216-door*.5);
  const passage=-side*(half-.764);
  const edge=-half+1.328,other=half-door-.301;
  const length=other-edge,K=side*(other+edge)*.5;
  const lo=p.base(x,d)-y+.029;
  if(q<2){
    gardenSurface(b,p,x,y,middle,door,d+.211,0xb5b0a7,S.interlock);
    gardenSurface(b,p,x,y,passage,small,d+.126,0xe1dbcb,S.graniteFloor);
    if(i>0){
      const U=-half;
      b.box(U,lo+.211,d*.5,.135,1.588,d+.074,tint(body,.919),S.stucco);
      if(!q)b.box(U,lo+.999,d*.5,.171,.071,d,tint(body,.777));
    }
  }
  // Match each gate to the wall in plan even when the house is angled.
  const skew=Math.atan2(p.depth(x+half)-p.depth(x-half),W);
  b.in(0,0,d,skew,()=>{
    wicket(b,middle,lo,0,door,H-.097,q,face,!concrete);
    wicket(b,passage,lo,0,small,H-.061,q,face,!concrete);
    fence(b,K,lo,0,length+.138,H,body,q,seed%3===2&&length>1.141);
    if(q>1)return;
    for(const u of [-half+.061,side*other,-side*(half-1.355),half-.152]){
      b.box(u,lo+(H-.397)*.5,0,.213,H+.409,.274,body,S.limestone);
      b.box(u,lo+H+.037,0,.239,.083,.301,tint(body,.864));
    }
    if(!q){
      const u=K-side*length*.25;
      meter(b,u,lo+.582,.104,1);
      if(length>2.51)meter(b,K+side*length*.29,lo+.524,.105,0);
      const bell=side*edge;
      b.box(bell,lo+1.053,.167,.113,.292,.064,0x57595a);
      b.panel(bell,lo+1.137,.203,.074,.054,zinc);
      b.panel(bell,lo+1.004,.203,.069,.061,0x9caea3);
      b.box(K,lo+.798,.154,.342,.071,.061,0x666762);
    }else{
      b.panel(K,lo+.645,.121,.487,.369,0xd7d3ca);
      b.panel(K,lo+.676,.139,.269,.079,0x75746e);
    }
  });
  if(q>1)return;
  if(d>1.87){
    const u=K+side*.109,depth=d*.583;
    const floor=p.base(x+u,depth)-y;
    if(!q){
      const size=clamp(length*.46,.681,1.283);
      const raised=seed%5===1&&!narrow;
      if(narrow){
        const h=.68+(seed%4)*.09;
        b.cyl(u,floor+h*.417,depth,.136,.261,h*1.153,0x835639,7);
        plant(b,u,floor+h,depth,size,seed);
        plant(b,u,floor+h+.11,depth,size*.705,seed+7);
      }else plant(b,u,floor+(raised?.084:.057),depth,size,seed,raised);
    }else b.ell(u,floor+.795,depth,.543,.541,.498,hedge,6,3);
  }
}

function blueTile(b,x,y,z,text){
  b.box(x,y,z,1.386,.441,.061,0xd9e1d7);
  b.panel(x,y,z+.043,1.328,.395,0x275282);
  b.panel(x,y,z+.052,1.285,.346,0xe8ecdc);
  const rua=text.startsWith('Rua')?'RUA DO':'TRAVESSA DO';
  words(b,x,y+.095,z+.069,1.079,.077,rua,0x204271,1,1.331);
  words(b,x,y-.057,z+.069,1.176,.126,'SOL NASCENTE',0x1e4478,2,1.423);
}
function railWall(b,H,type,span,change){
  const gate=type==='portal',screen=type==='screen';
  const base=screen?H-.627:H;
  const color=screen?0xe2e1d7:0xf2dfa8;
  if(gate){
    const W=span*.479;
    for(const k of both){
      b.box(k*W*.5,.546,0,W-.043,2.19,.103,metal,S.ribbed);
      b.box(k*(W-.11),.623,0,.063,2.07,.116,0x535e5b);
    }
  }else fence(b,0,0,0,span+.038,base,color,1);
  const height=screen?.816:gate?.672:.513;
  const y=gate?1.622:base;
  if(screen){
    b.box(0,y+.397,0,span,.814,.045,0x94a1a0,S.glass);
    b.box(0,y+.818,0,span,.045,.086,slate);
  }else{
    for(const v of [.077,height-.107])b.box(0,y+v,0,span,.041,.067,white);
    const n=Math.floor(span/.194);
    for(let i=0;i<n;i++){
      const u=span*((i+.5)/n-.5);
      b.box(u,y+height*.48,0,.027,height,.028,ivory);
      if(gate)b.cyl(u,y+height+.05,0,0,.039,.127,ivory,4);
    }
  }
  for(const k of both){
    const Y=y+height+change*k+.166,W=screen?.069:gate?.382:.221;
    const c=screen?slate:color;
    b.box(k*(span*.5-.035),Y*.5-.337,0,W,Y+.674,W,c);
    if(!screen){
      b.box(k*(span*.5-.035),Y,0,W+.09,.106,W+.089,white);
      b.cyl(k*(span*.5-.035),Y+.166,0,.008,W*.747,.254,ivory,4,0,Math.PI*.25);
    }
  }
}
function partition(b,w,segment,id){
  const [x,z,u,v,H,type]=segment;
  const angle=bearing+Math.atan2(v-z,u-x);
  const length=Math.hypot(u-x,v-z);
  const anchor=t=>metres(x+(u-x)*t,z+(v-z)*t);
  const n=Math.max(1,Math.ceil(length/5.276));
  const color=type==='white'?0xf2efe7:type==='vine'?0xc9c1aa:0xe4dac3;
  const span=length/n;
  for(let i=0;i<n;i++){
    const [X,Z]=anchor((i+.5)/n),h=w.height(X,Z);
    b.in(X,h,Z,angle,()=>{
      const section=H-.069*(i%2);
      const next=w.height(...anchor((i+1)/n))-h;
      if(type==='rail'||type==='portal'||type==='screen'){
        railWall(b,H,type,span,next);return;
      }
      if(id===20){
        // House 33 SW side-yard fence: pale cream horizontally-divided metal panels
        // framed by brushed grey steel posts, matching the 2024 street elevation.
        const pf=0xe7e1d1,st=0x767b7e,pH=1.34;
        b.box(0,pH*.5-.18,0,span-.04,pH+.36,.075,pf);
        for(const dy of [.02,pH*.48,pH])b.box(0,dy,0,span+.02,.055,.105,st);
        b.box(span*.5,pH*.5+.02,0,.085,pH+.12,.115,st);
        b.box(-span*.5,pH*.5+.02,0,.085,pH+.12,.115,st);
        return;
      }
      fence(b,0,0,0,span+.031,section,color,1);
      b.box(span*.5,H*.369+next,0,.275,H+.603,.31,color,S.limestone);
      b.box(span*.5,H*.869+.311+next,0,.31,.095,.361,tint(color,.814));
      if(type==='vine'){
        for(let j=0;j<3;j++){
          const a=(j-1)*span*.312;
          b.ell(a,H+.231-j*.063,.095,span*.243,.464,.461,
            j%2===0?0x446132:0x586636,7,4);
        }
      }
      if(id===0&&i===0)blueTile(b,0,1.072,.162,'Rua');
      if(id===13&&i===0)blueTile(b,0,.963,.161,'Travessa');
      if(id===15&&i===0)blueTile(b,0,.927,.161,'Rua');
    });
  }
}
function smallTree(b,w,u,v,i){
  const [x,z]=metres(u,v);
  if(w.blocked(x,z,.198))return;
  for(const pt of [...w.points.query(x,z,1.31),...(w.furniture?.query(x,z,1.31)||[])]){
    if([0,1,2,3,'lamp','classic','tree'].includes(pt.kind))return;
  }
  const height=w.floor(x,z,null),seed=i*31+7;
  const H=2.741+.31*Math.sin(.63*seed);
  const r=1.341+.302*Math.cos(seed*9.993);
  const start=b.tex.length;
  const shades=[0x47612e,0x4c6c32,0x587238,0x6a813a,0x467039,0x515e2f];
  const tone=shades[seed%6];
  b.in(x,height,z,bearing,()=>{
    b.box(0,.026,0,.876,.082,.699,0x524332,S.earth);
    for(let s of both)b.box(0,.057,s*.374,.968,.083,.067,grey);
    const lean=.31*Math.sin(seed);
    b.beam([0,-.041,0],[lean,H*.806,-.106],.151,.146,0x675342);
    for(let k=0;k<4;k++){
      const a=i*.361+k*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);
      const X=c*r*.572,Z=s*r*.583,Y=H+.508+.251*Math.cos(a*4.82);
      b.beam([lean,H*.602,-.057],[X,Y,Z],.081,.072,0x705238);
      crown(b,X,Y,Z,r*.762,r*.843,r*.764,tint(tone,k%2===0?.954:1.117),seed+11*k);
    }
    crown(b,lean,H+1.313,.031,r*.894,r*.932,r*.851,tint(tone,1.153),seed+21);
    crown(b,.069,H+1.498,-.411,r*.617,r*.734,r*.614,tint(tone,1.24),seed+31);
  });
  b.cutaway(start);
}

// Tree centres follow the 2025 crowns. The treeless gaps in front of the
// garages alternate with small groups. Leave the parked-car strip clear.
const groups=[
  [[4.7,-5.644],[17.114,7.004],[19.213,14.336],[22.617,9.578],
    [24.464,21.746],[-13.42,-8.351],[-4.763,-16.992],[22.018,3.943],[31.918,-7.413],[42.176,-8.613],
    [54.612,-6.733],[55.104,3.084],[60.232,3.251],[67.502,3.139]],
  [[78.916,3.267],[88.263,3.101],[93.385,3.392],[91.727,-8.611],
    [104.22,3.11],[110.364,3.014],[115.621,3.262],[118.116,-8.494],[127.624,3.268]],
  [[143.547,3.147],[151.294,3.284],[156.143,3.087],[164.322,3.32],
    [167.674,-20.56],[167.614,-28.516],[159.488,-14.873],[159.473,-28.551],
    [159.469,-36.561],[154.821,-41.413],[171.611,3.123],[176.136,3.215]],
  [[185.972,3.12],[192.557,3.292],[198.248,3.464],[208.177,3.343],
    [202.163,-8.382],[216.381,3.211],[223.478,-1.647],[229.81,-10.193],
    [200.967,-21.326],[204.861,-20.347],[207.544,-18.829],[211.531,-17.083],
    [213.753,11.653],[216.908,17.822],[215.606,24.334],[214.344,31.887],
    [231.923,-17.167],[234.924,-24.313],[237.341,-30.243],[243.631,-34.562]],
];

function skip(b,w,u,v,tone,wide=false){
  const [x,z]=metres(u,v),height=w.floor(x,z,null),a=bearing;
  if(w.blocked(x,z,.51))return;
  const start=b.tex.length;
  b.in(x,height,z,a,()=>{
    if(wide){
      b.box(0,1.055,0,1.289,2.104,1.121,tone);
      b.box(0,2.113,0,1.369,.184,1.184,tint(tone,1.21));
      b.panel(0,1.477,.571,1.092,.487,0x203d32);
      b.panel(0,1.817,.572,.759,.078,white);
      b.box(0,.647,.569,.991,.697,.166,tint(tone,1.256));
      return;
    }
    b.box(0,.621,0,1.379,.916,.864,tone);
    b.box(0,1.104,0,1.465,.149,.981,0x262d2c);
    b.panel(0,.864,.439,.511,.161,tint(tone,1.831));
    for(let k of both){
      b.box(.589*k,.161,0,.11,.286,.167,slate);
      b.box(.686*k,.921,.469,.074,.153,.063,zinc);
    }
  });
  b.cutaway(start);
}

function yard33(b,w){
  // House 33 SW side yard: dark timber pergola directly behind wall #20 and
  // trimmed cypress/laurel hedge along the SW boundary toward the pool.
  const wood=0x69452e,woodTop=0x785136;
  const [px,pz]=metres(90.1,9.6),py=w.height(px,pz);
  const start=b.tex.length;
  b.in(px,py,pz,bearing,()=>{
    const W=4.9,D=3.9,H=2.45;
    for(const u of [-W*.5,0,W*.5]){
      for(const v of [-D*.5,D*.5]){
        b.box(u,H*.5-.15,v,.13,H+.30,.13,wood,S.woodDeck);
      }
    }
    for(const v of [-D*.5,D*.5])b.box(0,H,v,W+.35,.15,.13,woodTop,S.woodDeck);
    for(let i=0;i<=8;i++){
      const u=-W*.5+W*i/8;
      b.box(u,H+.11,0,.08,.11,D+.32,woodTop,S.woodDeck);
    }
    // Small leafy shrubs/vines growing up beside the pergola posts
    for(const [u,v,r] of [[-1.6,-1.1,.72],[-.4,1.2,.65],[1.3,-1.0,.58]]){
      b.ell(u,1.45,v,r,r*.88,r*.76,0x496b34,6,3,.3);
    }
  });
  // Lush dark-green trimmed hedge along the SW boundary wall (u = 86.0, v = 8.4..24.5)
  for(let k=0;k<11;k++){
    const v=8.6+k*1.52;
    const [hx,hz]=metres(86.2,v),hy=w.height(hx,hz);
    const col=k%2?0x3a582b:0x456533;
    b.ell(hx,hy+1.15,hz,.72,1.22,.92,col,7,4,.15*k);
    b.ell(hx,hy+1.75,hz,.56,.74,.78,tint(col,1.1),6,3,.2*k);
  }
  b.cutaway(start);
}

export function gardens(b,w,n){
  const [start,end]=[[-40,65],[65,135],[135,178],[178,275]][n];
  courts(b,w,start,end);
  for(const {sun:p} of solNascenteBounds(w)){
    if(!p.doors)continue;
    const bp=p.style==='brickpanel';
    const width=bp?3.99:Math.min(p.lot*.414,3.588);
    for(let i=0;i<p.count;i++){
      const mid=(i+.5)*p.lot-p.W*.5;
      const gate=mid+p.doors[i]*(bp?.07*p.lot:p.lot*.5-.216-width*.5);
      const [u]=grid(...p.at(gate,p.depth(gate)));
      if(u>=start&&u<end)driveway(b,w,u,width);
    }
  }
  for(let i=0;i<walls.length;i++){
    const mid=(walls[i][0]+walls[i][2])*.5;
    if(mid>=start&&mid<end)partition(b,w,walls[i],i);
  }
  for(const [i,[u,v]] of groups[n].entries())smallTree(b,w,u,v,n*23+i);
  if(n===1)yard33(b,w);
  if(n===0){
    approach(b,w);
    skip(b,w,18.19,16.393,0x39734b,true);
    skip(b,w,18.632,17.92,0x333d38);
    skip(b,w,62.24,-6.844,0x444846);
  }
  if(n===2)skip(b,w,154.872,-9.348,0x484c48);
  if(n===3)skip(b,w,204.734,-8.134,0x314337);
}
