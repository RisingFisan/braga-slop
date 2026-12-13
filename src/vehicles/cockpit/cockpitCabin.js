import {tint} from '../../render/geometry.js';
import {TAU,mix} from '../../core/math.js';
import {S} from '../../render/surfaces.js';
import {words} from '../../render/lettering.js';

const dark=0x171d24,seal=0x0b1118,frame=0x303743,alloy=0x9da8ad,
  silver=0xd0d5d2,white=0xf2eee3,smoke=0x505963;

function disc(b,x,y,z,r,c,n=22){
  const at=i=>[x+Math.cos(i*TAU/n)*r,y+Math.sin(i*TAU/n)*r,z];
  for(let i=0;i<n;i++)b.tri([x,y,z],at(i),at(i+1),c);
}
function dial(b,x,y,z,r,c,a=.84){
  disc(b,x,y,z,r*1.14,seal);
  b.arc(x,y,z+.004,r*.866,r*.177,.009,alloy,24,r*.866,0,TAU);
  disc(b,x,y,z+.009,r*.872,dark);
  disc(b,x,y,z+.0095,r*.757,frame);
  const p=q=>[x+Math.sin(a)*r*q,y+Math.cos(a)*r*q,z+.01];
  b.beam(p(.54),p(.86),.0025,.0018,c);
}
function vent(b,k,x,y,z,w,h,round=false){
  if(round){
    const r=w*.489,n=k.rs?6:23;
    disc(b,x,y,z,r+.0055,seal,n);
    b.arc(x,y,z+.002,r*.849,r*.148,.011,k.city?k.accent:alloy,n,r*.849,0,TAU);
    disc(b,x,y,z+.008,r*.867,seal,n);
    if(k.rs||k.gt){
      for(let j=0;j<7;j++){
        const a=j*TAU/7;
        b.beam([x,y,z+.008],[x+r*.82*Math.cos(a),y+r*.82*Math.sin(a),z+.009],.0024,.0042,smoke);
      }
      disc(b,x,y,z+.013,r*.26,k.accent,9);
    }else{
      for(let j=-2;j<=2;j++){
        b.box(x,y+j*r*.32,z+.012,r*(1.55-j*j*.121),.003,.009,smoke);
      }
      b.box(x,y,z+.019,r*.72,.006,.007,silver);
    }
    return;
  }
  b.box(x,y,z,w+.013,h+.01,.015,seal);
  b.panel(x,y,z+.008,w+.006,h+.006,k.lx?0xb7af97:smoke);
  b.panel(x,y,z+.009,w,h,seal);
  const rows=Math.max(2,Math.floor(h/.0141));
  for(let j=1;j<=rows;j++){
    const v=y+h*(j/(rows+1)-.5);
    b.box(x,v,z+.011,w-.0033,.0036,.007,0x444c54);
  }
  b.box(x,y,z+.018,w*.236,.0063,.009,alloy);
}
function dashBand(b,k,x,W,y,z){
  const warm=0x683f2b,c=k.lx?warm:k.city?tint(k.color,1.023):k.rs?0x2a3036:frame;
  b.box(x,y,z,W,.067,.028,c);
  if(k.lx){
    for(let i=0;i<9;i++){
      const v=y+(i-4)*.0063,a=(i%3)*.00072;
      b.beam([x-W*.5,v-a,z+.0145],[x+W*.5,v+a,z+.0145],.0012,.001,
        i%2?0x814b32:0x573927);
    }
  }else if(k.rs){
    for(let i=0;i<24;i++){
      const u=x-W*.483+i*W*.041;
      b.beam([u-.011,y-.03,z+.0145],[u+.008,y+.028,z+.0145],.002,.002,0x383d43);
    }
  }
  b.box(x,y+.033,z+.015,W,.0038,.0045,k.sports?k.accent:alloy);
  b.box(x,y-.033,z+.015,W,.004,.0045,k.city?k.accent:0x78838f);
}

function binnacle(b,k){
  const x=k.seatX,Y=k.gaugeY,Z=k.gaugeZ,w=k.gaugeWidth,h=w*336/1024;
  const C=Math.cos(.363),S=Math.sin(.363);
  const point=(u,v,d)=>[x+u,Y+v*C+d*S,Z-v*S+d*C];
  const rim=(a,d)=>{
    const x=w*.5+a,y=h*.5+a;
    return [[-x,-y],[-x+.016,-y-.005],[x-.016,-y-.005],[x,-y],
      [x,y-.006],[x-.008,y],[.158,y+.003],[0,y+.004],
      [-.158,y+.003],[-x+.008,y],[-x,y-.006]].map(([u,v])=>point(u,v,d));
  };
  const lip=rim(.0007,.001),bezel=rim(.006,.007),edge=rim(.012,.009),hood=rim(.016,-.024);
  for(let j=0;j<lip.length;j++){
    const q=(j+1)%lip.length;
    b.face(lip[j],lip[q],bezel[q],bezel[j],k.lx?0xb5ab93:seal);
    b.face(bezel[j],bezel[q],edge[q],edge[j],k.city?k.accent:smoke);
    b.face(edge[j],edge[q],hood[q],hood[j],frame);
    const back=p=>[p[0],Y+.012,Z-.155];
    b.face(hood[j],hood[q],back(hood[q]),back(hood[j]),dark);
    if(j>=4&&j<9)b.beam(edge[j],edge[q],.012,.013,0x242934);
  }
  b.box(x,Y-.015,Z-.073,w+.012,.151,.078,seal);
  // Column shroud and stalks meet the steering boss even at full lock.
  const at=[x,k.wheelY-.023,k.wheelZ-.049];
  b.beam([x,k.wheelY-.073,Z-.092],at,.107,.101,0x242a34);
  b.beam(at,[x,k.wheelY,k.wheelZ-.009],.088,.084,seal);
  for(const s of [-1,1]){
    const z=k.wheelZ-.103,y=k.wheelY+.044;
    b.beam([x,k.wheelY-.026,k.wheelZ-.108],[x+s*.201,y,z],.017,.017,seal);
    b.box(x+s*.206,y,z,.052,.025,.025,0x282e37);
    for(let i=-1;i<=1;i++)b.panel(x+s*.216+i*.006,y,z+.013,.002,.009,i===0?silver:smoke);
  }
}

function infoStack(b,k){
  const {infoX:x,infoY:y,infoZ:z,infoAngle:a,infoW:w}=k,h=w*.445;
  b.in(x,0,z,a,()=>{
    b.box(0,y-.13,-.078,w+.081,.411,.11,k.van?0x353c44:0x202730);
    b.box(0,y+h*.5+.023,-.059,w+.062,.014,.078,0x353d45);
    b.box(0,y,-.021,w+.036,h+.044,.022,0x0d1116);
    b.box(0,y+h*.5+.011,-.014,w+.039,.014,.025,k.lx?0xc6b694:alloy);
    for(const s of [-1,1]){
      b.box(s*(w*.5+.014),y,.001,.017,h+.021,.028,0x1d242a);
      b.box(s*(w*.5+.035),y-.058,-.008,.008,.252,.024,k.lx?0xb7a283:smoke);
      for(let j=-2;j<=2;j++)b.panel(s*(w*.5+.015),y+.015*j,.016,.009,.0025,j===1?k.accent:alloy);
    }
    b.box(0,y-h*.5-.017,.004,w+.045,.014,.034,0x29333b);
    const v=y-h*.5-.061;
    for(let s of [-1,1])vent(b,k,s*w*.323,v,-.003,w*.447,.049);
    b.box(0,v,.012,.027,.039,.014,0x393e43);
    b.tri([-.009,v-.006,.0195],[.009,v-.006,.0195],[0,v+.011,.0195],0xe03c30,S.lamp);
    b.tri([-.005,v-.004,.0198],[.005,v-.004,.0198],[0,v+.006,.0198],0x22262b);
    for(let i=-1;i<=1;i++){
      dial(b,i*.077,v-.088,.002,.0276,i<0?0x77cded:i?0xff7c56:silver,.366+i*.668);
      for(let j=0;j<8;j++){
        const q=3.943-j*.667;
        b.box(i*.077+.036*Math.cos(q),v-.088+.036*Math.sin(q),.011,.003,.003,.002,smoke);
      }
    }
    for(let i=0;i<5;i++){
      b.box((i-2)*.044,v-.15,-.004,.04,.021,.015,seal);
      b.panel((i-2)*.044,v-.15,.004,.017,.0028,i===2?k.accent:smoke);
    }
  });
  if(k.van){
    // Dispatch slips tucked in the moulded tray.
    b.in(.296,k.gaugeY+.039,k.gaugeZ-.078,.079,()=>{
      b.box(0,0,0,.219,.019,.136,0x192028);
      b.box(0,.015,0,.136,.013,.105,0xe6dbad);
      b.box(0,.023,0,.136,.003,.105,0xf5edce);
      for(let i=0;i<5;i++)b.box(0,.025,-.03+i*.011,.086,.001,.0008,0x8e998a);
      b.box(.07,.034,0,.008,.008,.118,0xee7b27);
    });
  }
}

function dashboard(b,k){
  const width=k.side*2+.01,z=k.gaugeZ-.063,H=k.gaugeY+.018;
  const rows=[
    [k.baseFront-.025,k.belt+.011,0x1c2329],[k.baseFront+.026,k.belt+.023,0x2b3137],
    [k.baseFront+.089,k.belt+.012,0x1d2329],[z-.081,H+.006,0x303640],
    [z-.022,H,0x3e454f],[z,H-.014,0x282e35],[z+.012,H-.142,0x1a2129],
    [z-.021,H-.286,0x222b33],[z-.056,.334,0x191f24]
  ];
  for(let i=1;i<rows.length;i++){
    const [Z,Y]=rows[i-1],[u,v,col]=rows[i];
    b.face([-width*.5,Y,Z],[width*.5,Y,Z],[width*.5,v,u],[-width*.5,v,u],col);
  }
  for(const s of [-1,1]){
    const x=s*width*.5;
    for(let i=0;i<rows.length-1;i++){
      const [u,v]=rows[i],[a,h]=rows[i+1];
      b.tri([x,v,u],[x,h,a],[x,.271,k.baseFront+.016],dark);
    }
  }
  b.box(0,.334,(k.baseFront+z)*.5,width,.141,Math.max(.14,z-k.baseFront),dark);
  b.box(0,k.belt+.021,k.baseFront+.063,width*.77,.011,.029,seal);
  for(let i=-9;i<=9;i++)b.box(i*.056,k.belt+.027,k.baseFront+.066,.004,.002,.03,0x343b40);
  dashBand(b,k,k.side*.552,k.side*.841,H-.068,z+.014);
  dashBand(b,k,-k.side*.881,k.side*.245,H-.075,z+.014);
  const x=k.side-.108;
  for(let s of [-1,1])vent(b,k,s*x,H-.058,z+.04,.121,.078,k.sports||k.city);
  b.box(.47,H-.208,z+.011,.471,.116,.022,k.lx?0x403433:0x262f36);
  b.box(.47,H-.169,z+.025,.124,.012,.012,alloy);
  if(k.lx){
    const X=.283,Y=H-.072;
    disc(b,X,Y,z+.031,.036,0xe7d2a4,24);
    disc(b,X,Y,z+.032,.031,0x202933);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      b.panel(X+.027*Math.cos(a),Y+.027*Math.sin(a),z+.033,.0022,.0023,white);
    }
    b.beam([X,Y,z+.034],[X-.013,Y+.011,z+.034],.002,.002,white);
    b.beam([X,Y,z+.034],[X+.021,Y+.009,z+.034],.0016,.0016,white);
  }
  words(b,.486,H-.069,z+.031,.204,.023,k.spec.name,k.lx?0xead3b0:silver,1,1.93);
  binnacle(b,k);infoStack(b,k);
  // Floor console, handbrake, illuminated selector and storage cubby.
  const Y=k.eyeY-.615;
  b.in(0,0,k.eyeZ+.117,0,()=>{
    b.box(0,(Y+k.floorY)*.5,-.177,.256,Y-k.floorY+.01,1.184,0x222831);
    b.box(0,Y,-.133,.239,.038,1.089,0x353d45);
    b.box(0,Y+.043,-.021,.239,.088,.368,k.lx?0x544137:0x252c32);
    b.box(0,Y+.026,-.426,.189,.024,.299,0x0f1419);
    b.cyl(0,Y+.071,-.458,.032,.069,.089,seal,16);
    b.cyl(0,Y+.126,-.458,.016,.016,.111,alloy,12);
    b.ell(0,Y+.182,-.46,.043,.039,.056,dark,13,7);
    b.ell(0,Y+.207,-.458,.035,.017,.043,alloy,11,5);
    for(let j=0;j<4;j++)b.box(.077,Y+.04,-.496+j*.032,.009,.003,.012,j===2?k.accent:smoke);
  });
}

function doors(b,k){
  const {side,top,belt,baseFront:F,baseRear:B,roofFront:f,roofRear:r,divider}=k;
  const H=k.spec.roof-.053;
  b.box(0,k.floorY-.064,(F+B)*.5,k.W*1.94,.128,B-F+.049,0x1a1e21);
  b.box(0,H+.032,(f+r)*.5,top*2+.026,.038,r-f+.024,k.color);
  b.box(0,H+.014,(f+r)*.5,top*2+.015,.028,r-f+.041,k.lx?0x8a8275:0x383d43);
  b.box(0,H,f+.031,top*2+.057,.028,.097,dark);
  b.box(0,H-.005,r-.017,top*2+.021,.044,.085,0x232b32);
  // Overhead reading lights with individual rocker switches.
  b.box(0,H-.015,f+.147,.231,.031,.17,0x282f36);
  b.box(0,H-.028,f+.146,.21,.012,.142,0x50565c);
  for(const s of [-1,1]){
    b.box(s*.061,H-.034,f+.147,.071,.008,.112,0xa7a592);
    for(let i=0;i<8;i++)b.box(s*.061,H-.038,f+.103+i*.013,.066,.002,.002,0xb6b8aa);
    b.box(s*.012,H-.036,f+.147,.016,.009,.061,dark);
    b.box(s*.012,H-.041,f+.149,.009,.002,.003,k.accent);
  }
  for(const s of [-1,1]){
    const a=[s*side,belt,F],q=[s*top,H,f],c=[s*top,H,r],d=[s*side,belt+.019,B];
    b.beam(a,q,.074,.081,k.color);
    b.beam([s*(side-.027),belt-.007,F+.035],[s*(top-.024),H-.024,f+.024],.065,.071,seal);
    b.beam([s*(side-.042),belt+.001,F+.05],[s*(top-.033),H-.026,f+.034],.055,.052,
      k.lx?0xb1a895:k.van?0x777e81:0x494e54);
    b.beam(q,c,.082,.075,dark);
    b.beam(a,d,.049,.046,seal);
    b.beam(c,d,.136,.135,frame);
    b.beam([s*side,belt,divider],[s*top,H-.023,divider+.017],.083,.076,frame);
    b.beam([s*(side-.021),belt,divider],[s*(top-.027),H-.023,divider+.017],.054,.065,0x23272d);
    b.box(s*side,(belt+.193)*.5,(F+B)/2,.089,belt-.161,B-F+.025,dark);
    b.box(s*(side-.018),belt-.028,(F+B)/2,.083,.061,B-F-.013,0x2b353d);
    b.in(s*(side-.051),belt-.156,(F+divider)*.5,s*Math.PI*.5,()=>{
      const W=divider-F;
      b.panel(0,-.071,.001,W*.97,.303,k.lx?0x493834:0x3e454b);
      b.box(0,.059,.006,W*.951,.038,.017,k.lx?0x6d402a:k.city?k.color:0x25292e);
      b.box(0,.074,.015,W*.942,.003,.002,k.sports?k.accent:alloy);
      b.box(s*.186,-.154,.043,.503,.072,.126,0x1e252b);
      b.box(s*.188,-.114,.049,.496,.026,.11,k.lx?0x56443c:frame);
      b.box(-s*.077,.018,.021,.164,.043,.026,seal);
      b.beam([-.054,.015,.039],[.051,.028,.043],.015,.019,silver);
      for(let j=0;j<3;j++)b.box(s*(.012+j*.038),-.096,.07,.031,.011,.033,seal);
    });
    b.box(s*.354,H-.009,f+.122,.402,.026,.151,k.lx?0x867c6d:0x363b43);
    b.box(s*.366,H-.022,f+.132,.196,.007,.084,k.lx?0x746e64:0x434a51);
    b.box(s*.366,H-.026,f+.157,.064,.003,.008,dark);
    b.box(s*.354,H-.017,f+.05,.381,.017,.024,0x252a30);
    if(k.van){
      b.face([s*side,belt,divider],[s*top,H,divider+.017],c,d,0x484c52);
    }
  }
  b.box(0,(belt+.215)*.5,B,side*2+.05,belt-.121,.144,frame);
  if(k.van){
    const Z=divider+.419;
    b.box(0,(H+.195)*.5,Z,side*2,H-.096,.073,0x777b79);
    for(let j=-5;j<=5;j++)b.box(j*.156,1.19,Z-.049,.039,1.631,.044,0x5e6564);
    b.box(0,1.5,Z-.088,.779,.405,.067,0x232d32);
    for(let j=0;j<13;j++)b.box(-.34+.056*j,1.5,Z-.13,.014,.39,.01,0x59666e);
  }else{
    b.box(0,belt-.039,B-.049,side*1.96,.104,.483,0x2a3034);
    for(let j=1;j<=5;j++){
      const v=j/6;
      b.beam([-mix(side,top,v),mix(belt+.019,H,v),mix(B,r,v)],
        [mix(side,top,v),mix(belt+.019,H,v),mix(B,r,v)],.002,.002,0x614831);
    }
  }
}

function seats(b,k){
  const H=k.eyeY,Y=H-.697;
  const trim=k.lx?0x65453a:k.van?0x45535e:k.city?0x485156:0x292d34;
  const stitch=k.lx?0xab8b6a:k.accent;
  for(const s of [-1,1]){
    const x=s*Math.abs(k.seatX),z=k.eyeZ+.066;
    b.box(x,(k.floorY+Y)*.5,z-.14,.47,Y-k.floorY+.036,.407,dark);
    b.ell(x,Y+.023,z-.168,.247,.097,.285,trim,16,6);
    const v=s===1?H-.23:H-.451;
    b.beam([x,Y,z+.04],[x,v,z+.184],.467,.125,trim);
    if(s===1){
      for(const sign of [-1,1]){
        const u=x+sign*.17;
        b.beam([u,Y+.077,z-.015],[u,H-.201,z+.101],.071,.091,tint(trim,.88));
        b.beam([u-.044*sign,Y+.077,z-.027],[u-.044*sign,H-.2,z+.076],.004,.004,stitch);
        b.cyl(x+sign*.081,H-.167,z+.18,.011,.012,.163,alloy,8);
      }
      b.ell(x,H-.072,z+.177,.162,.13,.076,trim,14,7);
      const beltTop=[k.side-.076,H+.062,k.divider+.009];
      b.box(...beltTop,.073,.069,.074,0x292f33);
      b.box(beltTop[0]-.038,beltTop[1],beltTop[2],.013,.028,.047,smoke);
      b.beam(beltTop,[k.side-.073,Y+.028,k.divider+.063],.012,.045,dark);
      b.box(k.side-.077,H-.328,k.divider+.031,.021,.054,.041,seal);
      if(k.sports)words(b,x,H-.072,z+.253,.124,.028,k.rs?'RS':'GT',stitch,1,3);
    }
    if(!k.van){
      const bz=k.roofRear+.024;
      const top=k.belt+.058;
      b.box(x,Y+.099,bz-.15,k.side*.93,.213,.447,trim);
      b.beam([x,Y+.111,bz-.091],[x,top,bz],k.side*.93,.157,trim);
      const rib=tint(trim,.834);
      for(const sign of [-1,1]){
        const u=x+sign*k.side*.287;
        b.ell(u,mix(top,Y+.112,.51),bz-.097,.099,(top-Y)*.43,.073,rib,9,5);
        b.beam([u-sign*.071,Y+.194,bz-.165],[u-sign*.071,top-.038,bz-.115],.004,.0038,stitch);
        b.cyl(x+sign*.068,top+.033,bz-.041,.008,.008,.077,alloy,7);
      }
      b.ell(x,top+.109,bz-.037,.138,.083,.073,trim,14,7);
      const anchor=[x+s*.272,top-.024,bz-.101];
      b.beam(anchor,[x+s*.246,Y+.202,bz-.218],.046,.009,seal);
      b.box(...anchor,.062,.032,.069,rib);
    }
  }
}

function hood(b,k){
  const {hood:h,front}=k.spec,F=-k.spec.len*.5,W=k.W,to=k.baseFront;
  const rows=[[F+.012,h-.116,W-.135],[F+.172,h-.04,W-.026],[Math.min(-front,to-.043),h,W-.015],
    [to+.08,h+.041,W-.008]].sort((a,b)=>a[0]-b[0]);
  let prev;
  for(const [z,y,x] of rows){
    const row=[[-x,y-.069,z],[-x+.068,y,z],[0,y+.031,z],[x-.068,y,z],[x,y-.069,z]];
    if(prev)for(let i=0;i<4;i++){
      b.face(prev[i],prev[i+1],row[i+1],row[i],tint(k.color,i===0||i===3?1.13:1.027));
    }
    prev=row;
  }
  for(const s of [-1,1]){
    if(k.sports){
      const ridge=(x,y,z)=>[x*s,y,z];
      const p=ridge(.554,h-.033,F+.26),q=ridge(.529,h+.023,-front);
      b.beam(p,q,.017,.017,tint(k.color,.93));
      b.beam(q,ridge(.517,h+.056,to+.059),.017,.017,tint(k.color,.93));
    }
    const x=s*.367;
    b.beam([x+s*.241,k.belt+.019,to-.016],[x-s*.174,k.belt+.034,to-.051],.011,.011,dark);
    b.beam([x+s*.112,k.belt+.012,to+.038],[x-s*.029,k.belt+.027,to-.02],.013,.009,seal);
  }
  if(k.gt){
    // Low bonnet exhaust grille follows the slope of the painted panels.
    for(const s of [-1,1]){
      const x=.208*s;
      b.box(x,h+.013,-1.62,.178,.018,.226,tint(k.color,.717));
      for(let j=0;j<5;j++)b.box(x,h+.023,-1.693+.038*j,.131,.004,.014,0x272c31);
    }
  }
}

export function cabin(b,k){
  hood(b,k);doors(b,k);seats(b,k);dashboard(b,k);
}

