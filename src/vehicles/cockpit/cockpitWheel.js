import * as T from 'three';
import {Batch,tint} from '../../render/geometry.js';
import {TAU,clamp} from '../../core/math.js';
import {outfit} from '../../game/looks.js';

const leather=0x1d2128,black=0x0d1117,metal=0xa9b3b8,chrome=0xe1e5df;
const front=new T.Vector3(0,0,1);

function disc(b,x,y,z,r,c,n=26){
  for(let i=0;i<n;i++){
    const p=a=>[x+Math.cos(a)*r,y+Math.sin(a)*r,z];
    b.tri([x,y,z],p(i*TAU/n),p((i+1)*TAU/n),c);
  }
}
function boss(b,k){
  const sports=k.gt||k.rs;
  const P=[[-.087,.041],[-.061,.062],[.059,.062],[.086,.041],[.064,-.037],
    [.031,-.072],[-.03,-.072],[-.066,-.037]];
  if(k.city){
    b.ell(0,0,.022,.073,.068,.025,0x444c4e,20,8);
    disc(b,0,0,.0478,.042,metal);
  }else{
    b.poly(P,.015,.045,0x171d24);
    b.poly(P.map(([x,y])=>[x*.953,y*.926]),.039,.009,k.lx?0x303038:0x303640);
    b.poly(P.map(([x,y])=>[x*.906,y*.88]),.044,.006,k.lx?0x292830:0x22272d);
  }
  const z=.049;
  const base=(n,c)=>disc(b,0,0,z+n*.00084,.0315-n*.0025,c,k.van?8:k.rs?6:26);
  base(0,black);base(1,k.lx?0xe5ca89:metal);base(2,sports?0x141923:k.lx?0x2d3f50:0x213447);
  const c=k.van?0xf9bd43:k.rs?k.accent:k.city?0x65d4c5:chrome;
  if(k.gt||k.lx){
    for(const s of [-1,1]){
      const mirror=pts=>pts.map(([x,y])=>[s*x,y]);
      b.poly(mirror([[0,-.013],[.004,.003],[.023,.01],[.018,.001],[.009,-.002],[.004,-.012]]),.052,.001,c);
      b.poly(mirror([[.003,.009],[.025,.014],[.021,.009],[.004,.004]]),.052,.001,c);
    }
    b.poly([[0,.01],[.004,.014],[.006,.009],[.002,.004]],.053,0,c);
  }else{
    for(let i=0;i<2;i++){
      const u=(i-.5)*.017;
      b.poly([[u-.011,-.011],[u-.003,.012],[u+.01,.012],[u+.002,-.011]],.052,.001,c);
    }
  }
  for(const s of [-1,1]){
    b.beam([s*.029,-.039,.046],[s*.011,-.049,.046],.0012,.0014,0x515b62);
  }
}
function wheel(k){
  const b=new Batch(),r=k.radius,n=72,m=9,flat=k.rs||k.gt;
  const rim=(a,t,e=0)=>{
    const grip=Math.pow(Math.abs(Math.cos(a)),7);
    const thick=.0168+.0037*grip+(k.van?.0031:0)+e;
    const u=(r+Math.cos(t)*thick)*Math.cos(a);
    let v=r*Math.sin(a);
    if(flat&&v<-r*.78)v=-.78*r+(v+.78*r)*(k.rs?.036:.513);
    return [u,v+Math.sin(a)*Math.cos(t)*thick,Math.sin(t)*thick*1.14];
  };
  for(let i=0;i<n;i++){
    const a=TAU*i/n,A=TAU*(i+1)/n;
    let col=Math.abs(Math.cos(a))>.87?0x272d33:leather;
    if(k.lx&&Math.sin(a)>.421)col=i%5?0x633a27:0x754533;
    if(flat&&(i===17||i===18))col=k.accent;
    for(let j=0;j<m;j++){
      const t=TAU*j/m,T=TAU*(j+1)/m;
      b.face(rim(a,t),rim(A,t),rim(A,T),rim(a,T),tint(col,j===2?1.103:j===3?.947:1));
    }
    if(i%2===0&&Math.abs(Math.cos(a))<.945){
      const p=rim(a,2.214,.00097),q=rim(a+.056,2.336,.00097);
      b.beam(p,q,.00177,.00152,k.van?0x707580:k.lx?0xc19462:k.accent);
    }
  }
  for(const s of [-1,1]){
    const f=pts=>pts.map(([x,y])=>[x*s,y]);
    b.poly(f([[.031,.044],[.09,.032],[r-.012,.047],[r-.012,-.023],[.111,-.024],[.054,-.057]]),-.003,.027,black);
    b.poly(f([[.055,.037],[.093,.025],[r-.015,.039],[r-.016,-.016],[.104,-.018],[.053,-.048]]),.012,.011,k.lx?0xc2b393:metal);
    b.poly(f([[.071,.028],[.111,.024],[r-.025,.03],[r-.025,-.009],[.105,-.011],[.075,-.021]]),.019,.008,0x212933);
    const col=k.lx?0xd4bf90:k.van?0x969da4:0xd9e1e4;
    for(let j=0;j<3;j++){
      const x=s*(.096+j*.0173);
      b.box(x,.007,.024,.015,.025,.004,0x353c46);
      b.panel(x,.007,.0265,.0085,.0018,col);
      if(j===0)b.panel(x,.007,.0267,.0018,.0085,col);
      if(j===1)for(const h of [-.0055,.0055])b.panel(x,.007+h,.0267,.007,.0015,col);
    }
    const l=flat?r*.805:r;
    b.poly(f([[.016,-.028],[.062,-.026],[.032,-l+.009],[.003,-l+.009]]),-.006,.024,k.lx?0x887155:metal);
    b.poly(f([[.012,-.063],[.04,-.051],[.021,-l+.012],[.004,-l+.01]]),.009,.013,0x161b22);
    if(flat){
      const u=s*.123;
      b.box(u,.028,-.046,.026,.153,.008,0x979fa6);
      b.panel(u,.087,-.041,.014,.002,black);
      if(s>0)b.panel(u,.087,-.041,.002,.013,black);
    }
  }
  boss(b,k);
  return b;
}

function loft(b,rings,c){
  for(let j=1;j<rings.length;j++){
    const before=rings[j-1],after=rings[j];
    for(let i=0;i<after.length;i++){
      const next=(i+1)%after.length;
      b.face(before[i],before[next],after[next],after[i],typeof c==='number'?c:c(j,i));
    }
  }
}

// Finger paths are curved around the actual section of the rim. A local
// radial/tangential frame mirrors the same grip onto the other hand.
function hand(b,k,s,look){
  const angle=.226,C=Math.cos(angle),S=Math.sin(angle),r=k.radius;
  const point=(u,y,z)=>[s*((r+u)*C-y*S),(r+u)*S+y*C,z];
  const skin=look.skin;
  const palm=[
    [-.064,.004,.018,.046,.017],[-.046,.008,.03,.048,.021],
    [-.022,.008,.033,.039,.019],[.009,.009,.029,.034,.016],
    [.033,.011,.025,.032,.014],[.047,.015,.015,.028,.012],[.052,.016,.004,.027,.005]
  ];
  loft(b,palm.map(([y,x,w,z,h])=>Array.from({length:10},(_,i)=>{
    const a=TAU*i/10;return point(x+w*Math.cos(a),y,z+h*Math.sin(a));
  })),(j,i)=>tint(skin,1-.015*(j%3)+.014*(i%2)));
  const finger=(pts,light)=>{
    const rings=pts.map(([u,y,z,a],j)=>{
      const p=pts[Math.max(0,j-1)],q=pts[Math.min(pts.length-1,j+1)];
      const dx=q[0]-p[0],dz=q[2]-p[2],d=Math.hypot(dx,dz)||1;
      return Array.from({length:7},(_,i)=>{
        const t=TAU*i/7;
        return point(u-a*Math.sin(t)*dz/d,y+a*Math.cos(t),z+a*Math.sin(t)*dx/d);
      });
    });
    loft(b,rings,(j,i)=>tint(skin,light*(i===0?1.017:.987)*(j===4?.934:1)));
  };
  for(let i=0;i<4;i++){
    const y=.035-i*.0214,k=i===3?.82:i===1?1.039:.953;
    // Knuckles lie just above the metacarpals on the back of the hand.
    b.ell(...point(.018,y,.039+.0026*i),.013*k,.0113*k,.0086*k,tint(skin,1.043),9,5);
    finger([[.009,y,.031,.0087*k],[.026,y,.032+.0025*i,.0111*k],[.035,y,.02,.0108*k],
      [.035,y,-.001,.0104*k],[.026,y,-.018,.0092*k],[.011,y,-.027,.0077*k],[.005,y,-.027,.002]],
      1.036-i*.019);
  }
  finger([[-.003,-.029,.047,.011],[-.021,-.016,.043,.017],[-.03,.004,.032,.0157],
    [-.031,.023,.021,.0137],[-.026,.041,.013,.012],[-.021,.05,.009,.008],[-.018,.054,.009,.001]],1.008);
  b.ell(...point(-.026,.04,.0235),.0068,.0092,.003,tint(skin,1.26),9,5);
  const wrist=point(.004,-.051,.049);
  b.ell(...wrist,.031,.032,.027,skin,10,6);
  return new T.Vector3(...wrist);
}

// The wrist is articulated at the wheel. The sleeve follows the changing
// distance to the driver's elbow without scaling the fingers.
function sleeve(s,look){
  const b=new Batch(),fit=[1,.94,1.074][look.frame];
  const tube=(sections,c,n=12)=>{
    const ring=sections.map(([z,r])=>Array.from({length:n},(_,i)=>{
      const a=i*TAU/n;return [Math.cos(a)*r*fit,Math.sin(a)*r*.879*fit,z];
    }));
    loft(b,ring,c);
  };
  // Short and sleeveless tops leave the forearm bare.
  const exposed=look.sleeve!=='long';
  const cuff=exposed?.78:.144;
  const cloth=look.jacket===1?0xeee7d7:look.shirt;
  tube([[-.018,.027],[.04,.031],[.12,.032],[.32,.037],[.58,.049],[.91,.05]],look.skin);
  tube([[cuff,.033],[cuff+.007,exposed?.058:.041],[cuff+.058,exposed?.058:.041],
    [cuff+.069,exposed?.058:.044],[cuff+.09,exposed?.062:.052],[1,.068],[1.13,.061]],cloth);
  if(!exposed){
    const c=look.jacket===1?look.shirt:tint(cloth,.753);
    tube([[.143,.039],[.15,.044],[.212,.044],[.227,.047]],c);
    for(const h of [.162,.192])tube([[h,.0445],[h+.01,.0445]],look.jacket===1?0xffefe0:tint(cloth,1.023));
    tube([[.284,.051],[.311,.056],[.332,.054]],tint(cloth,.938));
  }
  if(s<0){
    tube([[.041,.032],[.048,.035],[.096,.036],[.104,.034]],0x262b30);
    b.box(0,.028,.078,.032,.009,.061,0xb5b9b4);
    b.box(0,.034,.078,.028,.004,.052,0x142229);
    b.box(.004,.0365,.078,.012,.001,.005,0xa5d8c8);
    b.box(-.003,.0365,.074,.0025,.001,.016,0xe3cc9a);
    for(const s of [-1,1])b.box(s*.009,.0365,.078,.002,.001,.002,0xb7b9b0);
  }
  return b;
}

function driver(k,look){
  const b=new Batch();
  for(const s of [-1,1]){
    const x=k.seatX+s*.097;
    // Tapered tubes read as clothed legs under the dashboard.
    b.tube([[x,k.eyeY-.641,k.eyeZ+.034],[x+s*.031,k.eyeY-.542,k.eyeZ-.513]],[.084,.079],look.pants,10);
    b.ell(x+s*.033,k.eyeY-.554,k.eyeZ-.501,.081,.083,.086,look.pants,11,7);
    b.tube([[x+s*.031,k.eyeY-.559,k.eyeZ-.495],[x+s*.05,k.floorY+.083,k.eyeZ-.651]],[.064,.057],look.pants,10);
    b.ell(x+s*.052,k.floorY+.051,k.eyeZ-.688,.083,.059,.139,tint(look.shoe,.448),9,5);
  }
  return b;
}
function install(r,values){
  const look=outfit(values),b=new Batch();
  const swap=(prev,batch,parent)=>{
    if(!prev){
      const m=batch.mesh(r.k.mat,false,false);
      parent.add(m);return m;
    }
    prev.geometry.dispose();
    prev.geometry=batch.build();return prev;
  };
  for(const arm of r.arms){
    arm.wrist=hand(b,r.k,arm.s,look);
    arm.mesh=swap(arm.mesh,sleeve(arm.s,look),r.base);
  }
  r.hands=swap(r.hands,b,r.turn);
  r.legs=swap(r.legs,driver(r.k,look),r.base);
}
export function steering(base,k){
  const column=new T.Group(),turn=new T.Group();
  column.position.set(k.seatX,k.wheelY,k.wheelZ);
  column.rotation.x=-k.tilt;
  base.add(column);column.add(turn);
  const rim=wheel(k).mesh(k.mat,false,false);
  turn.add(rim);
  const arms=[-1,1].map(s=>({s,elbow:new T.Vector3(k.seatX+s*.246,k.eyeY-.604,k.eyeZ-.092)}));
  return {base,k,column,turn,arms,axis:new T.Vector3()};
}

export function steer(r,car){
  const p=car.pilotLook;
  const key=(p?.skin||0)+8*(p?.jacket||0)+32*(p?.shirt||0)+320*(p?.frame||0)+960*(p?.pants||0)+7680*(p?.shoe||0);
  if(r.look!==key){install(r,p);r.look=key}
  r.turn.rotation.z=-clamp(car.steer,-1,1)*(r.k.van?1.081:.892);
  r.turn.updateMatrix();r.column.updateMatrix();
  for(const arm of r.arms){
    const {mesh}=arm;
    mesh.position.copy(arm.wrist).applyMatrix4(r.turn.matrix).applyMatrix4(r.column.matrix);
    r.axis.subVectors(arm.elbow,mesh.position);
    mesh.scale.z=r.axis.length();
    mesh.quaternion.setFromUnitVectors(front,r.axis.normalize());
  }
}

