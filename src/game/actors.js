import * as T from 'three';
import {Batch,tint} from '../render/geometry.js';
import {rng,hash,mix,clamp,smoothstep,TAU,choose,mod,angDamp,damp,dist2} from '../core/math.js';
import {S} from '../render/surfaces.js';
import {outfit} from './looks.js';

const dark=0x202731,sole=0xede7dc,zip=0xbeb394;
function pivot(parent,x,y,z) {
  const g=new T.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}
function part(parent,material,build,cast=true){
  let b=new Batch();build(b);
  let mesh=b.mesh(material,cast,true);parent.add(mesh);
  return mesh;
}
function ringShape(b,rows,c,N=10) {
  let prev;
  for(let [y,w,d,z=0,x=0,col=c] of rows){
    let ring=[];
    for(let i=0;i<N;i++) {
      let a=TAU*(i+.5)/N;
      ring.push([x+w*Math.sin(a),y,z+d*Math.cos(a)]);
    }
    if(prev)for(let i=0;i<N;i++){
      const j=(i+1)%N;
      b.face(prev[i],prev[j],ring[j],ring[i],col);
    }
    prev=ring;
  }
}
function head(b,skin,hair,hero,style,look) {
  const lip=tint(skin,.79);
  b.cyl(0,-.021,.009,.071,.061,.159,tint(skin,.92),9,0,0,.96);
  ringShape(b,[
    [.036,.031,.048,-.071],[.06,.07,.092,-.041],[.103,.098,.113,-.019],
    [.15,.112,.128,-.007],[.229,.115,.126,.003],[.273,.094,.102,.008],[.298,.062,.07,.008],[.301,.002,.001],
  ],skin,12);
  for(let s of [-1,1]){
    b.ell(s*.11,.144,.012,.02,.034,.023,tint(skin,.96),7,4);
    if(hero){
      b.ell(s*.046,.159,-.123,.021,.0098,.0075,0xf3dbbc,8,4);
      b.ell(s*.043,.16,-.129,.009,.0092,.005,0x312220,7,5);
      b.ell(s*.043-.002,.163,-.134,.0022,.0023,.0015,0xf4fbff,5,3);
      b.beam([s*.032,.105,-.134],[s*.047,.107,-.123],.005,.004,tint(skin,.93));
    }else b.ell(s*.045,.159,-.118,.015,.009,.009,0x211c1d,6,3);
    b.beam([s*.021,.185,-.132],[s*.076,.192,-.111],.01,.008,tint(hair,.76));
    if(hero?look.eyes!==1:style===2) {
      const round=look?.eyes===2,sport=look?.eyes===3;
      if(round){
        for(let i=0;i<14;i++){
          const point=a=>[s*(.049+.04*Math.cos(a)),.157+.032*Math.sin(a),-.14+.009*Math.cos(a)];
          b.beam(point(i*TAU/14),point((i+1)*TAU/14),.005,.005,0x33231b);
        }
      }else{
        b.ell(s*.05,.16,-.126,sport?.062:.047,sport?.026:.031,.019,sport?0x2d6879:0x233141,10,5);
        if(hero)b.beam([s*.02,.176,-.141],[s*.076,.176,-.139],.003,.003,sport?0x91def3:0x596572);
      }
      b.beam([s*(round?.088:.094),.166,-.124],[s*.12,.16,.017],.007,.007,0x27201f);
      b.box(0,.164,-.143,.031,.006,.008,0x21242a);
    }
  }
  b.ell(0,.132,-.13,.018,.023,.022,skin,6,4);
  b.box(0,.093,-.133,.055,.006,.008,lip);
  if(hero&&look.beard){
    const c=look.beard===1?tint(hair,1.34):hair;
    for(let s of [-1,1]){
      b.beam([s*.002,.111,-.141],[s*.04,.101,-.129],.014,.012,c);
      if(look.beard===3)continue;
      b.beam([s*.104,.167,-.037],[s*.089,.093,-.078],.017,.018,c);
      b.beam([s*.088,.094,-.074],[s*.049,.055,-.106],.026,.028,c);
      b.beam([s*.052,.055,-.105],[0,.049,-.123],.027,.023,c);
    }
    if(look.beard===2){
      b.ell(0,.052,-.07,.084,.051,.067,c,10,5);
      for(let s of [-1,1])b.ell(s*.074,.084,-.057,.029,.044,.05,c,8,5);
    }
  }
  if(style===6){b.ell(0,.245,.008,.105,.065,.114,skin,12,6);return}
  let fringe=tint(hair,1.12);
  b.ell(0,.24,.021,.124,.099,.131,hair,12,6);
  b.ell(0,.195,.076,.111,.094,.069,tint(hair,1.16),10,6);
  for(let s of [-1,1]) {
    b.ell(s*.102,.217,.024,.021,.065,.076,fringe,7,5);
    b.ell(s*.097,.191,-.033,.015,.041,.031,hair,6,4);
  }
  if(style===0){
    // Offset locks over the tapered back of the head.
    const r=rng(8812);
    for(let i=0;i<(hero?17:6);i++){
      let a=i*2.39,rad=.092*r()**.34;
      b.ell(Math.cos(a)*rad,.29+r()*.034-rad*.29,Math.sin(a)*rad-.024,.055,.051,.068,tint(hair,.89+r()*.42),7,4,.17);
    }
    for(let i=0;i<8;i++){
      let a=(i/7-.5)*2.6;
      b.ell(.09*Math.sin(a),.253+.017*Math.sin(5*a),.096*Math.cos(a),.04,.043,.049,tint(hair,1.05+i%3*.065),7,4);
    }
  } else if(style===1){
    b.ell(0,.17,.105,.139,.158,.087,hair,9,5);
    b.ell(.015,.28,.14,.088,.087,.082,hair,8,5);
  } else if(style===3){
    const cloth=hero?tint(look.shirt,.85):0x414955;
    b.ell(0,.26,.009,.139,.11,.149,cloth,12,6);
    b.ell(0,.235,-.124,.131,.012,.098,tint(cloth,.85),11,3);
    b.ell(0,.364,.014,.017,.007,.017,cloth,6,4);
    b.box(0,.278,-.141,.053,.041,.009,0xede3c6);
    b.box(0,.278,-.147,.038,.009,.005,0x282e37);
  }else if(style===4){
    b.ell(0,.143,.115,.143,.182,.087,hair,12,7);
    for(let i=-5;i<=5;i++){
      const a=i/5*1.72;
      b.ell(.114*Math.sin(a),.128,.134*Math.cos(a)+.008,.044,.191-.027*Math.cos(a*4),.049,tint(hair,.9+.2*Math.cos(a*11)),8,6);
    }
    for(let s of [-1,1])b.ell(s*.075,.251,-.074,.061,.061,.071,hair,9,5);
  }else if(style===5){
    const r=rng(2784);
    for(let i=0;i<47;i++){
      const a=i*2.4,f=(i+.5)/47*1.72;
      b.ell(Math.cos(a)*Math.sin(f)*.134,.249+Math.cos(f)*.107,Math.sin(a)*Math.sin(f)*.14+.027,.045,.045,.047,tint(hair,.83+.4*r()),7,5);
    }
  }
}
function jacket(b,c,hero,skin,r,look) {
  const trim=hero?0x27323d:tint(c,.73),shirt=hero?0xffefe3:choose(r,[0xfceccd,0x45535e,c]);
  ringShape(b,[[-.055,.15,.113],[-.012,.186,.121],[.085,.173,.129],[.24,.19,.124,.011],[.386,.217,.135,.002],[.454,.205,.117,.01],[.498,.121,.092,.012],[.501,.036,.059,.009]],c,12);
  b.cyl(0,-.02,0,.177,.177,.056,trim,12,0,0,.696);
  b.cyl(0,.468,.008,.125,.133,.066,shirt,12,0,0,.845);
  if(!hero)return;
  b.cyl(0,-.021,0,.18,.18,.01,sole,12,0,0,.71);
  b.cyl(0,-.063,0,.175,.176,.041,shirt,12,0,0,.658);
  if(look.jacket===0){
    b.panel(0,.238,-.126,.074,.432,shirt);
    b.panel(0,.151,-.13,.008,.374,zip);
    for(let s of [-1,1]){
      b.beam([s*.059,.098,-.122],[s*.156,.21,-.087],.019,.016,trim);
      b.ell(s*.079,.455,.008,.09,.067,.129,tint(c,.96),9,5);
      b.beam([s*.083,.462,-.11],[s*.077,.317,-.146],.009,.012,0xf5ebca);
    }
    b.ell(0,.428,.125,.191,.087,.083,tint(c,.86),11,6);
    b.ell(0,.473,.123,.167,.062,.083,tint(c,1.06),11,5);
  }else if(look.jacket===1){
    for(let y=.036;y<.434;y+=.062)b.ell(0,y,-.132,.009,.009,.009,sole,6,3);
    for(let s of [-1,1])b.beam([s*.071,.083,-.115],[s*.154,.19,-.084],.017,.015,sole);
    b.box(-.082,.302,-.115,.056,.079,.011,sole);
    b.box(-.082,.302,-.123,.035,.057,.007,0x26313b);
    b.box(-.091,.302,-.127,.014,.055,.007,sole);
    for(let y of [-.038,-.007])b.cyl(0,y,0,.18,.18,.009,sole,12,0,0,.706);
  }else if(look.jacket===2){
    b.cyl(0,.467,.007,.135,.14,.045,0xfffcf4,11,0,0,.94);
    for(let s of [-1,1]){
      b.beam([s*.019,.385,-.143],[s*.085,.475,-.105],.025,.016,sole);
      b.beam([s*.09,.495,.026],[s*.25,.45,.018],.02,.051,sole);
    }
    b.box(-.09,.309,-.117,.05,.058,.009,0xecc767);
    b.box(-.09,.309,-.126,.033,.044,.006,0xb32e36);
    b.box(-.09,.309,-.13,.009,.039,.004,0xffecd0);
    b.box(-.09,.312,-.13,.03,.008,.004,0xffecd0);
    if(!look.pack){
      b.box(-.048,.24,.14,.032,.17,.011,sole);
      b.box(.045,.309,.14,.103,.03,.014,sole);
      b.beam([.078,.306,.14],[.02,.154,.14],.032,.014,sole);
    }
  }else{
    b.cyl(0,.458,.01,.126,.151,.054,tint(c,.77),12,0,0,.844);
    b.box(-.097,.298,-.105,.074,.083,.012,tint(c,.88));
    b.box(-.097,.332,-.119,.075,.011,.005,tint(c,1.12));
  }
  if(!look.pack)return;
  for(let s of [-1,1]){
    b.beam([s*.063,.332,-.135],[s*.134,.474,-.079],.051,.042,trim);
    b.beam([s*.139,.476,-.075],[s*.127,.453,.115],.052,.049,trim);
    b.beam([s*.139,.49,.088],[s*.174,.162,.065],.056,.051,trim);
    b.beam([s*.136,.415,-.111],[s*.168,.142,-.081],.055,.035,0x333c42);
    b.box(s*.157,.309,-.119,.061,.038,.024,0x727674);
  }
  // Canvas pack with a stitched mountain patch.
  ringShape(b,[
    [.034,.10,.043,.138],[.055,.150,.072,.15],[.114,.159,.089,.147],[.304,.152,.085,.149],
    [.372,.12,.064,.149],[.392,.069,.056,.14],[.396,.019,.016,.14]
  ],look.pack,12);
  b.box(0,.155,.224,.254,.149,.061,tint(look.pack,1.2));
  b.box(0,.211,.253,.254,.023,.016,tint(look.pack,1.53));
  b.box(.072,.19,.266,.009,.036,.009,0xe3aa52);
  b.box(0,.24,.235,.256,.014,.02,0x17252f);
  for(let s of [-1,1]){
    b.box(s*.092,.119,.253,.018,.106,.017,0x1c2b33);
    b.box(s*.094,.153,.263,.026,.031,.014,0x677178);
    b.box(s*.138,.232,.202,.027,.206,.018,0x1b2b30);
  }
  b.poly([[-.041,.318],[0,.357],[.041,.318],[0,.277]],.236,.008,0xe99d43);
  b.poly([[-.026,.312],[-.009,.338],[.001,.32],[.008,.33],[.026,.312]],.242,.003,0x25343e);
  b.box(.031,.115,.261,.053,.021,.012,0xe5b565);
}
function shoes(b,hero,shoe) {
  b.ell(0,-.044,-.046,.075,.058,.143,shoe,10,5);
  b.ell(0,-.025,.001,.067,.065,.084,shoe,9,5);
  b.ell(0,-.079,-.057,.081,.027,.148,hero?sole:tint(shoe,.8),10,5);
  if(hero){
    b.box(0,-.037,.074,.095,.044,.035,0xffac37);
    for(let s of [-1,1])b.beam([s*.068,-.049,-.098],[s*.069,-.021,.022],.015,.014,0x254152);
    for(let i=0;i<3;i++)b.box(0,.006-i*.009,-.071-i*.021,.076,.012,.01,0xf9efe1);
  }
}
export function blobTexture(){
  let can=document.createElement('canvas');can.width=can.height=128;
  let g=can.getContext('2d'),s=g.createRadialGradient(64,64,3,64,64,63);
  s.addColorStop(0,'rgba(22,16,20,0.82)');s.addColorStop(.57,'rgba(18,15,20,.43)');s.addColorStop(.96,'rgba(22,18,18,.01)');s.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=s;g.fillRect(0,0,128,128);
  return new T.CanvasTexture(can);
}
let shadowMap;
export function shadowBlob(width,depth,opacity=.71){
  if(!shadowMap)shadowMap=blobTexture();
  const blob=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({map:shadowMap,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  blob.rotation.x=-Math.PI*.5;blob.position.y=.026;
  blob.renderOrder=2;
  return blob;
}

export class Walker{
  constructor(material,hero=false,seed=8,appearance=null) {
    this.root=new T.Group();this.pivot=pivot(this.root,0,0,0);
    const bones=hero?null:[],skinBatch=hero?null:new Batch(),boneIds=hero?null:[];
    const node=(parent,x,y,z)=>{
      const g=hero?new T.Group():new T.Bone();
      g.position.set(x,y,z);parent.add(g);
      if(!hero)bones.push(g);
      return g;
    };
    const addPart=(parent,build)=>{
      if(hero)return part(parent,material,build);
      const start=skinBatch.tex.length,bi=bones.indexOf(parent);
      build(skinBatch);
      for(let i=start;i<skinBatch.tex.length;i++)boneIds.push(bi);
      return null;
    };
    this.pelvis=node(this.pivot,0,.948,0);
    this.chest=node(this.pelvis,0,.044,0);
    this.head=node(this.chest,0,.49,-.007);
    this.shadow=shadowBlob(1.05,.785);this.root.add(this.shadow);
    this.hero=hero;
    const r=rng(seed);
    const look=hero?outfit(appearance):null;
    const skin=hero?look.skin:choose(r,[0xe0a47c,0xa56947,0x894f37,0xf1ba8c,0xb5774f,0xcb8d66]);
    const hair=hero?look.hair:choose(r,[0x382520,0x302423,0x8a583e,0x583f30,0x312c29,0x917451,0x373433]);
    const shirt=hero?look.shirt:choose(r,[0xe76a54,0x3e7791,0x204959,0xdfb363,0x39918c,0xffe7c7,0x508558,0xa54950,0x5e6592,0xec9851,0x524356]);
    const pants=hero?look.pants:choose(r,[0x48424a,0x45556a,0x364755,0xbeb195,0x52474a,0x5a5770]);
    const shoe=hero?look.shoe:choose(r,[0x342e2b,0x4f3832,0xe4ddca]);
    this.colors={skin,hair,shirt,pants,shoe};
    this.style=hero?look.cut:Math.floor(r()*4);
    const short=hero?look.jacket>=2:r()>.34;
    const sleeve=hero&&(look.jacket===1||look.jacket===2)?0xf1e8d9:shirt;
    if(hero){
      const size=[1,.872,1.135][look.frame];
      this.chest.scale.set(size,1,1+(size-1)*.86);
      this.head.scale.set(1/size,1,1/this.chest.scale.z);
      this.pelvis.scale.set(1+(size-1)*.47,1,1.0);
    }
    addPart(this.pelvis,b=>b.ell(0,-.008,.003,.174,.113,.108,pants,10,5));
    this.torso=addPart(this.chest,b=>jacket(b,shirt,hero,skin,r,look));
    part(this.head,material,b=>head(b,skin,hair,hero,this.style,look));
    this.legs=[];this.arms=[];
    for(let s of [-1,1]){
      const thigh=node(this.pelvis,s*.091,0,0),shin=node(thigh,0,-.437,0),foot=node(shin,0,-.426,0);
      const arm=node(this.chest,s*.212,.406,0),elbow=node(arm,0,-.298,0);
      this.legs.push({thigh,shin,foot,s});
      const joint={arm,elbow,s};this.arms.push(joint);
      addPart(thigh,b=>{
        ringShape(b,[[-.454,.069,.077],[-.379,.078,.09],[-.204,.085,.094,.006],[-.07,.091,.108,.009],[.025,.08,.096],[.045,.016,.046]],pants,9);
        if(hero){
          b.beam([s*.077,-.377,0],[s*.091,-.083,0],.013,.009,tint(pants,1.37));
          b.box(0,-.11,.107,.116,.113,.008,tint(pants,1.12));
        }
      });
      addPart(shin,b=>{
        b.ell(0,.006,0,.072,.077,.075,pants,8,4);
        ringShape(b,[[-.409,.049,.05],[-.369,.063,.071],[-.17,.071,.082,.014],[-.046,.071,.073],[.014,.06,.072]],pants,9);
        b.cyl(0,-.389,0,.067,.066,.059,tint(pants,1.29),9,0,0,1.09);
      });
      addPart(foot,b=>shoes(b,hero,shoe));
      joint.upper=addPart(arm,b=>{
        b.ell(0,.002,0,.083,.086,.092,sleeve,9,5);
        ringShape(b,[[-.309,.065,.069],[-.257,.073,.077],[-.116,.079,.084],[0,.082,.094]],short?skin:sleeve,9);
        if(hero&&short){
          ringShape(b,[[-.192,.085,.091],[-.09,.088,.096],[0,.083,.097]],sleeve,10);
          b.cyl(0,-.191,0,.085,.084,.013,tint(shirt,.78),10,0,0,1.08);
        }
        if(hero&&!short){
          b.cyl(0,-.182,0,.078,.077,.063,0x273746,10,0,0,1.116);
          b.cyl(0,-.163,0,.079,.078,.02,0xf3e7d0,10,0,0,1.118);
        }
      });
      addPart(elbow,b=>{
        const c=short?skin:sleeve;
        b.ell(0,.004,.002,.068,.071,.069,c,8,4);
        ringShape(b,[[-.273,.043,.047],[-.225,.05,.058],[-.108,.066,.073],[.001,.066,.068]],c,9);
        if(hero&&(!short||s<0)){
          b.cyl(0,-.253,0,.055,.051,.059,dark,9);
          b.cyl(0,-.246,0,.055,.055,.012,sole,9);
          if(s===-1)b.box(s*.046,-.279,-.013,.026,.055,.065,0x22262b);
        }
        b.ell(0,-.333,-.014,.045,.079,.047,skin,8,5);
        b.ell(-s*.026,-.32,-.05,.026,.045,.024,tint(skin,1.04),7,4);
      });
    }
    if(!hero){
      const geo=skinBatch.build();
      const count=boneIds.length;
      const idx=new Uint16Array(count*4),w=new Float32Array(count*4);
      for(let i=0;i<count;i++){idx[i*4]=boneIds[i];w[i*4]=1}
      geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));
      geo.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4));
      const mesh=new T.SkinnedMesh(geo,material?._skinned||material);
      mesh.castShadow=true;mesh.receiveShadow=true;
      mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.95,0),1.55);
      const skeleton=new T.Skeleton(bones,bones.map(()=>new T.Matrix4()));
      this.pivot.add(mesh);
      mesh.bind(skeleton,new T.Matrix4());
      this.torso=mesh;
    }
    let scale=hero?1:.86+r()*.18;
    this.root.scale.setScalar(scale);
    this.phase=r();this.time=r()*5;this.blend=0;
    this.pose(0,0,false,0);
  }
  pose(dt,speed,jump=false,jumpHeight=0){
    const vel=Math.abs(speed);
    this.time+=dt;
    const run=smoothstep(2.42,5.51,vel);
    this.blend=damp(this.blend,smoothstep(.04,1.1,vel),15,dt);
    const B=this.blend,casual=1-B;
    const stride=mix(1.67,3.8,run);
    this.phase=mod(this.phase+vel*dt/stride,1);
    const p=this.phase*TAU;
    const sway=Math.cos(p)*B;
    const bounce=Math.cos(2*p);
    let hip=.947-B*(.038+bounce*.033)-run*.012+Math.sin(this.time*2.88)*.004*casual;
    if(jump)hip=.857;
    this.pivot.position.y=jumpHeight;
    this.shadow.material.opacity=clamp(.65-jumpHeight*.43,.08,.66);
    this.pelvis.position.set(.028*sway+casual*.012,hip,0);
    this.pelvis.rotation.y=-.113*sway;
    this.pelvis.rotation.z=.044*sway+casual*.014;
    this.chest.rotation.x=-(.012+B*.089+run*.123);
    this.chest.rotation.z=-.064*sway;
    this.chest.rotation.y=.266*sway+casual*.029*Math.sin(this.time*1.63);
    this.head.rotation.x=.016+B*.033+run*.09;
    this.head.rotation.y=-this.chest.rotation.y*.55+casual*Math.sin(this.time*.81)*.138;
    for(let i=0;i<2;i++){
      const {thigh,shin,foot,s}=this.legs[i],{arm,elbow}=this.arms[i];
      let f=mod(this.phase+i*.5,1),contact=mix(.53,.325,run);
      let t=f/contact,q=(f-contact)/(1-contact);
      const arc=vel>0?Math.min(stride*contact*.5,.485):.41;
      const front=(f<contact?1-2*t:-Math.cos(q*Math.PI))*arc*B;
      const lift=(f<contact?0:Math.sin(q*Math.PI)*(.139+run*.253))*B;
      const down=hip-.103-lift;
      const ang=Math.atan2(front,down);
      const bend=Math.acos(clamp(Math.hypot(down,front)/.863,-1,1));
      thigh.rotation.x=jump?(s>0?1.19:.035):ang+bend;
      shin.rotation.x=jump?(s>0?-1.07:-1.295):-2*bend;
      thigh.rotation.z=s*.029;
      foot.rotation.x=jump?-.25:-(ang-bend)-(f<contact?0:lift*.79);
      foot.rotation.y=-s*.064;
      const swing=Math.cos(f*TAU)*(.41+run*.43)*B;
      arm.rotation.x=jump?s*.676-.21:-swing-.12-run*.342;
      arm.rotation.z=jump?s*.577:s*(.09+.035*B+.023*Math.sin(this.time*2.22));
      elbow.rotation.x=jump?.7:.215+B*.16+run*.774-.067*swing;
    }
  }
  // A two-handed vault: plant on the ledge, tuck the legs through and drop
  // onto the far side. `u` is the fraction of the horizontal path, so the
  // hands meet the obstacle even when the run-up is short.
  vault(dt,u,height=0){
    this.time+=dt;this.blend=0;
    u=clamp(u,0,1);
    const prep=1-smoothstep(0,.16,u),lean=Math.sin(Math.PI*u);
    const tuck=Math.sin(Math.PI*clamp((u-.04)/.92,0,1));
    const plant=smoothstep(.02,.3,u)*(1-smoothstep(.56,.82,u));
    const land=smoothstep(.78,1,u);
    this.pivot.position.y=height;
    this.shadow.material.opacity=clamp(.65-height*.43,.08,.66);
    this.pelvis.position.set(.012*(1-lean),.947-.045*prep-.055*tuck-.17*land,0);
    this.pelvis.rotation.set(-.16*lean,0,.018);
    this.chest.rotation.set(-.08-.5*lean,.04*Math.sin(u*Math.PI*2),.03);
    this.head.rotation.set(.09+.42*lean,-.04*Math.sin(u*Math.PI*2),0);
    for(let i=0;i<2;i++){
      const {thigh,shin,foot,s}=this.legs[i],{arm,elbow}=this.arms[i];
      thigh.rotation.set(.06+1.16*tuck+.34*land+.1*lean*s,0,s*(.025+.095*tuck));
      shin.rotation.set(-.12-1.58*tuck-.5*land,0,0);
      foot.rotation.set(-.06-.3*tuck+.2*land,-s*.05,0);
      arm.rotation.set(-.18+2.02*plant-.34*lean+.12*plant*s,0,s*(.09+.3*plant+.16*tuck));
      elbow.rotation.set(.18+.28*tuck-.06*plant,0,0);
    }
  }
  // Pull up over a thick solid and finish standing on its top. The foot
  // controller raises the root, so the rig only has to reach, tuck and settle.
  mantle(dt,u){
    this.time+=dt;this.blend=0;
    u=clamp(u,0,1);
    const reach=smoothstep(.02,.28,u)*(1-smoothstep(.55,.78,u));
    const pull=smoothstep(.16,.58,u)*(1-smoothstep(.8,1,u));
    const leg=smoothstep(.35,.78,u)*(1-smoothstep(.9,1,u));
    const settle=smoothstep(.82,1,u);
    this.pivot.position.y=0;
    this.pelvis.position.set(.01*(1-pull),.947-.06*reach-.16*settle,.02*pull);
    this.pelvis.rotation.set(-.18*pull,0,.02);
    this.chest.rotation.set(-.08-.45*pull,.03*Math.sin(u*Math.PI*2),.02);
    this.head.rotation.set(.1+.36*pull,-.03*Math.sin(u*Math.PI*2),0);
    for(let i=0;i<2;i++){
      const {thigh,shin,foot,s}=this.legs[i],{arm,elbow}=this.arms[i];
      const climb=leg*(s>0?1:.55);
      arm.rotation.set(-.18+2.35*reach-1.1*pull,0,s*(.12+.3*reach));
      elbow.rotation.set(.15+1.25*pull-.1*reach,0,0);
      thigh.rotation.set(.08+1.25*climb+.28*settle,0,s*(.03+.08*climb));
      shin.rotation.set(-.12-1.45*climb-.4*settle,0,0);
      foot.rotation.set(-.06-.28*climb+.2*settle,-s*.05,0);
    }
  }
  sit(dt){
    this.blend=0;
    this.pose(dt,0);
    this.pelvis.position.set(0,.643,0);
    this.pelvis.rotation.z=0;
    this.chest.rotation.x=-.096+.008*Math.sin(this.time*2.4);
    this.head.rotation.x=.095;
    for(const {thigh,shin,foot,s} of this.legs){
      thigh.rotation.set(1.33,0,s*.081);
      shin.rotation.x=-1.24;
      foot.rotation.x=-.09;
    }
    for(const {arm,elbow,s} of this.arms){
      arm.rotation.set(.34,0,-s*.105);
      elbow.rotation.x=1.16;
    }
  }
  hover(dt,speed){
    this.pose(dt,0);
    const fast=smoothstep(.35,17,speed),wave=Math.sin(this.time*2.7);
    this.shadow.visible=false;
    this.pivot.position.y=.045*wave;
    this.pelvis.position.y=.95;
    this.chest.rotation.x=-.11-.62*fast;
    this.head.rotation.x=.062+.47*fast;
    for(const {arm,elbow,s} of this.arms){
      arm.rotation.z=s*(.47+fast*.92+wave*.053);
      arm.rotation.x=-.22-fast*.29;
      elbow.rotation.x=.34-.23*fast;
    }
    for(const {thigh,shin,foot,s} of this.legs){
      thigh.rotation.x=.16+.093*s-fast*.52;
      shin.rotation.x=-.36-.19*s-fast*.14;
      foot.rotation.x=-.41;
    }
  }
  swim(dt,speed,depth){
    this.shadow.visible=false;
    const run=clamp(speed/2.95,0,1);
    const pace=.65+.35*run;
    this.time+=dt;
    this.swimTime=(this.swimTime||0)+dt*pace*4.52;
    const t=this.swimTime;
    this.blend=0;
    this.pivot.position.y=0;
    const tilt=.241+.854*run;
    this.pelvis.position.set(0,.866+.127*run+Math.sin(t*2)*.028,0);
    this.pelvis.rotation.set(0,0,0);
    this.chest.rotation.set(-tilt,0,.131*Math.sin(t));
    this.head.rotation.set(tilt-.04,.119*Math.cos(t),-.04*Math.sin(t));
    for(let i=0;i<2;i++){
      const a=t+Math.PI*i;
      const {thigh,shin,foot,s}=this.legs[i],{arm,elbow}=this.arms[i];
      thigh.rotation.set(-.22-.87*run+.25*Math.sin(a*3),0,s*.14);
      shin.rotation.x=-.29-.18*Math.cos(a*3);
      foot.rotation.x=-.44;
      arm.rotation.set(mix(1.46+.33*Math.sin(a),a+1.91,run>.56?1:0),0,s*(run>.56?.46+.22*Math.cos(a):1.03+.383*Math.sin(a)));
      elbow.rotation.set(.584+.231*Math.cos(a),0,0);
    }
  }
  place(x,y,z,a){
    this.root.position.set(x,y,z);
    // A copied wardrobe or riding quaternion can leave X and Z at π.
    this.root.rotation.set(0,-a,0);
  }
}

